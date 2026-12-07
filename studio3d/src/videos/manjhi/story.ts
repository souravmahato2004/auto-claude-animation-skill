import { getInputProps } from "remotion";
// "The Emu War" (Western Australia, 1932) — English channel. Timeline + cameras, timed to
// projects/2026-12-06_emu-war-en/timing/words.json (VO WikiBrad Eleven v4, speed 1.0, 55.5 s). 60 fps.
export const FPS = 60;
export const TOTAL = 3350;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places ----------------
export const VAL: V3 = [0, 0, 0];           // Gehlaur valley: village west (x < -12), the rocky ridge (x -8..8, along z), the town + hospital east (x > 25)
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Place = "valley";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 300, light: "day", place: "valley" },      // how did one man cut a whole mountain with a chisel and hammer?
  { id: 2, a: 300, b: 744, light: "day", place: "valley" },    // Gehlaur, Bihar; a rocky hill between the village and the town
  { id: 3, a: 744, b: 1104, light: "day", place: "valley" },   // to reach the hospital: 55 km around the hill
  { id: 4, a: 1104, b: 1392, light: "day", place: "valley" },  // crossing the hill, Falguni falls
  { id: 5, a: 1392, b: 1626, light: "night", place: "valley" },// the hospital was far; she could not make it in time (diya goes out)
  { id: 6, a: 1626, b: 1944, light: "golden", place: "valley" },// that day Dashrath decided: this hill blocks no one again
  { id: 7, a: 1944, b: 2394, light: "day", place: "valley" },  // sold his goats, bought a chisel + hammer; people laughed; he kept breaking stone
  { id: 8, a: 2394, b: 2598, light: "day", place: "valley" },  // not one year: twenty-two years
  { id: 9, a: 2598, b: 2874, light: "day", place: "valley" },  // a 110 m path through the hill
  { id: 10, a: 2874, b: 3096, light: "day", place: "valley" }, // 55 km became 15 km
  { id: 11, a: 3096, b: TOTAL, light: "golden", place: "valley" },// the mountain bowed, because one man did not
];
export const XFADE: Record<number, number> = { 2: 18, 3: 18, 4: 18, 5: 24, 6: 24, 7: 24, 8: 18, 9: 18, 10: 18, 11: 24 };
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
  chheni: 2.0, hathodi: 2.6, pahad: 3.66, kaat: 4.04,
  bihar: 5.06, gehlaur: 7.54, gaon: 8.5, shahar: 9.32, pathrila: 10.98,
  aspataal: 12.44, chaaron: 15.26, km55: 16.0, ghoomna: 17.06,
  pahad2: 19.1, falguni: 22.06, gir: 22.62,
  door: 24.26, nahi: 26.14, paayi: 26.7,
  thaan: 28.46, rasta: 31.14, rokega: 31.64,
  bakriyan: 32.48, bech: 33.1, chheni2: 34.14, khareedi: 34.92, log: 35.92, hanse: 36.66, roz: 37.8, todte: 38.64,
  saal: 40.92, poore: 41.82, baais: 42.24, saal2: 42.78,
  aakhir: 43.38, m110: 45.26, rasta2: 46.74, nikal: 47.14,
  km55b: 47.92, km15: 50.28, rah: 51.18,
  pahad3: 51.6, jhuka: 52.42, kyunki: 52.9, aadmi: 54.08, jhuka2: 54.6,
};
const T = (f: number) => f / FPS;
/** how much of the plug (the rock where the path will be) is cut: 0 = none, 1 = open */
export const cutAt = (id: number, t: number) => {
  if (id <= 7) return 0.03;
  if (id === 8) return 0.03 + 0.85 * smooth((t - 2394 / FPS) / ((2598 - 2394) / FPS));
  if (id === 9) return 0.88 + 0.12 * smooth((t - EV.rasta2) / (EV.nikal - EV.rasta2 + 0.1));
  return 1;
};
/** the rock face Dashrath works at: x of the plug's west face */
export const faceX = (cut: number) => -8 + 16 * cut;
/** his hair greys over the 22 years (shot 8), white after */
export const greyAt = (id: number, t: number) => (id < 8 ? 0 : id === 8 ? smooth((t - 2394 / FPS) / 3.2) : 1);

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
const VB = (x: number, y: number, z: number): V3 => add(VAL, [x, y, z]);
const S1 = (f: number): Shot => { const u = glide((f - 120) / 180); return { pos: lerp3(VB(-10.4, 1.7, 2.6), VB(-22, 6, 14), u), look: lerp3(VB(-7.9, 1.4, 0.1), VB(-4, 5, 0), u), fov: 44 }; };
const S2 = (f: number): Shot => { const u = glide((f - 300) / 444); return { pos: lerp3(VB(-44, 17, 38), VB(-40, 15, 34), u), look: VB(-8, 3, -2), fov: 44 }; };
const S3 = (f: number) => dolly(VB(0, 105, 62), VB(0, 0, 2), pushK(f, 744, 0.0005), { fov: 46 });
const S4 = (f: number) => dolly(VB(-15.5, 4.6, 20.5), VB(-9.4, 3.6, 14.6), pushK(f, 1104, 0.0010), { fov: 44 });
const S5 = (f: number) => dolly(VB(-17.5, 1.5, 9.0), VB(-18.5, 1.1, 5.2), pushK(f, 1392, 0.0012), { fov: 44 });
const S6 = (f: number): Shot => { const u = glide((f - 1626) / 318); return { pos: lerp3(VB(-14, 0.6, 5.5), VB(-13.2, 0.9, 4.5), u), look: VB(-9.5, 3.4, 0.2), fov: 46 }; };
const S7 = (f: number) => dolly(VB(-13.5, 1.7, 6.8), VB(-9.6, 1.2, 0.6), pushK(f, 1944, 0.0008), { fov: 44 });
const S8 = (f: number): Shot => { const fx = faceX(cutAt(8, f / FPS)); return { pos: VB(fx - 11, 4.2, 1.5), look: VB(fx + 1.5, 2.0, 0), fov: 44 }; };
const S9 = (f: number): Shot => { const u = glide((f - 2598) / 276); return { pos: lerp3(VB(-4.5, 1.8, 0.8), VB(-2.5, 1.8, 0.7), u), look: VB(12, 1.7, -0.4), fov: 44 }; };
const S10 = (f: number) => dolly(VB(0, 105, 62), VB(0, 0, 2), pushK(f, 2874, 0.0005), { fov: 46 });
const S11 = (f: number): Shot => { const u = glide((f - 3096) / 254); return { pos: lerp3(VB(-9.5, 1.7, 0.9), VB(-14, 3.4, 1.6), u), look: lerp3(VB(-2.5, 1.6, 0), VB(-1, 2.4, 0), u), fov: 44 }; };

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 291, s: S2 }], 3: [{ f: 735, s: S3 }], 4: [{ f: 1095, s: S4 }], 5: [{ f: 1380, s: S5 }], 6: [{ f: 1614, s: S6 }],
  7: [{ f: 1932, s: S7 }], 8: [{ f: 2385, s: S8 }], 9: [{ f: 2589, s: S9 }], 10: [{ f: 2865, s: S10 }], 11: [{ f: 3084, s: S11 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 3 }, { f: 300, cInf: 1 }, { f: 744, cInf: 0.5 }, { f: 1104, cInf: 2 }, { f: 1392, cInf: 4 }, { f: 1626, cInf: 2 },
  { f: 1944, cInf: 3 }, { f: 2394, cInf: 1 }, { f: 2598, cInf: 2 }, { f: 2874, cInf: 0.5 }, { f: 3096, cInf: 2 },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
