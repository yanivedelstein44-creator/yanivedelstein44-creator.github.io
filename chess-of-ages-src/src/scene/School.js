/**
 * בית הספר לשחמט. שלוש צורות, כולן מאותם חלקים:
 *  'school'    — הבניין שעל האי עצמו: ספרייה שהגג שלה ספר פתוח, ומגדל בצורת צריח עם פעמון ושעון (monument, 2 ציורים)
 *  'schoolMap' — הבניין + הרחבה עם הלוח הגדול, למפה
 *  Classroom   — הכיתה שבה לומדים: לוח גיר, חלונות אל הים, מדף ספרים, שטיח ופרש מוזהב (3 ציורים, בלי צל דינמי)
 * הכול צבעי קודקודים עם צל אפוי; טקסטורה אחת בלבד (לוח הגיר).
 */
import * as THREE from 'three';
import { Builder, addMonument, MONUMENT_SOLID, MONUMENT_GLOW } from './Monuments.js';
import { matte } from './Surfaces.js';

const TAU = Math.PI * 2;
const COL = { stone: 0xd8b684, stone2: 0xc9a674, trim: 0xf0dfba, base: 0xa8947a, wood: 0x6b4326, dark: 0x3d2718, brass: 0xd9a53e, glow: 0xffd68a, leather: 0x8a2c24, page: 0xeedcb0, ink: 0xb39a6a, ivory: 0xf0e4c8, brown: 0x4e2818, ivy: [0x4b7a34, 0x5f9140, 0x3b6430], leaf: [0x4d8236, 0x5f9440, 0x3f6e2e], navy: 0x234f9a };
const h1 = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const extrude = (shape, depth, seg = 10) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: seg });

/** צובע מחדש את החלק האחרון: fn(x, y, z של מרכז המשולש) → צבע, או null כדי להשאיר */
function tint(b, fn, list = b.solid) {
  const g = list[list.length - 1], p = g.attributes.position, c = g.attributes.color, k = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const hex = fn((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, i / 3);
    if (hex === null || hex === undefined) continue;
    k.set(hex); for (let j = 0; j < 3; j++) c.setXYZ(i + j, k.r, k.g, k.b);
  }
}
const dim = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

/** צללית של רץ: צורת החלונות */
function bishopShape(w, h) {
  const s = new THREE.Shape(); s.moveTo(-w * 0.42, 0); s.lineTo(w * 0.42, 0); s.bezierCurveTo(w * 0.34, h * 0.2, w * 0.3, h * 0.34, w * 0.4, h * 0.44); s.bezierCurveTo(w * 0.66, h * 0.62, w * 0.36, h * 0.84, 0, h);
  s.bezierCurveTo(-w * 0.36, h * 0.84, -w * 0.66, h * 0.62, -w * 0.4, h * 0.44); s.bezierCurveTo(-w * 0.3, h * 0.34, -w * 0.34, h * 0.2, -w * 0.42, 0); return s;
}
function windowAt(b, x, y, z, w, h, ry = 0, seg = 8) {
  const at = (o, dy = 0) => [x + Math.sin(ry) * o, y + dy, z + Math.cos(ry) * o], r = [0, ry, 0];
  b.add(extrude(bishopShape(w * 1.32, h * 1.22), 0.08, seg), COL.trim, at(0, -h * 0.05), r);
  b.add(extrude(bishopShape(w, h), 0.1, seg), COL.glow, at(0.01), r, undefined, true);
  b.box(0.035, h * 0.92, 0.04, COL.dark, at(0.12, h * 0.46), r).box(w * 0.8, 0.035, 0.04, COL.dark, at(0.12, h * 0.4), r);
}
/** פרש פשוט: בסיס מחורט וראש סוס חתוך */
export function knight(b, p, k, c, ry = 0, acc = COL.brass) {
  const s = new THREE.Shape(); s.moveTo(-0.24, 0); s.lineTo(0.2, 0); s.bezierCurveTo(0.26, 0.2, 0.06, 0.34, 0.1, 0.48); s.lineTo(0.34, 0.4); s.lineTo(0.42, 0.52); s.lineTo(0.16, 0.86); s.lineTo(0.1, 1.0); s.lineTo(0.02, 0.88); s.bezierCurveTo(-0.3, 0.8, -0.36, 0.4, -0.24, 0);
  b.add(lathe([[0, 0], [0.36, 0], [0.36, 0.1], [0.25, 0.2], [0.27, 0.27], [0, 0.27]], 14), c, p, undefined, [k, k, k]);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 6 }).translate(0, 0.27, -0.08);
  b.add(g, c, p, [0, ry, 0], [k, k, k]); b.tor(0.27 * k, 0.03 * k, acc, [p[0], p[1] + 0.27 * k, p[2]], [Math.PI / 2, 0, 0], TAU, false, 16);
}
export function turned(b, p, k, c, top) {
  b.add(lathe([[0, 0], [0.34, 0], [0.34, 0.1], [0.2, 0.22], [0.14, 0.55], [0.22, 0.62], ...top], 14), c, p, undefined, [k, k, k]);
}

