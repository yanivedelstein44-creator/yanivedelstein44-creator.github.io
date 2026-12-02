// 1.0.15 "מה אם" (#/whatif, SPEC §6.17): a notional practice portfolio. The positions are the shared file `whatif`
// (SPEC §4.8, written by the phone or the window); the PC follows them on daily bars and writes latest/whatif.json.
// This module: the pure parts (a new position from a stock, the screen's view of both documents, the chart geometry)
// and the read-modify-write of the shared file. The pure parts are DOM-free (node tests import them).

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
export const WHATIF = "whatif";
export const DEFAULT_AMOUNT = 10000;
export const MAX_AMOUNT = 10_000_000;
export const MAX_POSITIONS = 100;

/** The amount typed by the user ("10,000", "2500.5") as dollars, or null when it is not a positive number. */
export function parseAmount(text) {
  const n = typeof text === "number" ? text : parseFloat(String(text ?? "").replace(/[,\s$]/g, ""));
  if (!Number.isFinite(n) || n <= 0 || n > MAX_AMOUNT) return null;
  return Math.round(n * 100) / 100;
}

/** The plan to follow, frozen at the moment the stock was added: the swing plan (§6.10), else the older risk block. */
export function planOf(stock) {
  const e = stock && stock.entry;
  if (e && isNum(e.entry) && isNum(e.stop)) return { entry: e.entry, stop: e.stop, tp1: isNum(e.tp1) ? e.tp1 : null, tp2: isNum(e.tp2) ? e.tp2 : null };
  const r = stock && stock.risk;
  if (r && isNum(r.stop) && isNum(stock.price)) return { entry: stock.price, stop: r.stop, tp1: isNum(r.target) ? r.target : null, tp2: null };
  return null;
}

const yahooOf = (stock) => stock.yahoo || (stock.exchange === "TASE" ? `${String(stock.symbol).replace(/\./g, "-")}.TA` : String(stock.symbol).replace(/\./g, "-"));

