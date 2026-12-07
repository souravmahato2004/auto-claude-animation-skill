// Pisa cast as lit flat cards in the 3D world (same card / pool system as the bridge template): sailors, the admiral,
// the king, the crowd, a kid with a book stack, divers, museum visitors, plus effect cards (splashes, smoke, wind,
// thought bubble, question mark, arrows, dotted route, shipworm). stage(id, f, cam) is a pure function of shot + frame.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts, INK, townsfolk } from "./toon";
import { YAK_W, YAK_H, YAK_SOLE, bubble, ray, arrow2D, puff, dust, kelp, sparkle } from "./creatures";
import { FPS, SHOTS, smooth, EV, SOIL, ROOM, towerState, storeyBase, quakeAmp, QUAKES, THUMB } from "./story";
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

// ---------------- Pisa effect drawings ----------------
const banana = (p: Pen) => { // 512 x 256
  const top: P2[] = [], bot: P2[] = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24, a = Math.PI * (0.15 + 0.7 * u), x = 256 - Math.cos(a) * 210, y = 40 + Math.sin(a) * 150; top.push([x, y]); bot.push([x, y - 70 * Math.sin(Math.PI * u) - 6]); }
  p.poly([...top, ...bot.reverse()], "#ffd84a", 10);
  p.stroke(top.slice(4, 21).map(([x, y]) => [x, y - 18] as P2), 6, "#f0b82a");
  p.poly([[60, 72], [42, 60], [50, 48], [70, 62]], "#6b4a2a", 6); p.dot(452, 74, 10, "#6b4a2a");
};
const swords = (p: Pen) => { // 256 x 256
  for (const s of [-1, 1]) { p.g.save(); p.g.translate(128, 128); p.g.rotate(s * Math.PI / 4);
    p.poly([[-12, -110], [12, -110], [12, 50], [-12, 50]], "#dfe6f0", 7); p.poly([[-40, 50], [40, 50], [40, 66], [-40, 66]], "#d9a020", 6);
    p.poly([[-9, 66], [9, 66], [9, 110], [-9, 110]], "#7a4a2a", 6); p.g.restore(); }
};
const hourglass = (p: Pen, k: number) => { // 256 x 384, sand k 0..1 runs down
  p.poly([[40, 30], [216, 30], [216, 54], [40, 54]], "#9a6a3e", 7); p.poly([[40, 330], [216, 330], [216, 354], [40, 354]], "#9a6a3e", 7);
  p.poly([[60, 54], [196, 54], [140, 190], [196, 330], [60, 330], [116, 190]], "#e8f4ff", 8);
  const top = 54 + 120 * k; p.poly([[60 + (top - 54) * 0.41, top], [196 - (top - 54) * 0.41, top], [128, 186]], "#f2c230", 0);
  const h = 130 * k; p.poly([[66, 326], [190, 326], [190 - h * 0.3, 326 - h], [66 + h * 0.3, 326 - h]], "#f2c230", 0);
  p.stroke([[128, 186], [128, 326]], 5, "#f2c230");
};
const protractor = (p: Pen, k: number) => { // 512 x 512: a dashed plumb line + the leaning axis + the angle arc
  for (let y = 40; y < 470; y += 34) p.stroke([[256, y], [256, y + 18]], 10, "#ffffff");
  const a = -0.25 * k, x2 = 256 + Math.sin(-a) * 430, y2 = 480 - Math.cos(a) * 430;
  p.stroke([[256, 480], [x2, y2]], 14, INK); p.stroke([[256, 480], [x2, y2]], 8, "#ffd23a");
  p.arc(256, 480, 180, 180, -90, -90 + (-a * 180) / Math.PI, 12, "#ff6a3a");
};
const arrowUp = (p: Pen, col: string) => { // 256 x 512 thick up arrow
  p.poly([[128, 20], [230, 170], [170, 170], [170, 490], [86, 490], [86, 170], [26, 170]], col, 10);
};
const curlArrow = (p: Pen, col: string) => { // 512 x 512, a curved arrow (counter-clockwise)
  const pts: P2[] = []; for (let i = 0; i <= 30; i++) { const a = Math.PI * (0.1 + 0.8 * (i / 30)); pts.push([256 + Math.cos(a) * 190, 330 - Math.sin(a) * 190]); }
  p.stroke(pts, 46, INK); p.stroke(pts, 30, col);
  const [x, y] = pts[30]; p.poly([[x - 60, y + 10], [x + 30, y + 10], [x - 10, y + 90]], col, 10);
};
const waveFx = (p: Pen, col: string) => { // 512 x 128 zigzag quake wave
  const pts: P2[] = []; for (let i = 0; i <= 40; i++) { const x = 16 + i * 12; pts.push([x, 64 + (i % 2 ? -40 : 40) * Math.sin((i / 40) * Math.PI)]); }
  p.stroke(pts, 22, INK); p.stroke(pts, 12, col);
};
const crack = (p: Pen) => { p.stroke([[20, 64], [90, 40], [150, 80], [220, 50], [300, 86], [380, 52], [490, 70]], 14, "#3a2a24"); };
const bandGlow = (p: Pen, col: string) => { const g = p.g, gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 128); };
const vBracket = (p: Pen) => { // 128 x 512 double-headed vertical arrow
  p.stroke([[64, 60], [64, 452]], 20, INK); p.stroke([[64, 60], [64, 452]], 11, "#ffffff");
  p.poly([[24, 80], [64, 14], [104, 80]], "#ffffff", 8); p.poly([[24, 432], [64, 498], [104, 432]], "#ffffff", 8);
};
const shakeLines = (p: Pen) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.stroke([[128 + s * (60 + i * 26), 70 + i * 10], [128 + s * (60 + i * 26), 186 - i * 10]], 10, "#ffffff"); };
const camFlash = (p: Pen) => { const pts: P2[] = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, r = i % 2 ? 30 : 110; pts.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); } p.poly(pts, "#ffffff", 0); };
const pigeon = (p: Pen, ph: number) => { // grey pigeon, 256 x 128
  const k = Math.sin(ph * 6.283), wy = 64 - 34 * k;
  p.line([[20, wy], [80, 58 - 6 * k], [128, 70], [176, 58 - 6 * k], [236, wy]], "#a9afbd", 16, true);
  p.poly(circ(128, 72, 24, 13), "#8e94a6", 6); p.dot(146, 66, 9, "#6f7fa0"); p.dot(150, 64, 3, INK); p.poly([[154, 70], [166, 72], [154, 75]], "#f2a630", 3);
};
const pigeons = (out: Stage, t: number, cx: number, cy: number, cz: number, n = 7, R = 14, scare = -1) => {
  for (let i = 0; i < n; i++) { const up = scare >= 0 && t > scare ? (t - scare) * 6 : 0, a = t * (0.3 + 0.1 * hh(i, 4)) + 6.283 * hh(i, 5), r = R * (0.6 + 0.6 * hh(i, 6)), ph = q((t * (2.2 + 0.5 * hh(i, 7)) + hh(i, 8)) % 1, 12);
    out.fx.push({ key: `pig|${ph}`, cw: 256, ch: 128, draw: (p) => pigeon(p, ph), x: cx + Math.cos(a) * r, y: cy + 3 * hh(i, 9) + Math.sin(t + i) + up, z: cz + Math.sin(a) * r * 0.6, w: 1.1, h: 0.55 }); }
};

