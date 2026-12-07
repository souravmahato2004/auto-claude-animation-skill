// Mars cast as lit flat cards in the 3D world (same card / pool system as the bridge template): sailors, the admiral,
// the king, the crowd, a kid with a book stack, divers, museum visitors, plus effect cards (splashes, smoke, wind,
// thought bubble, question mark, arrows, dotted route, shipworm). stage(id, f, cam) is a pure function of shot + frame.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts, INK, townsfolk } from "./toon";
import { YAK_W, YAK_H, YAK_SOLE, bubble, ray, arrow2D, puff, dust, kelp, sparkle } from "./creatures";
import { FPS, SHOTS, smooth, EV, LAB, CH, MIC, PIT, V3, THUMB, peelAt } from "./story";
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

// ---------------- sticky-note drawings ----------------
const NOTE_COLS = ["#ffe066", "#ffe066", "#ffe066", "#ff9ec4", "#9fe0ff", "#b6f09c"];
const note = (p: Pen, col: string, lines = true) => { // 128 x 128
  p.poly([[12, 12], [116, 12], [116, 96], [96, 116], [12, 116]], col, 6); p.poly([[96, 116], [116, 96], [96, 96]], "rgba(0,0,0,0.18)", 4);
  if (lines) for (let k = 0; k < 3; k++) p.stroke([[28, 40 + k * 22], [28 + 50 + ((k * 23) % 30), 40 + k * 22]], 5, "rgba(60,60,90,0.55)");
};
const sheet = (p: Pen) => { p.poly([[10, 10], [246, 10], [246, 330], [10, 330]], "#ffffff", 6); for (let k = 0; k < 7; k++) p.stroke([[34, 50 + k * 38], [222, 50 + k * 38]], 4, "rgba(80,120,200,0.45)"); }; // 256 x 340
const flexArm = (p: Pen) => { // 256 x 256 a strong arm
  p.poly([[40, 200], [100, 150], [120, 90], [150, 60], [190, 70], [200, 110], [170, 130], [150, 120], [140, 170], [110, 220], [50, 230]], "#f0c09a", 8);
  p.arc(150, 120, 34, 26, 180, 360, 6, "#c98a64");
};
const calendar = (p: Pen, page: number) => { // 256 x 288
  p.poly([[16, 30], [240, 30], [240, 272], [16, 272]], "#ffffff", 8); p.poly([[16, 30], [240, 30], [240, 86], [16, 86]], "#e2453c", 6);
  for (const x of [70, 186]) p.stroke([[x, 14], [x, 46]], 10, INK);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) p.dot(48 + k * 40, 120 + r * 40, 8, (r * 5 + k + page) % 7 === 0 ? "#e2453c" : "#9aa0aa");
};
const book = (p: Pen) => { // 512 x 320 an open hymn book
  p.poly([[20, 40], [256, 70], [492, 40], [492, 290], [256, 310], [20, 290]], "#5c2a20", 8);
  p.poly([[36, 52], [252, 80], [252, 296], [36, 276]], "#fbf6e8", 5); p.poly([[260, 80], [476, 52], [476, 276], [260, 296]], "#fbf6e8", 5);
  for (let k = 0; k < 6; k++) { p.stroke([[60, 100 + k * 30], [230, 116 + k * 30]], 4, "rgba(60,50,40,0.45)"); p.stroke([[282, 116 + k * 30], [452, 100 + k * 30]], 4, "rgba(60,50,40,0.45)"); }
  for (let k = 0; k < 4; k++) p.dot(310 + k * 38, 230 - 12 * Math.sin(k), 7, "rgba(60,50,40,0.7)");
};
const slip = (p: Pen) => { p.poly([[40, 8], [88, 8], [88, 120], [40, 120]], "#ffffff", 5); }; // 128 x 128 bookmark slip
const glueBottle = (p: Pen) => { // 128 x 256
  p.poly([[34, 90], [94, 90], [100, 240], [28, 240]], "#f4f1ea", 7); p.poly([[52, 50], [76, 50], [80, 92], [48, 92]], "#e2453c", 6); p.poly([[60, 12], [68, 12], [72, 52], [56, 52]], "#e2453c", 5);
  p.poly([[40, 140], [88, 140], [90, 190], [38, 190]], "#3f8fd0", 0);
};
const glueDab = (p: Pen) => { p.poly(circ(64, 70, 40, 26, 20), "rgba(240,240,255,0.9)", 5); p.ell(52, 62, 10, 5, "#ffffff", 0); };
const gbub = (p: Pen) => { p.poly(circ(64, 64, 54, 54, 28), "rgba(180,225,255,0.65)", 7); p.ell(46, 44, 14, 9, "rgba(255,255,255,0.9)", 0); }; // 128 x 128
const longSheet = (p: Pen, col: string) => { p.poly([[6, 14], [506, 14], [506, 50], [6, 50]], col, 6); }; // 512 x 64
const downArrow = (p: Pen) => { p.poly([[90, 20], [166, 20], [166, 140], [220, 140], [128, 240], [36, 140], [90, 140]], "#e2453c", 9); };
const heart = (p: Pen) => { const pts: P2[] = []; for (let i = 0; i < 40; i++) { const t = (i / 40) * 6.283; pts.push([128 + 90 * Math.pow(Math.sin(t), 3), 120 - (72 * Math.cos(t) - 28 * Math.cos(2 * t) - 12 * Math.cos(3 * t) - 5 * Math.cos(4 * t))]); } p.poly(pts, "#e2453c", 9); };
const pad = (p: Pen) => { for (let k = 3; k >= 0; k--) p.poly([[20 + k * 4, 30 - k * 4], [108 + k * 4, 30 - k * 4], [108 + k * 4, 110 - k * 4], [20 + k * 4, 110 - k * 4]], k ? "#f2d24a" : "#ffe066", 5); }; // 128 x 128

