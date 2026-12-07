import { getInputProps } from "remotion";
// "Everest Ka Raaz (Himalaya Mein Samundar) – Bhaag 5" (finale): timeline + cameras, timed to
// projects/2026-12-04_himalaya-samundar-bhaag5/timing/words.json (VO take A, 57.23 s; video = VO + ~0.6 s hold). 60 fps.
// The 2015 quake moved Everest ~3 cm SW; plates still converge 4-5 cm/yr; stuck rocks = Tenzin's heavy box (Bholu sits);
// stress released suddenly; not taller, moved; ending: the ancient sea rises round Tenzin, the sea in his hand.
export const FPS = 60;
export const TOTAL = 3470;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
/** reference camera ease: symmetric smootherstep */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places (world.ts builds them) ----------------
export const HOME: V3 = [0.5, 0, -1.2];      // Tenzin at his door (village)
export const FOS: V3 = [80, 0, -20];         // the loose fossil stone on the pasture
export const TZ: V3 = [80.35, 0, -21.7];     // where Tenzin stands on the pasture
export const BHOLU_P: V3 = [83.4, 0, -26.5]; // where Bholu grazes on the pasture
export const ROCK: V3 = [66, 0, -32];        // the layered boulder with the embedded fossil (its face looks +z)
export const DECAL: V3 = [66, 1.55, -30.22];  // centre of the embedded spiral on the boulder face
export const MUD: V3 = [92, 0, -14];         // wet mud patch (hoofprint)
export const PRINT: V3 = [92.15, 0, -13.85];   // where the front hoof lands
export const SEA: V3 = [5000, 0, 0];         // the ancient sea (its own place, far away)
export const MAP: V3 = [-5000, 0, 0];        // the ancient-Earth map diorama (Asia north = -z, India drifting up from +z)
export const BLK: V3 = [0, 0, 5000];          // the cut-away block of seabed rock (its own place)
export const SUM: V3 = [0, 0, -9000];         // the summit set (Everest stand-in): apex at SUM + (0, 26, 0)
export const LEDGE: V3 = [SUM[0], 21.9, SUM[2] + 5.3];   // where the geologist stands near the top (+z side)
export const OUT: V3 = [SUM[0] - 1.35, 23.0, SUM[2] + 4.62]; // centre of the limestone outcrop face (faces +z)
export const LIFT: V3 = [92, 0, -46];         // the glass lift on the pasture edge
export const LIME: V3 = [80.5, 0, -19.85];    // a grey limestone chunk beside Tenzin's fossil stone (Bholu's two stones)
export const CRATE: V3 = [82.0, 0, -22.4];   // Tenzin's heavy wooden box (size 1.0 x 0.85 x 0.8, pushed toward +x)
export const CRATE_S: V3 = [1.0, 0.85, 0.8];
export const BH5: V3 = [83.75, 0, -24.0];      // where Bholu stands / sits by the box
export const EVT: V3 = [150, 1700, -4300];    // Everest summit (the land's tallest peak) for the aerial shots
export const COAST: V3 = [-9000, 0, 9000]; // English channel art: lighthouse cliff at sunset (brand only, in no video)
export const RUG = { x0: 59.3, x1: 63.85, z: -31.25, w: 2 }; // Tenzin's carpet on the pasture: +x end against the strata boulder

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Place = "aerial" | "village" | "walk" | "pasture" | "sea" | "map" | "block" | "summit" | "lift";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 410, light: "day", place: "aerial" },     // L1 hook: did Everest move ~3 cm in the 2015 quake? (shake, SW arrow)
  { id: 2, a: 410, b: 668, light: "day", place: "pasture" },  // L2 under Tenzin's feet the Himalaya is still rising (boots -> face)
  { id: 3, a: 668, b: 984, light: "day", place: "map" },      // L3 India and Asia close in 4-5 cm a year (arrow)
  { id: 4, a: 984, b: 1236, light: "day", place: "block" },   // L4 rocks get stuck, the pressure builds (press arrows)
  { id: 5, a: 1236, b: 1472, light: "day", place: "pasture" },// L5 like Tenzin pushing a heavy wooden box
  { id: 6, a: 1472, b: 1688, light: "day", place: "pasture" },// L6 Bholu sits down instead of helping
  { id: 7, a: 1688, b: 1918, light: "day", place: "pasture" },// L7 the box won't move... then suddenly slides
  { id: 8, a: 1918, b: 2160, light: "day", place: "block" },  // L8 stress inside the earth is released suddenly (jerk)
  { id: 9, a: 2160, b: 2442, light: "day", place: "aerial" }, // L9 25 April: Everest moved south-west
  { id: 10, a: 2442, b: 2712, light: "day", place: "summit" },// L10 not 3 cm higher: its place changed (ghost stays, peak shifts)
  { id: 11, a: 2712, b: 2885, light: "day", place: "pasture" },// L11 Tenzin looks at his stone again
  { id: 12, a: 2885, b: 3135, light: "day", place: "pasture" },// L12 he had never left Nepal to see the sea (wide)
  { id: 13, a: 3135, b: TOTAL, light: "day", place: "pasture" },// L13 ...but a piece of the ancient sea was in his hand (the sea rises)
];
/** crossfades (frames) at place / light changes */
export const XFADE: Record<number, number> = { 3: 30, 4: 30, 5: 30, 8: 30, 9: 30, 10: 24, 11: 30 };
export const FLASH_AT = 410, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: smooth((f - (s.a - x / 2) + 1) / (x + 1)) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story events (seconds, from words.json) ----------------
export const EV = {
  bhukamp: 2.58, khisak: 5.3, pairon: 7.78, uthna: 9.12, plate: 12.38, paas: 15.08, atak: 17.02, dabav: 18.74,
  baksa: 23.06, dhakel: 23.44, bholu: 24.64, baith: 27.02, nahiHilta: 28.92, achanak: 30.26, slide: 30.78,
  achanak2: 34.08, nikal: 34.78, bhukamp2: 37.1, dakshin: 38.54, ooncha: 41.98, nahi: 42.38, jagah: 43.7,
  patthar: 46.16, dekhta: 47.04, samudra: 48.64, nepal: 50.36, lekin: 52.36, samudra2: 52.64, tukda: 54.92, haath: 56.24,
};
/** camera tremor amplitude (0..1) for the quake / release beats */
export const quakeK = (id: number, t: number) => {
  const hit = (t0: number, d: number) => (t >= t0 ? Math.max(0, 1 - (t - t0) / d) : 0);
  return id === 1 ? hit(EV.bhukamp - 0.03, 1.6) : id === 9 ? hit(EV.bhukamp2 - 0.03, 1.5) : id === 8 ? hit(EV.achanak2 - 0.03, 0.9) : id === 7 ? 0.5 * hit(EV.slide - 0.03, 0.4) : 0;
};
// map (shot 3): already collided, the range up; India keeps pressing north on "paas"
export const CONTACT = 1.2;
export const indiaZ = (t: number) => CONTACT - 1.5 - 0.3 * smooth((t - EV.plate) / 3.2);
export const foldUp = (t: number) => 1 + 0.05 * smooth((t - EV.paas) / 1.0);
export const arrowK = (t: number) => smooth((t - EV.plate + 0.05) / 0.5);
/** the block: folded; on "achanak" (shot 8) the stored stress lets go: a sudden extra lift */
export const blockC = (id: number, t: number) => id === 8 ? 1 + 0.16 * smooth((t - EV.achanak2 + 0.03) / 0.2) : 1;
export const pressK = (id: number, t: number) => id === 4 ? smooth((t - EV.atak + 0.05) / 0.45) * (1 + 0.15 * smooth((t - EV.dabav) / 1.2))
  : id === 8 ? 1.15 * (1 - smooth((t - EV.achanak2) / 0.3)) : 0;