// ---------------- the cast ----------------
const BUILDERS: Outfit[] = [
  { jacket: "#b5653f", pants: "#5a4232", boots: "#3a2a24", hat: "beanie", cap: "#c0353a", skin: "#e9b48a", moustache: "#3a2a1e" },
  { jacket: "#7a8a4a", pants: "#4a3a2a", boots: "#3a2a24", hat: "cap", cap: "#d9a23a", skin: "#f5c9a0" },
  { jacket: "#d9c7a0", pants: "#6b4a2a", boots: "#3a2a24", hat: "hair", hair: "#2b1d16", skin: "#c99067", build: "stout", moustache: "#2b1d16" },
  { jacket: "#4f6f9a", pants: "#5a4232", boots: "#2b2b2b", hat: "beanie", cap: "#8a5ac9", skin: "#ffe2c2" },
  { jacket: "#9a3f4a", pants: "#3b3f52", boots: "#3a2a24", hat: "hair", hair: "#c9862f", skin: "#f5c9a0" },
];
const ENGINEERS: Outfit[] = [
  { jacket: "#f08a2c", pants: "#2f4a7a", boots: "#2b2b2b", hat: "cap", cap: "#f2c230", skin: "#f5c9a0", buttons: "#d9d9d9" },
  { jacket: "#3f8fd0", pants: "#3b3f52", boots: "#2b2b2b", hat: "cap", cap: "#f2c230", skin: "#c99067", moustache: "#2a201a" },
  { jacket: "#f08a2c", pants: "#3b3f52", boots: "#2b2b2b", hat: "cap", cap: "#f2c230", skin: "#ffe2c2", build: "stout" },
];
const KIDO: Outfit = { jacket: "#f2c230", pants: "#2f4a7a", boots: "#c0453a", hat: "hair", hair: "#2b1d16", skin: "#e9b48a", buttons: "#fff4d0", build: "kid" };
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
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z), ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz), len = 1.4 * sc, c = 0.3 * (len + 0.55 * sc);
  out.fx.push({ key: "blob|shadow", cw: 128, ch: 256, draw: (p) => fxShadow(p, "#9ea3c4"), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h: len + 0.55 * sc, flat: true, rot });
  out.fx.push({ key: "blob|contact", cw: 128, ch: 128, draw: (p) => fxContact(p, "#5a5d86"), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
const fxCard = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra });
const life = (t: number, t0: number, d: number) => (t - t0) / d;
const pop = (t: number, t0: number) => { const k = smooth(life(t, t0 - 0.05, 0.25)); return k * (1 + 0.18 * Math.sin(Math.min(1, life(t, t0, 0.5)) * Math.PI)); };
/** a world point on the tower axis at height y (follows lean; ignores the banana) */
const onTower = (t: number, id: number, y: number, side = 0): [number, number, number] => {
  const st = towerState(id, t), a = -(st.lean + st.sway) * Math.PI / 180;
  return [-Math.sin(a) * y + side * Math.cos(a), Math.cos(a) * y + side * Math.sin(a), 0];
};
const puffAt = (out: Stage, key: string, t: number, t0: number, x: number, y: number, z: number, size: number, col = "235,225,205") => {
  const k = life(t, t0, 1.0); if (k > 0 && k < 1) fxCard(out, `${key}|${q(k, 20)}`, 256, 256, (p) => puff(p, q(k, 20), col), x, y + k * 0.8, z, size * (0.6 + 0.8 * k), size * (0.6 + 0.8 * k), { soft: true });
};
const crowdT = (out: Stage, cam: CamInfo, t: number, n: number, x0: number, x1: number, z0: number, z1: number, expr: (i: number) => string, opts: { roll?: (i: number) => number; seed?: number } = {}) => {
  for (let i = 0; i < n; i++) {
    const s = opts.seed ?? 0, x = x0 + (x1 - x0) * hh(i, 1 + s), z = z0 + (z1 - z0) * hh(i, 2 + s), o = VISITORS[(i + s) % 6];
    out.places.push(person(cam, W(70 + i, o, `vis${(i + s) % 6}`), x, 0, z, false, false, { mode: "stand", expr: expr(i) as never, headTilt: 5 * Math.sin(i + s), blink: lidAt(t, 70 + i) }, {}, 1, opts.roll?.(i) ?? 0));
    blob(out, x, 0, z);
  }
};

