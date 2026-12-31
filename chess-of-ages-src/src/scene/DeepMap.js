/**
 * המפה שמתחת לים: קרקעית, חמישה איי סלע עם לוחות, אלמוגים, לווייתן, צב ולהקות דגים.
 * הכול ממוזג: קרקעית, מוצקים, זוהר, קרניים, דגים, לווייתן, צב ובועות. כ-20 קריאות ציור יחד עם השלטים, האווטאר והחיה.
 * המטייל הוא אותו מטייל של מפת העולם (WorldMap.traveler): הוא עובר לכאן בתוך הבועה וחוזר איתה.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, addMonument, MONUMENT_GLOW } from './Monuments.js';
import { knight, turned } from './School.js';
import { isleShape, islandGeometry } from './MapIsland.js';
import { matte } from './Surfaces.js';
import { DEEP, DEEP_IDS } from '../config/DeepIsles.js';
import { BUBBLES } from '../config/Offers.js';
import { tn } from '../ui/i18n.js';

const TAU = Math.PI * 2, V = (...a) => new THREE.Vector3(...a), FOG = 0x2794b4;
const h1 = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const CORAL = [0xff6f61, 0xff9ab0, 0xffb13d, 0xb46ae0, 0x39d0b8, 0xf25a9a], WEED = [0x3f9a5a, 0x2f8050, 0x5aae5e];

/** אלמוג או אצה: i בוחר צורה וצבע */
export function coral(b, x, y, z, k, i) {
  const C = CORAL[i % 6], kind = i % 4;
  if (kind === 0) b.sph(0.34 * k, C, [x, y + 0.16 * k, z], [1, 0.7, 1], 10);
  else if (kind === 1) for (let a = 0; a < 6; a++) { const t = a / 6 * TAU, l = (0.5 + h1(a, i) * 0.6) * k; b.cyl(0.05 * k, 0.09 * k, l, C, [x + Math.cos(t) * 0.16 * k, y + l / 2, z + Math.sin(t) * 0.16 * k], 6, [Math.sin(t) * 0.45, 0, -Math.cos(t) * 0.45]).sph(0.08 * k, C, [x + Math.cos(t) * (0.16 * k + l * 0.24), y + l * 0.93, z + Math.sin(t) * (0.16 * k + l * 0.24)], undefined, 6); }
  else if (kind === 2) for (let a = -3; a <= 3; a++) { const l = (1 - Math.abs(a) * 0.12) * k; b.cyl(0.03 * k, 0.05 * k, l, C, [x + a * 0.11 * k, y + l * 0.48, z], 5, [0, 0, -a * 0.2]); }
  else for (let a = 0; a < 5; a++) { const L = (1.1 + h1(a, i) * 0.9) * k, ox = (h1(a, 1) - 0.5) * 0.6 * k, oz = (h1(a, 2) - 0.5) * 0.45 * k, pts = Array.from({ length: 5 }, (_, q) => V(x + ox + Math.sin(q * 1.1 + a) * 0.06 * k * q, y + q / 4 * L, z + oz + Math.cos(q + a) * 0.03 * k * q)); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 7, 0.055 * k, 4), WEED[a % 3]); }
}
const ring = (b, n, R, k, y = 0, from = 0, span = TAU) => { for (let i = 0; i < n; i++) { const a = from + (i / n) * span, r = R + h1(i) * R * 0.3; coral(b, Math.cos(a) * r, y, Math.sin(a) * r, k * (0.7 + h1(i, 3) * 0.7), i); } };
function wreck(b) {
  const w = 0x7a5232, d = 0x55371f;
  for (let i = 0; i < 9; i++) { const k = Math.sin((i + 0.6) / 9.4 * Math.PI) * 0.95 + 0.12; b.tor(k, 0.07, d, [-2 + i * 0.5, 0.75, 0], [0, Math.PI / 2, Math.PI], Math.PI, false, 12); }
  for (let j = 0; j < 7; j++) { const a = Math.PI + (j + 0.5) / 7 * Math.PI; for (let i = 0; i < 8; i++) { if (h1(i, j) < 0.16) continue; const k = Math.sin((i + 1.1) / 9.4 * Math.PI) * 0.95 + 0.12; b.box(0.56, 0.05, 0.34, j % 2 ? w : 0x8a6038, [-1.75 + i * 0.5, 0.75 + Math.sin(a) * k, Math.cos(a) * k], [-a + Math.PI * 1.5, 0, 0]); } }
  b.cyl(0.08, 0.12, 3.4, d, [0.2, 1.9, 0], 7, [0, 0, 0.12]).cyl(0.05, 0.06, 2.0, d, [0.05, 2.7, 0], 6, [Math.PI / 2, 0, 0]).box(0.03, 1.1, 1.5, 0xd8cfb4, [0.12, 2.1, 0.1], [0.1, 0, 0.12]).cyl(0.05, 0.09, 1.6, d, [2.6, 1.3, 0], 6, [0, 0, -1]);
}
function ruins(b) {
  const m = 0xd4dccb; b.box(4.4, 0.2, 1.9, m, [0, 0.1, 0]).box(4, 0.2, 1.6, m, [0, 0.3, 0]);
  for (let i = 0; i < 6; i++) { const h = [2.2, 2.2, 1.2, 2.2, 2.2, 0.8][i], x = -1.75 + i * 0.7; b.cyl(0.17, 0.2, h, m, [x, 0.4 + h / 2, 0.6], 10).box(0.46, 0.13, 0.46, m, [x, 0.42 + h, 0.6]); if (i < 5) b.cyl(0.17, 0.2, 2.2, m, [x, 1.5, -0.6], 10); }
  b.box(1.5, 0.26, 1.7, m, [-1.4, 2.8, 0]).box(1.4, 0.26, 1.7, m, [0.75, 2.8, 0]).prism(1.5, 0.6, 1.7, m, [-1.4, 2.93, 0]).cyl(0.18, 0.2, 1.6, m, [2.4, 0.2, 1.4], 10, [0.3, 0, 1.5]);
}
function volcano(b) {
  b.add(new THREE.LatheGeometry([[1.9, 0], [1.4, 0.8], [0.85, 2.0], [0.62, 2.7], [0.42, 2.7], [0.3, 2.3], [0, 2.25]].map(([a, c]) => new THREE.Vector2(a, c)), 14), 0x453c42).cyl(0.42, 0.4, 0.05, 0xff8a2a, [0, 2.55, 0], 12, undefined, true);
  for (let i = 0; i < 4; i++) { const a = 0.75 + i * 0.55, pts = [[0.44, 2.72], [0.68, 2.68], [0.88, 2.02], [1.14, 1.4], [1.43, 0.82], [1.72 + h1(i) * 0.3, 0.36]].slice(0, i % 2 ? 5 : 6).map(([r, y], q) => V(Math.cos(a + Math.sin(q * 1.3 + i) * 0.07) * r, y, Math.sin(a + Math.sin(q * 1.3 + i) * 0.07) * r)); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.1, 6), 0xff5a1a, undefined, undefined, undefined, true).add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => v.clone().add(V(0, 0.05, 0.06)))), 14, 0.05, 5), 0xffd23a, undefined, undefined, undefined, true); }
}
function abyss(b) {
  for (let i = 0; i < 9; i++) { const a = 3.3 + i * 0.38; b.cone(0.4 + h1(i) * 0.3, 1.8 + h1(i, 2) * 2, 0x1d3650, [Math.cos(a) * 3, 0.9, Math.sin(a) * 3], 6, [0, 0, Math.cos(a) * -0.15]); }
  for (const [x, z] of [[-1.7, 1.4], [1.7, 1.4], [-1.7, -1.7], [1.7, -1.7]]) b.cyl(0.04, 0.06, 0.9, 0x1a2a3a, [x, 0.45, z], 5).sph(0.2, 0xaefcff, [x, 1.0, z], undefined, 10, true);
}
// אותם מבנים גם על האי עצמו, מאחורי הלוח
addMonument('deepCoral', (b) => { ring(b, 26, 2.4, 1.5); b.sph(1.1, 0x7b8a86, [0, 0.2, 0], [1.5, 0.7, 1.2], 8); for (let i = 0; i < 6; i++) coral(b, (h1(i, 6) - 0.5) * 2, 0.8, (h1(i, 7) - 0.5) * 1.2, 1.1, i); turned(b, [0, 0.8, 0], 2.2, 0x8fa39a, [[0.24, 0.85], [0.18, 1.05], [0.05, 1.08], [0.05, 1.32], [0, 1.32]]); });
addMonument('deepWreck', (b) => { wreck(b); ring(b, 10, 2.6, 0.8); }); addMonument('deepRuins', (b) => { ruins(b); ring(b, 8, 2.9, 0.8); }); addMonument('deepVolcano', volcano); addMonument('deepAbyss', abyss);

