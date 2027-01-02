/**
 * הולוגרמה ענקית של הבוס מעל האי שלו במפת העולם: הדמות האמיתית שלו (בגדים, כתר, נשק) עומדת, נושמת, מביטה לצדדים ומניפה את הנשק.
 * ביצועים: כל בוס נאפה פעם אחת לרשת אחת, וכל התנועה בשיידר. מוצגים רק הבוסים הקרובים למצלמה (עד MAX), והאפייה היא אחת בפריים.
 * לכל הולוגרמה שני ציורים (עומק ואז צבע, כדי שלא יראו את הצד הפנימי של הגוף), ועוד ציור אחד לכל אלומות האור יחד.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { PlayerAvatar3D } from './PlayerAvatar3D.js';
import { freeOwn } from './kit.js';

const V3 = THREE.Vector3;
/** גובה הדמות ביחידות המפה, כפול גודל האי */
const TALL = 3.5, MAX = 3, NEAR = 30, FAR = 40;
const TINT = new THREE.Color(0x58d8ff);

const VERT = /* glsl */`
attribute vec3 aCol; attribute float aPart;
uniform float uTime, uSeed; uniform vec3 uArm, uHead;
varying vec3 vCol, vN, vV; varying float vY;
mat3 rx(float a){ float s=sin(a), c=cos(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 ry(float a){ float s=sin(a), c=cos(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
void main(){
  float t = uTime + uSeed; vec3 p = position, n = normal;
  if (aPart > 1.5) { mat3 m = ry(sin(t * .7) * .38) * rx(sin(t * .9) * .07); p = m * (p - uHead) + uHead; n = m * n; }
  else if (aPart > .5) { float k = sin(t * 1.15); mat3 m = rx(k * .2 - .1 * k * k); p = m * (p - uArm) + uArm; n = m * n; }
  float up = smoothstep(.1, 1.2, p.y);
  p.y += sin(t * 1.7) * .012 * up; p.x += sin(t * .8) * .03 * up;
  mat3 turn = ry(sin(t * .45) * .22); p = turn * p; n = turn * n;
  // הבהוב של שידור: פס דק שזז הצידה, לרגע, פעם בכמה שניות
  float g = step(.975, fract(t * .21)) * step(.45, fract(p.y * 4. + t * 9.)); p.x += g * .05;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vCol = aCol; vN = normalize(normalMatrix * n); vV = -mv.xyz; vY = position.y; gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
uniform float uTime, uSeed, uOn; uniform vec3 uTint;
varying vec3 vCol, vN, vV; varying float vY;
void main(){
  vec3 n = normalize(vN); float f = 1. - abs(dot(n, normalize(vV)));
  float lit = .5 + .5 * clamp(dot(n, normalize(vec3(.35, .8, .5))), 0., 1.);
  float lum = dot(vCol, vec3(.3, .55, .15));
  vec3 c = mix(mix(vec3(lum), vCol, 1.35) * 1.45, uTint * (.25 + lum), .24) * (.45 + .6 * lit);
  float line = .9 + .1 * sin(gl_FragCoord.y * 1.05 - uTime * 4.);
  float sweep = smoothstep(.05, 0., abs(fract(vY * .42 - uTime * .17) - .5) ); 
  c = max(c, 0.) * line + uTint * (.05 + pow(f, 1.9) * 1.1 + sweep * .2);
  float feet = smoothstep(-.02, .5, vY);
  gl_FragColor = vec4(c, uOn * (.5 + .42 * feet) * (.93 + .07 * sin(uTime * 23. + uSeed)));
  #include <colorspace_fragment>
}`;
const BEAM_V = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`;
const BEAM_F = /* glsl */`uniform float uTime; uniform vec3 uTint; varying vec2 vUv;
void main(){ float a = pow(1. - vUv.y, 1.5) * (.34 + .1 * sin(vUv.x * 75.4 + uTime * 1.6)); gl_FragColor = vec4(uTint, a);
  #include <colorspace_fragment>
}`;

/** צבע של חומר עם טקסטורה: דוגמה קטנה של התמונה, כדי שהבד והפרווה יישארו בצבע שלהם */
function sampler(m) {
  const im = m.map?.image; if (!im?.width) return null;
  try { const n = 32, k = document.createElement('canvas'); k.width = k.height = n; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, w = (a) => Math.min(n - 1, Math.floor((a - Math.floor(a)) * n)); return (u, v, c) => { const i = (w(1 - v) * n + w(u)) * 4; return c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace); }; } catch { return null; }
}

/** אופה את הבוס לרשת אחת: מקום, נורמל, צבע, ואיזה חלק זז (1 = יד הנשק, 2 = הראש) */
function bakeBoss(bot) {
  const world = new THREE.Group(), a = new PlayerAvatar3D({ world, onUpdate: () => () => {}, addShake() {} }, null);
  a.setLook(bot.look || {}); a.setLoadout(bot.loadout, { instant: true });
  gsap.killTweensOf(a.pose); a.pose.stand = 1; a.applyPose();
  const [L, R] = a.arms;
  R.sh.rotation.set(-2.35, 0, 0.3); R.el.rotation.set(-0.25, 0, 0);
  L.sh.rotation.set(0.12, 0, -0.62); L.el.rotation.set(-0.7, 0, 1.15);
  a.legs.forEach(({ thigh }, i) => { thigh.rotation.z = (i ? 1 : -1) * 0.13; });
  a.group.updateWorldMatrix(true, true);
  const pos = [], nor = [], col = [], part = [], v = new V3(), nm = new THREE.Matrix3(), c = new THREE.Color(), t3 = new THREE.Color();
  const walk = (o, p) => {
    if (!o.visible) return;
    if (o === R.sh) p = 1; else if (o === a.head) p = 2;
    const m = o.material;
    if (o.isMesh && !o.isSkinnedMesh && !Array.isArray(m) && !o.userData.contact && m.visible !== false && !(m.transparent && m.opacity < 0.6) && m.blending !== THREE.AdditiveBlending) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, tex = T && sampler(m), K = m.vertexColors ? g.attributes.color : null;
      nm.getNormalMatrix(o.matrixWorld); const mir = o.matrixWorld.determinant() < 0;
      for (let i = 0; i < P.count; i += 3) for (const j of mir ? [i, i + 2, i + 1] : [i, i + 1, i + 2]) {
        v.fromBufferAttribute(P, j).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z);
        if (N) v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); else v.set(0, 1, 0); nor.push(v.x, v.y, v.z);
        c.copy(m.color || TINT); if (tex) c.multiply(tex(T.getX(j), T.getY(j), t3)); if (K) c.multiply(new THREE.Color(K.getX(j), K.getY(j), K.getZ(j))); if (m.emissive && !m.emissiveMap) { c.r += m.emissive.r * m.emissiveIntensity * 0.5; c.g += m.emissive.g * m.emissiveIntensity * 0.5; c.b += m.emissive.b * m.emissiveIntensity * 0.5; }
        col.push(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b)); part.push(p);
      }
      if (g !== o.geometry) g.dispose();
    }
    for (const k of o.children) walk(k, p);
  };
  walk(a.body, 0);
  const geo = new THREE.BufferGeometry(), F = (n, arr, s, T = Float32Array) => geo.setAttribute(n, new THREE.BufferAttribute(new T(arr), s));
  F('position', pos, 3); F('normal', nor, 3); F('aCol', col, 3); F('aPart', part, 1);
  geo.computeBoundingBox(); const b = geo.boundingBox; geo.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); geo.boundingSphere.radius *= 1.15;
  const arm = R.sh.getWorldPosition(new V3()), head = a.head.getWorldPosition(new V3());
  freeOwn(world); a.batch?.dispose?.();
  return { geo, arm, head, foot: b.min.y };
}

export class BossHolo {
  /** where(id) → { pos, scale } של האי */
  constructor(scene, where) {
    this.scene = scene; this.where = where; this.ids = []; this.made = new Map(); this.live = []; this.time = { value: 0 }; this.max = MAX;
    const cone = new THREE.CylinderGeometry(0.62, 0.3, 1, 28, 1, true).translate(0, 0.5, 0);
    this.beam = new THREE.InstancedMesh(cone, new THREE.ShaderMaterial({ vertexShader: BEAM_V, fragmentShader: BEAM_F, uniforms: { uTime: this.time, uTint: { value: TINT } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), MAX);
    this.beam.count = 0; this.beam.frustumCulled = false; this.beam.renderOrder = 4; scene.add(this.beam);
  }

  make(id, bot) {
    const { geo, arm, head, foot } = bakeBoss(bot), g = new THREE.Group(), { pos, scale } = this.where(id);
    const uniforms = { uTime: this.time, uSeed: { value: id * 1.7 }, uArm: { value: arm }, uHead: { value: head }, uTint: { value: TINT }, uOn: { value: 0 } };
    const mat = (o) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, ...o });
    const depth = new THREE.Mesh(geo, mat({ colorWrite: false, transparent: true })), skin = new THREE.Mesh(geo, mat({ transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth }));
    depth.renderOrder = 5; skin.renderOrder = 6; g.add(depth, skin); g.visible = false; this.scene.add(g);
    const k = (TALL / 1.75) * scale, y = 1.05 * scale + 0.35;
    g.position.set(pos.x, y - foot * k, pos.z - 0.15 * scale); g.scale.setScalar(k);
    const h = { id, g, uniforms, on: 0, k, y, mid: new V3(pos.x, y + TALL * 0.5 * scale, g.position.z), box: new THREE.Box3(new V3(pos.x - k * 0.45, y, g.position.z - k * 0.25), new V3(pos.x + k * 0.45, y + TALL * scale, g.position.z + k * 0.25)) };
    this.made.set(id, h); return h;
  }

  /** ids: הבוסים שעוד לא נוצחו */
  set(ids, botOf) { this.ids = ids; this.botOf = botOf; for (const h of this.made.values()) if (!ids.includes(h.id)) { h.on = 0; h.g.visible = false; } this.near = null; }

  /** האם הבוס הזה מוצג עכשיו כהולוגרמה (ואז אין צורך בכתר הקטן) */
  shows(id) { return (this.made.get(id)?.on || 0) > 0.05; }

  update(dt, cam, off) {
    this.time.value += dt;
    const inView = (q) => { P.copy(q).project(cam); return P.z < 1 && Math.abs(P.x) < 1.25 && P.y > -1.3 && P.y < 1.1; };
    const pick = off ? [] : this.ids.map((id) => ({ id, q: this.where(id).pos, d: cam.position.distanceTo(this.where(id).pos) })).filter((x) => x.d < FAR && inView(x.q)).sort((a, b) => a.d - b.d).slice(0, this.max);
    const need = pick.find((x) => !this.made.has(x.id)); if (need) this.make(need.id, this.botOf(need.id));
    this.live.length = 0; let n = 0;
    for (const h of this.made.values()) {
      const p = pick.find((x) => x.id === h.id), want = p ? THREE.MathUtils.clamp((FAR - p.d) / (FAR - NEAR), 0, 1) : 0;
      h.on += (want - h.on) * Math.min(1, dt * 4); if (!want && h.on < 0.02) h.on = 0;
      h.g.visible = h.on > 0; if (!h.on) continue;
      h.uniforms.uOn.value = h.on; h.g.scale.set(h.k, h.k * (0.25 + 0.75 * h.on), h.k); this.live.push(h);
      if (n < MAX) { M.compose(P.set(h.g.position.x, 0.25, h.g.position.z), Q, S.set(h.k * 0.72, h.y + 0.9 * h.k, h.k * 0.72)); this.beam.setMatrixAt(n++, M); }
    }
    this.beam.count = n; if (n) this.beam.instanceMatrix.needsUpdate = true;
  }

  /** נגיעה בהולוגרמה בוחרת את האי שלה */
  hit(ray) { let best = null, bd = Infinity; for (const h of this.live) if (h.on > 0.5 && ray.intersectBox(h.box, P)) { const d = P.distanceTo(ray.origin); if (d < bd) { bd = d; best = h.id; } } return best; }
}
const M = new THREE.Matrix4(), P = new V3(), Q = new THREE.Quaternion(), S = new V3();
