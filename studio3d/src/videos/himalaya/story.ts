import { getInputProps } from "remotion";
// "Himalaya Mein Samundar – Bhaag 1": timeline + cameras, timed to projects/2026-12-04_himalaya-samundar-bhaag1/timing/words.json
// (VO take A, 60.03 s; video = VO + ~1 s hold). 60 fps (owner's standard). One smooth move per shot where possible
// (owner feedback: no judder, no vertical bob), crossfades at place/time changes, an 8-frame white flash after the hook.
export const FPS = 60;
export const TOTAL = 3662;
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

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Place = "aerial" | "village" | "walk" | "pasture" | "sea";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 353, light: "day", place: "aerial" },        // L1 hook: peaks -> the spiral in the rock
  { id: 2, a: 353, b: 564, light: "day", place: "village" },     // L2 Tenzin at home, Mustang
  { id: 3, a: 564, b: 792, light: "day", place: "walk" },        // L3 walking out with Bholu
  { id: 4, a: 792, b: 1038, light: "day", place: "pasture" },    // L4 notices the stone
  { id: 5, a: 1038, b: 1290, light: "day", place: "pasture" },   // L5 spiral macro
  { id: 6, a: 1290, b: 1584, light: "day", place: "pasture" },   // L6 who carved this up here?
  { id: 7, a: 1584, b: 1896, light: "day", place: "pasture" },   // L7 Bholu only wants grass
  { id: 8, a: 1896, b: 2091, light: "day", place: "pasture" },   // L8 no human made it
  { id: 9, a: 2091, b: 2334, light: "day", place: "sea" },       // L9 a sea creature's fossil
  { id: 10, a: 2334, b: 2571, light: "day", place: "sea" },      // L10 its shell looked like a snail's
  { id: 11, a: 2571, b: 2850, light: "day", place: "pasture" },  // L11 hoofprint in wet mud dries
  { id: 12, a: 2850, b: 3102, light: "day", place: "pasture" },  // L12 the same way, rocks keep the marks
  { id: 13, a: 3102, b: 3344, light: "day", place: "sea" },      // L13 but if it lived in the sea,
  { id: 14, a: 3344, b: TOTAL, light: "day", place: "pasture" }, // L14 how did the sea get up here?
];
/** crossfades (frames) at place/time changes */
export const XFADE: Record<number, number> = { 9: 30, 11: 24, 12: 36, 13: 30, 14: 30 };
export const FLASH_AT = 353, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: smooth((f - (s.a - x / 2) + 1) / (x + 1)) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story events (seconds, from words.json; reactions land 2 f early) ----------------
export const EV = {
  tenzinName: 6.96, notice: 15.86, sochta: 22.18, oonchai: 23.84, bholuGrass: 26.64, insaan: 33.32, khur: 45.1, kaise: 59.26,
};
/** walk on the village lane (shot 3): Tenzin's x at time t */
export const walkX = (t: number) => 10 + 1.15 * (t - 9.2);
/** Bholu through the mud (shot 11): body x at time t (front hoof reaches PRINT at EV.khur) */
export const mudX = (t: number) => PRINT[0] - 0.62 + 0.95 * (t - EV.khur);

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