// ---------------- the cast ----------------
const SILVER: Outfit = { jacket: "#f4f4f4", pants: "#3b3f52", boots: "#2b2b2b", hat: "hair", hair: "#5a3b2a", skin: "#f0c09a", buttons: "#c9ced8" };
const FRY: Outfit = { jacket: "#7a2e3a", pants: "#2a2a3a", boots: "#2b2b2b", hat: "hair", hair: "#3b2b1e", skin: "#e9b48a" };
const CO1: Outfit = { jacket: "#3f8fd0", pants: "#2a2a3a", boots: "#2b2b2b", hat: "hair", hair: "#2b1d16", skin: "#c99067", moustache: "#2b1d16" };
const CO2: Outfit = { jacket: "#59b04a", pants: "#3b3f52", boots: "#2b2b2b", hat: "hair", hair: "#d9a23a", skin: "#f5c9a0" };
const KID: Outfit = { jacket: "#f2c230", pants: "#3f5a7a", boots: "#5a3b2a", hat: "cap", cap: "#e2453c", skin: "#e9b48a", build: "kid" };
const CHOIR: Outfit = { jacket: "#7a2e3a", pants: "#2a2a3a", boots: "#2b2b2b", hat: "hair", hair: "#8a6a4a", skin: "#f0c09a" };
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
const L = (x: number, y: number, z: number): V3 => [LAB[0] + x, LAB[1] + y, LAB[2] + z];
const C = (x: number, y: number, z: number): V3 => [CH[0] + x, CH[1] + y, CH[2] + z];
const Mi = (x: number, y: number, z: number): V3 => [MIC[0] + x, MIC[1] + y, MIC[2] + z];
const Pi = (x: number, y: number, z: number): V3 => [PIT[0] + x, PIT[1] + y, PIT[2] + z];
const guy = (out: Stage, cam: CamInfo, t: number, who: Who, at3: V3, expr: string, extra: Partial<FrontOpts> = {}, swaps: number[] = [], shadow = true) => {
  out.places.push(person(cam, who, at3[0], at3[1], at3[2], false, false, { mode: "stand", expr: expr as never, headTilt: 3 * Math.sin(t * 1.2 + who.i), blink: lidAt(t, who.i, swaps), ...extra })); if (shadow) blob(out, at3[0], at3[1], at3[2]);
};
const SIL = W(1, SILVER, "silver"), ART = W(2, FRY, "fry"), C1 = W(3, CO1, "co1"), C2 = W(4, CO2, "co2"), KD = W(6, KID, "kid"), CR1 = W(7, CHOIR, "choir1"), CR2 = W(8, { ...CHOIR, hair: "#2b1d16", skin: "#c99067" }, "choir2");
/** the note wall: up to 48 notes on the back wall (x -2.6..-0.2, y 1.25..2.85), popping one by one from t0 every dt */
const wallNotes = (out: Stage, t: number, t0: number, dt: number, n = 48) => {
  for (let i = 0; i < n; i++) { const k = pop(t, t0 + dt * (((i * 29) % 48))); if (k <= 0.02) continue; const cx = i % 8, cy = Math.floor(i / 8);
    const [x, y, z] = L(-2.6 + cx * 0.34 + 0.05 * (hh(i, 3) - 0.5), 1.25 + cy * 0.32 + 0.05 * (hh(i, 4) - 0.5), -4.86 + 0.002 * i); const col = NOTE_COLS[i % NOTE_COLS.length];
    fxCard(out, `note|${col}`, 128, 128, (p) => note(p, col), x, y, z, 0.27 * k, 0.27 * k, { up: true, yaw: 0, rot: 0.12 * (hh(i, 5) - 0.5) }); }
};

