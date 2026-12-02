// The markets page and the market bar (SPEC §6.11): labels and formatting for latest/market.json.
// DOM-free (node tests import it). The engine computes every number; this only presents them.
import { fmtNum, fmtPrice, fmtPct, weekdayHe, fmtDM, DASH } from "./format.js";
import { daysUntil } from "./risk.js";

const isNum = (x) => typeof x === "number" && Number.isFinite(x);

// 1.0.15: three levels, weak / neutral / strong (the ids stay as they were)
export const REGIME = {
  supportive: { label: "שוק חזק", tone: "good", size: "גודל פוזיציה רגיל" },
  caution: { label: "שוק ניטרלי", tone: "warn", size: "חצי מגודל הפוזיציה הרגיל" },
  weak: { label: "שוק חלש", tone: "danger", size: "רבע מהגודל הרגיל, או להמתין" },
};
export const REGIME_ORDER = ["weak", "caution", "supportive"];

/** 1.0.15: what each row is, in a few words (shown in parentheses next to the name). Keyed by the asset id. */
export const HINT = {
  spx: "500 החברות הגדולות בארה״ב",
  ndx: "100 הגדולות בנאסד״ק, בעיקר טכנולוגיה",
  dji: "30 חברות ותיקות וגדולות",
  rut: "2,000 חברות קטנות",
  ta35: "35 הגדולות בבורסת ת״א",
  vix: "תנודתיות צפויה ל-30 יום, מעל 30 = פחד",
  btc: "המטבע הדיגיטלי הגדול",
  eth: "פלטפורמת קריפטו, השנייה בגודלה",
  gold: "נכס מקלט",
  silver: "מתכת יקרה ותעשייתית",
  oil: "נפט אמריקאי, דולר לחבית",
  us2y: "אג״ח ממשלתי, רגישה לריבית הפד",
  us10y: "בסיס למשכנתאות ולתמחור מניות",
  us30y: "אג״ח ממשלתי ארוך מאוד",
  tlt: "עולה כשהתשואות יורדות",
  dxy: "הדולר מול 6 מטבעות עיקריים",
  usdils: "כמה שקלים עולה דולר",
};
export const TREND = { up: { label: "עולה", tone: "up" }, down: { label: "יורדת", tone: "down" }, mixed: { label: "מעורבת", tone: "flat" } };
export const STRENGTH = { strong: { label: "חזק", tone: "good" }, neutral: { label: "בינוני", tone: "muted" }, weak: { label: "חלש", tone: "warn" } };
export const PERIODS = [
  ["day", "יום"],
  ["week", "שבוע"],
  ["month", "חודש"],
  ["ytd", "מתחילת השנה"],
];

/** A page worth drawing (the bridge sends an empty page before the first refresh). */
export const hasMarket = (doc) => !!(doc && Array.isArray(doc.groups) && doc.groups.some((g) => (g.items || []).some((i) => isNum(i.price))));

export const toneOf = (v) => (!isNum(v) || v === 0 ? "flat" : v > 0 ? "up" : "down");

/** A change in the item's unit: percent ("+0.4%") or basis points for yields ("+7 נ״ב"). */
export function fmtChange(v, unit = "pct") {
  if (!isNum(v)) return DASH;
  if (unit === "bp") {
    const n = Math.round(v);
    return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n) + " נ״ב";
  }
  return fmtPct(v / 100, { signed: true });
}

/** The level of an asset: index points, dollars, a yield in percent or a rate. */
export function fmtLevel(item) {
  if (!item || !isNum(item.price)) return DASH;
  switch (item.kind) {
    case "yield":
      return fmtNum(item.price, 2) + "%";
    case "crypto":
    case "commodity":
    case "etf":
      return fmtPrice(item.price);
    case "fx":
      return item.id === "usdils" ? "₪" + fmtNum(item.price, 2) : fmtNum(item.price, 2);
    default:
      return fmtNum(item.price, 2);
  }
}

export function itemById(doc, id) {
  for (const g of doc?.groups || []) for (const i of g.items || []) if (i.id === id) return i;
  return null;
}

/** The markets-page row of a stock's Yahoo sector (case-insensitive), or null. */
export function sectorRow(doc, sector) {
  if (!doc || !sector) return null;
  const want = String(sector).toLowerCase();
  return (doc.sectors || []).find((r) => String(r.sector || "").toLowerCase() === want) || null;
}

