import { getInputProps } from "remotion";
// "The Ship That Sank Before It Left" (Vasa, 1628) — English channel. Timeline + cameras, timed to
// projects/2026-12-05_vasa-ship-en/timing/words.json (VO WikiBrad take 1, 83.41 s; video = VO + ~0.4 s). 60 fps.
export const FPS = 60;
export const TOTAL = 5030;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places (world.ts builds them, far apart) ----------------
export const HARB: V3 = [0, 0, 0];        // Stockholm harbour: water z < 0, quay z 0..16, houses behind
export const SHIP0: V3 = [0, 0, -34];     // the Vasa at the quay (ship local origin = waterline centre, bow toward -x)
export const SEC: V3 = [0, 0, 5000];      // the cut-away hull slice (night set), camera looks -x at it
export const BOOKS: V3 = [40, 0, 5000];   // the book-stack set (night), camera looks -z
export const SEAB: V3 = [5000, 0, 0];     // the Baltic seabed
export const MUS: V3 = [-5000, 0, 0];     // the museum hall

// ---------------- the hull (shared by world.ts + cast.ts) ----------------
export const HULL_L = 46;
/** u 0 (bow, x = -23) .. 1 (stern, x = +23) */
export const uOf = (x: number) => (x + HULL_L / 2) / HULL_L;
export const halfBeam = (u: number) => u < 0.5 ? 0.3 + 4.7 * Math.pow(Math.sin((Math.PI / 2) * clamp01((u + 0.01) / 0.46)), 0.75) : 5.0 - 1.7 * ((u - 0.5) / 0.5) ** 2;
export const deckY = (u: number) => 4.6 + 2.4 * Math.max(0, (0.28 - u) / 0.28) ** 2 + 4.4 * smooth((u - 0.74) / 0.16);
export const keelY = (u: number) => -0.8 - 3.8 * Math.pow(Math.sin(Math.PI * clamp01(u * 0.92 + 0.04)), 0.5);
/** width factor up the side (v 0 keel .. 1 deck): round bilge, tumblehome near the top */
export const widthK = (v: number) => Math.pow(Math.sin((Math.PI / 2) * clamp01(v / 0.62)), 0.7) * (1 - 0.13 * clamp01((v - 0.62) / 0.38));
/** half-width of the hull at local x, height y */
export const hullZ = (x: number, y: number) => { const u = uOf(x), k = keelY(u), t = deckY(u); return halfBeam(u) * widthK((y - k) / (t - k)); };
export const PORT_ROWS = [1.35, 3.0];
export const PORT_X = Array.from({ length: 11 }, (_, i) => -12.5 + i * 2.6);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Place = "harbour" | "deck" | "section" | "books" | "seabed" | "museum";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 312, light: "day", place: "harbour" },     // hook: built to rule the seas... sank
  { id: 2, a: 312, b: 720, light: "day", place: "harbour" },   // 1628 Stockholm, crowds line the shore
  { id: 3, a: 720, b: 860, light: "day", place: "harbour" },   // 64 cannons: ports open, guns run out
  { id: 4, a: 860, b: 987, light: "day", place: "harbour" },   // the king wanted more guns than anyone
  { id: 5, a: 987, b: 1275, light: "day", place: "deck" },     // the test: thirty sailors run side to side
  { id: 6, a: 1275, b: 1482, light: "day", place: "deck" },    // she rocked so hard they stopped
  { id: 7, a: 1482, b: 1722, light: "day", place: "deck" },    // the admiral sighs: if only the king were here
  { id: 8, a: 1722, b: 1986, light: "day", place: "harbour" }, // sails, salute, glides out
  { id: 9, a: 1986, b: 2265, light: "day", place: "harbour" }, // breeze leans her, she rights, another gust
  { id: 10, a: 2265, b: 2556, light: "day", place: "harbour" },// water pours in the gun ports, she sinks
  { id: 11, a: 2556, b: 2838, light: "day", place: "harbour" },// her whole voyage: 1,300 m (aerial)
  { id: 12, a: 2838, b: 3027, light: "night", place: "section" },// how does a warship lose to a breeze?
  { id: 13, a: 3027, b: 3276, light: "night", place: "section" },// heavy cannons high up on two gun decks
  { id: 14, a: 3276, b: 3549, light: "night", place: "books" },  // a tall stack of books: one nudge, it tips
  { id: 15, a: 3549, b: 3864, light: "night", place: "section" },// the Vasa was that stack: too little weight low -> tips
  { id: 16, a: 3864, b: 4230, light: "day", place: "seabed" },   // 333 years on the seabed, divers lift her
  { id: 17, a: 4230, b: 4506, light: "day", place: "seabed" },   // no shipworms in the Baltic
  { id: 18, a: 4506, b: 4689, light: "golden", place: "museum" },// the most visited museum in Scandinavia
  { id: 19, a: 4689, b: TOTAL, light: "golden", place: "museum" },// a million passengers a year
];
export const XFADE: Record<number, number> = { 5: 20, 8: 20, 12: 30, 14: 24, 15: 24, 16: 30, 18: 30 };
export const FLASH_AT = 312, FLASH = [1, 0.85, 0.7, 0.55, 0.4, 0.27, 0.15, 0.06];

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
  sweden: 0.0, warship: 0.92, seas: 2.12, sank: 3.12, harbour: 4.56,
  crowds: 8.7, vasa: 11.0, cannons: 13.38, king: 14.54, more: 15.08, guns: 15.38,
  test: 17.72, thirty: 18.36, ran: 19.14, rocked: 22.56, hard: 23.16, stopped: 23.78,
  admiral: 25.16, sighed: 25.52, king2: 26.96, let: 28.2,
  sets: 30.1, sails: 30.6, fires: 31.32, glides: 32.32,
  breeze: 33.78, leans: 34.18, rights: 35.6, gust: 37.26,
  water: 37.9, pours: 38.34, ports: 39.78, sinks: 41.36,
  voyage: 43.24, metres: 44.2, shorter: 45.66, shops: 46.68,
  how: 47.74, breeze2: 49.92,
  see: 50.94, heavy: 51.72, cannons2: 52.0, high: 52.8, two: 53.68,
  carried: 55.04, tall: 55.44, heavy2: 56.44, top: 57.2, nudge: 58.0, tips: 58.72,
  vasa2: 59.58, stack: 60.54, narrow: 61.42, little: 62.54, low: 63.34, balance: 63.78,
  seabed: 65.36, years: 65.94, divers: 68.28, lifted: 68.7,
  cold: 70.96, baltic: 71.92, no: 72.56, worms: 72.78, wood: 73.88,
  today: 75.24, museum: 76.74, warship2: 78.56, mile: 80.18, carries: 80.98, million: 81.74, passengers: 82.1,
};
const T = (f: number) => f / FPS;

