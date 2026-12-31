/**
 * הקרקע של כל אי, במשטח אחד: אחו, רחבה עם אבן שפה, שביל וחוף — במקום ריבוע רצפה שמונח על דשא.
 * פיקסל אחד = שלוש דגימות וקצת חשבון (בלי ברק, בלי השתקפות ובלי אורות נקודתיים), עם הצל החי:
 *  - מרקם האחו ומרקם הרצפה חוזרים על עצמם, ולכן הם חדים גם מקרוב.
 *  - גבול הרחבה מחושב כמרחק מצורה, ולכן הוא חד בכל זום, והרעש של האחו שובר אותו.
 *  - "תמונת הצבע" (256×256, נאפית כשנכנסים לאי) מחזיקה רק מה שרך ממילא: צל מגע מתחת ללוח ולמבנים, זוהר של אש,
 *    כתמי צבע, השביל והחוף.
 */
import * as THREE from 'three';
import { fbm } from './kit.js';
import { matte } from './Surfaces.js';

const TAU = Math.PI * 2;
const PAINT = 256, SPAN = 58; // כמה יחידות עולם מכסה תמונת הצבע
/** מיקום בעולם → מיקום בתמונת הצבע (לשיידרים אחרים שקוראים אותה) */
export const PAINT_SCALE = (1 / SPAN).toFixed(6);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- מרקמים ----------
function dataTexture(data, size, srgb = true) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
/** מצייר את אותה צורה גם מעבר לקצוות, כדי שהמרקם יתחבר בלי תפר */
const wrapDraw = (s, r, x, y, fn) => { for (const dx of [0, s, -s]) for (const dy of [0, s, -s]) if (x + dx > -r && x + dx < s + r && y + dy > -r && y + dy < s + r) fn(x + dx, y + dy); };

let turfTex = null;
/** אחו: משיכות מכחול רכות בצבע ניטרלי (האי צובע אותן). A — רעש שמכופף גבולות */
function turf() {
  if (turfTex) return turfTex;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d', { willReadFrequently: true }), r = rng(5);
  x.fillStyle = 'rgb(222,222,216)'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) { const px = r() * S, py = r() * S, R = 16 + r() * 34, l = r() < 0.5; wrapDraw(S, R, px, py, (a, b) => { const g = x.createRadialGradient(a, b, 0, a, b, R); g.addColorStop(0, l ? 'rgba(246,243,226,0.3)' : 'rgba(176,190,186,0.3)'); g.addColorStop(1, 'rgba(200,200,200,0)'); x.fillStyle = g; x.fillRect(a - R, b - R, R * 2, R * 2); }); }
  x.lineCap = 'round';
  for (let i = 0; i < 520; i++) {
    const px = r() * S, py = r() * S, len = 4 + r() * 7, lean = (r() - 0.5) * 5, l = r();
    x.lineWidth = 1.1 + r() * 1.3; x.strokeStyle = l < 0.55 ? `rgba(168,182,172,${0.16 + r() * 0.2})` : `rgba(255,252,232,${0.16 + r() * 0.24})`;
    wrapDraw(S, 14, px, py, (a, b) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + lean * 0.3, b - len * 0.6, a + lean, b - len); x.stroke(); });
  }
  const d = x.getImageData(0, 0, S, S).data, out = new Uint8Array(d);
  for (let y = 0, k = 3; y < S; y++) for (let i = 0; i < S; i++, k += 4) out[k] = 255 * clamp01(0.5 + (fbm(i / S, y / S, 5, 4, 9) - 0.5) * 1.9);
  return (turfTex = dataTexture(out, S));
}

