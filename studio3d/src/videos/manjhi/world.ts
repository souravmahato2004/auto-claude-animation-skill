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
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, AMMO, YAKG } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, EV, THUMB, cutAt, faceX } from "./story";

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



// ---------------- manjhi textures ----------------
const dryTex = () => ctex("dryEarth", 512, 512, (g, r) => {
  g.fillStyle = "#c8a46e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { g.strokeStyle = jit(r, i % 2 ? "#b58f5a" : "#9fae5e", 0.1, 8, 0.12); g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 4 - r() * 5); g.stroke(); }
  for (let i = 0; i < 140; i++) { g.fillStyle = "rgba(140,105,70,0.3)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 14, 3 + r() * 6, 0, 0, 7); g.fill(); }
});
const rockTex = () => ctex("rockFace", 512, 512, (g, r) => {
  g.fillStyle = "#9c8a76"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = jit(r, i % 3 ? "#8a7866" : "#b09e88", 0.08, 6, 0.1); g.beginPath(); const x = r() * 512, y = r() * 512, w = 20 + r() * 60; g.moveTo(x, y); g.lineTo(x + w, y + (r() - 0.5) * 20); g.lineTo(x + w * 0.8, y + 10 + r() * 24); g.lineTo(x - 8, y + 12 + r() * 16); g.fill(); }
  g.strokeStyle = "rgba(60,48,40,0.45)"; g.lineWidth = 3; for (let i = 0; i < 40; i++) { g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 60; y += 10 + r() * 30; g.lineTo(x, y); } g.stroke(); }
});
const mudTex = () => ctex("mudWall", 256, 256, (g, r) => {
  g.fillStyle = "#c98e5a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 300; i++) { g.fillStyle = jit(r, "#b87c4a", 0.08, 6, 0.15); g.fillRect(r() * 256, r() * 256, 4 + r() * 10, 2 + r() * 4); }
  g.fillStyle = "rgba(245,235,215,0.8)"; g.fillRect(0, 200, 256, 10);
});
const fieldTex = () => ctex("greenField", 512, 512, (g, r) => {
  g.fillStyle = "#7fae4a"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 24) { g.fillStyle = "rgba(70,110,40,0.35)"; g.fillRect(0, y, 512, 6); }
  for (let i = 0; i < 1500; i++) { g.strokeStyle = jit(r, "#95c45a", 0.1, 6, 0.1); g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 6); g.stroke(); }
});
const smoothT = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
// route polylines for the top views (village -> town)
const LONG: [number, number][] = [[-19, 5], [-15, 14], [-9, 26], [0, 29], [9, 26], [15, 14], [19, 2], [21, -1]];
const SHORT: [number, number][] = [[-19, 5], [-12, 1.5], [-8, 0], [8, 0], [14, -0.5], [21, -1]];
const sample = (pl: [number, number][], step: number) => {
  const out: [number, number][] = [];
  for (let i = 0; i < pl.length - 1; i++) { const [x0, z0] = pl[i], [x1, z1] = pl[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step)); for (let k = 0; k < n; k++) out.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); }
  out.push(pl[pl.length - 1]); return out;
};
export class World {
  root = new THREE.Group();
  valley = new THREE.Group();
  private plug!: THREE.Mesh;
  private longR: THREE.Mesh[] = []; private shortR: THREE.Mesh[] = []; private longM!: THREE.MeshBasicMaterial; private shortM!: THREE.MeshBasicMaterial;
  private winGlow: THREE.Mesh[] = [];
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
    R.add(this.valley);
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
    this.buildValley(kit);
    setSight([]);
  }

  private buildValley(kit: Kit) {
    const G = this.valley, b = new Batch(), r = rng(21);
    b.add(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lam("dryM", () => ({ map: rep(dryTex(), 300, 300) })));
    // green fields by the village
    for (const [x0, z0, x1, z1] of [[-34, 10, -24, 22], [-34, -14, -25, -2], [-23, 15, -14, 24]]) b.add(quad(V(x0, 0.03, z1), V(x1, 0.03, z1), V(x1, 0.03, z0), V(x0, 0.03, z0), 3, 3), lam("fieldM", () => ({ map: fieldTex() })));
    // the ridge: rock walls along z, a canyon slot at |z| < 1.6 where the plug sits, boulders + peaks on top
    const rock = lam("rockM", () => ({ map: rockTex() })), rock2 = lam("rockM2", () => ({ map: rockTex(), color: "#d8ccbc" }));
    for (const sgn of [-1, 1]) {
      b.add(boxGeo(V(-8, 0, sgn > 0 ? 1.6 : -24), V(8, 7, sgn > 0 ? 24 : -1.6)), rock);
      // jagged blocks on the canyon rims + along the top
      for (let z = 2.2; z < 23; z += 1.7 + r() * 1.4) {
        const zc = sgn * z, h = z < 6 ? 1.2 + r() * 1.6 : 2 + r() * 3.5;
        const w = 1.2 + r() * 1.8, zz = sgn * Math.max(1.6 + w / 2, z);
        for (const xc of [-5 + r() * 2, -1 + r() * 2, 3 + r() * 2]) {
          const g2 = new THREE.DodecahedronGeometry(1, 0).scale(w, h, w);
          b.add(g2, r() > 0.5 ? rock : rock2, new THREE.Matrix4().makeRotationY(r() * 3).setPosition(xc, 7 + h * 0.35, zz)); void zc;
        }
      }
      // big peaks further from the slot
      for (let z = 9; z < 22; z += 4.5) { const h = 9 + r() * 6, w = 4 + r() * 2.5; b.add(new THREE.DodecahedronGeometry(1, 0).scale(w, h, w), rock2, new THREE.Matrix4().makeRotationY(r() * 3).setPosition(-1 + r() * 2, 4 + h * 0.4, sgn * z)); }
      // slope boulders on the west + east faces
      for (let z = 2.8; z < 23; z += 1.6 + r() * 1.8) for (const xs of [-1, 1]) {
        const w = 1.0 + r() * 1.6, zz = sgn * Math.max(1.75 + w, z);
        if (xs < 0 && (sgn > 0 ? z < 19 : z < 9)) continue; // keep the canyon mouth, the ledge and the work area clear
        if (xs > 0 && z < 5) continue;
        b.add(new THREE.DodecahedronGeometry(1, 0).scale(w, 1.6 + r() * 2.4, w), r() > 0.5 ? rock : rock2, new THREE.Matrix4().makeRotationY(r() * 3).setPosition(xs * (8 + w * 0.35), 0.6 + r() * 2.5, zz));
      }
    }
    // the ledge path Falguni walks (west face, shot 4)
    b.add(boxGeo(V(-10.2, 0, 10), V(-8, 2.6, 18)), rock2);
    // the village: mud huts with thatched roofs, a well, neem trees
    const mud = lam("mudM", () => ({ map: mudTex() })), thatch = lam("thatchM", () => ({ color: "#c9a24a" })), door = lam("doorM", () => ({ color: "#5a3a24" }));
    const hut = (x: number, z: number, w: number, d: number, rot = 0) => {
      const m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
      b.add(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, 2.2, d / 2)), mud, m);
      b.add(new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, 1.8, 4, 1).rotateY(Math.PI / 4).scale(w / d > 1 ? 1 : 1, 1, d / w).translate(0, 3.1, 0), thatch, m);
      b.add(boxGeo(V(-0.4, 0, d / 2), V(0.4, 1.6, d / 2 + 0.05)), door, m);
    };
    for (const [x, z, w, d, ro] of [[-19.6, 1.4, 3.6, 3.0, 0], [-24, 4.5, 3.2, 3.2, 0.3], [-22.5, -2.5, 3.0, 2.8, -0.2], [-15.5, 11.5, 3.4, 3.0, 0.5], [-26.5, 11, 3.0, 3.0, 0.1], [-21, 14.5, 3.2, 2.8, -0.3], [-28, -6, 3.0, 3.0, 0.2], [-16.5, -6.5, 3.0, 2.6, 0]]) hut(x, z, w, d, ro);
    b.add(boxGeo(V(-19.65, 0, 4.7), V(-19.15, 0.45, 5.1)), mud); // the step the diya sits on
    b.add(new THREE.CylinderGeometry(0.9, 1.0, 0.8, 16), lam("wellM", () => ({ color: "#b9b2a6" })), new THREE.Matrix4().makeTranslation(-21.5, 0.4, 8.5));
    const bark = lam("neemBark", () => ({ color: "#6b4a34" })), leaf = lam("neemLeaf", () => ({ color: "#5d9a48" })), leaf2 = lam("neemLeaf2", () => ({ color: "#4e8a3e" }));
    const tree = (x: number, z: number, h: number) => {
      b.add(new THREE.CylinderGeometry(0.16 * h / 6, 0.28 * h / 6, h, 8), bark, new THREE.Matrix4().makeTranslation(x, h / 2, z));
      for (let k = 0; k < 5; k++) { const a = k * 1.3 + x, rr = (1.4 + r() * 1.0) * h / 6; b.add(new THREE.SphereGeometry(rr, 10, 8), k % 2 ? leaf : leaf2, new THREE.Matrix4().makeTranslation(x + Math.cos(a) * 1.2 * h / 6, h * (0.9 + 0.1 * Math.sin(k)), z + Math.sin(a) * 1.2 * h / 6)); }
    };
    for (const [x, z] of [[-23, 8], [-18, 21], [-27, 1], [-14, -9], [-31, -9]]) tree(x, z, 6 + r() * 2);
    for (let k = 0; k < 18; k++) tree(-80 + r() * 160, 40 + r() * 40, 6 + r() * 3);
    for (let k = 0; k < 18; k++) tree(-80 + r() * 160, -40 - r() * 40, 6 + r() * 3);
    // the town east: houses, a market strip + the hospital (white, red cross)
    const cols = ["#e8d6b0", "#d9a77a", "#c9d6e0", "#e3c06a", "#d98a6a", "#b9cfa8"];
    for (let k = 0; k < 16; k++) { const x = 15 + (k % 4) * 4 + r() * 1.2, z = -14 + Math.floor(k / 4) * 7.5 + r() * 1.5; if (Math.abs(z + 1.5) < 4.5 && x < 26) continue;
      const h = 3 + r() * 4; b.add(boxGeo(V(x - 1.5, 0, z - 1.5), V(x + 1.5, h, z + 1.5)), lam("town" + (k % 6), () => ({ color: cols[k % 6] })));
      b.add(boxGeo(V(x - 1.6, h, z - 1.6), V(x + 1.6, h + 0.25, z + 1.6)), lam("townTop", () => ({ color: "#f2ede2" }))); }
    b.add(boxGeo(V(19.5, 0, -5), V(26, 5, 1.5)), lam("hospW", () => ({ color: "#f6f4ee" })));
    b.add(boxGeo(V(19.4, 5, -5.1), V(26.1, 5.3, 1.6)), lam("hospTrim", () => ({ color: "#5aa0c8" })));
    const red = lam("crossRed", () => ({ color: "#e2302c" }));
    b.add(boxGeo(V(19.35, 2.9, -2.3), V(19.45, 4.5, -1.7)), red); b.add(boxGeo(V(19.35, 3.4, -2.8), V(19.45, 4.0, -1.2)), red);
    b.add(boxGeo(V(21.8, 5.3, -2.6), V(23.8, 5.36, -1.0)), red); b.add(boxGeo(V(22.4, 5.3, -3.6), V(23.2, 5.36, 0.0)), red);
    for (const z of [-4.2, -0.2, 0.8]) b.add(boxGeo(V(19.38, 1.2, z - 0.3), V(19.45, 2.2, z + 0.3)), lam("winBlue", () => ({ color: "#9ec8e8" })));
    // distant hills
    for (let k = 0; k < 12; k++) b.add(new THREE.SphereGeometry(60 + r() * 40, 18, 10).scale(1.6, 0.25, 1), lam("hillM", () => ({ color: "#9fae7a" })), new THREE.Matrix4().makeTranslation(-600 + k * 110, 0, -320 - r() * 80));
    for (let k = 0; k < 8; k++) b.add(new THREE.SphereGeometry(60 + r() * 40, 18, 10).scale(1.6, 0.22, 1), lam("hillM", () => ({ color: "#9fae7a" })), new THREE.Matrix4().makeTranslation(-400 + k * 110, 0, 320 + r() * 80));
    void kit; void prop;
    b.build(G);
    // the plug: the rock where the path is cut (west face moves east as the work goes on)
    this.plug = new THREE.Mesh(new THREE.BoxGeometry(1, 7, 3.2).translate(0.5, 3.5, 0), twoTone(new THREE.MeshLambertMaterial({ map: rockTex() })));
    this.plug.castShadow = true; this.plug.receiveShadow = true; G.add(this.plug);
    // night: warm windows in the village
    for (const [x, z] of [[-19.6, 2.95], [-24, 6.15], [-15.5, 13.05]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.1, 0.5) })); w.position.set(x + 0.9, 1.3, z + 0.02); w.layers.set(NOINK); G.add(w); this.winGlow.push(w); }
    // routes for the top views (drawn on top of everything)
    this.longM = new THREE.MeshBasicMaterial({ color: "#e2302c", transparent: true, depthTest: false });
    this.shortM = new THREE.MeshBasicMaterial({ color: "#3fd06a", transparent: true, depthTest: false });
    const seg = new THREE.BoxGeometry(1, 0.1, 1.1);
    for (const [pl, list, m] of [[LONG, this.longR, this.longM], [SHORT, this.shortR, this.shortM]] as const) {
      const pts = sample(pl as [number, number][], 0.9);
      for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
        const s2 = new THREE.Mesh(seg, m); s2.position.set((x0 + x1) / 2, 0.4, (z0 + z1) / 2); s2.scale.set(Math.hypot(x1 - x0, z1 - z0) + 0.25, 1, 1); s2.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
        s2.renderOrder = 5; s2.layers.set(NOINK); s2.visible = false; G.add(s2); (list as THREE.Mesh[]).push(s2); }
    }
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
    // ---- the plug + routes ----
    const cut = cutAt(id, tt), fx0 = faceX(cut), w = 8 - fx0;
    this.plug.visible = w > 0.05; this.plug.position.set(fx0, 0, 0); this.plug.scale.set(Math.max(0.05, w), 1, 1);
    const top = id === 3 || id === 10;
    const lp = id === 3 ? smoothT((tt - EV.aspataal) / (EV.ghoomna - EV.aspataal)) : id === 10 ? 1 : 0;
    const sp = id === 10 ? smoothT((tt - EV.km15 + 0.3) / 0.9) : 0;
    this.longR.forEach((m, i) => { m.visible = top && i < lp * this.longR.length; });
    this.shortR.forEach((m, i) => { m.visible = top && i < sp * this.shortR.length; });
    this.longM.opacity = 1 - 0.75 * sp;
    for (const g of this.winGlow) g.visible = s.light === "night";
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
