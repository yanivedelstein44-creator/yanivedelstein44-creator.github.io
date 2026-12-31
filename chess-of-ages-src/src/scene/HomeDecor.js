/** קישוטי הבית שנקנים ביהלומים (config/Offers.js): כל מה שנקנה ממוזג לשני ציורים, על רחבת הטירה */
import * as THREE from 'three';
import { Builder, MONUMENT_SOLID, MONUMENT_GLOW } from './Monuments.js';
import { knight, turned } from './School.js';

const TAU = Math.PI * 2, GOLD = 0xe2ae45, STONE = 0xcbbf9f;
/** איפה כל קישוט עומד, וכמה מקום הוא תופס (לתושבים שמסתובבים) */
export const DECOR_AT = {
  flowers: [[-5.4, 11.4, 0.9], [5.4, 11.4, 0.9]], lanterns: [[-3.4, 9.6, 0.3], [3.4, 9.6, 0.3], [-8.4, 3.6, 0.3], [8.4, 3.6, 0.3]],
  banners: [[-7.2, 9.6, 0.3], [7.2, 9.6, 0.3], [-14.2, -4.4, 0.3], [14.2, -4.4, 0.3]], statues: [[-7.0, 12.6, 0.8], [7.0, 12.6, 0.8]], fountain: [[0, 10.2, 1.3]],
};
const make = {
  flowers(b, x, z) { b.box(2.3, 0.3, 1.2, STONE, [x, 0.15, z]).box(2.0, 0.1, 0.92, 0x5a3d26, [x, 0.3, z]); for (let i = 0; i < 26; i++) { const u = Math.sin(i * 91.7) * 0.5, v = Math.sin(i * 47.3 + 1) * 0.5, p = [x + u * 1.8, 0.42 + (i % 3) * 0.06, z + v * 0.75]; b.box(0.03, 0.24, 0.03, 0x3f8a3a, [p[0], p[1] - 0.1, p[2]]).sph(0.1, [0xe8505b, 0xffc93f, 0xf07ab8, 0xffffff, 0x8f6ae0][i % 5], [p[0], p[1] + 0.06, p[2]], [1, 0.7, 1], 6); } },
  lanterns(b, x, z) { b.cyl(0.2, 0.28, 0.18, 0x2c3850, [x, 0.09, z], 10).cyl(0.05, 0.07, 2.3, 0x2c3850, [x, 1.25, z], 8).box(0.36, 0.42, 0.36, 0xffdf9c, [x, 2.6, z], undefined, true).cone(0.36, 0.28, 0x2c3850, [x, 2.95, z], 4, [0, Math.PI / 4, 0]).sph(0.06, GOLD, [x, 3.14, z], undefined, 6); for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box(0.04, 0.46, 0.04, 0x2c3850, [x + a * 0.18, 2.6, z + c * 0.18]); },
  banners(b, x, z) { const c = x < 0 ? 0x234f9a : 0x9a2430; b.cyl(0.18, 0.24, 0.16, STONE, [x, 0.08, z], 10).cyl(0.045, 0.06, 3.6, 0xb58a3a, [x, 1.9, z], 8).box(1.0, 0.06, 0.06, 0xb58a3a, [x, 3.5, z]).box(0.86, 1.7, 0.04, c, [x, 2.6, z + 0.02]).sph(0.1, GOLD, [x, 3.76, z], undefined, 8); for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.215, 0.32, 3).rotateX(Math.PI).scale(1, 1, 0.12), c, [x + s * 0.215, 1.6, z + 0.02]); b.box(0.86, 0.07, 0.05, GOLD, [x, 1.86, z + 0.03]).cyl(0.17, 0.2, 0.26, GOLD, [x, 2.5, z + 0.05], 12, [Math.PI / 2, 0, 0]); for (let i = 0; i < 3; i++) b.box(0.07, 0.16, 0.05, GOLD, [x - 0.13 + i * 0.13, 2.78, z + 0.05]); },
  statues(b, x, z) { b.cyl(0.72, 0.8, 0.3, STONE, [x, 0.15, z], 18).cyl(0.58, 0.62, 0.3, 0xb3a585, [x, 0.45, z], 18); if (x < 0) knight(b, [x, 0.6, z], 1.9, GOLD, 0.5, 0xa87420); else turned(b, [x, 0.6, z], 1.75, GOLD, [[0.26, 0.85], [0.3, 1.12], [0.12, 1.16], [0, 1.24]]); },
  fountain(b, x, z) { b.add(new THREE.LatheGeometry([[0, 0], [1.25, 0], [1.25, 0.4], [1.05, 0.4], [1.05, 0.24], [0, 0.24]].map(([a, c]) => new THREE.Vector2(a, c)), 28), STONE, [x, 0, z]).cyl(1.05, 1.05, 0.05, 0x49c4e0, [x, 0.33, z], 28, undefined, true); turned(b, [x, 0.3, z], 0.9, GOLD, [[0.27, 0.75], [0.27, 0.98], [0, 0.98]]); b.add(new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.55, 0.2], [0.6, 0.28], [0, 0.2]].map(([a, c]) => new THREE.Vector2(a, c)), 20), STONE, [x, 1.15, z]).cyl(0.5, 0.5, 0.03, 0x7fe0f2, [x, 1.4, z], 20, undefined, true); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, pts = [[0.1, 1.4], [0.35, 1.85], [0.66, 1.5], [0.82, 0.36]].map(([r, y]) => new THREE.Vector3(x + Math.cos(a) * r, y, z + Math.sin(a) * r)); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.028, 5), 0xc4f4ff, undefined, undefined, undefined, true); } },
};
/** קישוט אחד, לתמונה בחנות */
export function decorSample(id) { const b = new Builder(true), g = new THREE.Group(), [x, z] = DECOR_AT[id][0]; make[id](b, x, z); const { solid, glow } = b.build(); g.add(new THREE.Mesh(solid, MONUMENT_SOLID)); if (glow) g.add(new THREE.Mesh(glow, MONUMENT_GLOW)); return g; }
export class HomeDecor {
  constructor(parent) { this.group = new THREE.Group(); parent.add(this.group); }
  show(owned = []) {
    for (const o of [...this.group.children]) { this.group.remove(o); o.geometry.dispose(); } const b = new Builder(true); for (const id of owned) for (const [x, z] of DECOR_AT[id] || []) make[id]?.(b, x, z); if (!b.solid.length) return;
    const { solid, glow } = b.build(), m = new THREE.Mesh(solid, MONUMENT_SOLID); m.castShadow = m.receiveShadow = true; this.group.add(m); if (glow) this.group.add(new THREE.Mesh(glow, MONUMENT_GLOW));
  }
}
