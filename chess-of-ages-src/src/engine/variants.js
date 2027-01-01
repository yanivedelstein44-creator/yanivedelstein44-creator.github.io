/**
 * חוקי המצבים המיוחדים שמתחת לים, והבוט שלהם. מנוע אחד קטן לכל המצבים (לוח 0x88, a1 = 0):
 *  hill    מלך הגבעה: מי שהמלך שלו מגיע לאחת מארבע משבצות המרכז מנצח
 *  checks  שלושה שחים: השח השלישי מנצח
 *  c960    שחמט 960 בלי הצרחה: השורה האחורית מסודרת אקראית (רצים בשני צבעים, מלך בין הצריחים)
 *  atomic  כל אכילה מפוצצת את האוכל, את הנאכל ואת מה שסביבם (חוץ מרגלים). מלך שהתפוצץ הפסיד
 *  fog     רואים רק לאן שהכלים שלך מגיעים. אין שח: מנצחים באכילת המלך
 * בכל מצב אפשר לנצח גם במט רגיל (חוץ מערפל). scripts/test-variants.mjs משווה את מחולל המהלכים ל-chess.js.
 */
const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, L = ' pnbrqk', VAL = [0, 100, 320, 330, 500, 900, 0];
const NO = [33, 31, 18, 14, -14, -18, -31, -33], KO = [1, -1, 16, -16, 15, 17, -15, -17], BO = [15, 17, -15, -17], RO = [1, -1, 16, -16];
export const sqName = (s) => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
export const sqIndex = (n) => 'abcdefgh'.indexOf(n[0]) + (Number(n[1]) - 1) * 16;
const HILL = new Set([51, 52, 67, 68]); // d4 e4 d5 e5
export const MODES = ['hill', 'checks', 'c960', 'atomic', 'fog'];

