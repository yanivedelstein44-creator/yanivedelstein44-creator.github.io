/**
 * קישוטי "קו התפר": סלעים אורגניים קטנים, חלוקי נחל וגושי דשא נמוכים לאורך הגבול בין משטח הממלכה לקרקע,
 * כדי לשבור את המשטח השטוח וליצור עומק טבעי. הכול InstancedMesh — 2–3 קריאות ציור לכל עידן.
 */
import * as THREE from 'three';
import { matte } from './Surfaces.js';
import { plazaEdge } from './Ground.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// לפי עידן: צבעי סלע / חלוק / דשא (null = בלי דשא). glow = חלוקים זוהרים
const CFG = {
  1: { rock: 0x857a6a, pebble: 0x9c8e78, grass: 0x5f8a32 },
  2: { rock: 0xa59c8a, pebble: 0xb4aa95, grass: 0x6f9a3a, calm: true }, // סלעים בגוון אבן חם ולא לבן: על הדשא לבן נראה כמו שלג/רעש
  3: { rock: 0x77746c, pebble: 0x8c877c, grass: 0x4f7a2f },
  4: { rock: 0x6a5a4a, pebble: 0x574839, grass: 0x6a7a3a },
  5: { rock: 0x2a3446, pebble: 0x33e0ff, grass: null, glow: true },
  6: { rock: 0x7a7a72, pebble: 0xbdb5a5, grass: 0x4a7a3a },
  7: { rock: 0xc49c66, pebble: 0xd8b880, grass: 0x8a9a4a, sparse: true },
  8: { rock: 0x6a7480, pebble: 0xeef4fa, grass: 0xa8b4a6 },
  9: { rock: 0x3a6a6a, pebble: 0xf2e6d8, grass: 0x2a9a8a },
  10: { rock: 0x3a2a6a, pebble: 0xe8dcff, grass: null, glow: true },
};

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let geos = null;
function buildGeos() {
  const r = rng(77);
  const rock = new THREE.DodecahedronGeometry(0.34, 0);
  const p = rock.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.82 + r() * 0.36; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); }
  rock.computeVertexNormals();
  const pebble = new THREE.SphereGeometry(0.11, 7, 5);
  const blades = [];
  for (let i = 0; i < 7; i++) {
    const b = new THREE.ConeGeometry(0.035, 0.28 + r() * 0.2, 3, 1);
    b.translate(0, 0.16, 0);
    b.rotateZ((r() - 0.5) * 0.9);
    b.rotateY(r() * Math.PI * 2);
    b.translate((r() - 0.5) * 0.16, 0, (r() - 0.5) * 0.16);
    blades.push(b.toNonIndexed());
  }
  geos = { rock, pebble, tuft: mergeGeometries(blades, false) };
}

/** קבוצות מחוץ לקצה הרחבה, סביב נקודות עוגן — ולא פיזור אחיד לאורך כל השפה. השביל (מלפנים ומאחור) נשאר פנוי */
function anchors(eraId, n, r) {
  const out = [];
  for (let i = 0; out.length < n && i < 200; i++) {
    const a = ((out.length + 0.15 + r() * 0.7) / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let R = 8; while (plazaEdge(eraId, c * R, s * R) < 0.5 + 1.3 * ((i * 37) % 10) / 10) R += 0.15;
    if (Math.abs(c * R) > 3.4) out.push([c * R, s * R, 0.6 + r() * 0.8]);
    else out.push([Math.sign(c || 1) * (4 + r() * 2), s * R, 0.5 + r() * 0.4]);
  }
  return out;
}
/** count נקודות [x, z, זווית], צפופות במרכז הקבוצה ודלילות בשוליה */
function clustered(eraId, groups, count, r, spread) {
  const pts = [];
  for (let i = 0; pts.length < count && i < count * 6; i++) {
    const [gx, gz, k] = groups[i % groups.length], a = r() * Math.PI * 2, d = spread * k * Math.pow(r(), 1.4);
    const x = gx + Math.cos(a) * d * 1.3, z = gz + Math.sin(a) * d;
    if (plazaEdge(eraId, x, z) > 0.18) pts.push([x, z, a]);
  }
  return pts;
}

function instanced(geo, mat, pts, scaleFn, yFn, r) {
  const im = new THREE.InstancedMesh(geo, mat, pts.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  pts.forEach(([x, z, a], i) => {
    const sc = scaleFn();
    e.set((r() - 0.5) * 0.4, a + r() * 2, (r() - 0.5) * 0.4);
    im.setMatrixAt(i, m4.compose(v.set(x, yFn(sc), z), q.setFromEuler(e), s.set(sc * (0.8 + r() * 0.5), sc, sc * (0.8 + r() * 0.5))));
  });
  im.receiveShadow = true;
  return im;
}

/** קבוצת קישוטים לעידן (או null) */
export function seamDecor(eraId) {
  const cfg = CFG[eraId];
  if (!cfg) return null;
  if (!geos) buildGeos();
  const r = rng(eraId * 131 + 7);
  const g = new THREE.Group();
  g.name = 'seamDecor';
  const std = (color, extra = {}) => matte({ color, flatShading: true, ...extra });
  const dens = cfg.sparse ? 0.6 : 1;
  const groups = anchors(eraId, cfg.sparse ? 8 : 11, r);
  const rocks = clustered(eraId, groups, Math.round(42 * dens), r, 1.1);
  g.add(instanced(geos.rock, std(cfg.rock), rocks, () => 0.45 + r() * r() * 1.1, (sc) => 0.05 + sc * 0.08, r));
  const pebbleMat = cfg.glow ? std(cfg.pebble, { emissive: cfg.pebble, emissiveIntensity: 0.6 }) : std(cfg.pebble);
  const pebbles = clustered(eraId, groups, Math.round((cfg.calm ? 60 : 90) * dens), r, 1.9);
  g.add(instanced(geos.pebble, pebbleMat, pebbles, () => 0.5 + r() * 0.9, (sc) => 0.035 * sc, r));
  if (cfg.grass) {
    const tufts = clustered(eraId, groups, Math.round(130 * dens), r, 2.6);
    g.add(instanced(geos.tuft, std(cfg.grass, { side: THREE.DoubleSide }), tufts, () => 0.7 + r() * 0.8, () => 0.01, r));
  }
  return g;
}
