// Our own flat drawings for Bhaag 1 (same Pen + plum ink as toon.ts): Bholu the yak (side view, walk / stand / graze /
// chew), the swimming ammonite, the fossil spiral (decal), the hoofprint in mud (wet -> dry), seaweed, bubbles, light rays.
import { Pen, INK, mix, shade } from "./toon";

type P2 = [number, number];
const TAU = Math.PI * 2;
const ell = (cx: number, cy: number, rx: number, ry: number, n = 40, rot = 0, wob = 0, seed = 1): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, k = 1 + wob * Math.sin(a * 5 + seed) * Math.cos(a * 3 + seed * 2);
    const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return out;
};
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]); }
  return out;
};

// ---------------- Bholu (yak), design 1100 x 800, hooves on y = 780, facing +x (right) ----------------
export const YAK_W = 1100, YAK_H = 800, YAK_SOLE = 780;
const FUR = "#38313a", FUR_LIT = "#5a4f5a", FUR_DARK = "#241e26", HORN = "#c9c1b0", HOOF = "#2a2226", MUZZLE = "#5b4a50", PATCH = "#f3efe6", BELL = "#d9a531";
export type YakMode = "stand" | "walk" | "graze" | "chew";
export type YakOpts = { mode?: YakMode; phase?: number; chew?: number; blink?: number; head?: number; light?: number; sit?: boolean; reach?: number };
/** Bhaag 2: sit = lying down with the legs folded (drawing shifted 140 left so the stretched neck fits); reach 0..1 = neck stretched forward */
export const yak = (p: Pen, o: YakOpts = {}) => {
  if (o.sit) { p.g.save(); p.g.translate(-140, 0); yakBody(p, o); p.g.restore(); } else yakBody(p, o);
};
const yakBody = (p: Pen, o: YakOpts) => {
  const { mode = "stand", phase = 0, chew = 0, blink = 0, sit = false, reach = 0 } = o;
  const walk = mode === "walk";
  const bob = walk ? 6 * Math.cos(2 * TAU * phase) : 0;
  const by = (sit ? 585 : 430) + bob; // body centre
  // legs: far pair darker, drawn first. Hip / shoulder anchors; walk = 4-beat cycle
  const legs: { x: number; ph: number; far: boolean }[] = [
    { x: 330, ph: 0.5, far: true }, { x: 690, ph: 0.0, far: true }, { x: 370, ph: 0.0, far: false }, { x: 730, ph: 0.5, far: false },
  ];
  const leg = (L: { x: number; ph: number; far: boolean }) => {
    const c = (((phase + L.ph) % 1) + 1) % 1;
    let fx = L.x, lift = 0;
    if (walk) { if (c < 0.6) fx = L.x + 70 - (c / 0.6) * 140; else { const s = (c - 0.6) / 0.4; fx = L.x - 70 + s * 140; lift = 38 * Math.sin(Math.PI * s); } }
    const top: P2 = [L.x, by + 90], knee: P2 = [(L.x + fx) / 2 + 8, by + 210 - lift * 0.5], foot: P2 = [fx, YAK_SOLE - 22 - lift];
    const col = L.far ? FUR_DARK : FUR;
    p.line([top, knee, foot], col, 56, true);
    p.poly([[foot[0] - 30, foot[1] - 6], [foot[0] + 30, foot[1] - 6], [foot[0] + 34, foot[1] + 22], [foot[0] - 32, foot[1] + 22]], HOOF, 9);
    p.stroke([[foot[0] + 2, foot[1]], [foot[0] + 2, foot[1] + 20]], 4, "#120c10"); // split hoof
  };
  if (!sit) legs.filter((l) => l.far).forEach(leg);
  else { // folded legs: a far foreleg tucked forward, a hind hoof peeking out
    p.line([[300, by + 120], [250, by + 170], [330, by + 182]], FUR_DARK, 50, true);
    p.poly([[320, by + 168], [372, by + 170], [376, by + 196], [318, by + 196]], HOOF, 8);
  }
  // tail with a tuft
  const tsw = walk ? 14 * Math.sin(TAU * phase) : 6 * Math.sin(TAU * phase * 0.5);
  p.line(curve([200, by - 60], [150, by + 30], [158 + tsw, by + 150]), FUR, 22, true);
  p.poly(ell(160 + tsw, by + 185, 30, 55, 24, 0.15, 0.25, 3), FUR_DARK, 9);
  // body: big shaggy barrel with a hump over the shoulders and a hairy skirt
  const body: P2[] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * TAU, x = 510 + 300 * Math.cos(a), yb = by + 175 * Math.sin(a);
    const hump = Math.max(0, Math.cos(((x - 690) / 260) * Math.PI)) * (Math.sin(a) < 0 ? -70 : 0);
    body.push([x, yb + hump]);
  }
  p.gradFill(body, FUR, FUR_DARK, -1.2, 0.3);
  // skirt fringe (long belly hair) as a zig-zag band below the barrel
  const skirt: P2[] = [];
  for (let i = 0; i <= 26; i++) { const x = 250 + i * 20, y = by + 150 + (i % 2 ? 62 : 34) + (walk ? 6 * Math.sin(TAU * phase + i) : 0); skirt.push([x, y]); }
  p.poly([[250, by + 110], ...skirt, [770, by + 110]], FUR_DARK, 0);
  p.poly(body, null, 11);
  // fur strokes
  for (let i = 0; i < 26; i++) {
    const x = 280 + (i * 173) % 470, y = by - 90 + ((i * 97) % 200);
    p.stroke([[x, y], [x + 8, y + 34]], 5, FUR_LIT);
  }
  if (!sit) legs.filter((l) => !l.far).forEach(leg);
  else {
    p.line([[700, by + 90], [760, by + 165], [860, by + 178]], FUR, 54, true);
    p.poly([[850, by + 160], [905, by + 163], [910, by + 194], [846, by + 194]], HOOF, 9);
    p.stroke([[878, by + 164], [878, by + 192]], 4, "#120c10");
  }
  // head: down to the grass (graze), up and chewing (chew / stand / walk)
  const hd = mode === "graze" ? 1 : 0;
  const hx = 870 + 30 * hd + 160 * reach, hy = by - 20 + 250 * hd + 70 * reach + (walk ? 8 * Math.sin(2 * TAU * phase + 1) : 0);
  // neck
  p.poly([[660, by - 120], [hx - 30, hy - 70], [hx - 10, hy + 70], [700, by + 90]], FUR, 0);
  // bell on a strap
  p.stroke(curve([hx - 90, hy + 20], [hx - 70, hy + 90], [hx - 30, hy + 60]), 10, "#7a3b2a");
  p.poly([[hx - 90, hy + 95], [hx - 62, hy + 95], [hx - 54, hy + 140], [hx - 98, hy + 140]], BELL, 7);
  p.dot(hx - 76, hy + 146, 9, INK);
  // head shape (long face, broad muzzle), slightly rotated when grazing
  const rot = hd * 0.85 + 0.25 * reach;
  const R = (q: P2): P2 => [hx + (q[0] - hx) * Math.cos(rot) - (q[1] - hy) * Math.sin(rot), hy + (q[0] - hx) * Math.sin(rot) + (q[1] - hy) * Math.cos(rot)];
  const head = ell(hx + 40, hy, 105, 82, 40, 0.18, 0.04, 2).map(R);
  // horns: out and up, curling forward
  for (const [dx, far] of [[-10, true], [35, false]] as const) {
    const b0 = R([hx + dx, hy - 62]);
    const horn = [b0, R([hx + dx - 40, hy - 150]), R([hx + dx + 10, hy - 205])];
    p.line(curve(horn[0], horn[1], horn[2]), far ? shade(HORN, 0.8) : HORN, 24, true);
  }
  p.gradFill(head, FUR, FUR_DARK, -1.2, 0.3);
  p.poly(head, null, 10);
  // white forehead patch
  p.poly(ell(hx + 40, hy - 40, 34, 26, 20, 0.3, 0.2, 5).map(R), PATCH, 0);
  // ear
  p.poly(ell(hx - 40, hy - 30, 38, 18, 20, -0.5).map(R), FUR_DARK, 8);
  // muzzle + jaw (chewing moves the jaw)
  const jaw = 10 * Math.max(0, Math.sin(TAU * chew));
  p.poly(ell(hx + 118, hy + 30 + jaw * 0.4, 52, 40, 28, 0.25).map(R), MUZZLE, 9);
  p.dot(...R([hx + 140, hy + 22]), 7, INK);
  if (mode === "chew" || mode === "graze") { // grass blades sticking out of the mouth
    for (let k = 0; k < 5; k++) {
      const a = R([hx + 150, hy + 52 + jaw]);
      p.stroke([a, [a[0] + 26 + k * 9, a[1] + 12 - k * 11 + (k % 2) * 6]], 5, k % 2 ? "#8faa45" : "#a7b95a");
    }
  }
  // eye: half-closed, deeply unimpressed
  const [ex, ey] = R([hx + 62, hy - 6]);
  p.ell(ex, ey, 17, 13, "#ffffff", 5);
  p.dot(ex + 4, ey + 3, 7, INK);
  const lid = 0.55 + 0.45 * blink; // eyelid covers 55 % (bored) .. 100 % (blink)
  p.clip(ell(ex, ey, 17, 13, 24), () => p.poly([[ex - 20, ey - 15], [ex + 20, ey - 15], [ex + 20, ey - 13 + 26 * lid], [ex - 20, ey - 13 + 26 * lid]], FUR, 0));
  p.stroke([[ex - 18, ey - 13 + 26 * lid], [ex + 18, ey - 13 + 26 * lid]], 5, INK);
};

