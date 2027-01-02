// איזון היהלומים: מדמה שחקנים לפי המספרים האמיתיים של המשחק, ונכשל כשהחנות נגמרת מהר מדי או כשסט יקר מדי. הרצה: npm run test:economy
import assert from 'node:assert/strict';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' }), load = (p) => vite.ssrLoadModule(p);
globalThis.localStorage ??= (() => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; })();
const S = await load('/src/config/Sets.js'), C = await load('/src/config/EconomyConfig.js'), { PETS } = await load('/src/config/Pets.js'), O = await load('/src/config/Offers.js'), { ADS } = await load('/src/config/AdsConfig.js'), { ACHIEVEMENTS } = await load('/src/core/Achievements.js'), E = await load('/src/core/Economy.js'), I = await load('/src/ui/i18n.js');
const seed = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// ---- הרשימה עצמה ----
const all = C.ALL_WEARABLES, ids = all.map((x) => x.id); assert.equal(new Set(ids).size, ids.length, 'מזהה כפול');
assert.equal(S.SETS.length, 10); for (const s of S.SETS) { assert.equal(S.setParts(s).length, 5, s.id); for (const id of S.setParts(s)) { const x = PETS[id] || C.findWearable(id); assert(x, `חסר ${id}`); assert(s.product ? x.price === 0 && x.paid : x.price >= 150 && !x.prize, `מחיר ${id}`); } }
for (const x of all) if (x.price === 0) assert(x.prize || x.base || /starter|wood|none/.test(x.id), `חינם בטעות: ${x.id}`);
for (const x of [...all, ...Object.values(PETS)]) assert(I.ITEM_SHORT[x.id], `אין שם קצר: ${x.id}`);
const R = { common: [150, 300], rare: [350, 600], epic: [650, 900], legendary: [1000, 1500] };
for (const x of S.SET_ITEMS) if (x.price) assert(x.price >= R[x.rarity][0] && x.price <= R[x.rarity][1], `${x.id}: ${x.price} לא בטווח של ${x.rarity}`);
// ---- מה יש לקנות ----
const shop = [...all.filter((x) => x.price && !x.prize), ...Object.values(PETS).filter((x) => x.price && !x.product && !x.paid), ...O.HOME_DECOR, ...O.BUBBLES.filter((x) => x.price)].map((x) => x.price).sort((a, b) => a - b);
const total = shop.reduce((a, b) => a + b, 0), old = total - S.SET_ITEMS.reduce((a, x) => a + (x.price || 0), 0) - Object.values(S.SET_PETS).reduce((a, x) => a + x.price, 0), setPrice = S.SETS.filter((s) => !s.product).map((s) => ({ id: s.id, p: Math.round(S.setParts(s).reduce((a, id) => a + (PETS[id] || C.findWearable(id)).price, 0) * (1 - S.SET_DISCOUNT) / 10) * 10 }));
const withSets = old + setPrice.reduce((a, x) => a + x.p, 0);
// ---- שחקנים ----
function play({ days, wins, conquer, ads, done = 0, ach = 1, sea }, goal, rnd = seed(7)) {
  let gems = done ? 0 : C.ECONOMY.welcomeGems, isl = done, streak = 0, day = 0, week = 0, bought = null; const A = done ? [] : ACHIEVEMENTS.filter((a) => a.gems <= 300).map((a) => a.gems).sort((a, b) => a - b), log = [];
  for (; day < 900; day++) {
    if (rnd() < days / 7) {
      streak = streak % 7 + 1; gems += C.DAILY_STREAK[streak - 1].gems;
      for (let i = 0; i < wins; i++) { if (rnd() > wins - i) break; if (isl < 99 && rnd() < conquer) { isl++; gems += C.ECONOMY.islandBase != null ? C.ECONOMY.islandBase : 40 + isl * 2 + (isl % 10 === 0 ? 60 : 0); if (!done && [5, 25, 50, 99].includes(isl)) gems += ACHIEVEMENTS.find((a) => a.id === `island${isl}`).gems; } else gems += rnd() < 0.35 ? 25 + 1.7 * (isl || 1) : 10 + 0.8 * (isl || 1); }
      gems += ads * ADS.rewardGems + sea * 10; if (A.length && rnd() < 0.3 * ach) gems += A.shift();
    } else streak = 0;
    if (day === 29) log.push(Math.round(gems)); if (bought == null && gems >= goal) { bought = day + 1; if (log.length) break; }
  }
  return { day: bought ?? 900, month: log[0] };
}
const P = { 'יומי': { days: 6.7, wins: 4, conquer: 0.5, ads: 1, sea: 2 }, 'רגיל': { days: 4.5, wins: 3, conquer: 0.6, ads: 0.3, sea: 1.5 }, 'מזדמן': { days: 2.5, wins: 2, conquer: 0.7, ads: 0, sea: 1 }, 'סיים הכול': { days: 6.7, wins: 4, conquer: 0, ads: 1, done: 99, sea: 2 } };
const avg = setPrice.reduce((a, x) => a + x.p, 0) / setPrice.length, out = {};
for (const [k, p] of Object.entries(P)) out[k] = { 'חודש ראשון': play(p, 1e9).month, 'סט ראשון ביום': play(p, Math.min(...setPrice.map((x) => x.p))).day, 'החנות הישנה, ימים': play(p, old).day, 'הכול עם הסטים, ימים': play(p, withSets).day };
console.log(`בחנות ביהלומים: ${shop.length} פריטים, ${total} יהלומים (${withSets} עם הנחת הסטים), מתוכם ישנים ${old}`); console.table(out); console.log(setPrice.map((x) => `${x.id} ${x.p}`).join(' | '), '| ממוצע', Math.round(avg));
assert(out['יומי']['הכול עם הסטים, ימים'] >= 55, 'השחקן היומי קונה הכול מהר מדי'); assert(out['סיים הכול']['הכול עם הסטים, ימים'] >= 55, 'מי שסיים הכול קונה הכול מהר מדי'); assert(out['יומי']['סט ראשון ביום'] <= 12 && out['רגיל']['סט ראשון ביום'] <= 21 && out['מזדמן']['סט ראשון ביום'] <= 45, 'סט ראשון רחוק מדי');
// ---- אקראי: 300 שחקנים קונים ומחליפים בלי סדר. היתרה לא שלילית, וכל מה שמולבש שייך לשחקן ----
const sets = S.SETS.map((s) => s.id), buyable = all.filter((x) => x.price).map((x) => x.id);
for (let k = 0; k < 300; k++) {
  localStorage.removeItem(C.ECONOMY.storageKey); const r = seed(k + 1), e = new E.Economy(), pick = (a) => a[Math.floor(r() * a.length)]; e.s.gems = Math.floor(r() * 30000);
  for (let i = 0; i < 40; i++) {
    const g = e.gems, c = r();
    if (c < 0.3) { const s = pick(S.SETS), o = e.setOffer(s), b = e.buySet(s.id); if (s.product) assert(!b.ok, 'סט בכסף נקנה ביהלומים'); else if (b.ok) { assert.equal(e.gems, g - o.price); assert(o.price <= o.full && !e.setOffer(s).missing.length); } else assert.equal(e.gems, g); }
    else if (c < 0.55) { const id = pick(buyable), had = e.ownsItemPermanently(id), b = e.buyItem(id); assert.equal(b.ok, !had && g >= C.findWearable(id).price); }
    else if (c < 0.7) e.equipItem(pick(ids)); else if (c < 0.8) e.equipSet(pick(sets)); else if (c < 0.9) { const s = pick(S.PAID_SETS); r() < 0.5 ? e.giveBundle(s.product) : e.takeBundle(s.product); } else if (c < 0.95) { e.giveBundle('all_in'); e.takeBundle('all_in'); } else { const b = e.collectSea(r); if (b) assert(b.gems >= 5 && b.gems <= 15); }
    assert(e.gems >= 0 && Number.isInteger(e.gems)); for (const [slot, id] of Object.entries(e.loadout)) assert(e.ownsItem(id) && C.findWearable(id).slot === slot, `${slot} ${id}`); assert(e.ownsPet(e.pet, 1));
  }
}
// מה הים הביא: שתיים ביום, ושלושה פרסים אחרי 120 מציאות
{ localStorage.removeItem(C.ECONOMY.storageKey); const e = new E.Economy(); let n = 0; for (let d = 0; d < 70; d++) { if (e.s.sea) e.s.sea.day = ''; while (e.collectSea(seed(d))) n++; } assert.equal(n, 140); assert(S.SEA_PRIZES.every((id) => e.ownsItem(id))); }
// סט בכסף: קנייה חוזרת, שחזור והחזר
{ localStorage.removeItem(C.ECONOMY.storageKey); const e = new E.Economy(); assert(e.grantStoreProduct('set_ice', 'T1')); assert(!e.grantStoreProduct('set_ice', 'T1')); e.equipSet('ice'); assert.equal(e.pet, 'set_penguin'); assert(e.revokeStoreProduct('set_ice')); assert.equal(e.pet, 'wolf_cub'); assert.equal(e.loadout.head, 'crown_starter'); }
console.log('economy ok'); await vite.close(); process.exit(0);
