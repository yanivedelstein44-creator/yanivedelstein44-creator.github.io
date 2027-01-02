/**
 * התקדמות: 129 איים, בכל סדר שהשחקן רוצה.
 * - כל אי פתוח לביקור ולכיבוש. איים 1–99 חינם; איים 100–129 הם איי הפרימיום (רכישה חד-פעמית).
 * - אחרי כיבוש: הבוט עוזב לאי המרכזי (אפשר לקנות אותו בחנות), החלק של האי מצטרף לפסיפס במרכז,
 *   ומדי פעם גנבי הזמן מקפיאים עד שלושה איים. מי שמשחרר אי מקבל יהלומים ושבר זמן (config/Thieves.js).
 * - אין יותר שלבי בנייה: כל אי מוצג במלואו, והאי המרכזי גדל עם כל כיבוש.
 */
import { ISLAND_COUNT, FREE_ISLANDS, HUB_ID, PREMIUM_FIRST, BASE_ISLANDS, regionOf, regionIslands } from '../config/Islands.js';

/** ערכת הצלילים/הדמויות (1–10) של כל אי פרימיום — לפי האווירה שלו */
const PREMIUM_KIT = [5, 10, 1, 4, 1, 9, 4, 2, 10, 7, 5, 3, 8, 6, 9, 2, 2, 10, 1, 1, 6, 4, 3, 4, 3, 8, 8, 9, 8, 10];
import { fillFrozen, candidates, WAVE_MS, MAX_FROZEN, SHARDS, SHIELD_AT, DECK_ID } from '../config/Thieves.js';
import { OPEN_TEST } from '../config/OpenTest.js';

export class Progression {
  constructor(store, economy) {
    this.store = store;
    this.economy = economy;
    this.migrate();
  }

  /** שחקנים מגרסה קודמת: שלבים שנבנו → איים כבושים */
  migrate() {
    if (this.store.get('islands')) return;
    const conquered = [];
    const ep = this.store.get('eraProgress') || [];
    for (let r = 1; r <= 10; r++) {
      const k = ep[r - 1] || 0;
      if (!k) continue;
      const list = regionIslands(r);
      conquered.push(...list.slice(0, k >= 2 ? list.length : 5));
    }
    this.store.set({ islands: { conquered, current: HUB_ID } });
  }

  get isl() {
    const v = this.store.get('islands');
    // [qa] a damaged record (no conquered list) counts as missing instead of crashing every screen that reads it
    return v && typeof v === 'object' && Array.isArray(v.conquered) ? v : { conquered: [], current: HUB_ID };
  }
  save(patch) { this.store.set({ islands: { ...this.isl, ...patch } }); }
  get conqueredSet() { return new Set(this.isl.conquered); }
  isConquered(id) { return this.isl.conquered.includes(id); }
  conqueredCount() { return this.isl.conquered.length; }
  baseConqueredCount() { return this.isl.conquered.filter((id) => id <= BASE_ISLANDS).length; }
  /** סדר הכיבוש (לחלקים בפסיפס) */
  conqueredList() { return [...this.isl.conquered]; }
  regionConquered(r) { const set = this.conqueredSet; return regionIslands(r).filter((i) => set.has(i)).length; }

  /** אי מומלץ להמשך: הראשון שעוד לא נכבש וזמין (או null אם כולם נכבשו) */
  frontier() {
    const set = this.conqueredSet;
    for (let i = 1; i <= ISLAND_COUNT; i++) if (!set.has(i) && !this.needsFullGame(i)) return i;
    for (let i = 1; i <= ISLAND_COUNT; i++) if (!set.has(i)) return i;
    return null;
  }
  /**
   * איים רגילים נפתחים לפי הסדר: פתוחים כל האיים עד האי שאחרי הגבוה ביותר שניצחת
   * (אי אפשר לדלג מאי 1 לאי 80). אי שכבר ניצחת או ביקרת בו לא נסגר לעולם.
   * איי הפרימיום (מ-PREMIUM_FIRST) והאי המרכזי תמיד פתוחים (בכפוף לקניית המשחק המלא).
   */
  isUnlocked(id) {
    if (OPEN_TEST || id === HUB_ID || id < 0 || id >= PREMIUM_FIRST) return true;
    if (this.isConquered(id) || this.isVisited(id)) return true;
    let top = HUB_ID;
    for (const c of this.isl.conquered) if (c < PREMIUM_FIRST && c > top) top = c;
    return id <= top + 1;
  }
  /** טעימה: בכל שבוע אי פרימיום אחר פתוח לכולם */
  tasteIsland() { return PREMIUM_FIRST + (Math.floor((Date.now() / 86400000 + 4) / 7) % (ISLAND_COUNT - PREMIUM_FIRST + 1)); }
  needsFullGame(id) { return id > FREE_ISLANDS && !this.economy.ownsFullGame() && id !== this.tasteIsland(); }
  canPlay(id) { return !this.needsFullGame(id); }

  currentIsland() { const c = this.isl.current; return c >= 1 && c <= ISLAND_COUNT ? c : HUB_ID; }
  setCurrent(id) { this.save({ current: id }); }
  /** איים שביקרת בהם (הערפל ירד מהם). אי כזה שעוד לא נכבש — הבוט שלו עדיין שולט בו (הילה במפה) */
  isVisited(id) { return (this.isl.visited || []).includes(id); }
  visit(id) {
    if (id === HUB_ID || id < 0 || this.isVisited(id)) return;
    this.save({ visited: [...(this.isl.visited || []), id] });
  }
  /** הבוט עדיין שולט: ביקרת באי (ניסית להילחם) ועוד לא כבשת אותו */
  botRules(id) { return id !== HUB_ID && this.isVisited(id) && !this.isConquered(id) && !this.needsFullGame(id); }

