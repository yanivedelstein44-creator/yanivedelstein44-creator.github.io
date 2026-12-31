/**
 * כלי שחמט פרוצדורליים: LatheGeometry לגוף + גאומטריות משולבות (כתר, צלב, ראש פרש).
 * כל רשת מסומנת role='body'|'accent' כדי שאפשר יהיה להחליף חומרים בין עידנים.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
const base = (r) => [[0, 0], [r, 0], [r, 0.05], [r * 0.93, 0.075], [r * 0.95, 0.1], [r * 0.82, 0.14], [r * 0.7, 0.17]];

const PROFILES = {
  p: [...base(0.36), [0.2, 0.2], [0.15, 0.3], [0.12, 0.45], [0.18, 0.48], [0.18, 0.52], [0.1, 0.55], [0, 0.56]],
  r: [...base(0.4), [0.26, 0.22], [0.24, 0.32], [0.23, 0.62], [0.29, 0.66], [0.3, 0.7], [0.3, 0.86], [0.235, 0.86], [0.235, 0.8], [0, 0.8]],
  n: [...base(0.4), [0.27, 0.22], [0.25, 0.3], [0, 0.3]],
  b: [...base(0.38), [0.22, 0.2], [0.15, 0.3], [0.12, 0.5], [0.19, 0.53], [0.19, 0.57], [0.11, 0.6], [0.15, 0.66], [0.205, 0.76], [0.2, 0.88], [0.15, 0.98], [0.08, 1.04], [0, 1.05]],
  q: [...base(0.42), [0.27, 0.22], [0.18, 0.34], [0.13, 0.65], [0.21, 0.69], [0.21, 0.73], [0.14, 0.76], [0.17, 0.86], [0.24, 1.0], [0.25, 1.04], [0.2, 1.05], [0.16, 1.0], [0, 1.02]],
  k: [...base(0.43), [0.28, 0.22], [0.19, 0.35], [0.14, 0.7], [0.22, 0.74], [0.22, 0.78], [0.15, 0.81], [0.17, 0.9], [0.23, 1.04], [0.21, 1.1], [0.12, 1.12], [0, 1.13]],
};
const COLLAR = { p: [0.155, 0.5], r: [0.245, 0.64], n: [0.27, 0.24], b: [0.165, 0.55], q: [0.185, 0.71], k: [0.195, 0.76] };

let geos = null;

/** מתיחה של חתכים אליפטיים לאורך עקומה במישור XY: [x, y, חצי עובי במישור, חצי רוחב ב-Z]. כך לראש יש נפח מכל זווית */
function loft(sections, rings, segs) {
  const cr = (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  const at = (u, k) => { const n = sections.length - 1, f = Math.min(n - 1e-6, u * n), i = Math.floor(f), g = (j) => sections[Math.max(0, Math.min(n, j))][k]; return cr(g(i - 1), g(i), g(i + 1), g(i + 2), f - i); };
  const pos = [], uv = [], idx = [];
  for (let r = 0; r <= rings; r++) {
    const u = r / rings, x = at(u, 0), y = at(u, 1), e = 0.01, tx = at(Math.min(1, u + e), 0) - at(Math.max(0, u - e), 0), ty = at(Math.min(1, u + e), 1) - at(Math.max(0, u - e), 1), l = Math.hypot(tx, ty) || 1;
    const nx = -ty / l, ny = tx / l, h = Math.max(0.004, at(u, 2)), w = Math.max(0.004, at(u, 3));
    for (let s = 0; s <= segs; s++) { const a = (s / segs) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); pos.push(x + nx * h * c, y + ny * h * c, w * q); uv.push(s / segs, u); }
  }
  const row = segs + 1;
  for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) { const p = r * row + s; idx.push(p, p + 1, p + row, p + 1, p + row + 1, p + row); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  // התפר (עמודה ראשונה ואחרונה) באותו נורמל
  const n = g.attributes.normal;
  for (let r = 0; r <= rings; r++) { const p = r * row, q = p + segs, x = n.getX(p) + n.getX(q), y = n.getY(p) + n.getY(q), z = n.getZ(p) + n.getZ(q), l = Math.hypot(x, y, z) || 1; n.setXYZ(p, x / l, y / l, z / l); n.setXYZ(q, x / l, y / l, z / l); }
  return g;
}

