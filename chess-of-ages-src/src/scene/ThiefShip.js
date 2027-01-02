/**
 * הספינה של גנבי הזמן: גוף עץ כחול-לילה עם פסי פליז, מפרשי כנף, ושעון חול ענק באמצע.
 * thiefShip: הספינה הקטנה (במפה, ובצל שעובר מעל האי). Deck: הסיפון עצמו, שעליו משחקים מול המנהיג.
 * הכול ממוזג: הספינה 2 ציורים, הסיפון 3 ושעון החול 7.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { addMonument, makeMonument, MONUMENT_SOLID, MONUMENT_GLOW, Builder } from './Monuments.js';
import { matte } from './Surfaces.js';
import { cloudTexture } from './kit.js';

const W = { hull: 0x1f3a5c, hull2: 0x274a70, keel: 0x14263e, brass: 0xe0aa4a, wood: 0xa87848, wood2: 0x976a3e, wood3: 0xb5854f, dark: 0x5a3b24, sail: 0x2f8f9a, sail2: 0x53b8b4, cream: 0xf3ead2, sand: 0xffc852, glass: 0xbfeaf5 };
const V2 = (x, y) => new THREE.Vector2(x, y);

/** גוף ספינה: z מהירכתיים (‎-1) לחרטום (1). beam(z) רוחב, keel(z) תחתית, rise(z) כמה הדופן עולה */
function hullGeometry(L, B, H, beam, keel, rise, nz = 26, ny = 6) {
  const pos = [], idx = [];
  for (const side of [-1, 1]) { const base = pos.length / 3;
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= ny; j++) { const z = -1 + (i / nz) * 2, t = j / ny, k = Math.sin((t * Math.PI) / 2) ** 0.62; pos.push(side * B * beam(z) * k, THREE.MathUtils.lerp(-H * keel(z), rise(z), t), z * L); }
    for (let i = 0; i < nz; i++) for (let j = 0; j < ny; j++) { const a = base + i * (ny + 1) + j, b = a + ny + 1; idx.push(...(side > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** משטח אופקי בצורת הסיפון */
function plate(f, B, L, n = 20) {
  const s = new THREE.Shape(), P = (i, k) => { const z = -1 + (i / n) * 1.97; return [k * B * f(z), z * L]; }; for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo'](...P(i, 1)); for (let i = n; i >= 0; i--) s.lineTo(...P(i, -1));
  return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }).rotateX(Math.PI / 2);
}
/** מפרש כנף: מניפה נפוחה בין שוט קדמי לשוט אחורי. seg: 0 או 1 — רצועות לסירוגין, כדי לצבוע בשני גוונים */
function sailGeometry(w, h, belly, seg, N = 6, M = 9) {
  const P = (u, v) => { const a = -0.1 + v * 1.25, r = (0.72 + 0.28 * Math.sin(v * Math.PI * 0.5)) * (1 - 0.07 * Math.abs(Math.sin(v * N * Math.PI))) ; return [Math.cos(a) * w * r * u, Math.sin(a) * h * r * u * 1.1, Math.sin(u * Math.PI * 0.9) * Math.sin((0.15 + v * 0.8) * Math.PI) * belly]; }, pos = [];
  for (let k = seg; k < N; k += 2) for (let i = 0; i < M; i++) for (let q = 0; q < 2; q++) { const u0 = 0.06 + (i / M) * 0.94, u1 = 0.06 + ((i + 1) / M) * 0.94, v0 = (k + q / 2) / N, v1 = (k + (q + 1) / 2) / N, a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1); pos.push(...a, ...b, ...c, ...a, ...c, ...d, ...c, ...b, ...a, ...d, ...c, ...a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
/** שתי הרצועות והמוטות שלהן. s: צד (1 ימין, ‎-1 שמאל) */
function wing(b, s, w, h, belly, yaw, at, lift, k) {
  const ry = s > 0 ? yaw : Math.PI - yaw, rot = [0, 0, s * lift]; b.add(sailGeometry(w, h, belly, 0).rotateY(ry), W.sail, at, rot).add(sailGeometry(w, h, belly, 1).rotateY(ry), W.sail2, at, rot);
  for (const a of [-0.1, 0.525, 1.15]) { const r = a > 0.6 ? 1.02 : a > 0 ? 0.95 : 0.76, pts = [0, 0.25, 0.5, 0.75, 1].map((u) => new THREE.Vector3(Math.cos(a) * w * r * u, Math.sin(a) * h * r * u * 1.1, Math.sin(u * Math.PI * 0.9) * Math.sin((0.15 + ((a + 0.1) / 1.25) * 0.8) * Math.PI) * belly)); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, k, 5).rotateY(ry), W.brass, at, rot); }
}
const BULB = [[0.055, 0], [0.09, 0.06], [0.3, 0.22], [0.47, 0.42], [0.54, 0.64], [0.5, 0.84], [0.42, 0.95]]; // הצדודית של כדור הזכוכית, מהצוואר והחוצה
const radiusAt = (y) => { for (let i = 1; i < BULB.length; i++) if (y <= BULB[i][1]) { const [r0, y0] = BULB[i - 1], [r1, y1] = BULB[i]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); } return BULB.at(-1)[0]; };
/** מסגרת הפליז של שעון החול (חצי גובה = 1) */
function frame(b, x, y, z, k, posts = 4) {
  for (const s of [-1, 1]) b.cyl(0.66 * k, 0.66 * k, 0.1 * k, W.brass, [x, y + s * 1.02 * k, z], 24).cyl(0.72 * k, 0.72 * k, 0.05 * k, W.dark, [x, y + s * 1.1 * k, z], 24);
  for (let i = 0; i < posts; i++) { const a = ((i + 0.5) / posts) * Math.PI * 2; b.cyl(0.045 * k, 0.045 * k, 2 * k, W.brass, [x + Math.cos(a) * 0.58 * k, y, z + Math.sin(a) * 0.58 * k], 8).sph(0.085 * k, W.brass, [x + Math.cos(a) * 0.58 * k, y, z + Math.sin(a) * 0.58 * k], undefined, 8); }
  b.tor(0.11 * k, 0.03 * k, W.brass, [x, y, z], [Math.PI / 2, 0, 0], undefined, false, 14);
}
/** שעון חול קטן ואטום: במפה, על הספינה ומעל האיים הקפואים */
function miniGlass(b, y, k, z = 0) {
  frame(b, 0, y, z, k); const prof = (s, lo, hi, grow = 1) => new THREE.LatheGeometry([V2(0, s * lo), ...Array.from({ length: 7 }, (_, i) => { const q = lo + ((hi - lo) * i) / 6; return V2(radiusAt(q) * grow, s * q); }), V2(0, s * hi)].map((p) => p.multiplyScalar(k)), 14);
  b.add(prof(1, 0.02, 0.5), W.sand, [0, y, z], undefined, undefined, true).add(prof(-1, 0.45, 0.94), W.sand, [0, y, z], undefined, undefined, true).add(prof(1, 0.52, 0.94, 0.98), W.glass, [0, y, z]).add(prof(-1, 0.02, 0.43, 0.98), W.glass, [0, y, z]);
}
const beam = (z) => Math.max(0.02, (1 - Math.max(0, z) ** 2.6) * (0.8 + 0.2 * Math.min(1, (z + 1) * 1.6)));
const keelOf = (z) => 1 - 0.55 * Math.abs(z) ** 3, riseOf = (z) => 0.1 + 0.34 * Math.max(0, -z - 0.35) + 0.42 * Math.max(0, z - 0.3) ** 2;

addMonument('thiefGlass', (b) => miniGlass(b, 0, 1));
addMonument('thiefShip', (b) => {
  const L = 1.75, B = 0.62;
  b.add(hullGeometry(L, B, 0.62, beam, keelOf, riseOf), W.hull).add(hullGeometry(L * 0.99, B * 0.97, 0.0, beam, () => -1, (z) => riseOf(z) + 0.02), W.dark);
  for (const [dy, c, r] of [[0.02, W.brass, 0.035], [-0.16, W.brass, 0.018]]) for (const s of [-1, 1]) { const pts = Array.from({ length: 13 }, (_, i) => { const z = -1 + (i / 12) * 1.96; return new THREE.Vector3(s * B * beam(z) * (dy < 0 ? 0.985 : 1.01), riseOf(z) + dy, z * L); }); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 5), c); }
  // סיפון, בקתה בירכתיים עם חלונות מוארים
  b.add(plate(beam, B * 0.95, L), W.wood, [0, 0.1, 0]);
  b.box(0.86, 0.42, 0.62, W.hull2, [0, 0.3, -1.34]).box(0.96, 0.07, 0.74, W.brass, [0, 0.53, -1.34]).prism?.(0.9, 0.26, 0.7, W.keel, [0, 0.56, -1.34]);
  for (const x of [-0.26, 0, 0.26]) b.box(0.13, 0.18, 0.04, 0xffd98a, [x, 0.3, -1.66], undefined, true).box(0.13, 0.18, 0.04, 0xffd98a, [x, 0.3, -1.02], undefined, true);
  miniGlass(b, 1.02, 0.82, -0.1);
  // מפרשי כנף לצדדים ומפרש אחורי עם לוח שעון: היא טסה, לא שטה
  for (const s of [-1, 1]) { wing(b, s, 1.75, 1.35, 0.3, -0.35, [s * 0.5, 0.2, 0.45], 0.1, 0.022); wing(b, s, 1.2, 0.95, 0.2, -0.05, [s * 0.5, 0.18, -0.5], 0.08, 0.018); }
  b.cyl(0.035, 0.05, 2.5, W.dark, [0, 1.35, -1.3], 7).cyl(0.56, 0.56, 0.04, W.sail, [0, 1.95, -1.27], 26, [Math.PI / 2, 0, 0]).cyl(0.62, 0.62, 0.05, W.cream, [0, 1.95, -1.22], 26, [Math.PI / 2, 0, 0]).tor(0.62, 0.05, W.brass, [0, 1.95, -1.2], undefined, undefined, false, 26).box(0.05, 0.42, 0.03, W.keel, [0, 2.14, -1.17]).box(0.05, 0.32, 0.03, W.keel, [0.12, 1.88, -1.17], [0, 0, 2.1]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.box(0.03, i % 3 ? 0.07 : 0.12, 0.03, W.brass, [Math.sin(a) * 0.52, 1.95 + Math.cos(a) * 0.52, -1.18], [0, 0, -a]); }
  b.cyl(0.02, 0.045, 0.9, W.brass, [0, 0.58, 1.95], 6, [1.15, 0, 0]).sph(0.1, 0x9ff3ff, [0, 0.8, 2.36], undefined, 8, true);
});

