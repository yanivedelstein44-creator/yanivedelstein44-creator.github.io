/**
 * הים שמסביב לאי — במקום אי שמרחף בשמיים, כל אי עומד על הים (רק איי השמיים מרחפים).
 * - מים עד האופק, שנמסים אל צבע השמיים. החומר עצמו (גלים, קצף, אובך) משותף לכל המים של המשחק: Water.js.
 * - סוג הים לפי האקלים: מים / קרח צף / לבה זוהרת / ים לילה עם רשפים / קרקעית חול (באיים שמתחת למים).
 * - קו החוף אמיתי: מים רדודים וקצף עוקבים אחרי חוף החול, אחרי האריחים של האי המרכזי ואחרי האיונים.
 * - חוף חול (או שלג / בזלת) סביב שפת האי, ברוחב משתנה.
 * בזמן משחק האי מכסה את כל המסך והים לא עולה כלום: יש בו חור מתחת לאי, והוא מצויר אחרי היבשה.
 */
import * as THREE from 'three';
import { matte } from './Surfaces.js';
import { ShoreMap, SHORE_REACH, SEA_ORDER, waterMaterial, waterUniforms, waterProgram, setWaterLow, flowWater, ringGrid, displayColor, tonemapped } from './Water.js';

/** גובה פני הים (פני האי ב-0) */
export const SEA_Y = -0.42;
const TAU = Math.PI * 2;
/** האי הבסיסי נבנה ברדיוס 27, ומוקטן כולו באי המרכזי */
const ISLE_R = 27;

const KIND = {
  embers: 'lava', basalt: 'lava', rune: 'lava',
  underwater: 'bed', abyssal: 'bed', cell: 'bed',
  stars: 'night', space: 'night', starDune: 'night',
  snow: 'ice', snowNight: 'ice', glassIce: 'ice', tundra: 'ice', porcelain: 'ice',
};
// deep — הים הפתוח, mid — סביב האי, shallow — מים רדודים, foam — קצף, sand — החוף.
// tint — כמה צבע השמיים נכנס לים. lit — כמה אור האקלים (שקיעה, לילה, ערפל) משפיע על המים; לבה מאירה מעצמה.
// size — כמה יחידות עולם מכסה הטקסטורה (גוש קרח או לוח לבה גדולים מגל), speed — קצב הזרימה
const LOOK = {
  water: { deep: 0x1c5a86, mid: 0x2c86ab, shallow: 0x74d3c4, foam: 0xf6fcf8, sand: 0xe6d3a3, tint: 0.34, lit: 1, size: 15, speed: 1 },
  ice: { deep: 0x2a506c, mid: 0x4a809c, shallow: 0x9fd2e0, foam: 0xfafdff, sand: 0xf0f5fa, tint: 0.2, lit: 1, size: 27, speed: 0.3 },
  lava: { deep: 0x160a08, mid: 0x24100b, shallow: 0xe8480e, foam: 0xffc45a, sand: 0x2c2522, tint: 0, lit: 0, size: 24, speed: 0.14 },
  night: { deep: 0x090d30, mid: 0x182558, shallow: 0x3f63a8, foam: 0xd4deff, sand: 0x4c4868, tint: 0.14, lit: 0.35, size: 15, speed: 0.8 },
  bed: { deep: 0x64a09c, mid: 0xc4c39c, shallow: 0xe8dcb0, foam: 0xf2fff0, sand: 0xd8c898, tint: 0.1, lit: 0.2, size: 19, speed: 0.9 },
};
// חוף בגוון של המקום, איפה שחול בהיר נראה זר
const SAND = {
  rainNight: 0x565f70, cyberLab: 0x46565a, night: 0x877f70, aurora: 0xc9d6dc, magnetic: 0x7c8796, vinyl: 0x77566a, cobweb: 0x7c7984, mushroom: 0x868f7c,
  storm: 0xb3a78c, stormCloud: 0x98a0ab, smog: 0xb3a282, marsDust: 0xd39466, clockwork: 0xc9a066, library: 0xc4a274, hive: 0xefcf7e, candy: 0xffe6f0, ink: 0xe6dfd0, geyser: 0xe0b48e, cell: 0xe4bcb6,
};
export const seaKind = (climate) => KIND[climate] || 'water';
/** צבע החוף של אי באקלים הזה (חול / שלג / בזלת…) */
export const beachColor = (climate) => SAND[climate] ?? LOOK[seaKind(climate)].sand;