// ---------------- ammonite, design 700 x 600, swims toward -x (shell behind, arms ahead) ----------------
const SHELL = "#e9c99a", SHELL_D = "#b98a5c", STRIPE = "#9a5f3a", ARM = "#e7907f";
export const ammonite = (p: Pen, t: number, seed = 0) => {
  const cx = 430, cy = 300, R0 = 210;
  // arms (tentacles) from the aperture on the left, waving
  for (let k = 0; k < 9; k++) {
    const y0 = cy + 40 + (k - 4) * 14, w = Math.sin(t * 3 + k * 0.8 + seed) * 22;
    const a: P2 = [cx - 170, y0], m: P2 = [cx - 290, y0 + (k - 4) * 12 + w], b: P2 = [cx - 390 + (k % 3) * 20, y0 + (k - 4) * 26 - w];
    p.line(curve(a, m, b), mix(ARM, "#c4624f", (k % 3) * 0.25), 14, true);
  }
  // hood + eye at the aperture
  p.poly(ell(cx - 165, cy + 30, 70, 85, 30, 0.2), "#d97f6c", 9);
  p.ell(cx - 185, cy - 5, 24, 24, "#ffffff", 6);
  p.dot(cx - 192, cy - 2, 11, INK);
  // the shell: a planispiral coil with ribs and growth stripes
  p.poly(ell(cx, cy, R0, R0 * 0.97, 60), SHELL, 11);
  const spiral = (r0: number, turns: number, w: number, col: string) => {
    const pts: P2[] = [];
    for (let i = 0; i <= 160; i++) { const a = (i / 160) * turns * TAU, r = r0 * Math.exp(-0.17 * a); pts.push([cx + r * Math.cos(a + 2.4), cy + r * Math.sin(a + 2.4) * 0.97]); }
    p.stroke(pts, w, col);
  };
  for (let k = 0; k < 40; k++) { // ribs: short radial strokes that shrink inward along the coil
    const a = k * 0.42, r1 = R0 * 0.98 * Math.exp(-0.17 * a), r2 = r1 * 0.66;
    const ang = a + 2.4, rib = (r: number): P2 => [cx + r * Math.cos(ang), cy + r * Math.sin(ang) * 0.97];
    p.stroke([rib(r1), rib(r2)], Math.max(2, 7 - k * 0.12), k % 3 ? SHELL_D : STRIPE);
  }
  spiral(R0 * 0.98, 3.2, 8, INK);
  p.dot(cx, cy, 10, INK);
  p.arc(cx, cy, R0 * 0.9, R0 * 0.88, 200, 300, 8, "rgba(255,255,255,0.45)"); // a soft painted highlight
};