// ---------- שעון החול הגדול שעל הסיפון ----------
/** חול שנחתך לפי גובה: אותו כדור זכוכית, והשיידר זורק את מה שמעל הקו */
const sandMat = (u) => matte({ color: 0xf2b53c, emissive: 0x8a4a08, side: THREE.DoubleSide }, { key: `sand${u.dir}`, patch: (sh) => { sh.uniforms.uLv = u.lv; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLy = position.y;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLy; uniform float uLv;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vLy > uLv) discard;'); } });
export class BigGlass {
  constructor(scale = 3.6) {
    const g = (this.group = new THREE.Group()), b = new Builder(true); frame(b, 0, 0, 0, 1, 4); const { solid } = b.build(); const m = new THREE.Mesh(solid, MONUMENT_SOLID); m.castShadow = true; g.add(m);
    const bulb = (s, k) => new THREE.LatheGeometry(BULB.map(([r, y]) => V2(r * k, s * y)), 28), glass = new THREE.MeshStandardMaterial({ color: 0xbfeaf5, transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    this.up = { dir: 1, lv: { value: 0.5 } }; this.down = { dir: -1, lv: { value: -0.5 } };
    this.top = new THREE.Mesh(bulb(1, 0.95), sandMat(this.up)); this.bot = new THREE.Mesh(bulb(-1, 0.95), sandMat(this.down));
    const disc = new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), pile = new THREE.ConeGeometry(1, 0.34, 26, 1, true).translate(0, 0.17, 0), cap = matte({ color: 0xffcf5c, emissive: 0x8a4a08, side: THREE.DoubleSide }, { key: 'sandcap' });
    this.capT = new THREE.Mesh(disc, cap); this.capB = new THREE.Mesh(pile, cap); this.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 1, 8).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffd76a }));
    for (const s of [1, -1]) { const q = new THREE.Mesh(bulb(s, 1), glass); q.renderOrder = 3; g.add(q); } g.add(this.top, this.bot, this.capT, this.capB, this.stream);
    g.scale.setScalar(scale); this.f = 0.5; this.goal = 0.5; this.hold = 0; this.t = 0; this.paint();
  }
  /** f: כמה חול נשאר למעלה (הזמן של המנהיג). 0 = נגמר לו */
  set(f) { this.goal = THREE.MathUtils.clamp(f, 0.04, 0.96); }
  pause(sec) { this.hold = sec; }
  paint(flow = true) {
    const hT = 0.06 + 0.86 * Math.sqrt(Math.max(0, this.f)), d = 1 - this.f, yB = -0.94 + 0.72 * d; this.up.lv.value = hT; this.down.lv.value = yB;
    this.capT.position.y = hT; this.capT.scale.setScalar(radiusAt(hT) * 0.94); const r = radiusAt(-yB) * 0.94; this.capB.position.y = yB; this.capB.scale.set(r, Math.min(1, (-yB - 0.08) / 0.34), r);
    this.stream.visible = flow; this.stream.scale.y = Math.max(0.05, -yB - 0.1);
  }
  update(dt) {
    if (this.turning) return; if (this.hold > 0) { this.hold -= dt; this.stream.visible = false; return; }
    this.t += dt; const d = this.goal - this.f; this.f += THREE.MathUtils.clamp(d, -0.12 * dt, 0.12 * dt); this.paint(true); this.stream.scale.x = this.stream.scale.z = 1 + 0.25 * Math.sin(this.t * 17);
  }
  /** היפוך: חצי סיבוב, ואז מחליפים בין שני הכדורים כדי שהחול ימשיך לזרום למטה */
  flip(sec = 1.6) {
    this.turning = true; this.stream.visible = false;
    return new Promise((done) => gsap.to(this.group.rotation, { z: Math.PI, duration: sec, ease: 'back.inOut(1.1)', onComplete: () => { this.group.rotation.z = 0; this.f = 1 - this.f; this.goal = this.f; this.turning = false; this.paint(); done(); } }));
  }
  dispose() { this.group.traverse((o) => { if (o.isMesh && o.material !== MONUMENT_SOLID) { o.material.dispose(); } o.geometry?.dispose(); }); }
}

