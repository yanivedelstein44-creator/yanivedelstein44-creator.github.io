/**
 * גוף אנושי לאווטאר (פעיל מגרסה 1.6.19): פרופורציות של אדם, גוף מפוסל ב-Lathe, ידיים עם אצבעות,
 * פנים עם אף, עפעפיים, קשתית, שפתיים ואוזניים, שיער ומגפיים.
 * אותו מבנה מפרקים ואותם חריצים כמו הגוף הקיים (hips, legs, torso, torsoBase, neck, head, headSlot, arms,
 * weaponHandSlot, bodyArmorSlot, hipArmorSlot, auraSlot) — כל האנימציות ופריטי החנות ממשיכים לעבוד.
 * בכל איבר החלקים ממוזגים לפי חומר, כדי לשמור על מעט קריאות ציור.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** הגוף האנושי פעיל לכולם; ?classic=1 בכתובת מחזיר את הגוף הישן (לבדיקה) */
export const HUMAN = { on: !(typeof location !== 'undefined' && new URLSearchParams(location.search).has('classic')) };

const std = (color, rough = 0.6, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();

function bake(geo, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
  return g.applyMatrix4(M4.compose(P.set(...pos), Q.setFromEuler(E.set(...rot)), S.set(...scale)));
}
const lathe = (pts, segs = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), segs);
const sph = (r, w = 14, h = 10, t0 = 0, tl = Math.PI) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, t0, tl);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);

/** איבר: רשימת [חומר, גאומטריה אפויה] → רשת אחת לכל חומר בתוך הקבוצה */
function limb(group, parts, cast = true) {
  const by = new Map();
  for (const [mat, g] of parts) { if (!by.has(mat)) by.set(mat, []); by.get(mat).push(g); }
  for (const [mat, list] of by) {
    const m = new THREE.Mesh(mergeGeometries(list), mat);
    m.castShadow = cast;
    group.add(m);
  }
  return group;
}

/** גו מפוסל לבגדים מהחנות: אותה צללית של הטוניקה (מותניים, חזה וכתפיים), מעט רחבה יותר, עם כתפיים שסוגרות על השרוול */
export function garmentTorso(k = 1, depth = 0.76) {
  return mergeGeometries([
    bake(lathe([[0.15, -0.06], [0.156, 0.02], [0.14, 0.12], [0.156, 0.24], [0.178, 0.33], [0.19, 0.385], [0.166, 0.44], [0.1, 0.485], [0.066, 0.505], [0, 0.505]], 26), [0, 0, 0], [k, 1, depth * k]),
    ...[-1, 1].map((s) => bake(sph(0.072, 16, 12), [s * 0.166 * k, 0.4, 0], [1.25, 0.82, 1.02])),
  ]);
}

