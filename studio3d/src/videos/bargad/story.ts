import { getInputProps } from "remotion";
// "Bargad ka bhoot" (original village story, Hindi channel). Timed to projects/2026-12-06_bargad-bhoot-hi/timing/words.json
// (VO Meher, Eleven v4, 46.4 s). 60 fps.
export const FPS = 60;
export const TOTAL = 2820;
export const D0 = 0; // ground level (build.ts imports it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const fr = (t: number) => Math.round(t * FPS);

// ---------------- places ----------------
export const TREE: V3 = [0, 0, 0];      // the old banyan on a low mound; the village is west (x -24..-40)
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 264, light: "night", place: "v" },     // who peeked from the old banyan at night with glowing eyes?
  { id: 2, a: 264, b: 462, light: "golden", place: "v" },  // outside Rampur village stood an old banyan
  { id: 3, a: 462, b: 768, light: "night", place: "v" },   // at night: whispering, two yellow eyes
  { id: 4, a: 768, b: 960, light: "night", place: "v" },   // villagers said: the banyan ghost
  { id: 5, a: 960, b: 1260, light: "night", place: "v" },  // but ten-year-old Chotu went there one night with a torch
  { id: 6, a: 1260, b: 1560, light: "night", place: "v" }, // wind, the whisper again; his heart thumped
  { id: 7, a: 1560, b: 1716, light: "night", place: "v" }, // he gathered courage and turned the torch up
  { id: 8, a: 1716, b: 1950, light: "night", place: "v" }, // on the branch: an owl and her three little chicks
  { id: 9, a: 1950, b: 2310, light: "night", place: "v" }, // the whisper? the hanging roots rubbing in the wind
  { id: 10, a: 2310, b: 2544, light: "day", place: "v" },  // next morning the whole village came to see the owlets
  { id: 11, a: 2544, b: TOTAL, light: "golden", place: "v" }, // the biggest ghost is our own fear
];
export const XFADE: Record<number, number> = { 2: 24, 3: 24, 4: 18, 5: 18, 6: 18, 7: 12, 8: 18, 9: 18, 10: 24, 11: 24 };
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
  aankhen: 2.44, kaun: 2.88, jhaankta: 3.4,
  rampur: 4.58, bargad: 6.98,
  raat: 7.78, phus: 9.62, do: 11.36, peeli: 11.62, aankhen2: 12.08, chamakti: 12.4,
  gaon: 12.88, kehte: 14.06, bargad2: 15.02, bhoot: 15.66,
  par: 16.14, das: 16.82, chotu: 17.5, torch: 18.74, pahunch: 19.72,
  hawa: 21.16, phus2: 23.08, chotu2: 23.82, dil: 24.98, zor: 25.18, dhadka: 25.68,
  usne: 26.04, himmat: 26.8, torch2: 27.56, upar: 27.92, ghumai: 28.3,
  daal: 28.66, ullu: 30.36, teen: 31.48, nanhe: 31.8, bachche: 32.14,
  aur: 32.54, phus3: 33.2, jaden: 36.18, ragad: 37.3, sarsar: 37.78,
  agli: 38.58, subah: 39.54, gaon2: 40.56, dekhne: 41.9,
  sabse: 42.54, bada: 43.58, bhoot2: 43.82, apna: 45.02, dar: 45.46,
};
const T = (f: number) => f / FPS;
/** Chotu's walk in shot 5: x along the path */
export const chotuX = (t: number) => -14 + 9.2 * smooth((t - 960 / FPS) / (EV.pahunch + 0.4 - 960 / FPS));
/** torch pitch: 0 = forward, 1 = pointing up at the branch */
export const torchUp = (id: number, t: number) => (id < 7 ? 0 : id === 7 ? smooth((t - EV.torch2) / 0.7) : id === 8 ? 1 : 0);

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
const VB = (x: number, y: number, z: number): V3 => add(TREE, [x, y, z]);
const S1 = (f: number): Shot => { const u = glide(f / 264); return { pos: lerp3(VB(2.2, 2.4, 14), VB(1.4, 3.6, 10), u), look: VB(0.8, 5.6, 5), fov: 44 }; };
const S2 = (f: number): Shot => { const u = glide((f - 264) / 198); return { pos: lerp3(VB(-46, 7, 34), VB(-41, 6, 29), u), look: VB(-6, 4, 0), fov: 44 }; };
const S3 = (f: number) => dolly(VB(6, 2.0, 17), VB(0.5, 4.2, 2), pushK(f, 462, 0.0008), { fov: 44 });
const S4 = (f: number) => dolly(VB(-30, 1.6, 9.5), VB(-30, 1.35, 3.2), pushK(f, 768, 0.0010), { fov: 44 });
const S5 = (f: number): Shot => { const cx = chotuX(f / FPS); return { pos: VB(cx - 0.4, 1.3, 9.4), look: VB(cx + 0.5, 1.4, 4.4), fov: 44 }; };
const S6 = (f: number) => dolly(VB(-3.3, 1.25, 7.4), VB(-4.6, 1.05, 4.2), pushK(f, 1260, 0.0010), { fov: 44 });
const S7 = (f: number) => dolly(VB(-5.4, 0.95, 8.8), VB(-4.0, 1.9, 3.0), pushK(f, 1560, 0.0012), { fov: 44 });
const S8 = (f: number) => dolly(VB(0.35, 3.7, 8.4), VB(0.7, 4.75, 2.7), pushK(f, 1716, 0.0012), { fov: 44 });
const S9 = (f: number) => dolly(VB(0.9, 1.5, 10.2), VB(0.2, 1.7, 5.5), pushK(f, 1950, 0.0006), { fov: 44 });
const S10 = (f: number): Shot => { const u = glide((f - 2310) / 234); return { pos: lerp3(VB(0.5, 1.8, 16), VB(0.5, 2.2, 14), u), look: VB(0.4, 3.0, 4), fov: 46 }; };
const S11 = (f: number): Shot => { const u = glide((f - 2544) / 276); return { pos: lerp3(VB(1.4, 1.35, 10.2), VB(4, 5.5, 22), u), look: lerp3(VB(1.0, 1.3, 7.5), VB(0.5, 4, 0), u), fov: 44 }; };
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 252, s: S2 }], 3: [{ f: 450, s: S3 }], 4: [{ f: 759, s: S4 }], 5: [{ f: 951, s: S5 }], 6: [{ f: 1251, s: S6 }],
  7: [{ f: 1554, s: S7 }], 8: [{ f: 1707, s: S8 }], 9: [{ f: 1941, s: S9 }], 10: [{ f: 2298, s: S10 }], 11: [{ f: 2532, s: S11 }],
};

