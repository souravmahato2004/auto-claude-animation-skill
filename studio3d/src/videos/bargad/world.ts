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
import { FPS, SHOTS, camAt, ShotDef, EV, THUMB, chotuX, torchUp } from "./story";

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



// ---------------- bargad textures ----------------
const grassTexB = () => ctex("villGrass", 512, 512, (g, r) => {
  g.fillStyle = "#7fa04a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1700; i++) { g.strokeStyle = jit(r, i % 3 ? "#8fb456" : "#6e8e3e", 0.1, 6, 0.1); g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 6); g.stroke(); }
});
const barkTex = () => ctex("banyanBark", 256, 512, (g, r) => {
  g.fillStyle = "#7a5a40"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 70; i++) { g.strokeStyle = jit(r, "#5e4430", 0.1, 6, 0.1); g.lineWidth = 4 + r() * 6; const x = r() * 256; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 512; y += 64) g.lineTo(x + 10 * Math.sin(y * 0.02 + i), y); g.stroke(); }
});
const smoothT = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
type Root = { m: THREE.Mesh; x: number; z: number; top: number; len: number; ph: number };
export class World {
  root = new THREE.Group();
  vil = new THREE.Group();
  private roots: Root[] = [];
  private beam!: THREE.Mesh; private lamps: THREE.Mesh[] = [];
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
    R.add(this.vil);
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
    this.buildVillage(kit);
    setSight([]);
  }

  private buildVillage(kit: Kit) {
    const Gp = this.vil, b = new Batch(), r = rng(41);
    b.add(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lam("grassB", () => ({ map: rep(grassTexB(), 300, 300) })));
    b.add(new THREE.SphereGeometry(1, 32, 12, 0, 6.283, 0, Math.PI / 2).scale(9, 0.5, 9).translate(0, -0.15, 0), lam("moundM", () => ({ color: "#8a9a52" })));
    // a dirt path from the village to the tree
    const dirt = lam("pathB", () => ({ color: "#c9a46e" }));
    for (let k = 0; k < 16; k++) { const x0 = -36 + k * 2.4; b.add(quad(V(x0, 0.02, 6.2 - 0.06 * k), V(x0 + 2.5, 0.02, 6.1 - 0.06 * k), V(x0 + 2.5, 0.02, 3.9 - 0.06 * k), V(x0, 0.02, 4.0 - 0.06 * k), 1, 1), dirt); }
    // the banyan: a thick fluted trunk, big branches, a wide canopy
    const bark = lam("barkB", () => ({ map: barkTex() })), leafA = lam("bLeafA", () => ({ color: "#3f7a3a" })), leafB = lam("bLeafB", () => ({ color: "#4e8a40" })), leafC = lam("bLeafC", () => ({ color: "#2f6a34" }));
    for (let k = 0; k < 6; k++) { const a = k * 1.05; b.add(new THREE.CylinderGeometry(0.55, 0.9, 5.2, 10).translate(Math.cos(a) * 0.55, 2.6, Math.sin(a) * 0.55), bark); }
    const branch = (a: number, len: number, y: number, tilt: number) => { const g2 = new THREE.CylinderGeometry(0.22, 0.42, len, 8).translate(0, len / 2, 0).rotateZ(-Math.PI / 2 + tilt);
      b.add(g2, bark, new THREE.Matrix4().makeRotationY(a).setPosition(0, y, 0)); };
    for (let k = 0; k < 7; k++) branch(k * 0.9 + 0.3, 5 + r() * 2.5, 4.3 + r() * 0.8, 0.12 + r() * 0.15);
    // the owls' branch: towards the camera side (+z), low, at y ~4.6
    b.add(new THREE.CylinderGeometry(0.16, 0.3, 4.6, 8).rotateZ(Math.PI / 2).translate(0.5, 4.45, 2.6), bark);
    for (let k = 0; k < 34; k++) { const a = hh(k, 1) * 6.283, rr = 1.5 + 6.5 * Math.sqrt(hh(k, 2)), y = 6.3 + 1.8 * hh(k, 3) - 0.08 * rr;
      if (Math.cos(a) * 0 + Math.sin(a) * rr > 3.2 && y < 6.6) continue;
      b.add(new THREE.IcosahedronGeometry(2.0 + 1.3 * hh(k, 4), 1).scale(1, 0.62, 1), [leafA, leafB, leafC][k % 3], new THREE.Matrix4().makeTranslation(Math.cos(a) * rr, y + 0.6, Math.sin(a) * rr)); }
    // a few thicker prop-roots (pillars) under the canopy
    for (const [x, z] of [[-4.5, -2.5], [4.8, -1.5], [-3.6, 3.4], [5.4, 3.0]]) b.add(new THREE.CylinderGeometry(0.16, 0.24, 6.4, 6).translate(x, 3.2, z), bark);
    // the village: huts, a well, haystacks
    const mud = lam("mudB", () => ({ color: "#c98e5a" })), thatch = lam("thatchB", () => ({ color: "#c9a24a" }));
    for (const [x, z, w] of [[-31, 0.5, 3.4], [-35.5, 5.2, 3.0], [-28, -3.2, 3.0], [-38, -1.8, 3.2], [-33, 9.2, 3.0], [-26.4, 10.4, 2.8]]) {
      b.add(boxGeo(V(x - w / 2, 0, z - w / 2), V(x + w / 2, 2.2, z + w / 2)), mud); b.add(new THREE.ConeGeometry(w * 0.88, 1.8, 4).rotateY(Math.PI / 4).translate(x, 3.1, z), thatch);
      b.add(boxGeo(V(x - 0.4, 0, z + w / 2), V(x + 0.4, 1.6, z + w / 2 + 0.04)), lam("doorB", () => ({ color: "#4a2e1c" }))); }
    for (const [x, z] of [[-24, -5], [-41, 7]]) b.add(new THREE.ConeGeometry(1.3, 2.2, 10).translate(x, 1.1, z), lam("hay", () => ({ color: "#d9b25a" })));
    const tb = lam("treeB", () => ({ color: "#6b4a34" })), tl = lam("treeL", () => ({ color: "#4e7a3e" }));
    for (let k = 0; k < 40; k++) { const x = -120 + r() * 220, z = (k % 2 ? -1 : 1) * (30 + r() * 60), h = 5 + r() * 4; b.add(new THREE.CylinderGeometry(0.2, 0.3, h, 6).translate(x, h / 2, z), tb); b.add(new THREE.SphereGeometry(2 + r() * 1.5, 10, 8).translate(x, h, z), tl); }
    for (let k = 0; k < 10; k++) b.add(new THREE.SphereGeometry(70 + r() * 40, 18, 10).scale(1.6, 0.25, 1), lam("hillB", () => ({ color: "#6f8a5a" })), new THREE.Matrix4().makeTranslation(-700 + k * 150, 0, -300 - r() * 80));
    void kit; void prop;
    b.build(Gp);
    // hanging aerial roots (thin, they sway) from the canopy
    const rootM = twoTone(new THREE.MeshLambertMaterial({ color: "#8a6a4a" }));
    for (let k = 0; k < 70; k++) { const a = hh(k, 7) * 6.283, rr = 1.6 + 5.6 * Math.sqrt(hh(k, 8)), x = Math.cos(a) * rr, z = Math.sin(a) * rr, top = 5.6 - 0.1 * rr, len = 2.5 + 2.6 * hh(k, 9);
      if (x < -1.8 && x > -6 && z > 2.5) continue; // keep Chotu's spot clear
      if (Math.abs(x - 0.6) < 2.6 && z > 2.0) continue; // keep the owls visible
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, len, 5).translate(0, -len / 2, 0), rootM); m.position.set(x, top, z); m.castShadow = true; Gp.add(m);
      this.roots.push({ m, x, z, top, len, ph: hh(k, 10) * 6.283 }); }
    // the torch beam (a soft cone, apex at the origin, pointing +x locally)
    this.beam = new THREE.Mesh(new THREE.ConeGeometry(1.0, 6, 24, 1, true).translate(0, -3, 0).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#fff4c0", transparent: true, opacity: 0.1, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending }));
    this.beam.layers.set(NOINK); this.beam.visible = false; Gp.add(this.beam);
    // warm windows (night)
    for (const [x, z, w] of [[-31, 0.5, 3.4], [-35.5, 5.2, 3.0], [-33, 9.2, 3.0]]) { const g2 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.45), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.1, 0.5) })); g2.position.set(x + 0.9, 1.3, z + w / 2 + 0.03); g2.layers.set(NOINK); Gp.add(g2); this.lamps.push(g2); }
  }

  /** torch beam from (x, y, z), yaw (rad, 0 = +x), pitch (rad up) */
  private torch(on: boolean, x = 0, y = 0, z = 0, yaw = 0, pitch = 0) {
    this.beam.visible = on; if (!on) return;
    this.beam.position.set(x, y, z); this.beam.rotation.set(0, yaw, pitch, "YZX");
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
    // ---- roots sway, torch, windows ----
    const windK = id === 6 || id === 9 ? 1.0 : 0.35;
    for (const rt of this.roots) { const sw = windK * (0.06 + 0.05 * Math.sin(tt * 0.9 + rt.ph)) * Math.sin(tt * 2.3 + rt.ph); rt.m.rotation.set(sw, 0, sw * 0.7); }
    for (const l of this.lamps) l.visible = s.light === "night";
    if (id === 5) this.torch(true, chotuX(tt) + 0.4, 0.72, 5.05, -0.08, -0.08);
    else if (id === 6) this.torch(true, -4.1, 0.72, 4.5, 0.25 + 0.15 * Math.sin(tt * 1.3), -0.08);
    else if (id === 7 || id === 8) { const u = torchUp(id, tt); this.torch(true, -4.1, 0.72 + 0.35 * u, 4.5, 0.3 + 0.08 * u, -0.08 + 0.7 * u); }
    else if (id === 9) this.torch(true, 0.3, 0.72, 6.05, 0.9, 0.35);
    else this.torch(false);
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
