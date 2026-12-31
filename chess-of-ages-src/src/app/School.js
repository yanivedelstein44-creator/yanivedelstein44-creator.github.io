/**
 * בית הספר לשחמט: האי, רשימת השיעורים והשיעור עצמו (config/Lessons.js, game/LessonRules.js).
 * בחצר: מבט-על על האי ורשימת השיעורים. בשיעור: הכיתה, המורה מול הלוח, ולוח הסבר למטה.
 * הכול חינם. נשמר ב-store.school: { stars: { rook: 3 }, cert: [1] }
 */
import * as THREE from 'three';
import { h, withIcon } from '../ui/UI.js';
import { icon } from '../ui/icons.js';
import { t, tn } from '../ui/i18n.js';
import * as M from '../ui/Modals.js';
import * as CloudWipe from '../ui/CloudWipe.js';
import { SCHOOL_ID } from '../config/HomeIsles.js';
import { HUB_ID, islandDef } from '../config/Islands.js';
import { CLASSES, LESSONS, lessonsOf, LESSON_GEMS, CLASS_GEMS, ACADEMY } from '../config/Lessons.js';
import { load, keepTurn, movesOf, accepts, reply, minMoves } from '../game/LessonRules.js';
import { squareToXZ, BOARD_TOP } from '../scene/ChessBoard3D.js';
import { Classroom, LessonMarks } from '../scene/School.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PRAISE = [['בדיוק.', 'Exactly.'], ['יפה.', 'Nice.'], ['נכון.', 'Right.'], ['ככה.', "That's it."]];
const GLYPH = { r: '\u265C', b: '\u265D', q: '\u265B', k: '\u265A', n: '\u265E', p: '\u265F' };
const starRow = (n, size) => h('span', { class: 'stars', role: 'img', 'aria-label': `${n} / 3` }, ...[1, 2, 3].map((i) => icon('star', { size, cls: i <= n ? '' : 'off' })));

export class School {
  constructor(app) { this.app = app; this.total = LESSONS.length; this.lesson = null; this.view = null; }

  // ---------- התקדמות ----------
  get st() { return { stars: {}, cert: [], ...(this.app.store.get('school') || {}) }; }
  save(p) { this.app.store.set({ school: { ...this.st, ...p } }); }
  starsOf(id) { return this.st.stars[id] || 0; }
  doneCount() { return LESSONS.filter((l) => this.starsOf(l.id)).length; }
  next() { return LESSONS.find((l) => !this.starsOf(l.id)) || LESSONS[LESSONS.length - 1]; }

  // ---------- כניסה ויציאה ----------
  /** האי מוצג: לוח עם עמדה לדוגמה, בלי הממשק של הקרבות */
  arrive() {
    const { app } = this;
    app.mode = 'ai'; app.myColor = 'w'; app.residentOpp = null; app.special = { kind: 'lesson' }; app.game.stopClock();
    app.root.classList.add('school');
    this.setPosition('6k1/5ppp/8/8/1N6/8/8/3R2K1 w - - 0 1');
    app.setupOpponentForMode(); app.applyLoadout(); app.store.set({ savedGame: null });
  }
  /** יוצאים מהאי: מחזירים הכול למצב רגיל (נקרא מתחת לעננים של המסע) */
  leave() {
    if (this.app.homeIsle !== SCHOOL_ID) return;
    this.closeLesson(); this.el?.remove(); this.el = null; this.view = null;
    this.app.root.classList.remove('school'); this.app.special = null;
  }
  setPosition(fen) {
    const { app } = this; app.resetBoardState(); app.game.chess = load(fen); app.board.setPosition(app.game.board);
  }
  ensureMarks() { return (this.marks ||= new LessonMarks(this.app.sm, squareToXZ, BOARD_TOP)); }
  safeArea() {
    if (!this.app.homeIsle || !this.el) return null;
    const land = matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
    if (land) return { top: 4, bottom: 4, clear: 4 };
    if (this.view === 'list') return { top: 8, bottom: this.el.offsetHeight + 6, clear: this.el.offsetHeight + 6 };
    const b = (this.panel?.offsetHeight || 190) + 6; return { top: (this.head?.offsetHeight || 56) + 4, bottom: b, clear: b };
  }
  mount(view, el) { this.el?.remove(); this.view = view; this.el = el; this.app.root.appendChild(el); }
  relabel() { if (this.app.homeIsle !== SCHOOL_ID) return; if (this.lesson) this.renderLesson(); else if (this.view) this.openList(); }