// ---------- הסיפון ----------
const DL = 27, DB = 11.2, half = (z) => DB * beam(z / DL) * 0.985;
export class Deck {
  constructor() {
    const g = (this.group = new THREE.Group()), b = new Builder(false); g.name = 'thiefDeck';
    // קורות הסיפון: לכל קורה אורך לפי קו הדופן, וגוון קצת אחר
    for (let i = -14; i <= 14; i++) {
      const x = i * 0.78; let z0 = null, z1 = null; for (let z = -DL; z <= DL; z += 0.25) if (half(z) > Math.abs(x) + 0.2) { z0 ??= z; z1 = z; } if (z0 === null) continue;
      for (let z = z0, k = Math.abs(i); z < z1; k++) { const len = Math.min(z1 - z, 6.5 + ((i * 7 + k * 5) & 3) * 1.3); b.box(0.74, 0.3, len - 0.05, [W.wood, W.wood2, W.wood3][(i + 30 + k * 2) % 3], [x, -0.16, z + len / 2]); z += len; }
    }
    b.add(hullGeometry(DL, DB, 6, beam, keelOf, () => -0.05, 34, 7), W.hull).cyl(0.01, 0.01, 0.01, W.hull, [0, -6, 0], 4);
    b.add(plate(beam, DB * 0.98, DL), W.keel, [0, -0.34, 0]);
    // מעקה: עמודים ושני פסים לאורך הדופן
    for (const s of [-1, 1]) {
      const line = (y, r, c) => b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => { const z = -DL + (i / 21) * DL * 1.95; return new THREE.Vector3(s * half(z), y, z); })), 60, r, 6), c);
      line(1.15, 0.15, W.brass); line(0.6, 0.07, W.dark); line(0, 0.2, W.hull2);
      for (let i = 0; i < 24; i++) { const z = -DL + 0.6 + i * 2.15; if (half(z) < 0.6) continue; b.cyl(0.09, 0.12, 1.15, W.hull2, [s * half(z), 0.55, z], 7); }
      for (const z of [-9.5, 1, 10.5]) { const x = s * (half(z) - 0.1); b.cyl(0.07, 0.1, 2.4, W.brass, [x, 1.9, z], 7).box(0.5, 0.08, 0.5, W.brass, [x, 3.1, z]).box(0.5, 0.08, 0.5, W.brass, [x, 3.85, z]).cone(0.4, 0.35, W.hull2, [x, 4.05, z], 4, [0, Math.PI / 4, 0]).box(0.34, 0.66, 0.34, 0xffd98a, [x, 3.47, z], undefined, true); }
      // מפרשי הכנף של הספינה, מחוץ לדופן
      wing(b, s, 14, 11, 2.2, -0.3, [s * (DB - 0.4), 0.9, 3], 0.12, 0.17); wing(b, s, 10, 8, 1.6, 0.15, [s * (DB - 1), 0.9, -9], 0.1, 0.14);
      // חביות, תיבה וחבלים ליד הדופן
      b.cyl(0.55, 0.55, 1.3, W.wood2, [s * 8.3, 0.65, -6.6], 12).tor(0.56, 0.05, W.brass, [s * 8.3, 0.95, -6.6], [Math.PI / 2, 0, 0], undefined, false, 14).tor(0.56, 0.05, W.brass, [s * 8.3, 0.35, -6.6], [Math.PI / 2, 0, 0], undefined, false, 14).box(1.3, 0.9, 1.0, W.dark, [s * 8.5, 0.45, 5.4], [0, s * 0.25, 0]).box(1.36, 0.12, 1.06, W.brass, [s * 8.5, 0.92, 5.4], [0, s * 0.25, 0]).tor(0.5, 0.11, W.cream, [s * 8.3, 0.12, 8.2], [Math.PI / 2, 0, 0], undefined, false, 16).tor(0.38, 0.1, W.cream, [s * 8.3, 0.3, 8.2], [Math.PI / 2, 0, 0], undefined, false, 16);
    }
    // ירכתיים: במה מוגבהת עם מדרגות, הגה, ומאחוריה מפרש גדול עם לוח שעון
    b.box(15, 1.5, 9.5, W.hull2, [0, 0.75, -17.6]).box(15.3, 0.2, 9.8, W.wood3, [0, 1.58, -17.6]).box(15.3, 0.16, 0.24, W.brass, [0, 1.5, -12.72]);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.box(2.4, 0.4, 0.55, i % 2 ? W.wood2 : W.wood3, [s * 5.1, 0.2 + i * 0.42, -11.2 - i * 0.52]); b.cyl(0.16, 0.2, 13, W.dark, [s * 5.9, 7.5, -20.5], 8); }
    b.cyl(0.13, 0.13, 13.4, W.dark, [0, 13.4, -20.4], 8, [0, 0, Math.PI / 2]).cyl(3.9, 3.9, 0.16, W.cream, [0, 9.2, -21], 48, [Math.PI / 2, 0, 0]).tor(3.9, 0.26, W.brass, [0, 9.2, -20.9], undefined, undefined, false, 48);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.box(0.18, i % 3 ? 0.45 : 0.85, 0.1, i % 3 ? W.brass : W.hull, [Math.sin(a) * 3.3, 9.2 + Math.cos(a) * 3.3, -20.86], [0, 0, -a]); }
    const cloth = new THREE.PlaneGeometry(11.4, 10.6, 10, 6), cp = cloth.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, -Math.cos((cp.getX(i) / 11.4) * Math.PI) * 1.1); cloth.computeVertexNormals(); b.add(cloth, W.sail, [0, 8, -21.2]);
    const { solid, glow } = b.build(), body = new THREE.Mesh(solid, MONUMENT_SOLID); body.receiveShadow = true; g.add(body, new THREE.Mesh(glow, MONUMENT_GLOW));
    // המחוגים של השעון שבמפרש: עומדים, כי הוא עצר את הזמן. בניצחון הם מתחילים לרוץ
    const hb = new Builder(false); hb.box(0.24, 2.7, 0.1, W.keel, [0, 1.2, 0]).sph(0.28, W.brass, [0, 0, 0.02], [1, 1, 0.5], 10); this.hand = new THREE.Mesh(hb.build().solid, MONUMENT_SOLID); this.hand.position.set(0, 9.2, -20.72); this.hand.rotation.z = 0.1; g.add(this.hand);
    this.glass = new BigGlass(3.3); this.glass.group.position.set(0, 5.4, -15.6); g.add(this.glass.group);
    // עננים מתחת ומסביב: שכבת רסס אחת
    const cm = new THREE.SpriteMaterial({ map: cloudTexture(), color: 0xe9ddf2, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
    this.clouds = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, s = new THREE.Sprite(cm), r = 34 + (i % 3) * 9; s.position.set(Math.cos(a) * r, -7 - (i % 4) * 3, Math.sin(a) * r); s.scale.set(34, 15, 1); g.add(s); return s; }); this.cm = cm;
  }
  update(dt, t) { this.glass.update(dt); this.group.position.y = 0; if (this.run) this.hand.rotation.z -= dt * 3.2; for (const c of this.clouds) { c.position.z += dt * 2.2; if (c.position.z > 52) c.position.z = -52; } }
  dispose() { this.glass.dispose(); this.cm.dispose(); this.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
}