/** הבניין. fine — הגרסה שעל האי (שעון, קיסוס, שורות אבן ושורות טקסט בדפים); בלי — למפה */
function building(b, fine) {
  const y0 = 0.38, z0 = 0;
  // מפלס האבן שעליו הבניין עומד, ומדרגות
  b.add(lathe([[0, 0], [1, 0], [0.985, 1], [0, 1]], 36), COL.trim, [0, 0, z0], undefined, [3.75, y0, 2.25]);
  b.box(1.5, 0.2, 0.5, COL.trim, [0.75, 0.1, 2.3]);
  // אגף הספרייה: שורות אבן אמיתיות
  b.box(4.7, 0.26, 2.25, COL.base, [0.75, y0 + 0.12, z0]);
  if (fine) for (let r = 0; r < 7; r++) for (const [w, d, n, side] of [[4.45, 2.0, 7, 0], [2.0, 4.45, 3, 1]]) {
    const L = w / n, o = r % 2 ? 0.5 : 0;
    for (const s of [-1, 1]) for (let i = 0; i < n + (o ? 1 : 0); i++) {
      const a = Math.max(-w / 2, -w / 2 + (i - o) * L), e = Math.min(w / 2, -w / 2 + (i + 1 - o) * L), c = dim(h1(i + r * 9, s) > 0.5 ? COL.stone : COL.stone2, 0.9 + h1(i * 3 + r, s + 4) * 0.2), m = (a + e) / 2;
      b.box(side ? 0.1 : e - a - 0.02, 0.255, side ? e - a - 0.02 : 0.1, c, side ? [0.75 + s * 2.2, y0 + 0.36 + r * 0.265, z0 + m] : [0.75 + m, y0 + 0.36 + r * 0.265, z0 + s * 0.96]);
    }
  }
  b.box(4.42, 1.95, 1.94, fine ? 0xa3865a : COL.stone, [0.75, y0 + 1.1, z0]);
  b.box(4.65, 0.13, 2.2, COL.trim, [0.75, y0 + 2.1, z0]);
  for (const x of [-1.32, 2.82]) for (const z of [-1, 1]) b.box(0.3, 1.95, 0.3, COL.trim, [x, y0 + 1.1, z0 + z * 0.94]);
  // גג: ספר פתוח
  const W = 2.62, D = 2.75, prof = (t) => 0.72 * Math.sin(Math.PI * Math.pow(t, 0.7)) * (1 - t * 0.3) + 0.3 * t, LAY = fine ? 5 : 3, SEG = fine ? 22 : 12, ROW = fine ? 34 : 1;
  for (const sd of [-1, 1]) {
    for (let L = 0; L < LAY; L++) {
      const g = new THREE.PlaneGeometry(1, D, SEG, L ? 1 : ROW).rotateX(-Math.PI / 2), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const t = P.getX(i) + 0.5, q = sd > 0 ? t : 1 - t; P.setX(i, sd * q * (W - L * 0.03)); P.setY(i, prof(q) - L * (fine ? 0.055 : 0.09)); }
      g.computeVertexNormals(); b.add(g, L % 2 ? 0xc9ab74 : COL.page, [0.75, y0 + 2.46, z0]);
      if (!L && fine) tint(b, (x, y, z) => { const r = Math.floor((z - z0 + D / 2) / D * ROW), u = Math.abs(x - 0.75) / W; return r > 2 && r < ROW - 3 && r % 2 && u > 0.12 && u < 0.72 + h1(r, sd) * 0.18 ? COL.ink : null; });
      // שולי הדפים מלפנים ומאחור
      if (L === LAY - 1) for (const z of [-1, 1]) for (let i = 0; i < SEG; i++) { const q = (i + 0.5) / SEG; b.box(W / SEG + 0.02, 0.07, 0.03, COL.ink, [0.75 + sd * q * W, y0 + 2.46 + prof(q) - L * (fine ? 0.055 : 0.09) + 0.03, z0 + z * (D / 2 - 0.01)], [0, 0, sd * Math.atan((prof(q + 0.02) - prof(q)) / (0.02 * W))]); }
    }
    b.box(W + 0.14, 0.1, D + 0.2, COL.leather, [0.75 + sd * (W + 0.14) / 2, y0 + 2.29, z0], [0, 0, sd * 0.075]);
    for (const q of [-1, 1]) b.box(0.36, 0.13, 0.36, COL.brass, [0.75 + sd * (W - 0.06), y0 + 2.48, z0 + q * (D / 2 - 0.08)], [0, 0, sd * 0.075]);
  }
  b.cyl(0.13, 0.13, D + 0.22, COL.leather, [0.75, y0 + 2.27, z0], 12, [Math.PI / 2, 0, 0]);
  // סימנייה
  b.box(0.2, 0.7, 0.03, 0xb8322c, [0.98, y0 + 2.1, z0 + D / 2 + 0.05], [0.1, 0, 0]);
  // חלונות ודלת
  for (const x of [-0.72, 0.0, 1.52, 2.24]) windowAt(b, x, y0 + 0.62, z0 + 1.0, 0.42, 1.0, 0, fine ? 10 : 5);
  const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); return s; };
  b.add(extrude(arch(0.86, 1.5), 0.14), COL.trim, [0.76, y0 + 0.02, z0 + 1.0]); b.add(extrude(arch(0.6, 1.28), 0.17), COL.wood, [0.76, y0 + 0.02, z0 + 1.0]);
  b.box(0.03, 1.1, 0.03, COL.dark, [0.76, y0 + 0.6, z0 + 1.18]); for (const x of [0.68, 0.84]) b.sph(0.035, COL.brass, [x, y0 + 0.62, z0 + 1.19], undefined, 6);
  // מגדל הפעמון: צריח
  const tx = -2.35, tz = 0.1;
  b.add(lathe([[0, 0], [1.22, 0], [1.22, 0.25], [1.08, 0.34], [1.08, 0.5], [0.92, 0.66], [0.86, 1.6], [0.8, 2.4], [0.78, 3.25], [0.88, 3.4], [1.04, 3.5], [1.04, 3.62], [1.12, 3.72], [1.12, 4.1], [0, 4.1]], 24), COL.stone, [tx, y0, tz]);
  if (fine) for (let r = 0; r < 10; r++) for (let i = 0; i < 12; i++) { const y = 0.74 + r * 0.26, R = 0.915 - (y - 0.66) * 0.052, a = (i + (r % 2) * 0.5) / 12 * TAU; if (h1(i + r * 13) < 0.45) continue; b.box(R * 0.5, 0.235, 0.05, dim(h1(i, r) > 0.5 ? COL.stone : COL.stone2, 0.88 + h1(r * 7 + i) * 0.22), [tx + Math.sin(a) * R, y0 + y + 0.1, tz + Math.cos(a) * R], [0, a, 0]); }
  for (const [y, R] of [[0.3, 1.17], [0.58, 1.02], [3.36, 0.9], [3.7, 1.12]]) b.tor(R, 0.055, COL.trim, [tx, y0 + y, tz], [Math.PI / 2, 0, 0], TAU, false, 28);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.2; b.box(0.6, 0.46, 0.3, COL.stone, [tx + Math.sin(a) * 0.96, y0 + 4.32, tz + Math.cos(a) * 0.96], [0, a, 0]); }
  b.add(lathe([[0, 0.62], [0.12, 0.6], [0.2, 0.3], [0.32, 0.03], [0.28, 0]], 14), COL.brass, [tx, y0 + 4.45, tz]);
  for (const x of [-0.42, 0.42]) b.cyl(0.05, 0.06, 1.15, COL.dark, [tx + x, y0 + 4.65, tz], 6);
  b.box(1.1, 0.1, 0.12, COL.dark, [tx, y0 + 5.2, tz]).cyl(0.025, 0.025, 0.8, COL.brass, [tx, y0 + 5.6, tz], 6).box(0.62, 0.36, 0.03, 0xb8322c, [tx + 0.33, y0 + 5.8, tz]);
  const ta = 0.18, cx = (o) => tx + Math.sin(ta) * o, cz = (o) => tz + Math.cos(ta) * o; windowAt(b, cx(0.84), y0 + 0.95, cz(0.84), 0.42, 1.0, ta, fine ? 10 : 5);
  b.cyl(0.42, 0.42, 0.1, COL.brass, [cx(0.8), y0 + 2.75, cz(0.8)], 24, [Math.PI / 2, 0, -ta]); b.cyl(0.35, 0.35, 0.12, 0xfbf2dc, [cx(0.8), y0 + 2.75, cz(0.8)], 24, [Math.PI / 2, 0, -ta]);
  for (const [dx, dy, L, rz] of [[0, 0.1, 0.24, 0], [0.09, -0.04, 0.2, -1.95]]) b.box(0.04, L, 0.02, COL.dark, [cx(0.875) + dx, y0 + 2.75 + dy, cz(0.875)], [0, ta, rz]);
  if (fine) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.box(0.022, 0.05, 0.02, COL.dark, [cx(0.87) + Math.sin(a) * 0.29, y0 + 2.75 + Math.cos(a) * 0.29, cz(0.87)], [0, ta, -a]); }
  // קיסוס
  const leaf = new THREE.OctahedronGeometry(fine ? 0.085 : 0.13, 0);
  for (let i = 0; i < (fine ? 90 : 14); i++) { const h = Math.pow(h1(i, 1), 1.4) * 2.4, a = 1.05 + (h1(i, 2) - 0.5) * (1.1 - h * 0.3), R = 0.95 - h * 0.05; b.add(leaf, COL.ivy[i % 3], [tx + Math.sin(a) * R, y0 + 0.5 + h, tz + Math.cos(a) * R], [h1(i, 3) * 3, h1(i, 4) * 3, 0], [1, 1, 0.6]); }
  for (let i = 0; i < (fine ? 70 : 10); i++) { const h = Math.pow(h1(i, 5), 1.2) * 1.8; b.add(leaf, COL.ivy[i % 3], [2.95 - h1(i, 6) * (0.5 - h * 0.12), y0 + 0.2 + h, z0 + 1.12], [h1(i, 7) * 3, 0, 0], [1, 1, 0.6]); }
}

