/**
 * גנבי הזמן במשחק: מי היריב באי קפוא, מה רואים ומתי הצבע חוזר, הסיפון עם מלך הרגע האחרון, והצל שלך.
 * השחמט עצמו רגיל לגמרי: שום כלל לא משתנה כאן, רק היריב והתפאורה. הכללים והמספרים ב-config/Thieves.js, המצב נשמר ב-Progression.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { Chess } from 'chess.js';
import { h, withIcon } from '../ui/UI.js';
import { icon } from '../ui/icons.js';
import { t, tn } from '../ui/i18n.js';
import * as CloudWipe from '../ui/CloudWipe.js';
import { captainOf, thiefGems, leaderRating, LEADER, DECK_ID, DECK_FIRST_GEMS, DECK_GEMS, DECK_ITEM, SHARDS, SHIELD_AT } from '../config/Thieves.js';
import { thiefLine } from '../config/BotLines.js';
import { Deck, flyOver } from '../scene/ThiefShip.js';
import { SEA_Y } from '../scene/Sea.js';
import { shadeMaterial } from '../scene/Frost.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const strength = (rating) => Math.max(0, Math.min(1, (rating - 400) / 2000));
/** חמישה שברי זמן: מלאים ואלה שעוד חסרים */
export const shardRow = (n, size = 22) => h('span', { class: 'shards', role: 'img', 'aria-label': `${n} / ${SHARDS}` }, ...Array.from({ length: SHARDS }, (_, i) => h('i', { class: i < n ? 'on' : '' }, icon('hourglass', { size }))));

export class Thieves {
  constructor(app) { this.app = app; }
  get pr() { return this.app.progression; }
  onDeck() { return this.app.homeIsle === DECK_ID; }

  // ---------- היריב ----------
  /** היריב באי שכבר ניצחת: הקפטן או הצל אם האי קפוא, אחרת השליט הקודם במשחק אימון */
  islandOpponent(d) {
    const f = this.pr.thiefAt(d.id);
    if (!f) { const b = d.bot; return { ...this.face(b), islandId: d.id, avatar: b.emblem, rating: b.rating, strength: b.strength, isAI: true, boss: d.boss, practice: true }; }
    if (f.shadow) return { ...this.shadowFace(), islandId: d.id, isAI: true, thief: 'shadow' };
    const c = captainOf(d.id, this.pr.freedTimes(d.id)); return { ...this.face(c), islandId: d.id, avatar: 'hourglass', rating: c.rating, strength: c.strength, isAI: true, thief: 'thief' };
  }
  face(b) { return { name: tn(b.name.he, b.name.en), title: tn(b.title.he, b.title.en), pet: b.pet, petHue: b.petHue, petScale: b.petScale, loadout: b.loadout, look: b.look }; }
  shadowFace() {
    const { app } = this, e = app.economy, r = app.store.get('rating') || 800, me = String(app.store.get('profile')?.name || '').trim();
    return { name: me ? tn(`הצל של ${me}`, `${me}’s shadow`) : tn('הצל שלך', 'Your shadow'), title: tn('מכיר כל מהלך שלך', 'Knows your every move'), avatar: 'knight', pet: e.pet, petHue: e.petHue, petScale: 1, loadout: { ...e.loadout }, look: {}, rating: r, strength: strength(r) };
  }
  leader() { const s = this.pr.thieves, r = leaderRating(this.app.store.get('rating') || 800, s.deckLosses); return { ...this.face(LEADER), avatar: 'hourglass', islandId: DECK_ID, rating: r, strength: strength(r), isAI: true, thief: 'king' }; }
  line(event) { const who = this.app.opponent?.thief; return thiefLine(who, who === 'king' && event === 'intro' && this.pr.thieves.friend ? 'friend' : event); }

  // ---------- האי הקפוא ----------
  /** נקרא בכל הצגה של אי. רק באי שלך (לא בזירה ולא באי בית) */
  scene(id) {
    const { app } = this, on = id > 0 && !app.arenaIsland && !!this.pr.thiefAt(id); this.endShip?.(); this.endShip = null;
    app.sm.frost.set(on, [app.board.group, app.avatars?.w.group, app.avatars?.b.group, app.pets?.w.group, app.pets?.b.group].filter(Boolean)); this.setDeck(id === DECK_ID);
    if (on) this.endShip = flyOver(app.sm);
  }

  /** הצל: אותה דמות ואותה חיה, כהות ועם קו אור. חומר אחד לכולן, והמקורי נשמר לחזרה */
  dress() {
    const { app } = this, on = app.opponent?.thief === 'shadow' && app.mode === 'ai'; if (!on && !this.shaded) return; this.shaded = on; this.shade ||= shadeMaterial();
    for (const g of [app.avatars.b.body, app.pets.b.rig?.root]) g?.traverse((o) => { if (!o.isMesh) return; if (on && o.material !== this.shade && !o.material.transparent) { o.userData.real = o.material; o.material = this.shade; } else if (!on && o.userData.real) { o.material = o.userData.real; o.userData.real = null; } });
  }