const floors = new Map();
/** מרקם רצפה: draw(ctx, size, rand) בצבע, ו-glow(ctx, size, rand) ללבן על שחור — מה שזוהר */
function floorTexture(key, spec) {
  if (floors.has(key)) return floors.get(key);
  const S = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true }); };
  const x = mk(); spec.draw(x, S, rng(key.length * 97 + 3));
  const out = new Uint8Array(x.getImageData(0, 0, S, S).data);
  if (spec.glowDraw) { const g = mk(); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); spec.glowDraw(g, S, rng(11)); const d = g.getImageData(0, 0, S, S).data; for (let k = 0; k < out.length; k += 4) out[k + 3] = d[k]; } else for (let k = 3; k < out.length; k += 4) out[k] = 0;
  // גרגר עדין וכתמים רחבים, כמו צבע על עץ
  for (let y = 0, k = 0; y < S; y++) for (let i = 0; i < S; i++, k += 4) { const n = 0.93 + 0.14 * fbm(i / S, y / S, 5, 3, 21) + 0.05 * (fbm(i / S, y / S, 64, 1, 4) - 0.5); out[k] = Math.min(255, out[k] * n); out[k + 1] = Math.min(255, out[k + 1] * n); out[k + 2] = Math.min(255, out[k + 2] * n); }
  const t = dataTexture(out, S);
  floors.set(key, t);
  return t;
}

const shade = (hex, k, warm = 0) => { const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v, i) => Math.max(0, Math.min(255, Math.round(v * k + (i === 0 ? warm : i === 2 ? -warm : 0))))); return `rgb(${c})`; };
/** אבן אחת: גוף, אור בשפה העליונה וצל בתחתונה */
function slab(x, a, b, w, h, r, hex, k, warm = 0) {
  x.fillStyle = shade(hex, k * 0.8, warm); x.beginPath(); x.roundRect(a, b + 1.5, w, h, r); x.fill();
  x.fillStyle = shade(hex, k * 1.07, warm); x.beginPath(); x.roundRect(a, b, w, h - 1.5, r); x.fill();
  x.fillStyle = shade(hex, k, warm); x.beginPath(); x.roundRect(a + 2, b + 2.5, w - 4, h - 6, r); x.fill();
}
/** אבנים לא סדירות: תאים סביב נקודות עם רווח ביניהם */
function cobbles(x, S, r, hex, gap, n, spread = 0.16) {
  x.fillStyle = shade(gap, 1); x.fillRect(0, 0, S, S);
  const c = S / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const cx = (i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.18) * c, cy = (j + 0.5 + (r() - 0.5) * 0.14) * c, k = 1 - spread + r() * spread * 2, w = (r() - 0.5) * 8, ph = r() * TAU, e = 0.42 + r() * 0.05;
    const blob = (a, b, s, f) => { x.fillStyle = f; x.beginPath(); for (let q = 0; q <= 12; q++) { const t = (q / 12) * TAU, R = c * e * s * (1 + 0.09 * Math.sin(t * 3 + ph) + 0.05 * Math.sin(t * 5 + ph * 2)); x[q ? 'lineTo' : 'moveTo'](a + Math.cos(t) * R * 1.08, b + Math.sin(t) * R); } x.closePath(); x.fill(); };
    wrapDraw(S, c, cx, cy, (a, b) => { blob(a, b + 2, 1, shade(hex, k * 0.76, w)); blob(a, b, 1, shade(hex, k * 1.08, w)); blob(a, b + 1.5, 0.86, shade(hex, k, w)); });
  }
}
function flags(x, S, r, hex, gap, rows, cols, { spread = 0.08, radius = 5, joint = 5, offset = true } = {}) {
  x.fillStyle = shade(gap, 1); x.fillRect(0, 0, S, S);
  const h = S / rows, w = S / cols;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = 1 - spread + r() * spread * 2, wm = (r() - 0.5) * 7, a = (i + (offset && j % 2 ? 0.5 : 0)) * w; for (const d of a + w > S ? [0, -S] : [0]) slab(x, a + d + joint / 2, j * h + joint / 2, w - joint, h - joint, radius, hex, k, wm); }
}

