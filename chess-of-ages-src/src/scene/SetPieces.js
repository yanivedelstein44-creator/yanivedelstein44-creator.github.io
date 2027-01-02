/**
 * כלי השחמט של הסטים (config/Sets.js). הצללית נשארת של שחמט רגיל: רגלי נמוך ועגול, צריח עם שיניים, פרש סוס, רץ מחודד,
 * מלכה עם כתר ומלך גבוה עם סמל למעלה. הסט משנה את החומר, הצווארון, הכתר והקישוטים. שני הצדדים באותו סט, אחד בהיר ואחד כהה.
 * style: פונקציות שמקבלות add(גאומטריה, 'body'|'accent', מיקום, סיבוב, קנה מידה) ומחליפות את ברירת המחדל של PieceFactory.
 */
import * as THREE from 'three';
import { woodTex, marbleTex, speckleTex, addRim, loft, TAU } from './kit.js';
import { eraMaterials } from './Materials.js';

const std = (o) => { const m = new THREE.MeshStandardMaterial(o); m.userData.shared = true; return m; };
const sph = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h), cyl = (a, b, h, s = 14) => new THREE.CylinderGeometry(a, b, h, s), tor = (r, t, s = 30, rs = 7) => new THREE.TorusGeometry(r, t, rs, s), cone = (r, h, s = 10) => new THREE.ConeGeometry(r, h, s), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 8), box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const flat = (g) => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };
const LAY = [Math.PI / 2, 0, 0];
const ring = (add, n, r, y, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; fn(Math.cos(a) * r, y, Math.sin(a) * r, a, i); } };
const COL = { p: [0.155, 0.5], r: [0.245, 0.64], n: [0.27, 0.24], b: [0.165, 0.55], q: [0.185, 0.71], k: [0.195, 0.76] };
/** רדיוס הבסיס לכל כלי */
const BASE = { p: 0.36, r: 0.4, n: 0.4, b: 0.38, q: 0.42, k: 0.43 };
/** צלב המלך, מעובה ומעוגל */
const cross = (add, role = 'accent', t = 0.034, h = 0.2) => { add(cap(t, h), role, [0, 1.25, 0]); add(cap(t, 0.13), role, [0, 1.28, 0], [0, 0, Math.PI / 2]); };
const leaf = (l, w) => new THREE.SphereGeometry(1, 8, 6).scale(w, l / 2, w * 0.3).translate(0, l / 2, 0);

