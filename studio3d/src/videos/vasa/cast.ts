// Vasa cast as lit flat cards in the 3D world (same card / pool system as the bridge template): sailors, the admiral,
// the king, the crowd, a kid with a book stack, divers, museum visitors, plus effect cards (splashes, smoke, wind,
// thought bubble, question mark, arrows, dotted route, shipworm). stage(id, f, cam) is a pure function of shot + frame.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts, INK, townsfolk } from "./toon";
import { YAK_W, YAK_H, YAK_SOLE, bubble, ray, arrow2D, puff, dust, kelp, sparkle } from "./creatures";
import { FPS, SHOTS, V3, smooth, EV, SHIP0, SEC, BOOKS, SEAB, MUS, shipPose, toWorld, deckY, uOf, runZ, secRoll, sailX, hullZ, PORT_ROWS, PORT_X, liftY, THUMB } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";


// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- card meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit (1000 units = 2.16 m)
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
export const YSU = 0.00235; // the yak card: 1100 x 800 design units -> 2.6 x 1.9 m (shoulder ~1.5 m)
export const YAKG = (() => { const g = new THREE.PlaneGeometry(YAK_W * YSU, YAK_H * YSU); g.translate(0, (YAK_SOLE - YAK_H / 2) * YSU, 0); return g; })();
export const AMMO = (() => new THREE.PlaneGeometry(1, 1))();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; scale?: number; mirror?: boolean; yaw?: number;
  geo?: "body" | "yak" | "lit"; size: [number, number, number]; roll?: number; dims?: [number, number] };
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; soft?: boolean; yaw?: number; up?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
const q = (v: number, n = 60) => Math.round(v * n) / n;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const tier = (d: number): [number, number, number] =>
  d < 2.6 ? [1800, 3000, 3.0] : d < 5.5 ? [1080, 1800, 1.8] : d < 14 ? [600, 1000, 1.0] : [300, 500, 0.5];
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// blinks: 4-frame blinks every 0.6-2.4 s, plus a blink across every expression swap (hides the swap)
const LID = [0.5, 1, 1, 1, 1, 1, 0.5, 0.2]; // 60 fps: ~8 frames
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - 4 / FPS) * FPS) + 2; if (k >= 0 && k < LID.length) return LID[k]; }
  let s = Math.round(-120 * hh(i, 9));
  for (let n = 0; s <= f && n < 600; n++) {
    const k = f - s;
    if (k >= 0 && k < LID.length) return LID[k];
    s += Math.round(36 + 108 * hh(i * 31 + n, 13));
  }
  return 0;
};
/** reaction lands 3 frames before the word */
const at = (t: number, ev: number) => t >= ev - 3 / FPS;