/** ראש סוס מפוסל: צוואר מקושת, לחי עגולה, לוע שיורד קדימה ואוזניים. נקרא כסוס גם מלמעלה */
function knightHead() {
  const strip = (g) => { const f = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(f.attributes)) if (!['position', 'normal', 'uv'].includes(k)) f.deleteAttribute(k); return f; };
  const head = loft([[0, 0, 0.225, 0.215], [-0.05, 0.14, 0.2, 0.175], [-0.075, 0.3, 0.185, 0.145], [-0.035, 0.46, 0.18, 0.135], [0.075, 0.565, 0.175, 0.145], [0.2, 0.545, 0.145, 0.13], [0.32, 0.475, 0.105, 0.098], [0.42, 0.405, 0.095, 0.092], [0.49, 0.355, 0.08, 0.078], [0.515, 0.335, 0.004, 0.004]], 30, 20);
  const ears = [-1, 1].map((s) => new THREE.ConeGeometry(0.062, 0.25, 8).scale(1, 1, 0.7).rotateZ(0.22).rotateX(s * 0.24).translate(-0.015, 0.8, s * 0.09));
  return mergeGeometries([head, ...ears].map(strip));
}

/** רעמה: רכס גלי לאורך גב הצוואר, מהמצח ועד הבסיס */
function maneGeo() {
  const pts = [], N = 12, back = [[0.1, 0.755], [-0.06, 0.73], [-0.19, 0.62], [-0.255, 0.44], [-0.262, 0.28], [-0.25, 0.1]];
  for (let i = 0; i <= N; i++) { const f = (i / N) * (back.length - 1.0001), k = Math.floor(f), t = f - k, end = Math.min(i, N - i) / 2; pts.push([back[k][0] + (back[k + 1][0] - back[k][0]) * t, back[k][1] + (back[k + 1][1] - back[k][1]) * t, (i % 2 ? 0.05 : 0.03) * Math.min(1, 0.35 + end), 0.04 * Math.min(1, 0.4 + end)]); }
  return loft(pts, 24, 8);
}

function buildGeos() {
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => V2(x, y)), 40);
  geos = {
    bodies: Object.fromEntries(Object.entries(PROFILES).map(([k, v]) => [k, lathe(v)])),
    collar: Object.fromEntries(Object.entries(COLLAR).map(([k, [r]]) => [k, new THREE.TorusGeometry(r, 0.022, 8, 36)])),
    head: new THREE.SphereGeometry(0.15, 24, 18),
    ball: new THREE.SphereGeometry(0.065, 14, 10),
    queenBall: new THREE.SphereGeometry(0.075, 16, 12),
    pearl: new THREE.SphereGeometry(0.036, 10, 8),
    merlon: new THREE.BoxGeometry(0.09, 0.1, 0.075),
    crossV: new THREE.BoxGeometry(0.055, 0.26, 0.055),
    crossH: new THREE.BoxGeometry(0.18, 0.055, 0.055),
    slit: new THREE.BoxGeometry(0.04, 0.26, 0.44),
    knight: knightHead(),
    mane: maneGeo(),
    eye: new THREE.SphereGeometry(0.034, 8, 6),
    nostril: new THREE.SphereGeometry(0.022, 6, 5),
  };
}

/**
 * @param {'p'|'n'|'b'|'r'|'q'|'k'} type
 * @param {'w'|'b'} color
 * @param {{body:THREE.Material, accent:THREE.Material}} mats
 */
export function createPiece(type, color, mats) {
  if (!geos) buildGeos();
  const g = new THREE.Group();
  const merged = mergedPiece(type, color);
  for (const role of ['body', 'accent']) {
    const m = new THREE.Mesh(merged[role], role === 'body' ? mats.body : mats.accent);
    m.castShadow = role === 'body'; m.receiveShadow = role === 'body'; // הקישוטים קטנים — בלי צל משלהם
    m.userData.role = role;
    g.add(m);
  }
  g.userData = { type, color };
  return g;
}

