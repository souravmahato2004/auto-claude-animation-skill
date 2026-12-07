// Pisa world: one three.js scene with far-apart sets.
//  PIAZZA (origin): Piazza dei Miracoli — lawn, white paths, the Duomo (striped marble, dome, apse) to the west, the
//  Baptistery further west, crenellated city walls north with houses + trees beyond, and THE TOWER: 8 storeys built as a
//  chain (each storey a child of the one below) so the whole tower leans at the base and the upper floors bend back
//  ("banana"); medieval crane + scaffold for the building years; modern fence, lead weights + drill rig for 1990-2001.
//  SOIL (z = 5000): a cut-away of the ground (grass, sand, soft clay layers) with a shallow foundation under the tower.
//  ROOM (next to it, night): a bed with a glass of water on the mattress and a hard table with a second glass.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, quad, Kit, Ray, prop, setSight, house } from "./build";
import { ctex, rng, jit, cloudHD, rep, planksHD, grassHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, AMMO, YAKG } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, SOIL, ROOM, T_R, STOREY_H, storeyBase, towerState, TState, EV, THUMB } from "./story";

// ---------------- assets ----------------
const KENNEY = ["rock_largeA", "rock_smallA", "rock_smallC", "stone_largeB", "grass", "grass_large", "tree_thin", "tree_tall", "tree_small", "plant_bushSmall"];
const PIRATE = ["barrel", "crate", "chest", "platform-planks"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`himalaya/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then(async (list) => {
        const pir = await Promise.all(PIRATE.map((n) => loader.loadAsync(staticFile(`vasa/kenney/${n}.glb`)).then((g) => ["p_" + n, g.scene] as const).catch(() => ["p_" + n, null] as const)));
        return Object.fromEntries([...list, ...pir].filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit;
      });
  }
  return kitP;
};

// ---------------- painted textures ----------------
/** Carrara-ish marble: warm white, faint grey veins, stone courses + joints */
const marble = (key: string, w: number, h: number, course: number, extra?: (g: CanvasRenderingContext2D, r: () => number) => void) => ctex(key, w, h, (g, r) => {
  g.fillStyle = "#f3eee2"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += course) for (let x = (y / course) % 2 ? 0 : course * 1.5; x < w + course * 3; x += course * 3) {
    g.fillStyle = jit(r, "#f1ebde", 0.035, 4, 0.06); g.fillRect(x - course * 3, y, course * 3 - 2, course - 2); }
  g.fillStyle = "rgba(150,140,125,0.35)"; for (let y = 0; y < h; y += course) g.fillRect(0, y + course - 2, w, 2);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(140,140,150,${0.08 + r() * 0.12})`; g.lineWidth = 0.8 + r() * 1.5; let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (r() - 0.3) * 40; y += (r() - 0.5) * 18; g.lineTo(x, y); } g.stroke(); }
  extra?.(g, r);
});
/** ground storey: 15 blind arches with coloured lozenges, a dark door */
const baseTex = () => marble("pBase", 2048, 512, 26, (g) => {
  const n = 15, aw = 2048 / n;
  for (let i = 0; i < n; i++) { const x0 = i * aw, cx = x0 + aw / 2, top = 120, r = aw * 0.38;
    g.fillStyle = "rgba(205,195,178,0.55)"; g.beginPath(); g.moveTo(cx - r, 470); g.lineTo(cx - r, top + r); g.arc(cx, top + r, r, Math.PI, 0); g.lineTo(cx + r, 470); g.closePath(); g.fill();
    g.strokeStyle = "rgba(120,110,95,0.55)"; g.lineWidth = 5; g.stroke();
    g.fillStyle = i % 2 ? "#7c9a8a" : "#8c8f9a"; g.save(); g.translate(cx, top + r * 0.75); g.rotate(Math.PI / 4); g.fillRect(-14, -14, 28, 28); g.restore();
    for (const dx of [-r * 0.55, r * 0.55]) { g.fillStyle = "#b9b2c0"; g.beginPath(); g.arc(cx + dx, top + r * 1.6, 9, 0, 7); g.fill(); }
    if (i === 7) { g.fillStyle = "#2a2226"; g.beginPath(); g.moveTo(cx - 34, 500); g.lineTo(cx - 34, 330); g.arc(cx, 330, 34, Math.PI, 0); g.lineTo(cx + 34, 500); g.fill(); }
  }
  g.fillStyle = "rgba(150,140,125,0.6)"; g.fillRect(0, 490, 2048, 22);
});
/** gallery inner wall: marble with dark doors + small windows */
const innerTex = () => marble("pInner", 2048, 256, 22, (g, r) => {
  for (let i = 0; i < 30; i++) { const x = i * (2048 / 30) + 34; if (i % 5 === 2) { g.fillStyle = "#3a3036"; g.beginPath(); g.moveTo(x - 16, 256); g.lineTo(x - 16, 120); g.arc(x, 120, 16, Math.PI, 0); g.lineTo(x + 16, 256); g.fill(); }
    else if (r() < 0.3) { g.fillStyle = "rgba(60,50,55,0.75)"; g.fillRect(x - 4, 90, 8, 30); } }
});
/** arcade band: arches between the columns (30 bays), spandrels shaded, a moulding line on top */
const archTex = (n: number, key: string) => ctex(key, 2048, 128, (g) => {
  g.fillStyle = "#f2ede1"; g.fillRect(0, 0, 2048, 128);
  const bw = 2048 / n;
  for (let i = 0; i < n; i++) { const cx = i * bw + bw / 2, r = bw * 0.46;
    g.fillStyle = "#c9bfae"; g.beginPath(); g.moveTo(cx - r, 128); g.arc(cx, 128, r, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = "#6d6266"; g.beginPath(); g.moveTo(cx - r * 0.8, 128); g.arc(cx, 128, r * 0.8, Math.PI, 0); g.closePath(); g.fill();
    g.strokeStyle = "#a69c8c"; g.lineWidth = 3; g.beginPath(); g.arc(cx, 128, r, Math.PI, 0); g.stroke(); }
  g.fillStyle = "#d8cfbe"; g.fillRect(0, 0, 2048, 12); g.fillStyle = "#b8ae9c"; g.fillRect(0, 12, 2048, 3);
});
/** Duomo walls: white + grey stripes with blind arcades */
const duomoTex = () => ctex("duomo", 1024, 512, (g) => {
  for (let y = 0; y < 512; y += 24) { g.fillStyle = (y / 24) % 3 === 2 ? "#a8acb6" : "#f1ece0"; g.fillRect(0, y, 1024, 24); }
  for (let i = 0; i < 8; i++) { const cx = 64 + i * 128;
    g.fillStyle = "rgba(190,182,166,0.6)"; g.beginPath(); g.moveTo(cx - 44, 512); g.lineTo(cx - 44, 200); g.arc(cx, 200, 44, Math.PI, 0); g.lineTo(cx + 44, 512); g.fill();
    g.fillStyle = "#3a3342"; g.beginPath(); g.moveTo(cx - 14, 330); g.lineTo(cx - 14, 230); g.arc(cx, 230, 14, Math.PI, 0); g.lineTo(cx + 14, 330); g.fill();
    g.fillStyle = "#f1ece0"; g.fillRect(cx - 54, 100, 10, 412); }
  g.fillStyle = "#d8cfbe"; g.fillRect(0, 0, 1024, 30);
});
const roofTex = () => ctex("leadRoof", 512, 512, (g, r) => {
  g.fillStyle = "#8f98a6"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = jit(r, "#8f98a6", 0.06); g.fillRect(x, 0, 28, 512); g.fillStyle = "#6c7482"; g.fillRect(x + 28, 0, 4, 512); }
});
const lawnTex = () => ctex("lawnStripes", 1024, 1024, (g, r) => {
  for (let x = 0; x < 1024; x += 128) { g.fillStyle = (x / 128) % 2 ? "#6fb04a" : "#7dbd55"; g.fillRect(x, 0, 128, 1024); }
  for (let i = 0; i < 2200; i++) { g.fillStyle = r() < 0.5 ? "rgba(50,110,40,0.35)" : "rgba(170,220,120,0.3)"; g.fillRect(r() * 1024, r() * 1024, 2, 6 + r() * 6); }
});
const gravelTex = () => ctex("gravel", 512, 512, (g, r) => {
  g.fillStyle = "#e9e2d2"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) { g.fillStyle = jit(r, "#d9d0bc", 0.1); g.beginPath(); g.arc(r() * 512, r() * 512, 1 + r() * 2.4, 0, 7); g.fill(); }
});
const wallBrick = () => ctex("cityWall", 512, 512, (g, r) => {
  g.fillStyle = "#c79a6a"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 16) for (let x = (y / 16) % 2 ? 0 : 20; x < 520; x += 40) { g.fillStyle = jit(r, "#c99c6c", 0.1, 6); g.fillRect(x - 20, y, 38, 14); }
});
/** soil cut face: v maps y 0 (top) .. -32 (bottom); x maps -60..60 */
const SOILY = (y: number) => (-y / 32) * 1024;
const soilTex = () => ctex("soilCut", 1024, 1024, (g, r) => {
  const band = (y0: number, y1: number, col: string, dots: string, wavy = false) => {
    g.fillStyle = col; g.fillRect(0, SOILY(y0), 1024, SOILY(y1) - SOILY(y0));
    for (let i = 0; i < 400; i++) { g.fillStyle = dots; g.beginPath(); g.arc(r() * 1024, SOILY(y0) + r() * (SOILY(y1) - SOILY(y0)), 1.5 + r() * 3, 0, 7); g.fill(); }
    if (wavy) for (let k = 0; k < 6; k++) { const yy = SOILY(y0) + (k + 0.5) * (SOILY(y1) - SOILY(y0)) / 6; g.strokeStyle = "rgba(60,40,30,0.25)"; g.lineWidth = 4; g.beginPath();
      for (let x = 0; x <= 1024; x += 16) { const v = yy + 6 * Math.sin(x / 50 + k); if (x) g.lineTo(x, v); else g.moveTo(x, v); } g.stroke(); }
  };
  band(0, -1, "#5fa043", "rgba(40,90,30,0.5)");
  band(-1, -6.5, "#d9b980", "rgba(150,120,70,0.5)");          // sand + silt
  band(-6.5, -17, "#9a7a62", "rgba(90,65,50,0.45)", true);    // soft clay (marine clay)
  band(-17, -24, "#d0b27c", "rgba(150,120,70,0.45)");         // sand
  band(-24, -32, "#7d6656", "rgba(70,55,45,0.45)", true);     // deeper clay
  g.fillStyle = "rgba(0,0,0,0.25)"; for (const y of [-1, -6.5, -17, -24]) g.fillRect(0, SOILY(y) - 2, 1024, 4);
  // the foundation ring, cut: shallow grey slab under the tower (x -9.6..9.6, 3 m deep)
  const X = (x: number) => ((x + 60) / 120) * 1024;
  g.fillStyle = "#9b9aa2"; g.fillRect(X(-9.6), SOILY(0), X(9.6) - X(-9.6), SOILY(-3) - SOILY(0));
  g.strokeStyle = "#5a5862"; g.lineWidth = 5; g.strokeRect(X(-9.6), SOILY(0), X(9.6) - X(-9.6), SOILY(-3) - SOILY(0));
  for (let x = X(-9.6) + 10; x < X(9.6); x += 22) { g.fillStyle = "rgba(80,78,86,0.4)"; g.fillRect(x, SOILY(-0.4), 10, 8); }
});
const roomTex = () => ctex("roomWallP", 512, 512, (g) => {
  g.fillStyle = "#3d4f88"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(x, 0, 28, 512); }
});
const quiltTex = () => ctex("quilt", 512, 512, (g) => {
  g.fillStyle = "#e9eef7"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) { g.fillStyle = ((x + y) / 64) % 2 ? "#cfdcf2" : "#f6f8fc"; g.fillRect(x + 3, y + 3, 58, 58); }
});

