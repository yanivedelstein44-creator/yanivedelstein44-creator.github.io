/**
 * חומרים זולים למשטחים הגדולים (קרקע, רצפה, מבנים). פיקסל מט אחד עולה בערך רבע מפיקסל של MeshStandardMaterial:
 *  - Lambert: בלי ברק ובלי השתקפות חדר. אור הסביבה הוא צבע אחד (uAmbient) במקום דגימות של מפת הסביבה.
 *  - בלי ארבעת האורות הנקודתיים: הזוהר של אש ופנסים צבוע בקרקע (Ground.js) ולא מחושב בכל פיקסל.
 * וגם סדר הציור של האטומים: קודם מה שעומד מקדימה, ובסוף הקרקע — כדי שלא לחשב קרקע שהלוח מסתיר.
 */
import * as THREE from 'three';

/** אור הסביבה של כל המשטחים המטים. SceneManager מעדכן אותו עם הפלטה */
export const AMBIENT = { value: new THREE.Color(0.5, 0.5, 0.55) };

/** סדר הציור בין האטומים (נמוך = קודם). ברירת המחדל 0: כלים, דמויות ומבנים */
export const LAYER = { BOARD: 1, STAGE: 2, FLOOR: 3, GROUND: 4 };
export const layer = (obj, n) => { obj.userData.layer = n; return obj; };
export function opaqueSort(a, b) {
  if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
  if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
  const la = a.object.userData.layer | 0, lb = b.object.userData.layer | 0;
  if (la !== lb) return la - lb;
  if (a.material.id !== b.material.id) return a.material.id - b.material.id;
  return a.z - b.z || a.id - b.id;
}

const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replaceAll('NUM_POINT_LIGHTS', '0');

/** בלי אורות נקודתיים (לכל חומר מואר) */
export function noPoints(mat) {
  if (mat.userData.noPoints) return mat;
  mat.userData.noPoints = true;
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = (sh, r) => { prev?.call(mat, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', LIGHTS); };
  mat.customProgramCacheKey = () => `np|${prevKey ? prevKey() : ''}`;
  return mat;
}

/** חומר מט זול. patch(shader) — תוספת לשיידר, key — מזהה התוספת (אותו טקסט = אותה תוכנית) */
export function matte(params = {}, { patch = null, key = '' } = {}) {
  const mat = new THREE.MeshLambertMaterial(params);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uAmbient = AMBIENT;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uAmbient;')
      .replace('#include <lights_fragment_begin>', LIGHTS)
      .replace('#include <lights_fragment_maps>', 'irradiance += uAmbient * (0.72 + 0.28 * dot(normal, viewMatrix[1].xyz));')
      .replace('#include <envmap_fragment>', '');
    patch?.(sh);
  };
  mat.customProgramCacheKey = () => `matte|${key}`;
  return mat;
}