/** קו המים סביב האי הבסיסי: רוחב החול משתנה, כדי שהאי לא ייראה כמו דיסקה */
const coast = (a) => 28.75 + 0.42 * Math.sin(a * 3 + 0.7) + 0.3 * Math.sin(a * 5 + 2.1) + 0.18 * Math.sin(a * 9 + 4.2);

/** אריחים צמודים באותה טבעת → קשת אחת (החוף ביניהם רציף) */
function mergeArcs(tiles) {
  const arcs = [];
  for (const s of [...tiles].sort((p, q) => p.ring - q.ring || p.a - q.a)) {
    const last = arcs[arcs.length - 1], from = s.a - s.span / 2;
    if (last && last.ring === s.ring && from - last.to < 0.01) last.to = s.a + s.span / 2;
    else arcs.push({ ring: s.ring, rIn: s.rIn, rOut: s.rOut, from, to: s.a + s.span / 2 });
  }
  return arcs;
}

/** מרחק מקטע של טבעת (שלילי = בפנים). הצד הפנימי תמיד צמוד ליבשה, ולכן לא נחשב חוף */
function arcDistance(x, z, s) {
  const mid = (s.from + s.to) / 2, r = Math.hypot(x, z);
  let off = Math.abs(Math.atan2(z, x) - mid) % TAU;
  off = Math.max(0, (off > Math.PI ? TAU - off : off) - (s.to - s.from) / 2);
  if (off === 0) return r - s.rOut;
  const px = r * Math.cos(Math.min(off, Math.PI / 2)), py = r * Math.sin(Math.min(off, Math.PI / 2));
  return Math.hypot(px - Math.min(s.rOut, Math.max(s.rIn, px)), py);
}

