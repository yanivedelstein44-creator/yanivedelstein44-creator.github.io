/**
 * הלוח התלת-ממדי: במה, מסגרת, משבצות, קואורדינטות, כלים, סימונים פועמים,
 * בחירה במגע/מקלדת, קפיצות פרבוליות (GSAP), החלפת חומרים בגל הלם ומט קולנועי.
 */
import { boardMaterials, pieceStyle } from './SetPieces.js';
import { layer, LAYER, noPoints } from './Surfaces.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import gsap from 'gsap';
import { createPiece, applyPieceMaterials, PIECE_HEIGHT } from './PieceFactory.js';
import { eraMaterials } from './Materials.js';
import { PieceReadability } from './PieceReadability.js';
import { PieceBatcher, HIDDEN_LAYER } from './PieceBatcher.js';
import { drawnTexture, glowTexture, mesh, G } from './kit.js';

export const BOARD_TOP = 0.36;
const FILES = 'abcdefgh';

export function squareToXZ(sq) {
  const f = sq.charCodeAt(0) - 97, r = sq.charCodeAt(1) - 49;
  return [f - 3.5, 3.5 - r];
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** מאטקאפ אוניקס (תאורה אפויה) — שחור מבריק עקבי בכל אי ובכל אקלים, זול למובייל */
function onyxMatcap() {
  return drawnTexture('onyxMatcap', 256, (ctx, s) => {
    const rg = (x, y, r, stops) => {
      const g = ctx.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s);
      stops.forEach(([o, c]) => g.addColorStop(o, c));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    };
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, s, s);
    rg(0.5, 0.5, 0.5, [[0, '#141217'], [0.7, '#0a090c'], [0.9, '#2a2830'], [1, '#56525e']]);
    rg(0.6, 0.9, 0.32, [[0, 'rgba(170,170,190,0.2)'], [1, 'rgba(170,170,190,0)']]);
    rg(0.37, 0.3, 0.34, [[0, 'rgba(255,255,255,0.5)'], [0.45, 'rgba(255,255,255,0.14)'], [1, 'rgba(255,255,255,0)']]);
    rg(0.35, 0.27, 0.08, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]);
  });
}

/** נצנוץ ארבע-קרני (כוכב אור) לטבעת הבחירה */
function glintTexture() {
  return drawnTexture('onyxGlint', 128, (ctx, s) => {
    const c = s / 2;
    const core = ctx.createRadialGradient(c, c, 0, c, c, c * 0.42);
    core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(0.35, 'rgba(240,244,255,0.55)'); core.addColorStop(1, 'rgba(230,236,255,0)');
    ctx.fillStyle = core; ctx.fillRect(0, 0, s, s);
    ctx.translate(c, c);
    const rays = ctx.createRadialGradient(0, 0, 0, 0, 0, c);
    rays.addColorStop(0, 'rgba(255,255,255,1)'); rays.addColorStop(0.45, 'rgba(240,244,255,0.4)'); rays.addColorStop(1, 'rgba(230,236,255,0)');
    ctx.fillStyle = rays;
    for (let k = 0; k < 2; k++) {
      ctx.beginPath(); ctx.moveTo(-c, 0); ctx.lineTo(0, -c * 0.075); ctx.lineTo(c, 0); ctx.lineTo(0, c * 0.075); ctx.closePath(); ctx.fill();
      ctx.rotate(Math.PI / 2);
    }
  });
}

export class ChessBoard3D {
  constructor(sceneMgr, fx) {
    this.sm = sceneMgr;
    this.fx = fx;
    this.group = new THREE.Group();
    sceneMgr.world.add(this.group);
    this.pieces = new Map(); // square → piece group
    this.squares = [];
    this.eraKey = 'stone';
    this.pieceSet = '';
    this.mats = eraMaterials('stone');
    this.markers = [];
    this.time = 0;
    this.buildBoard();
    this.buildHighlights();
    // קריאוּת הכלים: קו מתאר, צל מגע, שמנת/אור שוליים (PieceReadability.js)
    this.readability = new PieceReadability(this.group, sceneMgr, BOARD_TOP);
    this.readability.setBoard(this.mats);
    sceneMgr.onUpdate((dt, t) => this.update(dt, t));
  }

  // ---------- בנייה ----------
  buildBoard() {
    const m = this.mats;
    const dais = new THREE.ExtrudeGeometry(roundedRect(11.2, 11.2, 0.9), { depth: 0.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 3 });
    dais.rotateX(-Math.PI / 2);
    this.dais = mesh(dais, m.dais, { pos: [0, 0.02, 0], receive: true, cast: true });
    const frameShape = roundedRect(9.6, 9.6, 0.35);
    const hole = new THREE.Path();
    hole.moveTo(-4, -4); hole.lineTo(4, -4); hole.lineTo(4, 4); hole.lineTo(-4, 4); hole.lineTo(-4, -4);
    frameShape.holes.push(hole);
    const frameGeo = new THREE.ExtrudeGeometry(frameShape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 });
    frameGeo.rotateX(-Math.PI / 2);
    this.frame = mesh(frameGeo, m.frame, { pos: [0, 0.2, 0], receive: true, cast: true });
    const trimShape = roundedRect(8.24, 8.24, 0.05);
    const th = new THREE.Path();
    th.moveTo(-4, -4); th.lineTo(4, -4); th.lineTo(4, 4); th.lineTo(-4, 4); th.lineTo(-4, -4);
    trimShape.holes.push(th);
    const trimGeo = new THREE.ExtrudeGeometry(trimShape, { depth: 0.03, bevelEnabled: false });
    trimGeo.rotateX(-Math.PI / 2);
    this.trim = mesh(trimGeo, m.trim, { pos: [0, BOARD_TOP + 0.005, 0] });
    this.group.add(this.dais, this.frame, this.trim);