/**
 * הרחבה של כל עידן. half — חצי הרוחב, corner — עיגול הפינה (half = עיגול מלא), rag — כמה הקצה קרוע, edge — חדות הקצה,
 * curb — רוחב אבן השפה וצבעה, tile — כמה יחידות מכסה המרקם, glow — צבע וחוזק מה שזוהר.
 * הרצפה תמיד כהה ורגועה מהמשבצת הבהירה של הלוח.
 */
const FLOORS = {
  1: { half: 10.5, corner: 10.5, rag: 3.4, edge: 1.1, curb: 0, path: 0x7a5638, tile: 7,
    draw(x, S, r) { x.fillStyle = '#76604a'; x.fillRect(0, 0, S, S); for (let i = 0; i < 60; i++) { const a = r() * S, b = r() * S, R = 20 + r() * 50; wrapDraw(S, R, a, b, (p, q) => { const g = x.createRadialGradient(p, q, 0, p, q, R); g.addColorStop(0, r() < 0.5 ? 'rgba(90,70,52,0.45)' : 'rgba(150,126,98,0.35)'); g.addColorStop(1, 'rgba(120,90,60,0)'); x.fillStyle = g; x.fillRect(p - R, q - R, R * 2, R * 2); }); } for (let i = 0; i < 70; i++) { const a = r() * S, b = r() * S, R = 2 + r() * 5; wrapDraw(S, 9, a, b, (p, q) => { x.fillStyle = 'rgba(66,44,28,0.6)'; x.beginPath(); x.ellipse(p, q + 1.5, R * 1.3, R, 0, 0, TAU); x.fill(); x.fillStyle = '#9b8468'; x.beginPath(); x.ellipse(p, q, R * 1.25, R * 0.9, 0, 0, TAU); x.fill(); }); } } },
  2: { half: 11.6, corner: 5.5, rag: 0.1, edge: 14, curb: 0.62, curbColor: 0xe3d8bf, path: 0xc7ad80, tile: 8, draw: (x, S, r) => flags(x, S, r, 0xbda681, 0x8f7a58, 6, 6, { spread: 0.07, offset: false }) },
  3: { half: 11.4, corner: 4.2, rag: 0.25, edge: 12, curb: 0.55, curbColor: 0x8d9198, path: 0x8a7458, tile: 6.4, draw: (x, S, r) => cobbles(x, S, r, 0x777a80, 0x4a4b4e, 9) },
  4: { half: 11.6, corner: 1.6, rag: 0.08, edge: 14, curb: 0.5, curbColor: 0x5c5f66, path: 0x574a40, tile: 6, draw: (x, S, r) => flags(x, S, r, 0x6a5046, 0x3a2e29, 14, 7, { spread: 0.13, radius: 2, joint: 4 }) },
  5: { half: 11.8, corner: 3.2, rag: 0, edge: 16, curb: 0.3, curbColor: 0x2f5f7a, path: 0x1a2a3a, tile: 8.4, glow: [0x2bd8ff, 0.5],
    draw(x, S, r) { flags(x, S, r, 0x26324f, 0x121a30, 4, 4, { spread: 0.1, radius: 10, offset: false }); },
    glowDraw(x, S, r) { x.strokeStyle = '#777'; x.lineWidth = 2.5; for (let i = 0; i < 9; i++) { let a = Math.floor(r() * 4) * S / 4, b = Math.floor(r() * 4) * S / 4; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 2; k++) { if (r() < 0.5) a += S / 4; else b += S / 4; x.lineTo(a, b); } x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, 5, 0, TAU); x.fill(); } } },
  6: { half: 11.5, corner: 11.5, rag: 0.5, edge: 8, curb: 0.6, curbColor: 0x6a6c66, path: 0x9d9078, tile: 6,
    draw(x, S, r) { x.fillStyle = '#a89c84'; x.fillRect(0, 0, S, S); for (let i = 0; i < 3600; i++) { const v = 138 + r() * 52; x.fillStyle = `rgb(${v + 8},${v},${v - 18})`; x.fillRect(r() * S, r() * S, 2.4, 2.4); } const n = 16; for (let j = 0; j < n; j++) { const y0 = (j + 0.5) * S / n; for (const [o, c] of [[0, 'rgba(92,82,64,0.42)'], [5, 'rgba(226,216,192,0.4)']]) { x.strokeStyle = c; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= S; i += 8) x[i ? 'lineTo' : 'moveTo'](i, y0 + o + Math.sin((i / S) * TAU * 2) * 5); x.stroke(); } } } },
  7: { half: 11.7, corner: 2.2, rag: 0.06, edge: 14, curb: 0.7, curbColor: 0x3d5ba0, path: 0xc9a468, tile: 9, draw: (x, S, r) => flags(x, S, r, 0xb99a66, 0x8e7146, 5, 5, { spread: 0.08, radius: 3 }) },
  8: { half: 11.4, corner: 5, rag: 1.5, edge: 3, curb: 0, path: 0x8d99a4, tile: 7.5, draw: (x, S, r) => flags(x, S, r, 0x74808c, 0x9fb0be, 6, 4, { spread: 0.12, radius: 9, joint: 8 }) },
  9: { half: 11.5, corner: 11.5, rag: 0.35, edge: 9, curb: 0.6, curbColor: 0xb9ad93, path: 0xb7ab86, tile: 8, glow: [0x7ff5e6, 0.22],
    draw: (x, S, r) => flags(x, S, r, 0x35807f, 0x1f5a5d, 6, 5, { spread: 0.13, radius: 12 }),
    glowDraw(x, S, r) { x.strokeStyle = '#bbb'; x.lineCap = 'round'; for (let i = 0; i < 30; i++) { const a = r() * S, b = r() * S; x.lineWidth = 2 + r() * 3; const w = 30 + r() * 40, h = (r() - 0.5) * 50; wrapDraw(S, 90, a, b, (p, q) => { x.beginPath(); x.moveTo(p - w, q); x.quadraticCurveTo(p, q + h, p + w, q + h * 0.2); x.stroke(); }); } } },
  10: { half: 11.6, corner: 11.6, rag: 0, edge: 16, curb: 0.42, curbColor: 0xd8b25c, path: 0x4b3a86, tile: 10, glow: [0xffe2b0, 0.7],
    draw(x, S, r) { x.fillStyle = '#322a68'; x.fillRect(0, 0, S, S); for (let i = 0; i < 26; i++) { const a = r() * S, b = r() * S, R = 50 + r() * 80, l = r(); wrapDraw(S, R, a, b, (p, q) => { const g = x.createRadialGradient(p, q, 0, p, q, R); g.addColorStop(0, l < 0.5 ? 'rgba(74,52,140,0.4)' : 'rgba(22,22,62,0.45)'); g.addColorStop(1, 'rgba(30,24,70,0)'); x.fillStyle = g; x.fillRect(p - R, q - R, R * 2, R * 2); }); } },
    glowDraw(x, S, r) { for (let i = 0; i < 150; i++) { const v = 60 + r() * 190; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.arc(r() * S, r() * S, 0.8 + r() * r() * 2.4, 0, TAU); x.fill(); } } },
};
FLOORS.hub = { half: 12.6, corner: 9, rag: 0.1, edge: 14, curb: 0.7, curbColor: 0xe6dcc6, path: 0xc9b48c, tile: 7.2, draw: (x, S, r) => flags(x, S, r, 0xbba888, 0x968263, 6, 6, { spread: 0.07, radius: 4, joint: 4 }) };

