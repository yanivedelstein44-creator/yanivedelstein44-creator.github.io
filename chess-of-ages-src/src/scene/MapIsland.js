/**
 * האיים של מפת העולם: תבליט אמיתי בתוך אותו קו חוף — חוף חול משופע במקומות מוגנים, צוקי סלע במקומות גלויים,
 * רכס בצד האחורי (מאחורי המונומנט), כתמי יער ואחו, ועצים וסלעים קטנים שנותנים קנה מידה.
 * הכול אפוי בקודקודים ומצויר בחומר מט אחד עם טקסטורת רעש אחת: פחות עבודה לפיקסל מהחומר הקודם.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(ix, iy, s) * (1 - u) + hash(ix + 1, iy, s) * u) * (1 - v) + (hash(ix, iy + 1, s) * (1 - u) + hash(ix + 1, iy + 1, s) * u) * v;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 5) * 0.3 + noise(x * 4.3, y * 4.3, s + 9) * 0.15;
const ridged = (x, y, s) => 1 - Math.abs(fbm(x, y, s) * 2 - 1);

/** כמה הררי, כמה צוקי, כמה יער ואיזה עץ — לפי האקלים של האי */
const HOT = new Set(['desert', 'golden', 'starDune', 'wheat', 'marsDust', 'reef', 'underwater', 'abyssal', 'geyser']);
const COLD = new Set(['snow', 'snowNight', 'aurora', 'glassIce', 'tundra', 'zenith', 'porcelain']);
const BARE = new Set(['embers', 'basalt', 'magnetic', 'cyberLab', 'space', 'stars', 'vinyl', 'cobweb', 'rune', 'mirror', 'library', 'clockwork', 'cell', 'ink', 'stormCloud', 'smog', 'marsDust']);
export function landKind(climate) {
  if (BARE.has(climate)) return { relief: 0.62, cliff: 0.72, trees: 0.15, tree: 'pine' };
  if (COLD.has(climate)) return { relief: 0.7, cliff: 0.6, trees: 0.7, tree: 'pine' };
  if (HOT.has(climate)) return { relief: 0.3, cliff: 0.32, trees: 0.45, tree: 'palm' };
  if (climate === 'jungle') return { relief: 0.6, cliff: 0.5, trees: 1.5, tree: 'leaf' };
  if (climate === 'rain' || climate === 'fog' || climate === 'storm') return { relief: 0.6, cliff: 0.62, trees: 1.1, tree: 'pine' };
  return { relief: 0.46, cliff: 0.45, trees: 1.05, tree: 'leaf' };
}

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
/** flat — פאות חדות (לבסיס: צוקים). הגבול בין עשב, חול וסלע נקבע בפיקסל לפי הרעש, ולכן הוא חד ולא סדיר */
export function landMaterial(flat = false) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrain = { value: grain() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 land; attribute vec4 beach; varying vec3 vLand; varying vec2 vMix; varying vec4 vBeach;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = position; vMix = land; vBeach = beach;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand; varying vec2 vMix; varying vec4 vBeach; uniform sampler2D uGrain;')
      .replace('#include <color_fragment>', `
        vec2 gp = vLand.xz + vec2(vLand.y * 0.9, vLand.y * 1.3);
        float g1 = texture2D(uGrain, gp * 0.33).r, g2 = texture2D(uGrain, gp * 1.1 + 0.37).r, gn = g1 * 0.6 + g2 * 0.4;
        vec3 ground = vColor.rgb * (0.5 + 1.0 * gn);
        float sandK = smoothstep(0.42, 0.52, vMix.y + (gn - 0.5) * 0.7);
        float wet = smoothstep(-0.17, -0.22, vLand.y + (g1 - 0.5) * 0.04);
        ground = mix(ground, vBeach.rgb * (0.86 + 0.28 * g2) * (1.0 - 0.34 * wet), sandK);
        float strata = texture2D(uGrain, vec2(vLand.y * 1.9 + g1 * 0.12, 0.5 + (vLand.x + vLand.z) * 0.02)).r;
        vec3 rock = vec3(0.225, 0.205, 0.185) * vBeach.a * (0.45 + 0.75 * strata + 0.55 * (g2 - 0.5)) * (1.0 - 0.4 * wet);
        float rockK = smoothstep(0.4, 0.5, vMix.x + (gn - 0.5) * 0.6);
        diffuseColor.rgb *= mix(ground, rock, rockK);`)
      // רק הסלע בפאות חדות; החוף נשאר חלק, בלי מדרגות
      .replace('#include <normal_fragment_maps>', flat ? 'normal = normalize(mix(normal, normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), rockK));' : '');
  };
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
const ROCK = new THREE.Color(0x7d756b);
const LEAF = { pine: 0x3c6a3e, leaf: 0x557f38, palm: 0x6f8f3c };

