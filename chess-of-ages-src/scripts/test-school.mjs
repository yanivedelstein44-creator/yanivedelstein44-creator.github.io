// בודק את כל השיעורים של בית הספר: עמדות, פתרונות, שאלות, טקסט בשתי השפות ואורך
import { LESSONS, CLASSES, lessonsOf } from '../src/config/Lessons.js';
import { load, minMoves, movesOf, accepts, mates, uci } from '../src/game/LessonRules.js';
let bad = 0; const fail = (l, i, m) => { bad++; console.log(`✘ ${l.id} צעד ${i + 1}: ${m}`); };
const HE = /[\u0590-\u05ff]/;
const texts = (s) => [s.x, s.good, s.bad, ...(s.a || [])].filter(Boolean);
for (const l of LESSONS) {
  if (!HE.test(l.t[0]) || HE.test(l.t[1])) fail(l, -1, 'כותרת');
  l.steps.forEach((s, i) => {
    for (const t of texts(s)) {
      if (t.length !== 2 || !t[0] || !t[1] || !HE.test(t[0]) || HE.test(t[1])) fail(l, i, `שפה חסרה: ${t}`);
      if (t[0].length > 100 || t[1].length > 115) fail(l, i, `ארוך מדי (${t[0].length}/${t[1].length}): ${t[1]}`);
      if (/!{1,}/.test(t[0] + t[1])) fail(l, i, 'סימן קריאה');
      if (/—|–/.test(t.join(''))) fail(l, i, 'קו מפריד ארוך');
    }
    if (!s.x) fail(l, i, 'אין טקסט');
    if (s.k === 'play') return;
    const c = load(s.fen), n = movesOf(c, s);
    const legal = (o) => n.some((m) => uci(m) === o || m.from + m.to === o);
    if (s.k === 'gems' || s.k === 'take') { const p = minMoves(s); if (!Number.isFinite(p)) fail(l, i, 'אי אפשר להשלים'); else console.log(`  ${l.id} ${i + 1} ${s.k}: ${p} מהלכים`); if (s.p !== p) fail(l, i, `p שגוי: ${s.p} במקום ${p}`); }
    if (s.k === 'move') { if (s.ok) for (const o of s.ok) if (!legal(o)) fail(l, i, `מהלך לא חוקי ${o}`); if (!n.some((m) => accepts(c, s, m))) fail(l, i, 'אין מהלך מתקבל'); if (s.ok && !s.bad && n.length > s.ok.length) fail(l, i, 'חסרה תגובה לטעות'); }
    if (s.k === 'mate') { if (!mates(c, s.n)) fail(l, i, `אין מט ב-${s.n}`); if (s.n > 1 && mates(c, s.n - 1)) fail(l, i, 'יש מט קצר יותר'); console.log(`  ${l.id} ${i + 1} mate-${s.n}: ${n.filter((m) => accepts(c, s, m)).map((m) => m.san).join(' ')}`); }
    if (s.k === 'quiz' && (!s.good || !s.bad || s.right >= s.a.length)) fail(l, i, 'שאלה חסרה');
    // עובדות שהטקסט טוען
    if (/מט או פט|ועכשיו\?/.test(s.x[0])) { const isMate = c.isCheckmate(), isStale = c.isStalemate(); if (!(s.right === 0 ? isMate : isStale)) fail(l, i, 'מט/פט לא נכון'); }
    if (l.id === 'castle' && s.k === 'quiz' && n.some((m) => /[kq]/.test(m.flags))) fail(l, i, 'דווקא אפשר להצריח');
    if (l.id === 'passant' && s.k !== 'quiz' && !n.some((m) => m.flags.includes('e'))) fail(l, i, 'אין הכאה דרך הילוכו');
    if (l.id === 'passant' && s.k === 'quiz' && n.some((m) => m.flags.includes('e'))) fail(l, i, 'יש הכאה דרך הילוכו');
  });
}
const chk = (id, i, f, m) => { const l = LESSONS.find((x) => x.id === id); if (!f(load(l.steps[i].fen))) fail(l, i, m); };
chk('check', 0, (c) => c.inCheck(), 'אין שח'); chk('mate1', 0, (c) => c.isCheckmate(), 'לא מט'); chk('stalemate', 0, (c) => c.isStalemate(), 'לא פט');
chk('king', 4, (c) => !c.moves({ verbose: true }).some((m) => m.to === 'd3'), 'המלך כן יכול'); chk('pawn', 1, (c) => !c.moves().length, 'הרגלי כן זז');
chk('mate2', 4, (c) => { c.move('Qb8+'); return c.inCheck() && !c.isCheckmate(); }, 'לא נכון'); chk('check', 4, (c) => { c.move('Rd8+'); return c.moves().includes('Kh7'); }, 'Kh7');
if (new Set(LESSONS.map((l) => l.id)).size !== LESSONS.length) { bad++; console.log('✘ מזהה כפול'); }
for (const c of CLASSES) if (!c.soon && !lessonsOf(c.id).length) { bad++; console.log('✘ כיתה ריקה'); }
console.log(bad ? `✘ ${bad} בעיות` : `✔ ${LESSONS.length} שיעורים, ${LESSONS.reduce((a, l) => a + l.steps.length, 0)} צעדים, הכול תקין`); process.exit(bad ? 1 : 0);
