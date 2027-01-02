/**
 * אווטאר "מפקד מלכותי" תלת-ממדי על כס מלכות בסגנון העידן.
 * חריצי הצמדה: headSlot, bodyArmorSlot (גו + ירכיים), weaponHandSlot, auraSlot — החלפת פריט מחליפה רשתות בזמן אמת.
 */
import { buildSetWear, hasThrone, buildThroneGeo, SEAT_SOLID } from './SetWear.js';
import { MONUMENT_GLOW } from './Monuments.js';
import { RigBatch } from './RigBatch.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import gsap from 'gsap';
import { HUMAN, buildHumanBody, garmentTorso } from './HumanBody.js';
import { mesh, G, glowTexture, flameTexture, drawnTexture, rand, TAU, addCharacterRim, contactShadow, freeOwn } from './kit.js';

const std = (color, rough = 0.6, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const SKIN = std(0xd9a77a, 0.75);

function stripedTex(key, a, b, n = 8, vertical = false) {
  return drawnTexture(key, 128, (c, s) => {
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? b : a; if (vertical) c.fillRect((i * s) / n, 0, s / n + 1, s); else c.fillRect(0, (i * s) / n, s, s / n + 1); }
  });
}

/** בונה פריט לבוש → { head, torso, hips, hand, aura } */
export function buildWearable(id, ctx) {
  const out = {};
  switch (id) {
    // ---- כתרים וקסדות ----
    case 'crown_starter': {
      const g = new THREE.Group();
      const wood = std(0x7a5232, 0.8);
      g.add(mesh(G.torus(0.15, 0.025, 8, 24), wood, { rot: [Math.PI / 2, 0, 0] }));
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; g.add(mesh(G.cone(0.03, 0.08, 4), std(0x4a7a2a, 0.8), { pos: [Math.cos(a) * 0.15, 0.04, Math.sin(a) * 0.15], rot: [0, 0, Math.cos(a) * 0.3] })); }
      g.position.y = 0.08;
      out.head = g; break;
    }
    case 'crown_gold': {
      const g = new THREE.Group();
      const gold = std(0xf2c14e, 0.2, 1), ruby = std(0xd0102a, 0.1, 0.2, { emissive: 0x900010, emissiveIntensity: 0.8 });
      g.add(mesh(G.cyl(0.16, 0.15, 0.08, 24, true), new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.2, metalness: 1, side: THREE.DoubleSide })));
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(mesh(G.cone(0.035, 0.12, 4), gold, { pos: [Math.cos(a) * 0.155, 0.09, Math.sin(a) * 0.155] })); g.add(mesh(G.sph(0.022, 8, 6), ruby, { pos: [Math.cos(a) * 0.162, 0.0, Math.sin(a) * 0.162] })); }
      g.add(mesh(G.sph(0.04, 10, 8), ruby, { pos: [0, 0.03, 0.16] }));
      g.position.y = 0.1;
      out.head = g; break;
    }
    case 'helm_spartan': {
      const g = new THREE.Group();
      const bronze = std(0xb8833c, 0.3, 1), plume = std(0xb0121a, 0.8);
      g.add(mesh(new THREE.SphereGeometry(0.18, 20, 14, 0, TAU, 0, Math.PI * 0.62), bronze, { pos: [0, -0.01, 0] }));
      for (const s of [-1, 1]) g.add(mesh(G.box(0.05, 0.14, 0.12), bronze, { pos: [s * 0.14, -0.1, 0.06], rot: [0, s * 0.3, 0] }));
      g.add(mesh(G.box(0.03, 0.12, 0.03), bronze, { pos: [0, -0.07, 0.17] }));
      for (let i = 0; i < 12; i++) { const a = -0.3 + (i / 11) * Math.PI * 0.9; g.add(mesh(G.box(0.04, 0.14, 0.05), plume, { pos: [0, 0.16 + Math.sin(a) * 0.08, Math.cos(a) * 0.16], rot: [-a + Math.PI / 2, 0, 0] })); }
      g.position.y = 0.04;
      out.head = g; break;
    }
    case 'helm_samurai': {
      const g = new THREE.Group();
      const lac = std(0x141012, 0.3, 0.3), gold = std(0xf2c14e, 0.2, 1);
      g.add(mesh(new THREE.SphereGeometry(0.18, 20, 12, 0, TAU, 0, Math.PI / 2), lac));
      for (let k = 0; k < 3; k++) g.add(mesh(new THREE.CylinderGeometry(0.2 + k * 0.025, 0.22 + k * 0.03, 0.05, 20, 1, true, Math.PI * 0.25, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: k % 2 ? 0x8a1a1a : 0x141012, roughness: 0.4, side: THREE.DoubleSide }), { pos: [0, -0.02 - k * 0.045, 0] }));
      const horn = new THREE.Shape(); horn.moveTo(0, 0); horn.quadraticCurveTo(0.12, 0.08, 0.16, 0.3); horn.lineTo(0.13, 0.3); horn.quadraticCurveTo(0.08, 0.1, 0, 0.04);
      const hg = new THREE.ExtrudeGeometry(horn, { depth: 0.01, bevelEnabled: false });
      for (const s of [-1, 1]) { const h = mesh(hg, gold, { pos: [s * 0.02, 0.06, 0.15] }); h.scale.x = s; g.add(h); }
      g.add(mesh(G.sph(0.035, 10, 8), gold, { pos: [0, 0.08, 0.17] }));
      g.position.y = 0.03;
      out.head = g; break;
    }
    case 'crown_pharaoh': {
      const g = new THREE.Group();
      const stripes = new THREE.MeshStandardMaterial({ map: stripedTex('nemes', '#1c3c9e', '#f2c14e', 14), roughness: 0.5, side: THREE.DoubleSide });
      const gold = std(0xf2c14e, 0.2, 1);
      g.add(mesh(new THREE.SphereGeometry(0.19, 20, 12, 0, TAU, 0, Math.PI * 0.55), stripes));
      for (const s of [-1, 1]) g.add(mesh(G.box(0.07, 0.34, 0.14), stripes, { pos: [s * 0.17, -0.2, 0.03], rot: [0.1, 0, s * 0.12] }));
      g.add(mesh(G.box(0.3, 0.26, 0.05), stripes, { pos: [0, -0.16, -0.16], rot: [0.3, 0, 0] }));
      g.add(mesh(G.cyl(0.192, 0.192, 0.035, 24, true), new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 1, roughness: 0.2, side: THREE.DoubleSide }), { pos: [0, -0.02, 0] }));
      const cobra = new THREE.Group();
      cobra.add(mesh(G.cyl(0.015, 0.02, 0.1, 6), gold, { pos: [0, 0.03, 0] }));
      cobra.add(mesh(G.sph(0.03, 8, 6), gold, { pos: [0, 0.09, 0.01], scale: [1.4, 1, 0.6] }));
      cobra.position.set(0, 0.02, 0.19);
      g.add(cobra);
      g.position.y = 0.04;
      out.head = g; break;
    }
    case 'visor_cyber': {
      const g = new THREE.Group();
      const visor = new THREE.MeshStandardMaterial({ color: 0x33f0ff, emissive: 0x33f0ff, emissiveIntensity: 2.2, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
      g.add(mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.06, 24, 1, true, -Math.PI * 0.35, Math.PI * 0.7), visor, { pos: [0, -0.03, 0], rot: [0, 0, 0] }));
      g.add(mesh(G.box(0.03, 0.08, 0.06), std(0x1a1c22, 0.3, 0.9), { pos: [0.18, -0.03, 0] }));
      g.add(mesh(G.cyl(0.006, 0.006, 0.16, 4), std(0x1a1c22, 0.3, 0.9), { pos: [0.19, 0.06, -0.02] }));
      g.add(mesh(G.sph(0.015, 8, 6), visor, { pos: [0.19, 0.14, -0.02] }));
      out.head = g;
      out.update = (dt, t) => { visor.emissiveIntensity = 1.8 + Math.sin(t * 6) * 0.5; };
      break;
    }
    // ---- גלימות ושריונות ----
    case 'tunic_starter': {
      const cloth = std(0xb8a07a, 0.95);
      out.torso = mesh(garment(1.0), cloth, { cast: true });
      out.hips = mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.42, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xa88e68, roughness: 0.95, side: THREE.DoubleSide }), { pos: [0, -0.16, 0], cast: true });
      break;
    }
    case 'cape_royal_velvet': {
      const velvet = new THREE.MeshPhysicalMaterial({ color: 0x8e0f1e, roughness: 0.85, side: THREE.DoubleSide, sheen: 1, sheenColor: 0xff6070 });
      const t = new THREE.Group();
      t.add(mesh(garment(1.0), std(0x5a0a14, 0.8), { cast: true }));
      const cape = mesh(new THREE.CylinderGeometry(0.24, 0.5, 1.15, 16, 4, true, Math.PI * 0.62, Math.PI * 0.76), velvet, { pos: [0, -0.08, -0.02], cast: true });
      t.add(cape);
      const ermine = new THREE.MeshStandardMaterial({ map: drawnTexture('ermine', 128, (c, s) => { c.fillStyle = '#f6f2ea'; c.fillRect(0, 0, s, s); c.fillStyle = '#111'; for (let i = 0; i < 18; i++) { c.beginPath(); c.ellipse(Math.random() * s, Math.random() * s, 3, 6, 0, 0, TAU); c.fill(); } }), roughness: 1 });
      t.add(mesh(G.torus(0.19, 0.06, 8, 20), ermine, { pos: [0, 0.48, 0], rot: [Math.PI / 2, 0, 0] }));
      out.torso = t;
      out.hips = mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.42, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x5a0a14, roughness: 0.85, side: THREE.DoubleSide }), { pos: [0, -0.16, 0] });
      break;
    }
    case 'armor_paladin': {
      const silver = std(0xd4dae4, 0.25, 1), gold = std(0xe8b84a, 0.25, 1), blue = std(0x1a3a8a, 0.7);
      const t = new THREE.Group();
      t.add(mesh(garment(1.088), silver, { cast: true }));
      t.add(mesh(G.box(0.2, 0.36, 0.02), blue, { pos: [0, 0.18, 0.18] }));
      t.add(mesh(G.box(0.05, 0.22, 0.025), gold, { pos: [0, 0.2, 0.195] }));
      t.add(mesh(G.box(0.15, 0.05, 0.025), gold, { pos: [0, 0.25, 0.196] }));
      for (const s of [-1, 1]) t.add(mesh(G.sph(0.1, 12, 10), silver, { pos: [s * 0.2, 0.42, 0], scale: [1.2, 0.8, 1.1], cast: true }));
      t.add(mesh(G.torus(0.18, 0.02, 6, 20), gold, { pos: [0, 0.02, 0], rot: [Math.PI / 2, 0, 0] }));
      out.torso = t;
      const h = new THREE.Group();
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; h.add(mesh(G.box(0.14, 0.26, 0.02), silver, { pos: [Math.sin(a) * 0.2, -0.12, Math.cos(a) * 0.2], rot: [-0.15 * Math.cos(a), a, 0] })); }
      out.hips = h;
      break;
    }
    case 'armor_shogun': {
      const lac = std(0x141012, 0.35, 0.4), gold = std(0xe8b84a, 0.25, 1), red = std(0x8a1a1a, 0.6);
      const t = new THREE.Group();
      for (let k = 0; k < 5; k++) { t.add(mesh(G.cyl(0.19 - k * 0.005, 0.2 - k * 0.005, 0.08, 16), lac, { pos: [0, 0.05 + k * 0.085, 0], cast: true })); t.add(mesh(G.torus(0.198 - k * 0.005, 0.006, 4, 24), gold, { pos: [0, 0.09 + k * 0.085, 0], rot: [Math.PI / 2, 0, 0] })); }
      for (const s of [-1, 1]) { const sode = new THREE.Group(); for (let k = 0; k < 3; k++) sode.add(mesh(G.box(0.16, 0.05, 0.18), k % 2 ? red : lac, { pos: [0, -k * 0.055, 0] })); sode.position.set(s * 0.25, 0.4, 0); sode.rotation.z = s * 0.35; t.add(sode); }
      out.torso = t;
      const h = new THREE.Group();
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; for (let k = 0; k < 3; k++) h.add(mesh(G.box(0.15, 0.06, 0.02), k % 2 ? red : lac, { pos: [Math.sin(a) * 0.22, -0.06 - k * 0.07, Math.cos(a) * 0.22], rot: [0, a, 0] })); }
      out.hips = h;
      break;
    }
    case 'robe_celestial': {
      const starTex = drawnTexture('starRobe', 256, (c, s) => { c.fillStyle = '#0e0a36'; c.fillRect(0, 0, s, s); for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,${220 + Math.random() * 35},${180 + Math.random() * 75},${0.4 + Math.random() * 0.6})`; c.beginPath(); c.arc(Math.random() * s, Math.random() * s, Math.random() * 1.8 + 0.4, 0, TAU); c.fill(); } });
      const robe = new THREE.MeshStandardMaterial({ map: starTex, emissive: 0xffffff, emissiveMap: starTex, emissiveIntensity: 0.7, roughness: 0.6, side: THREE.DoubleSide });
      const t = new THREE.Group();
      t.add(mesh(garment(1.059), robe, { cast: true }));
      t.add(mesh(G.torus(0.18, 0.03, 6, 20), std(0xf2c14e, 0.2, 1), { pos: [0, 0.47, 0], rot: [Math.PI / 2, 0, 0] }));
      out.torso = t;
      out.hips = mesh(new THREE.CylinderGeometry(0.18, 0.4, 0.8, 18, 1, true), robe, { pos: [0, -0.34, 0], cast: true });
      out.particles = { color: [0xffffff, 0xffe8b0, 0xb8a8ff], rate: 8 };
      break;
    }
    // ---- שרביטים ונשקים ----
    case 'staff_wood': {
      const g = new THREE.Group();
      const wood = std(0x6a4a2c, 0.85);
      g.add(mesh(G.cyl(0.022, 0.028, 1.5, 8), wood, { pos: [0, 0.2, 0], cast: true }));
      g.add(mesh(G.sph(0.05, 8, 6), wood, { pos: [0, 0.95, 0] }));
      out.hand = g; break;
    }
    case 'scepter_diamond': {
      const g = new THREE.Group();
      const gold = std(0xf2c14e, 0.18, 1);
      const diamond = new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, roughness: 0.02, metalness: 0, iridescence: 1, clearcoat: 1, emissive: 0x6ab8ff, emissiveIntensity: 0.4, flatShading: true });
      g.add(mesh(G.cyl(0.016, 0.02, 0.62, 8), gold, { pos: [0, 0.18, 0], cast: true }));
      g.add(mesh(G.torus(0.035, 0.01, 6, 14), gold, { pos: [0, 0.5, 0], rot: [Math.PI / 2, 0, 0] }));
      const d = mesh(G.octa(0.07), diamond, { pos: [0, 0.6, 0], scale: [1, 1.4, 1] });
      g.add(d);
      out.hand = g;
      out.update = (dt) => { d.rotation.y += dt * 1.6; };
      out.sparkleAt = d;
      break;
    }
    case 'sword_excalibur': {
      const g = new THREE.Group();
      const blade = std(0xe8f4ff, 0.1, 1, { emissive: 0x6ab8ff, emissiveIntensity: 0.9 });
      const gold = std(0xf2c14e, 0.2, 1);
      const bg = new THREE.BoxGeometry(0.05, 0.75, 0.012); const p = bg.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.3) p.setX(i, p.getX(i) * 0.25);
      bg.computeVertexNormals();
      g.add(mesh(bg, blade, { pos: [0, 0.5, 0], cast: true }));
      g.add(mesh(G.box(0.2, 0.025, 0.04), gold, { pos: [0, 0.12, 0] }));
      g.add(mesh(G.cyl(0.018, 0.018, 0.14, 8), std(0x3a2414, 0.7), { pos: [0, 0.04, 0] }));
      g.add(mesh(G.sph(0.028, 8, 6), gold, { pos: [0, -0.04, 0] }));
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x8ac8ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.scale.set(0.3, 1.0, 1); glow.position.y = 0.5;
      g.add(glow);
      out.hand = g;
      out.update = (dt, t) => { glow.material.opacity = 0.35 + Math.sin(t * 4) * 0.15; };
      break;
    }
    case 'trident_atlantis': {
      const g = new THREE.Group();
      const shaft = std(0x3a8a80, 0.3, 0.9), gold = std(0xf2c14e, 0.2, 1, { emissive: 0x33f0ff, emissiveIntensity: 0.4 });
      g.add(mesh(G.cyl(0.018, 0.022, 1.4, 8), shaft, { pos: [0, 0.2, 0], cast: true }));
      g.add(mesh(G.box(0.22, 0.03, 0.03), gold, { pos: [0, 0.9, 0] }));
      for (const x of [-0.1, 0, 0.1]) { g.add(mesh(G.cyl(0.012, 0.014, x === 0 ? 0.3 : 0.22, 6), gold, { pos: [x, x === 0 ? 1.05 : 1.01, 0] })); g.add(mesh(G.cone(0.025, 0.07, 6), gold, { pos: [x, x === 0 ? 1.23 : 1.15, 0] })); }
      out.hand = g;
      out.sparkleAt = g.children[1];
      out.electric = true;
      break;
    }
    // ---- הילות ----
    case 'aura_golden_sparks':
      out.particles = { color: [0xffd36a, 0xffe9a8, 0xffffff], rate: 18, ring: 0.6 };
      break;
    case 'aura_fire_ring': {
      const g = new THREE.Group();
      const mat = new THREE.SpriteMaterial({ map: flameTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(mat); const a = (i / 12) * TAU; s.position.set(Math.cos(a) * 0.75, 0.25, Math.sin(a) * 0.75); s.scale.set(0.35, 0.55, 1); s.userData.a = a; g.add(s); }
      out.aura = g;
      out.update = (dt, t) => { g.rotation.y += dt * 0.8; g.children.forEach((s, i) => { s.scale.set(0.3 + Math.sin(t * 9 + i) * 0.06, 0.5 + Math.sin(t * 11 + i * 2) * 0.12, 1); }); };
      out.particles = { color: [0xff9a40, 0xffd060, 0xff5a20], rate: 10, ring: 0.75 };
      break;
    }
    case 'aura_cosmic_lightning': {
      const g = new THREE.Group();
      const mat = new THREE.LineBasicMaterial({ color: 0xb08aff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
      const bolts = [];
      for (let i = 0; i < 4; i++) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 3), 3)); const l = new THREE.Line(geo, mat); g.add(l); bolts.push(l); }
      const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x8a5aff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
      orb.scale.setScalar(2.4); orb.position.y = 0.9;
      g.add(orb);
      let acc = 0;
      out.aura = g;
      out.update = (dt, t) => {
        acc += dt;
        orb.material.opacity = 0.28 + Math.sin(t * 5) * 0.1;
        if (acc < 0.09) return;
        acc = 0;
        bolts.forEach((b) => {
          const p = b.geometry.attributes.position;
          const a = rand(0, TAU), r = rand(0.5, 0.8);
          let x = Math.cos(a) * r, z = Math.sin(a) * r, y = rand(1.4, 2.0);
          for (let k = 0; k < 10; k++) { p.setXYZ(k, x, y, z); x += rand(-0.12, 0.12); z += rand(-0.12, 0.12); y -= rand(0.12, 0.22); }
          p.needsUpdate = true;
          b.visible = Math.random() > 0.3;
        });
      };
      break;
    }
    // ---- גנבי הזמן (לבוש של אויבים, לא נמכר בחנות) ----
    case 'hood_time': {
      // ברדס כחול-לילה, ומתחתיו משקף עגול שהוא לוח שעון
      const g = new THREE.Group(), cloth = new THREE.MeshStandardMaterial({ color: 0x1c3554, roughness: 0.85, side: THREE.DoubleSide }), brass = std(0xe0aa4a, 0.3, 0.9);
      g.add(mesh(new THREE.SphereGeometry(0.205, 20, 14, Math.PI * 0.86, Math.PI * 1.28, 0, Math.PI * 0.72), cloth, { pos: [0, -0.05, -0.012], scale: [0.98, 1.12, 1.05], cast: true }));
      g.add(mesh(G.cone(0.085, 0.24, 10), cloth, { pos: [0, 0.12, -0.14], rot: [-1.05, 0, 0], cast: true }));
      const lens = new THREE.Group(); lens.position.set(0.055, -0.045, 0.158); lens.rotation.y = 0.16;
      lens.add(mesh(G.cyl(0.05, 0.05, 0.016, 18), std(0xfff4d8, 0.4, 0, { emissive: 0xffd98a, emissiveIntensity: 0.55 }), { rot: [Math.PI / 2, 0, 0] }), mesh(G.torus(0.052, 0.01, 6, 20), brass, { pos: [0, 0, 0.008] }), mesh(G.box(0.007, 0.036, 0.006), std(0x14263e, 0.6), { pos: [0, 0.014, 0.012] }), mesh(G.box(0.007, 0.026, 0.006), std(0x14263e, 0.6), { pos: [0.01, -0.004, 0.012], rot: [0, 0, -1.4] }));
      g.add(lens, mesh(G.torus(0.158, 0.008, 5, 22), std(0x3a2a1c, 0.8), { pos: [0, -0.045, 0], rot: [Math.PI / 2, 0, 0] }));
      out.head = g; break;
    }
    case 'coat_time': {
      const t = new THREE.Group(), coat = new THREE.MeshStandardMaterial({ color: 0x1d3a5e, roughness: 0.85, side: THREE.DoubleSide }), brass = std(0xe0aa4a, 0.3, 0.9), sand = std(0xffc852, 0.5, 0, { emissive: 0xc07a10, emissiveIntensity: 0.6 });
      t.add(mesh(garment(1.029), std(0x1d3a5e, 0.85), { cast: true }), mesh(G.box(0.36, 0.05, 0.36), std(0x3a2a1c, 0.7), { pos: [0, 0.02, 0] }));
      // שלושה בקבוקוני חול באלכסון, ושעון כיס על האבזם
      for (let i = 0; i < 3; i++) t.add(mesh(G.cyl(0.02, 0.02, 0.07, 8), sand, { pos: [-0.08 + i * 0.08, 0.34 - i * 0.09, 0.185], rot: [0, 0, 0.6] }));
      t.add(mesh(G.cyl(0.045, 0.045, 0.02, 16), brass, { pos: [0, 0.02, 0.19], rot: [Math.PI / 2, 0, 0] }), mesh(G.cyl(0.034, 0.034, 0.024, 16), std(0xfff4d8, 0.5), { pos: [0, 0.02, 0.19], rot: [Math.PI / 2, 0, 0] }));
      out.torso = t;
      const hem = new THREE.Group(); hem.add(mesh(new THREE.CylinderGeometry(0.19, 0.33, 0.48, 14, 1, true), coat, { pos: [0, -0.19, 0], cast: true }), mesh(G.torus(0.325, 0.014, 5, 22), brass, { pos: [0, -0.42, 0], rot: [Math.PI / 2, 0, 0] })); out.hips = hem;
      break;
    }
    case 'blade_hand': {
      // מחוג של שעון ענק
      const g = new THREE.Group(), steel = std(0xdfe7ee, 0.3, 0.7), brass = std(0xe0aa4a, 0.3, 0.9);
      const s = new THREE.Shape(); s.moveTo(-0.022, 0); s.lineTo(0.022, 0); s.lineTo(0.03, 0.42); s.quadraticCurveTo(0.1, 0.5, 0.0, 0.78); s.quadraticCurveTo(-0.1, 0.5, -0.03, 0.42); s.closePath();
      const hole = new THREE.Path(); hole.absarc(0, 0.5, 0.022, 0, Math.PI * 2); s.holes.push(hole);
      g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }), steel, { pos: [0, 0.1, -0.007], cast: true }), mesh(G.cyl(0.055, 0.055, 0.03, 16), brass, { pos: [0, 0.1, 0], rot: [Math.PI / 2, 0, 0] }), mesh(G.cyl(0.018, 0.018, 0.16, 8), std(0x3a2a1c, 0.7), { pos: [0, 0.02, 0] }));
      out.hand = g; break;
    }
    case 'crown_hands':
    case 'mask_clock': {
      // המסכה של מלך הרגע האחרון: לוח שעון סדוק, והמחוגים דקה לפני חצות
      const g = new THREE.Group(), brass = std(0xe8b44c, 0.28, 0.9), ink = std(0x14263e, 0.7), face = std(0xf6edd6, 0.6);
      const m = new THREE.Group(); m.position.set(0, -0.055, 0.168); m.name = 'mask';
      m.add(mesh(G.cyl(0.158, 0.158, 0.022, 32), face, { rot: [Math.PI / 2, 0, 0], cast: true }), mesh(G.torus(0.158, 0.02, 8, 32), brass, {}));
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; m.add(mesh(G.box(0.012, i % 3 ? 0.016 : 0.032, 0.006), ink, { pos: [Math.sin(a) * 0.126, Math.cos(a) * 0.126, 0.013], rot: [0, 0, -a] })); }
      m.add(mesh(G.box(0.014, 0.085, 0.008), ink, { pos: [-0.004, 0.04, 0.017], rot: [0, 0, 0.1] }), mesh(G.box(0.011, 0.11, 0.008), ink, { pos: [-0.012, 0.052, 0.02], rot: [0, 0, 0.24] }), mesh(G.sph(0.014, 8, 6), brass, { pos: [0, 0, 0.02] }));
      for (const s of [-1, 1]) m.add(mesh(G.sph(0.024, 12, 8), std(0x0e1a2c, 0.3), { pos: [s * 0.056, 0.022, 0.006], scale: [1.15, 1, 0.5] }), mesh(G.sph(0.009, 8, 6), std(0x9ff3ff, 0.3, 0, { emissive: 0x5fe0ff, emissiveIntensity: 1.6 }), { pos: [s * 0.056, 0.022, 0.018] }));
      for (const [x, y, l, r] of [[0.07, 0.1, 0.07, -0.5], [0.055, 0.058, 0.05, 0.35], [0.085, 0.035, 0.045, -0.9], [0.1, 0.075, 0.03, 0.9]]) m.add(mesh(G.box(0.005, l, 0.004), std(0x6a5436, 0.9), { pos: [x, y, 0.0135], rot: [0, 0, r] }));
      if (id === 'mask_clock') g.add(m);
      // כתר של מחוגים
      g.add(mesh(G.torus(0.15, 0.02, 8, 26), brass, { pos: [0, 0.055, -0.01], rot: [Math.PI / 2 - 0.12, 0, 0] }));
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + Math.PI / 2, h = i === 0 ? 0.2 : 0.11; g.add(mesh(G.cone(0.02, h, 4), brass, { pos: [Math.cos(a) * 0.15, 0.06 + h / 2, Math.sin(a) * 0.15 - 0.01] })); }
      out.head = g; break;
    }
    case 'cape_frozen': {
      // גלימה שנעצרה באוויר באמצע נפנוף
      const t = new THREE.Group(), c1 = std(0x24406a, 0.8), brass = std(0xe8b44c, 0.3, 0.9), cape = new THREE.MeshStandardMaterial({ color: 0x2f8f9a, roughness: 0.8, side: THREE.DoubleSide });
      t.add(mesh(garment(1.03), c1, { cast: true }), mesh(G.box(0.36, 0.05, 0.36), brass, { pos: [0, 0.02, 0] }));
      for (const s of [-1, 1]) t.add(mesh(G.sph(0.075, 12, 8), brass, { pos: [s * 0.19, 0.44, 0], scale: [1.1, 0.7, 1.1] }));
      t.add(mesh(G.cyl(0.05, 0.05, 0.02, 16), brass, { pos: [0, 0.3, 0.175], rot: [Math.PI / 2, 0, 0] }), mesh(G.cyl(0.037, 0.037, 0.024, 16), std(0xfff4d8, 0.5), { pos: [0, 0.3, 0.176], rot: [Math.PI / 2, 0, 0] }));
      const g = new THREE.PlaneGeometry(1, 1, 12, 10), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = 0.5 - p.getY(i); p.setXYZ(i, u * (0.36 + v * 0.95) + v * v * 0.42, 0.46 - v * 0.62 + Math.sin(u * 5 + 0.8) * v * 0.16, -0.15 - v * 0.62 - Math.sin(u * 7.5 + v * 3) * 0.085 * v); }
      g.computeVertexNormals();
      t.add(mesh(g, cape, { cast: true })); out.torso = t;
      out.hips = mesh(new THREE.CylinderGeometry(0.19, 0.31, 0.46, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x24406a, roughness: 0.8, side: THREE.DoubleSide }), { pos: [0, -0.18, 0], cast: true });
      break;
    }
    case 'staff_hourglass': {
      const g = new THREE.Group(), brass = std(0xf0bc50, 0.25, 0.9), wood = std(0x4a2f1e, 0.7), sand = std(0xffc852, 0.5, 0, { emissive: 0xe09a20, emissiveIntensity: 0.9 });
      g.add(mesh(G.cyl(0.02, 0.026, 1.15, 10), wood, { pos: [0, 0.2, 0], cast: true }), mesh(G.cyl(0.03, 0.03, 0.05, 10), brass, { pos: [0, 0.74, 0] }));
      for (const y of [0.79, 1.07]) g.add(mesh(G.cyl(0.095, 0.095, 0.022, 18), brass, { pos: [0, y, 0], cast: true }));
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; g.add(mesh(G.cyl(0.009, 0.009, 0.28, 6), brass, { pos: [Math.cos(a) * 0.082, 0.93, Math.sin(a) * 0.082] })); }
      const prof = [[0.066, -0.125], [0.07, -0.07], [0.012, 0], [0.07, 0.07], [0.066, 0.125]].map(([x, y]) => new THREE.Vector2(x, y));
      g.add(mesh(new THREE.LatheGeometry(prof, 16), new THREE.MeshStandardMaterial({ color: 0xcdf3ff, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }), { pos: [0, 0.93, 0] }), mesh(G.cone(0.056, 0.085, 14), sand, { pos: [0, 0.848, 0] }), mesh(G.cone(0.045, 0.05, 14), sand, { pos: [0, 0.965, 0], rot: [Math.PI, 0, 0] }), mesh(G.sph(0.03, 10, 8), brass, { pos: [0, 1.11, 0] }));
      out.hand = g; out.sparkleAt = g.children[g.children.length - 1]; break;
    }
    default: Object.assign(out, buildSetWear(id)); // הסטים (SetWear.js)
  }
  return out;
}

const SLEEVE = { tunic_starter: 0x9c835c, cape_royal_velvet: 0x6a0e1a, armor_paladin: 0x8b929e, armor_shogun: 0x3a1c1e, robe_celestial: 0x1a1550, coat_time: 0x1d3a5e, cape_frozen: 0x24406a };
/** כתף אחת, מותן אחת: כל הבגדים יושבים על אותה צללית */
const garments = new Map();
function garment(k) { if (!garments.has(k)) garments.set(k, garmentTorso(k)); return garments.get(k); }

export class PlayerAvatar3D {
  constructor(sceneMgr, fx) {
    this.sm = sceneMgr;
    this.fx = fx;
    this.group = new THREE.Group();
    sceneMgr.world.add(this.group);
    this.throne = new THREE.Group();
    this.group.add(this.throne);
    this.buildThrone();
    this.buildBody();
    addCharacterRim(this.body);
    this.group.add(contactShadow(1.35, 0.6));
    this.items = {};
    this.lookTarget = new THREE.Vector3();
    this.pose = { stand: 0 };
    this.state = 'idle';
    this.time = rand(0, 10);
    this.applyPose();
    this.batch = new RigBatch(this.body); // הגוף והפריטים בציור אחד
    sceneMgr.onUpdate((dt, t) => this.update(dt, t));
  }

  buildThrone() {
    // ביצועים: הכס הוא שלוש רשתות ממוזגות לפי תפקיד (בסיס / גוף / עיטורים) במקום עשר — אותה צורה ואותם חומרים
    const t = this.throne;
    this.thMats = { base: std(0x3a3040, 0.6), body: std(0x5a1a24, 0.7), trim: std(0xe8b84a, 0.25, 1) };
    const M = new THREE.Matrix4();
    const at = (geo, x, y, z) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); return g.applyMatrix4(M.makeTranslation(x, y, z)); };
    // כס מגולף: שתי מדרגות עם פינות שבורות, כרית, גב מקושת עם שדרה, עמודים חרוטים, ידיות עם שבלול ורגליים
    const slab = (w, h, d, r, bev, y, z = 0) => { const s = new THREE.Shape(), a = w / 2 - bev, b = d / 2 - bev; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 4 }); g.rotateX(-Math.PI / 2); return at(g, 0, y + bev, z); };
    const back = (w, y0, y1, arch, d, z) => { const s = new THREE.Shape(), a = w / 2; s.moveTo(-a, y0); s.lineTo(a, y0); s.lineTo(a, y1); s.bezierCurveTo(a, y1 + arch * 0.6, a * 0.45, y1 + arch, 0, y1 + arch); s.bezierCurveTo(-a * 0.45, y1 + arch, -a, y1 + arch * 0.6, -a, y1); s.lineTo(-a, y0); return at(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 10 }), 0, 0, z); };
    const post = [[0.075, 0], [0.075, 0.08], [0.045, 0.12], [0.055, 0.3], [0.045, 0.72], [0.062, 0.78], [0.062, 0.84], [0.042, 0.88], [0.04, 1.32], [0.066, 1.38], [0.05, 1.42], [0.086, 1.5], [0.08, 1.56], [0.03, 1.62], [0, 1.68]].map(([x, y]) => new THREE.Vector2(x, y));
    const parts = {
      base: [slab(1.5, 0.1, 1.4, 0.16, 0.025, 0), slab(1.26, 0.1, 1.16, 0.12, 0.025, 0.09)],
      body: [slab(0.94, 0.26, 0.82, 0.06, 0.03, 0.19, -0.05), slab(0.8, 0.1, 0.7, 0.14, 0.045, 0.44, 0), back(0.86, 0.4, 1.42, 0.3, 0.08, -0.52)],
      trim: [back(0.12, 0.62, 1.3, 0.06, 0.03, -0.415), at(new THREE.TorusGeometry(0.13, 0.026, 8, 24), 0, 1.42, -0.4), at(new THREE.SphereGeometry(0.07, 14, 10), 0, 1.42, -0.4)],
    };
    for (const s of [-1, 1]) {
      parts.trim.push(at(new THREE.LatheGeometry(post, 14), s * 0.49, 0.19, -0.47));
      // ידית: קורה מעוגלת, שבלול בקצה ועמוד קדמי
      parts.trim.push(at(new THREE.CapsuleGeometry(0.055, 0.62, 4, 12).rotateX(Math.PI / 2), s * 0.5, 0.79, -0.08), at(new THREE.CylinderGeometry(0.085, 0.085, 0.115, 18).rotateZ(Math.PI / 2), s * 0.5, 0.765, 0.27), at(new THREE.SphereGeometry(0.036, 10, 8), s * 0.565, 0.765, 0.27));
      parts.trim.push(at(new THREE.LatheGeometry([[0.06, 0], [0.06, 0.05], [0.035, 0.09], [0.05, 0.26], [0.036, 0.4], [0.055, 0.46], [0, 0.48]].map(([x, y]) => new THREE.Vector2(x, y)), 12), s * 0.5, 0.29, 0.27));
      parts.trim.push(at(new THREE.SphereGeometry(0.06, 10, 8), s * 0.42, 0.2, 0.33));
    }
    // כתר בראש הגב: חמש קרניים
    for (let i = -2; i <= 2; i++) parts.trim.push(at(new THREE.ConeGeometry(0.045, 0.26 - Math.abs(i) * 0.045, 8).rotateZ(-i * 0.3), i * 0.115, 1.83 - Math.abs(i) * 0.045 - i * i * 0.012, -0.48));
    this.thMeshes = {};
    for (const role of ['base', 'body', 'trim']) {
      const m = mesh(mergeGeometries(parts[role]), this.thMats[role], { cast: true, receive: role === 'base' });
      m.userData.keepShadow = true;
      this.thMeshes[role] = m;
      t.add(m);
    }
  }

  setEraMaterials(mats) {
    this.thMeshes.base.material = mats.dais;
    this.thMeshes.body.material = mats.frame;
    this.thMeshes.trim.material = mats.trim;
  }

  buildBody() {
    if (HUMAN.on) { buildHumanBody(this, { glowTexture }); return; } // גוף אנושי — מאחורי דגל כבוי (הדמיה)
    const b = new THREE.Group();
    this.body = b;
    this.group.add(b);
    const cloth = std(0x3a3448, 0.85);
    // חומרים פרטיים לכל דמות — כדי שלכל בוט יהיה גוון עור, שיער ובגד משלו
    this.skinMat = SKIN.clone(); this.hairMat = std(0x3a2418, 0.9); this.clothMat = cloth;
    const skin = this.skinMat;
    this.hips = new THREE.Group(); b.add(this.hips);
    this.hips.add(mesh(G.sph(0.17, 12, 10), cloth, { scale: [1, 0.6, 0.9] }));
    this.legs = [-1, 1].map((s) => {
      const thigh = new THREE.Group(); thigh.position.set(s * 0.1, -0.02, 0);
      thigh.add(mesh(G.cyl(0.07, 0.065, 0.45, 8), cloth, { pos: [0, -0.225, 0], cast: true }));
      const knee = new THREE.Group(); knee.position.y = -0.45; thigh.add(knee);
      knee.add(mesh(G.cyl(0.06, 0.05, 0.42, 8), cloth, { pos: [0, -0.21, 0], cast: true }));
      knee.add(mesh(G.box(0.1, 0.07, 0.2), std(0x2a1a10, 0.6), { pos: [0, -0.43, 0.04] }));
      this.hips.add(thigh);
      return { thigh, knee };
    });
    this.torso = new THREE.Group(); this.torso.position.y = 0.05; this.hips.add(this.torso);
    this.torsoBase = mesh(G.capsule(0.16, 0.28, 4, 12), cloth, { pos: [0, 0.22, 0], cast: true });
    this.torso.add(this.torsoBase);
    this.neck = new THREE.Group(); this.neck.position.y = 0.5; this.torso.add(this.neck);
    this.neck.add(mesh(G.cyl(0.05, 0.06, 0.08, 8), skin, {}));
    this.head = new THREE.Group(); this.head.position.y = 0.17; this.neck.add(this.head);
    this.head.add(mesh(G.sph(0.15, 18, 14), skin, { scale: [0.95, 1.08, 1], cast: true }));
    // פנים: לבן העין, אישון, ברק, גבות, אף ופה מחייך — דמות חיה ולא בובת תצוגה
    const eyeW = std(0xf4efe6, 0.35), eyeP = std(0x2a1a14, 0.25), brow = this.hairMat || std(0x3a2418, 0.9);
    const glint = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
    // החלקים של שתי העיניים ממוזגים לפי חומר (4 רשתות במקום 8)
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
    const bake = (geo, pos, scale = [1, 1, 1], rot = [0, 0, 0]) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); return g.applyMatrix4(M4.compose(P3.set(...pos), Q.setFromEuler(E.set(...rot)), S3.set(...scale))); };
    const face = { w: [], p: [], g: [], b: [] };
    for (const s of [-1, 1]) {
      face.w.push(bake(G.sph(0.03, 12, 10), [s * 0.052, 0.025, 0.122], [1, 1.15, 0.6]));
      face.p.push(bake(G.sph(0.018, 10, 8), [s * 0.052, 0.022, 0.138]));
      face.g.push(bake(G.sph(0.006, 6, 5), [s * 0.052 + 0.006, 0.03, 0.153]));
      face.b.push(bake(G.box(0.045, 0.011, 0.012), [s * 0.054, 0.068, 0.132], [1, 1, 1], [0, 0, s * -0.18]));
    }
    for (const [k, mat] of [['w', eyeW], ['p', eyeP], ['g', glint], ['b', brow]]) this.head.add(new THREE.Mesh(mergeGeometries(face[k]), mat));
    this.head.add(mesh(G.sph(0.022, 10, 8), skin, { pos: [0, -0.012, 0.15], scale: [0.9, 1, 1] }));
    this.head.add(mesh(G.torus(0.028, 0.006, 6, 12, Math.PI), std(0x8a3a34, 0.6), { pos: [0, -0.05, 0.133], rot: [0, 0, Math.PI] }));
    this.head.add(mesh(G.sph(0.12, 12, 10), this.hairMat, { pos: [0, 0.04, -0.04], scale: [1.05, 1, 1.05] }));
    this.headSlot = new THREE.Group(); this.headSlot.position.y = 0.07; this.head.add(this.headSlot);
    this.arms = [-1, 1].map((s) => {
      const sh = new THREE.Group(); sh.position.set(s * 0.21, 0.42, 0);
      sh.add(mesh(G.cyl(0.05, 0.045, 0.3, 8), cloth, { pos: [0, -0.15, 0], cast: true }));
      const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
      el.add(mesh(G.cyl(0.045, 0.04, 0.28, 8), cloth, { pos: [0, -0.14, 0], cast: true }));
      const hand = new THREE.Group(); hand.position.y = -0.3; el.add(hand);
      hand.add(mesh(G.sph(0.045, 8, 6), skin, {}));
      this.torso.add(sh);
      return { sh, el, hand, s };
    });
    this.weaponHandSlot = new THREE.Group();
    this.weaponHandSlot.rotation.x = Math.PI / 2;
    this.arms[1].hand.add(this.weaponHandSlot);
    this.bodyArmorSlot = new THREE.Group(); this.torso.add(this.bodyArmorSlot);
    this.hipArmorSlot = new THREE.Group(); this.hips.add(this.hipArmorSlot);
    this.auraSlot = new THREE.Group(); this.group.add(this.auraSlot);
    this.auraPulse = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd36a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.auraPulse.position.y = 1.0; this.auraPulse.scale.setScalar(2.6);
    this.group.add(this.auraPulse);
  }

  /** מראה: { skin, hair, cloth } (צבעים hex) — null = ברירת מחדל */
  setLook(look = {}) {
    this.skinMat.color.setHex(look.skin ?? 0xd9a77a);
    this.hairMat.color.setHex(look.hair ?? 0x3a2418);
    this.lookCloth = look.cloth ?? 0x3a3448;
    this.dyeSleeves();
    // תסרוקת (בגוף האנושי): look.style, או לפי צבע השיער — כך לכל בוט תסרוקת קבועה משלו
    if (this.hairStyles) { const st = look.style ?? (look.hair == null ? 0 : ((look.hair >> 3) + (look.skin ?? 0)) % 3); this.hairStyles.forEach((m, i) => { if (m) m.visible = i === st; }); }
  }

  /** השרוולים בצבע הבגד שלובשים, כדי שהזרוע תיראה חלק ממנו ולא חלק אחר */
  dyeSleeves() { this.clothMat.color.setHex(SLEEVE[this.items.armor?.id] ?? this.items.armor?.w.sleeve ?? this.lookCloth ?? 0x3a3448); }

  /** loadout: {head, armor, weapon, aura}; instant = בלי אנימציה (לתמונות ממוזערות) */
  setLoadout(loadout, { instant = false } = {}) {
    for (const slot of ['head', 'armor', 'weapon', 'aura']) {
      const id = loadout[slot];
      if (this.items[slot]?.id === id) continue;
      this.equip(slot, id, instant);
    }
    this.setThrone(loadout.throne || '', instant);
  }

  /** הכס: המלכותי (לפי העידן) או כס שקנו, שהוא רשת אחת משלו */
  setThrone(id, instant = false) {
    const next = hasThrone(id) ? id : '';
    if (next === (this.throneId || '')) return;
    this.throneId = next;
    if (this.seat) { this.throne.remove(this.seat); freeOwn(this.seat); this.seat = null; }
    for (const m of Object.values(this.thMeshes)) m.visible = !next;
    if (!next) return;
    const { solid, glow } = buildThroneGeo(next), g = new THREE.Group(), m = new THREE.Mesh(solid, SEAT_SOLID);
    m.castShadow = m.receiveShadow = true; m.userData.keepShadow = true; g.add(m); if (glow) g.add(new THREE.Mesh(glow, MONUMENT_GLOW));
    this.seat = g; this.throne.add(g);
    if (!instant) { g.scale.setScalar(0.9); gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'back.out(2)' }); }
  }

  equip(slot, id, instant = false) {
    const prev = this.items[slot];
    if (prev) prev.objects.forEach((o) => { o.parent?.remove(o); freeOwn(o); });
    const w = buildWearable(id);
    const objects = [];
    const attach = (obj, parent) => { if (!obj) return; addCharacterRim(obj); parent.add(obj); objects.push(obj); if (instant) return; obj.scale.setScalar(0.01); gsap.to(obj.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'back.out(2)' }); };
    if (slot === 'head') attach(w.head, this.headSlot);
    if (slot === 'armor') { attach(w.torso, this.bodyArmorSlot); attach(w.hips, this.hipArmorSlot); this.torsoBase.visible = !w.torso; }
    if (slot === 'weapon') attach(w.hand, this.weaponHandSlot);
    if (slot === 'aura') attach(w.aura, this.auraSlot);
    this.items[slot] = { id, objects, w };
    if (slot === 'armor') this.dyeSleeves();
    if (instant) return;
    const p = this.group.getWorldPosition(new THREE.Vector3());
    this.fx?.sparkle([p.x, p.y + 1.2, p.z], 16);
  }

  place(x, z, facing) {
    this.group.position.set(x, 0, z);
    this.group.rotation.set(0, facing, 0);
    this.group.userData.facing = facing;
  }

  lookAt(world) { if (world) this.lookTarget.copy(world); }

  applyPose() {
    const s = this.pose.stand;
    // ישיבה → עמידה
    this.hips.position.set(0, 0.6 + s * 0.38, 0.02 - s * 0.05);
    this.legs.forEach(({ thigh, knee }) => { thigh.rotation.x = -Math.PI / 2 * (1 - s); knee.rotation.x = Math.PI / 2 * (1 - s); });
    this.arms.forEach(({ sh, el, s: side }) => {
      if (this.armOverride) return;
      sh.rotation.set(-0.35 * (1 - s) - 0.1, 0, side * 0.12);
      el.rotation.set(-0.9 * (1 - s) - 0.3, 0, 0);
    });
  }

  setPose(stand, dur = 0.6) { gsap.to(this.pose, { stand, duration: dur, ease: 'power2.inOut', onUpdate: () => this.applyPose() }); }

  command() {
    const arm = this.arms[1];
    this.armOverride = true;
    gsap.killTweensOf([arm.sh.rotation, arm.el.rotation]);
    const tl = gsap.timeline({ onComplete: () => { this.armOverride = false; this.applyPose(); } });
    tl.to(arm.sh.rotation, { x: -1.7, z: 0.1, duration: 0.25, ease: 'power2.out' });
    tl.to(arm.el.rotation, { x: -0.1, duration: 0.25 }, 0);
    tl.to(arm.sh.rotation, { x: -0.45, duration: 0.5, ease: 'power2.inOut' }, 0.7);
    tl.to(arm.el.rotation, { x: -1.2, duration: 0.5 }, 0.7);
  }

  check() {
    this.setPose(1, 0.45);
    this.auraPulse.material.color.set(0xffd36a);
    gsap.fromTo(this.auraPulse.material, { opacity: 0.9 }, { opacity: 0, duration: 1.2, ease: 'power2.out' });
    gsap.fromTo(this.auraPulse.scale, { x: 1, y: 1, z: 1 }, { x: 3.4, y: 3.4, z: 3.4, duration: 1.2, ease: 'power2.out' });
    this.command();
    clearTimeout(this._sitT);
    this._sitT = setTimeout(() => { if (this.state === 'idle') this.setPose(0, 0.7); }, 1800);
  }

  victory() {
    this.state = 'victory';
    this.setPose(1, 0.5);
    const arm = this.arms[1], arm2 = this.arms[0];
    this.armOverride = true;
    gsap.killTweensOf([arm.sh.rotation, arm.el.rotation, arm2.sh.rotation]);
    gsap.to(arm.sh.rotation, { x: -2.9, duration: 0.4, ease: 'back.out(2)' });
    gsap.to(arm.el.rotation, { x: 0, duration: 0.4 });
    gsap.to(arm2.sh.rotation, { x: -2.4, z: -0.4, duration: 0.5, delay: 0.2 });
    this.danceTl = gsap.timeline({ repeat: -1, delay: 0.5 });
    this.danceTl.to(this.body.position, { y: 0.12, duration: 0.25, ease: 'power2.out' });
    this.danceTl.to(this.body.position, { y: 0, duration: 0.25, ease: 'power2.in' });
    const p = this.group.getWorldPosition(new THREE.Vector3());
    this.fx?.sparkle([p.x, p.y + 2, p.z], 40);
  }

  defeat() {
    this.state = 'defeat';
    gsap.to(this.head.rotation, { x: 0.6, duration: 0.9 });
    gsap.to(this.torso.rotation, { x: 0.3, duration: 0.9 });
  }

  /** כניעה: דגל לבן קטן ביד השמאלית, היד מורמת ומנופפת, והבד מתנופף ברוח (עד reset) */
  surrender() {
    this.state = 'surrender';
    this.setPose(1, 0.4);
    const arm = this.arms[0];
    if (!this.flag) {
      const g = new THREE.Group();
      const pole = mesh(G.cyl(0.014, 0.018, 0.78, 8), new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 0.7 }), { pos: [0, 0.32, 0], cast: true });
      const knob = mesh(G.sph(0.03, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.3, metalness: 0.9 }), { pos: [0, 0.72, 0] });
      const geo = new THREE.PlaneGeometry(0.42, 0.28, 10, 5); geo.translate(0.21, 0, 0);
      const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.85, side: THREE.DoubleSide }));
      cloth.position.set(0.012, 0.56, 0); cloth.castShadow = true; cloth.userData.live = true;
      g.add(pole, knob, cloth);
      g.rotation.x = Math.PI; // היד מורמת: העמוד פונה למעלה
      this.flag = { g, geo, base: geo.attributes.position.array.slice() };
    }
    this.flag.g.scale.setScalar(0.01);
    arm.hand.add(this.flag.g);
    gsap.to(this.flag.g.scale, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'back.out(2)' });
    this.armOverride = true;
    gsap.killTweensOf([arm.sh.rotation, arm.el.rotation]);
    gsap.to(arm.sh.rotation, { x: -2.95, z: -0.15, duration: 0.45, ease: 'power2.out' });
    gsap.to(arm.el.rotation, { x: 0, duration: 0.45 });
    // נפנוף: הכתף מתנדנדת מצד לצד
    this.waveTl = gsap.timeline({ repeat: -1, yoyo: true, delay: 0.45 });
    this.waveTl.to(arm.sh.rotation, { z: -0.5, duration: 0.32, ease: 'sine.inOut' });
    gsap.to(this.head.rotation, { x: 0.35, duration: 0.8, delay: 0.2 });
  }

  emote(kind) {
    if (kind === 'crown' || kind === 'thumb') this.command();
    else if (kind === 'laugh') gsap.to(this.body.position, { y: 0.1, duration: 0.12, yoyo: true, repeat: 5 });
    else if (kind === 'angry') gsap.fromTo(this.head.rotation, { y: -0.3 }, { y: 0.3, duration: 0.1, yoyo: true, repeat: 5, onComplete: () => { this.head.rotation.y = 0; } });
    else if (kind === 'handshake') this.check();
    else gsap.to(this.head.rotation, { x: -0.25, duration: 0.2, yoyo: true, repeat: 1 });
  }

  reset() {
    this.state = 'idle';
    if (this.waveTl) { this.waveTl.kill(); this.waveTl = null; }
    if (this.flag?.g.parent) this.flag.g.parent.remove(this.flag.g);
    if (this.danceTl) { this.danceTl.kill(); this.danceTl = null; }
    this.armOverride = false;
    gsap.to(this.body.position, { y: 0, duration: 0.3 });
    gsap.to(this.head.rotation, { x: 0, y: 0, duration: 0.4 });
    gsap.to(this.torso.rotation, { x: 0, duration: 0.4 });
    this.setPose(0, 0.6);
  }

  update(dt, t) {
    this.time += dt;
    const tt = this.time;
    if (this.state !== 'defeat') this.torso.scale.y = 1 + Math.sin(tt * 1.8) * 0.015;
    const local = this.group.worldToLocal(this.lookTarget.clone());
    const yaw = Math.max(-0.8, Math.min(0.8, Math.atan2(local.x, local.z)));
    if (!gsap.isTweening(this.head.rotation) && this.state !== 'defeat') this.head.rotation.y += (yaw * 0.7 - this.head.rotation.y) * Math.min(1, dt * 2.5);
    if (!this.armOverride) this.arms[1].sh.rotation.z = 0.12 + Math.sin(tt * 1.3) * 0.04;
    if (this.flag?.g.parent) {
      // הבד מתנופף: גלים לאורך הבד, חזקים יותר בקצה החופשי
      const pos = this.flag.geo.attributes.position, b = this.flag.base;
      for (let i = 0; i < pos.count; i++) {
        const x = b[i * 3], y = b[i * 3 + 1];
        pos.setZ(i, Math.sin(x * 14 - tt * 9 + y * 4) * 0.035 * (x / 0.42));
      }
      pos.needsUpdate = true;
      this.flag.geo.computeVertexNormals();
    }
    Object.values(this.items).forEach((it) => {
      it.w.update?.(dt, tt);
      const P = it.w.particles;
      if (P && Math.random() < dt * P.rate) {
        const p = this.group.getWorldPosition(new THREE.Vector3());
        this.fx.add.emit({ count: 1, pos: [p.x, p.y + (P.ring ? 0.3 : 0.6), p.z], ring: P.ring ? [P.ring * 0.8, P.ring * 1.1] : undefined, spread: P.ring ? [0, 0.1, 0] : [0.35, 0.5, 0.35], vel: [0, 0.9, 0], velSpread: [0.15, 0.3, 0.15], color: P.color, size: [0.05, 0.12], life: [0.8, 1.6] });
      }
      if (it.w.electric && Math.random() < dt * 3) {
        const p = it.w.sparkleAt.getWorldPosition(new THREE.Vector3());
        this.fx.energy([p.x, p.y, p.z], 6, [0x9ffcff, 0xffffff, 0x33f0ff]);
      }
      if (it.w.sparkleAt && !it.w.electric && Math.random() < dt * 1.5) {
        const p = it.w.sparkleAt.getWorldPosition(new THREE.Vector3());
        this.fx.sparkle([p.x, p.y, p.z], 3, [0xffffff, 0x9ad8ff], 0.05);
      }
    });
  }
}
