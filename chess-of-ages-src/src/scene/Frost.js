/**
 * הזמן עצר: באי קפוא הצבעים דהויים, הים והרוח עומדים, ואבק זמן תלוי באוויר. בניצחון הצבע חוזר מהמשבצת של המט, כמו דיו במים.
 * בלי מעבר ציור נוסף: שורה אחת בסוף של כל שיידר (ShaderChunk), עם uniform משותף. כשהאי לא קפוא זה תנאי אחד שלא מתקיים.
 * x,y: מרכז הגל בפיקסלים, z: הרדיוס שלו (שלילי = אין גל), w: כמה דהוי.
 */
import * as THREE from 'three';
import gsap from 'gsap';

export const FROST = { x: 0, y: 0, z: -1, w: 0 };
const NONE = { x: 0, y: 0, z: -1, w: 0 };
export const FROST_GLSL = `
if (uFrost.w > 0.001) {
  vec2 fq = gl_FragCoord.xy - uFrost.xy; float fa = atan(fq.y, fq.x + 0.001), fk = 1.0;
  if (uFrost.z > 0.0) {
    float fd = length(fq) * (1.0 + 0.07 * sin(fa * 5.0 + uFrost.z * 0.004) + 0.045 * sin(fa * 13.0 - uFrost.z * 0.007)), fe = 30.0 + uFrost.z * 0.1;
    fk = smoothstep(uFrost.z - fe, uFrost.z, fd); float fb = (fd - uFrost.z + fe * 0.5) / fe;
    gl_FragColor.rgb += vec3(0.5, 0.36, 0.14) * exp(-fb * fb * 7.0) * uFrost.w;
  }
  float fg = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(fg), gl_FragColor.rgb, 0.1) * vec3(0.84, 0.95, 1.08) + vec3(0.0, 0.01, 0.03), fk * uFrost.w);
}`;
THREE.ShaderChunk.colorspace_pars_fragment += '\nuniform vec4 uFrost;\n';
THREE.ShaderChunk.colorspace_fragment += FROST_GLSL;
// ערך שאינו עצם של three עובר לכל חומר כהפניה, לכן עדכון אחד מגיע לכולם
for (const s of Object.values(THREE.ShaderLib)) s.uniforms.uFrost = { value: FROST };

const DUST_V = 'attribute float s; uniform float uT, uK; varying float a; void main(){ vec3 p = position + vec3(sin(uT * .13 + s * 40.), sin(uT * .17 + s * 70.), cos(uT * .11 + s * 30.)) * .22; vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; a = .45 + .55 * sin(uT * (.5 + s) + s * 90.); gl_PointSize = uK * (.1 + .16 * s) / -m.z; }';
const DUST_F = 'uniform float uOn; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; float c = pow(max(0., 1. - d), 2.2) + .6 * smoothstep(.3, 0., d); gl_FragColor = vec4(vec3(1., .82, .42) * c * a * uOn, 1.); }';

export class Frost {
  constructor(sm) {
    this.sm = sm; this.on = false; this.flow = 1; this.k = 0; this.r = -1; this.at = new THREE.Vector3(); this.hero = new Set();
    sm.onUpdate((dt, t) => this.update(t));
  }

  /** heroes: מה שנשאר בצבע גם כשהזמן עצר (הלוח, הכלים, הדמויות והחיות), כדי שיהיה נוח לשחק */
  set(on, heroes = []) {
    gsap.killTweensOf(this); this.hero.clear(); this.on = on; this.flow = on ? 0 : 1; this.k = on ? 1 : 0; this.r = -1; this.heroes = heroes; this.rescan = 0;
    if (!on && this.dust) this.dust.visible = false; if (on) { this.makeDust(); this.dust.visible = true; this.dust.material.uniforms.uOn.value = 1; }
  }

  makeDust() {
    if (this.dust) return;
    const n = 150, p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 6.5 + Math.random() * 19; p.set([Math.cos(a) * r, 0.5 + Math.random() * 8.5, Math.sin(a) * r], i * 3); s[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: DUST_V, fragmentShader: DUST_F, uniforms: { uT: { value: 0 }, uK: { value: 900 }, uOn: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.dust.frustumCulled = false; this.sm.world.add(this.dust);
  }

  /** הצבע חוזר מנקודה בעולם. בהפחתת תנועה: דהייה קצרה בלי גל */
  thaw(at) {
    if (!this.on) return Promise.resolve(); this.on = false; this.at.copy(at); const calm = this.sm.reducedMotion, far = Math.hypot(innerWidth, innerHeight) * 1.35;
    gsap.to(this.dust.material.uniforms.uOn, { value: 0, duration: 2.2 });
    gsap.to(this, { flow: 1, duration: 1.6, ease: 'power1.in' });
    return new Promise((done) => { const end = () => { this.k = 0; this.r = -1; this.dust.visible = false; done(); }; if (calm) gsap.to(this, { k: 0, duration: 0.8, onComplete: end }); else { this.r = 1; gsap.to(this, { r: far, duration: 3.1, ease: 'power2.in', onComplete: end }); } });
  }

  update(t) {
    if (!this.dust?.visible) return;
    const u = this.dust.material.uniforms; u.uT.value = t; u.uK.value = this.sm.renderer.domElement.height * 1.1;
  }

  /** רק סביב הציור של האי: המפה והתמונות הממוזערות משתמשות באותם חומרים, והן תמיד בצבע */
  before() {
    if (!this.k) return; const { sm } = this, v = V.copy(this.at).project(sm.camera), c = sm.renderer.domElement, pr = c.width / Math.max(1, innerWidth);
    FROST.w = this.k; FROST.x = (v.x * 0.5 + 0.5) * c.width; FROST.y = (v.y * 0.5 + 0.5) * c.height; FROST.z = this.r < 0 ? -1 : this.r * pr;
    if (--this.rescan < 0) { this.rescan = 20; for (const h of this.heroes || []) h.traverse((o) => { const m = o.material; if (m) for (const x of Array.isArray(m) ? m : [m]) this.hero.add(x); }); }
    for (const m of this.hero) { const q = sm.renderer.properties.get(m).uniforms; if (q?.uFrost) q.uFrost.value = NONE; }
  }
  after() { if (FROST.w) { FROST.w = 0; FROST.z = -1; } }
}
const V = new THREE.Vector3();

/** הצל שלך: צללית כהה עם קו אור כחול */
export function shadeMaterial() {
  const m = new THREE.MeshBasicMaterial({ color: 0x0c1526 });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN, vE;').replace('#include <project_vertex>', '#include <project_vertex>\nvN = normalize(normalMatrix * normal); vE = -mvPosition.xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN, vE;').replace('#include <opaque_fragment>', 'float rim = pow(1. - abs(dot(normalize(vN), normalize(vE))), 1.7); outgoingLight = outgoingLight * (1. + .8 * vN.y) + vec3(.12, .62, 1.) * rim * 2.6;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'shade'; return m;
}
