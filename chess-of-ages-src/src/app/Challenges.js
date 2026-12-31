/**
 * אתגרים: החידה היומית (והרצף), קרב של 3 דקות, איי החוקים המיוחדים, "נסה שוב מהרגע שהכריע", וביטול מהלך.
 * המשחק עצמו נשאר ב-GameApp: כאן רק מה ששונה. app.special = { kind: 'puzzle' | 'blitz' | 'retry', … } או null במשחק רגיל.
 */
import { h, withIcon } from '../ui/UI.js';
import { icon } from '../ui/icons.js';
import { tn } from '../ui/i18n.js';
import { PUZZLES } from '../config/Puzzles.js';
import { ruleOf } from '../config/Rules.js';
import { allIslands, islandDef, BASE_ISLANDS, HUB_ID } from '../config/Islands.js';
import { OPEN_TEST } from '../config/OpenTest.js';
import { GLYPH } from '../game/GameController.js';

const TXT = '\uFE0E';
export const UNDO_COST = 20, UNDO_MAX = OPEN_TEST ? 999 : 3;
export const BLITZ = { ms: 180000, gems: 20, perDay: OPEN_TEST ? 999 : 3 };
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayNo = (k) => Math.round(Date.parse(`${k}T12:00:00Z`) / 86400000);
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
export const puzzleGems = (streak) => 20 + Math.min(7, streak) * 5;

/** לוח קטן ושטוח (לתצוגה מקדימה), עם חץ של מהלך אחד או שניים */
export function miniBoard(fen, arrows = []) {
  const NS = 'http://www.w3.org/2000/svg', el = (n, a, txt) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (txt) e.textContent = txt; return e; };
  const svg = el('svg', { viewBox: '0 0 80 80', class: 'mini-board', role: 'img', 'aria-label': tn('עמדת הלוח', 'Board position') });
  svg.append(el('rect', { width: 80, height: 80, rx: 3, fill: '#e9ddc3' }));
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if ((r + f) % 2) svg.append(el('rect', { x: f * 10, y: r * 10, width: 10, height: 10, fill: '#9a7b57' }));
  const at = (sq) => [(sq.charCodeAt(0) - 97) * 10 + 5, (8 - +sq[1]) * 10 + 5];
  fen.split(' ')[0].split('/').forEach((row, r) => { let f = 0; for (const ch of row) { if (ch >= '1' && ch <= '8') { f += +ch; continue; } const w = ch !== ch.toLowerCase();
    svg.append(el('text', { x: f * 10 + 5, y: r * 10 + 8.4, 'text-anchor': 'middle', 'font-size': 9.4, fill: w ? '#fffaf0' : '#1d1a18', stroke: w ? '#2a2018' : '#f4ead6', 'stroke-width': 0.55, 'paint-order': 'stroke' }, GLYPH.b[ch.toLowerCase()] + TXT)); f++; } });
  for (const [from, to, color] of arrows) {
    const [x1, y1] = at(from), [x2, y2] = at(to), L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, ex = x2 - ux * 3.6, ey = y2 - uy * 3.6;
    svg.append(el('line', { x1: x1 + ux * 2, y1: y1 + uy * 2, x2: ex, y2: ey, stroke: color, 'stroke-width': 1.9, 'stroke-linecap': 'round', opacity: 0.9 }),
      el('path', { d: `M${x2} ${y2}L${ex - uy * 2.6} ${ey + ux * 2.6}L${ex + uy * 2.6} ${ey - ux * 2.6}Z`, fill: color, opacity: 0.95 }));
  }
  return svg;
}

export class Challenges {
  constructor(app) { this.app = app; }

