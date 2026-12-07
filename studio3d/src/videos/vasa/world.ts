// Vasa world: one three.js scene with far-apart sets.
//  HARBOUR (origin): Stockholm 1628 — water (y = -0.6), stone quay + cobbles, gabled houses behind, the far shore with a
//  copper spire, and the Vasa (procedural hull loft, two rows of red gun ports with cannons, three masts, sails, flags).
//  SECTION (z = 5000, night): a cut-away slice of the hull in a cross-section of water: two gun decks with cannons high up,
//  a nearly empty hold with a few ballast stones. BOOKS (next to it): a stool and a tall stack of books.
//  SEABED (x = 5000): teal Baltic floor, the wreck (second ship, no sails), cables. MUSEUM (x = -5000): the hall + ship.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, quad, Kit, Ray, prop, setSight, house } from "./build";
import { ctex, rng, jit, cloudHD, stoneHD, rep, cobbleHD, planksHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, AMMO, YAKG } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, SEC, BOOKS, SEAB, MUS, HULL_L, uOf, halfBeam, deckY, keelY, widthK, hullZ, PORT_ROWS, PORT_X,
  shipPose, secRoll, bookTip, liftY, THUMB,
} from "./story";

// ---------------- assets ----------------
const KENNEY = ["rock_largeA", "rock_largeB", "rock_largeD", "rock_tallA", "rock_tallE", "rock_smallA", "rock_smallC", "rock_smallFlatA",
  "stone_largeB", "stone_smallA", "grass", "grass_large", "log_stack", "tree_thin", "tree_tall", "tree_small", "plant_bushSmall"];
const PIRATE = ["barrel", "crate", "crate-bottles", "cannon", "cannon-mobile", "cannon-ball", "boat-row-large", "boat-row-small", "chest", "structure-platform-dock", "platform-planks", "bottle-large"];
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

export const WATER_Y = -0.6;

// ---------------- painted textures ----------------
const waterTex = (key: string, base: string, mark: string) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 46; i++) { const x = r() * 1024, y = r() * 1024, rad = 80 + r() * 200, gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(255,255,255,0.06)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  g.strokeStyle = mark; g.lineCap = "round";
  for (let i = 0; i < 260; i++) { const x = r() * 1024, y = r() * 1024, l = 10 + r() * 26; g.lineWidth = 2 + r() * 2.5;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke(); }
});
/** hull planking: v maps y -6..12 (canvas top = y 12); dark oak, plank seams, a gold wale band */
const HV = (y: number) => (1 - (y + 6) / 18) * 1024;
const hullTex = (dark: boolean) => ctex(dark ? "hullWreck" : "hull", 512, 1024, (g, r) => {
  const base = dark ? "#4a4038" : "#6e4529";
  g.fillStyle = base; g.fillRect(0, 0, 512, 1024);
  for (let y = 0; y < 1024; y += 14) { g.fillStyle = jit(r, base, 0.12, 4, 0.1); g.fillRect(0, y, 512, 13); g.fillStyle = "rgba(25,12,8,0.55)"; g.fillRect(0, y + 13, 512, 1.5); }
  for (let i = 0; i < 90; i++) { g.fillStyle = "rgba(25,12,8,0.5)"; g.fillRect(r() * 512, Math.floor(r() * 73) * 14, 2, 13); }
  const band = (y0: number, y1: number, col: string) => { g.fillStyle = col; g.fillRect(0, HV(y1), 512, HV(y0) - HV(y1)); };
  band(-6, 0.15, dark ? "#3e3a34" : "#5a3a24");                       // below the waterline (hidden mostly)
  band(4.0, 4.28, dark ? "#7d7258" : "#d9a93a"); band(4.28, 4.34, "#3a2414");
  band(8.0, 8.3, dark ? "#7d7258" : "#d9a93a");
  if (!dark) for (let x = 16; x < 512; x += 64) { g.fillStyle = "#e3b84a"; g.beginPath(); g.arc(x, HV(4.14), 6, 0, 7); g.fill(); }
});
const deckTex = () => ctex("deckPl", 512, 512, (g, r) => {
  g.fillStyle = "#b98a58"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = jit(r, "#b98a58", 0.1); g.fillRect(x, 0, 30, 512); g.fillStyle = "#5a3a22"; g.fillRect(x + 30, 0, 2, 512); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "#5a3a22"; g.fillRect(Math.floor(r() * 16) * 32, r() * 512, 30, 2); }
});
/** the gilded stern: red field, gold frame + carved figures as simple shapes */
const sternTex = () => ctex("stern", 512, 768, (g, r) => {
  g.fillStyle = "#a52c2a"; g.fillRect(0, 0, 512, 768);
  g.strokeStyle = "#e3b84a"; g.lineWidth = 18; g.strokeRect(24, 24, 464, 720);
  g.lineWidth = 8; g.strokeRect(60, 70, 392, 300);
  // coat of arms shape (generic, no real emblem): blue shield + two gold lions as blobs
  g.fillStyle = "#2c5fa8"; g.beginPath(); g.moveTo(196, 120); g.lineTo(316, 120); g.lineTo(316, 240); g.quadraticCurveTo(256, 320, 196, 240); g.closePath(); g.fill();
  g.strokeStyle = "#e3b84a"; g.lineWidth = 8; g.stroke();
  g.fillStyle = "#e3b84a"; for (const x of [130, 382]) { g.beginPath(); g.ellipse(x, 220, 42, 70, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x, 140, 30, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(216, 110); g.lineTo(236, 80); g.lineTo(256, 104); g.lineTo(276, 80); g.lineTo(296, 110); g.closePath(); g.fill(); // crown
  // stern windows (gallery)
  for (let i = 0; i < 4; i++) { const x = 82 + i * 92; g.fillStyle = "#e3b84a"; g.fillRect(x - 6, 430, 72, 92); g.fillStyle = "#2a2230"; g.fillRect(x, 436, 60, 80); }
  for (let i = 0; i < 26; i++) { g.fillStyle = "#e3b84a"; g.beginPath(); g.arc(40 + (i % 13) * 36, i < 13 ? 580 : 650, 9 + r() * 4, 0, 7); g.fill(); }
});
const sandTex = () => ctex("sand", 1024, 1024, (g, r) => {
  g.fillStyle = "#b9b08a"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 22) {
    g.strokeStyle = "rgba(120,110,80,0.4)"; g.lineWidth = 5; g.beginPath();
    for (let x = 0; x <= 1024; x += 16) { const yy = y + 7 * Math.sin(x / 70 + y) + 4 * Math.sin(x / 23); if (x) g.lineTo(x, yy); else g.moveTo(x, yy); }
    g.stroke();
  }
  for (let i = 0; i < 300; i++) { g.fillStyle = jit(r, "#d6cfae", 0.1); g.beginPath(); g.arc(r() * 1024, r() * 1024, 2 + r() * 3, 0, 7); g.fill(); }
});
const flagTexSE = () => ctex("flagSE", 300, 190, (g) => {
  g.fillStyle = "#1f5fa8"; g.fillRect(0, 0, 300, 190);
  g.fillStyle = "#f2c230"; g.fillRect(0, 76, 300, 38); g.fillRect(94, 0, 38, 190);
});
const wallTex = () => ctex("musWall", 512, 512, (g, r) => {
  g.fillStyle = "#2c4a55"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 128) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x, 0, 6, 512); }
  for (let i = 0; i < 200; i++) { g.fillStyle = jit(r, "#2c4a55", 0.08); g.fillRect(r() * 512, r() * 512, 8, 8); }
});
const roomTex = () => ctex("roomWall", 512, 512, (g) => {
  g.fillStyle = "#3d4f88"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(x, 0, 28, 512); }
});

/** every lens position of the film looking at its subject (houses there are left out) */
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

