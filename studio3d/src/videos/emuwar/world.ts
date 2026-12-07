// Emu War world: FARM (origin: Western Australian wheat farm, fence, farmhouse, windmill, gum trees, the army truck + guns),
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
import { FPS, SHOTS, camAt, ShotDef, FARM, KIT, EV, THUMB, truckAt, gunsAt, marbleAt, MARBLES } from "./story";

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



// ---------------- emu war textures ----------------
const dryTex = () => ctex("dryGrass", 512, 512, (g, r) => {
  g.fillStyle = "#c9b06a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) { g.strokeStyle = jit(r, "#b89c58", 0.1, 8, 0.12); g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 5 - r() * 6); g.stroke(); }
  for (let i = 0; i < 120; i++) { g.fillStyle = "rgba(150,110,70,0.35)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 14, 3 + r() * 6, 0, 0, 7); g.fill(); }
});
const wheatTex = () => ctex("wheatField", 512, 512, (g, r) => {
  g.fillStyle = "#e3b94a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.strokeStyle = jit(r, i % 3 ? "#d4a43a" : "#f2d27a", 0.08, 6, 0.1); g.lineWidth = 2.5; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 8 - r() * 8); g.stroke(); }
});
const barnTex = () => ctex("tinWall", 256, 256, (g) => {
  g.fillStyle = "#e8e2d2"; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(120,110,95,0.35)"; for (let x = 0; x < 256; x += 16) g.fillRect(x, 0, 3, 256);
});
/** the farm + kitchen sets */
const smoothT = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
export class World {
  root = new THREE.Group();
  farm = new THREE.Group(); kitchen = new THREE.Group();
  private truck!: THREE.Group; private truckGun!: THREE.Group; private wheels: THREE.Mesh[] = [];
  private guns: THREE.Group[] = []; private fenceBreak!: THREE.Group; private mill!: THREE.Group;
  private marbles: THREE.Mesh[] = [];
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
    R.add(this.farm, this.kitchen);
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
    this.buildFarm(kit);
    this.buildKitchen();
    setSight([]);
  }

  /** a Lewis-style machine gun on a tripod, pointing along +z (local), ~1 m long */
  private gunMesh() {
    const g = new THREE.Group(), dk = twoTone(new THREE.MeshLambertMaterial({ color: "#3b3f3a" })), wd = twoTone(new THREE.MeshLambertMaterial({ color: "#7a5230" }));
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 14).rotateX(Math.PI / 2), dk); shroud.position.set(0, 0.95, 0.25); g.add(shroud);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 8).rotateX(Math.PI / 2), dk); barrel.position.set(0, 0.95, 0.75); g.add(barrel);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 20), dk); drum.position.set(0, 1.06, 0.0); g.add(drum);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.4), wd); stock.position.set(0, 0.92, -0.3); g.add(stock);
    for (const a of [0, 2.1, 4.2]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), dk); leg.position.set(Math.sin(a) * 0.25, 0.45, 0.1 + Math.cos(a) * 0.25); leg.rotation.set(Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); g.add(leg); }
    g.traverse((o) => { o.castShadow = true; });
    return g;
  }

  private buildFarm(kit: Kit) {
    const G = this.farm, b = new Batch(), r = rng(9);
    b.add(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lam("dryM", () => ({ map: rep(dryTex(), 300, 300) })));
    b.add(quad(V(-200, 0.03, -3.6), V(18, 0.03, -3.6), V(18, 0.03, -160), V(-200, 0.03, -160), 40, 30), lam("wheatM", () => ({ map: wheatTex() })));
    // crop rows: low golden ridges (cast + catch ink lines)
    const row = lam("wheatRow", () => ({ map: wheatTex() }));
    for (let z = -5; z > -150; z -= 1.6) b.add(boxGeo(V(-200, 0, z - 0.35), V(18, 0.55 + 0.1 * Math.sin(z), z + 0.35)), row);
    // fence along z = -3 (posts + two wires), a breakable piece at x 1..7
    const post = lam("fencePost", () => ({ color: "#8a6a48" })), wire = lam("fenceWire", () => ({ color: "#5c5650" }));
    for (let x = -60; x <= 18; x += 2.5) { if (x > 0.5 && x < 7.5) continue; b.add(boxGeo(V(x - 0.07, 0, -3.07), V(x + 0.07, 1.15, -2.93)), post); }
    for (const y of [0.6, 1.0]) { b.add(boxGeo(V(-60, y - 0.015, -3.01), V(0.5, y + 0.015, -2.99)), wire); b.add(boxGeo(V(7.5, y - 0.015, -3.01), V(18, y + 0.015, -2.99)), wire); }
    // the farmhouse (tin roof, verandah) + a shed, right of the field
    b.add(boxGeo(V(22, 0, -16), V(32, 3.2, -8)), lam("houseW", () => ({ map: barnTex() })));
    const roof = new THREE.CylinderGeometry(0.01, 6.6, 2.0, 4, 1).rotateY(Math.PI / 4).scale(1.1, 1, 0.85);
    b.add(roof, lam("roofRed", () => ({ color: "#b84a32" })), new THREE.Matrix4().makeTranslation(27, 4.2, -12));
    b.add(boxGeo(V(23.5, 0, -8.2), V(25, 2.2, -8.1)), lam("doorBrown", () => ({ color: "#6b4a2e" })));
    for (const x of [27, 30]) b.add(boxGeo(V(x, 1.2, -8.06), V(x + 1.2, 2.2, -7.98)), lam("winBlue", () => ({ color: "#9ec8e8" })));
    b.add(boxGeo(V(36, 0, -30), V(44, 3.6, -22)), lam("shedW", () => ({ color: "#a8a49a" })));
    // gum trees + distant hills
    const bark = lam("gumBark", () => ({ color: "#d9cdb8" })), leaf = lam("gumLeaf", () => ({ color: "#6e9a5a" })), leaf2 = lam("gumLeaf2", () => ({ color: "#5d8a4e" }));
    const gum = (x: number, z: number, h: number) => {
      b.add(new THREE.CylinderGeometry(0.18 * h / 8, 0.32 * h / 8, h, 8), bark, new THREE.Matrix4().makeTranslation(x, h / 2, z));
      for (let k = 0; k < 5; k++) { const a = k * 1.3 + x, rr = (1.6 + r() * 1.2) * h / 8; b.add(new THREE.SphereGeometry(rr, 10, 8), k % 2 ? leaf : leaf2, new THREE.Matrix4().makeTranslation(x + Math.cos(a) * 1.4 * h / 8, h * (0.85 + 0.1 * Math.sin(k)), z + Math.sin(a) * 1.4 * h / 8)); }
    };
    for (let k = 0; k < 16; k++) gum(-70 + r() * 150, 14 + r() * 40, 7 + r() * 5);
    for (let k = 0; k < 22; k++) gum(-160 + r() * 320, -160 - r() * 30, 8 + r() * 6);
    for (const [x, z] of [[20, -2], [34, 0], [48, -6], [-14, 8]]) gum(x, z, 9);
    for (let k = 0; k < 10; k++) b.add(new THREE.SphereGeometry(60 + r() * 40, 18, 10).scale(1.6, 0.25, 1), lam("hillM", () => ({ color: "#a9b779" })), new THREE.Matrix4().makeTranslation(-500 + k * 110, 0, -320 - r() * 80));
    void kit; void prop;
    b.build(G);
    // windmill (lattice tower + spinning wheel)
    const mill = new THREE.Group(); mill.position.set(16, 0, -20); G.add(mill);
    const steel = twoTone(new THREE.MeshLambertMaterial({ color: "#9aa0aa" }));
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 9, 0.12), steel); l.position.set(dx * 0.6, 4.5, dz * 0.6); l.rotation.set(-dz * 0.08, 0, dx * 0.08); mill.add(l); }
    const wheel = new THREE.Group(); wheel.position.set(0, 9.2, 0.4); mill.add(wheel);
    for (let k = 0; k < 12; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.5, 0.04), steel); bl.position.set(Math.sin(k / 12 * 6.283) * 1.0, Math.cos(k / 12 * 6.283) * 1.0, 0); bl.rotation.z = -k / 12 * 6.283; wheel.add(bl); }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 1.6), steel); tail.position.set(0, 9.2, -1.2); mill.add(tail);
    this.mill = wheel;
    // breakable fence piece (3 posts + wires), hinged at the ground
    const fb = new THREE.Group(); fb.position.set(4, 0, -3); G.add(fb);
    const pm = twoTone(new THREE.MeshLambertMaterial({ color: "#8a6a48" })), wm = twoTone(new THREE.MeshLambertMaterial({ color: "#5c5650" }));
    for (const x of [-2.5, 0, 2.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), pm); p.position.set(x, 0.575, 0); p.castShadow = true; fb.add(p); }
    for (const y of [0.6, 1.0]) { const wr = new THREE.Mesh(new THREE.BoxGeometry(7, 0.03, 0.03), wm); wr.position.set(0, y, 0); fb.add(wr); }
    this.fenceBreak = fb;
    // the army truck (olive, open bed), local +x = forward
    const tr = new THREE.Group(); G.add(tr);
    const olive = twoTone(new THREE.MeshLambertMaterial({ color: "#6b7440" })), oliveD = twoTone(new THREE.MeshLambertMaterial({ color: "#545c32" })), blk = twoTone(new THREE.MeshLambertMaterial({ color: "#26262a" }));
    const body = new THREE.Group(); tr.add(body);
    const cab = new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.1, 1.7, 2, 0.08), olive); cab.position.set(1.3, 1.35, 0); body.add(cab);
    const hood = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.7, 1.4, 2, 0.08), olive); hood.position.set(2.3, 1.15, 0); body.add(hood);
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.45), new THREE.MeshBasicMaterial({ color: "#9ec8e8", side: THREE.DoubleSide })); ws.position.set(1.91, 1.62, 0); ws.rotation.y = Math.PI / 2; body.add(ws);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.8), oliveD); bed.position.set(-0.6, 0.9, 0); body.add(bed);
    for (const z of [-0.88, 0.88]) { const sd = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.06), olive); sd.position.set(-0.6, 1.17, z); body.add(sd); }
    const tg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 1.8), olive); tg.position.set(-1.88, 1.17, 0); body.add(tg);
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.2, 1.2), blk); chassis.position.set(0.3, 0.7, 0); body.add(chassis);
    for (const [x, z] of [[2.2, 0.85], [2.2, -0.85], [-1.2, 0.85], [-1.2, -0.85]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18).rotateX(Math.PI / 2), blk); wh.position.set(x, 0.42, z); tr.add(wh); this.wheels.push(wh);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 10).rotateX(Math.PI / 2), olive); hub.position.copy(wh.position); tr.add(hub); }
    const tgun = this.gunMesh(); tgun.position.set(-0.8, 0.85, 0); tgun.rotation.y = Math.PI / 2; tgun.scale.setScalar(0.85); body.add(tgun); this.truckGun = tgun;
    tr.traverse((o) => { o.castShadow = true; });
    this.truck = tr;
    for (let i = 0; i < 2; i++) { const g = this.gunMesh(); G.add(g); this.guns.push(g); }
    G.visible = false;
  }

  private buildKitchen() {
    const G = this.kitchen, b = new Batch(), [kx, , kz] = KIT;
    const P = (x: number, y: number, z: number) => V(kx + x, y, kz + z);
    b.add(quad(P(-10, 0, 10), P(10, 0, 10), P(10, 0, -2.6), P(-10, 0, -2.6), 6, 5), lam("kitPlanks", () => ({ map: planksHD() })));
    b.add(quad(P(-10, 0, -2.6), P(10, 0, -2.6), P(10, 6, -2.6), P(-10, 6, -2.6), 10, 3), lam("kitWallM", () => ({ map: kitWallTex() })));
    const cab = lam("cabinet", () => ({ color: "#c98a4a" })), top = lam("counterTop", () => ({ color: "#f2efe8" }));
    b.add(boxGeo(P(-5, 0, -2.6), P(5, 0.9, -1.8)), cab); b.add(boxGeo(P(-5.05, 0.9, -2.6), P(5.05, 0.97, -1.75)), top);
    b.add(boxGeo(P(-1.6, 1.4, -2.6), P(0.8, 3.0, -2.55)), lam("winFrameK", () => ({ color: "#f4f1ea" })));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.92, 1.1) })); win.position.copy(P(-0.4, 2.2, -2.53)); win.layers.set(NOINK); G.add(win);
    for (const [x, c, h] of [[-4.2, "#ffffff", 0.5], [-3.6, "#e8c27a", 0.4], [2.2, "#d9534f", 0.45]] as const) b.add(new THREE.CylinderGeometry(0.2, 0.2, h, 16), lam("jar" + c, () => ({ color: c })), new THREE.Matrix4().makeTranslation(kx + x, 0.97 + h / 2, kz - 2.2));
    // the table (top at y 0.8) + a checked cloth
    const wood = lam("tableWood", () => ({ color: "#8a5a34" }));
    b.add(boxGeo(P(-0.9, 0.74, -0.6), P(0.9, 0.8, 0.6)), wood);
    for (const [x, z] of [[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]]) b.add(boxGeo(P(x - 0.04, 0, z - 0.04), P(x + 0.04, 0.74, z + 0.04)), wood);
    b.build(G);
    // the tipped glass jar the marbles spill from
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 18, 1, true), new THREE.MeshLambertMaterial({ color: "#cfeaf2", transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    jar.rotation.z = Math.PI / 2; jar.position.copy(P(-0.46, 0.87, 0)); G.add(jar);
    const cols = ["#e2453c", "#3f8fd0", "#59b04a", "#f2c230", "#9b59b6", "#ff8a2a", "#1abc9c", "#ffffff"];
    for (let i = 0; i < MARBLES; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), twoTone(new THREE.MeshLambertMaterial({ color: cols[i % cols.length] }))); m.castShadow = true; G.add(m); this.marbles.push(m); }
    G.visible = false;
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
    const s = SHOTS[id - 1], pl = s.place, tt = f / FPS;
    const L = LIGHTS[s.light];
    this.farm.visible = pl === "farm"; this.kitchen.visible = pl === "kitchen";
    if (pl === "farm") {
      const tp = truckAt(id, tt);
      this.truck.visible = tp.vis;
      if (tp.vis) { this.truck.position.set(FARM[0] + tp.x, tp.dy, FARM[2] + tp.z); this.truck.rotation.set(0, tp.yaw, tp.roll); this.truckGun.visible = tp.gun; for (const wh of this.wheels) wh.rotation.z = -tt * 9; }
      const gs = gunsAt(id, tt);
      this.guns.forEach((g, i) => { const d = gs[i]; g.visible = !!d && d.s > 0.001; if (d) { g.position.set(FARM[0] + d.x, 0, FARM[2] + d.z); g.rotation.y = d.yaw; g.scale.setScalar(d.s); } });
      const br = id === 4 ? smoothT((tt - EV.smash) / 0.45) : id > 4 ? 1 : 0;
      this.fenceBreak.rotation.x = br * 1.45; this.fenceBreak.position.y = 0;
      this.mill.rotation.z = -tt * 2.2;
    }
    if (pl === "kitchen") {
      this.marbles.forEach((m, i) => { const [x, z] = marbleAt(i, tt), grabbed = i === 0 && tt > EV.grab + 0.15;
        m.position.set(KIT[0] + x, 0.828 + (grabbed ? Math.min(0.35, (tt - EV.grab - 0.15) * 0.9) : 0), KIT[2] + z); m.rotation.set(z * 30, 0, -x * 30); });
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