const DEF = {
  captain_pieces: {
    white: () => [std({ color: 0xf6ede0, roughness: 0.28, metalness: 0.08 }), std({ color: 0xe8735a, roughness: 0.5 })],
    black: () => [addRim(std({ color: 0x135468, roughness: 0.35, metalness: 0.15 }), 0x9fe8f0, 2.4, 0.5), std({ color: 0xe9c27a, roughness: 0.45, metalness: 0.35 })],
    // חבל מסביב לצוואר, ועוד אחד על הבסיס
    collar(add, t) { const [r, y] = COL[t]; for (const [R, Y, n, s] of [[r, y, 14, 0.03], [BASE[t] * 0.95, 0.085, 22, 0.026]]) ring(add, n, R, Y, (x, yy, z, a) => add(cap(s * 0.72, s * 2.2), 'accent', [x, yy, z], [Math.PI / 2, 0.55, -a].map((v, i) => (i === 2 ? -a : v)))); },
    p(add) { add(sph(0.155, 22, 16), 'body', [0, 0.69, 0]); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; add(loft([[0.05, 0.545, 0.012, 0.03], [0.15, 0.6, 0.02, 0.055], [0.185, 0.7, 0.016, 0.06], [0.19, 0.74, 0.004, 0.02]], 8, 8).rotateY(-a), 'accent'); } },
    r(add) { ring(add, 6, 0.265, 0.91, (x, y, z, a) => add(box(0.09, 0.1, 0.075), 'body', [x, y, z], [0, -a, 0])); for (const y of [0.4, 0.52]) add(tor(0.236, 0.03), 'accent', [0, y, 0], LAY); },
    b(add) { add(sph(0.06), 'accent', [0, 1.09, 0]); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; add(loft([[0.16, 0.66, 0.012, 0.018], [0.212, 0.78, 0.014, 0.02], [0.2, 0.9, 0.012, 0.016], [0.14, 1.0, 0.006, 0.008]], 10, 6).rotateY(-a), 'accent'); } },
    q(add) { ring(add, 8, 0.222, 1.03, (x, y, z, a) => { add(cap(0.018, 0.085), 'accent', [x * 1.04, y + 0.05, z * 1.04], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]); add(sph(0.032, 10, 8), 'accent', [x * 1.14, y + 0.115, z * 1.14]); }); add(sph(0.085, 18, 12), 'body', [0, 1.1, 0]); },
    k(add) { add(cap(0.026, 0.24), 'accent', [0, 1.24, 0]); add(tor(0.045, 0.019, 16), 'accent', [0, 1.41, 0]); add(cap(0.02, 0.15), 'accent', [0, 1.32, 0], [0, 0, Math.PI / 2]); add(new THREE.TorusGeometry(0.105, 0.025, 7, 18, Math.PI), 'accent', [0, 1.225, 0], [0, 0, Math.PI]); for (const s of [-1, 1]) add(cone(0.042, 0.075, 8), 'accent', [s * 0.105, 1.245, 0]); },
  },
  forest_pieces: {
    white: () => [std({ map: woodTex('setBirch', 0xf0dcb4, 0xcaa66e, { rings: 7, seed: 71 }), roughness: 0.62 }), std({ color: 0xc8402e, roughness: 0.6 })],
    black: () => [std({ map: woodTex('setWalnut', 0x5c3a22, 0x2a180c, { rings: 8, seed: 72 }), roughness: 0.55 }), std({ color: 0x7fb350, roughness: 0.65 })],
    collar(add, t) { const [r, y] = COL[t]; add(tor(r, 0.018), 'accent', [0, y, 0], LAY); ring(add, 8, r + 0.01, y, (x, yy, z, a) => add(leaf(0.11, 0.032), 'accent', [x, yy, z], [0, -a + Math.PI / 2, 0].map((v, i) => (i === 0 ? 0.0 : v)).concat(), [1, 1, 1])); },
    // רגלי: פטרייה
    p(add) { add(new THREE.LatheGeometry([[0, 0.56], [0.09, 0.56], [0.19, 0.64], [0.205, 0.68], [0.18, 0.755], [0.11, 0.825], [0, 0.85]].map(([x, y]) => new THREE.Vector2(x, y)), 26), 'accent'); for (const [a, y, r] of [[0.3, 0.75, 0.032], [1.6, 0.74, 0.026], [2.8, 0.76, 0.033], [4.1, 0.735, 0.027], [5.2, 0.76, 0.03], [0.9, 0.82, 0.024], [3.6, 0.825, 0.022]]) { const R = y < 0.78 ? 0.177 : 0.112; add(sph(r, 10, 8), 'body', [Math.cos(a) * R, y, Math.sin(a) * R]); } },
    r(add) { ring(add, 7, 0.262, 0.9, (x, y, z, a, i) => add(cyl(0.048, 0.052, 0.1 + (i % 2) * 0.05, 8), 'body', [x, y, z])); add(cyl(0.16, 0.16, 0.014, 20), 'accent', [0, 0.81, 0]); for (const a of [0.5, 2.6, 4.4]) { add(sph(0.05, 10, 8), 'accent', [Math.cos(a) * 0.238, 0.42, Math.sin(a) * 0.238], [0, 0, 0], [1, 0.6, 1]); } },
    b(add) { ring(add, 6, 0.07, 0.96, (x, y, z, a) => add(leaf(0.17, 0.05), 'accent', [x, y, z], [Math.sin(a) * 0.3, -a, -Math.cos(a) * 0.3])); add(sph(0.04, 12, 8), 'body', [0, 1.13, 0]); add(box(0.04, 0.24, 0.43), 'accent', [0.06, 0.86, 0], [0, 0, 0.6]); },
    q(add) { ring(add, 9, 0.205, 1.02, (x, y, z, a) => add(leaf(0.17, 0.052), 'accent', [x, y, z], [Math.sin(a) * 0.42, -a + Math.PI / 2, -Math.cos(a) * 0.42])); add(sph(0.08, 16, 12), 'body', [0, 1.1, 0]); add(cone(0.03, 0.08, 8), 'accent', [0, 1.2, 0]); },
    k(add) { cross(add, 'body', 0.033, 0.22); add(leaf(0.16, 0.05), 'accent', [0.03, 1.31, 0.02], [0.1, 0.4, -0.95]); add(leaf(0.13, 0.042), 'accent', [-0.02, 1.33, 0.02], [0.1, -0.3, 0.9]); add(tor(0.13, 0.03), 'accent', [0, 1.1, 0], LAY); },
  },
  chef_pieces: {
    white: () => [std({ map: speckleTex('setCookieL', 0xe9bf82, 0xc18d4c, { density: 0.955, seed: 73 }), roughness: 0.85 }), std({ color: 0xfff6ea, roughness: 0.5 })],
    black: () => [std({ map: speckleTex('setCookieD', 0x4a2a1a, 0x2a150c, { density: 0.95, seed: 74 }), roughness: 0.75 }), std({ color: 0xff9ab8, roughness: 0.45 })],
    // קצפת מסביב
    collar(add, t) { const [r, y] = COL[t]; ring(add, 11, r, y, (x, yy, z) => add(sph(0.044, 10, 8), 'accent', [x, yy, z], [0, 0, 0], [1, 0.85, 1])); ring(add, 15, BASE[t] * 0.9, 0.125, (x, yy, z, a, i) => { if (i % 3) add(sph(0.026, 8, 6), 'accent', [x, yy, z]); }); },
    p(add) { add(sph(0.16, 22, 16), 'body', [0, 0.69, 0]); add(new THREE.SphereGeometry(0.168, 22, 9, 0, TAU, 0, Math.PI * 0.42), 'accent', [0, 0.69, 0]); ring(add, 8, 0.158, 0.7, (x, y, z, a, i) => add(cap(0.026, 0.03 + (i % 3) * 0.02), 'accent', [x, y + 0.02 - (i % 3) * 0.012, z])); },
    r(add) { ring(add, 6, 0.262, 0.91, (x, y, z, a) => { add(box(0.1, 0.1, 0.085), 'body', [x, y, z], [0, -a, 0]); add(sph(0.044, 10, 8), 'accent', [x, y + 0.05, z], [0, 0, 0], [1, 0.6, 1]); }); for (const [a, y] of [[0.4, 0.36], [1.9, 0.5], [3.3, 0.38], [4.8, 0.52], [5.7, 0.35]]) add(sph(0.034, 10, 8), 'accent', [Math.cos(a) * 0.235, y, Math.sin(a) * 0.235], [0, 0, 0], [1, 1, 1]); },
    b(add) { add(new THREE.LatheGeometry([[0.2, 0.86], [0.17, 0.95], [0.1, 1.045], [0.05, 1.09], [0, 1.15]].map(([x, y]) => new THREE.Vector2(x * 1.03, y)), 24), 'accent'); ring(add, 9, 0.192, 0.87, (x, y, z, a, i) => add(cap(0.03, 0.02 + (i % 2) * 0.04), 'accent', [x, y - (i % 2) * 0.02, z])); },
    q(add) { ring(add, 8, 0.212, 1.06, (x, y, z) => { add(sph(0.056, 12, 8), 'accent', [x, y, z]); add(cone(0.034, 0.07, 8), 'accent', [x, y + 0.062, z]); }); add(sph(0.09, 16, 12), 'body', [0, 1.12, 0]); add(new THREE.TorusGeometry(0.05, 0.009, 5, 10, 1.6), 'body', [-0.03, 1.2, 0], [0, 0, -0.1]); },
    k(add) { const s = [[0, 1.25, 0.05, 0.27], [0, 1.285, 0.2, 0.06]]; for (const [x, y, w, h] of s) add(box(w + 0.03, h, 0.075), 'body', [x, y, 0]); for (const [x, y] of [[0, 1.37], [0.09, 1.285], [-0.09, 1.285], [0, 1.285]]) for (const z of [-1, 1]) add(sph(0.022, 8, 6), 'accent', [x, y, z * 0.038]); ring(add, 9, 0.16, 1.1, (x, y, z) => add(sph(0.042, 10, 8), 'accent', [x, y, z])); },
  },
  safari_pieces: {
    white: () => [std({ map: woodTex('setBambooL', 0xefdc9c, 0xd2b268, { rings: 3, seed: 75 }), roughness: 0.5 }), std({ color: 0x6d8f3a, roughness: 0.6 })],
    black: () => [addRim(std({ map: woodTex('setBambooD', 0x40602a, 0x24381a, { rings: 3, seed: 76 }), roughness: 0.45 }), 0xd8f0a0, 2.6, 0.35), std({ color: 0xe6c069, roughness: 0.55 })],
    // פרקי במבוק על הגוף
    collar(add, t) { const [r, y] = COL[t]; add(tor(r, 0.028), 'accent', [0, y, 0], LAY); add(tor(BASE[t] * 0.94, 0.026), 'accent', [0, 0.085, 0], LAY); const g = { p: [[0.155, 0.31]], r: [[0.242, 0.36], [0.236, 0.5]], n: [], b: [[0.155, 0.31], [0.135, 0.43]], q: [[0.185, 0.34], [0.152, 0.5]], k: [[0.195, 0.35], [0.166, 0.52]] }[t]; for (const [R, Y] of g) add(tor(R, 0.02), 'body', [0, Y, 0], LAY); },
    p(add) { add(sph(0.155, 20, 14), 'body', [0, 0.69, 0]); add(tor(0.157, 0.016), 'accent', [0, 0.69, 0], LAY); add(leaf(0.16, 0.05), 'accent', [0.02, 0.83, 0], [0, 0, -0.8]); add(leaf(0.13, 0.042), 'accent', [-0.02, 0.83, 0], [0, 0.6, 0.75]); },
    r(add) { ring(add, 8, 0.262, 0.89, (x, y, z, a, i) => add(cyl(0.046, 0.046, i % 2 ? 0.18 : 0.12, 10), 'body', [x, y, z])); add(tor(0.3, 0.02), 'accent', [0, 0.85, 0], LAY); },
    b(add) { add(sph(0.058), 'accent', [0, 1.09, 0]); for (const [r, y] of [[0.196, 0.74], [0.2, 0.86], [0.155, 0.975]]) add(tor(r, 0.014), 'accent', [0, y, 0], LAY); },
    q(add) { ring(add, 9, 0.216, 1.06, (x, y, z, a, i) => { add(cyl(0.026, 0.028, 0.15, 8), 'body', [x, y + 0.02, z]); add(sph(0.032, 10, 8), 'accent', [x, y + 0.105, z]); }); add(sph(0.08, 16, 12), 'accent', [0, 1.1, 0]); },
    k(add) { add(cyl(0.034, 0.036, 0.3, 10), 'body', [0, 1.27, 0]); add(cyl(0.032, 0.032, 0.22, 10), 'body', [0, 1.3, 0], [0, 0, Math.PI / 2]); for (const [x, y] of [[0, 1.42], [-0.115, 1.3], [0.115, 1.3]]) add(sph(0.038, 10, 8), 'accent', [x, y, 0]); for (const s of [-1, 1]) add(tor(0.05, 0.014, 14), 'accent', [0, 1.3, 0], [0, 0.0, s * 0.785], [1, 1, 2.4]); },
  },
  honey_pieces: {
    white: () => [std({ color: 0xfbe9ba, roughness: 0.45 }), std({ color: 0xf0930a, roughness: 0.16, emissive: 0x8a4a00, emissiveIntensity: 0.25 })],
    black: () => [addRim(std({ color: 0x7c3d06, roughness: 0.16, emissive: 0x3a1a00, emissiveIntensity: 0.35 }), 0xffc45a, 2.2, 0.6), std({ color: 0xffd35a, roughness: 0.35 })],
    // צווארון וכתר במשושים, כמו חלת דבש
    collar(add, t) { const [r, y] = COL[t]; add(cyl(r + 0.045, r + 0.03, 0.05, 6), 'accent', [0, y, 0]); add(cyl(BASE[t] * 1.0, BASE[t] * 1.04, 0.045, 6), 'accent', [0, 0.095, 0]); },
    // רגלי: כוורת
    p(add) { [[0.145, 0.615], [0.165, 0.67], [0.15, 0.725], [0.118, 0.775], [0.07, 0.815]].forEach(([r, y], i) => add(new THREE.TorusGeometry(r - 0.035, 0.038, 8, 26), i % 2 ? 'accent' : 'body', [0, y, 0], LAY)); add(sph(0.1, 14, 10), 'body', [0, 0.7, 0], [0, 0, 0], [1.1, 1.25, 1.1]); add(sph(0.03, 10, 8), 'accent', [0, 0.86, 0]); },
    r(add) { ring(add, 6, 0.258, 0.91, (x, y, z, a) => { add(cyl(0.07, 0.07, 0.11, 6), 'body', [x, y, z], [0, -a, 0]); add(cyl(0.05, 0.05, 0.014, 6), 'accent', [x, y + 0.056, z], [0, -a, 0]); }); ring(add, 8, 0.236, 0.47, (x, y, z, a, i) => add(cyl(0.05, 0.05, 0.022, 6), 'accent', [x, y + (i % 2) * 0.075 - 0.035, z], [Math.PI / 2, 0, a - Math.PI / 2].map((v, k) => (k === 2 ? a - Math.PI / 2 : v)))); },
    b(add) { [[0.208, 0.78], [0.2, 0.87], [0.158, 0.955], [0.1, 1.03]].forEach(([r, y]) => add(tor(r - 0.012, 0.024), 'accent', [0, y, 0], LAY)); add(sph(0.05), 'body', [0, 1.1, 0]); },
    q(add) { ring(add, 6, 0.208, 1.05, (x, y, z, a) => { add(cyl(0.056, 0.05, 0.11, 6), 'body', [x, y, z], [0, -a, 0]); add(cone(0.05, 0.07, 6), 'accent', [x, y + 0.09, z]); }); add(sph(0.085, 16, 12), 'accent', [0, 1.1, 0]); },
    k(add) { add(cyl(0.115, 0.115, 0.06, 6), 'accent', [0, 1.26, 0], [Math.PI / 2, 0, 0]); add(cyl(0.078, 0.078, 0.075, 6), 'body', [0, 1.26, 0], [Math.PI / 2, 0, 0]); add(cap(0.026, 0.1), 'accent', [0, 1.42, 0]); add(cap(0.024, 0.08), 'accent', [0, 1.425, 0], [0, 0, Math.PI / 2]); add(cyl(0.16, 0.14, 0.04, 6), 'accent', [0, 1.11, 0]); },
  },
  candy_pieces: {
    white: () => [std({ color: 0xfff3f4, roughness: 0.18 }), std({ color: 0xf0457a, roughness: 0.2 })],
    black: () => [addRim(std({ color: 0x6a2a8c, roughness: 0.16 }), 0xf2c0ff, 2.2, 0.55), std({ color: 0x6ff0c4, roughness: 0.22 })],
    collar(add, t) { const [r, y] = COL[t]; ring(add, 12, r, y, (x, yy, z) => add(sph(0.036, 10, 8), 'accent', [x, yy, z])); ring(add, 18, BASE[t] * 0.94, 0.095, (x, yy, z, a) => add(cap(0.02, 0.05), 'accent', [x, yy, z], [0, -a, 0.0].map((v, i) => (i === 0 ? 0.6 * Math.sin(a) : i === 2 ? 0.6 * -Math.cos(a) : 0)))); },
    // רגלי: סוכרייה על מקל, עם ספירלה
    p(add) { add(sph(0.165, 24, 16), 'body', [0, 0.69, 0]); for (let k = 0; k < 4; k++) { const pts = Array.from({ length: 12 }, (_, i) => { const u = (i / 11) * Math.PI * 0.94 + 0.09, a = k * (TAU / 4) + u * 1.5; return new THREE.Vector3(Math.sin(u) * Math.cos(a) * 0.162, Math.cos(u) * 0.162, Math.sin(u) * Math.sin(a) * 0.162); }); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.021, 6), 'accent', [0, 0.69, 0]); } },
    r(add) { ring(add, 6, 0.258, 0.885, (x, y, z) => add(new THREE.LatheGeometry([[0, -0.03], [0.07, -0.03], [0.066, 0.03], [0.045, 0.08], [0, 0.1]].map(([a, b]) => new THREE.Vector2(a, b)), 14), 'accent', [x, y, z])); for (const y of [0.36, 0.44, 0.52]) add(tor(0.235, 0.016), 'accent', [0, y, 0], [Math.PI / 2 + 0.14, 0, 0]); },
    b(add) { add(sph(0.062), 'accent', [0, 1.1, 0]); for (const [r, y] of [[0.19, 0.72], [0.207, 0.82], [0.187, 0.92], [0.125, 1.01]]) add(tor(r, 0.018), 'accent', [0, y, 0], [Math.PI / 2 + 0.2, 0, 0]); },
    q(add) { ring(add, 8, 0.214, 1.045, (x, y, z) => add(new THREE.LatheGeometry([[0, -0.03], [0.058, -0.03], [0.055, 0.03], [0.036, 0.085], [0, 0.105]].map(([a, b]) => new THREE.Vector2(a, b)), 12), 'accent', [x, y, z])); add(sph(0.09, 18, 12), 'body', [0, 1.12, 0]); add(tor(0.09, 0.014), 'accent', [0, 1.12, 0], [1.2, 0.3, 0]); },
    k(add) { cross(add, 'body', 0.038, 0.2); for (const y of [1.16, 1.24, 1.36]) add(tor(0.038, 0.013, 14), 'accent', [0, y, 0], [Math.PI / 2 + 0.35, 0, 0]); for (const x of [-0.07, 0.07]) add(tor(0.038, 0.013, 14), 'accent', [x, 1.28, 0], [0, Math.PI / 2 + 0.35, 0]); },
  },
  toys_pieces: {
    white: () => [std({ color: 0xfaf3e2, roughness: 0.3 }), std({ color: 0xdb3a32, roughness: 0.3 })],
    black: () => [addRim(std({ color: 0x1f4fae, roughness: 0.28 }), 0xb8d4ff, 2.4, 0.45), std({ color: 0xffc62e, roughness: 0.3 })],
    collar(add, t) { const [r, y] = COL[t]; add(cyl(r + 0.03, r + 0.03, 0.05, 28), 'accent', [0, y, 0]); add(cyl(BASE[t] * 1.0, BASE[t] * 1.0, 0.055, 32), 'accent', [0, 0.085, 0]); },
    p(add) { add(sph(0.16, 22, 16), 'body', [0, 0.69, 0]); add(cyl(0.062, 0.062, 0.06, 18), 'accent', [0, 0.85, 0]); add(tor(0.161, 0.018), 'accent', [0, 0.69, 0], LAY); },
    // צריח: קוביות עם כפתור למעלה
    r(add) { ring(add, 4, 0.2, 0.9, (x, y, z, a) => { add(box(0.19, 0.13, 0.19), 'body', [x * 1.0, y, z * 1.0], [0, -a, 0]); add(cyl(0.056, 0.056, 0.05, 16), 'accent', [x, y + 0.085, z]); }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; add(box(0.1, 0.16, 0.03), 'accent', [Math.sin(a) * 0.236, 0.46, Math.cos(a) * 0.236], [0, a, 0]); } },
    b(add) { add(sph(0.068), 'accent', [0, 1.09, 0]); add(tor(0.202, 0.026), 'accent', [0, 0.82, 0], LAY); ring(add, 5, 0.19, 0.91, (x, y, z) => add(sph(0.032, 10, 8), 'accent', [x, y, z])); },
    q(add) { ring(add, 7, 0.215, 1.07, (x, y, z) => add(sph(0.052, 14, 10), 'accent', [x, y, z])); add(sph(0.1, 18, 12), 'body', [0, 1.11, 0]); add(cyl(0.036, 0.036, 0.05, 14), 'accent', [0, 1.22, 0]); },
    k(add) { cross(add, 'accent', 0.045, 0.19); add(cyl(0.15, 0.15, 0.05, 26), 'accent', [0, 1.1, 0]); },
  },
  wizard_pieces: {
    white: () => [addRim(std({ color: 0xe6dcff, roughness: 0.12, metalness: 0.15, emissive: 0x8a6cf0, emissiveIntensity: 0.16 }), 0xffffff, 2.4, 0.35), std({ color: 0xf0c04e, roughness: 0.25, metalness: 0.85 })],
    black: () => [addRim(std({ color: 0x3a1a7c, roughness: 0.12, metalness: 0.2, emissive: 0x2a0e6a, emissiveIntensity: 0.5 }), 0xd6a8ff, 2.0, 0.9), std({ color: 0x7ff2ff, roughness: 0.2, emissive: 0x35c8f0, emissiveIntensity: 0.65 })],
    segs: 8, flat: true,
    collar(add, t) { const [r, y] = COL[t]; add(tor(r + 0.005, 0.022, 8), 'accent', [0, y, 0], LAY); add(tor(BASE[t] * 0.92, 0.016, 8), 'accent', [0, 0.13, 0], LAY); },
    p(add) { add(flat(new THREE.IcosahedronGeometry(0.17, 0)), 'body', [0, 0.69, 0], [0.2, 0.3, 0], [0.95, 1.12, 0.95]); add(flat(new THREE.OctahedronGeometry(0.035)), 'accent', [0, 0.92, 0], [0, 0, 0], [1, 1.5, 1]); },
    r(add) { ring(add, 4, 0.235, 0.92, (x, y, z, a) => add(flat(new THREE.CylinderGeometry(0.045, 0.085, 0.16, 5)), 'body', [x, y, z], [0, -a, 0])); add(flat(new THREE.OctahedronGeometry(0.085)), 'accent', [0, 0.95, 0], [0, 0, 0], [1, 1.35, 1]); },
    b(add) { add(flat(new THREE.OctahedronGeometry(0.062)), 'accent', [0, 1.11, 0], [0, 0, 0], [1, 1.5, 1]); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.39; add(flat(new THREE.OctahedronGeometry(0.036)), 'accent', [Math.cos(a) * 0.195, 0.81, Math.sin(a) * 0.195], [0, -a, 0], [0.7, 1.7, 1]); } },
    q(add) { ring(add, 8, 0.208, 1.06, (x, y, z, a, i) => add(flat(cone(0.045, i % 2 ? 0.16 : 0.22, 5)), i % 2 ? 'accent' : 'body', [x * 1.06, y + 0.03, z * 1.06], [Math.sin(a) * 0.24, 0, -Math.cos(a) * 0.24])); add(flat(new THREE.IcosahedronGeometry(0.085, 0)), 'accent', [0, 1.12, 0]); },
    k(add) { add(flat(new THREE.OctahedronGeometry(0.1)), 'body', [0, 1.24, 0], [0, 0.4, 0], [1, 1.35, 1]); add(box(0.04, 0.2, 0.04), 'accent', [0, 1.44, 0]); add(box(0.14, 0.04, 0.04), 'accent', [0, 1.46, 0]); ring(add, 6, 0.165, 1.12, (x, y, z, a) => add(flat(cone(0.035, 0.13, 5)), 'accent', [x, y, z], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3])); },
  },
  space_pieces: {
    white: () => [std({ map: speckleTex('setMoon', 0xe9eaee, 0xc4c8d0, { density: 0.975, seed: 77 }), roughness: 0.75 }), std({ color: 0xee6a2c, roughness: 0.35 })],
    black: () => [addRim(std({ color: 0x232b42, roughness: 0.35, metalness: 0.45 }), 0x8fd8ff, 2.2, 0.75), std({ color: 0x6fe6ff, roughness: 0.25, emissive: 0x27b8ea, emissiveIntensity: 0.75 })],
    collar(add, t) { const [r, y] = COL[t]; add(tor(r + 0.01, 0.024), 'accent', [0, y, 0], LAY); ring(add, 8, BASE[t] * 0.93, 0.095, (x, yy, z) => add(sph(0.03, 10, 8), 'accent', [x, yy, z])); },
    // רגלי: כוכב לכת עם טבעת
    p(add) { add(sph(0.155, 24, 16), 'body', [0, 0.69, 0]); add(tor(0.222, 0.018, 34), 'accent', [0, 0.69, 0], [Math.PI / 2 - 0.35, 0.18, 0], [1, 1, 0.5]); },
    r(add) { ring(add, 6, 0.265, 0.91, (x, y, z, a) => add(box(0.09, 0.11, 0.075), 'body', [x, y, z], [0, -a, 0])); add(new THREE.LatheGeometry([[0, 0.84], [0.06, 0.845], [0.12, 0.875], [0.16, 0.93], [0.15, 0.93], [0, 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), 22), 'accent'); add(cap(0.012, 0.12), 'accent', [0, 0.95, 0]); add(sph(0.032, 10, 8), 'accent', [0, 1.03, 0]); for (const y of [0.38, 0.52]) ring(add, 6, 0.233, y, (x, yy, z) => add(sph(0.026, 8, 6), 'accent', [x, yy, z])); },
    // רץ: חללית עם סנפירים
    b(add) { add(new THREE.LatheGeometry([[0.152, 0.965], [0.1, 1.045], [0.045, 1.11], [0, 1.16]].map(([x, y]) => new THREE.Vector2(x * 1.04, y)), 24), 'accent'); add(tor(0.062, 0.018, 20), 'accent', [0, 0.84, 0.196]); add(tor(0.062, 0.018, 20), 'accent', [0, 0.84, -0.196]); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; add(box(0.1, 0.17, 0.025), 'accent', [Math.cos(a) * 0.19, 0.65, Math.sin(a) * 0.19], [0, -a, -0.28]); } },
    q(add) { ring(add, 9, 0.222, 1.06, (x, y, z, a, i) => { add(cap(0.014, 0.05), 'body', [x, y, z]); add(sph(i % 3 ? 0.03 : 0.044, 10, 8), 'accent', [x * 1.04, y + 0.065, z * 1.04]); }); add(sph(0.09, 18, 12), 'body', [0, 1.11, 0]); add(tor(0.135, 0.014, 26), 'accent', [0, 1.12, 0], [Math.PI / 2 - 0.3, 0, 0]); },
    k(add) { add(loft([[0, 1.14, 0.03, 0.03], [0, 1.2, 0.062, 0.062], [0, 1.32, 0.056, 0.056], [0, 1.41, 0.026, 0.026], [0, 1.45, 0.003, 0.003]], 16, 14), 'body'); add(loft([[0, 1.365, 0.047, 0.047], [0, 1.42, 0.026, 0.026], [0, 1.47, 0.003, 0.003]], 8, 14), 'accent'); add(cap(0.026, 0.17), 'accent', [0, 1.27, 0], [0, 0, Math.PI / 2]); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; add(box(0.06, 0.1, 0.018), 'accent', [Math.cos(a) * 0.075, 1.165, Math.sin(a) * 0.075], [0, -a, -0.35]); } },
  },
  ice_pieces: {
    white: () => [addRim(std({ color: 0xe8f7ff, roughness: 0.14, metalness: 0.1, emissive: 0x4aa8dc, emissiveIntensity: 0.14 }), 0xffffff, 2.2, 0.4), std({ color: 0x59b8ee, roughness: 0.2, metalness: 0.2 })],
    black: () => [addRim(std({ color: 0x123f86, roughness: 0.12, metalness: 0.15, emissive: 0x0a2c70, emissiveIntensity: 0.45 }), 0xa8e0ff, 2.0, 0.9), std({ color: 0xe4f6ff, roughness: 0.3 })],
    segs: 9, flat: true,
    // נטיפים מתחת לצווארון
    collar(add, t) { const [r, y] = COL[t]; add(tor(r, 0.024, 9), 'accent', [0, y, 0], LAY); ring(add, 9, r + 0.005, y, (x, yy, z, a, i) => add(flat(cone(0.021, 0.07 + (i % 3) * 0.035, 5)), 'accent', [x, yy - 0.05 - (i % 3) * 0.015, z], [Math.PI, 0, 0])); add(tor(BASE[t] * 0.93, 0.03, 18), 'accent', [0, 0.085, 0], LAY); },
    p(add) { add(flat(new THREE.DodecahedronGeometry(0.165)), 'body', [0, 0.69, 0], [0.3, 0.2, 0]); add(new THREE.SphereGeometry(0.15, 14, 6, 0, TAU, 0, Math.PI * 0.36), 'accent', [0, 0.715, 0]); },
    r(add) { ring(add, 6, 0.262, 0.91, (x, y, z, a, i) => add(flat(new THREE.CylinderGeometry(0.03, 0.058, 0.13 + (i % 2) * 0.04, 5)), 'body', [x, y, z])); add(cyl(0.21, 0.21, 0.02, 9), 'accent', [0, 0.815, 0]); },
    b(add) { add(flat(new THREE.OctahedronGeometry(0.066)), 'accent', [0, 1.1, 0], [0, 0, 0], [1, 1.35, 1]); add(box(0.04, 0.26, 0.44), 'accent', [0.06, 0.9, 0], [0, 0, 0.6]); },
    q(add) { ring(add, 9, 0.212, 1.05, (x, y, z, a, i) => add(flat(cone(0.04, 0.15 + (i % 3 === 0 ? 0.07 : 0), 5)), 'accent', [x * 1.05, y + 0.03, z * 1.05], [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22])); add(flat(new THREE.DodecahedronGeometry(0.09)), 'body', [0, 1.11, 0]); },
    // מלך: פתית שלג
    k(add) { for (let i = 0; i < 3; i++) add(box(0.034, 0.32, 0.034), 'accent', [0, 1.31, 0], [0, 0, (i / 3) * Math.PI]); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, x = Math.sin(a), y = Math.cos(a); for (const s of [-1, 1]) add(box(0.02, 0.07, 0.026), 'accent', [x * 0.115 + Math.cos(a) * s * 0.02, 1.31 + y * 0.115 - Math.sin(a) * s * 0.02, 0], [0, 0, -a - s * 0.75]); } add(flat(new THREE.OctahedronGeometry(0.05)), 'body', [0, 1.31, 0], [0, 0, 0], [1, 1, 1.1]); },
  },
  // נייר מקופל: פאות גדולות ושטוחות
  paper_pieces: {
    white: () => [std({ color: 0xfdfbf4, roughness: 0.9, flatShading: true }), std({ color: 0xe8604a, roughness: 0.9, flatShading: true })],
    black: () => [std({ color: 0x2c4f86, roughness: 0.9, flatShading: true }), std({ color: 0xf6d36a, roughness: 0.9, flatShading: true })],
    segs: 6, flat: true,
    collar(add, t) { const [r, y] = COL[t]; add(flat(cyl(r + 0.045, r - 0.02, 0.045, 6)), 'accent', [0, y, 0]); add(flat(cyl(BASE[t] * 0.9, BASE[t] * 1.02, 0.05, 6)), 'accent', [0, 0.1, 0]); },
    p(add) { add(flat(new THREE.OctahedronGeometry(0.185)), 'body', [0, 0.69, 0], [0, 0.4, 0], [1, 0.95, 1]); add(flat(cone(0.06, 0.1, 4)), 'accent', [0, 0.89, 0]); },
    r(add) { ring(add, 6, 0.25, 0.92, (x, y, z, a) => add(flat(cone(0.085, 0.17, 4)), 'body', [x, y, z], [0, -a + Math.PI / 4, 0])); add(flat(cyl(0.27, 0.27, 0.025, 6)), 'accent', [0, 0.845, 0]); },
    b(add) { add(flat(cone(0.06, 0.13, 4)), 'accent', [0, 1.13, 0]); for (const s of [-1, 1]) add(flat(cone(0.1, 0.24, 3)), 'accent', [s * 0.17, 0.84, 0], [0, 0, -s * 1.15], [1, 1, 0.3]); },
    q(add) { ring(add, 6, 0.205, 1.06, (x, y, z, a, i) => add(flat(cone(0.075, 0.24, 4)), i % 2 ? 'accent' : 'body', [x * 1.08, y + 0.02, z * 1.08], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3])); add(flat(new THREE.OctahedronGeometry(0.1)), 'accent', [0, 1.13, 0]); },
    k(add) { add(flat(cone(0.15, 0.16, 4)), 'body', [0, 1.14, 0]); add(flat(new THREE.OctahedronGeometry(0.05)), 'accent', [0, 1.33, 0], [0, 0, 0], [0.95, 3.0, 0.8]); add(flat(new THREE.OctahedronGeometry(0.05)), 'accent', [0, 1.35, 0], [0, 0, 0], [2.5, 0.95, 0.8]); },
  },
  // חרסינה: לבן עם כחול, וכחול עמוק עם לבן
  porcelain_pieces: {
    white: () => [std({ color: 0xfbfcff, roughness: 0.1 }), std({ color: 0x2c5cb8, roughness: 0.15 })],
    black: () => [addRim(std({ color: 0x163a86, roughness: 0.1 }), 0xbcd8ff, 2.3, 0.55), std({ color: 0xf6f0de, roughness: 0.15 })],
    collar(add, t) { const [r, y] = COL[t]; add(tor(r, 0.02), 'accent', [0, y, 0], LAY); ring(add, 10, BASE[t] * 0.83, 0.15, (x, yy, z, a) => { add(sph(0.034, 8, 6), 'accent', [x, yy, z], [0, -a, 0.6], [0.5, 1, 1]); }); add(tor(BASE[t] * 0.97, 0.015), 'accent', [0, 0.06, 0], LAY); const g = { p: [0.16, 0.32], r: [0.238, 0.45], n: null, b: [0.15, 0.36], q: [0.172, 0.42], k: [0.185, 0.44] }[t]; if (g) { ring(add, 5, g[0], g[1], (x, yy, z, a) => { for (let i = 0; i < 5; i++) { const b = (i / 5) * TAU; add(sph(0.022, 7, 5), 'accent', [x - Math.sin(a) * Math.cos(b) * 0.032, yy + Math.sin(b) * 0.032, z + Math.cos(a) * Math.cos(b) * 0.032], [0, -a, 0], [0.5, 1, 1]); } }); } },
    p(add) { add(sph(0.158, 24, 16), 'body', [0, 0.69, 0]); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; add(sph(0.04, 8, 6), 'accent', [Math.cos(a) * 0.13, 0.78, Math.sin(a) * 0.13], [0, -a, 0.9], [0.4, 1, 0.75]); } add(sph(0.03, 10, 8), 'accent', [0, 0.855, 0]); },
    r(add) { ring(add, 6, 0.265, 0.91, (x, y, z, a) => { add(box(0.095, 0.11, 0.08), 'body', [x, y, z], [0, -a, 0]); add(sph(0.026, 8, 6), 'accent', [x * 1.15, y, z * 1.15]); }); add(tor(0.292, 0.014), 'accent', [0, 0.85, 0], LAY); },
    b(add) { add(sph(0.055), 'accent', [0, 1.09, 0]); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; add(sph(0.05, 8, 6), 'accent', [Math.cos(a) * 0.187, 0.9, Math.sin(a) * 0.187], [0, -a, 0.45], [0.3, 1.5, 0.7]); } add(tor(0.206, 0.012), 'accent', [0, 0.79, 0], LAY); },
    q(add) { ring(add, 8, 0.222, 1.05, (x, y, z, a) => { for (const s of [-1, 1]) add(sph(0.045, 8, 6), 'body', [x - Math.sin(a) * s * 0.02, y + 0.01, z + Math.cos(a) * s * 0.02], [0, -a, 0], [0.55, 1.5, 0.7]); add(sph(0.028, 8, 6), 'accent', [x, y + 0.085, z]); }); add(sph(0.085, 18, 12), 'body', [0, 1.1, 0]); add(tor(0.07, 0.014), 'accent', [0, 1.14, 0], LAY); },
    k(add) { cross(add, 'accent', 0.031, 0.2); add(tor(0.155, 0.02), 'accent', [0, 1.09, 0], LAY); for (const [x, y] of [[0, 1.4], [0.1, 1.28], [-0.1, 1.28]]) add(sph(0.034, 10, 8), 'body', [x, y, 0]); },
  },
  clockwork_pieces: {
    white: () => [std({ color: 0xe9d3a2, roughness: 0.3, metalness: 0.55 }), std({ color: 0xc06a34, roughness: 0.3, metalness: 0.7 })],
    black: () => [addRim(std({ color: 0x3a3f4c, roughness: 0.34, metalness: 0.65 }), 0xffe0b0, 2.3, 0.5), std({ color: 0xf0bf4a, roughness: 0.28, metalness: 0.8 })],
    // גלגל שיניים במקום צווארון, ומסמרות על הבסיס
    collar(add, t) { const [r, y] = COL[t], R = r + 0.02; add(cyl(R, R, 0.04, 22), 'accent', [0, y, 0]); ring(add, 12, R + 0.012, y, (x, yy, z, a) => add(box(0.05, 0.036, 0.04), 'accent', [x, yy, z], [0, -a, 0])); ring(add, 12, BASE[t] * 0.93, 0.095, (x, yy, z) => add(sph(0.022, 8, 6), 'accent', [x, yy, z])); add(tor(BASE[t] * 0.98, 0.013), 'accent', [0, 0.05, 0], LAY); },
    p(add) { add(sph(0.155, 22, 16), 'body', [0, 0.69, 0]); add(tor(0.157, 0.018), 'accent', [0, 0.69, 0], LAY); add(tor(0.157, 0.014), 'accent', [0, 0.69, 0]); add(cyl(0.03, 0.04, 0.05, 10), 'accent', [0, 0.855, 0]); },
    r(add) { ring(add, 8, 0.27, 0.91, (x, y, z, a) => add(box(0.085, 0.12, 0.07), 'body', [x, y, z], [0, -a, 0])); add(cyl(0.16, 0.16, 0.02, 22), 'accent', [0, 0.825, 0]); ring(add, 8, 0.17, 0.825, (x, y, z, a) => add(box(0.04, 0.02, 0.035), 'accent', [x, y, z], [0, -a, 0])); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; add(tor(0.07, 0.016, 18), 'accent', [Math.sin(a) * 0.236, 0.46, Math.cos(a) * 0.236], [0, a, 0]); add(sph(0.022, 8, 6), 'accent', [Math.sin(a) * 0.24, 0.46, Math.cos(a) * 0.24]); } },
    b(add) { add(cyl(0.022, 0.03, 0.08, 10), 'accent', [0, 1.08, 0]); add(sph(0.045), 'accent', [0, 1.13, 0]); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; add(loft([[0.155, 0.64, 0.01, 0.014], [0.21, 0.79, 0.012, 0.015], [0.19, 0.91, 0.01, 0.013], [0.06, 1.05, 0.008, 0.01]], 10, 6).rotateY(-a), 'accent'); } add(tor(0.208, 0.018), 'accent', [0, 0.8, 0], LAY); },
    q(add) { ring(add, 8, 0.222, 1.05, (x, y, z, a) => { add(cyl(0.018, 0.022, 0.13, 8), 'accent', [x, y, z]); add(sph(0.034, 10, 8), 'accent', [x, y + 0.085, z]); }); add(tor(0.222, 0.016), 'accent', [0, 1.06, 0], LAY); add(sph(0.095, 18, 12), 'body', [0, 1.11, 0]); add(tor(0.096, 0.013), 'accent', [0, 1.11, 0], [0.5, 0.3, 0]); },
    k(add) { add(cyl(0.022, 0.026, 0.14, 10), 'accent', [0, 1.17, 0]); add(tor(0.082, 0.024, 22), 'accent', [0, 1.31, 0]); ring(add, 8, 0.11, 0, (x, y, z, a) => add(box(0.042, 0.038, 0.034), 'accent', [x, 1.31 + z, 0], [0, 0, a])); for (const r of [0, Math.PI / 2]) add(box(0.15, 0.026, 0.024), 'accent', [0, 1.31, 0], [0, 0, r]); add(cap(0.02, 0.05), 'accent', [0, 1.46, 0]); },
  },
  // אבן וולקנית: הבהיר הוא אפר בהיר, הכהה בזלת, ובשניהם לבה חמה
  lava_pieces: {
    white: () => [std({ map: speckleTex('setAsh', 0xe6ddd2, 0xb9aca0, { density: 0.96, seed: 81 }), roughness: 0.85 }), std({ color: 0xff7a1e, roughness: 0.4, emissive: 0xff4a00, emissiveIntensity: 0.55 })],
    black: () => [addRim(std({ map: speckleTex('setBasalt', 0x2a2628, 0x120f11, { density: 0.95, seed: 82 }), roughness: 0.6 }), 0xffa060, 2.2, 0.8), std({ color: 0xff4a12, roughness: 0.35, emissive: 0xff2a00, emissiveIntensity: 0.95 })],
    segs: 11, flat: true,
    // סדקי לבה שעולים מהבסיס
    collar(add, t) { const [r, y] = COL[t]; add(tor(r, 0.022, 11), 'accent', [0, y, 0], LAY); ring(add, 7, r + 0.004, y, (x, yy, z, a, i) => add(cap(0.02, 0.03 + (i % 3) * 0.035), 'accent', [x, yy - 0.035 - (i % 3) * 0.016, z])); add(tor(BASE[t] * 0.95, 0.024, 22), 'accent', [0, 0.085, 0], LAY); },
    p(add) { add(flat(new THREE.DodecahedronGeometry(0.168)), 'body', [0, 0.69, 0], [0.2, 0.5, 0]); add(flat(cone(0.06, 0.09, 6)), 'accent', [0, 0.87, 0]); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5; add(cap(0.014, 0.09), 'accent', [Math.cos(a) * 0.155, 0.71, Math.sin(a) * 0.155], [0.4, -a, 0.35]); } },
    r(add) { ring(add, 6, 0.262, 0.91, (x, y, z, a, i) => add(flat(new THREE.CylinderGeometry(0.045, 0.065, 0.12 + (i % 2) * 0.04, 5)), 'body', [x, y, z])); add(cyl(0.21, 0.21, 0.02, 18), 'accent', [0, 0.835, 0]); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; add(cap(0.015, 0.12), 'accent', [Math.cos(a) * 0.236, 0.44 + (i % 2) * 0.06, Math.sin(a) * 0.236], [0.3 * Math.sin(a), 0, 0.35]); } },
    b(add) { add(flat(cone(0.055, 0.14, 6)), 'accent', [0, 1.13, 0]); add(box(0.04, 0.25, 0.43), 'accent', [0.06, 0.88, 0], [0, 0, 0.6]); },
    q(add) { ring(add, 9, 0.21, 1.05, (x, y, z, a, i) => add(flat(cone(0.046, i % 3 ? 0.14 : 0.2, 5)), 'accent', [x * 1.05, y + 0.02, z * 1.05], [Math.sin(a) * 0.24, 0, -Math.cos(a) * 0.24])); add(flat(new THREE.DodecahedronGeometry(0.095)), 'body', [0, 1.1, 0]); },
    k(add) { cross(add, 'accent', 0.034, 0.2); ring(add, 7, 0.16, 1.11, (x, y, z, a) => add(flat(cone(0.042, 0.12, 5)), 'body', [x, y, z], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3])); },
  },
  royal_pieces: {
    white: () => [std({ map: marbleTex('setIvory', 0xfbf6ea, 0xd9c7a2, { freq: 2.4, seed: 78 }), roughness: 0.2 }), std({ color: 0xe9b647, roughness: 0.22, metalness: 0.95 })],
    black: () => [addRim(std({ map: marbleTex('setOnyx', 0x17141c, 0x54465e, { freq: 2.6, seed: 79, sharp: 10 }), roughness: 0.14, metalness: 0.1 }), 0xffe0a0, 2.4, 0.5), std({ color: 0xe9b647, roughness: 0.22, metalness: 0.95 })],
    collar(add, t) { const [r, y] = COL[t]; add(tor(r, 0.026), 'accent', [0, y, 0], LAY); add(tor(r * 0.92, 0.014), 'accent', [0, y - 0.055, 0], LAY); add(tor(BASE[t] * 0.95, 0.022), 'accent', [0, 0.085, 0], LAY); ring(add, 12, BASE[t] * 0.76, 0.165, (x, yy, z) => add(sph(0.024, 8, 6), 'accent', [x, yy, z])); },
    p(add) { add(sph(0.155, 24, 16), 'body', [0, 0.69, 0]); add(tor(0.156, 0.013), 'accent', [0, 0.69, 0], LAY); add(sph(0.032), 'accent', [0, 0.86, 0]); },
    r(add) { ring(add, 6, 0.265, 0.91, (x, y, z, a) => { add(box(0.09, 0.1, 0.075), 'body', [x, y, z], [0, -a, 0]); add(box(0.095, 0.022, 0.08), 'accent', [x, y + 0.056, z], [0, -a, 0]); }); add(tor(0.298, 0.016), 'accent', [0, 0.71, 0], LAY); },
    q(add) { ring(add, 9, 0.222, 1.05, (x, y, z, a) => { add(cone(0.032, 0.12, 8), 'accent', [x, y + 0.03, z], [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]); add(sph(0.026, 8, 6), 'accent', [x * 1.12, y + 0.1, z * 1.12]); }); add(sph(0.082, 16, 12), 'body', [0, 1.1, 0]); add(tor(0.236, 0.018), 'accent', [0, 1.03, 0], LAY); },
    k(add) { add(sph(0.062), 'body', [0, 1.15, 0]); cross(add, 'accent', 0.03, 0.2); for (const [x, y] of [[0, 1.4], [0.1, 1.28], [-0.1, 1.28]]) add(sph(0.036, 10, 8), 'accent', [x, y, 0]); ring(add, 8, 0.2, 1.08, (x, y, z) => add(sph(0.027, 8, 6), 'accent', [x, y, z])); },
  },
};
export const pieceStyle = (id) => DEF[id] || null;

/** ערכת החומרים של הלוח, עם הכלים של הסט במקום הכלים שלו. נשמרת: PieceReadability מזהה ערכה לפי האובייקט */
const cache = new Map(), mats = new Map();
export function boardMaterials(key, set) {
  const base = eraMaterials(key); if (!DEF[set]) return base;
  const k = `${key}|${set}`; if (cache.has(k)) return cache.get(k);
  if (!mats.has(set)) { const side = ([body, accent]) => ({ body, accent }); mats.set(set, { white: side(DEF[set].white()), black: side(DEF[set].black()) }); }
  const out = { ...base, ...mats.get(set) }; cache.set(k, out); return out;
}
