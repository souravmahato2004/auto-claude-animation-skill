import { getInputProps } from "remotion";
// "Himalaya Mein Samundar – Bhaag 4": timeline + cameras, timed to projects/2026-12-04_himalaya-samundar-bhaag4/timing/words.json
// (VO take A, 57.89 s; video = VO + 1 s hold). 60 fps. Everest's summit (a summit set + a geologist), its limestone with tiny
// fragments of sea creatures, the Ordovician seabed (crinoids, trilobites), Bholu and the two stones, a shell in a lift.
export const FPS = 60;
export const TOTAL = 3533;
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
export const RUG = { x0: 59.3, x1: 63.85, z: -31.25, w: 2 }; // Tenzin's carpet on the pasture: +x end against the strata boulder

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Place = "aerial" | "village" | "walk" | "pasture" | "sea" | "map" | "block" | "summit" | "lift";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 325, light: "day", place: "summit" },     // L1 hook: Everest's top rocks were once on the seabed (the sea rises over it)
  { id: 2, a: 325, b: 486, light: "day", place: "pasture" },  // L2 Tenzin's stone was just a glimpse
  { id: 3, a: 486, b: 790, light: "day", place: "aerial" },   // L3 Everest ~8,849 m (climb from the valley to the top)
  { id: 4, a: 790, b: 1025, light: "day", place: "summit" },  // L4 scientists examined the summit limestone
  { id: 5, a: 1025, b: 1313, light: "day", place: "summit" }, // L5 tiny fragments of sea creatures' skeletons
  { id: 6, a: 1313, b: 1596, light: "day", place: "sea" },    // L6 formed in the sea ~46 crore years ago (crinoids, trilobites)
  { id: 7, a: 1596, b: 1890, light: "day", place: "pasture" },// L7 far older than Tenzin's fossil
  { id: 8, a: 1890, b: 2170, light: "day", place: "pasture" },// L8 Bholu: both are just stones
  { id: 9, a: 2170, b: 2365, light: "day", place: "lift" },   // L9 put a shell in a lift
  { id: 10, a: 2365, b: 2600, light: "day", place: "lift" },  // L10 the lift goes up; the shell is still a shell
  { id: 11, a: 2600, b: 2861, light: "day", place: "block" }, // L11 the earth's forces lifted these rocks
  { id: 12, a: 2861, b: 3100, light: "day", place: "summit" },// L12 the marks of sea life are still inside them
  { id: 13, a: 3100, b: 3316, light: "day", place: "map" },   // L13 the collision that raised Everest so high
  { id: 14, a: 3316, b: TOTAL, light: "day", place: "map" },  // L14 ... has never stopped!
];
/** crossfades (frames) at place changes */
export const XFADE: Record<number, number> = { 3: 24, 4: 24, 6: 30, 7: 30, 9: 30, 11: 30, 12: 30, 13: 30 };
export const FLASH_AT = 325, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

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
  choti: 2.04, samudra: 3.5, jhalak: 7.18, meter: 11.92, jaach: 16.6, tukde: 21.28, purani: 30.0, pharak: 33.26, patthar: 35.36,
  lift: 38.16, upar: 40.02, pahunch: 40.36, pehchaan: 42.12, uthaya: 47.2, maujood: 50.9, takkar: 52.64, ruki: 56.88,
};
// map (shots 13-14): already collided, the range fully up; India keeps pressing north
export const CONTACT = 1.2;
export const indiaZ = (t: number) => CONTACT - 1.5 - 0.25 * smooth((t - 55.2) / 2.4);
export const foldUp = (t: number) => 1 + 0.06 * smooth((t - 55.4) / 2.2);
export const arrowK = (t: number) => smooth((t - 55.3) / 0.5);
/** the block's fold (shot 11 rises from flat) */
export const blockC = (_id: number, t: number) => smooth((t - 43.5) / 3.6);
export const pressK = (_id: number, _t: number) => 0;
/** the sea that rises over the summit in the hook (its height above the summit set's base) */
export const seaUp = (t: number) => 8 + 22 * smooth((t - EV.samudra + 0.4) / 1.6);
/** the lift car: height, doors (0 open .. 1 shut) */
export const liftY = (t: number) => 38 * smooth((t - 39.0) / 1.7);
export const doorsAt = (t: number) => t < 40.9 ? smooth((t - 38.85) / 0.4) : 1 - smooth((t - 40.9) / 0.5);
/** the fragments in the limestone light up */
export const glowK = (id: number, t: number) => id === 5 ? smooth((t - EV.tukde + 0.1) / 0.5) : id === 12 ? 0.6 + 0.4 * smooth((t - EV.maujood + 0.1) / 0.5) : 0;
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
// shot 1: a slow rising orbit round the summit; the ancient sea rises over it on "samudra"
const S1 = (f: number): Shot => {
  const u = glide(f / 330), a = 0.9 - 0.7 * u;
  return { pos: SU(Math.sin(a) * 46, 28 + 6 * u, Math.cos(a) * 46), look: SU(0, 21, 0), fov: 44 };
};
// shot 2: Tenzin with his stone, MS push
const S2 = (f: number) => dolly([80.95, 1.62, -18.9], [TZ[0], 1.5, TZ[2]], pushK(f, 325, 0.0012), { fov: 38 });
// shot 3: from the valley floor up and up to the highest peak (lands on its summit as the number ends)
const S3 = (f: number): Shot => {
  const u = glide((f - 474) / 300);
  return { pos: bez([75, 4, -14], [90, 420, -700], [125, 1900, -2050], u), look: lerp3([110, 700, -4300], [150, 1780, -4300], u), fov: 44 - 6 * u };
};
// shot 4: the geologist on the ledge by the limestone, MS, slow push
const S4 = (f: number) => dolly(add(LEDGE, [-0.15, 1.8, 6.9]), add(LEDGE, [-0.5, 1.2, 0]), pushK(f, 778, 0.0011), { fov: 40 });
// shot 5: macro on the limestone face: the fragments
const S5 = (f: number) => dolly(add(OUT, [0.15, 0.1, 2.3]), OUT, pushK(f, 1013, 0.0012), { fov: 40 });
// shot 6: the Ordovician seabed, low glide among the sea lilies
const S6 = (f: number): Shot => { const u = glide((f - 1298) / 298); return { pos: lerp3([SEA[0] - 4, 1.9, SEA[2] + 2.5], [SEA[0] + 1.5, 1.6, SEA[2] - 0.5], u), look: lerp3([SEA[0] - 1, 0.3, SEA[2] - 5], [SEA[0] + 2.5, 0.3, SEA[2] - 6], u), fov: 44 }; };
// shot 7: Tenzin realises his stone is the younger one: push in
const S7 = (f: number) => dolly([80.95, 1.62, -18.9], [TZ[0], 1.62, TZ[2]], pushK(f, 1581, 0.0011) * pushK(f, 1790, 0.0012), { fov: 36 });
// shot 8: low, side-on: Bholu sniffs the two stones
const S8 = (f: number) => dolly([LIME[0] - 0.45, 0.8, LIME[2] + 3.9], [LIME[0] - 0.45, 0.5, LIME[2]], pushK(f, 1875, 0.0009), { fov: 42 });
// shot 9: the lift car, front MS: the shell on its floor, the doors close
const S9 = (f: number) => dolly([LIFT[0] + 0.4, 1.35, LIFT[2] + 5.0], [LIFT[0], 1.0, LIFT[2]], pushK(f, 2155, 0.0011), { fov: 42 });
// shot 10: ride up beside the car, then swing to the front as the doors open at the top
const S10 = (f: number): Shot => {
  const t = T(f), y = liftY(t), u = glide((t - 40.5) / 1.2);
  const look = lerp3([LIFT[0], y + 0.4, LIFT[2]], [LIFT[0] - 0.2, y + 0.1, LIFT[2]], u);
  return dolly(lerp3([LIFT[0] + 4.5, y + 2.6, LIFT[2] + 7.5], [LIFT[0] + 2.2, y + 2.2, LIFT[2] + 4.6], u), look, pushK(f, 2480, 0.0016), { fov: 44 - 2 * u });
};
// shot 11: the block, front three-quarter, slow arc while it rises
const S11 = (f: number): Shot => { const u = glide((f - 2585) / 276), a = 0.32 - 0.5 * u; return { pos: B(Math.sin(a) * 19, 4.4 + 0.8 * u, Math.cos(a) * 19), look: B(0, 2.9 + 0.8 * u, 0), fov: 40 }; };
// shot 12: the limestone face -> pull back to the summit, the geologist and the sky
const S12 = (f: number): Shot => { const u = glide((f - 2846) / 254); return { pos: lerp3(add(OUT, [0.2, 0.2, 1.4]), add(OUT, [4, 4, 16]), u), look: lerp3(OUT, add(OUT, [0.8, 1.2, 0]), u), fov: 38 + 4 * u }; };
// shot 13: wide three-quarter over the collision zone and the range
const S13 = (f: number) => dolly(M(36, 24, 40), M(1, 1.5, 0), pushK(f, 3085, 0.0008), { fov: 42 });
// shot 14: lower, from the south behind India: the arrow; a tremor on "ruki hi nahi"
const S14 = (f: number): Shot => {
  const t = T(f), sh = t >= EV.ruki - 0.05 ? Math.max(0, 1 - (t - EV.ruki + 0.05) / 0.7) : 0;
  const j = (n: number) => sh * 0.3 * Math.sin(t * 61 + n * 2.1) * Math.sin(t * 37 + n);
  const b = dolly(M(10, 16, 70), M(0, 1.5, 2), pushK(f, 3316, 0.0013), { fov: 42 });
  return { ...b, pos: add(b.pos, [j(1), j(2), j(3)]), roll: 0.01 * j(4) };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 325, s: S2 }], 3: [{ f: 474, s: S3 }], 4: [{ f: 778, s: S4 }], 5: [{ f: 1013, s: S5 }],
  6: [{ f: 1298, s: S6 }], 7: [{ f: 1581, s: S7 }], 8: [{ f: 1875, s: S8 }], 9: [{ f: 2155, s: S9 }], 10: [{ f: 2365, s: S10 }],
  11: [{ f: 2585, s: S11 }], 12: [{ f: 2846, s: S12 }], 13: [{ f: 3085, s: S13 }], 14: [{ f: 3316, s: S14 }],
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
  { f: 0, cInf: 3 },
  { f: 325, cInf: 9, focus: tz },
  { f: 486, cInf: 0 },
  { f: 790, cInf: 8, focus: () => add(LEDGE, [0, 1.5, 0]) },
  { f: 1025, cInf: 13 },
  { f: 1313, cInf: 8 },
  { f: 1596, cInf: 11, focus: tz },
  { f: 1890, cInf: 10 },
  { f: 2170, cInf: 7 },
  { f: 2600, cInf: 5 },
  { f: 2861, cInf: 12 },
  { f: 2950, dur: 140, cInf: 4 },
  { f: 3100, cInf: 6, focus: () => M(0, 1.5, 0) },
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