// shot 1: ONE continuous move: high over the valley (peaks ahead) -> curving down the slope -> the spiral in the boulder
const S1 = (f: number): Shot => {
  const s = glide(f / 272), r = clamp01((f - 272) / 81);
  const end = add(DECAL, [0.35, 0.18, 1.55]), end2 = add(DECAL, [0.3, 0.12, 1.2]);
  const pos = s < 1 ? bez([150, 120, 230], [95, 22, 40], end, s) : lerp3(end, end2, smooth(r));
  const look = lerp3([40, 160, -1600], DECAL, glide(f / 250));
  return { pos, look, fov: 46 - 10 * s, roll: 0.05 * Math.sin(Math.PI * s) };
};
// shot 2: Tenzin at his door, MS, slow push-in; mountains + village behind
const S2 = (f: number) => dolly([3.2, 1.55, 6.6], [0.35, 1.5, -1.6], pushK(f, 353, 0.0016), { fov: 38 });
// shot 3: side tracking on the lane (camera rides with Tenzin)
const S3 = (f: number): Shot => { const x = walkX(T(f)); return { pos: [x + 0.95, 1.4, 11.2], look: [x + 1.0, 1.15, 1.2], fov: 44 }; };
// shot 4: low by the stone, the stone soft in the foreground, Tenzin above it; small push on "pattthar"
const S4a = (f: number) => dolly([80.75, 0.5, -17.2], [80.3, 1.08, -21.7], pushK(f, 792, 0.0009), { fov: 50 });
const S4b = (f: number) => dolly([80.68, 0.55, -17.7], [80.28, 1.12, -21.7], pushK(f, 940, 0.0012), { fov: 47 });
// shot 5: macro over the stone, a slow quarter orbit
const S5 = (f: number): Shot => {
  const u = (f - 1038) / 252, a = 0.55 - 0.55 * u;
  return { pos: orbit([FOS[0], 0.12, FOS[2]], a, 0.52 - 0.06 * u, 0.42 - 0.04 * u), look: [FOS[0], 0.13, FOS[2]], fov: 38, roll: 0.03 };
};
// shot 6: Tenzin holds the stone up; the camera arcs from his right to his left, revealing the peaks
const S6 = (f: number): Shot => {
  const u = glide((f - 1290) / 294), a = 0.42 - 0.8 * u;
  return { pos: orbit([TZ[0], 0, TZ[2]], a, 4.1 - 0.4 * u, 1.35), look: [TZ[0], 1.62, TZ[2]], fov: 40 };
};
// shot 7: Bholu chewing, snap zoom in then a creep
const BH: V3 = [BHOLU_P[0] + 0.62, 0.95, BHOLU_P[2]];
const S7 = (f: number): Shot => {
  const z = glide((f - 1584) / 16);
  return { ...dolly([BH[0] + 0.5, 1.05, BH[2] + 3.4], BH, pushK(f, 1600, 0.0012)), fov: 48 - 18 * z };
};
// shot 8: MS Tenzin with the stone, push-in; stronger push on "insaan ne nahi"
const S8 = (f: number) => dolly([80.95, 1.62, -18.9], [TZ[0], 1.62, TZ[2]], pushK(f, 1896, 0.001) * pushK(f, 1990, 0.0012), { fov: 36 });
// shots 9-10, 13: the sea. Ammonite A swims along +x; camera dives in (9), orbits it (10), pulls back wide (13)
export const ammoA = (t: number): V3 => [SEA[0] - 2.4 + 0.32 * (t - 34.9), 2.3 + 0.12 * Math.sin(t * 1.3), SEA[2] - 5.6];
const S9 = (f: number): Shot => {
  const u = glide((f - 2060) / 274), A = ammoA(T(f));
  return { pos: lerp3(add(A, [-1.5, 1.6, 9.5]), add(A, [-0.5, 0.25, 3.2]), u), look: lerp3(add(A, [1.5, -0.6, 0]), add(A, [0.15, 0, 0]), u), fov: 42 };
};
const S10 = (f: number): Shot => {
  const u = (f - 2334) / 237, A = ammoA(T(f));
  return { pos: orbit(A, -0.15 + 0.7 * u, 2.9 - 0.25 * u, 0.25 - 0.3 * u), look: add(A, [0.1, 0, 0]), fov: 38, roll: -0.03 + 0.06 * u };
};
// shot 11: low side view of the mud; Bholu walks through and out of frame, then a glide down to the print
const S11a = (f: number) => dolly([PRINT[0] + 0.35, 0.95, PRINT[2] + 4.0], [PRINT[0] + 0.1, 0.55, PRINT[2]], pushK(f, 2571, 0.0007), { fov: 44 });
const S11b = (f: number) => dolly([PRINT[0] + 0.08, 1.05, PRINT[2] + 0.75], [PRINT[0], 0.01, PRINT[2] - 0.02], pushK(f, 2780, 0.0012), { fov: 36 });
// shot 12: the spiral in the boulder face, slow push (matches the print framing)
const S12 = (f: number) => dolly(add(DECAL, [0.12, 0.35, 1.3]), DECAL, pushK(f, 2832, 0.0011), { fov: 38 });
// shot 13: wide pull-back in the sea
const S13 = (f: number): Shot => {
  const u = glide((f - 3087) / 257), A = ammoA(T(f));
  return { pos: lerp3(add(A, [-0.6, 0.2, 2.6]), add(A, [-3.5, 1.8, 13]), u), look: lerp3(add(A, [0.1, 0, 0]), add(A, [1.5, 1.2, -4]), u), fov: 40 + 4 * u };
};
// shot 14: Tenzin holds the stone up to the peaks: MS -> big low pull-back, peaks fill the sky
const S14 = (f: number): Shot => {
  const u = glide((f - 3330) / 300), c = clamp01((f - 3630) / 32);
  const pos = bez([TZ[0] + 0.7, 1.5, TZ[2] + 2.6], [TZ[0] + 1.3, 1.2, TZ[2] + 6], [TZ[0] + 0.7, 0.75, TZ[2] + 8.6], u);
  const look = lerp3([TZ[0], 1.75, TZ[2]], [TZ[0] + 0.2, 11, TZ[2] - 46], u);
  return { pos: lerp3(pos, add(pos, [0, 0.02, -0.25]), c), look, fov: 36 + 16 * u };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }],
  2: [{ f: 353, s: S2 }],
  3: [{ f: 564, s: S3 }],
  4: [{ f: 792, s: S4a }, { f: 930, dur: 40, s: S4b }],
  5: [{ f: 1038, s: S5 }],
  6: [{ f: 1290, s: S6 }],
  7: [{ f: 1584, s: S7 }],
  8: [{ f: 1896, s: S8 }],
  9: [{ f: 2060, s: S9 }],
  10: [{ f: 2334, s: S10 }],
  11: [{ f: 2559, s: S11a }, { f: 2760, dur: 70, s: S11b }],
  12: [{ f: 2832, s: S12 }],
  13: [{ f: 3087, s: S13 }],
  14: [{ f: 3330, s: S14 }],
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
  { f: 0, cInf: 0 },
  { f: 230, dur: 60, cInf: 13 },                       // arriving at the spiral
  { f: 353, cInf: 9, focus: () => [HOME[0], 1.62, HOME[2]] },
  { f: 564, cInf: 0 },                                 // walk: sharp
  { f: 792, cInf: 10, focus: tz },                     // Tenzin sharp, the stone in front soft
  { f: 1038, cInf: 14 },                               // macro (focus = look)
  { f: 1290, cInf: 7, focus: tz },
  { f: 1584, cInf: 12 },                               // Bholu CU
  { f: 1896, cInf: 11, focus: tz },
  { f: 2091, cInf: 8 },                                // sea: soft distance (fog does most of it)
  { f: 2571, cInf: 6 },
  { f: 2760, dur: 70, cInf: 12 },
  { f: 2850, cInf: 13 },
  { f: 3102, cInf: 6 },
  { f: 3344, cInf: 8, focus: tz },
  { f: 3420, dur: 160, cInf: 0, focus: tz },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
