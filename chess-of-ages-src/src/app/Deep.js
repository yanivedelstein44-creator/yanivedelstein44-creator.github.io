/**
 * מתחת לים: הירידה במערבולת, מפת האיים (scene/DeepMap.js), והמשחק עצמו בחמשת המצבים (engine/variants.js).
 * המשחק רץ ב-GameApp כמו כל קרב, עם app.special = { kind: 'deep', id, mode, level }; כאן רק מה ששונה.
 * נשמר ב-store.deep: { stars: { hill: 2 }, day: '2027-01-01' (המשחק היומי בתהום) }
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { h, withIcon } from '../ui/UI.js';
import { icon } from '../ui/icons.js';
import { t, tn } from '../ui/i18n.js';
import * as CloudWipe from '../ui/CloudWipe.js';
import { DEEP, DEEP_IDS, DEEP_LEVELS, isDeep, DEPTHS_PACK } from '../config/DeepIsles.js';
import { OPEN_TEST } from '../config/OpenTest.js';
import { DeepMap } from '../scene/DeepMap.js';
import { VariantChess, startOf } from '../engine/variants.js';
import { squareToXZ, BOARD_TOP } from '../scene/ChessBoard3D.js';
import { realPurchase, productInfo, realPrice } from '../ui/PurchaseUI.js';
import { formatGems } from '../config/EconomyConfig.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const F = 'abcdefgh', CENTRE = ['d4', 'e4', 'd5', 'e5'];

export class Deep {
  constructor(app) { this.app = app; this.map = new DeepMap(app); this.map.onPick = (id) => { if (id !== this.map.sel) app.sound.ui(); this.map.goTo(id); this.card(id); }; }

  // ---------- התקדמות ----------
  get st() { return { stars: {}, ...(this.app.store.get('deep') || {}) }; }
  save(p) { this.app.store.set({ deep: { ...this.st, ...p } }); }
  stars(id) { return this.st.stars[DEEP[id].mode] || 0; }
  owns() { return OPEN_TEST || !!this.app.economy.s.depths; }
  dailyLeft() { return this.st.day !== today(); }
  /** null = פתוח; אחרת הסיבה: 'win' (צריך לנצח קודם) או 'pack' */
  lock(id) {
    if (OPEN_TEST) return null; const n = DEEP[id].needs;
    if (n === 'any') return this.stars(-11) || this.stars(-12) ? null : 'win'; if (n === 'pack') return this.owns() ? null : 'pack';
    return n && !this.stars(n) ? 'win' : null;
  }

  // ---------- ירידה ועלייה ----------
  /** נגיעה במערבולת: האווטאר והחיה נשאבים פנימה בתוך בועה */
  async dive() {
    const { app } = this, map = app.map; if (this.moving || app.busy || app.traveling) return;
    if (!(await app.confirmLeave())) return;
    this.moving = true; app.sound.ui(); map.deselect();
    try {
      if (map.isOpen) { await map.sinkIntoWhirl(); }
      await CloudWipe.cover(0.4); map.close(); this.openMap({ dive: true }); CloudWipe.reveal(0.6);
    } finally { this.moving = false; }
  }
  openMap({ dive = false, id = null } = {}) {
    const next = id || DEEP_IDS.find((x) => !this.lock(x) && !this.stars(x)) || (isDeep(this.app.homeIsle) ? this.app.homeIsle : -11);
    this.app.ui.closeAll(); this.app.deselect(); this.ui(); this.app.sound.setPlace('deep'); this.map.open(next, { dive }); setTimeout(() => { if (this.map.isOpen) this.card(next); }, dive ? 1500 : 0);
  }
  closeMap() { this.map.close(); this.app.sound.setPlace(this.app.placeOf(this.app.homeIsle || this.app.islandId)); this.el?.remove(); this.el = null; }
  /** חזרה למעלה: אל מפת העולם, ליד המערבולת */
  async surface() {
    const { app } = this; if (this.moving) return; this.moving = true; app.sound.ui();
    try { gsap.to(this.map, { fall: 9, duration: 0.9, ease: 'power2.in' }); app.sound.whoosh?.(0.9); await sleep(app.sm.reducedMotion ? 0 : 650); await CloudWipe.cover(0.35); this.closeMap(); this.leaveIsle(); app.openMap(1); CloudWipe.reveal(0.5); } finally { this.moving = false; }
  }
  /** עוזבים אי תת-ימי: המשחק חוזר לאי שבו היית במסע */
  leaveIsle() {
    const { app } = this; if (!isDeep(app.homeIsle)) return;
    this.endFog(); this.centre(false); this.chip?.remove(); this.chip = null; app.homeIsle = null; app.special = null; app.showIsland(app.islandId); app.ui.setDock(app.atHub);
    app.mode = 'ai'; app.resetBoardState(); app.setupOpponentForMode(); app.applyLoadout(); app.ui.setActions('ai'); app.refreshHud(); app.sm.toGameplay(0, 'w');
  }

  // ---------- הממשק של המפה ----------
  ui() {
    const { app } = this; this.el?.remove(); this.box = h('section', { class: 'island-card glass deep-card', hidden: true, 'aria-live': 'polite' });
    this.el = h('div', { id: 'deep-ui', role: 'dialog', 'aria-label': tn('מתחת לים', 'Under the sea') }, h('header', { class: 'map-head glass' }, h('h2', {}, icon('compass', { size: 24 }), h('span', {}, tn('מתחת לים', 'Under the sea'))), h('div', { class: 'map-stats' }, h('span', { class: 'chip gem', title: t('gems') }, icon('gem', { size: 16 }), formatGems(app.economy.gems))),
      h('button', { class: 'btn small tap', onclick: () => this.surface() }, tn('לעלות', 'Go up'))), this.box); app.root.appendChild(this.el);
  }
  card(id) {
    if (!this.el) return; const { app } = this, d = DEEP[id], lock = this.lock(id), st = this.stars(id), free = lock === 'pack' && this.dailyLeft();
    const need = d.needs === 'any' ? tn('נצח בגן האלמוגים או בספינה הטרופה כדי לפתוח.', 'Win in the Coral Garden or the Wreck to open it.') : tn('נצח בעיר העתיקות כדי לפתוח.', 'Win in the Sunken City to open it.');
    const levels = h('div', { class: 'deep-lv' }, ...DEEP_LEVELS.map((l, i) => h('button', { class: `btn tap ${i === Math.min(2, st) ? 'primary' : ''}`, onclick: () => this.play(id, i) }, h('b', {}, tn(l.he, l.en)), i < st ? icon('star', { size: 16 }) : h('span', { class: 'ch-gem' }, icon('gem', { size: 14 }), h('bdi', { dir: 'ltr' }, `+${l.gems}`)))));
    const pack = h('div', { class: 'card-actions' }, free ? h('button', { class: 'btn tap primary', onclick: () => this.play(id, Math.min(2, st)) }, tn('המשחק של היום, חינם', "Today's free game")) : h('p', { class: 'muted small' }, tn('המשחק החינמי הבא מחר.', 'Next free game tomorrow.')), app.economy.canBuyReal(DEPTHS_PACK) ? h('button', { class: 'btn tap', onclick: () => this.buy() }, ...withIcon('crown', `${tn('אוצרות המעמקים', 'Treasures of the Deep')}${realPrice(DEPTHS_PACK) ? ` · ${realPrice(DEPTHS_PACK)}` : ''}`, 18)) : h('span', { class: 'muted small' }, tn('פתיחה מלאה: בקרוב', 'Full access: coming soon')));
    this.box.replaceChildren(h('div', { class: 'deep-top' }, icon(d.icon, { size: 34 }), h('div', {}, h('h3', {}, tn(d.he, d.en)), h('b', { class: 'deep-mode' }, tn(d.mHe, d.mEn))), h('span', { class: 'stars', role: 'img', 'aria-label': `${st} / 3` }, ...[1, 2, 3].map((i) => icon('star', { size: 18, cls: i <= st ? '' : 'off' })))),
      h('p', { class: 'deep-rule' }, tn(d.dHe, d.dEn)), lock === 'win' ? h('p', { class: 'deep-lock' }, ...withIcon('lock', need, 18)) : lock === 'pack' ? pack : levels);
    this.box.hidden = false; this.map.inset = innerWidth > innerHeight ? 0 : (this.box.offsetHeight / innerHeight) * 0.55;
  }
  async buy() {
    const { app } = this, r = await realPurchase(app, productInfo(DEPTHS_PACK.id), (c) => app.economy.purchaseDepths(c)); if (r?.ok && this.el) this.card(this.map.sel); return r;
  }
  relabel() { this.map.relabel(); if (this.el) { const s = this.map.sel; this.ui(); this.card(s); } if (this.chip) this.paint(); }

  // ---------- משחק ----------
  async play(id, level) {
    const { app } = this; if (this.moving) return; const lock = this.lock(id); if (lock === 'win' || (lock === 'pack' && !this.dailyLeft())) return; if (lock === 'pack') this.save({ day: today() });
    this.moving = true; app.busy = true; app.sound.ui();
    try {
      await CloudWipe.cover(0.4); this.closeMap(); this.endFog();
      const same = app.homeIsle === id; app.homeIsle = id; app.ui.setDock(false); if (!same) app.showIsland(id);
      this.begin(id, level); app.sm.toGameplay(0, 'w'); CloudWipe.reveal(0.6);
    } finally { app.busy = false; this.moving = false; }
    const d = DEEP[id]; app.ui.toast(`${tn(d.mHe, d.mEn)}: ${tn(d.dHe, d.dEn)}`, { kind: 'gold', icon: d.icon, duration: 6000 });
  }
  begin(id, level) {
    const { app } = this, d = DEEP[id]; app.mode = 'ai'; app.myColor = 'w'; app.residentOpp = null; app.undos = 0; app.game.stopClock(); app.special = { kind: 'deep', id, mode: d.mode, level }; app.resetBoardState();
    app.game.chess = new VariantChess(d.mode, startOf(d.mode)); app.game.startFen = app.game.fen; app.board.setPosition(app.game.board); app.store.set({ savedGame: null });
    app.setupOpponentForMode(); app.applyLoadout(); app.ui.setActions('ai'); this.centre(d.mode === 'hill'); if (d.mode === 'fog') this.startFog(); this.paint(); app.refreshHud();
  }
  opponent() {
    const s = this.app.special, d = DEEP[s.id], l = DEEP_LEVELS[s.level], b = d.bot; const look = { [-11]: ['crown_gold', 'cape_royal_velvet'], [-12]: ['crown_starter', 'armor_paladin'], [-13]: ['crown_starter', 'robe_celestial'], [-14]: ['crown_gold', 'armor_paladin'], [-15]: ['crown_gold', 'robe_celestial'] }[s.id];
    return { name: tn(b[0], b[1]), title: tn(b[3], b[4]), avatar: d.icon, pet: 'wolf_cub', petHue: 0.5, loadout: { head: look[0], armor: look[1], weapon: 'staff_wood', aura: 'aura_none' }, look: { skin: 0x9fd8d0, hair: 0x2f7f86 }, rating: l.rating, strength: 0, isAI: true };
  }
  /** שורה קטנה מעל הלוח: מונה השחים, או מה שצריך לעשות כדי לנצח */
  paint() {
    const { app } = this, s = app.special; if (s?.kind !== 'deep') return; const d = DEEP[s.id], c = app.game.chess.checks; this.chip ||= app.root.appendChild(h('div', { class: 'deep-chip', role: 'status' }));
    const pips = (n) => h('span', { class: 'pips' }, ...[0, 1, 2].map((i) => h('i', { class: i < n ? 'on' : '' })));
    this.chip.replaceChildren(...(s.mode === 'checks' ? [h('span', {}, tn('שחים שלך', 'Your checks')), pips(c?.[0] || 0), h('span', {}, tn('שלו', 'Theirs')), pips(c?.[1] || 0)] : [icon(d.icon, { size: 16 }), h('span', {}, tn(d.mHe, d.mEn))]));
  }
  centre(on) { const { app } = this; if (!on && !app.school.marks) return; app.school.ensureMarks().mark(on ? CENTRE : []); }
  think() { const { app } = this, s = app.special; return app.ai.variant({ fen: app.game.fen, mode: s.mode, level: s.level, seen: [...app.game.chess.keys] }); }
  hint() { const { app } = this; return app.ai.variant({ fen: app.game.fen, mode: app.special.mode, level: 2 }); }
  /** אחרי אנימציה של כל מהלך */
  async afterAnim(mv) {
    const { app } = this; if (mv.boom) await this.explode(mv);
    if (app.special.mode === 'checks') { this.paint(); if (app.game.inCheck()) { const n = app.game.chess.checks[mv.color === 'w' ? 0 : 1]; app.squareLabel(app.game.kingSquare(app.game.turn), tn(`שח ${n} מתוך 3`, `Check ${n} of 3`), 'swords', n > 1 ? 'special gold' : 'special', 1.6); } }
    this.fog();
  }
  async explode(mv, game = null) {
    const { app } = this, b = app.board, at = b.squareWorld(mv.to); app.sound.blast(app.panOf(mv.to)); app.fx.dust([at.x, 0.6, at.z], 60, 0xffb066, 2.2); app.fx.sparkle([at.x, 1, at.z], 70, [0xffe08a, 0xff8a3a, 0xff4a1a], 0.9); app.sm.addShake(0.35);
    for (const sq of mv.boom) { const p = b.pieces.get(sq); if (!p) continue; b.pieces.delete(sq); if (app.sm.reducedMotion) { b.group.remove(p); continue; } const dx = p.position.x - at.x, dz = p.position.z - at.z; gsap.to(p.position, { x: p.position.x + dx * 1.6, z: p.position.z + dz * 1.6, y: 2.6, duration: 0.42, ease: 'power2.out' }); gsap.to(p.rotation, { x: dz * 4, z: -dx * 4, duration: 0.5 }); gsap.to(p.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, delay: 0.26, onComplete: () => b.group.remove(p) }); }
    await sleep(app.sm.reducedMotion ? 80 : 520); if (game) app.board.setPosition(game.board()); else app.resyncBoard();
  }

  // ---------- ערפל מלחמה ----------
  startFog() {
    const { app } = this; if (!this.dark) { this.dark = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 1), new THREE.MeshBasicMaterial({ color: 0x050d1a, transparent: true, opacity: 0.72, depthWrite: false }), 64); this.dark.frustumCulled = false; this.dark.renderOrder = 3; app.board.group.add(this.dark); } this.dark.visible = true; this.fog();
  }
  endFog() { if (this.dark) this.dark.visible = false; }
  fog() {
    const { app } = this; if (app.special?.kind !== 'deep' || app.special.mode !== 'fog') return; const seen = app.game.result ? null : app.game.chess.seen('w'), m = new THREE.Matrix4(); let n = 0;
    for (let f = 0; f < 8; f++) for (let r = 1; r < 9; r++) { const sq = F[f] + r, on = !seen || seen.has(sq), p = app.board.pieces.get(sq); if (p) p.visible = on || p.userData.color === 'w'; if (!on) { const [x, z] = squareToXZ(sq); this.dark.setMatrixAt(n++, m.makeTranslation(x, BOARD_TOP + 0.03, z)); } }
    this.dark.count = n; this.dark.instanceMatrix.needsUpdate = true;
  }
  hides(mv) { const { app } = this; return app.special?.mode === 'fog' && mv.color === 'b' && !app.game.result && !app.game.chess.seen('w').has(mv.to); }

  // ---------- סוף ----------
  /** הפרס: פעם אחת לכל רמה בכל אי */
  reward(won) {
    const { app } = this, s = app.special, d = DEEP[s.id], have = this.stars(s.id), first = !this.stars(-11) && !this.stars(-12); if (!won) return { gems: 0, msg: tn('אפשר לנסות שוב, או רמה קלה יותר.', 'Try again, or pick an easier level.') };
    let gems = 0; for (let i = have; i <= s.level; i++) gems += DEEP_LEVELS[i].gems; if (gems) { app.economy.addGems(gems, 'deep'); this.save({ stars: { ...this.st.stars, [d.mode]: s.level + 1 } }); }
    const opened = DEEP_IDS.find((x) => (DEEP[x].needs === s.id || (DEEP[x].needs === 'any' && first && (s.id === -11 || s.id === -12))) && !this.lock(x) && !this.stars(x));
    return { gems, msg: opened && !have ? tn(`נפתח: ${DEEP[opened].he}`, `Opened: ${DEEP[opened].en}`) : gems ? '' : tn('כבר קיבלת את הפרס על הרמה הזאת.', 'You already got the reward for this level.') };
  }
}