/** Tenzin's box: a strain jiggle, then the sudden slide on "khisak" */
export const crateX = (t: number) => CRATE[0] + (t > EV.nahiHilta - 0.3 && t < EV.slide ? 0.012 * Math.sin(t * 47) : 0) + 0.85 * smooth((t - EV.slide + 0.04) / 0.22);
/** Tenzin behind the box (side view, pushing +x); he lurches after it when it gives */
export const tenzinX = (t: number) => crateX(t) - 0.5 - 0.17 - 0.3 * smooth((t - EV.slide - 0.06) / 0.25) * (1 - smooth((t - EV.slide - 0.7) / 0.6)) + 0.3 * smooth((t - EV.slide - 0.06) / 0.25);
/** shot 10: the summit set slides south-west (exaggerated) on "jagah badli"; a ghost stays where it was */
export const sumShift = (t: number) => 5 * smooth((t - EV.jagah + 0.1) / 0.6);
/** the ancient sea rising round Tenzin at the end (height of its surface above the pasture) */
export const pastSea = (t: number) => 2.7 * smooth((t - EV.samudra2 + 0.05) / 1.5);
// unused in Bhaag 5 (kept so world.ts builds the summit + lift sets)
export const seaUp = (_t: number) => -50;
export const liftY = (_t: number) => 0;
export const doorsAt = (_t: number) => 0;
export const glowK = (_id: number, _t: number) => 0;
// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 48)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
/** push-in factor since f0 (exponential creep: ~rate per frame at 60 fps) */
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const bez = (a: V3, c: V3, b: V3, s: number): V3 => { const r = 1 - s; return [0, 1, 2].map((i) => r * r * a[i] + 2 * s * r * c[i] + s * s * b[i]) as V3; };
/** orbit a point: angle (rad) around +y, radius, height */
const orbit = (c: V3, ang: number, rad: number, h: number): V3 => [c[0] + Math.sin(ang) * rad, c[1] + h, c[2] + Math.cos(ang) * rad];

