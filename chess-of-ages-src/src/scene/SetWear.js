/**
 * הלבוש, הפריטים ביד והכסאות של הסטים (config/Sets.js). אותם חריצים ואותן מידות כמו ב-PlayerAvatar3D.
 * הכול צבע חלק בלי טקסטורות: RigBatch אופה את הדמות והלבוש לציור אחד, וכל כס הוא רשת אחת עם צבעים בקודקודים.
 */
import * as THREE from 'three';
import { G, TAU, loft, mesh } from './kit.js';
import { garmentTorso } from './HumanBody.js';
import { Builder } from './Monuments.js';
import { matte } from './Surfaces.js';

const V = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
const lathe = (pts, n = 26) => new THREE.LatheGeometry(V(pts), n);
const garments = new Map();
const garment = (k) => { if (!garments.has(k)) { const g = garmentTorso(k); g.userData.cached = true; garments.set(k, g); } return garments.get(k); };

/** קבוצה עם חומר אחד לכל צבע: k.a(גאומטריה, צבע, מיקום, סיבוב, קנה מידה) */
function kit() {
  const g = new THREE.Group(), mats = new Map();
  const mat = (c, r = 0.75, m = 0, x) => { const key = `${c}|${r}|${m}|${x ? JSON.stringify(x) : ''}`; if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...x })); return mats.get(key); };
  const a = (geo, c, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], r, m, x) => { const o = mesh(geo, c.isMaterial ? c : mat(c, r, m, x), { pos, rot, scale, cast: true }); g.add(o); return o; };
  return { g, a, mat, gold: (geo, pos, rot, scale) => a(geo, 0xe6b34a, pos, rot, scale, 0.32, 0.85) };
}
/** חצאית הבגד */
const skirt = (k, c, top = 0.18, bot = 0.3, h = 0.44, r = 0.85) => k.a(new THREE.CylinderGeometry(top, bot, h, 20, 1, true), c, [0, -0.17, 0], [0, 0, 0], [1, 1, 0.88], r, 0, { side: THREE.DoubleSide });
/** על החזה: נקודה על פני הבגד לפי זווית (0 = קדימה) וגובה */
const chest = (a, y, out = 0) => { const t = y < 0.12 ? 0.15 - (y / 0.12) * 0.01 : y < 0.36 ? 0.14 + ((y - 0.12) / 0.24) * 0.045 : 0.185 - ((y - 0.36) / 0.13) * 0.09, R = t * 1.04 + out; return [Math.sin(a) * R, y, Math.cos(a) * R * 0.78]; };
const star = (r = 0.03, d = 0.01) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.PI / 2, q = i % 2 ? r * 0.45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };
const leafGeo = (l = 0.16, w = 0.05) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w, -l * 0.35, 0, -l); s.quadraticCurveTo(-w, -l * 0.35, 0, 0); const g = new THREE.ShapeGeometry(s, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.abs(p.getX(i)) * 0.5); g.computeVertexNormals(); return g; };
const DS = { side: THREE.DoubleSide };

/** פתיתים שמרחפים סביב הדמות, ציור אחד: at(i, t) מחזיר [x, y, z, סיבוב, סיבוב, גודל, זוויות?, צבע?] */
function drift(geo, colors, n, at, x = {}) {
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.6, ...x }), n), g = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(); im.frustumCulled = false; g.add(im);
  const put = (dt, t) => { for (let i = 0; i < n; i++) { const [X, Y, Z, r, a, k, rot] = at(i, t); rot ? e.set(...rot) : e.set(r, a, r * 0.6); im.setMatrixAt(i, m.compose(p.set(X, Y, Z), q.setFromEuler(e), s.setScalar(Math.max(0.001, k)))); } im.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < n; i++) im.setColorAt(i, c.setHex(colors[(at(i, 0)[7] ?? i) % colors.length])); put(0, 1); return { aura: g, update: put };
}

