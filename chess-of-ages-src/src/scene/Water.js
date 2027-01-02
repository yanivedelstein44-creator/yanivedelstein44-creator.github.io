/**
 * המים של המשחק, במקום אחד: הים שמסביב לאי (Sea.js), הלגונה (HubLagoon.js) והים של מפת האיים (WorldMap.js)
 * משתמשים באותו חומר. הים מכסה חלק גדול מהמסך, ולכן הכול כאן בנוי כדי שפיקסל אחד יעלה מעט:
 *  - משיכות גל, רשפי שמש, סדקי לבה, ריצוד וגושי קרח אפויים פעם אחת לטקסטורה קטנה שחוזרת על עצמה (256×256) ונדגמים
 *    פעמיים — במקום חישוב רעש עם sin בכל פיקסל. המיפמאפ מעלים לבד פרטים רחוקים, ולכן אין "שלג" ואין הבהוב.
 *  - מים רדודים וקצף נקראים ממפת מרחק קטנה (ShoreMap) שנאפית כשהחוף משתנה, ולכן הם עוקבים אחרי החוף האמיתי.
 *  - צבע, השתקפות שמיים, אובך ורצועת השמש מחושבים בקודקודים.
 *  - הצבעים מגיעים מוכנים לתצוגה (displayColor), והפיקסל לא מחשב מיפוי גוונים ו-sRGB.
 *  - אטום, ומצויר אחרי כל מה שעומד עליו ולפני השמיים (SEA_ORDER / SKY_ORDER): ים שמוסתר מאחורי יבשה לא מחושב.
 */
import * as THREE from 'three';
import { FROST, FROST_GLSL } from './Frost.js';

/** סדר הציור בתוך האטומים: קודם האיים והמבנים, אחריהם המים, ובסוף השמיים */
export const SEA_ORDER = 90;
export const SKY_ORDER = 100;

const TILE = 256;
const TAU = Math.PI * 2;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const wrap = (i, n) => ((i % n) + n) % n;

// ---------- הטקסטורות האפויות ----------
const spin = (a) => { let t = a | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = (x, y, s) => spin(x * 7919 + y * 104729 + s * 1299709);

/** רעש גרדיאנט מחזורי, עם מחזור נפרד לכל ציר (קווי הגלים מתוחים לרוחב ועדיין מתחברים בלי תפר). בערך ‎-0.7..0.7 */
function flowField(px, py, seed) {
  const gx = new Float32Array(px * py), gy = new Float32Array(px * py);
  for (let j = 0; j < py; j++) for (let i = 0; i < px; i++) { const a = rnd(i, j, seed) * TAU; gx[j * px + i] = Math.cos(a); gy[j * px + i] = Math.sin(a); }
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const x0 = wrap(xi, px), x1 = (x0 + 1) % px, y0 = wrap(yi, py) * px, y1 = wrap(yi + 1, py) * px;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = gx[y0 + x0] * fx + gy[y0 + x0] * fy, b = gx[y0 + x1] * (fx - 1) + gy[y0 + x1] * fy;
    const c = gx[y1 + x0] * fx + gy[y1 + x0] * (fy - 1), d = gx[y1 + x1] * (fx - 1) + gy[y1 + x1] * (fy - 1);
    return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
  };
}

const tiles = {};
let common = null; // R ו-A זהים בשתי הטקסטורות: נאפים פעם אחת
function commonNoise() {
  if (common) return common;
  common = new Uint8Array(TILE * TILE * 2);
  const bend = flowField(2, 3, 71), broad = flowField(3, 5, 73), mid = flowField(7, 11, 79), fine = flowField(15, 19, 23), finer = flowField(37, 41, 61);
  for (let y = 0, k = 0; y < TILE; y++) for (let x = 0; x < TILE; x++, k += 2) {
    const u = x / TILE, v = y / TILE, w = bend(u * 2, v * 3) * 0.12;
    common[k] = 255 * clamp01(0.48 + broad((u + w) * 3, (v + w) * 5) * 0.9 + mid((u - w) * 7, v * 11) * 0.4);
    common[k + 1] = 255 * clamp01(0.5 + fine(u * 15, v * 19) * 0.88 + finer(u * 37, v * 41) * 0.42);
  }
  return common;
}

