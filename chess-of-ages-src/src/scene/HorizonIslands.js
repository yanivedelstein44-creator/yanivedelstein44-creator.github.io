/**
 * איים באופק: כשמטיילים עם האצבע והמצלמה יורדת, רואים מסביב איים על הים — השכנים של האי הנוכחי
 * בעולם, כל אחד עם האדמה והמונומנט של העידן שלו. הכול מאוחד ל-3 רשתות בלבד (קל לטלפון).
 * ערפל "מקוצר" (fogScale) — האיים רחוקים אבל לא נבלעים לגמרי בערפל, כמו אובך של אופק.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { monumentGeometry, MONUMENT_GLOW } from './Monuments.js';
import { matte } from './Surfaces.js';
import { eraOf, GROUND } from '../config/IslandEras.js';
import { SEA_Y, beachColor } from './Sea.js';
import { isleShape, isleStretch, islandGeometry, stoneOf, paintLand, plantIslands, landPatch } from './MapIsland.js';

const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);

function fogScaled(mat, k) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', `#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z * ${k.toFixed(3)};\n#endif`);
  };
  mat.customProgramCacheKey = () => `horizon-fog-${k}-${mat.type}`;
  return mat;
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export class HorizonIslands {
  constructor(sm) {
    this.sm = sm;
    this.group = new THREE.Group();
    this.group.name = 'horizon-islands';
    sm.world.add(this.group);
    this.matTerrain = fogScaled(matte({ vertexColors: true, flatShading: true }), 0.6);
    this.matSolid = this.matTerrain;
    this.matLand = fogScaled(matte({ vertexColors: true }, { key: 'horizon-land', patch: landPatch(0.17, SEA_Y * 0.17, true) }), 0.6);
    this.matGlow = fogScaled(MONUMENT_GLOW.clone(), 0.6);
    this.meshes = [];
    this.key = '';
  }

  /** האיים השכנים של centerId (בלי האי עצמו), מסודרים סביב — יותר מהם מול מבט המשחק */
  setAround(centerId, { count = 12 } = {}) {
    const key = `${centerId}:${count}`;
    if (key === this.key) return;
    this.key = key;
    const ids = [];
    // איי הבסיס (2–99) שכנים זה לזה; איי הפרימיום (100–129) — ארכיפלג משלהם
    const lo = centerId >= 100 ? 100 : 2, hi = centerId >= 100 ? 129 : 99;
    for (let d = 1; ids.length < count && d < 130; d++) {
      for (const id of [centerId + d, centerId - d]) if (id >= lo && id <= hi && id !== centerId && ids.length < count && !ids.includes(id)) ids.push(id);
    }
    this.build(ids, centerId);
  }

  build(ids, seed) {
    this.clear();
    const rand = rng(seed * 7919 + 13);
    const lands = [], plants = [];
    const solids = [], glows = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    const n = ids.length;
    ids.forEach((id, i) => {
      const era = eraOf(id);
      // זווית: מתחילים מול המצלמה (‎-z) ומתפזרים סביב
      const az = -Math.PI / 2 + ((i + 0.5) / n) * TAU + (rand() - 0.5) * (TAU / n) * 0.5;
      const dist = 105 + rand() * 55;
      // אותו אי כמו במפה: אותו קו חוף, אותם צוקים ואותה צמחייה
      const sc0 = 6.2 + rand() * 2.6, shape = { ...isleShape(id), small: true }, [sx, sz] = isleStretch(id), y = SEA_Y + 0.47 * sc0, R = sc0 * 1.25;
      const cx = Math.cos(az) * dist, cz = Math.sin(az) * dist, ground = GROUND[era.climate] ?? 0x5d8a3a, g0 = islandGeometry(shape);
      const im = new THREE.Matrix4().compose(new THREE.Vector3(cx, SEA_Y + 0.25 * sc0, cz), new THREE.Quaternion().setFromAxisAngle(UP, shape.turn), new THREE.Vector3(sc0 * sx, sc0, sc0 * sz));
      for (const geo of [g0.base, g0.top]) {
        geo.setAttribute('shade', geo.getAttribute('color').clone()); stoneOf(geo, shape);
        paintLand(geo, [0, geo.attributes.position.count], new THREE.Color(ground), new THREE.Color(beachColor(era.climate)), false);
        geo.deleteAttribute('shade'); lands.push(geo.applyMatrix4(im));
      }
      plants.push({ shape, land: g0.land, matrix: im, climate: era.climate, ground, size: sc0, clear: (v) => Math.hypot(v.x - cx, v.z - cz) < R * 0.3 });
      if (era.monument) {
        const g = monumentGeometry(era.monument);
        const sc = R * 0.28;
        m.compose(p.set(cx, y, cz), q.setFromAxisAngle(UP, Math.atan2(-cx, -cz)), s.set(sc, sc, sc));
        if (g.solid) solids.push(g.solid.clone().applyMatrix4(m));
        if (g.glow) glows.push(g.glow.clone().applyMatrix4(m));
      }
    });
    const add = (geo, mat) => {
      if (!geo) return;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      this.group.add(mesh);
      this.meshes.push(mesh);
    };
    add(lands.length ? mergeGeometries(lands, false) : null, this.matLand);
    lands.forEach((g) => g.dispose());
    for (const im of plantIslands(plants)) { this.group.add(im); this.meshes.push(im); }
    add(solids.length ? mergeGeometries(solids, false) : null, this.matSolid);
    add(glows.length ? mergeGeometries(glows, false) : null, this.matGlow);
    solids.forEach((g) => g.dispose());
    glows.forEach((g) => g.dispose());
  }

  clear() {
    this.meshes.forEach((mesh) => { this.group.remove(mesh); mesh.geometry.dispose(); });
    this.meshes = [];
  }
}
