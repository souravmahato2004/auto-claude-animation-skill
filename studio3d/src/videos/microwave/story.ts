import { getInputProps } from "remotion";
// "The melted chocolate bar" (the microwave oven) — English channel. Timeline + cameras, timed to
// projects/2026-12-06_microwave-en/timing/words.json (VO WikiBrad Eleven v4, speed 1.0, 47.6 s). 60 fps.
export const FPS = 60;
export const TOTAL = 2916;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places (world.ts builds them, far apart) ----------------
export const LAB: V3 = [5000, 0, 0];        // 1945 lab: bench along the back wall (z -3.2..-2.2), the magnetron at LAB(0, 0.95, -2.7)
export const KIT: V3 = [5000, 0, 5000];     // a kitchen (evening): counter along the back, the microwave oven on it
export const MIC: V3 = [0, 0, -20000];      // inside the food: water molecules in front of a warm backdrop
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const MAG: V3 = add(LAB, [0, 0.95, -2.7]);   // the magnetron on the bench
export const SPENCER_AT: V3 = add(LAB, [1.3, 0, -1.2]);
export const OVEN_AT: V3 = add(KIT, [2.4, 0.97, -2.2]);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Place = "lab" | "kitchen" | "micro";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 168, light: "day", place: "lab" },          // a chocolate bar melts in an engineer's pocket
  { id: 2, a: 168, b: 380, light: "night", place: "kitchen" },  // ...and it changes every kitchen on Earth
  { id: 3, a: 380, b: 676, light: "day", place: "lab" },        // 1945, Percy Spencer tests magnetrons (radar)
  { id: 4, a: 676, b: 930, light: "day", place: "lab" },        // next to a running magnetron, he feels something sticky
  { id: 5, a: 930, b: 1160, light: "day", place: "lab" },       // the chocolate has melted; the room isn't hot
  { id: 6, a: 1160, b: 1392, light: "day", place: "lab" },      // popcorn near the tube: it pops all over the lab
  { id: 7, a: 1392, b: 1626, light: "day", place: "lab" },      // an egg shakes and explodes in a colleague's face
  { id: 8, a: 1626, b: 1860, light: "golden", place: "lab" },   // how can invisible waves cook without fire?
  { id: 9, a: 1860, b: 2140, light: "night", place: "micro" },  // microwaves make the water in food wiggle
  { id: 10, a: 2140, b: 2390, light: "night", place: "kitchen" },// rub your hands fast: warm; every molecule does that
  { id: 11, a: 2390, b: 2640, light: "day", place: "lab" },     // the first oven: taller than a man, heavier than a piano
  { id: 12, a: 2640, b: TOTAL, light: "night", place: "kitchen" },// today it fits on your counter: one melted snack
];
export const XFADE: Record<number, number> = { 4: 18, 6: 18, 7: 18, 8: 24, 9: 24, 10: 24, 11: 24, 12: 24 };
export const FLASH_AT = 380, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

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
  choc: 0.2, melts: 0.86, pocket: 2.12, changes: 3.12, kitchen: 4.04, earth: 4.68,
  y1945: 6.44, spencer: 7.92, testing: 8.62, magnetrons: 8.98, tubes: 10.04, radar: 10.78,
  standing: 12.32, running: 13.04, magnetron: 13.26, feels: 14.22, sticky: 14.88,
  choc2: 15.96, pocket2: 16.72, melted: 17.28, room: 18.36, hot: 18.9,
  holds: 19.74, popcorn: 19.98, near: 20.86, pop: 21.9, lab: 22.92,
  egg: 24.24, shakes: 24.96, explodes: 25.62, colleague: 26.44, face: 26.88,
  how: 27.96, invisible: 28.42, waves: 28.88, cook: 29.32, fire: 30.48,
  see: 31.16, microwaves: 31.84, water: 32.7, food: 33.28, wiggle: 33.74, billions: 34.16, second: 35.34,
  rub: 35.9, hands: 36.32, fast: 36.58, warm: 37.42, every: 38.0, molecule: 38.76, that: 39.64,
  first: 40.4, oven: 41.1, taller: 41.62, man: 42.26, heavier: 42.72, piano: 43.38,
  today: 44.18, fits: 44.64, counter: 45.1, because: 45.92, melted2: 46.8, snack: 47.16,
};
const T = (f: number) => f / FPS;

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
const LB = (x: number, y: number, z: number): V3 => add(LAB, [x, y, z]);
const KT = (x: number, y: number, z: number): V3 => add(KIT, [x, y, z]);
const MI = (x: number, y: number, z: number): V3 => add(MIC, [x, y, z]);
// 1: close on Spencer's chest + face, the chocolate in his shirt pocket
const S1 = (f: number) => dolly(LB(1.5, 1.35, 1.7), LB(1.3, 1.2, -1.2), pushK(f, 0, 0.0016), { fov: 40 });
// 2: the kitchen: the microwave on the counter lights up + dings
const S2 = (f: number) => dolly(KT(1.4, 1.45, 1.5), KT(2.4, 1.2, -2.2), pushK(f, 168, 0.0014), { fov: 42 });
// 3: the lab wide, easing in
const S3 = (f: number): Shot => { const u = glide((f - 380) / 296); return { pos: lerp3(LB(-0.6, 2.5, 9.5), LB(0.2, 2.0, 6.4), u), look: LB(0.4, 1.3, -2), fov: 44 }; };
// 4: Spencer by the running magnetron
const S4 = (f: number) => dolly(LB(-0.2, 1.5, 3.0), LB(1.2, 1.3, -1.8), pushK(f, 676, 0.0012), { fov: 44 });
// 5: the pocket close-up
const S5 = (f: number) => dolly(LB(1.42, 1.1, 0.3), LB(1.3, 1.02, -1.2), pushK(f, 930, 0.0008), { fov: 40 });
// 6: popcorn by the tube
const S6 = (f: number) => dolly(LB(-0.4, 1.6, 2.6), LB(0.8, 1.2, -2.0), pushK(f, 1160, 0.0010), { fov: 44 });
// 7: the egg + the colleague
const S7 = (f: number) => shakeAt(dolly(LB(1.6, 1.6, 3.2), LB(2.4, 1.3, -1.8), pushK(f, 1392, 0.0010), { fov: 44 }), f, EV.explodes * FPS / FPS, 0.06, 0.5);
// 8: golden lab, the question
const S8 = (f: number) => dolly(LB(0, 2.3, 7.5), LB(0.6, 1.6, -2), pushK(f, 1626, 0.0014), { fov: 44 });
// 9: inside the food
const S9 = (f: number) => dolly(MI(0, 0.3, 13), MI(0, 0, 0), pushK(f, 1860, 0.0012), { fov: 44 });
// 10: the kid rubbing hands
const S10 = (f: number) => dolly(KT(-0.6, 1.35, 2.7), KT(-0.8, 1.15, -0.6), pushK(f, 2140, 0.0012), { fov: 44 });
// 11: the giant first oven beside Spencer, tilt up a little on "taller"
const S11 = (f: number): Shot => { const u = glide((f - 2390) / 250); return { pos: lerp3(LB(-0.4, 1.5, 6.0), LB(-0.6, 1.8, 5.2), u), look: lerp3(LB(-1.0, 1.2, -1.6), LB(-1.0, 1.5, -1.6), u), fov: 44 }; };
// 12: the kitchen: a small oven on the counter, pull back
const S12 = (f: number): Shot => { const u = glide((f - 2640) / 276); return { pos: lerp3(KT(1.9, 1.5, 1.4), KT(1.4, 1.8, 3.6), u), look: lerp3(KT(2.3, 1.2, -2.0), KT(1.6, 1.25, -1.6), u), fov: 44 }; };

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 168, s: S2 }], 3: [{ f: 380, s: S3 }], 4: [{ f: 667, s: S4 }], 5: [{ f: 930, s: S5 }], 6: [{ f: 1151, s: S6 }],
  7: [{ f: 1383, s: S7 }], 8: [{ f: 1614, s: S8 }], 9: [{ f: 1848, s: S9 }], 10: [{ f: 2128, s: S10 }], 11: [{ f: 2378, s: S11 }], 12: [{ f: 2628, s: S12 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 4 }, { f: 168, cInf: 4 }, { f: 380, cInf: 2 }, { f: 676, cInf: 3 }, { f: 930, cInf: 5 }, { f: 1160, cInf: 3 },
  { f: 1392, cInf: 3 }, { f: 1626, cInf: 2 }, { f: 1860, cInf: 1 }, { f: 2140, cInf: 4 }, { f: 2390, cInf: 2 }, { f: 2640, cInf: 3 },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