const M = (x: number, y: number, z: number): V3 => [MAP[0] + x, MAP[1] + y, MAP[2] + z];
const B = (x: number, y: number, z: number): V3 => [BLK[0] + x, BLK[1] + y, BLK[2] + z];
const SU = (x: number, y: number, z: number): V3 => [SUM[0] + x, SUM[1] + y, SUM[2] + z];
/** add a tremor to a shot */
const shake = (c: Shot, id: number, f: number, amp: number): Shot => {
  const t = T(f), k = quakeK(id, t); if (k <= 0) return c;
  const j = (n: number) => k * amp * Math.sin(t * 61 + n * 2.1) * Math.sin(t * 37 + n);
  return { ...c, pos: add(c.pos, [j(1), j(2), j(3)]), roll: (c.roll ?? 0) + 0.012 * j(4) / Math.max(amp, 1e-3) };
};
// shot 1: high over the range, slow push toward Everest; it shakes on "bhukamp"; the SW arrow on "khisak"
const S1 = (f: number): Shot => shake(dolly([110, 1930, -2450], [EVT[0], EVT[1] - 80, EVT[2]], pushK(f, 0, 0.0007), { fov: 40 }), 1, f, 9);
// shot 2: from Tenzin's boots on the ground, tilt and rise to his face
const S2 = (f: number): Shot => { const u = glide((f - 410) / 230);
  return dolly(lerp3([TZ[0] + 0.35, 0.22, TZ[2] + 1.5], [TZ[0] + 0.6, 1.62, TZ[2] + 2.8], u), lerp3([TZ[0], 0.12, TZ[2]], [TZ[0], 1.45, TZ[2]], u), pushK(f, 600, 0.0015), { fov: 40 }); };
// shot 3: the map from the south, low behind India: the arrow; India presses north
const S3 = (f: number) => dolly(M(10, 16, 70), M(0, 1.5, 2), pushK(f, 668, 0.0012), { fov: 42 });
// shot 4: the folded block, front three-quarter, slow push while the press arrows squeeze it
const S4 = (f: number): Shot => { const u = glide((f - 969) / 267), a = 0.25 - 0.3 * u; return { pos: B(Math.sin(a) * 19.5, 5.0, Math.cos(a) * 19.5), look: B(0, 3.6, 0), fov: 42 }; };
// shots 5-7: the box. Side-on MS of Tenzin pushing -> wider for Bholu sitting -> low, the slide
const CR = (f: number): Shot => {
  const t = T(f), cx = (CRATE[0] + 82.0) / 2;
  if (f < 1472) return dolly([cx - 0.45, 1.05, CRATE[2] + 4.2], [cx - 0.55, 0.75, CRATE[2]], pushK(f, 1236, 0.0009), { fov: 40 });
  if (f < 1688) return dolly([cx + 0.35, 1.25, CRATE[2] + 5.6], [cx + 0.45, 0.7, CRATE[2] - 0.6], pushK(f, 1472, 0.0008), { fov: 42 });
  return shake(dolly([cx + 0.2, 0.75, CRATE[2] + 4.4], [cx + 0.2, 0.6, CRATE[2]], pushK(f, 1688, 0.0009), { fov: 42 }), 7, f, 0.05);
  void t;
};
// shot 8: the block again, closer; the jerk on "achanak"
const S8 = (f: number): Shot => shake(dolly(B(-3, 5, 15), B(0.3, 3.8, 0), pushK(f, 1903, 0.0012), { fov: 42 }), 8, f, 0.35);
// shot 9: Everest from a new angle, the quake, the arrow SW
const S9 = (f: number): Shot => shake(dolly([330, 1900, -2550], [EVT[0], EVT[1] - 90, EVT[2]], pushK(f, 2145, 0.0008), { fov: 40 }), 9, f, 9);
// shot 10: the summit set, side-on wide: an up arrow (crossed out), then the peak shifts and a ghost stays
const S10 = (f: number) => dolly(SU(-10, 30, 115), SU(-5, 20, 0), pushK(f, 2430, 0.0005), { fov: 36 });
// shot 11: Tenzin looks at his stone again (CU push)
const S11 = (f: number) => dolly([80.95, 1.62, -18.9], [TZ[0], 1.62, TZ[2]], pushK(f, 2697, 0.0014), { fov: 36 });
// shots 12-13: golden hour. Crane up and back to the wide valley (never left Nepal), then back down to him:
// the sea rises round him, the camera ends close on the stone in his hand
const S12 = (f: number): Shot => { const u = glide((f - 2870) / 265);
  return { pos: lerp3([81.2, 1.8, -18.6], [87.5, 7.5, -6.5], u), look: lerp3([TZ[0], 1.5, TZ[2]], [TZ[0] - 2, 2.5, TZ[2] - 12], u), fov: 40 + 6 * u }; };