  // ---------- מצב שמור ----------
  get st() { const v = this.app.store.get('challenges'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  save(patch) { this.app.store.set({ challenges: { ...this.st, ...patch } }); }
  solvedToday() { return this.st.day === dayKey(); }
  /** הרצף בתוקף: נפתר היום או אתמול */
  streak() { const s = this.st; return s.day && dayNo(dayKey()) - dayNo(s.day) <= 1 ? s.streak || 0 : 0; }
  blitzLeft() { const s = this.st; return BLITZ.perDay - (s.blitzDay === dayKey() ? s.blitzN || 0 : 0); }
  hasBadge() { return !this.solvedToday(); }
  dailyPuzzle() { return PUZZLES[((dayNo(dayKey()) * 37) % PUZZLES.length + PUZZLES.length) % PUZZLES.length]; }

  // ---------- מסך האתגרים ----------
  open() {
    const { app } = this, p = this.dailyPuzzle(), done = this.solvedToday(), streak = this.streak(), left = this.blitzLeft();
    const card = (cls, ...kids) => h('section', { class: `ch-card ${cls}` }, ...kids);
    const next = this.nextRuleIsland(), rule = next && ruleOf(next);
    const go = (fn) => () => { m.close(); fn(); };
    const body = h('div', { class: 'challenges' },
      card('daily',
        miniBoard(p[0]),
        h('div', { class: 'ch-info' },
          h('h3', {}, ...withIcon('puzzle', tn('החידה היומית', 'Daily puzzle'), 20)),
          h('p', {}, tn(`לבן נותן מט ב-${p[1]} מהלכים`, `White mates in ${p[1]} moves`)),
          h('p', { class: 'ch-streak' }, icon('fire', { size: 18 }), h('b', {}, String(streak)), h('span', {}, streak === 1 ? tn('יום ברצף', 'day in a row') : tn('ימים ברצף', 'days in a row'))),
          done ? h('p', { class: 'ok-line' }, ...withIcon('check', tn('פתרת היום. חידה חדשה מחר', 'Solved today. New puzzle tomorrow'), 16)) : null,
          h('button', { class: `btn tap ${done ? '' : 'primary'}`, onclick: go(() => this.startPuzzle({ daily: !done })) },
            ...(done ? withIcon('refresh', tn('עוד חידה לאימון', 'Practice puzzle'), 18) : [...withIcon('puzzle', tn('פתור', 'Solve'), 18), h('span', { class: 'ch-gem' }, icon('gem', { size: 16 }), `+${puzzleGems(streak + 1)}`)])))),
      card('', h('div', { class: 'ch-ic', 'aria-hidden': 'true' }, icon(app.track.season.icon, { size: 38 })),
        h('div', { class: 'ch-info' }, h('h3', {}, tn(`המסלול העונתי: ${app.track.season.he}`, `Season track: ${app.track.season.en}`)),
          h('p', {}, tn(`רמה ${app.track.level()} מתוך 20. נשארו ${app.track.season.daysLeft} ימים.`, `Level ${app.track.level()} of 20. ${app.track.season.daysLeft} days left.`)),
          h('button', { class: 'btn tap', onclick: go(() => app.track.open()) }, ...withIcon('gift', tn('לפרסים', 'Rewards'), 18)))),
      card('', h('div', { class: 'ch-ic', 'aria-hidden': 'true' }, icon('hourglass', { size: 38 })),
        h('div', { class: 'ch-info' }, h('h3', {}, tn('קרב של 3 דקות', '3-minute battle')),
          h('p', {}, tn('יריב ברמה שלך, 3 דקות לכל צד.', 'An opponent at your level, 3 minutes each.'), ' ', left > 0 ? tn(`נשארו ${left} פרסים היום.`, `${left} rewards left today.`) : tn('הפרסים להיום נגמרו, אפשר להתאמן.', 'No rewards left today, but you can practice.')),
          h('button', { class: 'btn tap', onclick: go(() => this.startBlitz()) }, ...withIcon('swords', tn('לקרב', 'Battle'), 18), left > 0 ? h('span', { class: 'ch-gem' }, icon('gem', { size: 16 }), `+${BLITZ.gems}`) : null))),
      rule ? card('', h('div', { class: 'ch-ic', 'aria-hidden': 'true' }, icon(rule.icon, { size: 38 })),
        h('div', { class: 'ch-info' }, h('h3', {}, `${tn('אי עם חוק מיוחד', 'Special-rule island')} · ${next}`),
          h('p', {}, h('b', {}, tn(rule.he, rule.en)), `: ${tn(rule.dHe, rule.dEn)}`),
          h('button', { class: 'btn tap', onclick: go(() => app.openMap(next)) }, ...withIcon('compass', tn('הראה במפה', 'Show on the map'), 18)))) : null);
    const m = app.ui.modal({ title: tn('אתגרים', 'Challenges'), titleIcon: 'puzzle', body });
    return m;
  }
  nextRuleIsland() { const pr = this.app.progression; for (let id = 5; id <= BASE_ISLANDS; id += 10) if (!pr.isConquered(id)) return id; return null; }

  // ---------- חידה ----------
  async startPuzzle({ daily = false, index = null } = {}) {
    const { app } = this;
    const p = daily ? this.dailyPuzzle() : PUZZLES[index ?? Math.floor(Math.random() * PUZZLES.length)];
    if (!(await app.confirmLeave())) return;
    if (!app.atHub) await app.travelTo(HUB_ID, { battle: false });
    else if (app.map.isOpen) app.map.close();
    await app.startIslandBattle({ special: { kind: 'puzzle', fen: p[0], n: p[1], key: p[2], daily, tries: 0 } });
    app.ui.toast(tn(`לבן נותן מט ב-${p[1]}. מצא את המהלך!`, `White mates in ${p[1]}. Find the move!`), { icon: 'puzzle', duration: 4200 });
  }
  /** מהלך נכון בחידה = כזה ששומר על מט כפוי במספר המהלכים שנשאר */
  accepts(mv) {
    const s = this.app.special, c = this.app.game.chess, left = s.n - Math.floor(this.app.game.ply / 2);
    if (this.app.game.ply === 0) return mv.from + mv.to === s.key;
    c.move({ from: mv.from, to: mv.to, promotion: 'q' });
    const ok = lost(c, left - 1);
    c.undo();
    return ok;
  }
  async wrong(mv) {
    const { app } = this;
    app.special.tries++;
    app.sound.illegal(); app.board.shakeSelected(); app.deselect();
    app.ui.toast(app.special.tries >= 2 ? tn('עוד לא. רמז: בדוק כל שח ואכילה', 'Not yet. Tip: check every check and capture') : tn('זה לא נותן מט בזמן. נסה מהלך אחר', 'That does not mate in time. Try another move'), { kind: 'bad', icon: 'puzzle' });
    return mv;
  }
  /** תשובת השחור: זו שמאריכה הכי הרבה */
  reply() {
    const s = this.app.special, c = this.app.game.chess, left = s.n - Math.ceil(this.app.game.ply / 2), L = c.moves({ verbose: true });
    const long = left > 1 ? L.filter((m) => { c.move(m); const quick = wins(c, left - 1); c.undo(); return !quick; }) : [];
    const pool = long.length ? long : L;
    return pool.find((m) => m.captured) || pool[Math.floor(Math.random() * pool.length)];
  }
  async finishPuzzle(result) {
    const { app } = this, s = app.special, ok = result.winner === 'w';
    app.busy = true; app.ending = true;
    if (ok) {
      app.sound.checkmate();
      const ks = app.game.kingSquare('b');
      await Promise.race([app.board.toppleKing(ks), sleep(2200)]);
      app.sound.victory();
    }
    let gems = 0, streak = this.streak();
    if (ok && s.daily && !this.solvedToday()) {
      streak += 1; gems = puzzleGems(streak);
      this.save({ day: dayKey(), streak, best: Math.max(this.st.best || 0, streak), total: (this.st.total || 0) + 1 });
      app.economy.addGems(gems, 'puzzle'); app.track.add('puzzle');
      if (streak >= 7) app.achievements.unlock('puzzle7');
      app.refreshBadges();
    }
    app.busy = false; app.ending = false;
    const again = (c) => { c.close(); this.startPuzzle({ daily: false }); };
    app.ui.modal({
      title: ok ? tn('פתרת!', 'Solved!') : tn('כמעט', 'So close'), titleIcon: 'puzzle', center: true,
      body: h('div', { class: 'puzzle-done' },
        h('div', { class: 'result-big', 'aria-hidden': 'true' }, icon(ok ? 'trophy' : 'puzzle', { size: 64 })),
        gems ? h('p', { class: 'ch-gem big' }, icon('gem', { size: 24 }), `+${gems}`) : null,
        s.daily && ok ? h('p', { class: 'ch-streak' }, icon('fire', { size: 20 }), h('b', {}, String(streak)), h('span', {}, streak === 1 ? tn('יום ברצף. חזור מחר', 'day in a row. Come back tomorrow') : tn('ימים ברצף. חזור מחר', 'days in a row. Come back tomorrow')))
          : h('p', {}, ok ? (s.tries ? tn('יפה, מצאת את זה.', 'Nice, you found it.') : tn('בניסיון ראשון!', 'First try!')) : tn('נסה חידה אחרת.', 'Try another puzzle.'))),
      actions: [{ label: tn('חזרה', 'Back'), onClick: (c) => c.close() }, { label: tn('עוד חידה', 'Another puzzle'), icon: 'puzzle', primary: true, onClick: again }],
      onClose: () => { if (app.special === s) app.startIslandBattle(); },
    });
  }

  // ---------- קרב של 3 דקות ----------
  async startBlitz() {
    const { app } = this;
    if (!(await app.confirmLeave())) return;
    const my = app.store.get('rating') || 1200;
    const near = allIslands().filter((d) => d.id !== HUB_ID && d.id <= BASE_ISLANDS).sort((a, b) => Math.abs(a.bot.rating - my) - Math.abs(b.bot.rating - my)).slice(0, 5);
    const d = near[Math.floor(Math.random() * near.length)];
    await app.startIslandBattle({ special: { kind: 'blitz', clock: [BLITZ.ms, 0], opponent: d.id } });
  }
  blitzReward() {
    if (this.blitzLeft() <= 0) return 0;
    this.save({ blitzDay: dayKey(), blitzN: BLITZ.perDay - this.blitzLeft() + 1 });
    return BLITZ.gems;
  }

  // ---------- "הרגע שהכריע" ----------
  /** הטעות הגדולה ביותר שלך במשחק: { ply, moveNo, san, fen, played, best } או null */
  turningPoint(reviews, myColor, won) {
    const L = reviews.filter((r) => r && r.color === myColor && r.fen && r.best && r.loss >= (won ? 300 : 150) && r.bestCp > -900);
    if (!L.length) return null;
    const r = L.reduce((a, b) => (b.loss > a.loss ? b : a));
    return { moveNo: Math.ceil(r.ply / 2), san: r.san, fen: r.fen, played: r.uci, best: r.best };
  }
  turningCard(tp, close) {
    return h('div', { class: 'turning' },
      miniBoard(tp.fen, [[tp.played.slice(0, 2), tp.played.slice(2, 4), '#d2553f'], [tp.best.from, tp.best.to, '#2f9e6b']]),
      h('div', {},
        h('h3', {}, ...withIcon('target', tn('הרגע שהכריע', 'The turning point'), 18)),
        h('p', {}, tn('מהלך', 'Move'), ` ${tp.moveNo}: `, h('b', { dir: 'ltr' }, tp.san)),
        h('p', { class: 'tp-key' }, h('span', { class: 'bad' }, tn('מה ששיחקת', 'What you played')), h('span', { class: 'good' }, tn('עדיף היה', 'Better was'))),
        h('button', { class: 'btn small tap', onclick: () => { close(); this.retry(tp); } }, ...withIcon('refresh', tn('שחק שוב מכאן', 'Play on from here'), 16))));
  }
  async retry(tp) { await this.app.startIslandBattle({ special: { kind: 'retry', fen: tp.fen, tp } }); }

  // ---------- ביטול מהלך ----------
  canUndo() { const a = this.app; return a.mode === 'ai' && a.special?.kind !== 'puzzle' && a.game.ply >= 2 && a.canAct(); }
  async undo() {
    const { app } = this;
    if (app.mode !== 'ai' || app.special?.kind === 'puzzle') return;
    if (!this.canUndo()) { app.ui.toast(tn('אפשר לבטל מהלך כשתורך', 'You can take back a move on your turn'), { icon: 'undo' }); return; }
    if ((app.undos || 0) >= UNDO_MAX) { app.ui.toast(tn(`עד ${UNDO_MAX} ביטולים במשחק`, `Up to ${UNDO_MAX} take-backs per game`), { icon: 'undo' }); return; }
    if (!(await this.pay({ cost: UNDO_COST, title: tn('ביטול מהלך', 'Take back a move'), ic: 'undo' }))) return;
    if (!this.canUndo()) { app.economy.addGems(0); return; }
    app.undos = (app.undos || 0) + 1;
    app.deselect(); app.board.clearHint();
    app.game.undo(2);
    app.resyncBoard();
    app.board.setCheck(app.game.inCheck() ? app.game.kingSquare(app.game.turn) : null);
    app.sound.whoosh?.(0.5);
    app.saveGame(); app.updateTension(); app.refreshHud();
  }

  /** תשלום על עזרה: יהלומים, או (בגרסת Play, כשיש פרסומת זמינה ואין שעון) צפייה בפרסומת. מתממש ל-true כששולם */
  async pay({ cost, title, ic }) {
    const { app } = this, ads = app.rewardAds, canAd = ads?.available && ads.status().state === 'ready' && !app.game.clock && navigator.onLine !== false;
    if (!canAd) { if (app.economy.spend(cost)) return true; app.ui.toast(tn('אין מספיק יהלומים', 'Not enough gems'), { kind: 'bad', icon: 'gem' }); return false; }
    const how = await new Promise((resolve) => {
      let v = null;
      app.ui.modal({ title, titleIcon: ic, center: true,
        body: h('p', {}, tn(`אפשר לשלם ${cost} יהלומים, או לצפות בפרסומת עד הסוף ולקבל את זה בחינם.`, `Pay ${cost} gems, or watch an ad to the end and get it free.`)),
        actions: [{ label: tn('צפה בפרסומת', 'Watch an ad'), icon: 'video', onClick: (c) => { v = 'ad'; c.close(); } }, { label: `${cost}`, icon: 'gem', primary: true, disabled: app.economy.gems < cost, onClick: (c) => { v = 'gems'; c.close(); } }],
        onClose: () => resolve(v) });
    });
    if (how === 'gems') return app.economy.spend(cost);
    if (how === 'ad') return ads.watchFor();
    return false;
  }
}

/** הצד שבתור (מגן): במט, או שכל תשובה מפסידה במט תוך n */
function lost(c, n) {
  const L = c.moves();
  if (!L.length) return c.isCheckmate();
  if (n <= 0) return false;
  for (const m of L) { c.move(m); const w = wins(c, n); c.undo(); if (!w) return false; }
  return true;
}
function wins(c, n) {
  const L = c.moves().sort((a, b) => (b.includes('+') || b.includes('#')) - (a.includes('+') || a.includes('#')));
  for (const m of L) { if (n === 1 && !m.includes('#')) { if (m.includes('+')) continue; return false; } c.move(m); const ok = lost(c, n - 1); c.undo(); if (ok) return true; }
  return false;
}
export { islandDef };
