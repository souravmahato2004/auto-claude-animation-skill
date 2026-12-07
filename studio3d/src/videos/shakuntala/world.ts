// Manjhi world: the Gehlaur valley (village west, rocky ridge with the plug where the path is cut, town + hospital east).
// (Emu War notes:) FARM (origin: Western Australian wheat farm, fence, farmhouse, windmill, gum trees, the army truck + guns),
// KITCHEN (x = z = 5000: a farmhouse kitchen table where marbles spill).
// (old Mars notes below are kept for the shared texture helpers)
//  PAD (origin): a Florida launch pad by the sea — concrete pad, red lattice gantry, the rocket (teal first stage, four
//  white strap-on boosters, white fairing), palms, a big assembly hall, a fence + crowd to the south.
//  SPACE (z = 20000): stars, Mars (radius 400, painted rust globe + a thin warm air shell), Earth for the path diagram,
//  the orbiter (gold-foil box, one blue solar wing, white dish, thrusters) and the two path tubes (planned vs real).
//  CTRL (x = 5000): two control rooms side by side — A (software, warm) on the left, B (flight, cool) on the right.
//  KITCHEN (x = 5000, z = 5000, night): counter, window + moon, a table where the two cakes appear.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, quad, Kit, Ray, prop, setSight } from "./build";
import { ctex, rng, jit, cloudHD, rep, planksHD } from "./paint";
const smooth01 = (x: number) => Math.max(0, Math.min(1, x));
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, AMMO, YAKG } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, EV, THUMB, HALL, LON, HOME, NUM, NUM_A, NUM_B, ANSWER, boardAt } from "./story";

