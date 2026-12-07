// Mars cast as lit flat cards in the 3D world (same card / pool system as the bridge template): sailors, the admiral,
// the king, the crowd, a kid with a book stack, divers, museum visitors, plus effect cards (splashes, smoke, wind,
// thought bubble, question mark, arrows, dotted route, shipworm). stage(id, f, cam) is a pure function of shot + frame.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts, INK, townsfolk } from "./toon";
import { YAK_W, YAK_H, YAK_SOLE, bubble, ray, arrow2D, puff, dust, kelp, sparkle } from "./creatures";
import { FPS, SHOTS, smooth, EV, FARM, KIT, V3, THUMB, truckAt, marbleAt } from "./story";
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

// ---------------- emu war drawings ----------------
/** an emu, side view facing right (dir 1) or left (-1). 256 x 384, feet at y 380. mode run|stand|peck, ph 0..1 stride phase */
const emuCard = (p: Pen, dir: number, mode: string, ph: number, look = false) => {
  const X = (x: number) => (dir > 0 ? x : 256 - x), Q = (pts: P2[]) => pts.map(([x, y]) => [X(x), y] as P2);
  const run = mode === "run", peck = mode === "peck", a = ph * 6.283;
  const bob = run ? 8 * Math.abs(Math.sin(a)) : 0, by = 190 - bob;
  // legs (behind body): thigh -> knee (bends back) -> foot
  const leg = (off: number, shade: string) => {
    const s = run ? Math.sin(a + off) : off ? 0.15 : -0.1, hip: P2 = [120, by + 40];
    const knee: P2 = [hip[0] + 34 * s - 6, hip[1] + 62], foot: P2 = [hip[0] + 70 * s, run ? 372 - Math.max(0, 26 * Math.sin(a + off + 1.2)) : 374];
    p.stroke(Q([hip, knee, foot]), 15, INK); p.stroke(Q([hip, knee, foot]), 9, shade);
    p.stroke(Q([foot, [foot[0] + 20, foot[1] + 2]]), 7, INK); p.stroke(Q([foot, [foot[0] - 10, foot[1] + 2]]), 6, INK);
  };
  leg(Math.PI, "#7a6c58"); leg(0, "#968670");
  // shaggy body
  const bodyPts: P2[] = []; for (let i = 0; i < 44; i++) { const t = (i / 44) * 6.283, rr = 1 + 0.07 * Math.sin(i * 3.7) * (Math.sin(t) > 0 ? 1.6 : 0.6); bodyPts.push([120 + Math.cos(t) * 88 * rr, by + Math.sin(t) * 58 * rr + (Math.cos(t) < -0.5 ? 10 : 0)]); }
  p.poly(Q(bodyPts), "#5e4a36", 9);
  for (let k = 0; k < 9; k++) p.stroke(Q([[60 + k * 15, by - 30 + (k % 3) * 18], [52 + k * 15, by - 6 + (k % 3) * 18]]), 4, "#3e3022");
  // neck + head
  const nb: P2 = [182, by - 24], hd: P2 = peck ? [232, 312] : [204 + (run ? 10 : 0), 58 + (run ? 18 : 0) - bob];
  const mid: P2 = peck ? [222, 230] : [hd[0] - 4, (nb[1] + hd[1]) / 2];
  p.stroke(Q([nb, mid, hd]), 30, INK); p.stroke(Q([nb, mid, hd]), 20, "#7d8fa8");
  p.poly(Q(circ(hd[0], hd[1], 20, 18, 20)), "#6a7c96", 7);
  const bk = peck ? [[hd[0] + 6, hd[1] + 12], [hd[0] + 14, hd[1] + 36], [hd[0] - 6, hd[1] + 16]] : [[hd[0] + 14, hd[1] - 4], [hd[0] + 44, hd[1] + 4], [hd[0] + 14, hd[1] + 10]];
  p.poly(Q(bk as P2[]), "#3a3a3a", 5);
  const ex = look ? hd[0] : hd[0] + 4, ey = hd[1] - 4;
  p.dot(X(ex), ey, 9, "#ffffff"); p.dot(X(ex + (look ? 0 : 3)), ey, 5, "#e2302c"); p.dot(X(ex + (look ? 0 : 3)), ey, 2.5, INK);
};
const ausMap = (p: Pen) => { // 384 x 320: Australia, west marked
  const pts: P2[] = [[40, 150], [70, 100], [120, 70], [170, 80], [200, 40], [230, 70], [260, 40], [300, 100], [340, 150], [350, 210], [320, 260], [270, 280], [230, 255], [190, 270], [160, 240], [110, 250], [60, 230], [40, 190]];
  p.poly(pts, "#e8a14a", 10); p.poly([[300, 285], [320, 285], [318, 305], [302, 305]], "#e8a14a", 6);
  p.dot(95, 200, 22, INK); p.dot(95, 200, 15, "#e2302c");
};
const bulletBox = (p: Pen) => { // 256 x 192: a wooden ammo crate
  p.poly([[20, 60], [236, 60], [236, 180], [20, 180]], "#9a7046", 9); p.stroke([[20, 60], [236, 180]], 8, "#6b4a2e"); p.stroke([[236, 60], [20, 180]], 8, "#6b4a2e");
  p.poly([[20, 36], [236, 36], [236, 60], [20, 60]], "#b4864f", 8);
};
const speedo = (p: Pen, k: number) => { // 256 x 256 speedometer, needle swings with k
  p.poly(circ(128, 140, 108, 108), "#ffffff", 10); p.arc(128, 140, 84, 84, 150, 390, 14, "#59d06a"); p.arc(128, 140, 84, 84, 330, 390, 14, "#e2453c");
  const a = (150 + 230 * k) * Math.PI / 180; p.stroke([[128, 140], [128 + Math.cos(a) * 80, 140 + Math.sin(a) * 80]], 10, INK); p.dot(128, 140, 14, INK);
};
const tankCard = (p: Pen) => { // 512 x 320 a cartoon tank
  p.poly([[40, 200], [470, 200], [440, 290], [70, 290]], "#3f4a2e", 9);
  for (let k = 0; k < 6; k++) p.dot(110 + k * 60, 250, 22, "#26262a");
  p.poly([[100, 120], [380, 120], [420, 200], [80, 200]], "#6b7440", 9); p.poly([[180, 60], [320, 60], [340, 120], [170, 120]], "#6b7440", 9);
  p.stroke([[330, 90], [490, 80]], 22, INK); p.stroke([[330, 90], [490, 80]], 14, "#545c32");
};
const shield = (p: Pen) => { p.poly([[128, 20], [230, 60], [210, 170], [128, 236], [46, 170], [26, 60]], "#c9ced8", 10); p.poly([[128, 50], [196, 78], [182, 158], [128, 204]], "#e8ecf2", 0); };
const handGrab = (p: Pen, close: number) => { // 256 x 256 hand from above, fingers curl with close
  p.poly(circ(128, 150, 62, 70, 24), "#e9b48a", 8);
  for (let k = 0; k < 4; k++) { const x = 80 + k * 32, len = 70 * (1 - 0.6 * close); p.stroke([[x, 110], [x + 2, 110 - len]], 30, INK); p.stroke([[x, 110], [x + 2, 110 - len]], 20, "#e9b48a"); }
  p.stroke([[70, 160], [30, 130 + 30 * close]], 30, INK); p.stroke([[70, 160], [30, 130 + 30 * close]], 20, "#e9b48a");
};
const wheatTuft = (p: Pen) => { for (let k = 0; k < 7; k++) { const x = 40 + k * 28; p.stroke([[x, 250], [x + 8 * Math.sin(k), 60 + 14 * (k % 3)]], 7, "#c79a32"); p.poly(circ(x + 8 * Math.sin(k), 56 + 14 * (k % 3), 9, 22, 12), "#f2c64a", 4); } };
const speedLines = (p: Pen) => { for (let k = 0; k < 5; k++) p.stroke([[20 + 14 * (k % 2), 40 + k * 44], [236 - 30 * (k % 3), 40 + k * 44]], 9, "rgba(255,255,255,0.9)"); };