// ---------------- the ship (v2: detailed) ----------------
type Ship = { g: THREE.Group; lids: THREE.Object3D[]; guns: THREE.Mesh[]; sails: THREE.Object3D[]; furled: THREE.Object3D[]; cloth: THREE.Mesh[]; cables: THREE.Mesh[]; foam: THREE.Mesh | null };
const MASTS: [number, number][] = [[-12, 24], [-1, 28], [12, 17]]; // x, height above the deck
const shipMat = (key: string, p: THREE.MeshLambertMaterialParameters) => lam(key, () => p);
/** red lid with a gold lion mask (the real Vasa's port lids carried carved lion heads) */
const lionLidTex = (dark: boolean) => ctex(dark ? "lionLidW" : "lionLid", 256, 256, (g) => {
  g.fillStyle = dark ? "#55483e" : "#c0322a"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = dark ? "#7d7258" : "#e8b844"; g.lineWidth = 12; g.strokeRect(10, 10, 236, 236);
  const gold = dark ? "#857a62" : "#f0c24c", dk = dark ? "#4a4038" : "#8a5a14";
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; g.fillStyle = i % 2 ? gold : (dark ? "#6f6450" : "#d9a030");
    g.beginPath(); g.ellipse(128 + Math.cos(a) * 66, 132 + Math.sin(a) * 66, 26, 16, a, 0, 7); g.fill(); }
  g.fillStyle = gold; g.beginPath(); g.arc(128, 132, 58, 0, 7); g.fill();
  g.fillStyle = dk; for (const x of [106, 150]) { g.beginPath(); g.ellipse(x, 116, 9, 7, 0, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(116, 140); g.lineTo(140, 140); g.lineTo(128, 154); g.closePath(); g.fill();
  g.lineWidth = 6; g.strokeStyle = dk; g.beginPath(); g.arc(128, 160, 22, 0.2, 2.94); g.stroke();
  g.fillStyle = "#1a1418"; g.beginPath(); g.ellipse(128, 174, 16, 10, 0, 0, 7); g.fill(); // open mouth (the gun muzzle)
});
/** oak strakes with grain + nails, tarred below the waterline, a red-and-gold frieze under the rail */
const hullTex2 = (dark: boolean) => ctex(dark ? "hull2W" : "hull2", 1024, 2048, (g, r) => {
  const H = 2048, Y = (y: number) => (1 - (y + 6) / 18) * H, base = dark ? "#4c4239" : "#7a4b2b";
  g.fillStyle = base; g.fillRect(0, 0, 1024, H);
  const sh = 26;
  for (let y = 0; y < H; y += sh) {
    g.fillStyle = jit(r, base, 0.14, 5, 0.12); g.fillRect(0, y, 1024, sh - 2);
    for (let k = 0; k < 18; k++) { g.strokeStyle = r() < 0.5 ? "rgba(40,20,10,0.25)" : "rgba(200,140,90,0.15)"; g.lineWidth = 1.5;
      const x = r() * 1024, yy = y + 3 + r() * (sh - 8); g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + 40, yy + 2, x + 90, yy - 2, x + 140 + r() * 120, yy); g.stroke(); }
    g.fillStyle = "rgba(20,10,6,0.6)"; g.fillRect(0, y + sh - 2, 1024, 2);
    for (let x = (y / sh) % 2 ? 0 : 90; x < 1024; x += 180) { g.fillRect(x, y, 2, sh - 2); g.fillStyle = "rgba(30,20,15,0.55)"; g.fillRect(x + 8, y + 8, 3, 3); g.fillRect(x + 8, y + sh - 10, 3, 3); g.fillStyle = "rgba(20,10,6,0.6)"; }
  }
  g.fillStyle = dark ? "#3a3530" : "#2c1e16"; g.fillRect(0, Y(0.25), 1024, Y(-6) - Y(0.25));          // tar below the waterline
  const frieze = (y0: number, y1: number) => {
    g.fillStyle = dark ? "#5a4a40" : "#a83228"; g.fillRect(0, Y(y1), 1024, Y(y0) - Y(y1));
    g.fillStyle = dark ? "#857a62" : "#e8b844"; g.fillRect(0, Y(y1), 1024, 8); g.fillRect(0, Y(y0) - 8, 1024, 8);
    g.strokeStyle = dark ? "#857a62" : "#f0c24c"; g.lineWidth = 7;
    const m = (Y(y0) + Y(y1)) / 2, a = (Y(y0) - Y(y1)) * 0.3;
    for (let x = 0; x < 1024; x += 128) { g.beginPath(); g.moveTo(x, m); g.bezierCurveTo(x + 32, m - a * 1.6, x + 64, m - a * 1.6, x + 64, m); g.bezierCurveTo(x + 64, m + a * 1.6, x + 96, m + a * 1.6, x + 128, m); g.stroke();
      g.fillStyle = dark ? "#857a62" : "#f0c24c"; g.beginPath(); g.arc(x + 64, m, a * 0.55, 0, 7); g.fill(); }
  };
  frieze(4.35, 5.25); frieze(8.6, 9.5);
});
/** taller, richer gilded stern */
const sternTex2 = () => ctex("stern2", 768, 1024, (g, r) => {
  g.fillStyle = "#a52c2a"; g.fillRect(0, 0, 768, 1024);
  const gold = "#ecbd48", gd = "#b58420";
  g.strokeStyle = gold; g.lineWidth = 22; g.strokeRect(20, 20, 728, 984);
  for (const x of [40, 728]) { g.fillStyle = gold; g.fillRect(x - 18, 40, 36, 940); for (let y = 60; y < 980; y += 60) { g.fillStyle = gd; g.fillRect(x - 18, y, 36, 8); g.fillStyle = gold; } } // columns
  // central crest: shield, crown, two rampant lions (generic heraldry, drawn as shapes)
  g.fillStyle = "#2c5fa8"; g.beginPath(); g.moveTo(300, 150); g.lineTo(468, 150); g.lineTo(468, 320); g.quadraticCurveTo(384, 420, 300, 320); g.closePath(); g.fill();
  g.strokeStyle = gold; g.lineWidth = 12; g.stroke();
  g.fillStyle = gold; g.fillRect(376, 160, 16, 230); g.fillRect(310, 240, 148, 16);
  g.beginPath(); g.moveTo(306, 140); g.lineTo(330, 82); g.lineTo(358, 122); g.lineTo(384, 66); g.lineTo(410, 122); g.lineTo(438, 82); g.lineTo(462, 140); g.closePath(); g.fill();
  for (const [x, s] of [[200, 1], [568, -1]] as [number, number][]) {
    g.save(); g.translate(x, 290); g.scale(s, 1);
    g.beginPath(); g.ellipse(0, 40, 50, 95, -0.25, 0, 7); g.fill(); g.beginPath(); g.arc(20, -70, 46, 0, 7); g.fill();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; g.beginPath(); g.arc(20 + Math.cos(a) * 46, -70 + Math.sin(a) * 46, 16, 0, 7); g.fill(); }
    g.fillStyle = gd; g.beginPath(); g.arc(34, -78, 7, 0, 7); g.fill(); g.fillStyle = gold;
    g.fillRect(40, -20, 60, 16); g.fillRect(-10, 120, 22, 70); g.fillRect(30, 120, 22, 70);
    g.restore();
  }
  // gallery windows + balustrade
  for (let i = 0; i < 5; i++) { const x = 92 + i * 120; g.fillStyle = gold; g.fillRect(x - 8, 560, 96, 130); g.fillStyle = "#3a2e40"; g.fillRect(x, 568, 80, 114);
    g.fillStyle = "rgba(255,220,140,0.55)"; g.fillRect(x + 6, 574, 30, 50); g.strokeStyle = gold; g.lineWidth = 4; g.strokeRect(x, 568, 80, 114); g.beginPath(); g.moveTo(x + 40, 568); g.lineTo(x + 40, 682); g.stroke(); }
  g.fillStyle = gold; g.fillRect(40, 700, 688, 16);
  for (let x = 60; x < 720; x += 26) { g.beginPath(); g.ellipse(x, 742, 8, 22, 0, 0, 7); g.fill(); }
  g.fillRect(40, 766, 688, 14);
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? gold : gd; g.beginPath(); g.arc(70 + i * 57, 860 + 20 * Math.sin(i), 18 + r() * 6, 0, 7); g.fill(); }
  for (let x = 60; x < 720; x += 40) { g.fillStyle = gold; g.beginPath(); g.moveTo(x, 940); g.quadraticCurveTo(x + 20, 900, x + 40, 940); g.fill(); }
});
/** sail cloth: cream panels with seams, a hem, reef points and a little weathering */
const sailTex = () => ctex("sailCloth", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#f6eed8"); gr.addColorStop(1, "#e6d6b2");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 51) { g.fillStyle = "rgba(150,120,80,0.28)"; g.fillRect(x, 0, 3, 512); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x + 3, 0, 2, 512); }
  g.strokeStyle = "rgba(140,110,70,0.5)"; g.lineWidth = 10; g.strokeRect(5, 5, 502, 502);
  for (const y of [110, 160]) for (let x = 20; x < 500; x += 34) { g.fillStyle = "rgba(120,90,60,0.6)"; g.fillRect(x, y, 3, 14); }
  for (let i = 0; i < 30; i++) { const x = r() * 512, y = r() * 512, rr = 20 + r() * 60, gg = g.createRadialGradient(x, y, 0, x, y, rr); gg.addColorStop(0, "rgba(160,130,90,0.08)"); gg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
});
const foamTex = () => ctex("foamRing", 512, 128, (g, r) => {
  g.clearRect(0, 0, 512, 128);
  for (let i = 0; i < 260; i++) { const x = r() * 512, y = 10 + Math.pow(r(), 1.6) * 110, rr = 3 + r() * 9 * (1 - y / 140); g.fillStyle = `rgba(255,255,255,${0.95 - y / 160})`; g.beginPath(); g.ellipse(x, y, rr * 1.8, rr, 0, 0, 7); g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(0, 0, 512, 10);
});
const deckTex2 = () => ctex("deckPl2", 1024, 1024, (g, r) => {
  g.fillStyle = "#c39462"; g.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 40) { g.fillStyle = jit(r, "#c39462", 0.1); g.fillRect(x, 0, 37, 1024); g.fillStyle = "#4a2e1a"; g.fillRect(x + 37, 0, 3, 1024);
    for (let y = Math.floor(r() * 300); y < 1024; y += 300 + Math.floor(r() * 200)) { g.fillRect(x, y, 37, 3); g.fillStyle = "rgba(40,25,15,0.6)"; g.fillRect(x + 6, y + 8, 3, 3); g.fillRect(x + 28, y + 8, 3, 3); g.fillStyle = "#4a2e1a"; } }
  for (let i = 0; i < 300; i++) { g.strokeStyle = "rgba(90,55,30,0.25)"; g.lineWidth = 1.5; const x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y + 30 + r() * 60); g.stroke(); }
});
const gratingTex = () => ctex("grating", 256, 256, (g) => {
  g.fillStyle = "#6b4426"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#1e140e";
  for (let y = 12; y < 256; y += 32) for (let x = 12; x < 256; x += 32) g.fillRect(x, y, 18, 18);
});