// ---------------- the tower ----------------
type Tower = { base: THREE.Group; storeys: THREE.Group[]; scaffold: THREE.Group; crane: THREE.Group; mast: THREE.Mesh; jib: THREE.Group; block: THREE.Mesh; rope: THREE.Mesh };
const RAD = Math.PI / 180;
const buildTower = (withSite: boolean): Tower => {
  const base = new THREE.Group(), storeys: THREE.Group[] = [];
  const mBase = lam("pBaseM", () => ({ map: baseTex() })), mInner = lam("pInnerM", () => ({ map: rep(innerTex(), 1, 1) }));
  const mMar = lam("pMarble", () => ({ map: marble("pMar", 512, 512, 32) })), mArch = lam("pArch30", () => ({ map: archTex(30, "pArchT30"), side: THREE.DoubleSide }));
  const mArchB = lam("pArch6", () => ({ map: archTex(6, "pArchT6"), side: THREE.DoubleSide })), mDark = lam("pDark", () => ({ color: "#3a3036" }));
  const mBell = lam("pBell", () => ({ color: "#8a6a3a" })), mRoof = lam("pTopRoof", () => ({ color: "#b9a888" }));
  let parent: THREE.Object3D = base;
  STOREY_H.forEach((h, i) => {
    const g = new THREE.Group(), b = new Batch();
    g.position.y = i === 0 ? 0 : STOREY_H[i - 1];
    if (i === 0) {
      b.add(new THREE.CylinderGeometry(7.6, 7.8, 0.9, 64), mMar, new THREE.Matrix4().makeTranslation(0, 0.45, 0));          // plinth
      b.add(new THREE.CylinderGeometry(6.95, 6.95, h - 0.9, 64, 1, true), mBase, new THREE.Matrix4().makeTranslation(0, 0.9 + (h - 0.9) / 2, 0));
      for (let k = 0; k < 15; k++) { const a = (k / 15) * Math.PI * 2 + Math.PI / 15;                                   // half-columns between arches
        b.add(new THREE.CylinderGeometry(0.34, 0.38, h - 2.2, 12), mMar, new THREE.Matrix4().makeTranslation(Math.cos(a) * 7.05, 0.9 + (h - 2.2) / 2, Math.sin(a) * 7.05));
        b.add(new THREE.BoxGeometry(0.9, 0.5, 0.9), mMar, new THREE.Matrix4().makeRotationY(-a).setPosition(Math.cos(a) * 7.05, h - 1.05, Math.sin(a) * 7.05)); }
      b.add(new THREE.CylinderGeometry(T_R, 7.3, 0.55, 64), mMar, new THREE.Matrix4().makeTranslation(0, h - 0.27, 0));       // cornice / gallery floor
    } else if (i < 7) {
      const colH = h - 1.95;
      b.add(new THREE.CylinderGeometry(6.1, 6.1, h, 48, 1, true), mInner, new THREE.Matrix4().makeTranslation(0, h / 2, 0));
      for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI * 2, x = Math.cos(a) * 7.25, z = Math.sin(a) * 7.25;
        b.add(new THREE.CylinderGeometry(0.19, 0.22, colH, 10), mMar, new THREE.Matrix4().makeTranslation(x, 0.3 + colH / 2, z));
        b.add(new THREE.BoxGeometry(0.55, 0.3, 0.55), mMar, new THREE.Matrix4().makeRotationY(-a).setPosition(x, 0.3 + colH + 0.15, z));
        b.add(new THREE.BoxGeometry(0.5, 0.25, 0.5), mMar, new THREE.Matrix4().makeRotationY(-a).setPosition(x, 0.42, z)); }
      b.add(new THREE.CylinderGeometry(7.42, 7.42, 1.25, 64, 1, true), mArch, new THREE.Matrix4().makeTranslation(0, 0.6 + colH + 0.62, 0)); // arcade band
      b.add(new THREE.CylinderGeometry(7.0, 7.0, 0.32, 48), mMar, new THREE.Matrix4().makeTranslation(0, 0.16, 0));          // walkway
      for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI * 2; b.add(new THREE.BoxGeometry(0.12, 0.7, 0.12), mMar, new THREE.Matrix4().makeTranslation(Math.cos(a) * 7.55, 0.55 + 0.35, Math.sin(a) * 7.55)); }
      b.add(new THREE.CylinderGeometry(T_R, 7.45, 0.5, 64), mMar, new THREE.Matrix4().makeTranslation(0, h - 0.25, 0));      // next floor
    } else {
      b.add(new THREE.CylinderGeometry(4.6, 4.6, h - 1, 36, 1, true), mInner, new THREE.Matrix4().makeTranslation(0, (h - 1) / 2, 0));
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; b.add(new THREE.CylinderGeometry(0.2, 0.24, h - 2.6, 10), mMar, new THREE.Matrix4().makeTranslation(Math.cos(a) * 5.0, 0.2 + (h - 2.6) / 2, Math.sin(a) * 5.0)); }
      b.add(new THREE.CylinderGeometry(5.12, 5.12, 1.5, 48, 1, true), mArchB, new THREE.Matrix4().makeTranslation(0, h - 2.4 + 0.75, 0));
      b.add(new THREE.CylinderGeometry(5.5, 5.2, 0.5, 48), mMar, new THREE.Matrix4().makeTranslation(0, h - 0.75, 0));
      b.add(new THREE.CylinderGeometry(4.7, 5.3, 0.6, 48), mRoof, new THREE.Matrix4().makeTranslation(0, h - 0.2, 0));
      for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; b.add(new THREE.BoxGeometry(0.16, 0.9, 0.16), mMar, new THREE.Matrix4().makeTranslation(Math.cos(a) * 5.3, h + 0.35, Math.sin(a) * 5.3)); }
      const bell = new THREE.LatheGeometry([[0, 0.0], [0.75, 0.05], [0.68, 0.25], [0.5, 0.75], [0.45, 1.15], [0.2, 1.3], [0, 1.32]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
      for (const [x, z] of [[3.6, 1.2], [-1.4, 3.4], [-2.6, -2.8], [2, -3.4]]) b.add(bell, mBell, new THREE.Matrix4().makeTranslation(x, 2.2, z));
      b.add(new THREE.CylinderGeometry(4.5, 4.5, 0.3, 36), mDark, new THREE.Matrix4().makeTranslation(0, 0.1, 0));
    }
    b.build(g);
    parent.add(g); storeys.push(g); parent = g;
  });
  base.updateMatrixWorld(true);
  // scaffold: two fixed heights (3 storeys / 7 storeys): sparse poles + thin ledgers, the tower shows through
  const scaffold = new THREE.Group(), crane = new THREE.Group();
  const wood = lam("scafWood", () => ({ color: "#9a6a3e" })), rope = lam("ropeP", () => ({ color: "#5a4030" }));
  for (const H of [27, 53]) {
    const sg = new THREE.Group(), sb = new Batch();
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + 0.13; sb.add(new THREE.CylinderGeometry(0.1, 0.12, H, 6), wood, new THREE.Matrix4().makeTranslation(Math.cos(a) * 8.6, H / 2, Math.sin(a) * 8.6)); }
    for (let y = 3; y <= H; y += 3.2) sb.add(new THREE.TorusGeometry(8.6, 0.07, 4, 36).rotateX(Math.PI / 2), wood, new THREE.Matrix4().makeTranslation(0, y, 0));
    for (let y = 6.2; y <= H; y += 6.4) sb.add(new THREE.RingGeometry(7.8, 8.7, 36, 1).rotateX(-Math.PI / 2), lam("scafPlank", () => ({ color: "#b98a58", side: THREE.DoubleSide })), new THREE.Matrix4().makeTranslation(0, y + 0.05, 0));
    sb.build(sg); sg.userData.H = H; scaffold.add(sg);
  }
  // the crane (a medieval treadwheel crane): mast scaled to height, jib at the top, rope + stone block
  const cb = new Batch();
  cb.add(new THREE.TorusGeometry(2.3, 0.22, 6, 24), wood, new THREE.Matrix4().makeTranslation(0, 2.6, 0));
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; cb.add(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 5).rotateZ(Math.PI / 2).rotateY(a), wood, new THREE.Matrix4().makeTranslation(0, 2.6, 0).multiply(new THREE.Matrix4().makeRotationZ(a))); }
  cb.add(new THREE.BoxGeometry(5.5, 0.5, 2.6), wood, new THREE.Matrix4().makeTranslation(0, 0.25, 0));
  for (const s of [-1, 1]) cb.add(new THREE.BoxGeometry(0.3, 5.4, 0.3), wood, new THREE.Matrix4().makeRotationZ(s * 0.25).setPosition(s * 1.6, 2.7, 1.1));
  cb.build(crane);
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.6).translate(0, 0.5, 0), wood); mast.castShadow = true; crane.add(mast);
  const jib = new THREE.Group(); const jb = new Batch();
  jb.add(new THREE.BoxGeometry(11, 0.45, 0.45).translate(-4.5, 0, 0), wood); jb.add(new THREE.BoxGeometry(0.25, 3.0, 0.25).translate(0, 1.4, 0), wood);
  jb.add(new THREE.CylinderGeometry(0.04, 0.04, 9.2, 4).rotateZ(Math.PI / 2 - 0.3).translate(-4.4, 1.5, 0), rope);
  jb.build(jib); crane.add(jib);
  const ropeM = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 4).translate(0, -0.5, 0), rope); crane.add(ropeM);
  const block = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 1.0), mMar); block.castShadow = true; crane.add(block);
  crane.position.set(12.5, 0, 6.5); crane.rotation.y = 0.5;
  scaffold.visible = crane.visible = withSite;
  base.add(scaffold);
  return { base, storeys, scaffold, crane, mast, jib, block, rope: ropeM };
};
/** pose the tower: lean (deg, top toward +x), curve (deg per upper storey, back toward -x), built (storeys, may be fractional) */
const poseTower = (T: Tower, st: TState, t: number, blockK = 1) => {
  T.base.rotation.z = -(st.lean + st.sway) * RAD;
  T.base.position.y = -st.sink;
  T.storeys.forEach((g, i) => {
    const k = Math.max(0, Math.min(1, st.built - i));
    g.visible = k > 0.001; g.scale.set(1, Math.max(0.02, k), 1);
    g.rotation.z = i >= 3 ? st.curve * RAD : 0;
  });
  const topY = storeyBase(Math.min(8, Math.ceil(st.built - 0.001)));
  T.scaffold.visible = st.scaffold; T.scaffold.children.forEach((g) => { g.visible = (g.userData.H as number) === (st.built > 3.5 ? 53 : 27); });
  T.crane.visible = st.crane;
  const H = Math.max(18, topY + 7);
  T.mast.scale.set(1, H, 1); T.jib.position.set(0, H, 0);
  const tipX = -9.6, ropeTop = H - 0.1, by = 1 + (ropeTop - 4 - 1) * blockK;
  T.rope.position.set(tipX, ropeTop, 0); T.rope.scale.set(1, Math.max(0.5, ropeTop - by - 0.4), 1);
  T.block.position.set(tipX, by, 0); T.block.rotation.y = 0.2 * Math.sin(t * 1.3);
};

