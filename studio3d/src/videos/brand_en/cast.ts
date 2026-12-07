// Bhaag 1 cast as lit flat cards in the 3D world (same card / pool system as the bridge template): Tenzin, Bholu the
// yak, two villagers, ammonites, plus effect cards (fossil spiral decals, mud + hoofprint, seaweed, bubbles, light
// shafts, dust). stage(id, f, cam) is a pure function of shot + frame.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK } from "./toon";
import { yak, YakOpts, YAK_W, YAK_H, YAK_SOLE, ammoShell, bubble, ray, arrow2D, puff, dust } from "./creatures";
import { FPS, SHOTS, V3, clamp01, smooth, TZ, BLK, EV, blockC, blockX, blockY, BLOCK, BLOCK_FOSSILS, SUM, CRATE, crateX, tenzinX, BH5, EVT, pastSea, sumShift, THUMB } from "./story";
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
const TELLER: Outfit = { jacket: "#2f6f73", pants: "#3a3346", boots: "#3a2a24", hat: "hair", hair: "#ece6da", moustache: "#ece6da", skin: "#d9a07a", buttons: "#e8c45a", build: "stout" };
const SKY_KID: Outfit = { jacket: "#f2c230", pants: "#2f4a7a", boots: "#c0453a", hat: "hair", hair: "#2b1d16", skin: "#e9b48a", buttons: "#fff4d0", build: "kid" };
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
  const T0 = { i: 0, o: TENZIN, k: "tenzin" };
  const chewT = t * 2.6;
  const arrowFx = (key: string, x: number, y: number, z: number, w: number, k: number, rot: number, col: string, cross = 0) => {
    if (k > 0.01) out.fx.push({ key: `arw|${key}|${q(cross, 20)}`, cw: 512, ch: 256, draw: (p) => arrow2D(p, col, q(cross, 20)), x, y, z, w: w * (0.35 + 0.65 * k), h: w * 0.5 * (0.35 + 0.65 * k), rot });
  };
  if (place === "map") return out;
  if (place === "aerial") { // Everest shakes; snow puffs; the SW arrow (screen: left and toward us = down-left)
    const t0 = id === 1 ? EV.bhukamp : EV.bhukamp2, ta = id === 1 ? EV.khisak : EV.dakshin;
    for (let i = 0; i < 6; i++) {
      const k = (t - t0 - 0.12 * i) / 1.8;
      if (k > 0 && k < 1) out.fx.push({ key: `puff|${q(k, 24)}`, cw: 256, ch: 256, draw: (p) => puff(p, q(k, 24), "205,215,235"), x: EVT[0] - 250 + 100 * i, y: EVT[1] - 120 - 50 * (i % 3), z: EVT[2] + 160, w: 220 + 160 * k, h: 220 + 160 * k, soft: true });
    }
    const ak = smooth((t - ta + 0.05) / 0.35);
    arrowFx("sw", EVT[0] - 60, EVT[1] + 90, EVT[2] + 300, 300, ak, Math.PI + 0.55, "#ff7a2f");
    return out;
  }
  if (place === "block") {
    const c = blockC(id, t);
    BLOCK_FOSSILS.forEach(([x, y], i) => out.fx.push({ key: "bshell", cw: 512, ch: 512, draw: ammoShell, x: BLK[0] + blockX(x, c), y: blockY(x, y, c), z: BLK[2] + BLOCK.hz + 0.02,
      w: 0.5 - (i % 3) * 0.06, h: 0.5 - (i % 3) * 0.06, up: true, yaw: 0, rot: i * 1.3 }));
    if (id === 8) for (let i = 0; i < 5; i++) { // the release: dust bursts off the top
      const k = (t - EV.achanak2 - 0.05 * i) / 1.1;
      if (k > 0 && k < 1) out.fx.push({ key: `bpuff|${q(k, 24)}`, cw: 256, ch: 256, draw: (p) => puff(p, q(k, 24), "235,215,170"), x: BLK[0] - 2.6 + 1.3 * i, y: 5.2 + 0.4 * (i % 2), z: BLK[2] + 1, w: 1.6 + 1.6 * k, h: 1.6 + 1.6 * k, soft: true });
    }
    return out;
  }
  if (place === "summit") { // up arrow (then crossed out), then the side arrow as the peak shifts
    const up = smooth((t - EV.ooncha + 0.05) / 0.3), cr = smooth((t - EV.nahi) / 0.25), gone = smooth((t - EV.jagah + 0.4) / 0.3);
    arrowFx("up", SUM[0] + 1, 36, SUM[2] + 6, 13, up * (1 - gone), Math.PI / 2, "#59b0ff", cr);
    const sk = smooth((t - EV.jagah + 0.05) / 0.35), sh = sumShift(t);
    arrowFx("side", SUM[0] - 5 - sh * 0.707, 33, SUM[2] + 6 + sh * 0.707, 12, sk, Math.PI + 0.35, "#ff7a2f");
    return out;
  }
  // ---------------- pasture ----------------
  if (id >= 5 && id <= 7) { // the box
    const cx = crateX(t), slid = t > EV.slide;
    const strain = id === 5 ? 0.6 + 0.4 * smooth((t - EV.dhakel + 0.3) / 0.5) : 1;
    const expr = id === 7 ? (slid && t < EV.slide + 0.9 ? "shock" : t > EV.slide + 0.9 ? "dazed" : "pained") : id === 6 ? (t > EV.baith + 0.3 ? "stern" : "pained") : (t > EV.dhakel ? "pained" : "nervous");
    out.places.push(person(cam, T0, tenzinX(t), 0, CRATE[2] + 0.05, true, false, {}, { mode: "push", pose: strain * (0.88 + 0.12 * Math.sin(t * 9)), expr: expr as never, blink: lidAt(t, 0, [EV.slide]) }));
    blob(out, tenzinX(t), CRATE[2] + 0.05);
    const sit = id >= 6 && t > EV.baith - 0.02;
    out.places.push(yakPlace(cam, BH5[0], BH5[2], false, { mode: sit ? "chew" : id === 5 ? "graze" : "stand", sit, chew: chewT, blink: lidAt(t, 5, [EV.slide]) }));
    blob(out, BH5[0], BH5[2], 2.2);
    if (id >= 6) { const k = (t - EV.baith) / 0.9; if (k > 0 && k < 1) out.fx.push({ key: `sitpuff|${q(k, 20)}`, cw: 256, ch: 256, draw: (p) => dust(p, q(k, 20)), x: BH5[0], y: 0.25, z: BH5[2] + 0.4, w: 1.6, h: 1.0, soft: true }); }
    if (id === 7) { const k = (t - EV.slide) / 0.8; if (k > 0 && k < 1) out.fx.push({ key: `slpuff|${q(k, 20)}`, cw: 256, ch: 256, draw: (p) => dust(p, q(k, 20)), x: cx + 0.55, y: 0.2, z: CRATE[2] + 0.45, w: 1.3, h: 0.8, soft: true }); }
    void slid;
    return out;
  }
  if (id === 2 || id === 11 || id === 12 || id === 13) {
    const o: FrontOpts = id === 2 ? { mode: "stand", expr: "neutral", prop: "fossil", headTilt: 3 }
      : id === 11 ? { mode: "stand", expr: at(t, EV.dekhta) ? "smile" : "neutral", prop: "fossilUp", headTilt: 5 }
      : id === 12 ? { mode: "stand", expr: "smile_closed", prop: "fossil", headTilt: -3 }
      : { mode: "stand", expr: t > EV.tukda ? "smile" : "relief_open", prop: "fossil", headTilt: 4 };
    out.places.push(person(cam, T0, TZ[0], 0, TZ[2], false, false, { ...o, blink: lidAt(t, 0, [EV.dekhta, EV.lekin]) }));
    blob(out, TZ[0], TZ[2]);
    if (id >= 12) { out.places.push(yakPlace(cam, TZ[0] + 2.4, TZ[2] - 1.6, false, { mode: "chew", sit: true, chew: chewT, blink: lidAt(t, 5) })); blob(out, TZ[0] + 2.4, TZ[2] - 1.6, 2.2); }
    if (id === 13) { // the ancient sea round him: ammonites swim past, bubbles rise
      const sh = pastSea(t);
      if (sh > 0.3) {
        const k = smooth((sh - 0.3) / 1.2);
        for (let i = 0; i < 6; i++) {
          const u = ((t - EV.samudra2) * 0.25 + hh(i, 2)) % 1, dir = i % 2 ? 1 : -1;
          out.fx.push({ key: "amo", cw: 512, ch: 512, draw: ammoShell, x: TZ[0] + dir * (-3 + 6 * u), y: 0.7 + 1.5 * hh(i, 3) + 0.12 * Math.sin(t * 1.5 + i), z: TZ[2] - 1.2 - 3.5 * hh(i, 4), w: 0.42 * k * (0.7 + 0.5 * hh(i, 5)), h: 0.42 * k * (0.7 + 0.5 * hh(i, 5)), rot: 0.3 * Math.sin(t + i) });
        }
        for (let i = 0; i < 12; i++) { const u = ((t - EV.samudra2) * 0.25 + hh(i, 7)) % 1;
          out.fx.push({ key: "bubble", cw: 128, ch: 128, draw: bubble, x: TZ[0] - 2.5 + 5 * hh(i, 1), y: 0.2 + u * sh, z: TZ[2] - 0.5 - 3 * hh(i, 8), w: 0.08 + 0.06 * hh(i, 9), h: 0.08 + 0.06 * hh(i, 9), soft: true }); }
      }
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
  const WHO: Record<string, { i: number; o: Outfit; k: string }> = { tenzin: { i: 0, o: TENZIN, k: "tenzin" }, geo: { i: 3, o: GEO, k: "geo" },
    teller: { i: 1, o: TELLER, k: "teller" }, kid: { i: 2, o: SKY_KID, k: "skykid" } };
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