export class Sea {
  constructor(scene) {
    this.shore = new ShoreMap(256);
    this.u = waterUniforms({ shore: this.shore });
    this.mats = new Map(); // תוכנית ציור אחת לכל סוג ים, נבנית כשמגיעים אליו
    this.low = false;
    this.kind = 'water';
    this.sandMat = matte({ color: LOOK.water.sand });
    this.beachMat = matte({ color: LOOK.water.sand, vertexColors: true });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.material('water'));
    this.mesh.position.y = SEA_Y;
    this.mesh.renderOrder = SEA_ORDER;
    scene.add(this.mesh);
    this.setCoast(ISLE_R);
  }

  material(kind) {
    const k = waterProgram(kind);
    if (!this.mats.has(k)) this.mats.set(k, waterMaterial(this.u, { kind, low: this.low }));
    return this.mats.get(k);
  }

  /** מים של בריכה פנימית (הלגונה): אותו חומר ואותם צבעים, עם מפת חוף משלה */
  poolMaterial(shore) {
    const m = waterMaterial({ ...this.u, uShore: { value: shore.texture }, uShoreRect: { value: shore.rect } }, { low: this.low });
    this.mats.set(m, m);
    return m;
  }

  /** איכות נמוכה, לכל המים של הסצנה */
  setLow(low) {
    this.low = low;
    this.mats.forEach((m) => setWaterLow(m, low));
  }

  /** חוף שמשתפל מתחת למים סביב אי בגודל 27 (מתווסף לקבוצת האי, כך שהוא גדל ומתכווץ איתה): חול יבש למעלה, רטוב ליד המים */
  beach() {
    const rows = [[-1.55, 0.02, 1.02], [-0.8, -0.11, 0.98], [-0.34, -0.27, 0.8], [0, -0.42, 0.7], [1, -0.8, 0.6], [2.4, -1.4, 0.5]]; // [מרחק מקו המים, גובה, בהירות]
    const seg = 120, pos = [], col = [], idx = [];
    for (const [off, y, k] of rows) for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU, r = off < 0 ? Math.max(27.1, coast(a) + off * (coast(a) - 27.1) / 1.55) : coast(a) + off;
      const m = k * (1 + 0.035 * Math.sin(a * 13 + off * 4) + 0.025 * Math.sin(a * 29 - off * 3)); // כתמים עדינים לאורך החול
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r); col.push(m, m, m);
    }
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) {
      const a = j * seg + i, b = j * seg + ((i + 1) % seg);
      idx.push(a, b, a + seg, b, b + seg, a + seg);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.beachMat);
    m.receiveShadow = true;
    return m;
  }

  /**
   * קו החוף: האי הבסיסי ברדיוס base, האריחים שנצמדו אליו (באי המרכזי: { a, span, rIn, rOut, ring }) והאיונים ({ x, z, r }).
   * אופה את מפת החוף (כמה אלפיות שנייה, רק כשהחוף משתנה) ומשאיר חור במים מתחת לאי.
   */
  setCoast(base, tiles = [], islets = [], isle = null) {
    const key = JSON.stringify([base, isle?.id || 0, tiles.map((s) => [s.ring, +s.a.toFixed(3)]), islets.map((i) => [Math.round(i.x * 10), Math.round(i.z * 10)])]);
    if (key === this.coastKey) return;
    this.coastKey = key;
    const k = base / ISLE_R;
    const lift = Math.min(1, Math.max(0, (SEA_Y - SEA_Y / k) / 0.38)); // אי מוקטן נמוך יותר, וקו המים שלו רחוק יותר על החול
    const arcs = mergeArcs(tiles), edge = Math.max(isle ? isle.max + 1 : base * 1.1, ...arcs.map((s) => s.rOut));
    const reach = Math.max(edge + SHORE_REACH, ...islets.map((i) => Math.hypot(i.x, i.z) + i.r + SHORE_REACH / 2));
    if (isle) this.shore.begin(reach * 2).land(0, 0, edge + SHORE_REACH, (x, z) => { const th = Math.atan2(z, x); return Math.hypot(x, z) - isle.radius(th) - 0.65; });
    else this.shore.begin(reach * 2).land(0, 0, base * 1.1 + SHORE_REACH, (x, z) => Math.hypot(x, z) - (coast(Math.atan2(z, x)) + lift) * k);
    for (const s of arcs) this.shore.land(0, 0, s.rOut + SHORE_REACH, (x, z) => arcDistance(x, z, s));
    for (const i of islets) this.shore.land(i.x, i.z, i.r + SHORE_REACH / 2, (x, z) => (Math.hypot(x - i.x, z - i.z) - i.r) * 2); // איון: רצועה רדודה צרה פי שניים
    this.shore.end(edge + 4);
    if (base !== this.hole) {
      this.hole = base;
      this.mesh.geometry.dispose();
      this.mesh.geometry = ringGrid(base * 0.93, 700, 72, 3.5, 1.16, 190);
    }
  }

  /** סוג הים וצבעיו לפי האקלים והפלטה של האי (נצבע מחדש עם מעבר הפלטה). exposure — החשיפה של הרנדרר עם הפלטה הזאת */
  target(climate, p, exposure) {
    const kind = seaKind(climate), L = LOOK[kind], C = (h) => new THREE.Color(h);
    // האור שנופל על המים: שמיים + שמש, ביחס ליום בהיר
    const sky = C(p.hemiSky ?? 0xdfefff).multiplyScalar((p.hemiIntensity ?? 1) * 0.5), sun = C(p.key ?? 0xfff4e0).multiplyScalar((p.keyIntensity ?? 2.6) * 0.21);
    const light = sky.add(sun), white = C(0xffffff);
    light.lerp(white.clone().multiplyScalar(0.12 + 0.88 * (light.r + light.g + light.b) / 3), 0.65);
    light.setRGB(Math.min(1.12, light.r), Math.min(1.12, light.g), Math.min(1.12, light.b)).lerp(white, 1 - L.lit);
    const show = (c, k = light) => displayColor(c.multiply(k));
    const horizon = C(p.skyHorizon ?? 0xd2eaff), glow = C(p.sunGlow ?? 0xfff2c8);
    const bed = kind === 'bed', base = C((bed && SAND[climate]) || L.mid); // הקרקעית היא החול של המקום
    const deep = show(C(L.deep).lerp(C(p.skyMid ?? L.deep), L.tint)), mid = show(base.clone().lerp(C(p.skyMid ?? L.mid), L.tint * 0.8));
    const shallow = show(C(L.shallow).lerp(bed ? base : horizon, bed ? 0.5 : L.tint * 0.35)), foam = show(C(L.foam), light.clone().lerp(white, 0.25));
    // צבע השמיים בדיוק על קו האופק: הבסיס, ההילה הרחבה של השמש וזוהר הדיסקה (אותם מקדמים כמו בשיידר השמיים, SceneManager).
    // השמיים עוברים עקומת גוונים, ולכן שני הזוהרים מחושבים כך שיהיו מדויקים מתחת לשמש עצמה
    const sunDir = new THREE.Vector3(...(p.sunDir || [0.4, 0.55, -0.7])).normalize(), low = Math.hypot(sunDir.x, sunDir.z), halo = low ** 9, disc = low ** 90;
    const at = (k) => tonemapped(horizon.clone().add(glow.clone().multiplyScalar(k)), exposure);
    const haze = at(0), underHalo = at(0.32 * halo), underDisc = at(0.32 * halo + 1.4 * disc);
    const mirror = kind === 'lava' ? deep.clone() : tonemapped(horizon.clone().lerp(C(p.skyMid ?? 0x6aa8ec), 0.7), exposure);
    return {
      kind, deep, mid, shallow, foam, sky: mirror, haze,
      hazeSun: underHalo.clone().sub(haze).multiplyScalar(1 / Math.max(halo, 1e-3)),
      hazeDisc: underDisc.sub(underHalo).multiplyScalar(1 / Math.max(disc, 1e-3)),
      // קו גל = טיפה מהשמיים על המים, ולא לבן: כך לא נראה "שלג" על הים
      crest: bed ? foam.clone().multiplyScalar(0.13) : mirror.clone().lerp(foam, 0.3).sub(mid).multiplyScalar(0.5),
      glint: show(glow, light.clone().multiplyScalar(0.9)),
      sand: C(beachColor(climate)), sunDir,
    };
  }

  /** מתחילים מעבר: מחזיר פונקציה (t: 0..1) שצובעת בין המצב הנוכחי למטרה */
  blend(to) {
    const u = this.u, colors = { uDeep: 'deep', uMid: 'mid', uSky: 'sky', uHaze: 'haze', uHazeSun: 'hazeSun', uHazeDisc: 'hazeDisc', uShallow: 'shallow', uFoam: 'foam', uCrest: 'crest', uGlint: 'glint' };
    const from = { sand: this.sandMat.color.clone(), sunDir: u.uSunDir.value.clone() };
    // סוג הים מתחלף מיד (לבה ↔ מים לא מתערבבים יפה)
    const swap = to.kind !== this.kind;
    if (swap) { this.kind = to.kind; this.mesh.material = this.material(to.kind); u.uLayerA.value.x = 1 / LOOK[to.kind].size; u.uLayerB.value.w = to.kind === 'night' ? 0.9 : 0; from.sand = to.sand; }
    for (const [name, key] of Object.entries(colors)) from[key] = swap ? to[key] : u[name].value.clone();
    return (t) => {
      for (const [name, key] of Object.entries(colors)) u[name].value.lerpColors(from[key], to[key], t);
      u.uSunDir.value.lerpVectors(from.sunDir, to.sunDir, t).normalize();
      this.sandMat.color.lerpColors(from.sand, to.sand, t);
      this.beachMat.color.copy(this.sandMat.color);
    };
  }

  update(time) { flowWater(this.u, time, LOOK[this.kind].speed); }
}
