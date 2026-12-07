import { getInputProps } from "remotion";
// "Forest Man of India" (Jadav Payeng, Hindi channel). Timed to projects/2026-12-06_forest-man-hi/timing/words.json
// (VO Meher, Eleven v4, 50.3 s). 60 fps.
export const FPS = 60;
export const TOTAL = 3060;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places ----------------
export const ISL: V3 = [0, 0, 0];   // the sandbar island (ellipse 40 x 25 m) in the Brahmaputra; planting spot at the origin
export const G: V3 = [12, 0, 6];    // the forest glade (animals, the ending)
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 234, light: "day", place: "isl" },      // can one boy grow a whole forest?
  { id: 2, a: 234, b: 756, light: "day", place: "isl" },    // 1979, Assam: a sandbar in the Brahmaputra; Jadav, 16, arrives
  { id: 3, a: 756, b: 1086, light: "day", place: "isl" },   // snakes dead from the heat; not one tree for shade
  { id: 4, a: 1086, b: 1452, light: "day", place: "isl" },  // he plants twenty bamboo saplings, waters them daily
  { id: 5, a: 1452, b: 1650, light: "day", place: "isl" },  // people laughed
  { id: 6, a: 1650, b: 1980, light: "day", place: "isl" },  // years pass: one tree, a hundred, thousands
  { id: 7, a: 1980, b: 2286, light: "day", place: "isl" },  // each tree brings shade, moisture, seeds
  { id: 8, a: 2286, b: 2562, light: "day", place: "isl" },  // today: ~550 hectares, Molai forest
  { id: 9, a: 2562, b: 2790, light: "day", place: "isl" },  // elephants, deer, rhinos, even tigers
  { id: 10, a: 2790, b: TOTAL, light: "golden", place: "isl" }, // the Forest Man of India
];
export const XFADE: Record<number, number> = { 2: 18, 3: 18, 4: 18, 5: 18, 6: 24, 7: 18, 8: 18, 9: 18, 10: 24 };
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
  jangal: 2.64, ugaa: 3.0, assam: 5.66, brahm: 6.8, tapu: 8.76, solah: 9.4, jadav: 10.58, pahuncha: 11.34,
  ret: 12.86, saanp: 14.84, chhaya: 15.96, ped: 17.56,
  bees: 20.26, paudhe: 20.54, lagaye: 20.9, roz: 21.8, paani: 22.66,
  log: 24.32, hanse: 24.96, ugta: 27.12,
  saal: 27.6, beette: 28.6, ek: 29.68, sau: 30.6, sau2: 31.58, hazaron: 32.22,
  darasal: 33.1, chhaya2: 35.76, nami: 36.62, beej: 37.38,
  aaj: 38.24, ha550: 39.52, ghana: 41.16, molai: 41.54,
  haathi: 43.22, hiran: 43.9, gainde: 44.46, baagh: 45.28,
  duniya: 46.76, jadav2: 47.14, forest: 48.2, india: 49.54,
};
const T = (f: number) => f / FPS;
/** forest growth 0..1 (radius fraction from the planting spot) */
export const growAt = (id: number, t: number) => {
  if (id === 1) return 0.9 * smooth((t - EV.jangal) / 0.7);
  if (id < 6) return 0;
  if (id === 6) return 0.03 + 0.9 * smooth((t - EV.beette) / (EV.hazaron + 0.6 - EV.beette));
  return 1;
};
/** Jadav's age look: 0 boy, 1 grown man (moustache), 2 older (grey) */
export const ageAt = (id: number) => (id <= 5 ? 0 : id < 10 ? 1 : 2);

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
const VB = (x: number, y: number, z: number): V3 => add(ISL, [x, y, z]);
const S1 = (f: number) => dolly(VB(2.6, 1.5, 6.2), VB(0, 1.1, 0), pushK(f, 0, 0.0012), { fov: 44 });
const S2 = (f: number): Shot => { const u = glide((f - 234) / 522); return { pos: lerp3(VB(-62, 40, 92), VB(-24, 10, 44), u), look: lerp3(VB(0, 0, 10), VB(-6, 0, 27), u), fov: 44 }; };
const S3 = (f: number) => dolly(VB(2.8, 0.9, 5.2), VB(-0.2, 0.55, 0.4), pushK(f, 756, 0.0010), { fov: 44 });
const S4 = (f: number) => dolly(VB(-4.5, 2.0, 6.5), VB(0, 0.7, -0.4), pushK(f, 1086, 0.0008), { fov: 44 });
const S5 = (f: number) => dolly(VB(1.5, 1.7, 34.5), VB(6, 0.9, 28.5), pushK(f, 1452, 0.0010), { fov: 44 });
const S6 = (f: number): Shot => { const u = glide((f - 1650) / 330); return { pos: lerp3(VB(-40, 26, 52), VB(-32, 20, 42), u), look: VB(0, 2, 0), fov: 44 }; };
const S7 = (f: number) => dolly(VB(-1.6, 1.5, 7.6), VB(0.8, 1.9, 1.0), pushK(f, 1980, 0.0005), { fov: 46 });
const S8 = (f: number): Shot => { const u = glide((f - 2286) / 276); return { pos: lerp3(VB(-75, 58, 100), VB(-58, 44, 78), u), look: VB(0, 4, 0), fov: 44 }; };
const S9 = (f: number) => dolly(VB(12, 1.9, 16.5), VB(12, 1.3, 5.8), pushK(f, 2562, 0.0008), { fov: 46 });
const S10 = (f: number): Shot => { const u = glide((f - 2790) / 270); return { pos: lerp3(VB(12, 1.6, 12.2), VB(12, 10, 24), u), look: lerp3(VB(12, 1.3, 8), VB(12, 3, 3), u), fov: 44 }; };
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 225, s: S2 }], 3: [{ f: 747, s: S3 }], 4: [{ f: 1077, s: S4 }], 5: [{ f: 1443, s: S5 }],
  6: [{ f: 1638, s: S6 }], 7: [{ f: 1971, s: S7 }], 8: [{ f: 2277, s: S8 }], 9: [{ f: 2553, s: S9 }], 10: [{ f: 2778, s: S10 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 3 }, { f: 234, cInf: 0.5 }, { f: 756, cInf: 3 }, { f: 1086, cInf: 2 }, { f: 1452, cInf: 2 },
  { f: 1650, cInf: 0.5 }, { f: 1980, cInf: 2 }, { f: 2286, cInf: 0.5 }, { f: 2562, cInf: 2 }, { f: 2790, cInf: 2 },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
