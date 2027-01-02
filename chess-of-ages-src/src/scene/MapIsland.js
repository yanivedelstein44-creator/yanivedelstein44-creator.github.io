/**
 * האיים של מפת העולם: תבליט אמיתי בתוך אותו קו חוף — חוף חול משופע במקומות מוגנים, צוקי סלע במקומות גלויים,
 * רכס בצד האחורי (מאחורי המונומנט), כתמי יער ואחו, ועצים וסלעים קטנים שנותנים קנה מידה.
 * הכול אפוי בקודקודים ומצויר בחומר מט אחד עם טקסטורת רעש אחת: פחות עבודה לפיקסל מהחומר הקודם.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { islandDef, isPremium, regionOf, HUB_ID } from '../config/Islands.js';
import { shapeSeed } from '../config/HomeIsles.js';
import { matte } from './Surfaces.js';

const TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const hash = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(ix, iy, s) * (1 - u) + hash(ix + 1, iy, s) * u) * (1 - v) + (hash(ix, iy + 1, s) * (1 - u) + hash(ix + 1, iy + 1, s) * u) * v;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 5) * 0.3 + noise(x * 4.3, y * 4.3, s + 9) * 0.15;
const ridged = (x, y, s) => 1 - Math.abs(fbm(x, y, s) * 2 - 1);

// ---------- סוגי איים, לפי איים אמיתיים ----------
/**
 * rock — צבע הסלע; pat — דוגמת הסלע: 0 שכבות אופקיות, 1 עמודי בזלת, 2 גיר מחורץ מלמעלה למטה, 3 קרח ושברים;
 * soil — מה מכסה את הקרקע: 0 עשב, 1 גלי חול, 2 שלג, 3 לבה קרושה, 4 משטח מלאכותי;
 * relief / cliff / trees / tree — כמה הררי, כמה צוקי, כמה צמחייה ואיזו.
 */
