import { getInputProps } from "remotion";
// "Shakuntala Devi: the Human Computer" (Hindi channel). Timed to projects/2026-12-06_shakuntala-hi/timing/words.json
// (VO Meher, Eleven v4, 42.3 s). 60 fps.
export const FPS = 60;
export const TOTAL = 2580;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places ----------------
export const HALL: V3 = [0, 0, 0];      // Imperial College hall, 1980: stage, the computer (x 1.2..3.6), the board on the back wall
export const LON: V3 = [300, 0, 0];     // a London street: buildings, clock tower, a red bus
export const HOME: V3 = [600, 0, 0];    // India: school gate (x 600) + the home courtyard with cards (x 620)
export const NUM: V3 = [900, 0, 0];     // the number space: one big number breaks into small parts
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 240, light: "day", place: "hall" },      // can a human calculate faster than a computer?
  { id: 2, a: 240, b: 384, light: "day", place: "lon" },     // 1980, London
  { id: 3, a: 384, b: 606, light: "day", place: "hall" },    // a computer picked two 13-digit numbers
  { id: 4, a: 606, b: 792, light: "day", place: "hall" },    // in front sat India's Shakuntala Devi
  { id: 5, a: 792, b: 1050, light: "day", place: "hall" },   // in just 28 seconds she said the full 26-digit answer
  { id: 6, a: 1050, b: 1296, light: "day", place: "hall" },  // correct; a Guinness World Record
  { id: 7, a: 1296, b: 1470, light: "day", place: "home" },  // she never went to school
  { id: 8, a: 1470, b: 1700, light: "day", place: "home" },  // at three she remembered every card
  { id: 9, a: 1700, b: 2010, light: "night", place: "num" }, // big numbers broken into small parts, patterns
  { id: 10, a: 2010, b: 2184, light: "day", place: "hall" }, // the world called her the Human Computer
  { id: 11, a: 2184, b: TOTAL, light: "golden", place: "hall" }, // the computer needed power; she needed one chance
];
export const XFADE: Record<number, number> = { 2: 18, 3: 18, 4: 18, 5: 18, 6: 18, 7: 24, 8: 18, 9: 24, 10: 24, 11: 18 };
export const FLASH_AT = -100, FLASH = [0];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: smooth((f - (s.a - x / 2) + 1) / (x + 1)) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story events (seconds, words.json) ----------------
export const EV = {
  computer: 1.2, tez: 2.24, hisab: 2.6, y1980: 4.12, london: 5.56,
  comp2: 6.88, n13: 7.66, ank: 8.32, do: 8.96, chune: 9.56,
  saamne: 10.18, bharat: 11.32, shakuntala: 12.14,
  sirf: 13.3, s28: 13.76, second: 14.12, poora: 15.2, jawab: 15.6, bol: 15.9, d26: 16.5, ank26: 16.78,
  sahi: 19.0, guinness: 20.24, record: 20.96,
  hairani: 21.7, school: 23.58, nahi: 24.04,
  teen: 24.62, umr: 25.8, taash: 26.44, patta: 27.24, yaad: 27.6,
  kehte: 28.44, bade: 29.78, number: 30.12, chhote: 30.62, tukdon: 31.08, tod: 31.56, pattern: 32.44, pehchaan: 32.84,
  duniya: 33.68, naam: 34.98, human: 35.66, computer3: 36.08,
  comp4: 36.6, bijli: 37.9, chahiye: 38.28, shak2: 39.04, bas: 40.76, ek: 41.26, mauka: 41.62,
};
const T = (f: number) => f / FPS;
export const NUM_A = "7,686,369,774,870", NUM_B = "2,465,099,745,779", ANSWER = "18,947,668,177,995,426,462,773,730";
/** board state: how many chars of A, B and the answer are shown, and the tick */
export const boardAt = (id: number, t: number) => {
  const a = id < 3 ? 0 : id === 3 ? Math.round(17 * Math.max(0, Math.min(1, (t - EV.chune + 0.6) / 0.9))) : 17;
  const ans = id < 5 ? 0 : id === 5 ? Math.round(34 * Math.max(0, Math.min(1, (t - EV.poora) / (EV.ank26 + 0.4 - EV.poora)))) : 34;
  return { a, ans, tick: id >= 6 && (id > 6 || t >= EV.sahi - 0.05) };
};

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
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const shakeAt = (c: Shot, f: number, t0: number, amp: number, dur = 1): Shot => {
  const t = T(f), k = t >= t0 ? Math.max(0, 1 - (t - t0) / dur) : 0; if (k <= 0) return c;
  const j = (n: number) => k * amp * Math.sin(t * 61 + n * 2.1) * Math.sin(t * 37 + n);
  return { ...c, pos: add(c.pos, [j(1), j(2), j(3)]) };
};
const H = (x: number, y: number, z: number): V3 => add(HALL, [x, y, z]);
const L = (x: number, y: number, z: number): V3 => add(LON, [x, y, z]);
const M = (x: number, y: number, z: number): V3 => add(HOME, [x, y, z]);
const N = (x: number, y: number, z: number): V3 => add(NUM, [x, y, z]);
const S1 = (f: number) => dolly(H(0.4, 1.6, 4.6), H(0.5, 1.5, -3), pushK(f, 0, 0.0008), { fov: 44 });
const S2 = (f: number): Shot => { const u = glide((f - 240) / 144); return { pos: lerp3(L(-5, 1.6, 17), L(-3.5, 2.4, 15), u), look: L(0, 6, -10), fov: 46 }; };
const S3 = (f: number) => dolly(H(1.0, 2.0, 2.2), H(1.0, 2.6, -6), pushK(f, 384, 0.0008), { fov: 44 });
const S4 = (f: number) => dolly(H(-1.2, 1.5, 1.2), H(-1.2, 1.35, -2.6), pushK(f, 606, 0.0010), { fov: 44 });
const S5 = (f: number) => dolly(H(-0.1, 2.1, 4.0), H(0.5, 2.5, -5), pushK(f, 792, 0.0006), { fov: 46 });
const S6 = (f: number): Shot => { const u = glide((f - 1050) / 246); return { pos: lerp3(H(0, 2.6, 6.0), H(0, 3.4, 8.0), u), look: H(0, 2.2, -4), fov: 46 }; };
const S7 = (f: number) => dolly(M(2.4, 1.3, 2.0), M(0, 1.3, -5), pushK(f, 1296, 0.0008), { fov: 44 });
const S8 = (f: number) => dolly(M(20.0, 1.4, 6.4), M(20.0, 1.0, 0), pushK(f, 1470, 0.0010), { fov: 44 });
const S9 = (f: number) => dolly(N(0, 2.6, 8.6), N(0, 2.6, 0), pushK(f, 1700, 0.0006), { fov: 44 });
const S10 = (f: number) => dolly(H(-1.2, 1.45, 2.4), H(-1.2, 1.5, -2.6), pushK(f, 2010, 0.0012), { fov: 44 });
const S11 = (f: number): Shot => { const u = glide((f - 2184) / 396); return { pos: lerp3(H(0.1, 1.8, 5.8), H(-0.1, 1.6, 4.8), u), look: H(-0.1, 1.5, -3.4), fov: 44 }; };
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 231, s: S2 }], 3: [{ f: 375, s: S3 }], 4: [{ f: 597, s: S4 }], 5: [{ f: 783, s: S5 }], 6: [{ f: 1041, s: S6 }],
  7: [{ f: 1284, s: S7 }], 8: [{ f: 1461, s: S8 }], 9: [{ f: 1688, s: S9 }], 10: [{ f: 1998, s: S10 }], 11: [{ f: 2175, s: S11 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 2 }, { f: 240, cInf: 1 }, { f: 384, cInf: 1.5 }, { f: 606, cInf: 3 }, { f: 792, cInf: 1.5 }, { f: 1050, cInf: 1 },
  { f: 1296, cInf: 2 }, { f: 1470, cInf: 3 }, { f: 1700, cInf: 1 }, { f: 2010, cInf: 3 }, { f: 2184, cInf: 2 },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
