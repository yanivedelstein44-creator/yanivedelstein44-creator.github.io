/**
 * חיות הסטים (config/Sets.js) ואביזרים לכל חיה. נבנות על אותו שלד כמו שאר החיות (PetCompanion3D), ולכן כל ההנפשות,
 * הגדילה והרכיבה במפה עובדות להן. הרשת הראשונה בתוך rig.head היא תמיד הגולגולת: לפיה מתאימים את האביזרים.
 */
import * as THREE from 'three';
import { G, TAU, loft, mesh } from './kit.js';

const std = (color, rough = 0.7, metal = 0, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...x });
const DS = { side: THREE.DoubleSide };
const lathe = (pts, n = 22) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** עיניים חמודות: לבן, אישון גדול וברק */
function eyes(rig, x, y, z, r, { iris = 0x1a1512, white = 0xffffff, yaw = 0.3 } = {}) {
  const W = std(white, 0.25), P = std(iris, 0.12), L = std(0xffffff, 0.2, 0, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * x, y, z); e.rotation.y = s * yaw; rig.head.add(e);
    const w = mesh(G.sph(r, 14, 10), W, { scale: [1, 1.12, 0.6] }); e.add(w, mesh(G.sph(r * 0.68, 12, 10), P, { pos: [-s * r * 0.08, -r * 0.03, r * 0.36], scale: [1, 1.1, 0.5] }), mesh(G.sph(r * 0.22, 8, 6), L, { pos: [r * 0.22 - s * r * 0.08, r * 0.3, r * 0.68] }));
    rig.eyes.push(mesh(G.sph(0.001, 4, 3), P)); // glowEyes משנה את החומר של האישון
  }
}
const legs = (rig, pts, make) => pts.forEach(([x, y, z], i) => { const g = new THREE.Group(); g.position.set(x, y, z); make(g, x < 0 ? -1 : 1, i); rig.body.add(g); rig.legs.push(g); });
const A = (parent, geo, mat, pos, rot, scale) => { const m = mesh(geo, mat, { pos, rot, scale, cast: true }); parent.add(m); return m; };