export const LANDS = {
  staffa: { rock: 0x4a484c, pat: 1, soil: 0, relief: 0.55, cliff: 0.68, trees: 0.7, tree: 'pine' }, // סטאפה, סקוטלנד: עמודי בזלת ואחו
  skye: { rock: 0x6d6a63, pat: 0, soil: 0, relief: 0.66, cliff: 0.58, trees: 0.9, tree: 'pine' }, // סקאי: שכבות אבן ורכס ירוק
  santorini: { rock: 0xb79a80, pat: 0, soil: 0, relief: 0.5, cliff: 0.62, trees: 0.8, tree: 'leaf' }, // סנטוריני / קפרי: גיר בהיר בשכבות
  phiphi: { rock: 0xa09a8a, pat: 2, soil: 0, relief: 0.8, cliff: 0.55, trees: 1.6, tree: 'leaf' }, // פי פי, תאילנד: מצוקי גיר מחורצים וג'ונגל
  corsica: { rock: 0xb08a74, pat: 0, soil: 0, relief: 0.46, cliff: 0.42, trees: 1.1, tree: 'leaf' }, // קורסיקה / סיישל: גרניט ורדרד
  miyajima: { rock: 0x77746e, pat: 2, soil: 0, relief: 0.6, cliff: 0.44, trees: 1.4, tree: 'pine' }, // מיאג'ימה, יפן: אורנים על סלע אפור
  hormuz: { rock: 0xa8623e, pat: 0, soil: 1, relief: 0.6, cliff: 0.5, trees: 0.2, tree: 'palm' }, // הורמוז / סוקוטרה: סלע אדום מפוספס
  sinai: { rock: 0xc79c6a, pat: 0, soil: 1, relief: 0.42, cliff: 0.36, trees: 0.35, tree: 'palm' }, // חוף ים סוף: אבן חול ודקלים
  borabora: { rock: 0x5e5a50, pat: 2, soil: 0, relief: 0.75, cliff: 0.22, trees: 1.1, tree: 'palm' }, // בורה בורה: חוף רחב והר בזלת
  svalbard: { rock: 0x59616b, pat: 0, soil: 2, relief: 0.75, cliff: 0.5, trees: 0.35, tree: 'pine' }, // סוואלברד: שלג מעל סלע כהה
  iceberg: { rock: 0xa9cbe0, pat: 3, soil: 2, relief: 0.7, cliff: 0.7, trees: 0, tree: 'pine' }, // קרחון
  surtsey: { rock: 0x34302f, pat: 1, soil: 3, relief: 0.75, cliff: 0.62, trees: 0.05, tree: 'pine' }, // סורטסיי: הר געש צעיר
  battery: { rock: 0x55595f, pat: 0, soil: 0, relief: 0.35, cliff: 0.66, trees: 0.5, tree: 'leaf' }, // אי תעשייתי: סלע כהה מפיח
  synth: { rock: 0x3a465c, pat: 1, soil: 4, relief: 0.4, cliff: 0.7, trees: 0, tree: 'pine' }, // איים מלאכותיים
};
const BY_CLIMATE = {
  dusk: 'corsica', snow: 'svalbard', snowNight: 'svalbard', aurora: 'svalbard', tundra: 'svalbard', glassIce: 'iceberg', zenith: 'santorini', porcelain: 'santorini',
  rain: 'skye', rainNight: 'battery', fog: 'staffa', storm: 'staffa', stormCloud: 'staffa', rapids: 'skye', jungle: 'phiphi', whisper: 'phiphi', underwater: 'borabora', abyssal: 'borabora', reef: 'borabora',
  desert: 'sinai', golden: 'santorini', wheat: 'santorini', marsDust: 'hormuz', geyser: 'hormuz', starDune: 'hormuz', sepia: 'corsica', autumn: 'skye', blossom: 'miyajima', night: 'skye', stars: 'synth', space: 'synth',
  embers: 'surtsey', basalt: 'surtsey', rune: 'surtsey', smog: 'battery', library: 'corsica', clockwork: 'hormuz', magnetic: 'synth', cyberLab: 'synth', vinyl: 'synth', mirror: 'synth', cobweb: 'staffa', mushroom: 'phiphi', candy: 'santorini', cell: 'santorini', hive: 'sinai', toy: 'corsica', ink: 'santorini', marbleDay: 'santorini',
};
/** באקלים "יום" הסוג נקבע לפי העולם: אבן, ים תיכון, אירופה, תעשייה, …, יפן, מצרים, צפון, טרופי */
const BY_WORLD = { 1: 'corsica', 2: 'santorini', 3: 'skye', 4: 'battery', 5: 'synth', 6: 'miyajima', 7: 'sinai', 8: 'staffa', 9: 'borabora', 10: 'santorini' };
export function landOf(id) {
  if (id < -1) return LANDS.borabora;
  if (id === HUB_ID || id < 0) return LANDS.corsica;
  const cl = islandDef(id)?.era?.climate || 'day';
  return LANDS[BY_CLIMATE[cl] || BY_WORLD[regionOf(id)] || 'corsica'];
}
const COLD = new Set(['snow', 'snowNight', 'aurora', 'glassIce', 'tundra', 'zenith', 'porcelain']);

// ---------- צורת האי (משותפת למפה, לאי עצמו ולקו החוף של המים) ----------
export const isleSeed = (id) => 1.7 + shapeSeed(id) * 2.39996;
/** קו החוף של אי (לפני סיבוב ומתיחה): רדיוס לכל זווית */
export function isleCoast(id) {
  id = shapeSeed(id);
  const seed = isleSeed(id);
  const amp = [0.1 + ((id * 7) % 5) * 0.025, 0.05 + ((id * 11) % 4) * 0.02, 0.03 + ((id * 13) % 3) * 0.015]; // לכל אי קו חוף משלו
  const lobes = [2 + (id % 3), 4 + ((id >> 1) % 3), 7 + (id % 4)];
  return (a) => 1.38 * (1 + amp[0] * Math.sin(a * lobes[0] + seed) + amp[1] * Math.sin(a * lobes[1] + seed * 2.1) + amp[2] * Math.sin(a * lobes[2] + seed * 0.7) + 0.022 * Math.sin(a * (11 + (id % 5)) + seed * 3.1) + 0.014 * Math.sin(a * (19 + (id % 3)) + seed * 1.3));
}
/** הסיבוב והמתיחה של אי במפה */
export const isleTurn = (id) => (id < 0 ? 0.4 : id * 1.7);
export const isleStretch = (id) => id < 0 ? [1, 1] : [0.9 + ((id * 29) % 9) * 0.025, 0.9 + ((id * 41) % 9) * 0.025];
export function isleShape(id) { return { id, seed: isleSeed(id), coast: isleCoast(id), turn: isleTurn(id), hub: id === HUB_ID, small: isPremium(id), kind: landOf(id) }; }