const lamp = (b, x, z) => b.add(lathe([[0.12, 0], [0.05, 0.14], [0.035, 1.05], [0.07, 1.1], [0, 1.1]], 8), 0x2a3344, [x, 0, z]).cyl(0.11, 0.08, 0.22, 0xffe2a0, [x, 1.2, z], 6, undefined, true).cone(0.16, 0.15, 0x2a3344, [x, 1.38, z], 6);
function tree(b, x, z, k) {
  b.cyl(0.07 * k, 0.13 * k, 0.9 * k, COL.dark, [x, 0.45 * k, z], 7);
  [[0, 1.25, 0, 0.56], [0.4, 1.0, 0.12, 0.4], [-0.38, 1.05, -0.1, 0.43], [0.05, 1.62, 0.02, 0.4], [0.05, 1.05, 0.38, 0.38]].forEach(([a, y, c, R], i) => b.add(new THREE.IcosahedronGeometry(R * k, 1), COL.leaf[i % 3], [x + a * k, y * k, z + c * k], [a * 3, y, c * 3], [1, 0.86, 1]));
}

addMonument('school', (b) => {
  building(b, b.fine);
  for (const x of [-0.75, 2.27]) { b.cyl(0.36, 0.4, 0.34, COL.base, [x, 0.17, 2.75], 14); knight(b, [x, 0.34, 2.75], 0.95, COL.brass, x < 0 ? 0.25 : Math.PI - 0.25, 0xa87420); }
  for (const x of [-3.9, 3.95]) lamp(b, x, 2.4);
  tree(b, 4.6, -0.5, 1.4); tree(b, -4.5, -0.4, 1.25);
});
addMonument('schoolMap', (b) => {
  building(b, false); for (const g of [...b.solid, ...b.glow]) g.translate(0, 0, -2.3);
  // רחבה, לוח גדול ומט בשורה האחרונה
  b.add(lathe([[0, 0], [1, 0], [0.98, 1], [0, 1]], 26), 0xdcc79a, [0.35, 0, 1.6], undefined, [3.5, 0.12, 3.1]);
  const B = 4.25, bx = 0.45, bz = 1.95, q = B / 8; b.box(B + 0.42, 0.16, B + 0.42, COL.wood, [bx, 0.17, bz]);
  b.add(new THREE.PlaneGeometry(B, B, 8, 8).rotateX(-Math.PI / 2), COL.ivory, [bx, 0.262, bz]); tint(b, (x, y, z) => ((Math.floor((x - bx + B / 2) / q) + Math.floor((z - bz + B / 2) / q)) % 2 ? 0x7a4a2c : 0xf0ddb6));
  const sq = (f, r) => [bx - B / 2 + (f + 0.5) * q, 0.265, bz + B / 2 - (r + 0.5) * q], king = [[0.24, 0.85], [0.18, 1.05], [0.05, 1.08], [0.05, 1.32], [0, 1.32]], pawn = [[0.19, 0.72], [0.19, 0.86], [0.1, 0.95], [0, 0.97]], rook = [[0.27, 0.75], [0.27, 0.98], [0.16, 0.98], [0, 0.9]];
  turned(b, sq(6, 7), 0.95, COL.brown, king); for (const f of [5, 6, 7]) turned(b, sq(f, 6), 0.8, COL.brown, pawn); turned(b, sq(3, 0), 1.0, COL.ivory, rook); turned(b, sq(6, 0), 1.0, COL.ivory, king); knight(b, sq(1, 3), 0.95, COL.ivory, 0.3);
  for (const x of [-1.6, 3.4]) { b.cyl(0.3, 0.34, 0.3, COL.base, [x, 0.2, -0.75], 10); knight(b, [x, 0.34, -0.75], 0.8, COL.brass, x < 0 ? 0.3 : Math.PI - 0.3); }
  for (const [x, z] of [[-2.6, 3.4], [3.6, 3.5], [-3.5, 0.1]]) lamp(b, x, z);
  tree(b, 4.1, -2.9, 1.3); tree(b, -4.2, -2.4, 1.1); tree(b, -4.0, 1.1, 0.95); tree(b, 4.5, 0.6, 1.0);
});