// ---------------- 2D effect drawings ----------------
type P2 = [number, number];
const circ = (cx: number, cy: number, rx: number, ry: number, n = 36): P2[] => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 6.2832) * rx, cy + Math.sin((i / n) * 6.2832) * ry] as P2);
/** water splash crown, 256 x 256 (t 0..1 grows and fades) */
const splash = (p: Pen, t: number) => {
  const g = p.g, k = Math.max(0, Math.min(1, t)); g.globalAlpha = 1 - k * k;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.12 + 0.76 * (i / 6)), r = 40 + 80 * k, x = 128 + Math.cos(a) * r, y = 200 + Math.sin(a) * r * 1.3;
    p.poly(circ(x, y, 14 - k * 6, 20 - k * 8, 14), "#eef8ff", 5); }
  p.poly([[60, 210], [80, 150 - 30 * k], [110, 190], [128, 120 - 40 * k], [146, 190], [176, 150 - 30 * k], [196, 210]], "#ffffff", 6);
  g.globalAlpha = 1;
};
/** curly wind gust, 512 x 256 */
const wind = (p: Pen) => {
  for (const [y, l, c] of [[80, 380, 1], [140, 300, 0], [196, 340, 1]] as [number, number, number][]) {
    const pts: P2[] = []; for (let i = 0; i <= 30; i++) { const x = 40 + (i / 30) * l; pts.push([x, y + 10 * Math.sin(i / 4)]); }
    if (c) for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + (i / 20) * 5.2, r = 30 - i; pts.push([40 + l + Math.cos(a) * r, y - 30 + 30 + Math.sin(a) * r]); }
    p.stroke(pts, 20, INK); p.stroke(pts, 12, "#ffffff");
  }
};
/** gold crown, 256 x 192 */
const crown = (p: Pen) => {
  p.poly([[28, 170], [28, 60], [80, 110], [128, 30], [176, 110], [228, 60], [228, 170]], "#f2c230", 10);
  for (const x of [28, 128, 228]) p.dot(x, x === 128 ? 30 : 60, 14, "#e2453c");
  p.poly([[28, 150], [228, 150], [228, 172], [28, 172]], "#d9a020", 6);
};
/** thought bubble with a crown in it, 512 x 512 */
const thought = (p: Pen) => {
  const pts: P2[] = []; for (let i = 0; i < 90; i++) { const a = (i / 90) * 6.2832, r = 1 + 0.09 * Math.cos(a * 9); pts.push([290 + Math.cos(a) * 190 * r, 210 + Math.sin(a) * 150 * r]); }
  p.poly(pts, "#ffffff", 9);
  p.poly(circ(110, 410, 34, 28), "#ffffff", 8); p.poly(circ(60, 470, 20, 17), "#ffffff", 7);
  p.g.save(); p.g.translate(290 - 110, 210 - 95); p.g.scale(0.86, 0.86); crown(p); p.g.restore();
};
/** big question mark, 256 x 384 */
const qmark = (p: Pen) => {
  const pts: P2[] = []; for (let i = 0; i <= 30; i++) { const a = Math.PI * (1.05 - 1.55 * (i / 30)); pts.push([128 + Math.cos(a) * 80, 120 - Math.sin(a) * 80]); }
  pts.push([128, 250]);
  p.stroke(pts, 64, INK); p.stroke(pts, 44, "#ffd23a");
  p.dot(128, 330, 34, INK); p.dot(128, 330, 24, "#ffd23a");
};
const dashFx = (p: Pen) => { p.poly([[10, 22], [118, 22], [118, 42], [10, 42]], "#ffffff", 6); };
const xmark = (p: Pen) => { p.stroke([[30, 30], [226, 226]], 52, "#ffffff"); p.stroke([[226, 30], [30, 226]], 52, "#ffffff"); p.stroke([[30, 30], [226, 226]], 34, "#e2302c"); p.stroke([[226, 30], [30, 226]], 34, "#e2302c"); };
const ringFx = (p: Pen) => { p.arc(128, 128, 110, 110, 0, 360, 14, "rgba(255,255,255,0.85)"); p.arc(128, 128, 60, 60, 0, 360, 10, "rgba(255,255,255,0.6)"); };
/** shipworm (with a red cross), 512 x 256 */
const worm = (p: Pen, cross: number) => {
  const pts: P2[] = []; for (let i = 0; i <= 40; i++) { const x = 60 + i * 9; pts.push([x, 140 + 26 * Math.sin(i / 5)]); }
  p.line(pts, "#f0a6a0", 44, true);
  for (let i = 4; i < 40; i += 5) { const [x, y] = pts[i]; p.stroke([[x, y - 18], [x, y + 18]], 4, "#c57870"); }
  const [hx, hy] = pts[40]; p.poly(circ(hx + 10, hy, 30, 28), "#f0a6a0", 8); p.dot(hx + 18, hy - 8, 7, INK); p.dot(hx + 30, hy - 4, 6, INK);
  if (cross > 0.01) { p.g.globalAlpha = Math.min(1, cross); p.stroke([[130, 20], [390, 236]], 44, "#ffffff"); p.stroke([[390, 20], [130, 236]], 44, "#ffffff");
    p.stroke([[130, 20], [390, 236]], 28, "#e2302c"); p.stroke([[390, 20], [130, 236]], 28, "#e2302c"); p.g.globalAlpha = 1; }
};
/** a ghost of the book stack (small books low, huge books high), 256 x 512 */
const ghostStack = (p: Pen) => {
  const rows: [number, number, string][] = [[70, 22, "#3f7fb5"], [66, 20, "#d9a441"], [64, 24, "#5a8f4a"], [70, 20, "#c25a7a"], [120, 56, "#8c3b4a"], [136, 64, "#2f5f6a"], [128, 70, "#6a3f8c"], [114, 58, "#b5653f"]];
  let y = 500;
  for (const [w, h, c] of rows) { p.poly([[128 - w, y - h], [128 + w, y - h], [128 + w, y], [128 - w, y]], c, 6); y -= h; }
};
const glow = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,230,140,0.9)"); gr.addColorStop(1, "rgba(255,200,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };


const drop = (p: Pen) => { p.poly(circ(64, 76, 38, 44, 28).map(([x, y]) => [x, y < 76 ? 76 - (76 - y) * 1.35 : y] as P2), "#bfe6ff", 6); p.stroke([[50, 64], [46, 86]], 7, "#ffffff"); };
const mist = (p: Pen, t: number) => puff(p, t, "235,248,255");
const stream = (p: Pen) => { // water gushing in: a tapered curved sheet, 128 x 256
  const L: P2[] = [], R: P2[] = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16, x = 64 + 40 * Math.sin(u * 1.6), w = 10 + 30 * u; L.push([x - w, 10 + u * 236]); R.push([x + w, 10 + u * 236]); }
  p.poly([...L, ...R.reverse()], "#9fd6fb", 7);
  for (let i = 0; i < 4; i++) p.stroke([[50 + i * 8, 40 + i * 10], [70 + i * 10, 200]], 5, "#ffffff");
};
const flashFx = (p: Pen) => { const pts: P2[] = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, r = i % 2 ? 50 : 120; pts.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); }
  p.poly(pts, "#ffb02e", 8); p.poly(circ(128, 128, 46, 46), "#fff3b0", 0); };
