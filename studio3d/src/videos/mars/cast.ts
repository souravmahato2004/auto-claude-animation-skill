// Mars cast as lit flat cards in the 3D world (same card / pool system as the bridge template): sailors, the admiral,
// the king, the crowd, a kid with a book stack, divers, museum visitors, plus effect cards (splashes, smoke, wind,
// thought bubble, question mark, arrows, dotted route, shipworm). stage(id, f, cam) is a pure function of shot + frame.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts, INK, townsfolk } from "./toon";
import { YAK_W, YAK_H, YAK_SOLE, bubble, ray, arrow2D, puff, dust, kelp, sparkle } from "./creatures";
import { FPS, SHOTS, smooth, EV, MC, CTRL, KIT, TOP, MARS_R, EARTH, pathPt, orbPose, rocketY, OPose, V3, THUMB } from "./story";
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

// ---------------- the cast ----------------
const TEAM_A: Outfit[] = [ // software team (warm)
  { jacket: "#e07a3a", pants: "#4a3a2a", boots: "#3a2a24", hat: "hair", hair: "#2b1d16", skin: "#e9b48a", buttons: "#fff4d0" },
  { jacket: "#c0453a", pants: "#3b3f52", boots: "#2b2b2b", hat: "hair", hair: "#c9862f", skin: "#ffe2c2", moustache: "#a86a2a" },
  { jacket: "#f2c230", pants: "#5a4232", boots: "#3a2a24", hat: "hair", hair: "#1a1410", skin: "#c99067", build: "stout" },
];
const TEAM_B: Outfit[] = [ // flight team (cool)
  { jacket: "#3f8fd0", pants: "#2a2a3a", boots: "#2b2b2b", hat: "hair", hair: "#2b1d16", skin: "#f5c9a0", buttons: "#ffffff" },
  { jacket: "#f4f1ea", pants: "#2f4a7a", boots: "#2b2b2b", hat: "hair", hair: "#7a4a2a", skin: "#c99067", moustache: "#2a201a" },
  { jacket: "#5a6fc9", pants: "#3b3f52", boots: "#2b2b2b", hat: "hair", hair: "#d8d2c8", skin: "#ffe2c2", dress: "#5a6fc9" },
];
const COOK: Outfit = { jacket: "#ffffff", pants: "#3b3f52", boots: "#2b2b2b", hat: "beanie", cap: "#ffffff", skin: "#e9b48a", buttons: "#d9d9d9", moustache: "#2b1d16" };
const VISITORS: Outfit[] = [
  { jacket: "#e2453c", pants: "#2f4a7a", boots: "#f4f1ea", hat: "cap", cap: "#2f6fb0", skin: "#c99067" },
  { jacket: "#3fb3b0", pants: "#3b3f52", boots: "#2b2b2b", hat: "hair", hair: "#e0b060", skin: "#ffe2c2" },
  { jacket: "#f2c230", pants: "#5a4232", boots: "#5a3b2a", hat: "cap", cap: "#e2453c", skin: "#f5c9a0", build: "kid" },
  { jacket: "#5aa070", pants: "#2a2a3a", boots: "#2b2b2b", hat: "hair", hair: "#7a4a2a", skin: "#ecd0b6", dress: "#5aa070" },
  { jacket: "#8a5ac9", pants: "#3b3f52", boots: "#2b2b2b", hat: "hair", hair: "#d8d2c8", skin: "#f5c9a0", build: "stout" },
  { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "beanie", cap: "#3f8fd0", skin: "#c99067", build: "kid" },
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
const puffAt = (out: Stage, key: string, t: number, t0: number, x: number, y: number, z: number, size: number, col = "235,225,205", dur = 1.0, rise = 0.8) => {
  const k = life(t, t0, dur); if (k > 0 && k < 1) fxCard(out, `${key}|${col}|${q(k, 20)}`, 256, 256, (p) => puff(p, q(k, 20), col), x, y + k * rise, z, size * (0.6 + 0.8 * k), size * (0.6 + 0.8 * k), { soft: true });
};
/** orbiter-local point to world (yaw + scale only; pitch/roll are small) */
const orbLocal = (o: OPose, lx: number, ly: number, lz: number): V3 => {
  const c = Math.cos(o.yaw), s = Math.sin(o.yaw);
  return [o.p[0] + (lx * c + lz * s) * o.scale, o.p[1] + ly * o.scale, o.p[2] + (-lx * s + lz * c) * o.scale];
};
const C = (x: number, y: number, z: number): V3 => [CTRL[0] + x, CTRL[1] + y, CTRL[2] + z];
const K = (x: number, y: number, z: number): V3 => [KIT[0] + x, KIT[1] + y, KIT[2] + z];
const M = (x: number, y: number, z: number): V3 => [MC[0] + x, MC[1] + y, MC[2] + z];
const TPp = (x: number, y: number, z: number): V3 => [TOP[0] + x, TOP[1] + y, TOP[2] + z];
type Pos = { x: number; z: number; sit: boolean };
const SEATS_A: Pos[] = [{ x: -2.0, z: -0.3, sit: true }, { x: -5.6, z: -0.3, sit: true }, { x: -3.9, z: -2.9, sit: false }];
const SEATS_B: Pos[] = [{ x: 2.0, z: -0.3, sit: true }, { x: 5.6, z: -0.3, sit: true }, { x: 3.9, z: -2.9, sit: false }];
/** both teams in their rooms; expr(team, i) picks each face */
const teams = (out: Stage, cam: CamInfo, t: number, expr: (team: number, i: number) => string, extra: (team: number, i: number) => Partial<FrontOpts> = () => ({})) => {
  [SEATS_A, SEATS_B].forEach((seats, team) => seats.forEach((s, i) => {
    const o = (team ? TEAM_B : TEAM_A)[i], [x, , z] = C(s.x, 0, s.z), idx = 20 + team * 10 + i;
    out.places.push(person(cam, W(idx, o, `t${team}${i}`), x, s.sit ? 0.5 : 0, z, false, false, { mode: s.sit ? "sit" : "stand", expr: expr(team, i) as never, headTilt: 4 * Math.sin(t * 1.3 + idx), blink: lidAt(t, idx), ...extra(team, i) }));
    if (!s.sit) blob(out, x, 0, z);
  }));
};

/** what is on screen in shot id at frame f */
const stage0 = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS, out: Stage = { places: [], fx: [] }, place = SHOTS[id - 1].place;
  if (place === "space") {
    const o = orbPose(id, t);
    if (id === 1) { // lost: a fizz where it was, then the two units spin round each other
      const o0 = orbPose(1, EV.loses);
      for (let j = 0; j < 12; j++) { const k = life(t, EV.loses, 0.9); if (k <= 0 || k >= 1) continue; const a = j * 0.52, r = 0.5 + 3.5 * k;
        fxCard(out, "spark", 128, 128, sparkle, o0.p[0] + Math.cos(a) * r, o0.p[1] + Math.sin(a) * r * 0.7, o0.p[2] + Math.sin(a * 2) * 0.5, 0.9 * (1 - k), 0.9 * (1 - k)); }
      puffAt(out, "lostP", t, EV.loses, o0.p[0], o0.p[1], o0.p[2], 2.4, "200,220,255", 0.6, 0.2);
      const k = pop(t, EV.units), sw = smooth(life(t, EV.mixup, 0.5)) * Math.PI;
      if (k > 0.02) for (const [j, fn, key] of [[0, kettle, "kettle"], [1, apple, "apple"]] as const) {
        const a = sw + j * Math.PI + t * 0.6; fxCard(out, key, 256, 256, fn, o0.p[0] + Math.cos(a) * 1.9, o0.p[1] + 0.3 + Math.sin(a) * 0.5, o0.p[2] + Math.sin(a) * 0.8, 2.2 * k, 2.2 * k, { rot: 0.3 * Math.sin(t * 3 + j) }); }
    }
    if (id === 5) for (const [j, tp] of [EV.puff, EV.puff + 0.42, EV.pointing].entries()) {
      const [lx, lz] = [[0.85, 0.65], [-0.85, -0.65], [0.85, -0.65]][j], [x, y, z] = orbLocal(o, lx, -1.2, lz);
      puffAt(out, `thr${j}`, t, tp, x, y - 0.2, z, 1.1, "255,255,255", 0.7, -0.5);
      const kg = Math.max(0, 1 - life(t, tp, 0.25)); if (t > tp && kg > 0) fxCard(out, "thrGlow", 256, 256, (p) => softGlow(p, "rgba(180,220,255,0.9)"), x, y - 0.1, z, 0.9 * kg, 0.9 * kg, { soft: true });
    }
    if (id === 5) { const kc = pop(t, EV.pointing); if (kc > 0.02) fxCard(out, "curl", 512, 512, (p) => curlArrow(p, "#59d06a"), o.p[0] - 2.4, o.p[1] + 2.6, o.p[2], 2.6 * kc, 2.6 * kc, { rot: 0.3 });
      const ks = pop(t, EV.right); if (ks > 0.02) fxCard(out, "spark", 128, 128, sparkle, o.p[0] + 1.2, o.p[1] + 2.2, o.p[2] + 0.5, 1.2 * ks, 1.2 * ks); }
    if (id === 8) { // the real push (big, solid) vs what the numbers said (small, dashed)
      const [x, y, z] = orbLocal(o, -0.85, -1.2, 0.65); puffAt(out, "pushP", t, EV.push, x, y, z, 1.2, "255,255,255", 0.7, -0.4);
      const kb = pop(t, EV.looks); if (kb > 0.02) fxCard(out, "arBig", 512, 256, (p) => arrow2D(p, "#ff8a2a"), o.p[0] + 1.6, o.p[1] - 2.7, o.p[2] + 0.5, 4.4 * kb, 2.2 * kb);
      const ks = pop(t, EV.four2) * (1 + 0.15 * Math.max(0, Math.sin((t - EV.small) * 12)) * (t > EV.small ? 1 : 0)); if (ks > 0.02) fxCard(out, "arSmall", 512, 256, (p) => arrowOutline(p, "#dfe6f0"), o.p[0] + 0.6, o.p[1] + 2.5, o.p[2] + 0.5, 1.0 * ks, 0.5 * ks);
      const kq = pop(t, EV.small); if (kq > 0.02) fxCard(out, "qm", 256, 384, qmark, o.p[0] + 2.0, o.p[1] + 2.6, o.p[2] + 0.5, 0.8 * kq, 1.2 * kq);
    }
    if (id === 9) {
      const kh = pop(t, EV.nine); if (kh > 0.02) { const k = q(smooth(life(t, EV.months, 2.0)), 20); fxCard(out, `hglass|${k}`, 256, 384, (p) => hourglass(p, k), EARTH[0] + 420, EARTH[1] + 60, EARTH[2] - 300, 260 * kh, 390 * kh); }
      for (let i = 0; i < 8; i++) { const te = EV.errors + 0.13 * i; if (t < te) continue; const [x, y, z] = pathPt(0.25 + 0.06 * i, true);
        fxCard(out, "errDot", 256, 256, (p) => softGlow(p, "rgba(255,90,60,1)"), x, y + 10, z, 70 * Math.min(1, life(t, te, 0.2)), 70 * Math.min(1, life(t, te, 0.2)), { soft: true }); }
    }
    if (id === 11) {
      for (let j = 0; j < 8; j++) { const te = EV.sept + 0.4 * j; const k = life(t, te, 0.9); if (k <= 0 || k >= 1 || te > EV.behind - 0.4) continue;
        const [x, y, z] = o.p; fxCard(out, "sig", 256, 256, signalArc, x + 30 + 120 * k, y + 20 + 40 * k, z + 140 * k, 70 + 60 * k, 70 + 60 * k, { rot: -0.4 }); }
      const kn = pop(t, EV.calls); if (kn > 0.02) fxCard(out, "nosig", 256, 256, noSignal, M(260, 260, 300)[0], M(260, 260, 300)[1], M(260, 260, 300)[2], 150 * kn, 150 * kn);
    }
    if (id === 12) {
      fxCard(out, "airband", 512, 128, (p) => bandGlow(p, "rgba(255,170,120,0.55)"), TOP[0], TOP[1] + 6, TOP[2] + 2, 140, 16, { soft: true });
      const kp = pop(t, EV.pass); if (kp > 0.02) { fxCard(out, "vbarG", 128, 512, (p) => vBar(p, "#59d06a"), TOP[0] - 14, TOP[1] + 13.5, TOP[2] + 3, 5 * kp, 27 * Math.min(1, kp)); }
      if (t < EV.came + 0.3) { const kg = pop(t, EV.k226); if (kg > 0.02) fxCard(out, "spark", 128, 128, sparkle, TOP[0] - 6, TOP[1] + 27, TOP[2] + 3, 4 * kg, 4 * kg); }
      const kr = pop(t, EV.k57); if (kr > 0.02) fxCard(out, "vbarR", 128, 512, (p) => vBar(p, "#ff4a3a"), TOP[0] + 6, TOP[1] + 3.5, TOP[2] + 3, 2.4 * kr, 7 * Math.min(1, kr));
      const kx = pop(t, EV.k57 + 0.25); if (kx > 0.02) fxCard(out, "warnGlow", 256, 256, (p) => softGlow(p, "rgba(255,80,40,0.8)"), o.p[0], o.p[1], o.p[2] + 1, 8 * kx, 8 * kx, { soft: true });
    }
    if (id === 13) {
      fxCard(out, "airband", 512, 128, (p) => bandGlow(p, "rgba(255,170,120,0.55)"), TOP[0] + 10, TOP[1] + 6, TOP[2] + 2, 200, 16, { soft: true });
      if (o.glow > 0.05) { for (let j = 0; j < 6; j++) { const ph = (t * 3 + j / 6) % 1;
          fxCard(out, `fire|${q(ph, 10)}`, 256, 256, (p) => puff(p, q(ph, 10), "255,140,60"), o.p[0] - 1.5 - ph * 9, o.p[1] + 0.5 + ph * 1.5, o.p[2], (1.5 + ph * 3) * o.glow, (1.5 + ph * 3) * o.glow, { soft: true }); }
        fxCard(out, "flame", 256, 384, fireCard, o.p[0] - 1.2, o.p[1] + 0.4, o.p[2] + 0.6, 2.6 * o.glow * (1 + 0.1 * Math.sin(t * 30)), 3.9 * o.glow, { rot: 1.4 }); }
      const kf = pop(t, EV.flung); if (kf > 0.02 && t < EV.nobody2) fxCard(out, "curlF", 512, 512, (p) => curlArrow(p, "#8fd0ff"), TOPx(10), TOP[1] + 22, TOP[2] + 2, 12 * kf, 12 * kf, { rot: -0.6 });
      const kq = pop(t, EV.knows); if (kq > 0.02) { const [cx, cy, cz] = camFocus(cam, 46);
        fxCard(out, "qmBig", 256, 384, qmark, cx, cy + 3, cz, 6 * kq, 9 * kq);
        const kw = pop(t, EV.which); if (kw > 0.02) { fxCard(out, "flameIcon", 256, 384, fireCard, cx - 7, cy - 4, cz, 4 * kw, 6 * kw); fxCard(out, "curlIcon", 512, 512, (p) => curlArrow(p, "#8fd0ff"), cx + 7, cy - 4, cz, 6 * kw, 6 * kw); } }
    }
    if (id === 18) { // the dust storm on the near face of Mars; the orbiter's sparkles drift into it
      const d = [-640, 480, 2000], n = Math.hypot(d[0], d[1], d[2]), sp = M(d[0] / n * (MARS_R + 3), d[1] / n * (MARS_R + 3), d[2] / n * (MARS_R + 3));
      for (let j = 0; j < 3; j++) fxCard(out, "swirl", 512, 512, swirl, sp[0] + 30 * j - 30, sp[1] - 20 * j + 10, sp[2] + 4 * j, 320 - 60 * j, 320 - 60 * j, { soft: true, rot: -t * (0.5 + 0.2 * j) + j });
      for (let j = 0; j < 9; j++) { const te = EV.ship2 + 0.18 * j, k = smooth(life(t, te, 1.7)); if (t < te) continue;
        const s0: V3 = [sp[0] - 330 + 40 * j, sp[1] + 330 - 25 * j, sp[2] + 160];
        fxCard(out, "spark", 128, 128, sparkle, s0[0] + (sp[0] - s0[0]) * k, s0[1] + (sp[1] - s0[1]) * k, s0[2] + (sp[2] - s0[2]) * k, 26 * (1 - 0.6 * k), 26 * (1 - 0.6 * k)); }
    }
    return out;
  }
  if (place === "pad") {
    gulls(out, t, 10, 30, -40, 5, 30);
    if (id === 2) for (let i = 0; i < 12; i++) { const x = -6 + 4.6 * i + 1.5 * hh(i, 3), z = 66 + 3 * hh(i, 4), o = VISITORS[i % 6];
      out.places.push(person(cam, W(60 + i, o, `vis${i % 6}`), x, 0, z, false, false, { mode: "stand", expr: (i % 3 ? "grin" : "smile") as never, wave: i % 4 === 0 ? Math.sin(t * 6 + i) : undefined, blink: lidAt(t, 60 + i) })); blob(out, x, 0, z); }
    if (id === 3) {
      const up = at(t, EV.blasts);
      for (const [i, x] of [[0, 19.7], [1, 22.2]] as const) { const o = VISITORS[i * 2];
        out.places.push(person(cam, W(70 + i, o, `vis${i * 2}`), x, 0, 66, false, false, { mode: "stand", expr: (at(t, EV.off) ? "laugh" : up ? "shock" : "grin") as never, wave: at(t, EV.off) ? Math.sin(t * 9 + i) : undefined, headTilt: up ? -10 : 0, blink: lidAt(t, 70 + i, [EV.blasts]) })); blob(out, x, 0, 66); }
      for (let i = 0; i < 8; i++) { const x = 4 + 4.4 * i, z = 70 + 2 * hh(i, 2); if (x > 17) continue; }
      if (t > EV.blasts - 0.2) {
        for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2, t0 = EV.blasts - 0.15 + 0.05 * j; const k = Math.min(1, life(t, t0, 1.6)); if (k <= 0) continue;
          const r = 3 + 22 * Math.sqrt(k); fxCard(out, `smk|${j % 4}`, 256, 256, (p) => puff(p, 0.35 + 0.1 * (j % 4), "240,236,230"), Math.cos(a) * r, 2 + 4 * k, Math.sin(a) * r * 0.7, 9 + 12 * k, 9 + 12 * k, { soft: true }); }
        const ry = rocketY(t); fxCard(out, "rkGlow", 256, 256, (p) => softGlow(p, "rgba(255,210,120,1)"), 0, ry - 3, 1.5, 12, 12, { soft: true });
        for (let j = 0; j < 5; j++) { const ph = (t * 2.2 + j / 5) % 1; if (ry < 3) continue; fxCard(out, `trail|${q(ph, 10)}`, 256, 256, (p) => puff(p, q(ph, 10), "245,240,235"), Math.sin(j * 2.3) * 1.2, ry - 8 - ph * 10, 0, 5 + 7 * ph, 5 + 7 * ph, { soft: true }); }
      }
    }
    return out;
  }
  if (place === "ctrl") {
    if (id === 4) {
      teams(out, cam, t, (team, i) => (i === 2 && at(t, EV.teams) ? "grin" : team === 0 && at(t, EV.writes) && at(t, EV.other) === false ? "smile" : "neutral"),
        (team, i) => ({ wave: i === 2 && at(t, team ? EV.flies2 : EV.writes) ? Math.sin(t * 7 + team) : undefined }));
      const ka = pop(t, EV.software); if (ka > 0.02) { const [x, y, z] = C(-3.9, 5.4, -3); fxCard(out, "gear", 256, 256, gear, x, y, z, 1.4 * ka, 1.4 * ka, { rot: t * 1.5 }); }
      const kb = pop(t, EV.ship); if (kb > 0.02) { const [x, y, z] = C(3.9, 5.4, -3); fxCard(out, "miniOrb", 256, 256, miniOrb, x, y, z, 1.6 * kb, 1.6 * kb, { rot: 0.15 * Math.sin(t * 2) }); }
      for (const [team, ev] of [[0, EV.teams], [1, EV.teams + 0.12]] as const) { const k = smooth(life(t, ev, 0.3)) * (1 - smooth(life(t, ev + 0.9, 0.4)));
        if (k > 0.02) { const [x, y, z] = C(team ? 3.9 : -3.9, 1.6, -1); fxCard(out, `tglow${team}`, 256, 256, (p) => softGlow(p, team ? "rgba(120,180,255,0.6)" : "rgba(255,170,90,0.6)"), x, y, z, 7 * k, 7 * k, { soft: true }); } }
    }
    if (id === 6) {
      teams(out, cam, t, (team, i) => (team === 0 && i === 0 ? (at(t, EV.pounds) ? "grin" : "smile") : "neutral"), (team, i) => ({ headTilt: team === 0 && i === 0 ? 6 * Math.sin(t * 9) : 0 }));
      const kp = pop(t, EV.pounds); if (kp > 0.02) { const [x, y, z] = C(-2.4, 2.6 - 0.15 * Math.max(0, Math.sin(life(t, EV.force, 0.3) * Math.PI)) * (t > EV.force ? 1 : 0), 0.2); fxCard(out, "kettle", 256, 256, kettle, x, y, z, 1.2 * kp, 1.2 * kp); }
      for (let j = 0; j < 3; j++) { const te = EV.reports + 0.25 * j; puffAt(out, `rp${j}`, t, te, ...C(-1.3 + 0.2 * j, 1.5, 0.6), 0.4, "255,255,255", 0.6, 0.6); }
    }
    if (id === 7) {
      teams(out, cam, t, (team, i) => (team === 1 && i === 0 ? (at(t, EV.newtons) ? "grin" : "smile") : team === 1 && i === 1 && at(t, EV.four) ? "nervous" : "neutral"));
      const kin = smooth(life(t, EV.reads - 0.3, 0.5)), swap = at(t, EV.newtons);
      if (kin > 0.02 && t < EV.pound - 0.2) { const [x, y, z] = C(1.0 + 1.6 * kin, 2.6, 0.2);
        if (!swap) fxCard(out, "kettle", 256, 256, kettle, x, y, z, 1.2, 1.2); else { const k = pop(t, EV.newtons); fxCard(out, "apple", 256, 256, apple, x, y, z, 1.1 * k, 1.1 * k); }
        puffAt(out, "swapP", t, EV.newtons, x, y, z, 1.3, "255,255,255", 0.5, 0.2); }
      const kb = pop(t, EV.pound); if (kb > 0.02) { const n = Math.min(4, Math.max(0, Math.floor(life(t, EV.four - 0.1, 0.11)))) + (t > EV.newtons2 ? 0.5 : 0);
        const nn = q(Math.min(4.5, n), 2), [x, y, z] = C(4.6, 2.5, -1.4); fxCard(out, `bal|${nn}`, 512, 384, (p) => balance(p, nn), x, y, z, 3.4 * kb, 2.55 * kb); }
    }
    if (id === 10) {
      const nav = at(t, EV.notice), stop = at(t, EV.stops);
      teams(out, cam, t, (team, i) => (team === 1 && i === 2 ? (nav ? (stop ? "pained" : "shock") : "neutral") : team === 1 && stop ? "grin" : "neutral"),
        (team, i) => ({ wave: team === 1 && i < 2 && stop ? 0.5 + 0.4 * Math.sin(t * 8 + i) : team === 1 && i === 2 && nav && !stop ? Math.sin(t * 9) : undefined }));
      const kq = pop(t, EV.notice); if (kq > 0.02) { const [x, y, z] = C(3.9, 3.8, -2.8); fxCard(out, "qm", 256, 384, qmark, x + 0.9, y, z, 0.8 * kq, 1.2 * kq); }
      const kp = smooth(life(t, EV.path - 0.1, 0.3)); if (kp > 0.02) { const kk = q(smooth(life(t, EV.path, 0.8)), 20), [x, y, z] = C(4.2, 3.4, -4.7); fxCard(out, `pathS|${kk}`, 512, 256, (p) => pathScreen(p, kk), x, y, z, 4.6 * kp, 2.3, { up: true, yaw: 0 }); }
    }
    if (id === 14) {
      teams(out, cam, t, (_team, i) => (at(t, EV.m125) ? (i % 2 ? "shock" : "dazed") : "nervous"));
      const km = pop(t, EV.m125) * (1 - smooth(life(t, EV.number - 0.1, 0.25))); const [x, y, z] = C(0, 4.3, 5.5);
      if (km > 0.02) fxCard(out, "bag", 256, 320, moneyBag, x, y + 0.1 * Math.sin(t * 3), z, 1.1 * km, 1.38 * km);
      if (t > EV.million) for (let j = 0; j < 10; j++) { const k = life(t, EV.million + 0.05 * j, 1.4); if (k <= 0 || k >= 1) continue; const a = j * 0.63 + 0.3;
        fxCard(out, "coin", 128, 128, coin, x + Math.cos(a) * 3 * k, y + 1.0 * k - 4 * k * k, z + 0.3, 0.26, 0.26, { rot: t * 6 + j }); }
      puffAt(out, "bagP", t, EV.number - 0.05, x, y, z, 3, "255,255,255", 0.6, 0.3);
      const kq = pop(t, EV.number); if (kq > 0.02) fxCard(out, "qm", 256, 384, qmark, x, y, z, 0.9 * kq, 1.35 * kq);
    }
    if (id === 17) {
      teams(out, cam, t, (team) => (at(t, EV.language) ? "dazed" : at(t, EV.correct) ? "grin" : team ? "neutral" : "smile"));
      for (const [j, sx] of [-2.0, -5.6].entries()) { const k = pop(t, EV.correct + 0.12 * j); if (k > 0.02) { const [x, y, z] = C(sx, 2.7, 0.2); fxCard(out, "check", 256, 256, check, x, y, z, 1.0 * k, 1.0 * k); } }
      const ka = pop(t, EV.speaking), kb = pop(t, EV.speaking + 0.3);
      if (ka > 0.02) { const [x, y, z] = C(-2.6, 4.6, -1); fxCard(out, "bubA", 512, 384, (p) => bubbleCard(p, kettle, true), x, y, z, 3.2 * ka, 2.4 * ka); }
      if (kb > 0.02) { const [x, y, z] = C(2.6, 4.6, -1); fxCard(out, "bubB", 512, 384, (p) => bubbleCard(p, apple, false), x, y, z, 3.2 * kb, 2.4 * kb); }
      const kx = pop(t, EV.language); if (kx > 0.02) { const [x, y, z] = C(0, 4.7, 4.5); fxCard(out, "xmark", 256, 256, xmark, x, y, z, 1.1 * kx, 1.1 * kx); }
    }
    return out;
  }
  if (place === "kitchen") {
    const ck = id === 16 && at(t, EV.cake), [cx, , cz] = K(0, 0, -1.25);
    out.places.push(person(cam, W(5, COOK, "cook"), cx, 0, cz, false, false, { mode: "stand", expr: (ck ? (at(t, EV.cake + 0.6) ? "laugh" : "shock") : id === 16 && at(t, EV.spoons) ? "nervous" : id === 15 && at(t, EV.unit) ? "dazed" : "smile") as never,
      headTilt: id === 16 && at(t, EV.same) && !ck ? 10 * Math.sin(t * 3) : 0, wave: ck ? Math.sin(t * 8) : undefined, blink: lidAt(t, 5, [EV.cake]) }));
    blob(out, cx, 0, cz);
    const kr = id === 15 ? pop(t, EV.nothing) : 1, unit = id === 16 || at(t, EV.unit);
    if (kr > 0.02) { const [x, y, z] = id === 15 ? K(1.05, 1.8, -0.5) : K(0, 2.75, -1.6); const s = id === 15 ? 1 : 0.75; fxCard(out, `recipe|${unit}`, 384, 512, (p) => recipe(p, unit), x, y, z, 0.9 * kr * s, 1.2 * kr * s, { rot: -0.08 }); }
    if (id === 16) {
      const ks = pop(t, EV.spoons), kc = pop(t, EV.cups), pulse = t > EV.same && t < EV.cake ? 1 + 0.12 * Math.max(0, Math.sin((t - EV.same) * 10)) : 1, rise = smooth(life(t, EV.cake, 0.5)) * 0.9;
      if (ks > 0.02) for (const j of [0, 1]) { const [x, y, z] = K(-1.05 + 0.4 * j, 1.75 + rise, 0.25); fxCard(out, "spoon", 128, 384, spoon, x, y, z, 0.28 * ks * pulse, 0.84 * ks * pulse, { rot: 0.25 - 0.5 * j }); }
      if (kc > 0.02) for (const j of [0, 1]) { const [x, y, z] = K(0.65 + 0.48 * j, 1.75 + rise + 0.3, 0.25); fxCard(out, "cup", 256, 256, cup, x, y, z, 0.48 * kc * pulse, 0.48 * kc * pulse); }
      if (ck) { burst(out, "cakeB", ...K(0.85, 1.6, 0.3), t, EV.cake + 0.2, 10, 2.5, 0.25, 4, false);
        for (let j = 0; j < 4; j++) fxCard(out, "spark", 128, 128, sparkle, ...K(0.4 + 0.3 * j, 1.5 + 0.35 * (j % 2), 0.6), 0.3 * (1 + 0.3 * Math.sin(t * 8 + j)), 0.3 * (1 + 0.3 * Math.sin(t * 8 + j)));
        puffAt(out, "sadP", t, EV.cake + 0.3, ...K(-0.85, 1.1, 0.3), 0.5, "200,200,210", 0.9, 0.3); }
    }
    return out;
  }
  return out;
};
const TOPx = (dx: number) => TOP[0] + dx;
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
  const WHO: Record<string, Who> = { engineer: W(30, TEAM_B[0], "t10"), software: W(20, TEAM_A[0], "t00"), cook: W(5, COOK, "cook"), navigator: W(32, TEAM_B[2], "t12") };
  for (const qq of THUMB.people ?? []) {
    const pl = person(cam, WHO[qq.who] ?? WHO.engineer, qq.x, qq.y ?? 0, qq.z, false, false, { mode: "stand", expr: qq.expr ?? "shock", headTilt: qq.headTilt ?? 0 } as FrontOpts, {}, qq.scale ?? 1);
    out.places.push(pl); if (!qq.y) blob(out, qq.x, 0, qq.z, qq.scale ?? 1);
  }
  return out;
};
export const INKC = INK;
void K; void M; void TPp; void EARTH;
