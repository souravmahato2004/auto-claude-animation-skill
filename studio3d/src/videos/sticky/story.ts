import { getInputProps } from "remotion";
// "The glue that failed" (the sticky note) — English channel. Timeline + cameras, timed to
// projects/2026-12-06_sticky-note-en/timing/words.json (VO WikiBrad Eleven v4, speed 1.0, 55.0 s). 60 fps.
export const FPS = 60;
export const TOTAL = 3330;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places (world.ts builds them, far apart) ----------------
export const LAB: V3 = [5000, 0, 0];        // 1968 lab / office: bench along the back wall, a corkboard + a plain wall for the notes
export const CH: V3 = [0, 0, 10000];        // a church: pews, stained glass, choir stand
export const MIC: V3 = [0, 0, -20000];      // close-up of the glue: bubbles between two sheets
export const PIT: V3 = [-5000, 0, 0];       // a ball pit
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Place = "lab" | "church" | "micro" | "pit";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 140, light: "day", place: "lab" },        // a glue so bad it couldn't hold anything
  { id: 2, a: 140, b: 330, light: "day", place: "lab" },      // ...became a best-selling office product
  { id: 3, a: 330, b: 720, light: "day", place: "lab" },      // 1968, Minnesota: Spencer Silver tries a super-strong glue
  { id: 4, a: 720, b: 1150, light: "day", place: "lab" },     // so weak: a paper sticks, then peels off. Again and again.
  { id: 5, a: 1150, b: 1390, light: "day", place: "lab" },    // nobody can find a use for it. For five years.
  { id: 6, a: 1390, b: 1740, light: "day", place: "church" }, // Art Fry: his bookmarks fall out of his hymn book
  { id: 7, a: 1740, b: 2070, light: "day", place: "church" }, // he dabs the glue on paper: it stays, and peels off clean
  { id: 8, a: 2070, b: 2290, light: "golden", place: "lab" }, // why does a failed glue work so well?
  { id: 9, a: 2290, b: 2575, light: "night", place: "micro" },// tiny bubbles: only their tops touch the page
  { id: 10, a: 2575, b: 2830, light: "day", place: "pit" },   // like a ball pit: you climb right out
  { id: 11, a: 2830, b: 3150, light: "day", place: "lab" },   // the launch flopped; free pads; people were hooked
  { id: 12, a: 3150, b: TOTAL, light: "day", place: "lab" },  // the failed glue became the sticky note
];
export const XFADE: Record<number, number> = { 4: 18, 5: 18, 6: 24, 7: 18, 8: 24, 9: 24, 10: 24, 11: 24, 12: 24 };
export const FLASH_AT = 330, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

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
  glue: 0.18, bad: 0.76, hold: 1.64, anything: 1.86, became: 2.36, best: 3.3, office: 3.9, ever: 4.68,
  y1968: 5.88, minnesota: 7.18, silver: 8.44, m3: 9.12, trying: 9.84, invent: 10.24, strong: 11.12, glue2: 11.46,
  instead: 12.68, weak: 14.22, paper: 14.94, sticks: 15.28, peels: 15.94, off: 16.54, again: 17.18, again2: 18.1,
  nobody: 19.5, use: 21.24, five: 22.34, years: 22.74,
  then: 23.58, art: 24.66, fry: 24.92, problem: 25.62, bookmarks: 26.52, falling: 27.22, hymn: 28.24,
  dabs: 29.8, silvers: 30.18, scrap: 31.44, paper2: 31.86, stays: 32.72, peels2: 33.58, clean: 34.12,
  why: 35.06, fails: 35.96, gluing: 36.64, well: 37.6,
  see: 38.54, glue3: 39.44, tiny: 40.12, bubbles: 40.46, only: 41.32, tops: 41.7, touch: 42.12, page: 42.56,
  ball: 43.48, pit: 43.66, top: 44.56, balls: 44.8, touch2: 45.1, climb: 45.96, out: 46.42,
  first: 47.78, launch: 48.08, flopped: 48.38, gave: 50.04, free: 50.48, pads: 50.72, people: 51.54, hooked: 52.14,
  failed: 53.0, became2: 53.62, post: 54.28, note: 54.74,
};
const T = (f: number) => f / FPS;
/** the hanging paper on the lab board: shot 4 sticks / peels (0 = on, 1 = peeled) */
export const peelAt = (t: number) => {
  const evs: [number, number][] = [[EV.sticks, 0], [EV.peels, 1], [EV.again - 0.05, 0], [EV.again + 0.35, 1], [EV.again2 - 0.1, 0], [EV.again2 + 0.3, 1]];
  let v = 1; for (const [te, s] of evs) if (t >= te) v = s;
  let last = -9; for (const [te] of evs) if (t >= te) last = te;
  const k = Math.min(1, (t - last) / 0.22);
  const prev = (() => { let p = 1; for (const [te, s] of evs) if (te < last) p = s; return p; })();
  return prev + (v - prev) * smooth(k);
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
const LB = (x: number, y: number, z: number): V3 => add(LAB, [x, y, z]);
const CB = (x: number, y: number, z: number): V3 => add(CH, [x, y, z]);
const MI = (x: number, y: number, z: number): V3 => add(MIC, [x, y, z]);
const PB = (x: number, y: number, z: number): V3 => add(PIT, [x, y, z]);
// lab: Silver stands at LB(1.0, 0, -1.4); the note wall/corkboard is on the back wall at x -2.8..0
const S1 = (f: number) => dolly(LB(-1.1, 1.75, -1.6), LB(-1.4, 1.75, -4.9), pushK(f, 0, 0.0016), { fov: 40 });
const S2 = (f: number): Shot => { const u = glide((f - 140) / 190); return { pos: lerp3(LB(-1.4, 1.9, -1.2), LB(-1.4, 2.0, 1.4), u), look: LB(-1.4, 2.0, -4.9), fov: 44 }; };
const S3 = (f: number): Shot => { const u = glide((f - 330) / 390); return { pos: lerp3(LB(0.6, 2.2, 7.5), LB(0.8, 1.8, 4.8), u), look: LB(0.6, 1.3, -2), fov: 44 }; };
const S4 = (f: number) => dolly(LB(0.9, 1.6, 2.8), LB(-0.1, 1.45, -3.0), pushK(f, 720, 0.0006), { fov: 44 });
const S5 = (f: number) => dolly(LB(0.6, 1.8, 6.4), LB(0.6, 1.4, -1.5), pushK(f, 1150, 0.0010), { fov: 44 });
const S6 = (f: number) => dolly(CB(0.4, 1.7, 5.0), CB(0.0, 1.5, 0.0), pushK(f, 1390, 0.0012), { fov: 44 });
const S7 = (f: number) => dolly(CB(0.15, 1.45, 1.2), CB(0.0, 1.25, 0.0), pushK(f, 1740, 0.0008), { fov: 40 });
const S8 = (f: number) => dolly(LB(0.6, 2.2, 7.0), LB(0.6, 1.6, -2), pushK(f, 2070, 0.0014), { fov: 44 });
const S9 = (f: number) => dolly(MI(0, 0.2, 13), MI(0, 0, 0), pushK(f, 2290, 0.0010), { fov: 44 });
const S10 = (f: number) => dolly(PB(0.6, 2.0, 5.6), PB(0, 0.9, 0), pushK(f, 2575, 0.0012), { fov: 44 });
const S11 = (f: number) => dolly(LB(0.6, 1.8, 6.8), LB(0.6, 1.3, -1.5), pushK(f, 2830, 0.0010), { fov: 44 });
const S12 = (f: number): Shot => { const u = glide((f - 3150) / 180); return { pos: lerp3(LB(-0.8, 1.8, 2.6), LB(-0.9, 1.95, 4.4), u), look: LB(-1.1, 1.7, -3.5), fov: 44 }; };

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 140, s: S2 }], 3: [{ f: 330, s: S3 }], 4: [{ f: 711, s: S4 }], 5: [{ f: 1141, s: S5 }], 6: [{ f: 1378, s: S6 }],
  7: [{ f: 1731, s: S7 }], 8: [{ f: 2058, s: S8 }], 9: [{ f: 2278, s: S9 }], 10: [{ f: 2563, s: S10 }], 11: [{ f: 2818, s: S11 }], 12: [{ f: 3138, s: S12 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 4 }, { f: 140, cInf: 3 }, { f: 330, cInf: 2 }, { f: 720, cInf: 3 }, { f: 1150, cInf: 2 }, { f: 1390, cInf: 3 },
  { f: 1740, cInf: 5 }, { f: 2070, cInf: 2 }, { f: 2290, cInf: 1 }, { f: 2575, cInf: 3 }, { f: 2830, cInf: 2 }, { f: 3150, cInf: 3 },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