/**
 * shape = { id, seed, coast(a), turn, hub, small, kind }.
 * height(lx, lz) מחזיר גובה, ואת המשקלים של סלע / חול / יער בנקודה (במרחב האי, לפני סיבוב ומתיחה).
 */
export function landscape(shape) {
  const { seed, coast, turn, hub, small, kind } = shape, ct = Math.cos(turn), st = Math.sin(turn);
  /** צוק (1) או חוף חול (0) בזווית הזאת. בחזית יותר חוף, מאחור יותר צוק */
  const cliffAt = (a) => {
    const x = Math.cos(a), z = Math.sin(a), back = x * st - z * ct; // 1 = הצד האחורי במפה
    return sm(0.42, 0.62, fbm(x * 1.6 + 7, z * 1.6 + 3, seed) + (kind.cliff - 0.5) * 0.5 + back * 0.14);
  };
  const at = (lx, lz) => {
    const a = Math.atan2(lz, lx), R = coast(a) * 0.9, f = Math.hypot(lx, lz) / R, c = cliffAt(a);
    const back = (lx * st - lz * ct) / 1.3;
    const n = fbm(lx * 2.2 + 11, lz * 2.2 + 4, seed);
    // בצד החוף הקרקע יורדת עד המים; בצד הצוק היא נשארת גבוהה עד הקצה
    const shore = (1 - c) * sm(0.45, 1, f);
    let y = 0.16 + c * 0.1 * sm(0.55, 1, f) + 0.26 * (1 - f * f) - shore * 0.27 + (n - 0.5) * (0.12 * (1 - f * f) + 0.05 * c * f);
    // רכס: רק בטבעת החיצונית ומאחור — הדרך, המטייל והמונומנט נשארים על קרקע ישרה
    const belt = sm(0.5, 0.74, f) * (1 - sm(0.86, 1, f)), rid = ridged(lx * 2.6, lz * 2.6, seed + 3);
    const lift = hub ? 0 : belt * sm(0.05, 0.75, back + (n - 0.5) * 0.5) * (0.25 + 0.95 * rid * rid) * kind.relief * (small ? 0.7 : 1);
    y += lift;
    const sand = (1 - c) * sm(0.74, 0.97, f + (n - 0.5) * 0.3);
    const rock = Math.max(sm(0.1, 0.3, lift) * (0.55 + 0.45 * rid), c * sm(0.9, 1.04, f + (n - 0.5) * 0.16));
    const wood = sm(0.5, 0.64, fbm(lx * 1.7 + 21, lz * 1.7 + 2, seed + 8)) * (1 - sand) * (1 - rock);
    return { y, f, rock, sand, wood, n, lift };
  };
  return { at, cliffAt };
}

