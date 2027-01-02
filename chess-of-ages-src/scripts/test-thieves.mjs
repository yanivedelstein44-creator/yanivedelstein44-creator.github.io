// בדיקות לכללים של גנבי הזמן: דוגמאות, ומאות רצפים אקראיים מזרע קבוע. הרצה: npm run test:thieves
import assert from 'node:assert/strict';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const T = await vite.ssrLoadModule('/src/config/Thieves.js'), { Progression } = await vite.ssrLoadModule('/src/game/Progression.js');
const seed = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mem = (o = {}) => { const m = { rating: 900, islands: { conquered: [], current: 1 }, ...o }; return { get: (k) => m[k], set: (p) => Object.assign(m, JSON.parse(JSON.stringify(p))), m }; };
const H = 3600e3, NOW = 1.8e12, pr = (o, full = true) => new Progression(mem(o), { ownsFullGame: () => full });
// שחקן ותיק: לאיים שלו אין זמן כיבוש, ולכן אפשר להקפיא אותם מיד
{ const p = pr({ islands: { conquered: [1, 2, 3, 4, 5, 6, 20, 30], current: 1 } }); assert(p.tickThieves(NOW, seed(1))); assert.equal(p.frozenIslands().length, 3); assert(!p.thiefAt(1), 'האי המרכזי לא קופא'); assert(!p.tickThieves(NOW + H, seed(2)), 'אין גל לפני הזמן');
  const a = p.frozenIslands()[0].id; p.freeIsland(a); assert.equal(p.thieves.shards, 1); assert(!p.tickThieves(NOW + 5 * H, seed(3))); assert(p.tickThieves(NOW + 6 * H, seed(3))); assert.equal(p.frozenIslands().length, 3); }
// אי חדש לא קופא ביומיים הראשונים
{ const p = pr({}); const real = Date.now; Date.now = () => NOW; for (const i of [1, 2, 3, 4]) p.conquer(i); Date.now = real; assert(!p.tickThieves(NOW + 47 * H)); assert(p.tickThieves(NOW + 48 * H, seed(4))); }
// שעון שהוזז אחורה לא תוקע
{ const p = pr({ islands: { conquered: [2, 3, 4], current: 1, thieves: { next: NOW + 900 * H } } }); assert(p.tickThieves(NOW, seed(5))); }
// רשומה פגומה לא מפילה
for (const bad of [null, 5, 'x', []]) { const p = pr({ islands: { conquered: [2, 3], current: 1, thieves: bad } }); p.tickThieves(NOW, seed(6)); assert(p.frozenIslands().length <= 3); }
// אקראי: 400 שחקנים, 60 צעדים כל אחד
for (let k = 0; k < 400; k++) {
  const r = seed(k + 10), n = Math.floor(r() * 129), all = Array.from({ length: 129 }, (_, i) => i + 1).sort(() => r() - 0.5).slice(0, n), p = pr({ rating: 400 + Math.floor(r() * 2000), islands: { conquered: all, current: 1 } }, r() < 0.5); let now = NOW, deck = 0;
  for (let i = 0; i < 60; i++) {
    now += r() * 9 * H; p.tickThieves(now, r); const f = p.frozenIslands(), ids = f.map((x) => x.id);
    assert(f.length <= 3 && new Set(ids).size === f.length && new Set(f.map((x) => x.slot)).size === f.length); assert(ids.every((id) => all.includes(id) && id !== 1 && !p.isShielded(id) && p.canPlay(id))); assert(f.filter((x) => x.shadow).length <= 1);
    if (f.length && r() < 0.7) { const id = ids[Math.floor(r() * ids.length)], c = T.captainOf(id, p.freedTimes(id)); assert(c.name.he && c.strength >= 0 && c.strength <= 1); const s0 = p.thieves.shards, x = p.freeIsland(id); assert.equal(x.shards, Math.min(5, s0 + 1)); assert(!p.thiefAt(id)); assert(x.times <= 3); }
    if (p.deckOpen() && r() < 0.5) { const w = r() < 0.6, d = p.deckResult(w, now); if (w) { assert.equal(d.first, !deck++); assert.equal(p.thieves.shards, 0); assert.equal(p.frozenIslands().length, 0); assert(p.thieves.friend); } else assert.equal(p.thieves.shards, 5, 'הפסד לא לוקח שברים'); }
  }
}
// הקושי: בין שלושת האיים יש קל וקשה, כשיש ממה לבחור
{ const p = pr({ rating: 1200, islands: { conquered: Array.from({ length: 99 }, (_, i) => i + 1), current: 1 } }); p.tickThieves(NOW, seed(9)); const R = p.frozenIslands().sort((a, b) => a.slot - b.slot).map((f) => T.captainOf(f.id).rating); assert(R[0] < R[1] && R[1] < R[2] && Math.abs(R[1] - 1200) < 120, String(R)); }
for (let r = 100; r < 3000; r += 50) for (let l = 0; l < 12; l++) { const x = T.leaderRating(r, l); assert(x >= 450 && x <= 2350 && x <= T.leaderRating(r, Math.max(0, l - 1))); }
// היהלומים לא ירדו: גל אחד של שלושה קרבות שווה לפחות 1.5 מאותם קרבות בפיראטים
for (let id = 2; id < 130; id++) assert(T.thiefGems(id) >= 1.5 * (14 + Math.round(id)));
await vite.close(); console.log('✔ גנבי הזמן: כל הכללים תקינים');