/** A new position at the scan's price and date. null when the stock has no price. */
export function newPosition(stock, { amount, tradeDate, nowIso, id }) {
  if (!stock || !stock.symbol || !isNum(stock.price) || !(stock.price > 0) || !(amount > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(tradeDate || "")) return null;
  return {
    id,
    symbol: String(stock.symbol),
    name: stock.name || null,
    exchange: stock.exchange || null,
    yahoo: yahooOf(stock),
    amount_usd: amount,
    start_date: tradeDate,
    start_price: stock.price,
    plan: planOf(stock),
    created_at: nowIso,
    closed_at: null,
  };
}

/** The shared document's positions (invalid entries dropped). */
export const positionsOf = (doc) => (doc && Array.isArray(doc.positions) ? doc.positions.filter((p) => p && typeof p.id === "string" && p.symbol) : []);

/**
 * One row per shared position, with the PC's numbers when it has computed this version of it; `pending` = not
 * computed yet (new, or its closing not seen yet). Totals over the computed rows; `stale` = the chart still shows
 * an older set of positions.
 */
export function whatIfView(shared, computed) {
  const mine = positionsOf(shared);
  const byId = new Map((computed && Array.isArray(computed.positions) ? computed.positions : []).map((p) => [p.id, p]));
  const rows = mine.map((p) => {
    const c = byId.get(p.id);
    const pending = !c || (c.closed_at || null) !== (p.closed_at || null);
    return { ...p, calc: pending ? null : c, pending, noData: !pending && c.status !== "ok" };
  });
  const ok = rows.filter((r) => r.calc && r.calc.status === "ok" && isNum(r.calc.value));
  const invested = ok.reduce((t, r) => t + r.amount_usd, 0);
  const value = ok.reduce((t, r) => t + r.calc.value, 0);
  const spyKnown = ok.length > 0 && ok.every((r) => isNum(r.calc.spy_value));
  const spyValue = spyKnown ? ok.reduce((t, r) => t + r.calc.spy_value, 0) : null;
  const totals = {
    count: rows.length,
    open: rows.filter((r) => !r.closed_at).length,
    computed: ok.length,
    pending: rows.filter((r) => r.pending).length,
    invested,
    value,
    pnl: ok.length ? value - invested : null,
    pnlPct: invested > 0 ? value / invested - 1 : null,
    spyValue,
    spyRet: invested > 0 && spyValue != null ? spyValue / invested - 1 : null,
    excess: invested > 0 && spyValue != null ? (value - spyValue) / invested : null,
  };
  const ids = new Set(mine.map((p) => p.id));
  const stale = !!computed && (rows.some((r) => r.pending) || [...byId.keys()].some((id) => !ids.has(id)));
  // open positions first (newest start first), then the closed ones
  rows.sort((a, b) => (a.closed_at ? 1 : 0) - (b.closed_at ? 1 : 0) || String(b.start_date).localeCompare(String(a.start_date)) || String(b.created_at || "").localeCompare(String(a.created_at || "")));
  return { rows, totals, series: computed && Array.isArray(computed.series) ? computed.series : [], stale, asOf: computed?.as_of || null, updatedAt: computed?.updated_at || null };
}

/** Open positions of a symbol, for the stock sheet ("כבר בתיק מ-DD.MM"). */
export const openOf = (shared, symbol) => positionsOf(shared).filter((p) => p.symbol === symbol && !p.closed_at);

/**
 * The chart's geometry: the return of the portfolio and of the same money in S&P 500 on the money invested so far
 * (one % axis; 0% = the invested amount, so a new position does not show as a jump). x runs left to right in time.
 * Each point gets `ret` and `spyRet` (ratios). Returns null with fewer than two points.
 */
export function chartGeometry(series, { width = 600, height = 200, pad = { t: 12, r: 12, b: 22, l: 52 } } = {}) {
  const pts = (series || [])
    .filter((p) => p && isNum(p.value) && isNum(p.invested) && p.invested > 0)
    .map((p) => ({ ...p, ret: p.value / p.invested - 1, spyRet: isNum(p.spy) ? p.spy / p.invested - 1 : null, zero: 0 }));
  if (pts.length < 2) return null;
  const vals = pts.flatMap((p) => [p.ret, 0, isNum(p.spyRet) ? p.spyRet : p.ret]);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  const span = hi - lo || 0.02;
  lo -= span * 0.08;
  hi += span * 0.08;
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const X = (i) => pad.l + (pts.length === 1 ? iw / 2 : (i / (pts.length - 1)) * iw);
  const Y = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * ih;
  const line = (key) => {
    let d = "";
    let pen = false;
    pts.forEach((p, i) => {
      if (!isNum(p[key])) return (pen = false);
      d += `${pen ? "L" : "M"}${X(i).toFixed(1)} ${Y(p[key]).toFixed(1)} `;
      pen = true;
    });
    return d.trim();
  };
  const ticks = niceTicks(lo, hi, 4).map((v) => ({ v, y: Y(v) }));
  return { pts, X, Y, lo, hi, width, height, pad, value: line("ret"), spy: line("spyRet"), invested: line("zero"), ticks, hasSpy: pts.some((p) => isNum(p.spyRet)) };
}

/** Up to n round tick values inside [lo, hi]. */
export function niceTicks(lo, hi, n = 4) {
  const raw = (hi - lo) / Math.max(1, n);
  if (!(raw > 0)) return [lo];
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v / step) * step);
  return out;
}

/* ---------- the shared file (read, change, write) ---------- */

const newId = () =>
  globalThis.crypto && typeof globalThis.crypto.randomUUID === "function" ? globalThis.crypto.randomUUID() : `wi-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Read the newest shared copy, apply `change(positions) -> positions`, write it. Resolves with the stored document. */
async function update(adapter, change) {
  if (!adapter || typeof adapter.getShared !== "function" || typeof adapter.putShared !== "function") throw Object.assign(new Error("no shared files"), { message_he: "התיק הווירטואלי לא זמין כאן" });
  if (adapter.kind === "github" && !adapter.isPaired) throw Object.assign(new Error("unpaired"), { message_he: "חבר קודם את הטלפון למחשב בהגדרות" });
  const cur = await adapter.getShared(WHATIF);
  const positions = change(positionsOf(cur));
  return adapter.putShared(WHATIF, { schema: 1, positions });
}

export function addPosition(adapter, stock, { amount, tradeDate, nowIso }) {
  const p = newPosition(stock, { amount, tradeDate, nowIso, id: newId() });
  if (!p) return Promise.reject(Object.assign(new Error("bad position"), { message_he: "אין מחיר למניה הזאת, אי אפשר להוסיף אותה" }));
  return update(adapter, (list) => {
    if (list.length >= MAX_POSITIONS) throw Object.assign(new Error("full"), { message_he: `בתיק הווירטואלי יש כבר ${MAX_POSITIONS} פוזיציות. הסר כמה לפני שמוסיפים` });
    return [...list, p];
  });
}

export const closePosition = (adapter, id, nowIso) => update(adapter, (list) => list.map((p) => (p.id === id && !p.closed_at ? { ...p, closed_at: nowIso } : p)));
export const removePosition = (adapter, id) => update(adapter, (list) => list.filter((p) => p.id !== id));