const foamBlob = (p: Pen) => { const g = p.g; for (let i = 0; i < 9; i++) { const x = 64 + 40 * Math.cos(i * 2.4), y = 64 + 26 * Math.sin(i * 1.7), gr = g.createRadialGradient(x, y, 0, x, y, 30);
  gr.addColorStop(0, "rgba(255,255,255,0.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } };
const gull = (p: Pen, ph: number) => { // 256 x 128, wings flap with ph 0..1
  const k = Math.sin(ph * 6.283), wy = 64 - 34 * k;
  p.line([[20, wy], [80, 58 - 6 * k], [128, 70], [176, 58 - 6 * k], [236, wy]], "#ffffff", 16, true);
  p.poly(circ(128, 72, 22, 12), "#ffffff", 6); p.dot(142, 70, 4, INK); p.poly([[148, 74], [164, 76], [148, 80]], "#f2a630", 4);
};
/** a splash burst: droplets on ballistic arcs + an expanding foam ring + mist */
const burst = (out: Stage, key: string, x: number, y: number, z: number, t: number, t0: number, n: number, power: number, size: number, seed = 1, ring = true) => {
  const dt = t - t0, dur = 0.45 + power * 0.18; if (dt < 0 || dt > dur * 1.6) return;
  for (let i = 0; i < n; i++) {
    const a = 6.283 * hh(i, seed), sp = power * (0.25 + 0.75 * hh(i, seed + 1)), up = power * (1.1 + 1.3 * hh(i, seed + 2)), d = dt - 0.06 * hh(i, seed + 3);
    if (d < 0) continue;
    const py = y + up * d - 4.9 * d * d; if (py < y - 0.2) continue;
    const s = size * (0.45 + 0.8 * hh(i, seed + 4)) * (1 - 0.35 * Math.min(1, d / dur));
    out.fx.push({ key: "drop", cw: 128, ch: 128, draw: drop, x: x + Math.cos(a) * sp * d, y: py, z: z + Math.sin(a) * sp * d, w: s, h: s });
  }
  if (ring) { const k = Math.min(1, dt / (dur * 1.5)); out.fx.push({ key: "ring", cw: 256, ch: 256, draw: ringFx, x, y: y + 0.03, z, w: size * 4 + power * 3 * k, h: size * 4 + power * 3 * k, flat: true, soft: true }); }
  const km = dt / (dur * 1.6); out.fx.push({ key: `mist|${q(km, 20)}`, cw: 256, ch: 256, draw: (p) => mist(p, q(km, 20)), x, y: y + power * 0.5 * km + 0.4, z, w: power * 2.4 + 1, h: power * 2.4 + 1, soft: true });
  void key;
};
const gulls = (out: Stage, t: number, cx: number, cy: number, cz: number, n = 5, R = 18) => {
  for (let i = 0; i < n; i++) { const a = t * (0.25 + 0.1 * hh(i, 4)) + 6.283 * hh(i, 5), r = R * (0.6 + 0.6 * hh(i, 6)), ph = q((t * (1.6 + 0.4 * hh(i, 7)) + hh(i, 8)) % 1, 12);
    out.fx.push({ key: `gull|${ph}`, cw: 256, ch: 128, draw: (p) => gull(p, ph), x: cx + Math.cos(a) * r, y: cy + 4 * hh(i, 9) + Math.sin(t + i), z: cz + Math.sin(a) * r * 0.6, w: 1.6, h: 0.8 }); }
};
const wakeFx = (out: Stage, pose: { x: number; y: number; z: number }, t: number, speed: number) => {
  if (speed < 0.05) return;
  for (let k = 0; k < 14; k++) { const d = k * 3.2, sp = 1.2 + k * 0.55, a = Math.min(1, speed) * (1 - k / 14);
    for (const s of [-1, 1]) out.fx.push({ key: "foamB", cw: 128, ch: 128, draw: foamBlob, x: pose.x + 22 + d + 0.6 * Math.sin(t * 2 + k), y: -0.52, z: pose.z + s * sp, w: 3.2 * a + 1, h: 2.2 * a + 0.6, flat: true, soft: true, rot: s * 0.4 }); }
};

// ---------------- the cast ----------------
const SAILORS: Outfit[] = [
  { jacket: "#d9c7a0", pants: "#3b4a6b", boots: "#3a2a24", hat: "cap", cap: "#c0353a", skin: "#f5c9a0", buttons: "#8a6a3a" },
  { jacket: "#3f5f8a", pants: "#5a4232", boots: "#3a2a24", hat: "beanie", cap: "#d9a23a", skin: "#ffe2c2", moustache: "#5a3b2a" },
  { jacket: "#8c3b4a", pants: "#3b3f52", boots: "#2b2b2b", hat: "cap", cap: "#2f6fb0", skin: "#ecd0b6" },
  { jacket: "#e8dcc0", pants: "#6b4a2a", boots: "#3a2a24", hat: "hair", hair: "#c9862f", skin: "#ffe2c2", build: "stout" },
  { jacket: "#5d7a3a", pants: "#3b4a6b", boots: "#3a2a24", hat: "beanie", cap: "#c0353a", skin: "#c99067", moustache: "#2a201a" },
  { jacket: "#b5653f", pants: "#3b3f52", boots: "#2b2b2b", hat: "hair", hair: "#3a2a1e", skin: "#f5c9a0" },
];
const ADMIRAL: Outfit = { jacket: "#1f3a6a", pants: "#2a2a3a", boots: "#1a1418", hat: "tophat", buttons: "#e8c45a", sash: "#c0353a", moustache: "#d8d2c8", skin: "#f5c9a0", build: "stout" };
const KING: Outfit = { jacket: "#7a1f3a", pants: "#f1e6cc", boots: "#3a2a24", hat: "hair", hair: "#b07a3a", moustache: "#b07a3a", buttons: "#f2c230", sash: "#2c5fa8", skin: "#ffe2c2", build: "stout" };
const KIDO: Outfit = { jacket: "#f2c230", pants: "#2f4a7a", boots: "#c0453a", hat: "hair", hair: "#2b1d16", skin: "#e9b48a", buttons: "#fff4d0", build: "kid" };
const DIVER: Outfit = { jacket: "#6f7f6a", pants: "#5f6f5a", boots: "#2a2a2a", hat: "beanie", cap: "#c9a24a", skin: "#f5c9a0", buttons: "#c9a24a" };
const VISITORS: Outfit[] = [
  { jacket: "#e2453c", pants: "#2f4a7a", boots: "#f4f1ea", hat: "hair", hair: "#2b1d16", skin: "#c99067" },
  { jacket: "#3f8fd0", pants: "#3b3f52", boots: "#2b2b2b", hat: "hair", hair: "#e0b060", skin: "#ffe2c2" },
  { jacket: "#f2c230", pants: "#5a4232", boots: "#5a3b2a", hat: "cap", cap: "#2f6fb0", skin: "#f5c9a0", build: "kid" },
  { jacket: "#5aa070", pants: "#2a2a3a", boots: "#2b2b2b", hat: "hair", hair: "#7a4a2a", skin: "#ecd0b6", dress: "#5aa070" },
  { jacket: "#8a5ac9", pants: "#3b3f52", boots: "#2b2b2b", hat: "hair", hair: "#d8d2c8", skin: "#f5c9a0", build: "stout" },
  { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "beanie", cap: "#e2453c", skin: "#c99067", build: "kid" },
];
type Who = { i: number; o: Outfit; k: string };
const W = (i: number, o: Outfit, k: string): Who => ({ i, o, k });

const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, side: boolean, mirror: boolean, fo: FrontOpts, so: SideOpts = {}, scale = 1, roll = 0): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.3 * scale, z)) / scale, [w, h, k] = tier(d), light = light2D(cam, side && mirror), seed = (who.i % 5) + 2;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  return { key: (side ? `S|${who.k}|${fkey(s2)}` : `F|${who.k}|${fkey(f2)}`) + (scale !== 1 ? `|s${scale}` : ""), x, y, z, mirror: side && mirror, size: [w, h, k], scale, roll,
    draw: (p) => (side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)) };
};
/** contact pool + soft sun tail under a standing card */
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z), ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz), len = 1.4 * sc, c = 0.3 * (len + 0.55 * sc);
  out.fx.push({ key: "blob|shadow", cw: 128, ch: 256, draw: (p) => fxShadow(p, "#9ea3c4"), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h: len + 0.55 * sc, flat: true, rot });
  out.fx.push({ key: "blob|contact", cw: 128, ch: 128, draw: (p) => fxContact(p, "#5a5d86"), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
const fxCard = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra });
const life = (t: number, t0: number, d: number) => (t - t0) / d; // 0..1 inside the effect's life

