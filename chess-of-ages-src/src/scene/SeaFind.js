/**
 * מה הים הביא היום (Economy.seaStatus): בקבוק עם מכתב, תיבה קטנה או צדף שמופיעים במקום אחר באי הבית, עד פעמיים ביום.
 * ציור אחד (ועוד נצנוץ). נוגעים, הפריט קופץ ונפתח. בלי שעון ובלי התראות: מה שלא נאסף מחכה.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { Builder } from './Monuments.js';
import { SEAT_SOLID } from './SetWear.js';
import { G, TAU, glowSprite, loft } from './kit.js';

const V = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
const MAKE = [
  (b) => { // בקבוק עם מכתב, חצי קבור בחול
    b.add(new THREE.LatheGeometry(V([[0, -0.42], [0.2, -0.41], [0.24, -0.34], [0.24, 0.1], [0.2, 0.24], [0.09, 0.36], [0.085, 0.5], [0.11, 0.52], [0.11, 0.57], [0, 0.57]]), 18), 0x69c7a8, [0, 0.27, 0], [0, 0.4, 1.1]); b.cyl(0.075, 0.085, 0.13, 0xb98550, [-0.53, 0.56, 0.0], 10, [0, 0.4, 1.1]);
    b.add(G.cyl(0.1, 0.1, 0.44, 14), 0xfff3d6, [0.05, 0.43, 0.12], [0, 0.4, 1.1]); b.add(G.torus(0.103, 0.018, 6, 16), 0xd8453c, [0.05, 0.43, 0.12], [Math.PI / 2, 0, 1.1, 'XYZ'].slice(0, 3)); b.sph(0.5, 0xeed7a0, [0.18, 0.0, 0.0], [1.1, 0.24, 0.8], 16);
  },
  (b) => { // תיבה קטנה
    b.box(0.72, 0.36, 0.48, 0x8a5a30, [0, 0.2, 0]); b.add(new THREE.CylinderGeometry(0.25, 0.25, 0.72, 16, 1, false, 0, Math.PI), 0x9c6a3a, [0, 0.38, 0], [0, 0, Math.PI / 2]); for (const x of [-0.27, 0.27]) { b.box(0.07, 0.38, 0.51, 0xe2ae45, [x, 0.2, 0]); b.add(new THREE.CylinderGeometry(0.262, 0.262, 0.07, 16, 1, false, 0, Math.PI), 0xe2ae45, [x, 0.38, 0], [0, 0, Math.PI / 2]); }
    b.box(0.74, 0.05, 0.51, 0xe2ae45, [0, 0.38, 0]); b.box(0.14, 0.17, 0.06, 0xf4cf6a, [0, 0.36, 0.255]); b.sph(0.026, 0x3a2a18, [0, 0.37, 0.292], undefined, 8); b.sph(0.46, 0xeed7a0, [0, 0.0, 0], [1.15, 0.16, 0.9], 16);
  },
  (b) => { // צדף פתוח עם פנינה
    for (const [y, rx, c] of [[0.12, 0.0, 0xf0a79a], [0.2, -1.05, 0xf6bfb2]]) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.32; b.add(loft([[0, 0, 0.035, 0.03], [0, 0.2, 0.06, 0.075], [0, 0.42, 0.06, 0.11], [0, 0.55, 0.03, 0.09], [0, 0.58, 0.004, 0.02]], 10, 8).rotateY(Math.PI / 2).rotateZ(-a).rotateX(Math.PI / 2), i % 2 ? c : 0xffd9cf, [0, y, -0.22], [rx, 0, 0]); }
    b.sph(0.13, 0xfffaf0, [0, 0.26, 0.05], undefined, 16); b.sph(0.46, 0xeed7a0, [0, 0.0, 0.04], [1.1, 0.16, 0.95], 16);
  },
];
export class SeaFind {
  constructor(parent, hit) { this.parent = parent; this.hit = hit; }
  /** spot: {x, z}; n: איזו צורה */
  show(spot, n) {
    this.hide(); const b = new Builder(true); MAKE[n % MAKE.length](b); const g = new THREE.Group(), m = new THREE.Mesh(b.build().solid, SEAT_SOLID); m.castShadow = true; m.receiveShadow = true;
    this.body = new THREE.Group(); this.body.add(m); this.glint = glowSprite(0xfff0b0, 0.7, 0.9); this.glint.position.set(0.2, 0.75, 0.2); g.add(this.body, this.glint, this.hit()); g.position.set(spot.x, 0.02, spot.z); g.rotation.y = Math.atan2(-spot.x, -spot.z) * 0.25; g.scale.setScalar(1.55); g.userData.bid = 'sea_find'; this.g = g; this.parent.add(g);
  }
  hide() { if (!this.g) return; this.parent.remove(this.g); this.body.children[0].geometry.dispose(); this.glint.material.dispose(); this.g = null; }
  get pos() { return this.g?.position || null; }
  update(tt) { if (!this.g || this.busy) return; const k = Math.max(0, Math.sin(tt * 1.7)) ** 6; this.glint.material.opacity = k; this.glint.scale.setScalar(0.35 + k * 0.6); this.body.rotation.z = Math.sin(tt * 1.7 + 1) > 0.9 ? Math.sin(tt * 30) * 0.035 : 0; }
  /** פתיחה: קפיצה וסיבוב, ואז הפריט נעלם */
  open(done) {
    if (!this.g || this.busy) return; this.busy = true; const b = this.body; gsap.to(b.position, { y: 0.9, duration: 0.32, ease: 'power2.out' }); gsap.to(b.rotation, { y: TAU, duration: 0.6, ease: 'power2.inOut' });
    gsap.to(b.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.22, delay: 0.42, ease: 'power2.in', onComplete: () => { this.busy = false; this.hide(); done?.(); } });
  }
}
