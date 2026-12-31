/**
 * שפת האי, מבפנים: אותו אי כמו במפה. אותו קו חוף, אותם צוקים וחופים באותן זוויות, אותו רכס מאחור, אותו סוג סלע וצמחייה
 * (הכול מ-MapIsland.js), רק בגודל אמיתי. המרכז, שבו הלוח והמבנים, נשאר המשטח השטוח של Ground.js.
 */
import * as THREE from 'three';
import { isleShape, isleStretch, landscape, landPatch, stoneOf, plantMeshes, hash } from './MapIsland.js';
import { matte, layer, LAYER } from './Surfaces.js';
import { SEA_Y, beachColor } from './Sea.js';
import { GROUND, eraOf } from '../config/IslandEras.js';

const TAU = Math.PI * 2, IN = 24.4, UNIT = 0.1;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cache = new Map();

/** קו החוף של האי בגודל אמיתי: radius(θ) בעולם, והנקודה המתאימה באי של המפה */
export function islePlan(id) {
  if (cache.has(id)) return cache.get(id);
  const shape = isleShape(id), [sx, sz] = isleStretch(id), ct = Math.cos(shape.turn), st = Math.sin(shape.turn);
  /** כיוון בעולם → כיוון באי של המפה (לפני סיבוב ומתיחה), והיחס בין הרדיוסים */
  const toMap = (th) => { const x = Math.cos(th), z = Math.sin(th), lx = (x * ct - z * st) / sx, lz = (x * st + z * ct) / sz; return { a: Math.atan2(lz, lx), len: Math.hypot(lx, lz) }; };
  const N = 360, raw = Array.from({ length: N }, (_, i) => { const m = toMap((i / N) * TAU); return shape.coast(m.a) / m.len; }), min = Math.min(...raw);
  const table = raw.map((r, i) => 27.2 + (r / min - 1) * 17 + 4.5 * sm(0.2, 0.9, -Math.sin((i / N) * TAU))); // מאחור יותר מקום, לרכס
  const radius = (th) => { const t = ((th / TAU) % 1 + 1) % 1 * N, i = Math.floor(t), f = t - i; return table[i % N] * (1 - f) + table[(i + 1) % N] * f; };
  const plan = { id, shape, land: landscape(shape), toMap, radius, max: Math.max(...table), min: Math.min(...table) };
  plan.points = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TAU, r = radius(a); return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r); });
  cache.set(id, plan);
  return plan;
}

/** גובה ומשקלים בנקודה על השפה: θ, ו-s מ-0 (המשטח השטוח) עד 1 (קצה היבשה) */
function sample(plan, th, s) {
  const { shape, land, toMap } = plan, m = toMap(th), f = 0.5 + 0.5 * s, R = shape.coast(m.a) * 0.9 * f;
  const p = land.at(Math.cos(m.a) * R, Math.sin(m.a) * R), c = land.cliffAt(m.a);
  const y = p.lift * 8.5 + c * 1.0 * sm(0.25, 1, s) - (1 - c) * 0.36 * sm(0.3, 1, s) + (p.n - 0.5) * 0.9 * sm(0, 0.3, s) * (c * 0.8 + 0.2);
  return { ...p, c, y };
}

export class IsleRim {
  constructor(parent) {
    this.group = new THREE.Group(); parent.add(this.group);
    this.material = matte({ vertexColors: true }, { key: 'isle-rim', patch: (sh) => {
      landPatch(UNIT, SEA_Y * UNIT, true)(sh);
      // השפה הפנימית נגמרת בקו לא סדיר, ולא בעיגול
      sh.fragmentShader = sh.fragmentShader.replace('int so =', 'if (length(vLand.xz) < 24.7 + (g1 - 0.5) * 2.4 + (g2 - 0.5) * 0.8) discard;\n  int so =');
    } });
  }

  clear() { for (const o of [...this.group.children]) { this.group.remove(o); o.geometry.dispose(); o.dispose?.(); } }

