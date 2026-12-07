// Microwave world (from the Mars template): LAB (1945 lab: bench, magnetron, chalkboard, the giant first oven),
// KITCHEN (evening: counter + today's microwave), MICRO (inside the food: a warm backdrop for the molecule cards).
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
import { FPS, SHOTS, camAt, ShotDef, LAB, KIT, MIC, EV, THUMB } from "./story";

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


// ---------------- microwave textures ----------------
const labWallTex = () => ctex("labWall", 512, 512, (g, r) => {
  g.fillStyle = "#cfe0c4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = jit(r, "#c4d6b8", 0.05, 4, 0.06); g.fillRect(r() * 512, r() * 512, 3 + r() * 6, 3 + r() * 6); }
  g.fillStyle = "#7aa08a"; g.fillRect(0, 330, 512, 182); g.fillStyle = "#5f8670"; g.fillRect(0, 322, 512, 12);
});
const chalkTex = () => ctex("chalkB", 1024, 512, (g) => {
  g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, 1024, 512); g.strokeStyle = "rgba(240,240,230,0.85)"; g.lineWidth = 6; g.lineCap = "round";
  g.beginPath(); for (let x = 60; x < 560; x += 4) { const y = 170 + 60 * Math.sin((x - 60) / 32); if (x === 60) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
  g.beginPath(); g.moveTo(560, 170); g.lineTo(530, 150); g.moveTo(560, 170); g.lineTo(530, 192); g.stroke();
  g.beginPath(); g.arc(800, 300, 120, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.moveTo(800, 300); g.lineTo(800, 430); g.moveTo(740, 430); g.lineTo(860, 430); g.stroke();
  for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(800, 220, 40 + k * 34, -Math.PI * 0.8, -Math.PI * 0.2); g.stroke(); }
  g.lineWidth = 4; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(80, 330 + k * 36); g.lineTo(200 + ((k * 97) % 220), 330 + k * 36); g.stroke(); }
});
const microTex = () => ctex("foodInside", 1024, 1024, (g, r) => {
  const gr = g.createRadialGradient(512, 512, 80, 512, 512, 720); gr.addColorStop(0, "#ffd88a"); gr.addColorStop(1, "#e89a4a"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 140; i++) { const x = r() * 1024, y = r() * 1024, rr = 30 + r() * 70; g.strokeStyle = "rgba(200,120,50,0.35)"; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, rr, rr * (0.7 + r() * 0.3), r() * 3, 0, 7); g.stroke(); }
});
const panelTex = (key: string, big: boolean) => ctex(key, 256, 512, (g) => {
  g.fillStyle = big ? "#d9d4c6" : "#2b2f3a"; g.fillRect(0, 0, 256, 512);
  g.fillStyle = big ? "#2b2f3a" : "#7cf0a0"; g.fillRect(40, 50, 176, 60);
  for (let k = 0; k < 9; k++) { g.fillStyle = big ? "#8a5a34" : "#5a6070"; g.beginPath(); g.arc(70 + (k % 3) * 58, 180 + Math.floor(k / 3) * 70, 20, 0, 7); g.fill(); }
  if (big) { g.fillStyle = "#c9a227"; g.beginPath(); g.arc(128, 430, 40, 0, 7); g.fill(); }
});
/** the lab, kitchen and micro sets */
export class World {
  root = new THREE.Group();
  lab = new THREE.Group(); kitchen = new THREE.Group(); micro = new THREE.Group();
  private magGlow!: THREE.Mesh; private magCore!: THREE.MeshBasicMaterial;
  private radarange!: THREE.Group;
  private ovenGlow!: THREE.Mesh; private plate!: THREE.Group; private oven!: THREE.Group;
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
    R.add(this.lab, this.kitchen, this.micro);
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
    this.buildLab(kit);
    this.buildKitchen();
    this.buildMicro();
    setSight([]);
  }

  private buildLab(kit: Kit) {
    const G = this.lab, b = new Batch(), [cx, , cz] = LAB;
    const P = (x: number, y: number, z: number) => V(cx + x, y, cz + z);
    void kit;
    b.add(quad(P(-9, 0, 10), P(9, 0, 10), P(9, 0, -5), P(-9, 0, -5), 6, 5), lam("labFloor", () => ({ map: planksHD() })));
    b.add(quad(P(-9, 0, -5), P(9, 0, -5), P(9, 6, -5), P(-9, 6, -5), 3, 1), lam("labWallM", () => ({ map: labWallTex() })));
    b.add(boxGeo(P(-9.2, 0, -5), P(-9, 6, 10)), lam("labWallM", () => ({}))); b.add(boxGeo(P(9, 0, -5), P(9.2, 6, 10)), lam("labWallM", () => ({})));
    // chalkboard + window
    b.add(boxGeo(P(-4.7, 2.0, -4.98), P(-0.9, 4.1, -4.9)), lam("chalkFrame", () => ({ color: "#8a5a34" })));
    const ch = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.9), new THREE.MeshBasicMaterial({ map: chalkTex() })); ch.position.copy(P(-2.8, 3.05, -4.88)); G.add(ch);
    b.add(boxGeo(P(1.4, 2.0, -4.98), P(4.4, 4.2, -4.92)), lam("winFrameL", () => ({ color: "#f4f1ea" })));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.88, 1.08) })); win.position.copy(P(2.9, 3.1, -4.9)); win.layers.set(NOINK); G.add(win);
    b.add(boxGeo(P(2.86, 2.0, -4.9), P(2.94, 4.2, -4.88)), lam("winFrameL", () => ({}))); b.add(boxGeo(P(1.4, 3.06, -4.9), P(4.4, 3.14, -4.88)), lam("winFrameL", () => ({})));
    // the long bench along the back + its legs
    const top = lam("benchTop", () => ({ color: "#3d3f44" })), legM = lam("benchLeg", () => ({ color: "#6b4a2e" }));
    b.add(boxGeo(P(-4, 0.88, -3.3), P(4, 0.95, -2.1)), top);
    b.add(boxGeo(P(-4, 0.1, -3.25), P(4, 0.88, -3.1)), legM);
    for (const x of [-3.9, -1.3, 1.3, 3.8]) b.add(boxGeo(P(x, 0, -2.25), P(x + 0.1, 0.88, -2.15)), legM);
    // the power cabinet with dials (left of the magnetron)
    b.add(boxGeo(P(-2.6, 0.95, -3.2), P(-1.4, 2.0, -2.5)), lam("cabGrey", () => ({ color: "#8d96a0" })));
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.9), new THREE.MeshBasicMaterial({ map: panelTex("labPanel", true) })); pan.position.copy(P(-2.0, 1.48, -2.49)); G.add(pan);
    // shelf of glass tubes on the wall
    b.add(boxGeo(P(-4.6, 4.5, -5), P(-1.0, 4.56, -4.6)), legM);
    for (let k = 0; k < 9; k++) b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.36, 12), lam("glassT", () => ({ color: "#bfe6ee" })), new THREE.Matrix4().makeTranslation(cx - 4.4 + k * 0.4, 4.74, cz - 4.8));
    // a stool + a crate
    b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 18), legM, new THREE.Matrix4().makeTranslation(cx + 4.6, 0.7, cz - 1.5));
    for (const [dx, dz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) b.add(boxGeo(P(4.6 + dx - 0.02, 0, -1.5 + dz - 0.02), P(4.6 + dx + 0.02, 0.7, -1.5 + dz + 0.02)), legM);
    // the magnetron: a finned copper block, a horn (waveguide) pointing at the room, a glowing core
    const cu = lam("copper", () => ({ color: "#d07a3a" })), cuD = lam("copperD", () => ({ color: "#a85a28" }));
    b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 24).rotateX(Math.PI / 2), cu, new THREE.Matrix4().makeTranslation(cx, 1.3, cz - 2.75));
    for (let k = 0; k < 7; k++) b.add(boxGeo(P(-0.3, 1.02 + k * 0.08, -2.95), P(0.3, 1.05 + k * 0.08, -2.55)), cuD);
    b.add(boxGeo(P(-0.32, 0.95, -3.0), P(0.32, 1.02, -2.5)), lam("magBase", () => ({ color: "#2b2f3a" })));
    b.add(boxGeo(P(0.2, 1.2, -2.85), P(0.62, 1.4, -2.65)), cuD);
    b.add(new THREE.CylinderGeometry(0.16, 0.08, 0.3, 4, 1, true).rotateZ(Math.PI / 2).rotateX(Math.PI / 4), lam("horn", () => ({ color: "#a85a28", side: THREE.DoubleSide })), new THREE.Matrix4().makeTranslation(cx + 0.77, 1.3, cz - 2.75));
    for (const [x, c] of [[-0.9, "#c94a3a"], [-0.7, "#2b2f3a"]] as const) b.add(new THREE.CylinderGeometry(0.015, 0.015, 1.0, 6).rotateZ(Math.PI / 2), lam("wire" + c, () => ({ color: c })), new THREE.Matrix4().makeTranslation(cx + x, 1.0, cz - 2.95 + (x + 0.9) * 0.2));
    // egg + popcorn spots on the bench (cards do the action); a plate for the egg
    b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24), lam("platew", () => ({ color: "#ffffff" })), new THREE.Matrix4().makeTranslation(cx + 2.5, 0.96, cz - 2.55));
    b.build(G);
    this.magCore = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.9, 0.5), transparent: true, opacity: 0, depthWrite: false });
    this.magGlow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 12), this.magCore); this.magGlow.position.copy(P(0, 1.3, -2.55)); this.magGlow.layers.set(NOINK); G.add(this.magGlow);
    // the first microwave oven (1947 Radarange): a fridge-sized cabinet, only in shot 11
    const rg = new THREE.Group(); rg.position.copy(P(-1.7, 0, -1.6)); G.add(rg);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.85, 0.8), twoTone(new THREE.MeshLambertMaterial({ color: "#d9d4c6" }))); body.position.y = 0.925; body.castShadow = true; rg.add(body);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.04), twoTone(new THREE.MeshLambertMaterial({ color: "#2b2f3a" }))); door.position.set(-0.05, 1.25, 0.42); rg.add(door);
    const rp = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.44), new THREE.MeshBasicMaterial({ map: panelTex("rgPanel", true) })); rp.position.set(0.3, 0.6, 0.405); rg.add(rp);
    const hdl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.05), twoTone(new THREE.MeshLambertMaterial({ color: "#c9ced8" }))); hdl.position.set(0.2, 1.25, 0.45); rg.add(hdl);
    for (const y of [1.6, 1.68, 1.76]) { const vent = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.01), twoTone(new THREE.MeshLambertMaterial({ color: "#8d96a0" }))); vent.position.set(0, y, 0.405); rg.add(vent); }
    this.radarange = rg;
    G.visible = false;
  }

  private buildKitchen() {
    const G = this.kitchen, b = new Batch(), [kx, , kz] = KIT;
    const P = (x: number, y: number, z: number) => V(kx + x, y, kz + z);
    b.add(quad(P(-10, 0, 10), P(10, 0, 10), P(10, 0, -2.6), P(-10, 0, -2.6), 10, 6), lam("kitFloor", () => ({ map: tileTex() })));
    b.add(quad(P(-10, 0, -2.6), P(10, 0, -2.6), P(10, 6, -2.6), P(-10, 6, -2.6), 10, 3), lam("kitWallM", () => ({ map: kitWallTex() })));
    const cab = lam("cabinet", () => ({ color: "#6fb3a8" })), top = lam("counterTop", () => ({ color: "#f2efe8" }));
    b.add(boxGeo(P(-5, 0, -2.6), P(5, 0.9, -1.8)), cab); b.add(boxGeo(P(-5.05, 0.9, -2.6), P(5.05, 0.97, -1.75)), top);
    for (let x = -4.5; x < 5; x += 1) b.add(boxGeo(P(x - 0.02, 0.15, -1.79), P(x + 0.02, 0.8, -1.77)), lam("cabLine", () => ({ color: "#4a8a80" })));
    b.add(boxGeo(P(0.8, 2.0, -2.6), P(5, 3.1, -2.1)), cab); b.add(boxGeo(P(-5, 2.0, -2.6), P(-3.4, 3.1, -2.1)), cab);
    b.add(boxGeo(P(-3.0, 1.5, -2.6), P(-0.4, 3.4, -2.55)), lam("winFrameK", () => ({ color: "#f4f1ea" })));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshBasicMaterial({ color: "#1a2650" })); win.position.copy(P(-1.7, 2.45, -2.53)); win.layers.set(NOINK); G.add(win);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.1, 1.6) })); moon.position.copy(P(-1.1, 2.85, -2.52)); moon.layers.set(NOINK); G.add(moon);
    for (const [x, c, h] of [[-4.2, "#ffffff", 0.5], [-3.6, "#e8c27a", 0.4], [0.2, "#d9534f", 0.45]] as const) b.add(new THREE.CylinderGeometry(0.2, 0.2, h, 16), lam("jar" + c, () => ({ color: c })), new THREE.Matrix4().makeTranslation(kx + x, 0.97 + h / 2, kz - 2.2));
    b.add(new THREE.SphereGeometry(0.42, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lam("bowl", () => ({ color: "#9fc4e8", side: THREE.DoubleSide })), new THREE.Matrix4().makeTranslation(kx - 2.6, 1.36, kz - 2.1));
    b.build(G);
    // today's microwave oven on the counter
    const ov = new THREE.Group(); ov.position.copy(P(2.4, 0.97, -2.2)); G.add(ov);
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.52, 0.5, 3, 0.04), twoTone(new THREE.MeshLambertMaterial({ color: "#f4f1ea" }))); box.position.y = 0.26; box.castShadow = true; ov.add(box);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.36), new THREE.MeshBasicMaterial({ color: "#1d2230" })); glass.position.set(-0.1, 0.27, 0.252); ov.add(glass);
    const og = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.34), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.25, 0.6), transparent: true, opacity: 0 })); og.position.set(-0.1, 0.27, 0.254); og.layers.set(NOINK); ov.add(og);
    const pnl = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.4), new THREE.MeshBasicMaterial({ map: panelTex("ovPanel", false) })); pnl.position.set(0.31, 0.27, 0.253); ov.add(pnl);
    const pl = new THREE.Group(); pl.position.set(-0.1, 0.12, 0.05); ov.add(pl);
    const plt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 24), twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff" }))); pl.add(plt);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 14), twoTone(new THREE.MeshLambertMaterial({ color: "#e2453c" }))); mug.position.set(0.07, 0.06, 0); pl.add(mug);
    pl.visible = false; // the plate is behind the dark glass; only the glow shows it
    this.oven = ov; this.ovenGlow = og; this.plate = pl;
    G.visible = false;
  }

  private buildMicro() {
    const G = this.micro, [mx, my, mz] = MIC;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: microTex() })); bg.position.set(mx, my, mz - 10); bg.layers.set(NOINK); G.add(bg);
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
    this.lab.visible = pl === "lab"; this.kitchen.visible = pl === "kitchen"; this.micro.visible = pl === "micro";
    if (pl === "lab") {
      const run = id === 4 || id === 6 || id === 7 || (id === 3 && tt > EV.testing) || id === 5;
      const pulse = run ? 0.55 + 0.25 * Math.sin(tt * 9) + 0.1 * Math.sin(tt * 23) : 0;
      this.magCore.opacity = pulse; this.magGlow.scale.setScalar(1 + 0.3 * pulse);
      this.radarange.visible = id === 11;
    }
    if (pl === "kitchen") {
      const on = id === 2 ? Math.min(1, Math.max(0, (tt - EV.changes + 0.2) / 0.3)) * (tt < EV.earth + 0.3 ? 1 : 0.6) : id === 12 ? Math.min(1, Math.max(0, (tt - EV.because) / 0.3)) : 0;
      (this.ovenGlow.material as THREE.MeshBasicMaterial).opacity = 0.85 * on * (0.9 + 0.1 * Math.sin(tt * 30));
      this.plate.rotation.y = tt * 1.5;
      const pop = id === 12 ? Math.min(1, Math.max(0.0001, (tt - EV.counter + 0.25) / 0.3)) : 1;
      const k = pop * (1 + 0.15 * Math.sin(Math.min(1, pop) * Math.PI));
      this.oven.scale.setScalar(id === 12 && tt < EV.counter - 0.25 ? 0.0001 : k);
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