export function islandGeometry(shape) {
  const { coast, seed, small } = shape, L = landscape(shape), SEG = small ? 44 : 76;
  // ---- בסיס: סלע תת-ימי → קו רטוב → חוף משופע, או פני צוק ----
  // [קנה מידה, גובה, בהירות]. קו המים נחתך בגובה ‎-0.25
  const beach = [[1.17, -0.44, 0.7], [1.1, -0.325, 0.85], [1.05, -0.255, 0.95], [1.0, -0.2, 1.0], [0.95, -0.155, 1.0], [0.86, -0.1, 1.0]];
  const cliff = [[1.13, -0.46, 0.4], [1.075, -0.27, 0.5], [1.05, -0.1, 0.8], [1.02, 0.05, 0.92], [0.985, 0.19, 1.05], [0.87, 0.2, 1.0]];
  const NR = beach.length, pos = [], col = [], mix = [], idx = [];
  for (let r = 0; r < NR; r++) for (let i = 0; i < SEG; i++) {
    // קפלי הסלע: בליטות ושקעים אנכיים שנמשכים לכל גובה הצוק, ועוד שבירה קטנה לכל קודקוד
    const a = (i / SEG) * TAU, c = L.cliffAt(a), b = beach[r], k = cliff[r], mid = r > 0 && r < 5 ? 1 : 0;
    const fold = (hash(i, 1, seed) - 0.5) * 0.11 + (hash(i >> 1, 2, seed) - 0.5) * 0.07, chip = (hash(i, r, seed) - 0.5) * 0.045;
    const R = coast(a) * (b[0] + (k[0] - b[0]) * c + (fold + chip) * c * mid * (r === 4 ? 0.6 : 1));
    pos.push(Math.cos(a) * R, b[1] + (k[1] - b[1]) * c + (hash(i, r + 3, seed) - 0.5) * 0.07 * c * mid, Math.sin(a) * R);
    const v = (b[2] + (k[2] - b[2]) * c) * (0.96 + 0.08 * hash(i, r + 7, seed));
    col.push(v, v, v); mix.push(sm(0.25, 0.6, c), 1);
  }
  for (let r = 0; r < NR - 1; r++) for (let i = 0; i < SEG; i++) { const a = r * SEG + i, b = r * SEG + ((i + 1) % SEG); idx.push(a, a + SEG, b, b, a + SEG, b + SEG); }
  const make = (p, c, m, ix) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('land', new THREE.Float32BufferAttribute(m, 2));
    g.setIndex(ix); g.computeVertexNormals(); return g;
  };
  const base = make(pos, col, mix, idx);
  // ---- פני האי ----
  const RINGS = small ? [0.22, 0.45, 0.62, 0.76, 0.89, 1] : [0.18, 0.36, 0.5, 0.61, 0.7, 0.78, 0.86, 0.93, 1], tp = [], tc = [], tm = [], ti = [];
  const put = (x, z) => {
    const p = L.at(x, z); tp.push(x, p.y, z); tm.push(p.rock, p.sand);
    const k = (0.84 + 0.34 * p.n) * (1 - 0.22 * p.wood) * (1 + p.lift * 0.35);
    tc.push(k * (1 - 0.1 * p.wood) * (0.97 + 0.1 * p.n), k, k * (1 - 0.14 * p.wood));
  };
  put(0, 0);
  for (const f of RINGS) for (let i = 0; i < SEG; i++) { const a = ((i + (hash(i, f * 9, seed) - 0.5) * (f < 1 ? 0.5 : 0)) / SEG) * TAU, R = coast(a) * 0.9 * f; put(Math.cos(a) * R, Math.sin(a) * R); }
  // חצאית: שפת הקרקע יורדת אל תוך הצוק, כדי שלא יישאר חריץ בינה לבין הסלע
  const edge = 1 + (RINGS.length - 1) * SEG;
  for (let i = 0; i < SEG; i++) { const v = edge + i; const c = L.cliffAt((i / SEG) * TAU) > 0.3 ? 1 : 0, o = c ? 0.99 : 1.07, k = c ? 0.7 : 1; tp.push(tp[v * 3] * o, tp[v * 3 + 1] - (c ? 0.24 : 0.085), tp[v * 3 + 2] * o); tc.push(k, k, k); tm.push(c, 1); }
  for (let i = 0; i < SEG; i++) ti.push(0, 1 + ((i + 1) % SEG), 1 + i);
  for (let r = 1; r <= RINGS.length; r++) for (let i = 0; i < SEG; i++) { const a = 1 + (r - 1) * SEG + i, b = 1 + (r - 1) * SEG + ((i + 1) % SEG); ti.push(a, b, a + SEG, b, b + SEG, a + SEG); }
  return { base, top: make(tp, tc, tm, ti), land: L };
}

/** צבע הסלע ודוגמתו, וסוג הקרקע — לכל קודקוד, כדי שכל איי המפה יצוירו בקריאה אחת */
export function stoneOf(geo, shape) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 4), b = new Float32Array(n), c = new THREE.Color(shape.kind.rock);
  for (let i = 0; i < n; i++) { a.set([c.r, c.g, c.b, shape.kind.pat], i * 4); b[i] = shape.kind.soil; }
  geo.setAttribute('stone', new THREE.BufferAttribute(a, 4)); geo.setAttribute('soil', new THREE.BufferAttribute(b, 1));
  return geo;
}

