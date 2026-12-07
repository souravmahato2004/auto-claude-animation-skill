// Bhaag 1 cast as lit flat cards in the 3D world (same card / pool system as the bridge template): Tenzin, Bholu the
// yak, two villagers, ammonites, plus effect cards (fossil spiral decals, mud + hoofprint, seaweed, bubbles, light
// shafts, dust). stage(id, f, cam) is a pure function of shot + frame.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK } from "./toon";
import { yak, YakOpts, YAK_W, YAK_H, YAK_SOLE, ammoShell, bubble, ray, fragGlow, crinoid, trilobite, scallop, sparkle } from "./creatures";
import { FPS, SHOTS, V3, clamp01, smooth, TZ, BHOLU_P, BLK, SEA, EV, blockC, blockX, blockY, BLOCK, BLOCK_FOSSILS, LEDGE, OUT, LIFT, LIME, liftY, glowK , THUMB } from "./story";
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

// ---------------- the cast ----------------
const TENZIN: Outfit = { jacket: "#7d2a36", pants: "#5a4232", boots: "#3a2a24", hat: "beanie", cap: "#d9a23a", skin: "#c98d64", buttons: "#e3c48f" };
const GEO: Outfit = { jacket: "#e8742c", pants: "#3b4a6b", boots: "#2b2b2b", hat: "beanie", cap: "#2f6fb0", skin: "#b07a55", buttons: "#f3d9a8" };
const AMA: Outfit = { jacket: "#3f5f8a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2b2224", skin: "#b97f58", dress: "#5c3a5a" };
const KID: Outfit = { jacket: "#d9772e", pants: "#4b5b8a", boots: "#5a3b2a", hat: "beanie", cap: "#c0353a", skin: "#c98d64", build: "kid" };