export function parse(fen, mode = 'std') {
  const [pl, turn, cast, ep, half, full, chk] = fen.split(' '), b = new Int8Array(128), st = { b, mode, t: turn === 'b' ? -1 : 1, c: 0, ep: -1, half: Number(half) || 0, full: Number(full) || 1, k: [-1, -1], chk: [0, 0] };
  pl.split('/').forEach((row, i) => { let f = 0; for (const ch of row) { if (ch >= '1' && ch <= '8') { f += Number(ch); continue; } const s = (7 - i) * 16 + f++, p = L.indexOf(ch.toLowerCase()), w = ch < 'a'; b[s] = w ? p : -p; if (p === K) st.k[w ? 0 : 1] = s; } });
  if (cast) for (const [ch, v] of [['K', 1], ['Q', 2], ['k', 4], ['q', 8]]) if (cast.includes(ch)) st.c |= v;
  if (ep && ep !== '-') st.ep = sqIndex(ep);
  if (chk && /^\d-\d$/.test(chk)) st.chk = chk.split('-').map(Number);
  return st;
}
export function fenOf(st) {
  let s = ''; for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const p = st.b[r * 16 + f]; if (!p) { e++; continue; } if (e) { s += e; e = 0; } s += p > 0 ? L[p].toUpperCase() : L[-p]; } if (e) s += e; if (r) s += '/'; }
  const c = (st.c & 1 ? 'K' : '') + (st.c & 2 ? 'Q' : '') + (st.c & 4 ? 'k' : '') + (st.c & 8 ? 'q' : '') || '-';
  return `${s} ${st.t > 0 ? 'w' : 'b'} ${c} ${st.ep >= 0 ? sqName(st.ep) : '-'} ${st.half} ${st.full}${st.mode === 'checks' ? ` ${st.chk.join('-')}` : ''}`;
}
/** האם by (1/-1) תוקף את s */
export function attacked(st, s, by) {
  const b = st.b;
  for (const o of [15, 17]) { const f = s - o * by; if (!(f & 0x88) && b[f] === P * by) return true; }
  for (const o of NO) { const f = s + o; if (!(f & 0x88) && b[f] === N * by) return true; }
  for (const o of KO) { const f = s + o; if (!(f & 0x88) && b[f] === K * by) return true; }
  for (const o of BO) for (let f = s + o; !(f & 0x88); f += o) { const p = b[f] * by; if (b[f]) { if (p === B || p === Q) return true; break; } }
  for (const o of RO) for (let f = s + o; !(f & 0x88); f += o) { const p = b[f] * by; if (b[f]) { if (p === R || p === Q) return true; break; } }
  return false;
}
const near = (a, b) => Math.abs((a & 7) - (b & 7)) < 2 && Math.abs((a >> 4) - (b >> 4)) < 2;
/** שח על הצד s (1/-1) */
export function checked(st, s = st.t) {
  const k = st.k[s > 0 ? 0 : 1]; if (k < 0 || st.mode === 'fog') return false;
  if (st.mode === 'atomic') { const e = st.k[s > 0 ? 1 : 0]; if (e < 0 || near(k, e)) return false; }
  return attacked(st, k, -s);
}
/** מהלכים בלי בדיקת שח. מהלך: { f, t, x (משבצת הנאכל או ‎-1), p (הכתרה), d (צעד כפול), z (הצרחה: 1 ימין, 2 שמאל) } */
function pseudo(st, capsOnly = false) {
  const { b, t } = st, out = [], add = (f, to, x, e) => { out.push(e ? { f, t: to, x, p: 0, ...e } : { f, t: to, x, p: 0 }); };
  for (let s = 0; s < 120; s++) {
    if (s & 0x88) { s += 7; continue; } const p = b[s] * t; if (p <= 0) continue;
    if (p === P) {
      const up = s + 16 * t, r = s >> 4, last = t > 0 ? 6 : 1, first = t > 0 ? 1 : 6, push = (to, x) => { if (r === last) for (const q of [Q, N, R, B]) add(s, to, x, { p: q }); else add(s, to, x); };
      for (const o of [15, 17]) { const c = s + o * t; if (c & 0x88) continue; if (b[c] * t < 0) push(c, c); else if (c === st.ep && !b[c]) add(s, c, c - 16 * t); }
      if (!b[up] && !(up & 0x88)) { if (!capsOnly || r === last) push(up, -1); if (!capsOnly && r === first && !b[up + 16 * t]) add(s, up + 16 * t, -1, { d: 1 }); }
    } else if (p === N || p === K) {
      for (const o of p === N ? NO : KO) { const c = s + o; if (c & 0x88) continue; const q = b[c] * t; if (q < 0) add(s, c, c); else if (!q && !capsOnly) add(s, c, -1); }
      if (p === K && !capsOnly) {
        const sh = t > 0 ? 1 : 4, home = t > 0 ? 4 : 116; if (s !== home) continue; const free = st.mode === 'fog', safe = (x) => free || !attacked(st, x, -t);
        if (st.c & sh && !b[s + 1] && !b[s + 2] && b[s + 3] === R * t && safe(s) && safe(s + 1) && safe(s + 2)) add(s, s + 2, -1, { z: 1 });
        if (st.c & (sh << 1) && !b[s - 1] && !b[s - 2] && !b[s - 3] && b[s - 4] === R * t && safe(s) && safe(s - 1) && safe(s - 2)) add(s, s - 2, -1, { z: 2 });
      }
    } else for (const o of p === B ? BO : p === R ? RO : KO) for (let c = s + o; !(c & 0x88); c += o) { const q = b[c] * t; if (q > 0) break; if (q < 0) { add(s, c, c); break; } if (!capsOnly) add(s, c, -1); }
  }
  return out;
}
const CAST = new Map([[0, 2], [4, 3], [7, 1], [112, 8], [116, 12], [119, 4]]);
/** מבצע מהלך במקום, ומחזיר מה צריך כדי לבטל אותו */
export function make(st, m) {
  const { b, t } = st, u = { c: st.c, ep: st.ep, half: st.half, full: st.full, k0: st.k[0], k1: st.k[1], h0: st.chk[0], h1: st.chk[1], sq: [] }, set = (s, v) => { u.sq.push(s, b[s]); b[s] = v; }, me = t > 0 ? 0 : 1, pc = b[m.f];
  st.half = pc * t === P || m.x >= 0 ? 0 : st.half + 1;
  if (m.x >= 0) { if (b[m.x] === -K * t) st.k[1 - me] = -1; set(m.x, 0); }
  set(m.f, 0); set(m.t, m.p ? m.p * t : pc); if (pc * t === K) st.k[me] = m.t;
  if (m.z) { const [a, c] = m.z === 1 ? [m.f + 3, m.f + 1] : [m.f - 4, m.f - 1]; set(c, b[a]); set(a, 0); }
  if (m.x >= 0 && st.mode === 'atomic') {
    u.boom = []; const kill = (s) => { if (!b[s]) return; if (Math.abs(b[s]) === K) st.k[b[s] > 0 ? 0 : 1] = -1; const v = CAST.get(s); if (v) st.c &= ~v; u.boom.push(s); set(s, 0); };
    kill(m.t); for (const o of KO) { const s = m.t + o; if (!(s & 0x88) && Math.abs(b[s]) !== P) kill(s); }
  }
  for (const s of [m.f, m.t]) { const v = CAST.get(s); if (v) st.c &= ~v; }
  st.ep = m.d ? m.f + 16 * t : -1; if (t < 0) st.full++; st.t = -t;
  if (st.mode === 'checks' && checked(st, -t)) st.chk[me]++;
  return u;
}
export function unmake(st, u) {
  for (let i = u.sq.length - 2; i >= 0; i -= 2) st.b[u.sq[i]] = u.sq[i + 1];
  st.c = u.c; st.ep = u.ep; st.half = u.half; st.full = u.full; st.k[0] = u.k0; st.k[1] = u.k1; st.chk[0] = u.h0; st.chk[1] = u.h1; st.t = -st.t;
}
/** אחרי שהמהלך בוצע: האם הוא היה חוקי למי ששיחק (s) */
function fine(st, s) {
  if (st.mode === 'fog') return true; const k = st.k[s > 0 ? 0 : 1], e = st.k[s > 0 ? 1 : 0];
  if (st.mode === 'atomic') { if (k < 0) return false; if (e < 0) return true; }
  return k < 0 || !checked(st, s);
}
export function legal(st) {
  const t = st.t, out = []; if (over(st)) return out;
  for (const m of pseudo(st)) { if (st.mode === 'atomic' && m.x >= 0 && st.b[m.f] * t === K) continue; const u = make(st, m), ok = fine(st, t); unmake(st, u); if (ok) out.push(m); }
  return out;
}
/** ניצחון שלא תלוי במהלכים שנותרו: { w: 1/-1, why } */
export function over(st) {
  if (st.mode === 'hill') { for (const s of [1, -1]) if (HILL.has(st.k[s > 0 ? 0 : 1])) return { w: s, why: 'hill' }; }
  if (st.mode === 'checks') { if (st.chk[0] >= 3) return { w: 1, why: 'checks3' }; if (st.chk[1] >= 3) return { w: -1, why: 'checks3' }; }
  if (st.mode === 'atomic' || st.mode === 'fog') { if (st.k[0] === -1) return { w: -1, why: st.mode === 'fog' ? 'kingtaken' : 'exploded' }; if (st.k[1] === -1) return { w: 1, why: st.mode === 'fog' ? 'kingtaken' : 'exploded' }; }
  return null;
}
export function result(st) {
  const o = over(st); if (o) return o;
  if (!legal(st).length) return checked(st) ? { w: -st.t, why: 'checkmate' } : { w: 0, why: 'stalemate' };
  if (st.half >= 100) return { w: 0, why: 'fifty' };
  if (st.mode !== 'hill' && !st.b.some((p) => p && Math.abs(p) !== K)) return { w: 0, why: 'insufficient' };
  return null;
}
/** מה הצד s רואה בערפל: הכלים שלו, לאן הם יכולים ללכת, ומה חוסם רגלי */
export function visible(st, s) {
  const v = new Set(), t0 = st.t, b = st.b; st.t = s; for (const m of pseudo(st)) { v.add(m.t); if (m.x >= 0) v.add(m.x); } st.t = t0;
  for (let i = 0; i < 120; i++) { if (i & 0x88) { i += 7; continue; } if (b[i] * s > 0) { v.add(i); if (b[i] * s === P) { const u = i + 16 * s; if (!(u & 0x88)) v.add(u); } } }
  return v;
}