const PARS = /* glsl */`
uniform sampler2D uPaint, uTurf, uFloor;
uniform vec3 uGround, uPath, uCurbColor, uGlow;
uniform vec4 uPlaza, uFloorAt;
varying vec2 vGp;
float gGlow;
`;
const MAP = /* glsl */`
  vec4 gPaint = texture2D(uPaint, vGp * ${PAINT_SCALE} + 0.5), gTurf = texture2D(uTurf, vGp * 0.13);
  float gn = gTurf.a - 0.5;
  // מרחק מקצה הרחבה (שלילי = בפנים): ריבוע עם פינות מעוגלות, עד עיגול מלא
  float gd = length(max(abs(vGp) - uPlaza.x + uPlaza.y, 0.0)) - uPlaza.y + gn * uPlaza.z;
  float gIn = clamp(0.5 - gd * uPlaza.w, 0.0, 1.0), gCurb = gIn * clamp(0.5 + (gd + uFloorAt.y) * uPlaza.w, 0.0, 1.0) * uFloorAt.z;
  vec4 gFloor = texture2D(uFloor, vGp * uFloorAt.x);
  vec3 gLand = gTurf.rgb * mix(uGround, uPath, smoothstep(0.38, 0.62, gPaint.a + gn * 0.4));
  diffuseColor.rgb = mix(gLand, mix(gFloor.rgb, uCurbColor * (0.82 + gTurf.g * 0.24), gCurb), gIn) * gPaint.rgb * 2.0;
  gGlow = gFloor.a * gIn * (1.0 - gCurb);
`;