const person = (cam: CamInfo, who: { i: number; o: Outfit; k: string }, x: number, y: number, z: number, side: boolean, mirror: boolean,
  fo: FrontOpts, so: SideOpts = {}): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.3, z)), [w, h, k] = tier(d), light = light2D(cam, side && mirror), seed = (who.i % 5) + 2;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  return { key: side ? `S|${who.k}|${fkey(s2)}` : `F|${who.k}|${fkey(f2)}`, x, y, z, mirror: side && mirror, size: [w, h, k],
    draw: (p) => (side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)) };
};
const yakPlace = (cam: CamInfo, x: number, z: number, faceRight: boolean, o: YakOpts): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, 1, z)), k = d < 3 ? 2.4 : d < 6 ? 1.5 : d < 14 ? 0.8 : 0.4;
  const mirror = (cam.right.x >= 0) !== faceRight; // canvas faces +x; mirror when that is screen-left
  const o2 = { ...o, light: light2D(cam, mirror) };
  return { key: `Y|${fkey(o2)}`, x, y: 0, z, mirror, geo: "yak", size: [Math.round(YAK_W * k), Math.round(YAK_H * k), k], draw: (p) => yak(p, o2) };
};
/** contact pool + soft sun tail under a standing card */
const blob = (out: Stage, x: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z), ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz), len = 1.4 * sc, c = 0.3 * (len + 0.55 * sc);
  out.fx.push({ key: "blob|shadow", cw: 128, ch: 256, draw: (p) => fxShadow(p, "#9ea3c4"), x: x + ox * c, y: 0.018, z: z + oz * c, w: 0.72 * sc, h: len + 0.55 * sc, flat: true, rot });
  out.fx.push({ key: "blob|contact", cw: 128, ch: 128, draw: (p) => fxContact(p, "#5a5d86"), x, y: 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

/** what is on screen in shot id at frame f */
const stage0 = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS, out: Stage = { places: [], fx: [] }, place = SHOTS[id - 1].place;
  const T0 = { i: 0, o: TENZIN, k: "tenzin" }, G0 = { i: 3, o: GEO, k: "geo" };
  const chewT = t * 2.6;
  if (place === "map" || place === "aerial") return out;
  if (place === "block") {
    const c = blockC(id, t);
    BLOCK_FOSSILS.forEach(([x, y], i) => out.fx.push({ key: "bshell", cw: 512, ch: 512, draw: ammoShell, x: BLK[0] + blockX(x, c), y: blockY(x, y, c), z: BLK[2] + BLOCK.hz + 0.02,
      w: 0.5 - (i % 3) * 0.06, h: 0.5 - (i % 3) * 0.06, up: true, yaw: 0, rot: i * 1.3 }));
    return out;
  }
  if (place === "summit") {
    if (id === 4 || id === 12) {
      const look = at(t, EV.jaach) || id === 12;
      const o: FrontOpts = { mode: "stand", expr: look ? "grin" : "smile", prop: look ? "fossilUp" : "stick", headTilt: look ? 5 : 0, facing: -1 } as FrontOpts;
      out.places.push(person(cam, G0, LEDGE[0] + 0.35, LEDGE[1], LEDGE[2] + 0.1, false, false, { ...o, blink: lidAt(t, 3, [EV.jaach]) }));
    }
    const g = glowK(id, t);
    if (g > 0.01) out.fx.push({ key: `fglow|${q(g, 30)}`, cw: 1024, ch: 1024, draw: (p) => fragGlow(p, q(g, 30) * (0.75 + 0.25 * Math.sin(t * 5))), x: OUT[0], y: OUT[1], z: OUT[2] + 0.02, w: 1.7, h: 1.9, up: true, yaw: 0, soft: true });
    return out;
  }
  if (place === "sea") { // the Ordovician seabed: sea lilies, trilobites
    const lilies: [number, number, number][] = [[-5, -5, 2.2], [-3, -6.5, 2.8], [-1.6, -3.2, 1.6], [1, -5.5, 2.4], [3, -3.6, 1.8], [4.6, -6.5, 3.0], [-6.5, -9, 2.8], [2.2, -9, 3.0], [6, -4, 1.9], [-3.6, -2.4, 1.3], [0.3, -2.6, 1.2], [5.2, -1.8, 1.4]];
    lilies.forEach(([dx, dz, h], i) => out.fx.push({ key: `lily|${i}|${q(t, 60)}`, cw: 150, ch: 500, draw: (p) => { p.g.scale(0.5, 0.5); crinoid(p, q(t, 60), i); }, x: SEA[0] + dx, y: h / 2, z: SEA[2] + dz, w: h * 0.3, h }));
    const tri: [number, number, number, number][] = [[-2.6, -5.2, 0.5, 1], [0.6, -6.0, 0.45, -1], [2.4, -5.0, 0.4, 1], [-0.8, -7.4, 0.42, 1], [3.6, -7.8, 0.5, -1]];
    tri.forEach(([dx, dz, w, dir], i) => out.fx.push({ key: `tri|${q(t + i, 20)}`, cw: 500, ch: 400, draw: (p) => trilobite(p, q(t + i, 20)), x: SEA[0] + dx + dir * 0.12 * (t - 21.9), y: 0.03, z: SEA[2] + dz + 3, w: w * 1.6 * dir, h: w * 1.3, flat: true, rot: 0 }));
    for (let i = 0; i < 14; i++) {
      const u = (t * 0.12 + hh(i, 3)) % 1;
      out.fx.push({ key: "bubble", cw: 128, ch: 128, draw: bubble, x: SEA[0] - 6 + 12 * hh(i, 1), y: 0.4 + u * 7, z: SEA[2] - 3 - 12 * hh(i, 2), w: 0.12 + 0.1 * hh(i, 4), h: 0.12 + 0.1 * hh(i, 4), soft: true });
    }
    for (let i = 0; i < 6; i++) out.fx.push({ key: "ray", cw: 128, ch: 1024, draw: ray, x: SEA[0] - 8 + i * 3.4, y: 6, z: SEA[2] - 10 - (i % 3) * 4, w: 1.6, h: 13, soft: true, rot: 0.25 });
    return out;
  }
  if (place === "lift") {
    const y = liftY(t);
    out.fx.push({ key: "scallop", cw: 512, ch: 512, draw: scallop, x: LIFT[0], y: y + 0.36, z: LIFT[2] + 0.1, w: 0.5, h: 0.5, up: true, yaw: 0 });
    if (id === 10) for (let i = 0; i < 4; i++) {
      const k = clamp01((t - EV.pehchaan + 0.1 - i * 0.15) / 0.6), s2 = Math.sin(Math.PI * k);
      if (s2 > 0.02) out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkle, x: LIFT[0] - 0.3 + 0.2 * i, y: y + 0.45 + 0.2 * (i % 2), z: LIFT[2] + 0.2, w: 0.18 * s2, h: 0.18 * s2, soft: true });
    }
    return out;
  }
  // ---------------- pasture ----------------
  if (id === 2 || id === 7) {
    const ev = id === 2 ? EV.jhalak : EV.purani;
    const o: FrontOpts = id === 2 ? { mode: "stand", expr: at(t, ev) ? "smile" : "neutral", prop: "fossil", headTilt: 4 } : { mode: "stand", expr: at(t, ev) ? "shock" : "nervous", prop: "fossil", headTilt: at(t, ev) ? -3 : 4 };
    out.places.push(person(cam, T0, TZ[0], 0, TZ[2], false, false, { ...o, blink: lidAt(t, 0, [ev]) }));
    blob(out, TZ[0], TZ[2]);
    out.places.push(yakPlace(cam, BHOLU_P[0], BHOLU_P[2], true, { mode: "graze", chew: chewT, blink: lidAt(t, 5) }));
    blob(out, BHOLU_P[0], BHOLU_P[2], 2.2);
  }
  if (id === 8) {
    const bx = LIME[0] - 1.3, bz = LIME[2] - 0.2, up = at(t, EV.pharak);
    out.places.push(yakPlace(cam, bx, bz, true, { mode: up ? "chew" : "graze", chew: chewT, blink: lidAt(t, 5, [EV.pharak]) }));
    blob(out, bx, bz, 2.2);
  }
  return out;
};