const WEAR = {
  // ================= כובעים (y = 0 בחריץ: קו המצח הוא בערך 0.03) =================
  captain_hat(k) {
    k.a(lathe([[0, 0.02], [0.16, 0.02], [0.163, 0.08], [0.205, 0.14], [0.2, 0.172], [0.12, 0.19], [0, 0.195]]), 0xf4f1e8, [0, 0.01, -0.01], [-0.1, 0, 0]);
    k.a(G.cyl(0.167, 0.163, 0.055, 28), 0x1c3358, [0, 0.055, -0.01], [-0.1, 0, 0]);
    k.a(new THREE.CylinderGeometry(0.235, 0.215, 0.014, 26, 1, false, -1.05, 2.1), 0x14202f, [0, 0.036, 0.012], [0.14, 0, 0], [0.84, 1, 1], 0.3, 0.1);
    k.gold(G.torus(0.167, 0.009, 6, 30), [0, 0.034, -0.006], [Math.PI / 2 - 0.1, 0, 0]);
    // עוגן
    k.gold(G.torus(0.014, 0.005, 6, 14), [0, 0.135, 0.183]); k.gold(G.box(0.01, 0.06, 0.01), [0, 0.1, 0.18]); k.gold(G.box(0.036, 0.008, 0.01), [0, 0.115, 0.181]); k.gold(G.torus(0.027, 0.006, 6, 14, Math.PI), [0, 0.095, 0.178], [0, 0, Math.PI]);
    return { head: k.g };
  },
  forest_hat(k) {
    k.a(lathe([[0.02, 0.3], [0.1, 0.285], [0.2, 0.22], [0.27, 0.12], [0.285, 0.055], [0.262, 0.03], [0.25, 0.04]].reverse(), 30), 0xc63a2c, [0, 0, 0], [-0.08, 0, 0], [1, 1, 1], 0.55);
    k.a(new THREE.CylinderGeometry(0.15, 0.262, 0.035, 30, 1, true), 0xf0dfc0, [0, 0.022, 0.002], [-0.08, 0, 0], [1, 1, 1], 0.9, 0, DS);
    for (const [a, y, r] of [[0.1, 0.14, 0.036], [0.95, 0.19, 0.03], [-0.85, 0.17, 0.04], [2.1, 0.13, 0.036], [3.2, 0.19, 0.034], [-2, 0.12, 0.03], [0.45, 0.25, 0.026], [-0.35, 0.235, 0.02]]) { const R = 0.285 * Math.sqrt(Math.max(0, 1 - ((y - 0.03) / 0.275) ** 1.7)); k.a(G.sph(r, 12, 8), 0xfbf4e4, [Math.sin(a) * R, y + 0.012, Math.cos(a) * R], [0, 0, 0], [1, 1, 1]); }
    return { head: k.g };
  },
  chef_hat(k) {
    const W = 0xfbf8f1; k.a(G.cyl(0.172, 0.16, 0.13, 28), W, [0, 0.085, -0.01], [-0.06, 0, 0]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.a(G.capsule(0.006, 0.09, 3, 6), 0xddd6c8, [Math.sin(a) * 0.168, 0.085, Math.cos(a) * 0.168 - 0.01], [0, 0, 0]); }
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; k.a(G.sph(0.092, 16, 12), W, [Math.sin(a) * 0.125, 0.2 + (i % 2) * 0.012, Math.cos(a) * 0.125 - 0.02], [0, 0, 0], [1, 0.95, 1]); }
    k.a(G.sph(0.14, 18, 12), W, [0, 0.235, -0.02], [0, 0, 0], [1, 0.66, 1]);
    return { head: k.g };
  },
  safari_hat(k) {
    const C = 0xcdb27a; k.a(lathe([[0.31, -0.012], [0.3, 0.012], [0.21, 0.038], [0.183, 0.05], [0.178, 0.1], [0.14, 0.168], [0.07, 0.2], [0, 0.206]], 30), C, [0, 0.01, -0.005], [-0.06, 0, 0], [0.93, 1, 1.06], 0.9, 0, DS);
    k.a(G.cyl(0.187, 0.194, 0.035, 28, true), 0x6b4527, [0, 0.072, -0.008], [-0.06, 0, 0], [0.94, 1, 1.07], 0.8, 0, DS); k.a(G.sph(0.022, 10, 8), 0x6b4527, [0, 0.214, -0.018]);
    k.a(leafGeo(0.17, 0.05), 0x4f8f3c, [0.165, 0.07, 0.05], [0.3, 1.1, 2.7], [1, 1, 1], 0.7, 0, DS); k.a(leafGeo(0.13, 0.045), 0x74ad4c, [0.17, 0.068, 0.02], [0.2, 1.4, 2.95], [1, 1, 1], 0.7, 0, DS);
    return { head: k.g };
  },
  honey_hat(k) {
    const C = 0xe7c677; k.a(lathe([[0.315, 0.02], [0.31, 0.038], [0.18, 0.06], [0.168, 0.14], [0.14, 0.165], [0, 0.17]], 30), C, [0, 0, 0], [-0.05, 0, 0], [1, 1, 1], 0.95, 0, DS);
    k.a(G.cyl(0.176, 0.184, 0.03, 28, true), 0x2b2118, [0, 0.076, -0.003], [-0.05, 0, 0], [1, 1, 1], 0.8, 0, DS);
    // הרשת: רק סיבים דקים, כדי שהפנים ייראו
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.196; k.a(G.cyl(0.0035, 0.0035, 0.3, 4), 0x3a3630, [Math.sin(a) * 0.245, -0.12, Math.cos(a) * 0.245], [Math.cos(a) * 0.14, 0, -Math.sin(a) * 0.14]); }
    for (const [y, r] of [[-0.04, 0.256], [-0.13, 0.245], [-0.265, 0.226]]) k.a(G.torus(r, y < -0.2 ? 0.011 : 0.003, 5, 30), y < -0.2 ? C : 0x3a3630, [0, y, 0], [Math.PI / 2, 0, 0]);
    k.a(G.sph(0.022, 10, 8), 0xf3b521, [0.1, 0.18, 0.06], [0, 0.6, 0], [0.9, 0.85, 1.3]); k.a(G.torus(0.02, 0.006, 5, 12), 0x241a10, [0.1, 0.18, 0.06], [0, 0.6, 0]); for (const s of [-1, 1]) k.a(G.sph(0.016, 8, 6), 0xf4fbff, [0.1 + s * 0.014, 0.202, 0.052], [0, 0.6, s * 0.5], [0.9, 0.3, 1.3], 0.3);
    return { head: k.g };
  },
  candy_hat(k) {
    // כדור גלידה שנפל על הראש, עם הגביע למעלה
    k.a(new THREE.SphereGeometry(0.2, 26, 16, 0, TAU, 0, Math.PI * 0.56), 0xf58fb4, [0, 0.022, -0.01], [0, 0, 0], [1, 0.92, 1], 0.5);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.35, l = [0.07, 0.04, 0.055][i % 3], front = Math.cos(a) > 0.55 ? 0.3 : 1; k.a(G.capsule(0.036, 0.07, 4, 10), 0xf58fb4, [Math.sin(a) * 0.172, 0.014 - l * 0.5 * front, Math.cos(a) * 0.172 - 0.01], [0, 0, 0], [1, 0.5 + l * 7 * front, 1], 0.5); }
    const cone = new THREE.Group(); cone.position.set(0.02, 0.185, -0.015); cone.rotation.set(-0.06, 0, -0.16); k.g.add(cone);
    const add = (g, c, p, r, s) => { const m = mesh(g, k.mat(c, 0.75), { pos: p, rot: r, scale: s, cast: true }); cone.add(m); };
    add(new THREE.ConeGeometry(0.105, 0.27, 18), 0xdc9a4c, [0, 0.13, 0]); add(G.torus(0.103, 0.014, 6, 24), 0xc27f35, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) add(G.torus(0.082 - i * 0.027, 0.005, 4, 20), 0xb06f2c, [0, 0.06 + i * 0.07, 0], [Math.PI / 2, 0.18, 0]);
    [0x5ec8e8, 0xffe066, 0xfdfdf6, 0x8be08a, 0xb48cf0].forEach((c, n) => { for (let i = 0; i < 5; i++) { const a = n * 1.3 + i * 1.27, t = 0.45 + ((i * 7 + n * 3) % 9) * 0.085; k.a(G.capsule(0.007, 0.026, 3, 6), c, [Math.sin(a) * Math.sin(t) * 0.202, Math.cos(t) * 0.186 + 0.022, Math.cos(a) * Math.sin(t) * 0.202 - 0.01], [a * 2, a, t * 3]); } });
    return { head: k.g };
  },
  toys_hat(k) {
    const B = 0x243a7a; k.a(lathe([[0, 0], [0.163, 0.0], [0.152, 0.1], [0.172, 0.262], [0.172, 0.275], [0, 0.285]], 28), B, [0, 0.03, -0.01], [-0.05, 0, 0], [1, 1, 1], 0.5);
    k.gold(G.torus(0.17, 0.011, 6, 28), [0, 0.298, -0.025], [Math.PI / 2 - 0.05, 0, 0]); k.gold(G.torus(0.163, 0.011, 6, 28), [0, 0.046, -0.01], [Math.PI / 2 - 0.05, 0, 0]);
    k.a(new THREE.CylinderGeometry(0.225, 0.205, 0.014, 24, 1, false, -0.95, 1.9), 0x12141c, [0, 0.042, 0.01], [0.14, 0, 0], [0.86, 1, 1], 0.28);
    k.gold(star(0.055, 0.012), [0, 0.17, 0.14], [0.03, 0, 0]); k.a(G.sph(0.016, 10, 8), 0xc4262e, [0, 0.17, 0.156], [0, 0, 0], [1, 1, 0.6], 0.3);
    k.a(loft([[0, 0.3, 0.014, 0.014], [0.004, 0.35, 0.034, 0.03], [0, 0.42, 0.04, 0.034], [-0.012, 0.48, 0.028, 0.024], [-0.02, 0.5, 0.004, 0.004]], 14, 12).rotateY(-Math.PI / 2), 0xc4262e, [0, 0.0, 0.11], [0.05, 0, 0], [1, 1, 1], 0.95);
    return { head: k.g };
  },
  wizard_hat(k) {
    const P = 0x4a2f9a; k.a(lathe([[0.15, 0.032], [0.3, 0.012], [0.305, 0.026], [0.17, 0.055]], 32), P, [0, 0.01, 0], [-0.07, 0, 0], [1, 1, 1], 0.85, 0, DS);
    k.a(loft([[0, 0.02, 0.172, 0.172], [0, 0.1, 0.148, 0.148], [0.012, 0.2, 0.108, 0.108], [0.03, 0.29, 0.073, 0.073], [0.075, 0.365, 0.046, 0.046], [0.14, 0.395, 0.026, 0.026], [0.195, 0.372, 0.008, 0.008]], 30, 22), P, [0, 0.015, -0.005], [-0.07, 0.5, 0], [1, 1, 1], 0.85);
    k.a(G.cyl(0.158, 0.172, 0.042, 28, true), 0xe6b34a, [0, 0.062, -0.006], [-0.07, 0, 0], [1, 1, 1], 0.35, 0.8, DS); k.gold(star(0.046, 0.012), [0, 0.075, 0.168], [-0.25, 0, 0]);
    for (const [a, y, r] of [[0.55, 0.16, 0.026], [-0.5, 0.2, 0.022], [1.7, 0.13, 0.024], [-1.6, 0.14, 0.026], [0.15, 0.255, 0.017], [3, 0.16, 0.026], [-2.4, 0.22, 0.02]]) { const R = 0.172 - (y - 0.02) * 0.345; k.a(star(r, 0.006), 0xffe28a, [Math.sin(a) * R, y + 0.01, Math.cos(a) * R], [-0.3, a, 0], [1, 1, 1], 0.5, 0, { emissive: 0xffc84a, emissiveIntensity: 0.35 }); }
    k.a(G.sph(0.02, 10, 8), 0xffe28a, [0.172, 0.392, -0.098], [0, 0, 0], [1, 1, 1], 0.4);
    return { head: k.g };
  },
  space_hat(k) {
    k.a(G.sph(0.262, 30, 22), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.2, roughness: 0.06, metalness: 0.1, depthWrite: false }), [0, -0.05, 0.0]);
    k.a(new THREE.SphereGeometry(0.27, 26, 18, Math.PI * 0.72 + Math.PI / 2, Math.PI * 1.56 - Math.PI / 2 + 0.02, 0.35, 2.2).rotateY(Math.PI * 0.03), 0xf1f2f4, [0, -0.05, -0.008], [0, 0, 0], [1, 1, 1], 0.4, 0, DS);
    k.a(G.torus(0.168, 0.03, 8, 28), 0xf1f2f4, [0, -0.25, 0], [Math.PI / 2, 0, 0], [1, 1, 1], 0.45); k.a(G.torus(0.172, 0.014, 6, 28), 0xe8652c, [0, -0.222, 0], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) { k.a(G.cyl(0.056, 0.064, 0.04, 18), 0xe8652c, [s * 0.262, -0.05, -0.015], [0, 0, Math.PI / 2], [1, 1, 1], 0.4); k.a(G.cyl(0.034, 0.034, 0.05, 14), 0x3a4250, [s * 0.266, -0.05, -0.015], [0, 0, Math.PI / 2]); }
    k.a(G.cyl(0.006, 0.006, 0.14, 6), 0x8b93a2, [0.24, 0.07, -0.02], [0, 0, -0.22], [1, 1, 1], 0.3, 0.7); k.a(G.sph(0.02, 10, 8), 0xff5a3a, [0.256, 0.145, -0.02], [0, 0, 0], [1, 1, 1], 0.3, 0, { emissive: 0xff3a1a, emissiveIntensity: 0.8 });
    return { head: k.g };
  },
  ice_hat(k) {
    const ice = k.mat(0xbfe9fb, 0.16, 0.1, { emissive: 0x3a9ccf, emissiveIntensity: 0.22, flatShading: true }), deep = k.mat(0x79c6ec, 0.16, 0.1, { emissive: 0x2a86c0, emissiveIntensity: 0.25, flatShading: true });
    k.a(G.torus(0.158, 0.022, 7, 28), 0xe9f8ff, [0, 0.05, -0.005], [Math.PI / 2 - 0.08, 0, 0], [1, 1, 1], 0.2, 0.3);
    for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU, f = Math.cos(a), h = 0.1 + (i % 2 ? 0.0 : 0.05) + Math.max(0, f) * 0.1, o = new THREE.ConeGeometry(0.03, h, 5); k.a(o, i % 2 ? deep : ice, [Math.sin(a) * 0.165, 0.055 + h / 2, f * 0.165 - 0.005], [f * 0.2, a * 0.5, -Math.sin(a) * 0.2]); }
    k.a(G.octa(0.035), 0x2f8fe0, [0, 0.055, 0.178], [0, 0, 0], [0.8, 1.2, 0.5], 0.1, 0.1, { emissive: 0x1a6ad0, emissiveIntensity: 0.5, flatShading: true });
    return { head: k.g };
  },

  top_hat(k) {
    const B = 0x1d1f2b; k.a(lathe([[0, 0.0], [0.168, 0.0], [0.156, 0.1], [0.172, 0.27], [0.175, 0.285], [0.165, 0.292], [0, 0.29]], 30), B, [0, 0.03, -0.01], [-0.07, 0, 0.04], [1, 1, 1], 0.42);
    k.a(lathe([[0.15, 0.02], [0.25, 0.008], [0.272, 0.03], [0.262, 0.04], [0.245, 0.024], [0.15, 0.036]], 32), B, [0, 0.018, -0.005], [-0.07, 0, 0.04], [1, 1, 1.08], 0.42, 0, DS);
    k.a(G.cyl(0.166, 0.173, 0.055, 28, true), 0xb5262c, [0, 0.068, -0.008], [-0.07, 0, 0.04], [1, 1, 1], 0.6, 0, DS); k.gold(star(0.032, 0.01), [0.07, 0.075, 0.152], [0, 0.45, 0]);
    return { head: k.g };
  },
  laurel_wreath(k) {
    k.a(G.torus(0.166, 0.009, 6, 30), 0xb98a2e, [0, 0.035, -0.005], [Math.PI / 2 - 0.14, 0, 0], [1, 1, 1], 0.35, 0.8);
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) for (const d of [0, 1]) { const a = s * (0.32 + i * 0.262), m = k.a(leafGeo(0.1, 0.032), i % 2 ? 0xf0c452 : 0xd9a436, [Math.sin(a) * 0.17, 0.045 - Math.cos(a) * -0.018 + (d ? 0.012 : -0.012), Math.cos(a) * 0.17 - 0.005], [0, 0, 0], [1, 1, 1], 0.35, 0.75, DS); m.rotation.set(0, a, s * (d ? 2.15 : 1.25), 'YXZ'); }
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.55; k.a(G.sph(0.013, 8, 6), 0xc8402e, [Math.sin(a) * 0.182, 0.06, Math.cos(a) * 0.182 - 0.005]); }
    return { head: k.g };
  },

  // ================= תלבושות =================
  tuxedo(k) {
    const B = 0x20222f, W = 0xfbfaf5, t = kit(); t.a(garment(1.05), B, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.55);
    const s = new THREE.Shape(); s.moveTo(-0.062, 0.2); s.lineTo(0.062, 0.2); s.lineTo(0, -0.2); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); t.a(g, W, [0, 0.272, 0.132], [-0.06, 0, 0], [1, 1, 1], 0.7);
    for (const q of [-1, 1]) { t.a(G.box(0.034, 0.4, 0.016), 0x3a3d50, [q * 0.058, 0.272, 0.139], [-0.06, 0, q * -0.155], [1, 1, 1], 0.28); t.a(G.cone(0.032, 0.062, 4), 0xb5262c, [q * 0.03, 0.448, 0.136], [0, 0, q * Math.PI / 2], [1, 1, 0.6], 0.4); } t.a(G.sph(0.014, 10, 8), 0x8c1a20, [0, 0.448, 0.142]);
    for (const y of [0.2, 0.28, 0.36]) t.a(G.sph(0.0085, 8, 6), 0x1a1a20, [0, y, 0.153]); t.a(G.cyl(0.07, 0.084, 0.05, 18), W, [0, 0.478, 0]); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; t.a(G.sph(0.017, 8, 6), 0xd8313a, [0.1 + Math.cos(a) * 0.014, 0.345 + Math.sin(a) * 0.014, 0.147]); }
    t.a(G.cyl(0.165, 0.167, 0.05, 24), 0xb5262c, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.8], 0.4);
    // זנב הפראק מאחור
    skirt(k, B, 0.172, 0.235, 0.3, 0.55); for (const q of [-1, 1]) { const d = new THREE.Shape(); d.moveTo(-0.07, 0); d.lineTo(0.08, 0); d.lineTo(0.055, -0.5); d.lineTo(-0.02, -0.56); d.closePath(); k.a(new THREE.ExtrudeGeometry(d, { depth: 0.014, bevelEnabled: false }), B, [q * 0.075, 0.03, -0.17], [0.2, 0, 0], [q, 1, 1], 0.55, 0, DS); }
    return { torso: t.g, hips: k.g, sleeve: 0x1c1e2a };
  },
  captain_coat(k) {
    const N = 0x1f3a66, t = kit(); t.a(garment(1.05), N);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) t.gold(G.sph(0.0145, 10, 8), chest(s * 0.36, 0.1 + i * 0.09, 0.006), [0, 0, 0], [1, 1, 0.7]); t.gold(G.cyl(0.062, 0.066, 0.02, 18), [s * 0.185, 0.452, 0], [0, 0, -s * 0.28]); for (let i = 0; i < 9; i++) { const a = -0.3 + (i / 8) * (Math.PI + 0.6); t.gold(G.capsule(0.006, 0.03, 3, 5), [s * (0.187 + Math.sin(a) * 0.062), 0.428 - Math.sin(a) * 0.02, Math.cos(a) * 0.062]); }
}
    t.a(G.cyl(0.07, 0.083, 0.06, 18), 0xf4f1e8, [0, 0.475, 0]); t.a(G.cone(0.034, 0.1, 4), 0xb5262c, [0, 0.4, 0.146], [Math.PI - 0.12, 0, 0], [1, 1, 0.5]);
    t.a(G.cyl(0.166, 0.168, 0.045, 24), 0x4a2c18, [0, 0.025, 0], [0, 0, 0], [1, 1, 0.8]); t.gold(G.box(0.052, 0.044, 0.014), [0, 0.025, 0.134]);
    skirt(k, N, 0.175, 0.31, 0.46); k.gold(G.torus(0.307, 0.008, 5, 28), [0, -0.395, 0], [Math.PI / 2, 0, 0], [1, 0.88, 1]);
    return { torso: t.g, hips: k.g, sleeve: 0x1a3158 };
  },
  forest_coat(k) {
    const C = 0x4c7a3a, t = kit(); t.a(garment(1.04), C);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; t.a(leafGeo(0.17, 0.062), i % 2 ? 0x6fa348 : 0x3f6e32, [Math.sin(a) * 0.14, 0.475, Math.cos(a) * 0.115], [-0.55 * Math.cos(a), a, 0.0], [1, 1, 1], 0.8, 0, DS).rotation.set(-0.8, a, 0, 'YXZ'); }
    t.a(G.cyl(0.166, 0.168, 0.05, 24), 0x5d3b20, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.8]); t.gold(leafGeo(0.06, 0.03), [0, 0.06, 0.142]);
    t.a(G.sph(0.05, 12, 10), 0x7a4e2b, [0.15, -0.005, 0.07], [0, 0.5, 0], [0.9, 1.1, 0.7]); t.a(G.sph(0.02, 10, 8), 0xc63a2c, [0.02, 0.45, 0.125]);
    skirt(k, 0x3f6e32, 0.175, 0.27, 0.34);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const a = ((i + r * 0.5) / 12) * TAU; k.a(leafGeo(0.3 - r * 0.07, 0.1), [0x5b9140, 0x78ac4c, 0x4a7f38][(i + r) % 3], [Math.sin(a) * (0.18 + r * 0.008), 0.02 - r * 0.012, Math.cos(a) * (0.155 + r * 0.008)], [0, 0, 0], [1, 1, 1], 0.8, 0, DS).rotation.set(-0.34, a, 0, 'YXZ'); }
    return { torso: t.g, hips: k.g, sleeve: 0x41692f };
  },
  chef_coat(k) {
    const W = 0xf7f4ec, t = kit(); t.a(garment(1.05), W);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) t.a(G.sph(0.0125, 8, 6), 0x3a3f4a, chest(s * 0.33, 0.1 + i * 0.075, 0.006), [0, 0, 0], [1, 1, 0.7]);
    t.a(G.torus(0.088, 0.026, 8, 22), 0xd8402f, [0, 0.47, 0.0], [Math.PI / 2, 0, 0], [1, 0.9, 1]); for (const s of [-1, 1]) t.a(G.cone(0.026, 0.085, 8), 0xd8402f, [s * 0.026, 0.42, 0.122], [Math.PI - 0.2, 0, s * 0.35], [1, 1, 0.55]); t.a(G.sph(0.02, 10, 8), 0xb9301f, [0, 0.455, 0.112]);
    t.a(G.cyl(0.165, 0.167, 0.04, 24), 0xd8402f, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.8]);
    skirt(k, 0x39435a, 0.172, 0.27, 0.42);
    k.a(new THREE.CylinderGeometry(0.182, 0.292, 0.4, 16, 1, true, -1.05, 2.1), W, [0, -0.155, 0.0], [0, 0, 0], [1, 1, 0.9], 0.85, 0, DS); k.a(new THREE.CylinderGeometry(0.262, 0.297, 0.1, 16, 1, true, -1.05, 2.1), 0xd8402f, [0, -0.305, 0.002], [0, 0, 0], [1, 1, 0.9], 0.85, 0, DS);
    return { torso: t.g, hips: k.g, sleeve: 0xece7da };
  },
  safari_coat(k) {
    const C = 0xbfa066, t = kit(); t.a(garment(1.04), C); t.a(G.torus(0.084, 0.022, 8, 20), 0xd9692c, [0, 0.472, 0], [Math.PI / 2, 0, 0], [1, 0.9, 1]); t.a(G.cone(0.034, 0.1, 6), 0xd9692c, [0, 0.415, 0.126], [Math.PI - 0.15, 0, 0], [1, 1, 0.45]);
    for (const s of [-1, 1]) for (const [y, w] of [[0.3, 0.07], [0.12, 0.08]]) { const p = chest(s * 0.62, y, 0.012); t.a(G.box(w, 0.072, 0.02), 0xab8c54, p, [0, s * 0.68, 0]); t.a(G.box(w * 1.06, 0.022, 0.026), 0x97783f, [p[0], p[1] + 0.03, p[2]], [0, s * 0.68, 0]); t.gold(G.sph(0.007, 8, 6), [p[0] + Math.sin(s * 0.68) * 0.014, p[1] + 0.028, p[2] + Math.cos(0.68) * 0.014]); }
    // משקפת
    for (const s of [-1, 1]) { t.a(G.cyl(0.026, 0.031, 0.07, 14), 0x2c2a2a, [s * 0.032, 0.235, 0.16], [0.12, 0, 0]); t.a(G.cyl(0.021, 0.021, 0.012, 12), 0x7fc4e6, [s * 0.032, 0.198, 0.156], [0.12, 0, 0], [1, 1, 1], 0.1); } t.a(G.box(0.05, 0.022, 0.03), 0x2c2a2a, [0, 0.245, 0.162]);
    for (const s of [-1, 1]) t.a(G.cyl(0.005, 0.005, 0.22, 5), 0x3a2a1c, [s * 0.062, 0.355, 0.137], [0.12, 0, s * 0.27]);
    t.a(G.cyl(0.166, 0.168, 0.048, 24), 0x5d3b20, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.8]); t.gold(G.box(0.05, 0.042, 0.014), [0, 0.03, 0.137]);
    skirt(k, 0xa88a52, 0.172, 0.27, 0.36); return { torso: t.g, hips: k.g, sleeve: 0xb0925a };
  },
  honey_coat(k) {
    const Y = 0xf3b52a, B = 0x2b2118, t = kit(); t.a(garment(1.03), 0xfbf0d2);
    for (const [y, r] of [[0.07, 0.156], [0.165, 0.15], [0.26, 0.168]]) t.a(G.cyl(r + 0.006, r + 0.002, 0.052, 26, true), y === 0.165 ? B : Y, [0, y, 0], [0, 0, 0], [1, 1, 0.79], 0.8, 0, DS);
    t.a(G.torus(0.098, 0.036, 9, 22), 0xfff6dc, [0, 0.465, 0], [Math.PI / 2, 0, 0], [1, 0.85, 1.2], 1);
    t.gold(G.cyl(0.046, 0.046, 0.016, 6), chest(0, 0.34, 0.006), [Math.PI / 2 - 0.1, 0, 0]); t.a(G.cyl(0.033, 0.033, 0.02, 6), 0xffa716, chest(0, 0.34, 0.008), [Math.PI / 2 - 0.1, 0, 0], [1, 1, 1], 0.2);
    for (let i = 0; i < 4; i++) { const r0 = 0.19 + i * 0.032; k.a(new THREE.CylinderGeometry(r0, r0 + 0.032, 0.1, 22, 1, true), i % 2 ? B : Y, [0, 0.0 - i * 0.1, 0], [0, 0, 0], [1, 1, 0.88], 0.8, 0, DS); }
    return { torso: t.g, hips: k.g, sleeve: 0xefe0b8 };
  },
  candy_coat(k) {
    const P = 0xf58fb4, W = 0xfff4f4, t = kit(); t.a(garment(1.04), P);
    // פסים אלכסוניים כמו מקל סוכר
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const pts = Array.from({ length: 7 }, (_, j) => { const y = j * 0.062 + 0.01, [x, yy, z] = chest(a + j * 0.16, y, 0.001); return new THREE.Vector3(x, yy, z); }); t.a(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0125, 6), W, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.5); }
    [0x5ec8e8, 0xffd84a, 0x8be08a].forEach((c, i) => t.a(new THREE.SphereGeometry(0.03, 14, 8, 0, TAU, 0, Math.PI / 2), c, chest(0, 0.1 + i * 0.1, 0.008), [Math.PI / 2, 0, 0], [1, 0.9, 1], 0.35));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; t.a(G.sph(0.034, 10, 8), W, [Math.sin(a) * 0.1, 0.466, Math.cos(a) * 0.084]); }
    skirt(k, P, 0.18, 0.32, 0.42); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; k.a(G.sph(0.048, 10, 8), W, [Math.sin(a) * 0.312, -0.375, Math.cos(a) * 0.275], [0, 0, 0], [1.15, 0.8, 1]); k.a(G.capsule(0.03, 0.06, 4, 8), 0xffc9dc, [Math.sin(a + 0.22) * 0.2, -0.05 - (i % 2) * 0.035, Math.cos(a + 0.22) * 0.176], [0.3 * Math.cos(a), 0, -0.3 * Math.sin(a)]); }
    return { torso: t.g, hips: k.g, sleeve: 0xffd3e2 };
  },
  toys_coat(k) {
    const R = 0xc4262e, W = 0xfaf6ec, t = kit(); t.a(garment(1.05), R, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.45);
    for (const s of [-1, 1]) { const pts = Array.from({ length: 8 }, (_, j) => new THREE.Vector3(...chest(s * (0.75 - j * 0.215), 0.43 - j * 0.052, 0.004))); t.a(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0165, 6), W, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.5); t.gold(G.cyl(0.06, 0.066, 0.022, 18), [s * 0.185, 0.452, 0], [0, 0, -s * 0.28]); for (let i = 0; i < 8; i++) { const a = -0.3 + (i / 7) * (Math.PI + 0.6); t.gold(G.sph(0.011, 8, 6), [s * (0.187 + Math.sin(a) * 0.064), 0.436 - Math.sin(a) * 0.018, Math.cos(a) * 0.064]); } }
    t.gold(G.cyl(0.033, 0.033, 0.014, 18), chest(0, 0.245, 0.018), [Math.PI / 2, 0, 0]); for (const y of [0.1, 0.34, 0.41]) t.gold(G.sph(0.0135, 10, 8), chest(0, y, 0.008)); t.gold(G.cyl(0.076, 0.088, 0.045, 20), [0, 0.475, 0]);
    t.a(G.cyl(0.166, 0.168, 0.048, 24), W, [0, 0.025, 0], [0, 0, 0], [1, 1, 0.8]); t.gold(G.box(0.056, 0.05, 0.014), [0, 0.025, 0.136]);
    skirt(k, 0x243a7a, 0.178, 0.3, 0.38, 0.5); k.gold(G.torus(0.298, 0.01, 5, 28), [0, -0.355, 0], [Math.PI / 2, 0, 0], [1, 0.88, 1]);
    return { torso: t.g, hips: k.g, sleeve: 0xa81f27 };
  },
  wizard_coat(k) {
    const P = 0x4a2f9a, D = 0x35207a, t = kit(); t.a(garment(1.05), P);
    t.a(new THREE.CylinderGeometry(0.145, 0.245, 0.16, 26, 1, true), D, [0, 0.415, 0], [0, 0, 0], [1, 1, 0.82], 0.85, 0, DS); t.gold(G.torus(0.243, 0.009, 5, 30), [0, 0.336, 0], [Math.PI / 2, 0, 0], [1, 0.82, 1]);
    t.a(new THREE.CylinderGeometry(0.15, 0.1, 0.1, 22, 1, true, 0.75, TAU - 1.5), D, [0, 0.52, -0.012], [-0.1, 0, 0], [1, 1, 0.9], 0.85, 0, DS);
    t.gold(G.torus(0.026, 0.009, 6, 16, Math.PI * 1.3), [0, 0.375, 0.214], [-0.25, 0, 2.3]); t.a(G.cyl(0.166, 0.168, 0.05, 24), 0xe6b34a, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.8], 0.35, 0.8);
    for (const [a, y, r] of [[0.35, 0.14, 0.024], [-0.5, 0.22, 0.02], [-0.15, 0.11, 0.016]]) t.a(star(r, 0.005), 0xffe28a, chest(a, y, 0.006), [0, a, 0.3]);
    skirt(k, P, 0.178, 0.36, 0.5); k.gold(G.torus(0.357, 0.012, 5, 30), [0, -0.415, 0], [Math.PI / 2, 0, 0], [1, 0.88, 1]); k.a(new THREE.CylinderGeometry(0.183, 0.362, 0.495, 8, 1, true, -0.3, 0.6), D, [0, -0.17, 0.004], [0, 0, 0], [1, 1, 0.89], 0.85, 0, DS);
    for (let i = 0; i < 9; i++) { const a = 0.5 + (i / 9) * (TAU - 0.6), y = -0.14 - (i % 3) * 0.085, R = 0.178 + (0.08 - y - 0.0) * 0.364; k.a(star(0.03 - (i % 2) * 0.008, 0.005), 0xffe28a, [Math.sin(a) * (R + 0.004), y, Math.cos(a) * (R + 0.004) * 0.88], [0, 0, 0], [1, 1, 1], 0.5, 0, { emissive: 0xffc84a, emissiveIntensity: 0.3 }).rotation.set(-0.35, a, i, 'YXZ'); }
    return { torso: t.g, hips: k.g, sleeve: 0x3f2788 };
  },
  space_coat(k) {
    const W = 0xeef0f3, O = 0xe8652c, t = kit(); t.a(garment(1.12), W, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.5); t.a(G.torus(0.105, 0.028, 8, 24), 0x8b93a2, [0, 0.478, 0], [Math.PI / 2, 0, 0], [1, 0.92, 1], 0.3, 0.7);
    for (const y of [0.1, 0.02]) t.a(G.torus(0.158, 0.022, 8, 26), W, [0, y, 0], [Math.PI / 2, 0, 0], [1, 0.8, 1], 0.5); for (const s of [-1, 1]) { t.a(G.sph(0.088, 14, 10), O, [s * 0.196, 0.41, 0], [0, 0, 0], [1.1, 0.95, 1.08], 0.5); }
    t.a(G.box(0.17, 0.12, 0.05), 0x46505f, [0, 0.265, 0.155], [-0.08, 0, 0]); [0xff5a3a, 0xffd03a, 0x52d273].forEach((c, i) => t.a(G.cyl(0.0125, 0.0125, 0.014, 10), c, [-0.05 + i * 0.05, 0.295, 0.181], [Math.PI / 2, 0, 0], [1, 1, 1], 0.3, 0, { emissive: c, emissiveIntensity: 0.45 })); t.a(G.box(0.12, 0.04, 0.008), 0x6fd6ff, [0, 0.243, 0.184], [-0.08, 0, 0], [1, 1, 1], 0.2, 0, { emissive: 0x2a9ad8, emissiveIntensity: 0.5 });
    t.a(G.box(0.28, 0.34, 0.12), 0xd9dde3, [0, 0.27, -0.2], [0, 0, 0], [1, 1, 1], 0.5); for (const s of [-1, 1]) { t.a(G.cyl(0.046, 0.046, 0.32, 14), O, [s * 0.085, 0.27, -0.275]); t.a(G.sph(0.046, 12, 8), O, [s * 0.085, 0.43, -0.275]); }
    k.a(G.sph(0.2, 20, 14), W, [0, -0.02, 0], [0, 0, 0], [1, 0.85, 0.9], 0.5); k.a(G.torus(0.186, 0.018, 7, 26), O, [0, 0.03, 0], [Math.PI / 2, 0, 0], [1, 0.88, 1]);
    return { torso: t.g, hips: k.g, sleeve: 0xe2e5ea };
  },
  ice_coat(k) {
    const C = 0x8fcdea, W = 0xfafdff, t = kit(); t.a(garment(1.04), C, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.55);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; t.a(G.sph(0.048, 10, 8), W, [Math.sin(a) * 0.145, 0.445 + Math.cos(a) * -0.008, Math.cos(a) * 0.112], [0, 0, 0], [1, 1, 1], 1); }
    t.a(G.octa(0.04), 0x2f8fe0, [0, 0.38, 0.165], [0, 0, 0], [0.8, 1.25, 0.5], 0.1, 0.1, { emissive: 0x1a6ad0, emissiveIntensity: 0.5, flatShading: true });
    for (const [a, y] of [[0.0, 0.24], [0.0, 0.13]]) for (let j = 0; j < 3; j++) t.a(G.box(0.07 - (y < 0.2 ? 0.02 : 0), 0.008, 0.006), W, chest(a, y, 0.006), [0, 0, (j / 3) * Math.PI]);
    t.a(G.cyl(0.163, 0.166, 0.04, 24), 0xdff3fc, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.8], 0.25, 0.4);
    const cape = new THREE.CylinderGeometry(0.2, 0.46, 0.95, 22, 3, true, Math.PI * 0.62, Math.PI * 0.76); t.a(cape, 0xcfeaf7, [0, 0.0, -0.03], [0, 0, 0], [1, 1, 0.9], 0.6, 0, DS);
    for (let i = 0; i < 9; i++) { const a = Math.PI * 0.62 + (i / 8) * Math.PI * 0.76; t.a(G.sph(0.05, 10, 8), W, [Math.sin(a) * 0.455, -0.465, Math.cos(a) * 0.41 - 0.03], [0, 0, 0], [1.2, 0.8, 1], 1); }
    skirt(k, C, 0.176, 0.33, 0.46, 0.55); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; k.a(G.sph(0.046, 10, 8), W, [Math.sin(a) * 0.322, -0.395, Math.cos(a) * 0.284], [0, 0, 0], [1.2, 0.85, 1], 1); }
    return { torso: t.g, hips: k.g, sleeve: 0x7fc0e0 };
  },
  season_autumn(k) {
    const t = kit(), cols = [0xd9692c, 0xc23f24, 0xe9a73a, 0x9a3a22, 0xf0c14b]; t.a(garment(1.03), 0x6b4226);
    for (let r = 0; r < 6; r++) { const n = 8 + r, R = 0.17 + r * 0.05, y = 0.46 - r * 0.135; for (let i = 0; i < n; i++) { const a = Math.PI * 0.55 + ((i + (r % 2) * 0.5) / n) * Math.PI * 0.9; t.a(leafGeo(0.25, 0.115), cols[(i * 2 + r) % 5], [Math.sin(a) * R, y, Math.cos(a) * R * 0.86 - 0.02], [0, 0, 0], [1, 1, 1], 0.75, 0, DS).rotation.set(-0.3, a, ((i * 7 + r * 3) % 5 - 2) * 0.09, 'YXZ'); } }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; t.a(leafGeo(0.13, 0.06), cols[i % 5], [Math.sin(a) * 0.11, 0.49, Math.cos(a) * 0.09], [0, 0, 0], [1, 1, 1], 0.75, 0, DS).rotation.set(-0.85, a, 0, 'YXZ'); }
    t.a(G.sph(0.03, 12, 8), 0x8a5a2e, [0, 0.43, 0.13]); t.a(new THREE.SphereGeometry(0.034, 12, 6, 0, TAU, 0, Math.PI / 2), 0x5d3b20, [0, 0.436, 0.13]); t.a(G.cyl(0.166, 0.168, 0.045, 24), 0x4a2c18, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.8]);
    skirt(k, 0x7d4e2c, 0.172, 0.28, 0.38); return { torso: t.g, hips: k.g, sleeve: 0x6b4226 };
  },

  // ================= ביד (האחיזה ב-0, הפריט עולה לאורך Y) =================
  chef_ladle(k) {
    k.a(G.cyl(0.017, 0.021, 0.3, 12), 0x7a4e2b, [0, 0.02, 0]); k.a(G.cyl(0.011, 0.014, 0.62, 10), 0xc9cfd8, [0, 0.46, 0], [0, 0, 0], [1, 1, 1], 0.3, 0.8);
    k.a(lathe([[0.0, -0.085], [0.06, -0.072], [0.1, -0.03], [0.11, 0.02], [0.1, 0.02], [0.088, -0.022], [0.05, -0.058], [0, -0.07]], 22), 0xc9cfd8, [0, 0.8, 0.085], [1.15, 0, 0], [1, 1, 1], 0.3, 0.8, DS); k.a(G.torus(0.024, 0.006, 6, 14), 0xc9cfd8, [0, -0.15, 0], [0, 0, 0], [1, 1, 1], 0.3, 0.8);
    return { hand: k.g };
  },
  safari_net(k) {
    k.a(G.cyl(0.016, 0.019, 0.95, 10), 0xc99a55, [0, 0.2, 0]); for (const y of [-0.1, 0.1, 0.35]) k.a(G.torus(0.019, 0.005, 5, 12), 0x8a6230, [0, y, 0], [Math.PI / 2, 0, 0]);
    k.a(G.torus(0.15, 0.011, 6, 26), 0x5d3b20, [0, 0.82, 0]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, q = new THREE.CatmullRomCurve3([[Math.cos(a) * 0.148, 0.82 + Math.sin(a) * 0.148, 0], [Math.cos(a) * 0.12, 0.82 + Math.sin(a) * 0.12, -0.13], [Math.cos(a) * 0.045, 0.8 + Math.sin(a) * 0.045, -0.27], [0, 0.78, -0.31]].map((p) => new THREE.Vector3(...p))); k.a(new THREE.TubeGeometry(q, 8, 0.0035, 4), 0xf5f2e6); }
    for (const [r, z] of [[0.135, -0.07], [0.105, -0.16], [0.06, -0.24]]) k.a(G.torus(r, 0.0032, 4, 22), 0xf5f2e6, [0, 0.815, z]);
    // פרפר על הטבעת
    for (const s of [-1, 1]) { k.a(G.sph(0.03, 10, 8), 0x4aa8e8, [s * 0.027, 0.995, 0.012], [0, s * -0.5, s * 0.5], [1, 1.2, 0.14]); k.a(G.sph(0.021, 10, 8), 0xffc93f, [s * 0.021, 0.965, 0.012], [0, s * -0.5, -s * 0.3], [1, 1, 0.14]); } k.a(G.capsule(0.005, 0.045, 3, 6), 0x2c2622, [0, 0.98, 0.016]);
    return { hand: k.g };
  },
  honey_dipper(k) {
    const W = 0xc98f4c, H = { emissive: 0x8a4a00, emissiveIntensity: 0.25 }; k.a(G.cyl(0.015, 0.018, 0.85, 10), W, [0, 0.2, 0]); k.a(G.sph(0.026, 10, 8), W, [0, -0.23, 0]);
    for (let i = 0; i < 6; i++) { const r = 0.05 + Math.sin(((i + 0.7) / 6.4) * Math.PI) * 0.045; k.a(G.cyl(r, r, 0.024, 20), W, [0, 0.62 + i * 0.041, 0]); k.a(G.cyl(r * 0.84, r * 0.84, 0.02, 18), 0xf5a30f, [0, 0.6405 + i * 0.041, 0], [0, 0, 0], [1, 1, 1], 0.15, 0, H); } k.a(G.sph(0.035, 12, 8), W, [0, 0.855, 0]);
    k.a(loft([[0, 0.05, 0.03, 0.03], [0, -0.02, 0.024, 0.024], [0, -0.1, 0.012, 0.012], [0, -0.15, 0.02, 0.02], [0, -0.185, 0.003, 0.003]], 12, 10), 0xf5a30f, [0.06, 0.6, 0.03], [0, 0, 0], [1, 1, 1], 0.12, 0, H);
    return { hand: k.g };
  },
  sea_fish(k) {
    // דג ענק שמחזיקים בזנב
    const B = 0x3f93c8; k.a(loft([[0, 0.02, 0.026, 0.02], [0.0, 0.12, 0.045, 0.034], [0.01, 0.3, 0.105, 0.07], [0.014, 0.5, 0.135, 0.088], [0.008, 0.68, 0.118, 0.083], [0, 0.82, 0.07, 0.056], [-0.004, 0.89, 0.02, 0.02]], 30, 20), B, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.35);
    k.a(loft([[0.05, 0.16, 0.02, 0.022], [0.075, 0.32, 0.06, 0.064], [0.088, 0.5, 0.075, 0.08], [0.07, 0.68, 0.07, 0.076], [0.03, 0.82, 0.04, 0.05], [0.01, 0.886, 0.01, 0.01]], 20, 16), 0xeef4f2, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.35);
    for (const s of [-1, 1]) { k.a(G.sph(0.028, 12, 10), 0xffffff, [-0.02, 0.74, s * 0.066], [0, 0, 0], [1, 1, 0.6], 0.2); k.a(G.sph(0.016, 10, 8), 0x14161c, [-0.018, 0.746, s * 0.081], [0, 0, 0], [1, 1, 0.6], 0.1); const f = new THREE.ConeGeometry(0.06, 0.17, 4); k.a(f, 0xf09a3a, [0.03, 0.5, s * 0.105], [s * 2.4, 0, 0], [1, 1, 0.2]); k.a(G.cone(0.055, 0.15, 4), 0xf09a3a, [s * 0.05, -0.065, 0], [0, 0, Math.PI + s * 0.5], [1, 1, 0.25]); }
    k.a(G.cone(0.1, 0.24, 4), 0xf09a3a, [-0.135, 0.5, 0], [0, 0, 1.05], [1, 1, 0.12]); k.a(G.torus(0.02, 0.008, 6, 12), 0xd9705a, [0, 0.885, 0], [Math.PI / 2, 0, 0]);
    k.g.children.forEach((m) => { m.position.y -= 0.06; }); return { hand: k.g };
  },

  lollipop(k) {
    k.a(G.cyl(0.015, 0.015, 1.0, 10), 0xfbf5ea, [0, 0.15, 0]); k.a(G.cyl(0.2, 0.2, 0.055, 32), 0xfff0f4, [0, 0.82, 0], [Math.PI / 2, 0, 0], [1, 1, 1], 0.18); k.a(G.torus(0.2, 0.028, 8, 34), 0xf0457a, [0, 0.82, 0], [0, 0, 0], [1, 1, 1], 0.18);
    for (const z of [-1, 1]) for (let j = 0; j < 2; j++) { const pts = Array.from({ length: 26 }, (_, i) => { const u = i / 25, a = u * TAU * 1.5 + j * Math.PI; return new THREE.Vector3(Math.cos(a) * u * 0.18, 0.82 + Math.sin(a) * u * 0.18, z * 0.028); }); k.a(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.02, 6), j ? 0x5ec8e8 : 0xf0457a, [0, 0, 0], [0, 0, 0], [1, 1, 1], 0.18); }
    for (const s of [-1, 1]) k.a(G.cone(0.055, 0.11, 4), 0xffd84a, [s * 0.055, 0.56, 0.02], [0, 0, s * Math.PI / 2], [1, 1, 0.5]); k.a(G.sph(0.024, 10, 8), 0xf0b02e, [0, 0.56, 0.026]);
    return { hand: k.g };
  },
  umbrella(k) {
    const c = [0xd8453c, 0xfdf6e6]; k.a(G.cyl(0.013, 0.013, 1.15, 8), 0x6b4527, [0, 0.35, 0]); k.a(G.torus(0.05, 0.016, 7, 14, Math.PI), 0x6b4527, [0.05, -0.22, 0], [0, 0, Math.PI]);
    for (let i = 0; i < 8; i++) k.a(new THREE.SphereGeometry(0.46, 4, 8, (i / 8) * TAU, TAU / 8, 0, 1.15), c[i % 2], [0, 0.52, 0], [0, 0, 0], [1, 0.92, 1], 0.7, 0, DS); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.gold(G.sph(0.014, 8, 6), [Math.cos(a) * 0.42, 0.695, Math.sin(a) * 0.42]); } k.gold(G.cone(0.016, 0.07, 8), [0, 0.975, 0]);
    return { hand: k.g };
  },
  guitar(k) {
    const W = 0xd98a3c, D = 0x6b3a1c, s = new THREE.Shape(); s.moveTo(0, -0.2); s.bezierCurveTo(0.2, -0.2, 0.22, 0.02, 0.1, 0.07); s.bezierCurveTo(0.17, 0.14, 0.14, 0.27, 0.0, 0.27); s.bezierCurveTo(-0.14, 0.27, -0.17, 0.14, -0.1, 0.07); s.bezierCurveTo(-0.22, 0.02, -0.2, -0.2, 0, -0.2);
    const o = (d, b) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 14 }); k.a(o(0.075, 0.012), D, [0, 0.0, -0.02], [0, 0, 0], [1, 1, 1], 0.35); k.a(o(0.01, 0.0), W, [0, 0.0, 0.062], [0, 0, 0], [1, 1, 1], 0.3);
    k.a(G.cyl(0.046, 0.046, 0.01, 22), 0x24140a, [0, 0.085, 0.082], [Math.PI / 2, 0, 0]); k.a(G.torus(0.05, 0.008, 6, 24), 0xf0d8a8, [0, 0.085, 0.082]); k.a(G.box(0.11, 0.022, 0.02), D, [0, -0.08, 0.086]); k.a(G.box(0.05, 0.56, 0.03), D, [0, 0.45, 0.068]); k.a(G.box(0.075, 0.14, 0.028), D, [0, 0.79, 0.06]); for (let i = 0; i < 6; i++) k.a(G.box(0.05, 0.005, 0.006), 0xd8dce4, [0, 0.26 + i * 0.075, 0.085], [0, 0, 0], [1, 1, 1], 0.3, 0.8);
    for (let i = 0; i < 4; i++) k.a(G.cyl(0.0022, 0.0022, 0.83, 4), 0xf2f4f8, [-0.015 + i * 0.01, 0.335, 0.094], [0, 0, 0], [1, 1, 1], 0.3, 0.6); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) k.gold(G.sph(0.0125, 8, 6), [q * 0.047, 0.745 + i * 0.043, 0.06]);
    return { hand: k.g };
  },
  hour_staff(k) {
    const glass = new THREE.MeshStandardMaterial({ color: 0xd6f4ff, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false }); k.a(G.cyl(0.017, 0.021, 1.0, 10), 0x3a2a5a, [0, 0.12, 0]); for (const y of [-0.34, 0.1, 0.56]) k.gold(G.torus(0.022, 0.008, 6, 14), [0, y, 0], [Math.PI / 2, 0, 0]);
    for (const y of [0.645, 0.985]) k.gold(G.cyl(0.115, 0.115, 0.026, 24), [0, y, 0]); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; k.gold(G.cyl(0.009, 0.009, 0.33, 7), [Math.cos(a) * 0.097, 0.815, Math.sin(a) * 0.097]); }
    k.a(lathe([[0.075, -0.155], [0.085, -0.1], [0.05, -0.03], [0.012, 0], [0.05, 0.03], [0.085, 0.1], [0.075, 0.155]], 20), glass, [0, 0.815, 0]); const S = { emissive: 0x35c8f0, emissiveIntensity: 0.6 }; k.a(G.cone(0.066, 0.075, 16), 0x7fe6ff, [0, 0.698, 0], [0, 0, 0], [1, 1, 1], 0.5, 0, S); k.a(G.cone(0.055, 0.07, 16), 0x7fe6ff, [0, 0.868, 0], [Math.PI, 0, 0], [1, 1, 1], 0.5, 0, S); k.a(G.cyl(0.004, 0.004, 0.12, 5), 0x7fe6ff, [0, 0.77, 0], [0, 0, 0], [1, 1, 1], 0.5, 0, S); k.gold(G.sph(0.03, 12, 8), [0, 1.03, 0]);
    return { hand: k.g };
  },

  // ================= הילה =================
  season_spring(k) {
    const petals = [], cols = [0xffb7d2, 0xffd9e6, 0xff8fb8, 0xffffff], geo = G.sph(0.06, 10, 6), g = new THREE.Group();
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), 26), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 0.16, 0.62), c = new THREE.Color(); im.frustumCulled = false;
    for (let i = 0; i < 26; i++) { petals.push({ a: i * 2.399, y: (i * 0.618) % 1, r: 0.62 + ((i * 7) % 5) * 0.05, v: 0.35 + ((i * 3) % 4) * 0.08 }); im.setColorAt(i, c.setHex(cols[i % 4])); }
    const put = (t) => { petals.forEach((o, i) => { const y = (o.y + t * 0.07 * (1 + o.v)) % 1, a = o.a + t * o.v, k2 = Math.sin(y * Math.PI); p.set(Math.cos(a) * o.r, 0.25 + y * 1.55, Math.sin(a) * o.r); s.set(1, 0.16, 0.62).multiplyScalar(Math.min(1, k2 * 2.5) + 0.001); m.compose(p, q.setFromEuler(e.set(t * 1.3 + i, a, Math.sin(t + i))), s); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; };
    put(1); g.add(im); return { aura: g, update: (dt, t) => put(t) };
  },
  aura_snow: () => drift(G.octa(0.028), [0xffffff, 0xd6f0ff, 0xb8e2fb], 34, (i, t) => { const y = 1 - ((i * 0.618 + t * (0.055 + (i % 4) * 0.012)) % 1), a = i * 2.399 + Math.sin(t * 0.5 + i) * 0.22, r = 0.5 + ((i * 7) % 6) * 0.07; return [Math.cos(a) * r, 0.1 + y * 1.9, Math.sin(a) * r, t * 0.8 + i, a, Math.min(1, Math.sin(y * Math.PI) * 3) * (0.7 + (i % 3) * 0.3)]; }, { emissive: 0xffffff, emissiveIntensity: 0.12 }),
  // שתי כנפיים לכל פרפר
  aura_butterflies: () => { const w = new THREE.Shape(); w.moveTo(0, -0.01); w.bezierCurveTo(0.05, 0.09, 0.14, 0.09, 0.115, 0.02); w.bezierCurveTo(0.11, -0.005, 0.07, -0.01, 0.06, -0.015); w.bezierCurveTo(0.09, -0.05, 0.05, -0.1, 0, -0.03); return drift(new THREE.ShapeGeometry(w, 6), [0x4aa8f0, 0xffb02e, 0xf06aa8, 0x8a6af0], 16, (i, t) => { const n = i >> 1, s = i % 2 ? -1 : 1, a = n * 0.785 + t * (0.32 + (n % 3) * 0.07), r = 0.66 + Math.sin(t * 0.6 + n * 2) * 0.1, y = 0.55 + (n % 4) * 0.35 + Math.sin(t * 1.3 + n * 1.7) * 0.16; return [Math.cos(a) * r, y, Math.sin(a) * r, 0, 0, 1.15, [-0.5, -a + (s < 0 ? Math.PI : 0) , s * (0.35 + Math.sin(t * 11 + n) * 0.65) * (s < 0 ? -1 : 1)], n]; }, { side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.06 }); },
  aura_planets: () => { const g = new THREE.Group(), P = [[0x4a90e0, 0.075, 0.62, 0.55, 0.95], [0xe8763a, 0.055, 0.74, 0.8, 1.45], [0xf0c860, 0.09, 0.82, 0.4, 0.5], [0x8ad0a0, 0.045, 0.56, 1.05, 1.7]].map(([c, r, R, v, y], i) => { const p = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: 0.18 }); p.add(mesh(G.sph(r, 16, 12), m)); if (i === 2) p.add(mesh(G.torus(r * 1.6, r * 0.16, 6, 26), m, { rot: [1.2, 0.3, 0], scale: [1, 1, 0.5] })); g.add(p); return [p, R, v, y, i * 1.7]; }); const up = (dt, t) => P.forEach(([p, R, v, y, o]) => { const a = o + t * v; p.position.set(Math.cos(a) * R, y + Math.sin(a * 1.5) * 0.08, Math.sin(a) * R); p.rotation.y = t; }); up(0, 1); return { aura: g, update: up }; },
};
/** הילה לתמונה בחנות: אשכול קטן במקום טבעת רחבה סביב דמות */
export function auraSample(id) {
  const g = new THREE.Group(), src = WEAR[id](kit()).aura, im = src.children.find((o) => o.isInstancedMesh), c = new THREE.Color();
  if (!im) { const P = [...src.children]; P.forEach((p, i) => { g.add(p); p.position.set([-0.13, 0.13, 0.0, 0.0][i] || 0, [0.02, 0.06, -0.13, 0.2][i] || 0, 0); }); return g; }
  const fly = id === 'aura_butterflies', n = fly ? 8 : 9; for (let i = 0; i < n; i++) { im.getColorAt(i, c); const k = fly ? i >> 1 : i, a = k * 2.4, r = (fly ? 0.17 : 0.06) * Math.sqrt(k), m = new THREE.Mesh(im.geometry, im.material.clone()); m.material.color.copy(c); m.position.set(Math.cos(a) * r, Math.sin(a) * r, k * 0.01); if (fly) m.rotation.set(0.1, (i % 2 ? Math.PI : 0) + (i % 2 ? -0.5 : 0.5), 0); else { m.rotation.set(0.9 * Math.sin(k), 0.5, k * 0.9); if (id === 'season_spring') m.scale.set(1, 0.25, 0.62); } g.add(m); }
  return g;
}
/** בונה פריט לבוש של סט, או null כשזה לא פריט כזה */
export const SET_AURAS = ['season_spring', 'aura_snow', 'aura_butterflies', 'aura_planets'];
export const buildSetWear = (id) => (WEAR[id] ? WEAR[id](kit()) : null);

