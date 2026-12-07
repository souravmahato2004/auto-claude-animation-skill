// Mars world: one three.js scene with far-apart sets.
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
import { FPS, SHOTS, camAt, ShotDef, MC, MARS_R, CTRL, KIT, EARTH, pathPt, orbPose, rocketY, EV, THUMB } from "./story";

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
type Orb = { g: THREE.Group; glow: THREE.Mesh };
const buildOrbiter = (): Orb => {
  const g = new THREE.Group(), b = new Batch();
  const gold = lam("orbGold", () => ({ map: goldTex() })), white = lam("orbWhite", () => ({ color: "#f2f2ee" })), grey = lam("orbGrey", () => ({ color: "#8d93a0" })),
    cells = lam("orbCells", () => ({ map: cellTex(), side: THREE.DoubleSide })), dark = lam("orbDark", () => ({ color: "#2a2e38" }));
  b.add(boxGeo(V(-1.05, -0.95, -0.85), V(1.05, 0.95, 0.85)), gold);
  b.add(boxGeo(V(-1.1, 0.95, -0.9), V(1.1, 1.05, 0.9)), white);                                           // top deck
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8).rotateZ(Math.PI / 2), grey, new THREE.Matrix4().makeTranslation(1.65, 0.1, 0)); // wing arm
  b.add(boxGeo(V(2.2, -0.85, -0.04), V(6.6, 0.95, 0.04)), cells);                                          // the solar wing
  for (let k = 0; k <= 4; k++) b.add(boxGeo(V(2.2 + k * 1.1 - 0.03, -0.88, -0.06), V(2.2 + k * 1.1 + 0.03, 0.98, 0.06)), grey);
  // the high-gain dish on a short mast
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8), grey, new THREE.Matrix4().makeTranslation(-0.5, 1.35, 0));
  const dish = new THREE.SphereGeometry(0.85, 28, 8, 0, Math.PI * 2, 0, 0.62).rotateX(Math.PI).translate(0, 0.85, 0);
  b.add(dish, lam("orbDish", () => ({ color: "#f7f5ef", side: THREE.DoubleSide })), new THREE.Matrix4().makeRotationZ(0.5).setPosition(-0.5, 1.45, 0));
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), grey, new THREE.Matrix4().makeRotationZ(0.5).setPosition(-0.68, 1.8, 0));
  // main engine + four thruster clusters + an instrument box + a UHF rod
  b.add(new THREE.CylinderGeometry(0.16, 0.36, 0.5, 18, 1, true), lam("orbBell", () => ({ color: "#5a5f6a", side: THREE.DoubleSide })), new THREE.Matrix4().makeTranslation(0, -1.2, 0));
  for (const [x, z] of [[-0.85, -0.65], [0.85, -0.65], [-0.85, 0.65], [0.85, 0.65]]) {
    b.add(boxGeo(V(x - 0.12, -1.08, z - 0.12), V(x + 0.12, -0.95, z + 0.12)), dark);
    b.add(new THREE.CylinderGeometry(0.03, 0.07, 0.14, 8), grey, new THREE.Matrix4().makeTranslation(x, -1.15, z));
  }
  b.add(boxGeo(V(-0.6, -0.4, 0.85), V(0.1, 0.3, 1.15)), white); b.add(boxGeo(V(-0.45, -0.25, 1.15), V(-0.05, 0.15, 1.2)), dark);
  b.add(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), grey, new THREE.Matrix4().makeTranslation(-0.9, -0.2, -1.2).multiply(new THREE.Matrix4().makeRotationX(0.4)));
  b.build(g);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.7, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.45, 0.1), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glow.layers.set(NOINK); g.add(glow);
  return { g, glow };
};