/** the stage, plus the thumbnail-mode cast when inputProps.thumb is set */
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out = stage0(id, f, cam);
  if (!THUMB) return out;
  if (THUMB.hide) out.places = out.places.filter((p) => !/^[FSY]\|/.test(p.key));
  const WHO: Record<string, { i: number; o: Outfit; k: string }> = { tenzin: { i: 0, o: TENZIN, k: "tenzin" }, geo: { i: 3, o: GEO, k: "geo" } };
  for (const q of THUMB.people ?? []) {
    const pl = person(cam, WHO[q.who] ?? WHO.tenzin, q.x, q.y ?? 0, q.z, false, false, { mode: q.mode ?? "stand", expr: q.expr ?? "shock", prop: q.prop ?? null, headTilt: q.headTilt ?? 0 } as FrontOpts);
    if (q.scale) { pl.scale = q.scale; pl.size = tier(cam.pos.distanceTo(tmp.set(q.x, (q.y ?? 0) + 1.3 * q.scale, q.z)) / q.scale); pl.key += `|s${q.scale}`; }
    out.places.push(pl); if (!q.y) blob(out, q.x, q.z, q.scale ?? 1);
  }
  for (const q of THUMB.yaks ?? []) {
    const pl = yakPlace(cam, q.x, q.z, q.right ?? true, { mode: (q.mode ?? "stand") as YakOpts["mode"], sit: q.sit, head: q.head } as YakOpts);
    if (q.y) pl.y = q.y; if (q.scale) { pl.scale = q.scale; pl.key += `|s${q.scale}`; }
    out.places.push(pl); if (!q.y) blob(out, q.x, q.z, 2.2 * (q.scale ?? 1));
  }
  return out;
};

export const INKC = INK;