/**
 * ביצועים: כל כלי הוא שתי רשתות בלבד (גוף + קישוט) במקום 4–14. החלקים מתמזגים פעם אחת לכל סוג וצבע,
 * והגאומטריה משותפת לכל הכלים מאותו סוג. הצורה, החומרים והתפקידים (role) זהים לקודם.
 */
const mergedCache = new Map();
function mergedPiece(type, color) {
  const key = type === 'n' ? type + color : type; // ראש הפרש פונה לצד אחר בכל צבע
  if (mergedCache.has(key)) return mergedCache.get(key);
  const parts = { body: [], accent: [] };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1);
  const add = (geo, role, pos = [0, 0, 0], rot = [0, 0, 0], parent = null) => {
    let g2 = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const n of Object.keys(g2.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g2.deleteAttribute(n);
    if (!g2.attributes.uv) g2.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g2.attributes.position.count * 2), 2));
    M.compose(new THREE.Vector3(...pos), Q.setFromEuler(E.set(...rot)), S);
    if (parent) M.premultiply(parent);
    g2.applyMatrix4(M);
    parts[role].push(g2);
  };
  add(geos.bodies[type], 'body');
  const [, cy] = COLLAR[type];
  add(geos.collar[type], 'accent', [0, cy, 0], [Math.PI / 2, 0, 0]);
  switch (type) {
    case 'p':
      add(geos.head, 'body', [0, 0.69, 0]);
      break;
    case 'r':
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        add(geos.merlon, 'body', [Math.cos(a) * 0.265, 0.91, Math.sin(a) * 0.265], [0, -a, 0]);
      }
      break;
    case 'n': {
      // הראש בפרופיל של שלושה רבעים, כך ששני השחקנים רואים צללית של סוס (ולא לוח צר)
      const P = new THREE.Matrix4().compose(new THREE.Vector3(0, 0.27, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, color === 'w' ? 0.62 : Math.PI + 0.62, 0)), S);
      add(geos.knight, 'body', [0, 0, 0], [0, 0, 0], P);
      add(geos.mane, 'accent', [0, 0, 0], [0, 0, 0], P);
      add(geos.eye, 'accent', [0.17, 0.6, 0.118], [0, 0, 0], P);
      add(geos.eye, 'accent', [0.17, 0.6, -0.118], [0, 0, 0], P);
      add(geos.nostril, 'accent', [0.475, 0.395, 0.055], [0, 0, 0], P);
      add(geos.nostril, 'accent', [0.475, 0.395, -0.055], [0, 0, 0], P);
      break;
    }
    case 'b':
      add(geos.ball, 'accent', [0, 1.1, 0]);
      add(geos.slit, 'accent', [0.06, 0.9, 0], [0, 0, 0.6]);
      break;
    case 'q':
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        add(geos.pearl, 'accent', [Math.cos(a) * 0.225, 1.065, Math.sin(a) * 0.225]);
      }
      add(geos.queenBall, 'accent', [0, 1.1, 0]);
      break;
    case 'k':
      add(geos.crossV, 'accent', [0, 1.25, 0]);
      add(geos.crossH, 'accent', [0, 1.28, 0]);
      break;
    default:
  }
  const out = {};
  for (const role of ['body', 'accent']) {
    out[role] = mergeGeometries(parts[role]);
    parts[role].forEach((x) => x.dispose());
    out[role].computeBoundingSphere();
    out[role].computeBoundingBox();
  }
  mergedCache.set(key, out);
  return out;
}

/** החלפת חומרים בכלי קיים */
export function applyPieceMaterials(piece, mats) {
  piece.traverse((o) => {
    if (o.isMesh && o.userData.role !== 'outline') o.material = o.userData.role === 'body' ? mats.body : mats.accent; // קו המתאר שומר על החומר שלו
  });
}

export const PIECE_HEIGHT = { p: 0.84, r: 0.96, n: 1.13, b: 1.13, q: 1.17, k: 1.38 };