// ---------------- the cast ----------------
const SOLDIER: Outfit = { jacket: "#8a7f4a", pants: "#6e6438", boots: "#3b2b1e", hat: "cap", cap: "#7a6e3c", skin: "#f0c09a", belt: "#5a4a2a" };
const SOLDIER2: Outfit = { ...SOLDIER, skin: "#e2a982", cap: "#6e6438" };
const MAJOR: Outfit = { jacket: "#7a6e3c", pants: "#5c5430", boots: "#2b1e14", hat: "cap", cap: "#5c5430", skin: "#f0c09a", moustache: "#d9d0c0", belt: "#3b2b1e", buttons: "#d9b44a", build: "stout" };
const FARMER: Outfit = { jacket: "#c94a3a", pants: "#3f5a7a", boots: "#5a3b2a", hat: "cap", cap: "#a87a44", skin: "#e9b48a", moustache: "#6b4a2e" };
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
const F = (x: number, y: number, z: number): V3 => [FARM[0] + x, FARM[1] + y, FARM[2] + z];
const K = (x: number, y: number, z: number): V3 => [KIT[0] + x, KIT[1] + y, KIT[2] + z];
/** one emu card at farm-local x, z; dir +1 = heading +x on screen-ish; mode run|stand|peck */
const emu = (out: Stage, cam: CamInfo, x: number, z: number, dir: number, mode: string, ph: number, sc = 1, look = false, y = 0) => {
  const [px, , pz] = F(x, 0, z);
  // flip so the emu faces its travel direction as seen from the camera
  const right = cam.right, sdir = dir * Math.sign(right.x || 1);
  const qp = mode === "run" ? q(ph % 1, 8) : mode === "peck" ? 0 : 0;
  fxCard(out, `emu|${sdir > 0 ? 1 : -1}|${mode}|${qp}|${look ? 1 : 0}`, 256, 384, (p) => emuCard(p, sdir > 0 ? 1 : -1, mode, qp, look), px, y + 0.85 * sc, pz, 1.13 * sc, 1.7 * sc, { up: true });
  if (y === 0) blob(out, px, 0, pz, 0.8 * sc);
};
/** a flock: n emus spread around (cx, cz), each with its own stride, pecking or running along dir */
const flock = (out: Stage, cam: CamInfo, t: number, n: number, cx: number, cz: number, rx: number, rz: number, mode: string, vx: number, vz: number, seed: number, t0 = 0) => {
  for (let i = 0; i < n; i++) {
    const ox = (hh(i, seed) - 0.5) * 2 * rx, oz = (hh(i, seed + 1) - 0.5) * 2 * rz, d = Math.max(0, t - t0);
    const peckNow = mode === "peck" && Math.sin(t * 2.2 + i * 1.7) > 0.2;
    emu(out, cam, cx + ox + vx * d, cz + oz + vz * d, vx !== 0 ? Math.sign(vx) : (hh(i, seed + 2) > 0.5 ? 1 : -1), mode === "run" ? "run" : peckNow ? "peck" : "stand", t * 2.6 + hh(i, seed + 3), 0.92 + 0.16 * hh(i, seed + 4));
  }
};
const soldier = (out: Stage, cam: CamInfo, t: number, i: number, x: number, z: number, expr: string, extra: Partial<FrontOpts> = {}, swaps: number[] = [], y = 0) => {
  const [px, , pz] = F(x, 0, z);
  out.places.push(person(cam, W(i, i % 2 ? SOLDIER : SOLDIER2, "sol" + (i % 2)), px, y, pz, false, false, { mode: "stand", expr: expr as never, headTilt: 3 * Math.sin(t * 1.2 + i), blink: lidAt(t, i, swaps), ...extra })); if (y === 0) blob(out, px, 0, pz);
};
const major = (out: Stage, cam: CamInfo, t: number, x: number, z: number, expr: string, extra: Partial<FrontOpts> = {}, swaps: number[] = []) => {
  const [px, , pz] = F(x, 0, z);
  out.places.push(person(cam, W(1, MAJOR, "major"), px, 0, pz, false, false, { mode: "stand", expr: expr as never, headTilt: 3 * Math.sin(t * 1.1), blink: lidAt(t, 1, swaps), ...extra })); blob(out, px, 0, pz);
};

