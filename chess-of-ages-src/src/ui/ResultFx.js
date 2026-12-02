/**
 * מחוות סוף קרב (שכבת DOM מעל הסצנה, בלי קבצים):
 *  - resultBurst: ניצחון (קרני זהב, סרט ארגמן, קונפטי וניצוצות) / הפסד (סרט פלדה שנופל ונוטה, אפר יורד, משפט עידוד) / תיקו.
 *  - pieceReward: חלק קטן מהאי שנכבש (תמונה תלת-ממדית של האריח) מופיע, ועף אל תג מוזיאון הזמן שסופר חלק נוסף.
 * נגיעה מדלגת. "הפחת תנועה" (.reduce-motion) מבטל חלקיקים, קרניים ומעופים.
 */
import { h } from './UI.js';
import { icon } from './icons.js';
import { tn } from './i18n.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = () => document.documentElement.classList.contains('reduce-motion');
let seq = 0;

/** כותרת כ-SVG: שכבת עומק, קו מתאר עבה, פנים בגרדיאנט עם זוהר ונצנוץ שעובר */
function titleSVG(text, pal) {
  const p = `rf${seq++}`, rtl = /[֐-׿]/.test(text), fit = text.length > 9 ? ' textLength="500" lengthAdjust="spacingAndGlyphs"' : '';
  const T = (a) => `<text x="300" y="104" ${a}${fit}${rtl ? ' direction="rtl"' : ''}></text>`;
  const svg = `<svg viewBox="0 0 600 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><linearGradient id="${p}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.from}"/><stop offset=".55" stop-color="${pal.mid}"/><stop offset="1" stop-color="${pal.to}"/></linearGradient>
<linearGradient id="${p}s" x1="0" x2="1"><stop offset=".38" stop-color="#FFF8E6" stop-opacity="0"/><stop offset=".5" stop-color="#FFF8E6" stop-opacity=".8"/><stop offset=".62" stop-color="#FFF8E6" stop-opacity="0"/>
<animateTransform attributeName="gradientTransform" type="translate" values="-1 0;1 0" dur="2.6s" repeatCount="indefinite"/></linearGradient>
<filter id="${p}g" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="6" result="b"/><feFlood flood-color="${pal.glow}" flood-opacity=".7"/><feComposite in2="b" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<g font-family="Rubik, 'Noto Sans Hebrew', sans-serif" font-weight="800" font-size="96" text-anchor="middle">
${T(`fill="${pal.edge}" transform="translate(0 8)"`)}${T(`fill="${pal.edge}" stroke="${pal.edge}" stroke-width="14" stroke-linejoin="round"`)}${T(`fill="url(#${p}f)" filter="url(#${p}g)"`)}${T(`fill="url(#${p}s)"`)}</g></svg>`;
  const wrap = document.createElement('div');
  wrap.className = 'rf-title';
  wrap.innerHTML = svg; // מבנה סטטי שלנו; הטקסט נכנס דרך textContent
  wrap.querySelectorAll('text').forEach((n) => { n.textContent = text; });
  return wrap;
}

const PAL = {
  win: { from: '#FFF9DA', mid: '#F8D772', to: '#B8862A', edge: '#3A1606', glow: '#FFD36B' },
  lose: { from: '#EEF3FA', mid: '#9FB2CC', to: '#4E5F7D', edge: '#111827', glow: '#7FA8D8' },
  draw: { from: '#FBFCFF', mid: '#D9DEE8', to: '#8A93A6', edge: '#1B1E2A', glow: '#CFE3FF' },
};