// ---------------- fossil decal (512 x 512, transparent outside): the spiral pressed into stone ----------------
export const fossilDecal = (p: Pen, rock = "#8b8580") => {
  const cx = 256, cy = 256, R0 = 200, lit = shade(rock, 1.18), dk = shade(rock, 0.62);
  p.poly(ell(cx, cy, R0 * 1.06, R0 * 1.02, 48, 0, 0.03, 4), mix(rock, "#cbbfa8", 0.25), 0); // a lighter matrix rim
  p.poly(ell(cx, cy, R0, R0 * 0.97, 60), shade(rock, 0.92), 0);
  for (let k = 0; k < 44; k++) {
    const a = k * 0.4, r1 = R0 * 0.97 * Math.exp(-0.17 * a), r2 = r1 * 0.68, ang = a + 0.6;
    const pt = (r: number): P2 => [cx + r * Math.cos(ang), cy + r * Math.sin(ang) * 0.97];
    p.stroke([pt(r1), pt(r2)], Math.max(3, 9 - k * 0.15), k % 2 ? dk : lit); // ribs read as ridges: lit edge + shadow edge
  }
  const pts: P2[] = [];
  for (let i = 0; i <= 180; i++) { const a = (i / 180) * 3.3 * TAU, r = R0 * 0.97 * Math.exp(-0.17 * a); pts.push([cx + r * Math.cos(a + 0.6), cy + r * Math.sin(a + 0.6) * 0.97]); }
  p.stroke(pts, 10, shade(rock, 0.45));
  p.stroke(pts.map(([x, y]) => [x - 3, y - 3] as P2), 3, lit);
  p.dot(cx, cy, 12, shade(rock, 0.4));
};

