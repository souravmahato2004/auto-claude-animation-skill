import { getInputProps } from "remotion";
// "Gadha aur chor" (folk tale, Hindi channel). Timed to projects/2026-12-06_gadha-chor-hi/timing/words.json
// (VO Meher, Eleven v4, 47.7 s). 60 fps.
export const FPS = 60;
export const TOTAL = 2880;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places ----------------
export const SQ: V3 = [0, 0, 0];      // Sonpur square: Mukhiya's house NW (-6,-6), Dadi's dark hut NE (6,-5), door facing +z
export const INT: V3 = [300, 0, 0];   // inside the dark hut
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 222, light: "day", place: "sq" },      // how can a donkey catch a thief?
  { id: 2, a: 222, b: 582, light: "day", place: "sq" },    // Mukhiya's silver plate stolen; five suspects
  { id: 3, a: 582, b: 798, light: "day", place: "sq" },    // Gauri Dadi: my donkey is magic
  { id: 4, a: 798, b: 1044, light: "night", place: "in" }, // in the dark hut, the thief who pulls its tail, it brays
  { id: 5, a: 1044, b: 1350, light: "day", place: "sq" },  // all five went in one by one; it never brayed
  { id: 6, a: 1350, b: 1584, light: "day", place: "sq" },  // everyone laughed: Dadi's magic failed
  { id: 7, a: 1584, b: 1770, light: "day", place: "sq" },  // Dadi: show me your hands
  { id: 8, a: 1770, b: 2052, light: "day", place: "sq" },  // four had black hands; only Bhola's clean
  { id: 9, a: 2052, b: 2412, light: "night", place: "in" },// soot on the tail; the thief never touched it
  { id: 10, a: 2412, b: 2604, light: "day", place: "sq" }, // Bhola bowed and returned the plate
  { id: 11, a: 2604, b: TOTAL, light: "golden", place: "sq" }, // not a magic donkey: a wise Dadi
];
export const XFADE: Record<number, number> = { 2: 24, 3: 18, 4: 18, 5: 18, 6: 18, 7: 18, 8: 18, 9: 24, 10: 24, 11: 24 };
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
  gadha: 0.42, chor: 1.5, pakad: 2.34,
  sonpur: 3.72, mukhiya: 4.56, thali: 5.78, chori: 6.1, shak: 7.3, paanch: 8.22,
  dadi: 10.44, boli: 10.68, gadha2: 11.82, jaadui: 12.2,
  andheri: 13.38, chor2: 14.78, poonch: 15.4, kheech: 15.7, rain: 16.82,
  paancho: 17.54, andar: 19.44, par: 20.22, nahi: 21.86,
  sab: 22.72, hase: 24.02, jadu: 25.34, fail: 25.74,
  boli3: 27.08, haath: 28.78, dikhao: 29.02,
  chaar: 29.76, kaale: 30.98, sirf: 31.84, bhola: 32.42, saaf: 33.24,
  darasal: 34.5, poonch2: 35.98, kalikh: 36.5, chor3: 37.9, dar: 38.46, chui: 39.46, nahi2: 39.98,
  bhola2: 40.66, jhuka: 41.56, thali2: 42.08, lauta: 42.44,
  gadha4: 43.4, nahi3: 44.48, jaadui3: 45.42, dadi5: 46.2, samajh: 46.85,
};
/** the five suspects' line (x, z); Bhola is index 3 */
const T = (f: number) => f / FPS;
export const SUS: [number, number][] = [[-2.3, 0.8], [-1.15, 1.0], [0.0, 0.8], [1.15, 1.0], [2.3, 0.8]];
export const BHOLA = 3;
/** tail soot 0..1 (shot 9 Dadi rubs it on; from then on it is black in the hut) */
export const sootAt = (id: number, t: number) => (id === 9 ? smooth((t - EV.kalikh + 0.3) / 1.2) : 0);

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
const Q = (x: number, y: number, z: number): V3 => add(SQ, [x, y, z]);
const I = (x: number, y: number, z: number): V3 => add(INT, [x, y, z]);
const S1 = (f: number) => dolly(Q(5.0, 1.15, 3.2), Q(7.0, 0.95, -2.3), pushK(f, 0, 0.0012), { fov: 44 });
const S2 = (f: number): Shot => { const u = smooth((f / FPS - 6.7) / 1.5); return { pos: lerp3(Q(-0.9 + 0.1 * glide((f - 222) / 180), 1.35, 3.6), Q(0.0, 2.0, 10.4), u), look: lerp3(Q(-0.95, 1.05, -1.6), Q(0.0, 1.0, -0.3), u), fov: 44 }; };
const S3 = (f: number) => dolly(Q(5.4, 1.3, 3.9), Q(5.8, 1.0, -1.6), pushK(f, 582, 0.0010), { fov: 44 });
const S4 = (f: number) => dolly(I(0.2, 1.05, 4.8), I(0.65, 0.85, -0.3), pushK(f, 798, 0.0012), { fov: 44 });
const S5 = (f: number) => dolly(Q(1.0, 1.9, 6.6), Q(5.6, 1.2, -2.2), pushK(f, 1044, 0.0006), { fov: 44 });
const S6 = (f: number) => dolly(Q(-0.3, 1.6, 10.2), Q(-0.3, 1.1, 0.4), pushK(f, 1350, 0.0008), { fov: 44 });
const S7 = (f: number) => dolly(Q(3.5, 1.2, 2.6), Q(4.5, 1.15, -1.6), pushK(f, 1584, 0.0010), { fov: 44 });
const S8 = (f: number): Shot => { const u = glide((f - 1770) / 282); return { pos: lerp3(Q(0.0, 1.5, 9.4), Q(1.0, 1.25, 5.0), u), look: lerp3(Q(0.0, 1.0, 0.8), Q(1.15, 1.05, 0.8), u), fov: 44 }; };
const S9 = (f: number) => dolly(I(0.7, 1.2, 5.6), I(0.55, 0.85, -0.2), pushK(f, 2052, 0.0008), { fov: 44 });
const S10 = (f: number) => dolly(Q(-0.5, 1.3, 5.0), Q(-1.0, 1.1, -0.1), pushK(f, 2412, 0.0010), { fov: 44 });
const S11 = (f: number): Shot => { const u = glide((f - 2604) / 276); return { pos: lerp3(Q(4.6, 1.25, 2.6), Q(3.0, 3.4, 9.5), u), look: lerp3(Q(5.6, 1.0, -1.8), Q(4.0, 1.4, -3.0), u), fov: 44 }; };
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 210, s: S2 }], 3: [{ f: 573, s: S3 }], 4: [{ f: 789, s: S4 }], 5: [{ f: 1035, s: S5 }], 6: [{ f: 1341, s: S6 }],
  7: [{ f: 1575, s: S7 }], 8: [{ f: 1761, s: S8 }], 9: [{ f: 2040, s: S9 }], 10: [{ f: 2400, s: S10 }], 11: [{ f: 2592, s: S11 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 3 }, { f: 222, cInf: 1 }, { f: 582, cInf: 3 }, { f: 798, cInf: 3 }, { f: 1044, cInf: 2 }, { f: 1350, cInf: 2 },
  { f: 1584, cInf: 3 }, { f: 1770, cInf: 2 }, { f: 2052, cInf: 3 }, { f: 2412, cInf: 3 }, { f: 2604, cInf: 2 },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
