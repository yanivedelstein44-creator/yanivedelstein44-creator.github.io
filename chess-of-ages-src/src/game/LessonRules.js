/** חוקי השיעורים (בלי תצוגה): לוח בלי מלכים, תור שנשאר אצל הלבן, מהלכים מינימליים, ומט ב-n. משמש את המשחק ואת scripts/test-school.mjs */
import { Chess } from 'chess.js';

export const load = (fen) => { const c = new Chess(); c.load(fen, { skipValidation: true }); return c; };
/** אחרי מהלך של הלבן בלי תשובה: שוב תורו (בלי זכות הכאה דרך הילוכו שנוצרה) */
export const keepTurn = (c) => { const f = c.fen().split(' '); f[1] = 'w'; f[3] = '-'; c.load(f.join(' '), { skipValidation: true }); };
export const movesOf = (c, step, from) => c.moves({ verbose: true, ...(from ? { square: from } : {}) }).filter((m) => !step.only || m.piece === step.only);
export const uci = (m) => m.from + m.to + (m.promotion || '');
const blacks = (c) => c.board().flat().filter((p) => p && p.color === 'b').length;

/** המספר הקטן ביותר של מהלכים לאסוף הכול (gems) או לאכול הכול (take). חיפוש לרוחב */
export function minMoves(step, limit = 60000) {
  const c0 = load(step.fen), G = step.gems || [], full = (1 << G.length) - 1;
  if (step.k === 'gems' && G.some((g) => c0.get(g))) return Infinity;
  const key = (f, mask) => `${f.split(' ')[0]}|${mask}`, seen = new Set([key(step.fen, 0)]);
  let level = [[step.fen, 0]];
  for (let d = 1; d < 12 && level.length && seen.size < limit; d++) {
    const next = [];
    for (const [fen, mask] of level) {
      const c = load(fen);
      for (const m of movesOf(c, step)) {
        const n = load(fen); n.move({ from: m.from, to: m.to, promotion: m.promotion }); keepTurn(n);
        const i = G.indexOf(m.to), mk = i >= 0 ? mask | (1 << i) : mask;
        if (step.k === 'gems' ? mk === full : !blacks(n)) return d;
        const k = key(n.fen(), mk); if (!seen.has(k)) { seen.add(k); next.push([n.fen(), mk]); }
      }
    }
    level = next;
  }
  return Infinity;
}
/** מט כפוי ב-n מהלכים של מי שבתור */
export function mates(c, n) {
  for (const m of c.moves()) { if (n === 1 && !m.includes('#')) continue; c.move(m); const ok = lost(c, n - 1); c.undo(); if (ok) return true; }
  return false;
}
export function lost(c, n) {
  const L = c.moves();
  if (!L.length) return c.isCheckmate();
  if (n <= 0) return false;
  for (const m of L) { c.move(m); const w = mates(c, n); c.undo(); if (!w) return false; }
  return true;
}
/** המהלך פותר את הצעד? left — כמה מהלכים נשארו למט */
export function accepts(c, step, m, left = step.n) {
  if (step.k === 'move') return step.okType ? m.piece === step.okType : step.ok.some((o) => (o.length === 5 ? o === uci(m) : o === m.from + m.to));
  if (step.k === 'mate') { c.move({ from: m.from, to: m.to, promotion: m.promotion }); const ok = lost(c, left - 1); c.undo(); return ok; }
  return true;
}
/** תשובת השחור בדרך למט: זו שמחזיקה הכי הרבה */
export function reply(c, left) {
  const L = c.moves({ verbose: true });
  return L.find((m) => { c.move(m); const quick = left > 1 && mates(c, left - 1); c.undo(); return !quick; }) || L[0] || null;
}
