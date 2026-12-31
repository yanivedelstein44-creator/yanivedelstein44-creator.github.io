/**
 * דמות, חיה או סט מבנים בקריאות ציור בודדות, במקום עשרות: כל הרשתות הקשיחות של הדמות נאפות לרשת אחת עם עצמות,
 * וכל רשת מקורית היא העצם של עצמה. השלד, האנימציות, החריצים והפריטים מהחנות לא משתנים בכלל —
 * הם ממשיכים להזיז את אותם אובייקטים, ורק הציור עובר לכאן.
 *  - צבע, חספוס, מתכת וזוהר של כל חלק נשמרים בקודקודים, יחד עם צל רך צבוע (כהה למטה, חם למעלה).
 *  - חומר עם טקסטורה, שקיפות או ציפוי מיוחד נשאר החומר המקורי, וחלקים שחולקים אותו מתאחדים.
 *  - החלפת פריט, הסתרה או צבע חדש מתגלים לבד, והרשת נאפית מחדש.
 * הרשתות המקוריות עוברות לשכבה 1: המצלמה לא מציירת אותן, והבחירה בנגיעה כן רואה (כמו PieceBatcher).
 */
import * as THREE from 'three';
import { HIDDEN_LAYER } from './PieceBatcher.js';

const V = new THREE.Vector3(), N3 = new THREE.Matrix3(), INV = new THREE.Matrix4(), REL = new THREE.Matrix4(), C = new THREE.Color();
let paint = null;
function paintedMaterial() {
  if (paint) return paint;
  paint = new THREE.MeshStandardMaterial({ vertexColors: true });
  paint.userData.shared = true;
  paint.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSurf; attribute vec3 aGlow; varying vec2 vSurf; varying vec3 vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf; vGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSurf; varying vec3 vGlow;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
      // אור שמיים עדין רק על קצוות שפונים למעלה: מפריד את הדמות מהרצפה בלי קו לבן מסביב
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance = vGlow;
        float rigRim = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
        totalEmissiveRadiance += diffuseColor.rgb * (rigRim * rigRim * rigRim * clamp(dot(normal, viewMatrix[1].xyz), 0.0, 1.0) * 0.5);`);
  };
  paint.customProgramCacheKey = () => 'rig-paint';
  return paint;
}

const plain = (m) => !m.userData.liveColor && !m.map && !m.vertexColors && !m.transparent && !m.alphaMap && !m.emissiveMap && !m.wireframe && m.blending === THREE.NormalBlending && !(m.iridescence > 0) && !(m.clearcoat > 0.3) && (m.isMeshStandardMaterial || m.isMeshBasicMaterial);
const eligible = (o) => o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.material.visible !== false && !o.userData.contact && !o.userData.live && (o.material.isMeshStandardMaterial || o.material.isMeshLambertMaterial || o.material.isMeshBasicMaterial) && !(o.material.isMeshBasicMaterial && !plain(o.material)) && o.geometry.attributes.normal && o.geometry.morphAttributes.position === undefined;

export class RigBatch {
  /** root — הדמות. רשתות שהצורה שלהן משתנה בכל פריים (דגל מתנופף) מסומנות userData.live ונשארות בחוץ */
  constructor(root) {
    this.root = root;
    this.meshes = [];
    this.sig = '';
    this.seen = new Map();
    this.tick = (Math.random() * 6) | 0;
    this.holder = new THREE.Object3D();
    this.holder.userData.rigBatch = this;
    const self = this, base = this.holder.updateMatrixWorld;
    this.holder.updateMatrixWorld = function (force) { self.check(); base.call(this, force); };
    root.add(this.holder);
    root.addEventListener('removed', () => this.dispose());
  }

  collect() {
    const out = [];
    const walk = (o) => {
      if (!o.visible || o === this.holder || (o !== this.root && o.children.some((c) => c.userData.rigBatch))) return;
      if (eligible(o)) out.push(o);
      for (const c of o.children) walk(c);
    };
    walk(this.root);
    return out;
  }

  check() {
    if (this.meshes.length && ++this.tick % 6) return;
    const list = this.collect();
    let sig = '';
    for (const o of list) {
      const m = o.material;
      // חומר שצבעו או זוהרו משתנים שוב ושוב (לבה, ניאון) הוא "חי": נשאר החומר המקורי, ולא נאפה בכל פעם מחדש
      const val = m.color.getHex() + (m.emissiveIntensity || 0);
      if (this.seen.has(m) && this.seen.get(m) !== val && (m.userData.changes = (m.userData.changes || 0) + 1) > 2) m.userData.liveColor = true;
      this.seen.set(m, val);
      sig += m.userData.liveColor ? `${o.id}.${m.id};` : `${o.id}.${m.id}.${m.color.getHex()}.${m.emissive ? (m.emissiveIntensity * 8) | 0 : 0};`;
    }
    if (sig === this.sig) return;
    this.sig = sig;
    this.build(list);
  }

  build(list) {
    this.clear();
    if (!list.length) return;
    this.root.updateWorldMatrix(true, true);
    INV.copy(this.root.matrixWorld).invert();
    const groups = new Map();
    list.forEach((o) => { const k = plain(o.material) ? 'paint' : o.material.uuid; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); });
    for (const [key, items] of groups) {
      const isPaint = key === 'paint', bones = [], pos = [], nor = [], col = [], srf = [], glo = [], uv = [], si = [];
      const vc = !isPaint && items[0].material.vertexColors;
      let cast = false, recv = false;
      for (const o of items) {
        const m = o.material, bi = bones.push(o) - 1;
        cast ||= o.castShadow; recv ||= o.receiveShadow;
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
        if (m.flatShading && isPaint) { if (g === o.geometry) g = g.clone(); g.computeVertexNormals(); }
        const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
        REL.multiplyMatrices(INV, o.matrixWorld); N3.getNormalMatrix(REL);
        const matte = 1 - (m.metalness || 0), basic = m.isMeshBasicMaterial;
        const er = m.emissive ? m.emissive.r * m.emissiveIntensity : basic ? m.color.r : 0, eg = m.emissive ? m.emissive.g * m.emissiveIntensity : basic ? m.color.g : 0, eb = m.emissive ? m.emissive.b * m.emissiveIntensity : basic ? m.color.b : 0;
        const put = (i, f) => {
          pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i) * f, n.getY(i) * f, n.getZ(i) * f); si.push(bi, 0, 0, 0);
          if (!isPaint) { uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); if (vc) { const c = g.attributes.color; col.push(c.getX(i), c.getY(i), c.getZ(i)); } return; }
          V.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(N3).normalize();
          const up = V.y * f, k = basic ? 0 : 1 + matte * (0.24 * up - 0.07), w = 0.05 * up * matte;
          C.copy(m.color);
          col.push(C.r * k * (1 + w), C.g * k, C.b * k * (1 - w)); srf.push(basic ? 1 : m.roughness, basic ? 0 : m.metalness); glo.push(er, eg, eb);
        };
        const mirror = o.matrixWorld.determinant() < 0; // שיקוף הופך את כיוון הפאות
        for (let i = 0; i < p.count; i += 3) {
          if (mirror) { put(i, 1); put(i + 2, 1); put(i + 1, 1); } else { put(i, 1); put(i + 1, 1); put(i + 2, 1); }
          if (isPaint && m.side === THREE.DoubleSide) { if (mirror) { put(i, -1); put(i + 1, -1); put(i + 2, -1); } else { put(i, -1); put(i + 2, -1); put(i + 1, -1); } }
        }
        if (g !== o.geometry) g.dispose();
        o.layers.set(HIDDEN_LAYER);
      }
      const geo = new THREE.BufferGeometry(), F = (name, a, s) => geo.setAttribute(name, new THREE.Float32BufferAttribute(a, s));
      F('position', pos, 3); F('normal', nor, 3);
      if (isPaint) { F('color', col, 3); F('aSurf', srf, 2); F('aGlow', glo, 3); } else { F('uv', uv, 2); if (vc) F('color', col, 3); }
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
      const wt = new Float32Array(si.length); for (let i = 0; i < wt.length; i += 4) wt[i] = 1;
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4));
      const mesh = new THREE.SkinnedMesh(geo, isPaint ? paintedMaterial() : items[0].material);
      mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
      mesh.frustumCulled = false; mesh.raycast = () => {};
      mesh.castShadow = cast; mesh.receiveShadow = recv; mesh.userData.keepShadow = true;
      this.holder.add(mesh);
      this.meshes.push(mesh);
    }
    this.items = list;
  }

  clear() {
    for (const m of this.meshes) { this.holder.remove(m); m.geometry.dispose(); m.skeleton.dispose(); }
    this.meshes = [];
    for (const o of this.items || []) o.layers.set(0);
    this.items = null;
  }

  /** הדמות יצאה מהסצנה: משחררים את הזיכרון. אם תחזור, הרשת תיבנה שוב */
  dispose() { this.clear(); this.sig = ''; }
}
