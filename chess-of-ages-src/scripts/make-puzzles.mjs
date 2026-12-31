/**
 * בונה את בנק החידות (src/config/Puzzles.js): עמדות ממשחקים של המנוע של המשחק נגד עצמו, שבהן יש ללבן מט כפוי
 * ב-2 או ב-3 עם מהלך ראשון יחיד. כל חידה מאומתת בחיפוש מלא של כל התשובות. שימוש: node scripts/make-puzzles.mjs [מט-ב-2] [מט-ב-3]
 */
import fs from 'node:fs';
import { Chess } from 'chess.js';
import { Engine, think } from '../src/engine/engine.js';

const WANT = { 2: +(process.argv[2] || 120), 3: +(process.argv[3] || 40) }, E = new Engine(), T0 = Date.now();
let budget = 0;
/** הצד שבתור כופה מט ב-n מהלכים שלו לכל היותר */
function mates(n) {
  const L = E.legalMoves();
  for (const m of L) { E.make(m); const ok = lost(n - 1); E.unmake(); if (ok) return true; if (--budget < 0) return false; }
  return false;
}
/** הצד שבתור במט, או שכל תשובה שלו מפסידה במט ב-n */
function lost(n) {
  const L = E.legalMoves();
  if (!L.length) return E.inCheck(E.side);
  if (n <= 0) return false;
  for (const m of L) { E.make(m); const ok = mates(n); E.unmake(); if (!ok) return false; }
  return true;
}
/** כל המהלכים הראשונים שכופים מט ב-n */
function keys(fen, n) {
  E.load(fen); const out = [];
  for (const m of E.legalMoves()) { E.make(m); budget = 400000; const ok = lost(n - 1); E.unmake(); if (budget < 0) return null; if (ok) { out.push(m); if (out.length > 1) return out; } }
  return out;
}
const flip = (fen) => { // מחליף צבעים, כדי שתמיד הלבן נותן מט
  const [p, s, c, , h, n] = fen.split(' ');
  const sw = (x) => x.replace(/[a-zA-Z]/g, (k) => (k === k.toUpperCase() ? k.toLowerCase() : k.toUpperCase()));
  return [sw(p.split('/').reverse().join('/')), s === 'w' ? 'b' : 'w', c === '-' ? '-' : [...sw(c)].sort().join(''), '-', h, n].join(' ');
};
const OUT = new URL('../src/config/Puzzles.js', import.meta.url), old = fs.existsSync(OUT) ? (await import(OUT)).PUZZLES : [];
// מוסיף על הבנק הקיים (הוספה בסוף הייתה משנה את סדר הימים, ולכן הבנק נקבע פעם אחת לפני גרסה)
const found = { 2: [], 3: [] }, seen = new Set(old.map((p) => p[0].split(' ')[0]));
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9 };
while ((found[2].length < WANT[2] || found[3].length < WANT[3]) && Date.now() - T0 < 520e3) {
  const c = new Chess(), a = 0.25 + Math.random() * 0.4, b = 0.1 + Math.random() * 0.4;
  let got = 0;
  for (let i = 0; i < 110 && !c.isGameOver() && !got; i++) {
    const L = c.moves({ verbose: true });
    let m = i < 6 ? L[Math.floor(Math.random() * L.length)] : think({ fen: c.fen(), strength: c.turn() === 'w' ? a : b, timeMs: 15, timeScale: 0.02 })?.move;
    if (!m) m = L[0];
    c.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
    if (i < 16 || c.isGameOver()) continue;
    const pieces = c.board().flat().filter(Boolean).length; if (pieces < 6) break;
    let fen = c.fen(); if (c.turn() === 'b') fen = flip(fen);
    const k1 = keys(fen, 1); if (!k1 || k1.length) continue;
    for (const n of [2, 3]) {
      if (found[n].length >= WANT[n]) continue;
      if (n === 3 && pieces > 16) continue;
      const k = keys(fen, n); if (!k) break;
      if (k.length === 1) {
        const x = new Chess(fen), s = x.moves({ verbose: true }).find((q) => { const u = (k[0] & 7) + ((k[0] & 127) >> 4) * 8, w = ((k[0] >> 7) & 7) + (((k[0] >> 7) & 127) >> 4) * 8; const id = (z) => z.charCodeAt(0) - 97 + (z.charCodeAt(1) - 49) * 8; return id(q.from) === u && id(q.to) === w; });
        if (!s) break;
        if (s.promotion && s.promotion !== 'q') break;
        const key = fen.split(' ')[0]; if (seen.has(key)) break; seen.add(key);
        // ציון עניין: מהלך שקט > הקרבה > שח רגיל; לכידה של כלי יקר — הכי פחות
        const quiet = !s.san.includes('+') ? 3 : 0; x.move(s); const att = x.isAttacked(s.to, 'b') && VAL[s.piece] > (s.captured ? VAL[s.captured] : 0) ? 2 : 0;
        found[n].push({ f: fen.split(' ').slice(0, 3).join(' ') + ' - 0 1', n, k: s.from + s.to, s: quiet + att - (s.captured ? 1 : 0) + Math.min(1, pieces / 30) }); got = 1; break;
      }
      if (k.length > 1) break;
    }
  }
}
for (const n of [2, 3]) found[n].sort((p, q) => q.s - p.s);
const row = (p) => `  ['${p.f}', ${p.n}, '${p.k}'],`;
const all = [...old.map(([f, n, k]) => ({ f, n, k })), ...found[2], ...found[3]].sort((p, q) => p.n - q.n);
fs.writeFileSync(process.argv[4] || OUT, `/**\n * בנק החידות: [עמדה (FEN), מט ב-כמה, המהלך הראשון היחיד]. הלבן תמיד בתור ונותן מט.\n * נוצר ואומת ב-scripts/make-puzzles.mjs (חיפוש מלא של כל התשובות). לא עורכים ביד.\n */\nexport const PUZZLES = [\n${all.map(row).join('\n')}\n];\n`);
console.log('mate2', found[2].length, 'mate3', found[3].length, 'quiet', found[2].filter((p) => p.s >= 3).length, ((Date.now() - T0) / 1000).toFixed(0) + 's');
console.log([...found[2].slice(0, 3), ...found[3].slice(0, 2)].map((p) => p.f + ' ' + p.k).join('\n'));