/** the crowd on the quay (shots 2, 8) */
const crowd = (out: Stage, cam: CamInfo, t: number, wide: boolean) => {
  for (let i = 0; i < 30; i++) {
    const x = -16 + 40 * hh(i, 1), z = 1.6 + 6 * hh(i, 2), o = i % 7 === 3 ? KIDO : townsfolk(i);
    const cheer = at(t, EV.vasa) && hh(i, 4) > 0.4;
    const expr = cheer ? (i % 2 ? "grin" : "laugh") : i % 3 ? "smile" : "neutral";
    out.places.push(person(cam, W(10 + i, o, `crowd${i % 7}`), x, 0, z, false, false, { mode: "stand", expr: expr as never, wave: cheer && !wide ? Math.sin(t * 7 + i) : undefined, headTilt: 4 * Math.sin(i), blink: lidAt(t, 10 + i) }));
    blob(out, x, 0, z);
  }
};

const shipFx = (out: Stage, id: number, t: number) => {
  const pose = shipPose(id, t), speed = id === 1 ? 1 : id >= 8 && id <= 10 && t > EV.glides ? Math.min(1, (t - EV.glides) / 1.5) * (id === 10 ? 1 - smooth((t - EV.sinks) / 1) : 1) : 0;
  if (id !== 11) gulls(out, t, pose.x + 4, 26, pose.z + 6, 6, 20);
  if (pose.y > -2 && id !== 11) wakeFx(out, pose, t, speed);
  if (id === 8) { // salute: muzzle flash + cannon smoke out of the upper ports on "fires", guns recoil
    PORT_X.forEach((x, i) => { const t0 = EV.fires + 0.06 * i, k = life(t, t0, 2.2); if (k > 0 && k < 1) {
      const zc = hullZ(x, PORT_ROWS[1]);
      if (t - t0 < 0.12) { const [fx2, fy, fz] = toWorld([x, PORT_ROWS[1], zc + 1.6], pose); fxCard(out, "flash", 256, 256, flashFx, fx2, fy, fz, 2.2, 2.2); }
      for (let j = 0; j < 3; j++) { const kj = Math.min(1, k * (1 + 0.3 * j)), [wx, wy, wz] = toWorld([x + 1.2 * j * kj, PORT_ROWS[1] + 0.8 * kj * j, zc + 1.4 + 3.2 * kj + 0.8 * j], pose);
        fxCard(out, `smoke|${q(kj, 24)}`, 256, 256, (p) => puff(p, q(kj, 24), "238,238,242"), wx, wy, wz, 2.2 + 5 * kj, 2.2 + 5 * kj, { soft: true }); } } });
  }
  if (id === 9) for (const [t0, n] of [[EV.breeze - 0.2, 0], [EV.gust - 0.2, 1]] as [number, number][]) {
    const k = life(t, t0, 1.6); if (k > 0 && k < 1) for (let j = 0; j < 3; j++)
      fxCard(out, "wind", 512, 256, wind, pose.x - 6 + 8 * j, 16 + 5 * j - 3 * n, pose.z - 14 + 26 * k, 9, 4.5, { up: true, yaw: 0 });
  }
  if (id === 10) { // water gushes into the lower ports on the low (camera) side, with spray
    PORT_X.forEach((x, i) => { const t0 = EV.pours - 0.05 * i; if (t > t0 && t < EV.sinks + 0.6) {
      const [wx, wy, wz] = toWorld([x, PORT_ROWS[0] + 0.2, hullZ(x, PORT_ROWS[0]) + 0.5], pose);
      fxCard(out, "stream", 128, 256, stream, wx, Math.max(wy, -0.3) + 0.25, wz + 0.2, 1.0, 1.6, { rot: 0.35 });
      const rep = 0.55, ph = ((t - t0) % rep); burst(out, "pour", wx, Math.max(-0.5, wy - 0.4), wz + 0.4, ph, 0, 8, 1.3, 0.28, i * 7 + Math.floor((t - t0) / rep));
    } });
    for (let j = 0; j < 6; j++) burst(out, "sink", pose.x - 15 + 6 * j, -0.5, SHIP0[2] + 5, t, EV.sinks + 0.3 + 0.12 * j, 26, 4.2, 0.9, 40 + j);
  }
  if (id === 1) for (let j = 0; j < 6; j++) burst(out, "sink", pose.x - 15 + 6 * j, -0.5, SHIP0[2] + 5, t, EV.sank + 0.75 + 0.1 * j, 26, 4.2, 0.9, 20 + j);
};