/** "חזק · מקום 2 מתוך 11" for a sector row with a rank. */
export function sectorRankHe(row) {
  if (!row || !isNum(row.rank)) return "";
  const of = row._of || null;
  const st = row.strength && STRENGTH[row.strength] ? STRENGTH[row.strength].label + " · " : "";
  return `${st}מקום ${row.rank}${of ? ` מתוך ${of}` : ""}`;
}

/** Sector rows ranked by one-month strength vs the S&P 500 (rows without data last), with `_of` set. */
export function rankedSectors(doc) {
  const rows = (doc?.sectors || []).slice();
  const of = rows.filter((r) => isNum(r.rank)).length;
  rows.sort((a, b) => (isNum(a.rank) ? a.rank : 99) - (isNum(b.rank) ? b.rank : 99));
  return rows.map((r) => ({ ...r, _of: of }));
}

/** CPI / FOMC dates from today up to `days` days ahead, with `days` and a Hebrew "when". */
export function upcomingEvents(doc, now, days = 7) {
  return (doc?.events || [])
    .map((e) => ({ ...e, days: daysUntil(e.date, now) }))
    .filter((e) => e.days != null && e.days >= 0 && e.days <= days)
    .map((e) => ({ ...e, when_he: e.days === 0 ? "היום" : e.days === 1 ? "מחר" : `${weekdayHe(e.date)} ${fmtDM(e.date)}` }));
}

/**
 * The instant of a New York wall-clock time ("2026-12-09", "14:00") and its "HH:MM" in `tz` (default: the viewer's
 * zone): {ms, hm}, or null for bad input. New York is UTC-5 or UTC-4; two corrections settle daylight saving.
 */
export function eventLocalTime(dateStr, timeEt, tz) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || "");
  const t = /^(\d{2}):(\d{2})$/.exec(timeEt || "");
  if (!m || !t) return null;
  const want = Date.UTC(+m[1], +m[2] - 1, +m[3], +t[1], +t[2]);
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  let guess = want + 5 * 3600000;
  for (let i = 0; i < 2; i++) {
    const p = Object.fromEntries(fmt.formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
    guess += want - Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
  }
  const hm = new Date(guess).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz });
  return { ms: guess, hm };
}

/** Short names for the bar ("CPI", "ריבית"); earnings use the event's own symbol. */
export const EVENT_SHORT = { cpi: "מדד המחירים (CPI)", fomc: "החלטת ריבית", nfp: "דוח התעסוקה", pce: "מדד PCE" };
export const eventShort = (e) => (e?.type === "earnings" && e.symbol ? `דוחות ${e.symbol}` : EVENT_SHORT[e?.type] || e?.name_he || "");

/* ---------- 1.0.15: the analysis of a row (latest/market_analysis.json) ---------- */

/** The analysis item of a markets row (an asset id or a sector fund), or null. */
export function analysisFor(analysis, id) {
  if (!analysis || !Array.isArray(analysis.items) || !id) return null;
  return analysis.items.find((i) => i && i.id === id && i.stock) || null;
}

export const VERDICT = {
  cheap: { label: "זול יחסית לאג״ח", tone: "good" },
  fair: { label: "מחיר סביר מול אג״ח", tone: "muted" },
  expensive: { label: "יקר יחסית לאג״ח", tone: "warn" },
  very_expensive: { label: "יקר מאוד: האג״ח מניבות יותר", tone: "danger" },
};
export const BREAKOUT = {
  at_high: { label: "בשיא של 60 יום", tone: "good" },
  near: { label: "קרוב לשיא של 60 יום", tone: "brand" },
  below: { label: "מתחת לשיא של 60 יום", tone: "muted" },
};
export const KIND_NOTE = {
  commodity: "לסחורה אין רווחים, ולכן אין כאן יקר או זול מול אג״ח. הניתוח טכני בלבד.",
  crypto: "לקריפטו אין רווחים, ולכן אין כאן יקר או זול מול אג״ח. הניתוח טכני בלבד.",
  bonds: "לאג״ח אין מכפיל רווח. המחיר של TLT זז הפוך לתשואות: כשהן יורדות הוא עולה.",
  index: "ל-Yahoo אין מכפיל רווח למדד ת״א 35, ולכן אין כאן השוואה לאג״ח.",
};

/* ---------- 1.0.15: the bottom card (market.json -> bottom) ---------- */

