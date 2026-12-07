import { getInputProps } from "remotion";
// "The Leaning Tower of Pisa" — English channel. Timeline + cameras, timed to
// projects/2026-12-05_pisa-tower-en/timing/words.json (VO WikiBrad m2 speed 1.15, 44.62 s). 60 fps.
export const FPS = 60;
export const TOTAL = 2675;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places (world.ts builds them, far apart) ----------------
export const PIAZ: V3 = [0, 0, 0];        // Piazza dei Miracoli: the tower at the origin, Duomo to the west (-x), lawn, walls north (-z)
export const SOIL: V3 = [0, 0, 5000];     // the cut-away ground under the tower (cut face at z = SOIL+0, tower behind at z -9)
export const ROOM: V3 = [80, 0, 5000];    // the bedroom: a bed + a glass of water, a hard table + a glass

// ---------------- the tower (shared by world.ts + cast.ts) ----------------
export const T_R = 7.7;                   // outer radius (gallery floor edge)
export const STOREY_H = [11, 6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 7.0]; // ground storey, 6 galleries, the bell chamber
export const storeyBase = (i: number) => STOREY_H.slice(0, i).reduce((a, b) => a + b, 0);
export type TState = { built: number; lean: number; curve: number; sway: number; crane: boolean; scaffold: boolean; sink: number };

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Place = "piazza" | "soil" | "room";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 150, light: "day", place: "piazza" },      // hook: a bell tower starts tipping over, half built
  { id: 2, a: 150, b: 343, light: "day", place: "piazza" },    // 1178 Pisa: the third floor goes on... it leans
  { id: 3, a: 343, b: 548, light: "day", place: "soil" },      // soft clay + sand, foundation only 3 m deep
  { id: 4, a: 548, b: 691, light: "day", place: "piazza" },    // war breaks out, work stops for ~100 years
  { id: 5, a: 691, b: 810, light: "day", place: "piazza" },    // the builders come back: still leaning
  { id: 6, a: 810, b: 960, light: "day", place: "piazza" },    // the fix: new floors taller on the short side
  { id: 7, a: 960, b: 1097, light: "day", place: "piazza" },   // it bends like a banana
  { id: 8, a: 1097, b: 1267, light: "day", place: "piazza" },  // 1990: 5.5 degrees, Italy shuts the doors
  { id: 9, a: 1267, b: 1482, light: "day", place: "piazza" },  // lead weights, then dig soil from under the high side
  { id: 10, a: 1482, b: 1612, light: "day", place: "piazza" }, // the tower sinks back ~45 cm
  { id: 11, a: 1612, b: 1872, light: "day", place: "piazza" }, // earthquake country: four strong quakes survived
  { id: 12, a: 1872, b: 2017, light: "golden", place: "piazza" },// so how does it survive the shaking?
  { id: 13, a: 2017, b: 2147, light: "night", place: "soil" },   // You see: the soft ground cushions it
  { id: 14, a: 2147, b: 2346, light: "night", place: "room" },   // a glass on a bouncy mattress sways, on a table it rattles
  { id: 15, a: 2346, b: 2498, light: "night", place: "soil" },   // the clay soaks up the quake
  { id: 16, a: 2498, b: TOTAL, light: "golden", place: "piazza" },// the worst foundation keeps it standing
];
export const XFADE: Record<number, number> = { 3: 24, 4: 24, 13: 30, 14: 24, 15: 24, 16: 30 };
export const FLASH_AT = 150, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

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
  bell: 0.12, tipping: 0.78, built: 1.96, y1178: 2.5, pisa: 2.86, builders: 3.74, third: 4.4, floor: 4.56, leans: 5.26,
  ground: 5.82, soft: 6.68, clay: 6.92, sand: 7.28, foundation: 7.76, only: 8.28, three: 8.46, deep: 8.88,
  war: 9.32, stops: 10.24, hundred: 11.04, back: 12.38, still: 13.04, leaning: 13.18,
  fix: 13.66, every: 14.18, taller: 14.96, short: 15.46, bends: 17.34, banana: 17.86,
  y1990: 18.42, leans2: 19.06, degrees: 19.72, shuts: 20.36, doors: 20.72,
  engineers: 21.12, stack: 21.38, lead: 21.66, dig: 23.08, soil: 23.28, high: 24.14, slowly: 24.7, sinks: 25.3, cm: 26.3,
  strange: 27.32, earthquake: 28.42, survived: 29.68, four: 30.28, quakes: 30.72,
  how: 31.42, straight: 32.5, shaking: 33.24,
  see: 33.7, soft2: 34.12, tipped: 34.76, cushions: 35.24, glass: 36.1, mattress: 36.7, shaken: 37.16, sways: 37.82, rattling: 38.7,
  clay2: 39.4, soaks: 39.58, quake2: 40.06, stones: 41.04, apart: 41.28, worst: 41.74, foundation2: 41.92, famous: 43.34, standing: 44.08,
};
const T = (f: number) => f / FPS;
/** the four quake pulses (shot 11) */
export const QUAKES = [EV.earthquake, EV.survived - 0.25, EV.four, EV.quakes + 0.1];
export const quakeAmp = (t: number) => QUAKES.reduce((m, q) => Math.max(m, t >= q - 0.05 ? Math.exp(-(t - q) * 2.6) * smooth((t - q + 0.05) / 0.1) : 0), 0);

