import { getInputProps } from "remotion";
// "Himalaya Mein Samundar – Bhaag 3": timeline + cameras, timed to projects/2026-12-04_himalaya-samundar-bhaag3/timing/words.json
// (VO take A, 56.84 s; video = VO + 1 s hold). 60 fps. The collision on the map, a cut-away block of seabed rock that folds
// up out of the sea, Tenzin's carpet demo (with Bholu lifted on a "little Himalaya"), erosion revealing the fossil, Everest.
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
export const RUG = { x0: 59.3, x1: 63.85, z: -31.25, w: 2 }; // Tenzin's carpet on the pasture: +x end against the strata boulder

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Place = "aerial" | "village" | "walk" | "pasture" | "sea" | "map" | "block";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 320, light: "day", place: "block" },      // L1 hook: how did seabed rock become Nepal's mountains? (block folds up)
  { id: 2, a: 320, b: 634, light: "day", place: "map" },      // L2 5-6 crore years ago the collision began
  { id: 3, a: 634, b: 846, light: "day", place: "map" },      // L3 not sudden: crores of years (time-lapse, range grows)
  { id: 4, a: 846, b: 1064, light: "day", place: "block" },   // L4 pressure builds (arrows)
  { id: 5, a: 1064, b: 1318, light: "day", place: "block" },  // L5 the layers bend and rise
  { id: 6, a: 1318, b: 1501, light: "day", place: "pasture" },// L6 Tenzin lays a carpet
  { id: 7, a: 1501, b: 1706, light: "day", place: "pasture" },// L7 pushes the ends inward
  { id: 8, a: 1706, b: 1958, light: "day", place: "pasture" },// L8 folds rise
  { id: 9, a: 1958, b: 2231, light: "day", place: "pasture" },// L9 Bholu came to sit: a little Himalaya under him
  { id: 10, a: 2231, b: 2429, light: "day", place: "block" }, // L10 the same happened to the rocks
  { id: 11, a: 2429, b: 2728, light: "day", place: "pasture" },// L11 erosion: the fossil appears in the boulder
  { id: 12, a: 2728, b: 2990, light: "day", place: "block" }, // L12 the sea didn't rise, its floor did
  { id: 13, a: 2990, b: 3194, light: "day", place: "aerial" },// L13 the real surprise: Everest's summit
  { id: 14, a: 3194, b: TOTAL, light: "day", place: "pasture" },// L14 how did sea creatures' marks get up there?
];
/** crossfades (frames) at place changes */
export const XFADE: Record<number, number> = { 2: 24, 4: 30, 6: 30, 10: 30, 11: 30, 12: 30, 13: 24, 14: 30 };
export const FLASH_AT = 320, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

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
  takkar: 9.5, achanak: 11.08, dabav: 16.72, mudne: 20.12, upar: 21.06, kaleen: 23.96, dhakel: 27.78, silvat: 30.4, bholu: 32.64,
  himalaya: 36.04, katav: 43.4, fossil: 44.12, nahi: 46.8, uthi: 49.56, everest: 51.84, kaise: 55.72,
};
/** India's north edge (z, map-local): closes the last gap and touches Asia on "takkar", then keeps pressing */
export const CONTACT = 1.2;
export const indiaZ = (t: number) => t >= EV.takkar ? CONTACT - 0.9 * smooth((t - EV.takkar) / 1.6) - 0.6 * smooth((t - 10.6) / 3.5) : CONTACT + 7 * Math.pow((EV.takkar - t) / EV.takkar, 1.2);
/** the squeezed-up range on the map (0..1): starts at the collision, grows through shot 3 (time-lapse) */
export const foldUp = (t: number) => 0.25 * smooth((t - EV.takkar) / 1.0) + 0.75 * smooth((t - 10.8) / 3.2);
export const arrowK = (_t: number) => 0;
/** the block's fold (0..1) at time t of shot id */
export const blockC = (id: number, t: number) => {
  if (id === 1) return smooth((t - 0.6) / 4.2);
  if (id === 4) return 0.12 * smooth((t - EV.dabav) / 1.2);
  if (id === 5) return 0.12 + 0.88 * smooth((t - EV.mudne + 0.3) / 1.6);
  return 1;
};
/** pressure arrows on the block (0..1) */
export const pressK = (id: number, t: number) => id === 4 ? smooth((t - 14.4) / 0.6) : id === 5 ? 1 - smooth((t - 20.6) / 0.8) : 0;
/** the carpet: unrolled length (0..1), push (0..1), side folds (0..1), the centre fold under Bholu (0..1) */
export const rugAt = (t: number) => ({
  unroll: smooth((t - EV.kaleen + 0.1) / 0.9),
  push: smooth((t - EV.dhakel + 0.15) / 1.6) * 0.75 + 0.25 * smooth((t - 35.8) / 0.8),
  side: smooth((t - EV.silvat + 0.15) / 1.2),
  mid: smooth((t - EV.himalaya + 0.05) / 0.7),
});
export const RUG_P = { mid: 0.5, a: 0.2, b: 0.8 }; // fold centres along the carpet (0 = Tenzin's end, 1 = boulder end)
/** height of the carpet at fraction s (0..1 along its rest length) */
export const rugH = (s: number, r: ReturnType<typeof rugAt>) =>
  0.26 * r.side * (Math.exp(-(((s - RUG_P.a) / 0.09) ** 2)) + Math.exp(-(((s - RUG_P.b) / 0.08) ** 2))) + 0.5 * r.mid * Math.exp(-(((s - RUG_P.mid) / 0.16) ** 2));