/** what is on screen in shot id at frame f */
const stage0 = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS, out: Stage = { places: [], fx: [] }, place = SHOTS[id - 1].place;
  if (place === "harbour") {
    shipFx(out, id, t);
    if (id === 2 || id === 8) crowd(out, cam, t, id === 8);
    if (id === 4) { // the king on the quay: "more guns than anyone"
      const expr = at(t, EV.more) ? "laugh" : "grin";
      out.places.push(person(cam, W(1, KING, "king"), 3.6, 0, 2.2, false, false, { mode: "stand", expr: expr as never, wave: at(t, EV.more) ? Math.sin(t * 9) : undefined, headTilt: 5, blink: lidAt(t, 1, [EV.more]) }));
      blob(out, 3.6, 0, 2.2);
      fxCard(out, "crown", 256, 192, crown, 3.6, 2.42, 2.25, 0.5, 0.375);
      for (let i = 0; i < 4; i++) { const x = -1 + 1.4 * i, z = 0.9 + 0.5 * hh(i, 3); // courtiers behind
        out.places.push(person(cam, W(20 + i, townsfolk(i * 2), `court${i}`), x, 0, z, false, false, { mode: "stand", expr: "smile", blink: lidAt(t, 20 + i) })); blob(out, x, 0, z); }
    }
    if (id === 11) { // the route: quay -> wreck, a dotted line growing; the wreck marked; a stroller beats her on the quay
      const xEnd = sailX(EV.sinks), k = smooth(life(t, EV.voyage - 0.1, 1.2));
      for (let i = 0; i < 14; i++) { const u = i / 13; if (u <= k) fxCard(out, "dash", 128, 64, dashFx, SHIP0[0] + xEnd * u, -0.5, SHIP0[2], 1.3, 0.7, { flat: true, rot: Math.PI / 2 }); }
      if (k > 0.98) { fxCard(out, "xmark", 256, 256, xmark, SHIP0[0] + xEnd, -0.45, SHIP0[2], 3, 3, { flat: true });
        const kr = ((t - EV.voyage) % 1.2) / 1.2; fxCard(out, "ring", 256, 256, ringFx, SHIP0[0] + xEnd, -0.48, SHIP0[2], 3 + 5 * kr, 3 + 5 * kr, { flat: true, soft: true }); }
      const ws = smooth(life(t, EV.shorter - 0.2, 1.5)), wx = -2 + (xEnd - 4) * ws;
      out.places.push(person(cam, W(30, townsfolk(4), "stroller"), wx, 0, 3, true, true, {}, { mode: "march", phase: t * 2, expr: "whistle", stride: 1 }, 2.6));
    }
    return out;
  }
  if (place === "deck") { // ship-local positions, posed with the ship's roll
    const pose = shipPose(id, t), cardRoll = -pose.roll;
    const P = (lx: number, lz: number): V3 => toWorld([lx, deckY(uOf(lx)), lz], pose);
    if (id === 5 || id === 6) {
      const stopped = at(t, EV.stopped), rz = runZ(id === 6 && stopped ? EV.stopped : t);
      const dir = Math.sign(Math.sin(Math.PI * Math.max(0, t - EV.ran) / 0.9)) || 1;
      for (let i = 0; i < 8; i++) {
        const lx = -8 + 2 * i + 0.6 * hh(i, 2), lz = (t < EV.ran ? -1 : rz) * (3.0 - 0.4 * hh(i, 3)) + 0.4 * hh(i, 5);
        const [x, y, z] = P(lx, lz), running = t >= EV.ran && !(id === 6 && stopped);
        const expr = id === 6 ? (stopped ? (i % 2 ? "dazed" : "nervous") : "shock") : running ? (i % 3 ? "grin" : "laugh") : "neutral";
        out.places.push(running
          ? person(cam, W(40 + i, SAILORS[i % 6], `sailor${i % 6}`), x, y, z, true, dir < 0, {}, { mode: "march", phase: t * 2.4 + hh(i, 7), expr: expr as never, stride: 1.2, blink: lidAt(t, 40 + i) }, 1, cardRoll)
          : person(cam, W(40 + i, SAILORS[i % 6], `sailor${i % 6}`), x, y, z, false, false, { mode: "stand", expr: expr as never, headTilt: 6 * Math.sin(i + t), blink: lidAt(t, 40 + i, [EV.stopped]) }, {}, 1, cardRoll));
      }
      const [ax, ay, az] = P(8, 0.4); // the admiral watches from aft
      out.places.push(person(cam, W(2, ADMIRAL, "admiral"), ax, ay, az, false, false, { mode: "stand", expr: (id === 6 && at(t, EV.hard) ? "shock" : "stern") as never, blink: lidAt(t, 2, [EV.hard]) }, {}, 1, cardRoll));
      if (id === 6 && at(t, EV.stopped)) { const k = life(t, EV.stopped, 0.6); if (k < 1) fxCard(out, `dpuff|${q(k, 20)}`, 256, 256, (p) => dust(p, q(k, 20)), ax, ay + 0.3, az, 3, 1.6, { soft: true }); }
    }
    if (id === 7) { // the admiral sighs; the king appears in his thought; "let her sail"
      const [ax, ay, az] = P(9, 0.8);
      const expr = at(t, EV.let) ? "grin" : at(t, EV.sighed) ? "dazed" : "nervous";
      out.places.push(person(cam, W(2, ADMIRAL, "admiral"), ax, ay, az, false, false, { mode: "stand", expr: expr as never, headTilt: at(t, EV.sighed) && !at(t, EV.let) ? -8 : 3, wave: at(t, EV.let) ? Math.sin(t * 8) : undefined, blink: lidAt(t, 2, [EV.sighed, EV.let]) }, {}, 1, cardRoll));
      const kb = smooth(life(t, EV.king2 - 0.15, 0.3)) * (1 - smooth(life(t, EV.let, 0.3)));
      if (kb > 0.02) fxCard(out, "thought", 512, 512, thought, ax + 0.33, ay + 2.95, az + 0.31, 0.8 * kb, 0.8 * kb);
      for (let i = 0; i < 3; i++) { const [x, y, z] = P(4.5 + 1.5 * i, -2.2 + 0.6 * i);
        out.places.push(person(cam, W(50 + i, SAILORS[(i + 2) % 6], `sailor${(i + 2) % 6}`), x, y, z, false, false, { mode: "stand", expr: "neutral", blink: lidAt(t, 50 + i) }, {}, 1, cardRoll)); }
    }
    return out;
  }
  if (place === "section") {
    const r = secRoll(id, t), c = Math.cos(r), s = Math.sin(r);
    const SW = (ly: number, lz: number): V3 => [SEC[0] + 2.0, -0.6 + ly * c - lz * s, SEC[2] + ly * s + lz * c];
    if (id === 12) {
      const k = smooth(life(t, EV.how - 0.2, 0.4)); if (k > 0.02) { const [x, y, z] = SW(9.5, -4.0); fxCard(out, "qmark", 256, 384, qmark, x, y + 0.2 * Math.sin(t * 3), z, 2.6 * k, 3.9 * k); }
      const kw = life(t, EV.breeze2 - 0.4, 1.3); if (kw > 0 && kw < 1) fxCard(out, "wind", 512, 256, wind, SEC[0] + 1, 12, SEC[2] + 9 - 12 * kw, 6, 3, { up: true, yaw: Math.PI / 2 });
    }
    if (id === 13) { // heavy cannons high up: down arrows on each cannon, a glow on the gun decks
      const ka = smooth(life(t, EV.heavy - 0.05, 0.35)), kg = smooth(life(t, EV.high - 0.05, 0.4));
      for (const y of [1.35, 3.0]) for (const sd of [-1, 1]) { const zz = sd * (hullZ(0, y) - 1.4);
        if (kg > 0.02) { const [x, yy, z] = SW(y, zz); fxCard(out, "glow", 256, 256, glow, x + 0.1, yy, z, 2.4 * kg, 2.4 * kg, { soft: true }); }
        if (ka > 0.02) { const [x, yy, z] = SW(y + 1.15 + 0.08 * Math.sin(t * 6), zz); fxCard(out, "arwD", 512, 256, (p) => arrow2D(p, "#ff5a3a"), x + 0.2, yy, z, 1.5 * ka, 0.75 * ka, { rot: -Math.PI / 2 }); } }
    }
    if (id === 15) {
      const kg = smooth(life(t, EV.stack - 0.1, 0.4)) * (1 - smooth(life(t, EV.narrow - 0.1, 0.3)));
      if (kg > 0.02) fxCard(out, "ghost", 256, 512, ghostStack, SEC[0] + 2, 3.2, SEC[2] - 9.5, 3.2 * kg, 6.4 * kg, { soft: true });
      const kn = smooth(life(t, EV.narrow - 0.05, 0.35)) * (1 - smooth(life(t, EV.little - 0.1, 0.3)));
      if (kn > 0.02) for (const sd of [-1, 1]) { const [x, y, z] = SW(1.5, sd * (hullZ(0, 1.5) + 2.2)); fxCard(out, `arwN${sd}`, 512, 256, (p) => arrow2D(p, "#59b0ff"), x, y, z, 2.2 * kn, 1.1 * kn, { rot: sd > 0 ? 0 : Math.PI }); }
      const kl = smooth(life(t, EV.little - 0.05, 0.35)) * (1 - smooth(life(t, EV.balance, 0.3)));
      if (kl > 0.02) { const [x, y, z] = SW(-3.6, 0.1); fxCard(out, "glow", 256, 256, glow, x + 0.2, y, z, 3 * kl, 3 * kl, { soft: true });
        const [x2, y2, z2] = SW(-1.4 + 0.1 * Math.sin(t * 6), 0.1); fxCard(out, "arwD", 512, 256, (p) => arrow2D(p, "#ff5a3a"), x2 + 0.3, y2, z2, 1.6 * kl, 0.8 * kl, { rot: -Math.PI / 2 }); }
      for (let j = 0; j < 3; j++) burst(out, "sec", SEC[0] + 2.2, -0.5, SEC[2] - 4 - 2.5 * j, t, EV.balance + 0.55 + 0.1 * j, 18, 3, 0.6, 60 + j);
    }
    return out;
  }
  if (place === "books") {
    const kx = BOOKS[0] - 0.62, push = at(t, EV.nudge - 0.15);
    const pose = push ? smooth(life(t, EV.nudge - 0.15, 0.25)) * (1 - 0.6 * smooth(life(t, EV.tips + 0.2, 0.4))) : 0;
    const expr = at(t, EV.tips) ? "shock" : push ? "nervous" : at(t, EV.heavy2) ? "grin" : "smile";
    out.places.push(person(cam, W(3, KIDO, "kid"), kx, 0, BOOKS[2] + 0.05, true, false, {}, { mode: push ? "push" : "stand", pose, expr: expr as never, blink: lidAt(t, 3, [EV.tips]) }));
    blob(out, kx, 0, BOOKS[2] + 0.05, 0.8);
    const kd = life(t, EV.tips + 0.45, 0.9); if (kd > 0 && kd < 1) fxCard(out, `bdust|${q(kd, 20)}`, 256, 256, (p) => dust(p, q(kd, 20)), BOOKS[0] + 1.3, 0.25, BOOKS[2] + 0.3, 2.0, 1.2, { soft: true });
    return out;
  }
  if (place === "seabed") {
    for (let i = 0; i < 9; i++) { const x = SEAB[0] - 26 + 52 * hh(i, 3), z = SEAB[2] + 8 + 10 * hh(i, 4);
      fxCard(out, `kelp|${q((t * 0.5 + i) % 6, 6)}`, 300, 1000, (p) => kelp(p, q((t * 0.5 + i) % 6, 6), i), x, 1.6, z, 1.0, 3.3, { up: true }); }
    for (let i = 0; i < 4; i++) fxCard(out, "ray", 128, 1024, ray, SEAB[0] - 18 + 12 * i, 16, SEAB[2] - 4 + 3 * i, 3, 26, { soft: true, up: true, rot: 0.2 });
    if (id === 16) {
      const dv = smooth(life(t, EV.divers - 0.3, 0.5));
      if (dv > 0.02) for (let i = 0; i < 3; i++) {
        const x = SEAB[0] - 8 + 7 * i, z = SEAB[2] + 8.5 - 1.2 * i;
        out.places.push(person(cam, W(60 + i, DIVER, "diver"), x, 0, z, false, false, { mode: "stand", expr: (at(t, EV.lifted) ? "grin" : "neutral") as never, wave: at(t, EV.lifted) && i === 1 ? Math.sin(t * 6) : undefined, blink: lidAt(t, 60 + i) }, {}, 1.6));
        blob(out, x, 0, z, 1.6);
        for (let j = 0; j < 4; j++) { const u = ((t * 0.6 + hh(i * 7 + j, 2)) % 1); fxCard(out, "bubble", 128, 128, bubble, x + 0.4 * Math.sin(t * 2 + j), 3.6 + u * 9, z, 0.3, 0.3, { soft: true }); }
      }
      const ly = liftY(t); if (ly > 0.3) for (let j = 0; j < 6; j++) { const k = life(t, EV.lifted + 0.15 * j, 1.4); if (k > 0 && k < 1) fxCard(out, `silt|${q(k, 24)}`, 256, 256, (p) => puff(p, q(k, 24), "200,190,150"), SEAB[0] - 14 + 6 * j, 1.2, SEAB[2] + 4, 4 + 5 * k, 4 + 5 * k, { soft: true }); }
    }
    if (id === 17) { // no shipworms: a worm card gets crossed out; the old wood sparkles
      const kw = smooth(life(t, EV.baltic - 0.1, 0.3)), cr = smooth(life(t, EV.no - 0.05, 0.25));
      if (kw > 0.02) fxCard(out, `worm|${q(cr, 20)}`, 512, 256, (p) => worm(p, q(cr, 20)), SEAB[0] - 3.2, 8.2 + 0.15 * Math.sin(t * 3), SEAB[2] + 15, 4.4 * kw, 2.2 * kw);
      const ks = smooth(life(t, EV.wood - 0.05, 0.3)); if (ks > 0.02) for (let j = 0; j < 4; j++) fxCard(out, "spark", 128, 128, sparkle, SEAB[0] - 9 + 2.2 * j, 4.6 + 0.8 * (j % 2), SEAB[2] + 6.2, 0.5 * ks * (1 + 0.3 * Math.sin(t * 8 + j)), 0.5 * ks * (1 + 0.3 * Math.sin(t * 8 + j)));
      for (let j = 0; j < 8; j++) { const u = ((t * 0.3 + hh(j, 2)) % 1); fxCard(out, "bubble", 128, 128, bubble, SEAB[0] - 10 + 1.8 * j, 3 + u * 9, SEAB[2] + 7, 0.25, 0.25, { soft: true }); }
    }
    return out;
  }
  if (place === "museum") {
    const n = id === 18 ? 16 : 26;
    for (let i = 0; i < n; i++) {
      const walk = id === 19 && i >= 10, x = MUS[0] - 26 + 52 * hh(i, 3) + (walk ? (t - 78.2) * 0.9 * (i % 2 ? 1 : -1) : 0), z = MUS[2] + 11 + 16 * hh(i, 5);
      const o = VISITORS[i % 6];
      out.places.push(walk
        ? person(cam, W(70 + i, o, `vis${i % 6}`), x, 0, z, true, i % 2 === 0, {}, { mode: "march", phase: t * 1.8 + hh(i, 8), expr: "smile", stride: 0.8, blink: lidAt(t, 70 + i) })
        : person(cam, W(70 + i, o, `vis${i % 6}`), x, 0, z, false, false, { mode: "stand", expr: (i % 3 ? "smile" : at(t, EV.million) ? "laugh" : "grin") as never, headTilt: 5 * Math.sin(i), blink: lidAt(t, 70 + i) }));
      blob(out, x, 0, z);
    }
    return out;
  }
  return out;
};

/** the stage, plus the thumbnail-mode cast when inputProps.thumb is set */
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out = stage0(id, f, cam);
  if (!THUMB) return out;
  if (THUMB.hide) out.places = out.places.filter((p) => !/^[FSY]\|/.test(p.key));
  const WHO: Record<string, Who> = { admiral: W(2, ADMIRAL, "admiral"), king: W(1, KING, "king"), kid: W(3, KIDO, "kid"), sailor: W(40, SAILORS[0], "sailor0") };
  for (const qq of THUMB.people ?? []) {
    const pl = person(cam, WHO[qq.who] ?? WHO.admiral, qq.x, qq.y ?? 0, qq.z, false, false, { mode: qq.mode ?? "stand", expr: qq.expr ?? "shock", prop: qq.prop ?? null, headTilt: qq.headTilt ?? 0 } as FrontOpts, {}, qq.scale ?? 1);
    out.places.push(pl); if (!qq.y) blob(out, qq.x, 0, qq.z, qq.scale ?? 1);
  }
  return out;
};

export const INKC = INK;
void SEAB; void MUS;