/** a loose stone's top face (round, 512): rock colour with the spiral */
export const stoneTop = (p: Pen) => {
  p.poly(ell(256, 256, 250, 240, 48, 0, 0.05, 7), "#7d7772", 0);
  for (let i = 0; i < 30; i++) p.dot(40 + ((i * 131) % 430), 40 + ((i * 197) % 430), 3 + (i % 4), i % 2 ? "#6a6460" : "#948d87");
  p.g.save(); p.g.translate(256, 256); p.g.scale(0.78, 0.78); p.g.translate(-256, -256);
  fossilDecal(p, "#7d7772");
  p.g.restore();
};

// ---------------- mud patch + hoofprint (flat decals, 512 x 512) ----------------
const lerpHex = (a: string, b: string, t: number) => mix(a, b, Math.max(0, Math.min(1, t)));
export const mudPatch = (p: Pen, dry: number, print: number) => {
  const wet = 1 - dry;
  p.poly(ell(256, 256, 245, 200, 48, 0.1, 0.12, 3), lerpHex("#4a3424", "#8c6a48", dry), 0);
  p.poly(ell(240, 250, 190, 150, 40, 0.1, 0.1, 6), lerpHex("#3a281b", "#7d5e40", dry), 0);
  if (wet > 0.1) for (let k = 0; k < 5; k++) p.poly(ell(150 + k * 55, 210 + (k % 2) * 70, 26, 9, 16, 0.2), `rgba(190,205,230,${0.45 * wet})`, 0); // wet shine
  if (print > 0) hoof(p, 262, 262, 1, dry, print);
  if (dry > 0.55) { // cracks as it dries
    const a = (dry - 0.55) / 0.45;
    for (let k = 0; k < 9; k++) {
      const x0 = 80 + (k * 53) % 350, y0 = 90 + (k * 89) % 320;
      p.stroke([[x0, y0], [x0 + 30, y0 + 12], [x0 + 44, y0 + 40]], 3, `rgba(60,40,25,${0.8 * a})`);
    }
  }
};
/** cloven hoofprint (two toe pits) at (x, y), scale s; print 0..1 = how deep it has been pressed */
const hoof = (p: Pen, x: number, y: number, s: number, dry: number, print: number) => {
  const pit = lerpHex("#24170f", "#5e4630", dry), rim = lerpHex("#6a4a32", "#b08d66", dry);
  for (const side of [-1, 1]) {
    const toe = ell(x + side * 34 * s, y, 30 * s, 62 * s, 28, side * 0.12, 0.06, side + 3);
    p.poly(toe.map(([px, py]) => [px + side * 4, py + 6] as P2), rim, 0);
    p.g.globalAlpha = print; p.poly(toe, pit, 0); p.g.globalAlpha = 1;
  }
  p.poly(ell(x, y + 92 * s, 18 * s, 12 * s, 16), pit, 0); // dew-claw dents behind
};