/** what is on screen in shot id at frame f */
const stage0 = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS, out: Stage = { places: [], fx: [] }, place = SHOTS[id - 1].place;
  if (place === "piazza") {
    if (id !== 7 && id !== 10) pigeons(out, t, 6, id === 1 ? 14 : 26, 10, 8, 16, id === 1 ? EV.tipping : id === 11 ? QUAKES[0] : -1);
    if (id === 1 || id === 2) { // builders at work, shocked when it tips / leans
      const ev = id === 1 ? EV.tipping : EV.leans;
      const spots = id === 1 ? [[6.5, 31], [9.6, 33], [4.2, 29.5], [11.6, 30.5], [2.4, 27]] : [[9, 12], [12, 14], [-9, 13], [15.5, 9.5], [4, 15]];
      spots.forEach(([x, z], i) => { const sh = at(t, ev);
        out.places.push(person(cam, W(40 + i, BUILDERS[i], `bld${i}`), x, 0, z, false, false, { mode: "stand", expr: (sh ? (i % 2 ? "shock" : "nervous") : i % 2 ? "smile" : "grin") as never, wave: sh && i % 2 ? Math.sin(t * 10 + i) : undefined, headTilt: sh ? -6 : 4 * Math.sin(i), blink: lidAt(t, 40 + i, [ev]) }));
        blob(out, x, 0, z); });
      if (id === 1) for (let j = 0; j < 5; j++) puffAt(out, "bdust", t, EV.tipping + 0.1 * j, 7.5 - 3.5 * j, 0.6, 6 - j, 4);
      if (id === 2) for (let j = 0; j < 4; j++) puffAt(out, "bdust", t, EV.leans + 0.1 * j, 7 - 4 * j, 0.6, 7, 4);
    }
    if (id === 4) { // war: crossed swords + smoke; builders run off; an hourglass for the hundred years
      const ks = pop(t, EV.war) * (1 - smooth(life(t, EV.hundred - 0.3, 0.3)));
      if (ks > 0.02) { const [x, y] = onTower(t, 4, 19); fxCard(out, "swords", 256, 256, swords, x, y, 12, 7 * ks, 7 * ks); }
      for (let j = 0; j < 4; j++) puffAt(out, "wsmoke", t, EV.war + 0.25 * j, -16 + 9 * j, 3 + 2 * j, -12, 10, "120,110,110");
      const kh = pop(t, EV.hundred); if (kh > 0.02) { const k = q(smooth(life(t, EV.hundred, 0.5)), 20), [x, y] = onTower(t, 4, 19); fxCard(out, `hglass|${k}`, 256, 384, (p) => hourglass(p, k), x, y, 12, 4.6 * kh, 6.9 * kh, { rot: Math.min(1, life(t, EV.hundred, 0.4)) * 0 }); }
      for (let i = 0; i < 4; i++) { const run = at(t, EV.war + 0.3), x = 8 + 3 * i + (run ? (t - EV.war - 0.3) * 5.5 : 0), z = 20 + 2.4 * hh(i, 3);
        out.places.push(run ? person(cam, W(40 + i, BUILDERS[i], `bld${i}`), x, 0, z, true, false, {}, { mode: "march", phase: t * 3 + i, expr: "shock", stride: 1.4, blink: lidAt(t, 40 + i) })
          : person(cam, W(40 + i, BUILDERS[i], `bld${i}`), x, 0, z, false, false, { mode: "stand", expr: "nervous", blink: lidAt(t, 40 + i) }));
        blob(out, x, 0, z); }
    }
    if (id === 5) { // they come back; the foreman scratches his head
      for (let i = 0; i < 4; i++) { const k = smooth(life(t, EV.back - 0.6 + 0.15 * i, 1.4)), x = 22 - 12 * k + 1.6 * i, z = 12 + 1.8 * i;
        out.places.push(k < 1 ? person(cam, W(41 + i, BUILDERS[(i + 1) % 5], `bld${(i + 1) % 5}`), x, 0, z, true, true, {}, { mode: "march", phase: t * 2.4 + i, expr: "smile", stride: 1, blink: lidAt(t, 41 + i) })
          : person(cam, W(41 + i, BUILDERS[(i + 1) % 5], `bld${(i + 1) % 5}`), x, 0, z, false, false, { mode: "stand", expr: "dazed", headTilt: -8, blink: lidAt(t, 41 + i) }));
        blob(out, x, 0, z); }
      const ex = at(t, EV.still) ? "dazed" : "nervous";
      out.places.push(person(cam, W(40, BUILDERS[0], "bld0"), 6.6, 0, 21.5, false, false, { mode: "stand", expr: ex as never, headTilt: at(t, EV.still) ? -12 : 0, wave: at(t, EV.leaning) ? 0.6 + 0.3 * Math.sin(t * 8) : undefined, blink: lidAt(t, 40, [EV.still]) }));
      blob(out, 6.6, 0, 21.5);
    }
    if (id === 6) { // each new floor lands with a puff; an arrow on the short (+x) side
      const st = towerState(6, t);
      for (let i = 3; i < 7; i++) { const tc = (() => { for (let tt = EV.every - 0.4; tt < EV.every + 2; tt += 1 / 60) if (towerState(6, tt).built > i + 0.6) return tt; return 99; })();
        const [x, y] = onTower(t, 6, storeyBase(i + 1)); puffAt(out, `fl${i}`, t, tc, x + 6, y, 3, 7); puffAt(out, `fr${i}`, t, tc, x - 6, y, 3, 7); }
      const ka = pop(t, EV.taller) * (1 - smooth(life(t, EV.bends - 0.6, 0.3)));
      if (ka > 0.02) { const [x, y] = onTower(t, 6, storeyBase(Math.min(7, Math.ceil(st.built))) - 4, 10.5); fxCard(out, "arwUp", 256, 512, (p) => arrowUp(p, "#59d06a"), x, y, 2, 3 * ka, 6 * ka); }
      for (let i = 0; i < 3; i++) { const x = 9 + 3 * i, z = 18 + i; out.places.push(person(cam, W(42 + i, BUILDERS[i + 2 > 4 ? 0 : i + 2], `bld${i + 2 > 4 ? 0 : i + 2}`), x, 0, z, false, false, { mode: "stand", expr: "grin", wave: Math.sin(t * 6 + i), blink: lidAt(t, 42 + i) })); blob(out, x, 0, z); }
    }
    if (id === 7) { const kb = pop(t, EV.banana); if (kb > 0.02) fxCard(out, "banana", 512, 256, banana, 13.5, 45 + 0.6 * Math.sin(t * 3), 8, 12 * kb, 6 * kb, { rot: 1.25 }); }
    if (id === 8) { // 1990: tourists, the angle, then the doors shut (fence + red X)
      const shut = at(t, EV.shuts);
      crowdT(out, cam, t, 14, -4, 16, 17, 26, (i) => shut ? (i % 2 ? "dazed" : "nervous") : i % 3 ? "grin" : "smile");
      const kp = smooth(life(t, EV.leans2 - 0.1, 0.4)) * (1 - smooth(life(t, EV.shuts - 0.2, 0.3)));
      if (kp > 0.02) fxCard(out, `prot|${q(smooth(life(t, EV.leans2, 0.7)), 20)}`, 512, 512, (p) => protractor(p, q(smooth(life(t, EV.leans2, 0.7)), 20)), 0.6, 26, 8, 30 * kp, 30 * kp);
      const kx = pop(t, EV.doors); if (kx > 0.02) fxCard(out, "xmark", 256, 256, xmark, 3, 7, 15.5, 5 * kx, 5 * kx);
    }
    if (id === 9) { // engineers: weights land with dust, then the drill digs + throws soil
      for (let k = 0; k < 3; k++) puffAt(out, `wd${k}`, t, EV.stack + 0.27 * k, -9.6, 1.6 + 0.5 * k, 2 - 2 * k, 3, "200,200,210");
      if (t > EV.dig) for (let j = 0; j < 6; j++) puffAt(out, `dig${j}`, t, EV.dig + 0.35 * j, -14 + 0.5 * Math.sin(j), 0.5, 4.5, 2.6, "160,120,85");
      ENGINEERS.forEach((o, i) => { const [x, z] = [[-15, 13], [-20, 10.5], [-11.5, 10]][i];
        out.places.push(person(cam, W(80 + i, o, `eng${i}`), x, 0, z, false, false, { mode: "stand", expr: (at(t, EV.dig) ? "grin" : i ? "smile" : "neutral") as never, wave: i === 1 && at(t, EV.lead) && !at(t, EV.dig) ? Math.sin(t * 8) : undefined, blink: lidAt(t, 80 + i) })); blob(out, x, 0, z); });
    }
    if (id === 10) { const kc = pop(t, EV.sinks - 0.1); if (kc > 0.02) fxCard(out, "curl", 512, 512, (p) => curlArrow(p, "#59d06a"), -11, 40, 4, 9 * kc, 9 * kc, { rot: 0.2 }); }
    if (id === 11) { // quakes: rings + cracks on the ground, tourists wobble, then amazed
      const a = quakeAmp(t);
      QUAKES.forEach((q0, j) => { const k = life(t, q0, 1.1); if (k > 0 && k < 1) for (let r = 0; r < 2; r++) { const kk = Math.min(1, k + r * 0.25); fxCard(out, "ring", 256, 256, ringFx, 0, 0.06, 0, 18 + 60 * kk, 18 + 60 * kk, { flat: true, soft: true }); }
        if (k > 0) fxCard(out, `crack${j}`, 512, 128, crack, -6 + 7 * j, 0.05, 14 + 2 * (j % 2), 7, 1.8, { flat: true, rot: 0.4 * j }); });
      crowdT(out, cam, t, 12, -4, 14, 18, 28, (i) => at(t, EV.survived) ? (i % 2 ? "grin" : "laugh") : a > 0.2 ? "shock" : "nervous", { roll: (i) => a * 0.12 * Math.sin(t * 17 + i) });
    }
    if (id === 12) { const k = pop(t, EV.how); if (k > 0.02) fxCard(out, "qmark", 256, 384, qmark, 12.5, 35 + 0.6 * Math.sin(t * 3), 4, 8 * k, 12 * k);
      crowdT(out, cam, t, 8, 2, 16, 22, 30, (i) => (i % 2 ? "nervous" : "neutral"), { seed: 3 }); }
    if (id === 16) { // golden ending: tourists do the "holding it up" pose; camera flashes; sparkles on the tower
      const pushers: [number, number, number][] = [[4.6, 16.2, 0], [6.4, 17.6, 1], [3.2, 18.8, 2]];
      pushers.forEach(([x, z, i]) => { out.places.push(person(cam, W(90 + i, VISITORS[(i * 2) % 6], `vis${(i * 2) % 6}`), x, 0, z, true, true, {}, { mode: "push", pose: 0.8 + 0.1 * Math.sin(t * 2 + i), expr: (at(t, EV.famous) ? "laugh" : "grin") as never, blink: lidAt(t, 90 + i) })); blob(out, x, 0, z); });
      out.places.push(person(cam, W(95, VISITORS[1], "vis1"), 10.5, 0, 19.5, false, false, { mode: "stand", expr: "grin", blink: lidAt(t, 95) })); blob(out, 10.5, 0, 19.5);
      for (const tf of [EV.worst, EV.famous - 0.2, EV.standing]) if (t > tf && t < tf + 0.1) fxCard(out, "camflash", 256, 256, camFlash, 10.3, 1.6, 19.9, 1.6, 1.6);
      crowdT(out, cam, t, 10, -14, 18, 26, 40, (i) => (i % 2 ? "smile" : "grin"), { seed: 5 });
      const ks = smooth(life(t, EV.standing - 0.2, 0.4)); if (ks > 0.02) for (let j = 0; j < 5; j++) { const [x, y] = onTower(t, 16, 12 + 9 * j, j % 2 ? 7 : -7); fxCard(out, "spark", 128, 128, sparkle, x, y, 6, 3 * ks * (1 + 0.3 * Math.sin(t * 8 + j)), 3 * ks * (1 + 0.3 * Math.sin(t * 8 + j))); }
    }
    return out;
  }
  if (place === "soil") {
    const S = (x: number, y: number, z = 0.3): [number, number, number] => [SOIL[0] + x, SOIL[1] + y, SOIL[2] + z];
    if (id === 3) {
      const ks = smooth(life(t, EV.soft - 0.05, 0.3)) * (1 - smooth(life(t, EV.foundation - 0.2, 0.3)));
      if (ks > 0.02) { const [x, y, z] = S(0, -11.8); fxCard(out, "glowClay", 512, 128, (p) => bandGlow(p, "rgba(255,210,140,0.75)"), x, y, z, 120, 14 * ks, { soft: true }); }
      const kd = smooth(life(t, EV.sand - 0.05, 0.3)) * (1 - smooth(life(t, EV.foundation - 0.2, 0.3)));
      if (kd > 0.02) { const [x, y, z] = S(0, -3.7); fxCard(out, "glowSand", 512, 128, (p) => bandGlow(p, "rgba(255,240,170,0.7)"), x, y, z, 120, 8 * kd, { soft: true }); }
      const kb = pop(t, EV.three); if (kb > 0.02) { const [x, y, z] = S(12.5, -1.5); fxCard(out, "vbr", 128, 512, vBracket, x, y, z, 1.6 * kb, 3.4 * kb); }
      const kf = smooth(life(t, EV.foundation - 0.05, 0.3)); if (kf > 0.02) { const [x, y, z] = S(0, -1.5); fxCard(out, "glowF", 512, 128, (p) => bandGlow(p, "rgba(255,120,80,0.6)"), x, y, z, 24, 6 * kf, { soft: true }); }
      if (t > EV.deep) for (let j = 0; j < 3; j++) puffAt(out, "sdust", t, EV.deep + 0.12 * j, SOIL[0] + 6 + 3 * j, 0.5, SOIL[2] - 3, 3.5);
    }
    if (id === 13 || id === 15) { // quake waves come up from below; the clay swallows them
      const t0 = id === 13 ? EV.cushions - 0.6 : EV.soaks - 0.5;
      for (let j = 0; j < 5; j++) { const k = ((t - t0 + j * 0.45) % 2.2) / 2.2; if (t < t0 - j * 0.45 + 0.01) continue;
        const y = -30 + 28 * k, inClay = y > -17 && y < -6.5, damp = y > -17 ? Math.max(0, 1 - (y + 17) / 9) : 1;
        const [x, yy, z] = S(-30 + 15 * j, y); fxCard(out, inClay ? "waveClay" : "wave", 512, 128, (p) => waveFx(p, inClay ? "#ffcf6a" : "#ff6a3a"), x, yy, z, 12, 3 * damp, { soft: false }); }
      const kg = id === 13 ? smooth(life(t, EV.cushions - 0.1, 0.4)) : smooth(life(t, EV.soaks - 0.1, 0.4));
      if (kg > 0.02) { const [x, y, z] = S(0, -11.8); fxCard(out, "glowClayN", 512, 128, (p) => bandGlow(p, "rgba(255,200,120,0.6)"), x, y, z, 120, 12 * kg * (0.85 + 0.15 * Math.sin(t * 5)), { soft: true }); }
      if (id === 15) { const ks = smooth(life(t, EV.stones - 0.1, 0.4)); if (ks > 0.02) for (let j = 0; j < 4; j++) fxCard(out, "spark", 128, 128, sparkle, SOIL[0] - 6 + 4 * j, 4 + 6 * (j % 2), SOIL[2] - 2, 2.4 * ks * (1 + 0.3 * Math.sin(t * 8 + j)), 2.4 * ks * (1 + 0.3 * Math.sin(t * 8 + j))); }
    }
    return out;
  }
  if (place === "room") {
    const kx = ROOM[0] - 1.24, push = at(t, EV.shaken - 0.25);
    const pose = push ? 0.6 + 0.35 * Math.sin(t * 9) : 0;
    const expr = at(t, EV.rattling) ? "laugh" : push ? "grin" : "smile";
    out.places.push(person(cam, W(3, KIDO, "kid"), kx, 0, ROOM[2] + 0.2, true, false, {}, { mode: push ? "push" : "stand", pose, expr: expr as never, blink: lidAt(t, 3, [EV.shaken]) }));
    blob(out, kx, 0, ROOM[2] + 0.2, 0.8);
    if (t > EV.sways - 0.2) fxCard(out, "sway", 256, 128, (p) => { const pts: P2[] = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * (1.15 + 0.7 * i / 20); pts.push([128 + Math.cos(a) * 100, 150 + Math.sin(a) * 100]); } p.stroke(pts, 14, INK); p.stroke(pts, 8, "#ffffff"); }, ROOM[0] - 0.05, 1.35, ROOM[2] + 0.35, 0.7, 0.35);
    if (t > EV.shaken) { fxCard(out, "shakeL", 256, 256, shakeLines, ROOM[0] + 1.7, 1.08 + 0.01 * Math.sin(t * 60), ROOM[2] + 0.2, 0.55, 0.55); }
    return out;
  }
  return out;
};
/** the stage, plus the thumbnail-mode cast when inputProps.thumb is set */
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out = stage0(id, f, cam);
  if (!THUMB) return out;
  if (THUMB.hide) out.places = out.places.filter((p) => !/^[FSY]\|/.test(p.key));
  const WHO: Record<string, Who> = { tourist: W(90, VISITORS[0], "vis0"), builder: W(40, BUILDERS[0], "bld0"), kid: W(3, KIDO, "kid"), engineer: W(80, ENGINEERS[0], "eng0") };
  for (const qq of THUMB.people ?? []) {
    const side = qq.mode === "push";
    const pl = side ? person(cam, WHO[qq.who] ?? WHO.tourist, qq.x, qq.y ?? 0, qq.z, true, true, {}, { mode: "push", pose: 0.85, expr: (qq.expr ?? "shock") as never }, qq.scale ?? 1)
      : person(cam, WHO[qq.who] ?? WHO.tourist, qq.x, qq.y ?? 0, qq.z, false, false, { mode: "stand", expr: qq.expr ?? "shock", headTilt: qq.headTilt ?? 0 } as FrontOpts, {}, qq.scale ?? 1);
    out.places.push(pl); if (!qq.y) blob(out, qq.x, 0, qq.z, qq.scale ?? 1);
  }
  return out;
};
export const INKC = INK;