  /** כיבוש אי. זמן הכיבוש נשמר: ביומיים הראשונים הגנבים לא נוגעים בו */
  conquer(id) {
    if (this.isConquered(id)) return { first: false };
    this.save({ conquered: [...this.isl.conquered, id], wonAt: { ...(this.isl.wonAt || {}), [id]: Date.now() } });
    return { first: true };
  }

  // ---------- גנבי הזמן ----------
  get thieves() { const v = this.isl.thieves; return { frozen: [], next: 0, shards: 0, freed: {}, beaten: 0, deckWins: 0, deckLosses: 0, friend: false, hintDay: '', ...(v && typeof v === 'object' ? v : {}) }; }
  saveThieves(p) { this.save({ thieves: { ...this.thieves, ...p } }); }
  /** גל חדש: כשעברו 6 שעות מהגל הקודם, ממלאים עד שלושה איים. מחזיר true כשמשהו השתנה */
  tickThieves(now = Date.now(), rand = Math.random) {
    const s = this.thieves, next = s.next > now + WAVE_MS ? 0 : s.next; // שעון המכשיר הוזז אחורה: לא נתקעים
    const frozen = s.frozen.filter((f) => this.isConquered(f.id) && this.canPlay(f.id)).slice(0, MAX_FROZEN);
    if (now < next || frozen.length >= MAX_FROZEN) { if (frozen.length !== s.frozen.length) this.saveThieves({ frozen }); return false; }
    const fill = fillFrozen({ ...s, frozen, conquered: this.isl.conquered.filter((id) => this.canPlay(id)), wonAt: this.isl.wonAt || {}, here: this.isl.current, rating: this.store.get('rating') || 800, now }, rand);
    if (fill.length === frozen.length) return false;
    this.saveThieves({ frozen: fill, next: now + WAVE_MS }); return true;
  }
  frozenIslands() { return this.thieves.frozen; }
  thiefAt(id) { return this.thieves.frozen.find((f) => f.id === id) || null; }
  freedTimes(id) { return this.thieves.freed[id] || 0; }
  isShielded(id) { return this.freedTimes(id) >= SHIELD_AT; }
  /** אי שוחרר: שבר זמן, ומגן אחרי השחרור השלישי */
  freeIsland(id) {
    const s = this.thieves, n = (s.freed[id] || 0) + 1;
    this.saveThieves({ frozen: s.frozen.filter((f) => f.id !== id), freed: { ...s.freed, [id]: n }, shards: Math.min(SHARDS, s.shards + 1), beaten: s.beaten + 1 });
    this.save({ piratesBeaten: (this.isl.piratesBeaten || 0) + 1 }); // המונה של ההישגים ממשיך מהשחקנים הוותיקים
    return { times: n, shielded: n >= SHIELD_AT, shards: this.thieves.shards };
  }
  thievesBeaten() { return this.isl.piratesBeaten || 0; }
  deckOpen() { return OPEN_TEST || this.thieves.shards >= SHARDS; }
  /** סוף קרב על הסיפון. ניצחון: השברים נוצלו, וכל האיים הקפואים משתחררים */
  deckResult(won, now = Date.now()) {
    const s = this.thieves;
    if (!won) { this.saveThieves({ deckLosses: s.deckLosses + 1 }); return { first: false, thawed: [] }; }
    this.saveThieves({ shards: 0, frozen: [], next: now + WAVE_MS, deckWins: s.deckWins + 1, deckLosses: 0, friend: true });
    return { first: !s.deckWins, thawed: s.frozen.map((f) => f.id) };
  }
  /** כמה איים עוד אפשר להקפיא (0 = כולם במגן או חדשים) */
  thiefPool(now = Date.now()) { return candidates({ conquered: this.isl.conquered, wonAt: this.isl.wonAt || {}, freed: this.thieves.freed, frozen: [], now }).length; }

  // ---------- כוכבים (1–3 לכל אי, נשמר השיא) ----------
  starsOf(id) { return (this.isl.stars || {})[id] || 0; }
  setStars(id, n) {
    const prev = this.starsOf(id);
    if (n <= prev) return 0;
    this.save({ stars: { ...(this.isl.stars || {}), [id]: n } });
    return n - prev;
  }
  totalStars() { return Object.values(this.isl.stars || {}).reduce((a, b) => a + b, 0); }
  starRewardsClaimed() { return this.isl.starRewards || 0; }
  setStarRewardsClaimed(n) { this.save({ starRewards: n }); }

  // ---------- תצוגה ----------
  /** ערכת התפאורה של אי (העולם שלו). האי המרכזי — מוזיאון הזמן על ערכת השיש */
  displayEra(id = this.currentIsland()) { return id === HUB_ID ? 2 : id === DECK_ID ? 4 : id < -1 ? 9 : id < 0 ? 3 : id >= PREMIUM_FIRST ? (PREMIUM_KIT[id - PREMIUM_FIRST] || 10) : regionOf(id); }
  /** העולם הגבוה שבו נכבש אי כלשהו (לפתיחת חיות הבסיס) */
  maxEraReached() { let m = 1; for (const id of this.isl.conquered) m = Math.max(m, regionOf(id)); return m; }
  /** 'fullGame' — כל האיים החינמיים נכבשו וצריך לפתוח את המשחק; 'complete' — הכול נכבש */
  lockReason() {
    const f = this.frontier();
    if (!f) return 'complete';
    return this.needsFullGame(f) ? 'fullGame' : null;
  }

  resetAll() { this.store.set({ islands: { conquered: [], current: HUB_ID } }); }
}