export const setPetBuilders = ({ quadruped, eyeMat, tailChain }) => ({
  set_crab(rig) {
    const R = std(0xe2442f, 0.45), D = std(0xb93020, 0.5), L = std(0xf7c9a6, 0.6);
    rig.body.position.y = 0.34; A(rig.body, G.sph(0.34, 26, 18), R, [0, 0, 0], undefined, [1.15, 0.6, 0.86]); A(rig.body, G.sph(0.3, 22, 14), L, [0, -0.055, 0.045], undefined, [1.12, 0.52, 0.86]);
    for (const [x, z, r] of [[0.14, -0.08, 0.035], [-0.1, -0.13, 0.045], [0.02, -0.02, 0.03], [-0.2, 0.0, 0.028]]) A(rig.body, G.sph(r, 10, 6), D, [x, 0.185 - Math.abs(x) * 0.17, z], undefined, [1, 0.35, 1]);
    rig.head.position.set(0, 0.13, 0.15); rig.body.add(rig.head); A(rig.head, G.sph(0.16, 16, 12), R, [0, 0, -0.03], undefined, [1.3, 0.55, 0.9]);
    for (const s of [-1, 1]) A(rig.head, G.cyl(0.02, 0.03, 0.15, 8), R, [s * 0.1, 0.12, 0.02], [0, 0, -s * 0.12]); eyes(rig, 0.112, 0.235, 0.03, 0.066);
    A(rig.head, G.torus(0.055, 0.011, 6, 14, Math.PI), std(0x6a1a12, 0.6), [0, 0.005, 0.135], [-0.15, 0, Math.PI]);
    legs(rig, [-1, 1].flatMap((s) => [0, 1, 2].map((i) => [s * 0.27, -0.05, 0.1 - i * 0.14])), (g, s, i) => { g.rotation.y = s * (((i % 3) - 1) * 0.3); A(g, G.capsule(0.032, 0.14, 4, 8), R, [s * 0.1, 0.03, 0], [0, 0, s * 1.2]); A(g, G.cone(0.03, 0.26, 8), D, [s * 0.2, -0.1, 0], [Math.PI, 0, s * 0.25]); });
    for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s * 0.33, 0.0, 0.2); c.rotation.set(0, s * 0.35, 0); rig.body.add(c); A(c, G.capsule(0.045, 0.12, 4, 10), R, [s * 0.05, 0.02, 0.05], [1.1, 0, -s * 0.5]);
      const p = new THREE.Group(); p.position.set(s * 0.09, 0.1, 0.17); p.rotation.set(-0.35, 0, s * 0.1); c.add(p); A(p, G.sph(0.115, 18, 12), R, [0, 0, 0], undefined, [0.95, 1.05, 0.66]); A(p, loft([[0, 0, 0.06, 0.05], [0.015, 0.1, 0.055, 0.045], [-0.02, 0.2, 0.02, 0.02], [-0.045, 0.235, 0.003, 0.003]], 12, 10), R, [s * 0.05, 0.05, 0], [0, s < 0 ? Math.PI : 0, 0]); A(p, loft([[0, 0, 0.04, 0.035], [-0.01, 0.08, 0.036, 0.03], [0.018, 0.155, 0.003, 0.003]], 10, 10), D, [-s * 0.055, 0.06, 0], [0, s < 0 ? Math.PI : 0, 0]); }
    rig.mouth.position.set(0, 0, 0.2); rig.head.add(rig.mouth); rig.voice = 'crab'; rig.fxColor = [0xff8a6a, 0xffffff, 0xffd0a0];
  },
  set_hedgehog(rig) {
    const B = std(0x6e4a30, 0.9), F = std(0xf1d7b0, 0.85), T = std(0xc9a273, 0.85);
    rig.body.position.y = 0.33; A(rig.body, G.sph(0.3, 24, 18), B, [0, 0, -0.03], undefined, [1, 0.94, 1.12]); A(rig.body, G.sph(0.25, 20, 14), F, [0, -0.07, 0.075], undefined, [0.98, 0.9, 1]);
    const q = new THREE.ConeGeometry(0.026, 0.16, 5).translate(0, 0.07, 0), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    for (let i = 0; i < 120; i++) { const y = 1 - (i + 0.5) / 120 * 1.35, a = i * 2.39996, r = Math.sqrt(1 - y * y); d.set(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > 0.5 || (d.z > 0.15 && d.y < 0.2)) continue; const m = A(rig.body, q, i % 3 ? B : T, [d.x * 0.285, d.y * 0.27, d.z * 0.315 - 0.03]); m.quaternion.setFromUnitVectors(up, d.clone().add(new THREE.Vector3(0, 0.1, -0.45)).normalize()); m.castShadow = false; }
    rig.head.position.set(0, 0.06, 0.24); rig.body.add(rig.head); A(rig.head, G.sph(0.17, 20, 14), F, [0, 0, 0], undefined, [1, 0.94, 1]); A(rig.head, loft([[-0.02, 0, 0.1, 0.1], [0.07, -0.01, 0.07, 0.07], [0.14, 0, 0.035, 0.035], [0.17, 0.005, 0.004, 0.004]], 14, 14).rotateY(-Math.PI / 2), F, [0, -0.03, 0.11]); A(rig.head, G.sph(0.034, 12, 10), std(0x1c1512, 0.25), [0, -0.015, 0.285]);
    for (const s of [-1, 1]) { A(rig.head, G.sph(0.05, 12, 8), T, [s * 0.13, 0.125, -0.01], [0, s * 0.5, 0], [1, 1, 0.5]); A(rig.head, G.sph(0.036, 10, 8), std(0xf2a08a, 0.8), [s * 0.098, -0.055, 0.13], [0, s * 0.7, 0], [1, 0.7, 0.35]); } eyes(rig, 0.072, 0.045, 0.14, 0.032);
    legs(rig, [[-0.13, -0.21, 0.13], [0.13, -0.21, 0.13], [-0.13, -0.21, -0.14], [0.13, -0.21, -0.14]], (g) => { A(g, G.capsule(0.042, 0.06, 4, 10), F, [0, -0.04, 0]); A(g, G.sph(0.05, 10, 8), F, [0, -0.095, 0.02], undefined, [1, 0.5, 1.3]); });
    const ap = A(rig.body, G.sph(0.105, 18, 14), std(0xd22f2a, 0.3), [0.02, 0.36, -0.06], undefined, [1, 0.92, 1]); A(rig.body, G.cyl(0.008, 0.008, 0.06, 5), B, [0.02, 0.465, -0.06], [0, 0, -0.2]); A(rig.body, G.sph(0.035, 8, 6), std(0x6fb043, 0.7), [0.058, 0.475, -0.06], [0, 0, 0.5], [1, 0.25, 0.55]); ap.name = 'apple';
    rig.mouth.position.set(0, -0.05, 0.28); rig.head.add(rig.mouth); rig.voice = 'hedgehog'; rig.fxColor = [0xff8a6a, 0xffe0a0, 0x9ad06a];
  },
  set_chick(rig) {
    const Y = std(0xffd23f, 0.9), O = std(0xf58a1f, 0.6), W = std(0xfdfaf2, 0.85);
    rig.body.position.y = 0.32; A(rig.body, G.sph(0.25, 24, 18), Y, [0, 0, 0], undefined, [1, 0.96, 1.05]); A(rig.body, G.sph(0.2, 20, 14), std(0xffe689, 0.95), [0, -0.04, 0.09], undefined, [0.95, 0.9, 0.9]); for (const i of [-1, 0, 1]) A(rig.body, G.cone(0.035, 0.15, 6), Y, [i * 0.045, 0.08, -0.27], [-1.0, 0, -i * 0.35]);
    rig.head.position.set(0, 0.31, 0.06); rig.body.add(rig.head); A(rig.head, G.sph(0.195, 24, 18), Y); eyes(rig, 0.08, 0.02, 0.155, 0.045); A(rig.head, G.cone(0.052, 0.1, 4), O, [0, -0.045, 0.215], [Math.PI / 2, Math.PI / 4, 0], [1.1, 1, 0.8]); for (const s of [-1, 1]) A(rig.head, G.sph(0.036, 10, 8), std(0xff9f80, 0.85), [s * 0.132, -0.05, 0.13], [0, s * 0.8, 0], [1, 0.7, 0.35]);
    // כובע טבחים קטן
    rig.ownHat = []; const H = (...a) => rig.ownHat.push(A(rig.head, ...a));
    H(G.cyl(0.092, 0.086, 0.07, 20), W, [0.02, 0.205, -0.01], [0, 0, -0.12]); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; H(G.sph(0.056, 12, 8), W, [0.03 + Math.sin(a) * 0.062, 0.268, Math.cos(a) * 0.062 - 0.01]); } H(G.sph(0.075, 12, 8), W, [0.032, 0.288, -0.01], undefined, [1, 0.7, 1]);
    for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.22, 0.04, 0); p.userData.side = s; A(p, G.sph(0.12, 14, 10), Y, [s * 0.03, -0.05, -0.02], [0.2, 0, s * 0.3], [0.35, 0.9, 1.1]); rig.body.add(p); rig.wings.push(p); }
    legs(rig, [[-0.085, -0.2, 0.02], [0.085, -0.2, 0.02]], (g) => { A(g, G.cyl(0.016, 0.016, 0.11, 8), O, [0, -0.045, 0]); for (const a of [-0.5, 0, 0.5]) A(g, G.capsule(0.014, 0.06, 3, 6), O, [Math.sin(a) * 0.04, -0.105, 0.035], [Math.PI / 2, 0, -a]); });
    rig.flap = 0.5; rig.mouth.position.set(0, -0.05, 0.28); rig.head.add(rig.mouth); rig.voice = 'chick'; rig.fxColor = [0xffe27a, 0xffffff, 0xffb040];
  },
  set_elephant(rig) {
    const C = std(0x8fa3bd, 0.85), P = std(0xf0aebb, 0.85), I = std(0xfaf3e2, 0.5);
    quadruped(rig, { bodyMat: C, headMat: C, eyeMat: eyeMat(0x2a2018), bodyR: 0.27, bodyLen: 0.34, legLen: 0.2, legR: 0.082, headR: 0.215, headScale: [1.05, 1, 0.92], tailMat: C, tailR: 0.02, tailLen: 0.07, tailSegs: 3, tailUp: -0.6 });
    rig.eyes.splice(0).forEach((e) => e.parent.remove(e)); eyes(rig, 0.115, 0.045, 0.155, 0.04, { yaw: 0.5 });
    for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.17, 0.06, -0.03); e.rotation.set(0, s * -0.5, s * 0.12); rig.head.add(e); A(e, G.sph(0.19, 22, 14), C, [s * 0.15, -0.03, 0], undefined, [0.95, 1.12, 0.17]); A(e, G.sph(0.145, 20, 12), P, [s * 0.155, -0.035, 0.022], undefined, [0.95, 1.12, 0.14]); A(rig.head, G.cone(0.024, 0.11, 10), I, [s * 0.085, -0.135, 0.2], [2.1, 0, s * 0.15]); A(rig.head, G.sph(0.034, 10, 8), P, [s * 0.145, -0.045, 0.145], [0, s * 0.9, 0], [1, 0.7, 0.35]); }
    A(rig.head, loft([[0.14, -0.03, 0.06, 0.07], [0.23, -0.11, 0.055, 0.058], [0.29, -0.22, 0.045, 0.047], [0.36, -0.27, 0.039, 0.04], [0.43, -0.21, 0.036, 0.037], [0.44, -0.13, 0.04, 0.04], [0.44, -0.12, 0.012, 0.012]], 30, 14).rotateY(-Math.PI / 2), C); rig.mouth.position.set(0, -0.12, 0.45);
    for (const l of rig.legs) for (const x of [-0.045, 0, 0.045]) A(l, G.sph(0.022, 8, 6), I, [x, -0.2, 0.105 - Math.abs(x) * 0.5], undefined, [1, 0.9, 0.6]);
    for (let i = 0; i < 3; i++) A(rig.head, G.cone(0.018, 0.09, 6), std(0x5f718b, 0.9), [(i - 1) * 0.03, 0.235, 0.02], [0.2, 0, -(i - 1) * 0.4]);
    rig.wag = 0.6; rig.voice = 'elephant'; rig.fxColor = [0xbcd4f0, 0xffffff, 0xffd36a];
  },
  set_bee(rig) {
    const Y = std(0xffc02e, 0.8), B = std(0x2a2119, 0.75), W = std(0xe9f6ff, 0.2, 0, { transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false });
    rig.body.position.y = 0.42; A(rig.body, G.sph(0.25, 26, 20), Y, [0, 0, -0.04], undefined, [1, 0.94, 1.22]); for (const [z, r] of [[-0.06, 0.249], [-0.2, 0.209]]) A(rig.body, G.cyl(r, r * (z < -0.1 ? 1.1 : 1), 0.075, 28), B, [0, 0, z], [Math.PI / 2, 0, 0], [1.012, 1, 0.952]); A(rig.body, G.cone(0.034, 0.12, 10), B, [0, -0.01, -0.38], [-Math.PI / 2, 0, 0]);
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; A(rig.body, G.sph(0.062, 10, 8), std(0xfff0bf, 1), [Math.sin(a) * 0.155, Math.cos(a) * 0.145, 0.15]); }
    rig.head.position.set(0, 0.04, 0.27); rig.body.add(rig.head); A(rig.head, G.sph(0.18, 22, 16), Y); eyes(rig, 0.085, 0.02, 0.135, 0.052); A(rig.head, G.torus(0.035, 0.008, 6, 12, Math.PI), B, [0, -0.055, 0.166], [-0.3, 0, Math.PI]); for (const s of [-1, 1]) { A(rig.head, G.cyl(0.008, 0.008, 0.13, 6), B, [s * 0.065, 0.21, 0.03], [0.25, 0, -s * 0.4]); A(rig.head, G.sph(0.026, 10, 8), B, [s * 0.092, 0.27, 0.047]); A(rig.head, G.sph(0.034, 10, 8), std(0xff9a6a, 0.85), [s * 0.128, -0.05, 0.11], [0, s * 0.85, 0], [1, 0.7, 0.35]); }
    for (const s of [-1, 1]) for (const [z, l] of [[0.02, 1], [-0.12, 0.72]]) { const p = new THREE.Group(); p.position.set(s * 0.07, 0.2, z); p.userData.side = s; A(p, G.sph(0.17, 18, 12), W, [s * 0.16 * l, 0.06, 0], [0, 0, s * 0.35], [1.05 * l, 0.06, 0.62 * l]).castShadow = false; rig.body.add(p); rig.wings.push(p); }
    legs(rig, [-1, 1].flatMap((s) => [0.08, -0.04, -0.15].map((z) => [s * 0.1, -0.2, z])), (g, s) => A(g, G.capsule(0.014, 0.06, 3, 6), B, [s * 0.015, -0.03, 0], [0, 0, s * 0.3]));
    rig.hover = true; rig.flap = 1.1; rig.mouth.position.set(0, -0.05, 0.2); rig.head.add(rig.mouth); rig.trail = [0xffd36a, 0xfff0b0]; rig.voice = 'bee'; rig.fxColor = [0xffc02e, 0xffffff, 0xffe59a];
  },
  set_gummy(rig) {
    const M = std(0xe5263f, 0.1, 0, { emissive: 0xa80f26, emissiveIntensity: 0.42 }), M2 = std(0xf4556a, 0.1, 0, { emissive: 0xb8182f, emissiveIntensity: 0.4 }), K = std(0x6e0a1b, 0.15);
    rig.body.position.y = 0.34; A(rig.body, G.sph(0.25, 24, 18), M, [0, 0, 0], undefined, [1, 1.1, 0.86]); A(rig.body, G.sph(0.19, 20, 14), M2, [0, -0.02, 0.085], undefined, [1, 1.1, 0.76]);
    rig.head.position.set(0, 0.36, 0.01); rig.body.add(rig.head); A(rig.head, G.sph(0.2, 24, 18), M, [0, 0, 0], undefined, [1.06, 0.95, 0.92]); A(rig.head, G.sph(0.088, 16, 12), M2, [0, -0.045, 0.15], undefined, [1.1, 0.85, 0.8]); A(rig.head, G.sph(0.03, 12, 8), K, [0, -0.015, 0.222], undefined, [1.25, 0.9, 0.7]); for (const s of [-1, 1]) { A(rig.head, G.sph(0.074, 16, 12), M, [s * 0.155, 0.15, 0], undefined, [1, 1, 0.66]); A(rig.head, G.sph(0.046, 14, 10), M2, [s * 0.155, 0.15, 0.03], undefined, [1, 1, 0.6]); const e = A(rig.head, G.sph(0.027, 12, 10), K, [s * 0.078, 0.045, 0.168]); rig.eyes.push(e); A(rig.head, G.sph(0.008, 6, 5), std(0xffffff, 0.2, 0, { emissive: 0xffffff, emissiveIntensity: 0.6 }), [s * 0.078 + 0.008, 0.056, 0.192]); }
    for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.19, 0.12, 0.05); rig.body.add(p); A(p, G.capsule(0.068, 0.07, 6, 14), M, [s * 0.05, -0.06, 0.07], [-0.9, 0, s * 0.5]); }
    legs(rig, [[-0.12, -0.2, 0.04], [0.12, -0.2, 0.04]], (g, s) => { A(g, G.capsule(0.086, 0.06, 6, 14), M, [s * 0.02, -0.03, 0.05], [0.9, 0, s * 0.15]); A(g, G.sph(0.062, 14, 10), M2, [s * 0.022, -0.045, 0.125], undefined, [1, 1, 0.6]); });
    rig.mouth.position.set(0, -0.06, 0.24); rig.head.add(rig.mouth); rig.voice = 'gummy'; rig.fxColor = [0xff7a8c, 0xffffff, 0xffc0cc];
  },
  set_robodog(rig) {
    const Bl = std(0x3a7fe0, 0.35), W = std(0xf5f2e8, 0.45), Y = std(0xffc93a, 0.35), R = std(0xd63a34, 0.35), D = std(0x2a303c, 0.5), M = std(0xb8c0cc, 0.3, 0.8);
    rig.body.position.y = 0.38; A(rig.body, G.capsule(0.19, 0.3, 8, 18), Bl, [0, 0, -0.02], [Math.PI / 2, 0, 0]); for (const z of [-0.17, 0.13]) A(rig.body, G.cyl(0.198, 0.198, 0.045, 26), Y, [0, 0, z], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) for (const z of [-0.1, 0.06]) A(rig.body, G.sph(0.018, 8, 6), M, [s * 0.18, 0.06, z]);
    // מפתח הקפיץ מסתובב
    const key = new THREE.Group(); key.position.set(0, 0.24, -0.02); key.rotation.x = -Math.PI / 2; rig.body.add(key); A(key, G.cyl(0.018, 0.018, 0.12, 10), M, [0, 0, 0], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) A(key, G.torus(0.05, 0.017, 8, 18), M, [s * 0.052, 0, 0.085]); rig.spinners = [key];
    rig.head.position.set(0, 0.2, 0.3); rig.body.add(rig.head); const box = new THREE.Shape(), w = 0.15, h = 0.13, q = 0.06; box.moveTo(-w + q, -h); box.lineTo(w - q, -h); box.quadraticCurveTo(w, -h, w, -h + q); box.lineTo(w, h - q); box.quadraticCurveTo(w, h, w - q, h); box.lineTo(-w + q, h); box.quadraticCurveTo(-w, h, -w, h - q); box.lineTo(-w, -h + q); box.quadraticCurveTo(-w, -h, -w + q, -h);
    A(rig.head, new THREE.ExtrudeGeometry(box, { depth: 0.18, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -0.1), Bl); A(rig.head, G.capsule(0.07, 0.07, 6, 14), W, [0, -0.055, 0.165], [0, 0, Math.PI / 2], [0.85, 1, 1.25]); A(rig.head, G.sph(0.036, 12, 8), D, [0, -0.01, 0.25]);
    for (const s of [-1, 1]) { const e = A(rig.head, G.cyl(0.046, 0.046, 0.025, 18), std(0xffe9a0, 0.3, 0, { emissive: 0xffc93a, emissiveIntensity: 0.5 }), [s * 0.075, 0.062, 0.113], [Math.PI / 2, 0, 0]); rig.eyes.push(e); A(rig.head, G.sph(0.024, 10, 8), D, [s * 0.072, 0.06, 0.128], undefined, [1, 1, 0.5]); A(rig.head, G.capsule(0.042, 0.1, 5, 12), R, [s * 0.2, 0.03, 0], [0, 0, s * 0.25], [0.6, 1, 1]); A(rig.head, G.cyl(0.03, 0.03, 0.03, 12), M, [s * 0.185, 0.1, 0], [0, 0, Math.PI / 2]); }
    A(rig.head, G.cyl(0.007, 0.007, 0.1, 6), M, [0, 0.2, 0]); A(rig.head, G.sph(0.026, 10, 8), R, [0, 0.26, 0]);
    legs(rig, [[-0.13, -0.1, 0.16], [0.13, -0.1, 0.16], [-0.13, -0.1, -0.18], [0.13, -0.1, -0.18]], (g, s) => { A(g, G.cyl(0.055, 0.055, 0.05, 16), Y, [s * 0.03, 0, 0], [0, 0, Math.PI / 2]); A(g, G.cyl(0.036, 0.042, 0.2, 12), W, [s * 0.03, -0.1, 0]); A(g, G.sph(0.062, 14, 10), R, [s * 0.03, -0.225, 0.02], undefined, [1, 0.66, 1.3]); });
    const tb = new THREE.Group(); tb.position.set(0, 0.1, -0.33); rig.body.add(tb); rig.tails.push(tailChain(tb, M, 3, 0.022, 0.07, { up: 0.9, taper: 0.95 })); A(rig.tails[0][2], G.sph(0.04, 12, 8), R, [0, 0, -0.08]);
    rig.wag = 2.6; rig.mouth.position.set(0, -0.08, 0.26); rig.head.add(rig.mouth); rig.voice = 'robodog'; rig.fxColor = [0xffc93a, 0xffffff, 0x6ab0ff];
  },
  set_cat(rig) {
    const B = std(0x24212c, 0.75), L = std(0x3a3546, 0.8), P = std(0x7a4fd0, 0.6), Gd = std(0xe6b34a, 0.3, 0.85);
    quadruped(rig, { bodyMat: B, headMat: B, eyeMat: eyeMat(0x6fe04a), bodyR: 0.15, bodyLen: 0.4, legLen: 0.27, legR: 0.036, headR: 0.165, headScale: [1.08, 0.94, 0.95], ears: [0.07, 0.15], tailMat: B, tailR: 0.036, tailLen: 0.13, tailSegs: 5, tailUp: -0.9 });
    rig.tails[0].forEach((s, i) => { s.rotation.x = i === 0 ? 0.85 : i < 3 ? 0.22 : -0.5; });
    rig.eyes.splice(0).forEach((e) => e.parent.remove(e)); eyes(rig, 0.075, 0.025, 0.125, 0.046, { white: 0x7be85a, iris: 0x0c130a }); for (const s of [-1, 1]) { A(rig.head, G.cone(0.04, 0.09, 8), std(0xd98aa8, 0.8), [s * 0.092, 0.15, 0.008], [-0.2, 0, -s * 0.25], [1, 1, 0.35]); A(rig.head, G.sph(0.045, 12, 8), L, [s * 0.032, -0.055, 0.145], undefined, [1, 0.75, 0.8]); for (const k of [-1, 1]) A(rig.head, G.cyl(0.0025, 0.0025, 0.14, 4), std(0xcfc8dc, 0.6), [s * 0.13, -0.05 + k * 0.013, 0.145], [0, s * -0.35, Math.PI / 2 + s * k * 0.14]); } A(rig.head, G.sph(0.018, 10, 8), std(0xe58aa6, 0.5), [0, -0.028, 0.182], undefined, [1.3, 0.8, 0.7]);
    const c = A(rig.body, G.torus(0.108, 0.017, 7, 22), P, [0, 0.1, 0.25], [1.15, 0, 0]); c.castShadow = false; A(rig.body, G.sph(0.03, 12, 8), Gd, [0, 0.03, 0.34]);
    rig.wag = -1.2; rig.wagAmp = 0.2; rig.mouth.position.set(0, -0.06, 0.2); rig.voice = 'cat'; rig.fxColor = [0xb48aff, 0x8bff7a, 0xffe28a];
  },
  set_alien(rig) {
    const S = std(0xc3cbd8, 0.28, 0.75), D = std(0x6a7488, 0.35, 0.6), Gn = std(0x74d84e, 0.5), glass = std(0xbff4ff, 0.05, 0.1, { transparent: true, opacity: 0.24, depthWrite: false });
    rig.body.position.y = 0.36; A(rig.body, lathe([[0, -0.13], [0.14, -0.125], [0.3, -0.05], [0.44, 0.0], [0.45, 0.022], [0.3, 0.075], [0.2, 0.1], [0, 0.1]], 32), S); A(rig.body, G.torus(0.205, 0.022, 8, 30), D, [0, 0.1, 0], [Math.PI / 2, 0, 0]); A(rig.body, G.cyl(0.13, 0.09, 0.05, 20), D, [0, -0.145, 0]);
    const ring = new THREE.Group(); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.035; rig.body.add(ring); [0xff5a5a, 0xffd03a, 0x52e07a, 0x5ad8ff].forEach((c, n) => { const m = std(c, 0.3, 0, { emissive: c, emissiveIntensity: 0.9 }); for (let i = 0; i < 3; i++) { const a = ((i * 4 + n) / 12) * TAU; A(ring, G.sph(0.03, 10, 8), m, [Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.005], undefined, [1, 1, 0.6]).castShadow = false; } }); rig.spinners = [ring];
    rig.head.position.set(0, 0.28, 0); rig.body.add(rig.head); A(rig.head, G.sph(0.145, 22, 16), Gn, [0, 0, 0], undefined, [1.08, 0.95, 0.95]); A(rig.head, G.capsule(0.07, 0.07, 5, 12), Gn, [0, -0.16, 0]); eyes(rig, 0.068, 0.012, 0.105, 0.05, { white: 0x10141c, iris: 0x1c2636 }); A(rig.head, G.torus(0.03, 0.007, 6, 12, Math.PI), std(0x2f6a1c, 0.6), [0, -0.055, 0.13], [-0.2, 0, Math.PI]); for (const s of [-1, 1]) { A(rig.head, G.cyl(0.007, 0.009, 0.09, 6), Gn, [s * 0.06, 0.155, 0], [0, 0, -s * 0.35]); A(rig.head, G.sph(0.022, 10, 8), std(0xffe066, 0.3, 0, { emissive: 0xffc93a, emissiveIntensity: 0.6 }), [s * 0.077, 0.2, 0]); }
    A(rig.body, new THREE.SphereGeometry(0.265, 28, 16, 0, TAU, 0, Math.PI * 0.62), glass, [0, 0.27, 0], undefined, [1, 1.06, 1]).castShadow = false;
    rig.hover = true; rig.mouth.position.set(0, -0.06, 0.2); rig.head.add(rig.mouth); rig.trail = [0x7affc0, 0x5ad8ff]; rig.voice = 'alien'; rig.fxColor = [0x7aff8a, 0xffffff, 0x5ad8ff];
  },
  set_penguin(rig) {
    const N = std(0x26354f, 0.6), W = std(0xfbfcff, 0.75), O = std(0xf79a2a, 0.55), R = std(0xe0483e, 0.95);
    rig.body.position.y = 0.37; A(rig.body, lathe([[0, -0.3], [0.17, -0.285], [0.255, -0.17], [0.265, -0.03], [0.22, 0.12], [0.16, 0.22], [0, 0.27]], 28), N, [0, 0, 0], undefined, [1, 1, 0.94]); A(rig.body, lathe([[0, -0.27], [0.14, -0.26], [0.215, -0.16], [0.22, -0.03], [0.17, 0.11], [0.1, 0.19], [0, 0.22]], 24), W, [0, -0.005, 0.064], undefined, [0.95, 1, 0.9]); A(rig.body, G.cone(0.07, 0.15, 6), N, [0, -0.24, -0.22], [-1.2, 0, 0], [1, 1, 0.5]);
    rig.head.position.set(0, 0.34, 0.01); rig.body.add(rig.head); A(rig.head, G.sph(0.195, 24, 18), N, [0, 0, 0], undefined, [1, 0.96, 0.98]); for (const s of [-1, 1]) A(rig.head, G.sph(0.112, 18, 14), W, [s * 0.07, 0.005, 0.1], undefined, [1, 1.05, 0.9]); A(rig.head, G.sph(0.11, 16, 12), W, [0, -0.07, 0.1], undefined, [1.1, 0.8, 0.9]);
    eyes(rig, 0.07, 0.03, 0.185, 0.034, { white: 0x1a1512 }); A(rig.head, G.cone(0.048, 0.12, 10), O, [0, -0.03, 0.235], [Math.PI / 2, 0, 0], [1.25, 1, 0.75]); for (const s of [-1, 1]) A(rig.head, G.sph(0.034, 10, 8), std(0xffa59a, 0.9), [s * 0.118, -0.05, 0.172], [0, s * 0.6, 0], [1, 0.7, 0.35]);
    A(rig.body, G.torus(0.158, 0.05, 9, 26), R, [0, 0.195, 0.01], [Math.PI / 2, 0, 0], [1, 1, 1.15]); A(rig.body, G.capsule(0.045, 0.14, 5, 10), R, [0.11, 0.075, 0.2], [-0.2, 0, 0.15], [1, 1, 0.5]); for (let i = 0; i < 2; i++) A(rig.body, G.box(0.09, 0.02, 0.05), W, [0.117, 0.05 - i * 0.05, 0.206], [-0.2, 0, 0.15]);
    for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.215, 0.1, 0); p.userData.side = s; A(p, G.sph(0.15, 16, 12), N, [s * 0.05, -0.11, 0], [0, 0, s * 0.45], [0.28, 1.05, 0.62]); rig.body.add(p); rig.wings.push(p); }
    legs(rig, [[-0.1, -0.29, 0.06], [0.1, -0.29, 0.06]], (g) => { A(g, G.sph(0.085, 14, 8), O, [0, -0.03, 0.05], undefined, [0.95, 0.4, 1.3]); });
    rig.flap = 0.5; rig.mouth.position.set(0, -0.04, 0.3); rig.head.add(rig.mouth); rig.voice = 'penguin'; rig.fxColor = [0xbfe8ff, 0xffffff, 0xff9a8a];
  },
});