/** הספינה חולפת בשמיים והצל שלה עובר על האי. נעלם לבד */
export function flyOver(sm) {
  if (sm.reducedMotion) return () => {};
  const ship = makeMonument('thiefShip', 3.4), tex = shadowTex(), sh = new THREE.Mesh(new THREE.PlaneGeometry(17, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: 0x08101c, transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const own = []; ship.traverse((o) => { o.castShadow = false; if (o.isMesh) { const m = o.material; o.material = m.clone(); if (m.onBeforeCompile) { o.material.onBeforeCompile = m.onBeforeCompile; o.material.customProgramCacheKey = m.customProgramCacheKey; } own.push(o.material); sm.frost.hero.add(o.material); } }); /* הספינה נשארת בצבע גם כשהאי דהוי */ ship.rotation.y = 2.25; sh.rotation.y = 2.25; sm.world.add(ship, sh);
  const st = { k: 0 }, end = () => { tw.kill(); sm.world.remove(ship, sh); sh.geometry.dispose(); sh.material.dispose(); for (const m of own) { sm.frost.hero.delete(m); m.dispose(); } };
  const tw = gsap.to(st, { k: 1, duration: 6.5, ease: 'none', onUpdate: () => { const x = -30 + st.k * 62, z = 20 - st.k * 50; ship.position.set(x, 15 + Math.sin(st.k * 9) * 0.5, z - 6); ship.rotation.z = Math.sin(st.k * 7) * 0.05; sh.position.set(x + 4, 0.07, z + 2); sh.material.opacity = 0.5 * Math.sin(Math.PI * st.k); }, onComplete: end });
  return end;
}
let shTex = null;
export function shadowTex() {
  if (shTex) return shTex; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.scale(1, 2); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (shTex = new THREE.CanvasTexture(c));
}