  /** ניצחון על קפטן: הפרס, השבר והצבע שחוזר מהמשבצת של המט */
  win(id) {
    const { app } = this, f = this.pr.thiefAt(id); if (!f) return null; const res = this.pr.freeIsland(id), gems = (thiefGems(id) + (f.shadow ? 40 : 0)) * app.economy.gemMultiplier(); app.economy.addGems(gems, 'thieves');
    app.achievements.unlock('pirates1'); if (this.pr.thievesBeaten() >= 10) app.achievements.unlock('pirates10'); if (f.shadow) app.achievements.unlock('shadow1');
    const msg = res.shielded ? tn('האי קיבל מגן זמן: הוא לא יקפא יותר לעולם', 'This island has a time shield: it will never freeze again') : tn('הזמן באי זז שוב', 'Time is moving again on this island');
    return { gems, msg, shards: res.shards };
  }
  async thaw(square) {
    const { app } = this; if (!app.sm.frost.on) return; const at = app.board.squareWorld(square || app.game.kingSquare('b') || 'e8'); app.sound.chime?.(2); app.sound.whoosh?.(0.5); app.fx.sparkle([at.x, 0.8, at.z], 60, [0xffe08a, 0xfff3cc, 0xffc83a], 0.9);
    if (!app.sm.reducedMotion) app.sm.animateCamera(new THREE.Vector3(5, 13.5, 23), new THREE.Vector3(0, 1.5, -4), 2.2, 'power2.inOut'); await app.sm.frost.thaw(at); await sleep(app.sm.reducedMotion ? 0 : 500);
  }