// ================= אביזרים: יושבים על הגולגולת של כל חיה, לפי המידות שלה =================
const ACC = {
  season_winter(g, u) {
    const R = std(0xd8453c, 0.95), W = std(0xfbf7ee, 1);
    u.hat((h) => { A(h, new THREE.SphereGeometry(1, 22, 12, 0, TAU, 0, Math.PI / 2), R, [0, 0.05, 0], undefined, [1.02, 1.0, 1.02]); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; A(h, G.capsule(0.17, 0.2, 4, 8), W, [Math.sin(a) * 0.98, 0.06, Math.cos(a) * 0.98]); } for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; A(h, G.sph(0.11, 8, 6), W, [Math.sin(a) * 0.86, 0.55, Math.cos(a) * 0.86], undefined, [1, 0.8, 1]); } A(h, G.sph(0.34, 14, 10), W, [0, 1.22, 0]); });
    u.neck((n) => { A(n, G.torus(1, 0.24, 9, 26), R, [0, 0, 0], [Math.PI / 2, 0, 0]); A(n, G.capsule(0.24, 0.75, 5, 10), R, [0.45, -0.6, 1.02], [-0.15, 0, 0.12], [1, 1, 0.45]); for (let i = 0; i < 2; i++) A(n, G.box(0.5, 0.11, 0.24), W, [0.48, -0.72 - i * 0.24, 1.04], [-0.15, 0, 0.12]); });
  },
  sea_pirate(g, u) {
    const B = std(0x22242e, 0.8), Gd = std(0xe6b34a, 0.35, 0.8), W = std(0xf7f2e6, 0.7);
    u.hat((h) => { A(h, new THREE.SphereGeometry(0.86, 22, 12, 0, TAU, 0, Math.PI / 2), B, [0, 0.12, 0], undefined, [1, 0.95, 1]);
      const s = new THREE.Shape(); s.moveTo(-1.5, 0.1); s.quadraticCurveTo(-1.35, 0.72, -0.72, 0.86); s.quadraticCurveTo(0, 1.55, 0.72, 0.86); s.quadraticCurveTo(1.35, 0.72, 1.5, 0.1); s.quadraticCurveTo(0, -0.22, -1.5, 0.1); for (const [z, r] of [[0.72, 0.16], [-0.82, -0.16]]) { A(h, new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false, curveSegments: 12 }), B, [0, 0.06, z], [-r, 0, 0]); } const e = new THREE.CatmullRomCurve3([[-1.5, 0.1], [-1.25, 0.62], [-0.72, 0.86], [0, 1.2], [0.72, 0.86], [1.25, 0.62], [1.5, 0.1]].map(([x, y]) => new THREE.Vector3(x, y, 0))); A(h, new THREE.TubeGeometry(e, 28, 0.055, 6), Gd, [0, 0.06, 0.79], [-0.16, 0, 0]);
      A(h, G.sph(0.23, 14, 10), W, [0, 0.58, 0.8], undefined, [1, 0.92, 0.5]); A(h, G.box(0.24, 0.14, 0.14), W, [0, 0.38, 0.84]); for (const k of [-1, 1]) { A(h, G.sph(0.065, 8, 6), B, [k * 0.09, 0.57, 0.91]); A(h, G.capsule(0.045, 0.6, 3, 6), W, [0, 0.33, 0.78], [0, 0, k * 1.15]); } });
  },
  sea_flowers(g, u) {
    const cols = [0xff6f91, 0xffc93f, 0xffffff, 0xff9a4a, 0xb48cf0].map((c) => std(c, 0.8)), Y = std(0xffd84a, 0.7), L = std(0x5fa348, 0.8);
    u.neck((n) => { for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU, f = new THREE.Group(); f.position.set(Math.sin(a) * 1.05, 0, Math.cos(a) * 1.05); f.rotation.set(0.15, a, 0, 'YXZ'); n.add(f); for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU; A(f, G.sph(0.17, 8, 6), cols[i % 5], [Math.cos(b) * 0.17, Math.sin(b) * 0.17, 0.1], undefined, [1, 1, 0.45]); } A(f, G.sph(0.1, 8, 6), cols[i % 5] === cols[1] ? cols[3] : Y, [0, 0, 0.19]); A(f, G.sph(0.17, 8, 5), L, [0.28, -0.05, 0], undefined, [0.9, 0.5, 0.3]); } });
    u.hat((h) => { const f = new THREE.Group(); f.position.set(0.82, 0.25, 0.42); f.rotation.set(0, 0.9, -0.3); h.add(f); for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU; A(f, G.sph(0.24, 10, 8), cols[0], [Math.cos(b) * 0.24, Math.sin(b) * 0.24, 0.06], undefined, [1, 1, 0.4]); } A(f, G.sph(0.14, 8, 6), Y, [0, 0, 0.17]); });
  },
  medal_time(g, u) {
    const Gd = std(0xf0bc50, 0.28, 0.85), B = std(0x2a6fc0, 0.8), W = std(0xfff6dc, 0.6), D = std(0x2a2118, 0.6);
    u.neck((n) => { A(n, G.torus(1, 0.1, 6, 28), B, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 2.2]); const m = new THREE.Group(); m.position.set(0, -0.5, 1.12); m.rotation.x = -0.1; n.add(m); for (const s of [-1, 1]) A(m, G.box(0.2, 0.5, 0.06), B, [s * 0.1, 0.4, -0.03], [0, 0, s * 0.35]); A(m, G.cyl(0.44, 0.44, 0.13, 28), Gd, [0, 0, 0], [Math.PI / 2, 0, 0]); A(m, G.cyl(0.33, 0.33, 0.15, 26), W, [0, 0, 0.01], [Math.PI / 2, 0, 0]); A(m, G.box(0.05, 0.24, 0.03), D, [0, 0.1, 0.1]); A(m, G.box(0.19, 0.05, 0.03), D, [0.07, 0, 0.1]); A(m, G.cyl(0.08, 0.08, 0.1, 10), Gd, [0, 0.5, 0]); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; A(m, G.sph(0.03, 6, 5), D, [Math.sin(a) * 0.26, Math.cos(a) * 0.26, 0.09]); } });
  },
};
/** חריגים קטנים לחיות שהראש שלהן בנוי אחרת: [הזזת הכובע למעלה, הזזת הצוואר למטה, רוחב הצוואר] ביחידות של הגולגולת */
const BIRD = { neck: -0.1, nback: 0, nsize: 1.06, tilt: 0.05 }, HORSE = { onNeck: [0, 0.2, 0.02, 0.135], size: 1.12, back: 0.06 };
const FIT = { royal_owl: BIRD, golden_phoenix: BIRD, sky_parrot: BIRD, sky_raven: BIRD, sky_eagle: BIRD, sky_star_phoenix: BIRD, sky_bat: BIRD, set_chick: BIRD, set_gummy: { ...BIRD, neck: -0.02, nsize: 0.92 }, set_penguin: { neck: 0.03, nback: 0, nsize: 1.06, tilt: 0.05 },
  armor_steed: HORSE, crystal_unicorn: HORSE, sky_pegasus: HORSE, set_crab: { nsize: 1.28, neck: 0.22, nback: -0.12, tilt: 0.3 }, sky_whale: { size: 0.5, hat: 0.1, back: -0.18, nsize: 1.03, neck: -0.47, nback: -0.06, tilt: 1.5 } };
