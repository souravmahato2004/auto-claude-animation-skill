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
import { FPS, SHOTS, camAt, ShotDef, EV, THUMB, growAt, G as GL } from "./story";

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



// ---------------- forest man textures ----------------
const sandTexF = () => ctex("riverSand", 512, 512, (g, r) => {
  g.fillStyle = "#e6cf98"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) { g.fillStyle = jit(r, i % 2 ? "#d8bf86" : "#f0dcaa", 0.06, 6, 0.1); g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  g.strokeStyle = "rgba(190,160,110,0.35)"; g.lineWidth = 3; for (let i = 0; i < 26; i++) { const y = r() * 512; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + 6 * Math.sin(x * 0.03 + i)); g.stroke(); }
});
const riverTex = () => ctex("riverWater", 512, 512, (g, r) => {
  g.fillStyle = "#5aa6c9"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 220; i++) { g.strokeStyle = i % 3 ? "rgba(255,255,255,0.35)" : "rgba(40,110,150,0.35)"; g.lineWidth = 3; const x = r() * 512, y = r() * 512, w = 20 + r() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke(); }
});
const grassTexF = () => ctex("bankGrass", 512, 512, (g, r) => {
  g.fillStyle = "#7fb04e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1500; i++) { g.strokeStyle = jit(r, "#95c45a", 0.1, 6, 0.1); g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 6); g.stroke(); }
});
const smoothT = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
type TreeDef = { x: number; z: number; s: number; d: number; kind: number };
export class World {
  root = new THREE.Group();
  isl = new THREE.Group();
  private trees: TreeDef[] = [];
  private trunkI!: THREE.InstancedMesh; private leafI: THREE.InstancedMesh[] = []; private bambooI!: THREE.InstancedMesh;
  private hero!: THREE.Group; private boat!: THREE.Group;
  private dummy = new THREE.Object3D();
  private lastGrow = -1;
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
    R.add(this.isl);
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
    this.buildIsland(kit);
    setSight([]);
  }

  private buildIsland(kit: Kit) {
    const Gp = this.isl, b = new Batch(), r = rng(31);
    // the river (big water plane), the sandbar (flattened ellipse), the far banks
    b.add(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2).translate(0, -0.35, 0), lam("riverM", () => ({ map: rep(riverTex(), 200, 200) })));
    const isle = new THREE.CylinderGeometry(1, 1.12, 0.5, 64, 1).scale(40, 1, 25).translate(0, -0.25, 0);
    b.add(isle, lam("sandM", () => ({ map: rep(sandTexF(), 1, 1) })));
    const bank = lam("bankM", () => ({ map: rep(grassTexF(), 40, 4) }));
    b.add(boxGeo(V(-600, -0.4, -260), V(600, 0.6, -150)), bank);
    b.add(boxGeo(V(-600, -0.4, 150), V(600, 0.6, 260)), bank);
    // far-bank villages + trees
    const mud = lam("mudM", () => ({ color: "#c98e5a" })), thatch = lam("thatchM", () => ({ color: "#c9a24a" }));
    for (let k = 0; k < 14; k++) { const x = -160 + k * 24 + r() * 8, z = -158 - r() * 10; b.add(boxGeo(V(x - 2, 0.6, z - 1.6), V(x + 2, 2.6, z + 1.6)), mud); b.add(new THREE.ConeGeometry(3, 2, 4).rotateY(Math.PI / 4).translate(x, 3.6, z), thatch); }
    for (let k = 0; k < 10; k++) { const x = -30 + k * 9 + r() * 4, z = 158 + r() * 6; b.add(boxGeo(V(x - 1.8, 0.6, z - 1.4), V(x + 1.8, 2.4, z + 1.4)), mud); b.add(new THREE.ConeGeometry(2.7, 1.8, 4).rotateY(Math.PI / 4).translate(x, 3.3, z), thatch); }
    const bark = lam("barkM", () => ({ color: "#6b4a34" })), lf = lam("bankLeaf", () => ({ color: "#4e8a3e" }));
    for (let k = 0; k < 60; k++) { const x = -400 + r() * 800, z = (k % 2 ? -1 : 1) * (170 + r() * 70), h = 7 + r() * 5; b.add(new THREE.CylinderGeometry(0.3, 0.45, h, 6).translate(x, h / 2, z), bark); b.add(new THREE.SphereGeometry(3 + r() * 2, 10, 8).translate(x, h, z), lf); }
    for (let k = 0; k < 10; k++) b.add(new THREE.SphereGeometry(80 + r() * 40, 18, 10).scale(1.6, 0.28, 1), lam("hillM", () => ({ color: "#7f9e78" })), new THREE.Matrix4().makeTranslation(-700 + k * 150, 0, -420 - r() * 60));
    // driftwood + a few rocks on the sand
    const drift = lam("driftM", () => ({ color: "#a89480" }));
    for (const [x, z, a] of [[-3.5, 3.2, 0.4], [4.2, -2.8, -0.8], [-14, 15, 1.2], [18, 12, 0.2]]) b.add(new THREE.CylinderGeometry(0.12, 0.16, 2.2, 6).rotateZ(Math.PI / 2).rotateY(a).translate(x, 0.12, z), drift);
    void kit; void prop;
    b.build(Gp);
    // the forest: trees across the island, each with a growth distance from the planting spot
    for (let i = 0; i < 900; i++) {
      const a = hh(i, 1) * 6.283, rr = Math.sqrt(hh(i, 2)) * 0.95, x = Math.cos(a) * rr * 39, z = Math.sin(a) * rr * 24;
      if (Math.hypot(x - GL[0], z - GL[2]) < 6.5 || Math.hypot(x, z) < 5.5) continue;
      if (x > -5 && x < 3.5 && z > 0) continue; // shot 7 camera lane
      if (x > 7 && x < 17 && z > 0) continue;   // glade opening to the south shore (shots 9-10)
      if (x > -9 && x < 15 && z > 18) continue; // keep the south shore open (boat, laughing villagers)
      this.trees.push({ x, z, s: 0.75 + 0.6 * hh(i, 3), d: Math.hypot(x / 40, z / 25), kind: i % 3 });
    }
    const n = this.trees.length;
    this.trunkI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 1, 6).translate(0, 0.5, 0), twoTone(new THREE.MeshLambertMaterial({ color: "#6b4a34" })), n);
    const lcols = ["#4e9a3e", "#5fae48", "#3f8a3a"];
    for (let k = 0; k < 3; k++) { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), twoTone(new THREE.MeshLambertMaterial({ color: lcols[k] })), n); m.castShadow = true; m.receiveShadow = true; this.leafI.push(m); Gp.add(m); }
    this.trunkI.castShadow = true; Gp.add(this.trunkI);
    // the twenty bamboo saplings (grid at the planting spot) + bamboo clumps later
    this.bambooI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.04, 1, 5).translate(0, 0.5, 0), twoTone(new THREE.MeshLambertMaterial({ color: "#7fbf4a" })), 20 * 6);
    this.bambooI.castShadow = true; Gp.add(this.bambooI);
    // the hero tree (shot 7): a big full tree next to the planting spot
    const hero = new THREE.Group(); hero.position.set(1.6, 0, -0.6); Gp.add(hero);
    const tm = twoTone(new THREE.MeshLambertMaterial({ color: "#6b4a34" }));
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 4.2, 10).translate(0, 2.1, 0), tm); tr.castShadow = true; hero.add(tr);
    for (const [x, y, z, rad, c] of [[0, 4.6, 0, 2.2, 0], [1.4, 4.0, 0.4, 1.6, 1], [-1.3, 4.1, -0.3, 1.7, 2], [0.2, 5.6, -0.5, 1.6, 1], [-0.4, 4.2, 1.3, 1.4, 0]] as const) {
      const lm = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), twoTone(new THREE.MeshLambertMaterial({ color: lcols[c] }))); lm.position.set(x, y, z); lm.castShadow = true; hero.add(lm); }
    this.hero = hero;
    // a small wooden boat (local +x forward)
    const boat = new THREE.Group(); Gp.add(boat);
    const wood = twoTone(new THREE.MeshLambertMaterial({ color: "#8a5a34" })), woodD = twoTone(new THREE.MeshLambertMaterial({ color: "#6b4226" }));
    const bot = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 1.3), woodD); bot.position.y = 0; boat.add(bot);
    for (const z of [-0.65, 0.65]) { const sd = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 0.08), wood); sd.position.set(0, 0.2, z); boat.add(sd); }
    for (const x of [-2.15, 2.15]) { const en = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 1.38), wood); en.position.set(x, 0.22, 0); boat.add(en); }
    for (const x of [-1.2, 0.6]) { const sb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 1.2), woodD); sb.position.set(x, 0.3, 0); boat.add(sb); }
    boat.traverse((o) => { o.castShadow = true; });
    this.boat = boat;
  }

  /** pose the forest for growth k (only when it changes) */
  private grow(k: number, id: number) {
    const key = Math.round(k * 400) + id * 1000;
    if (key === this.lastGrow) return; this.lastGrow = key;
    const d = this.dummy;
    this.trees.forEach((tr, i) => {
      const g = Math.max(0, Math.min(1, (k * 1.08 - tr.d) / 0.18)) * tr.s, h = 4.2 * g + 0.001;
      d.position.set(tr.x, 0, tr.z); d.rotation.set(0, tr.x * 3, 0); d.scale.set(g + 0.001, h, g + 0.001); d.updateMatrix(); this.trunkI.setMatrixAt(i, d.matrix);
      for (let k2 = 0; k2 < 3; k2++) {
        const L = this.leafI[k2], rad = (k2 === tr.kind ? 2.1 : 1.3) * g + 0.001, a = k2 * 2.1 + tr.x;
        d.position.set(tr.x + Math.cos(a) * 0.9 * g * (k2 === tr.kind ? 0 : 1), h + (k2 === tr.kind ? 0.6 : -0.1) * g, tr.z + Math.sin(a) * 0.9 * g * (k2 === tr.kind ? 0 : 1));
        d.scale.set(rad, rad * 0.9, rad); d.updateMatrix(); L.setMatrixAt(i, d.matrix);
      }
    });
    this.trunkI.instanceMatrix.needsUpdate = true; for (const L of this.leafI) L.instanceMatrix.needsUpdate = true;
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
    // ---- forest, saplings, hero tree, boat ----
    this.grow(growAt(id, tt), id);
    const d = this.dummy;
    let bi = 0;
    for (let i = 0; i < 20; i++) {
      const x = -1.9 + (i % 5) * 0.95, z = -1.6 + Math.floor(i / 5) * 0.8;
      const born = id > 4 ? 1 : id === 4 ? smoothT((tt - (EV.bees - 0.4 + i * 0.045)) / 0.25) : 0;
      const tall = id >= 6 ? (id === 6 ? 1 + 5 * smoothT((tt - EV.beette) / 3) : 6) : 1;
      for (let k = 0; k < (id >= 6 ? 6 : 1); k++) {
        const h = (0.9 + 0.2 * hh(i, k)) * tall * born + 0.001, ox = k ? Math.cos(k * 1.2 + i) * 0.18 : 0, oz = k ? Math.sin(k * 1.2 + i) * 0.18 : 0;
        d.position.set(x + ox, 0, z + oz); d.rotation.set(0.05 * Math.sin(i + k), 0, 0.05 * Math.cos(i * 2 + k)); d.scale.set(tall > 1 ? 2 : 1, h, tall > 1 ? 2 : 1); d.updateMatrix(); this.bambooI.setMatrixAt(bi++, d.matrix);
      }
    }
    for (; bi < 120; bi++) { d.scale.set(0, 0, 0); d.position.set(0, -10, 0); d.updateMatrix(); this.bambooI.setMatrixAt(bi, d.matrix); }
    this.bambooI.instanceMatrix.needsUpdate = true; this.bambooI.visible = id <= 6;
    this.hero.visible = id >= 7;
    if (id === 2) { const u = smoothT((tt - 234 / FPS) / (EV.pahuncha - 234 / FPS)); this.boat.visible = true; this.boat.position.set(-30 + 26 * u, -0.25 + 0.03 * Math.sin(tt * 2), 62 - 35 * u); this.boat.rotation.set(0, Math.atan2(35, 26), 0.02 * Math.sin(tt * 1.7)); }
    else if (id === 5) { this.boat.visible = true; this.boat.position.set(6.6, -0.25 + 0.03 * Math.sin(tt * 2), 28.3); this.boat.rotation.set(0, 0.25, 0.02 * Math.sin(tt * 1.7)); }
    else this.boat.visible = false;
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