    const sqGeo = new THREE.BoxGeometry(1, 0.1, 1);
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const light = (r + f) % 2 === 1;
        const sq = FILES[f] + (r + 1);
        const s = mesh(sqGeo, light ? m.light : m.dark, { pos: [f - 3.5, BOARD_TOP - 0.05, 3.5 - r], receive: true });
        s.userData = { square: sq, light };
        // גיוון טקסטורה בין משבצות (סיבוב 90°)
        s.rotation.y = ((f * 7 + r * 3) % 4) * (Math.PI / 2);
        this.squares.push(s);
        this.group.add(s);
      }
    }
    // ביצועים: המשבצות מצוירות כשתי רשתות ממוזגות (בהירות / כהות) במקום 64. המשבצות הבודדות נשארות
    // מוסתרות, לבחירת משבצת (raycast לא תלוי בנראות) ולגל ההחלפה בין עידנים (אז הן מוצגות זמנית).
    this.sqMerged = {};
    for (const light of [true, false]) {
      const parts = this.squares.filter((s) => s.userData.light === light).map((s) => { s.updateMatrix(); return sqGeo.clone().applyMatrix4(s.matrix); });
      const geo = mergeGeometries(parts); parts.forEach((g) => g.dispose());
      const mm = mesh(geo, light ? m.light : m.dark, { receive: true });
      mm.raycast = () => {};
      this.sqMerged[light ? 'light' : 'dark'] = mm;
      this.group.add(mm);
    }
    this.setSquaresMerged(true);
    this.buildLabels();
  }

  /** on: שתי הרשתות הממוזגות מוצגות (רגיל). off: המשבצות הבודדות מוצגות (בזמן גל החלפת עידן) */
  setSquaresMerged(on) {
    this.sqMerged.light.visible = this.sqMerged.dark.visible = on;
    for (const s of this.squares) s.visible = !on;
  }

  buildLabels() {
    const tex = (txtArr, key) => drawnTexture(key, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.font = '700 40px Rubik, Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,240,200,0.95)';
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4;
      txtArr.forEach((t, i) => ctx.fillText(t, ((i + 0.5) / 8) * w, h / 2));
    }, { h: 64 });
    const files = tex(FILES.split(''), 'lblFiles');
    const ranks = tex(['1', '2', '3', '4', '5', '6', '7', '8'], 'lblRanks');
    const mat = (t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.8 });
    const fm = mat(files), rm = mat(ranks);
    const geo = new THREE.PlaneGeometry(8, 1);
    const y = 0.385;
    const mk = (m, pos, rotZ) => { const p = new THREE.Mesh(geo, m); p.rotation.set(-Math.PI / 2, 0, rotZ); p.position.set(...pos); p.scale.set(1, 0.4, 1); this.group.add(p); return p; };
    this.labels = [
      mk(fm, [0, y, 4.42], 0), mk(fm, [0, y, -4.42], Math.PI),
      mk(rm, [-4.42, y, 0], -Math.PI / 2), mk(rm, [4.42, y, 0], Math.PI / 2),
    ];
  }

  buildHighlights() {
    const ringTex = glowTexture('ringGlow', 'rgba(255,255,255,1)');
    // סימונים יוקרתיים מאוניקס שחור מבריק — בולטים על כל לוח
    this.markBlack = new THREE.MeshMatcapMaterial({ matcap: onyxMatcap() });
    this.markGem = new THREE.MeshMatcapMaterial({ matcap: onyxMatcap(), flatShading: true });
    // טבעת הבחירה: "בזל" של שעון יוקרה — רצועת אוניקס עם שני רכסים מלוטשים, ארבעה יהלומים שחורים ונצנוץ שמקיף
    this.selRing = new THREE.Group();
    this.selRing.add(
      new THREE.Mesh(G.torus(0.43, 0.052, 14, 72), this.markBlack),
      new THREE.Mesh(G.torus(0.492, 0.02, 8, 80), this.markBlack),
      new THREE.Mesh(G.torus(0.367, 0.012, 8, 72), this.markBlack),
    );
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, big = k % 2 === 0;
      const st = big
        ? mesh(G.octa(0.078), this.markGem, { pos: [Math.cos(a) * 0.43, Math.sin(a) * 0.43, -0.055], rot: [0, 0, a], scale: [1, 0.7, 0.6] })
        : mesh(G.sph(0.026, 10, 8), this.markBlack, { pos: [Math.cos(a) * 0.43, Math.sin(a) * 0.43, -0.05] });
      this.selRing.add(st);
    }
    this.selGlint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTexture(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    this.selGlint.position.set(0.492, 0, -0.02);
    this.selRing.add(this.selGlint);
    this.selRing.rotation.x = Math.PI / 2;
    this.selRing.visible = false;
    this.selGlow = new THREE.Mesh(G.plane(1.4, 1.4), new THREE.MeshBasicMaterial({ map: ringTex, color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
    this.selGlow.rotation.x = -Math.PI / 2;
    this.selGlow.visible = false;
    this.group.add(this.selRing, this.selGlow);

    // נקודות מהלך: מטבע אוניקס עם שפה מוגבהת ויהלום שחור קטן במרכז
    this.moveCoin = G.lathe('luxCoin2', [[0, 0], [0.19, 0], [0.204, 0.009], [0.204, 0.03], [0.19, 0.042], [0.13, 0.047], [0, 0.047]], 48);
    this.moveRim = G.torus(0.205, 0.026, 10, 56);
    this.moveGem = G.octa(0.068);
    this.moveShadow = new THREE.MeshBasicMaterial({ map: ringTex, color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false });
    this.capMat = new THREE.MeshStandardMaterial({ color: 0xff3b4e, emissive: 0xe0102a, emissiveIntensity: 1.8, transparent: true, opacity: 0.95, roughness: 0.3 });
    this.capGeo = new THREE.TorusGeometry(0.44, 0.045, 8, 48);

    const tint = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
    // סימון המהלך האחרון צובע את המשבצת (ולא מוסיף אור): נראה גם על משבצת לבנה
    const wash = (o) => new THREE.MeshBasicMaterial({ color: 0xf0a818, transparent: true, opacity: o, depthWrite: false, toneMapped: false });
    this.lastFrom = mesh(G.plane(0.98, 0.98), wash(0.36), { rot: [-Math.PI / 2, 0, 0] });
    this.lastTo = mesh(G.plane(0.98, 0.98), wash(0.52), { rot: [-Math.PI / 2, 0, 0] });
    this.lastFrom.visible = this.lastTo.visible = false;
    this.checkGlow = mesh(G.plane(1.8, 1.8), new THREE.MeshBasicMaterial({ map: ringTex, color: 0xff2030, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), { rot: [-Math.PI / 2, 0, 0] });
    this.checkGlow.visible = false;
    this.cursor = mesh(new THREE.RingGeometry(0.42, 0.49, 4, 1), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.95, depthWrite: false }), { rot: [-Math.PI / 2, 0, Math.PI / 4] });
    this.cursor.visible = false;
    this.hintFrom = mesh(G.plane(1, 1), tint(0x5ab8ff, 0.5), { rot: [-Math.PI / 2, 0, 0] });
    this.hintTo = mesh(G.plane(1, 1), tint(0x5ab8ff, 0.7), { rot: [-Math.PI / 2, 0, 0] });
    this.hintFrom.visible = this.hintTo.visible = false;
    this.group.add(this.lastFrom, this.lastTo, this.checkGlow, this.cursor, this.hintFrom, this.hintTo);
  }

  // ---------- כלים ----------
  matsFor(color) { const look = this.readability.look(this.mats); return color === 'w' ? look.white : look.black; }

  /** ניגודיות הכלים: 'off' (מראה מקורי) | 'normal' (A) | 'plus' (A+, ברירת המחדל) | 'high' (B). מוחל מיד על כל הכלים */
  setPieceContrast(mode = 'plus') {
    this.readability.setMode(mode);
    if (this.selected) this.selGlow.visible = mode === 'off';
    this.readability.setBoard(this.pendingMats || this.mats);
    for (const p of this.pieces.values()) this.applyPieceLook(p, this.pendingMats && this.morphDone?.has(p) ? this.pendingMats : this.mats);
  }
  get pieceContrast() { return this.readability.mode; }

  setPosition(boardArray) {
    for (const p of this.pieces.values()) this.group.remove(p);
    this.pieces.clear();
    for (const row of boardArray) {
      for (const cell of row) {
        if (!cell) continue;
        this.spawnPiece(cell.type, cell.color, cell.square);
      }
    }
  }

  /** מחליף מראה של כלי קיים לפי ערכת חומרים */
  applyPieceLook(p, set) {
    const look = this.readability.look(set);
    applyPieceMaterials(p, p.userData.color === 'w' ? look.white : look.black);
  }

  spawnPiece(type, color, square, mats = this.matsFor(color)) {
    const p = createPiece(type, color, mats, this.pieceSet);
    if (!this.batcher) { this.batcher = new PieceBatcher(this.sm.scene); this.sm.raycaster.layers.enable(HIDDEN_LAYER); }
    p.children.forEach((m) => PieceBatcher.adopt(m));
    const [x, z] = squareToXZ(square);
    p.position.set(x, BOARD_TOP, z);
    p.userData.square = square;
    this.group.add(p);
    this.pieces.set(square, p);
    this.readability.attach(p);
    return p;
  }

  pieceAt(sq) { return this.pieces.get(sq); }

  // ---------- בחירה וסימונים ----------
  select(square, moves) {
    this.clearSelection();
    const p = this.pieces.get(square);
    if (!p) return;
    this.selected = square;
    const [x, z] = squareToXZ(square);
    gsap.to(p.position, { y: BOARD_TOP + 0.28, duration: 0.22, ease: 'back.out(2)' });
    this.selRing.position.set(x, BOARD_TOP + 0.03, z);
    this.selGlow.position.set(x, BOARD_TOP + 0.02, z);
    this.selRing.visible = true;
    // במצבי הקריאוּת צל המגע של הכלי הנבחר מתחזק ומחליף את העיגול השחור
    this.readability.setSelected(p);
    this.selGlow.visible = this.readability.mode === 'off';
    this.selRing.scale.setScalar(0.4);
    gsap.to(this.selRing.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'back.out(2)' });
    for (const mv of moves) {
      const [mx, mz] = squareToXZ(mv.to);
      const isCap = !!mv.captured;
      const g = new THREE.Group();
      let gem = null;
      if (isCap) {
        g.add(mesh(this.capGeo, this.capMat, { rot: [Math.PI / 2, 0, 0] }));
      } else {
        g.add(mesh(G.plane(0.7, 0.7), this.moveShadow, { pos: [0, -0.012, 0], rot: [-Math.PI / 2, 0, 0] }));
        g.add(mesh(this.moveCoin, this.markBlack));
        g.add(mesh(this.moveRim, this.markBlack, { pos: [0, 0.022, 0], rot: [Math.PI / 2, 0, 0] }));
        gem = mesh(this.moveGem, this.markGem, { pos: [0, 0.062, 0], scale: [1, 0.6, 1] });
        g.add(gem);
      }
      g.position.set(mx, BOARD_TOP + 0.03, mz);
      g.userData = { square: mv.to, cap: isCap, phase: Math.random() * 0.5, gem };
      g.scale.setScalar(0.01);
      gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 0.25, delay: 0.02 * this.markers.length, ease: 'back.out(2.5)' });
      this.group.add(g);
      this.markers.push(g);
    }
  }

  clearSelection() {
    if (this.selected) {
      const p = this.pieces.get(this.selected);
      if (p) gsap.to(p.position, { y: BOARD_TOP, duration: 0.18, ease: 'power2.out' });
    }
    this.selected = null;
    this.readability.setSelected(null);
    this.selRing.visible = this.selGlow.visible = false;
    this.clearMarkers();
  }

  clearMarkers() {
    this.markers.forEach((m) => this.group.remove(m));
    this.markers = [];
  }

  /** משוב "מהלך לא חוקי" — ניעור הכלי הנבחר */
  shakeSelected() {
    const p = this.selected && this.pieces.get(this.selected);
    if (!p) return;
    const x0 = squareToXZ(this.selected)[0];
    gsap.fromTo(p.position, { x: x0 - 0.06 }, { x: x0, duration: 0.35, ease: 'elastic.out(1.4, 0.25)' });
  }

  setLastMove(from, to) {
    if (!from) { this.lastFrom.visible = this.lastTo.visible = false; return; }
    const [fx, fz] = squareToXZ(from), [tx, tz] = squareToXZ(to);
    this.lastFrom.position.set(fx, BOARD_TOP + 0.012, fz);
    this.lastTo.position.set(tx, BOARD_TOP + 0.012, tz);
    this.lastFrom.visible = this.lastTo.visible = true;
  }

  setCheck(square) {
    if (!square) { this.checkGlow.visible = false; return; }
    const [x, z] = squareToXZ(square);
    this.checkGlow.position.set(x, BOARD_TOP + 0.02, z);
    this.checkGlow.visible = true;
  }

  setCursor(square) {
    if (!square) { this.cursor.visible = false; return; }
    const [x, z] = squareToXZ(square);
    this.cursor.position.set(x, BOARD_TOP + 0.02, z);
    this.cursor.visible = true;
  }

  showHint(from, to) {
    const [fx, fz] = squareToXZ(from), [tx, tz] = squareToXZ(to);
    this.hintFrom.position.set(fx, BOARD_TOP + 0.015, fz);
    this.hintTo.position.set(tx, BOARD_TOP + 0.015, tz);
    this.hintFrom.visible = this.hintTo.visible = true;
    this.fx.sparkle([tx, BOARD_TOP + 0.3, tz], 20, [0x9ad8ff, 0xffffff, 0x5ab8ff], 0.3);
    clearTimeout(this._hintT);
    this._hintT = setTimeout(() => { this.hintFrom.visible = this.hintTo.visible = false; }, 6000);
  }
  clearHint() { this.hintFrom.visible = this.hintTo.visible = false; }

  /** בחירת משבצת לפי נקודת מגע */
  pickSquare(clientX, clientY, prefer = null) {
    const objs = [...this.squares, ...this.pieces.values(), ...this.markers];
    const hits = this.sm.pick(clientX, clientY, objs);
    let first = null;
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.square) o = o.parent;
      if (!o || !o.userData.square) continue;
      const sq = o.userData.square;
      if (!first) first = sq;
      // עדיפות למשבצות רלוונטיות (יעדים חוקיים / כלים שאפשר להזיז) גם אם כלי גבוה מסתיר אותן
      if (prefer && prefer.has(sq)) return sq;
    }
    return first;
  }

  /** האם נקודת מגע על הלוח (כדי לא לסובב מצלמה) */
  hitsBoard(clientX, clientY) {
    const hits = this.sm.pick(clientX, clientY, [this.frame, ...this.squares, ...this.pieces.values()]);
    return hits.length > 0;
  }

  // ---------- תנועה ----------
  /**
   * מנפיש מהלך chess.js (verbose). מחזיר Promise כשהכלי נחת.
   * hooks: onLift, onLand(capture), onCapture(square)
   */
  animateMove(mv, hooks = {}, speed = 1) {
    const piece = this.pieces.get(mv.from);
    this.clearSelection();
    if (!piece) return Promise.resolve();
    const [fx, fz] = squareToXZ(mv.from), [tx, tz] = squareToXZ(mv.to);
    const dist = Math.hypot(tx - fx, tz - fz);
    const isKnight = mv.piece === 'n';
    const h = (isKnight ? 1.2 : 0.55) + dist * 0.1;
    const dur = (0.36 + dist * 0.035) / speed;
    let capSq = null;
    if (mv.captured) capSq = mv.flags.includes('e') ? mv.to[0] + mv.from[1] : mv.to;
    const victim = capSq ? this.pieces.get(capSq) : null;
    this.pieces.delete(mv.from);
    if (capSq) this.pieces.delete(capSq);
    this.pieces.set(mv.to, piece);
    piece.userData.square = mv.to;

    const startY = piece.position.y;
    const st = { t: 0 };
    hooks.onLift?.();
    const tl = gsap.timeline();
    tl.to(st, {
      t: 1, duration: dur, ease: 'power2.inOut',
      onUpdate: () => {
        const t = st.t;
        piece.position.x = fx + (tx - fx) * t;
        piece.position.z = fz + (tz - fz) * t;
        piece.position.y = startY + (BOARD_TOP - startY) * t + 4 * h * t * (1 - t);
        piece.rotation.z = Math.sin(t * Math.PI) * (isKnight ? 0.25 : 0.06) * (tx > fx ? -1 : 1);
      },
    });
    // מכה בכלי הנאכל ממש לפני הנחיתה
    if (victim) {
      tl.add(() => {
        hooks.onCapture?.(capSq);
        const [vx, vz] = squareToXZ(capSq);
        this.fx.dust([vx, BOARD_TOP + 0.1, vz], 22, 0xb8a68a, 1);
        if (!hooks.fx?.(vx, BOARD_TOP + 0.35, vz)) this.fx.sparkle([vx, BOARD_TOP + 0.5, vz], 18, [0xffffff, this.mats.glow, 0xffd060]);
        const away = new THREE.Vector3(vx - fx, 0, vz - fz).normalize();
        gsap.to(victim.position, { x: vx + away.x * 1.6, z: vz + away.z * 1.6, y: BOARD_TOP + 1.4, duration: 0.42, ease: 'power2.out' });
        gsap.to(victim.rotation, { x: away.z * 2.4, z: -away.x * 2.4, duration: 0.5 });
        gsap.to(victim.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.5, delay: 0.12, ease: 'power2.in', onComplete: () => this.group.remove(victim) });
      }, dur * 0.82);
    }
    tl.add(() => {
      piece.rotation.z = 0;
      hooks.onLand?.(!!victim);
      this.fx.dust([tx, BOARD_TOP + 0.05, tz], 8, 0xc8b89a, 0.6);
    });
    tl.to(piece.scale, { y: 0.88, x: 1.06, z: 1.06, duration: 0.07, ease: 'power1.out' });
    tl.to(piece.scale, { y: 1, x: 1, z: 1, duration: 0.25, ease: 'elastic.out(1.2, 0.4)' });

    // הצרחה: הזזת הצריח
    if (mv.flags.includes('k') || mv.flags.includes('q')) {
      const rank = mv.from[1];
      const rf = (mv.flags.includes('k') ? 'h' : 'a') + rank;
      const rt = (mv.flags.includes('k') ? 'f' : 'd') + rank;
      const rook = this.pieces.get(rf);
      if (rook) {
        this.pieces.delete(rf); this.pieces.set(rt, rook); rook.userData.square = rt;
        const [rx, rz] = squareToXZ(rt);
        // הצריח קופץ מעל המלך: קודם עולה כמעט במקום, עובר מעליו גבוה מספיק (מעל ראש המלך) ורק בסוף יורד.
        // מתחיל כשהמלך כבר כמעט נחת, כך שהם אף פעם לא חותכים זה את זה באוויר.
        const [rx0, rz0] = squareToXZ(rf);
        const sstep = (e0, e1, x) => { const u = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return u * u * (3 - 2 * u); };
        const clear = this.profileOf(piece).top + 0.22; // גובה ראש המלך + מרווח
        const rs = { t: 0 }, t0 = dur * 0.8, dr = dur * 1.2;
        tl.to(rs, { t: 1, duration: dr, ease: 'none', onUpdate: () => {
          const k = rs.t, pr = sstep(0.18, 0.86, k);
          rook.position.x = rx0 + (rx - rx0) * pr;
          rook.position.z = rz0 + (rz - rz0) * pr;
          rook.position.y = BOARD_TOP + clear * sstep(0, 0.3, k) * (1 - sstep(0.8, 1, k));
          rook.rotation.z = Math.sin(pr * Math.PI) * 0.08 * (rx > rx0 ? -1 : 1);
        }, onComplete: () => { rook.rotation.z = 0; } }, t0);
        tl.add(() => this.fx.dust([rx, BOARD_TOP + 0.05, rz], 10, 0xc8b89a, 0.7), t0 + dr);
        tl.to(rook.scale, { y: 0.88, x: 1.06, z: 1.06, duration: 0.07, ease: 'power1.out' }, t0 + dr);
        tl.to(rook.scale, { y: 1, x: 1, z: 1, duration: 0.25, ease: 'elastic.out(1.2, 0.4)' }, t0 + dr + 0.07);
      }
    }
    return new Promise((resolve) => {
      tl.add(() => {
        if (mv.promotion) this.promote(mv.to, mv.promotion, mv.color, { calm: this.sm?.reducedMotion });
        resolve();
      });
    });
  }

  /**
   * הכתרה: הרגלי מתמלא באור ונבלע בעמוד אור, והכלי החדש עולה מתוכו בסיבוב, עם טבעת ניצוצות.
   * calm = הפחתת תנועה (בלי עמוד ובלי סיבוב, רק החלפה רכה).
   */
  promote(square, type, color, { calm = false } = {}) {
    const old = this.pieces.get(square);
    const [x, z] = squareToXZ(square);
    const p = this.spawnPiece(type, color, square);
    p.scale.setScalar(0.01);
    if (calm) {
      if (old) this.group.remove(old);
      gsap.to(p.scale, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'power2.out' });
      return;
    }
    // עמוד אור (גליל פתוח, צבעוני ושקוף, שמתרחב ודועך) — חומר זוהר בלבד, לא אובייקט משחק
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 3.2, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.set(x, BOARD_TOP + 1.6, z);
    beam.scale.set(0.3, 0.05, 0.3);
    this.group.add(beam);
    const tl = gsap.timeline({ onComplete: () => { this.group.remove(beam); beam.geometry.dispose(); beam.material.dispose(); } });
    tl.to(beam.material, { opacity: 0.75, duration: 0.22 }, 0);
    tl.to(beam.scale, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'power2.out' }, 0);
    if (old) {
      // הרגלי "מתמלא" באור: מתנפח, עולה מעט ונבלע
      tl.to(old.position, { y: BOARD_TOP + 0.35, duration: 0.3, ease: 'power1.out' }, 0);
      tl.to(old.scale, { x: 1.15, y: 1.15, z: 1.15, duration: 0.25, ease: 'power1.out' }, 0);
      tl.to(old.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.2, ease: 'power2.in', onComplete: () => this.group.remove(old) }, 0.28);
    }
    tl.add(() => this.fx.sparkle([x, BOARD_TOP + 0.6, z], 70, [0xffffff, 0xffe08a, 0x9ad8ff], 0.5), 0.42);
    p.rotation.y = -Math.PI * 2;
    p.position.y = BOARD_TOP + 0.6;
    tl.to(p.scale, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)' }, 0.45);
    tl.to(p.rotation, { y: 0, duration: 0.7, ease: 'power3.out' }, 0.45);
    tl.to(p.position, { y: BOARD_TOP, duration: 0.5, ease: 'bounce.out' }, 0.6);
    tl.to(beam.material, { opacity: 0, duration: 0.55 }, 0.75);
    tl.to(beam.scale, { x: 1.6, z: 1.6, duration: 0.55 }, 0.75);
    for (let i = 0; i < 3; i++) tl.add(() => this.fx.energy([x, BOARD_TOP + 0.2 + i * 0.5, z], 10, [0xffe08a, 0xffffff, 0x9ad8ff]), 0.45 + i * 0.08);
  }

  // ---------- עידנים וסקינים ----------
  /** סדר עדיפות: סקין שהשחקן הלביש > לוח ייחודי של אי פרימיום > ערכת העידן */
  get matKey() { return this.skinKey || this.islandBoardKey || this.eraKey || 'stone'; }

  /** החלפת חומרים מיידית או בגל רדיאלי (radius מגיע מגל ההלם) */
  setEra(key, { instant = true } = {}) {
    this.eraKey = key;
    this.pendingMats = boardMaterials(this.matKey, this.pieceSet);
    if (instant) { this.mats = this.pendingMats; this.pendingMats = null; this.applyAll(); return; }
    this.setSquaresMerged(false);
    this.morphDone = new Set();
    this.readability.setBoard(this.pendingMats);
  }

  /** לוח ייחודי של האי (איי פרימיום); מוחל בקריאת setEra הבאה או מיד */
  setIslandBoard(key, { apply = false } = {}) {
    this.islandBoardKey = key || '';
    if (apply) this.reapply();
  }

  /** סקין לוח וכלים שהשחקן בחר ('' = לוח האי) — מוחל מיד עם ניצוץ קטן */
  setSkin(id, { flash = false } = {}) {
    const next = id || '';
    if (next === (this.skinKey || '')) return;
    this.skinKey = next;
    this.reapply();
    if (flash) this.fx?.sparkle?.([0, BOARD_TOP + 0.4, 0], 40, [0xffffff, 0xffe08a, 0x9ad8ff], 1.6);
  }

  /** כלי השחמט מהחנות ('' = הכלים של הלוח). כלי שעומד על הלוח נבנה מחדש באותה משבצת */
  setPieceSet(id) {
    const next = pieceStyle(id) ? id : '';
    if (next === this.pieceSet) return;
    this.pieceSet = next;
    this.reapply();
    for (const [sq, old] of [...this.pieces]) { const p = this.spawnPiece(old.userData.type, old.userData.color, sq); p.rotation.copy(old.rotation); this.group.remove(old); }
  }

  reapply() {
    this.pendingMats = null;
    this.morphDone = null;
    this.mats = boardMaterials(this.matKey, this.pieceSet);
    this.applyAll();
  }

  applyAll() {
    const m = this.mats;
    // הבמה, המסגרת והמשבצות: בלי אורות נקודתיים, ומצוירות אחרי הכלים שמסתירים אותן
    for (const k of ['dais', 'frame', 'trim', 'light', 'dark']) noPoints(m[k]);
    for (const o of [this.dais, this.frame, this.trim, this.sqMerged.light, this.sqMerged.dark, ...this.squares]) layer(o, LAYER.BOARD);
    this.readability.setBoard(m);
    this.dais.material = m.dais; this.frame.material = m.frame; this.trim.material = m.trim;
    this.squares.forEach((s) => { s.material = s.userData.light ? m.light : m.dark; });
    this.sqMerged.light.material = m.light; this.sqMerged.dark.material = m.dark;
    this.setSquaresMerged(true);
    for (const p of this.pieces.values()) this.applyPieceLook(p, m);
  }

  /** נקרא כשגל ההלם מתרחב: כל מה שבתוך הרדיוס מקבל את חומרי העידן החדש */
  morphTo(radius) {
    if (!this.pendingMats || !this.morphDone) return;
    const m = this.pendingMats;
    this.squares.forEach((s) => {
      if (this.morphDone.has(s)) return;
      if (Math.hypot(s.position.x, s.position.z) <= radius) {
        s.material = s.userData.light ? m.light : m.dark;
        this.morphDone.add(s);
      }
    });
    for (const p of this.pieces.values()) {
      if (this.morphDone.has(p)) continue;
      if (Math.hypot(p.position.x, p.position.z) <= radius) {
        this.applyPieceLook(p, m);
        this.morphDone.add(p);
        gsap.fromTo(p.scale, { x: 1.25, y: 1.25, z: 1.25 }, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' });
        this.fx.sparkle([p.position.x, BOARD_TOP + 0.5, p.position.z], 6);
      }
    }
    if (radius >= 4.8 && !this.morphDone.has('frame')) {
      this.morphDone.add('frame');
      this.frame.material = m.frame; this.trim.material = m.trim;
    }
    if (radius >= 6.5 && !this.morphDone.has('dais')) {
      this.morphDone.add('dais');
      this.dais.material = m.dais;
      this.mats = m;
      this.pendingMats = null;
      this.sqMerged.light.material = m.light; this.sqMerged.dark.material = m.dark;
      this.setSquaresMerged(true);
    }
  }

  // ---------- מט קולנועי ----------
  /**
   * פרופיל עובי של כלי: לכל פס גובה (0.06) — הרדיוס הכי גדול. נמדד מהגאומטריה עצמה ונשמר לכל סוג כלי,
   * כדי שבמחוות (מלך שנופל) אפשר לדעת בדיוק איפה הכלי נוגע בכלים אחרים.
   */
  profileOf(p) {
    const key = (p.userData.set || '') + p.userData.type + (p.userData.type === 'n' ? p.userData.color : '');
    this._profiles ??= new Map();
    if (this._profiles.has(key)) return this._profiles.get(key);
    const STEP = 0.06, bins = [], v = new THREE.Vector3();
    let top = 0;
    for (const m of p.children) {
      if (!m.isMesh || m.userData.role === 'outline') continue;
      m.updateMatrix();
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m.matrix);
        const b = Math.max(0, Math.floor(v.y / STEP));
        bins[b] = Math.max(bins[b] || 0, Math.hypot(v.x, v.z));
        top = Math.max(top, v.y);
      }
    }
    for (let i = 0; i < bins.length; i++) bins[i] ||= 0;
    const prof = { STEP, bins, top, base: Math.max(bins[0] || 0, bins[1] || 0) };
    this._profiles.set(key, prof);
    return prof;
  }

  /**
   * מחוות נפילה של מלך (כניעה / מט) בלי שהמלך ייכנס בכלי אחר או במסגרת:
   * בודקים 16 כיוונים, ולכל כיוון — עד איזו זווית אפשר להטות את המלך (סביב שפת הבסיס) לפני שהוא נוגע במשהו.
   * בוחרים את הכיוון שבו הוא נשכב הכי עמוק (עדיפות קלה לצד שמאל, המראה המוכר). אם כל הכיוונים חסומים,
   * המלך פשוט נשען על הכלי השכן בזווית שבה הוא נוגע בו — בלי חדירה.
   */
  fallPlan(square) {
    const k = this.pieces.get(square);
    const kp = this.profileOf(k);
    const [cx, cz] = squareToXZ(square);
    const r = kp.base; // ציר ההטיה: שפת הבסיס
    const FULL = Math.PI / 2 * 0.96;
    // מכשולים: הכלים הקרובים (עד 2.5 משבצות) והמסגרת שמסביב ללוח (קצת גבוהה מהמשבצות)
    const obs = [];
    for (const [sq, p] of this.pieces) {
      if (p === k || !p.visible) continue;
      const [x, z] = squareToXZ(sq);
      if (Math.hypot(x - cx, z - cz) > 2.6) continue;
      obs.push({ x, z, prof: this.profileOf(p) });
    }
    const FRAME_H = 0.1, EDGE = 4.0, OUTER = 4.7, GAP = 0.03;
    const sampleS = [];
    for (let s = 0; s <= kp.top + 1e-6; s += 0.06) sampleS.push(s);
    const radAt = (prof, y) => (y < 0 || y > prof.top ? 0 : prof.bins[Math.min(prof.bins.length - 1, Math.floor(y / prof.STEP))] || 0);
    const RING = Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * Math.PI * 2), Math.sin(i / 12 * Math.PI * 2)]);
    const blocked = (x, z, y) => {
      const off = Math.max(Math.abs(x), Math.abs(z));
      if (off > OUTER || (off > EDGE && y < FRAME_H)) return true; // לא מעבר למסגרת (שם עומדים הדמויות והחיות)
      for (const o of obs) {
        if (y > o.prof.top + GAP) continue;
        if (Math.hypot(x - o.x, z - o.z) < radAt(o.prof, Math.max(0, Math.min(o.prof.top, y))) + GAP) return true;
      }
      return y < -0.01; // לא מתחת ללוח
    };
    const hits = (dx, dz, th) => {
      const ex = cx + dx * r, ez = cz + dz * r; // נקודת הציר על הלוח
      const c = Math.cos(th), sn = Math.sin(th);
      const ux = -dz, uz = dx; // ניצב אופקי לכיוון הנפילה
      for (const s of sampleS) {
        const rk = radAt(kp, s);
        // מרכז החתך של המלך בגובה s (ביחס לבסיס) אחרי הטיה בזווית th סביב שפת הבסיס
        const along = -r * c + s * sn, y = r * sn + s * c;
        const px = ex + dx * along, pz = ez + dz * along;
        if (!rk) { if (blocked(px, pz, y)) return true; continue; }
        // נקודות על היקף החתך: ציר u אופקי, וציר w במישור הנפילה (cos אופקי, -sin אנכי)
        for (const [ca, sa] of RING) {
          const hx = px + rk * (ca * ux + sa * c * dx), hz = pz + rk * (ca * uz + sa * c * dz), hy = y - rk * sa * sn;
          if (blocked(hx, hz, hy)) return true;
        }
      }
      return false;
    };
    let best = null;
    for (let i = 0; i < 16; i++) {
      const a = Math.PI + (i / 16) * Math.PI * 2; // מתחילים משמאל (-x)
      const dx = Math.cos(a), dz = Math.sin(a);
      let th = 0;
      // צעדים גסים של 4° ואז עדינים של 1° (חוסך חישוב בטלפון)
      for (const stepA of [Math.PI / 45, Math.PI / 180]) while (th + stepA <= FULL && !hits(dx, dz, th + stepA)) th += stepA;
      // עדיפות: לשכב עד הסוף; בין כמה כאלה — הקרוב לשמאל
      const score = th - Math.min(i, 16 - i) * 1e-4;
      if (!best || score > best.score + 1e-9) best = { dx, dz, th, score };
      if (th >= FULL - 1e-6 && i === 0) break;
    }
    return { ...best, r, cx, cz };
  }

  /** מניח את המלך בזווית th לכיוון (dx,dz), סביב שפת הבסיס — מיקום וסיבוב מדויקים */
  tiltKing(k, plan, th) {
    const { dx, dz, r, cx, cz } = plan;
    k.userData.q0 ??= k.quaternion.clone();
    const axis = new THREE.Vector3(dz, 0, -dx).normalize();
    k.quaternion.setFromAxisAngle(axis, th).multiply(k.userData.q0);
    const along = r - r * Math.cos(th);
    k.position.set(cx + dx * along, BOARD_TOP + r * Math.sin(th), cz + dz * along);
  }

  /** כניעה: המלך מתנדנד בהיסוס ונשכב לאט על הצד הפנוי (בלי קפיצות), ו-onDown נקרא ברגע שהוא נוגע */
  async layDownKing(square, { onDown, calm = false } = {}) {
    const k = this.pieces.get(square);
    if (!k) return;
    const plan = this.fallPlan(square);
    const st = { th: 0 };
    const upd = () => this.tiltKing(k, plan, st.th);
    const lean = plan.th < Math.PI / 2 * 0.9; // נשען על כלי שכן ולא שוכב עד הסוף
    const tipX = plan.cx + plan.dx * (plan.r + 0.5), tipZ = plan.cz + plan.dz * (plan.r + 0.5);
    await new Promise((res) => {
      const tl = gsap.timeline({ onComplete: res });
      if (!calm) tl.to(st, { th: Math.min(0.08, plan.th), duration: 0.35, ease: 'sine.inOut', yoyo: true, repeat: 1, onUpdate: upd });
      tl.to(st, { th: plan.th, duration: calm ? 0.4 : 1.1, ease: 'power2.in', onUpdate: upd });
      tl.add(() => { onDown?.(); this.fx.dust([tipX, BOARD_TOP + 0.1, tipZ], lean ? 8 : 18, 0xc8b89a, 0.9); });
      // ריתוע קטן אחרי המגע — רק כלפי מעלה (פחות הטיה), אף פעם לא לתוך מה שהוא נוגע בו
      tl.to(st, { th: plan.th - 0.05, duration: 0.12, ease: 'power1.out', yoyo: true, repeat: 1, onUpdate: upd });
    });
  }

  /** מט: המלך רועד ונופל לצד הפנוי בקפיצות — באותו חישוב מגע כמו בכניעה */
  async toppleKing(square) {
    const k = this.pieces.get(square);
    if (!k) return;
    const plan = this.fallPlan(square);
    const st = { th: 0 };
    const upd = () => this.tiltKing(k, plan, st.th);
    const tipX = plan.cx + plan.dx * (plan.r + 0.5), tipZ = plan.cz + plan.dz * (plan.r + 0.5);
    await new Promise((res) => {
      const tl = gsap.timeline({ onComplete: res });
      tl.to(st, { th: Math.min(0.12, plan.th), duration: 0.25, ease: 'sine.inOut', yoyo: true, repeat: 3, onUpdate: upd });
      tl.to(st, { th: plan.th, duration: 0.9, ease: 'bounce.out', onUpdate: upd });
      tl.add(() => { this.fx.dust([tipX, BOARD_TOP + 0.1, tipZ], 30, 0xc8b89a, 1.2); }, '-=0.6');
    });
  }

  resetKing(square) {
    const k = this.pieces.get(square);
    if (!k) return;
    const [x, z] = squareToXZ(square);
    if (k.userData.q0) k.quaternion.copy(k.userData.q0); else k.rotation.set(0, 0, 0);
    k.position.set(x, BOARD_TOP, z);
  }

  // ---------- לולאה ----------
  update(dt, t) {
    this.time = t;
    this.readability.update(dt);
    this.batcher?.sync(this.group);
    const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    this.markers.forEach((m) => {
      const s = m.userData.cap ? 1 + pulse * 0.08 : 0.95 + pulse * 0.12;
      if (!gsap.isTweening(m.scale)) m.scale.setScalar(s);
      m.position.y = BOARD_TOP + 0.03 + (m.userData.cap ? 0 : pulse * 0.025);
      if (m.userData.gem) m.userData.gem.rotation.y = t * 1.3 + m.userData.phase * 6;
    });
    this.capMat.emissiveIntensity = 1.3 + pulse * 1.4;
    if (this.selRing.visible) {
      this.selRing.rotation.z += dt * 0.6;
      this.selGlow.material.opacity = 0.22 + pulse * 0.16;
      const tw = Math.pow(Math.max(0, Math.sin(t * 1.9)), 6);
      this.selGlint.scale.setScalar(0.05 + tw * 0.24);
      this.selGlint.material.opacity = 0.25 + tw * 0.75;
    }
    if (this.checkGlow.visible) this.checkGlow.material.opacity = 0.45 + pulse * 0.55;
    if (this.cursor.visible) this.cursor.material.opacity = 0.55 + pulse * 0.45;
  }

  squareWorld(sq) {
    const [x, z] = squareToXZ(sq);
    return new THREE.Vector3(x, BOARD_TOP + 0.6, z);
  }

  pieceHeight(type) { return PIECE_HEIGHT[type] || 1; }
}