/** חלקיקים בקנבס אחד: קונפטי (ניצחון), אפר איטי (הפסד), ניצוצות (חלק מוזיאון) */
function particles(cv, kind, count) {
  const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
  const W = (cv.width = innerWidth * dpr), H = (cv.height = innerHeight * dpr);
  const cols = kind === 'confetti' ? ['#F2C94C', '#FFE7A3', '#FF6B7A', '#7FD8FF', '#2EE59D', '#B07AFF'] : kind === 'ash' ? ['#8FA3C2', '#5E6E8C', '#C9D4E6'] : ['#FFF6C8', '#7FF8FF', '#F2C94C'];
  const ps = Array.from({ length: count }, () => {
    if (kind === 'confetti') {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, v = (9 + Math.random() * 11) * dpr;
      return { x: W / 2 + (Math.random() - 0.5) * W * 0.2, y: H * 0.46, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: (5 + Math.random() * 6) * dpr, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[(Math.random() * cols.length) | 0], life: 1 };
    }
    if (kind === 'ash') return { x: Math.random() * W, y: -Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 0.6 * dpr, vy: (0.6 + Math.random() * 1.1) * dpr, s: (1.5 + Math.random() * 2.5) * dpr, r: Math.random() * 6, vr: 0.02, c: cols[(Math.random() * cols.length) | 0], life: 1 };
    const a = Math.random() * Math.PI * 2, v = (2 + Math.random() * 6) * dpr;
    return { x: W / 2, y: H * 0.45, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: (2 + Math.random() * 3) * dpr, r: 0, vr: 0, c: cols[(Math.random() * cols.length) | 0], life: 1 };
  });
  let raf = 0, last = performance.now();
  const step = (now) => {
    const k = Math.min(3, (now - last) / 16.7); last = now;
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    for (const p of ps) {
      if (p.life <= 0) continue;
      if (kind === 'confetti') { p.vy += 0.42 * dpr * k; p.vx *= 0.985; p.vy *= 0.985; p.life -= 0.006 * k; }
      else if (kind === 'ash') { p.x += Math.sin(now / 700 + p.r * 9) * 0.3 * dpr; p.life -= 0.004 * k; }
      else { p.vx *= 0.94; p.vy *= 0.94; p.life -= 0.022 * k; }
      p.x += p.vx * k; p.y += p.vy * k; p.r += p.vr * k;
      if (p.y > H + 20) { p.life = 0; continue; }
      alive++;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
      ctx.fillStyle = p.c;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      if (kind === 'confetti') ctx.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6 * Math.abs(Math.cos(p.r * 1.7)) + 1);
      else { ctx.shadowColor = p.c; ctx.shadowBlur = kind === 'spark' ? 8 * dpr : 0; ctx.beginPath(); ctx.arc(0, 0, p.s, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    if (alive) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/** שכבה משותפת: נגיעה מדלגת (ולא מגיעה לסצנה) */
function layer(cls) {
  let skip;
  const skipped = new Promise((r) => { skip = r; });
  const root = h('div', { class: `rf ${cls}`, role: 'status', 'aria-live': 'polite', onpointerdown: (e) => { e.stopPropagation(); skip(); } });
  document.getElementById('app')?.appendChild(root) ?? document.body.appendChild(root);
  const hold = (ms) => Promise.race([sleep(ms), skipped]);
  const close = async () => { root.classList.add('out'); await sleep(320); root.remove(); };
  return { root, hold, close, skipped };
}

/**
 * מחוות התוצאה. kind: 'win' | 'lose' | 'draw'. מחזיר Promise שמסתיים כשהמחווה נעלמת (או בנגיעה).
 */
export async function resultBurst(app, { kind = 'win', title = '', sub = '' } = {}) {
  const L = layer(`rf-${kind}`), calm = reduced();
  const cv = h('canvas', { class: 'rf-cv', 'aria-hidden': 'true' });
  // תיקו: שני מלכים, בהיר וכהה, מחליקים מהצדדים ונפגשים באמצע בנקישה, ולחיצת יד ביניהם
  const top = kind === 'draw'
    ? h('div', { class: 'rf-duo', 'aria-hidden': 'true' },
      h('div', { class: 'rf-medal half light' }, icon('crown', { size: 50 })),
      h('div', { class: 'rf-shake' }, icon('handshake', { size: 40 })),
      h('div', { class: 'rf-medal half dark' }, icon('crown', { size: 50 })))
    : h('div', { class: 'rf-medal', 'aria-hidden': 'true' }, icon(kind === 'win' ? 'trophy' : 'shield', { size: 64 }));
  const banner = h('div', { class: 'rf-banner' },
    top,
    h('div', { class: 'rf-ribbon' }, titleSVG(title, PAL[kind])),
    sub ? h('p', { class: 'rf-sub' }, sub) : null);
  L.root.append(h('div', { class: 'rf-rays', 'aria-hidden': 'true' }), cv, banner, h('span', { class: 'sr-only' }, title));
  let stop = () => {};
  if (!calm) {
    if (kind === 'win') { stop = particles(cv, 'confetti', 150); setTimeout(() => app.sound?.coin?.(), 380); }
    else if (kind === 'lose') { stop = particles(cv, 'ash', 70); setTimeout(() => app.sound?.land?.(), 260); }
    else setTimeout(() => { if (!L.root.isConnected) return; stop = particles(cv, 'spark', 70); app.sound?.chime?.(1); setTimeout(() => app.sound?.chime?.(1), 90); }, 560);
  }
  await L.hold(kind === 'lose' ? 2600 : 2400);
  await L.close();
  stop();
}

/** חלק קטן מהאי שנכבש מצטרף למוזיאון: תמונת האריח מופיעה, מסתובבת, ועפה אל תג המוזיאון */
export async function pieceReward(app, { islandId, eraName = '', count = 1, image = null }) {
  const L = layer('rf-piece'), calm = reduced();
  const cv = h('canvas', { class: 'rf-cv', 'aria-hidden': 'true' });
  const pic = image ? h('img', { src: image, alt: '' }) : icon('puzzle', { size: 96 });
  const card = h('div', { class: 'rf-card' },
    h('div', { class: 'rf-hex' }, h('div', { class: 'rf-glow', 'aria-hidden': 'true' }), pic),
    h('b', { class: 'rf-cap' }, tn('חלק חדש לאי שלך!', 'A new piece for your island!')),
    h('small', { class: 'rf-era' }, `${eraName}${eraName ? ' · ' : ''}#${islandId}`));
  const num = h('b', {}, String(Math.max(0, count - 1)));
  const badge = h('div', { class: 'rf-badge' }, icon('temple', { size: 30 }), h('span', {}, tn('מוזיאון הזמן', 'Time Museum')), num);
  L.root.append(h('div', { class: 'rf-rays sea', 'aria-hidden': 'true' }), cv, card, badge, h('span', { class: 'sr-only' }, tn('חלק מהאי מצטרף למוזיאון באי המרכזי', 'A piece of this island joins the Time Museum')));
  app.sound?.whoosh?.(1.2);
  setTimeout(() => app.sound?.chime?.(0), 300);
  let stop = () => {};
  if (!calm) stop = particles(cv, 'spark', 60);
  let skipped = false;
  L.skipped.then(() => { skipped = true; });
  await L.hold(1700);
  // מעוף אל התג: מסלול קשת (Web Animations), הקטנה, ואז התג קופץ והמונה עולה
  if (!calm && !skipped) {
    const a = card.getBoundingClientRect(), b = badge.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    app.sound?.whoosh?.(0.7);
    card.classList.add('fly');
    await Promise.race([card.animate([
      { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.2 - 60}px) scale(.62) rotate(-14deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(-30deg)`, opacity: 0.2 },
    ], { duration: 820, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' }).finished, L.skipped]);
  } else card.classList.add('gone');
  num.textContent = String(count);
  badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump');
  app.sound?.chime?.(2);
  setTimeout(() => app.sound?.chime?.(3), 140);
  await L.hold(skipped ? 250 : 1100);
  await L.close();
  stop();
}
