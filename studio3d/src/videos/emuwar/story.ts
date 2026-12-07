import { getInputProps } from "remotion";
// "The Emu War" (Western Australia, 1932) — English channel. Timeline + cameras, timed to
// projects/2026-12-06_emu-war-en/timing/words.json (VO WikiBrad Eleven v4, speed 1.0, 55.5 s). 60 fps.
export const FPS = 60;
export const TOTAL = 3372;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places (world.ts builds them, far apart) ----------------
export const FARM: V3 = [0, 0, 0];          // wheat farm: field (z < -3.5) behind a fence along z = -3, open dry grass in front
export const KIT: V3 = [5000, 0, 5000];     // a farmhouse kitchen: a table where the marbles spill
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Place = "farm" | "kitchen";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 234, light: "day", place: "farm" },        // soldiers with machine guns ... to fight birds
  { id: 2, a: 234, b: 400, light: "day", place: "farm" },      // and the birds win
  { id: 3, a: 400, b: 700, light: "day", place: "farm" },      // 1932, Western Australia: 20,000 emus storm the farms
  { id: 4, a: 700, b: 1000, light: "day", place: "farm" },     // they eat the crops, smash fences; farmers ask for help
  { id: 5, a: 1000, b: 1290, light: "day", place: "farm" },    // the army: Major Meredith, two machine guns, 10,000 bullets
  { id: 6, a: 1290, b: 1600, light: "day", place: "farm" },    // take aim; the emus split up and sprint away at 50 km/h
  { id: 7, a: 1600, b: 1840, light: "day", place: "farm" },    // a gun on a truck; too bumpy, nobody can aim
  { id: 8, a: 1840, b: 2100, light: "day", place: "farm" },    // pulls out, comes back, pulls out again; the emus stay
  { id: 9, a: 2100, b: 2310, light: "golden", place: "farm" }, // how does a flock of birds beat an army?
  { id: 10, a: 2310, b: 2580, light: "day", place: "farm" },   // not one big group: they scatter into tiny ones
  { id: 11, a: 2580, b: 2830, light: "day", place: "kitchen" },// spilled marbles: grab one, ten roll away
  { id: 12, a: 2830, b: 3040, light: "day", place: "farm" },   // Meredith: they could face machine guns like tanks
  { id: 13, a: 3040, b: TOTAL, light: "golden", place: "farm" },// the Emu War; the emus never knew
];
export const XFADE: Record<number, number> = { 3: 18, 4: 18, 5: 18, 6: 18, 9: 24, 10: 24, 11: 24, 12: 24, 13: 24 };
export const FLASH_AT = 400, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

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
  soldiers: 1.02, guns: 2.16, birds: 3.0, win: 5.4,
  y1932: 6.88, australia: 8.2, emus: 10.28, storm: 10.76,
  eat: 12.36, crops: 12.7, smash: 13.24, fences: 13.86, farmers: 15.58, help: 16.4,
  army: 17.62, sends: 17.86, meredith: 18.5, two: 19.14, guns2: 19.62, ten: 20.22, bullets: 21.04,
  aim: 22.34, split: 23.8, sprint: 24.48, fifty: 25.28, km: 25.64,
  mount: 26.98, gun: 27.3, truck: 27.78, but: 28.14, bumpy: 29.26, nobody: 29.86, aim2: 30.32,
  pulls: 31.46, comes: 32.22, back: 32.46, pulls2: 33.1, stay: 34.82,
  how: 35.92, flock: 36.68, beat: 37.5, army2: 37.92,
  see: 38.82, group: 40.72, scatter: 41.5, tiny: 42.18,
  ever: 43.18, catch: 43.7, spilled: 43.94, marbles: 44.28, hand: 45.08, grab: 45.54, ten2: 46.44, roll: 46.74,
  meredith2: 47.64, face: 48.92, machine: 49.2, tanks: 50.12,
  history: 50.88, emuwar: 52.04, never: 53.98, knew: 54.44, war: 55.22,
};
const T = (f: number) => f / FPS;