// ---------- כובע הבוגרים שמרחף מעל האי במפה ----------
export function capGeometry() {
  const b = new Builder(false);
  b.cyl(0.44, 0.5, 0.42, 0x1d3b78, [0, -0.25, 0], 20).tor(0.5, 0.045, COL.brass, [0, -0.44, 0], [Math.PI / 2, 0, 0], TAU, false, 28).box(1.55, 0.1, 1.55, COL.navy, [0, 0, 0]).sph(0.09, COL.brass, [0, 0.07, 0], undefined, 8);
  b.box(0.8, 0.04, 0.06, COL.brass, [0.37, 0.07, 0.15], [0, -0.38, 0]).cyl(0.025, 0.025, 0.42, COL.brass, [0.73, -0.13, 0.3], 6).cyl(0.05, 0.12, 0.26, COL.brass, [0.73, -0.42, 0.3], 8);
  return b.build().solid;
}

// ---------- הכיתה ----------
const R = { w: 13.2, back: -13.6, front: 17, h: 11 };
function roomGeometry() {
  const b = new Builder(true), BOOK = [0x9a1f3a, 0x234f9a, 0x2f7a55, 0xd9a83f, 0x6d4bc4], wood = 0xb07a48;
  // קרשים
  const n = 16, pw = (R.w * 2) / n;
  for (let i = 0; i < n; i++) { let z = R.back, k = 0; const off = h1(i, 9) * 5; while (z < R.front) { const L = Math.min(R.front - z, (k ? 6.4 : 2 + off)); b.box(pw - 0.05, 0.1, L - 0.05, dim(wood, 0.82 + h1(i, k + 20) * 0.28), [-R.w + (i + 0.5) * pw, 0.03, z + L / 2]); z += L; k++; } }
  b.box(R.w * 2, 0.06, R.front - R.back, 0x5a3a20, [0, 0.0, (R.front + R.back) / 2]);
  // שטיח
  b.box(14.6, 0.04, 14.6, 0x234f9a, [0, 0.1, 0]).box(13.9, 0.045, 13.9, 0xe9d6ac, [0, 0.105, 0]).box(13.3, 0.05, 13.3, 0x2a5aa8, [0, 0.11, 0]);
  // קיר אחורי וקיר ימני
  const wall = 0xecd9b4; b.box(R.w * 2 + 1.2, R.h, 0.6, wall, [0, R.h / 2, R.back - 0.3]); b.box(0.6, R.h, 20, wall, [R.w + 0.3, R.h / 2, R.back + 10]);
  // קיר שמאלי עם שלושה חלונות קשת אל הים
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(20, 0); s.lineTo(20, R.h); s.lineTo(0, R.h); s.lineTo(0, 0);
  const winX = [3.6, 9.4, 15.2]; for (const x of winX) { const p = new THREE.Path(), w = 3.4; p.moveTo(x - w / 2, 2.4); p.lineTo(x - w / 2, 7.2); p.absarc(x, 7.2, w / 2, Math.PI, 0, true); p.lineTo(x + w / 2, 2.4); p.lineTo(x - w / 2, 2.4); s.holes.push(p); }
  b.add(extrude(s, 0.7, 14), wall, [-R.w - 0.7, 0, R.back + 20], [0, Math.PI / 2, 0]);
  for (const x of winX) { const z = R.back + 20 - x; b.box(1.1, 0.24, 3.9, COL.trim, [-R.w - 0.2, 2.34, z]).box(0.16, 6.4, 0.16, COL.dark, [-R.w - 0.35, 5.5, z]).box(0.16, 0.16, 3.4, COL.dark, [-R.w - 0.35, 5.4, z]); }
  // חיפוי עץ וקורות
  b.box(R.w * 2, 2.1, 0.2, COL.wood, [0, 1.1, R.back + 0.1]).box(R.w * 2, 0.2, 0.36, COL.brass, [0, 2.2, R.back + 0.18]).box(0.2, 2.1, 20, COL.wood, [R.w - 0.1, 1.1, R.back + 10]).box(0.36, 0.2, 20, COL.brass, [R.w - 0.18, 2.2, R.back + 10]);
  for (let i = 0; i < 9; i++) b.box(0.16, 1.7, 0.1, COL.dark, [-R.w + 1.4 + i * 2.95, 1.1, R.back + 0.24]);
  b.box(R.w * 2 + 1.2, 0.8, 0.9, COL.wood, [0, R.h - 0.1, R.back + 0.1]);
  // מסגרת לוח הגיר ומדף הגירים
  b.box(15.0, 6.6, 0.3, COL.wood, [0, 6.35, R.back + 0.18]).box(14.4, 0.2, 0.6, COL.wood, [0, 3.0, R.back + 0.5]);
  [[2.2, COL.ivory], [3.1, 0xffd97a], [-3.4, COL.ivory]].forEach(([x, c]) => b.box(0.6, 0.12, 0.14, c, [x, 3.16, R.back + 0.56]));
  // מדף ספרים, גביע ותעודות
  b.box(1.4, 8.6, 9.2, COL.dark, [R.w - 0.75, 4.3, -7.4]);
  for (let k = 0; k < 4; k++) {
    b.box(1.6, 0.18, 9.0, COL.wood, [R.w - 0.9, 0.8 + k * 2.05, -7.4]);
    for (let z = -11.7, i = 0; z < -3.2; i++) { if (k === 3 && z > -9.2 && z < -5.8) { z = -5.8; continue; } const w = 0.24 + h1(i, k) * 0.26, h = 1.15 + h1(i, k + 7) * 0.5; b.box(0.9, h, w, BOOK[Math.floor(h1(i, k + 3) * 5)], [R.w - 1.3, 0.9 + k * 2.05 + h / 2, z + w / 2], [h1(i, k + 11) > 0.92 ? 0.14 : 0, 0, 0]); z += w + 0.03; }
  }
  b.add(lathe([[0, 0], [0.16, 0], [0.13, 0.06], [0.03, 0.12], [0.03, 0.24], [0.16, 0.34], [0.2, 0.56], [0.17, 0.56], [0.13, 0.36], [0, 0.32]], 16), COL.brass, [R.w - 1.3, 7.05, -7.5], undefined, [2.7, 2.7, 2.7]);
  // הפרש המוזהב בפינה
  b.cyl(1.35, 1.5, 0.5, COL.base, [-10.4, 0.3, -10.8], 20); knight(b, [-10.4, 0.55, -10.8], 4.4, COL.brass, -0.5, 0xa87420);
  // שולחנות התלמידים: ספסל, ספר ונר
  for (const [x, z, r] of [[-10.2, 1.2, 0.12], [-10.2, 6.4, -0.08], [10.2, 1.2, -0.12], [10.2, 6.4, 0.08]]) {
    b.box(2.6, 0.2, 3.4, COL.wood, [x, 1.6, z], [0, r, 0]); for (const a of [-1, 1]) for (const c of [-1, 1]) b.box(0.2, 1.5, 0.2, COL.dark, [x + a * 1.05, 0.85, z + c * 1.4]);
    b.box(1.1, 0.12, 0.8, BOOK[(z > 3 ? 1 : 0) + (x > 0 ? 2 : 0)], [x + 0.2, 1.78, z - 0.6], [0, r + 0.4, 0]).box(1.0, 0.06, 1.3, COL.page, [x - 0.2, 1.75, z + 0.7], [0, r - 0.2, 0]);
  }
  for (const x of [-8.6, 8.6]) b.cyl(0.05, 0.05, 0.7, COL.dark, [x, 7.0, R.back + 0.5], 6, [0.9, 0, 0]).sph(0.34, COL.glow, [x, 7.35, R.back + 0.85], undefined, 12, true).cone(0.55, 0.45, COL.navy, [x, 7.75, R.back + 0.85], 12);
  return b.build();
}