// ---------------- underwater pieces ----------------
export const kelp = (p: Pen, t: number, seed: number, col = "#3f8f5a") => { // 300 x 1000, rooted at the bottom centre
  const pts: P2[] = [];
  for (let i = 0; i <= 14; i++) { const y = 990 - i * 66, w = Math.sin(t * 1.4 + i * 0.45 + seed) * (6 + i * 3.2); pts.push([150 + w, y]); }
  p.line(pts, col, 22, true);
  for (let i = 2; i < 14; i += 2) {
    const [x, y] = pts[i], s = i % 4 ? 1 : -1;
    p.poly(ell(x + s * 46, y - 10, 50, 18, 18, s * -0.5), shade(col, i % 4 ? 1.1 : 0.9), 7);
  }
};
export const bubble = (p: Pen) => { p.ell(64, 64, 52, 52, "rgba(220,245,255,0.35)", 7); p.arc(64, 64, 34, 34, 200, 260, 7, "rgba(255,255,255,0.8)"); };
export const ray = (p: Pen) => { // soft light shaft (soft card), 128 x 1024
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, "rgba(220,250,255,0.42)"); gr.addColorStop(1, "rgba(220,250,255,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(44, 0); g.lineTo(84, 0); g.lineTo(128, 1024); g.lineTo(0, 1024); g.closePath(); g.fill();
};
export const dust = (p: Pen, t: number) => { // brushed-off dust puff, 256 x 256, soft
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9, r = 30 + 70 * t;
    p.ell(128 + Math.cos(a) * r, 150 + Math.sin(a) * r * 0.5 - 40 * t, 26 + 20 * t, 20 + 14 * t, `rgba(214,196,160,${0.75 * (1 - t)})`, 0);
  }
};

