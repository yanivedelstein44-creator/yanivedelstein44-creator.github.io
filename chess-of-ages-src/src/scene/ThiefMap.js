/**
 * גנבי הזמן במפה: האיים הקפואים דהויים (קרקע, עצים ומבנה), מעליהם שעון חול קטן ואבק זמן, והספינה מרחפת מעל אחד מהם.
 * בלי רשתות חדשות לאיים: רק הצבעים של הקיימות משתנים, וחוזרים כשהאי משתחרר. 5 ציורים בסך הכול.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { makeMonument, monumentGeometry, MONUMENT_SOLID, MONUMENT_GLOW } from './Monuments.js';
import { shadowTex } from './ThiefShip.js';
import { DECK_ID } from '../config/HomeIsles.js';

const V3 = THREE.Vector3, HOME = new V3(-7.6, 0, 3.4);
/** הצבע של דבר שהזמן בו עצר */
export const fade = (c) => { const g = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return c.setRGB(c.r * 0.1 + (g * 0.84 + 0.035) * 0.9, c.g * 0.1 + (g * 0.95 + 0.05) * 0.9, c.b * 0.1 + (g * 1.08 + 0.075) * 0.9); };

export class ThiefMap {
  /** parts: [{ attr, ranges: { id: [from, count] } }] — צבעי הקודקודים והמופעים של המבנים והצמחים */
  constructor(map, parts) {
    this.map = map; this.parts = parts.map((p) => ({ ...p, kept: new Map() })); const { scene } = map;
    this.ship = makeMonument('thiefShip', 0.62); this.ship.visible = false; scene.add(this.ship);
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTex(), color: 0x0a1626, transparent: true, opacity: 0.42, depthWrite: false })); this.shade.visible = false; this.shade.renderOrder = 3; scene.add(this.shade);
    const g = monumentGeometry('thiefGlass'); this.marks = [new THREE.InstancedMesh(g.solid, MONUMENT_SOLID, 3), new THREE.InstancedMesh(g.glow, MONUMENT_GLOW, 3)];
    for (const m of this.marks) { m.count = 0; m.frustumCulled = false; scene.add(m); }
    this.pos = HOME.clone(); this.ids = []; this.acc = 0; map.positions[DECK_ID] = this.pos;
  }

  tint(id, on) {
    for (const { attr, ranges, kept } of this.parts) {
      const r = ranges[id]; if (!r) continue; const a = attr.array, from = r[0] * 3, n = r[1] * 3;
      if (on && !kept.has(id)) { kept.set(id, a.slice(from, from + n)); const c = new THREE.Color(); for (let i = from; i < from + n; i += 3) { fade(c.setRGB(a[i], a[i + 1], a[i + 2])); a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } } else if (!on && kept.has(id)) { a.set(kept.get(id), from); kept.delete(id); } else continue;
      attr.addUpdateRange(from, n); attr.needsUpdate = true;
    }
  }

  /** מצב חדש: מי קפוא, ולאן הספינה צריכה להגיע */
  refresh() {
    const { map } = this, pr = map.app.progression, film = map.filmMode, list = film ? [] : pr.frozenIslands(), ids = list.map((f) => f.id);
    for (const id of this.ids) if (!ids.includes(id)) this.tint(id, false); for (const id of ids) this.tint(id, true); this.ids = ids;
    const lead = list.find((f) => f.slot === 1) || list[0], to = lead ? map.positions[lead.id] : HOME; this.over = lead?.id || null;
    this.ship.visible = this.shade.visible = !film && !map.flight && (!!ids.length || pr.deckOpen()); if (!this.ship.visible) { this.pos.copy(to); return; }
    gsap.killTweensOf(this.pos); if (this.pos.distanceTo(to) > 0.1) { if (this.seen && !map.flight) gsap.to(this.pos, { x: to.x, z: to.z, duration: 2.6, ease: 'power2.inOut' }); else this.pos.copy(to); } this.seen = true;
  }

  update(dt, tt) {
    const { map } = this, show = !map.flight && !map.filmMode, M = this.m4 ||= new THREE.Matrix4(), Q = this.q ||= new THREE.Quaternion(), S = this.s ||= new V3(), P = this.p ||= new V3(); let n = 0;
    if (show) for (const id of this.ids) { if (id === this.over) continue; const p = map.positions[id], k = 0.3; M.compose(P.set(p.x, 1.85 + Math.sin(tt * 1.4 + id) * 0.07, p.z), Q.setFromAxisAngle(UP, tt * 0.7 + id), S.setScalar(k)); for (const m of this.marks) m.setMatrixAt(n, M); n++; }
    for (const m of this.marks) { m.count = n; if (n) m.instanceMatrix.needsUpdate = true; }
    if (!show) { this.ship.visible = this.shade.visible = false; return; }
    if (this.ship.visible) {
      this.ship.position.set(this.pos.x + 0.1, 2.35 + Math.sin(tt * 1.1) * 0.1, this.pos.z - 0.1); this.ship.rotation.set(0, 1.05 + Math.sin(tt * 0.35) * 0.14, Math.sin(tt * 0.8) * 0.045);
      this.shade.position.set(this.pos.x + 0.05, 0.42, this.pos.z + 0.35); this.shade.rotation.y = this.ship.rotation.y;
    }
    // אבק זמן: כמעט לא זז
    this.acc += dt; while (this.ids.length && this.acc > 0.16) { this.acc -= 0.16; const id = this.ids[(this.turn = ((this.turn || 0) + 1) % this.ids.length)], p = map.positions[id]; map.fx.add.emit({ count: 1, pos: [p.x, 0.75, p.z], ring: [0.3, 1.25], vel: [0, 0.03, 0], velSpread: [0.02, 0.05, 0.02], color: [0xffd873, 0xfff1c0, 0xbfeaff], size: [0.05, 0.1], life: [2.2, 3.4] }); }
  }

  /** נגיעה בספינה */
  hit(ray) { if (!this.ship.visible) return null; B.min.set(-1.15, -0.5, -1.15).add(this.ship.position); B.max.set(1.15, 1.5, 1.15).add(this.ship.position); return ray.intersectBox(B, T) ? DECK_ID : null; }

  /** לסרט: איים לדוגמה */
  demo(ids) { for (const id of ids) { this.tint(id, true); this.map.freezeLand(id); } this.ids = [...new Set([...this.ids, ...ids])]; }
}
const UP = new V3(0, 1, 0), B = new THREE.Box3(), T = new V3();