// ---------------- the army truck (world draws it, cast seats a soldier on it) ----------------
export type TruckPose = { vis: boolean; x: number; z: number; yaw: number; dy: number; roll: number; gun: boolean };
const easeSeg = (t: number, t0: number, t1: number) => smooth((t - t0) / (t1 - t0));
export const truckAt = (id: number, t: number): TruckPose => {
  const off: TruckPose = { vis: false, x: 0, z: 0, yaw: 0, dy: 0, roll: 0, gun: false };
  if (id === 5) { const k = easeSeg(t, EV.army - 0.9, EV.army + 0.5); return { ...off, vis: true, x: -26 + 21.5 * k, z: 3.2, yaw: 0, dy: 0.02 * Math.sin(t * 30) * (1 - k) }; }
  if (id === 7) { const bump = t >= EV.but ? 1 : 0.15; return { vis: true, x: 14 - 5.2 * (t - 1600 / FPS), z: 0.5, yaw: Math.PI, dy: bump * (0.12 * Math.abs(Math.sin(t * 9)) + 0.05 * Math.abs(Math.sin(t * 23))), roll: bump * 0.06 * Math.sin(t * 7), gun: t >= EV.mount }; }
  if (id === 8) {
    let x = -2;
    if (t >= EV.pulls && t < EV.comes) x = -2 - 30 * easeSeg(t, EV.pulls, EV.comes - 0.05);
    else if (t >= EV.comes && t < EV.pulls2) x = -32 + 30 * easeSeg(t, EV.comes, EV.pulls2 - 0.1);
    else if (t >= EV.pulls2) x = -2 - 30 * easeSeg(t, EV.pulls2, EV.pulls2 + 0.9);
    const back = t >= EV.comes && t < EV.pulls2;
    return { vis: true, x, z: 1.5, yaw: back ? 0 : Math.PI, dy: 0.03 * Math.abs(Math.sin(t * 14)), roll: 0, gun: true };
  }
  if (id === 9) return { ...off, vis: true, x: 3.0, z: -2.0, yaw: Math.PI - 0.4, gun: true };
  return off;
};
/** the two ground guns: shots 1-2 (one, by the soldiers), 5 (pop in on "two"), 6 (aimed at the field) */
export const gunsAt = (id: number, t: number): { x: number; z: number; yaw: number; s: number }[] => {
  if (id === 1 || id === 2) return [{ x: -0.7, z: 1.2, yaw: -Math.PI * 0.83, s: 1 }];
  if (id === 5) { const k = (t0: number) => Math.min(1, Math.max(0.0001, smooth((t - t0 + 0.05) / 0.3)) * (1 + 0.15 * Math.sin(Math.min(1, Math.max(0, (t - t0) / 0.5)) * Math.PI))); return [{ x: 0.3, z: 4.6, yaw: Math.PI, s: k(EV.two) }, { x: 1.4, z: 4.6, yaw: Math.PI, s: k(EV.guns2) }]; }
  if (id === 6) return [{ x: 1.3, z: 3.6, yaw: -2.85, s: 1 }, { x: 2.5, z: 3.9, yaw: -2.85, s: 1 }];
  if (id === 12) return [{ x: 1.6, z: 1.2, yaw: Math.PI * 0.8, s: 1 }];
  return [];
};
/** spilled marbles on the kitchen table (shot 11): local x, z on the table top */
export const MARBLES = 16;
export const marbleAt = (i: number, t: number): [number, number] => {
  const h = (k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const grabbed = i === 0;
  const a = -1.2 + 2.4 * h(1), sp = 0.25 + 0.35 * h(2);
  const d1 = 0.08 + sp * (1 - Math.exp(-2.5 * Math.max(0, t - EV.spilled - 0.05 * h(3))));
  let x = -0.35 + Math.cos(a) * d1, z = Math.sin(a) * d1 * 0.8;
  if (!grabbed && i <= 10 && t > EV.ten2 - 0.1) { const d2 = 0.5 * (1 - Math.exp(-3 * (t - EV.ten2 + 0.1))), b = Math.atan2(z, x - 0.0); x += Math.cos(b) * d2; z += Math.sin(b) * d2 * 0.7; }
  if (t < EV.spilled) { x = -0.35 + 0.02 * Math.cos(i); z = 0.02 * Math.sin(i); }
  return [x, z];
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
const FM = (x: number, y: number, z: number): V3 => add(FARM, [x, y, z]);
const KT = (x: number, y: number, z: number): V3 => add(KIT, [x, y, z]);
const S1 = (f: number) => dolly(FM(-0.3, 1.6, 6.5), FM(-0.3, 1.15, 0.6), pushK(f, 0, 0.0014), { fov: 44 });
const S2 = (f: number) => dolly(FM(-0.2, 1.5, 6.6), FM(-0.2, 1.1, 1.2), pushK(f, 234, 0.0012), { fov: 44 });
const S3 = (f: number): Shot => { const u = glide((f - 400) / 300); return { pos: lerp3(FM(1.5, 3.0, 10), FM(1.0, 2.4, 7), u), look: FM(-1, 1.2, -10), fov: 44 }; };
const S4 = (f: number) => dolly(FM(6.0, 1.6, 4.5), FM(4.0, 1.0, -3.6), pushK(f, 700, 0.0010), { fov: 44 });
const S5 = (f: number) => dolly(FM(1.5, 1.8, 13), FM(-0.5, 1.2, 4.5), pushK(f, 1000, 0.0010), { fov: 44 });
const S6 = (f: number) => dolly(FM(5.5, 2.2, 10.5), FM(0.5, 1.0, -0.5), pushK(f, 1290, 0.0005), { fov: 44 });
const S7 = (f: number): Shot => { const tr = truckAt(7, T(f)); return { pos: FM(tr.x + 0.6, 2.4, 11), look: FM(tr.x - 1.0, 1.1, 0), fov: 44 }; };
const S8 = (f: number) => dolly(FM(7, 3.2, 17), FM(-5, 1.0, -3), pushK(f, 1840, 0.0006), { fov: 44 });
const S9 = (f: number) => dolly(FM(0.3, 1.7, 13), FM(0.3, 1.4, -0.5), pushK(f, 2100, 0.0012), { fov: 44 });
const S10 = (f: number): Shot => { const u = glide((f - 2310) / 270); return { pos: lerp3(FM(-30, 15, -2), FM(-30, 18, 2), u), look: FM(-30, 0, -16), fov: 46 }; };
const S11 = (f: number) => dolly(KT(0.05, 1.6, 1.55), KT(-0.1, 0.8, 0.0), pushK(f, 2580, 0.0008), { fov: 40 });
const S12 = (f: number) => dolly(FM(2.2, 1.55, 6.2), FM(0.2, 1.3, 1.2), pushK(f, 2830, 0.0014), { fov: 44 });
const S13 = (f: number): Shot => { const u = 0.15 * glide((f - 3040) / 250) + 0.85 * glide((f - 3292) / 80); return { pos: lerp3(FM(1.6, 1.7, 7.5), FM(5, 4.5, 20), u), look: lerp3(FM(-0.5, 1.2, -1), FM(-2, 1.0, -8), u), fov: 44 }; };

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 234, s: S2 }], 3: [{ f: 391, s: S3 }], 4: [{ f: 691, s: S4 }], 5: [{ f: 991, s: S5 }], 6: [{ f: 1281, s: S6 }],
  7: [{ f: 1600, s: S7 }], 8: [{ f: 1840, s: S8 }], 9: [{ f: 2088, s: S9 }], 10: [{ f: 2298, s: S10 }], 11: [{ f: 2568, s: S11 }], 12: [{ f: 2818, s: S12 }], 13: [{ f: 3028, s: S13 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 3 }, { f: 234, cInf: 3 }, { f: 400, cInf: 1 }, { f: 700, cInf: 3 }, { f: 1000, cInf: 2 }, { f: 1290, cInf: 2 }, { f: 1600, cInf: 2 },
  { f: 1840, cInf: 1 }, { f: 2100, cInf: 3 }, { f: 2310, cInf: 1 }, { f: 2580, cInf: 5 }, { f: 2830, cInf: 3 }, { f: 3040, cInf: 2 },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