/** טקסטורת רעש חוזרת (גוני אפור) — פרטים קטנים של אדמה, עשב וסלע */
let grainTex = null;
function grain() {
  if (grainTex) return grainTex;
  const N = 128, d = new Uint8Array(N * N * 4), per = (x, y, p, s) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (a, b) => hash(((a % p) + p) % p, ((b % p) + p) % p, s); return (h(ix, iy) * (1 - u) + h(ix + 1, iy) * u) * (1 - v) + (h(ix, iy + 1) * (1 - u) + h(ix + 1, iy + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = per(x / 16, y / 16, 8, 1) * 0.4 + per(x / 6.4, y / 6.4, 20, 2) * 0.35 + hash(x, y, 3) * 0.25;
    d.fill(Math.round(v * 255), (y * N + x) * 4, (y * N + x) * 4 + 3); d[(y * N + x) * 4 + 3] = 255;
  }
  grainTex = new THREE.DataTexture(d, N, N); grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping; grainTex.magFilter = THREE.LinearFilter; grainTex.minFilter = THREE.LinearMipmapLinearFilter; grainTex.generateMipmaps = true; grainTex.needsUpdate = true;
  return grainTex;
}
const LAND_V = ['attribute vec2 land; attribute vec4 beach; attribute vec4 stone; attribute float soil; varying vec3 vLand; varying vec2 vMix; varying vec4 vBeach; varying vec4 vStone; varying float vSoil;',
  'vLand = position; vMix = land; vBeach = beach; vStone = stone; vSoil = soil;'];
/**
 * unit — כמה יחידות של המפה שוות יחידה אחת של הרשת (במפה 1, באי עצמו קטן יותר), כדי שהדוגמה תיראה אותו דבר משני הצדדים.
 * הגבולות בין קרקע, חול וסלע נקבעים בפיקסל לפי הרעש, ולכן הם חדים ולא סדירים.
 */
const landF = (unit, sea) => /* glsl */`
  vec3 lp = vLand * ${unit.toFixed(4)};
  vec2 gp = lp.xz + vec2(lp.y * 0.9, lp.y * 1.3);
  float g1 = texture2D(uGrain, gp * 0.33).r, g2 = texture2D(uGrain, gp * 1.1 + 0.37).r, gn = g1 * 0.6 + g2 * 0.4;
  int so = int(vSoil + 0.5), pt = int(vStone.a + 0.5);
  vec3 ground = vColor.rgb;
  if (so == 1) ground *= 0.86 + 0.3 * smoothstep(0.2, 0.8, 0.5 + 0.5 * sin((gp.x * 0.7 + gp.y) * 26.0 + g1 * 9.0)) * (0.5 + g1) * 0.6 + 0.14 * g2;
  else if (so == 2) ground *= mix(vec3(0.74, 0.84, 0.97), vec3(1.06), smoothstep(0.3, 0.6, gn));
  else if (so == 3) { float cr = abs(g1 - 0.5) + abs(g2 - 0.5) * 0.35; ground = mix(ground * (0.45 + 1.0 * g2), vec3(0.75, 0.13, 0.02), smoothstep(0.045, 0.012, cr)); }
  else if (so == 4) { vec2 q = abs(fract(gp * 3.2) - 0.5); ground *= 0.8 + 0.35 * g1 - 0.35 * smoothstep(0.455, 0.49, max(q.x, q.y)); }
  else { ground *= 0.5 + 1.0 * gn; ground = mix(ground, ground * vec3(1.28, 1.12, 0.72), smoothstep(0.56, 0.66, g1) * 0.55); }
  float sandK = smoothstep(0.42, 0.52, vMix.y + (gn - 0.5) * 0.7);
  float wet = smoothstep(${(sea + 0.08).toFixed(3)}, ${(sea + 0.03).toFixed(3)}, lp.y + (g1 - 0.5) * 0.04);
  ground = mix(ground, vBeach.rgb * (0.86 + 0.28 * g2) * (1.0 - 0.34 * wet), sandK);
  float side = atan(lp.z - vLandC.y, lp.x - vLandC.x), band;
  if (pt == 1) { float k = lp.x * 9.0 + lp.z * 9.0 + g1 * 0.8, f = abs(fract(k) - 0.5); band = 0.55 + 0.35 * texture2D(uGrain, vec2(floor(k) * 0.137, 0.3)).r + 0.4 * smoothstep(0.5, 0.36, f) - 0.25; }
  else if (pt == 2) band = texture2D(uGrain, vec2((lp.x - lp.z) * 1.7 + g1 * 0.1, lp.y * 0.25)).r;
  else if (pt == 3) band = 0.75 + 0.5 * smoothstep(0.03, 0.0, abs(g1 - 0.5)) + 0.25 * g2;
  else band = texture2D(uGrain, vec2(lp.y * 1.9 + g1 * 0.12, 0.5 + (lp.x + lp.z) * 0.02)).r;
  vec3 rock = vStone.rgb * vBeach.a * (0.5 + 0.72 * band + 0.5 * (g2 - 0.5)) * (1.0 - 0.4 * wet);
  // טחב על המדפים, חוץ מאיים חשופים
  if (so == 0) rock = mix(rock, vColor.rgb * 0.8, smoothstep(0.6, 0.72, g1) * 0.5);
  float rockK = smoothstep(0.4, 0.5, vMix.x + (gn - 0.5) * 0.6);
  diffuseColor.rgb = mix(ground, rock, rockK);`.replace(/.*float side = .*band;/, '  float band;');
const FACET = 'normal = normalize(mix(normal, normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), rockK));';
export const landPatch = (unit, sea, flat) => (sh) => {
  sh.uniforms.uGrain = { value: grain() };
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${LAND_V[0]}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${LAND_V[1]}`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand; varying vec2 vMix; varying vec4 vBeach; varying vec4 vStone; varying float vSoil; uniform sampler2D uGrain;')
    .replace('#include <color_fragment>', landF(unit, sea)).replace('#include <normal_fragment_maps>', flat ? FACET : '');
};
/** החומר של איי המפה. flat — הסלע בפאות חדות */
export function landMaterial(flat = false) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = landPatch(1, -0.25, flat);
  m.customProgramCacheKey = () => `map-land|${flat}`;
  return m;
}

/** צובע אי: גוון הקרקע (כפול ההצללה שנאפתה), גוון החוף ובהירות הסלע. הערבוב עצמו — בשיידר */
export function paintLand(geo, [from, count], main, sand, dimmed) {
  const col = geo.attributes.color, sh = geo.attributes.shade;
  const bc = (geo.attributes.beach ||= new THREE.BufferAttribute(new Float32Array(col.count * 4), 4));
  for (let v = from; v < from + count; v++) {
    const k = sh.getX(v); col.setXYZ(v, k * main.r, sh.getY(v) * main.g, sh.getZ(v) * main.b);
    bc.setXYZW(v, sand.r * k, sand.g * k, sand.b * k, k * (dimmed ? 0.72 : 1));
  }
  col.needsUpdate = true; bc.needsUpdate = true;
}

// ---------- צמחייה וסלעים ----------
function tinted(geo, hex, lo = 0.62) { // גוון + הצללה מלמטה למעלה
  const g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.computeBoundingBox(); const { min, max } = g.boundingBox, c = new THREE.Color(hex), p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = lo + (1.12 - lo) * ((p.getY(i) - min.y) / (max.y - min.y || 1)); a.set([c.r * k, c.g * k, c.b * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function lump(r, seed, sy = 1) { const g = new THREE.IcosahedronGeometry(r, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.36 * hash(Math.round(p.getX(i) * 50), Math.round(p.getZ(i) * 50) + Math.round(p.getY(i) * 50), seed); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * sy, p.getZ(i) * k); } g.computeVertexNormals(); return g; }
const PLANTS = {
  pine: () => mergeGeometries([tinted(new THREE.ConeGeometry(0.42, 0.75, 6).translate(0, 0.55, 0), 0xffffff, 0.45), tinted(new THREE.ConeGeometry(0.29, 0.66, 6).rotateY(0.5).translate(0, 0.98, 0), 0xffffff, 0.62)]),
  leaf: () => mergeGeometries([tinted(lump(0.4, 1).translate(0, 0.52, 0), 0xffffff, 0.5), tinted(lump(0.29, 2).translate(0.26, 0.74, 0.08), 0xffffff, 0.68)]),
  palm: () => mergeGeometries([tinted(new THREE.CylinderGeometry(0.04, 0.07, 0.95, 4).rotateZ(-0.16).translate(0.07, 0.46, 0), 0xb89468), ...[0, 1, 2, 3, 4].map((i) => tinted(new THREE.ConeGeometry(0.11, 0.62, 3).rotateZ(-1.9).translate(0.29, 0, 0).rotateY(i * 1.257).translate(0.15, 0.95, 0), 0xffffff, 0.6))]),
  rock: () => tinted(lump(0.36, 4, 0.75), 0xffffff, 0.6),
};
const rk = new THREE.Color();
const LEAF = { pine: 0x3c6a3e, leaf: 0x557f38, palm: 0x6f8f3c };

/** list = [{ shape, land, matrix(4x4 של האי), climate, ground }] → ארבע רשתות InstancedMesh לכל המפה */
export function plantIslands(list) {
  const items = { pine: [], leaf: [], palm: [], rock: [] }, v = new THREE.Vector3(), c = new THREE.Color(), grd = new THREE.Color();
  const ranges = {}; for (const k in items) ranges[k] = {};
  for (const { id, shape, land, matrix, climate, ground, clear, size = 1 } of list) {
    for (const k in items) ranges[k][id] = [items[k].length, 0];
    const { kind, seed, coast, small, hub } = shape, want = Math.round((small ? 7 : hub ? 40 : 22) * kind.trees), stones = small ? 2 : 5; let trees = 0, rocks = 0;
    const cold = COLD.has(climate); rk.setHex(kind.rock); grd.setHex(ground);
    for (let k = 0; k < 260 && (trees < want || rocks < stones); k++) {
      const a = hash(k, 1, seed) * TAU, f = 0.25 + 0.68 * Math.sqrt(hash(k, 2, seed)), R = coast(a) * 0.9 * f, x = Math.cos(a) * R, z = Math.sin(a) * R, p = land.at(x, z);
      v.set(x, p.y, z).applyMatrix4(matrix);
      if (clear(v)) continue;
      const s = 0.75 + 0.6 * hash(k, 3, seed), yaw = hash(k, 4, seed) * TAU;
      if (rocks < stones && (p.rock > 0.35 || p.sand > 0.5)) { items.rock.push([v.x, v.y - 0.02, v.z, s * 0.26 * size, yaw, c.copy(rk).lerp(grd, 0.12).offsetHSL(0, 0, (s - 1) * 0.1).getHex()]); rocks++; continue; }
      if (trees >= want || p.rock > 0.5 || p.sand > (kind.tree === 'palm' ? 1 : 0.3) || (p.wood < 0.25 && hash(k, 5, seed) > 0.3)) continue;
      c.setHex(LEAF[kind.tree]).lerp(grd, cold ? 0.5 : 0.22).offsetHSL((s - 1) * 0.03, 0, (hash(k, 6, seed) - 0.5) * 0.07);
      items[kind.tree].push([v.x, v.y - 0.015, v.z, s * (small ? 0.14 : hub ? 0.29 : 0.2) * size, yaw, c.getHex()]); trees++;
    }
    for (const k in items) ranges[k][id][1] = items[k].length - ranges[k][id][0];
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), out = [];
  for (const [k, l] of Object.entries(items)) {
    if (!l.length) continue;
    const im = new THREE.InstancedMesh(PLANTS[k](), mat, l.length);
    l.forEach(([x, y, z, s, a, hex], i) => { im.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s))); im.setColorAt(i, c.setHex(hex)); });
    im.userData.ranges = ranges[k]; // אי → מאיזה מופע וכמה (לצביעה של אי קפוא)
    out.push(im);
  }
  return out;
}

/** אותם צמחים וסלעים, לאי אחד (שפת האי מבפנים). items = [{ type, at, size, yaw, id }] */
export function plantMeshes(items, kind, ground, seed, cold = false) {
  const mat = (plantMeshes.mat ||= matte({ vertexColors: true, flatShading: true }, { key: 'plants' })), c = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), out = [];
  for (const type of ['pine', 'leaf', 'palm', 'rock']) {
    const l = items.filter((x) => x.type === type); if (!l.length) continue;
    const im = new THREE.InstancedMesh(PLANTS[type](), mat, l.length); im.frustumCulled = false;
    l.forEach((x, i) => {
      im.setMatrixAt(i, m4.compose(new THREE.Vector3(...x.at), q.setFromAxisAngle(up, x.yaw), new THREE.Vector3(x.size, x.size, x.size)));
      if (type === 'rock') c.setHex(kind.rock).lerp(ground, 0.12); else c.setHex(LEAF[type]).lerp(ground, cold ? 0.5 : 0.22).offsetHSL(0, 0, (hash(x.id, 6, seed) - 0.5) * 0.07);
      im.setColorAt(i, c);
    });
    out.push(im);
  }
  return out;
}

/** ענן ציורי שתמיד פונה למצלמה (הערפל שעל איים שעוד לא נפתחו) — ציור אחד לכל המפה */
export function cloudInstances(map, count) {
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.55, fog: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = viewMatrix * modelMatrix * vec4(instanceMatrix[3].xyz, 1.0);
      mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)) * vec2(2.7, 3.2);
      gl_Position = projectionMatrix * mvPosition;`);
  };
  m.customProgramCacheKey = () => 'map-cloud';
  return new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, count);
}
