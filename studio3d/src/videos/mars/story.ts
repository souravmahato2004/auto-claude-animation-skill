import { getInputProps } from "remotion";
// "Lost to a units mix-up" (Mars Climate Orbiter) — English channel. Timeline + cameras, timed to
// projects/2026-12-05_mars-orbiter-en/timing/words.json (VO WikiBrad m2 speed 1.0, 59.43 s). 60 fps.
export const FPS = 60;
export const TOTAL = 3566;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places (world.ts builds them, far apart) ----------------
export const PAD: V3 = [0, 0, 0];           // Florida launch pad: rocket at the origin, gantry west (-x), sea north (-z), palms, crowd south
export const MC: V3 = [0, 0, 20000];        // space: the centre of Mars (radius MARS_R); Earth far south (+z)
export const MARS_R = 400;
export const CTRL: V3 = [5000, 0, 0];       // two control rooms side by side: A = software (x < 0, warm), B = flight (x > 0, cool)
export const KIT: V3 = [5000, 0, 5000];     // a kitchen at night: recipe, spoons vs cups, two cakes
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** a point above the Mars surface: polar angle a around the z axis... we use the "top" (+y) of Mars as the stage for shots 12-13 */
export const TOP: V3 = [MC[0], MC[1] + MARS_R, MC[2]];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Place = "pad" | "space" | "ctrl" | "kitchen";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 228, light: "day", place: "space" },       // NASA flies a spacecraft to Mars, then loses it to a units mix-up
  { id: 2, a: 228, b: 331, light: "day", place: "pad" },       // December 1998, Florida
  { id: 3, a: 331, b: 499, light: "day", place: "pad" },       // the orbiter blasts off to study Martian weather
  { id: 4, a: 499, b: 686, light: "day", place: "ctrl" },      // two teams run it: one writes the software, the other flies the ship
  { id: 5, a: 686, b: 883, light: "day", place: "space" },     // tiny thrusters puff to keep it pointing the right way
  { id: 6, a: 883, b: 1028, light: "day", place: "ctrl" },     // the software reports each puff in pounds of force
  { id: 7, a: 1028, b: 1267, light: "day", place: "ctrl" },    // the flight team reads newtons; 1 pound = 4.5 newtons
  { id: 8, a: 1267, b: 1409, light: "day", place: "space" },   // so every push looks 4.5 times too small
  { id: 9, a: 1409, b: 1560, light: "day", place: "space" },   // nine months: tiny errors add up (path drifts)
  { id: 10, a: 1560, b: 1752, light: "day", place: "ctrl" },   // a few navigators notice; nobody stops the mission
  { id: 11, a: 1752, b: 2022, light: "day", place: "space" },  // Sept 1999: swings behind Mars, never calls home
  { id: 12, a: 2022, b: 2303, light: "day", place: "space" },  // meant to pass 226 km up; came in at ~57
  { id: 13, a: 2303, b: 2538, light: "day", place: "space" },  // burned up or flung off into space; nobody knows which
  { id: 14, a: 2538, b: 2786, light: "golden", place: "ctrl" },// how do rocket scientists lose $125 million to a number?
  { id: 15, a: 2786, b: 2903, light: "night", place: "kitchen" },// You see, a number means nothing without its unit
  { id: 16, a: 2903, b: 3206, light: "night", place: "kitchen" },// recipe: two of sugar — spoons or cups? Very different cake
  { id: 17, a: 3206, b: 3398, light: "night", place: "ctrl" }, // every number was correct, just a different language
  { id: 18, a: 3398, b: TOTAL, light: "golden", place: "space" },// the weather ship became part of the weather
];
export const XFADE: Record<number, number> = { 3: 18, 4: 24, 5: 24, 6: 24, 7: 18, 8: 24, 9: 18, 10: 24, 11: 24, 12: 24, 13: 18, 14: 24, 15: 30, 16: 18, 17: 30, 18: 30 };
export const FLASH_AT = 228, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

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
  nasa: 0, flies: 0.26, spacecraft: 0.8, mars: 1.78, loses: 2.26, units: 2.98, mixup: 3.28,
  dec: 3.8, florida: 5.0, orbiter: 6.18, blasts: 6.58, off: 7.02, study: 7.28, weather: 7.88,
  two: 8.32, teams: 8.46, one: 9.2, writes: 9.34, software: 9.74, other: 10.36, flies2: 10.56, ship: 11.06,
  every: 11.44, tiny: 12.28, thrusters: 12.5, puff: 12.96, pointing: 13.72, right: 14.14,
  sw2: 14.88, reports: 15.22, puff2: 15.92, pounds: 16.3, force: 16.72,
  flight: 17.28, reads: 17.74, numbers: 18.2, newtons: 18.74,
  pound: 19.42, four: 20.02, half: 20.46, newtons2: 20.6, so: 21.12, push: 21.46, looks: 21.72, four2: 21.98, small: 22.96,
  nine: 23.62, months: 23.86, errors: 24.7, quietly: 25.02, add: 25.44, up: 25.7,
  navigators: 26.24, notice: 26.8, path: 27.24, off2: 27.72, nobody: 28.14, stops: 28.42, mission: 28.96,
  sept: 29.2, y1999: 29.68, orbiter2: 31.22, swings: 31.56, behind: 31.9, mars2: 32.22, never: 32.76, calls: 32.98, home: 33.3,
  meant: 33.96, pass: 34.2, k226: 35.06, km: 35.46, surface: 36.3, came: 36.98, k57: 37.62,
  thin: 38.54, air: 39.1, burned: 39.56, flung: 40.24, space: 40.88, nobody2: 41.42, knows: 41.68, which: 41.96,
  how: 42.44, rocket: 42.72, scientists: 43.02, lose: 43.44, m125: 43.88, million: 44.48, spacecraft2: 45.0, number: 46.06,
  see: 46.62, means: 47.06, nothing: 47.32, unit: 48.1,
  ever: 48.52, recipe: 49.1, two2: 50.02, sugar: 50.36, spoons: 50.8, cups: 51.26, same: 51.74, different: 52.7, cake: 52.98,
  everyN: 53.44, correct: 54.8, speaking: 55.56, language: 56.2, ship2: 56.96, weather2: 57.86, became: 58.48, part: 58.8, it: 59.18,
};
const T = (f: number) => f / FPS;