// ---------------- thumbnail mode ----------------
export type ThumbPerson = { who: string; x: number; y?: number; z: number; expr?: string; prop?: unknown; headTilt?: number; mode?: string; scale?: number };
export type ThumbDef = { id?: number; t?: number; cam?: { pos: V3; look: V3; fov?: number; roll?: number }; cInf?: number; focus?: V3; hide?: boolean; people?: ThumbPerson[]; coast?: boolean; yaks?: never[] };
export const THUMB: ThumbDef | null = (getInputProps() as { thumb?: ThumbDef }).thumb ?? null;
export const camAt = (id: number, f: number): Cam => THUMB?.cam ? { fov: 40, roll: 0, ...THUMB.cam } : run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 2 }, { f: 264, cInf: 0.5 }, { f: 462, cInf: 1 }, { f: 768, cInf: 3 }, { f: 960, cInf: 2 }, { f: 1260, cInf: 3 },
  { f: 1560, cInf: 2 }, { f: 1716, cInf: 2 }, { f: 1950, cInf: 2 }, { f: 2310, cInf: 1 }, { f: 2544, cInf: 2 },
];
export const dofAt = (f: number) => {
  if (THUMB?.cam) { const fp = THUMB.focus ?? THUMB.cam.look; return { cInf: THUMB.cInf ?? 8, focus: (_f: number) => fp }; }
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