/** R — כתמי גוון רחבים, A — רעש עדין (קצה קרוע לקצף); G ו-B לפי הסוג: pixel(u, v, k) ממלאת את out */
const out = [0, 0];
function tile(key, pixel) {
  if (tiles[key]) return tiles[key];
  const data = new Uint8Array(TILE * TILE * 4), base = commonNoise();
  for (let y = 0, k = 0; y < TILE; y++) for (let x = 0; x < TILE; x++, k++) {
    pixel(x / TILE, y / TILE, k);
    data[k * 4] = base[k * 2];
    data[k * 4 + 1] = 255 * clamp01(out[0]);
    data[k * 4 + 2] = 255 * clamp01(out[1]);
    data[k * 4 + 3] = base[k * 2 + 1];
  }
  const t = new THREE.DataTexture(data, TILE, TILE, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return (tiles[key] = t);
}

/** מטביע צורה קטנה במאגר שחוזר על עצמו: shape(dx, dy) → עוצמה, סביב (cx, cy) */
function stamp(buf, cx, cy, rx, ry, shape) {
  const x0 = Math.round(cx), y0 = Math.round(cy);
  for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
    const v = shape(x0 + i - cx, y0 + j - cy), k = wrap(y0 + j, TILE) * TILE + wrap(x0 + i, TILE);
    if (v > buf[k]) buf[k] = v;
  }
}

/** משיכת מכחול אחת של גל: קשת שטוחה שמתחדדת בקצוות, חזית חדה בצד הרחוק וגב שנמוג לכיוון המצלמה */
function stroke(buf, cx, cy, half, bend, tilt, power) {
  const c = Math.cos(tilt), s = Math.sin(tilt), rx = Math.ceil(half) + 1;
  stamp(buf, cx, cy, rx, Math.ceil(bend + half * Math.abs(s)) + 6, (dx, dy) => {
    const u = (dx * c + dy * s) / half, taper = 1 - u * u;
    if (taper <= 0) return 0;
    const v = dy * c - dx * s - bend * u * u, k = v < 0 ? 1 + v / 0.9 : 1 - v / (0.9 + 3.6 * taper);
    return k <= 0 ? 0 : power * Math.sqrt(taper) * (v < 0 ? k : k * k);
  });
}

/** גלים: G — משיכות גל, B — רשפים קטנים לרצועת השמש, בקבוצות */
function wavesTile() {
  const lines = new Float32Array(TILE * TILE), glint = new Float32Array(TILE * TILE), COLS = 4, ROWS = 8;
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = (n) => rnd(i, n, 17), row = Math.floor(i / COLS);
    if (r(1) < 0.16) continue;
    const cx = ((i % COLS) + (row % 2) * 0.5 + 0.2 + 0.6 * r(2)) * (TILE / COLS), cy = (row + 0.2 + 0.6 * r(3)) * (TILE / ROWS);
    const half = 9 + 15 * r(4) * r(4), bend = half * (0.1 + 0.14 * r(5)), tilt = (r(6) - 0.5) * 0.4, power = 0.5 + 0.5 * r(7);
    stroke(lines, cx, cy, half, bend, tilt, power);
    if (r(8) < 0.55) stroke(lines, cx + (r(9) - 0.5) * half, cy + 6 + 3 * r(10), half * 0.5, bend * 0.5, tilt * 0.5, power * 0.55); // גל קטן שהולך אחריו
  }
  for (let i = 0; i < 20; i++) {
    const gx = ((i % 4) + rnd(i, 1, 5)) * (TILE / 4), gy = (Math.floor(i / 4) + rnd(i, 2, 5)) * (TILE / 5), n = 4 + Math.floor(rnd(i, 3, 5) * 9);
    for (let k = 0; k < n; k++) {
      const r = (m) => rnd(i * 16 + k, m, 7), w = 1.6 + 2.8 * r(1) * r(1), h = 0.8 + 0.5 * r(2), p = 0.5 + 0.5 * r(3);
      stamp(glint, gx + (r(4) + r(5) - 1) * 32, gy + (r(6) + r(7) - 1) * 16, 5, 2, (dx, dy) => p * (1 - (dx / w) ** 2 - (dy / h) ** 2));
    }
  }
  return tile('waves', (u, v, k) => { out[0] = lines[k]; out[1] = glint[k]; });
}