// ---------------- the orbiter (world.ts poses it, cast.ts hangs effects on it) ----------------
export type OPose = { p: V3; yaw: number; pitch: number; roll: number; scale: number; vis: boolean; glow: number };
const CRUISE: V3 = add(MC, [700, 40, 2600]);
export const orbPose = (id: number, t: number): OPose => {
  const o: OPose = { p: CRUISE, yaw: 0.6, pitch: 0, roll: 0, scale: 1, vis: true, glow: 0 };
  if (id === 1) { const k = t / 3.8; return { ...o, p: lerp3(add(MC, [300, 140, 2300]), add(MC, [250, 120, 2000]), k), yaw: 0.25, roll: 0.15 * Math.sin(t * 0.9), vis: t < EV.loses + 0.1 }; }
  if (id === 5 || id === 8) { // attitude nudges on each thruster puff
    const puffs = id === 5 ? [EV.puff, EV.puff + 0.42, EV.pointing] : [EV.push, EV.four2];
    let yaw = 0.5; for (const p of puffs) yaw += 0.12 * smooth((t - p) / 0.5);
    return { ...o, yaw, roll: 0.05 * Math.sin(t * 0.7) };
  }
  if (id === 9) { const k = smooth((t - 23.3) / 2.6); return { ...o, p: pathPt(0.15 + 0.6 * k, true), scale: 6 }; }
  if (id === 11) { const a = 0.55 + 2.35 * smooth((t - EV.swings + 0.6) / 2.2), r = MARS_R + 90; return { ...o, p: add(MC, [Math.sin(a) * r, 40, Math.cos(a) * r]), yaw: a + Math.PI / 2, scale: 24, vis: true }; }
  if (id === 12) { const k = smooth((t - EV.came + 0.2) / 0.7); return { ...o, p: add(TOP, [-6 + 4 * k, 27 - 20 * k, 0]), yaw: 1.4, scale: 1.2, vis: t > EV.meant - 0.3 }; }
  if (id === 13) { const fl = smooth((t - EV.flung) / 0.9);
    return { ...o, p: add(TOP, [-14 + 9 * (t - EV.thin + 0.2) + 40 * fl * fl, 7 + 30 * fl * fl, 0]), yaw: 1.4 + 2 * fl, roll: 0.4 * Math.sin(t * 11) * (1 - fl), scale: 1.2,
      glow: smooth((t - EV.air + 0.3) / 0.6) * (1 - fl), vis: t < EV.space + 0.4 }; }
  if (id === 18) return { ...o, vis: false };
  return o;
};
/** shot 9 diagram: Earth (bottom, +z) to Mars (top). real = the drifting path */
export const EARTH: V3 = add(MC, [-260, 0, 2700]);
export const pathPt = (u: number, real: boolean): V3 => {
  const a = EARTH, b: V3 = add(MC, [real ? MARS_R * 0.55 : MARS_R + 150, 0, real ? 330 : 120]);
  const bend = real ? 260 : 360, k = clamp01(u);
  return [a[0] + (b[0] - a[0]) * k + Math.sin(k * Math.PI) * bend, a[1], a[2] + (b[2] - a[2]) * k];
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
const MV = (x: number, y: number, z: number): V3 => add(MC, [x, y, z]);
const CT = (x: number, y: number, z: number): V3 => add(CTRL, [x, y, z]);
const KT = (x: number, y: number, z: number): V3 => add(KIT, [x, y, z]);
const TP = (x: number, y: number, z: number): V3 => add(TOP, [x, y, z]);
// 1: chase the orbiter toward Mars
const S1 = (f: number): Shot => { const o = orbPose(1, Math.min(T(f), EV.loses - 0.05)).p, u = T(f) / 3.8;
  return { pos: add(o, [6 - 3 * u, 1.6 + 0.8 * u, 9 + 4 * u]), look: lerp3(add(o, [0, 0.2, 0]), add(o, [-6, -10, -60]), smooth(u * 1.1)), fov: 44 }; };
// 2: wide over the pad, palms, sea behind
const S2 = (f: number) => dolly([58, 7, 110], [0, 16, 0], pushK(f, 228, 0.0016), { fov: 44 });
// 3: low by the crowd, tilt up with the rising rocket
const S3 = (f: number): Shot => { const t = T(f), ry = rocketY(t), u = smooth((t - EV.blasts) / 1.6);
  return shakeAt({ pos: lerp3([22, 1.8, 70], [26, 2.4, 82], u), look: [0, 14 + ry * 0.75, 0], fov: 50 }, f, EV.blasts, 0.22, 1.6); };
// 4: both rooms wide, then pan A ("one writes") and B ("the other flies")
const S4w = (_f: number): Shot => ({ pos: CT(0, 3.4, 24), look: CT(0, 1.9, -2), fov: 46 });
const S4a = (f: number) => dolly(CT(-4.2, 2.6, 12), CT(-3.6, 1.6, -2), pushK(f, 560, 0.0008), { fov: 46 });
const S4b = (f: number) => dolly(CT(4.2, 2.6, 12), CT(3.6, 1.6, -2), pushK(f, 633, 0.0008), { fov: 46 });
// 5: orbit the orbiter close; thrusters puff
const S5 = (f: number): Shot => { const u = (f - 686) / 197, a = 0.9 + 0.7 * u;
  return { pos: add(CRUISE, [Math.sin(a) * 14 + 1.5, 2.6 - 1.2 * u, Math.cos(a) * 14]), look: add(CRUISE, [1.8, 0.2, -0.8]), fov: 44 }; };
// 6: room A close: the desk + screen
const S6 = (f: number) => dolly(CT(-2.0, 2.0, 7.6), CT(-3.4, 1.7, -1), pushK(f, 883, 0.0012), { fov: 46 });
// 7: room B close, then ease right to the balance
const S7a = (f: number) => dolly(CT(3.0, 2.0, 7.6), CT(3.6, 1.7, -1), pushK(f, 1028, 0.0010), { fov: 46 });
const S7b = (f: number) => dolly(CT(4.6, 2.4, 8.4), CT(4.6, 2.3, -1), pushK(f, 1150, 0.0008), { fov: 46 });
// 8: side-on, the push arrows
const S8 = (f: number) => dolly(add(CRUISE, [1.5, 1.4, 13]), add(CRUISE, [1.5, 0.6, 0]), pushK(f, 1267, 0.0010), { fov: 44 });
// 9: high diagram: Earth bottom, Mars top
const S9 = (f: number): Shot => { const u = glide((f - 1409) / 151); return { pos: MV(60, 3500 - 150 * u, 2150), look: MV(60, 0, 1350), fov: 50 }; };
// 10: room B, the navigator
const S10 = (f: number) => dolly(CT(2.2, 2.1, 9.5), CT(3.2, 1.8, -1.5), pushK(f, 1560, 0.0010), { fov: 46 });
// 11: Mars wide, the orbiter swings behind
const S11 = (f: number) => dolly(MV(520, 320, 2300), MV(80, 0, 0), pushK(f, 1752, 0.0006), { fov: 44 });
// 12-13: side view at the top of Mars (surface line, the thin air band)
const S12 = (f: number) => dolly(TP(-2, 14, 115), TP(-2, 15, 0), pushK(f, 2022, 0.0008), { fov: 40 });
const S13 = (f: number): Shot => { const t = T(f), o = orbPose(13, Math.min(t, EV.flung)).p;
  return dolly(add(o, [-2, 3, 30]), add(o, [-3.5, 2, 0]), pushK(f, 2303, 0.0006), { fov: 44 }); };
// 14: golden control rooms, everyone stunned
const S14 = (f: number) => dolly(CT(0, 3.0, 19), CT(0, 2.6, -2), pushK(f, 2538, 0.0014), { fov: 46 });
// 15-16: the kitchen
const S15 = (f: number) => dolly(KT(0.2, 1.9, 7.5), KT(0, 1.5, 0), pushK(f, 2786, 0.0012), { fov: 44 });
const S16 = (f: number) => dolly(KT(0, 2.0, 6.0), KT(0, 1.4, 0), pushK(f, 2903, 0.0007), { fov: 46 });
// 17: night control rooms
const S17 = (f: number) => dolly(CT(0, 3.0, 17), CT(0, 2.4, -2), pushK(f, 3206, 0.0012), { fov: 46 });
// 18: golden Mars, the dust storm
const S18 = (f: number) => dolly(MV(-640, 480, 2000), MV(-40, 30, 0), pushK(f, 3398, 0.0012), { fov: 44 });

/** rocket height above the pad (shot 3) */
export const rocketY = (t: number) => (t < EV.blasts ? 0 : 7 * (t - EV.blasts) * (t - EV.blasts) + 1.5 * (t - EV.blasts));

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 228, s: S2 }], 3: [{ f: 322, s: S3 }],
  4: [{ f: 487, s: S4w }, { f: 560, dur: 40, s: S4a }, { f: 633, dur: 40, s: S4b }],
  5: [{ f: 674, s: S5 }], 6: [{ f: 871, s: S6 }], 7: [{ f: 1019, s: S7a }, { f: 1150, dur: 50, s: S7b }],
  8: [{ f: 1255, s: S8 }], 9: [{ f: 1400, s: S9 }], 10: [{ f: 1548, s: S10 }], 11: [{ f: 1740, s: S11 }], 12: [{ f: 2010, s: S12 }],
  13: [{ f: 2294, s: S13 }], 14: [{ f: 2526, s: S14 }], 15: [{ f: 2771, s: S15 }], 16: [{ f: 2894, s: S16 }], 17: [{ f: 3191, s: S17 }], 18: [{ f: 3383, s: S18 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 2, focus: (f) => orbPose(1, Math.min(T(f), EV.loses)).p }, { f: 228, cInf: 1 }, { f: 331, cInf: 2 }, { f: 499, cInf: 3 }, { f: 686, cInf: 2, focus: () => CRUISE },
  { f: 883, cInf: 4 }, { f: 1028, cInf: 4 }, { f: 1267, cInf: 1, focus: () => CRUISE }, { f: 1409, cInf: 0 }, { f: 1560, cInf: 4 }, { f: 1752, cInf: 0 },
  { f: 2022, cInf: 0 }, { f: 2303, cInf: 1 }, { f: 2538, cInf: 3 }, { f: 2786, cInf: 3 }, { f: 2903, cInf: 3 }, { f: 3206, cInf: 3 }, { f: 3398, cInf: 0 },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