  // ---------- רשימת השיעורים ----------
  openList(cls = null) {
    const { app } = this, st = this.st, next = this.next(), n = this.doneCount(), cur = cls || next.c;
    const tabs = h('div', { class: 'sch-tabs', role: 'tablist' }, ...CLASSES.map((c) => h('button', { class: 'tap', role: 'tab', 'aria-selected': String(c.id === cur), onclick: () => { app.sound.ui(); this.openList(c.id); } },
      h('b', {}, tn(`כיתה ${'אבגד'[c.id - 1]}`, `Class ${c.id}`)), h('small', {}, c.soon ? tn('בקרוב', 'Soon') : `${lessonsOf(c.id).filter((l) => st.stars[l.id]).length}/${lessonsOf(c.id).length}`))));
    const c = CLASSES.find((x) => x.id === cur);
    const rows = lessonsOf(cur).map((l, i) => h('button', { class: `sch-row tap${l === next && !st.stars[l.id] ? ' next' : ''}`, onclick: () => this.start(l.id) },
      h('span', { class: 'sch-pc', 'aria-hidden': 'true' }, GLYPH[l.ic]), h('span', { class: 'sch-nm' }, h('b', {}, `${i + 1}. ${tn(...l.t)}`), l === next && !st.stars[l.id] ? h('small', {}, (n ? tn('ממשיכים מכאן', 'Continue here') : tn('מתחילים מכאן', 'Start here'))) : null),
      st.stars[l.id] ? starRow(st.stars[l.id], 16) : h('span', { class: 'sch-gem' }, icon('gem', { size: 14 }), h('bdi', { dir: 'ltr' }, `+${LESSON_GEMS}`))));
    const body = h('div', { class: 'sch-list' }, h('p', { class: 'sch-desc' }, h('b', {}, tn(...c.t)), `: ${tn(...c.d)}`),
      ...(c.soon ? [h('p', { class: 'sch-soon' }, tn('הכיתה הזאת בבנייה. גם היא תהיה בחינם.', "This class is being built. It'll be free too."))] : rows),
      h('div', { class: 'sch-acad' }, icon('crown', { size: 26 }), h('div', {}, h('b', {}, tn('האקדמיה', 'The Academy')), h('small', {}, tn(`כיתות ${ACADEMY.classes[0]} עד ${ACADEMY.classes[1]}, עד רמה תחרותית. בקרוב.`, `Classes ${ACADEMY.classes[0]} to ${ACADEMY.classes[1]}, up to tournament level. Coming soon.`)))));
    const old = this.view === 'list';
    this.mount('list', h('section', { class: 'sch-panel glass', 'aria-label': tn('בית הספר לשחמט', 'Chess School') },
      h('header', {}, icon('cap', { size: 28 }), h('h2', {}, tn('בית הספר לשחמט', 'Chess School')), h('span', { class: 'chip' }, `${n}/${this.total}`)),
      h('div', { class: 'sch-bar' }, h('i', { style: { width: `${(n / this.total) * 100}%` } })), tabs, body,
      h('footer', {}, n === this.total ? null : h('button', { class: 'btn primary tap', onclick: () => this.start(next.id) }, ...withIcon('cap', n ? tn('המשך ללמוד', 'Keep learning') : tn('מתחילים', 'Start'), 20)),
        h('button', { class: 'btn tap', onclick: () => { app.sound.ui(); app.openMap(SCHOOL_ID); } }, ...withIcon('compass', t('map'), 18)),
        h('button', { class: 'btn tap', onclick: () => { app.sound.ui(); app.travelTo(HUB_ID, { battle: false, overview: true }); } }, ...withIcon('home', t('home'), 18)))));
    if (!old) this.frameYard();
  }
  /** המצלמה של החצר: הבניין והלוח באמצע השטח שמעל הרשימה, בכל גודל מסך */
  frameYard() {
    const { sm } = this.app, safe = this.safeArea(), land = matchMedia('(orientation: landscape) and (max-height: 520px)').matches, cam = sm.camera.clone();
    const H = sm.height, want = 1 - (safe.top + (H - safe.top - safe.bottom) * 0.56) / H * 2, D = Math.min(78, Math.max(34, 27 / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * Math.min(cam.aspect, 1.3))));
    const T = new THREE.Vector3(land ? 9 : 0, 0, -6), dir = new THREE.Vector3().setFromSphericalCoords(D, THREE.MathUtils.degToRad(63), 0), P = new THREE.Vector3();
    cam.updateProjectionMatrix();
    for (let i = 0; i < 14; i++) { cam.position.copy(T).add(dir); cam.lookAt(T); cam.updateMatrixWorld(); P.set(T.x, 4, -8).project(cam); T.y += (P.y - want) * D * 0.35; }
    sm.enterOverview({ radius: D }); sm.animateCamera(cam.position, T, sm.reducedMotion ? 0 : 0.9).then(() => { if (this.view === 'list') sm.enterOverview({ radius: D }); });
  }

  // ---------- הכיתה ----------
  classroom(on) {
    const { app } = this, sm = app.sm;
    if (on) { this.room ||= new Classroom(sm); this.ensureMarks(); }
    this.room?.show(on);
    if (app.islandMonument) app.islandMonument.visible = !on;
    app.horizon.group.visible = !on; if (sm.rim) sm.rim.group.visible = !on;
    sm.focusFit = on; sm.applyMatchLock();
    app.root.classList.toggle('lesson', on);
  }
  async start(id) {
    const { app } = this, l = LESSONS.find((x) => x.id === id);
    if (!l || this.starting || app.traveling) return;
    this.starting = true; app.sound.ui(); app.busy = true;
    try {
      const wipe = !this.lesson; if (wipe) await CloudWipe.cover(0.35);
      this.lesson = l; this.i = -1; this.errors = 0; this.hints = 0; this.extra = 0;
      if (wipe) this.classroom(true);
      app.special = { kind: 'lesson' }; this.renderLesson(); app.busy = false; this.step(0);
      if (wipe && !app.sm.reducedMotion) {
        // מבט קצר על הכיתה ועל לוח הגיר, ואז אל לוח השחמט
        const run = this.run; app.sm.endFreeLook(); app.sm.fitGameplay('w'); app.sm.overviewOn = false;
        app.sm.animateCamera(new THREE.Vector3(0, 10.5, 21), new THREE.Vector3(0, 3.2, -6), 0); CloudWipe.reveal(0.5);
        setTimeout(() => { if (this.lesson === l && run) app.sm.toGameplay(1.3, 'w'); }, 1300);
      } else { app.sm.toGameplay(wipe ? 0 : 0.5, 'w'); if (wipe) CloudWipe.reveal(0.5); }
    } finally { app.busy = false; this.starting = false; }
  }
  closeLesson() {
    if (!this.lesson) return;
    this.run = (this.run || 0) + 1; this.lesson = null; this.ready = false; this.marks?.mark([]); this.marks?.setGems([]); this.app.board.clearHint(); this.classroom(false);
  }
  async exit() {
    const { app } = this; if (app.traveling || this.starting) return;
    this.starting = true; app.sound.ui(); app.deselect();
    try { await CloudWipe.cover(0.35); this.closeLesson(); this.arrive(); this.openList(); CloudWipe.reveal(0.5); } finally { this.starting = false; }
  }

  // ---------- מסך השיעור ----------
  renderLesson() {
    const { app } = this, l = this.lesson, b = islandDef(SCHOOL_ID).bot;
    this.head = h('header', { class: 'les-head glass' }, h('button', { class: 'icon-btn round tap', 'aria-label': tn('יציאה מהשיעור', 'Leave the lesson'), onclick: () => this.exit() }, icon('close', { size: 20 })),
      h('div', { class: 'les-title' }, h('b', {}, tn(...l.t)), this.dots = h('div', { class: 'les-dots', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': l.steps.length })), this.counter = h('span', { class: 'chip', hidden: true }));
    const face = h('div', { class: 'les-face' }, icon('cap', { size: 34, cls: 'ph' }));
    app.thumbs.avatar('teacher', b.loadout, b.look, 220).then((url) => { if (url) face.replaceChildren(h('img', { src: url, alt: '' })); });
    this.bubble = h('p', { class: 'les-text', 'aria-live': 'polite' }); this.acts = h('div', { class: 'les-acts' });
    this.panel = h('section', { class: 'les-panel glass' }, h('div', { class: 'les-say' }, face, h('div', { class: 'les-bubble' }, h('small', {}, tn(b.name.he, b.name.en)), this.bubble)), this.acts);
    this.mount('lesson', h('div', { class: 'les' }, this.head, this.panel));
    if (this.last) { this.paint(); this.last(); }
  }
  /** טקסט וכפתורים. נשמר כפונקציה כדי שהחלפת שפה תצייר אותם מחדש */
  say(text, acts = [], cls = '') {
    this.last = () => {
      this.bubble.textContent = text(); this.bubble.className = `les-text ${cls}`;
      this.acts.replaceChildren(...acts.filter(Boolean).map(([ic, label, fn, k = '']) => h('button', { class: `btn tap ${k}`, onclick: fn }, ...(ic ? withIcon(ic, label(), 18) : [h('span', {}, label())]))));
    };
    this.last();
  }
  paint() {
    const n = this.lesson.steps.length; this.dots.setAttribute('aria-valuenow', String(this.i + 1));
    this.dots.replaceChildren(...this.lesson.steps.map((_, k) => h('i', { class: k < this.i || (this.over && k === this.i) ? 'done' : k === this.i ? 'on' : '' }))); this.paintCount(); void n;
  }
  paintCount() {
    const s = this.cur, on = s && !this.over && (s.k === 'gems' || s.k === 'take') && s.p > 1; this.counter.hidden = !on;
    if (on) this.counter.textContent = `${this.count}/${s.p}`;
  }
  tools(restart) {
    return [['bulb', () => t('hint'), () => this.hint()], restart ? ['refresh', () => tn('מהתחלה', 'Restart'), () => { this.app.sound.ui(); this.step(this.i, true); }] : null];
  }
  fill(p) { return tn(...p).replaceAll('{n}', String(this.cur.p ?? '')); }

  // ---------- צעד ----------
  step(i, again = false) {
    const { app } = this, l = this.lesson, s = l.steps[i], run = (this.run = (this.run || 0) + 1);
    this.i = i; this.cur = s; this.over = false; this.count = 0; this.left = s.n; this.ready = false; this.finished = false;
    app.deselect(); app.board.clearHint(); this.paint();
    if (s.k === 'play') { this.play(); return; }
    app.special = { kind: 'lesson' };
    this.setPosition(s.fen); this.marks.mark(s.mark || []); this.marks.setGems(s.gems || []);
    const c = app.game.chess; if (c.inCheck()) app.board.setCheck(app.game.kingSquare(app.game.turn));
    if (!again) { app.avatars.b.command?.(); this.chalk(s); }
    const next = ['', () => tn('המשך', 'Continue'), () => this.forward(), 'primary'];
    if (s.k === 'say') { this.say(() => this.fill(s.x), [next]); return; }
    if (s.k === 'quiz') { this.quiz(s); return; }
    this.ready = true; this.say(() => this.fill(s.x), this.tools(s.k !== 'move' && (s.p > 1 || s.n > 1))); void run;
  }
  chalk(s) {
    const l = this.lesson; let from = null, marks = s.mark || [];
    const c = load(s.fen); for (const row of c.board()) for (const p of row) if (p && p.color === 'w' && !from) from = p.square;
    if (!marks.length && from && c.turn() === 'w' && ['gems', 'take'].includes(s.k)) marks = movesOf(c, s, from).map((m) => m.to);
    const cl = CLASSES.find((x) => x.id === l.c); this.room.write(tn(...l.t), `${tn(`כיתה ${'אבגד'[l.c - 1]}`, `Class ${l.c}`)} · ${tn(...cl.t)}`, marks, from, tn(1, 0) === 1);
  }
  forward() {
    this.app.sound.ui(); if (this.i + 1 < this.lesson.steps.length) this.step(this.i + 1); else this.finish();
  }
  quiz(s, note = null) {
    this.say(() => this.fill(note || s.x), s.a.map((a, k) => ['', () => tn(...a), () => {
      const { app } = this; if (this.over) return;
      if (k === s.right) this.win(s.good); else { this.errors++; app.sound.illegal(); this.quiz(s, s.bad); }
    }, 'answer']), note ? 'bad' : '');
  }

  // ---------- מהלכים ----------
  canMove() { return !!this.lesson && this.ready && !this.over && this.app.game.turn === 'w'; }
  canSelect(sq) {
    const s = this.cur, p = this.app.game.pieceAt(sq); if (this.app.special?.play || !s?.only || p?.type === s.only) return true;
    this.say(() => ({ r: tn('הפעם רק הצריח זז.', 'Only the rook moves this time.'), k: tn('הפעם רק המלך זז.', 'Only the king moves this time.'), n: tn('הפעם רק הפרש זז.', 'Only the knight moves this time.') }[s.only]), this.tools(true)); return false;
  }
  async perform(m) {
    const { app } = this, g = app.game, mv = g.chess.move({ from: m.from, to: m.to, promotion: m.promotion }), pan = app.panOf(mv.to);
    app.busy = true; app.deselect(); app.board.clearHint(); app.board.setCheck(null); app.avatars[mv.color].command?.();
    await app.board.animateMove(mv, app.hopHooks(mv.color, pan, mv)); app.board.setLastMove(mv.from, mv.to); app.moveFlourish(mv, pan);
    if (mv.promotion) app.sound.promotion(pan);
    if (g.inCheck()) { app.board.setCheck(g.kingSquare(g.turn)); app.sound.check(pan); }
    app.ui.say?.(app.a11yMoveText(mv)); app.busy = false; return mv;
  }
  async onMove(mv) {
    if (!this.canMove() || this.app.busy) return;
    const { app } = this, s = this.cur, run = this.run, c = app.game.chess, m = { ...mv, promotion: undefined }, live = () => run === this.run && this.lesson;
    if (mv.flags.includes('p') || mv.promotion) { app.busy = true; m.promotion = await M.openPromotion(app, 'w'); app.busy = false; if (!live()) return; }
    if ((s.k === 'move' || s.k === 'mate') && !accepts(c, s, m, this.left)) {
      this.errors++; app.sound.illegal(); app.board.shakeSelected(); app.deselect();
      this.say(() => tn(...(s.bad || (s.k === 'mate' ? ['זה עוד לא מט. בדוק לאן המלך בורח.', "Not mate yet. See where the king can run."] : ['נסה מהלך אחר.', 'Try another move.']))), this.tools(false), 'bad'); return;
    }
    await this.perform(m); if (!live()) return;
    if (s.k === 'move') { this.win(s.good); return; }
    if (s.k === 'mate') {
      this.left--; if (c.isCheckmate()) { app.sound.checkmate?.(); this.win(s.good || ['מט.', 'Checkmate.']); return; }
      const r = reply(c, this.left); await sleep(450); if (!live()) return; await this.perform(r); if (!live()) return;
      this.say(() => tn('טוב. עכשיו תסיים.', 'Good. Now finish it.'), this.tools(true)); return;
    }
    // יהלומים ואכילה: התור נשאר אצל התלמיד
    this.count++; keepTurn(c); this.paintCount();
    if (this.marks.list.includes(m.to)) { const p = app.board.squareWorld(m.to); this.marks.take(m.to); app.fx.sparkle([p.x, p.y + 0.4, p.z], 24, [0x9ae4ff, 0xffffff, 0x58c8ff], 0.35); app.sound.chime?.(Math.min(4, this.count)); }
    const rest = s.k === 'gems' ? this.marks.list.length : c.board().flat().filter((x) => x && x.color === 'b').length;
    if (!rest) {
      if (this.count > s.p) {
        this.extra++; this.over = true; this.ready = false; this.paint();
        this.say(() => (s.p === 1 ? tn('הגעת. אפשר גם במהלך אחד.', 'You got there. It can be done in one move.') : tn(`הגעת ב-${this.count}. אפשר גם ב-${s.p}, רוצה לחפש?`, `Done in ${this.count}. It can be done in ${s.p}. Want to look for it?`)),
          [['refresh', () => tn('אנסה שוב', 'Try again'), () => { this.extra--; app.sound.ui(); this.step(this.i, true); }], ['', () => tn('המשך', 'Continue'), () => this.forward(), 'primary']]);
      } else this.win(s.good || (s.p > 2 ? [`${s.p} מהלכים. אין דרך קצרה יותר.`, `${s.p} moves. There's no shorter way.`] : null));
      return;
    }
    // רגלי לא חוזר אחורה: אם כבר אי אפשר להשלים, מתחילים את הצעד מחדש
    const men = c.board().flat().filter((x) => x && x.color === 'w');
    if (men.every((x) => x.type === 'p') && !Number.isFinite(minMoves({ ...s, fen: c.fen(), gems: s.gems ? this.marks.list : undefined }))) {
      this.ready = false; this.errors++; this.say(() => tn('רגלי לא חוזר אחורה, אז ננסה מההתחלה.', "Pawns can't go back, so let's start over."), [], 'bad'); await sleep(1500); if (live()) this.step(this.i, true);
    }
  }
  win(text) {
    const { app } = this; this.over = true; this.ready = false; this.paint(); app.sound.notify(); this.marks.mark([]);
    const p = text || PRAISE[(this.i + this.lesson.id.length) % PRAISE.length];
    this.say(() => this.fill(p), [['', () => (this.i + 1 < this.lesson.steps.length ? tn('המשך', 'Continue') : tn('סיימתי', 'Done')), () => this.forward(), 'primary']], 'good');
  }
  /** המהלך הבא: הדרך הקצרה ליהלום או לכלי הקרוב, או המהלך הנכון */
  solve() {
    const s = this.cur, c = this.app.game.chess, L = movesOf(c, s);
    if (s.k === 'move' || s.k === 'mate') return L.find((m) => accepts(c, s, m, this.left));
    const goal = (m) => (s.k === 'gems' ? this.marks.list.includes(m.to) : !!m.captured); let level = [[c.fen(), null]]; const seen = new Set([c.fen().split(' ')[0]]);
    for (let d = 0; d < 6; d++) {
      const nx = [];
      for (const [fen, first] of level) for (const m of movesOf(load(fen), s)) {
        if (goal(m)) return first || m; const n = load(fen); n.move({ from: m.from, to: m.to, promotion: m.promotion }); keepTurn(n); const k = n.fen().split(' ')[0]; if (!seen.has(k)) { seen.add(k); nx.push([n.fen(), first || m]); }
      }
      level = nx;
    }
    return null;
  }
  async hint() {
    const { app } = this;
    if (app.special?.play) {
      if (!app.canAct()) return; this.hints++;
      const r = await app.ai.analyze({ fen: app.game.fen, history: app.game.beforeFens(), timeMs: 900, maxDepth: 9 }, 'main'); if (r?.move && app.special?.play) { app.board.showHint(r.move.from, r.move.to); app.sound.notify(); } return;
    }
    if (!this.canMove() || app.busy) return; const m = this.solve(); if (m) { this.hints++; app.board.showHint(m.from, m.to); app.sound.notify(); }
  }

  // ---------- משחק מול המורה ----------
  play() {
    const { app } = this; app.special = { kind: 'lesson', play: true }; app.mode = 'ai'; app.myColor = 'w'; this.marks.mark([]); this.marks.setGems([]);
    app.resetBoardState(); app.game.chess = load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'); app.setupOpponentForMode(); this.room.write(tn(...this.lesson.t), tn('רגלי למרכז, כלים החוצה, הצרחה', 'Centre pawn, pieces out, castle'), ['d4', 'e4', 'd5', 'e5'], null, tn(1, 0) === 1);
    this.say(() => tn(...this.cur.x), [['bulb', () => t('hint'), () => this.hint()], ['undo', () => tn('קח בחזרה', 'Take back'), () => this.undo()]]);
  }
  undo() {
    const { app } = this; if (app.busy || app.thinking || app.game.result || app.game.ply < 2) return;
    app.deselect(); app.game.undo(2); app.resyncBoard(); app.board.setCheck(app.game.inCheck() ? app.game.kingSquare(app.game.turn) : null); app.sound.ui();
  }
  async onGameEnd(r) {
    const { app } = this, run = this.run; app.thinking = false; app.busy = false; app.deselect(); if (!this.lesson) return;
    if (r.winner) { app.sound.checkmate?.(); await Promise.race([app.board.toppleKing(app.game.kingSquare(r.winner === 'w' ? 'b' : 'w')), sleep(2200)]); if (run !== this.run) return; }
    this.over = true; this.paint(); if (r.winner === 'b') this.errors += 1;
    const again = ['refresh', () => tn('משחק נוסף', 'Play again'), () => { app.sound.ui(); this.step(this.i, true); }];
    this.say(() => (r.winner === 'w' ? tn('ניצחת את המורה. המשחק הראשון שלך, והוא נגמר טוב.', 'You beat your teacher. Not a bad first game.') : r.winner ? tn('הפעם אני. שיחקת משחק שלם, ועכשיו אתה יודע איך זה נגמר.', 'I got this one. You played a full game, and now you know how they end.') : tn('תיקו. זה קורה גם לאלופים.', 'A draw. Happens to champions too.')),
      [again, ['', () => tn('סיימתי', 'Done'), () => this.forward(), 'primary']], r.winner === 'w' ? 'good' : '');
  }

  // ---------- סוף שיעור ----------
  finish() {
    if (this.finished) return; this.finished = true;
    const { app } = this, l = this.lesson, st = this.st, slips = this.errors + this.hints + this.extra, stars = slips === 0 ? 3 : slips <= 3 ? 2 : 1, first = !st.stars[l.id];
    const map = { ...st.stars, [l.id]: Math.max(stars, st.stars[l.id] || 0) }, full = lessonsOf(l.c).every((x) => map[x.id]) && !st.cert.includes(l.c);
    this.save({ stars: map, cert: full ? [...st.cert, l.c] : st.cert });
    if (first) app.track.add('lesson');
    const gems = first ? LESSON_GEMS : 0; if (gems + (full ? CLASS_GEMS : 0)) app.economy.addGems(gems + (full ? CLASS_GEMS : 0), 'school');
    app.sound.lessonDone(); app.fx.confetti?.([0, 2, 0], 60); this.over = true; this.paint();
    const nx = LESSONS[LESSONS.indexOf(l) + 1];
    const done = () => {
      this.say(() => (nx ? tn('סיימת את השיעור.', 'Lesson done.') : tn('סיימת את כל השיעורים. עכשיו המפה מחכה לך.', "That's every lesson. Now the map is waiting.")),
        [['doc', () => tn('כל השיעורים', 'All lessons'), () => this.exit()], nx ? ['', () => `${tn('הבא', 'Next')}: ${tn(...nx.t)}`, () => this.start(nx.id), 'primary'] : ['compass', () => t('map'), () => app.openMap(), 'primary']], 'good');
      const base = this.last; this.last = () => { base(); this.bubble.append(h('span', { class: 'les-prize' }, starRow(stars, 26), gems ? h('span', { class: 'reward' }, icon('gem', { size: 18 }), h('bdi', { dir: 'ltr' }, `+${gems}`)) : null)); }; this.last();
    };
    done(); if (full) this.certificate(l.c);
  }
  certificate(c) {
    const cl = CLASSES.find((x) => x.id === c), name = this.app.store.get('profile')?.name || '';
    this.app.ui.modal({ title: tn('תעודת סיום', 'Certificate'), titleIcon: 'cap', center: true, className: 'cert-modal',
      body: h('div', { class: 'cert' }, h('small', {}, tn('בית הספר לשחמט', 'Chess School')), h('h3', {}, name), h('p', {}, tn(`סיים את כיתה ${'אבגד'[c - 1]}: ${cl.t[0]}`, `completed class ${c}: ${cl.t[1]}`)), h('div', { class: 'cert-pcs', 'aria-hidden': 'true' }, Object.values(GLYPH).join(' ')), h('div', { class: 'reward' }, icon('gem', { size: 20 }), h('bdi', { dir: 'ltr' }, `+${CLASS_GEMS}`))),
      actions: [{ label: tn('תודה', 'Thanks'), primary: true, onClick: (m) => m.close() }] });
  }
}

/** שחקן חדש: שואלים פעם אחת אם הוא יודע לשחק. מחזיר 'learn' אם הוא בחר ללמוד */
export async function askNewPlayer(app) {
  if (app.store.get('askedSchool') || app.progression.conqueredCount() || app.store.get('seenTutorial') || (app.store.get('school')?.stars && Object.keys(app.store.get('school').stars).length)) return null;
  for (let i = 0; i < 60 && (app.ui.modals.length || app.busy || app.map.isOpen); i++) await sleep(500);
  if (app.ui.modals.length || app.busy || app.map.isOpen || !app.atHub || app.game.ply) return null;
  app.store.set({ askedSchool: true });
  return new Promise((resolve) => {
    let r = 'play';
    app.ui.modal({ title: tn('שיחקת פעם שחמט?', 'Have you played chess before?'), titleIcon: 'knight', center: true, body: tn('בבית הספר לומדים מאפס, בחינם. אפשר לחזור אליו מהמפה מתי שרוצים.', "The school teaches you from zero, for free. It's on the map whenever you want it."), onClose: () => { resolve(r); if (r === 'learn') app.travelTo(SCHOOL_ID, { overview: true, lesson: 'rook' }); },
      actions: [{ label: tn('לא, תלמדו אותי', 'No, teach me'), onClick: (m) => { r = 'learn'; m.close(); } }, { label: tn('כן, אני יודע', 'Yes, I know how'), primary: true, onClick: (m) => m.close() }] });
  });
}