/** תאים: G — מרחק מהקצה (סדקי לבה / רשת אור על החול / רווח בין גושי קרח), B — מספר אקראי לכל תא */
function cellsTile() {
  const N = 6, wx = flowField(4, 4, 31), wy = flowField(4, 4, 37), pts = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([0.12 + rnd(i, j, 41) * 0.76, 0.12 + rnd(i, j, 43) * 0.76, rnd(i, j, 47)]);
  return tile('cells', (u, v) => {
    const X = (u + wx(u * 4, v * 4) * 0.055) * N, Y = (v + wy(u * 4, v * 4) * 0.055) * N, xi = Math.floor(X), yi = Math.floor(Y);
    let f1 = 9, f2 = 9, id = 0;
    for (let j = yi - 1; j <= yi + 1; j++) for (let i = xi - 1; i <= xi + 1; i++) {
      const p = pts[wrap(j, N) * N + wrap(i, N)], d = Math.hypot(i + p[0] - X, j + p[1] - Y);
      if (d < f1) { f2 = f1; f1 = d; id = p[2]; } else if (d < f2) f2 = d;
    }
    out[0] = (f2 - f1) * 1.25;
    out[1] = id;
  });
}

/** הרעש האפוי של הגלים, גם לערפילית של השמיים (R — כתמים רחבים, A — רעש עדין) */
export const skyNoise = () => wavesTile();

// ---------- מפת חוף ----------
/** טווח המרחקים שנשמר במפה (יחידות חוף): מ-UNDER‎- (מתחת ליבשה) ועד RANGE-UNDER בים הפתוח */
const RANGE = 14, UNDER = 2;
/** עד איזה מרחק מהחוף (יחידות חוף) המים מושפעים ממנו */
export const SHORE_REACH = RANGE - UNDER;

export class ShoreMap {
  constructor(res) {
    this.res = res;
    this.dist = new Float32Array(res * res);
    const t = (this.texture = new THREE.DataTexture(new Uint8Array(res * res), res, res, THREE.RedFormat));
    t.magFilter = t.minFilter = THREE.LinearFilter;
    /** לשיידר: מרכז, 1 חלקי הצלע, והרדיוס שבו מתחיל הים העמוק */
    this.rect = new THREE.Vector4(0, 0, 1, 40);
  }

  begin(size, cx = 0, cz = 0) { this.size = size; this.cx = cx; this.cz = cz; this.dist.fill(1e3); return this; }

  /** מוסיף יבשה: fn(x, z) מחזירה מרחק מהחוף ביחידות חוף (שלילי = על היבשה), ונבדקת רק בריבוע שמסביב ל-(x, z) */
  land(x, z, half, fn) {
    const { res, size, dist } = this, s = size / res, x0 = this.cx - size / 2, z0 = this.cz - size / 2;
    const i0 = Math.max(0, Math.floor((x - half - x0) / s)), i1 = Math.min(res - 1, Math.ceil((x + half - x0) / s));
    const j0 = Math.max(0, Math.floor((z - half - z0) / s)), j1 = Math.min(res - 1, Math.ceil((z + half - z0) / s));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = fn(x0 + (i + 0.5) * s, z0 + (j + 0.5) * s), k = j * res + i;
      if (d < dist[k]) dist[k] = d;
    }
    return this;
  }

  end(openSea) {
    const out = this.texture.image.data;
    for (let k = 0; k < out.length; k++) out[k] = 255 * clamp01((this.dist[k] + UNDER) / RANGE);
    this.texture.needsUpdate = true;
    this.rect.set(this.cx, this.cz, 1 / this.size, openSea);
    return this;
  }
}

