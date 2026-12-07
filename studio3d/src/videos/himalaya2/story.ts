import { getInputProps } from "remotion";
// "Himalaya Mein Samundar – Bhaag 2": timeline + cameras, timed to projects/2026-12-04_himalaya-samundar-bhaag2/timing/words.json
// (VO take A, 58.75 s; video = VO + 1 s hold). 60 fps. Same world + cast as Bhaag 1, plus the ancient-Earth map diorama
// (MAP: India an island drifting north across the Tethys toward Asia), the seabed, Bholu lying down, a snail.
export const FPS = 60;
export const TOTAL = 3585;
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
export const SN: V3 = [77.2, 0, -17.6];      // where the snail starts crawling (+x) on the pasture

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Place = "aerial" | "village" | "walk" | "pasture" | "sea" | "map";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 402, light: "day", place: "map" },        // L1 hook: India, an island far from Asia, sea all round
  { id: 2, a: 402, b: 631, light: "day", place: "pasture" },  // L2 Tenzin's stone: the story starts in that world
  { id: 3, a: 631, b: 793, light: "day", place: "map" },      // L3 the map was different (high view)
  { id: 4, a: 793, b: 1073, light: "day", place: "map" },     // L4 the Tethys between India and Asia (low over the water)
  { id: 5, a: 1073, b: 1297, light: "day", place: "sea" },    // L5 shelled creatures swam in it
  { id: 6, a: 1297, b: 1500, light: "day", place: "sea" },    // L6 a shell sinks and is buried in silt
  { id: 7, a: 1500, b: 1742, light: "day", place: "map" },    // L7 India moving north (arrow)
  { id: 8, a: 1742, b: 2032, light: "day", place: "map" },    // L8 its speed: wake along the coast
  { id: 9, a: 2032, b: 2292, light: "day", place: "pasture" },// L9 Bholu, lying down, stretches his neck that far
  { id: 10, a: 2292, b: 2550, light: "day", place: "pasture" },// L10 a snail crawls a little each day
  { id: 11, a: 2550, b: 2760, light: "day", place: "pasture" },// L11 over years: a long trail (time-lapse, crane up)
  { id: 12, a: 2760, b: 3102, light: "day", place: "map" },   // L12 crores of years: the sea shrinks
  { id: 13, a: 3102, b: 3282, light: "day", place: "map" },   // L13 then Asia was in the way
  { id: 14, a: 3282, b: TOTAL, light: "day", place: "map" },  // L14 the collision: what happened to the seabed?
];
/** crossfades (frames) at place changes */
export const XFADE: Record<number, number> = { 3: 24, 5: 30, 7: 30, 9: 24, 12: 30 };
export const FLASH_AT = 402, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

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
  pathar: 7.52, tethys: 15.38, sink: 22.46, dab: 24.6, uttar: 27.44, raftar: 30.56, gardan: 36.76, ghonga: 39.82,
  badi: 44.9, sikud: 50.7, asia: 53.78, takkar: 55.8, haal: 57.6,
};
/** India's north edge (z, map-local): drifts north, eases in, touches Asia's coast exactly on "takkar", then crumples on 0.9 */
export const CONTACT = 1.2;
export const indiaZ = (t: number) => {
  if (t >= EV.takkar) return CONTACT - 0.9 * smooth((t - EV.takkar) / 1.6);
  const u = (EV.takkar - t) / EV.takkar;
  return CONTACT + 64 * Math.pow(u, 1.25);
};
/** folds of seabed rock squeezed up after the collision (0..1) */
export const foldUp = (t: number) => smooth((t - EV.takkar - 0.05) / 2.2);
/** India's arrow (north) grows on "uttar" */
export const arrowK = (t: number) => smooth((t - EV.uttar + 0.05) / 0.5);
/** the snail: slow crawl in shot 10, time-lapse in shot 11 */
export const snailX = (t: number) => {
  const slow = SN[0] + 0.018 * (t - 38.2);
  if (t < 42.5) return slow;
  const u = t - 42.5;
  return SN[0] + 0.018 * 4.3 + 1.0 * u * smooth(u / 0.8);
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
const IZ = (f: number) => indiaZ(T(f));
// shot 1: low over the waves by India's coast -> crane up and back: an island alone in the sea, Asia far to the north
const S1 = (f: number): Shot => {
  const u = glide(f / 400), iz = IZ(f);
  return { pos: bez(M(26, 2.2, iz + 46), M(40, 18, iz + 66), M(34, 62, iz + 86), u), look: lerp3(M(2, 0.8, iz + 24), M(0, 0, iz - 2), u), fov: 44 + 2 * u, roll: 0.04 * (1 - u) };
};
// shot 2: Tenzin holds the stone up, curious; slow push-in
const S2 = (f: number) => dolly([81.3, 1.5, -17.6], [TZ[0], 1.35, TZ[2]], pushK(f, 402, 0.0012), { fov: 38 });
// shot 3: very high, slowly turning: the whole old map
const S3 = (f: number): Shot => {
  const u = (f - 619) / 186, a = 0.35 - 0.3 * u, iz = IZ(f);
  return { pos: M(Math.sin(a) * 70, 150 - 12 * u, iz + Math.cos(a) * 70), look: M(0, 0, iz - 10), fov: 46 };
};
// shot 4: skimming low over the Tethys from India's north coast toward Asia
const S4 = (f: number): Shot => {
  const u = glide((f - 793) / 280), iz = IZ(f);
  return { pos: lerp3(M(-9, 3.2, iz + 6), M(-5, 5.5, iz - 12), u), look: lerp3(M(0, 1.2, iz - 22), M(2, 1, -8), u), fov: 46, roll: -0.03 };
};
// shots 5-6: the sea. Ammonite A swims along +x
export const ammoA = (t: number): V3 => [SEA[0] - 2.4 + 0.32 * (t - 18), 2.3 + 0.12 * Math.sin(t * 1.3), SEA[2] - 5.6];
const S5 = (f: number): Shot => {
  const u = glide((f - 1058) / 239), A = ammoA(T(f));
  return { pos: lerp3(add(A, [-1.5, 1.6, 9.5]), add(A, [-0.4, 0.3, 3.4]), u), look: lerp3(add(A, [1.5, -0.6, 0]), add(A, [0.15, 0, 0]), u), fov: 42 };
};
export const SHELL_P: V3 = [SEA[0] + 0.6, 0, SEA[2] - 3.2];
/** the dead shell sinking (shot 6): its height above the sand */
export const shellY = (t: number) => 1.5 * (1 - smooth((t - 21.62) / (EV.dab - 21.62))) + 0.03;
export const siltK = (t: number) => smooth((t - EV.dab) / 0.9);
const S6 = (f: number) => dolly(add(SHELL_P, [0.25, 2.6, 1.7]), add(SHELL_P, [0, 0.2, 0]), pushK(f, 1282, 0.0016), { fov: 40 });
// shot 7: high behind India, tracking north with it (the arrow points the way)
const S7 = (f: number): Shot => {
  const u = (f - 1485) / 257, iz = IZ(f);
  return { pos: M(16 - 6 * u, 34 - 3 * u, iz + 60), look: M(0, 0, iz + 4), fov: 44 };
};
// shot 8: low beside India's east coast, riding along with it; the wake streams past
const S8 = (f: number): Shot => {
  const iz = IZ(f), k = pushK(f, 1742, 0.0009);
  return dolly(M(34, 8.5, iz + 26), M(10, 0.6, iz + 14), k, { fov: 40 });
};
// shot 9: Bholu lying down stretches his neck to a tuft: side view
export const BH2: V3 = [BHOLU_P[0] - 4, 0, BHOLU_P[2] + 2.2];
export const TUFT: V3 = [BH2[0] + 1.3, 0, BH2[2] + 0.02];
const S9 = (f: number) => dolly([BH2[0] + 0.15, 1.05, BH2[2] + 7.6], [BH2[0] + 0.15, 0.6, BH2[2]], pushK(f, 2020, 0.0008), { fov: 40 });
// shot 10: macro beside the snail, tracking it
const S10 = (f: number): Shot => { const x = snailX(T(f)); return { pos: [x + 0.12, 0.16, SN[2] + 0.78], look: [x + 0.06, 0.09, SN[2]], fov: 40 }; };
// shot 11: time-lapse: the camera cranes up and back while the snail leaves a long trail
const S11 = (f: number): Shot => {
  const u = glide((f - 2550) / 200), x = snailX(T(f));
  return { pos: lerp3([x + 0.12, 0.16, SN[2] + 0.78], [SN[0] + 1.8, 5.2, SN[2] + 7.2], u), look: lerp3([x + 0.06, 0.09, SN[2]], [SN[0] + 1.8, 0, SN[2]], u), fov: 40 + 6 * u };
};
// shot 12: high oblique from the east, slow orbit: the sea between them shrinks
const S12 = (f: number): Shot => {
  const u = (f - 2745) / 357, a = 1.05 - 0.35 * u, iz = IZ(f);
  return { pos: M(Math.sin(a) * 82, 58 - 6 * u, iz * 0.5 + Math.cos(a) * 82), look: M(0, 0, iz * 0.5 + 2), fov: 42 };
};
// shot 13: on Asia's coast looking south: India coming
const S13 = (f: number): Shot => { const iz = IZ(f); return dolly(M(9, 11, iz + 54), M(0, 0.5, -8), pushK(f, 3102, 0.0012), { fov: 42 }); };
// shot 14: three-quarter view of the meeting; shake on "takkar", the folds rise, slow push
const S14 = (f: number): Shot => {
  const t = T(f), sh = Math.max(0, 1 - (t - EV.takkar) / 0.45) * (t >= EV.takkar ? 1 : 0), k = pushK(f, 3282, 0.0011);
  const j = (n: number) => sh * 0.35 * Math.sin(t * 61 + n * 2.1) * Math.sin(t * 37 + n);
  const b = dolly(M(34, 24, 36), M(1, 1, -1), k, { fov: 42 });
  return { ...b, pos: add(b.pos, [j(1), j(2), j(3)]), roll: 0.01 * j(4) };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 402, s: S2 }], 3: [{ f: 619, s: S3 }], 4: [{ f: 793, s: S4 }], 5: [{ f: 1058, s: S5 }],
  6: [{ f: 1282, s: S6 }], 7: [{ f: 1485, s: S7 }], 8: [{ f: 1742, s: S8 }], 9: [{ f: 2020, s: S9 }], 10: [{ f: 2292, s: S10 }],
  11: [{ f: 2550, s: S11 }], 12: [{ f: 2745, s: S12 }], 13: [{ f: 3102, s: S13 }], 14: [{ f: 3282, s: S14 }],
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
const india = (f: number): V3 => M(0, 0.6, IZ(f) + 14);
export const DOF: Dof[] = [
  { f: 0, cInf: 8, focus: india },                     // map shots: miniature tilt-shift look
  { f: 402, cInf: 9, focus: tz },
  { f: 631, cInf: 5, focus: india },
  { f: 793, cInf: 7 },
  { f: 1073, cInf: 8 },
  { f: 1297, cInf: 11 },
  { f: 1500, cInf: 7, focus: india },
  { f: 2032, cInf: 9 },
  { f: 2292, cInf: 14 },                               // snail macro
  { f: 2560, dur: 180, cInf: 6 },
  { f: 2760, cInf: 7, focus: india },
  { f: 3102, cInf: 9, focus: india },
  { f: 3282, cInf: 7, focus: () => M(0, 0.5, 1) },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