export const BOTTOM_SIGNAL = {
  dd10: { name: "ירידה של 10% מהשיא", what: "S&P 500 לפחות 10% מתחת לשיא של 52 שבועות (תיקון)" },
  dd20: { name: "ירידה של 20% מהשיא", what: "S&P 500 לפחות 20% מתחת לשיא (שוק דובי)" },
  rsi30: { name: "מכירת יתר: RSI מתחת ל-30", what: "RSI יומי של 14 ימים, S&P 500" },
  vix30: { name: "פחד: VIX מעל 30", what: "התנודתיות הצפויה גבוהה" },
  vix_inv: { name: "פאניקה: VIX מעל VIX3M", what: "הפחד לחודש הקרוב גבוה מהפחד ל-3 חודשים" },
  vix_rev: { name: "הפחד נשבר: VIX ירד 20% מהשיא", what: "אחרי גל שבו VIX עבר את 30" },
  ftd: { name: "יום אישור (Follow-Through Day)", what: "ביום הרביעי ואילך של ניסיון התאוששות, S&P 500 עלה 1.25% ויותר במחזור גבוה מאתמול" },
  thrust: { name: "פריצת רוחב בסקטורים", what: "מ-2 מתוך 11 סקטורים מעל ממוצע 20 יום ל-8 ויותר, תוך 10 ימים" },
};
export const BOTTOM_STAGE = {
  0: { label: "אין סימני תחתית", text: "אין כרגע פחד קיצוני, מכירת יתר או סימני אישור.", tone: "muted" },
  1: { label: "שלב 1: פחד ומכירת יתר", text: "היסטורית התחתית נוצרת בשלב הזה, אבל השוק יכול לרדת עוד לפני שהוא מתהפך.", tone: "warn" },
  2: { label: "שלב 2: יש סימני אישור", text: "היסטורית הסימנים האלה הגיעו אחרי התחתית: כניסה מאוחרת יותר, עם פחות סיכון.", tone: "good" },
};

/** Show the bottom card: a weak market, or the S&P 500 10% or more under its high. */
export function showBottom(doc) {
  const b = doc?.bottom;
  if (!b || !Array.isArray(b.signals) || !b.signals.length) return false;
  return doc?.regime?.state === "weak" || (isNum(b.spx?.drawdown) && b.spx.drawdown <= -10);
}

/** "S&P 500 8.3% מתחת לשיא" style value of a signal's current reading. */
export function signalNow(sig) {
  const n = sig?.now || {};
  switch (sig?.id) {
    case "dd10":
    case "dd20":
      return isNum(n.drawdown) ? `עכשיו: ${fmtNum(Math.abs(n.drawdown), 1)}% מתחת לשיא` : "";
    case "rsi30":
      return isNum(n.rsi) ? `עכשיו: RSI ${fmtNum(n.rsi, 1)}` : "";
    case "vix30":
      return isNum(n.vix) ? `עכשיו: VIX ${fmtNum(n.vix, 1)}` : "";
    case "vix_inv":
      return isNum(n.vix) && isNum(n.vix3m) ? `עכשיו: VIX ${fmtNum(n.vix, 1)}, VIX3M ${fmtNum(n.vix3m, 1)}` : "";
    case "vix_rev":
      return isNum(n.peak) ? `שיא הגל: ${fmtNum(n.peak, 1)}, עכשיו: ${fmtNum(n.vix, 1)}` : "אין גל פחד פעיל (VIX לא עבר את 30)";
    case "ftd":
      if (n.date) return `יום אישור ב-${fmtDM(n.date)}${isNum(n.gain) ? `, עלייה של ${fmtNum(n.gain, 1)}%` : ""}`;
      if (isNum(n.attempt_day)) return `ניסיון התאוששות, יום ${n.attempt_day}`;
      return n.in_correction ? "עוד אין ניסיון התאוששות" : "השוק לא בתיקון של 10%";
    case "thrust":
      return isNum(n.count) ? `עכשיו ${n.count} מתוך ${n.of} מעל ממוצע 20 יום, והמינימום ב-10 ימים: ${n.min10}` : "";
    default:
      return "";
  }
}

/* ---------- 1.0.15: the sector rotation map ---------- */
export const QUADRANT = {
  leading: { label: "מובילים", tone: "good" },
  weakening: { label: "נחלשים", tone: "warn" },
  lagging: { label: "מפגרים", tone: "danger" },
  improving: { label: "משתפרים", tone: "brand" },
};

/** "היום 17:05" style freshness is the caller's; this says whether the page is older than two days. */
export function isStale(doc, now) {
  const t = Date.parse(doc?.updated_at || "");
  return !Number.isFinite(t) || now - t > 2 * 86400000;
}