// ================= Bhaag 2 =================
/** the ammonite shell alone (512 x 512): a dead shell sinking / lying on the seabed */
export const ammoShell = (p: Pen) => {
  const cx = 256, cy = 256, R0 = 215;
  p.poly(ell(cx, cy, R0, R0 * 0.97, 60), "#e3c9a2", 11);
  for (let k = 0; k < 40; k++) {
    const a = k * 0.42, r1 = R0 * 0.98 * Math.exp(-0.17 * a), r2 = r1 * 0.66, ang = a + 2.4;
    const rib = (r: number): P2 => [cx + r * Math.cos(ang), cy + r * Math.sin(ang) * 0.97];
    p.stroke([rib(r1), rib(r2)], Math.max(2, 7 - k * 0.12), k % 3 ? "#b59570" : "#946a48");
  }
  const pts: P2[] = [];
  for (let i = 0; i <= 160; i++) { const a = (i / 160) * 3.2 * TAU, r = R0 * 0.98 * Math.exp(-0.17 * a); pts.push([cx + r * Math.cos(a + 2.4), cy + r * Math.sin(a + 2.4) * 0.97]); }
  p.stroke(pts, 8, INK);
  p.dot(cx, cy, 10, INK);
};
/** seabed silt settling over the shell (512 x 512, transparent; u 0..1 = how much is buried) */
export const silt = (p: Pen, u: number) => {
  const hh = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const n = Math.round(40 + 520 * u);
  for (let i = 0; i < n; i++) {
    const a = hh(i, 1) * TAU, r = 250 * Math.sqrt(hh(i, 2)) * (0.55 + 0.45 * u), rad = 14 + 30 * hh(i, 3);
    p.g.globalAlpha = Math.min(1, 0.25 + 0.9 * u);
    p.dot(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, rad, i % 3 ? "#d9c79a" : i % 2 ? "#cdb98b" : "#e6d6ad");
  }
  p.g.globalAlpha = 1;
};
/** a grass tuft just out of Bholu's reach (256 x 256, rooted bottom centre) */
export const tuft = (p: Pen, eaten = 0) => {
  const n = Math.round(9 * (1 - 0.6 * eaten));
  for (let k = 0; k < n; k++) {
    const x0 = 128 + (k - n / 2) * 9, a = -Math.PI / 2 + (k - n / 2) * 0.13, l = 150 + 60 * Math.sin(k * 2.3);
    p.line(curve([x0, 250], [x0 + Math.cos(a) * l * 0.5 + 6, 250 + Math.sin(a) * l * 0.55], [x0 + Math.cos(a) * l, 250 + Math.sin(a) * l]), k % 2 ? "#8fae47" : "#a9c25a", 13, true);
  }
  p.poly([[60, 250], [196, 250], [180, 238], [76, 238]], "#6f6a45", 0);
};
/** the snail, design 600 x 400, foot on y = 380, facing +x; t drives the crawl ripple and the eye stalks */
export const snail = (p: Pen, t: number) => {
  const st = 1 + 0.05 * Math.sin(t * 5), BODY = "#a6a77a", BODY_D = "#7f8159";
  const fx = (x: number) => 300 + (x - 300) * st;
  // foot + head
  const foot: P2[] = [[fx(40), 378], [fx(120), 352], [fx(300), 336], [fx(470), 318], [fx(520), 250], [fx(565), 255], [fx(585), 330], [fx(575), 378]];
  p.gradFill(foot, BODY, BODY_D, -1.3, 0.4);
  p.poly(foot, null, 9);
  p.stroke([[fx(80), 372], [fx(540), 366]], 5, "rgba(235,245,240,0.7)"); // slime sheen
  // eye stalks (wobble)
  const w = Math.sin(t * 2.2) * 8;
  for (const [bx, ex, ey, far] of [[fx(522), fx(552) + w, 150, true], [fx(548), fx(592) + w * 0.7, 160, false]] as const) {
    p.line([[bx, 262], [(bx + ex) / 2 + 4, 205], [ex, ey + 12]], far ? BODY_D : BODY, 15, true);
    p.ell(ex, ey, 17, 17, "#ffffff", 6); p.dot(ex + 4, ey + 2, 8, INK);
  }
  p.arc(fx(568), 300, 16, 10, 20, 160, 5, INK); // small smile
  // shell: brown spiral with growth stripes
  const cx = 270, cy = 205, R0 = 150;
  p.poly(ell(cx, cy, R0, R0 * 0.95, 60), "#c98b4a", 11);
  for (let k = 0; k < 7; k++) p.arc(cx - 10 + k * 3, cy + 4, R0 * (0.9 - k * 0.11), R0 * (0.86 - k * 0.11), 200 + k * 15, 340 + k * 10, 7, k % 2 ? "#a8693a" : "#e2b073");
  const pts: P2[] = [];
  for (let i = 0; i <= 140; i++) { const a = (i / 140) * 2.6 * TAU, r = R0 * 0.97 * Math.exp(-0.2 * a); pts.push([cx + r * Math.cos(a + 1.2), cy + r * Math.sin(a + 1.2) * 0.95]); }
  p.stroke(pts, 8, INK);
  p.arc(cx, cy, R0 * 0.82, R0 * 0.8, 205, 285, 9, "rgba(255,255,255,0.45)");
};
/** glossy slime trail (512 x 64, soft card) */
export const slime = (p: Pen) => {
  p.poly([[0, 14], [512, 10], [512, 54], [0, 50]], "rgba(215,235,240,0.75)", 0);
  p.stroke([[0, 24], [512, 22]], 6, "rgba(255,255,255,0.9)");
};
/** white foam wake behind India (256 x 512, soft card, the plate's tip at the top) */
export const wake = (p: Pen, t: number) => {
  for (let k = 0; k < 5; k++) {
    const y = 40 + k * 90 + ((t * 120) % 90), sp = 30 + y * 0.35;
    p.stroke([[128 - sp, y + 40], [128, y], [128 + sp, y + 40]], 10 - k, `rgba(255,255,255,${0.75 - k * 0.12})`);
  }
};
/** marine snow (64 x 64 soft dot) */
export const snow = (p: Pen) => { p.dot(32, 32, 20, "rgba(240,250,245,0.8)"); };