// ---------- הבוט ----------
const mid = (s) => 3.5 - Math.max(Math.abs((s & 7) - 3.5), Math.abs((s >> 4) - 3.5));
function evaluate(st) {
  const { b, mode } = st; let v = 0, men = 0;
  for (let s = 0; s < 120; s++) {
    if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p) continue; const a = Math.abs(p), sg = p > 0 ? 1 : -1, r = sg > 0 ? s >> 4 : 7 - (s >> 4), f = s & 7; let x = VAL[a]; if (a > P && a < K) men++;
    if (a === P) x += r * r * 2 + (f > 1 && f < 6 ? mid(s) * 7 : 0); else if (a === N) x += mid(s) * 14 - 10; else if (a === B) x += mid(s) * 7 + (r === 0 ? -10 : 0); else if (a === R) x += r === 6 ? 18 : 0; else if (a === Q) x += mid(s) * 3;
    v += sg * x;
  }
  for (const sg of [1, -1]) {
    const k = st.k[sg > 0 ? 0 : 1]; if (k < 0) continue; const r = sg > 0 ? k >> 4 : 7 - (k >> 4), f = k & 7; let x = 0;
    if (mode === 'hill') { const d = Math.max(Math.abs((k & 7) - 3.5), Math.abs((k >> 4) - 3.5)) - 0.5; x += [900, 260, 90, 20][d] ?? 0; for (const h of HILL) if (attacked(st, h, sg)) x += 14; }
    else if (men > 5) x += r === 0 ? (f < 3 || f > 5 ? 34 : 0) : -r * 26; else x += mid(k) * 10;
    if (men > 3) for (const o of [15, 16, 17]) { const s = k + o * sg; if (!(s & 0x88) && b[s] === P * sg) x += 9; }
    if (mode === 'atomic') for (const o of KO) { const s = k + o; if (!(s & 0x88) && attacked(st, s, -sg)) x -= b[s] ? 60 : 12; }
    if (mode === 'fog') {
      if (attacked(st, k, -sg)) x -= 120;
      // האויב נסתר: כל קו פתוח אל המלך הוא סכנה, גם כשלא רואים מי עומד בסופו
      if (st.care && sg === st.side) { let open = 0; for (const o of KO) for (let s = k + o; !(s & 0x88) && !b[s]; s += o) open++; x -= open * 9 * st.care; }
    }
    v += sg * x;
  }
  if (mode === 'checks') { const w = [0, 150, 480, 5000]; v += w[st.chk[0]] - w[st.chk[1]]; }
  return v * st.t;
}
const WIN = 30000;
class Stop extends Error {}
/** חיפוש: { move, score, depth }. depth/ms לפי רמה; noise מוסיף טעויות ברמות הנמוכות */
export function search(st, { depth = 3, ms = 700, noise = 0, seen = null, rnd = Math.random } = {}) {
  const t0 = Date.now(); let nodes = 0; const hist = new Map();
  const key = (m) => m.f * 128 + m.t, order = (L0) => { for (const m of L0) m.o = (m.x >= 0 ? 10 * (VAL[Math.abs(st.b[m.x])] || 2000) - VAL[Math.abs(st.b[m.f])] / 10 + 1000 : 0) + (m.p ? 800 : 0) + (hist.get(key(m)) || 0); return L0.sort((a, b) => b.o - a.o); };
  const quiet = (al, be, ply) => {
    if ((++nodes & 1023) === 0 && Date.now() - t0 > ms) throw new Stop(); const o = over(st); if (o) return (o.w === st.t ? 1 : -1) * (WIN - ply);
    let best = evaluate(st); if (best >= be || ply > 12) return best; if (best > al) al = best;
    for (const m of order(pseudo(st, true))) { const t = st.t; if (st.mode === 'atomic' && m.x >= 0 && st.b[m.f] * t === K) continue; const u = make(st, m); if (!fine(st, t)) { unmake(st, u); continue; } const v = -quiet(-be, -al, ply + 1); unmake(st, u); if (v > best) best = v; if (v > al) al = v; if (al >= be) break; }
    return best;
  };
  const go = (d, al, be, ply) => {
    if ((++nodes & 1023) === 0 && Date.now() - t0 > ms) throw new Stop(); const o = over(st); if (o) return (o.w === st.t ? 1 : -1) * (WIN - ply); if (st.half >= 100) return 0;
    const ck = checked(st); if (ck && ply < 12) d++; if (d <= 0) return quiet(al, be, ply); let best = -Infinity;
    for (const m of order(pseudo(st))) { const t = st.t; if (st.mode === 'atomic' && m.x >= 0 && st.b[m.f] * t === K) continue; const u = make(st, m); if (!fine(st, t)) { unmake(st, u); continue; } const v = -go(d - 1, -be, -al, ply + 1); unmake(st, u); if (v > best) best = v; if (v > al) al = v; if (al >= be) { if (m.x < 0) hist.set(key(m), (hist.get(key(m)) || 0) + d * d); break; } }
    return best === -Infinity ? (ck ? -(WIN - ply) : st.mode === 'fog' ? evaluate(st) : 0) : best; // בערפל אין ליריב מהלכים שרואים: זה לא פט
  };
  let root = legal(st); if (!root.length) return null; let pick = { move: root[0], score: 0, depth: 0 };
  const save = { b: st.b.slice(), c: st.c, ep: st.ep, half: st.half, full: st.full, k: [...st.k], chk: [...st.chk], t: st.t };
  try {
    for (let d = 1; d <= depth; d++) {
      const L0 = []; let al = -Infinity;
      for (const m of root) { const u = make(st, m); let v = -go(d - 1, -Infinity, noise ? Infinity : -al, 1); if (seen?.get(fenOf(st).split(' ').slice(0, 3).join(' ')) >= 1 && v > 0) v = Math.min(v, 0); unmake(st, u); L0.push([v + (noise && Math.abs(v) < WIN - 60 ? (rnd() - 0.5) * noise : 0), m]); if (v > al) al = v; }
      L0.sort((a, b) => b[0] - a[0]); root = L0.map((x) => x[1]); pick = { move: L0[0][1], score: L0[0][0], depth: d }; if (Math.abs(L0[0][0]) > WIN - 60) break;
    }
  } catch (e) { if (!(e instanceof Stop)) throw e; Object.assign(st, save); }
  return { ...pick, nodes };
}
export const LEVELS = [{ depth: 1, ms: 200, noise: 260 }, { depth: 2, ms: 500, noise: 70 }, { depth: 6, ms: 1100, noise: 0 }];
/** המהלך של הבוט. בערפל הוא מקבל לוח בלי מה שהוא לא רואה: הוא לא מציץ */
export function thinkVariant({ fen, mode, level = 1, seen = null }) {
  const st = parse(fen, mode); let view = st;
  if (mode === 'fog') { view = parse(fen, mode); const v = visible(st, st.t); for (let i = 0; i < 128; i++) if (!(i & 0x88) && view.b[i] * st.t < 0 && !v.has(i)) { view.b[i] = 0; } const e = st.t > 0 ? 1 : 0; if (!v.has(st.k[e])) view.k[e] = -2; view.care = Math.min(1, level); view.side = st.t; }
  // בערפל חישוב עמוק על לוח חלקי רק מטעה, לכן הרמה הגבוהה מחשבת 3 חצאי מהלכים
  const r = search(view, { ...LEVELS[level], ...(mode === 'fog' && level === 2 ? { depth: 3 } : {}), seen: seen ? new Map(seen) : null }); if (!r) return null; let m = r.move;
  // בערפל המהלך נבחר על לוח חלקי; הוא תמיד חוקי, כי כל מה שחוסם אותו נראה
  if (mode === 'fog') m = legal(st).find((x) => x.f === m.f && x.t === m.t && x.p === m.p) || legal(st)[0];
  return { move: { from: sqName(m.f), to: sqName(m.t), promotion: m.p ? L[m.p] : undefined }, score: r.score, depth: r.depth };
}
/** עמדת פתיחה של 960 (בלי הצרחה) */
export function start960(rnd = Math.random) {
  const r = Array(8).fill(''), pick = (L0) => L0[Math.floor(rnd() * L0.length)], free = () => r.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
  r[pick([1, 3, 5, 7])] = 'b'; r[pick([0, 2, 4, 6])] = 'b'; r[pick(free())] = 'q'; r[pick(free())] = 'n'; r[pick(free())] = 'n'; const [a, k, c] = free(); r[a] = 'r'; r[k] = 'k'; r[c] = 'r';
  const s = r.join(''); return `${s}/pppppppp/8/8/8/8/PPPPPPPP/${s.toUpperCase()} w - - 0 1`;
}
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const startOf = (mode, rnd) => (mode === 'c960' ? start960(rnd) : mode === 'checks' ? `${START} 0-0` : START);

