/**
 * המסלול העונתי: נקודות על ניצחונות, שיעורים וחידות → רמות → פרסים. הפרסים ניתנים לבד, בלי לאסוף ידנית.
 * נשמר ב-economy.s.track: { id, pts, pass }. עונה חדשה מתחילה מאפס, ומה שהרווחת נשאר שלך.
 */
import { h, withIcon } from '../ui/UI.js';
import { icon } from '../ui/icons.js';
import { tn, shortName } from '../ui/i18n.js';
import { SEASON_PASS, POINTS, LEVELS, LEVEL_POINTS, seasonAt, freeReward, passReward } from '../config/Offers.js';
import { findSkin } from '../config/EconomyConfig.js';
import { realPurchase, productInfo, realPrice } from '../ui/PurchaseUI.js';

export class Track {
  constructor(app) { this.app = app; }
  get season() { return seasonAt(); }
  get st() { return this.app.economy.track(); }
  level(p = this.st.pts) { return Math.min(LEVELS, Math.floor(p / LEVEL_POINTS)); }
  add(kind) {
    const { app } = this, before = this.level(), got = app.economy.addTrackPoints(POINTS[kind] || 0), now = this.level(); if (now <= before) return;
    const gems = got.gems; setTimeout(() => { app.sound.level(); app.ui.toast(`${tn(`${this.season.he}: רמה ${now}`, `${this.season.en}: level ${now}`)}${gems ? ` · +${gems}` : ''}`, { kind: 'gold', icon: this.season.icon, duration: 3800 }); }, 2600);
  }
  label(r) {
    if (r.gems) return h('span', { class: 'ch-gem' }, icon('gem', { size: 15 }), h('bdi', { dir: 'ltr' }, `+${r.gems}`)); if (r.item) return h('span', {}, ...withIcon('gift', shortName(r.item), 16));
    const s = findSkin(r.skin); return h('span', {}, ...withIcon(s.icon, tn(`לוח ${s.he}`, `${s.en} board`), 16));
  }
  open() {
    const { app } = this, s = this.season, st = this.st, lv = this.level(), into = lv >= LEVELS ? LEVEL_POINTS : st.pts % LEVEL_POINTS, can = app.economy.canBuyReal(SEASON_PASS), price = realPrice(SEASON_PASS);
    const buy = st.pass ? h('p', { class: 'ok-line' }, ...withIcon('check', tn('המסלול המלא שלך עד סוף העונה', 'The full track is yours this season'), 16)) : can ? h('button', { class: 'btn primary tap', onclick: async () => { const r = await realPurchase(app, productInfo(SEASON_PASS.id), (c) => app.economy.purchasePass(c)); if (r?.ok) { m.close(); this.open(); } } }, ...withIcon('crown', `${tn('המסלול המלא', 'Full track')}${price ? ` · ${price}` : ''}`, 18)) : null; const paid = st.pass || can, terms = can && !st.pass ? h('p', { class: 'muted small' }, tn('קנייה אחת לעונה הזאת, בלי חידוש אוטומטי. הפרסים מהרמות שכבר עברת מגיעים מיד.', 'One purchase for this season, no automatic renewal. Rewards for levels you already passed arrive at once.')) : null;
    const rows = Array.from({ length: LEVELS }, (_, i) => { const n = i + 1, on = n <= lv; return h('div', { class: `trk-row${on ? ' on' : ''}` }, h('b', {}, String(n)), this.label(freeReward(n)), paid && h('span', { class: `trk-pass${st.pass ? '' : ' locked'}` }, st.pass ? null : icon('lock', { size: 13 }), this.label(passReward(n, s)))); });
    const m = app.ui.modal({ title: tn(s.he, s.en), titleIcon: s.icon, className: 'track-modal', body: h('div', { class: `trk${paid ? '' : ' solo'}` },
      h('p', { class: 'muted small' }, tn(`רמה ${lv} מתוך ${LEVELS}. נשארו ${s.daysLeft} ימים.`, `Level ${lv} of ${LEVELS}. ${s.daysLeft} days left.`)), h('div', { class: 'sch-bar' }, h('i', { style: { width: `${(into / LEVEL_POINTS) * 100}%` } })),
      h('p', { class: 'small' }, tn(`ניצחון ${POINTS.win} נקודות, מתחת לים ${POINTS.deep}, שיעור ${POINTS.lesson}, חידה יומית ${POINTS.puzzle}. כל ${LEVEL_POINTS} נקודות הן רמה, והפרס מגיע לבד.`, `A win is ${POINTS.win} points, under the sea ${POINTS.deep}, a lesson ${POINTS.lesson}, the daily puzzle ${POINTS.puzzle}. Every ${LEVEL_POINTS} points is a level, and rewards arrive on their own.`)), buy, terms,
      h('div', { class: 'trk-head' }, h('b', {}, tn('רמה', 'Level')), h('b', {}, tn('חינם', 'Free')), paid && h('b', {}, tn('המסלול המלא', 'Full track'))), h('div', { class: 'trk-list' }, ...rows)) });
    return m;
  }
}