const buildShip = (mode: "full" | "wreck" | "museum", kit: Kit): Ship => {
  const g = new THREE.Group(), b = new Batch(), dark = mode === "wreck";
  const out: Ship = { g, lids: [], guns: [], sails: [], furled: [], cloth: [], cables: [], foam: null };
  const NX = 72, NV = 18, rail = 1.0, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const ringPts = (u: number): [number, number][] => {
    const k = keelY(u), t = deckY(u), hb = halfBeam(u), pts: [number, number][] = [];
    const side = (v: number) => [k + (t - k) * v, hb * widthK(v)] as [number, number];
    const top = side(1);
    pts.push([t + rail, -top[1] * 0.97]);
    for (let i = NV; i >= 0; i--) { const [y, z] = side(i / NV); pts.push([y, -z]); }
    for (let i = 1; i <= NV; i++) { const [y, z] = side(i / NV); pts.push([y, z]); }
    pts.push([t + rail, top[1] * 0.97]);
    return pts;
  };
  const NR = ringPts(0.5).length, U = (i: number) => 0.012 + (i / NX) * 0.988, X = (u: number) => -HULL_L / 2 + u * HULL_L;
  for (let i = 0; i <= NX; i++) { const u = U(i), x = X(u); ringPts(u).forEach(([y, z]) => { pos.push(x, y, z); uv.push(x / 8, (y + 6) / 18); }); }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NR - 1; j++) { const a = i * NR + j, b2 = a + 1, c = a + NR, d = c + 1; idx.push(a, c, b2, b2, c, d); }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  hg.setIndex(idx); hg.computeVertexNormals();
  b.add(hg, lam(dark ? "hull2W" : "hull2M", () => ({ map: hullTex2(dark), side: THREE.DoubleSide })));
  // raised wales (black bands) along both sides
  const waleM = shipMat(dark ? "waleW" : "waleM", { color: dark ? "#2e2a26" : "#2a1a12" });
  for (const wy of [0.75, 2.25, 3.75]) for (const s of [-1, 1]) for (let i = 0; i < NX; i++) {
    const u0 = U(i), u1 = U(i + 1), x0 = X(u0), x1 = X(u1);
    if (wy > deckY(u0) - 0.2 || wy < keelY(u0) + 0.5) continue;
    const z0 = hullZ(x0, wy) + 0.1, z1 = hullZ(x1, wy) + 0.1;
    b.add(quad(V(x0, wy - 0.13, s * z0), V(x1, wy - 0.13, s * z1), V(x1, wy + 0.13, s * z1), V(x0, wy + 0.13, s * z0)), waleM);
    b.add(quad(V(x0, wy + 0.13, s * z0), V(x1, wy + 0.13, s * z1), V(x1, wy + 0.13, s * (z1 - 0.12)), V(x0, wy + 0.13, s * (z0 - 0.12))), waleM);
  }
  // deck
  const deckM = lam(dark ? "deckW" : "deck2M", () => ({ map: dark ? undefined : deckTex2(), color: dark ? "#5a5248" : "#ffffff", side: THREE.DoubleSide }));
  for (let i = 0; i < NX; i++) {
    const u0 = U(i), u1 = U(i + 1), x0 = X(u0), x1 = X(u1), y0 = deckY(u0), y1 = deckY(u1), z0 = halfBeam(u0) * widthK(1), z1 = halfBeam(u1) * widthK(1);
    b.add(quad(V(x0, y0, z0), V(x1, y1, z1), V(x1, y1, -z1), V(x0, y0, -z0), z0 / 2.5, (x1 - x0) / 5, -z0 / 2.5, 0), deckM);
  }
  // castle break: bulkheads where the deck steps up (aft castle front + forecastle back)
  const gold = shipMat(dark ? "goldW" : "goldM", { color: dark ? "#7d7258" : "#e8b440" });
  const wood = shipMat(dark ? "sparW" : "sparM", { color: dark ? "#3e3630" : "#7a5032" });
  const redM = shipMat(dark ? "redW" : "redM", { color: dark ? "#55483e" : "#a83228" });
  // stern transom + quarter galleries + lanterns
  const ring = ringPts(1.0), sx = HULL_L / 2 + 0.01, sm = lam(dark ? "sternW" : "stern2M", () => dark ? { color: "#4a4038" } : { map: sternTex2() });
  const ys = ring.map((p) => p[0]), yMin = Math.min(...ys), yMax = Math.max(...ys);
  for (let j = 0; j < ring.length - 1; j++) {
    const [ya, za] = ring[j], [yb, zb] = ring[j + 1], cy = (yMin + yMax) / 2;
    const geo = new THREE.BufferGeometry(), Uz = (z: number) => 0.5 + z / 7, W = (y: number) => (y - yMin) / (yMax - yMin);
    geo.setAttribute("position", new THREE.Float32BufferAttribute([sx, cy, 0, sx, ya, za, sx, yb, zb], 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute([0.5, W(cy), Uz(za), W(ya), Uz(zb), W(yb)], 2));
    geo.computeVertexNormals(); b.add(geo, sm);
  }
  const winM = new THREE.MeshBasicMaterial({ color: dark ? "#2a2a2a" : new THREE.Color(1.6, 1.25, 0.6) });
  for (const s of [-1, 1]) { // quarter galleries: little gilded balconies on the stern quarters
    const gx = 19.6, gz = s * (halfBeam(uOf(gx)) * widthK(1) + 0.55);
    b.add(new THREE.BoxGeometry(4.2, 3.0, 1.1), redM, new THREE.Matrix4().makeTranslation(gx, 7.4, gz));
    b.add(new THREE.BoxGeometry(4.5, 0.25, 1.4), gold, new THREE.Matrix4().makeTranslation(gx, 5.85, gz));
    b.add(new THREE.BoxGeometry(4.5, 0.25, 1.4), gold, new THREE.Matrix4().makeTranslation(gx, 8.95, gz));
    b.add(new THREE.SphereGeometry(1.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.7, 0.9, 0.9), gold, new THREE.Matrix4().makeTranslation(gx, 9.05, gz));
    b.add(new THREE.ConeGeometry(0.9, 1.6, 10).scale(1.4, 1, 0.8), gold, new THREE.Matrix4().makeTranslation(gx, 5.0, gz));
    for (const wx of [-1.2, 0, 1.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.3), winM); w.position.set(gx + wx, 7.4, gz + s * 0.56); w.rotation.y = s > 0 ? 0 : Math.PI; w.layers.set(NOINK); g.add(w); }
  }
  for (const lz of [-2.2, 0, 2.2]) { // three stern lanterns
    const top = deckY(1) + rail + 0.2;
    b.add(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), gold, new THREE.Matrix4().makeTranslation(sx - 0.4, top + 0.7, lz));
    b.add(new THREE.CylinderGeometry(0.42, 0.3, 0.3, 8), gold, new THREE.Matrix4().makeTranslation(sx - 0.4, top + 1.5, lz));
    b.add(new THREE.ConeGeometry(0.45, 0.7, 8), gold, new THREE.Matrix4().makeTranslation(sx - 0.4, top + 2.6, lz));
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.75, 8), new THREE.MeshBasicMaterial({ color: dark ? "#333" : new THREE.Color(1.8, 1.4, 0.7) }));
    glass.position.set(sx - 0.4, top + 2.0, lz); g.add(glass);
  }
  // rails: gold cap + balusters on the castles
  for (let i = 0; i < NX; i++) {
    const u0 = U(i), u1 = U(i + 1), x0 = X(u0), x1 = X(u1);
    for (const s of [-1, 1]) {
      const za = s * halfBeam(u0) * widthK(1) * 0.97, zb = s * halfBeam(u1) * widthK(1) * 0.97, ya = deckY(u0) + rail, yb = deckY(u1) + rail;
      b.add(boxSeg(V(x0, ya + 0.05, za), V(x1, yb + 0.05, zb), 0.32, 0.14), gold);
      if ((u0 > 0.74 || u0 < 0.2) && i % 2 === 0) b.add(new THREE.CylinderGeometry(0.07, 0.09, 0.7, 6), gold, new THREE.Matrix4().makeTranslation(x0, ya + 0.75, za * 0.98));
      if ((u0 > 0.74 || u0 < 0.2)) b.add(boxSeg(V(x0, ya + 1.1, za * 0.98), V(x1, yb + 1.1, zb * 0.98), 0.14, 0.1), gold);
    }
  }
  // beakhead + lion figurehead + bowsprit
  const cyl = (r0: number, r1: number, a: THREE.Vector3, c: THREE.Vector3, m: THREE.Material, seg = 10) => {
    const d = c.clone().sub(a), L = d.length(), geo = new THREE.CylinderGeometry(r1, r0, L, seg);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
    b.add(geo, m, new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), q, V(1, 1, 1)));
  };
  b.add(new THREE.CylinderGeometry(0.5, 1.6, 5.2, 4, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 4).scale(1, 0.55, 1), wood, new THREE.Matrix4().makeTranslation(-24.6, 4.0, 0));
  b.add(boxSeg(V(-27, 4.5, 0), V(-22.5, 5.6, 0), 0.25, 1.4), gold);
  if (mode !== "wreck") cyl(0.34, 0.18, V(-21, 6.4, 0), V(-36, 11.5, 0), wood);
  const lion = new THREE.Matrix4().makeTranslation(-27.4, 4.9, 0); // leaping gold lion, chest forward
  b.add(new THREE.SphereGeometry(0.85, 14, 10).scale(1.7, 0.9, 0.8).rotateZ(0.5), gold, lion.clone().multiply(new THREE.Matrix4().makeTranslation(0.9, -0.5, 0)));
  b.add(new THREE.SphereGeometry(0.62, 14, 10), gold, lion.clone().multiply(new THREE.Matrix4().makeTranslation(-0.6, 0.55, 0)));
  b.add(new THREE.TorusGeometry(0.62, 0.3, 8, 18).rotateY(Math.PI / 2), gold, lion.clone().multiply(new THREE.Matrix4().makeTranslation(-0.45, 0.55, 0)));
  b.add(new THREE.SphereGeometry(0.3, 10, 8).scale(1.3, 0.8, 1), gold, lion.clone().multiply(new THREE.Matrix4().makeTranslation(-1.1, 0.35, 0)));
  for (const z of [-0.35, 0.35]) cyl(0.18, 0.14, V(-27.6, 4.6, z), V(-28.6, 4.1, z * 1.2), gold, 8);
  // masts, tops, yards, sails, rigging
  const ropeM = shipMat("rope", { color: dark ? "#2e2a26" : "#3a2a1c" });
  const rope = (a: THREE.Vector3, c: THREE.Vector3, r = 0.045) => cyl(r, r, a, c, ropeM, 4);
  const clothMat = twoTone(new THREE.MeshLambertMaterial({ map: sailTex(), side: THREE.DoubleSide }));
  const mastTops: THREE.Vector3[] = [];
  MASTS.forEach(([mx, mh], mi) => {
    const base = deckY(uOf(mx)), full = base + mh, top = base + (dark ? mh * (mi === 1 ? 0.45 : 0.3) : mode === "museum" ? mh * 0.8 : mh);
    const topY = base + mh * 0.55;
    cyl(0.48, 0.34, V(mx, base - 0.2, 0), V(mx, Math.min(top, topY + 0.6), 0), wood);
    if (top > topY + 0.6) cyl(0.28, 0.16, V(mx, topY - 1.2, 0.45), V(mx, top, 0.45), wood);
    mastTops.push(V(mx, top, 0));
    if (dark) return;
    // the top (platform) with a rail
    b.add(new THREE.CylinderGeometry(1.3, 1.1, 0.35, 16), wood, new THREE.Matrix4().makeTranslation(mx, topY, 0));
    b.add(new THREE.TorusGeometry(1.3, 0.07, 6, 24).rotateX(Math.PI / 2), gold, new THREE.Matrix4().makeTranslation(mx, topY + 0.8, 0));
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 4), wood, new THREE.Matrix4().makeTranslation(mx + Math.cos(a) * 1.3, topY + 0.4, Math.sin(a) * 1.3)); }
    // shrouds + ratlines down to the deck edge, both sides
    for (const s of [-1, 1]) {
      const zs = s * (halfBeam(uOf(mx)) * widthK(1) + 0.35), yd = base + 0.8, n = 5, tops: THREE.Vector3[] = [], feet: THREE.Vector3[] = [];
      b.add(boxSeg(V(mx - 2.2, yd, zs), V(mx + 2.2, yd, zs), 0.3, 0.35), wood); // channel (chain-wale)
      for (let k = 0; k < n; k++) { const fx = mx - 2 + (4 * k) / (n - 1), ft = V(fx, yd, zs), tp = V(mx + (k - 2) * 0.12, topY - 0.2, s * 0.9);
        rope(ft, tp); tops.push(tp); feet.push(ft); }
      for (let h = 0.06; h < 0.95; h += 0.06) { const a = feet[0].clone().lerp(tops[0], h), c = feet[n - 1].clone().lerp(tops[n - 1], h); rope(a, c, 0.025); }
      if (top > topY + 1) rope(V(mx, topY + 0.2, s * 1.25), V(mx, top - 0.5, s * 0.25), 0.035);
    }
    if (mode === "museum") return;
    // yards + sails (scale.y furls them), plus a furled roll for when the sails are up
    const yards = [[0.3, 0.53, 0.52], [0.6, 0.9, 0.38]];
    for (const [lo, hi, wk] of yards) {
      const yTop = base + mh * hi, yBot = base + mh * lo, w = mh * wk;
      cyl(0.2, 0.2, V(mx - 0.5, yTop, -w / 2 - 0.6), V(mx - 0.5, yTop, w / 2 + 0.6), wood, 8);
      rope(V(mx - 0.5, yTop, -w / 2 - 0.5), V(mx, full * 0.98, 0), 0.03); rope(V(mx - 0.5, yTop, w / 2 + 0.5), V(mx, full * 0.98, 0), 0.03);
      const sg = new THREE.PlaneGeometry(w, yTop - yBot, 14, 10), sp = sg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sp.count; i++) { const z = sp.getX(i), y = sp.getY(i), hz = w / 2, hy = (yTop - yBot) / 2;
        sp.setXYZ(i, -1.3 * (1 - (z / hz) ** 2) * (1 - ((y - hy * 0.2) / (hy * 1.2)) ** 2) - 0.6, y - hy, z * (1 - 0.06 * (1 - (y + hy) / (2 * hy)))); }
      sg.computeVertexNormals();
      const sail = new THREE.Mesh(sg, clothMat); sail.castShadow = true; sail.receiveShadow = true;
      sail.userData.base = Float32Array.from(sp.array as Float32Array); sail.userData.w = w; out.cloth.push(sail);
      const holder = new THREE.Group(); holder.position.set(mx - 0.1, yTop, 0); holder.add(sail); g.add(holder); out.sails.push(holder);
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, w * 0.96, 10).rotateX(Math.PI / 2), clothMat);
      roll.position.set(mx - 0.75, yTop - 0.35, 0); roll.castShadow = true; g.add(roll); out.furled.push(roll);
    }
    // pennant (waves)
    const pen = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.6, 12, 1).translate(3, 0, 0), new THREE.MeshLambertMaterial({ color: mi === 1 ? "#f2c230" : "#1f5fa8", side: THREE.DoubleSide }));
    twoTone(pen.material as THREE.MeshLambertMaterial);
    const pp = pen.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pp.count; i++) pp.setY(i, pp.getY(i) * (1 - pp.getX(i) / 6.6));
    pen.userData.base = Float32Array.from(pp.array as Float32Array); pen.position.set(mx + 0.45, top + 0.15, 0.45); pen.rotation.y = -0.25; g.add(pen); out.cloth.push(pen);
  });
  // stays between the masts and to the bowsprit
  if (mastTops.length === 3) {
    const mt = mastTops.map((v) => v.clone());
    rope(V(mt[0].x, deckY(uOf(mt[0].x)) + 24 * 0.55, 0), V(-34, 10.8, 0), 0.06);
    if (!dark) { rope(mt[0].clone().setY(mt[0].y - 0.4), V(-35.5, 11.2, 0), 0.04); rope(mt[1].clone().setY(mt[1].y - 0.4), mt[0].clone().setY(mt[0].y - 6), 0.04); rope(V(-1, deckY(0.5) + 28 * 0.55, 0), V(-12, deckY(uOf(-12)) + 1, 0), 0.06); rope(mt[2].clone().setY(mt[2].y - 0.4), V(-1, deckY(0.5) + 28 * 0.6, 0), 0.04); }
  }
  if (!dark) { // the big flag at the stern (waves)
    cyl(0.09, 0.06, V(23.6, deckY(1) + 1, 0), V(25.4, deckY(1) + 8, 0), wood, 6);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.8, 14, 4).translate(2.2, 0, 0), new THREE.MeshLambertMaterial({ map: flagTexSE(), side: THREE.DoubleSide }));
    twoTone(fl.material as THREE.MeshLambertMaterial);
    fl.userData.base = Float32Array.from((fl.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array);
    fl.position.set(25.2, deckY(1) + 6.4, 0); fl.rotation.y = -0.35; g.add(fl); out.cloth.push(fl);
  }
  // deck furniture: gratings, capstan, a ship's boat, barrels, coiled rope, deck cannons (Kenney Pirate Kit, CC0)
  if (mode !== "wreck") {
    const grate = lam("gratingM", () => ({ map: gratingTex() }));
    for (const gx of [-6.5, 4.5]) b.add(boxGeo(V(gx - 1.4, deckY(0.5), -1.2), V(gx + 1.4, deckY(0.5) + 0.25, 1.2)), grate);
    b.add(new THREE.CylinderGeometry(0.45, 0.6, 1.1, 12), wood, new THREE.Matrix4().makeTranslation(5.5, deckY(0.62) + 0.55, -2.2));
    for (let k = 0; k < 4; k++) cyl(0.06, 0.06, V(5.5 - 1.2 * Math.cos(k * 0.785), deckY(0.62) + 1.0, -2.2 - 1.2 * Math.sin(k * 0.785)), V(5.5 + 1.2 * Math.cos(k * 0.785), deckY(0.62) + 1.0, -2.2 + 1.2 * Math.sin(k * 0.785)), wood, 5);
    for (const [cx2, cz2] of [[-15, 2.8], [2.5, -3.6], [-3, 3.4]]) b.add(new THREE.TorusGeometry(0.4, 0.12, 6, 14).rotateX(Math.PI / 2), ropeM, new THREE.Matrix4().makeTranslation(cx2, deckY(uOf(cx2)) + 0.12, cz2));
    if (mode === "full") {
      prop(b, kit, "p_boat-row-large", 1.5, deckY(0.5) + 0.3, 0, 1.3, Math.PI / 2);
      for (const [bx, bz] of [[-9.5, 3.4], [-9.0, 2.6], [6.5, -3.5], [10.6, 3.2]]) prop(b, kit, "p_barrel", bx, deckY(uOf(bx)), bz, 0.95, bx);
      for (const [cx2, s] of [[-17, 1], [-17, -1], [14.5, 1], [14.5, -1]]) prop(b, kit, "p_cannon", cx2, deckY(uOf(cx2)), s * (halfBeam(uOf(cx2)) * widthK(1) - 1.0), 0.9, s > 0 ? 0 : Math.PI);
    }
  }
  // gun ports: dark openings, hinged lion-mask lids, bronze guns
  const holeM = new THREE.MeshBasicMaterial({ color: "#140e10" });
  const lidOut = lam(dark ? "lidOutW" : "lidOut", () => ({ map: lionLidTex(dark) })), lidIn = shipMat(dark ? "lidW" : "lidIn", { color: dark ? "#5a4a40" : "#d8483a" });
  const lidGeo = new THREE.BoxGeometry(1.0, 1.0, 0.1).translate(0, -0.5, 0);
  const lidMats = [lidIn, lidIn, lidIn, lidIn, lidOut, lidIn];
  const gunM = shipMat(dark ? "gunW" : "gunBronze2", { color: dark ? "#4c5a52" : "#9a7438" });
  const gunGeo = new THREE.CylinderGeometry(0.14, 0.21, 2.0, 12).rotateX(Math.PI / 2), muzzle = new THREE.TorusGeometry(0.17, 0.06, 6, 12);
  for (const y of PORT_ROWS) for (const x of PORT_X) for (const s of [-1, 1]) {
    const z = s * (hullZ(x, y) + 0.05);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), holeM); hole.position.set(x, y, z); hole.rotation.y = s > 0 ? 0 : Math.PI; hole.layers.set(NOINK); g.add(hole);
    b.add(boxSeg(V(x - 0.55, y - 0.5, z), V(x + 0.55, y - 0.5, z), 0.14, 0.18), gold);
    const hinge = new THREE.Group(); hinge.rotation.order = "YXZ"; hinge.position.set(x, y + 0.5, z + s * 0.06); hinge.rotation.y = s > 0 ? 0 : Math.PI;
    const lid = new THREE.Mesh(lidGeo, lidMats); lid.castShadow = true; hinge.add(lid); g.add(hinge); out.lids.push(hinge);
    const gun = new THREE.Mesh(gunGeo, gunM); gun.position.set(x, y - 0.06, z); gun.userData = { s, z }; gun.castShadow = true;
    const mz = new THREE.Mesh(muzzle, gunM); mz.position.z = s * 1.0; mz.rotation.y = 0; gun.add(mz); g.add(gun); out.guns.push(gun);
  }
  if (dark) {
    const cm = shipMat("cable", { color: "#2a2a30" });
    for (const [x, z] of [[-12, -5], [-12, 5], [10, -5], [10, 5]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 60, 6).translate(0, 30, 0), cm); c.position.set(x, deckY(uOf(x)) - 1, z * 0.9); g.add(c); out.cables.push(c);
    }
    // weed + silt on the wreck: green-brown blotches
    const weed = shipMat("weed", { color: "#4f6a4a" });
    for (let k = 0; k < 0; k++) { const x = -20 + (k * 37) % 40, y = 1 + (k * 13) % 4, s = k % 2 ? 1 : -1; b.add(new THREE.SphereGeometry(0.4 + (k % 3) * 0.2, 6, 5).scale(1.6, 0.5, 0.4), weed, new THREE.Matrix4().makeTranslation(x, y, s * (hullZ(x, y) + 0.1))); }
  }
  // waterline foam ribbon (harbour ship only)
  if (mode === "full") {
    const fp: number[] = [], fu: number[] = [], fi: number[] = [], NF = 80;
    const outline: [number, number][] = [];
    for (let i = 0; i <= NF; i++) { const u = 0.02 + (i / NF) * 0.97, x = X(u); outline.push([x, hullZ(x, 0.0)]); }
    const loop = [...outline.map(([x, z]) => [x, z]), ...outline.slice().reverse().map(([x, z]) => [x, -z])] as [number, number][];
    loop.forEach(([x, z], i) => { const n = Math.hypot(x / 23, z / 5) || 1, ox = (x / 23) / n * 0.6, oz = (z / 5) / n * 1.4 + Math.sign(z) * 0.2;
      fp.push(x, 0.04, z, x + ox * 1.8, 0.04, z + oz * 1.8); fu.push(i / 12, 0, i / 12, 1); });
    for (let i = 0; i < loop.length - 1; i++) { const a = i * 2; fi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3)); fgeo.setAttribute("uv", new THREE.Float32BufferAttribute(fu, 2)); fgeo.setIndex(fi);
    const ft = foamTex().clone(); ft.needsUpdate = true; ft.wrapS = THREE.RepeatWrapping;
    const foam = new THREE.Mesh(fgeo, new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    foam.layers.set(NOINK); foam.renderOrder = 2; g.add(foam); out.foam = foam;
  }
  b.build(g);
  return out;
};
/** a thin box between two points (rails, rope ladders), w across, h tall */
function boxSeg(a: THREE.Vector3, c: THREE.Vector3, w: number, h: number) {
  const d = c.clone().sub(a), L = Math.max(0.01, d.length()), geo = new THREE.BoxGeometry(L, h, w);
  const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), d.normalize());
  return geo.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), q, V(1, 1, 1)));
}
const poseShip = (s: Ship, ports: number, guns: number, sails: number, t = 0, wind = 1, foamK = 1) => {
  for (const h of s.lids) h.rotation.x = -1.35 * ports;
  for (const m of s.guns) { const d = m.userData as { s: number; z: number }; m.position.z = d.z + d.s * (-0.95 + 1.3 * guns); m.visible = ports > 0.35; }
  for (const h of s.sails) { h.visible = sails > 0.02; h.scale.set(1, Math.max(0.04, sails), 1); }
  for (const r of s.furled) r.visible = sails < 0.5;
  for (const c of s.cloth) { // sails breathe, flags + pennants wave
    if (!c.visible && !c.parent?.visible) continue;
    const p = c.geometry.attributes.position as THREE.BufferAttribute, b0 = c.userData.base as Float32Array, a = p.array as Float32Array;
    if (c.userData.w) for (let i = 0; i < a.length; i += 3) { const z = b0[i + 2], y = b0[i + 1]; a[i] = b0[i] * (0.85 + 0.15 * wind) + 0.12 * Math.sin(t * 2.3 + z * 0.35 + y * 0.5); }
    else for (let i = 0; i < a.length; i += 3) { const x = b0[i]; a[i + 2] = b0[i + 2] + (0.08 + 0.12 * x) * Math.sin(t * 6 - x * 1.6); }
    p.needsUpdate = true; c.geometry.computeVertexNormals();
  }
  if (s.foam) { const m = s.foam.material as THREE.MeshBasicMaterial; m.map!.offset.x = (t * 0.06) % 1; m.opacity = foamK; s.foam.visible = foamK > 0.02; }
};