/** what is on screen in shot id at frame f */
const stage0 = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS, out: Stage = { places: [], fx: [] }, place = SHOTS[id - 1].place;
  if (place === "lab") {
    if (id === 1) { // one paper won't stay on the wall
      const k = smooth(life(t, EV.hold - 0.1, 0.9)), [x, y, z] = L(-1.4, 1.85 - 1.3 * k * k, -4.86 + 0.25 * k);
      fxCard(out, "sheetW", 256, 340, sheet, x + 0.15 * k, y, z, 0.42, 0.56, { up: true, yaw: 0, rot: 0.9 * k });
      const kq = pop(t, EV.anything); if (kq > 0.02) fxCard(out, "xmark", 256, 256, xmark, ...L(-1.0, 2.3, -4.8), 0.3 * kq, 0.3 * kq);
    }
    if (id === 2) wallNotes(out, t, EV.became, 0.04);
    if (id === 3) {
      guy(out, cam, t, SIL, L(0.55, 0, -1.4), at(t, EV.strong) ? "grin" : at(t, EV.silver) ? "smile" : "neutral", { wave: at(t, EV.strong) && t < EV.strong + 0.8 ? 1 : undefined }, [EV.silver]);
      const ks = pop(t, EV.strong); if (ks > 0.02) fxCard(out, "flex", 256, 256, flexArm, ...L(1.3, 2.4, -1.4), 0.6 * ks, 0.6 * ks);
      for (let j = 0; j < 4; j++) { const ph = (t * 0.7 + j / 4) % 1, [x, y, z] = L(0.2 + 0.04 * Math.sin(j * 3), 1.38 + ph * 0.4, -2.55); fxCard(out, "bub", 128, 128, gbub, x, y, z, 0.05 * (1 - ph * 0.5), 0.05 * (1 - ph * 0.5)); }
    }
    if (id === 4) {
      const pk = peelAt(t), ang = 0.9 * pk, [x, y, z] = L(-0.5, 1.75 - 0.12 * pk, -4.85 + 0.12 * pk);
      fxCard(out, "sheetW", 256, 340, sheet, x + 0.08 * pk, y, z, 0.42, 0.56, { up: true, yaw: 0, rot: -ang });
      guy(out, cam, t, SIL, L(0.55, 0, -1.4), at(t, EV.again2) ? "dazed" : at(t, EV.peels) ? "nervous" : at(t, EV.sticks) ? "smile" : "neutral", { headTilt: at(t, EV.again) ? -8 : 3 * Math.sin(t * 1.2) }, [EV.sticks, EV.peels, EV.again]);
      const kq = pop(t, EV.again2); if (kq > 0.02) fxCard(out, "qm", 256, 384, qmark, ...L(0.85, 2.45, -1.4), 0.28 * kq, 0.42 * kq);
    }
    if (id === 5) {
      guy(out, cam, t, SIL, L(0.55, 0, -1.4), "nervous");
      guy(out, cam, t, C1, L(-0.7, 0, -1.0), at(t, EV.nobody) ? "nervous" : "neutral", { wave: at(t, EV.use) ? 0.6 * Math.sin(t * 5) : undefined }, [EV.nobody]);
      guy(out, cam, t, C2, L(1.8, 0, -1.1), at(t, EV.nobody) ? "dazed" : "neutral", {}, [EV.nobody]);
      for (const [j, xx] of [[0, -0.7], [1, 1.8]] as const) { const k = pop(t, EV.nobody + 0.2 * j); if (k > 0.02) fxCard(out, "qm", 256, 384, qmark, ...L(xx, 2.4, -1.0), 0.22 * k, 0.33 * k); }
      const pg = t < EV.five ? 0 : Math.floor((t - EV.five) / 0.12);
      fxCard(out, `cal|${pg % 7}`, 256, 288, (p) => calendar(p, pg % 7), ...L(-0.05, 2.5, -4.85), 0.6, 0.68, { up: true, yaw: 0 });
      if (t > EV.five) for (let j = 0; j < 6; j++) { const te = EV.five + 0.12 * j * 1.6, k = life(t, te, 0.9); if (k > 0 && k < 1) fxCard(out, "calPage", 256, 288, (p) => calendar(p, j), ...L(-0.05 + 0.6 * k, 2.5 + 0.3 * Math.sin(k * 3), -4.7 + 0.6 * k), 0.6 * (1 - 0.4 * k), 0.68 * (1 - 0.4 * k), { rot: 2 * k }); }
    }
    if (id === 8) {
      guy(out, cam, t, SIL, L(0.0, 0, -1.4), at(t, EV.well) ? "grin" : "nervous", {}, [EV.well]); guy(out, cam, t, ART, L(1.3, 0, -1.3), at(t, EV.well) ? "smile" : "nervous", {}, [EV.well]);
      const kq = pop(t, EV.why); if (kq > 0.02) fxCard(out, "qm", 256, 384, qmark, ...L(0.65, 2.8, -1.3), 0.4 * kq, 0.6 * kq);
      const kg = pop(t, EV.fails); if (kg > 0.02) { fxCard(out, "glueB", 128, 256, glueBottle, ...L(-1.3, 1.9, -1.2), 0.3 * kg, 0.6 * kg); if (!at(t, EV.well)) fxCard(out, "xmark", 256, 256, xmark, ...L(-1.3, 1.9, -1.15), 0.4 * kg, 0.4 * kg); }
      const kc = pop(t, EV.well); if (kc > 0.02) fxCard(out, "check", 256, 256, check, ...L(-1.3, 1.9, -1.15), 0.45 * kc, 0.45 * kc);
    }
    if (id === 11) {
      guy(out, cam, t, SIL, L(-0.5, 0, -1.6), at(t, EV.hooked) ? "laugh" : at(t, EV.gave) ? "smile" : at(t, EV.flopped) ? "nervous" : "neutral", {}, [EV.flopped, EV.gave]);
      guy(out, cam, t, ART, L(0.5, 0, -1.6), at(t, EV.hooked) ? "grin" : at(t, EV.flopped) ? "dazed" : "neutral", { wave: at(t, EV.free) && t < EV.people ? Math.sin(t * 7) : undefined }, [EV.flopped, EV.free]);
      const kd = pop(t, EV.flopped) * (1 - smooth(life(t, EV.gave - 0.3, 0.3))); if (kd > 0.02) fxCard(out, "down", 256, 256, downArrow, ...L(0, 2.6, -1.6), 0.5 * kd, 0.5 * kd);
      const people: V3[] = [L(-0.3, 0, 0.6), L(1.3, 0, 0.3), L(2.3, 0, -0.4)];
      if (t > EV.gave - 0.3) people.forEach((pp, j) => { const who = [C1, C2, W(9, { ...CO1, jacket: "#ff8a2a", hair: "#2b1d16", moustache: undefined }, "co3")][j];
        guy(out, cam, t, who, pp, at(t, EV.hooked) ? "laugh" : at(t, EV.pads + 0.3 * j) ? "grin" : "smile", {}, [EV.pads + 0.3 * j]);
        const te = EV.free + 0.25 * j, k = life(t, te, 0.6); const from = L(0.5, 1.3, -1.5), to: V3 = [pp[0], 1.2, pp[2] + 0.1];
        if (k > 0) { const u = Math.min(1, k); fxCard(out, "pad", 128, 128, pad, from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + 0.6 * Math.sin(u * Math.PI), from[2] + (to[2] - from[2]) * u, 0.2, 0.2, { rot: u < 1 ? u * 6 : 0 }); }
        const kh = pop(t, EV.hooked + 0.1 * j); if (kh > 0.02) fxCard(out, "heart", 256, 256, heart, pp[0], 2.25 + 0.05 * Math.sin(t * 4 + j), pp[2], 0.3 * kh, 0.3 * kh); });
    }
    if (id === 12) {
      wallNotes(out, t, 3150 / FPS - 3, 0.0, 30); wallNotes(out, t, EV.failed, 0.03, 48);
      guy(out, cam, t, SIL, L(-1.6, 0, -2.0), at(t, EV.post) ? "laugh" : "smile", { wave: at(t, EV.note) ? Math.sin(t * 8) : undefined }, [EV.post]);
      guy(out, cam, t, ART, L(-0.4, 0, -2.0), at(t, EV.post) ? "grin" : "smile", {}, [EV.post]);
      if (at(t, EV.post)) for (let j = 0; j < 5; j++) { const k = pop(t, EV.post + 0.08 * j); fxCard(out, "spark", 128, 128, sparkle, ...L(-2.4 + 0.5 * j, 3.1 + 0.1 * Math.sin(j * 2 + t * 3), -4.6), 0.2 * k, 0.2 * k); }
    }
    return out;
  }
  if (place === "church") {
    if (id === 6) {
      const fall = at(t, EV.falling);
      guy(out, cam, t, ART, C(0, 0, 0.5), fall ? "shock" : at(t, EV.problem) ? "nervous" : "whistle", { headTilt: 3 * Math.sin(t * 1.4) }, [EV.problem, EV.falling]);
      guy(out, cam, t, CR1, C(-1.3, 0.35, -2.2), "whistle", {}, [], true); guy(out, cam, t, CR2, C(1.3, 0.35, -2.2), "whistle", {}, [], true);
      const [bx, by, bz] = C(0.0, 1.0, 0.75); fxCard(out, "book", 512, 320, book, bx, by, bz, 0.5, 0.31, { rot: 0.05 * Math.sin(t * 2) });
      for (let j = 0; j < 3; j++) { const te = EV.falling + 0.18 * j, k = life(t, te, 1.0); const yb = k <= 0 ? by + 0.12 : Math.max(0.02, by + 0.12 - 1.0 * k * k * 1.2);
        if (k <= 0) fxCard(out, "slip", 128, 128, slip, bx - 0.12 + 0.12 * j, yb, bz + 0.01, 0.12, 0.12);
        else fxCard(out, "slip", 128, 128, slip, bx - 0.12 + 0.12 * j + 0.15 * Math.sin(k * 6 + j), yb, bz + 0.05 + 0.2 * k, 0.12, 0.12, { rot: 1.5 * Math.sin(k * 5 + j) }); }
      for (let j = 0; j < 3; j++) { const ph = (t * 0.5 + j / 3) % 1; fxCard(out, "noteM", 128, 128, (p) => { p.dot(50, 90, 18, INK); p.stroke([[66, 90], [66, 20], [100, 34]], 9, INK); }, ...C(-0.4 + 0.4 * j, 1.9 + ph * 0.6, 0.3), 0.15, 0.15, { rot: 0.3 * Math.sin(t * 3 + j) }); }
    }
    if (id === 7) {
      guy(out, cam, t, ART, C(0.45, 0, -1.2), at(t, EV.clean) ? "grin" : at(t, EV.stays) ? "smile" : "neutral", {}, [EV.stays, EV.clean]);
      const [bx, by, bz] = C(-0.02, 1.15, 0.0); fxCard(out, "book", 512, 320, book, bx, by, bz, 0.62, 0.39);
      // glue bottle dabs, then a scrap is pressed on, stays, then peels off clean
      const kb = smooth(life(t, EV.dabs - 0.4, 0.3)) * (1 - smooth(life(t, EV.dabs + 0.5, 0.3)));
      if (kb > 0.02) fxCard(out, "glueB", 128, 256, glueBottle, bx + 0.14, by + 0.18 - 0.06 * Math.max(0, Math.sin(life(t, EV.dabs - 0.1, 0.3) * Math.PI)), bz + 0.06, 0.12 * kb, 0.24 * kb, { rot: 0.5 });
      const kd = pop(t, EV.dabs); if (kd > 0.02 && t < EV.scrap + 0.3) fxCard(out, "dab", 128, 128, glueDab, bx + 0.14, by + 0.05, bz + 0.02, 0.06 * kd, 0.06 * kd);
      if (t > EV.scrap - 0.3) { const kin = smooth(life(t, EV.scrap - 0.3, 0.5)), pk = smooth(life(t, EV.peels2, 0.35)), shake = at(t, EV.stays) && t < EV.peels2 ? 0.01 * Math.sin(t * 40) : 0;
        fxCard(out, "noteS", 128, 128, (p) => note(p, "#ffe066", false), bx + 0.14 + shake, by + 0.05 + 0.25 * (1 - kin) + 0.12 * pk, bz + 0.03 + 0.08 * pk, 0.12, 0.12, { rot: -0.5 * pk }); }
      const kc = pop(t, EV.clean); if (kc > 0.02) for (let j = 0; j < 3; j++) fxCard(out, "spark", 128, 128, sparkle, bx + 0.06 + 0.08 * j, by + 0.12 + 0.06 * Math.sin(j * 2), bz + 0.05, 0.07 * kc, 0.07 * kc);
    }
    return out;
  }
  if (place === "micro") {
    // cross-section: page (bottom), bubbles of glue on it; the top sheet comes down onto the bubble tops, then lifts off
    fxCard(out, "pageB", 512, 64, (p) => longSheet(p, "#ffe066"), ...Mi(0, -1.8, 0), 6.2, 0.78);
    for (let i = 0; i < 9; i++) { const r = 0.32 + 0.12 * hh(i, 7), k = pop(t, EV.tiny + 0.05 * i); if (k <= 0.02) continue; fxCard(out, "bubble", 128, 128, gbub, ...Mi(-2.6 + i * 0.65, -1.45 + r * k, 0.1), 2 * r * k, 2 * r * k); }
    const down = smooth(life(t, EV.only - 0.3, 0.5)) * (1 - smooth(life(t, EV.page + 0.1, 0.5)));
    fxCard(out, "pageT", 512, 64, (p) => longSheet(p, "#ffffff"), ...Mi(0, 2.2 - 1.82 * down, 0.2), 6.2, 0.78);
    const kt = pop(t, EV.touch) * (1 - smooth(life(t, EV.page + 0.1, 0.3))); if (kt > 0.02) for (let i = 0; i < 9; i++) fxCard(out, "spark", 128, 128, sparkle, ...Mi(-2.6 + i * 0.65, 0.0, 0.3), 0.35 * kt, 0.35 * kt);
    return out;
  }
  if (place === "pit") {
    const climb = smooth(life(t, EV.climb, 0.5)), [kx, , kz] = Pi(0.2 + 0.3 * climb, 0, 0.0 + 2.05 * climb);
    out.places.push(person(cam, KD, kx, 0.05 + 0.67 * climb, kz, false, false, { mode: "stand", expr: (at(t, EV.out) ? "laugh" : at(t, EV.top) ? "grin" : "smile") as never, wave: at(t, EV.out) ? Math.sin(t * 8) : undefined, headTilt: 3 * Math.sin(t * 1.5), blink: lidAt(t, 6, [EV.top]) }));
    if (at(t, EV.top) && t < EV.climb) for (let j = 0; j < 5; j++) { const k = pop(t, EV.top + 0.06 * j); fxCard(out, "spark", 128, 128, sparkle, kx - 0.4 + 0.2 * j, 0.75 + 0.05 * Math.sin(j), kz + 0.3, 0.12 * k, 0.12 * k); }
    return out;
  }
  return out;
};
/** the stage, plus the thumbnail-mode cast when inputProps.thumb is set */
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out = stage0(id, f, cam);
  if (!THUMB) return out;
  if (THUMB.hide) out.places = out.places.filter((p) => !/^[FSY]\|/.test(p.key));
  const WHO: Record<string, Who> = { silver: SIL, fry: ART };
  for (const qq of THUMB.people ?? []) {
    const pl = person(cam, WHO[qq.who] ?? SIL, qq.x, qq.y ?? 0, qq.z, false, false, { mode: "stand", expr: qq.expr ?? "shock", headTilt: qq.headTilt ?? 0 } as FrontOpts, {}, qq.scale ?? 1);
    out.places.push(pl); if (!qq.y) blob(out, qq.x, 0, qq.z, qq.scale ?? 1);
  }
  return out;
};
export const INKC = INK;
void kettle; void apple; void balance; void gear; void miniOrb; void arrowOutline; void signalArc; void noSignal; void moneyBag; void coin; void spoon; void cup; void recipe; void bubbleCard; void pathScreen; void swirl; void hourglass; void curlArrow; void bandGlow; void burst; void gulls; void wakeFx; void wind; void thought; void dashFx; void ringFx; void worm; void ghostStack; void glow; void stream; void flashFx; void townsfolk; void bubble; void ray; void arrow2D; void dust; void kelp; void fireCard; void vBar; void softGlow; void puff;
