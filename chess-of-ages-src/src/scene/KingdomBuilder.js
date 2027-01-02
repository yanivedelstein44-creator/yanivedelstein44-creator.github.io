/**
 * בונה הממלכה: מציג את מבני העידן
 * ומנקה אותם (כולל החומרים) כשעוברים אי.
 */
import * as THREE from 'three';
import { RigBatch } from './RigBatch.js';
import { seamDecor } from './SeamDecor.js';
import gsap from 'gsap';
import { ERAS, getEra } from '../config/Eras.js';
import { eraMaterials } from './Materials.js';
import era01 from './eras/era01_stone.js';
import era02 from './eras/era02_classical.js';
import era03 from './eras/era03_medieval.js';
import era04 from './eras/era04_industrial.js';
import era05 from './eras/era05_cyber.js';
import era06 from './eras/era06_samurai.js';
import era07 from './eras/era07_egypt.js';
import era08 from './eras/era08_viking.js';
import era09 from './eras/era09_atlantis.js';
import era10 from './eras/era10_celestial.js';

const MODULES = [era01, era02, era03, era04, era05, era06, era07, era08, era09, era10];
const ray = new THREE.Ray();
const hit = new THREE.Vector3();
const OCC_TARGETS = [[0, 0.6, 0], [-4.4, 0.6, 4.4], [4.4, 0.6, 4.4], [-4.4, 0.6, -4.4], [4.4, 0.6, -4.4]].map((a) => new THREE.Vector3(...a));

function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry && !o.geometry.userData?.cached && !o.geometry.parameters?.__shared) o.geometry.dispose?.();
    // חומרים שנבנו לאי הזה: בלי שחרור, כל ביקור באי משאיר אחריו תוכנות ציור
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && !m.userData.shared) m.dispose?.();
  });
}

/** טביעות הרגל של המבנים, לצל המגע שנצבע בקרקע */
export function footprints(root) {
  root.updateMatrixWorld(true);
  const out = [], b = new THREE.Box3();
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.material.transparent || o.material.blending === THREE.AdditiveBlending) return;
    b.setFromObject(o);
    const w = (b.max.x - b.min.x) / 2, d = (b.max.z - b.min.z) / 2;
    if (b.min.y > 0.5 || b.max.y < 0.12 || Math.max(w, d) < 0.25 || Math.max(w, d) > 9) return;
    out.push({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, w: w * 0.86, d: d * 0.86, k: Math.min(0.42, 0.16 + b.max.y * 0.1) });
  });
  return out.sort((p, q) => q.w * q.d - p.w * p.d).slice(0, 40);
}

export class KingdomBuilder {
  constructor(sceneMgr, fx, board) {
    this.sm = sceneMgr;
    this.fx = fx;
    this.board = board;
    this.root = new THREE.Group();
    sceneMgr.world.add(this.root);
    this.eraId = 0;
    this.floor = null;
    this.sets = [];
    sceneMgr.onUpdate((dt, t) => this.update(dt, t));
  }

  ctx(eraId) {
    return { sm: this.sm, fx: this.fx, mats: eraMaterials(getEra(eraId).key), eraId };
  }

  owner(idx) { return `era${this.eraId}-${idx}`; }

  /** קישוטי שולי הרחבה (סלעים, חלוקים, דשא). הרחבה עצמה צבועה בקרקע האי (Ground.js) */
  makeFloor(eraId) {
    const decor = seamDecor(eraId);
    if (!decor) return null;
    const f = new THREE.Group();
    f.add(decor);
    return f;
  }

  buildSet(eraId, idx) {
    const set = MODULES[eraId - 1].stages[idx](this.ctx(eraId));
    set.idx = idx;
    return set;
  }

  claimLights(set) {
    set.lights.forEach((cfg) => this.sm.claimLight(this.owner(set.idx), cfg));
  }