type Rocket = { g: THREE.Group; flame: THREE.Mesh };
const buildRocket = (): Rocket => {
  const g = new THREE.Group(), b = new Batch();
  const teal = lam("deltaTealM", () => ({ map: tealTex() })), white = lam("rkWhite", () => ({ color: "#f4f3ee" })), dark = lam("rkDark", () => ({ color: "#3a3d46" }));
  b.add(new THREE.CylinderGeometry(1.25, 1.25, 26, 32), teal, new THREE.Matrix4().makeTranslation(0, 13 + 1.2, 0));      // first stage
  b.add(new THREE.CylinderGeometry(1.25, 1.25, 1.2, 32), dark, new THREE.Matrix4().makeTranslation(0, 0.6, 0));            // engine section
  b.add(new THREE.CylinderGeometry(1.0, 1.25, 1.4, 32), white, new THREE.Matrix4().makeTranslation(0, 27.9, 0));          // interstage
  b.add(new THREE.CylinderGeometry(1.0, 1.0, 5, 32), white, new THREE.Matrix4().makeTranslation(0, 31.1, 0));             // second stage
  b.add(new THREE.CylinderGeometry(1.45, 1.0, 1.2, 32), white, new THREE.Matrix4().makeTranslation(0, 34.2, 0));           // fairing flare
  b.add(new THREE.CylinderGeometry(1.45, 1.45, 4.5, 32), white, new THREE.Matrix4().makeTranslation(0, 37.05, 0));        // fairing
  b.add(new THREE.SphereGeometry(1.45, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.8, 1), white, new THREE.Matrix4().makeTranslation(0, 39.3, 0));
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * 1.75, z = Math.sin(a) * 1.75;   // four white boosters
    b.add(new THREE.CylinderGeometry(0.5, 0.5, 12, 18), white, new THREE.Matrix4().makeTranslation(x, 7.4, z));
    b.add(new THREE.ConeGeometry(0.5, 1.6, 18), white, new THREE.Matrix4().makeTranslation(x, 14.2, z));
    b.add(new THREE.CylinderGeometry(0.3, 0.45, 0.8, 12, 1, true), dark, new THREE.Matrix4().makeTranslation(x, 1.0, z)); }
  b.build(g);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 24, 1, true).rotateX(Math.PI).translate(0, -4.5, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.25, 0.4), transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  flame.layers.set(NOINK); flame.visible = false; g.add(flame);
  return { g, flame };
};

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

/** space light: the day rig with a harder terminator and darker shade */
const SPACE_L: LightPreset = { ...LIGHTS.day, shade: [0.14, 0.13, 0.24], lift: [0.03, 0.03, 0.08], sunI: 3.2, hemiI: 0.25, el: 25 };