export class Classroom {
  constructor(sm) { this.sm = sm; this.group = new THREE.Group(); this.group.visible = false; sm.world.add(this.group); }
  build() {
    if (this.built) return; this.built = true;
    const { solid, glow } = roomGeometry(), m = new THREE.Mesh(solid, MONUMENT_SOLID); m.receiveShadow = true;
    this.canvas = document.createElement('canvas'); this.canvas.width = 1024; this.canvas.height = 440;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 6.1), matte({ map: this.tex })); board.position.set(0, 6.4, R.back + 0.36);
    this.group.add(m, new THREE.Mesh(glow, MONUMENT_GLOW), board);
  }
  show(on) { if (on) this.build(); this.group.visible = on; }
  /** כותב על לוח הגיר: שם השיעור, ומשמאלו לוח קטן עם התנועה של הכלי */
  write(title, sub, marks = [], from = null, rtl = true) {
    if (!this.canvas) return;
    const x = this.canvas.getContext('2d'), W = 1024, H = 440;
    x.fillStyle = '#1f4a3c'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${h1(i, 1) * 0.02})`; x.beginPath(); x.ellipse(h1(i, 2) * W, h1(i, 3) * H, 150, 26, h1(i, 4), 0, 7); x.fill(); }
    const c = 42, ox = 56, oy = 52, F = 'abcdefgh'; x.lineWidth = 2;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const s = F[i] + (8 - j), hot = marks.includes(s); x.fillStyle = hot ? 'rgba(255,217,122,0.6)' : (i + j) % 2 ? 'rgba(246,243,228,0.18)' : 'rgba(0,0,0,0)'; x.fillRect(ox + i * c, oy + j * c, c, c); x.strokeStyle = 'rgba(246,243,228,0.55)'; x.strokeRect(ox + i * c, oy + j * c, c, c); if (s === from) { x.fillStyle = '#f6f3e4'; x.beginPath(); x.arc(ox + (i + 0.5) * c, oy + (j + 0.5) * c, 14, 0, 7); x.fill(); } }
    x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; const mid = 715, fit = (txt, size, w) => { do { x.font = `700 ${size}px Rubik, Arial, sans-serif`; size -= 2; } while (x.measureText(txt).width > w && size > 18); x.fillText(txt, mid, x._y); };
    x.fillStyle = '#f6f3e4'; x._y = 200; fit(title, 84, 540); x.fillStyle = '#ffd97a'; x._y = 290; fit(sub, 48, 540);
    this.tex.needsUpdate = true;
  }
}

// ---------- מה שמונח על הלוח בשיעור: יהלומים ומשבצות מסומנות (2 ציורים) ----------
export class LessonMarks {
  constructor(sm, toXZ, top) {
    this.toXZ = toXZ; this.top = top; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.list = [];
    this.gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.27), new THREE.MeshStandardMaterial({ color: 0x58c8ff, emissive: 0x1a86d8, emissiveIntensity: 0.55, roughness: 0.25, flatShading: true }), 10);
    this.gems.castShadow = true; this.gems.frustumCulled = false;
    this.squares = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc93a, transparent: true, opacity: 0.55, depthWrite: false }), 30);
    this.squares.frustumCulled = false; this.squares.renderOrder = 2; this.gems.count = this.squares.count = 0; sm.world.add(this.gems, this.squares);
    sm.onUpdate((dt, t) => this.update(t));
  }
  mark(list = []) { list.forEach((s, i) => { const [x, z] = this.toXZ(s); this.squares.setMatrixAt(i, this.m.makeTranslation(x, this.top + 0.016, z)); }); this.squares.count = list.length; this.squares.instanceMatrix.needsUpdate = true; }
  setGems(list = []) { this.list = [...list]; this.gems.count = list.length; }
  take(sq) { this.setGems(this.list.filter((s) => s !== sq)); }
  update(t) {
    if (!this.gems.count) return; const p = new THREE.Vector3(), s = new THREE.Vector3(1, 1.3, 1);
    this.list.forEach((sq, i) => { const [x, z] = this.toXZ(sq); this.gems.setMatrixAt(i, this.m.compose(p.set(x, this.top + 0.5 + Math.sin(t * 2.2 + i) * 0.05, z), this.q.setFromEuler(this.e.set(0, t * 1.4 + i, 0)), s)); });
    this.gems.instanceMatrix.needsUpdate = true;
  }
}