// ---------------- assets ----------------
const KENNEY = ["rock_largeA", "rock_smallA", "rock_smallC", "stone_largeB", "grass", "grass_large", "plant_bushSmall"];
const PIRATE = ["barrel", "crate", "chest"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`himalaya/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then(async (list) => {
        const pir = await Promise.all(PIRATE.map((n) => loader.loadAsync(staticFile(`vasa/kenney/${n}.glb`)).then((g) => ["p_" + n, g.scene] as const).catch(() => ["p_" + n, null] as const)));
        return Object.fromEntries([...list, ...pir].filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit;
      });
  }
  return kitP;
};

// ---------------- painted textures ----------------
const sandTex = () => ctex("padSand", 512, 512, (g, r) => {
  g.fillStyle = "#e6cf98"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = jit(r, "#d9bf86", 0.08, 6, 0.1); g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
});
const grassTex = () => ctex("padGrass", 512, 512, (g, r) => {
  g.fillStyle = "#79b44a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) { g.strokeStyle = jit(r, "#6aa23e", 0.1, 8, 0.12); g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 6 - r() * 6); g.stroke(); }
});
const concreteTex = () => ctex("padConcrete", 512, 512, (g, r) => {
  g.fillStyle = "#d4d2cc"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = jit(r, "#c8c6c0", 0.06, 4, 0.05); g.fillRect(r() * 512, r() * 512, 3 + r() * 8, 3 + r() * 8); }
  g.fillStyle = "rgba(120,118,112,0.5)"; for (let k = 0; k <= 4; k++) { g.fillRect(k * 128 - 1, 0, 3, 512); g.fillRect(0, k * 128 - 1, 512, 3); }
  g.fillStyle = "rgba(60,55,50,0.25)"; g.beginPath(); g.ellipse(256, 256, 140, 120, 0, 0, 7); g.fill();
});
const seaTex = () => ctex("padSea", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#2f86c8"); gr.addColorStop(1, "#22a6c0"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3;
  for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 512, w = 14 + r() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke(); }
});
const tealTex = () => ctex("deltaTeal", 256, 512, (g) => {
  g.fillStyle = "#3fb3b0"; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "rgba(255,255,255,0.18)"; for (let y = 0; y < 512; y += 64) g.fillRect(0, y, 256, 4);
  g.fillStyle = "#2a8c8a"; g.fillRect(0, 0, 256, 18); g.fillRect(0, 494, 256, 18);
  g.fillStyle = "#ffffff"; g.fillRect(100, 140, 56, 230);
});
const hallTex = () => ctex("vabHall", 512, 512, (g) => {
  g.fillStyle = "#f2f1ec"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#c9cbd2"; for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 12, 512);
  g.fillStyle = "#8d96a8"; g.fillRect(180, 120, 150, 392);
});
const goldTex = () => ctex("goldFoil", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, "#f7c64a"); gr.addColorStop(0.5, "#e2a62a"); gr.addColorStop(1, "#f3bb3e"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) { g.strokeStyle = r() > 0.5 ? "rgba(255,240,170,0.6)" : "rgba(150,90,10,0.35)"; g.lineWidth = 1 + r() * 3; let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = "rgba(120,70,10,0.6)"; g.lineWidth = 6; g.strokeRect(3, 3, 506, 506);
});
const cellTex = () => ctex("solarCells", 512, 256, (g) => {
  g.fillStyle = "#c9ced8"; g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 16; x++) for (let y = 0; y < 8; y++) { g.fillStyle = (x + y) % 3 ? "#2b4f9e" : "#2f58ab"; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); }
  g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, 0, 512, 60);
});
const marsTex = () => ctex("marsGlobe", 2048, 1024, (g, r) => {
  g.fillStyle = "#cf6a34"; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 70; i++) { const x = r() * 2048, y = 220 + r() * 600, rx = 60 + r() * 220, ry = 30 + r() * 90;
    g.fillStyle = r() > 0.5 ? "rgba(150,60,30,0.45)" : "rgba(230,140,80,0.35)"; g.beginPath(); g.ellipse(x, y, rx, ry, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(120,45,25,0.7)"; g.lineWidth = 16; g.beginPath(); g.moveTo(700, 560); g.bezierCurveTo(850, 540, 1000, 600, 1180, 570); g.stroke();   // a long canyon
  for (let i = 0; i < 260; i++) { const x = r() * 2048, y = 120 + r() * 780, rr = 4 + Math.pow(r(), 3) * 40;
    g.fillStyle = "rgba(140,55,28,0.5)"; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    g.strokeStyle = "rgba(245,170,110,0.6)"; g.lineWidth = Math.max(1, rr / 6); g.beginPath(); g.arc(x - rr * 0.15, y - rr * 0.15, rr, 3.4, 5.6); g.stroke(); }
  for (const [x, y, rr] of [[480, 380, 50], [380, 330, 34], [560, 450, 30]]) { g.fillStyle = "rgba(205,110,60,1)"; g.beginPath(); g.arc(x, y, rr * 1.6, 0, 7); g.fill(); g.fillStyle = "rgba(160,70,35,1)"; g.beginPath(); g.arc(x, y, rr * 0.4, 0, 7); g.fill(); }
  const cap = (y0: number, y1: number) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, "rgba(255,250,245,1)"); gr.addColorStop(1, "rgba(255,250,245,0)"); g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), 2048, Math.abs(y1 - y0)); };
  cap(0, 70); cap(1024, 970);
});
const earthTex = () => ctex("earthGlobe", 1024, 512, (g, r) => {
  g.fillStyle = "#2f7fd6"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 18; i++) { g.fillStyle = r() > 0.3 ? "#5fb04a" : "#c9b26a"; g.beginPath(); g.ellipse(r() * 1024, 120 + r() * 280, 40 + r() * 110, 30 + r() * 70, r() * 3, 0, 7); g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.8)"; for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(r() * 1024, r() * 512, 30 + r() * 60, 8 + r() * 10, 0, 0, 7); g.fill(); }
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1024, 26); g.fillRect(0, 486, 1024, 26);
});
const carpetTex = () => ctex("carpet", 512, 512, (g, r) => {
  g.fillStyle = "#5d6a86"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = jit(r, "#56627e", 0.08, 6, 0.1); g.fillRect(r() * 512, r() * 512, 2, 2); }
  g.strokeStyle = "rgba(40,48,70,0.4)"; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.strokeRect(k * 128, 0, 128, 512); }
});
const wallTex = (key: string, base: string, stripe: string) => ctex(key, 512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.fillStyle = stripe; g.fillRect(0, 300, 512, 26); g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(0, 326, 512, 186);
  g.fillStyle = "rgba(255,255,255,0.12)"; for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 3, 300);
});
/** wall screen A: dark code panel, coloured code lines + a little "puff log" chart */
const screenA = () => ctex("screenA", 1024, 512, (g, r) => {
  g.fillStyle = "#13202e"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#2a3d52"; g.fillRect(0, 0, 1024, 40);
  for (const [i, c] of ["#ff6a5a", "#ffd23a", "#59d06a"].entries()) { g.fillStyle = c; g.beginPath(); g.arc(24 + i * 30, 20, 9, 0, 7); g.fill(); }
  for (let y = 70; y < 480; y += 26) { let x = 30 + (r() * 3 | 0) * 30; while (x < 560) { const w = 30 + r() * 110; g.fillStyle = ["#7fd0ff", "#ffcf6a", "#c59cff", "#9ae68a", "#e8eef5"][(r() * 5) | 0]; g.fillRect(x, y, w, 12); x += w + 14; } }
  g.strokeStyle = "#3b5878"; g.lineWidth = 3; g.strokeRect(620, 80, 370, 380);
  for (let i = 0; i < 9; i++) { const h = 40 + r() * 220; g.fillStyle = "#ffb03a"; g.fillRect(645 + i * 38, 440 - h, 24, h); }
});
/** wall screen B: dark navy orbit map — Earth, Mars, a dotted path */
const screenB = () => ctex("screenB", 1024, 512, (g, r) => {
  g.fillStyle = "#0c1a3a"; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = "rgba(90,140,220,0.25)"; g.lineWidth = 2; for (let x = 0; x < 1024; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } for (let y = 0; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  for (let i = 0; i < 80; i++) { g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(r() * 1024, r() * 512, 2, 2); }
  g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(512, 256, 26, 0, 7); g.fill();
  g.strokeStyle = "rgba(160,200,255,0.5)"; g.lineWidth = 3; for (const rr of [140, 230]) { g.beginPath(); g.arc(512, 256, rr, 0, 7); g.stroke(); }
  g.fillStyle = "#4f9cf0"; g.beginPath(); g.arc(512 + 140 * Math.cos(2.3), 256 + 140 * Math.sin(2.3), 16, 0, 7); g.fill();
  g.fillStyle = "#e0703a"; g.beginPath(); g.arc(512 + 230 * Math.cos(-0.5), 256 + 230 * Math.sin(-0.5), 14, 0, 7); g.fill();
  g.setLineDash([12, 10]); g.strokeStyle = "#7cf08a"; g.lineWidth = 5; g.beginPath(); g.moveTo(512 + 140 * Math.cos(2.3), 256 + 140 * Math.sin(2.3));
  g.bezierCurveTo(300, 60, 640, 20, 512 + 230 * Math.cos(-0.5), 256 + 230 * Math.sin(-0.5)); g.stroke(); g.setLineDash([]);
});
const monitorTex = (key: string, warm: boolean) => ctex(key, 256, 160, (g, r) => {
  g.fillStyle = warm ? "#1a2533" : "#0d1c3c"; g.fillRect(0, 0, 256, 160);
  for (let y = 14; y < 150; y += 14) { const w = 40 + r() * 170; g.fillStyle = warm ? ["#ffcf6a", "#7fd0ff", "#9ae68a"][(r() * 3) | 0] : ["#7cf08a", "#9fc4ff", "#ffffff"][(r() * 3) | 0]; g.fillRect(12, y, w, 6); }
});
const tileTex = () => ctex("kitTile", 512, 512, (g) => {
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { g.fillStyle = (x + y) % 2 ? "#e9e2d2" : "#9fb4c8"; g.fillRect(x * 64, y * 64, 64, 64); }
});
const kitWallTex = () => ctex("kitWall", 512, 512, (g) => {
  g.fillStyle = "#f3e7c9"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(170,150,110,0.45)"; g.lineWidth = 3; for (let x = 0; x <= 512; x += 64) for (let y = 0; y <= 512; y += 64) g.strokeRect(x, y, 64, 64);
});
const frostTex = (key: string, base: string, drip: string) => ctex(key, 512, 128, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 128);
  g.fillStyle = drip; g.fillRect(0, 0, 512, 34); for (let x = 0; x < 512; x += 40) { g.beginPath(); g.ellipse(x + 20, 34, 14, 22 + (x % 3) * 8, 0, 0, Math.PI); g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(0, 90, 512, 6);
});

// ---------------- builders ----------------
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 3) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = Math.min(fw.length(), 60);
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};



// ---------------- shakuntala textures ----------------
const floorTex = () => ctex("hallFloor", 512, 512, (g, r) => {
  g.fillStyle = "#b07a4a"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) { g.fillStyle = jit(r, "#9a6a3e", 0.06, 6, 0.1); g.fillRect(0, y, 512, 30); g.fillStyle = "rgba(60,36,20,0.5)"; g.fillRect(0, y + 30, 512, 2); for (let x = (y / 32) % 2 ? 0 : 128; x < 512; x += 256) g.fillRect(x, y, 2, 32); }
});
const wallTexS = (key: string, base: string, line: string) => ctex(key, 256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.fillStyle = line; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 4, 256); g.fillRect(0, 180, 256, 8); });
const brickTex = () => ctex("brickL", 256, 256, (g, r) => {
  g.fillStyle = "#e8dcc8"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < 256; x += 32) { g.fillStyle = jit(r, "#a8523a", 0.08, 8, 0.12); g.fillRect(x + 1, y + 1, 30, 14); }
});
const roadTex = () => ctex("roadL", 512, 512, (g) => { g.fillStyle = "#5a5c66"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#f2f2f2"; for (let x = 0; x < 512; x += 128) g.fillRect(x, 250, 70, 12); });
const smoothT = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** draw text lines on a board canvas */
const drawBoard = (g: CanvasRenderingContext2D, a: number, ans: number, tick: boolean) => {
  g.fillStyle = "#1f3a32"; g.fillRect(0, 0, 1024, 640);
  g.strokeStyle = "#8a6a48"; g.lineWidth = 28; g.strokeRect(14, 14, 996, 612);
  g.fillStyle = "#f4f1e6"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 78px 'Courier New', monospace";
  g.fillText(NUM_A.slice(0, a), 512, 120); if (a >= 17) { g.fillText("× " + NUM_B, 512, 220); g.fillRect(150, 282, 724, 8); }
  g.fillStyle = "#ffe27a"; g.font = "bold 50px 'Courier New', monospace";
  if (ans > 0) { g.fillText(ANSWER.slice(0, Math.min(15, ans)), 512, 380); if (ans > 15) g.fillText(ANSWER.slice(15, ans), 512, 450); }
  if (tick) { g.strokeStyle = "#5ee06a"; g.lineWidth = 34; g.lineCap = "round"; g.beginPath(); g.moveTo(800, 520); g.lineTo(860, 580); g.lineTo(970, 470); g.stroke(); }
};
const CHUNKS = ["7,686", "369", "774", "870"];
export class World {
  root = new THREE.Group();
  hall = new THREE.Group(); lon = new THREE.Group(); home = new THREE.Group(); num = new THREE.Group();
  private boardCv = document.createElement("canvas"); private boardTex!: THREE.CanvasTexture; private boardKey = "";
  private lights: THREE.Mesh[] = []; private screen!: THREE.Mesh; private reels: THREE.Mesh[] = [];
  private bus!: THREE.Group; private big!: THREE.Mesh; private chunks: THREE.Mesh[] = []; private spot!: THREE.Mesh;
  private pool = new Pool();
  private actors: Record<string, Actor[]> = { body: [], yak: [], lit: [] };
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    R.add(this.hall, this.lon, this.home, this.num);
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(7500, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    setSight(sightLines());
    this.buildHall(); this.buildLondon(); this.buildHome(); this.buildNum();
    void kit;
    setSight([]);
  }

  private buildHall() {
    const Gp = this.hall, b = new Batch();
    b.add(quad(V(-12, 0, 10), V(12, 0, 10), V(12, 0, -7), V(-12, 0, -7), 6, 4), lam("hallFloorM", () => ({ map: floorTex() })));
    const wall = lam("hallWall", () => ({ map: wallTexS("hallWallT", "#e9dcc0", "#d6c6a4") }));
    b.add(boxGeo(V(-12, 0, -7.4), V(12, 7, -7)), wall);
    b.add(boxGeo(V(-12.4, 0, -7.4), V(-12, 7, 10)), wall); b.add(boxGeo(V(12, 0, -7.4), V(12.4, 7, 10)), wall);
    // stage platform at the back + curtains at the sides
    b.add(boxGeo(V(-8, 0, -7), V(8, 0.05, -1.6)), lam("stageM", () => ({ color: "#8a5a3a" })));
    const cur = lam("curtainM", () => ({ color: "#9e2a3a" }));
    for (const x of [-9.2, 9.2]) for (let k = 0; k < 5; k++) b.add(new THREE.CylinderGeometry(0.28, 0.32, 6.8, 10).translate(x + (x < 0 ? 1 : -1) * k * 0.5, 3.4, -6.6), cur);
    // windows high on the side walls
    for (const z of [-4, 0, 4]) for (const x of [-11.98, 11.98]) b.add(boxGeo(V(x - 0.02, 3.6, z - 0.9), V(x + 0.02, 5.6, z + 0.9)), lam("hallWin", () => ({ color: "#bfe0f2" })));
    // the computer: 3 cabinets with tape reels + a console + a printer
    const cab = lam("cabM", () => ({ color: "#d8d2c2" })), cabD = lam("cabD", () => ({ color: "#5a6a7a" }));
    for (let k = 0; k < 3; k++) { const x0 = 1.2 + k * 0.85; b.add(boxGeo(V(x0, 0, -4.6), V(x0 + 0.8, 2.1, -3.8)), cab); b.add(boxGeo(V(x0 + 0.05, 1.75, -3.79), V(x0 + 0.75, 2.0, -3.78)), cabD); }
    b.add(boxGeo(V(3.9, 0, -4.2), V(5.1, 0.85, -3.4)), cab); b.add(boxGeo(V(3.95, 0.85, -4.2), V(5.05, 1.25, -3.85)), cabD);
    b.add(boxGeo(V(-0.4, 0, -4.3), V(0.6, 0.9, -3.6)), cab); // printer
    // ceiling (does not cast shadows: added separately below)
    b.build(Gp);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(26, 18).rotateX(Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ color: "#d9cdb4" })));
    ceil.position.set(0, 7, 1.5); ceil.castShadow = false; ceil.receiveShadow = false; Gp.add(ceil);
    const blk = new THREE.MeshBasicMaterial({ color: "#2a2a30" });
    for (let k = 0; k < 3; k++) for (const dy of [1.35, 0.75]) {
      const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 20).rotateX(Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ color: "#3a3a42" })));
      rl.position.set(1.6 + k * 0.85, dy, -3.77); Gp.add(rl); this.reels.push(rl);
      const hub = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.01), blk); hub.position.set(1.6 + k * 0.85, dy, -3.74); Gp.add(hub); this.reels.push(hub);
    }
    const cols = ["#ff4a3a", "#ffd23a", "#4ae06a", "#4ab0ff"];
    for (let i = 0; i < 18; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % 4]).multiplyScalar(1.6) }));
      l.position.set(1.3 + (i % 9) * 0.27, 1.82 + Math.floor(i / 9) * 0.1, -3.775); l.layers.set(NOINK); Gp.add(l); this.lights.push(l); }
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.2, 0.5) }));
    this.screen.position.set(4.5, 1.06, -3.84); this.screen.layers.set(NOINK); Gp.add(this.screen);
    // the board on the back wall
    this.boardCv.width = 1024; this.boardCv.height = 640;
    this.boardTex = new THREE.CanvasTexture(this.boardCv); this.boardTex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.875), new THREE.MeshBasicMaterial({ map: this.boardTex }));
    board.position.set(0.8, 3.7, -6.98); board.layers.set(NOINK); Gp.add(board);
    // a soft spotlight cone (shot 10)
    this.spot = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6.5, 32, 1, true).translate(0, -3.25, 0), new THREE.MeshBasicMaterial({ color: "#fff2c8", transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
    this.spot.position.set(-1.2, 6.9, -2.6); this.spot.layers.set(NOINK); Gp.add(this.spot);
    Gp.visible = false;
  }

  private buildLondon() {
    const Gp = this.lon, b = new Batch(), [ox, , oz] = LON;
    const P = (x: number, y: number, z: number) => V(ox + x, y, oz + z);
    b.add(quad(P(-60, 0, 30), P(60, 0, 30), P(60, 0, -4), P(-60, 0, -4), 8, 3), lam("roadM", () => ({ map: roadTex() })));
    b.add(boxGeo(P(-60, 0, -8), P(60, 0.15, -4)), lam("paveM", () => ({ color: "#bdb8ae" })));
    const fac = [lam("brickM", () => ({ map: brickTex() })), lam("stoneM", () => ({ color: "#e8e2d2" })), lam("creamM", () => ({ color: "#f2e6c8" }))];
    for (let k = 0; k < 9; k++) { const x0 = -30 + k * 6.5, h = 9 + (k % 3) * 2;
      b.add(boxGeo(P(x0, 0, -16), P(x0 + 6.3, h, -8)), fac[k % 3]);
      for (let fl = 0; fl < 3; fl++) for (let w = 0; w < 3; w++) b.add(boxGeo(P(x0 + 0.8 + w * 1.9, 2.4 + fl * 2.6, -7.99), P(x0 + 1.9 + w * 1.9, 4.0 + fl * 2.6, -7.95)), lam("winL", () => ({ color: "#4a6a8a" })));
      b.add(boxGeo(P(x0 - 0.1, h, -16.1), P(x0 + 6.4, h + 0.4, -7.8)), lam("corniceL", () => ({ color: "#d8d0c0" }))); }
    // a clock tower behind
    b.add(boxGeo(P(3, 0, -30), P(7, 34, -26)), lam("towerM", () => ({ color: "#d9b878" })));
    b.add(new THREE.ConeGeometry(3.2, 7, 4).rotateY(Math.PI / 4).translate(ox + 5, 37.5, oz - 28), lam("towerTop", () => ({ color: "#3f5a52" })));
    const face = new THREE.CircleGeometry(1.4, 32).translate(ox + 5, 29, oz - 25.95);
    b.add(face, lam("clockFace", () => ({ color: "#f6f0dc" })));
    b.add(boxGeo(P(4.95, 29, -25.9), P(5.05, 30.1, -25.85)), lam("hand", () => ({ color: "#222" }))); b.add(boxGeo(P(5, 28.95, -25.9), P(5.8, 29.05, -25.85)), lam("hand", () => ({ color: "#222" })));
    // lamp posts + a phone box
    for (let k = 0; k < 6; k++) { const x = -20 + k * 8; b.add(new THREE.CylinderGeometry(0.06, 0.08, 4, 8).translate(ox + x, 2, oz - 4.6), lam("lampP", () => ({ color: "#2a2a30" }))); b.add(new THREE.SphereGeometry(0.22, 10, 8).translate(ox + x, 4.1, oz - 4.6), lam("lampG", () => ({ color: "#fff2c8" }))); }
    b.add(boxGeo(P(-6.5, 0.15, -6.4), P(-5.6, 2.6, -5.5)), lam("phoneBox", () => ({ color: "#c82a2a" })));
    b.build(Gp);
    // a red double-decker bus (local +x forward)
    const bus = new THREE.Group(), red = twoTone(new THREE.MeshLambertMaterial({ color: "#d42a2a" })), win = new THREE.MeshBasicMaterial({ color: "#2f3e4e" }), tyre = twoTone(new THREE.MeshLambertMaterial({ color: "#222" }));
    const body = new THREE.Mesh(new RoundedBoxGeometry(8, 4.2, 2.5, 3, 0.25), red); body.position.y = 2.5; bus.add(body);
    for (const y of [2.1, 3.7]) for (const z of [-1.26, 1.26]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.7), win); w.position.set(0, y, z); w.rotation.y = z < 0 ? Math.PI : 0; bus.add(w); }
    for (const x of [-2.6, 2.6]) for (const z of [-1.1, 1.1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 16).rotateX(Math.PI / 2), tyre); t.position.set(x, 0.5, z); bus.add(t); }
    bus.traverse((o) => { o.castShadow = true; }); Gp.add(bus); this.bus = bus;
    Gp.visible = false;
  }

  private buildHome() {
    const Gp = this.home, b = new Batch(), [ox, , oz] = HOME;
    const P = (x: number, y: number, z: number) => V(ox + x, y, oz + z);
    b.add(quad(P(-30, 0, 20), P(50, 0, 20), P(50, 0, -40), P(-30, 0, -40), 20, 15), lam("dirtM", () => ({ color: "#d8b07a" })));
    // the school: white building with a blue band, a boundary wall and a gate
    b.add(boxGeo(P(-5, 0, -12), P(5, 3.4, -9)), lam("schoolW", () => ({ color: "#f4f0e6" })));
    b.add(boxGeo(P(-5.02, 2.3, -9.02), P(5.02, 2.7, -8.98)), lam("schoolB", () => ({ color: "#3f7ac2" })));
    for (let k = 0; k < 4; k++) b.add(boxGeo(P(-4 + k * 2.4, 0.9, -8.99), P(-3 + k * 2.4, 2.0, -8.95)), lam("schoolWin", () => ({ color: "#6b4a2e" })));
    const wl = lam("bWall", () => ({ color: "#e0cfa8" }));
    b.add(boxGeo(P(-12, 0, -4.2), P(-1.3, 1.6, -3.8)), wl); b.add(boxGeo(P(1.3, 0, -4.2), P(12, 1.6, -3.8)), wl);
    b.add(boxGeo(P(-1.5, 0, -4.3), P(-1.2, 2.1, -3.7)), wl); b.add(boxGeo(P(1.2, 0, -4.3), P(1.5, 2.1, -3.7)), wl);
    const iron = lam("gateIron", () => ({ color: "#3a4a5a" }));
    for (let k = 0; k < 9; k++) b.add(boxGeo(P(-1.15 + k * 0.29, 0, -4.02), P(-1.1 + k * 0.29, 1.8, -3.98)), iron);
    b.add(boxGeo(P(-1.2, 1.7, -4.03), P(1.2, 1.78, -3.97)), iron); b.add(boxGeo(P(-1.2, 0.3, -4.03), P(1.2, 0.36, -3.97)), iron);
    // the home courtyard at x 20: mud walls, a charpai, a tulsi pot
    const mud = lam("mudH", () => ({ color: "#c98e5a" }));
    b.add(boxGeo(P(14, 0, -3.2), P(26, 3, -2.8)), mud); b.add(boxGeo(P(25.6, 0, -3), P(26, 3, 4)), mud);
    b.add(boxGeo(P(18.6, 0, -2.79), P(19.6, 2.1, -2.75)), lam("doorH", () => ({ color: "#5a3a24" })));
    b.add(boxGeo(P(22.4, 0, -2.2), P(23.4, 0.6, -1.4)), lam("tulsiB", () => ({ color: "#d9a46a" }))); b.add(new THREE.SphereGeometry(0.4, 10, 8).translate(ox + 22.9, 0.95, oz - 1.8), lam("tulsiL", () => ({ color: "#4e8a3e" })));
    b.add(quad(P(18.4, 0.02, 1.4), P(22.0, 0.02, 1.4), P(22.0, 0.02, -1.2), P(18.4, 0.02, -1.2), 1, 1), lam("rugM", () => ({ color: "#c2364a" })));
    const bark = lam("barkH", () => ({ color: "#6b4a34" })), lf = lam("leafH", () => ({ color: "#5d9a48" }));
    for (const [x, z] of [[-9, -7], [9, -6], [13, -6], [28, -6], [30, 2], [-14, -2]]) { b.add(new THREE.CylinderGeometry(0.2, 0.3, 5, 8).translate(ox + x, 2.5, oz + z), bark); b.add(new THREE.SphereGeometry(2, 10, 8).translate(ox + x, 5.4, oz + z), lf); }
    b.build(Gp);
    Gp.visible = false;
  }

  private buildNum() {
    const Gp = this.num, [ox, , oz] = NUM;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ color: "#2a3a6a" })));
    floor.position.set(ox, 0, oz); floor.receiveShadow = true; Gp.add(floor);
    const tex = (txt: string, w: number) => { const c = document.createElement("canvas"); c.width = w; c.height = 128; const g = c.getContext("2d")!;
      g.fillStyle = "#fff4d6"; g.fillRect(0, 0, w, 128); g.strokeStyle = "#2a2a30"; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, 120);
      g.fillStyle = "#1f2a4a"; g.font = "bold 92px 'Courier New', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, 68);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const side = twoTone(new THREE.MeshLambertMaterial({ color: "#f2d27a" }));
    const mk = (txt: string, w: number) => { const fm = twoTone(new THREE.MeshLambertMaterial({ map: tex(txt, Math.round(w * 400)) }));
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, 0.42), [side, side, side, side, fm, side]); m.castShadow = true; Gp.add(m); return m; };
    this.big = mk(NUM_A, 3.0);
    CHUNKS.forEach((c) => this.chunks.push(mk(c, c.length * 0.2 + 0.12)));
    Gp.visible = false;
  }

  /** camera-relative sun, frozen per shot */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(160);
    const el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(kind: string, i: number) {
    const list = this.actors[kind];
    while (list.length <= i) list.push(new Actor(this.root, kind === "body" ? undefined : kind === "yak" ? YAKG : AMMO));
    return list[i];
  }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = SHOTS[id - 1], tt = f / FPS;
    const L = LIGHTS[s.light];
    // ---- sets ----
    const pl = s.place;
    this.hall.visible = pl === "hall"; this.lon.visible = pl === "lon"; this.home.visible = pl === "home"; this.num.visible = pl === "num";
    if (pl === "hall") {
      const bd = boardAt(id, tt), key = `${bd.a}|${bd.ans}|${bd.tick}`;
      if (key !== this.boardKey) { this.boardKey = key; drawBoard(this.boardCv.getContext("2d")!, bd.a, bd.ans, bd.tick); this.boardTex.needsUpdate = true; }
      const off = id === 11 && tt >= EV.bijli - 0.05;
      this.lights.forEach((l, i) => { l.visible = !off && Math.sin(tt * (3 + (i % 5)) + i * 1.7) > -0.2; });
      this.screen.visible = !off;
      this.reels.forEach((r, i) => { r.rotation.z = off ? 0 : tt * (i % 2 ? 2.5 : -2.5) * (1 + (i % 3) * 0.2); });
      this.spot.visible = id === 10 || id === 11;
      (this.spot.material as THREE.MeshBasicMaterial).opacity = id === 11 ? 0.05 + 0.06 * smoothT((tt - EV.bijli) / 0.6) : 0.08;
    }
    if (pl === "lon") { const u = (tt - 240 / FPS) / (144 / FPS); this.bus.position.set(LON[0] - 16 + 22 * u, 0, LON[2] - 1.6); this.bus.rotation.y = 0; }
    if (pl === "num") {
      const [ox, , oz] = NUM, sp = smoothT((tt - EV.tod) / 0.5), pt = smoothT((tt - EV.pattern) / 0.7);
      this.big.visible = sp < 0.02; this.big.position.set(ox, 2.9, oz); this.big.rotation.y = 0.06 * Math.sin(tt * 0.8);
      const xs = [-1.18, -0.33, 0.33, 0.95];
      this.chunks.forEach((m, i) => { m.visible = sp >= 0.02;
        const x0 = xs[i] * 0.88, y0 = 2.9, x1 = (i % 2 ? 0.5 : -0.5), y1 = 4.3 - i * 0.62;
        m.position.set(ox + x0 * (1 + 0.35 * sp) * (1 - pt) + x1 * pt, y0 + (i % 2 ? 0.25 : -0.25) * sp * (1 - pt) + (y1 - y0) * pt, oz);
        m.rotation.set(0.2 * sp * (1 - pt) * (i % 2 ? 1 : -1), 0.06 * Math.sin(tt * 0.8 + i), 0); });
    }
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 9500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 95);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog ----
    const su = this.skyMat.uniforms;
    const sky = s.light === "night" ? LOOK.night.sky : s.light === "golden" ? { c: ["#ffd9a8", "#f7b98a", "#d99a9a", "#8a86c4", "#4f5fa8"], e: [0, 4, 12, 26, 55] }
      : { c: ["#c3d6ee", "#a4c4ec", "#6d9fe0", "#4a86d6", "#2f6cc6"], e: [0, 3, 10, 22, 50] };
    sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    if (s.light === "night") { untone("#24366a", this.fog.color); this.fog.near = 60; this.fog.far = 400; }
    else if (s.light === "golden") { untone("#f2c7a0", this.fog.color); this.fog.near = 150; this.fog.far = 1600; }
    else { untone("#c3d6ee", this.fog.color); this.fog.near = 200; this.fog.far = 2200; }
    scene.fog = this.fog; scene.background = null;
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, f, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const count: Record<string, number> = { body: 0, yak: 0, lit: 0 };
    const used: Actor[] = [];
    for (const p of stg.places) {
      const kind = p.geo ?? "body", sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 4))) continue;
      const a = this.actor(kind, count[kind]++);
      const [w, h, k] = p.size;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      if (kind === "lit") {
        a.mesh.quaternion.copy(cam.quaternion);
        const [dw, dh] = p.dims ?? [1, 1];
        a.mesh.scale.set(p.mirror ? -dw : dw, dh, 1);
      } else a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = false;
      used.push(a);
    }
    for (const kind of Object.keys(this.actors)) for (let i = count[kind]; i < this.actors[kind].length; i++) this.actors[kind][i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of stg.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.up) e2.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    void THUMB;
    return focus;
  }
}