// ================= Bhaag 4 =================
const hh4 = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** fragment positions on the limestone face (1024 x 1024 canvas) */
export const FRAGS: [number, number, number, number][] = [[260, 300, 0, 1], [640, 220, 1, 1.1], [780, 560, 2, 0.9], [380, 640, 1, 0.8], [560, 430, 0, 0.7], [180, 820, 2, 1], [820, 860, 0, 0.8], [470, 880, 1, 0.9]];
/** grey summit limestone with small fossil fragments: crinoid stem discs, shell bits, a trilobite piece (1024 x 1024) */
export const limestone = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#9a958a"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? "rgba(150,146,135,0.35)" : "rgba(215,210,198,0.4)"; g.fillRect(0, i * 58 + 20 * hh4(i, 1), 1024, 10 + 16 * hh4(i, 2)); }
  for (let i = 0; i < 900; i++) { g.fillStyle = hh4(i, 3) < 0.5 ? "rgba(120,116,108,0.35)" : "rgba(235,232,222,0.4)"; g.beginPath(); g.arc(hh4(i, 4) * 1024, hh4(i, 5) * 1024, 1.5 + 3 * hh4(i, 6), 0, 7); g.fill(); }
  for (const [x, y, k, sc] of FRAGS) fragment(p, x, y, k, sc, "#8e877a");
};
const fragment = (p: Pen, x: number, y: number, k: number, sc: number, col: string) => {
  if (k === 0) { // crinoid stem: a short stack of discs
    for (let j = 0; j < 4; j++) { p.ell(x + j * 18 * sc, y - j * 6 * sc, 16 * sc, 22 * sc, "#ede6d4", 6); p.dot(x + j * 18 * sc, y - j * 6 * sc, 4 * sc, col); }
  } else if (k === 1) { // a broken shell (half a ribbed fan)
    p.ell(x, y, 46 * sc, 34 * sc, "#ede6d4", 6, 180, 360);
    for (let j = 0; j < 6; j++) { const a = Math.PI + (j / 5) * Math.PI; p.stroke([[x, y], [x + Math.cos(a) * 44 * sc, y + Math.sin(a) * 32 * sc]], 3, col); }
  } else { // a trilobite piece: segmented body
    p.ell(x, y, 30 * sc, 44 * sc, "#ede6d4", 6);
    for (let j = -2; j <= 2; j++) p.stroke([[x - 24 * sc, y + j * 14 * sc], [x + 24 * sc, y + j * 14 * sc]], 3, col);
    p.stroke([[x, y - 40 * sc], [x, y + 40 * sc]], 3, col);
  }
};
/** glow rings around the fragments (1024 x 1024, soft card over the face) */
export const fragGlow = (p: Pen, k: number) => {
  for (const [x, y, , sc] of FRAGS) { p.g.globalAlpha = k; p.ell(x, y, 64 * sc, 64 * sc, null, 0); p.g.lineWidth = 9; p.g.strokeStyle = "#fff4b0"; p.g.beginPath(); p.g.ellipse(x, y, 66 * sc, 58 * sc, 0, 0, 7); p.g.stroke(); }
  p.g.globalAlpha = 1;
};
/** sea lily (crinoid): stalk + feathery crown, 300 x 1000 rooted bottom centre */
export const crinoid = (p: Pen, t: number, seed: number) => {
  const sw = (y: number) => Math.sin(t * 1.1 + seed + y / 300) * (1000 - y) * 0.03;
  const stalk: [number, number][] = []; for (let y = 1000; y >= 330; y -= 40) stalk.push([150 + sw(y), y]);
  p.line(stalk, seed % 2 ? "#c98a6a" : "#b27a9a", 16, true);
  const [cx, cy] = stalk[stalk.length - 1];
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI / 2 + (k - 4) * 0.28 + 0.08 * Math.sin(t * 2 + k + seed), l = 230 + 20 * Math.sin(k * 1.7);
    const pts: [number, number][] = []; for (let j = 0; j <= 8; j++) { const r = (j / 8) * l, bend = 0.5 * (j / 8) ** 2 * Math.sign(k - 4); pts.push([cx + Math.cos(a + bend) * r, cy + Math.sin(a + bend) * r]); }
    p.line(pts, seed % 2 ? "#f0a07a" : "#e48fb4", 12, true);
  }
  p.ell(cx, cy, 30, 24, seed % 2 ? "#d9825e" : "#c870a0", 6);
};
/** trilobite, top view tilted (500 x 400), head toward +x */
export const trilobite = (p: Pen, t: number) => {
  const wig = Math.sin(t * 10) * 4;
  for (let k = 0; k < 7; k++) { const x = 150 + k * 32; p.stroke([[x, 200], [x - 10, 110 + wig]], 7, INK); p.stroke([[x, 200], [x - 10, 290 - wig]], 7, INK); }
  p.poly(ell(260, 200, 170, 95, 40), "#8a6d55", 10);
  p.poly(ell(400, 200, 70, 92, 30), "#9e7d61", 9); // head shield
  for (let k = 0; k < 8; k++) p.stroke([[130 + k * 30, 120], [130 + k * 30, 280]], 5, "#5e4836");
  p.stroke([[110, 200], [440, 200]], 6, "#5e4836");
  p.dot(420, 160, 10, INK); p.dot(420, 240, 10, INK);
  p.ell(424, 156, 4, 4, "#ffffff", 0);
};
/** a scallop shell (sip) for the lift (512 x 512) */
export const scallop = (p: Pen) => {
  const cx = 256, cy = 330;
  const fan: [number, number][] = []; for (let k = 0; k <= 30; k++) { const a = Math.PI * (1.08 + 0.84 * (k / 30)); fan.push([cx + Math.cos(a) * 210, cy + Math.sin(a) * 230]); }
  p.poly([[cx, cy], ...fan], "#f2b38a", 11);
  for (let k = 0; k <= 10; k++) { const a = Math.PI * (1.12 + 0.76 * (k / 10)); p.stroke([[cx, cy], [cx + Math.cos(a) * 200, cy + Math.sin(a) * 220]], 6, "#d07f5c"); }
  p.poly([[cx - 70, cy + 4], [cx + 70, cy + 4], [cx + 40, cy + 60], [cx - 40, cy + 60]], "#e9a27a", 9);
};
/** a little sparkle (128 x 128, soft) */
export const sparkle = (p: Pen) => { p.poly([[64, 4], [74, 54], [124, 64], [74, 74], [64, 124], [54, 74], [4, 64], [54, 54]], "rgba(255,250,200,0.95)", 0); };