  /** בונה את השפה של אי. ground — צבע הקרקע של האי */
  show(id, ground) {
    this.clear();
    if (!id) return;
    const plan = islePlan(id), { shape, radius } = plan, seed = shape.seed, SEG = 168;
    const climate = eraOf(id).climate, main = new THREE.Color(ground ?? GROUND[climate] ?? 0x6aa04a), sand = new THREE.Color(beachColor(climate));
    main.multiplyScalar(0.8); // כמו המרקם של המשטח הפנימי (Ground.js), כדי שלא יראו את התפר
    const RINGS = [0, 0.1, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.91, 1];
    const pos = [], col = [], land = [], beach = [], idx = [];
    const put = (x, y, z, k, rock, sandW, tint = [1, 1, 1]) => { pos.push(x, y, z); col.push(main.r * k * tint[0], main.g * k * tint[1], main.b * k * tint[2]); land.push(rock, sandW); beach.push(sand.r * k, sand.g * k, sand.b * k, k); };
    const near = Array.from({ length: SEG }, (_, i) => radius((i / SEG) * TAU));
    for (const s of RINGS) for (let i = 0; i < SEG; i++) {
      const th = ((i + (s > 0 && s < 1 ? (hash(i, s * 13, seed) - 0.5) * 0.5 : 0)) / SEG) * TAU, R = IN + (radius(th) - IN) * s, p = sample(plan, th, s);
      const k = (0.86 + 0.3 * p.n) * (1 - 0.2 * p.wood) * (1 + p.lift * 0.3);
      put(Math.cos(th) * R, s === 0 ? 0.02 : p.y + 0.02, Math.sin(th) * R, s === 0 ? 1 : k, s < 0.1 ? 0 : p.rock, p.sand, [1 - 0.1 * p.wood, 1, 1 - 0.14 * p.wood]);
    }
    // מהקצה אל תוך המים: חוף שמשתפל, או פני צוק מקופלים
    const beachOut = [[0.7, SEA_Y + 0.02, 1], [1.7, SEA_Y - 0.3, 0.9], [3.6, SEA_Y - 1.2, 0.7]], cliffOut = [[0.25, 0.35, 0.95], [0.6, SEA_Y - 0.2, 0.6], [1.1, SEA_Y - 1.6, 0.45]];
    for (let r = 0; r < 3; r++) for (let i = 0; i < SEG; i++) {
      const th = (i / SEG) * TAU, c = sample(plan, th, 1).c, B = beachOut[r], C = cliffOut[r], fold = ((hash(i, 1, seed) - 0.5) * 1.3 + (hash(i >> 1, 2, seed) - 0.5) * 0.9 + (hash(i, r + 4, seed) - 0.5) * 0.5) * c;
      const R = near[i] + B[0] + (C[0] - B[0]) * c + fold;
      put(Math.cos(th) * R, B[1] + (C[1] - B[1]) * c + (hash(i, r + 9, seed) - 0.5) * 0.4 * c * (r < 2 ? 1 : 0), Math.sin(th) * R, B[2] + (C[2] - B[2]) * c, sm(0.25, 0.6, c), 1);
    }
    const NR = RINGS.length + 3;
    for (let r = 0; r < NR - 1; r++) for (let i = 0; i < SEG; i++) { const a = r * SEG + i, b = r * SEG + ((i + 1) % SEG); idx.push(a, b, a + SEG, b, b + SEG, a + SEG); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('land', new THREE.Float32BufferAttribute(land, 2)); g.setAttribute('beach', new THREE.Float32BufferAttribute(beach, 4));
    g.setIndex(idx); g.computeVertexNormals(); stoneOf(g, shape);
    const m = layer(new THREE.Mesh(g, this.material), LAYER.GROUND); m.receiveShadow = true;
    this.group.add(m);
    this.plant(plan, main);
  }

  plant(plan, main) {
    const { shape } = plan, { kind, seed } = shape, items = [], want = Math.round(34 * kind.trees), stones = 12; let trees = 0, rocks = 0;
    for (let k = 0; k < 420 && (trees < want || rocks < stones); k++) {
      const th = hash(k, 21, seed) * TAU, s = 0.12 + 0.86 * hash(k, 22, seed), front = Math.sin(th);
      if (front > 0.985) continue; // השביל אל החוף
      const p = sample(plan, th, s), R = IN + (plan.radius(th) - IN) * s, size = 0.75 + 0.6 * hash(k, 23, seed), at = [Math.cos(th) * R, p.y - 0.06, Math.sin(th) * R], yaw = hash(k, 24, seed) * TAU;
      if (rocks < stones && (p.rock > 0.35 || p.sand > 0.5)) { items.push({ type: 'rock', at, size: size * 1.7, yaw, id: k }); rocks++; continue; }
      if (trees >= want || p.rock > 0.5 || p.sand > (kind.tree === 'palm' ? 1 : 0.3)) continue;
      if (front > 0.5 && s < 0.35) continue; // לא להסתיר את הלוח
      items.push({ type: kind.tree, at, size: size * 2.1, yaw, id: k }); trees++;
    }
    const cold = ['svalbard', 'iceberg'].includes(Object.keys(kind)[0]);
    for (const im of plantMeshes(items, kind, main, seed, cold)) { im.castShadow = false; this.group.add(im); }
  }
}
