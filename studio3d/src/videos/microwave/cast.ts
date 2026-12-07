// Mars cast as lit flat cards in the 3D world (same card / pool system as the bridge template): sailors, the admiral,
// the king, the crowd, a kid with a book stack, divers, museum visitors, plus effect cards (splashes, smoke, wind,
// thought bubble, question mark, arrows, dotted route, shipworm). stage(id, f, cam) is a pure function of shot + frame.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts, INK, townsfolk } from "./toon";
import { YAK_W, YAK_H, YAK_SOLE, bubble, ray, arrow2D, puff, dust, kelp, sparkle } from "./creatures";
import { FPS, SHOTS, smooth, EV, LAB, KIT, MIC, V3, THUMB } from "./story";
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

// ---------------- Mars effect drawings ----------------
const kettle = (p: Pen) => { // 256 x 256: a heavy iron weight ("pound")
  p.arc(128, 92, 56, 50, 180, 360, 26, INK); p.arc(128, 92, 56, 50, 180, 360, 14, "#5a6070");
  p.poly(circ(128, 160, 86, 78), "#4a505e", 10); p.ell(100, 130, 22, 16, "rgba(255,255,255,0.35)", 0);
  p.poly([[60, 226], [196, 226], [190, 240], [66, 240]], "#3a3f4a", 6);
};
const apple = (p: Pen) => { // 256 x 256: a small apple ("newton")
  p.poly(circ(104, 146, 66, 74), "#e2302c", 10); p.poly(circ(152, 146, 66, 74), "#e2302c", 10); p.poly(circ(128, 150, 70, 76), "#e2302c", 0);
  p.ell(96, 118, 16, 22, "rgba(255,255,255,0.45)", 0); p.stroke([[128, 80], [134, 44]], 10, "#6b4a2a");
  p.poly([[136, 58], [180, 34], [196, 52], [150, 70]], "#59b04a", 7);
};
const halfApple = (p: Pen) => { // 256 x 256: half an apple
  p.poly([[40, 140], [216, 140], [196, 200], [128, 228], [60, 200]], "#e2302c", 10);
  p.poly([[54, 140], [202, 140], [186, 188], [128, 212], [70, 188]], "#fff2c8", 0); p.dot(110, 168, 7, "#4a2a1a"); p.dot(146, 168, 7, "#4a2a1a");
};
const icon = (p: Pen, fn: (p: Pen) => void, x: number, y: number, s: number) => { p.g.save(); p.g.translate(x, y); p.g.scale(s, s); fn(p); p.g.restore(); };
/** a balance: kettlebell left, n apples right (0..4.5); tilts until it balances. 512 x 384 */
const balance = (p: Pen, n: number) => {
  const tilt = 0.32 * (1 - Math.min(1, n / 4.5)), cx = 256, cy = 120, L = 190;
  p.poly([[236, 120], [276, 120], [300, 350], [212, 350]], "#9a6a3e", 8); p.poly([[170, 340], [342, 340], [342, 366], [170, 366]], "#7a5030", 7);
  const lx = cx - Math.cos(tilt) * L, ly = cy + Math.sin(tilt) * L, rx = cx + Math.cos(tilt) * L, ry = cy - Math.sin(tilt) * L;
  p.stroke([[lx, ly], [rx, ry]], 18, INK); p.stroke([[lx, ly], [rx, ry]], 10, "#d9a020"); p.dot(cx, cy, 14, "#d9a020");
  for (const [x, y] of [[lx, ly], [rx, ry]]) { p.stroke([[x, y], [x - 50, y + 70]], 4); p.stroke([[x, y], [x + 50, y + 70]], 4); p.poly([[x - 66, y + 70], [x + 66, y + 70], [x + 50, y + 84], [x - 50, y + 84]], "#d9a020", 6); }
  icon(p, kettle, lx - 48, ly - 26, 0.38);
  for (let i = 0; i < Math.floor(n); i++) icon(p, apple, rx - 62 + (i % 2) * 52 + (i >= 2 ? 26 : 0) - (i >= 2 ? 26 : 0), ry + 10 - Math.floor(i / 2) * 40, 0.24);
  if (n - Math.floor(n) > 0.25) icon(p, halfApple, rx - 34, ry - 60, 0.24);
};
const gear = (p: Pen) => { // 256 x 256
  const pts: P2[] = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * 6.283, r = (i % 4) < 2 ? 112 : 88; pts.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); }
  p.poly(pts, "#f2a630", 10); p.poly(circ(128, 128, 40, 40), "#2b2f3a", 8);
};
const miniOrb = (p: Pen) => { // 256 x 256: a tiny orbiter icon
  p.poly([[20, 110], [110, 110], [110, 146], [20, 146]], "#2f58ab", 7); p.poly([[146, 110], [236, 110], [236, 146], [146, 146]], "#2f58ab", 7);
  p.poly([[100, 84], [156, 84], [156, 172], [100, 172]], "#f2c230", 9); p.arc(128, 70, 34, 18, 180, 360, 9, "#ffffff");
};
const arrowOutline = (p: Pen, col: string) => { // 512 x 256 dashed outline arrow (the "assumed" push)
  const pts: P2[] = [[20, 92], [300, 92], [300, 30], [490, 128], [300, 226], [300, 164], [20, 164], [20, 92]];
  p.g.setLineDash([26, 18]); p.stroke(pts, 18, INK); p.stroke(pts, 10, col); p.g.setLineDash([]);
};
const signalArc = (p: Pen) => { for (let k = 0; k < 3; k++) p.arc(40, 128, 60 + k * 50, 60 + k * 50, -40, 40, 14, "rgba(150,255,170,0.95)"); };
const noSignal = (p: Pen) => { for (let k = 0; k < 3; k++) p.arc(70, 150, 50 + k * 45, 50 + k * 45, -45, 45, 14, "#9aa3b8"); p.stroke([[40, 230], [220, 30]], 30, "#ffffff"); p.stroke([[40, 230], [220, 30]], 18, "#e2302c"); };
const check = (p: Pen) => { p.stroke([[40, 136], [100, 200], [216, 60]], 52, "#ffffff"); p.stroke([[40, 136], [100, 200], [216, 60]], 34, "#3fbf5a"); };
const moneyBag = (p: Pen) => { // 256 x 320
  p.poly([[96, 70], [160, 70], [150, 100], [106, 100]], "#b98a4a", 8);
  p.poly([...circ(128, 210, 104, 100).filter(([, y]) => y > 120), [40, 150], [96, 100], [160, 100], [216, 150]], "#c99a5a", 10);
  p.stroke([[86, 100], [170, 100]], 12, "#7a5030"); p.poly(circ(128, 214, 46, 46), "#f2c230", 8); p.poly(circ(128, 214, 28, 28), "#ffd84a", 0); p.ell(128, 214, 9, 22, "#d9a020", 0);
};
const coin = (p: Pen) => { p.poly(circ(64, 64, 52, 52), "#f2c230", 8); p.poly(circ(64, 64, 34, 34), "#ffd84a", 0); p.ell(50, 48, 10, 6, "rgba(255,255,255,0.6)", 0); };
const spoon = (p: Pen) => { // 128 x 384
  p.poly(circ(64, 80, 46, 64), "#d9dde6", 9); p.ell(64, 74, 30, 44, "#b9bfcc", 0); p.ell(52, 60, 8, 14, "rgba(255,255,255,0.8)", 0);
  p.poly([[54, 140], [74, 140], [80, 370], [48, 370]], "#d9dde6", 8);
};
const cup = (p: Pen) => { // 256 x 256: a measuring cup
  p.poly([[40, 60], [190, 60], [176, 226], [54, 226]], "#f2f6fb", 10); p.poly([[48, 110], [186, 110], [178, 220], [56, 220]], "#ffffff", 0);
  for (let y = 90; y < 200; y += 30) p.stroke([[60, y], [92, y]], 6, "#5aa9e8");
  p.arc(196, 140, 40, 50, -80, 80, 18, INK); p.arc(196, 140, 40, 50, -80, 80, 9, "#f2f6fb");
};
const sugarPile = (p: Pen) => { p.poly([[10, 100], [118, 100], [96, 50], [64, 30], [32, 50]], "#ffffff", 7); p.dot(52, 60, 4, "#d9dde6"); p.dot(76, 70, 4, "#d9dde6"); };
const recipe = (p: Pen, unit: boolean) => { // 384 x 512 a paper card: scribble lines, two sugar piles + a "?" unit
  p.poly([[24, 24], [360, 34], [352, 492], [30, 482]], "#fffaf0", 10);
  for (let y = 70; y < 200; y += 34) p.stroke([[60, y], [60 + 120 + ((y * 7) % 130), y]], 9, "#b9b2c0");
  icon(p, sugarPile, 60, 240, 1.1); icon(p, sugarPile, 200, 240, 1.1);
  if (unit) icon(p, qmark, 120, 330, 0.55);
};
const bubbleCard = (p: Pen, fn: (p: Pen) => void, flip: boolean) => { // 512 x 384 speech bubble with an icon
  const tx = flip ? 380 : 132;
  p.poly([...circ(256, 170, 220, 140), ], "#ffffff", 10); p.poly([[tx - 30, 280], [tx + 30, 280], [tx + (flip ? 70 : -70), 370]], "#ffffff", 8); p.poly(circ(256, 170, 214, 134), "#ffffff", 0);
  icon(p, fn, 166, 80, 0.7);
};
const pathScreen = (p: Pen, k: number) => { // 512 x 256 overlay for screen B: planned (green dashes) vs real (red, drooping)
  p.g.fillStyle = "rgba(10,25,60,0.85)"; p.g.fillRect(0, 0, 512, 256);
  p.g.setLineDash([18, 12]); p.stroke([[30, 200], [250, 110], [480, 50]], 10, "#7cf08a"); p.g.setLineDash([]);
  const pts: P2[] = []; for (let i = 0; i <= 20; i++) { const u = (i / 20) * k; pts.push([30 + 450 * u, 200 - 90 * u + 120 * u * u]); }
  if (pts.length > 1) p.stroke(pts, 12, "#ff4a3a");
  p.poly(circ(480, 50, 18, 18), "#e0703a", 6);
};
const swirl = (p: Pen) => { // 512 x 512 soft dust-storm spiral
  const g = p.g; g.lineCap = "round";
  for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(${[255, 230, 180][k]},${[190, 150, 120][k]},${[120, 90, 70][k]},0.55)`; g.lineWidth = 46 - k * 10; g.beginPath();
    for (let i = 0; i <= 80; i++) { const a = i * 0.16 + k * 2.1, r = 20 + i * 2.6; const x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r * 0.8; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
};
const fireCard = (p: Pen) => { // 256 x 384 a flame
  p.poly([[128, 10], [200, 140], [220, 260], [128, 370], [36, 260], [56, 140]], "#ff7a2a", 0); p.poly([[128, 110], [176, 210], [180, 280], [128, 350], [76, 280], [80, 210]], "#ffd23a", 0);
};
const hourglass = (p: Pen, k: number) => { // 256 x 384, sand k 0..1 runs down
  p.poly([[40, 30], [216, 30], [216, 54], [40, 54]], "#9a6a3e", 7); p.poly([[40, 330], [216, 330], [216, 354], [40, 354]], "#9a6a3e", 7);
  p.poly([[60, 54], [196, 54], [140, 190], [196, 330], [60, 330], [116, 190]], "#e8f4ff", 8);
  const top = 54 + 120 * k; p.poly([[60 + (top - 54) * 0.41, top], [196 - (top - 54) * 0.41, top], [128, 186]], "#f2c230", 0);
  const h = 130 * k; p.poly([[66, 326], [190, 326], [190 - h * 0.3, 326 - h], [66 + h * 0.3, 326 - h]], "#f2c230", 0);
  p.stroke([[128, 186], [128, 326]], 5, "#f2c230");
};
const curlArrow = (p: Pen, col: string) => { // 512 x 512, a curved arrow
  const pts: P2[] = []; for (let i = 0; i <= 30; i++) { const a = Math.PI * (0.1 + 0.8 * (i / 30)); pts.push([256 + Math.cos(a) * 190, 330 - Math.sin(a) * 190]); }
  p.stroke(pts, 46, INK); p.stroke(pts, 30, col);
  const [x, y] = pts[30]; p.poly([[x - 60, y + 10], [x + 30, y + 10], [x - 10, y + 90]], col, 10);
};
const vBar = (p: Pen, col: string) => { // 128 x 512 double-headed vertical arrow
  p.stroke([[64, 60], [64, 452]], 22, INK); p.stroke([[64, 60], [64, 452]], 12, col);
  p.poly([[20, 84], [64, 12], [108, 84]], col, 8); p.poly([[20, 428], [64, 500], [108, 428]], col, 8);
};
const bandGlow = (p: Pen, col: string) => { const g = p.g, gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 128); };
const softGlow = (p: Pen, col: string) => { const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };

// ---------------- microwave effect drawings ----------------
const chocBar = (p: Pen, melt: number) => { // 256 x 320: a bar in a red wrapper; melt 0..1 sags + drips
  const m = Math.max(0, Math.min(1, melt)), sag = 40 * m;
  p.poly([[40, 40], [216, 40], [216, 120], [40, 120]], "#d9302c", 8); p.poly([[40, 104], [216, 104], [216, 120], [40, 120]], "#c9ced8", 0);
  const L: P2[] = [[44, 118], [212, 118]];
  for (let i = 10; i >= 0; i--) { const x = 44 + (168 * i) / 10, dr = m * (30 + 70 * Math.abs(Math.sin(i * 1.9))) * (i % 3 === 1 ? 1.4 : 1); L.push([x, 200 + sag * Math.sin((i / 10) * Math.PI) + dr]); }
  p.poly(L, "#7a4424", 8);
  if (m < 0.6) for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) p.poly([[56 + k * 52, 130 + j * 34], [96 + k * 52, 130 + j * 34], [96 + k * 52, 158 + j * 34], [56 + k * 52, 158 + j * 34]], "#8a5030", 4);
  p.ell(80, 140, 14, 6, "rgba(255,255,255,0.3)", 0);
};
const thermo = (p: Pen) => { // 128 x 384: a cool thermometer
  p.poly([[44, 30], [84, 30], [84, 300], [44, 300]], "#ffffff", 8); p.poly(circ(64, 320, 40, 40), "#ffffff", 8);
  p.poly(circ(64, 320, 28, 28), "#3f8fd0", 0); p.poly([[56, 220], [72, 220], [72, 320], [56, 320]], "#3f8fd0", 0);
  for (let y = 60; y < 280; y += 40) p.stroke([[84, y], [100, y]], 5, INK);
};
const popcorn = (p: Pen) => { // 128 x 128
  for (const [x, y, r] of [[48, 70, 26], [78, 64, 28], [62, 44, 24], [70, 84, 22]] as const) p.poly(circ(x, y, r, r * 0.9, 18), "#fffaf0", 6);
  p.dot(64, 70, 8, "#f2c230");
};
const kernels = (p: Pen) => { // 256 x 160: a little dish of kernels
  p.poly([[20, 70], [236, 70], [200, 140], [56, 140]], "#3f8fd0", 8);
  for (let i = 0; i < 14; i++) p.dot(50 + (i % 7) * 26, 62 - Math.floor(i / 7) * 14, 10, "#f2c230");
};
const eggCard = (p: Pen) => { p.poly(circ(64, 76, 40, 54, 30).map(([x, y]) => [x, y < 76 ? 76 - (76 - y) * 1.1 : y] as P2), "#fffaf0", 8); p.ell(50, 56, 8, 14, "rgba(255,255,255,0.9)", 0); };
const yolk = (p: Pen) => { // 256 x 256 splat
  const pts: P2[] = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283, r = 90 + 26 * Math.sin(i * 2.7) + 14 * Math.cos(i * 5.1); pts.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); }
  p.poly(pts, "#fffaf0", 8); p.poly(circ(128, 128, 48, 48), "#f7b51e", 6); p.ell(116, 114, 12, 8, "rgba(255,255,255,0.7)", 0);
};
const radarDish = (p: Pen) => { // 256 x 256
  p.arc(110, 120, 80, 80, 200, 340, 18, INK); p.arc(110, 120, 80, 80, 200, 340, 10, "#d9dde6");
  p.stroke([[110, 120], [110, 230]], 14, INK); p.stroke([[60, 230], [160, 230]], 14, INK);
  for (let k = 0; k < 3; k++) p.arc(150, 70, 30 + k * 26, 30 + k * 26, -70, 10, 9, "#59d06a");
};
const beam = (p: Pen, ph: number) => { // 512 x 128 microwave beam: a travelling wave
  const pts: P2[] = []; for (let x = 0; x <= 512; x += 6) pts.push([x, 64 + 40 * Math.sin(x / 26 - ph * 6.283)]);
  p.stroke(pts, 18, INK); p.stroke(pts, 10, "#ff8a2a");
};
const molecule = (p: Pen) => { // 256 x 256: H2O
  for (const a of [-0.9, 0.9]) p.poly(circ(128 + Math.sin(a) * 78, 150 - Math.cos(a) * 78 + 60, 40, 40, 24), "#ffffff", 8);
  p.poly(circ(128, 150, 66, 66, 30), "#e2453c", 9); p.ell(108, 128, 16, 10, "rgba(255,255,255,0.55)", 0);
};
const heatLines = (p: Pen) => { // 256 x 256
  for (const x of [70, 128, 186]) { const pts: P2[] = []; for (let y = 230; y >= 30; y -= 8) pts.push([x + 14 * Math.sin(y / 22), y]); p.stroke(pts, 14, INK); p.stroke(pts, 8, "#ffb02e"); }
};
const hands = (p: Pen, ph: number) => { // 256 x 192: two palms rubbing
  const o = 22 * Math.sin(ph * 6.283);
  p.poly(circ(100 + o, 100, 50, 64, 24), "#c99067", 8); p.poly(circ(156 - o, 96, 50, 64, 24), "#d9a077", 8);
  for (let k = 0; k < 3; k++) p.stroke([[110 + o + k * 10, 50], [114 + o + k * 10, 70]], 5, "#8a5a3a");
};
const piano = (p: Pen) => { // 512 x 384: a grand piano, side view
  p.poly([[40, 120], [380, 120], [470, 170], [470, 220], [40, 220]], "#1f2230", 10);
  p.poly([[60, 200], [250, 200], [250, 222], [60, 222]], "#ffffff", 5);
  for (let x = 72; x < 250; x += 16) p.stroke([[x, 200], [x, 212]], 6, "#1f2230");
  for (const x of [70, 420]) p.poly([[x, 220], [x + 24, 220], [x + 20, 340], [x + 4, 340]], "#1f2230", 7);
  p.stroke([[60, 120], [300, 40]], 10, "#1f2230"); p.ell(150, 150, 50, 10, "rgba(255,255,255,0.18)", 0);
};
const bell = (p: Pen) => { // 256 x 256: a ding bell
  p.poly([[70, 180], [80, 100], [128, 60], [176, 100], [186, 180]], "#f2c230", 9); p.poly([[50, 180], [206, 180], [206, 200], [50, 200]], "#d9a020", 7);
  p.dot(128, 214, 16, "#d9a020"); p.dot(128, 52, 12, "#d9a020");
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) p.arc(128 + s * 10, 130, 110 + k * 26, 110 + k * 26, s < 0 ? 200 : -20, s < 0 ? 230 : 10, 8, "#ffffff");
};
const tinyGlobe = (p: Pen) => { p.poly(circ(128, 128, 100, 100), "#3f8fd0", 10); p.poly([[80, 70], [140, 60], [150, 120], [100, 150], [70, 120]], "#59b04a", 6); p.poly([[150, 160], [190, 150], [180, 200], [140, 196]], "#59b04a", 6); };

// ---------------- the cast ----------------
const SPENCER: Outfit = { jacket: "#6b7a8f", pants: "#3b3f52", boots: "#2b2b2b", hat: "hair", hair: "#cfc8bc", skin: "#f5c9a0", buttons: "#ffffff" };
const COLL: Outfit = { jacket: "#3f8fd0", pants: "#2a2a3a", boots: "#2b2b2b", hat: "hair", hair: "#2b1d16", skin: "#e9b48a", moustache: "#2b1d16" };
const KIDK: Outfit = { jacket: "#f2c230", pants: "#5a4232", boots: "#5a3b2a", hat: "cap", cap: "#e2453c", skin: "#c99067", build: "kid" };
const COOK: Outfit = { jacket: "#ffffff", pants: "#3b3f52", boots: "#2b2b2b", hat: "beanie", cap: "#ffffff", skin: "#e9b48a", buttons: "#d9d9d9", moustache: "#2b1d16" };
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
const puffAt = (out: Stage, key: string, t: number, t0: number, x: number, y: number, z: number, size: number, col = "235,225,205", dur = 1.0, rise = 0.8) => {
  const k = life(t, t0, dur); if (k > 0 && k < 1) fxCard(out, `${key}|${col}|${q(k, 20)}`, 256, 256, (p) => puff(p, q(k, 20), col), x, y + k * rise, z, size * (0.6 + 0.8 * k), size * (0.6 + 0.8 * k), { soft: true });
};
const L = (x: number, y: number, z: number): V3 => [LAB[0] + x, LAB[1] + y, LAB[2] + z];
const K = (x: number, y: number, z: number): V3 => [KIT[0] + x, KIT[1] + y, KIT[2] + z];
const Mi = (x: number, y: number, z: number): V3 => [MIC[0] + x, MIC[1] + y, MIC[2] + z];
/** ballistic little things (popcorn, yolk drops) from a point */
const spray = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, t: number, t0: number, n: number, power: number, size: number, seed: number, floor: number) => {
  for (let i = 0; i < n; i++) { const te = t0 + 0.09 * i * hh(i, seed + 7), d = t - te; if (d < 0) continue;
    const a = 6.283 * hh(i, seed), sp = power * (0.3 + 0.7 * hh(i, seed + 1)), up = power * (1.4 + 1.2 * hh(i, seed + 2));
    let py = y + up * d - 4.9 * d * d; if (py < floor) py = floor;
    fxCard(out, key, cw, ch, draw, x + Math.cos(a) * sp * d, py, z + Math.abs(Math.sin(a)) * sp * d * 0.8, size, size, { rot: d * 6 * (hh(i, seed + 3) - 0.5) }); }
};
const spencer = (out: Stage, cam: CamInfo, t: number, x: number, z: number, expr: string, extra: Partial<FrontOpts> = {}, swaps: number[] = []) => {
  const [px, , pz] = L(x, 0, z);
  out.places.push(person(cam, W(1, SPENCER, "spencer"), px, 0, pz, false, false, { mode: "stand", expr: expr as never, headTilt: 3 * Math.sin(t * 1.3), blink: lidAt(t, 1, swaps), ...extra })); blob(out, px, 0, pz);
};
const colleague = (out: Stage, cam: CamInfo, t: number, x: number, z: number, expr: string, extra: Partial<FrontOpts> = {}, swaps: number[] = []) => {
  const [px, , pz] = L(x, 0, z);
  out.places.push(person(cam, W(2, COLL, "coll"), px, 0, pz, false, false, { mode: "stand", expr: expr as never, headTilt: 3 * Math.sin(t * 1.1 + 2), blink: lidAt(t, 2, swaps), ...extra })); blob(out, px, 0, pz);
};
/** the chocolate in Spencer's shirt pocket (his left = screen right), in front of his card */
const pocketChoc = (out: Stage, sx: number, sz: number, melt: number, s = 1) => {
  const m = q(Math.max(0, Math.min(1, melt)), 20), [x, y, z] = L(sx + 0.13, 1.0, sz + 0.06);
  fxCard(out, `choc|${m}`, 256, 320, (p) => chocBar(p, m), x, y - 0.03 * m, z, 0.14 * s, 0.175 * s);
};
const magHeat = (out: Stage, t: number, k: number) => { if (k <= 0) return; for (let j = 0; j < 2; j++) { const ph = (t * 0.8 + j * 0.5) % 1, [x, y, z] = L(0.95 + ph * 0.6, 1.3 + 0.1 * j, -2.7 + ph * 0.9);
  fxCard(out, `heat|${j}`, 256, 256, heatLines, x, y, z, 0.35 * k, 0.35 * k, { soft: false, rot: -1.2 }); } };

/** what is on screen in shot id at frame f */
const stage0 = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS, out: Stage = { places: [], fx: [] }, place = SHOTS[id - 1].place;
  if (place === "lab") {
    if (id === 1) {
      spencer(out, cam, t, 1.3, -1.2, at(t, EV.pocket) ? "nervous" : "neutral", {}, [EV.pocket]);
      pocketChoc(out, 1.3, -1.2, smooth(life(t, EV.melts, 1.6)), 1.3);
      for (let j = 0; j < 3; j++) { const k = life(t, EV.melts + 0.4 * j, 1.2); if (k > 0 && k < 1) { const [x, y, z] = L(1.46, 1.12 + 0.12 * k, -1.1); fxCard(out, "heatS", 256, 256, heatLines, x + 0.03 * j, y, z, 0.12 * (1 - k * 0.5), 0.12 * (1 - k * 0.5), { soft: false }); } }
    }
    if (id === 3) {
      spencer(out, cam, t, 1.3, -1.2, at(t, EV.radar) ? "grin" : at(t, EV.spencer) ? "smile" : "neutral", { wave: at(t, EV.spencer) && t < EV.spencer + 1.2 ? Math.sin(t * 7) : undefined });
      colleague(out, cam, t, 3.4, -1.4, "smile");
      const km = pop(t, EV.magnetrons) * (1 - smooth(life(t, EV.tubes + 0.4, 0.4))); if (km > 0.02) { const [x, y, z] = L(0, 1.3, -2.3); fxCard(out, "magRing", 256, 256, (p) => softGlow(p, "rgba(255,200,120,0.75)"), x, y, z, 1.6 * km, 1.6 * km, { soft: true }); }
      const kr = pop(t, EV.radar); if (kr > 0.02) { const [x, y, z] = L(0.2, 2.35, -2.4); fxCard(out, "radar", 256, 256, radarDish, x, y, z, 0.9 * kr, 0.9 * kr); }
      magHeat(out, t, smooth(life(t, EV.testing, 0.5)) * 0.8);
    }
    if (id === 4) {
      const sticky = at(t, EV.sticky);
      spencer(out, cam, t, 1.3, -1.2, sticky ? "shock" : at(t, EV.feels) ? "nervous" : "neutral", { headTilt: sticky ? -8 : 3 * Math.sin(t * 1.3) }, [EV.feels, EV.sticky]);
      pocketChoc(out, 1.3, -1.2, 0.25 * smooth(life(t, EV.running, 2.5)));
      magHeat(out, t, 1);
      const kq = pop(t, EV.sticky); if (kq > 0.02) { const [x, y, z] = L(1.75, 2.45, -1.2); fxCard(out, "qm", 256, 384, qmark, x, y, z, 0.3 * kq, 0.45 * kq); }
    }
    if (id === 5) {
      spencer(out, cam, t, 1.3, -1.2, at(t, EV.melted) ? "shock" : "nervous", {}, [EV.melted]);
      const m = 0.3 + 0.7 * smooth(life(t, EV.choc2, EV.melted + 0.3 - EV.choc2));
      pocketChoc(out, 1.3, -1.2, m, 1.6);
      for (let j = 0; j < 4; j++) { const te = EV.melted + 0.2 * j, k = life(t, te, 0.8); if (k > 0 && k < 1) { const [x, y, z] = L(1.4 + 0.04 * j, 0.86 - 0.25 * k * k, -1.1); fxCard(out, "dripD", 128, 128, (p) => p.poly(circ(64, 64, 40, 52, 20), "#7a4424", 8), x, y, z, 0.03, 0.04); } }
      const kt = pop(t, EV.room); if (kt > 0.02) { const [x, y, z] = L(1.08, 1.0, -1.0); fxCard(out, "thermo", 128, 384, thermo, x, y, z, 0.07 * kt, 0.21 * kt); }
      const kx = pop(t, EV.hot); if (kx > 0.02) { const [x, y, z] = L(1.08, 1.13, -0.98); fxCard(out, "xmark", 256, 256, xmark, x, y, z, 0.08 * kx, 0.08 * kx); }
    }
    if (id === 6) {
      spencer(out, cam, t, 1.3, -1.2, at(t, EV.lab) ? "laugh" : at(t, EV.pop) ? "shock" : "smile", { wave: at(t, EV.lab) ? Math.sin(t * 8) : undefined }, [EV.pop]);
      magHeat(out, t, 1);
      const [kx, ky, kz] = L(0.95, 1.0, -2.45); fxCard(out, "kernels", 256, 160, kernels, kx, ky, kz, 0.32, 0.2);
      spray(out, "popc", 128, 128, popcorn, kx, ky + 0.08, kz, t, EV.pop - 0.05, 30, 1.8, 0.16, 3, 0.96);
      const kb = pop(t, EV.pop); if (kb > 0.02 && t < EV.pop + 0.6) fxCard(out, "popFlash", 256, 256, (p) => softGlow(p, "rgba(255,240,180,0.9)"), kx, ky + 0.1, kz + 0.05, 0.6 * kb, 0.6 * kb, { soft: true });
    }
    if (id === 7) {
      const hit = at(t, EV.face);
      spencer(out, cam, t, 1.3, -1.2, at(t, EV.face + 0.4) ? "laugh" : at(t, EV.explodes) ? "shock" : "smile", {}, [EV.explodes]);
      colleague(out, cam, t, 3.1, -1.75, hit ? "dazed" : at(t, EV.shakes) ? "nervous" : "smile", { headTilt: hit ? -10 : 3 * Math.sin(t * 1.1) }, [EV.shakes, EV.face]);
      magHeat(out, t, 1);
      const [ex, ey, ez] = L(2.5, 1.04, -2.5), sh = at(t, EV.shakes) ? 0.02 * Math.sin(t * 60) * Math.min(1, life(t, EV.shakes, 0.4)) : 0;
      if (t < EV.explodes) fxCard(out, "egg", 128, 128, eggCard, ex + sh, ey, ez, 0.11, 0.11, { rot: sh * 8 });
      else { spray(out, "yolkD", 128, 128, (p) => p.poly(circ(64, 64, 44, 40, 18), "#f7b51e", 7), ex, ey, ez, t, EV.explodes, 14, 2.0, 0.05, 9, 0.96);
        const kb = pop(t, EV.explodes); if (t < EV.explodes + 0.5) fxCard(out, "eggBurst", 256, 256, yolk, ex, ey + 0.05, ez + 0.05, 0.4 * kb, 0.4 * kb); }
      if (hit) { const [cx, , cz] = L(3.1, 0, -1.75); fxCard(out, "splatF", 256, 256, yolk, cx, 1.83, cz + 0.08, 0.26 * Math.min(1, pop(t, EV.face)), 0.26 * Math.min(1, pop(t, EV.face))); }
    }
    if (id === 8) {
      spencer(out, cam, t, 1.3, -1.2, at(t, EV.fire) ? "dazed" : "nervous", {}, [EV.fire]);
      colleague(out, cam, t, 3.1, -1.75, "nervous");
      for (let j = 0; j < 3; j++) { const k = pop(t, EV.invisible + 0.15 * j); if (k > 0.02) { const ph = q((t * 1.2 + j / 3) % 1, 16), [x, y, z] = L(1.2 + 0.3 * j, 1.5 + 0.35 * j, -2.4); fxCard(out, `beam|${ph}`, 512, 128, (p) => beam(p, ph), x, y, z, 1.6 * k, 0.4 * k, { soft: false }); } }
      const kq = pop(t, EV.how); if (kq > 0.02) { const [x, y, z] = L(0.6, 3.0, -1.5); fxCard(out, "qm", 256, 384, qmark, x, y, z, 0.6 * kq, 0.9 * kq); }
      const kf = pop(t, EV.fire); if (kf > 0.02) { const [x, y, z] = L(-0.6, 2.1, -1.4); fxCard(out, "flame", 256, 384, fireCard, x, y, z, 0.55 * kf, 0.82 * kf); fxCard(out, "xmark", 256, 256, xmark, x, y, z + 0.02, 0.7 * kf, 0.7 * kf); }
    }
    if (id === 11) {
      spencer(out, cam, t, -0.55, -1.25, at(t, EV.piano) ? "shock" : at(t, EV.taller) ? "grin" : "smile", { headTilt: at(t, EV.taller) && !at(t, EV.heavier) ? -6 : 3 * Math.sin(t * 1.3) }, [EV.taller, EV.piano]);
      const kv = pop(t, EV.taller); if (kv > 0.02) { const [x, , z] = L(-2.3, 0, -1.4); fxCard(out, "vbar", 128, 512, (p) => vBar(p, "#59d06a"), x, 0.95, z, 0.18 * kv, 1.9 * Math.min(1, kv)); }
      const kp = pop(t, EV.piano); if (kp > 0.02) { const [x, , z] = L(-3.6, 0, -1.2); fxCard(out, "piano", 512, 384, piano, x, 0.55, z, 1.5 * kp, 1.12 * kp); }
      puffAt(out, "thump", t, EV.piano, ...L(-3.6, 0.1, -1.0), 1.0, "220,210,195", 0.7, 0.2);
    }
    return out;
  }
  if (place === "kitchen") {
    if (id === 2 || id === 12) {
      const cx = id === 2 ? 1.2 : 1.15, [px, , pz] = K(cx, 0, -0.9), happy = id === 2 ? at(t, EV.kitchen) : at(t, EV.snack);
      out.places.push(person(cam, W(5, COOK, "cook"), px, 0, pz, false, false, { mode: "stand", expr: (happy ? "laugh" : id === 12 && at(t, EV.counter) ? "grin" : "smile") as never,
        wave: happy ? Math.sin(t * 8) : undefined, headTilt: 3 * Math.sin(t * 1.2), blink: lidAt(t, 5, [id === 2 ? EV.kitchen : EV.snack]) })); blob(out, px, 0, pz);
      const tb = id === 2 ? EV.kitchen : EV.because, kb = pop(t, tb) * (1 - smooth(life(t, tb + 1.0, 0.3)));
      if (kb > 0.02) { const [x, y, z] = K(2.4, 1.85, -2.0); fxCard(out, "bell", 256, 256, bell, x, y, z, 0.42 * kb, 0.42 * kb, { rot: 0.2 * Math.sin(t * 20) }); }
      if (id === 2) { const kg = pop(t, EV.earth); if (kg > 0.02) { const [x, y, z] = K(3.3, 1.7, -1.9); fxCard(out, "globe", 256, 256, tinyGlobe, x, y, z, 0.32 * kg, 0.32 * kg, { rot: t * 0.6 }); } }
      if (id === 12) { const ks = pop(t, EV.snack); if (ks > 0.02) { const [x, y, z] = K(2.35, 1.95, -1.9); fxCard(out, "chocS", 256, 320, (p) => chocBar(p, 0.15), x, y, z, 0.34 * ks, 0.42 * ks, { rot: 0.1 * Math.sin(t * 3) });
          for (let j = 0; j < 4; j++) fxCard(out, "spark", 128, 128, sparkle, x - 0.3 + 0.2 * j, y + 0.15 * Math.sin(j * 2 + t * 3), z + 0.05, 0.12, 0.12); }
        const kc = pop(t, EV.counter); if (kc > 0.02 && t < EV.counter + 0.8) for (let j = 0; j < 3; j++) fxCard(out, "spark", 128, 128, sparkle, ...K(1.9 + 0.45 * j, 1.65 + 0.1 * j, -1.9), 0.14 * kc, 0.14 * kc); }
    }
    if (id === 10) {
      const [px, , pz] = K(-0.8, 0, -0.6);
      out.places.push(person(cam, W(6, KIDK, "kid"), px, 0, pz, false, false, { mode: "stand", expr: (at(t, EV.warm) ? "grin" : at(t, EV.rub) ? "smile_closed" : "smile") as never, headTilt: 3 * Math.sin(t * 1.4), blink: lidAt(t, 6, [EV.warm]) })); blob(out, px, 0, pz);
      const rub = at(t, EV.rub), ph = rub ? q((t * 5) % 1, 12) : 0, [hx, hy, hz] = K(-0.8, 0.82, -0.5);
      fxCard(out, `hands|${ph}`, 256, 192, (p) => hands(p, ph), hx, hy, hz, 0.36, 0.27);
      const kw = smooth(life(t, EV.warm - 0.2, 0.4)); if (kw > 0.02) { fxCard(out, "warmG", 256, 256, (p) => softGlow(p, "rgba(255,170,80,0.8)"), hx, hy, hz - 0.02, 0.9 * kw, 0.9 * kw, { soft: true });
        fxCard(out, "heatK", 256, 256, heatLines, hx + 0.42, hy + 0.15, hz, 0.25 * kw, 0.25 * kw); }
      if (at(t, EV.molecule - 0.1)) for (let j = 0; j < 5; j++) { const k = pop(t, EV.molecule + 0.08 * j), a = j * 1.26 + t * 1.5, w = 0.08 * Math.sin(t * 40 + j);
        fxCard(out, "mol", 256, 256, molecule, hx + Math.cos(a) * 0.42 + w, hy + 0.2 + Math.sin(a) * 0.25, hz + 0.1, 0.13 * k, 0.13 * k, { rot: 0.4 * Math.sin(t * 30 + j) }); }
    }
    return out;
  }
  if (place === "micro") {
    const wig = 0.08 + 0.92 * smooth(life(t, EV.wiggle - 0.1, 0.4)), fast = at(t, EV.billions) ? 70 : 34;
    for (let i = 0; i < 15; i++) { const gx = (i % 5) - 2, gy = Math.floor(i / 5) - 1, [x, y, z] = Mi(gx * 2.3 + 0.3 * hh(i, 1), gy * 2.3 + 0.3 * hh(i, 2), 0.6 * hh(i, 3));
      const hit = smooth(life(t, EV.microwaves + 0.15 * (gx + 2), 0.4)), a = wig * hit;
      fxCard(out, "mol", 256, 256, molecule, x + 0.12 * a * Math.sin(t * fast + i), y + 0.12 * a * Math.cos(t * fast * 1.3 + i), z, 1.4, 1.4, { rot: 0.5 * a * Math.sin(t * fast + i * 2) }); }
    for (let j = 0; j < 3; j++) { const k = smooth(life(t, EV.microwaves - 0.2 + 0.15 * j, 0.5)); if (k <= 0.02) continue; const ph = q((t * 1.4 + j / 3) % 1, 16), [x, y, z] = Mi(-11 + 9 * k, -2.3 + 2.3 * j, 1.5);
      fxCard(out, `beam|${ph}`, 512, 128, (p) => beam(p, ph), x, y, z, 7, 1.6); }
    const kw = smooth(life(t, EV.billions, 1.2)); if (kw > 0.02) fxCard(out, "microWarm", 256, 256, (p) => softGlow(p, "rgba(255,120,40,0.45)"), ...Mi(0, 0, 1.0), 16 * kw, 16 * kw, { soft: true });
    if (at(t, EV.second)) for (let j = 0; j < 8; j++) fxCard(out, "spark", 128, 128, sparkle, ...Mi(-4 + 1.2 * j, 2.6 * Math.sin(j * 1.7), 1.2), 0.8, 0.8);
    return out;
  }
  return out;
};
/** a point d metres ahead of the camera (for overlay-style cards) */
const camFocus = (cam: CamInfo, d: number): V3 => {
  const fw = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), cam.right).normalize();
  return [cam.pos.x + fw.x * d, cam.pos.y + fw.y * d, cam.pos.z + fw.z * d];
};
/** the stage, plus the thumbnail-mode cast when inputProps.thumb is set */
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out = stage0(id, f, cam);
  if (!THUMB) return out;
  if (THUMB.hide) out.places = out.places.filter((p) => !/^[FSY]\|/.test(p.key));
  const WHO: Record<string, Who> = { spencer: W(1, SPENCER, "spencer"), coll: W(2, COLL, "coll"), cook: W(5, COOK, "cook"), kid: W(6, KIDK, "kid") };
  for (const qq of THUMB.people ?? []) {
    const pl = person(cam, WHO[qq.who] ?? WHO.spencer, qq.x, qq.y ?? 0, qq.z, false, false, { mode: "stand", expr: qq.expr ?? "shock", headTilt: qq.headTilt ?? 0 } as FrontOpts, {}, qq.scale ?? 1);
    out.places.push(pl); if (!qq.y) blob(out, qq.x, 0, qq.z, qq.scale ?? 1);
  }
  return out;
};
export const INKC = INK;
void camFocus; void kettle; void apple; void balance; void gear; void miniOrb; void arrowOutline; void signalArc; void noSignal; void check; void moneyBag; void coin; void spoon; void cup; void recipe; void bubbleCard; void pathScreen; void swirl; void hourglass; void curlArrow; void bandGlow; void burst; void gulls; void wakeFx; void wind; void thought; void dashFx; void ringFx; void worm; void ghostStack; void glow; void stream; void flashFx; void townsfolk; void bubble; void ray; void arrow2D; void dust; void kelp;