// ---------------- the ship's pose (harbour) ----------------
export type Pose = { x: number; y: number; z: number; roll: number; sails: number; ports: number; guns: number };
/** sideways rolling during the sailors' test (shots 5-6) */
export const testRoll = (t: number) => {
  const amp = t < EV.ran ? 0 : t < EV.rocked ? 0.035 + 0.045 * smooth((t - EV.ran) / 3) : t < EV.stopped ? 0.08 + 0.1 * smooth((t - EV.rocked) / 0.9) : 0.18 * Math.exp(-(t - EV.stopped) * 1.4);
  return amp * Math.sin((t - EV.ran) * Math.PI / 0.9);
};
/** where the sailors are across the deck (-1 port .. +1 starboard), they cross every 0.9 s */
export const runZ = (t: number) => { const ph = Math.max(0, t - EV.ran) / 0.9; return -Math.cos(Math.PI * ph); };
export const sailX = (t: number) => t < EV.glides - 0.3 ? 0 : -Math.min(26, 2.3 * (t - EV.glides + 0.3) + 1.2 * smooth((t - EV.glides + 0.3) / 1.5) - 1.2);
export const shipPose = (id: number, t: number): Pose => {
  const p: Pose = { x: SHIP0[0], y: -0.6, z: SHIP0[2], roll: 0, sails: 0, ports: 1, guns: 1 };
  const bob = 0.012 * Math.sin(t * 1.3);
  if (id === 1) { // proud, under sail... then over she goes
    const k = smooth((t - EV.sank + 0.05) / 1.3);
    return { ...p, x: -6 - 1.6 * t, roll: bob + 0.62 * k, y: -0.6 - 11 * smooth((t - EV.sank - 0.35) / 1.6), sails: 1 };
  }
  if (id === 3) { const k = smooth((t - EV.cannons + 0.1) / 0.6); return { ...p, roll: bob, ports: k, guns: smooth((t - EV.cannons - 0.25) / 0.5) }; }
  if (id === 2) return { ...p, roll: bob, ports: 0, guns: 0 };
  if (id === 5 || id === 6) return { ...p, roll: testRoll(t), ports: 0, guns: 0 };
  if (id === 7) return { ...p, roll: bob, ports: 0, guns: 0 };
  if (id >= 8 && id <= 10) {
    const sails = id === 8 ? smooth((t - EV.sails + 0.2) / 0.9) : 1;
    let roll = bob;
    if (id === 9) roll += 0.24 * smooth((t - EV.leans + 0.1) / 0.8) * (1 - smooth((t - EV.rights + 0.05) / 0.8)) + 0.26 * smooth((t - EV.gust + 0.05) / 0.7);
    if (id === 10) roll = 0.26 + 0.34 * smooth((t - EV.water) / 3.4) + 0.2 * smooth((t - EV.sinks) / 1.2);
    const y = -0.6 - (id === 10 ? 12 * smooth((t - EV.sinks + 0.05) / 1.4) : 0);
    return { ...p, x: sailX(t), y, roll, sails, ports: id === 8 ? 0.25 + 0.75 * smooth((t - EV.fires + 0.3) / 0.3) : 1, guns: 1 };
  }
  return { ...p, roll: bob, ports: 0, guns: 0 };
};
/** ship-local point -> world (roll about the local x axis, then translate) */
export const toWorld = (l: V3, p: { x: number; y: number; z: number; roll: number }): V3 => {
  const c = Math.cos(p.roll), s = Math.sin(p.roll);
  return [p.x + l[0], p.y + l[1] * c - l[2] * s, p.z + l[1] * s + l[2] * c];
};
/** the section slice: tips over on "balance" (shot 15); shot 13 only sways */
export const secRoll = (id: number, t: number) => id === 15 ? 0.05 * Math.sin(t * 2) * (1 - smooth((t - EV.low) / 0.4)) + 1.05 * Math.pow(smooth((t - EV.balance + 0.1) / 0.75), 1.6)
  : id === 12 ? 0.06 * Math.sin(t * 2.2) + 0.12 * smooth((t - EV.breeze2 + 0.1) / 0.5) : 0.04 * Math.sin(t * 2.0);
