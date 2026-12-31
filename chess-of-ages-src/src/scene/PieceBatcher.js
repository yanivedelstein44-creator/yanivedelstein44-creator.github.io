/**
 * ביצועים: הכלים מצוירים כ-InstancedMesh — רשת אחת לכל צירוף של גאומטריה וחומר (למשל "גוף רגלי לבן"),
 * במקום שתי רשתות לכל כלי. הכלים עצמם נשארים קבוצות רגילות בלוח: האנימציות, הבחירה (raycast),
 * החלפת חומרים וגל העידן עובדים עליהם כמו קודם. כאן רק מעתיקים בכל פריים את המיקום של כל חלק.
 * החלקים המקוריים עוברים לשכבה 1, שהמצלמה ומצלמת הצל לא מציירות, והבחירה (raycaster) כן רואה.
 * גם קו המתאר מצויר כאן (השיידר שלו ב-PieceReadability תומך ב-instancing).
 */
import * as THREE from 'three';

export const HIDDEN_LAYER = 1;
const CAP = 24;

export class PieceBatcher {
  constructor(scene) {
    this.scene = scene;
    this.pool = new Map(); // key → InstancedMesh
    this.counts = new Map();
  }

  /** מסמן חלק של כלי כ"מצויר על ידי הבאצ'ר" */
  static adopt(mesh) { mesh.layers.set(HIDDEN_LAYER); mesh.userData.batched = true; }

  meshFor(geo, mat, cast, receive) {
    const key = geo.uuid + '|' + mat.uuid;
    let im = this.pool.get(key);
    if (!im) {
      im = new THREE.InstancedMesh(geo, mat, CAP);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      im.matrixAutoUpdate = false;
      im.raycast = () => {};
      im.count = 0;
      im.castShadow = cast; im.receiveShadow = receive;
      this.pool.set(key, im);
      this.scene.add(im);
    }
    return im;
  }

  /** כל פריים: עובר על הכלים בקבוצה (כולל כלי נאכל שעוד בהנפשה) ומעדכן את המופעים */
  sync(group) {
    for (const im of this.pool.values()) im.count = 0;
    group.updateWorldMatrix(true, false);
    for (const p of group.children) {
      if (!p.userData.type || !p.visible) continue;
      p.updateWorldMatrix(false, true);
      for (const m of p.children) {
        if (!m.userData.batched || !m.visible) continue;
        const im = this.meshFor(m.geometry, m.material, m.castShadow, m.receiveShadow);
        if (im.count >= CAP) continue;
        im.setMatrixAt(im.count++, m.matrixWorld);
      }
    }
    for (const im of this.pool.values()) {
      im.visible = im.count > 0;
      if (im.count) im.instanceMatrix.needsUpdate = true;
    }
  }
}