const mono = (g, hex) => { const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/** צבע הבועה שהשחקן בחר בחנות */
export const bubbleColor = (app) => (BUBBLES.find((b) => b.id === (app.economy.s.bubble || '')) || BUBBLES[0]).color;
export const bubbleMaterial = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uOn: { value: 1 }, uTint: { value: new THREE.Color(0x8cf2ff) } }, vertexShader: 'varying vec3 n,v; void main(){ vec4 q=vec4(position,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nn=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*q; v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
  fragmentShader: 'varying vec3 n,v; uniform float uOn; uniform vec3 uTint; void main(){ float d=max(dot(n,v),0.), f=pow(1.-d,2.3), s=pow(max(dot(reflect(-v,n),vec3(-.485,.728,.485)),0.),60.); vec3 c=mix(uTint,mix(uTint,vec3(1.,.86,1.),.7),n.y*.5+.5); gl_FragColor=vec4(c*(.55+f)+s,(.07+f*.75+s)*uOn); }' });

function label(id, sub) {
  const d = DEEP[id], c = document.createElement('canvas'); c.width = 512; c.height = 150; const x = c.getContext('2d');
  x.fillStyle = 'rgba(17,34,60,0.93)'; x.strokeStyle = '#d9ae5a'; x.lineWidth = 5; x.beginPath(); x.roundRect(6, 6, 500, 138, 40); x.fill(); x.stroke(); x.textAlign = 'center';
  const fit = (txt, y, size, col, w) => { x.fillStyle = col; do { x.font = `${w} ${size}px Rubik, Arial, sans-serif`; size -= 2; } while (x.measureText(txt).width > 460 && size > 20); x.fillText(txt, 256, y); };
  fit(tn(d.he, d.en), 66, 54, '#ffe2a0', 700); fit(sub || tn(d.mHe, d.mEn), 118, 38, '#e8f3f6', 500);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class DeepMap {
  constructor(app) { this.app = app; this.isOpen = false; }

  build() {
    if (this.scene) return;
    const s = (this.scene = new THREE.Scene()); s.background = new THREE.Color(FOG); s.fog = new THREE.Fog(FOG, 38, 82);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.3, 200); this.look = V(0, 0.6, -2.2);
    const sun = new THREE.DirectionalLight(0xd8fff6, 2.9); sun.position.set(-9, 30, 9); s.add(sun, new THREE.HemisphereLight(0xa8f0f4, 0x1c4a68, 1.5));
    this.mat = matte({ vertexColors: true, flatShading: true });
    // מים מעל: כיפה שמתבהרת כלפי מעלה
    { const g = new THREE.SphereGeometry(120, 24, 32), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(FOG), b = new THREE.Color(0xa6f6ee), k = new THREE.Color(); for (let i = 0; i < p.count; i++) k.copy(a).lerp(b, Math.pow(THREE.MathUtils.clamp((p.getY(i) / 120 - 0.015) / 0.16, 0, 1), 1.3)).toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false }))); }
    this.floor();
    const solid = [], glow = [];
    const put = (b, at, k = 1, tilt = 0) => { const r = b.build(), m = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, tilt)), V(k, k, k)); if (r.solid) solid.push(r.solid.applyMatrix4(m)); if (r.glow) glow.push(r.glow.applyMatrix4(m)); };
    const B = () => new Builder(false); this.tops = {}; this.pos = {};
    const isle = (id, map, y, k, top, rock) => {
      const [x, z] = DEEP[id].at, g = islandGeometry({ ...isleShape(map), hub: true }), X = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(k, k * 1.25, k));
      for (const [geo, col] of [[g.base, rock], [g.top, top]]) { const p = geo.attributes.position, n = p.count, a = new Float32Array(n * 3), c = new THREE.Color(); for (let i = 0; i < n; i++) { p.setY(i, Math.min(0.3, p.getY(i) < -0.2 ? p.getY(i) * 4.5 : p.getY(i))); c.set(col).multiplyScalar(0.8 + h1(i, 4) * 0.3).toArray(a, i * 3); } const q = new THREE.BufferGeometry(); q.setAttribute('position', p); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.setIndex(geo.index); const flat = q.toNonIndexed(); flat.computeVertexNormals(); solid.push(flat.applyMatrix4(X)); }
      this.tops[id] = y + 0.375 * k; this.pos[id] = V(x, this.tops[id], z); return this.tops[id];
    };
    const T = { k: [[0.24, 0.85], [0.18, 1.05], [0.05, 1.08], [0.05, 1.32], [0, 1.32]], q: [[0.26, 0.85], [0.3, 1.12], [0.12, 1.16], [0, 1.24]], r: [[0.27, 0.75], [0.27, 0.98], [0.16, 0.98], [0, 0.9]], b: [[0.2, 0.75], [0.17, 0.95], [0, 1.16]], p: [[0.19, 0.72], [0.19, 0.86], [0.1, 0.95], [0, 0.97]] };
    const board = (b, x, y, z, q, lt, dk, men = [], hill = false) => {
      b.box(q * 8.9, 0.16, q * 8.9, 0x5a4630, [x, y + 0.08, z]);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) b.box(q * 0.98, 0.05, q * 0.98, hill && i > 2 && i < 5 && j > 2 && j < 5 ? 0xf2c94c : (i + j) % 2 ? dk : lt, [x + (i - 3.5) * q, y + 0.18, z + (j - 3.5) * q]);
      for (const [t, w, f, r] of men) { const p = [x + (f - 3.5) * q, y + 0.2, z + (3.5 - r) * q], c = w ? 0xf4ead2 : 0x2a2f48; if (t === 'n') knight(b, p, q * 1.1, c, w ? 0.3 : Math.PI - 0.3); else turned(b, p, q * 1.05, c, T[t]); }
    };
    { const id = -11, [x, z] = DEEP[id].at, y = isle(id, 4, -1.7, 3.1, 0xd9c48e, 0x7b8a86), b = B(), c = B(); board(b, 0, 0, 0.2, 0.36, 0xf2ead2, 0x2f6f86, [['k', 1, 3, 3], ['r', 1, 0, 0], ['b', 1, 5, 2], ['p', 1, 4, 2], ['k', 0, 5, 6], ['q', 0, 2, 6], ['p', 0, 6, 5], ['n', 0, 1, 5]], true); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = 2.45 + h1(i); if (Math.sin(a) < 0.72) coral(c, Math.cos(a) * r, 0, Math.sin(a) * r, 0.75 + h1(i, 3) * 0.75, i); } put(b, [x, y, z]); put(c, [x, y - 0.05, z]); }
    { const id = -12, [x, z] = DEEP[id].at, y = isle(id, 9, -1.9, 3.0, 0xc8b480, 0x6b7a80), b = B(), c = B(), w = B(); board(b, -0.2, 0, 1, 0.32, 0xecdcb4, 0x6a4a30, [['k', 0, 4, 7], ['q', 1, 4, 3], ['r', 0, 1, 6], ['k', 1, 6, 0], ['n', 1, 3, 2], ['p', 0, 5, 6]]); wreck(w); for (let i = 0; i < 10; i++) coral(c, Math.cos(i * 1.7) * 2.7, 0, Math.sin(i * 1.7) * 2.2 - 0.3, 0.55 + h1(i) * 0.4, i + 1); put(b, [x, y, z]); put(w, [x + 0.2, y + 0.1, z - 1.5], 1.12, 0.12); put(c, [x, y - 0.05, z]); }
    { const id = -13, [x, z] = DEEP[id].at, y = isle(id, 21, -1.5, 3.1, 0xb9c4a0, 0x718a88), b = B(), w = B(); board(b, 0, 0, 1.1, 0.3, 0xf0ead8, 0x4c7f78, [['b', 1, 0, 0], ['q', 1, 1, 0], ['n', 1, 2, 0], ['k', 1, 4, 0], ['r', 1, 6, 0], ['b', 0, 0, 7], ['q', 0, 1, 7], ['k', 0, 4, 7], ['r', 0, 6, 7]]); ruins(w); put(b, [x, y, z]); put(w, [x, y - 0.05, z - 1.3]); }
    { const id = -14, [x, z] = DEEP[id].at, y = isle(id, 14, -1.5, 3.4, 0x3c3a40, 0x2c2b32), b = B(), w = B(); board(b, -0.1, 0, 1.6, 0.27, 0xd8cfc4, 0x5a2f2a); volcano(w); put(b, [x, y, z]); put(w, [x, y - 0.1, z - 1.4], 1.15); }
    { const id = -15, [x, z] = DEEP[id].at, y = isle(id, 33, -1.6, 3.6, 0x24405a, 0x182c44), b = B(), w = B(); board(b, 0, 0, 0.8, 0.36, 0x9ab4c4, 0x1c3a54); abyss(w); put(b, [x, y, z]); put(w, [x, y - 0.1, z]); }
    // כלי אבן ענקיים, אלמוגים וסלעים על הקרקעית
    { const b = B(), st = 0x8fa39a; turned(b, [0.2, -3.3, -16], 3.2, st, T.r); b.dod(0.1, st, [0, -4, 0]); for (let i = 0; i < 62; i++) coral(b, (h1(i, 5) - 0.5) * 30, -3.3, 15 - h1(i, 6) * 40, 0.8 + h1(i, 7) * 1.2, i); for (let i = 0; i < 30; i++) b.dod(0.3 + h1(i, 8) * 0.6, 0x5f7c84, [(h1(i, 9) - 0.5) * 32, -3.2, 15 - h1(i, 10) * 40], [1, 0.6, 1], [i, i, 0]); put(b, [0, 0, 0]); const q = B(); turned(q, [0, 0, 0], 3.0, st, T.q); put(q, [1.2, -3.3, -7.2], 1, 0.3); const n = B(); knight(n, [0, 0, 0], 2.4, st, 0.6, 0x7a8f86); put(n, [10, -3.4, 8.2], 1, -0.3); }
    s.add(new THREE.Mesh(mergeGeometries(solid.map((g) => (g.index ? g.toNonIndexed() : g)), false), this.mat), new THREE.Mesh(mergeGeometries(glow, false), MONUMENT_GLOW));
    this.creatures(); this.rays();
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), bubbleMaterial()); this.bubble.renderOrder = 10; s.add(this.bubble);
    this.froth = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), this.bubble.material, 40); this.froth.renderOrder = 10; this.froth.frustumCulled = false; s.add(this.froth);
    this.signs = {}; for (const id of DEEP_IDS) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(id), depthTest: false, fog: false, toneMapped: false })); const p = this.pos[id], k = id === -15 ? 5.2 : 4.6; sp.scale.set(k, k * 0.293, 1); sp.position.set(p.x + (id === -12 ? -0.4 : id === -14 ? -0.6 : 0), p.y - (id === -15 ? 0.9 : 1.5), p.z + 3.8); sp.renderOrder = 20; sp.userData.id = id; this.signs[id] = sp; s.add(sp); }
    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.9, depthTest: false, fog: false, toneMapped: false })); this.halo.scale.setScalar(2.1); this.halo.renderOrder = 6; s.add(this.halo);
  }
  relabel() { for (const id of DEEP_IDS) { const m = this.signs?.[id]?.material; if (!m) return; m.map.dispose(); m.map = label(id, this.subs?.[id]); m.needsUpdate = true; } }

  /** חול עם רשת אור מרצדת (טקסטורה אחת קטנה שנבנית פעם אחת) */
  floor() {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#c9b98c'; x.fillRect(0, 0, S, S);
    const P = Array.from({ length: 26 }, (_, i) => [h1(i, 1) * S, h1(i, 2) * S]), im = x.getImageData(0, 0, S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let a = 1e9, b = 1e9; for (const [u, v] of P) { let dx = Math.abs(u - i), dy = Math.abs(v - j); if (dx > S / 2) dx = S - dx; if (dy > S / 2) dy = S - dy; const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; } const e = Math.exp(-(Math.sqrt(b) - Math.sqrt(a)) / 2.4) * 66, o = (j * S + i) * 4; im.data[o] += e; im.data[o + 1] += e; im.data[o + 2] += e * 0.9; }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(22, 22); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const g = new THREE.PlaneGeometry(150, 150, 90, 90).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -3.2 + Math.sin(p.getX(i) * 0.35 + Math.sin(p.getZ(i) * 0.3) * 1.4) * 0.3 + Math.sin(p.getZ(i) * 0.55 + p.getX(i) * 0.12) * 0.2); g.computeVertexNormals();
    this.scene.add(new THREE.Mesh(g, matte({ map: t })));
  }
  creatures() {
    const s = this.scene, soft = matte({ vertexColors: true });
    // צב
    { const b = new Builder(false), g = 0x5f9a6a; b.flat = true; b.sph(1, 0x3f6a4a, [0, 0.16, 0], [1, 0.5, 1.2], 14).sph(0.98, 0xd8c88a, [0, 0.05, 0], [0.98, 0.32, 1.18], 12).sph(0.34, g, [0, 0.12, 1.42], [0.85, 0.8, 1.1], 10); for (const [x, z] of [[1.1, 0.75], [-1.1, 0.75], [0.8, -0.95], [-0.8, -0.95]]) b.sph(0.62, g, [x, 0.02, z], [1.15, 0.14, 0.45], 10); for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, k = i < 6 ? 1 : 0; b.sph(0.3, 0x5a8a5a, [Math.cos(a) * 0.52 * k, 0.5 + (1 - k) * 0.12, Math.sin(a) * 0.62 * k], [1, 0.35, 1], 6); } for (const x of [-0.17, 0.17]) b.sph(0.05, 0x10181a, [x, 0.22, 1.68], undefined, 6); this.turtle = new THREE.Mesh(b.build().solid, soft); s.add(this.turtle); }
    // לווייתן
    { const g = new THREE.SphereGeometry(1, 32, 24), p = g.attributes.position, parts = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (z + 1) / 2, k = (0.1 + 0.92 * Math.pow(Math.max(0, t), 0.8) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 7)))) / (Math.hypot(x, y) || 1); p.setXYZ(i, x * k * 1.5, y * k * 1.35 + (1 - t) * (1 - t), z * 4.6); } g.computeVertexNormals(); mono(g, 0x33607e); const c = g.attributes.color, a = new THREE.Color(0x33607e), w = new THREE.Color(0xcfe0e4), k = new THREE.Color(); for (let i = 0; i < p.count; i++) k.copy(a).lerp(w, THREE.MathUtils.smoothstep(-p.getY(i), 0.25, 0.6)).toArray(c.array, i * 3); parts.push(g);
      const fin = (x, y, z, sx, sy, sz, ry, rz, hex) => parts.push(mono(new THREE.SphereGeometry(1, 12, 8).applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), V(sx, sy, sz))), hex)); for (const d of [1, -1]) { fin(1.7 * d, -0.5, 1.4, 1.2, 0.12, 0.42, 0.5 * d, -0.4 * d, 0x2c5672); fin(0.85 * d, 1.15, -4.7, 1.1, 0.1, 0.5, 0.55 * d, 0.15 * d, 0x2c5672); fin(1.38 * d, -0.1, 2.9, 0.12, 0.12, 0.12, 0, 0, 0x0c1418); }
      this.whale = new THREE.Mesh(mergeGeometries(parts, false), soft); this.whale.scale.setScalar(1.35); s.add(this.whale); }
    // דגים: ציור אחד לכולם
    const body = new THREE.ConeGeometry(0.12, 0.42, 6).rotateX(Math.PI / 2).scale(0.55, 1, 1), tail = new THREE.ConeGeometry(0.11, 0.18, 4).rotateX(-Math.PI / 2).scale(0.35, 1, 1).translate(0, 0, -0.28);
    this.schools = [[2.6, 2.6, 3.5, 16, 0xffb52e], [-2.2, 3.4, -3, 18, 0xff7a5a], [-6.5, 2.6, 2.2, 12, 0xf4f0e0]]; this.fish = new THREE.InstancedMesh(mergeGeometries([body, tail], false), matte({ flatShading: true }), 46); this.fish.frustumCulled = false; let n = 0; for (const [, , , c, hex] of this.schools) for (let i = 0; i < c; i++) this.fish.setColorAt(n++, new THREE.Color(hex)); s.add(this.fish);
  }
  rays() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ float a=smoothstep(0.,.5,u.x)*smoothstep(1.,.5,u.x)*pow(u.y,1.4); gl_FragColor=vec4(.7,1.,.95,a*.17); }' }), L = [];
    for (let i = 0; i < 6; i++) L.push(new THREE.PlaneGeometry(1.6 + h1(i) * 2.2, 22).applyMatrix4(new THREE.Matrix4().compose(V(-10 + i * 4, 9, -6 - h1(i, 2) * 10), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.28)), V(1, 1, 1)))); this.beams = new THREE.Mesh(mergeGeometries(L, false), m); this.beams.renderOrder = 8; this.scene.add(this.beams);
  }

  // ---------- פתיחה, תנועה וציור ----------
  /** איפה הבועה עומדת ליד אי */
  dock(id) { const p = this.pos[id]; return V(p.x + (p.x < 0 ? 3.4 : -3.2), p.y + 2.0, p.z + 2.6); }
  open(id, { dive = false } = {}) {
    if (this.isOpen) return; this.build(); const map = this.app.map; map.build(); map.dressTraveler(); this.home = { parent: map.traveler.parent, scale: map.traveler.scale.x }; this.scene.add(map.traveler); map.traveler.scale.setScalar(0.62); map.traveler.rotation.set(0, 0.25, 0);
    this.bubble.material.uniforms.uTint.value.setHex(bubbleColor(this.app)); this.at = this.dock(id); this.sel = id; this.isOpen = true; this.time = 0; this.last = performance.now(); this.fall = dive && !this.app.sm.reducedMotion ? 9 : 0; if (this.fall) gsap.to(this, { fall: 0, duration: 2.6, ease: 'power2.out' });
    const sm = this.app.sm; this.prev = sm.controls.enabled; sm.paused = true; sm.controls.enabled = false; document.getElementById('app').classList.add('map-open', 'deep-open'); this.bind(); this.mark(id); requestAnimationFrame((n) => this.loop(n));
  }
  close() {
    if (!this.isOpen) return; this.isOpen = false; gsap.killTweensOf(this); gsap.killTweensOf(this.at); const t = this.app.map.traveler; this.home.parent.add(t); t.scale.setScalar(this.home.scale); this.unbind?.(); document.getElementById('app').classList.remove('map-open', 'deep-open');
    const sm = this.app.sm; sm.controls.enabled = this.prev !== false; sm.paused = false; sm.resize?.();
  }
  mark(id) { this.halo.position.copy(this.pos[id]).add(V(0, 0.12, 0.4)); }
  goTo(id) { this.sel = id; this.mark(id); const p = this.dock(id); gsap.killTweensOf(this.at); gsap.to(this.at, { x: p.x, y: p.y, z: p.z, duration: this.app.sm.reducedMotion ? 0 : 1.1, ease: 'power2.inOut' }); }
  bind() {
    const el = this.app.sm.renderer.domElement; let st = null; const down = (e) => { e.preventDefault(); e.stopPropagation(); st = [e.clientX, e.clientY]; }, up = (e) => { e.stopPropagation(); if (!st || Math.hypot(e.clientX - st[0], e.clientY - st[1]) > 14) return; st = null; const id = this.pick(e.clientX, e.clientY); if (id) this.onPick?.(id); };
    const key = (e) => { const i = DEEP_IDS.indexOf(this.sel); if (['ArrowRight', 'ArrowUp'].includes(e.key)) this.onPick?.(DEEP_IDS[Math.min(4, i + 1)]); if (['ArrowLeft', 'ArrowDown'].includes(e.key)) this.onPick?.(DEEP_IDS[Math.max(0, i - 1)]); };
    el.addEventListener('pointerdown', down, true); el.addEventListener('pointerup', up, true); document.addEventListener('keydown', key); this.unbind = () => { el.removeEventListener('pointerdown', down, true); el.removeEventListener('pointerup', up, true); document.removeEventListener('keydown', key); };
  }
  pick(cx, cy) {
    const r = this.app.sm.renderer.domElement.getBoundingClientRect(), n = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), ray = new THREE.Raycaster(); ray.setFromCamera(n, this.camera); const hit = ray.intersectObjects(Object.values(this.signs), false)[0]; if (hit) return hit.object.userData.id;
    let best = null, bd = 0.42; for (const id of DEEP_IDS) { const p = this.pos[id].clone().project(this.camera), d = Math.hypot((p.x - n.x) * this.camera.aspect, p.y - n.y); if (d < bd) { bd = d; best = id; } } return best;
  }
  frame() {
    const cv = this.app.sm.renderer.domElement, a = cv.clientWidth / Math.max(1, cv.clientHeight), c = this.camera; if (Math.abs(c.aspect - a) > 0.001) { c.aspect = a; c.updateProjectionMatrix(); }
    // לגובה: כל הרוחב נכנס. לרוחב: מתקרבים, והאי הנבחר נשאר במרכז
    const wide = a > 0.8, k = wide ? 0.82 : Math.max(1, 0.62 / a), low = this.inset || 0, foc = this.pos[this.sel], x = wide ? foc.x * 0.5 : foc.x * 0.1, z = foc.z * 0.13;
    this.eye = this.eye || V(); this.eye.set(0.3 + x, 16.5 * k, 28 * k + 2.5 + z); this.cur = this.cur || this.eye.clone(); this.cur.lerp(this.eye, 0.06); c.position.copy(this.cur); c.position.y += this.fall * 1.6;
    c.lookAt(0.1 + x, 0.6 + this.fall * 1.1 - low * 14, -2.2 + z);
  }
  loop(now) {
    if (!this.isOpen) return; requestAnimationFrame((n) => this.loop(n)); const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)); this.last = now; const t = (this.time += dt), map = this.app.map, m = this._m || (this._m = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), e = this._e || (this._e = new THREE.Euler()), p = this._p || (this._p = V()), s = this._s || (this._s = V());
    this.frame(); const y = this.at.y + this.fall + Math.sin(t * 1.3) * 0.12; map.animatePet(dt, t, false); map.avatar.lookAt(this.camera.position); map.updaters.forEach((f) => f(dt, t)); map.traveler.position.set(this.at.x - 0.05, y - 0.95, this.at.z); const w = Math.sin(t * 2.6) * 0.018; this.bubble.position.set(this.at.x, y, this.at.z); this.bubble.scale.set(1.45 * (1 + w), 1.45 * (1 - w), 1.45 * (1 + w));
    for (let i = 0; i < 40; i++) { const u = (t * (0.16 + h1(i, 9) * 0.1) + h1(i, 1)) % 1, near = i < 22, x = near ? this.at.x + (h1(i, 2) - 0.5) * 1.6 : (h1(i, 2) - 0.5) * 22, z = near ? this.at.z + (h1(i, 3) - 0.5) : 10 - h1(i, 3) * 26, k = (0.05 + h1(i, 4) * 0.13) * Math.min(1, u * 8) * Math.min(1, (1 - u) * 6); this.froth.setMatrixAt(i, m.compose(p.set(x + Math.sin(t * 2 + i) * 0.12, (near ? y + 1.2 : -3) + u * (near ? 5 : 11), z), q.identity(), s.setScalar(k))); } this.froth.instanceMatrix.needsUpdate = true;
    let n = 0; this.schools.forEach(([X, Y, Z, c], g) => { const a = t * 0.16 * (g % 2 ? -1 : 1) + g * 2, R = 1.6 + g * 0.5; for (let i = 0; i < c; i++) { const b = a + (h1(i, g) - 0.5) * 0.9, r = R + (h1(i, g + 8) - 0.5) * 0.9; this.fish.setMatrixAt(n++, m.compose(p.set(X + Math.cos(b) * r, Y + (h1(i, g + 4) - 0.5) * 1.1 + Math.sin(t * 2 + i) * 0.05, Z + Math.sin(b) * r), q.setFromEuler(e.set(0, (g % 2 ? Math.PI : 0) - b + Math.sin(t * 9 + i) * 0.12, 0)), s.setScalar(0.9))); } }); this.fish.instanceMatrix.needsUpdate = true;
    { const a = t * 0.055 + 0.4; this.whale.position.set(Math.cos(a) * 11 - 1, 7.4 + Math.sin(t * 0.4) * 0.3, -19 + Math.sin(a) * 5); this.whale.rotation.set(Math.sin(t * 0.5) * 0.05, -a, 0.06); const b = -t * 0.1 + 1.2; this.turtle.position.set(Math.cos(b) * 5, 4.9 + Math.sin(t * 0.7) * 0.25, -3 + Math.sin(b) * 5); this.turtle.rotation.set(0.12, Math.PI - b, Math.sin(t * 1.4) * 0.09); }
    this.beams.material.opacity = 1; this.beams.position.x = Math.sin(t * 0.15) * 0.8; this.halo.scale.setScalar(2.05 + Math.sin(t * 3) * 0.06); this.app.sm.renderer.render(this.scene, this.camera);
  }
}
/** מערבולת במפת העולם: משטח אחד, הכול בשיידר */
export function whirlMesh() {
  const g = new THREE.RingGeometry(0.02, 1, 64, 26).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, -0.3 * Math.exp(-d * d * 7) - 0.06 * Math.exp(-d * d * 2)); }
  const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec3 q; void main(){ q=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; varying vec3 q; uniform float uT; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float d=length(q.xz), a=atan(q.z,q.x), l=log(d+.03), t=a*3.+l*9.+uT*2.2; float nn=n(vec2(cos(a+uT*.5),sin(a+uT*.5))*d*9.+vec2(l*3.));
        float arm=smoothstep(.35,.95,.5+.5*sin(t+nn*2.2)), fine=smoothstep(.6,1.,.5+.5*sin(t*2.+a*2.+l*16.+nn*3.)); vec3 c=mix(vec3(.01,.13,.24),vec3(.04,.42,.56),smoothstep(.06,.42,d)); c=mix(c,vec3(.35,.86,.86),smoothstep(.45,1.,d)*.55);
        c=mix(c,vec3(.93,1.,1.),arm*(.18+.62*smoothstep(.1,.5,d))*(1.-smoothstep(.72,1.,d)*.55)); c=mix(c,vec3(.8,.98,1.),fine*.35*smoothstep(.12,.4,d)); c+=vec3(.12,.75,.7)*exp(-d*d*90.)*.75; gl_FragColor=vec4(c,smoothstep(1.,.74,d+nn*.09));
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 2.5; return o;
}