// ================= כסאות: מושב בגובה 0.54, גב ב-z = -0.45, רשת אחת =================
const THRONES = {
  captain_throne(b) {
    const S = 0xf3c9c0, S2 = 0xe79f95, PE = 0xfff6ec, SAND = 0xe6cf9c;
    b.cyl(0.78, 0.9, 0.12, SAND, [0, 0.06, 0], 26); b.cyl(0.55, 0.66, 0.34, 0xe8b9a8, [0, 0.27, -0.03], 22); b.sph(0.52, PE, [0, 0.45, 0.02], [1, 0.22, 0.95], 22);
    // מניפת הצדף
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.27, l = 1.12 - Math.abs(i - 4) * 0.055; b.add(loft([[0, 0, 0.045, 0.03], [0, l * 0.4, 0.075, 0.095], [0, l * 0.8, 0.075, 0.15], [0, l, 0.045, 0.13], [0, l * 1.06, 0.005, 0.03]], 12, 10).rotateY(Math.PI / 2), i % 2 ? S2 : S, [Math.sin(a) * 0.08, 0.5, -0.47 - Math.abs(i - 4) * -0.022], [-0.1, 0, -a]); }
    b.sph(0.1, PE, [0, 0.62, -0.38], undefined, 14);
    for (const s of [-1, 1]) { b.add(loft([[0, 0, 0.03, 0.03], [0.1, 0.02, 0.1, 0.1], [0.3, 0.05, 0.12, 0.12], [0.5, 0.04, 0.085, 0.085], [0.64, 0, 0.02, 0.02]], 16, 12).rotateY(-Math.PI / 2), S2, [s * 0.52, 0.66, -0.36]); for (let i = 0; i < 4; i++) b.tor(0.085 + Math.sin((i + 1) * 0.6) * 0.03, 0.014, PE, [s * 0.52, 0.69, -0.2 + i * 0.13], [0, 0, 0], TAU, false, 16); b.cyl(0.075, 0.1, 0.36, 0xe8b9a8, [s * 0.52, 0.4, 0.05], 12); b.sph(0.06, PE, [s * 0.62, 0.17, 0.42], undefined, 12); }
    const st = star(0.13, 0.04); b.add(st, 0xf08a3c, [0.36, 0.13, 0.66], [-1.35, 0, 0.3]); b.sph(0.045, PE, [-0.28, 0.16, 0.68], undefined, 12); b.cone(0.07, 0.17, 0xd98a7a, [-0.44, 0.15, 0.6], 10, [0, 0, 1.3]);
  },
  forest_throne(b) {
    const BK = 0x6b4527, BK2 = 0x7d5533, IN = 0xdcb57c;
    b.cyl(0.52, 0.6, 0.44, BK, [0, 0.3, 0], 18); b.cyl(0.5, 0.52, 0.03, IN, [0, 0.525, 0], 22); for (const r of [0.14, 0.27, 0.4]) b.tor(r, 0.008, 0xb48a52, [0, 0.541, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; b.cyl(0.05, 0.085, 0.42, i % 2 ? BK2 : BK, [Math.sin(a) * 0.535, 0.28, Math.cos(a) * 0.535], 7); b.add(G.capsule(0.07, 0.2, 3, 8), BK2, [Math.sin(a) * 0.66, 0.07, Math.cos(a) * 0.66], [Math.PI / 2 - 0.35, 0, -a].map((v, k) => (k === 2 ? 0 : v)), [1, 1, 1]); }
    // הגב: לוח עץ עם קליפה, מעוגל למעלה
    const sh = new THREE.Shape(); sh.moveTo(-0.4, 0.4); sh.lineTo(-0.44, 1.2); sh.quadraticCurveTo(-0.34, 1.66, 0.06, 1.72); sh.quadraticCurveTo(0.42, 1.62, 0.44, 1.18); sh.lineTo(0.4, 0.4); b.add(new THREE.ExtrudeGeometry(sh, { depth: 0.13, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 14 }), BK, [0, 0, -0.6]);
    const inS = new THREE.Shape(); inS.moveTo(-0.32, 0.5); inS.lineTo(-0.35, 1.18); inS.quadraticCurveTo(-0.27, 1.54, 0.05, 1.6); inS.quadraticCurveTo(0.34, 1.52, 0.35, 1.16); inS.lineTo(0.32, 0.5); b.add(new THREE.ExtrudeGeometry(inS, { depth: 0.02, bevelEnabled: false, curveSegments: 14 }), IN, [0, 0, -0.455]);
    for (const [r, y] of [[0.07, 1.2], [0.14, 1.2], [0.21, 1.2]]) b.tor(r, 0.008, 0xb48a52, [0, y, -0.432], undefined, TAU);
    for (const s of [-1, 1]) { b.cyl(0.055, 0.07, 0.66, BK2, [s * 0.52, 0.8, -0.1], 9, [Math.PI / 2, 0, 0]); b.cyl(0.057, 0.057, 0.02, IN, [s * 0.52, 0.8, 0.235], 12, [Math.PI / 2, 0, 0]); b.cyl(0.05, 0.065, 0.5, BK, [s * 0.52, 0.55, 0.12], 8); }
    const mush = (x, y, z, r) => { b.cyl(r * 0.3, r * 0.4, r * 1.1, 0xf3e6cc, [x, y + r * 0.5, z], 10); b.hemi(r, 0xc63a2c, [x, y + r * 0.95, z], [1, 0.75, 1]); for (const [a, q] of [[0.3, 0.6], [2.2, 0.7], [-1.6, 0.55]]) b.sph(r * 0.17, 0xfbf4e4, [x + Math.sin(a) * r * q, y + r * 1.42, z + Math.cos(a) * r * q], undefined, 8); };
    mush(0.62, 0.1, 0.5, 0.14); mush(0.46, 0.1, 0.68, 0.09); mush(-0.44, 1.36, -0.5, 0.1); for (let i = 0; i < 7; i++) b.sph(0.13 - (i % 3) * 0.02, [0x5b9140, 0x78ac4c, 0x4a7f38][i % 3], [-0.3 + i * 0.115, 1.6 + Math.sin(i * 0.52) * 0.13, -0.5 + (i % 2) * 0.06], undefined, 9); for (let i = 0; i < 5; i++) b.sph(0.09, 0x5b9140, [-0.66 + i * 0.05, 0.1, 0.2 + i * 0.12], [1, 0.6, 1], 8);
  },
  toys_throne(b) {
    const R = 0xd63a34, Bl = 0x2f6fd0, Y = 0xffc93a, Gn = 0x3fae5a, W = 0xfbf5e6;
    b.box(1.14, 0.44, 0.98, Bl, [0, 0.28, -0.06]); for (const y of [0.1, 0.48]) b.box(1.2, 0.07, 1.04, Y, [0, y, -0.06]); b.box(0.96, 0.05, 0.84, R, [0, 0.525, -0.03]);
    for (const x of [-0.3, 0, 0.3]) b.add(star(0.1, 0.02), Y, [x, 0.29, 0.43]);
    // המכסה הפתוח הוא הגב
    b.box(1.14, 1.0, 0.1, R, [0, 1.06, -0.56], [-0.08, 0, 0]); b.add(G.cyl(0.57, 0.57, 0.1, 26), R, [0, 1.52, -0.597], [Math.PI / 2 - 0.08, 0, 0], [1, 1, 0.55]); b.box(0.94, 0.8, 0.03, W, [0, 1.06, -0.5], [-0.08, 0, 0]); b.add(star(0.27, 0.04), Y, [0, 1.12, -0.49], [-0.08, 0, 0]);
    // קוביות כידיות
    const cube = (x, y, z, s, c, r = 0) => { b.box(s, s, s, c, [x, y, z], [0, r, 0]); b.box(s * 0.66, s * 0.66, s * 1.03, W, [x, y, z], [0, r, 0]); b.sph(s * 0.18, c, [x + Math.sin(r) * s * 0.52, y, z + Math.cos(r) * s * 0.52], [1, 1, 0.4], 10); };
    for (const s of [-1, 1]) { cube(s * 0.5, 0.67, 0.16, 0.25, s < 0 ? Gn : Y, s * 0.06); cube(s * 0.5, 0.67, -0.14, 0.25, s < 0 ? R : Bl, -s * 0.05); }
    cube(-0.66, 0.13, 0.6, 0.24, R, 0.4); b.sph(0.14, Gn, [0.6, 0.15, 0.62], undefined, 16); b.tor(0.14, 0.018, W, [0.6, 0.15, 0.62], [0.5, 0.3, 0]); for (const s of [-1, 1]) { b.sph(0.1, Y, [s * 0.56, 1.58, -0.58], undefined, 12); }
  },
  space_throne(b) {
    const W = 0xeef0f3, O = 0xe8652c, D = 0x3a4250, GR = 0x9aa2b0;
    b.cyl(0.62, 0.74, 0.12, GR, [0, 0.07, 0], 26); b.tor(0.66, 0.035, 0x5ad8ff, [0, 0.11, 0], [Math.PI / 2, 0, 0], TAU, true); b.cyl(0.2, 0.3, 0.24, D, [0, 0.24, -0.04], 16);
    b.add(new THREE.LatheGeometry(V([[0, 0], [0.42, 0.02], [0.55, 0.12], [0.57, 0.2], [0.5, 0.2], [0, 0.15]]), 24), W, [0, 0.34, -0.02]); b.add(G.sph(0.44, 20, 12), O, [0, 0.5, 0.0], undefined, [1, 0.16, 0.95]);
    b.add(loft([[0, 0, 0.1, 0.4], [-0.06, 0.35, 0.1, 0.43], [-0.1, 0.72, 0.1, 0.39], [-0.1, 0.98, 0.09, 0.27], [-0.08, 1.12, 0.03, 0.12]], 18, 18).rotateY(-Math.PI / 2), W, [0, 0.5, -0.44]); b.add(loft([[0, 0, 0.05, 0.28], [-0.05, 0.3, 0.06, 0.31], [-0.085, 0.6, 0.05, 0.27], [-0.09, 0.66, 0.01, 0.1]], 14, 16).rotateY(-Math.PI / 2), O, [0, 0.58, -0.375]); b.add(G.capsule(0.095, 0.26, 5, 12), O, [0, 1.38, -0.465], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) { b.box(0.15, 0.09, 0.62, W, [s * 0.52, 0.77, -0.02]); b.box(0.1, 0.3, 0.16, D, [s * 0.5, 0.6, -0.14]); [0xff5a3a, 0xffd03a, 0x52d273].forEach((c, i) => b.sph(0.022, c, [s * 0.52, 0.822, -0.14 + i * 0.075], undefined, 8, true)); b.cyl(0.05, 0.11, 0.34, GR, [s * 0.3, 0.6, -0.66], 12); b.cone(0.085, 0.2, 0xff9a3a, [s * 0.3, 0.36, -0.66], 4, [Math.PI, 0, 0], true); }
    b.cyl(0.014, 0.018, 0.15, D, [0.52, 0.87, 0.2], 8, [0.2, 0, 0]); b.sph(0.042, 0xff4a3a, [0.52, 0.955, 0.217], undefined, 12);
  },
  cloud_throne(b) {
    const W = 0xfdfeff, S = 0xdcebfa, Y = 0xffd45a; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; b.sph(0.27 + (i % 3) * 0.05, i % 2 ? W : S, [Math.sin(a) * 0.52, 0.24, Math.cos(a) * 0.46], undefined, 16); } b.sph(0.56, W, [0, 0.3, 0], [1, 0.52, 0.95], 22); b.sph(0.42, 0xfff2c8, [0, 0.47, 0.03], [1, 0.22, 0.95], 20);
    for (const [x, y, r] of [[0, 1.0, 0.44], [-0.36, 0.86, 0.33], [0.36, 0.86, 0.33], [-0.22, 1.36, 0.32], [0.24, 1.4, 0.3], [0, 1.58, 0.26]]) b.sph(r, x ? W : S, [x, y, -0.55], [1, 1, 0.68], 18); for (const s of [-1, 1]) { b.sph(0.2, W, [s * 0.54, 0.66, -0.08], [0.9, 0.85, 1.5], 16); b.sph(0.16, S, [s * 0.55, 0.69, 0.22], undefined, 14); }
    b.add(G.torus(0.72, 0.045, 8, 40, Math.PI), 0xf0695a, [0, 0.95, -0.72]); b.add(G.torus(0.8, 0.045, 8, 40, Math.PI), Y, [0, 0.95, -0.74]); b.add(G.torus(0.88, 0.045, 8, 40, Math.PI), 0x6ab8f0, [0, 0.95, -0.76]); for (const [x, y, z] of [[-0.66, 0.2, 0.52], [0.7, 0.3, 0.44], [0.3, 1.62, -0.3]]) b.add(star(0.1, 0.03), Y, [x, y, z], [-0.2, x * 0.4, 0.2], undefined, true);
  },
  crystal_throne(b) {
    const A = 0x9a7cf0, L = 0xc8b4ff, C = 0x6fdcf0, S = 0x5d6478, cr = (x, y, z, h, r, c, rx = 0, rz = 0, glow = false) => { b.cyl(r, r * 0.86, h, c, [x, y + h / 2, z], 6, [rx, 0.3, rz], glow); const q = new THREE.Euler(rx, 0.3, rz), t = new THREE.Vector3(0, h / 2 + r * 0.8, 0).applyEuler(q); b.cone(r, r * 1.6, c, [x + t.x, y + h / 2 + t.y, z + t.z], 6, [rx, 0.3, rz], glow); };
    b.add(new THREE.DodecahedronGeometry(0.72), S, [0, 0.15, 0], [0.3, 0.4, 0], [1.1, 0.5, 1.05]); b.cyl(0.52, 0.6, 0.3, 0x747c92, [0, 0.37, 0], 8); b.box(0.9, 0.08, 0.8, A, [0, 0.52, 0]);
    for (const [x, h, r, c, rz] of [[0, 1.25, 0.2, L, 0], [-0.24, 1.0, 0.17, A, 0.1], [0.24, 1.0, 0.17, A, -0.1], [-0.45, 0.68, 0.13, C, 0.22], [0.45, 0.68, 0.13, C, -0.22]]) cr(x, 0.4, -0.5, h, r, c, -0.08, rz); for (const s of [-1, 1]) { b.box(0.14, 0.1, 0.62, L, [s * 0.52, 0.76, -0.04]); cr(s * 0.52, 0.35, 0.24, 0.42, 0.085, A); cr(s * 0.7, 0.05, 0.3, 0.3, 0.1, C, 0.2, -s * 0.4, true); cr(s * 0.42, 0.02, 0.62, 0.16, 0.07, L, 0.4, -s * 0.2); }
  },
  book_throne(b) {
    const P = 0xf6ecd2, book = (x, y, z, w, h, d, c, r = 0) => { b.box(w, h, d, P, [x, y + h / 2, z], [0, r, 0]); for (const k of [0, 1]) b.box(w + 0.06, 0.03, d + 0.05, c, [x, y + (k ? h - 0.012 : 0.012), z], [0, r, 0]); b.box(0.035, h, d + 0.05, c, [x - Math.cos(r) * (w / 2 + 0.018), y + h / 2, z + Math.sin(r) * (w / 2 + 0.018)], [0, r, 0]); b.box(0.04, h * 0.3, d * 0.5, GD, [x - Math.cos(r) * (w / 2 + 0.022), y + h / 2, z + Math.sin(r) * (w / 2 + 0.022)], [0, r, 0]); }, GD = 0xe6b34a;
    book(0, 0, 0, 1.18, 0.17, 1.1, 0x8c2f2a, 0.05); book(0.02, 0.17, -0.02, 1.1, 0.14, 1.02, 0x234f7a, -0.05); book(0, 0.31, 0, 1.04, 0.15, 0.96, 0x2f6b4a, 0.03); b.box(0.9, 0.08, 0.84, 0xc8402e, [0, 0.5, 0.02]);
    // הגב: ספר ענק פתוח
    b.box(1.16, 1.36, 0.07, 0x4a2f7a, [0, 1.14, -0.6], [-0.08, 0, 0]); for (const s of [-1, 1]) { b.box(0.5, 1.22, 0.07, P, [s * 0.265, 1.15, -0.535], [-0.08, s * -0.13, 0]); for (let i = 0; i < 6; i++) b.box(0.34 - (i % 3) * 0.05, 0.022, 0.012, 0xb09c74, [s * 0.27, 1.56 - i * 0.14, -0.53 + i * 0.011], [-0.08, s * -0.13, 0]); b.box(0.17, 0.17, 0.05, GD, [s * 0.51, 1.77, -0.63], [-0.08, 0, 0.78]); }
    for (const s of [-1, 1]) { const C = s < 0 ? [0xd98a2c, 0x2f6b4a] : [0x234f7a, 0x8c2f2a]; book(s * 0.54, 0.46, 0.0, 0.2, 0.14, 0.66, C[0], s * 0.04); book(s * 0.54, 0.6, 0.02, 0.18, 0.13, 0.6, C[1], -s * 0.06); } b.box(0.07, 0.34, 0.015, 0xd8453c, [0.1, 0.45, 0.56], [0.1, 0, 0]); book(-0.66, 0, 0.5, 0.34, 0.1, 0.26, 0xd98a2c, 0.5); b.cyl(0.05, 0.06, 0.16, 0xfbf6e6, [-0.66, 0.19, 0.5], 12); b.cone(0.026, 0.08, 0xffb030, [-0.66, 0.32, 0.5], 8, undefined, true);
  },
  season_summer(b) {
    const WD = 0xd9a765, cols = [0x2fa8d8, 0xfdf6e4], SAND = 0xf0d9a2;
    b.cyl(0.82, 0.95, 0.1, SAND, [0, 0.05, 0], 28);
    for (const s of [-1, 1]) { b.cyl(0.036, 0.036, 1.72, WD, [s * 0.46, 0.94, -0.33], 10, [-0.42, 0, 0]); b.cyl(0.036, 0.036, 1.2, WD, [s * 0.52, 0.42, -0.1], 10, [1.03, 0, 0]); b.box(0.09, 0.045, 0.76, WD, [s * 0.55, 0.79, -0.06]); b.cyl(0.03, 0.03, 0.66, WD, [s * 0.55, 0.46, 0.22], 8); }
    for (const [y, z] of [[1.7, -0.67], [0.5, 0.38], [0.22, -0.02]]) b.cyl(0.034, 0.034, 1.0, WD, [0, y, z], 10, [0, 0, Math.PI / 2]);
    // הבד: פסים לאורך, נופל למושב
    const path = [[1.7, -0.66], [1.3, -0.57], [0.86, -0.46], [0.56, -0.28], [0.5, 0.0], [0.53, 0.38]], cv = new THREE.CatmullRomCurve3(path.map(([y, z]) => new THREE.Vector3(0, y, z)));
    for (let i = 0; i < 7; i++) { const w = 0.86 / 7, x = (i - 3) * w, g = new THREE.BoxGeometry(w, 0.025, 1, 1, 1, 18), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = p.getZ(j) + 0.5, c = cv.getPoint(t), d = cv.getTangent(t), o = p.getY(j); p.setXYZ(j, p.getX(j), c.y + d.z * o, c.z - d.y * o); } g.computeVertexNormals(); b.add(g, cols[i % 2], [x, 0, 0]); }
    // שמשייה
    b.cyl(0.028, 0.028, 2.5, 0xf5efe0, [0.74, 1.25, -0.5], 10, [0.05, 0, 0.12]); for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(0.74, 0.34, 4, 1, true, (i / 8) * TAU, TAU / 8), i % 2 ? 0xf5f0e0 : 0xee5a4a, [0.58, 2.5, -0.45], [0.05, 0, 0.12]); b.sph(0.045, 0xffc93a, [0.56, 2.69, -0.44], undefined, 10);
    for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.17, 6, 12, (i / 6) * TAU, TAU / 6), [0xee5a4a, 0xfdf6e4, 0x2fa8d8, 0xfdf6e4, 0xffc93a, 0xfdf6e4][i], [-0.66, 0.26, 0.52], [0.5, 0.3, 0.2]); b.add(star(0.1, 0.03), 0xf08a3c, [0.5, 0.11, 0.66], [-1.5, 0, 0.3]);
  },
};
/** חומר הכסאות: צבע בקודקודים, חלק (בלי פאות) */
export const SEAT_SOLID = matte({ vertexColors: true });
export const hasThrone = (id) => !!THRONES[id];
export function buildThroneGeo(id) { const b = new Builder(true); THRONES[id](b); return b.build(); }
