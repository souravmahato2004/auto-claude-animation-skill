// Bhaag 1 world: one three.js scene with two far-apart places.
//  LAND (around the origin): procedural Himalaya (red-ochre strata hills, grey rock, snow peaks to the -z side),
//  a compact Mustang village (whitewash / mud-ochre flat-roofed houses, dark parapets, firewood on the roofs, dry
//  stone walls, poplars, barley terraces), the dry high pasture with rocks, grass tufts, the layered boulder with the
//  embedded spiral and the loose fossil stone.
//  SEA (x = 5000): the ancient sea floor (sand ripples, rocks, sponges), teal fog and an "underwater" sky.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, quad, Kit, Ray, prop, setSight, inTheWay } from "./build";
import { ctex, rng, stoneHD, cloudHD, jit } from "./paint";
import { Pen } from "./toon";
import { fossilDecal, stoneTop } from "./creatures";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, AMMO, YAKG } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, FOS, ROCK, DECAL, SEA, MAP, indiaZ, foldUp, arrowK, BLK, BLOCK, blockX, blockY, blockC, pressK, RUG, SUM, OUT, LEDGE, LIFT, LIME, seaUp, liftY, doorsAt, CRATE, CRATE_S, crateX, sumShift, pastSea, COAST, THUMB } from "./story";
import { limestone } from "./creatures";