/** world x of fraction s of the carpet (the boulder end stays, Tenzin's end slides in) */
export const rugX = (s: number, r: ReturnType<typeof rugAt>) => RUG.x1 - (RUG.x1 - RUG.x0) * (1 - s) * (1 - 0.24 * r.push);
/** erosion: the spiral appears in the boulder face (0..1) */
export const revealK = (t: number) => smooth((t - EV.katav + 0.1) / 1.4);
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
// shot 1: the block under the sea; slow arc while its layers fold up through the surface
const S1 = (f: number): Shot => {
  const u = glide(f / 330), a = 0.5 - 0.35 * u;
  return { pos: B(Math.sin(a) * 20, 4.6 + 1.6 * u, Math.cos(a) * 20), look: B(0, 3.2 + 0.6 * u, 0), fov: 40 };
};
// shot 2: three-quarter view of India meeting Asia; small shake on "takkar"
const S2 = (f: number): Shot => {
  const t = T(f), sh = t >= EV.takkar ? Math.max(0, 1 - (t - EV.takkar) / 0.45) : 0, k = pushK(f, 308, 0.0009);
  const j = (n: number) => sh * 0.35 * Math.sin(t * 61 + n * 2.1) * Math.sin(t * 37 + n);
  const b = dolly(M(36, 26, 40), M(1, 0.5, 1), k, { fov: 42 });
  return { ...b, pos: add(b.pos, [j(1), j(2), j(3)]) };
};
// shot 3: lower, closer, slowly sliding along the growing range (time-lapse)
const S3 = (f: number): Shot => {
  const u = glide((f - 622) / 224);
  return { pos: lerp3(M(30, 15, 26), M(-16, 16, 28), u), look: lerp3(M(4, 2, -3), M(-2, 2.4, -3), u), fov: 42 };
};
// shots 4-5: the block, front three-quarter; push-in as it folds
const S4 = (f: number) => dolly(B(5, 4.6, 19.5), B(0, 2.6, 0), pushK(f, 831, 0.0006), { fov: 40 });
const S5 = (f: number): Shot => { const u = glide((f - 1064) / 254), a = 0.32 - 0.5 * u; return { pos: B(Math.sin(a) * 19, 4.4 + 0.8 * u, Math.cos(a) * 19), look: B(0, 2.9 + 0.8 * u, 0), fov: 40 }; };
// shots 6-9: the carpet against the boulder
const RC = (RUG.x0 + RUG.x1) / 2;
const S6 = (f: number) => dolly([RC - 0.4, 3.4, RUG.z + 13.5], [RC - 0.4, 0.7, RUG.z], pushK(f, 1303, 0.0007), { fov: 44 });
const S7 = (f: number) => dolly([RC - 0.9, 1.9, RUG.z + 10.5], [RC - 0.7, 0.75, RUG.z], pushK(f, 1501, 0.0008), { fov: 44 });
const S8 = (f: number) => dolly([RC - 0.5, 1.0, RUG.z + 10.5], [RC - 0.5, 0.6, RUG.z], pushK(f, 1706, 0.0009), { fov: 44 });
const S9 = (f: number) => dolly([RC + 0.1, 1.4, RUG.z + 10.6], [RC + 0.1, 0.9, RUG.z], pushK(f, 1958, 0.0012), { fov: 42 });
// shot 10: the folded block, push toward a fold with its fossils
const S10 = (f: number) => dolly(B(-3, 5, 12), B(0.3, 3.4, 0), pushK(f, 2216, 0.0016), { fov: 40 });
// shot 11: the boulder face: erosion reveals the spiral
const S11 = (f: number) => dolly(add(DECAL, [0.25, 0.4, 2.4]), DECAL, pushK(f, 2414, 0.0013), { fov: 38 });
// shot 12: low at the water line: the sea stays, the folded floor stands above it; tilt up
const S12 = (f: number): Shot => { const u = glide((f - 2713) / 277); return { pos: B(2.5, 5.05, 13), look: lerp3(B(0, 4.6, 0), B(0, 6.2, 0), u), fov: 42 }; };
// shot 13: up from the pasture toward the highest peak
const S13 = (f: number): Shot => {
  const u = glide((f - 2978) / 216);
  return { pos: bez([70, 6, -10], [90, 300, -500], [110, 2100, -1700], u), look: lerp3([120, 900, -4300], [150, 1750, -4300], u), fov: 44 - 4 * u };
};
// shot 14: Tenzin holds the stone up to the peaks; pull back, shock on "kaise"
const S14 = (f: number): Shot => {
  const u = glide((f - 3179) / 291);
  const pos = bez([TZ[0] + 0.7, 1.5, TZ[2] + 2.6], [TZ[0] + 1.3, 1.2, TZ[2] + 6], [TZ[0] + 0.7, 0.75, TZ[2] + 8.6], u);
  return { pos, look: lerp3([TZ[0], 1.75, TZ[2]], [TZ[0] + 0.2, 11, TZ[2] - 46], u), fov: 36 + 16 * u };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 308, s: S2 }], 3: [{ f: 622, s: S3 }], 4: [{ f: 831, s: S4 }], 5: [{ f: 1064, s: S5 }],
  6: [{ f: 1303, s: S6 }], 7: [{ f: 1501, s: S7 }], 8: [{ f: 1706, s: S8 }], 9: [{ f: 1958, s: S9 }], 10: [{ f: 2216, s: S10 }],
  11: [{ f: 2414, s: S11 }], 12: [{ f: 2713, s: S12 }], 13: [{ f: 2978, s: S13 }], 14: [{ f: 3179, s: S14 }],
};

// ---------------- thumbnail mode (inputProps { thumb: ThumbDef }): one designed still, fixed camera + lens + extra cast ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbYak = { x: number; y?: number; z: number; right?: boolean; mode?: string; sit?: boolean; head?: number; scale?: number };
export type ThumbDef = { cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; yaks?: ThumbYak[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const tz = (): V3 => [TZ[0], 1.65, TZ[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 5 },
  { f: 320, cInf: 7, focus: () => M(0, 0.6, 1) },
  { f: 846, cInf: 5 },
  { f: 1318, cInf: 8 },
  { f: 2231, cInf: 6 },
  { f: 2429, cInf: 13 },
  { f: 2728, cInf: 6 },
  { f: 2990, cInf: 0 },
  { f: 3194, cInf: 8, focus: tz },
  { f: 3270, dur: 160, cInf: 0, focus: tz },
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