// ---------------- the tower's state ----------------
export const towerState = (id: number, t: number): TState => {
  const s: TState = { built: 8, lean: 4.0, curve: 1.0, sway: 0, crane: false, scaffold: false, sink: 0 };
  if (id === 1) return { ...s, built: 3, lean: 0.4 + 7.6 * Math.pow(smooth((t - EV.tipping + 0.05) / 1.2), 1.4), curve: 0, crane: true, scaffold: true,
    sway: 0.25 * Math.sin(t * 19) * smooth((t - EV.tipping) / 0.3) * (1 - smooth((t - EV.built) / 0.5)) };
  if (id === 2) return { ...s, built: 2 + smooth((t - EV.third + 0.35) / 0.55), lean: 3.6 * smooth((t - EV.leans + 0.05) / 0.9), curve: 0, crane: true, scaffold: true };
  if (id === 3) return { ...s, built: 3, lean: 3.6 + 0.8 * smooth((t - EV.deep) / 0.6), curve: 0, sink: 0.6 * smooth((t - EV.deep) / 0.6) };
  if (id === 4 || id === 5) return { ...s, built: 3, lean: 3.6, curve: 0, scaffold: id === 4 || t > EV.back, crane: id === 5 && t > EV.back + 0.3 };
  if (id === 6) return { ...s, built: 3 + 4 * smooth((t - EV.every + 0.2) / 1.8), lean: 3.6, curve: 1.7, crane: true, scaffold: true };
  if (id === 7) return { ...s, built: 8, lean: 4.2, curve: 1.7 + 0.8 * smooth((t - EV.bends) / 0.5) };
  if (id === 8) return { ...s, built: 8, lean: 4.6 + 0.9 * smooth((t - EV.leans2) / 0.8), curve: 1.0 };
  if (id === 9) return { ...s, built: 8, lean: 5.5, curve: 1.0 };
  if (id === 10) return { ...s, built: 8, lean: 5.5 - 1.5 * smooth((t - EV.sinks + 0.2) / 1.2), curve: 1.0 };
  if (id === 11) { const a = quakeAmp(t); return { ...s, sway: a * 0.35 * Math.sin(t * 7.0) }; }
  if (id === 13 || id === 15) return { ...s, built: 3, curve: 0, sway: 0.5 * Math.sin(t * 2.6) * (id === 13 ? smooth((t - EV.cushions + 0.3) / 0.6) : smooth((t - EV.soaks) / 0.5)) };
  if (id === 16) return { ...s, sway: 0 };
  return s;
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
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const shakeAt = (c: Shot, f: number, t0: number, amp: number, dur = 1): Shot => {
  const t = T(f), k = t >= t0 ? Math.max(0, 1 - (t - t0) / dur) : 0; if (k <= 0) return c;
  const j = (n: number) => k * amp * Math.sin(t * 61 + n * 2.1) * Math.sin(t * 37 + n);
  return { ...c, pos: add(c.pos, [j(1), j(2), j(3)]) };
};
const SL = (x: number, y: number, z: number): V3 => [SOIL[0] + x, SOIL[1] + y, SOIL[2] + z];
const RM = (x: number, y: number, z: number): V3 => [ROOM[0] + x, ROOM[1] + y, ROOM[2] + z];
// 1: low among the builders, the half-built tower + crane behind; it tips on "tipping"
const S1 = (f: number) => shakeAt(dolly([15, 2.2, 46], [-1, 9, 0], pushK(f, 0, 0.0012), { fov: 46 }), f, EV.tipping, 0.18, 1.2);
// 2: wide over the piazza (Duomo left), easing toward the tower
const S2 = (f: number): Shot => { const u = glide((f - 150) / 190);
  return { pos: lerp3([-46, 7, 96], [-22, 5, 64], u), look: lerp3([-16, 12, 0], [-4, 11, 0], u), fov: 44 }; };
// 3, 13, 15: the soil cut-away (camera faces -z at the cut face; tower behind it)
const SOIL3 = (f: number) => dolly(SL(6, 4, 66), SL(0, -2, -4), pushK(f, 343, 0.0010), { fov: 46 });
const SOIL13 = (f: number) => dolly(SL(-4, 6, 70), SL(0, -1, -4), pushK(f, 2017, 0.0012), { fov: 46 });
const SOIL15 = (f: number) => dolly(SL(5, -2, 52), SL(0, -6, -2), pushK(f, 2346, 0.0012), { fov: 46 });
// 4-5: medium from the south-east, builders in front
const S4 = (f: number) => dolly([20, 3.2, 44], [0, 10, 0], pushK(f, 548, 0.0008), { fov: 44 });
const S5 = (f: number) => dolly([10, 2.0, 30], [2, 6.5, 0], pushK(f, 691, 0.0010), { fov: 46 });
// 6: the tower grows: tilt up with it
const S6 = (f: number): Shot => { const u = glide((f - 810) / 150);
  return { pos: lerp3([26, 6, 78], [30, 14, 96], u), look: lerp3([0, 16, 0], [0, 30, 0], u), fov: 44 }; };
// 7: side-on, the whole banana
const S7 = (f: number) => dolly([2, 26, 112], [3, 27, 0], pushK(f, 960, 0.0008), { fov: 40 });
// 8: 1990, tourists at the fence, tower above
const S8 = (f: number): Shot => { const u = glide((f - 1097) / 170);
  return { pos: lerp3([14, 2.0, 42], [18, 2.6, 50], u), look: lerp3([3, 8, 0], [3, 13, 0], u), fov: 46 }; };
// 9: the north (high) side: lead weights + the drill
const S9 = (f: number) => dolly([-34, 5, 30], [-9, 4, 0], pushK(f, 1267, 0.0008), { fov: 44 });
// 10: side-on, it comes back a little
const S10 = (f: number) => dolly([0, 27, 104], [2, 27, 0], pushK(f, 1482, 0.0006), { fov: 40 });
// 11: tourists in front, the ground shakes (camera shakes on each quake)
const S11 = (f: number): Shot => { let c = dolly([12, 2.2, 46], [2, 10, 0], pushK(f, 1612, 0.0006), { fov: 46 });
  for (const q of QUAKES) c = shakeAt(c, f, q, 0.35, 0.9); return c; };
// 12: golden, a question beside the tower
const S12 = (f: number) => dolly([18, 4, 60], [2, 24, 0], pushK(f, 1872, 0.0010), { fov: 44 });
// 14: the bed + the table, side-on
const S14 = (f: number) => dolly(RM(0.15, 1.3, 8.2), RM(0.15, 0.8, 0), pushK(f, 2147, 0.0007), { fov: 44 });
// 16: close on the tourists' "holding it up" pose, pulling back to the whole golden tower
const S16 = (f: number): Shot => { const u = glide((f - 2498) / 177);
  return { pos: lerp3([7.5, 1.7, 26.5], [16, 5, 70], u), look: lerp3([3.2, 3.0, 0], [1, 22, 0], u), fov: 46 }; };

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 150, s: S2 }], 3: [{ f: 331, s: SOIL3 }], 4: [{ f: 536, s: S4 }], 5: [{ f: 691, s: S5 }], 6: [{ f: 810, s: S6 }],
  7: [{ f: 960, s: S7 }], 8: [{ f: 1097, s: S8 }], 9: [{ f: 1267, s: S9 }], 10: [{ f: 1482, s: S10 }], 11: [{ f: 1612, s: S11 }], 12: [{ f: 1872, s: S12 }],
  13: [{ f: 2002, s: SOIL13 }], 14: [{ f: 2135, s: S14 }], 15: [{ f: 2334, s: SOIL15 }], 16: [{ f: 2483, s: S16 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 1 }, { f: 150, cInf: 1 }, { f: 343, cInf: 1 }, { f: 548, cInf: 3 }, { f: 691, cInf: 2 }, { f: 810, cInf: 1 },
  { f: 960, cInf: 0 }, { f: 1097, cInf: 4 }, { f: 1267, cInf: 2 }, { f: 1482, cInf: 0 }, { f: 1612, cInf: 3 }, { f: 1872, cInf: 2 },
  { f: 2017, cInf: 1 }, { f: 2147, cInf: 4 }, { f: 2346, cInf: 1 }, { f: 2498, cInf: 3, focus: () => [4.8, 1.2, 17.2] },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