export class World {
  root = new THREE.Group();
  pad = new THREE.Group(); space = new THREE.Group(); ctrl = new THREE.Group(); kitchen = new THREE.Group();
  private rocket!: Rocket; private orb!: Orb; private mars!: THREE.Mesh; private earth!: THREE.Mesh; private stars!: THREE.Points;
  private planned!: THREE.Mesh; private real!: THREE.Mesh;
  private cakeS!: THREE.Group; private cakeB!: THREE.Group;
  private pool = new Pool();
  private actors: Record<string, Actor[]> = { body: [], yak: [], lit: [] };
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    R.add(this.pad, this.space, this.ctrl, this.kitchen);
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
    // stars (space only): a shell that follows the camera
    const sp: number[] = [], sc: number[] = [], r = rng(31);
    for (let i = 0; i < 2600; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), k = 0.6 + r() * 0.6;
      sp.push(Math.cos(a) * s * 7000, u * 7000, Math.sin(a) * s * 7000); sc.push(k, k, k * (0.9 + r() * 0.2)); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute("color", new THREE.Float32BufferAttribute(sc, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
    this.stars.layers.set(NOINK); this.stars.frustumCulled = false; this.stars.renderOrder = -0.9; R.add(this.stars);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, d = 2400 + (i % 3) * 400;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, LOOK.day.cloud), color: new THREE.Color(1.08, 1.08, 1.08), transparent: true, depthWrite: false, fog: false }));
      const w = 700 + (i % 4) * 220;
      m.position.set(Math.cos(a) * d, 420 + (i % 4) * 180, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.renderOrder = -0.8;
      this.clouds.push(m); R.add(m);
    }
    setSight(sightLines());
    this.buildPad(kit);
    this.buildSpace();
    this.buildCtrl();
    this.buildKitchen();
    setSight([]);
  }

  private buildPad(kit: Kit) {
    const G = this.pad, b = new Batch(), r = rng(5);
    b.add(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lam("padGrassM", () => ({ map: rep(grassTex(), 300, 300) })));
    b.add(quad(V(-1500, 0.03, -110), V(1500, 0.03, -110), V(1500, 0.03, -150), V(-1500, 0.03, -150), 300, 4), lam("padSandM", () => ({ map: rep(sandTex(), 1, 1) })));
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 3000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: rep(seaTex(), 80, 60) }));
    sea.position.set(0, 0.06, -1650); sea.layers.set(NOINK); G.add(sea);
    b.add(quad(V(-24, 0.05, 24), V(24, 0.05, 24), V(24, 0.05, -24), V(-24, 0.05, -24), 1, 1), lam("padConcM", () => ({ map: concreteTex() })));
    b.add(quad(V(-90, 0.04, 90), V(90, 0.04, 90), V(90, 0.04, 24), V(-90, 0.04, 24), 12, 5), lam("padSandM", () => ({})));
    b.add(boxGeo(V(-3.2, 0.02, -3.2), V(3.2, 0.12, 3.2)), lam("padDeck", () => ({ color: "#6c6a66" })));
    // the red lattice gantry west of the rocket + two access arms
    const red = lam("gantryRed", () => ({ color: "#d2482e" })), gx = -8.5;
    for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) b.add(boxGeo(V(gx + dx - 0.25, 0, dz - 0.25), V(gx + dx + 0.25, 48, dz + 0.25)), red);
    for (let y = 4; y <= 48; y += 4) {
      for (const dz of [-2, 2]) b.add(boxGeo(V(gx - 2, y - 0.15, dz - 0.12), V(gx + 2, y + 0.15, dz + 0.12)), red);
      for (const dx of [-2, 2]) b.add(boxGeo(V(gx + dx - 0.12, y - 0.15, -2), V(gx + dx + 0.12, y + 0.15, 2)), red);
      for (const dz of [-2, 2]) { const d = new THREE.BoxGeometry(0.16, Math.hypot(4, 4), 0.16); b.add(d, red, new THREE.Matrix4().makeRotationZ((y / 4) % 2 ? Math.PI / 4 : -Math.PI / 4).setPosition(gx, y - 2, dz)); }
    }
    for (const y of [22, 33]) b.add(boxGeo(V(gx + 2, y - 0.4, -0.7), V(-1.6, y + 0.1, 0.7)), red);
    b.add(boxGeo(V(gx - 2.4, 48, -2.4), V(gx + 2.4, 49, 2.4)), red);
    // the assembly hall + a blockhouse + light towers
    b.add(boxGeo(V(-260, 0, -60), V(-190, 70, 0)), lam("hallM", () => ({ map: hallTex() })));
    b.add(boxGeo(V(70, 0, -40), V(84, 4, -28)), lam("blockhouse", () => ({ color: "#d9d2c0" })));
    for (const [x, z] of [[30, -26], [-30, 30], [32, 28]]) { b.add(boxGeo(V(x - 0.2, 0, z - 0.2), V(x + 0.2, 30, z + 0.2)), lam("ltGrey", () => ({ color: "#9aa0aa" }))); b.add(boxGeo(V(x - 1, 30, z - 0.3), V(x + 1, 31.4, z + 0.3)), lam("ltGrey", () => ({}))); }
    // palms
    const trunk = lam("palmTrunk", () => ({ color: "#9a7650" })), leaf = lam("palmLeaf", () => ({ color: "#3f9a46", side: THREE.DoubleSide }));
    const palm = (x: number, z: number, h: number, lean: number, rot: number) => {
      const n = 7; let px = x, py = 0;
      for (let i = 0; i < n; i++) { const seg = h / n, a = lean * (i / n); b.add(new THREE.CylinderGeometry(0.22, 0.3, seg + 0.1, 8), trunk, new THREE.Matrix4().makeRotationZ(-a).setPosition(px + Math.sin(a) * seg / 2, py + seg / 2, z)); px += Math.sin(a) * seg; py += Math.cos(a) * seg; }
      for (let k = 0; k < 8; k++) { const a = rot + (k / 8) * Math.PI * 2, fr = new THREE.PlaneGeometry(0.9, 4.2).translate(0, 2.1, 0);
        b.add(fr, leaf, new THREE.Matrix4().makeTranslation(px, py, z).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationX(1.15 + 0.2 * Math.sin(k * 3)))); }
    };
    for (let k = 0; k < 26; k++) { const x = -150 + r() * 300, z = 40 + r() * 70; if (Math.abs(x - 24) < 14 && z < 95) continue; palm(x, z, 8 + r() * 5, (r() - 0.5) * 0.5, r() * 6); }
    for (let k = 0; k < 18; k++) palm(-200 + r() * 400, -100 - r() * 8, 8 + r() * 4, (r() - 0.5) * 0.6, r() * 6);
    for (let k = 0; k < 30; k++) prop(b, kit, ["plant_bushSmall", "grass_large", "rock_smallA"][k % 3], -120 + r() * 240, 0, 30 + r() * 70, 1 + r(), r() * 6);
    // the viewing fence south
    const fm = lam("fenceM", () => ({ color: "#f4f1ea" }));
    for (let x = -10; x <= 50; x += 2.5) b.add(boxGeo(V(x - 0.06, 0, 63.9), V(x + 0.06, 1.1, 64.1)), fm);
    b.add(boxGeo(V(-10, 1.0, 63.95), V(50, 1.1, 64.05)), fm); b.add(boxGeo(V(-10, 0.55, 63.95), V(50, 0.62, 64.05)), fm);
    b.build(G);
    this.rocket = buildRocket(); G.add(this.rocket.g);
  }

  private buildSpace() {
    const G = this.space;
    this.mars = new THREE.Mesh(new THREE.SphereGeometry(MARS_R, 160, 80), twoTone(new THREE.MeshLambertMaterial({ map: marsTex() })));
    this.mars.position.set(...MC); this.mars.rotation.set(0.25, 0.8, 0.1); this.mars.receiveShadow = false; G.add(this.mars);
    const air = new THREE.Mesh(new THREE.SphereGeometry(MARS_R + 12, 128, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.62, 0.42), transparent: true, opacity: 0.32, side: THREE.BackSide, depthWrite: false, fog: false }));
    air.position.set(...MC); air.layers.set(NOINK); G.add(air);
    this.earth = new THREE.Mesh(new THREE.SphereGeometry(110, 64, 32), twoTone(new THREE.MeshLambertMaterial({ map: earthTex() })));
    this.earth.position.set(...EARTH); G.add(this.earth);
    const tube = (real: boolean, col: string) => {
      const pts: THREE.Vector3[] = []; for (let i = 0; i <= 60; i++) pts.push(V(...pathPt(i / 60, real)));
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, real ? 9 : 7, 8), new THREE.MeshBasicMaterial({ color: col, fog: false }));
      G.add(m); return m;
    };
    this.planned = tube(false, "#59d06a"); this.real = tube(true, "#ff4a3a");
    this.orb = buildOrbiter(); G.add(this.orb.g);
    G.visible = false;
  }

  private buildCtrl() {
    const G = this.ctrl, b = new Batch(), [cx, , cz] = CTRL;
    const P = (x: number, y: number, z: number) => V(cx + x, y, cz + z);
    b.add(quad(P(-9, 0, 10), P(9, 0, 10), P(9, 0, -5), P(-9, 0, -5), 6, 5), lam("carpetM", () => ({ map: carpetTex() })));
    b.add(quad(P(-9, 0, -5), P(0, 0, -5), P(0, 7, -5), P(-9, 7, -5), 4, 1), lam("wallA", () => ({ map: wallTex("wallAtex", "#efc59a", "#c9784a") })));
    b.add(quad(P(0, 0, -5), P(9, 0, -5), P(9, 7, -5), P(0, 7, -5), 4, 1), lam("wallB", () => ({ map: wallTex("wallBtex", "#b9d3ee", "#4f7fbf") })));
    b.add(boxGeo(P(-0.12, 0, -5), P(0.12, 7, 4)), lam("divider", () => ({ color: "#e8e4dc" })));
    b.add(boxGeo(P(-9.2, 0, -5), P(-9, 7, 10)), lam("wallA", () => ({}))); b.add(boxGeo(P(9, 0, -5), P(9.2, 7, 10)), lam("wallB", () => ({})));
    // the two wall screens (unlit, glowing) in dark frames
    const frame = lam("scrFrame", () => ({ color: "#2b2f3a" }));
    for (const [sx, tex, key] of [[-4.2, screenA, "A"], [4.2, screenB, "B"]] as const) {
      b.add(boxGeo(P(sx - 2.5, 2.05, -4.98), P(sx + 2.5, 4.75, -4.86)), frame);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 2.4), new THREE.MeshBasicMaterial({ map: tex() })); scr.position.copy(P(sx, 3.4, -4.84)); scr.name = "screen" + key; G.add(scr);
    }
    // desks + monitors + mugs + plants + a clock per room
    const desk = lam("deskTop", () => ({ color: "#d9cdb8" })), deskB = lam("deskBody", () => ({ color: "#8e8a86" }));
    for (const s of [-1, 1]) for (const dx of [2.0, 5.6]) {
      const x = s * dx;
      b.add(boxGeo(P(x - 1.25, 0.74, -0.2), P(x + 1.25, 0.8, 1.0)), desk);
      b.add(boxGeo(P(x - 1.2, 0, 0.9), P(x + 1.2, 0.74, 1.0)), deskB);
      for (const ex of [-1.15, 1.1]) b.add(boxGeo(P(x + ex, 0, -0.15), P(x + ex + 0.06, 0.74, 0.95)), deskB);
      const mon = new THREE.Group(); mon.position.copy(P(x + 0.75 * s, 0.8, 0.55)); mon.rotation.y = -0.55 * s; G.add(mon);
      const mb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.06), twoTone(new THREE.MeshLambertMaterial({ color: "#30343e" }))); mb.position.y = 0.42; mon.add(mb);
      const ms = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.46), new THREE.MeshBasicMaterial({ map: monitorTex(s < 0 ? "monA" : "monB", s < 0) })); ms.position.set(0, 0.42, 0.035); mon.add(ms);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), mb.material); st.position.y = 0.08; mon.add(st);
      b.add(new THREE.CylinderGeometry(0.06, 0.05, 0.13, 12), lam(s < 0 ? "mugA" : "mugB", () => ({ color: s < 0 ? "#e2453c" : "#f2c230" })), new THREE.Matrix4().makeTranslation(cx + x - 0.7 * s, 0.865, cz + 0.6));
      b.add(boxGeo(P(x - 0.5, 0.8, 0.55), P(x + 0.1, 0.83, 0.85)), lam("keyb", () => ({ color: "#4a4e58" })));
    }
    for (const x of [-8.3, 8.3]) { b.add(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 14), lam("pot", () => ({ color: "#b5653f" })), new THREE.Matrix4().makeTranslation(cx + x, 0.25, cz - 4.2));
      b.add(new THREE.SphereGeometry(0.6, 14, 10).scale(1, 1.4, 1), lam("plantM", () => ({ color: "#4f9a4a" })), new THREE.Matrix4().makeTranslation(cx + x, 1.2, cz - 4.2)); }
    for (const x of [-7.6, 7.6]) { b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 28).rotateX(Math.PI / 2), lam("clockF", () => ({ color: "#ffffff" })), new THREE.Matrix4().makeTranslation(cx + x, 5.4, cz - 4.95));
      b.add(boxGeo(P(x - 0.02, 5.4, -4.9), P(x + 0.02, 5.72, -4.88)), lam("clockH", () => ({ color: "#2b2b2b" }))); b.add(boxGeo(P(x, 5.38, -4.9), P(x + 0.24, 5.42, -4.88)), lam("clockH", () => ({}))); }
    b.build(G);
    G.visible = false;
  }

  private buildKitchen() {
    const G = this.kitchen, b = new Batch(), [kx, , kz] = KIT;
    const P = (x: number, y: number, z: number) => V(kx + x, y, kz + z);
    b.add(quad(P(-10, 0, 10), P(10, 0, 10), P(10, 0, -2.6), P(-10, 0, -2.6), 10, 6), lam("kitFloor", () => ({ map: tileTex() })));
    b.add(quad(P(-10, 0, -2.6), P(10, 0, -2.6), P(10, 6, -2.6), P(-10, 6, -2.6), 10, 3), lam("kitWallM", () => ({ map: kitWallTex() })));
    const cab = lam("cabinet", () => ({ color: "#6fb3a8" })), top = lam("counterTop", () => ({ color: "#f2efe8" })), wood = lam("kitWood", () => ({ map: planksHD() }));
    b.add(boxGeo(P(-5, 0, -2.6), P(5, 0.9, -1.8)), cab); b.add(boxGeo(P(-5.05, 0.9, -2.6), P(5.05, 0.97, -1.75)), top);
    for (let x = -4.5; x < 5; x += 1) b.add(boxGeo(P(x - 0.02, 0.15, -1.79), P(x + 0.02, 0.8, -1.77)), lam("cabLine", () => ({ color: "#4a8a80" })));
    b.add(boxGeo(P(0.8, 2.0, -2.6), P(5, 3.1, -2.1)), cab); b.add(boxGeo(P(-5, 2.0, -2.6), P(-3.4, 3.1, -2.1)), cab);
    b.add(boxGeo(P(1.4, 0.1, -1.79), P(2.6, 0.8, -1.76)), lam("ovenDoor", () => ({ color: "#2b2f3a" })));
    b.add(boxGeo(P(-3.0, 1.5, -2.6), P(-0.4, 3.4, -2.55)), lam("winFrameK", () => ({ color: "#f4f1ea" })));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshBasicMaterial({ color: "#1a2650" })); win.position.copy(P(-1.7, 2.45, -2.53)); win.layers.set(NOINK); G.add(win);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.1, 1.6) })); moon.position.copy(P(-1.1, 2.85, -2.52)); moon.layers.set(NOINK); G.add(moon);
    const red = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshBasicMaterial({ color: "#ff7a4a" })); red.position.copy(P(-2.3, 2.1, -2.52)); red.layers.set(NOINK); G.add(red); // a tiny Mars in the window
    // the table + props on the counter (jars, a bowl)
    b.add(boxGeo(P(-1.9, 0.86, -0.55), P(1.9, 0.94, 0.95)), wood);
    for (const [x, z] of [[-1.8, -0.45], [1.75, -0.45], [-1.8, 0.8], [1.75, 0.8]]) b.add(boxGeo(P(x, 0, z), P(x + 0.08, 0.86, z + 0.08)), lam("legK", () => ({ color: "#8a5a34" })));
    for (const [x, c, h] of [[-4.2, "#ffffff", 0.5], [-3.6, "#e8c27a", 0.4], [3.6, "#d9534f", 0.45]] as const) b.add(new THREE.CylinderGeometry(0.2, 0.2, h, 16), lam("jar" + c, () => ({ color: c })), new THREE.Matrix4().makeTranslation(kx + x, 0.97 + h / 2, kz - 2.2));
    b.add(new THREE.SphereGeometry(0.42, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lam("bowl", () => ({ color: "#9fc4e8", side: THREE.DoubleSide })), new THREE.Matrix4().makeTranslation(kx - 0.1, 1.36, kz - 2.1));
    b.build(G);
    // the two cakes (grown in update): a sad flat one (spoons) and a towering one (cups)
    const cake = (big: boolean) => {
      const g = new THREE.Group(), sponge = twoTone(new THREE.MeshLambertMaterial({ color: "#e9b56a" })), cream = twoTone(new THREE.MeshLambertMaterial({ map: frostTex(big ? "frostB" : "frostS", "#e9b56a", big ? "#ff9ac0" : "#fff4e6") }));
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(big ? 0.62 : 0.42, big ? 0.62 : 0.42, 0.03, 32), twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff" }))); plate.position.y = 0.015; g.add(plate);
      if (!big) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.07, 32), sponge); m.position.y = 0.065; m.scale.set(1, 1, 1); g.add(m); }
      else { let y = 0.03; for (const [r, h] of [[0.52, 0.42], [0.4, 0.38], [0.28, 0.34]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.02, h, 32), cream); m.position.y = y + h / 2; g.add(m); y += h; }
        const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), twoTone(new THREE.MeshLambertMaterial({ color: "#d9262c" }))); cherry.position.y = y + 0.07; g.add(cherry);
        for (let k = 0; k < 6; k++) { const blob = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.12, 0.16, 2, 0.05), cream); const a = k * 1.05; blob.position.set(Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.55); g.add(blob); } }
      g.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
      return g;
    };
    this.cakeS = cake(false); this.cakeS.position.copy(P(-0.85, 0.94, 0.25)); G.add(this.cakeS);
    this.cakeB = cake(true); this.cakeB.position.copy(P(0.85, 0.94, 0.25)); G.add(this.cakeB);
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
    const az = THREE.MathUtils.degToRad(s.place === "space" ? 115 : s.place === "pad" ? 140 : 160);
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
    const s = SHOTS[id - 1], pl = s.place, isSpace = pl === "space", tt = f / FPS;
    const L = isSpace ? SPACE_L : LIGHTS[s.light];
    this.pad.visible = pl === "pad"; this.space.visible = isSpace; this.ctrl.visible = pl === "ctrl"; this.kitchen.visible = pl === "kitchen";
    if (pl === "pad") {
      const y = id === 3 ? rocketY(tt) : 0;
      this.rocket.g.position.set(0, 0.12 + y, 0);
      this.rocket.flame.visible = id === 3 && tt > EV.blasts - 0.25;
      const fl = 1 + 0.12 * Math.sin(tt * 47) + 0.08 * Math.sin(tt * 83);
      this.rocket.flame.scale.set(fl, (0.6 + Math.min(1, (tt - EV.blasts + 0.25) / 0.5) * 0.9) * fl, fl);
    }
    if (isSpace) {
      const o = orbPose(id, tt);
      this.orb.g.visible = o.vis; this.orb.g.position.set(...o.p); this.orb.g.rotation.set(o.pitch, o.yaw, o.roll); this.orb.g.scale.setScalar(o.scale);
      (this.orb.glow.material as THREE.MeshBasicMaterial).opacity = 0.0 * o.glow * (0.85 + 0.15 * Math.sin(tt * 40));
      this.orb.glow.scale.setScalar(1 + 0.5 * o.glow);
      this.earth.visible = id === 9;
      const showPaths = id === 9;
      this.planned.visible = showPaths; this.real.visible = showPaths;
      if (showPaths) {
        const n = (this.real.geometry.index as THREE.BufferAttribute).count, k = Math.min(1, Math.max(0, (tt - 23.3) / 2.6));
        this.planned.geometry.setDrawRange(0, Math.floor(n * (0.15 + 0.85 * Math.min(1, Math.max(0, (tt - 23.4) / 0.8)))));
        this.real.geometry.setDrawRange(0, Math.floor(n * (0.15 + 0.6 * k)));
      }
      this.mars.rotation.y = 0.8 + tt * 0.004;
    }
    if (pl === "kitchen") {
      const kc = id === 16 ? Math.min(1, Math.max(0, (tt - EV.cake + 0.15) / 0.45)) : 0;
      const pop = (k: number) => (k <= 0 ? 0.0001 : k * (1 + 0.15 * Math.sin(Math.min(1, k) * Math.PI)));
      this.cakeS.visible = kc > 0; this.cakeB.visible = kc > 0;
      this.cakeS.scale.setScalar(pop(kc)); this.cakeB.scale.set(pop(kc), pop(kc) * (1 + 0.04 * Math.sin(tt * 7)), pop(kc));
    }
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = isSpace ? 0.3 : 0.12; cam.far = 9500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 10, isSpace ? 600 : 95);
    this.sun.position.copy(focus).addScaledVector(sunDir, isSpace ? 1400 : 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = isSpace ? 3000 : 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog ----
    const su = this.skyMat.uniforms;
    const sky = isSpace ? (s.light === "golden" ? { c: ["#1a0e1e", "#120a1a", "#0a0814", "#06060f", "#04040a"], e: [0, 10, 25, 45, 80] } : { c: ["#0a1024", "#080d1d", "#060a17", "#040711", "#03050c"], e: [0, 10, 25, 45, 80] })
      : s.light === "night" ? LOOK.night.sky : s.light === "golden" ? { c: ["#ffd9a8", "#f7b98a", "#d99a9a", "#8a86c4", "#4f5fa8"], e: [0, 4, 12, 26, 55] }
      : { c: ["#c3d6ee", "#a4c4ec", "#6d9fe0", "#4a86d6", "#2f6cc6"], e: [0, 3, 10, 22, 50] };
    sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    this.stars.visible = isSpace; this.stars.position.copy(cam.position);
    if (isSpace) { this.fog.near = 1e6; this.fog.far = 2e6; }
    else if (s.light === "night") { untone("#24366a", this.fog.color); this.fog.near = 60; this.fog.far = 400; }
    else if (s.light === "golden") { untone("#f2c7a0", this.fog.color); this.fog.near = 150; this.fog.far = 1600; }
    else { untone("#c3d6ee", this.fog.color); this.fog.near = 200; this.fog.far = 2200; }
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.visible = pl === "pad"; m.lookAt(cam.position.x, m.position.y, cam.position.z); }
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