export function buildHumanBody(av, { glowTexture }) {
  const b = new THREE.Group();
  av.body = b;
  av.group.add(b);
  av.skinMat = std(0xd9a77a, 0.62);
  av.hairMat = std(0x3a2418, 0.85);
  av.clothMat = std(0x3a3448, 0.82);
  const skin = av.skinMat, hair = av.hairMat, cloth = av.clothMat;
  const pants = std(0x2a2430, 0.9), boot = std(0x3b2617, 0.55), sole = std(0x1c130d, 0.8);
  const trim = std(0xc9a14a, 0.35, 0.8), leather = std(0x4a2e1c, 0.6);
  const eyeW = std(0xf2ede4, 0.3), iris = std(0x5b3b22, 0.3), pupil = std(0x120c0a, 0.2), lip = std(0xa8604f, 0.55);
  const glint = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });

  // ---- אגן ומכנסיים ----
  av.hips = new THREE.Group(); b.add(av.hips);
  limb(av.hips, [[pants, bake(lathe([[0, -0.09], [0.1, -0.088], [0.148, -0.055], [0.155, 0], [0.142, 0.05], [0, 0.062]]), [0, 0, 0], [1, 1, 0.74])]]);

  // ---- רגליים: ירך עם ברך, שוק עם שריר, מגף עם סוליה ----
  av.legs = [-1, 1].map((s) => {
    const thigh = new THREE.Group(); thigh.position.set(s * 0.085, -0.02, 0);
    limb(thigh, [[pants, bake(sph(0.078, 12, 8), [0, 0, 0])], [pants, bake(sph(0.054, 12, 8), [0, -0.45, 0])], [pants, bake(lathe([[0, 0.02], [0.074, 0], [0.077, -0.08], [0.066, -0.3], [0.054, -0.43], [0.05, -0.45], [0, -0.46]]))]]);
    const knee = new THREE.Group(); knee.position.y = -0.45; thigh.add(knee);
    limb(knee, [
      [pants, bake(lathe([[0, 0.02], [0.052, 0], [0.056, -0.1], [0.05, -0.2], [0.044, -0.28], [0, -0.29]]))],
      [boot, bake(lathe([[0.049, -0.24], [0.047, -0.3], [0.043, -0.4], [0.044, -0.42], [0, -0.425]]))],
      [boot, bake(sph(0.05, 14, 10), [0, -0.41, 0.055], [0.95, 0.6, 1.9])],
      [sole, bake(new THREE.BoxGeometry(0.095, 0.02, 0.2), [0, -0.44, 0.05])],
      [leather, bake(new THREE.TorusGeometry(0.049, 0.007, 6, 16), [0, -0.25, 0], [1, 1, 1], [Math.PI / 2, 0, 0])],
    ]);
    av.hips.add(thigh);
    return { thigh, knee };
  });

  // ---- גו: טוניקה מפוסלת (מותניים צרים, חזה וכתפיים), חגורה עם אבזם, צווארון ----
  av.torso = new THREE.Group(); av.torso.position.y = 0.05; av.hips.add(av.torso);
  const tb = new THREE.Group();
  limb(tb, [
    [cloth, bake(lathe([[0.135, -0.04], [0.142, 0.03], [0.126, 0.12], [0.142, 0.24], [0.168, 0.33], [0.182, 0.39], [0.152, 0.445], [0.08, 0.48], [0.052, 0.5], [0, 0.5]], 24), [0, 0, 0], [1, 1, 0.7])],
    [cloth, bake(sph(0.046), [-0.17, 0.41, 0], [1, 0.8, 0.85])],
    [cloth, bake(sph(0.046), [0.17, 0.41, 0], [1, 0.8, 0.85])],
    [trim, bake(new THREE.TorusGeometry(0.056, 0.011, 6, 18), [0, 0.475, 0], [1, 1, 0.82], [Math.PI / 2, 0, 0])],
    [trim, bake(new THREE.BoxGeometry(0.006, 0.2, 0.006), [0, 0.33, 0.118])],
    [leather, bake(new THREE.TorusGeometry(0.133, 0.019, 6, 28), [0, 0.1, 0], [1, 1, 0.73], [Math.PI / 2, 0, 0])],
    [trim, bake(new THREE.BoxGeometry(0.04, 0.034, 0.012), [0, 0.1, 0.1])],
  ]);
  av.torsoBase = tb;
  av.torso.add(tb);

  // ---- צוואר ----
  av.neck = new THREE.Group(); av.neck.position.y = 0.5; av.torso.add(av.neck);
  limb(av.neck, [[skin, bake(lathe([[0.05, -0.04], [0.045, 0.02], [0.047, 0.08]], 14))]], false);

  // ---- ראש: גולגולת ולסת, אוזניים, אף, עיניים עם עפעפיים, גבות, שפתיים, שיער ----
  av.head = new THREE.Group(); av.head.position.y = 0.16; av.head.scale.setScalar(0.9); av.neck.add(av.head);
  const H = [];
  H.push([skin, bake(lathe([[0, -0.165], [0.04, -0.162], [0.072, -0.145], [0.098, -0.105], [0.116, -0.05], [0.128, 0], [0.136, 0.05], [0.133, 0.1], [0.112, 0.143], [0.075, 0.168], [0, 0.178]], 28), [0, 0, 0], [0.9, 1, 1.0])]);
  for (const s of [-1, 1]) {
    H.push([skin, bake(sph(0.034), [s * 0.116, -0.005, -0.01], [0.38, 1, 0.72])]); // אוזניים
    H.push([eyeW, bake(sph(0.027), [s * 0.046, 0.03, 0.116], [1.25, 0.9, 0.55])]);
    H.push([iris, bake(sph(0.017), [s * 0.046, 0.029, 0.127], [1, 1, 0.45])]);
    H.push([pupil, bake(sph(0.0085, 8, 6), [s * 0.046, 0.029, 0.133], [1, 1, 0.45])]);
    H.push([glint, bake(sph(0.0038, 6, 4), [s * 0.046 + 0.006, 0.035, 0.136])]);
    // עפעף עליון: חצי כדור בצבע עור שמכסה את הקצה העליון של העין
    H.push([skin, bake(sph(0.029, 14, 8, 0, Math.PI / 2), [s * 0.046, 0.043, 0.114], [1.25, 0.3, 0.62], [0.1, 0, 0])]);
    H.push([hair, bake(cap(0.0055, 0.042), [s * 0.047, 0.074, 0.127], [1.2, 1, 0.8], [0, 0, Math.PI / 2 + s * 0.14])]); // גבה
    H.push([skin, bake(sph(0.011, 8, 6), [s * 0.016, -0.03, 0.134])]); // כנפי האף
    H.push([hair, bake(sph(0.02, 10, 8), [s * 0.112, 0.03, 0.05], [0.35, 1.25, 0.85])]); // פאות
  }
  H.push([skin, bake(cap(0.012, 0.05), [0, 0.004, 0.134], [1, 1, 1], [-0.3, 0, 0])]); // גשר האף
  H.push([skin, bake(sph(0.018), [0, -0.026, 0.141], [1, 0.9, 1])]); // קצה האף
  H.push([lip, bake(cap(0.0062, 0.03), [0, -0.064, 0.118], [1, 1, 0.6], [0, 0, Math.PI / 2])]);
  // שפה תחתונה בקשת קלה — חיוך עדין
  H.push([lip, bake(new THREE.TorusGeometry(0.016, 0.0068, 6, 14, Math.PI * 0.8), [0, -0.061, 0.112], [1, 0.75, 0.6], [0, 0, Math.PI * 1.1])]);
  // שיער: כיפה מעל קו השיער מכל הצדדים (lathe של צורת הגולגולת, מורחבת), ונפח מאחור עד העורף
  // מוטה קצת לאחור: קו השיער גבוה במצח ונמוך מאחור
  H.push([hair, bake(new THREE.LatheGeometry([[0.153, 0.072], [0.157, 0.1], [0.135, 0.148], [0.094, 0.178], [0.042, 0.193], [0, 0.197]].map(([x, y]) => new THREE.Vector2(x, y)), 26), [0, 0, -0.004], [0.93, 1, 1.04], [-0.26, 0, 0])]);
  H.push([hair, bake(new THREE.LatheGeometry([[0.1, -0.11], [0.127, -0.06], [0.14, 0], [0.149, 0.05], [0.15, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 16, Math.PI / 2 + 0.25, Math.PI - 0.5), [0, 0, 0], [0.92, 1, 1.02])]);
  limb(av.head, H);
  // תסרוקות נוספות (לפי הבוט): 1 = שיער ארוך עד הכתפיים, 2 = קוקו מאחור
  const longHair = new THREE.Mesh(mergeGeometries([
    bake(new THREE.LatheGeometry([[0.09, -0.2], [0.13, -0.12], [0.148, -0.03], [0.152, 0.06]].map(([x, y]) => new THREE.Vector2(x, y)), 18, Math.PI / 2 + 0.05, Math.PI - 0.1), [0, 0, 0], [0.95, 1, 1.04]),
    bake(sph(0.03, 10, 8), [-0.11, -0.06, 0.03], [0.6, 2.2, 0.9]),
    bake(sph(0.03, 10, 8), [0.11, -0.06, 0.03], [0.6, 2.2, 0.9]),
  ]), hair);
  const bun = new THREE.Mesh(mergeGeometries([bake(sph(0.045, 12, 10), [0, 0.03, -0.155], [1, 1, 0.9]), bake(cap(0.02, 0.05), [0, -0.035, -0.16], [1, 1, 0.8])]), hair);
  for (const m of [longHair, bun]) { m.castShadow = true; m.visible = false; av.head.add(m); }
  av.hairStyles = [null, longHair, bun];
  av.headSlot = new THREE.Group(); av.headSlot.position.y = 0.07; av.head.add(av.headSlot);

  // ---- ידיים: כתף ושריר זרוע בשרוול, חפת, אמה, כף יד עם 4 אצבעות ואגודל ----
  av.arms = [-1, 1].map((s) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.2, 0.41, 0);
    limb(sh, [[cloth, bake(sph(0.064, 16, 12), [-s * 0.03, 0.002, 0], [1.3, 1, 1.02])], [cloth, bake(sph(0.043, 12, 8), [0, -0.3, 0])], [cloth, bake(lathe([[0, 0.02], [0.054, 0], [0.052, -0.1], [0.044, -0.25], [0.04, -0.3], [0, -0.31]]))]]);
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    limb(el, [
      [cloth, bake(lathe([[0, 0.02], [0.042, 0], [0.045, -0.06], [0.04, -0.17], [0, -0.18]]))],
      [trim, bake(new THREE.TorusGeometry(0.04, 0.008, 6, 16), [0, -0.17, 0], [1, 1, 1], [Math.PI / 2, 0, 0])],
      [skin, bake(lathe([[0, -0.15], [0.036, -0.16], [0.03, -0.24], [0.026, -0.28], [0, -0.29]]))],
    ]);
    const hand = new THREE.Group(); hand.position.y = -0.3; el.add(hand);
    const F = [[skin, bake(sph(0.034), [0, -0.02, 0], [0.8, 1, 0.48])]];
    for (let i = 0; i < 4; i++) F.push([skin, bake(cap(0.0085, 0.032 - Math.abs(i - 1.5) * 0.004), [(i - 1.5) * 0.0165, -0.062, 0.006], [1, 1, 1], [0.35, 0, 0])]);
    F.push([skin, bake(cap(0.0095, 0.026), [-s * 0.027, -0.03, 0.016], [1, 1, 1], [0.3, 0, s * 0.7])]);
    limb(hand, F);
    av.torso.add(sh);
    return { sh, el, hand, s };
  });

  av.weaponHandSlot = new THREE.Group();
  av.weaponHandSlot.rotation.x = Math.PI / 2;
  av.arms[1].hand.add(av.weaponHandSlot);
  av.bodyArmorSlot = new THREE.Group(); av.torso.add(av.bodyArmorSlot);
  av.hipArmorSlot = new THREE.Group(); av.hips.add(av.hipArmorSlot);
  av.auraSlot = new THREE.Group(); av.group.add(av.auraSlot);
  av.auraPulse = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd36a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  av.auraPulse.position.y = 1.0; av.auraPulse.scale.setScalar(2.6);
  av.group.add(av.auraPulse);
}
