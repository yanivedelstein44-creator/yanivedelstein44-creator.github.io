/* שעון וירטואלי להקלטה: בזמן רגיל הכול רץ כרגיל; אחרי __vc.freeze() הזמן מתקדם רק ב-__vc.step(dt) */
(() => {
  const P = performance, now0 = P.now.bind(P), D0 = Date, raf0 = window.requestAnimationFrame.bind(window);
  const st0 = window.setTimeout.bind(window); let off = 0, frozen = null, id = 1; const timers = new Map(); let rafs = new Map();
  const now = () => (frozen === null ? now0() + off : frozen), epoch = D0.now() - now0();
  P.now = now; class VD extends D0 { constructor(...a) { if (a.length) super(...a); else super(epoch + now()); } static now() { return epoch + now(); } } window.Date = VD;
  window.setTimeout = (f, d = 0, ...a) => { const k = id++; timers.set(k, { t: now() + Math.max(0, +d || 0), f, a }); return k; };
  window.setInterval = (f, d = 0, ...a) => { const k = id++; timers.set(k, { t: now() + Math.max(4, +d || 0), f, a, every: Math.max(4, +d || 0) }); return k; };
  window.clearTimeout = window.clearInterval = (k) => { timers.delete(k); };
  window.requestAnimationFrame = (f) => { const k = id++; rafs.set(k, f); return k; }; window.cancelAnimationFrame = (k) => { rafs.delete(k); };
  const due = () => { const t = now(); for (const [k, x] of [...timers].filter(([, x]) => x.t <= t).sort((a, b) => a[1].t - b[1].t)) { if (!timers.has(k)) continue; if (x.every) x.t = t + x.every; else timers.delete(k); try { typeof x.f === 'function' && x.f(...x.a); } catch (e) { console.error(e); } } };
  const frame = () => { const r = rafs; rafs = new Map(); for (const f of r.values()) try { f(now()); } catch (e) { console.error(e); } };
  const pump = () => { if (frozen === null) { due(); frame(); } raf0(pump); }; raf0(pump); (function tick() { if (frozen === null) due(); st0(tick, 8); })();
  const micro = () => new Promise((r) => st0(r, 0));
  window.__vc = { freeze() { frozen = now(); }, live() { off = frozen - now0(); frozen = null; }, get frozen() { return frozen !== null; }, t: 0,
    async step(dt) { const n = Math.max(1, Math.round(dt / 0.034)); for (let i = 0; i < n; i++) { frozen += (dt * 1000) / n; due(); await micro(); due(); await micro(); if (i === n - 1) window.__cam?.(window.__vc.t += dt); frame(); await micro(); } } };
})();