/** מרחק מקצה הרחבה של העידן (שלילי = בתוך הרחבה) */
export function plazaEdge(floor, x, z) { const f = FLOORS[floor]; return Math.hypot(Math.max(Math.abs(x) - f.half + f.corner, 0), Math.max(Math.abs(z) - f.half + f.corner, 0)) - f.corner; }

export class Ground {
  constructor() {
    const C = () => ({ value: new THREE.Color(1, 1, 1) });
    this.data = new Uint8Array(PAINT * PAINT * 4).fill(128);
    this.paint = new THREE.DataTexture(this.data, PAINT, PAINT, THREE.RGBAFormat);
    this.paint.magFilter = this.paint.minFilter = THREE.LinearFilter;
    this.u = {
      uPaint: { value: this.paint }, uTurf: { value: turf() }, uFloor: { value: floorTexture('2', FLOORS[2]) },
      uGround: C(), uPath: C(), uCurbColor: C(), uGlow: C(),
      uPlaza: { value: new THREE.Vector4(11.6, 5.5, 0.1, 14) }, uFloorAt: { value: new THREE.Vector4(1 / 8, 0.6, 1, 0) },
    };
    this.glow = null;
    this.material = matte({}, { key: 'ground', patch: (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGp;').replace('#include <project_vertex>', '#include <project_vertex>\nvGp = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}`).replace('#include <map_fragment>', MAP).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += uGlow * gGlow;');
    } });
    this.set({});
  }

  /** אחו פשוט (איונים, שפת האי) באותו מרקם */
  static turf() { return turf(); }

  /**
   * צובע את האי. floor — מפתח ב-FLOORS (0 = בלי רחבה), radius — רדיוס האי, ground — צבע האחו, sand — צבע החוף,
   * contacts — צל מגע { x, z, w, d, k }, glows — זוהר של אש { x, z, r, color, k }, paths — שבילים { x0, z0, x1, z1, w }
   */
  set({ floor = 0, radius = 27, ground = 0x5d8a3a, sand = null, contacts = [], glows = [], paths = [], seed = 1 } = {}) {
    const f = FLOORS[floor], u = this.u;
    if (f) {
      u.uFloor.value = floorTexture(String(floor), f);
      u.uPlaza.value.set(f.half, f.corner, f.rag, f.edge);
      u.uFloorAt.value.set(1 / f.tile, f.curb, f.curb ? 1 : 0, 0);
      u.uCurbColor.value.set(f.curbColor ?? 0xffffff);
    } else u.uPlaza.value.set(-50, 0, 0, 1);
    this.glow = f?.glow || null;
    u.uGlow.value.set(this.glow?.[0] ?? 0).multiplyScalar(this.glow?.[1] ?? 0);
    u.uPath.value.set(sand ?? f?.path ?? 0xb59a70).lerp(new THREE.Color(f?.path ?? sand ?? 0xb59a70), 0.6);
    this.setColor(ground);
    this.bake({ f, radius, contacts, glows, paths, seed });
  }