// sea look
const SEA_SKY = { c: ["#16586e", "#1e7590", "#2b93ad", "#4fb6c8", "#8fdde0"], e: [0, 6, 18, 40, 80] };
const SEA_FOG = "#2a8aa0";

export class World {
  root = new THREE.Group();
  harbour = new THREE.Group();
  section = new THREE.Group(); private slab = new THREE.Group();
  books = new THREE.Group(); private stack = new THREE.Group(); private bookList: THREE.Mesh[] = [];
  seabed = new THREE.Group();
  museum = new THREE.Group();
  private shipH!: Ship; private shipS!: Ship; private shipM!: Ship;
  private waves!: THREE.Mesh; private waveTex!: THREE.Texture;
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
    R.add(this.harbour, this.section, this.books, this.seabed, this.museum);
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
    for (let i = 0; i < 9; i++) { // clouds over the harbour (behind the far shore)
      const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.4, d = 2600 + (i % 3) * 400;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, LOOK.day.cloud), color: new THREE.Color(1.08, 1.08, 1.08), transparent: true, depthWrite: false, fog: false }));
      const w = 700 + (i % 4) * 220;
      m.position.set(Math.cos(a) * d, 380 + (i % 4) * 160, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.renderOrder = -0.8;
      this.clouds.push(m); R.add(m);
    }
    setSight(sightLines());
    this.buildHarbour(kit);
    this.buildSection();
    this.buildBooks();
    this.buildSeabed(kit);
    this.buildMuseum(kit);
    setSight([]);
  }

  private buildHarbour(kit: Kit) {
    const G = this.harbour, b = new Batch(), r = rng(5);
    const wt = rep(waterTex("harbWater", "#2f7fb6", "rgba(190,230,250,0.55)"), 60, 60);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), lam("harbWaterM", () => ({ map: wt })));
    water.position.set(0, WATER_Y - 0.08, -600); water.receiveShadow = true; G.add(water);
    // near water: a moving wave patch that follows the camera's focus (painted marks are world-anchored and drift)
    this.waveTex = waterTex("harbWater", "#2f7fb6", "rgba(190,230,250,0.55)").clone(); this.waveTex.needsUpdate = true;
    const wg = new THREE.PlaneGeometry(320, 320, 200, 200).rotateX(-Math.PI / 2);
    this.waves = new THREE.Mesh(wg, twoTone(new THREE.MeshLambertMaterial({ map: this.waveTex })));
    this.waves.receiveShadow = true; this.waves.frustumCulled = false; G.add(this.waves);
    // quay: stone face + cobbles, z 0 .. 24
    b.add(boxGeo(V(-160, -3, -0.2), V(160, 0, 0.6), 2), lam("quayFace", () => ({ map: stoneHD("quayHD", ["#a99d8c", "#9c907f", "#b3a796", "#958977"], "#6f6557") })));
    b.add(quad(V(-160, 0.01, 30), V(160, 0.01, 30), V(160, 0.01, 0), V(-160, 0.01, 0), 80, 7.5), lam("quayTop", () => ({ map: cobbleHD() })));
    const wood = lam("hWood", () => ({ color: "#8a5a36" })), iron = lam("hIron", () => ({ color: "#3a3540" }));
    for (let x = -60; x <= 60; x += 9) b.add(new THREE.CylinderGeometry(0.22, 0.28, 0.8, 10), iron, new THREE.Matrix4().makeTranslation(x, 0.4, 0.7)); // bollards
    const barrel = new THREE.CylinderGeometry(0.42, 0.42, 1.0, 12);
    for (const [x, z] of [[-9, 9], [-8.1, 9.4], [-8.6, 8.4], [-22, 11]]) b.add(barrel, wood, new THREE.Matrix4().makeTranslation(x, 0.5, z));
    for (const [x, z, s] of [[-24, 9.5, 1.1], [-25, 10.4, 0.8]]) b.add(new THREE.BoxGeometry(s, s, s), lam("crate", () => ({ color: "#b07a45" })), new THREE.Matrix4().makeTranslation(x, s / 2, z));
    // gabled houses behind the quay, fronts to the water
    let x = -78; let i = 0;
    while (x < 78) { const w = [7, 9, 8][i % 3], h = [8.4, 9.8, 11.2, 8.4][i % 4]; house(b, x + w / 2, 24, Math.PI, w, 8, h, i * 3 + 1, 0); x += w + 0.2; i++; }
    // the far shore: a low island with houses + a copper spire + trees
    b.add(boxGeo(V(-500, -2, -330), V(500, 0.6, -230)), lam("farLand", () => ({ color: "#7d9a58" })));
    b.add(boxGeo(V(-500, -3, -232), V(500, 0.4, -228), 2), lam("quayFace", () => ({})));
    x = -160; i = 0;
    while (x < 160) { const w = [8, 10, 9][i % 3], h = [10, 12, 14, 11][i % 4]; house(b, x + w / 2, -240, 0, w, 9, h, i * 5 + 2, 0.6); x += w + 0.5; i++; }
    const spire = lam("spire", () => ({ color: "#5fa88c" })), tower = lam("tower", () => ({ color: "#d8b07a" }));
    b.add(new THREE.BoxGeometry(9, 26, 9), tower, new THREE.Matrix4().makeTranslation(-28, 13.6, -252));
    b.add(new THREE.ConeGeometry(6.5, 26, 8), spire, new THREE.Matrix4().makeTranslation(-28, 39.6, -252));
    b.add(new THREE.BoxGeometry(40, 18, 16), tower, new THREE.Matrix4().makeTranslation(60, 9.6, -262)); // a palace block
    b.add(new THREE.BoxGeometry(41, 1.5, 17), spire, new THREE.Matrix4().makeTranslation(60, 19, -262));
    for (let k = 0; k < 24; k++) prop(b, kit, ["tree_tall", "tree_thin", "tree_small"][k % 3], -230 + r() * 460, 0.6, -300 + r() * 50, 9 + r() * 6, r() * 6);
    for (const [xx, zz, hh, n] of [[-300, -420, 30, "rock_largeD"], [260, -460, 40, "rock_largeB"]] as [number, number, number, string][]) prop(b, kit, n, xx, WATER_Y, zz, hh, r() * 6);
    b.build(G);
    this.shipH = buildShip("full", kit);
    G.add(this.shipH.g);
  }

  /** the cut-away hull slice at the widest frame (u 0.5), 3 m thick, seen from +x */
  private buildSection() {
    const G = this.section, S = this.slab, b = new Batch(), [sx, , sz] = SEC;
    const u = 0.5, k = keelY(u), t = deckY(u), hb = halfBeam(u), rail = 1.0, th = 0.4, X0 = -1.5, X1 = 1.5;
    const side = (v: number, inset = 0) => { const y = k + (t - k) * v; return [y, Math.max(0, hb * widthK(v) - inset)] as [number, number]; };
    const N = 20, outer: [number, number][] = [], inner: [number, number][] = [];
    for (let i = 0; i <= N; i++) { const v = i / N; outer.push(side(v)); inner.push([k + th + (t - k - th) * v, Math.max(0, hb * widthK(v) - th)]); }
    outer.push([t + rail, side(1)[1] * 0.97]); inner.push([t + rail, side(1)[1] * 0.97 - th]);
    const cutM = lam("secCut", () => ({ color: "#d9a868" })), shellM = lam("hullM", () => ({ map: hullTex(false), side: THREE.DoubleSide }));
    const backM = lam("secBack", () => ({ color: "#5a3622" })), deckM = lam("secDeck", () => ({ color: "#c79560" }));
    for (const s of [-1, 1]) for (let i = 0; i < outer.length - 1; i++) {
      const [ya, za] = outer[i], [yb, zb] = outer[i + 1], [yc, zc] = inner[i], [yd, zd] = inner[i + 1];
      b.add(quad(V(X1, ya, s * za), V(X1, yb, s * zb), V(X1, yd, s * zd), V(X1, yc, s * zc)), cutM);        // cut face ring
      b.add(quad(V(X0, ya, s * za), V(X1, ya, s * za), V(X1, yb, s * zb), V(X0, yb, s * zb), 0.5, 0.5), shellM); // outer shell
      if (s < 0) { const q1 = quad(V(X0, ya, -za), V(X0, yb, -zb), V(X0, yb, zb), V(X0, ya, za)); b.add(q1, backM); } // back wall
    }
    // decks (cut faces show as light bands): orlop, lower gun deck, upper gun deck, weather deck
    for (const y of [-1.2, PORT_ROWS[0] - 0.55, PORT_ROWS[1] - 0.55, t]) {
      const z = Math.max(0.2, hullZ(0, y) - th);
      b.add(boxGeo(V(X0, y - 0.18, -z), V(X1, y, z)), deckM);
    }
    // cannons on both gun decks, both sides, run out through the ports
    const gunM = lam("gunBronze", () => ({ color: "#8a6a3a" })), carM = lam("carriage", () => ({ color: "#7a4a2a" }));
    for (const y of PORT_ROWS) for (const s of [-1, 1]) {
      const z = hullZ(0, y) - th;
      b.add(new THREE.CylinderGeometry(0.2, 0.28, 2.4, 12).rotateX(Math.PI / 2), gunM, new THREE.Matrix4().makeTranslation(0, y, s * (z - 0.4)));
      b.add(new THREE.BoxGeometry(1.0, 0.45, 1.2), carM, new THREE.Matrix4().makeTranslation(0, y - 0.38, s * (z - 1.0)));
      for (const ox of [-0.8, 0.8]) b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 10).rotateX(Math.PI / 2), gunM, new THREE.Matrix4().makeTranslation(ox * 0.1, y - 0.55, s * (z - 0.6)));
    }
    // a few ballast stones low in the hold (too few)
    const st = lam("ballast", () => ({ color: "#8d8a90" }));
    for (const [z, sc] of [[-0.6, 0.38], [0.2, 0.32], [0.8, 0.36], [-0.1, 0.28]]) b.add(new THREE.DodecahedronGeometry(sc, 0), st, new THREE.Matrix4().makeTranslation(0.3, k + th + sc * 0.8, z));
    // mast stub + yard (it catches the breeze)
    b.add(new THREE.CylinderGeometry(0.3, 0.4, 13, 10), lam("sparM", () => ({ color: "#7a5032" })), new THREE.Matrix4().makeTranslation(-0.3, t + 6.5, 0));
    b.add(new THREE.CylinderGeometry(0.14, 0.14, 11, 6).rotateX(Math.PI / 2), lam("sparM", () => ({})), new THREE.Matrix4().makeTranslation(-0.3, t + 11, 0));
    b.build(S);
    const sailM = twoTone(new THREE.MeshLambertMaterial({ color: "#f3e7cc", side: THREE.DoubleSide }));
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.5).rotateY(Math.PI / 2), sailM); sail.position.set(-0.5, t + 8.2, 0); sail.castShadow = true; S.add(sail);
    S.position.set(sx, WATER_Y, sz); G.add(S);
    // water: a big translucent surface + the cut face of the water in front of the hull
    const wm = new THREE.MeshBasicMaterial({ color: "#3d74c8", transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
    const surf = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#20407a", transparent: true, opacity: 0.85 }));
    surf.position.set(sx - 200 - 1.8, WATER_Y, sz); surf.receiveShadow = true; G.add(surf);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(400, 14).rotateY(Math.PI / 2), wm); front.position.set(sx + 1.8, WATER_Y - 7, sz); front.layers.set(NOINK); front.renderOrder = 3; G.add(front);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#9cc4ff" })); top.position.set(sx + 1.8, WATER_Y + 0.01, sz); top.layers.set(NOINK); G.add(top);
    G.visible = false;
  }

  private buildBooks() {
    const G = this.books, b = new Batch(), [bx, , bz] = BOOKS;
    b.add(quad(V(bx - 30, 0, bz + 30), V(bx + 30, 0, bz + 30), V(bx + 30, 0, bz - 3), V(bx - 30, 0, bz - 3), 12, 6), lam("roomFloor", () => ({ map: planksHD() })));
    b.add(quad(V(bx - 30, 0, bz - 3), V(bx + 30, 0, bz - 3), V(bx + 30, 12, bz - 3), V(bx - 30, 12, bz - 3), 10, 2), lam("roomWallM", () => ({ map: roomTex() })));
    b.add(boxGeo(V(bx - 30, 0, bz - 2.95), V(bx + 30, 0.35, bz - 2.8)), lam("skirting", () => ({ color: "#e8dcc4" })));
    // window with the moon
    b.add(boxGeo(V(bx - 2.6, 1.5, bz - 2.98), V(bx - 0.8, 3.3, bz - 2.9)), lam("winFrame", () => ({ color: "#e8dcc4" })));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ color: "#1a2650" })); win.position.set(bx - 1.7, 2.4, bz - 2.88); win.layers.set(NOINK); G.add(win);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.1, 1.6) })); moon.position.set(bx - 1.35, 2.75, bz - 2.87); moon.layers.set(NOINK); G.add(moon);
    // stool
    const woodM = lam("stool", () => ({ color: "#a0683c" }));
    b.add(boxGeo(V(bx - 0.28, 0.42, bz - 0.28), V(bx + 0.28, 0.5, bz + 0.28)), woodM);
    for (const [x, z] of [[-0.24, -0.24], [0.2, -0.24], [-0.24, 0.2], [0.2, 0.2]]) b.add(boxGeo(V(bx + x, 0, bz + z), V(bx + x + 0.05, 0.42, bz + z + 0.05)), woodM);
    b.build(G);
    // the stack: small light books at the bottom, huge heavy books on top. Pivot = stool's right top edge
    const S = this.stack; S.position.set(bx + 0.24, 0.5, bz); G.add(S);
    const books: [number, number, number, string][] = [[0.36, 0.06, 0.26, "#3f7fb5"], [0.34, 0.05, 0.24, "#d9a441"], [0.32, 0.07, 0.25, "#5a8f4a"], [0.36, 0.05, 0.26, "#c25a7a"],
      [0.62, 0.17, 0.44, "#8c3b4a"], [0.7, 0.2, 0.48, "#2f5f6a"], [0.66, 0.22, 0.46, "#6a3f8c"], [0.58, 0.18, 0.42, "#b5653f"]];
    let y = 0;
    books.forEach(([w, h, d, col], i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), twoTone(new THREE.MeshLambertMaterial({ color: col })));
      const ox = -0.24 + (i % 2 ? 0.02 : -0.02);
      m.position.set(ox, y + h / 2, 0); m.castShadow = true; m.receiveShadow = true; m.userData = { y: y + h / 2, ox, i };
      const pages = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h * 0.8, d * 0.9), twoTone(new THREE.MeshLambertMaterial({ color: "#f4ecd8" }))); pages.position.x = 0.02; m.add(pages);
      S.add(m); this.bookList.push(m); y += h;
    });
    G.visible = false;
  }

  private buildSeabed(kit: Kit) {
    const G = this.seabed, b = new Batch(), r = rng(19), [cx, , cz] = SEAB;
    b.add(new THREE.CircleGeometry(400, 64).rotateX(-Math.PI / 2), lam("sandM", () => ({ map: rep(sandTex(), 40, 40) })), new THREE.Matrix4().makeTranslation(cx, 0, cz));
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = 18 + r() * 80; if (Math.sin(a) * d * 0.7 - 10 > 4) continue;
      prop(b, kit, ["rock_largeA", "rock_largeB", "rock_smallA", "rock_smallC", "stone_largeB", "rock_tallA"][i % 6], cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d * 0.7 - 10, 0.8 + r() * 3.5, r() * 6); }
    b.build(G);
    this.shipS = buildShip("wreck", kit);
    this.shipS.g.position.set(cx, 3.0, cz); this.shipS.g.rotation.set(0.1, 0.25, 0); G.add(this.shipS.g);
    poseShip(this.shipS, 0.3, 0, 0);
    G.visible = false;
  }

  private buildMuseum(kit: Kit) {
    const G = this.museum, b = new Batch(), [cx, , cz] = MUS;
    b.add(quad(V(cx - 60, 0, cz + 70), V(cx + 60, 0, cz + 70), V(cx + 60, 0, cz - 40), V(cx - 60, 0, cz - 40), 24, 22), lam("musFloor", () => ({ map: planksHD(), color: "#9a7a5e" })));
    const wm = lam("musWallM", () => ({ map: wallTex() }));
    b.add(quad(V(cx - 60, 0, cz - 30), V(cx + 60, 0, cz - 30), V(cx + 60, 45, cz - 30), V(cx - 60, 45, cz - 30), 12, 4), wm);
    b.add(quad(V(cx - 60, 0, cz + 70), V(cx - 60, 0, cz - 30), V(cx - 60, 45, cz - 30), V(cx - 60, 45, cz + 70), 10, 4), wm);
    b.add(quad(V(cx + 60, 0, cz - 30), V(cx + 60, 0, cz + 70), V(cx + 60, 45, cz + 70), V(cx + 60, 45, cz - 30), 10, 4), wm);
    b.add(quad(V(cx - 60, 45, cz + 70), V(cx + 60, 45, cz + 70), V(cx + 60, 45, cz - 30), V(cx - 60, 45, cz - 30)), lam("musCeil", () => ({ color: "#1c2c34" })));
    // cradle + a low railing round the ship
    const cr = lam("cradle", () => ({ color: "#3a3036" }));
    for (const x of [-15, -5, 5, 15]) b.add(boxGeo(V(cx + x - 0.8, 0, cz - 3), V(cx + x + 0.8, 1.2, cz + 3)), cr);
    const railM = lam("musRail", () => ({ color: "#c9b48a" }));
    b.add(boxGeo(V(cx - 32, 0.95, cz + 9), V(cx + 32, 1.05, cz + 9.1)), railM);
    for (let x = -32; x <= 32; x += 4) b.add(boxGeo(V(cx + x - 0.05, 0, cz + 9), V(cx + x + 0.05, 1.0, cz + 9.1)), railM);
    b.build(G, false);
    // warm spots on the walls
    const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.2) });
    for (let x = -50; x <= 50; x += 20) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), lampM); l.position.set(cx + x, 30, cz - 29.9); l.layers.set(NOINK); G.add(l); }
    this.shipM = buildShip("museum", kit);
    this.shipM.g.position.set(cx, 6.0, cz); G.add(this.shipM.g);
    poseShip(this.shipM, 1, 0.2, 0);
    G.visible = false;
  }

  private poseWaves(cx: number, cz: number, t: number, amp: number) {
    const step = 320 / 200, ox = Math.round(cx / step) * step, oz = Math.round(cz / step) * step;
    const g = this.waves.geometry, p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    const base = (g.userData.base ??= Float32Array.from(p.array as Float32Array)) as Float32Array, a = p.array as Float32Array, u = uv.array as Float32Array;
    for (let i = 0, j = 0; i < a.length; i += 3, j += 2) {
      const x = base[i] + ox, z = base[i + 2] + oz, d = Math.hypot(base[i], base[i + 2]), fade = amp * Math.max(0, 1 - d / 155);
      a[i] = x; a[i + 2] = z;
      a[i + 1] = WATER_Y + fade * (0.16 * Math.sin(0.33 * x + 1.0 * t) + 0.11 * Math.sin(0.23 * z - 0.8 * t + 0.04 * x) + 0.06 * Math.sin(0.71 * (x + z) + 1.9 * t) + 0.035 * Math.sin(1.4 * x - 1.1 * z + 2.6 * t));
      u[j] = x / 40 + t * 0.004; u[j + 1] = -z / 40 + t * 0.002;
    }
    p.needsUpdate = true; uv.needsUpdate = true; g.computeVertexNormals();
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
    const az = THREE.MathUtils.degToRad(s.place === "seabed" ? 20 : s.place === "museum" ? 120 : s.place === "deck" ? 110 : s.place === "harbour" ? 145 : 150);
    const el = THREE.MathUtils.degToRad(s.place === "seabed" ? 70 : s.place === "museum" ? 40 : L.el);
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
    const s = SHOTS[id - 1], L = LIGHTS[s.light], tt = f / FPS;
    const pl = s.place, isH = pl === "harbour" || pl === "deck", isSea = pl === "seabed";
    this.harbour.visible = isH; this.section.visible = pl === "section"; this.books.visible = pl === "books"; this.seabed.visible = isSea; this.museum.visible = pl === "museum";
    if (isH) {
      const p = shipPose(id, tt);
      this.shipH.g.position.set(p.x, p.y, p.z); this.shipH.g.rotation.set(p.roll, 0, 0);
      poseShip(this.shipH, p.ports, p.guns, p.sails, tt, id === 9 ? 1.4 : 1, id === 11 || p.y < -2 || Math.abs(p.roll) > 0.3 ? 0 : 1);
      this.shipH.g.visible = id !== 11;
      this.shipH.g.rotation.z = 0.012 * Math.sin(tt * 0.9 + 1);
    }
    if (pl === "section") this.slab.rotation.x = secRoll(id, tt);
    if (pl === "books") {
      const k = bookTip(tt);
      this.stack.rotation.z = -1.25 * k;
      for (const m of this.bookList) { const d = m.userData as { y: number; ox: number; i: number }, sp = Math.max(0, k - 0.5) * 2 * (d.i / 7);
        m.position.set(d.ox + sp * 0.5 * d.i * 0.25, d.y + sp * 0.1, 0); m.rotation.z = -sp * 0.6; }
    }
    if (isSea) {
      const ly = id === 16 ? liftY(tt) : 0;
      this.shipS.g.position.y = 3.0 + ly; this.shipS.g.rotation.x = 0.1 * (1 - Math.min(1, ly / 6));
      for (const c of this.shipS.cables) c.visible = id === 16 && tt > 68.0;
    }
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.12; cam.far = 9500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    if (isH) { const fw = V(...c.look).sub(cam.position).setY(0).normalize(); this.poseWaves(cam.position.x + fw.x * 60, cam.position.z + fw.z * 60, tt, 1); }
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 95);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    if (isSea) { TONE.uLitCol.value.set(1.05, 1.42, 1.5); TONE.uShadeCol.value.set(0.16, 0.34, 0.44); TONE.uShadeLift.value.set(0.04, 0.1, 0.14); }
    else { TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift); }
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...(isSea ? [0.9, 1.02, 1.05] as [number, number, number] : L.charTint)); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog ----
    const su = this.skyMat.uniforms;
    const sky = isSea ? SEA_SKY : s.light === "night" ? LOOK.night.sky : pl === "museum" ? { c: ["#1c2c34", "#1c2c34", "#1c2c34", "#1c2c34", "#1c2c34"], e: [0, 3, 10, 22, 50] }
      : { c: ["#c3d6ee", "#a4c4ec", "#6d9fe0", "#4a86d6", "#2f6cc6"], e: [0, 3, 10, 22, 50] };
    sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    if (isSea) { untone(SEA_FOG, this.fog.color); this.fog.near = 6; this.fog.far = 75; }
    else if (s.light === "night") { untone("#24366a", this.fog.color); this.fog.near = 60; this.fog.far = 400; }
    else if (pl === "museum") { untone("#2a3a40", this.fog.color); this.fog.near = 80; this.fog.far = 300; }
    else { untone("#c3d6ee", this.fog.color); this.fog.near = 200; this.fog.far = 2600; }
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.visible = isH; m.lookAt(cam.position.x, m.position.y, cam.position.z); }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, f, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const count: Record<string, number> = { body: 0, yak: 0, lit: 0 };
    const used: Actor[] = [];
    for (const p of st.places) {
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
    for (const p of st.fx) {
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