/** the book stack tips on "tips" (shot 14) */
export const bookTip = (t: number) => Math.pow(smooth((t - EV.tips + 0.12) / 0.55), 1.5);
/** the seabed wreck rises on "lifted" */
export const liftY = (t: number) => 9 * smooth((t - EV.lifted + 0.05) / 1.6);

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
const S = (x: number, y: number, z: number): V3 => [SHIP0[0] + x, y, SHIP0[2] + z];
const SC = (x: number, y: number, z: number): V3 => [SEC[0] + x, SEC[1] + y, SEC[2] + z];
const BK = (x: number, y: number, z: number): V3 => [BOOKS[0] + x, BOOKS[1] + y, BOOKS[2] + z];
const SB = (x: number, y: number, z: number): V3 => [SEAB[0] + x, SEAB[1] + y, SEAB[2] + z];
const MU = (x: number, y: number, z: number): V3 => [MUS[0] + x, MUS[1] + y, MUS[2] + z];

// 1: low on the water off her bow quarter, following her; she rolls and goes down on "sank"
const S1 = (f: number): Shot => { const t = T(f), sx = -6 - 1.6 * t;
  return shakeAt(dolly([sx - 46, 3.2, -2], [sx + 2, 9 - 3 * smooth((t - EV.sank) / 1.5), -34], pushK(f, 0, 0.0009), { fov: 42 }), f, EV.sank + 0.3, 0.25, 1.4); };
// 2: on the quay among the crowd, rising to reveal the Vasa
const S2 = (f: number): Shot => { const u = glide((f - 330) / 330);
  return { pos: lerp3([16, 1.7, 9.5], [23, 3.4, 14], u), look: lerp3([5, 1.7, 3.2], [-2, 7.5, -34], u), fov: 40 }; };
