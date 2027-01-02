/**
 * אפקטי ההכאה והמט מהחנות (config/Sets.js): פתיתים קטנים בצורה אמיתית (סוכרייה, כוכב, פתית שלג) שעפים ונופלים.
 * ציור אחד לכל אפקט, רק בזמן שהוא פועל. ההכאה קטנה וקצרה ולא מסתירה את הלוח, והמט גדול.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU } from './kit.js';

const starGeo = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.PI / 2, q = i % 2 ? 0.045 : 0.1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }).translate(0, 0, -0.011); };
const candyGeo = () => mergeGeometries([new THREE.SphereGeometry(0.052, 10, 8), ...[-1, 1].map((s) => new THREE.ConeGeometry(0.046, 0.065, 7).rotateZ(s * Math.PI / 2).translate(s * 0.073, 0, 0))]);
const flakeGeo = () => mergeGeometries(Array.from({ length: 3 }, (_, i) => [new THREE.BoxGeometry(0.018, 0.17, 0.018).rotateZ((i / 3) * Math.PI), ...[-1, 1].map((s) => new THREE.BoxGeometry(0.06, 0.014, 0.014).translate(0, s * 0.055, 0).rotateZ((i / 3) * Math.PI))]).flat());
const heartGeo = () => { const s = new THREE.Shape(); s.moveTo(0, -0.085); s.bezierCurveTo(-0.13, 0.0, -0.085, 0.1, 0, 0.045); s.bezierCurveTo(0.085, 0.1, 0.13, 0.0, 0, -0.085); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -0.017); };
const leafShape = () => { const s = new THREE.Shape(); s.moveTo(0, -0.1); s.quadraticCurveTo(0.075, -0.01, 0, 0.1); s.quadraticCurveTo(-0.075, -0.01, 0, -0.1); return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false, curveSegments: 5 }); };
const gearGeo = () => { const s = new THREE.Shape(); for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU, r = i % 4 < 2 ? 0.1 : 0.075; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, 0.034, 0, TAU, true); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.014); };
const shardGeo = () => new THREE.OctahedronGeometry(0.075).scale(0.5, 1.35, 0.5);
const KINDS = {
  leaves_fx: { geo: leafShape, colors: [0xe07a2c, 0xc8402e, 0xf0b53a, 0x8a5a2a], gravity: 1.3, drag: 1.5, up: 2.3, out: 1.7, life: 1.6, swirl: 1.3 },
  hearts_fx: { geo: heartGeo, colors: [0xff4a6e, 0xff8aa6, 0xffc2d2, 0xe0264e], gravity: -0.5, drag: 1.9, up: 1.5, out: 1.5, life: 1.5, spin: 0.25 },
  petals_fx: { geo: leafShape, colors: [0xffb7d2, 0xffdbe8, 0xff94ba, 0xffffff], gravity: 0.8, drag: 1.7, up: 2.0, out: 1.8, life: 1.8, swirl: 1.0 },
  bubbles_fx: { geo: () => new THREE.SphereGeometry(0.085, 14, 10), colors: [0xbfefff, 0xffd6f4, 0xd8ffe8, 0xe4dcff], gravity: -1.1, drag: 1.7, up: 1.3, out: 1.5, life: 1.6, glass: 0.55, glow: 0.7 },
  coins_fx: { geo: () => new THREE.CylinderGeometry(0.085, 0.085, 0.022, 16).rotateX(Math.PI / 2), colors: [0xffcf4a, 0xf0b02e, 0xffe08a], gravity: 8, drag: 0.35, up: 4.6, out: 1.3, life: 1.3, metal: 0.7 },
  gears_fx: { geo: gearGeo, colors: [0xd9a03e, 0xb87333, 0xc9ced8, 0xf0c668], gravity: 6, drag: 0.5, up: 4.0, out: 1.6, life: 1.25, metal: 0.7 },
  time_fx: { geo: shardGeo, colors: [0x7fe0ff, 0xffd86a, 0xc8f4ff, 0xb090ff], gravity: 0.2, drag: 2.3, up: 1.9, out: 2.4, life: 1.7, swirl: 4.2, glow: 1 },
  candy_fx: { geo: candyGeo, colors: [0xff5a8a, 0x5ec8e8, 0xffd84a, 0x8be08a, 0xb48cf0, 0xffffff], gravity: 7, drag: 0.5, up: 4.2, out: 1.5, life: 1.25 },
  wizard_fx: { geo: starGeo, colors: [0xffd84a, 0xfff0b0, 0xc89aff, 0x8fe6ff], gravity: 0.9, drag: 1.5, up: 2.1, out: 1.9, life: 1.5, swirl: 2.4, glow: 0.75 },
  ice_fx: { geo: flakeGeo, colors: [0xffffff, 0xcdeeff, 0x9ad8ff], gravity: 1.5, drag: 1.4, up: 2.5, out: 1.7, life: 1.7, glow: 0.35 },
};
export const hasFx = (id) => !!KINDS[id];
const geos = new Map(); const geoOf = (id) => { if (!geos.has(id)) geos.set(id, KINDS[id].geo()); return geos.get(id); };
const matOf = (k) => new THREE.MeshStandardMaterial({ roughness: k.glass ? 0.08 : 0.4, metalness: k.metal || 0, emissive: 0xffffff, emissiveIntensity: (k.glow || 0) * 0.35, ...(k.glass ? { transparent: true, opacity: k.glass, depthWrite: false } : {}) });
const CAP = 110;

export class SetFx {
  constructor(sm) {
    this.sm = sm; this.bits = []; this.id = '';
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(); this.c = new THREE.Color();
    sm.onUpdate((dt) => this.update(dt));
  }
  set(id) {
    const next = hasFx(id) ? id : ''; if (next === this.id) return; this.id = next; this.bits.length = 0;
    if (this.im) { this.sm.world.remove(this.im); this.im.dispose(); this.im.material.dispose(); this.im = null; }
    if (!next) return; const im = new THREE.InstancedMesh(geoOf(next), matOf(KINDS[next]), CAP); im.frustumCulled = false; im.visible = false; im.count = 0; im.raycast = () => {}; im.setColorAt(0, this.c); this.im = im; this.sm.world.add(im);
  }
  /** big: מט. אחרת הכאה רגילה */
  burst(pos, big = false) {
    if (!this.im) return false; this.sound?.setBurst?.(this.id, big); const k = KINDS[this.id], calm = !!this.sm.reducedMotion, n = calm ? (big ? 26 : 8) : big ? 84 : 20, f = big ? 1.55 : 0.85;
    for (let i = 0; i < n && this.bits.length < CAP; i++) { const a = Math.random() * TAU, o = (0.35 + Math.random() * 0.65) * k.out * f; this.bits.push({ x: pos[0] + Math.cos(a) * 0.12, y: pos[1] + Math.random() * 0.25, z: pos[2] + Math.sin(a) * 0.12, vx: Math.cos(a) * o, vy: (0.55 + Math.random() * 0.45) * k.up * f, vz: Math.sin(a) * o, r: k.spin ? (Math.random() - 0.5) * 0.8 : Math.random() * TAU, w: (Math.random() - 0.5) * 11 * (k.spin || 1), t: -Math.random() * (big ? 0.35 : 0.05), l: k.life * (0.75 + Math.random() * 0.5) * (big ? 1.45 : 1), s: (big ? 1.9 : 1.35) * (0.7 + Math.random() * 0.6), c: k.colors[(Math.random() * k.colors.length) | 0], cx: pos[0], cz: pos[2] }); }
    return true;
  }
  update(dt) {
    const im = this.im; if (!im || (!this.bits.length && !im.visible)) return; const k = KINDS[this.id]; let n = 0;
    this.bits = this.bits.filter((b) => {
      b.t += dt; if (b.t < 0) return true; if (b.t > b.l) return false; const d = Math.max(0, 1 - k.drag * dt); b.vx *= d; b.vz *= d; b.vy = b.vy * d - k.gravity * dt;
      if (k.swirl) { const x = b.x - b.cx, z = b.z - b.cz; b.vx -= z * k.swirl * dt; b.vz += x * k.swirl * dt; }
      b.x += b.vx * dt; b.y = Math.max(0.42, b.y + b.vy * dt); b.z += b.vz * dt; b.r += b.w * dt;
      const u = b.t / b.l, s = b.s * Math.min(1, u * 9) * Math.min(1, (1 - u) * 3.2); this.m.compose(this.p.set(b.x, b.y, b.z), this.q.setFromEuler(this.e.set(b.r, b.r * 0.7, b.r * 0.4)), this.s.setScalar(Math.max(0.001, s))); im.setMatrixAt(n, this.m); im.setColorAt(n++, this.c.setHex(b.c)); return true;
    });
    im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  }
}
/** לתמונה בחנות: אשכול קפוא */
export function fxSample(id) {
  const g = new THREE.Group(), k = KINDS[id], geo = geoOf(id); k.colors.slice(0, 6).forEach((c, i) => { const m = new THREE.Mesh(geo, Object.assign(matOf(k), { color: new THREE.Color(c), emissive: new THREE.Color(c) })); m.userData.keep = true; g.add(m); });
  const n0 = g.children.length; for (let i = n0; i < 9; i++) g.add(g.children[i % n0].clone());
  g.children.forEach((m, i) => { const a = i * 2.4, r = 0.055 * Math.sqrt(i) * 1.5; m.position.set(Math.cos(a) * r, Math.sin(a) * r, (i % 3) * 0.03); m.rotation.set(0.25 * Math.sin(i), 0.4 * Math.cos(i), i * 0.8); m.scale.setScalar(i % 3 ? 0.75 : 1.1); }); return g;
}
