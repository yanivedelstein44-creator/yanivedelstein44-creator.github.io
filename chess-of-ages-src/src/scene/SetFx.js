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
const KINDS = {
  candy_fx: { geo: candyGeo, colors: [0xff5a8a, 0x5ec8e8, 0xffd84a, 0x8be08a, 0xb48cf0, 0xffffff], gravity: 7, drag: 0.5, up: 4.2, out: 1.5, life: 1.25 },
  wizard_fx: { geo: starGeo, colors: [0xffd84a, 0xfff0b0, 0xc89aff, 0x8fe6ff], gravity: 0.9, drag: 1.5, up: 2.1, out: 1.9, life: 1.5, swirl: 2.4, glow: 0.75 },
  ice_fx: { geo: flakeGeo, colors: [0xffffff, 0xcdeeff, 0x9ad8ff], gravity: 1.5, drag: 1.4, up: 2.5, out: 1.7, life: 1.7, glow: 0.35 },
};
export const hasFx = (id) => !!KINDS[id];
const geos = new Map(); const geoOf = (id) => { if (!geos.has(id)) geos.set(id, KINDS[id].geo()); return geos.get(id); };
const matOf = (k) => new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: 0xffffff, emissiveIntensity: (k.glow || 0) * 0.35 });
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
    for (let i = 0; i < n && this.bits.length < CAP; i++) { const a = Math.random() * TAU, o = (0.35 + Math.random() * 0.65) * k.out * f; this.bits.push({ x: pos[0] + Math.cos(a) * 0.12, y: pos[1] + Math.random() * 0.25, z: pos[2] + Math.sin(a) * 0.12, vx: Math.cos(a) * o, vy: (0.55 + Math.random() * 0.45) * k.up * f, vz: Math.sin(a) * o, r: Math.random() * TAU, w: (Math.random() - 0.5) * 11, t: -Math.random() * (big ? 0.35 : 0.05), l: k.life * (0.75 + Math.random() * 0.5) * (big ? 1.45 : 1), s: (big ? 1.9 : 1.35) * (0.7 + Math.random() * 0.6), c: k.colors[(Math.random() * k.colors.length) | 0], cx: pos[0], cz: pos[2] }); }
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
  const g = new THREE.Group(), k = KINDS[id], geo = geoOf(id); k.colors.slice(0, 6).forEach((c, i) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: (k.glow || 0) * 0.35 })); m.userData.keep = true; g.add(m); });
  for (let i = g.children.length; i < 9; i++) g.add(g.children[i % k.colors.length].clone());
  g.children.forEach((m, i) => { const a = i * 2.4, r = 0.055 * Math.sqrt(i) * 1.5; m.position.set(Math.cos(a) * r, Math.sin(a) * r, (i % 3) * 0.03); m.rotation.set(0.25 * Math.sin(i), 0.4 * Math.cos(i), i * 0.8); m.scale.setScalar(i % 3 ? 0.75 : 1.1); }); return g;
}