  // ---------- הפתיחות שלך (בשביל הצל) ----------
  /** חמשת המהלכים הראשונים שלך בכל קרב רגיל, 12 הקרבות האחרונים */
  learn() {
    const { app } = this; if (app.mode !== 'ai' || app.special || app.game.startFen || app.myColor !== 'w') return; const mine = app.game.history().filter((m) => m.color === 'w').slice(0, 5).map((m) => m.lan); if (mine.length < 3) return;
    app.store.set({ openings: [...(Array.isArray(app.store.get('openings')) ? app.store.get('openings') : []), mine].slice(-12) });
  }
  /** המהלך שאתה היית משחק, במראה (הצל משחק בשחור). רק אם הוא חוקי ולא נותן כלי במתנה */
  async shadowMove() {
    const { app } = this; if (app.opponent?.thief !== 'shadow' || app.game.startFen) return null; const his = app.game.history(), done = his.filter((m) => m.color === 'b').map((m) => mirror(m.lan)), i = done.length, book = app.store.get('openings'); if (i > 4 || !Array.isArray(book)) return null;
    const count = {}; for (const o of book) if (Array.isArray(o) && o[i] && done.every((m, k) => o[k] === m)) count[o[i]] = (count[o[i]] || 0) + 1; const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0]; if (!best) return null;
    const lan = mirror(best[0]), c = new Chess(app.game.fen); let mv = null; try { mv = c.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] || 'q' }); } catch { return null; }
    const before = app.game.beforeFens(), [a, b] = [await app.ai.analyze({ fen: mv.before, history: before, timeMs: 200, maxDepth: 6 }), await app.ai.analyze({ fen: mv.after, history: [...before, mv.before], timeMs: 200, maxDepth: 6 })];
    return a.score + b.score > 110 ? null : { move: { from: mv.from, to: mv.to } };
  }

  // ---------- הסיפון ----------
  setDeck(on) {
    const { app } = this, { sm } = app; if (on === !!this.deck) return;
    if (on) { this.deck = new Deck(); sm.world.add(this.deck.group); this.stop = sm.onUpdate((dt, t) => { this.deck?.update(dt, t); this.sand(); }); } else { this.stop?.(); this.fallen?.parent?.remove(this.fallen); this.fallen = null; sm.world.remove(this.deck.group); this.deck.dispose(); this.deck = null; this.paint(); }
    sm.island.visible = !on; if (sm.rim) sm.rim.group.visible = !on; for (const g of sm.islets) g.visible = !on; if (on) sm.sea.setCoast(0.4, [], [], { id: 'deck', max: 0, radius: () => -90 }); /* ים פתוח, בלי חוף */ sm.sea.mesh.position.y = on ? SEA_Y - 30 : SEA_Y; if (app.horizon) app.horizon.group.visible = !on;
  }
  /** החול: כמה זמן נשאר למלך. כשאתה מוביל הוא אוזל, כשהוא מוביל החול עולה בחזרה */
  sand() {
    const { app, deck } = this; if (!deck || app.special?.kind !== 'deck') return; const last = app.game.result ? null : app.game.reviews.findLast?.((r) => r), cp = last ? (last.color === 'w' ? last.playedCp : -last.playedCp) : app.game.captured().material * 90;
    if (!app.game.result) deck.glass.set(0.5 - 0.44 * Math.tanh(cp / 420)); this.chip?.style.setProperty('--f', deck.glass.f.toFixed(3));
  }
  /** שעון החול הקטן ליד הלוח: המצלמה בקרב קרובה ללוח, ומכאן רואים כמה זמן נשאר למלך */
  paint() {
    this.chip?.remove(); this.chip = null; if (!this.deck) return; const box = h('span', { class: 'sand', 'aria-hidden': 'true' }, h('i', { class: 'up' }), h('i', { class: 'down' }));
    this.chip = this.app.root.appendChild(h('div', { class: 'deep-chip sand-chip' }, box, h('span', {}, tn('הזמן של המלך', 'The king’s time'))));
  }
  onCheck() { this.deck?.glass.pause(1.3); }

  async play() {
    const { app } = this; if (this.moving || app.busy || app.traveling || !this.pr.deckOpen()) return; if (!this.onDeck() && !(await app.confirmLeave())) return;
    this.moving = true; app.busy = true; app.sound.ui(); app.ui.closeAll();
    try {
      await CloudWipe.cover(0.45); if (app.map.isOpen) app.map.close(); if (app.arenaIsland) await app.showArenaIsland(null); app.deep.leaveIsle(); app.school.leave();
      if (!this.onDeck()) { app.homeIsle = DECK_ID; app.ui.setDock(false); app.showIsland(DECK_ID); } this.begin(); const intro = app.playIslandIntro(DECK_ID); CloudWipe.reveal(0.7); await intro;
    } finally { app.busy = false; this.moving = false; }
    setTimeout(() => app.botSay('intro', true), 400);
  }
  begin() {
    const { app } = this; app.mode = 'ai'; app.myColor = 'w'; app.residentOpp = null; app.undos = 0; app.game.stopClock(); app.special = { kind: 'deck' }; app.resetBoardState(); app.store.set({ savedGame: null });
    app.setupOpponentForMode(); app.applyLoadout(); this.mask(true); app.ui.setActions('ai'); this.paint(); if (this.deck) { this.deck.run = false; const g = this.deck.glass; g.f = g.goal = 0.5; g.hold = 0; } app.refreshHud();
  }
  leave() {
    const { app } = this; if (!this.onDeck()) return; app.homeIsle = null; app.special = null; app.showIsland(app.islandId); app.ui.setDock(app.atHub); app.mode = 'ai'; app.resetBoardState(); app.setupOpponentForMode(); app.applyLoadout(); app.ui.setActions('ai'); app.refreshHud(); app.sm.toGameplay(0, 'w');
  }
  mask(on) { const m = this.app.avatars.b.headSlot.getObjectByName('mask'); if (m) { m.visible = on; m.position.set(0, -0.055, 0.168); m.rotation.set(0, 0, 0); m.scale.setScalar(1); } this.fallen?.parent?.remove(this.fallen); this.fallen = null; return m; }

  /** הניצחון על המלך: המסכה נופלת, הוא מחייך, שעון החול מתהפך והמחוגים רצים */
  async finale() {
    const { app, deck } = this, av = app.avatars.b, m = av.headSlot.getObjectByName('mask'), calm = app.sm.reducedMotion;
    const look = av.group.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.5, 0)); if (!calm) app.sm.animateCamera(look.clone().add(new THREE.Vector3(1.1, 1.1, 6.2)), look.clone().add(new THREE.Vector3(0, 0.9, 0)), 1.3, 'power2.inOut');
    await sleep(calm ? 200 : 1100);
    if (m) { const c = (this.fallen = m.clone()); m.visible = false; app.sm.world.add(c); m.getWorldPosition(c.position); m.getWorldQuaternion(c.quaternion); m.getWorldScale(c.scale); app.sound.whoosh?.(0.4); gsap.to(c.position, { y: 0.06, z: c.position.z + 0.7, duration: 0.8, ease: 'bounce.out' }); gsap.to(c.rotation, { x: -Math.PI / 2, z: 0.5, duration: 0.7 }); }
    gsap.to([av.head.rotation, av.torso.rotation], { x: 0, duration: 0.5, delay: 0.5 }); av.setPose(1, 0.6); await sleep(calm ? 300 : 900);
    app.botSay('lose', true); app.fx.confetti([0, 4, -12], 120); app.sound.chime?.(2); if (deck) { deck.run = true; await deck.glass.flip(calm ? 0.3 : 1.7); deck.glass.set(0.8); } await sleep(calm ? 300 : 1100);
  }
  /** הפרס. בפעם הראשונה: 150 יהלומים ומטה שעון החול. אחר כך יהלומים */
  reward(won) {
    const { app } = this, r = this.pr.deckResult(won); if (!won) return { gems: 0, msg: tn('בפעם הבאה הוא ישחק קצת יותר חלש. השברים נשארים אצלך.', 'Next time he plays a little weaker. You keep your shards.') };
    const gems = (r.first ? DECK_FIRST_GEMS : DECK_GEMS) * app.economy.gemMultiplier(); app.economy.addGems(gems, 'deck'); app.achievements.unlock('lastking'); if (!app.economy.ownsItemPermanently(DECK_ITEM)) app.economy.grantItem(DECK_ITEM);
    return { gems, msg: r.first ? tn('קיבלת את מטה שעון החול! והמלך? הוא עבר לגור באי המרכזי, ושומר לך רמז אחד חינם בכל יום.', 'You got the Hourglass Staff! And the king? He moved to your Central Island and keeps one free hint a day for you.') : tn('הזמן זז שוב בכל האיים.', 'Time moves again on every island.') };
  }

  // ---------- החבר שנשאר ----------
  freeHint() { const s = this.pr.thieves; return s.friend && s.hintDay !== today(); }
  useHint() { this.pr.saveThieves({ hintDay: today() }); this.app.ui.toast(tn('הרמז של היום, מתנה ממלך הרגע האחרון', 'Today’s hint, a gift from the Last-Moment King'), { kind: 'gold', icon: 'hourglass' }); }

  // ---------- מה כתוב במפה ----------
  /** הכרטיס של הספינה */
  card() {
    const { app } = this, s = this.pr.thieves, open = this.pr.deckOpen(), n = s.frozen.length, pic = h('div', { class: 'portrait frozen' }, icon('hourglass', { size: 44, cls: 'ph' })); app.thumbs.avatar('lastking', LEADER.loadout, LEADER.look, 220).then((url) => { if (url) pic.replaceChildren(h('img', { src: url, alt: '' })); });
    const text = open ? tn('חמשת השברים אצלך, והסיפון פתוח. מלך הרגע האחרון מחכה לך ליד הלוח.', 'You have all five shards and the deck is open. The Last-Moment King is waiting at the board.') : n ? tn('שחרר איים קפואים. כל אי נותן שבר זמן, וחמישה שברים פותחים את הסיפון.', 'Free the frozen islands. Each gives a time shard, and five shards open the deck.') : tn('הגנבים יחזרו עם איים קפואים חדשים.', 'The thieves will be back with new frozen islands.');
    return [h('div', { class: 'card-top' }, pic, h('div', { class: 'card-info' }, h('h3', {}, tn('הספינה של גנבי הזמן', 'The Time Thieves’ ship')), h('div', { class: 'bot-line' }, h('b', {}, tn(LEADER.name.he, LEADER.name.en)), h('span', {}, ` · ${s.friend ? tn(LEADER.friend.he, LEADER.friend.en) : tn(LEADER.title.he, LEADER.title.en)}`)), h('div', { class: 'shard-line' }, shardRow(open ? SHARDS : s.shards)))),
      h('p', { class: 'thief-text' }, text), h('div', { class: 'card-actions' }, open ? h('button', { class: 'btn primary go tap', onclick: () => this.play() }, ...withIcon('swords', tn('עלה לסיפון', 'Board the ship'), 20)) : n ? h('button', { class: 'btn primary go tap', onclick: () => app.map.select(s.frozen[0].id) }, ...withIcon('hourglass', tn('אל אי קפוא', 'To a frozen island'), 20)) : null)];
  }
  /** שורה קטנה בכרטיס של אי: כמה חסר למגן, או שהוא כבר מוגן */
  note(id) { const n = this.pr.freedTimes(id); return this.pr.isShielded(id) ? tn('מגן זמן: האי הזה לא יקפא יותר', 'Time shield: this island never freezes again') : this.pr.thiefAt(id) ? tn(`שחרור ${n + 1} מתוך ${SHIELD_AT} עד מגן זמן קבוע`, `Free ${n + 1} of ${SHIELD_AT} for a permanent time shield`) : ''; }
  /** הכפתור במפה עובר בין האיים הקפואים לבין הספינה כשהסיפון פתוח. כך מגיעים לסיפון גם במקלדת ובקורא מסך */
  stops() { return [...this.pr.frozenIslands().map((f) => f.id), ...(this.pr.deckOpen() ? [DECK_ID] : [])]; }
  /** קפיצה לאי הקפוא הבא */
  next() { const ids = this.stops(), i = ids.indexOf(this.app.map.selected); return ids[(i + 1) % ids.length]; }
}

const mirror = (lan) => lan[0] + (9 - lan[1]) + lan[2] + (9 - lan[3]) + (lan[4] || '');