// ---------- אותו ממשק כמו chess.js, כדי שכל המשחק (לוח, ביטול, שמירה, רמז) יעבוד בלי לדעת שיש כאן חוק אחר ----------
export class VariantChess {
  constructor(mode, fen = startOf(mode)) { this.mode = mode; this.load(fen); }
  load(fen) { this.st = parse(fen, this.mode); this.start = fen; this.h = []; this.u = []; this.keys = new Map([[this.key(), 1]]); }
  reset() { this.load(startOf(this.mode)); }
  key() { return fenOf(this.st).split(' ').slice(0, 4).join(' '); }
  fen() { return fenOf(this.st); }
  turn() { return this.st.t > 0 ? 'w' : 'b'; }
  get(sq) { const p = this.st.b[sqIndex(sq)]; return p ? { type: L[Math.abs(p)], color: p > 0 ? 'w' : 'b' } : undefined; }
  board() { const out = []; for (let r = 7; r >= 0; r--) { const row = []; for (let f = 0; f < 8; f++) { const s = r * 16 + f, p = this.st.b[s]; row.push(p ? { square: sqName(s), type: L[Math.abs(p)], color: p > 0 ? 'w' : 'b' } : null); } out.push(row); } return out; }
  wrap(m) {
    const p = this.st.b[m.f], ep = m.x >= 0 && m.x !== m.t, a = Math.abs(p), o = { color: p > 0 ? 'w' : 'b', piece: L[a], from: sqName(m.f), to: sqName(m.t), flags: `${m.z === 1 ? 'k' : m.z === 2 ? 'q' : ep ? 'e' : m.x >= 0 ? 'c' : m.d ? 'b' : 'n'}${m.p ? 'p' : ''}`, m };
    if (m.x >= 0) o.captured = L[Math.abs(this.st.b[m.x])]; if (m.p) o.promotion = L[m.p];
    o.lan = o.from + o.to + (o.promotion || ''); o.san = m.z ? (m.z === 1 ? 'O-O' : 'O-O-O') : `${a === P ? (m.x >= 0 ? o.from[0] : '') : L[a].toUpperCase()}${m.x >= 0 ? 'x' : ''}${o.to}${m.p ? `=${L[m.p].toUpperCase()}` : ''}`; return o;
  }
  moves({ square, verbose } = {}) { const s = square ? sqIndex(square) : -1, L0 = this.over() ? [] : legal(this.st).filter((m) => s < 0 || m.f === s).map((m) => this.wrap(m)); return verbose ? L0 : L0.map((m) => m.san); }
  move({ from, to, promotion }) {
    const L0 = this.moves({ verbose: true, square: from }).filter((m) => m.to === to), mv = L0.find((m) => !m.promotion || m.promotion === (promotion || 'q')); if (!mv) throw new Error('illegal');
    mv.before = this.fen(); const u = make(this.st, mv.m); mv.after = this.fen(); if (u.boom) mv.boom = u.boom.map(sqName); this.h.push(mv); this.u.push(u); const k = this.key(); this.keys.set(k, (this.keys.get(k) || 0) + 1); return mv;
  }
  undo() { const mv = this.h.pop(); if (!mv) return null; const k = this.key(); this.keys.set(k, this.keys.get(k) - 1); unmake(this.st, this.u.pop()); return mv; }
  history({ verbose } = {}) { return verbose ? [...this.h] : this.h.map((m) => m.san); }
  inCheck() { return checked(this.st); }
  isAttacked(sq, c) { return attacked(this.st, sqIndex(sq), c === 'w' ? 1 : -1); }
  over() { return over(this.st); }
  /** { winner, reason } או null — GameController.checkEnd */
  verdict() { const r = result(this.st) || (this.keys.get(this.key()) >= 3 ? { w: 0, why: 'repetition' } : null); return r && { winner: r.w > 0 ? 'w' : r.w < 0 ? 'b' : null, reason: r.why }; }
  isCheckmate() { return this.verdict()?.reason === 'checkmate'; }
  seen(color) { return new Set([...visible(this.st, color === 'w' ? 1 : -1)].map(sqName)); }
  get checks() { return this.st.chk; }
}