export function wearPetAcc(rig, acc, petId) {
  const make = ACC[acc]; if (!make || !rig.body.children.length) return;
  rig.root.updateMatrixWorld(true);
  const on = rig.head.children.some((c) => c.isMesh) ? rig.head : rig.body, skull = on.children.find((c) => c.isMesh); if (!skull) return; // ללווייתן אין ראש נפרד
  skull.geometry.computeBoundingBox(); skull.updateMatrix();
  const b = skull.geometry.boundingBox.clone().applyMatrix4(skull.matrix), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), r = s.x / 2, f = FIT[petId] || {};
  const g = new THREE.Group(); g.name = 'petacc';
  make(g, {
    hat: (fn) => { (rig.ownHat || []).forEach((m) => { m.visible = acc === 'sea_flowers'; }); const h = new THREE.Group(); h.position.set(c.x, c.y + s.y * (0.22 + (f.hat || 0)), c.z - s.z * (0.04 + (f.back || 0))); h.scale.setScalar(r * (f.size || 0.94)); h.rotation.x = -0.12; fn(h); g.add(h); },
    neck: (fn) => { const n = new THREE.Group(); if (f.onNeck) { const [x, y, z, k] = f.onNeck; n.position.set(x, y, z); n.scale.setScalar(k); fn(n); rig.head.parent.add(n); return; } n.position.set(c.x, c.y - s.y * (0.47 + (f.neck || 0)), c.z - s.z * (f.nback ?? 0.08)); n.scale.setScalar(r * (f.nsize || 0.8)); n.rotation.x = f.tilt ?? 0.12; fn(n); g.add(n); },
  });
  on.add(g);
}