// 3: the hull side, close: the gun ports swing open, the cannons run out
const S3 = (f: number) => dolly(S(-3, 3.4, 22), S(-3, 2.6, 4.6), pushK(f, 720, 0.0016), { fov: 40 });
// 4: the king on the quay, the ship behind him
const S4 = (f: number) => dolly([4.9, 1.25, 7.4], [3.5, 1.75, 2.2], pushK(f, 860, 0.0010), { fov: 40 });
// 5-6: on deck from the bow end, looking aft: the sailors run across the frame; the ship rolls under them
const DK = (f: number): Shot => dolly(S(-19, 17, 15), S(-1.5, 4.2, 0), pushK(f, 987, 0.0004), { fov: 40 });
// 7: the admiral, CU on the quarterdeck
const S7 = (f: number) => dolly(S(6.2, 6.6, 3.8), S(9.0, 6.1, 0.8), pushK(f, 1482, 0.0014), { fov: 38 });
// 8-10: wide from the shore, panning with her as she leaves
const SAIL = (f: number): Shot => { const t = T(f), sx = sailX(t);
  if (f < 1986) return dolly([sx + 34, 6, 30], [sx * 0.9, 12, -34], pushK(f, 1722, 0.0006), { fov: 42 });
  if (f < 2265) return { pos: [sx + 30, 3.5, 24], look: [sx - 2, 10, -34], fov: 42 };
  return shakeAt(dolly([sx + 12, 1.0, -11], [sx - 2, 1.2, -30], pushK(f, 2265, 0.0005), { fov: 42 }), f, EV.sinks, 0.12, 1.5); };
// 11: high over the harbour: the dotted route from the quay to the wreck
const S11 = (f: number) => dolly([-11, 30, 36], [-12, -0.6, -14], pushK(f, 2556, 0.0005), { fov: 44 });
// 12-13, 15: the section, from the bow end, low
const SEC12 = (f: number) => dolly(SC(36, 4.5, 0), SC(0, 3.4, 0), pushK(f, 2838, 0.0006), { fov: 40 });
const SEC13 = (f: number) => dolly(SC(30, 5.0, -1.0), SC(0, 2.4, 0), pushK(f, 3027, 0.0007), { fov: 40 });
const SEC15 = (f: number) => dolly(SC(36, 3.6, 1.0), SC(0, 1.6, 0), pushK(f, 3549, 0.0005), { fov: 40 });
// 14: the kid and the book stack, side-on
const S14 = (f: number) => dolly(BK(0.1, 1.15, 7.0), BK(0.12, 0.85, 0), pushK(f, 3276, 0.0007), { fov: 40 });
// 16-17: seabed
const S16 = (f: number): Shot => { const t = T(f), u = glide((f - 4040) / 300), ly = liftY(t);
  return { pos: lerp3(SB(-30, 6, 30), SB(-24, 7 + ly * 0.6, 26), u), look: lerp3(SB(0, 3, 0), SB(0, 6 + ly * 0.8, 0), u), fov: 44 }; };
const S17 = (f: number) => dolly(SB(3, 5.8, 31), SB(-5, 5.6, 4), pushK(f, 4230, 0.0009), { fov: 40 });
// 18-19: museum hall, then a slow pull back up the hall over the visitors
const S18 = (f: number) => dolly(MU(-34, 3.0, 32), MU(-6, 6, 2), pushK(f, 4506, 0.0007), { fov: 46 });
const S19 = (f: number): Shot => { const u = glide((f - 4689) / 330);
  return { pos: lerp3(MU(14, 2.4, 20), MU(24, 9, 44), u), look: lerp3(MU(2, 4, 0), MU(-2, 7, -2), u), fov: 42 }; };

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 312, s: S2 }], 3: [{ f: 720, s: S3 }], 4: [{ f: 860, s: S4 }], 5: [{ f: 977, s: DK }], 6: [{ f: 977, s: DK }],
  7: [{ f: 1482, s: S7 }], 8: [{ f: 1712, s: SAIL }], 9: [{ f: 1712, s: SAIL }], 10: [{ f: 2265, s: SAIL }], 11: [{ f: 2556, s: S11 }],
  12: [{ f: 2823, s: SEC12 }], 13: [{ f: 3027, s: SEC13 }], 14: [{ f: 3264, s: S14 }], 15: [{ f: 3537, s: SEC15 }],
  16: [{ f: 3849, s: S16 }], 17: [{ f: 4230, s: S17 }], 18: [{ f: 4491, s: S18 }], 19: [{ f: 4689, s: S19 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 2 },
  { f: 312, cInf: 4 },
  { f: 720, cInf: 5 },
  { f: 860, cInf: 7, focus: () => [3.6, 1.6, 2.2] },
  { f: 987, cInf: 4 },
  { f: 1482, cInf: 8, focus: () => S(9, 5.6, 0.8) },
  { f: 1722, cInf: 2 },
  { f: 2556, cInf: 0 },
  { f: 2838, cInf: 3 },
  { f: 3276, cInf: 4 },
  { f: 3549, cInf: 3 },
  { f: 3864, cInf: 3 },
  { f: 4230, cInf: 7 },
  { f: 4506, cInf: 3 },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