// ================= Bhaag 5 =================
/** a fat cartoon arrow pointing +x (512 x 256), ink rim; cross = a red X stamped over it (0..1) */
export const arrow2D = (p: Pen, col: string, cross = 0) => {
  p.poly([[20, 92], [300, 92], [300, 30], [490, 128], [300, 226], [300, 164], [20, 164]], col, 12);
  if (cross > 0.01) {
    p.g.globalAlpha = Math.min(1, cross);
    p.stroke([[170, 20], [370, 236]], 34, "#ffffff"); p.stroke([[370, 20], [170, 236]], 34, "#ffffff");
    p.stroke([[170, 20], [370, 236]], 22, "#d8262c"); p.stroke([[370, 20], [170, 236]], 22, "#d8262c");
    p.g.globalAlpha = 1;
  }
};
/** a puff of snow / dust thrown off a slope (256 x 256, soft); t 0..1 grows and fades */
export const puff = (p: Pen, t: number, col = "255,255,255") => {
  const g = p.g, k = Math.max(0, Math.min(1, t));
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = 40 + 60 * k, x = 128 + Math.cos(a) * r * 0.8, y = 150 - Math.abs(Math.sin(a)) * r * 0.7;
    const gr = g.createRadialGradient(x, y, 0, x, y, 40 + 45 * k);
    gr.addColorStop(0, `rgba(${col},${0.85 * (1 - k)})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
};