/** what is on screen in shot id at frame f */
const stage0 = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS, out: Stage = { places: [], fx: [] }, place = SHOTS[id - 1].place;
  if (place === "kitchen") {
    const kh = smooth(life(t, EV.grab - 0.35, 0.35)), close = smooth(life(t, EV.grab, 0.15)), up = Math.max(0, t - EV.grab - 0.15) * 0.9;
    if (kh > 0.01) { const [mx, mz] = marbleAt(0, Math.min(t, EV.grab)), [x, y, z] = K(mx, 0.9 + 0.5 * (1 - kh) + Math.min(0.35, up), mz + 0.02);
      fxCard(out, `hand|${q(close, 6)}`, 256, 256, (p) => handGrab(p, q(close, 6)), x, y, z, 0.26, 0.26); }
    return out;
  }
  // ---- farm ----
  if (id === 1) {
    soldier(out, cam, t, 2, 0.25, 1.0, at(t, EV.birds) ? "stern" : "neutral"); soldier(out, cam, t, 3, 0.95, 1.6, at(t, EV.birds) ? "grin" : "neutral");
    const ke = pop(t, EV.birds); if (ke > 0.02) emu(out, cam, -1.3, -1.0, 1, "stand", 0, ke);
    if (t > EV.birds + 0.3) flock(out, cam, t, 7, -2, -9, 3, 2, "peck", 0, 0, 3);
  }
  if (id === 2) {
    const win = at(t, EV.win);
    soldier(out, cam, t, 2, 0.25, 1.0, win ? "dazed" : "nervous", {}, [EV.win]); soldier(out, cam, t, 3, 0.95, 1.6, win ? "shock" : "nervous", {}, [EV.win]);
    const ex = -2.4 + 1.5 * (t - 234 / FPS);
    emu(out, cam, ex, 2.6, 1, "run", t * 1.6, 1);
    flock(out, cam, t, 7, -2, -9, 3, 2, "peck", 0, 0, 5);
    const kq = pop(t, EV.win); if (kq > 0.02) { const [x, y, z] = F(0.6, 2.55, 1.3); fxCard(out, "qm", 256, 384, qmark, x, y, z, 0.35 * kq, 0.52 * kq); }
  }
  if (id === 3) {
    const km = pop(t, EV.australia) * (1 - smooth(life(t, EV.emus - 0.2, 0.4)));
    if (km > 0.02) { const [x, y, z] = F(-0.9, 3.4, -1); fxCard(out, "ausMap", 384, 320, ausMap, x, y, z, 2.6 * km, 2.17 * km); }
    // the stampede: emus run out of the far field towards the camera
    for (let i = 0; i < 46; i++) { const d0 = hh(i, 11), st = EV.storm - 0.6 + 0.5 * d0, d = Math.max(0, t - st);
      const x = -6.5 + 11 * hh(i, 12), z = -28 + 6 * hh(i, 13) + 9 * d * (0.8 + 0.4 * hh(i, 14)); if (t < st - 0.3) continue;
      emu(out, cam, x + 1.5 * d * (hh(i, 15) - 0.5), Math.min(z, -4.5 - 8 * hh(i, 16)), hh(i, 17) > 0.5 ? 1 : -1, z < -4.5 - 8 * hh(i, 16) ? "run" : "peck", t * 2.8 + d0, 1); }
  }
  if (id === 4) {
    // emus pecking up the wheat behind the fence; after "smash" some push through
    flock(out, cam, t, 8, 3.9, -6.5, 2.4, 1.5, "peck", 0, 0, 21);
    for (let j = 0; j < 4; j++) { const tj = EV.eat + 0.25 * j, [x, y, z] = F(1.2 + 1.3 * j, 0.32, -4.0 - 0.3 * j), k = 1 - smooth(life(t, tj + 0.4, 0.5)); if (k > 0.02) fxCard(out, "wheatT", 256, 256, wheatTuft, x, y * k + 0.32 * (1 - k) * 0.2, z, 0.7, 0.7 * Math.max(0.05, k), { up: true }); }
    for (let i = 0; i < 3; i++) { const st = EV.smash + 0.1 * i, d = Math.max(0, t - st); emu(out, cam, 2.5 + 1.6 * i + 0.4 * d, -3.8 + (t > st ? Math.min(4.5, 2.6 * d) : 0), 1, t > st && d < 1.8 ? "run" : "stand", t * 2.6 + i, 1); }
    puffAt(out, "dustF", t, EV.smash, ...F(4, 0.2, -2.6), 1.6, "205,180,130", 0.9, 0.4);
    const [fx0, , fz0] = F(5.3, 0, -0.3);
    out.places.push(person(cam, W(5, FARMER, "farmer"), fx0, 0, fz0, false, false, { mode: "stand", expr: (at(t, EV.help) ? "nervous" : at(t, EV.smash) ? "shock" : "stern") as never,
      wave: at(t, EV.farmers) ? Math.sin(t * 9) : undefined, headTilt: 3 * Math.sin(t * 1.3), blink: lidAt(t, 5, [EV.smash, EV.help]) })); blob(out, fx0, 0, fz0);
  }
  if (id === 5) {
    const arrived = t > EV.army + 0.5;
    major(out, cam, t, -0.6, 5.4, at(t, EV.meredith) ? "stern" : "neutral", { wave: at(t, EV.meredith) && t < EV.meredith + 1.0 ? 1 : undefined }, [EV.meredith]);
    if (arrived) { soldier(out, cam, t, 2, 1.0, 5.9, "grin"); soldier(out, cam, t, 3, -1.7, 5.0, "smile"); }
    const kb = pop(t, EV.bullets); if (kb > 0.02) for (let j = 0; j < 3; j++) { const [x, y, z] = F(-0.3 + 0.6 * j, 0.22, 6.6); fxCard(out, "crate", 256, 192, bulletBox, x, y + 0.03 * j, z, 0.7 * kb, 0.52 * kb, { up: true }); }
    flock(out, cam, t, 7, -1, -8, 3, 2, "peck", 0, 0, 31);
  }
  if (id === 6) {
    const aim = at(t, EV.aim);
    soldier(out, cam, t, 2, 1.8, 4.6, aim ? (at(t, EV.sprint) ? "shock" : "stern") : "neutral", {}, [EV.aim, EV.sprint]); soldier(out, cam, t, 3, 3.0, 4.9, aim ? (at(t, EV.sprint) ? "dazed" : "stern") : "neutral", {}, [EV.aim, EV.sprint]);
    major(out, cam, t, 3.9, 5.7, at(t, EV.sprint) ? "shock" : "stern", {}, [EV.sprint]);
    for (let i = 0; i < 14; i++) {
      const g = i % 4, a = [-2.6, -1.9, -1.2, -0.5][g] + 0.15 * hh(i, 41), ox = (hh(i, 42) - 0.5) * 1.6, oz = (hh(i, 43) - 0.5) * 1.6;
      const sp = Math.max(0, t - EV.split), run = Math.max(0, t - EV.sprint), dist = 0.9 * Math.min(sp, 0.7) + 9 * run;
      const x = -1.5 + ox + Math.cos(a) * dist, z = -5 + oz + Math.sin(a) * dist;
      emu(out, cam, x, z, Math.cos(a) >= 0 ? 1 : -1, sp > 0 ? "run" : (Math.sin(t * 2 + i) > 0.3 ? "peck" : "stand"), t * (run > 0 ? 4.2 : 2.4) + hh(i, 44), 1);
      if (run > 0 && run < 1.2 && i % 3 === 0) fxCard(out, "speedL", 256, 256, speedLines, ...F(x - Math.cos(a) * 1.0, 0.9, z - Math.sin(a) * 1.0), 1.1, 0.9, { rot: -a });
    }
    const ks = pop(t, EV.km); if (ks > 0.02) { const [x, y, z] = F(0.0, 3.5, 0.0); fxCard(out, `speedo|${q(Math.min(1, life(t, EV.fifty, 0.6)), 12)}`, 256, 256, (p) => speedo(p, q(Math.min(1, life(t, EV.fifty, 0.6)), 12) * 0.8), x, y, z, 1.3 * ks, 1.3 * ks); }
  }
  if (id === 7) {
    const tp = truckAt(7, t), [tx, , tz] = F(tp.x + 0.8, 0, tp.z);
    const sy = 1.0 + tp.dy;
    out.places.push(person(cam, W(2, SOLDIER, "sol1"), tx, sy, tz + 0.3, false, false, { mode: "stand", expr: (at(t, EV.nobody) ? "dazed" : at(t, EV.bumpy) ? "nervous" : "stern") as never, headTilt: at(t, EV.but) ? 8 * Math.sin(t * 9) : 0, blink: lidAt(t, 2, [EV.bumpy]) }, {}, 0.9, at(t, EV.but) ? 0.08 * Math.sin(t * 7) : 0));
    for (let i = 0; i < 6; i++) emu(out, cam, tp.x - 4.2 - 1.4 * i - 0.8 * hh(i, 51), -1.5 - 2.5 * hh(i, 52), -1, "run", t * 3.4 + hh(i, 53), 1);
    if (at(t, EV.bumpy)) puffAt(out, "dustT", t, EV.bumpy + 0.4 * Math.floor((t - EV.bumpy) / 0.4), ...F(tp.x + 2.5, 0.2, tp.z), 1.4, "205,180,130", 0.8, 0.3);
    const kx = pop(t, EV.aim2); if (kx > 0.02) fxCard(out, "xmark", 256, 256, xmark, tx, sy + 2.5, tz + 0.3, 0.5 * kx, 0.5 * kx);
  }
  if (id === 8) {
    flock(out, cam, t, 12, -5, -7, 6, 2.5, "peck", 0, 0, 61);
    const ks = pop(t, EV.stay); if (ks > 0.02) { emu(out, cam, 0.5, -4.6, -1, "stand", 0, 1, true, 0.35 * Math.abs(Math.sin(Math.min(1, life(t, EV.stay, 0.5)) * Math.PI))); fxCard(out, "spark", 128, 128, sparkle, ...F(0.9, 2.1, -4.4), 0.4 * ks, 0.4 * ks); }
  }
  if (id === 9) {
    flock(out, cam, t, 5, -1.7, -1.5, 0.9, 1.2, "stand", 0, 0, 71);
    soldier(out, cam, t, 2, 1.3, 1.0, "nervous"); major(out, cam, t, 2.2, 1.6, at(t, EV.beat) ? "dazed" : "stern", {}, [EV.beat]);
    const kq = pop(t, EV.how); if (kq > 0.02) { const [x, y, z] = F(0.1, 2.4, 0.5); fxCard(out, "qm", 256, 384, qmark, x, y, z, 0.8 * kq, 1.2 * kq); }
  }
  if (id === 10) {
    // one big group, then it bursts into small groups going every way
    for (let i = 0; i < 42; i++) {
      const g = i % 7, a = g * 0.9 + 0.3, sp = Math.max(0, t - EV.scatter), d = sp > 0 ? 7 * (1 - Math.exp(-0.9 * sp)) + 1.2 * sp : 0;
      const ox = (hh(i, 81) - 0.5) * (sp > 0 ? 1.8 : 5), oz = (hh(i, 82) - 0.5) * (sp > 0 ? 1.8 : 4);
      const cx = -30 + (sp > 0 ? Math.cos(a) * (1.8 + d) : 0) + (sp > 0 ? ox : ox), cz = -16 + (sp > 0 ? Math.sin(a) * (1.8 + d) : 0) + oz - 0.6 * Math.max(0, Math.min(t, EV.scatter) - 2310 / FPS);
      emu(out, cam, cx, cz, sp > 0 ? (Math.cos(a) >= 0 ? 1 : -1) : 1, sp > 0 || t > EV.group ? "run" : "run", t * 2.8 + hh(i, 83), 1);
    }
  }
  if (id === 12) {
    const tk = at(t, EV.tanks);
    major(out, cam, t, 0.3, 1.5, tk ? "shock" : at(t, EV.face) ? "stern" : "neutral", { wave: at(t, EV.meredith2) && !tk ? Math.sin(t * 4) * 0.5 : undefined }, [EV.tanks]);
    emu(out, cam, -1.8, 0.4, 1, "stand", 0, 1);
    const kt = pop(t, EV.tanks); if (kt > 0.02) { const [x, , z] = F(-1.8, 0, 0.55); fxCard(out, "tank", 512, 320, tankCard, x - 0.05, 0.62, z, 1.6 * kt, 1.0 * kt); }
    const kh = pop(t, EV.machine); if (kh > 0.02 && !tk) { const [x, , z] = F(-1.6, 0, 0.6); fxCard(out, "shield", 256, 256, shield, x, 1.0, z, 0.7 * kh, 0.7 * kh); }
  }
  if (id === 13) {
    flock(out, cam, t, 18, -2, -6, 8, 3.5, "peck", 0, 0, 91);
    const kl = at(t, EV.knew);
    emu(out, cam, -0.4, 2.2, 1, "stand", 0, 1.05, kl);
    const kq = pop(t, EV.knew); if (kq > 0.02) { const [x, , z] = F(-0.1, 0, 2.2); fxCard(out, "qm", 256, 384, qmark, x, 2.3, z, 0.35 * kq, 0.52 * kq); }
  }
  return out;
};
/** the stage, plus the thumbnail-mode cast when inputProps.thumb is set */
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out = stage0(id, f, cam);
  if (!THUMB) return out;
  if (THUMB.hide) out.places = out.places.filter((p) => !/^[FSY]\|/.test(p.key));
  const WHO: Record<string, Who> = { major: W(1, MAJOR, "major"), sol: W(2, SOLDIER, "sol1"), farmer: W(5, FARMER, "farmer") };
  for (const qq of THUMB.people ?? []) {
    const pl = person(cam, WHO[qq.who] ?? WHO.major, qq.x, qq.y ?? 0, qq.z, false, false, { mode: "stand", expr: qq.expr ?? "shock", headTilt: qq.headTilt ?? 0 } as FrontOpts, {}, qq.scale ?? 1);
    out.places.push(pl); if (!qq.y) blob(out, qq.x, 0, qq.z, qq.scale ?? 1);
  }
  return out;
};
export const INKC = INK;
void truckAt; void kettle; void apple; void balance; void gear; void miniOrb; void arrowOutline; void signalArc; void noSignal; void check; void moneyBag; void coin; void spoon; void cup; void recipe; void bubbleCard; void pathScreen; void swirl; void hourglass; void curlArrow; void bandGlow; void burst; void gulls; void wakeFx; void wind; void thought; void dashFx; void ringFx; void worm; void ghostStack; void glow; void stream; void flashFx; void townsfolk; void bubble; void ray; void arrow2D; void dust; void kelp; void fireCard; void vBar; void softGlow; void tankCard;