const S13 = (f: number): Shot => { const u = glide((f - 3120) / 240), w = glide((f - 3270) / 200);
  const p = lerp3([87.5, 7.5, -6.5], [81.0, 1.7, -19.2], u), l = lerp3([TZ[0] - 2, 2.5, TZ[2] - 12], [TZ[0], 1.45, TZ[2]], u);
  return { pos: lerp3(p, [80.62, 1.42, -20.35], w), look: lerp3(l, [TZ[0] + 0.12, 1.28, TZ[2]], w), fov: 46 - 8 * u }; };

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 410, s: S2 }], 3: [{ f: 653, s: S3 }], 4: [{ f: 969, s: S4 }], 5: [{ f: 1221, s: CR }],
  6: [{ f: 1221, s: CR }], 7: [{ f: 1221, s: CR }], 8: [{ f: 1903, s: S8 }], 9: [{ f: 2145, s: S9 }], 10: [{ f: 2430, s: S10 }],
  11: [{ f: 2697, s: S11 }], 12: [{ f: 2870, s: S12 }], 13: [{ f: 3120, s: S13 }],
};

// ---------------- thumbnail mode (inputProps { thumb: ThumbDef }): one designed still, fixed camera + lens + extra cast ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbYak = { x: number; y?: number; z: number; right?: boolean; mode?: string; sit?: boolean; head?: number; scale?: number };
export type ThumbDef = { coast?: boolean; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; yaks?: ThumbYak[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const tz = (): V3 => [TZ[0], 1.55, TZ[2]];
const crf = (): V3 => [CRATE[0], 0.7, CRATE[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 410, cInf: 8, focus: tz },
  { f: 668, cInf: 6, focus: () => M(0, 1.5, 0) },
  { f: 984, cInf: 5 },
  { f: 1236, cInf: 9, focus: crf },
  { f: 1918, cInf: 5 },
  { f: 2160, cInf: 0 },
  { f: 2442, cInf: 2 },
  { f: 2712, cInf: 11, focus: tz },
  { f: 2885, dur: 200, cInf: 3, focus: tz },
  { f: 3135, dur: 260, cInf: 10, focus: tz },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

// ---------------- the cut-away block (block-local metres: x -3.5..3.5, layers y 0..3.5, sea surface y 5) ----------------
export const BLOCK = { hw: 3.5, top: 3.5, sea: 5, hz: 2 };
export const blockX = (x: number, c: number) => x * (1 - 0.3 * c);
export const blockLift = (xs: number, c: number) =>
  c * (2.8 * Math.exp(-(((xs - 0.2) / 1.4) ** 2)) + 1.3 * Math.exp(-(((xs + 2) / 0.8) ** 2)) + 1.0 * Math.exp(-(((xs - 2.1) / 0.7) ** 2)) + 0.15 * Math.sin(xs * 3));
export const blockY = (x: number, y: number, c: number) => y + blockLift(blockX(x, c), c) * Math.pow(Math.max(0, y) / BLOCK.top, 0.7);
/** fossils inside the layers (block-local rest x, y) */
export const BLOCK_FOSSILS: [number, number][] = [[-2.4, 2.9], [-0.6, 2.3], [0.9, 3.05], [2.3, 1.6], [-1.6, 1.05], [0.3, 0.6], [1.6, 2.55]];