// ---------------- assets ----------------
const KENNEY = ["rock_largeA", "rock_largeB", "rock_largeD", "rock_tallA", "rock_tallE", "rock_tallJ", "rock_smallA", "rock_smallC", "rock_smallFlatA",
  "stone_largeB", "stone_tallB", "stone_smallA", "grass", "grass_large", "grass_leafs", "log_stack", "log_stackLarge", "tree_thin", "tree_tall", "tree_small", "plant_bushSmall"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`himalaya/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

// ---------------- terrain ----------------
const hash = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, z: number, o = 5) => { let s = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { s += a * vnoise(x * f + k * 17, z * f - k * 11); a *= 0.5; f *= 2.03; } return s / 0.97; };
const ridged = (x: number, z: number) => { let s = 0, a = 0.5, f = 1; for (let k = 0; k < 5; k++) { s += a * (1 - Math.abs(2 * vnoise(x * f + 5, z * f + 9) - 1)) ** 2; a *= 0.5; f *= 2.1; } return s; };
const sstep = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const C = [45, -12];
const TZ_X = 80.35, TZ_Z = -21.7; // Tenzin's spot (story TZ) // centre of the flat play area (village + pasture)
// the big snow peaks: all on the -z side (every land camera looks that way)
const PEAKS: [number, number, number, number][] = [
  [-500, -2900, 900, 650], [700, -3300, 1050, 700], [1900, -2600, 760, 560], [-1700, -2500, 820, 600], [150, -4300, 1250, 900],
  [-3000, -3200, 950, 800], [3100, -3400, 980, 820], [-2600, -700, 560, 600], [2700, -600, 520, 560], [1600, 2600, 520, 700], [-1600, 2400, 480, 700],
];
export const height = (x: number, z: number) => {
  const r = Math.hypot(x - C[0], z - C[1]);
  let h = 0;
  h += sstep(110, 190, r) * 0.6 * (fbm(x / 22, z / 22) - 0.45) * 6;                     // gentle undulation outside the play area
  h += sstep(200, 900, r) * (25 + 150 * fbm(x / 260, z / 260));                         // red-ochre foothills
  let pk = 0;
  for (const [px, pz, ph, pw] of PEAKS) { const d = Math.hypot(x - px, z - pz); pk += ph * Math.exp(-((d / pw) ** 1.4)); }
  h += pk * sstep(500, 1500, r);                                                        // (masked: their tails must not lift the valley floor)
  h += sstep(1100, 2600, r) * 380 * ridged(x / 650, z / 650);                            // craggy ridges
  return h;
};
const COL = {
  khaki: new THREE.Color("#978f62"), ochre: [new THREE.Color("#b48d6a"), new THREE.Color("#a0735e"), new THREE.Color("#bfa07e"), new THREE.Color("#94806e")],
  rock: new THREE.Color("#8f8a95"), rockD: new THREE.Color("#6f6a78"), snow: new THREE.Color("#f4f6fb"), snowS: new THREE.Color("#dfe7f6"),
};
const _sc = new THREE.Color();
const terrainColor = (x: number, z: number, h: number, slope: number, out: THREE.Color) => {
  const r = Math.hypot(x - C[0], z - C[1]);
  out.copy(COL.khaki);
  const sb = h / 28 + 2.2 * fbm(x / 180, z / 180), bi = Math.floor(sb);                // soft horizontal strata
  _sc.copy(COL.ochre[bi & 3]).lerp(COL.ochre[(bi + 1) & 3], sstep(0.55, 1, sb - bi));
  out.lerp(_sc, sstep(220, 420, r) * sstep(4, 30, h));
  const rockK = sstep(260 + 140 * fbm(x / 200, z / 200), 420, h) * 0.85 + sstep(0.9, 1.4, slope) * sstep(120, 300, h) * 0.6;
  out.lerp(slope > 1.1 ? COL.rockD : COL.rock, Math.min(1, rockK));
  const snowLine = 480 + 160 * fbm(x / 240, z / 240);
  const snowK = sstep(snowLine, snowLine + 60, h) * (1 - sstep(1.25, 1.9, slope));
  out.lerp(slope > 0.8 ? COL.snowS : COL.snow, snowK);
  return out;
};
/** polar terrain mesh around C: rings r0..r1 (quadratic spacing), vertex colours when `colors` */
const terrainGeo = (r0: number, r1: number, nr: number, na: number, colors: boolean) => {
  const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [], c = new THREE.Color();
  for (let i = 0; i <= nr; i++) {
    const r = r0 + (r1 - r0) * (i / nr) ** 2;
    for (let j = 0; j < na; j++) {
      const a = (j / na) * Math.PI * 2, x = C[0] + Math.cos(a) * r, z = C[1] + Math.sin(a) * r, h = height(x, z);
      pos.push(x, h, z); uv.push(x / 9, z / 9);
      if (colors) {
        const e = 12, sx = (height(x + e, z) - height(x - e, z)) / (2 * e), sz = (height(x, z + e) - height(x, z - e)) / (2 * e);
        terrainColor(x, z, h, Math.hypot(sx, sz), c); col.push(c.r, c.g, c.b);
      }
    }
  }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) {
    const a = i * na + j, b = i * na + ((j + 1) % na), cc = (i + 1) * na + ((j + 1) % na), d = (i + 1) * na + j;
    idx.push(a, b, d, b, cc, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  if (colors) {
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  }
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};

// ---------------- painted textures ----------------
const steppe = () => ctex("steppe", 1024, 1024, (g, r) => {
  g.fillStyle = "#958f63"; g.fillRect(0, 0, 1024, 1024);
  const blot = (x: number, y: number, rad: number, col: string, a: number) => {
    for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, col.replace("A", String(a))); gr.addColorStop(1, col.replace("A", "0"));
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  };
  for (let i = 0; i < 40; i++) blot(r() * 1024, r() * 1024, 60 + r() * 160, r() < 0.5 ? "rgba(168,132,88,A)" : "rgba(120,128,70,A)", 0.35);
  for (let i = 0; i < 2600; i++) { // dry grass strokes
    const x = r() * 1024, y = r() * 1024, l = 6 + r() * 12, a = -Math.PI / 2 + (r() - 0.5) * 0.9;
    g.strokeStyle = jit(r, r() < 0.5 ? "#b3a874" : "#7f7f4c", 0.12, 6, 0.2); g.lineWidth = 2; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = jit(r, "#9a9087", 0.15); g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, 7); g.fill(); }
});
const laneTex = () => ctex("lane", 512, 512, (g, r) => {
  g.fillStyle = "#b79a72"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = jit(r, "#9c8466", 0.2); g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 7, 2 + r() * 4, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 6; i++) { g.strokeStyle = "rgba(120,95,70,0.35)"; g.lineWidth = 10; g.beginPath(); const y = 60 + i * 80 + r() * 20; g.moveTo(0, y); g.bezierCurveTo(170, y + 18, 340, y - 18, 512, y); g.stroke(); }
});
const fieldTex = (key: string, a: string, b: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = a; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 16) { g.fillStyle = y % 32 ? b : a; g.fillRect(0, y, 512, 8); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = jit(r, b, 0.18); g.fillRect(r() * 512, r() * 512, 2, 6); }
});
const sandTex = () => ctex("sand", 1024, 1024, (g, r) => {
  g.fillStyle = "#d9c79a"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 22) {
    g.strokeStyle = "rgba(160,140,100,0.45)"; g.lineWidth = 5; g.beginPath();
    for (let x = 0; x <= 1024; x += 16) { const yy = y + 7 * Math.sin(x / 70 + y) + 4 * Math.sin(x / 23); if (x) g.lineTo(x, yy); else g.moveTo(x, yy); }
    g.stroke();
  }
  for (let i = 0; i < 300; i++) { g.fillStyle = jit(r, "#efe2bf", 0.1); g.beginPath(); g.arc(r() * 1024, r() * 1024, 2 + r() * 3, 0, 7); g.fill(); }
});
/** Mustang facade: whitewash / mud plaster, stone plinth, small windows in black trapezoid surrounds, beam ends */
const mFacade = (key: string, wm: number, hm: number, wall: string, door: boolean, floors: number) => {
  const PX = Math.min(72, 2048 / Math.max(wm, hm)), W = Math.round(wm * PX), H = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex("mfac" + key, W, H, (g, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < Math.round(wm * hm) + 8; i++) { // plaster blotches + rain streaks
      const x = r() * W, y = r() * H, rad = m(0.3 + r() * 1.2), gr = g.createRadialGradient(x, y, 0, x, y, rad), dark = r() < 0.5;
      gr.addColorStop(0, dark ? "rgba(120,95,70,0.12)" : "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < wm * 1.5; i++) { const x = r() * W; g.fillStyle = "rgba(110,85,60,0.1)"; g.fillRect(x, 0, m(0.08 + r() * 0.1), m(0.6 + r() * 1.2)); }
    // stone plinth (0.8 m)
    const ph = m(0.8);
    for (let y = H - ph, row = 0; y < H; y += m(0.2), row++) for (let x = -(row % 2) * m(0.2); x < W; x += m(0.32 + r() * 0.18)) {
      g.fillStyle = jit(r, "#a59a8c", 0.14); g.beginPath(); g.ellipse(x + m(0.17), y + m(0.1), m(0.17), m(0.085), 0, 0, 7); g.fill();
    }
    // dark top band under the parapet
    g.fillStyle = "#5a3d32"; g.fillRect(0, 0, W, m(0.35));
    for (let x = m(0.25); x < W; x += m(0.55)) { g.fillStyle = "#7a5a40"; g.beginPath(); g.arc(x, m(0.5), m(0.08), 0, 7); g.fill(); } // beam ends
    const win = (cx: number, cy: number, w: number, h: number) => {
      const sw = m(0.22);
      g.fillStyle = "#1f1a1c"; g.beginPath(); // trapezoid surround, wider at the bottom
      g.moveTo(cx - w / 2 - sw * 0.6, cy - h / 2 - sw * 0.5); g.lineTo(cx + w / 2 + sw * 0.6, cy - h / 2 - sw * 0.5);
      g.lineTo(cx + w / 2 + sw * 1.2, cy + h / 2 + sw * 0.4); g.lineTo(cx - w / 2 - sw * 1.2, cy + h / 2 + sw * 0.4); g.closePath(); g.fill();
      g.fillStyle = "#7a4e30"; g.fillRect(cx - w / 2, cy - h / 2, w, h);
      g.fillStyle = "#2e2a30"; g.fillRect(cx - w / 2 + m(0.06), cy - h / 2 + m(0.06), w - m(0.12), h - m(0.12));
      g.strokeStyle = "#7a4e30"; g.lineWidth = m(0.05); g.beginPath(); g.moveTo(cx, cy - h / 2); g.lineTo(cx, cy + h / 2); g.moveTo(cx - w / 2, cy); g.lineTo(cx + w / 2, cy); g.stroke();
      g.fillStyle = "#8a5a36"; g.fillRect(cx - w / 2 - sw, cy - h / 2 - sw * 0.9, w + sw * 2, m(0.1)); // lintel
    };
    const n = Math.max(1, Math.floor(wm / 2.4)), fh = hm / floors;
    for (let fl = 0; fl < floors; fl++) for (let i = 0; i < n; i++) {
      const cx = ((i + 0.5) / n) * W, cy = H - m(fh * fl + fh * 0.55);
      if (door && fl === 0 && i === Math.floor(n / 2)) {
        const dw = m(1.0), dh = m(1.9), y1 = H - m(0.1);
        g.fillStyle = "#1f1a1c"; g.beginPath(); g.moveTo(cx - dw / 2 - m(0.15), y1 - dh - m(0.15)); g.lineTo(cx + dw / 2 + m(0.15), y1 - dh - m(0.15)); g.lineTo(cx + dw / 2 + m(0.3), y1); g.lineTo(cx - dw / 2 - m(0.3), y1); g.fill();
        g.fillStyle = "#8a5232"; g.fillRect(cx - dw / 2, y1 - dh, dw, dh);
        g.strokeStyle = "#5e3520"; g.lineWidth = m(0.04); for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(cx - dw / 2 + (k * dw) / 4, y1 - dh); g.lineTo(cx - dw / 2 + (k * dw) / 4, y1); g.stroke(); }
        g.fillStyle = "#d9b25a"; g.beginPath(); g.arc(cx + dw * 0.3, y1 - dh * 0.5, m(0.05), 0, 7); g.fill();
        continue;
      }
      win(cx, cy, m(0.7), m(0.8));
    }
  });
};

/** fine rock grain (multiplies the strata colours): speckles, pits and faint bedding lines */
const grainTex = () => ctex("rockGrain", 512, 512, (g, r) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2200; i++) { const v = 200 + Math.floor(r() * 55); g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 4, 2 + r() * 3); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = "rgba(120,100,80,0.25)"; g.lineWidth = 2 + r() * 3; const y = r() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 8, 340, y - 8, 512, y + r() * 6); g.stroke(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(90,75,60,0.35)"; g.beginPath(); g.arc(r() * 512, r() * 512, 1.5 + r() * 3, 0, 7); g.fill(); }
});
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

/** every lens position of the film looking at its subject (props there are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 3) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = Math.min(fw.length(), 60);
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};

// sea look
const SEA_SKY = { c: ["#16586e", "#1e7590", "#2b93ad", "#4fb6c8", "#8fdde0"], e: [0, 6, 18, 40, 80] };
const SEA_FOG = "#2a8aa0";
const smooth01 = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };

export class World {
  root = new THREE.Group();
  land = new THREE.Group();
  sea = new THREE.Group();
  map = new THREE.Group();
  block = new THREE.Group();
  private crate = new THREE.Group(); private ghostPeak!: THREE.Mesh; private pastWater!: THREE.Mesh;
  coast = new THREE.Group();
  summit = new THREE.Group(); lift = new THREE.Group(); private car = new THREE.Group(); private doors: THREE.Mesh[] = [];
  private ghostSea!: THREE.Mesh; private ghostTex!: THREE.Texture;
  private layers: { m: THREE.Mesh; base: Float32Array }[] = []; private press: THREE.Mesh[] = [];
  private rug!: THREE.Mesh; private rugBase!: Float32Array; private roll!: THREE.Mesh; private decalMat!: THREE.MeshLambertMaterial;
  private india = new THREE.Group(); private arrow!: THREE.Mesh; private folds: THREE.Mesh[] = []; private waterTex!: THREE.Texture;
  private pool = new Pool();
  private actors: Record<string, Actor[]> = { body: [], yak: [], lit: [] };
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    R.add(this.land, this.sea, this.map, this.block, this.summit, this.coast);
    this.land.add(this.lift);
    // ---- sky + light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(7500, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    void discTex;
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    for (let i = 0; i < 10; i++) { // big clouds hanging over the far ranges
      const a = -Math.PI / 2 + (i / 9 - 0.5) * 2.6, d = 5200 + (i % 3) * 500;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, LOOK.day.cloud), color: new THREE.Color(1.08, 1.08, 1.08), transparent: true, depthWrite: false, fog: false }));
      const w = 1300 + (i % 4) * 300;
      m.position.set(C[0] + Math.cos(a) * d, 1500 + (i % 4) * 350, C[1] + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.renderOrder = -0.8;
      this.clouds.push(m); R.add(m);
    }
    setSight(sightLines());
    this.buildLand(kit);
    this.buildSea(kit);
    this.buildMap();
    this.buildBlock();
    this.buildSummit();
    this.buildLift();
    this.buildBox();
    this.buildCoast(kit);
    R.add(this.ghostPeak);
    setSight([]);
  }

  private buildLand(kit: Kit) {
    const L = this.land, b = new Batch(), r = rng(7);
    // terrain: textured near disc + vertex-coloured mountains, sharing the height function (seamless at r = 200)
    const near = new THREE.Mesh(terrainGeo(0, 200, 60, 240, false), lam("steppe", () => ({ map: steppe() })));
    const farMat = twoTone(new THREE.MeshLambertMaterial({ vertexColors: true }));
    const far = new THREE.Mesh(terrainGeo(200, 6000, 230, 560, true), farMat);
    for (const m of [near, far]) { m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; L.add(m); }
    // lane through the village to the pasture, barley terraces
    const flat = (x0: number, x1: number, z0: number, z1: number, mat: THREE.Material, y = 0.02, tile = 4) =>
      b.add(quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / tile, (z1 - z0) / tile), mat);
    flat(-12, 70, -0.4, 2.8, lam("lane", () => ({ map: laneTex() })));
    const barley = lam("barley", () => ({ map: fieldTex("barley", "#b9b45a", "#9fa04a") })), barley2 = lam("barley2", () => ({ map: fieldTex("barley2", "#7fa04a", "#6c8f3c") }));
    for (let i = 0; i < 9; i++) {
      const x0 = -60 + (i % 3) * 16, z0 = 8 + Math.floor(i / 3) * 12;
      flat(x0, x0 + 14.5, z0, z0 + 10.5, i % 2 ? barley : barley2, 0.03, 6);
      b.add(boxGeo(V(x0 - 0.3, 0, z0 - 0.3), V(x0 + 14.8, 0.45, z0)), lam("dryStone", () => ({ map: stoneHD("dryStone", ["#a99d8c", "#9c907f", "#b3a796", "#958977"], "#6f6557") })));
    }
    const stoneM = lam("dryStone", () => ({ map: stoneHD("dryStone") }));
    // dry stone walls along the lane (back side) with gaps
    for (let x = -10; x < 58; x += 7) if (hash(x, 3) > 0.25) b.add(boxGeo(V(x, 0, -2.6), V(x + 5.2 + hash(x, 4), 1.0 + 0.2 * hash(x, 5), -2.0), 1.2), stoneM);
    // ---- village: compact cluster of flat-roofed houses ----
    const walls = ["#eee6d6", "#e9dfcb", "#d6b38a", "#c9a27a", "#efe9de"];
    const mh = (x: number, z: number, w: number, d: number, h: number, si: number, floors = 1, door = true, force = false) => {
      if (!force && inTheWay(x - w / 2 - 0.5, x + w / 2 + 0.5, 0, h + 1.5, z - d / 2 - 0.5, z + d / 2 + 0.5)) return;
      const wall = walls[si % walls.length];
      const front = lam(`mf${si}_${w}_${h}_${floors}_${door}`, () => ({ map: mFacade(`f${si}_${w}_${h}_${floors}_${door}`, w, h, wall, door, floors) }));
      const side = lam(`ms${si}_${d}_${h}_${floors}`, () => ({ map: mFacade(`s${si}_${d}_${h}_${floors}`, d, h, wall, false, floors) }));
      const hw = w / 2, hd = d / 2, m = new THREE.Matrix4().makeTranslation(x, 0, z);
      b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd)), front, m);
      b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd)), side, m);
      b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd)), side, m);
      b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd)), side, m);
      const roof = lam("mudRoof", () => ({ color: "#8f7b64" })), par = lam("parapet", () => ({ color: "#4e352d" }));
      b.add(boxGeo(V(x - hw, h - 0.05, z - hd), V(x + hw, h + 0.05, z + hd)), roof);
      for (const [x0, z0, x1, z1] of [[-hw - 0.08, hd - 0.3, hw + 0.08, hd + 0.08], [-hw - 0.08, -hd - 0.08, hw + 0.08, -hd + 0.3],
        [-hw - 0.08, -hd, -hw + 0.3, hd], [hw - 0.3, -hd, hw + 0.08, hd]]) b.add(boxGeo(V(x + x0, h, z + z0), V(x + x1, h + 0.45, z + z1)), par);
      // firewood stacked along the parapet (Mustang roofs) + a small water-spout beam
      const nLog = Math.max(1, Math.floor(w / 2.2));
      for (let k = 0; k < nLog; k++) prop(b, kit, k % 2 ? "log_stack" : "log_stackLarge", x - hw + 1 + k * ((w - 2) / Math.max(1, nLog - 1 || 1)), h + 0.45, z - hd + 0.55, 0.6 + 0.2 * hash(x + k, z), 0);
    };
    // Tenzin's house (left of his door shot)
    mh(-3.4, -6.5, 6.2, 6, 4.4, 0, 1, true, true);
    const spots: [number, number, number, number, number, number][] = [
      // x, z, w, d, h, floors
      [6.5, -14, 7, 6, 4.2, 1], [-10, -15, 8, 7, 6.6, 2], [14.5, -12.5, 6, 6, 3.9, 1], [22, -15, 7, 6, 5.8, 2], [-2, -20, 7, 7, 6.4, 2],
      [30, -12, 6, 6, 3.8, 1], [12, -24, 8, 7, 6.4, 2], [-15, -25, 7, 6, 4.2, 1], [4, -31, 9, 7, 7.0, 2], [24, -27, 6, 6, 4.4, 1],
      [-8, -34, 7, 6, 4.4, 1], [36, -22, 6, 6, 4.0, 1], [16, -36, 7, 7, 5.6, 2], [-20, -10, 6, 6, 4.0, 1], [-14, -4, 5, 5, 3.6, 1],
      [40, -9, 5, 5, 3.6, 1], [-24, -32, 7, 6, 5.6, 2], [30, -36, 7, 6, 4.4, 1],
    ];
    spots.forEach(([x, z, w, d, h, fl], i) => mh(x, z, w, d, h, i + 1, fl, true));
    // poplars + willows around the village, a few bushes
    for (const [x, z, h, n] of [[-18, 2, 9, "tree_thin"], [-22, -1, 8, "tree_thin"], [33, -3, 9.5, "tree_thin"], [38, -5, 8, "tree_tall"], [-30, -18, 9, "tree_thin"],
      [46, -30, 8.5, "tree_thin"], [-28, 6, 6, "tree_small"], [9, -42, 9, "tree_thin"], [-6, 5, 5, "tree_small"]] as [number, number, number, string][]) prop(b, kit, n, x, 0, z, h, hash(x, z) * 6);
    // ---- pasture: rocks, boulders, grass tufts ----
    const P = [80, -22];
    for (let i = 0; i < 520; i++) {
      const a = r() * Math.PI * 2, d = 2 + Math.sqrt(r()) * 70, x = P[0] + Math.cos(a) * d, z = P[1] + Math.sin(a) * d;
      if (Math.hypot(x - FOS[0], z - FOS[2]) < 0.6) continue;
      if (Math.hypot(x - 92.15, z + 13.85) < 1.3) continue; // mud patch clear
      if (Math.hypot(x - LIFT[0], z - LIFT[2]) < 3.5 || Math.hypot(x - LIME[0], z - LIME[2]) < 0.9 || (x > CRATE[0] - 1.5 && x < CRATE[0] + 2.2 && Math.abs(z - CRATE[2]) < 1.2)) continue;
      if (x > RUG.x0 - 1.6 && x < RUG.x1 + 0.3 && z > RUG.z - 2.2 && z < RUG.z + 3) continue; // carpet clear
      prop(b, kit, r() < 0.6 ? "grass" : r() < 0.5 ? "grass_large" : "grass_leafs", x, 0, z, 0.22 + r() * 0.25, r() * 6);
    }
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2, d = 3 + Math.sqrt(r()) * 80, x = P[0] + Math.cos(a) * d, z = P[1] + Math.sin(a) * d;
      if (Math.hypot(x - FOS[0], z - FOS[2]) < 1.2 || Math.hypot(x - 92.15, z + 13.85) < 1.6) continue;
      if (Math.hypot(x - LIFT[0], z - LIFT[2]) < 4) continue;
      if (x > RUG.x0 - 2 && x < RUG.x1 + 0.3 && z > RUG.z - 2.4 && z < RUG.z + 3.5) continue;
      prop(b, kit, ["rock_smallA", "rock_smallC", "rock_smallFlatA", "stone_smallA"][i % 4], x, 0, z, 0.15 + r() * 0.35, r() * 6);
    }
    for (const [x, z, h, n] of [[58, -44, 4.5, "rock_tallA"], [104, -40, 3.5, "rock_largeB"], [112, -16, 2.8, "rock_largeD"], [48, -20, 3.2, "rock_tallE"],
      [96, -58, 6, "rock_tallJ"], [70, -62, 5, "rock_largeA"], [122, -48, 5.5, "stone_tallB"], [60, -8, 1.6, "rock_largeD"], [88, -36, 1.4, "stone_largeB"],
      [74, -27, 0.7, "rock_largeB"], [86, -30, 0.9, "rock_largeA"]] as [number, number, number, string][]) prop(b, kit, n, x, 0, z, h, hash(x, z) * 6);
    // grass around the village lanes too (lighter)
    for (let i = 0; i < 160; i++) { const x = -40 + r() * 110, z = -45 + r() * 50; if (Math.abs(z - 1.2) < 2.2) continue; prop(b, kit, "grass", x, 0, z, 0.2 + r() * 0.2, r() * 6); }
    // ---- the layered boulder (sedimentary strata) with the embedded spiral on its front face ----
    const strata = ["#b8a184", "#a58c74", "#c7b293", "#94806d", "#b39c80", "#a8957c"];
    const layers: [number, number, number, number][] = [[0, 0.55, 0.25, -0.35], [0.55, 1.15, -0.15, -0.25], [1.15, 1.95, 0.0, 0.0], [1.95, 2.5, 0.2, -0.3], [2.5, 3.0, -0.2, -0.55]];
    layers.forEach(([y0, y1, dx, dz], i) => b.add(boxGeo(V(ROCK[0] - 2.1 + dx, y0, ROCK[2] - 2.3), V(ROCK[0] + 2.1 + dx - (i % 2) * 0.2, y1, DECAL[2] + dz), 1.5),
      lam("strata" + i, () => ({ color: strata[i], map: grainTex() }))));
    b.build(L);
    // Tenzin's carpet (deformed every frame in update): maroon with a mustard border and plain geometric diamonds
    const rugTex = ctex("rug", 1024, 512, (g) => {
      g.fillStyle = "#8a2b35"; g.fillRect(0, 0, 1024, 512);
      g.fillStyle = "#d9a23a"; g.fillRect(0, 0, 1024, 40); g.fillRect(0, 472, 1024, 40); g.fillRect(0, 0, 40, 512); g.fillRect(984, 0, 40, 512);
      g.fillStyle = "#2f3f6b"; g.fillRect(52, 52, 920, 14); g.fillRect(52, 446, 920, 14);
      for (let i = 0; i < 6; i++) { const cx = 120 + i * 157; g.fillStyle = i % 2 ? "#e9c46a" : "#3d5a8a";
        g.beginPath(); g.moveTo(cx, 150); g.lineTo(cx + 60, 256); g.lineTo(cx, 362); g.lineTo(cx - 60, 256); g.closePath(); g.fill();
        g.fillStyle = "#8a2b35"; g.beginPath(); g.moveTo(cx, 205); g.lineTo(cx + 28, 256); g.lineTo(cx, 307); g.lineTo(cx - 28, 256); g.closePath(); g.fill(); }
    });
    const rg = new THREE.PlaneGeometry(1, RUG.w, 140, 1); rg.rotateX(-Math.PI / 2);
    this.rugBase = new Float32Array(rg.attributes.position.array as Float32Array);
    this.rug = new THREE.Mesh(rg, twoTone(new THREE.MeshLambertMaterial({ map: rugTex, side: THREE.DoubleSide })));
    this.rug.position.set(0, 0, RUG.z); this.rug.receiveShadow = true; this.rug.castShadow = true; this.rug.frustumCulled = false; this.rug.visible = false; L.add(this.rug);
    const rollG = new THREE.CylinderGeometry(1, 1, RUG.w, 24); rollG.rotateX(Math.PI / 2);
    this.roll = new THREE.Mesh(rollG, twoTone(new THREE.MeshLambertMaterial({ color: "#7a2530" }))); this.roll.castShadow = true; this.roll.visible = false; L.add(this.roll);
    this.decalMat = twoTone(new THREE.MeshLambertMaterial({ map: ctex("fossilDecal", 512, 512, (g) => fossilDecal(new Pen(g), "#c7b293")), alphaTest: 0.02, transparent: true }));
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), this.decalMat);
    decal.position.set(DECAL[0], DECAL[1], DECAL[2] + 0.006); decal.receiveShadow = true;
    L.add(decal);
    // the loose fossil stone: flat slab, spiral on its top cap
    const sm = lam("fossilStone", () => ({ color: "#7d7772" }));
    const top = twoTone(new THREE.MeshLambertMaterial({ map: ctex("stoneTop", 512, 512, (g) => stoneTop(new Pen(g))) }));
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.17, 20), [sm, top, sm]);
    slab.scale.set(1, 1, 0.92); slab.position.set(FOS[0], 0.085, FOS[2]); slab.rotation.y = 0.4; slab.castShadow = true; slab.receiveShadow = true;
    L.add(slab);
    const lime = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), twoTone(new THREE.MeshLambertMaterial({ color: "#a9a59b", map: grainTex() })));
    lime.scale.set(1.15, 0.7, 0.9); lime.position.set(LIME[0], 0.12, LIME[2]); lime.castShadow = true; lime.receiveShadow = true; L.add(lime);
  }

  private buildSea(kit: Kit) {
    const S = this.sea, b = new Batch(), r = rng(19), [sx, , sz] = SEA;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(140, 64).rotateX(-Math.PI / 2), lam("sand", () => ({ map: (() => { const t = sandTex(); t.repeat.set(30, 30); return t; })() })));
    floor.position.set(sx, 0, sz); floor.receiveShadow = true; S.add(floor);
    for (let i = 0; i < 40; i++) {
      const a = r() * Math.PI * 2, d = 4 + Math.sqrt(r()) * 45, x = sx + Math.cos(a) * d, z = sz - 6 + Math.sin(a) * d;
      prop(b, kit, ["rock_largeA", "rock_largeB", "rock_smallA", "rock_largeD", "rock_smallC"][i % 5], x, 0, z, 0.4 + r() * 2.2, r() * 6);
    }
    // sponges + soft corals: plain shapes in warm colours
    const cols = ["#e07a5f", "#f2cc8f", "#d98aa8", "#e9a35a", "#c9706a"];
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, d = 3 + Math.sqrt(r()) * 30, x = sx + Math.cos(a) * d, z = sz - 8 + Math.sin(a) * d;
      const mat = lam("sponge" + (i % 5), () => ({ color: cols[i % 5] }));
      if (inTheWay(x - 0.6, x + 0.6, 0, 1.6, z - 0.6, z + 0.6, true)) continue;
      const n = 1 + (i % 3), rr = 0.22 + r() * 0.3;
      for (let k = 0; k < n; k++) b.add(new THREE.SphereGeometry(rr * (1 - k * 0.2), 14, 10), mat, new THREE.Matrix4().makeScale(1, 0.8, 1).setPosition(x + (k ? (r() - 0.5) * 0.6 : 0), rr * 0.5 + k * rr * 0.6, z + (k ? (r() - 0.5) * 0.6 : 0)));
    }
    b.build(S);
  }


  /** the ancient-Earth map diorama: painted water, raised land plates with cliff edges, India as a moving island */
  private buildMap() {
    const G = this.map, [mx, , mz] = MAP;
    G.position.set(mx, 0, mz);
    const wt = ctex("mapWater", 1024, 1024, (g, r) => {
      g.fillStyle = "#2a78ad"; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 260; i++) { // little painted wave strokes
        const x = r() * 1024, y = r() * 1024, l = 18 + r() * 30;
        g.strokeStyle = r() < 0.6 ? "rgba(140,210,235,0.55)" : "rgba(30,100,150,0.45)"; g.lineWidth = 4; g.lineCap = "round";
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 7, x + l, y); g.stroke();
      }
    });
    this.waterTex = wt.clone(); this.waterTex.needsUpdate = true; this.waterTex.repeat.set(90, 90); this.waterTex.wrapS = this.waterTex.wrapT = THREE.RepeatWrapping;
    const water = new THREE.Mesh(new THREE.CircleGeometry(2400, 96).rotateX(-Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ map: this.waterTex })));
    water.receiveShadow = true; G.add(water);
    const landTex = (key: string, base: string, a: string, b: string) => {
      const t = ctex(key, 1024, 1024, (g, r) => {
        g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
        for (let i = 0; i < 70; i++) { const x = r() * 1024, y = r() * 1024, rad = 40 + r() * 140, gr = g.createRadialGradient(x, y, 0, x, y, rad);
          gr.addColorStop(0, r() < 0.5 ? a : b); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
        for (let i = 0; i < 900; i++) { g.fillStyle = jit(r, "#4f7d3a", 0.15); g.beginPath(); g.arc(r() * 1024, r() * 1024, 3 + r() * 4, 0, 7); g.fill(); } // tiny forests
      });
      const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(1 / 40, 1 / 40); return c;
    };
    const cliff = twoTone(new THREE.MeshLambertMaterial({ color: "#a7865f" }));
    const shelfM = twoTone(new THREE.MeshLambertMaterial({ color: "#69c3d4" }));
    const plate = (pts: [number, number][], top: THREE.Material, parent: THREE.Object3D, h = 1.4) => {
      const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.35, bevelSegments: 2, curveSegments: 4 });
      geo.rotateX(-Math.PI / 2); geo.translate(0, -0.8, 0);
      const m = new THREE.Mesh(geo, [top, cliff]); m.castShadow = true; m.receiveShadow = true; parent.add(m);
      // shallow shelf: the same outline a little larger, just under the surface
      let cx = 0, cz = 0; pts.forEach(([x, z]) => { cx += x; cz += z; }); cx /= pts.length; cz /= pts.length;
      const sh2 = new THREE.Shape(pts.map(([x, z]) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz) || 1; return new THREE.Vector2(x + (dx / d) * 2.2, -(z + (dz / d) * 2.2)); }));
      const g2 = new THREE.ShapeGeometry(sh2, 4); g2.rotateX(-Math.PI / 2); g2.translate(0, 0.03, 0);
      const s2 = new THREE.Mesh(g2, shelfM); s2.receiveShadow = true; parent.add(s2);
    };
    const asiaTop = twoTone(new THREE.MeshLambertMaterial({ map: landTex("asiaLand", "#b8ac6c", "rgba(196,160,104,0.6)", "rgba(150,150,90,0.5)") }));
    const indiaTop = twoTone(new THREE.MeshLambertMaterial({ map: landTex("indiaLand", "#8fb25a", "rgba(200,175,105,0.5)", "rgba(95,145,70,0.55)") }));
    // Asia: a huge landmass across the north (south coast near z = -1 where India will meet it), a peninsula to the SE
    plate([[-260, -400], [260, -400], [260, -20], [150, -12], [110, -6], [92, 4], [96, 30], [88, 58], [78, 66], [70, 40], [62, 14], [48, 4], [30, -0.5],
      [18, -1.2], [6, -0.8], [-6, -1.3], [-18, -0.9], [-32, -3], [-46, -8], [-64, -6], [-84, -14], [-120, -10], [-170, -22], [-260, -26]], asiaTop, G);
    // Africa-Arabia to the far west
    plate([[-260, 20], [-150, 16], [-118, 28], [-104, 52], [-112, 86], [-130, 120], [-160, 170], [-260, 190]], asiaTop, G, 1.2);
    // India (moves): broad north edge, tapering south tip
    plate([[-16, 0], [-8, -1.5], [0, -1], [9, -2], [17, 0], [19, 4], [15, 9], [13, 15], [10, 22], [7, 29], [4, 36], [1.5, 41], [-1, 38], [-4, 31], [-8, 22], [-12, 13], [-16, 7], [-19, 3]], indiaTop, this.india);
    G.add(this.india);
    // the arrow (north), above India
    const ar = new THREE.Shape([[-1.6, 0], [1.6, 0], [1.6, -8], [4, -8], [0, -14], [-4, -8], [-1.6, -8]].map(([x, y]) => new THREE.Vector2(x, -y)));
    const ag = new THREE.ExtrudeGeometry(ar, { depth: 0.5, bevelEnabled: false }); ag.rotateX(-Math.PI / 2);
    this.arrow = new THREE.Mesh(ag, twoTone(new THREE.MeshLambertMaterial({ color: "#e8643c" })));
    this.arrow.position.set(0, 1.1, 24); this.arrow.castShadow = true; this.india.add(this.arrow);
    // seabed rock squeezed up between India and Asia: rows of rocky peaks, hidden until the collision
    const rockM = [0, 1, 2].map((i) => twoTone(new THREE.MeshLambertMaterial({ color: ["#a58c74", "#94806d", "#b8a184"][i], map: grainTex() })));
    const rr = rng(41), snowM = twoTone(new THREE.MeshLambertMaterial({ color: "#f4f6fb" }));
    for (let row = 0; row < 4; row++) for (let k = 0; k < 9; k++) {
      const g = new THREE.ConeGeometry(1, 1, 7); g.translate(0, 0.5, 0);
      const m = new THREE.Mesh(g, rockM[(row + k) % 3]);
      const capG = new THREE.ConeGeometry(0.34, 0.34, 7); capG.translate(0, 0.83, 0);
      const cap = new THREE.Mesh(capG, snowM); cap.castShadow = true; m.add(cap);
      m.castShadow = true; m.receiveShadow = true; m.visible = false;
      const h = (5.4 - row * 0.8) * (0.6 + 0.5 * rr()), r0 = 2.2 + rr() * 1.2;
      m.userData = { x: -14 + k * 3.6 + (rr() - 0.5) * 1.5, z: -0.6 - row * 2.8 + (rr() - 0.5) * 0.8, h, r: r0, yaw: rr() * 6 };
      this.folds.push(m); G.add(m);
    }
  }


  /** the cut-away block of seabed rock under a slab of sea; its layers fold up (vertices moved every frame) */
  private buildBlock() {
    const G = this.block; G.position.set(...BLK);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 64).rotateX(-Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ color: "#d8cba8" })));
    ground.position.y = -0.02; ground.receiveShadow = true; G.add(ground);
    const cols = ["#7d6f62", "#a78f72", "#d6c3a0", "#b39a7a", "#c9b28f", "#bfa682"], n = cols.length, th = BLOCK.top / n;
    for (let i = 0; i < n; i++) {
      const g = new THREE.BoxGeometry(BLOCK.hw * 2, th, BLOCK.hz * 2, 90, 1, 1); g.translate(0, th * (i + 0.5), 0);
      const m = new THREE.Mesh(g, twoTone(new THREE.MeshLambertMaterial({ color: cols[i], map: grainTex() })));
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; G.add(m);
      this.layers.push({ m, base: new Float32Array(g.attributes.position.array as Float32Array) });
    }
    // the sea over it: see-through front, sides and surface, and a bright water line
    const wm = new THREE.MeshBasicMaterial({ color: "#2f95c8", transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const H = BLOCK.sea, hw = BLOCK.hw, hz = BLOCK.hz;
    const WH = H - BLOCK.top; // the water sits on the seabed: only between the rock top and the surface
    const front = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, WH), wm); front.position.set(0, BLOCK.top + WH / 2, hz + 0.01);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, hz * 2).rotateX(-Math.PI / 2), wm.clone()); top.position.set(0, H, 0); (top.material as THREE.MeshBasicMaterial).opacity = 0.5;
    const sideL = new THREE.Mesh(new THREE.PlaneGeometry(hz * 2, WH).rotateY(Math.PI / 2), wm); sideL.position.set(-hw - 0.01, BLOCK.top + WH / 2, 0);
    const sideR = sideL.clone(); sideR.position.x = hw + 0.01;
    const line = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.04, 0.05, hz * 2 + 0.04), new THREE.MeshBasicMaterial({ color: "#c9f1ff" })); line.position.y = H;
    for (const m of [front, top, sideL, sideR, line]) { m.layers.set(NOINK); m.renderOrder = 2; G.add(m); }
    // pressure arrows (pointing in from both sides)
    const ar = new THREE.Shape([[-0.35, 0], [0.35, 0], [0.35, 1.1], [0.8, 1.1], [0, 2], [-0.8, 1.1], [-0.35, 1.1]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const side of [-1, 1]) {
      const g = new THREE.ExtrudeGeometry(ar, { depth: 0.3, bevelEnabled: false }); g.translate(0, -2, -0.15); g.rotateZ(side * Math.PI / 2);
      const m = new THREE.Mesh(g, twoTone(new THREE.MeshLambertMaterial({ color: "#e8643c" }))); m.position.set(side * (hw - 1.4), 1.75, hz + 0.45); m.visible = false;
      m.userData.side = side; this.press.push(m); G.add(m);
    }
  }


  /** the summit set (an Everest stand-in): snowy jagged peak, a ledge, a limestone outcrop, lower ranges and a cloud sea */
  private buildSummit() {
    const G = this.summit; G.position.set(...SUM); G.visible = false;
    const r = rng(77);
    const peakGeo = (rad: number, h: number, seg: number, seed: number) => {
      const g = new THREE.ConeGeometry(rad, h, seg, 6); g.translate(0, h / 2, 0);
      const p = g.attributes.position as THREE.BufferAttribute, rr = rng(seed);
      const jit = new Map<string, [number, number, number]>();
      for (let i = 0; i < p.count; i++) {
        const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
        if (!jit.has(k)) jit.set(k, [(rr() - 0.5) * rad * 0.18, (rr() - 0.5) * h * 0.05, (rr() - 0.5) * rad * 0.18]);
        const y = p.getY(i); if (y > h - 0.01) continue;
        const [dx, dy, dz] = jit.get(k)!; p.setXYZ(i, p.getX(i) + dx, y + dy, p.getZ(i) + dz);
      }
      const ng = g.toNonIndexed(); ng.computeVertexNormals();
      const cols: number[] = [], pa = ng.attributes.position as THREE.BufferAttribute, na = ng.attributes.normal as THREE.BufferAttribute;
      const snow = new THREE.Color("#f4f6fb"), rock = new THREE.Color("#6a6470"), rockD = new THREE.Color("#4f4a57"), c = new THREE.Color();
      for (let i = 0; i < pa.count; i += 3) {
        const yy = (pa.getY(i) + pa.getY(i + 1) + pa.getY(i + 2)) / 3, ny = na.getY(i);
        const band = Math.sin(yy * 0.9 + seed) > 0.55; c.copy(ny > 0.66 && yy / h > 0.2 && !band ? snow : ny > 0.5 ? rock : rockD);
        for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b);
      }
      ng.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      return ng;
    };
    const vm = twoTone(new THREE.MeshLambertMaterial({ vertexColors: true }));
    const main = new THREE.Mesh(peakGeo(30, 26, 9, 5), vm); main.castShadow = true; main.receiveShadow = true; G.add(main);
    // Bhaag 5: a pale ghost of the main peak that stays at the old spot when the summit set shifts SW
    this.ghostPeak = new THREE.Mesh(main.geometry, new THREE.MeshBasicMaterial({ color: "#6fa8ff", transparent: true, opacity: 0.38, depthWrite: false }));
    this.ghostPeak.position.set(...SUM); this.ghostPeak.layers.set(NOINK); this.ghostPeak.renderOrder = 3; this.ghostPeak.visible = false;
    for (const [x, z, rad, h] of [[-26, -10, 22, 16], [24, -14, 20, 14], [-8, -30, 26, 19]] as [number, number, number, number][]) {
      const m = new THREE.Mesh(peakGeo(rad, h, 8, x + z), vm); m.position.set(x, 0, z); m.castShadow = true; m.receiveShadow = true; G.add(m);
    }
    // lower ranges far below and around (we are on top of the world)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + r() * 0.3, d = 220 + r() * 260, h = 60 + r() * 90;
      const m = new THREE.Mesh(peakGeo(80 + r() * 60, h, 8, i * 7), vm); m.position.set(Math.cos(a) * d, -95, Math.sin(a) * d); G.add(m);
    }
    // cloud sea below
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2, d = 40 + r() * 320, w = 90 + r() * 120;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, LOOK.day.cloud), transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, -8 - r() * 10, Math.sin(a) * d); m.scale.set(w, w * 0.6, 1); m.layers.set(NOINK); G.add(m);
    }
    // the ledge + the limestone outcrop with its fragments
    const lx = LEDGE[0] - SUM[0], lz = LEDGE[2] - SUM[2];
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 2.6), twoTone(new THREE.MeshLambertMaterial({ color: "#a39e94", map: grainTex() })));
    ledge.position.set(lx, LEDGE[1] - 0.35, lz); ledge.castShadow = true; ledge.receiveShadow = true; G.add(ledge);
    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 2.7), twoTone(new THREE.MeshLambertMaterial({ color: "#f4f6fb" }))); snowCap.position.set(lx + 0.6, LEDGE[1] + 0.02, lz - 0.4); snowCap.scale.set(0.5, 1, 0.5); G.add(snowCap);
    const ox = OUT[0] - SUM[0], oz = OUT[2] - SUM[2];
    const limeTex = ctex("limestone", 1024, 1024, (g) => limestone(new Pen(g)));
    const face = twoTone(new THREE.MeshLambertMaterial({ map: limeTex })), side = twoTone(new THREE.MeshLambertMaterial({ color: "#b0ab9f", map: grainTex() }));
    const out = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 1.3), [side, side, side, side, face, side]);
    out.position.set(ox, OUT[1], oz - 0.65); out.castShadow = true; out.receiveShadow = true; G.add(out);
    const rub = twoTone(new THREE.MeshLambertMaterial({ color: "#8f8a85", map: grainTex() }));
    for (const [x, y, z, sc] of [[ox - 1.1, 22.3, oz - 0.3, 0.6], [ox + 1.0, 22.15, oz - 0.2, 0.4], [ox - 0.4, 24.2, oz - 0.9, 0.7], [lx + 1.5, 21.9, lz - 0.6, 0.45], [lx - 1.6, 21.7, lz + 0.5, 0.5]] as [number, number, number, number][]) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(sc, 0), rub); m.position.set(x, y, z); m.rotation.set(x, y, z); m.castShadow = true; m.receiveShadow = true; G.add(m);
    }
    // the ghost of the ancient sea (hook only)
    this.ghostTex = ctex("mapWater", 1024, 1024, () => {}).clone(); this.ghostTex.needsUpdate = true; this.ghostTex.wrapS = this.ghostTex.wrapT = THREE.RepeatWrapping; this.ghostTex.repeat.set(12, 12);
    this.ghostSea = new THREE.Mesh(new THREE.CircleGeometry(160, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.ghostTex, color: "#9fd8f0", transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
    this.ghostSea.layers.set(NOINK); this.ghostSea.renderOrder = 2; this.ghostSea.visible = false; G.add(this.ghostSea);
  }

  /** a glass lift on the pasture edge: a tall shaft of posts and panes, a car with sliding doors */
  private buildLift() {
    const G = this.lift; G.position.set(LIFT[0], 0, LIFT[2]);
    const metal = twoTone(new THREE.MeshLambertMaterial({ color: "#2e7d8c" })), H = 46;
    for (const [x, z] of [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, H, 0.16), metal); m.position.set(x, H / 2, z); m.castShadow = true; G.add(m); }
    for (let y = 3; y < H; y += 3.2) for (const [x, z, w, d] of [[0, -1.15, 2.3, 0.1], [-1.15, 0, 0.1, 2.3], [1.15, 0, 0.1, 2.3]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), metal); m.position.set(x, y, z); G.add(m); }
    const glass = new THREE.MeshBasicMaterial({ color: "#bfe6f2", transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
    for (const [x, z, ry] of [[0, -1.12, 0], [-1.12, 0, Math.PI / 2], [1.12, 0, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.24, H), glass); m.position.set(x, H / 2, z); m.rotation.y = ry; m.layers.set(NOINK); G.add(m); }
    // the car: floor, back, sides, roof; doors slide open on the front (+z)
    const C = this.car, wall = twoTone(new THREE.MeshLambertMaterial({ color: "#e8e2d4" })), floor = twoTone(new THREE.MeshLambertMaterial({ color: "#9c7a5a" }));
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; C.add(b); return b; };
    box(2.0, 0.12, 2.0, 0, 0.06, 0, floor); box(2.0, 2.4, 0.08, 0, 1.26, -0.96, wall); box(0.08, 2.4, 2.0, -0.96, 1.26, 0, wall); box(0.08, 2.4, 2.0, 0.96, 1.26, 0, wall); box(2.0, 0.12, 2.0, 0, 2.5, 0, metal);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.3), new THREE.MeshBasicMaterial({ color: "#fff6d8" })); lamp.position.set(0, 2.42, 0); C.add(lamp);
    for (const sx of [-1, 1]) this.doors.push(box(0.9, 2.3, 0.06, sx * 0.45, 1.22, 0.97, metal));
    G.add(C);
  }


  /** Bhaag 5: Tenzin's heavy wooden box (planks + dark battens) and the ghost sea that rises round him at the end */
  private buildBox() {
    const [w, h, d] = CRATE_S, C = this.crate;
    const wood = ctex("crateWood", 512, 512, (g, r) => {
      g.fillStyle = "#b07a45"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#a56f3d" : "#b9834c"; g.fillRect(0, i * 128 + 3, 512, 122); }
      for (let i = 0; i < 160; i++) { g.strokeStyle = r() < 0.5 ? "rgba(90,50,25,0.35)" : "rgba(220,170,110,0.3)"; g.lineWidth = 2; const y = r() * 512, x = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + r() * 80, y + (r() - 0.5) * 4); g.stroke(); }
      g.strokeStyle = "#5a3418"; g.lineWidth = 6; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
      for (const [x, y] of [[40, 40], [472, 40], [40, 472], [472, 472]]) { g.fillStyle = "#3a2a20"; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
    });
    const m = twoTone(new THREE.MeshLambertMaterial({ map: wood }));
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; C.add(body);
    const bat = twoTone(new THREE.MeshLambertMaterial({ color: "#6b4122" }));
    for (const [x, y, z, bw, bh, bd] of [[0, h - 0.05, d / 2 + 0.01, w, 0.1, 0.03], [0, 0.07, d / 2 + 0.01, w, 0.1, 0.03], [-w / 2 + 0.06, h / 2, d / 2 + 0.01, 0.1, h, 0.03], [w / 2 - 0.06, h / 2, d / 2 + 0.01, 0.1, h, 0.03],
      [0, h - 0.05, -d / 2 - 0.01, w, 0.1, 0.03], [-w / 2 - 0.01, h / 2, 0, 0.03, h, d], [w / 2 + 0.01, h / 2, 0, 0.03, h, d]] as number[][]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bat); b.position.set(x, y, z); b.castShadow = true; C.add(b);
    }
    C.position.set(...CRATE); this.land.add(C);
    const wt = this.ghostTex.clone(); wt.needsUpdate = true; wt.repeat.set(6, 6);
    this.pastWater = new THREE.Mesh(new THREE.CircleGeometry(70, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: wt, color: "#5cc0ea", transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
    this.pastWater.position.set(TZ_X, 0, TZ_Z); this.pastWater.layers.set(NOINK); this.pastWater.renderOrder = 2; this.pastWater.visible = false; this.land.add(this.pastWater);
  }


  /** English channel art only: a grassy sea cliff with a striped lighthouse + cottage, sea stacks, sunset. Camera looks -z. */
  private buildCoast(kit: Kit) {
    const G = this.coast, b = new Batch(), r = rng(41), [cx, , cz] = COAST;
    const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(cx + x, y, cz + z);
    // sea
    const water = new THREE.Mesh(new THREE.CircleGeometry(3000, 96).rotateX(-Math.PI / 2), lam("coastSea", () => ({ color: "#3d6ea8" })));
    water.position.set(cx, -3, cz); water.receiveShadow = true; G.add(water);
    // glitter path toward the low sun (flat cards on the water, no ink)
    const glit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.25, 0.8), transparent: true, opacity: 0.8, depthWrite: false, fog: false });
    for (let i = 0; i < 140; i++) {
      const z = -20 - Math.pow(r(), 1.6) * 900, sp = 4 + Math.abs(z) * 0.08, w = 0.6 + Math.abs(z) * 0.012;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w * (2 + r() * 3), w * 0.35).rotateX(-Math.PI / 2), glit);
      m.position.set(cx - 25 + (r() - 0.5) * sp, -2.95, cz + z); m.layers.set(NOINK); G.add(m);
    }
    // the cliff: grass top + rock skirt, slightly irregular
    const top = new THREE.CylinderGeometry(26, 26, 0.4, 40); const tp = top.attributes.position as THREE.BufferAttribute;
    const skirt = new THREE.CylinderGeometry(26, 30, 3.2, 40, 3, true); const sp2 = skirt.attributes.position as THREE.BufferAttribute;
    const wob = (x: number, z: number) => 1 + 0.08 * Math.sin(Math.atan2(z, x) * 5) + 0.05 * Math.sin(Math.atan2(z, x) * 11 + 1);
    for (const at of [tp, sp2]) for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = at.getZ(i), k = wob(x, z); at.setX(i, x * k); at.setZ(i, z * k); }
    b.add(top, lam("coastGrass", () => ({ color: "#86b84e" })), T(0, -0.2, -8));
    b.add(skirt, lam("coastRock", () => ({ color: "#b99a78" })), T(0, -1.8, -8));
    // dirt path to the lighthouse
    b.add(new THREE.PlaneGeometry(1.4, 16).rotateX(-Math.PI / 2), lam("coastPath", () => ({ color: "#c9b48e" })), T(-3, 0.02, -8).multiply(new THREE.Matrix4().makeRotationY(-0.35)));
    // lighthouse (left of centre, behind the cast)
    const LX = -12, LZ = -27, white = lam("lhWhite", () => ({ color: "#f3eee4" })), red = lam("lhRed", () => ({ color: "#d1443a" })), dark = lam("lhDark", () => ({ color: "#33293a" }));
    for (let i = 0; i < 5; i++) { const r0 = 1.9 - i * 0.16, r1 = 1.9 - (i + 1) * 0.16;
      b.add(new THREE.CylinderGeometry(r1, r0, 2, 28), i % 2 ? red : white, T(LX, 1 + i * 2, LZ)); }
    b.add(new THREE.CylinderGeometry(1.75, 1.75, 0.3, 28), dark, T(LX, 10.15, LZ));
    b.add(new THREE.CylinderGeometry(0.75, 0.75, 0.25, 20), dark, T(LX, 11.7, LZ));
    b.add(new THREE.ConeGeometry(1.15, 1.2, 20), red, T(LX, 12.4, LZ));
    b.add(new THREE.CylinderGeometry(1.25, 1.95, 0.6, 28), white, T(LX, 0.3, LZ));
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.3, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.5, 1.2) }));
    lamp.position.set(cx + LX, 10.95, cz + LZ); G.add(lamp);
    // two soft beams sweeping out to sea
    const beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.1, 0.7), transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (const a of [] as number[]) { const g = new THREE.ConeGeometry(2.6, 45, 24, 1, true).rotateZ(Math.PI / 2).translate(-30, 0, 0);
      const m = new THREE.Mesh(g, beamM); m.position.set(cx + LX, 10.95, cz + LZ); m.rotation.y = a; m.layers.set(NOINK); G.add(m); }
    // keeper's cottage (right)
    const HX = 12, HZ = -24, wall = lam("ctWall", () => ({ color: "#ece2cf" })), roofM = lam("ctRoof", () => ({ color: "#3f5f8a" }));
    b.add(new THREE.BoxGeometry(6, 3.2, 4.4), wall, T(HX, 1.6, HZ));
    const roof = new THREE.CylinderGeometry(3.0, 3.0, 6.6, 3, 1).rotateZ(Math.PI / 2).scale(1, 0.55, 0.95);
    b.add(roof, roofM, T(HX, 3.2 + 0.82, HZ));
    b.add(new THREE.BoxGeometry(0.7, 1.6, 0.7), lam("ctChim", () => ({ color: "#8a5a48" })), T(HX + 1.8, 4.6, HZ - 0.5));
    b.add(new THREE.BoxGeometry(1.0, 1.9, 0.1), lam("ctDoor", () => ({ color: "#7a4a32" })), T(HX - 1.2, 0.95, HZ + 2.22));
    const winM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.8) });
    for (const wx of [0.6, 2.0]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), winM); w.position.set(cx + HX + wx, 1.9, cz + HZ + 2.23); G.add(w); }
    // fence along the cliff edge (left), barrels, logs
    const wood = lam("ctWood", () => ({ color: "#9a6a44" }));
    for (let i = 0; i < 8; i++) { const a = 2.2 + i * 0.12, x = Math.cos(a) * 23, z = -8 - Math.sin(a) * 23;
      b.add(new THREE.BoxGeometry(0.15, 1.0, 0.15), wood, T(x, 0.5, z)); }
    prop(b, kit, "log_stack", cx + HX + 3.8, 0, cz + HZ + 1.0, 0.9, 0.4);
    // trees + bushes + rocks on the cliff top (edges, keep the middle open)
    for (const [x, z, h, n] of [[-17, -14, 7.5, "tree_tall"], [-14.5, -21, 6, "tree_thin"], [16.5, -13, 7, "tree_tall"], [14.5, -24, 5.5, "tree_small"],
      [-19, -5, 4.5, "tree_small"], [19, -4, 5, "tree_thin"]] as [number, number, number, string][]) prop(b, kit, n, cx + x, 0, cz + z, h, r() * 6);
    for (let i = 0; i < 30; i++) { const a = r() * Math.PI * 2, d = 8 + r() * 15, x = Math.cos(a) * d, z = -8 + Math.sin(a) * d * 0.8;
      if (Math.abs(x) < 9) continue;
      prop(b, kit, ["grass_large", "grass", "plant_bushSmall", "grass_large", "grass"][i % 5], cx + x, 0, cz + z, 0.4 + r() * 0.6, r() * 6); }
    // sea stacks + far islands
    for (const [x, z, h, n] of [[-75, -140, 18, "rock_tallA"], [-45, -190, 11, "rock_tallE"], [55, -130, 26, "rock_tallJ"], [80, -200, 18, "rock_tallA"],
      [-140, -300, 18, "rock_largeB"], [150, -320, 40, "rock_largeD"], [10, -520, 16, "rock_largeA"]] as [number, number, number, string][])
      prop(b, kit, n, cx + x, -3, cz + z, h, r() * 6);
    // gulls
    b.build(G);
    G.visible = false;
  }

  /** camera-relative sun, frozen per shot */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(THUMB?.coast ? 125 : s.place === "sea" ? 20 : s.place === "block" ? 160 : s.place === "aerial" ? 140 : s.place === "summit" ? 150 : s.place === "lift" ? 200 : id >= 5 && id <= 7 ? 200 : L.az), el = THREE.MathUtils.degToRad(THUMB?.coast ? 24 : s.place === "sea" ? 70 : L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(kind: string, i: number) {
    const list = this.actors[kind];
    while (list.length <= i) list.push(new Actor(this.root, kind === "body" ? undefined : kind === "yak" ? YAKG : AMMO));
    return list[i];
  }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const isCoast = !!THUMB?.coast;
    const s = isCoast ? { ...SHOTS[id - 1], light: "golden" as const } : SHOTS[id - 1], L = LIGHTS[s.light], isSea = s.place === "sea", isMap = s.place === "map", isBlock = s.place === "block";
    this.land.visible = !isSea && !isMap && !isBlock && s.place !== "summit"; this.sea.visible = isSea; this.map.visible = isMap; this.block.visible = isBlock;
    const tt = f / FPS;
    if (isBlock) {
      const c = blockC(id, tt);
      for (const L2 of this.layers) {
        const pos = L2.m.geometry.attributes.position as THREE.BufferAttribute, a = pos.array as Float32Array, b0 = L2.base;
        for (let i = 0; i < a.length; i += 3) { a[i] = blockX(b0[i], c); a[i + 1] = blockY(b0[i], b0[i + 1], c); }
        pos.needsUpdate = true; L2.m.geometry.computeVertexNormals();
      }
      const pk = pressK(id, tt);
      for (const m of this.press) { m.visible = pk > 0.01; const k = pk * (1 + 0.08 * Math.sin(tt * 9)); m.scale.set(k, k, 1);
        m.position.x = m.userData.side * (BLOCK.hw * (1 - 0.3 * c) - 1.4); }
    }
    this.rug.visible = false; this.roll.visible = false; this.decalMat.opacity = 1;
    // Bhaag 5: the box, the summit shift + ghost, the ghost sea at the end
    this.crate.visible = id >= 5 && id <= 7; this.crate.position.x = crateX(tt);
    const shift = id === 10 ? sumShift(tt) : 0;
    this.summit.position.set(SUM[0] - shift * 0.707, SUM[1], SUM[2] + shift * 0.707);
    this.ghostPeak.visible = id === 10 && shift > 0.01; (this.ghostPeak.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.min(1, shift / 0.8);
    const sh = id === 13 ? pastSea(tt) : 0; this.pastWater.visible = sh > 0.02; this.pastWater.position.y = sh; (this.pastWater.material as THREE.MeshBasicMaterial).map!.offset.set((tt * 0.02) % 1, (tt * 0.013) % 1);
    const isSum = s.place === "summit", isLift = s.place === "lift";
    this.summit.visible = isSum; this.lift.visible = isLift;
    if (isSum) { const h = id === 1 ? seaUp(tt) : -50; this.ghostSea.position.y = h; this.ghostSea.visible = h > 0; this.ghostTex.offset.set((tt * 0.01) % 1, 0); }
    this.coast.visible = isCoast;
    if (isCoast) { this.land.visible = this.sea.visible = this.map.visible = this.block.visible = this.summit.visible = this.lift.visible = false; this.ghostPeak.visible = false; this.pastWater.visible = false; this.crate.visible = false; }
    if (isLift) { const y = liftY(tt), d = doorsAt(tt); this.car.position.y = y; this.doors[0].position.x = -0.45 - 0.85 * (1 - d); this.doors[1].position.x = 0.45 + 0.85 * (1 - d); }

    if (isMap) {
      const t = tt;
      this.india.position.z = indiaZ(t);
      const ak = id === 3 ? arrowK(t) : 0;
      this.arrow.visible = ak > 0.01; this.arrow.scale.set(0.3 + 0.7 * ak, 1, Math.max(0.01, ak));
      const fu = foldUp(t);
      this.folds.forEach((m, i) => { const d = m.userData as { x: number; z: number; h: number; r: number; yaw: number };
        const k = smooth01((fu - (i % 9) * 0.03 - Math.floor(i / 9) * 0.06) / 0.7);
        m.visible = k > 0.01; m.scale.set(d.r * (0.8 + 0.4 * ((i * 37) % 10) / 10), Math.max(0.01, d.h * k), d.r); m.position.set(d.x, 0.2, d.z); m.rotation.y = d.yaw; });
      this.waterTex.offset.set((t * 0.004) % 1, (t * 0.002) % 1);
    }
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.12; cam.far = 9500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 95);
    const sf = s.place === "aerial" ? V(70, 0, -28) : focus; // aerial: keep the shadow box on the valley floor
    this.sun.position.copy(sf).addScaledVector(sunDir, 220); this.sun.target.position.copy(sf);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    if (isSea) { TONE.uLitCol.value.set(1.05, 1.42, 1.5); TONE.uShadeCol.value.set(0.16, 0.34, 0.44); TONE.uShadeLift.value.set(0.04, 0.1, 0.14); }
    else { TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift); }
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...(isSea ? [0.9, 1.02, 1.05] as [number, number, number] : L.charTint)); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog ----
    const su = this.skyMat.uniforms, sky = isCoast ? LOOK.golden.sky : isSea ? SEA_SKY : { c: ["#c3d6ee", "#a4c4ec", "#6d9fe0", "#4a86d6", "#2f6cc6"], e: [0, 3, 10, 22, 50] };
    sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    if (isCoast) { untone("#f2b88e", this.fog.color); this.fog.near = 120; this.fog.far = 1400; }
    else if (isSea) { untone(SEA_FOG, this.fog.color); this.fog.near = 2; this.fog.far = 42; }
    else if (isMap) { untone("#c3d6ee", this.fog.color); this.fog.near = 160; this.fog.far = 1100; }
    else if (isBlock) { untone("#c3d6ee", this.fog.color); this.fog.near = 60; this.fog.far = 420; }
    else if (s.place === "summit") { untone("#c9daf0", this.fog.color); this.fog.near = 150; this.fog.far = 900; }
    else { untone("#c3d6ee", this.fog.color); this.fog.near = 300; this.fog.far = 7500; }
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.visible = !isCoast && !isSea && !isMap && !isBlock && s.place !== "summit"; m.lookAt(cam.position.x, m.position.y, cam.position.z); }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, f, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const count: Record<string, number> = { body: 0, yak: 0, lit: 0 };
    const used: Actor[] = [];
    for (const p of st.places) {
      const kind = p.geo ?? "body", sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 4))) continue;
      const a = this.actor(kind, count[kind]++);
      const [w, h, k] = p.size;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      if (kind === "lit") { // free-floating card (ammonites): faces the camera fully
        a.mesh.quaternion.copy(cam.quaternion);
        const [dw, dh] = p.dims ?? [1, 1];
        a.mesh.scale.set(p.mirror ? -dw : dw, dh, 1);
      } else a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = false;
      used.push(a);
    }
    for (const kind of Object.keys(this.actors)) for (let i = count[kind]; i < this.actors[kind].length; i++) this.actors[kind][i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.up) e2.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    return focus;
  }
}
void FPS;