  setColor(c) { this.u.uGround.value.set(c).multiplyScalar(1.12); }

  bake({ f, radius, contacts, glows, paths, seed }) {
    const D = this.data, gl = glows.map((g) => ({ ...g, c: new THREE.Color(g.color) })), k = SPAN / PAINT, q = seed * 0.137;
    const board = 5.05;
    for (let j = 0, o = 0; j < PAINT; j++) for (let i = 0; i < PAINT; i++, o += 4) {
      const x = (i + 0.5) * k - SPAN / 2, z = (j + 0.5) * k - SPAN / 2, r = Math.hypot(x, z);
      const n = fbm((i / PAINT + q) % 1, (j / PAINT + q * 1.7) % 1, 5, 3, 13) - 0.5, n2 = fbm((i / PAINT + q * 2) % 1, j / PAINT, 9, 2, 29) - 0.5;
      // כתמי אור וצל רחבים, עם נטייה קלה לחם או לקר
      let v = 1 + n * 0.6 + n2 * 0.3, R = 1 + n2 * 0.4 + n * 0.22, B = 1 - n2 * 0.3;
      // הרחבה בהירה ליד הלוח ומתכהה לשוליים; האחו מתכהה ליד אבן השפה
      if (f) { const e = Math.hypot(Math.max(Math.abs(x) - f.half + f.corner, 0), Math.max(Math.abs(z) - f.half + f.corner, 0)) - f.corner; if (e < 0) v = 1.04 + n * 0.16 + n2 * 0.06 - 0.16 * smooth(-4, -0.4, e); else v *= 1 - 0.3 * Math.exp(-e * 1.5); }
      // צל מגע של במת הלוח
      const bx = Math.max(Math.abs(x) - board, 0), bz = Math.max(Math.abs(z) - board, 0);
      v *= 1 - 0.5 * Math.exp(-Math.hypot(bx, bz) * 1.35);
      for (const c of contacts) { const dx = Math.max(Math.abs(x - c.x) - c.w, 0), dz = Math.max(Math.abs(z - c.z) - c.d, 0), d = dx * dx + dz * dz; if (d < 9) v *= 1 - (c.k ?? 0.42) * Math.exp(-Math.sqrt(d) * 1.7); }
      let g = 1, a = 0;
      for (const p of paths) { const lx = p.x1 - p.x0, lz = p.z1 - p.z0, t = clamp01(((x - p.x0) * lx + (z - p.z0) * lz) / (lx * lx + lz * lz)), d = Math.hypot(x - p.x0 - lx * t + Math.sin(z * 0.55) * 0.5 * (lz ? 1 : 0), z - p.z0 - lz * t); a = Math.max(a, 1 - smooth(p.w * 0.55, p.w * 1.35, d)); }
      a = Math.max(a, smooth(radius * 0.925, radius * 0.985, r + n * 2.4));
      R *= v; g *= v; B *= v;
      for (const s of gl) { const d2 = (x - s.x) ** 2 + (z - s.z) ** 2, e = (s.k ?? 0.8) * Math.exp(-d2 / (s.r * s.r)); R += e * s.c.r; g += e * s.c.g; B += e * s.c.b; }
      D[o] = 127.5 * Math.min(2, R); D[o + 1] = 127.5 * Math.min(2, g); D[o + 2] = 127.5 * Math.min(2, B); D[o + 3] = 255 * a;
    }
    this.paint.needsUpdate = true;
  }

  update(t) { if (this.glow) this.u.uGlow.value.set(this.glow[0]).multiplyScalar(this.glow[1] * (0.85 + 0.15 * Math.sin(t * 1.1))); }
}