/** every lens position of the film looking at its subject (houses there are left out) */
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


export class World {
  root = new THREE.Group();
  piazza = new THREE.Group(); modern = new THREE.Group(); medieval = new THREE.Group();
  soil = new THREE.Group(); room = new THREE.Group();
  private tower!: Tower; private towerS!: Tower;
  private fence!: THREE.Group; private weights: THREE.Mesh[] = []; private rig!: THREE.Group; private spoil!: THREE.Mesh;
  private mattress!: THREE.Group; private glassA!: THREE.Group; private glassB!: THREE.Group;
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
    R.add(this.piazza, this.soil, this.room);
    this.piazza.add(this.modern, this.medieval);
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
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    for (let i = 0; i < 10; i++) { // clouds all round the piazza
      const a = (i / 10) * Math.PI * 2 + 0.3, d = 2400 + (i % 3) * 400;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, LOOK.day.cloud), color: new THREE.Color(1.08, 1.08, 1.08), transparent: true, depthWrite: false, fog: false }));
      const w = 700 + (i % 4) * 220;
      m.position.set(Math.cos(a) * d, 420 + (i % 4) * 180, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.renderOrder = -0.8;
      this.clouds.push(m); R.add(m);
    }
    setSight(sightLines());
    this.buildPiazza(kit);
    this.buildSoil();
    this.buildRoom();
    setSight([]);
  }

  private buildPiazza(kit: Kit) {
    const G = this.piazza, b = new Batch(), r = rng(7);
    b.add(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), lam("lawnM", () => ({ map: rep(lawnTex(), 70, 70) })));
    const grav = lam("gravelM", () => ({ map: rep(gravelTex(), 1, 1) }));
    b.add(new THREE.RingGeometry(8.2, 16, 64).rotateX(-Math.PI / 2), grav, new THREE.Matrix4().makeTranslation(0, 0.02, 0));
    b.add(quad(V(-260, 0.02, 34), V(60, 0.02, 34), V(60, 0.02, 24), V(-260, 0.02, 24), 64, 2), grav);   // the long path along the front
    b.add(quad(V(-6, 0.021, 100), V(6, 0.021, 100), V(6, 0.021, 16), V(-6, 0.021, 16), 2, 16), grav);    // path up to the tower
    // the Duomo: nave + aisles + transept + apse + dome, striped marble, grey lead roofs
    const dw = lam("duomoM", () => ({ map: duomoTex() })), dr = lam("roofM", () => ({ map: roofTex() })), mm = lam("pMarble", () => ({}));
    const gable = (x0: number, x1: number, zc: number, w: number, y0: number, hh: number, along = true) => {
      const g = new THREE.BufferGeometry(), L = Math.abs(x1 - x0);
      const p = along ? [x0, y0, zc - w / 2, x1, y0, zc - w / 2, x1, y0 + hh, zc, x0, y0 + hh, zc, x0, y0, zc + w / 2, x1, y0, zc + w / 2]
        : [zc - w / 2, y0, x0, zc - w / 2, y0, x1, zc, y0 + hh, x1, zc, y0 + hh, x0, zc + w / 2, y0, x0, zc + w / 2, y0, x1];
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, L / 8, 0, L / 8, 1, 0, 1, 0, 0, L / 8, 0], 2));
      g.setIndex([0, 1, 2, 0, 2, 3, 4, 3, 2, 4, 2, 5]); g.computeVertexNormals(); return g;
    };
    b.add(boxGeo(V(-122, 0, -12), V(-30, 26, 12), 0.08), dw); b.add(gable(-122, -30, 0, 25, 26, 6), dr);
    for (const s of [-1, 1]) { b.add(boxGeo(V(-122, 0, s > 0 ? 12 : -22), V(-30, 15, s > 0 ? 22 : -12), 0.08), dw); b.add(gable(-122, -30, s * 17, 11, 15, 3), dr); }
    b.add(boxGeo(V(-72, 0, -40), V(-52, 22, 40), 0.08), dw); b.add(gable(-40, 40, -62, 21, 22, 5, false), dr);
    b.add(new THREE.CylinderGeometry(12, 12, 22, 32, 1, false, 0, Math.PI), dw, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-30, 11, 0));
    b.add(new THREE.SphereGeometry(12, 32, 12, 0, Math.PI, 0, Math.PI / 2), dr, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-30, 22, 0));
    b.add(new THREE.CylinderGeometry(8, 8, 7, 24), dw, new THREE.Matrix4().makeTranslation(-62, 29.5, 0));
    b.add(new THREE.SphereGeometry(8.4, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 1), dr, new THREE.Matrix4().makeTranslation(-62, 33, 0));
    b.add(new THREE.CylinderGeometry(0.6, 1, 3, 10), mm, new THREE.Matrix4().makeTranslation(-62, 45.5, 0));
    b.add(boxGeo(V(-124, 0, -13), V(-122, 34, 13)), dw);                                                // west facade
    // the Baptistery
    b.add(new THREE.CylinderGeometry(18, 18, 20, 48), dw, new THREE.Matrix4().makeTranslation(-180, 10, -4));
    b.add(new THREE.CylinderGeometry(15, 18, 8, 48), dw, new THREE.Matrix4().makeTranslation(-180, 24, -4));
    b.add(new THREE.ConeGeometry(13, 16, 48), dr, new THREE.Matrix4().makeTranslation(-180, 36, -4));
    b.add(new THREE.SphereGeometry(7, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), dr, new THREE.Matrix4().makeTranslation(-180, 42, -4));
    // the city wall (north) with towers, houses + trees beyond, cypresses inside
    const wm = lam("wallM", () => ({ map: rep(wallBrick(), 1, 1) }));
    b.add(boxGeo(V(-320, 0, -122), V(220, 11, -118), 0.12), wm);
    for (let x = -318; x < 220; x += 4) b.add(new THREE.BoxGeometry(2, 1.6, 4.2), wm, new THREE.Matrix4().makeTranslation(x, 11.8, -120));
    for (let x = -300; x < 220; x += 70) b.add(boxGeo(V(x - 5, 0, -126), V(x + 5, 15, -114), 0.12), wm);
    let x = -330, i = 0;
    while (x < 230) { const ww = [8, 10, 9][i % 3], hh = [10, 13, 12, 14][i % 4]; house(b, x + ww / 2, -134, 0, ww, 9, hh, i * 5 + 2, 0); x += ww + 0.6; i++; }
    for (let k = 0; k < 40; k++) prop(b, kit, ["tree_tall", "tree_thin", "tree_small"][k % 3], -320 + r() * 540, 0, -150 - r() * 60, 10 + r() * 7, r() * 6);
    const cyp = lam("cypress", () => ({ color: "#2f6a3a" }));
    for (let k = 0; k < 14; k++) { const xx = -300 + k * 38 + r() * 10, zz = -100 + r() * 10; b.add(new THREE.ConeGeometry(2.2, 14, 10), cyp, new THREE.Matrix4().makeTranslation(xx, 7, zz)); }
    for (let k = 0; k < 16; k++) { const xx = 40 + r() * 140, zz = -80 + r() * 160; if (Math.abs(zz) < 40 && xx < 90) continue; prop(b, kit, ["tree_tall", "tree_small"][k % 2], xx, 0, zz, 8 + r() * 5, r() * 6); }
    // town to the south (behind the camera, seen in wide shots)
    x = -300; i = 0;
    while (x < 200) { const ww = [8, 10, 9][i % 3], hh = [10, 12, 11, 13][i % 4]; house(b, x + ww / 2, 150, Math.PI, ww, 9, hh, i * 3 + 1, 0); x += ww + 0.6; i++; }
    b.build(G);
    // the tower + its building site
    this.tower = buildTower(true);
    G.add(this.tower.base, this.tower.crane);
    // medieval site props: blocks, barrels, a cart of stones
    const mb = new Batch(), stoneM = lam("pMarble", () => ({}));
    for (const [bx, bz, s] of [[16, 10, 1], [17.6, 10.4, 0.8], [16.8, 12, 0.9], [-12, 14, 1], [-13.4, 13.4, 0.8], [11, 16, 0.9]]) mb.add(new THREE.BoxGeometry(1.6 * s, 0.8 * s, 1 * s), stoneM, new THREE.Matrix4().makeRotationY(bx).setPosition(bx, 0.4 * s, bz));
    for (const [bx, bz] of [[19, 13], [19.8, 12.2]]) prop(mb, kit, "p_barrel", bx, 0, bz, 1.0, bx);
    prop(mb, kit, "p_crate", -15, 0, 11, 1.0, 0.4);
    mb.build(this.medieval);
    // modern: a metal fence ring (shown when Italy shuts the doors), lead weights + drill rig on the north (-x) side
    this.fence = new THREE.Group(); const fb = new Batch(), steel = lam("steel", () => ({ color: "#7c8590" })), tape = lam("tapeRW", () => ({ map: ctex("tape", 256, 32, (g) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#e2302c" : "#ffffff"; g.fillRect(k * 32, 0, 32, 32); } }) }));
    for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; fb.add(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6), steel, new THREE.Matrix4().makeTranslation(Math.cos(a) * 15, 0.65, Math.sin(a) * 15)); }
    fb.add(new THREE.CylinderGeometry(15, 15, 0.22, 72, 1, true), tape, new THREE.Matrix4().makeTranslation(0, 1.1, 0));
    fb.add(new THREE.CylinderGeometry(15, 15, 0.22, 72, 1, true), tape, new THREE.Matrix4().makeTranslation(0, 0.6, 0));
    fb.build(this.fence); this.modern.add(this.fence);
    const lead = lam("leadM", () => ({ color: "#5d6270" })), conc = lam("concM", () => ({ color: "#b8b4aa" }));
    const wb = new Batch(); wb.add(new THREE.CylinderGeometry(10.5, 10.5, 1.0, 48, 1, false, Math.PI * 0.62, Math.PI * 0.76), conc, new THREE.Matrix4().makeTranslation(0, 0.5, 0)); wb.build(this.modern);
    for (let k = 0; k < 18; k++) { const row = Math.floor(k / 6), a = Math.PI + (k % 6 - 2.5) * 0.17;
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 2.2), lead); m.position.set(Math.cos(a) * 9.6, 1.0 + 0.28 + row * 0.56, Math.sin(a) * 9.6); m.rotation.y = -a; m.castShadow = true;
      m.userData.y = m.position.y; this.weights.push(m); this.modern.add(m); }
    this.rig = new THREE.Group(); const rb = new Batch(), yel = lam("rigYellow", () => ({ color: "#f2b632" })), dark = lam("rigDark", () => ({ color: "#2e2e36" }));
    rb.add(new THREE.BoxGeometry(4, 2.2, 2.4), yel, new THREE.Matrix4().makeTranslation(0, 1.6, 0)); rb.add(new THREE.BoxGeometry(4.4, 0.5, 2.8), dark, new THREE.Matrix4().makeTranslation(0, 0.25, 0));
    rb.add(new THREE.CylinderGeometry(0.25, 0.25, 7, 10), dark, new THREE.Matrix4().makeRotationZ(1.25).setPosition(3.6, 1.0, 0));
    rb.add(new THREE.BoxGeometry(1.4, 1.2, 1.6), yel, new THREE.Matrix4().makeTranslation(-1.2, 3.2, 0));
    rb.build(this.rig); this.rig.position.set(-19, 0, 4); this.modern.add(this.rig);
    this.spoil = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ color: "#9a7a5a" })));
    this.spoil.position.set(-23, 0, 8); this.spoil.castShadow = true; this.modern.add(this.spoil);
  }

  private buildSoil() {
    const G = this.soil, b = new Batch(), [sx, , sz] = SOIL;
    b.add(quad(V(sx - 60, -32, sz), V(sx + 60, -32, sz), V(sx + 60, 0, sz), V(sx - 60, 0, sz), 1, 1), lam("soilM", () => ({ map: soilTex(), side: THREE.DoubleSide })));
    b.add(quad(V(sx - 60, 0, sz - 90), V(sx - 60, 0, sz), V(sx + 60, 0, sz), V(sx + 60, 0, sz - 90)).rotateX(0), lam("lawnS", () => ({ map: rep(lawnTex(), 6, 5), side: THREE.DoubleSide })));
    b.add(boxGeo(V(sx - 60.5, -32, sz - 90), V(sx - 60, 0, sz)), lam("soilSide", () => ({ color: "#8a6a50" })));
    b.add(boxGeo(V(sx + 60, -32, sz - 90), V(sx + 60.5, 0, sz)), lam("soilSide", () => ({})));
    b.build(G);
    this.towerS = buildTower(false);
    this.towerS.base.position.set(sx, 0, sz - 9.5); G.add(this.towerS.base);
    G.visible = false;
  }

  private buildRoom() {
    const G = this.room, b = new Batch(), [bx, , bz] = ROOM;
    b.add(quad(V(bx - 30, 0, bz + 30), V(bx + 30, 0, bz + 30), V(bx + 30, 0, bz - 3), V(bx - 30, 0, bz - 3), 12, 6), lam("roomFloor", () => ({ map: planksHD() })));
    b.add(quad(V(bx - 30, 0, bz - 3), V(bx + 30, 0, bz - 3), V(bx + 30, 12, bz - 3), V(bx - 30, 12, bz - 3), 10, 2), lam("roomWallM", () => ({ map: roomTex() })));
    b.add(boxGeo(V(bx - 30, 0, bz - 2.95), V(bx + 30, 0.35, bz - 2.8)), lam("skirting", () => ({ color: "#e8dcc4" })));
    b.add(boxGeo(V(bx + 1.6, 1.5, bz - 2.98), V(bx + 3.4, 3.3, bz - 2.9)), lam("winFrame", () => ({ color: "#e8dcc4" })));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ color: "#1a2650" })); win.position.set(bx + 2.5, 2.4, bz - 2.88); win.layers.set(NOINK); G.add(win);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.1, 1.6) })); moon.position.set(bx + 2.85, 2.75, bz - 2.87); moon.layers.set(NOINK); G.add(moon);
    // bed frame (wood) + headboard
    const woodM = lam("bedWood", () => ({ color: "#a0683c" }));
    b.add(boxGeo(V(bx - 1.0, 0, bz - 0.75), V(bx + 1.0, 0.42, bz + 0.75)), woodM);
    b.add(boxGeo(V(bx - 0.9, 0, bz - 0.85), V(bx + 0.9, 1.1, bz - 0.75)), woodM);
    // the hard table + glass B
    b.add(boxGeo(V(bx + 1.3, 0.72, bz - 0.4), V(bx + 2.1, 0.8, bz + 0.4)), woodM);
    for (const [x, z] of [[1.35, -0.35], [2.0, -0.35], [1.35, 0.3], [2.0, 0.3]]) b.add(boxGeo(V(bx + x, 0, bz + z), V(bx + x + 0.06, 0.72, bz + z + 0.06)), woodM);
    b.build(G);
    this.mattress = new THREE.Group(); this.mattress.position.set(bx, 0.42, bz); G.add(this.mattress);
    const mat = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.36, 1.45, 4, 0.14), twoTone(new THREE.MeshLambertMaterial({ map: quiltTex() })));
    mat.position.y = 0.18; mat.castShadow = true; mat.receiveShadow = true; this.mattress.add(mat);
    const pil = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.16, 0.9, 3, 0.07), twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff" }))); pil.position.set(0.3, 0.42, -0.45); pil.rotation.y = Math.PI / 2; this.mattress.add(pil);
    const glass = () => { const g = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.22, 20, 1, true), new THREE.MeshLambertMaterial({ color: "#dff4ff", transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
      shell.position.y = 0.11; g.add(shell);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.14, 20), twoTone(new THREE.MeshLambertMaterial({ color: "#5aa9e8" }))); water.position.y = 0.075; g.add(water);
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 20), new THREE.MeshLambertMaterial({ color: "#cfeeff" })); bot.position.y = 0.01; g.add(bot);
      g.scale.setScalar(1.6); return g; };
    this.glassA = glass(); this.glassA.position.set(0.0, 0.36, 0.2); this.mattress.add(this.glassA);
    this.glassB = glass(); this.glassB.position.set(bx + 1.7, 0.8, bz + 0.05); G.add(this.glassB);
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
    const az = THREE.MathUtils.degToRad(s.place === "room" ? 150 : s.place === "soil" ? 150 : 140);
    const el = THREE.MathUtils.degToRad(L.el);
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
    const s = SHOTS[id - 1], L = LIGHTS[s.light], tt = f / FPS;
    const pl = s.place, isP = pl === "piazza";
    this.piazza.visible = isP; this.soil.visible = pl === "soil"; this.room.visible = pl === "room";
    const st = towerState(id, tt);
    if (isP) {
      const old = id <= 7;
      this.medieval.visible = old; this.modern.visible = !old;
      poseTower(this.tower, st, tt, id === 2 ? Math.min(1, Math.max(0, (tt - EV.builders + 0.2) / 0.9)) : id === 6 ? ((tt * 0.9) % 1) : 0.15);
      this.fence.visible = (id === 8 && tt > EV.shuts - 0.1) || id === 9 || id === 10;
      const nW = id === 9 ? Math.floor(18 * Math.min(1, Math.max(0, (tt - EV.stack + 0.1) / 0.8))) : id >= 10 && id <= 10 ? 18 : 0;
      this.weights.forEach((m, k) => { m.visible = k < nW; const d = id === 9 ? Math.max(0, 1 - ((tt - EV.stack - k * 0.044) / 0.25)) : 0; m.position.y = m.userData.y + 3 * d * d; });
      const drill = id === 9 && tt > EV.dig - 0.6;
      this.rig.visible = drill || id === 10; this.spoil.visible = this.rig.visible;
      this.spoil.scale.setScalar(id === 10 ? 1 : drill ? 0.2 + 0.8 * Math.min(1, Math.max(0, (tt - EV.dig) / 1.5)) : 0.2);
      this.rig.position.y = drill ? 0.03 * Math.sin(tt * 60) : 0;
    }
    if (pl === "soil") poseTower(this.towerS, st, tt, 0);
    if (pl === "room") {
      const shake = tt > EV.shaken - 0.15 && tt < EV.clay2 ? Math.min(1, (tt - EV.shaken + 0.15) / 0.3) : 0;
      this.mattress.position.y = 0.42 + 0.025 * shake * Math.sin(tt * 9);
      this.mattress.rotation.x = 0.012 * shake * Math.sin(tt * 9 + 1);
      this.glassA.rotation.z = 0.16 * shake * Math.sin(tt * 4.2); this.glassA.rotation.x = 0.06 * shake * Math.sin(tt * 3.1);
      const rat = shake;
      this.glassB.position.x = ROOM[0] + 1.7 + 0.012 * rat * Math.sin(tt * 97); this.glassB.rotation.z = 0.05 * rat * Math.sin(tt * 71); this.glassB.position.y = 0.8 + 0.006 * rat * Math.abs(Math.sin(tt * 53));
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
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog ----
    const su = this.skyMat.uniforms;
    const sky = s.light === "night" ? LOOK.night.sky : s.light === "golden" ? { c: ["#ffd9a8", "#f7b98a", "#d99a9a", "#8a86c4", "#4f5fa8"], e: [0, 4, 12, 26, 55] }
      : { c: ["#c3d6ee", "#a4c4ec", "#6d9fe0", "#4a86d6", "#2f6cc6"], e: [0, 3, 10, 22, 50] };
    sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    if (s.light === "night") { untone("#24366a", this.fog.color); this.fog.near = 60; this.fog.far = 400; }
    else if (s.light === "golden") { untone("#f2c7a0", this.fog.color); this.fog.near = 150; this.fog.far = 1600; }
    else { untone("#c3d6ee", this.fog.color); this.fog.near = 160; this.fog.far = 1800; }
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.visible = isP; m.lookAt(cam.position.x, m.position.y, cam.position.z); }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, f, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const count: Record<string, number> = { body: 0, yak: 0, lit: 0 };
    const used: Actor[] = [];
    for (const p of stg.places) {
      const kind = p.geo ?? "body", sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 4))) continue;
      const a = this.actor(kind, count[kind]++);
      const [w, h, k] = p.size;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      if (kind === "lit") {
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
    for (const p of stg.fx) {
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
    void THUMB; void grassHD;
    return focus;
  }
}