/** list = [{ shape, land, matrix(4x4 של האי), climate, ground }] → ארבע רשתות InstancedMesh לכל המפה */
export function plantIslands(list) {
  const items = { pine: [], leaf: [], palm: [], rock: [] }, v = new THREE.Vector3(), c = new THREE.Color(), grd = new THREE.Color();
  for (const { shape, land, matrix, climate, ground, clear } of list) {
    const { kind, seed, coast, small, hub } = shape, want = Math.round((small ? 7 : hub ? 40 : 22) * kind.trees), stones = small ? 2 : 5; let trees = 0, rocks = 0;
    const cold = COLD.has(climate); grd.setHex(ground);
    for (let k = 0; k < 260 && (trees < want || rocks < stones); k++) {
      const a = hash(k, 1, seed) * TAU, f = 0.25 + 0.68 * Math.sqrt(hash(k, 2, seed)), R = coast(a) * 0.9 * f, x = Math.cos(a) * R, z = Math.sin(a) * R, p = land.at(x, z);
      v.set(x, p.y, z).applyMatrix4(matrix);
      if (clear(v)) continue;
      const s = 0.75 + 0.6 * hash(k, 3, seed), yaw = hash(k, 4, seed) * TAU;
      if (rocks < stones && (p.rock > 0.35 || p.sand > 0.5)) { items.rock.push([v.x, v.y - 0.02, v.z, s * 0.26, yaw, c.copy(ROCK).lerp(grd, 0.15).offsetHSL(0, 0, (s - 1) * 0.1).getHex()]); rocks++; continue; }
      if (trees >= want || p.rock > 0.5 || p.sand > (kind.tree === 'palm' ? 1 : 0.3) || (p.wood < 0.25 && hash(k, 5, seed) > 0.3)) continue;
      c.setHex(LEAF[kind.tree]).lerp(grd, cold ? 0.5 : 0.22).offsetHSL((s - 1) * 0.03, 0, (hash(k, 6, seed) - 0.5) * 0.07);
      items[kind.tree].push([v.x, v.y - 0.015, v.z, s * (small ? 0.14 : hub ? 0.29 : 0.2), yaw, c.getHex()]); trees++;
    }
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), out = [];
  for (const [k, l] of Object.entries(items)) {
    if (!l.length) continue;
    const im = new THREE.InstancedMesh(PLANTS[k](), mat, l.length);
    l.forEach(([x, y, z, s, a, hex], i) => { im.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s))); im.setColorAt(i, c.setHex(hex)); });
    out.push(im);
  }
  return out;
}

/** ענן ציורי שתמיד פונה למצלמה (הערפל שעל איים שעוד לא נפתחו) — ציור אחד לכל המפה */
export function cloudInstances(map, count) {
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.95, fog: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = viewMatrix * modelMatrix * vec4(instanceMatrix[3].xyz, 1.0);
      mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)) * vec2(2.7, 3.2);
      gl_Position = projectionMatrix * mvPosition;`);
  };
  m.customProgramCacheKey = () => 'map-cloud';
  return new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, count);
}