// ---------- צבע ----------
const ACES_IN = new THREE.Matrix3(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777);
const ACES_OUT = new THREE.Matrix3(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602);
const _v = new THREE.Vector3();
/** הצבע כפי שהרנדרר היה מציג אותו: אותה עקומת ACES של SceneManager ואז sRGB. לאובך, שחייב להתלכד עם השמיים שבאופק */
export function tonemapped(color, exposure) {
  _v.set(color.r, color.g, color.b).multiplyScalar(exposure / 0.6).applyMatrix3(ACES_IN);
  const fit = (x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081);
  _v.set(fit(_v.x), fit(_v.y), fit(_v.z)).applyMatrix3(ACES_OUT);
  return displayColor(new THREE.Color(clamp01(_v.x), clamp01(_v.y), clamp01(_v.z)));
}
const ACES_IN_INV = ACES_IN.clone().invert(), ACES_OUT_INV = ACES_OUT.clone().invert();
/** ההפך מ-tonemapped: איזה צבע ליניארי לשלוח לרנדרר כדי שעל המסך ייצא color */
export function untonemap(color, exposure) {
  const top = Math.max(color.r, color.g, color.b, 0.86) / 0.86; // בהיר מדי: מכהים בלי לאבד גוון
  _v.set(color.r / top, color.g / top, color.b / top).applyMatrix3(ACES_OUT_INV);
  const inv = (y) => { y = Math.min(0.95, Math.max(0, y)); const a = 1 - 0.983729 * y, b = 0.0245786 - 0.432951 * y, c = -0.000090537 - 0.238081 * y; return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); };
  _v.set(inv(_v.x), inv(_v.y), inv(_v.z)).applyMatrix3(ACES_IN_INV).multiplyScalar(0.6 / exposure);
  return new THREE.Color(Math.max(0, _v.x), Math.max(0, _v.y), Math.max(0, _v.z));
}
/** צבע ליניארי → ערכי תצוגה (מה שנכתב למסך) */
export const displayColor = (color) => new THREE.Color(clamp01(color.r), clamp01(color.g), clamp01(color.b)).convertLinearToSRGB();

