// מצבים מיוחדים: מחולל המהלכים מול chess.js, חוקי כל מצב, ומשחקי בוט מלאים
import { Chess } from 'chess.js';
import { parse, legal, make, unmake, fenOf, VariantChess, thinkVariant, start960, MODES, START } from '../src/engine/variants.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✘', m); } else console.log('✔', m); };
const perft = (st, d) => { const L = legal(st); if (d === 1) return L.length; let n = 0; for (const m of L) { const u = make(st, m); n += perft(st, d - 1); unmake(st, u); } return n; };
for (const [f, d] of [[START, 4], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3]]) { const st = parse(f), a = perft(st, d), b = new Chess(f).perft(d); ok(a === b && fenOf(st) === f, `perft ${d}: ${a} = ${b}`); }
const V = (mode, fen) => new VariantChess(mode, fen);
{ const g = V('hill', '4k3/8/8/8/8/4K3/8/8 w - - 0 1'); g.move({ from: 'e3', to: 'e4' }); ok(g.verdict()?.reason === 'hill' && g.verdict().winner === 'w', 'מלך הגבעה: מלך ב-e4 מנצח'); }
{ const g = V('hill', '4k3/8/8/8/3r4/4K3/8/8 w - - 0 1'); ok(!g.moves({ verbose: true }).some((m) => m.to === 'e4'), 'מלך הגבעה: אסור לעלות למשבצת מאוימת'); }
{ const g = V('checks', '4k3/8/8/8/8/8/8/R3K3 w - - 0 1 2-0'); g.move({ from: 'a1', to: 'a8' }); ok(g.verdict()?.reason === 'checks3', 'שלושה שחים: השח השלישי מנצח'); g.undo(); ok(g.checks[0] === 2, 'ביטול מחזיר את המונה'); }
{ const g = V('atomic', 'r3k3/ppp5/8/8/8/8/8/R3K3 w - - 0 1'), m = g.move({ from: 'a1', to: 'a7' }); ok(!g.get('a7') && !g.get('a8') && g.get('b7') && m.boom.includes('a8'), 'אטומי: מפוצץ כלים מסביב, רגלים שורדים'); g.undo(); ok(g.get('a8') && g.get('a7') && g.get('a1'), 'אטומי: ביטול'); }
{ const g = V('atomic', '3rk3/8/8/8/8/8/8/3RK3 w - - 0 1'); g.move({ from: 'd1', to: 'd8' }); ok(g.verdict()?.reason === 'exploded' && g.verdict().winner === 'w', 'אטומי: מלך התפוצץ'); }
{ const g = V('atomic', '4k3/8/8/8/8/8/3pr3/3QK3 w - - 0 1'); ok(!g.moves({ verbose: true }).some((m) => m.captured && (m.piece === 'k' || m.to === 'd2')), 'אטומי: מלך לא אוכל, ואסור לפוצץ את עצמך'); }
{ const g = V('fog'), s = g.seen('w'); ok(s.has('e4') && !s.has('e5') && !s.has('e7'), 'ערפל: רואים רק לאן שמגיעים'); }
{ const g = V('fog', '4k3/8/8/8/8/8/4R3/4K3 w - - 0 1'); g.move({ from: 'e2', to: 'e8' }); ok(g.verdict()?.reason === 'kingtaken', 'ערפל: אכילת המלך'); }
{ const S = new Set(); let good = true; for (let i = 0; i < 400; i++) { const r = start960().split('/')[0], a = [...r]; S.add(r); const b = a.map((x, k) => (x === 'b' ? k : -1)).filter((k) => k >= 0), R = [a.indexOf('r'), a.lastIndexOf('r')], k = a.indexOf('k'); if ((b[0] + b[1]) % 2 === 0 || k < R[0] || k > R[1] || a.length !== 8) good = false; } ok(good && S.size > 250, `960: ${S.size} סידורים חוקיים`); }
// אקראיות קבועה, כדי שהבדיקה תיתן אותה תשובה בכל ריצה
{ let s = 20270101; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// הבוט: כל מצב, רמה גבוהה מול נמוכה, כל מהלך חוקי
for (const mode of MODES) {
  let win = 0, n = 0, plies = 0, slow = 0; const why = {};
  const G = mode === 'fog' ? 24 : 12; for (let k = 0; k < G; k++) { const g = V(mode), strong = k % 2 ? 'b' : 'w'; let r = null, i = 0; for (; i < 160 && !(r = g.verdict()); i++) { const t = Date.now(), x = thinkVariant({ fen: g.fen(), mode, level: g.turn() === strong ? 1 : 0, seen: [...g.keys] }); slow = Math.max(slow, Date.now() - t); g.move(x.move); } plies += i; n++; if (r?.winner === strong) win++; why[r?.reason || 'ארוך'] = (why[r?.reason || 'ארוך'] || 0) + 1; }
  ok(win >= G / 2 && slow < 1500, `${mode}: הרמה הגבוהה ניצחה ${win}/${n}, ${Math.round(plies / n)} חצאי מהלכים, הכי איטי ${slow}ms, ${JSON.stringify(why)}`);
}
{ const t = Date.now(), r = thinkVariant({ fen: START, mode: 'atomic', level: 2 }); console.log('  רמה 3 אטומי:', r.move, 'עומק', r.depth, Date.now() - t, 'ms'); }
console.log(bad ? `✘ ${bad} בעיות` : '✔ הכול תקין'); process.exit(bad ? 1 : 0);