  // ---------- תצוגה מיידית ----------
  show(eraId, built, { instantPalette = true, palette = null, floor = true, life = true } = {}) {
    this.clear();
    this.eraId = eraId;
    const era = getEra(eraId);
    this.floor = floor ? this.makeFloor(eraId) : null;
    if (this.floor) this.root.add(this.floor);
    for (let i = 0; i < built; i++) {
      const set = this.buildSet(eraId, i);
      this.root.add(set.group);
      set.batch = new RigBatch(set.group); // עשרות חלקים → ציור אחד לכל חומר; ההנפשות וההסתרה ממשיכות לעבוד על החלקים עצמם
      this.claimLights(set);
      this.sets.push(set);
    }
    this.sm.applyPalette(palette || era.palette, instantPalette ? 0 : 1.2);
    this.footprints = this.sets.flatMap((st) => footprints(st.group));
    this.glows = this.sets.flatMap((st) => st.lights.map((l) => ({ x: l.pos[0], z: l.pos[2], r: Math.min(7, l.distance * 0.27), color: l.color, k: Math.min(0.9, l.intensity / 34) })));
    this.sets.forEach((s) => s.onShow?.());
    this.board.setEra(era.key, { instant: true });
    if (life) this.onEraReady?.(eraId, built); else this.onEraHidden?.();
  }

  clear() {
    this.sets.forEach((s) => { s.onHide?.(); this.sm.releaseLights(this.owner(s.idx)); this.root.remove(s.group); disposeTree(s.group); });
    this.sets = [];
    if (this.floor) { this.root.remove(this.floor); disposeTree(this.floor); this.floor = null; }
  }

  /** שקיפות למבנים שמסתירים את הלוח מהמצלמה (למשל במבט מצד השחור) */
  updateOcclusion(dt) {
    this.occT = (this.occT || 0) + dt;
    if (this.occT < 0.15) return;
    this.occT = 0;
    const cam = this.sm.camera.position;
    for (const set of this.sets) {
      for (const p of set.parts) {
        const o = p.obj;
        if (o.userData.rising || !o.visible || o.userData.noOcc) continue;
        if (!p.occBox || o.userData.dynamic) { p.occBox = new THREE.Box3().setFromObject(o); }
        let occ = false;
        const inside = p.occBox.containsPoint(cam);
        if (inside) occ = true;
        else {
          for (const tg of OCC_TARGETS) {
            const len = cam.distanceTo(tg);
            ray.origin.copy(cam); ray.direction.copy(tg).sub(cam).normalize();
            if (ray.intersectBox(p.occBox, hit) && hit.distanceTo(cam) < len - 0.5) { occ = true; break; }
          }
        }
        if (occ !== !!p.faded) { p.faded = occ; this.fade(o, occ); }
      }
    }
  }

  fade(obj, on) {
    obj.traverse((m) => {
      if (!m.isMesh && !m.isSprite && !m.isLine) return;
      if (on) {
        if (!m.userData.occOrig) {
          m.userData.occOrig = m.material;
          const c = m.material.clone();
          c.transparent = true; c.depthWrite = false;
          m.userData.occBaseOpacity = m.material.opacity ?? 1;
          m.material = c;
        }
        gsap.to(m.material, { opacity: Math.min(0.18, m.userData.occBaseOpacity), duration: 0.35, overwrite: true });
      } else if (m.userData.occOrig) {
        gsap.to(m.material, { opacity: m.userData.occBaseOpacity, duration: 0.35, overwrite: true, onComplete: () => {
          if (!m.userData.occOrig) return;
          const tmp = m.material; m.material = m.userData.occOrig; m.userData.occOrig = null; tmp.dispose?.();
        } });
      }
    });
  }

  update(dt0) {
    this.updateOcclusion(dt0);
    const dt = this.sm.wdt, t = this.sm.worldT;
    if (this.floor?.userData?.update) this.floor.userData.update(dt, t);
    this.floor?.children?.forEach((c) => c.userData.update?.(dt, t));
    for (const s of this.sets) s.update(dt, t, this);
  }
}

export { ERAS };