// ---------- החומר ----------
const VERT = /* glsl */`
uniform vec4 uLayerA, uLayerB, uShoreRect;
uniform vec3 uDeep, uMid, uSky, uHaze, uHazeSun, uHazeDisc, uSunDir;
uniform float fogNear, fogFar;
#ifdef TINT
attribute vec4 tint;
#endif
varying vec4 vUv, vCol;
varying vec2 vShore, vSun;
#ifdef LOW
varying float vSwell;
#endif
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec2 p = w.xz;
  vUv = vec4(p * uLayerA.x + uLayerA.yz, mat2(0.84, 0.542, -0.542, 0.84) * p * uLayerB.x + uLayerB.yz);
  vShore = (p - uShoreRect.xy) * uShoreRect.z + 0.5;
  vec3 v = cameraPosition - w.xyz;
  float dist = length(v);
  v /= dist;
  // בהיר ליד האי ועמוק בחוץ, עם כתמי אור וצל גדולים כמו צל של עננים
  vec3 c = mix(uMid, uDeep, smoothstep(uShoreRect.w, uShoreRect.w * 2.6, length(p - uShoreRect.xy)));
#ifdef TINT
  c = mix(c, tint.rgb, tint.a);
#endif
  float swell = sin(p.x * uLayerB.x * 1.3 + 2.0 * sin(p.y * uLayerB.x)) * sin(p.y * uLayerB.x * 1.1 + 1.3);
  c *= 1.0 + 0.07 * swell;
#ifdef LOW
  vSwell = 0.5 + 0.32 * swell;
#endif
  float flatness = 1.0 - clamp(v.y, 0.0, 1.0);
  c = mix(c, uSky, uLayerA.w * flatness * flatness * flatness);
  // באופק הים נמס אל צבע השמיים, כולל הזוהר שמתחת לשמש: אותו חישוב של השמיים, על קו האופק (שמש גבוהה כמעט לא מאירה אותו)
  float haze = smoothstep(fogNear, fogFar, dist);
  float toSun = max(dot(normalize(-v.xz), uSunDir.xz), 0.0);
  vCol = vec4(mix(c, uHaze + uHazeSun * pow(toSun, 9.0) + uHazeDisc * pow(toSun, 90.0), haze), 1.0 - haze);
  vSun.x = pow(max(normalize(v + uSunDir).y, 0.0), 40.0); // רצועת השמש (או הירח)
  vSun.y = max(vSun.x, uLayerB.w);                        // הרשפים: ברצועה, ובים של לילה — כוכבים על כל המים
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */`
uniform sampler2D uTile, uShore;
uniform vec3 uShallow, uFoam, uCrest, uGlint;
uniform vec4 uWave;
varying vec4 vUv, vCol;
varying vec2 vShore, vSun;
#ifdef LOW
varying float vSwell;
#endif
void main() {
#ifdef LOW
  vec4 a = texture2D(uTile, vUv.xy), b = vec4(vSwell); // במקום הדגימה השנייה: גל רחב מהקודקודים, ששובר את החזרה של הדוגמה
#else
  vec4 b = texture2D(uTile, vUv.zw);
  #if KIND == 2
  vec4 a = texture2D(uTile, vUv.xy + (b.ra - 0.5) * 0.06); // הרעש מעקם את קווי האור: רשת גלית ולא מצולעים
  #else
  vec4 a = texture2D(uTile, vUv.xy);
  #endif
#endif
  float d = texture2D(uShore, vShore).r * ${RANGE.toFixed(1)} - ${UNDER.toFixed(1)};
  float n = a.r + b.r - 1.0;
  // מדף רדוד: שני מדרגות צבע עם קצה גלי ומעבר רך ביניהן, כמו קרקעית שיורדת — ולא זוהר סביב האי
  float e = d + n * 2.2;
  float shelf = clamp(1.0 - e * 0.11, 0.0, 1.0);
  shelf = 0.4 * shelf * shelf + 0.28 * clamp(3.6 - e * 0.8, 0.0, 1.0) + 0.24 * clamp(1.9 - e, 0.0, 1.0);
#if KIND == 1
  // לבה: קרום כהה בלוחות גדולים, והחום מתרכז באזורים ולא בכל הסדקים
  float heat = clamp(0.12 + n * 1.3 + shelf, 0.0, 1.0) * uWave.w;
  float glow = clamp(1.0 - a.g * 2.6, 0.0, 1.0), core = clamp(1.0 - a.g * 9.0, 0.0, 1.0);
  vec3 c = vCol.rgb * (0.55 + 0.9 * b.a) + uShallow * (glow * glow * heat * 0.75 + shelf * 0.35) + uFoam * (core * heat);
#else
  vec3 c = mix(vCol.rgb * (1.0 + n * 0.12), uShallow, shelf);
  #if KIND == 2
  // קרקעית: רשת אור רכה שזזה על החול ומתחזקת איפה שהשכבה השנייה מתכנסת. אין כאן פני מים, ולכן גם לא קצף
  float net = clamp(1.0 - a.g * 2.6, 0.0, 1.0);
  c += uCrest * (net * net * (0.35 + 1.5 * clamp(1.0 - b.g * 1.6, 0.0, 1.0)));
  #else
    #if KIND == 0
  // קווי גל בקבוצות, ורצועת שמש: ברק מפוספס רך שנשאר גם רחוק, ומעליו רשפים קטנים
  c += uCrest * (a.g * clamp(b.r * 3.4 - 1.3, 0.0, 1.0)) + uGlint * (vSun.x * (0.13 + n * 0.2) + vSun.y * a.b * clamp(b.a * 5.0 - 2.0, 0.0, 0.9));
    #else
  // קרח: גושים בודדים. באזור דליל הגוש קטן יותר עד שהוא נעלם, ומתחת לשפה שלו רואים תכלת
  float ice = (a.g - max(0.09, 1.2 - a.b * 0.62 - b.r * 0.9)) * 9.0;
  c = mix(c + uGlint * (vSun.x * 0.13), uShallow, clamp(ice + 0.9, 0.0, 1.0) * 0.55);
  c = mix(c, uFoam * (0.88 + 0.16 * b.a), clamp(ice, 0.0, 1.0));
    #endif
  // קצף: קו דק שנצמד לחוף ונושם, וגל אחד שמתגלגל אליו מהים ודועך. הקצה קרוע לפי הרעש העדין
  e = d + (a.a + b.a - 1.0) * 1.1;
  // הקצף נקרע ומתעבה לאורך החוף לפי הרעש, ומתפוגג אל המים במקום פס אחיד
  float tear = smoothstep(0.22, 0.72, b.a);
  float foam = max(clamp(1.15 - abs(e - uWave.x) * mix(3.4, 1.3, tear), 0.0, 1.0) * (0.3 + 0.7 * tear), clamp(1.0 - abs(e - uWave.y) * 1.5, 0.0, 1.0) * uWave.z * b.a * 0.8);
  c = mix(c, uFoam, foam * foam * (3.0 - 2.0 * foam) * 0.82);
  #endif
#endif
  gl_FragColor = vec4(mix(vCol.rgb, c, vCol.a), 1.0);
  ${FROST_GLSL}
}`;

const KIND = { water: 0, night: 0, lava: 1, bed: 2, ice: 3 };
/** איזה סוגים חולקים את אותה תוכנית ציור */
export const waterProgram = (kind) => KIND[kind];

/** הערכים שכל המים של אותה סצנה חולקים. scale: כמה יחידות עולם מכסה הטקסטורה בכל אחת משתי השכבות */
export function waterUniforms({ shore, scale = [15, 47], reflect = 0.75 }) {
  const C = () => ({ value: new THREE.Color() });
  return {
    uShore: { value: shore.texture }, uShoreRect: { value: shore.rect },
    uLayerA: { value: new THREE.Vector4(1 / scale[0], 0, 0, reflect) }, uLayerB: { value: new THREE.Vector4(1 / scale[1], 0, 0, 0) },
    uWave: { value: new THREE.Vector4(0, 0, 0, 1) }, uSunDir: { value: new THREE.Vector3(0.4, 0.55, -0.7).normalize() },
    uDeep: C(), uMid: C(), uSky: C(), uHaze: C(), uHazeSun: C(), uHazeDisc: C(), uShallow: C(), uFoam: C(), uCrest: C(), uGlint: C(),
    fogColor: C(), fogNear: { value: 1 }, fogFar: { value: 2000 }, // three ממלא אותם מהערפל של הסצנה
  };
}

export function waterMaterial(uniforms, { kind = 'water', tint = false, low = false } = {}) {
  const k = KIND[kind];
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uFrost: { value: FROST }, uTile: { value: k === 0 ? wavesTile() : cellsTile() } },
    defines: { KIND: k, ...(tint ? { TINT: '' } : {}), ...(low ? { LOW: '' } : {}) },
    vertexShader: VERT, fragmentShader: FRAG, fog: true, toneMapped: false,
  });
}

/** איכות נמוכה: דגימה אחת של הטקסטורה במקום שתיים */
export function setWaterLow(material, low) {
  if (low === ('LOW' in material.defines)) return;
  if (low) material.defines.LOW = ''; else delete material.defines.LOW;
  material.needsUpdate = true;
}

const frac = (x) => x - Math.floor(x);
/** תנועת המים. ההיסטים נשארים בין 0 ל-1 כדי שהדיוק לא יישחק אחרי שעה של משחק */
export function flowWater(u, time, speed = 1) {
  const t = time * speed, A = u.uLayerA.value, B = u.uLayerB.value, k = frac(time / 7.5);
  A.y = frac(t * 0.006); A.z = frac(t * 0.019);
  B.y = frac(-t * 0.0085); B.z = frac(t * 0.0055);
  u.uWave.value.set(0.35 + 0.25 * Math.sin(time * 0.9), 0.4 + 3.4 * (1 - k), Math.sin(k * Math.PI), 0.86 + 0.14 * Math.sin(time * 1.3));
}

/** רשת טבעות אופקית: צפופה עד הרדיוס dense ודלילה ממנו עד האופק (שם הכול כבר אובך). r0 > 0 משאיר חור מתחת לאי */
export function ringGrid(r0, r1, segments, step, growth, dense) {
  const radii = [r0];
  for (let r = r0, s = step; r < r1; s *= r < dense ? growth : 1.6) { r = Math.min(r1, r + s); radii.push(r); }
  const pos = [], idx = [];
  radii.forEach((r) => { for (let i = 0; i < segments; i++) { const a = (i / segments) * TAU; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } });
  for (let k = 0; k < radii.length - 1; k++) for (let i = 0; i < segments; i++) {
    const a = k * segments + i, b = k * segments + ((i + 1) % segments), c = a + segments, d = b + segments;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
