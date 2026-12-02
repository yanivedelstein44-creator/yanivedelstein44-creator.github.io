// "הקרן" (#/fund, SPEC §6.19): DOM-free helpers (node tests import it). The PC program runs the chain; this file only
// reads its report (latest/fund.json), its progress (status.fund) and the three shared files the phone writes:
// fund_ideas (the Houston idea box), fund_rules (the house rules) and fund_decisions ("קונה" / "מוותר" / "מחכה").

const isNum = (x) => typeof x === "number" && Number.isFinite(x);

/** The first program version that runs the fund (the phone's command is ignored by older ones). */
export const FUND_MIN_PC = "1.0.15";

/** status.fund.state -> the line shown while it runs. */
export const FUND_STEP_HE = {
  queued: "נשלח למחשב",
  scanning: "סריקה ובדיקת מצב השוק",
  choosing: "יוסטון בוחר מועמדים",
  research: "מחקר: תזת שור לכל מועמד",
  red_team: "צוות אדום: מנסה להפיל כל רעיון",
  plan: "תוכנית קנייה ומבחן עבר",
  risk: "בדיקת סיכון מול חוקי הבית",
  writing: "כותב את דוח הקרן",
};
export const FUND_STEPS = ["scanning", "choosing", "research", "red_team", "plan", "risk", "writing"];
const RUNNING = new Set(["queued", ...FUND_STEPS]);
const STALE_MS = 45 * 60 * 1000; // a run the PC never finished (the program was closed)

/** The run in progress (status.fund), or a request just sent (pending), or null. */
export function activeFundRun(status, pending, now = Date.now()) {
  const st = status && status.fund;
  const fresh = st && (!st.at || now - Date.parse(st.at) < STALE_MS);
  if (st && RUNNING.has(st.state) && fresh) return st;
  if (pending && !(st && st.id === pending.id && (st.state === "done" || st.state === "error"))) return { id: pending.id, state: "queued" };
  return null;
}

/** 0..1 for the progress bar: the step, plus done / total inside the research and red-team steps. */
export function fundProgress(run) {
  if (!run) return 0;
  const i = FUND_STEPS.indexOf(run.state);
  if (i < 0) return 0.03;
  const inner = isNum(run.done) && isNum(run.total) && run.total > 0 ? Math.min(1, run.done / run.total) : 0;
  return Math.min(0.97, (i + 0.15 + 0.85 * inner) / FUND_STEPS.length);
}

/* ---------- house rules (the Python twin is engine/fund/rules.py; the PC checks them again) ---------- */

export const DEFAULT_RULES = { risk_per_trade_pct: 1, max_sector_pct: 30, no_buy_before_earnings_days: 5, max_positions: 8, portfolio_usd: null, min_rr: 1.5, auto_daily: false };
const LIMITS = {
  risk_per_trade_pct: [0.05, 5, false],
  max_sector_pct: [5, 100, false],
  no_buy_before_earnings_days: [0, 30, true],
  max_positions: [1, 50, true],
  min_rr: [0.5, 10, false],
};

const toNum = (v) => {
  if (typeof v === "boolean" || v == null || v === "") return null;
  const n = typeof v === "string" ? parseFloat(v.replace(/,/g, "").trim()) : v;
  return isNum(n) ? n : null;
};

export function normalizeRules(doc) {
  const src = doc && typeof doc === "object" ? doc : {};
  const out = { ...DEFAULT_RULES };
  for (const [k, [lo, hi, int]] of Object.entries(LIMITS)) {
    const v = toNum(src[k]);
    if (v == null) continue;
    const c = Math.min(hi, Math.max(lo, v));
    out[k] = int ? Math.round(c) : Math.round(c * 100) / 100;
  }
  const p = toNum(src.portfolio_usd);
  out.portfolio_usd = p != null && p > 0 && p < 1e10 ? Math.round(p * 100) / 100 : null;
  out.auto_daily = src.auto_daily === true;
  return out;
}

export const RULE_FIELDS = [
  { key: "risk_per_trade_pct", label: "סיכון לעסקה", unit: "% מהתיק", step: "0.1", help: "כמה מהתיק מותר להפסיד בעסקה אחת, מהכניסה עד הסטופ." },
  { key: "max_sector_pct", label: "מקסימום בסקטור", unit: "%", step: "1", help: "המשקל המרבי של סקטור אחד בתיק אחרי הקנייה (לפי ניתוח התיק האחרון)." },
  { key: "no_buy_before_earnings_days", label: "בלי קנייה לפני דוחות", unit: "ימים", step: "1", help: "מניה עם דוחות בתוך מספר הימים הזה לא מוצעת." },
  { key: "max_positions", label: "מקסימום פוזיציות", unit: "מניות", step: "1", help: "הפוזיציות הפתוחות בתיק יחד עם ההצעות." },
  { key: "min_rr", label: "R:R מינימלי", unit: "", step: "0.1", help: "יחס הרווח עד היעד הראשון לסיכון, במחיר הקנייה של התוכנית." },
  { key: "portfolio_usd", label: "גודל התיק", unit: "$", step: "1000", help: "ריק: גודל התיק מההגדרות של האפליקציה." },
];

export const CHECK_HE = { min_rr: "R:R", earnings: "דוחות", size: "גודל", positions: "פוזיציות", sector: "סקטור" };
export const STAGE_HE = { houston: "יוסטון", research: "מחקר", red_team: "צוות אדום", rules: "חוקי הבית", rank: "מחוץ ל-5", data: "נתונים" };
export const AGENT_HE = { houston: "יוסטון", research: "מחקר", red_team: "צוות אדום", plan: "תוכנית", history: "מבחן עבר", rules: "חוקי הבית" };
export const AGENT_ORDER = ["houston", "research", "red_team", "plan", "history", "rules"];
export const CONF_HE = { low: "ביטחון נמוך", medium: "ביטחון בינוני", high: "ביטחון גבוה" };
export const HORIZON_HE = { days: "ימים", weeks: "שבועות", months: "חודשים" };
export const CHOICE_HE = { buy: "קונה", pass: "מוותר", wait: "מחכה" };
export const CHOICE_TONE = { buy: "good", pass: "muted", wait: "warn" };
export const SOURCE_HE = { idea: "מרעיון", watch: "במעקב", scan: "מהסריקה" };
export const BUY_KIND_HE = { zone: { label: "בטווח קנייה", tone: "good" }, pullback: { label: "מעל הטווח", tone: "warn" }, breakout: { label: "לפני פריצה", tone: "brand" } };

/** The position size to show: the report's, else one computed here from the app's portfolio size (same formula). */
export function proposalSize(p, report, settings) {
  if (p && p.size && p.size.shares > 0) return { ...p.size, basis: report?.size_basis || "rules" };
  const plan = p && p.plan;
  const portfolio = settings && settings.portfolio;
  if (!plan || !(portfolio > 0) || !(plan.risk_per_share > 0) || !(plan.entry > 0)) return null;
  const rules = normalizeRules(report && report.rules);
  const mult = isNum(report?.size_mult) && report.size_mult > 0 ? report.size_mult : 1;
  const shares = Math.floor((portfolio * rules.risk_per_trade_pct * mult) / 100 / plan.risk_per_share);
  if (!(shares > 0)) return null;
  return { shares, value: shares * plan.entry, risk_usd: shares * plan.risk_per_share, mult, portfolio_usd: portfolio, risk_pct: rules.risk_per_trade_pct, basis: "app" };
}

/* ---------- decisions (shared file fund_decisions) ---------- */

export const MAX_DECISIONS = 300;

export function decisionsOf(doc) {
  const rows = doc && Array.isArray(doc.decisions) ? doc.decisions : [];
  return rows.filter((d) => d && typeof d.symbol === "string" && CHOICE_HE[d.choice]);
}

/** The newest decision on (run_id, symbol), or null. */
export function decisionFor(doc, runId, symbol) {
  const all = decisionsOf(doc).filter((d) => d.run_id === runId && d.symbol === symbol);
  return all.length ? all[all.length - 1] : null;
}

/** A new document with this decision: it replaces an earlier one on the same proposal; bounded. */
export function withDecision(doc, { run_id, symbol, choice, reason = "", plan = null }, nowIso) {
  if (!CHOICE_HE[choice] || !symbol) throw new Error("bad decision");
  const rows = decisionsOf(doc).filter((d) => !(d.run_id === run_id && d.symbol === symbol));
  const entry = { run_id, symbol, choice, reason: String(reason || "").trim().slice(0, 300), at: nowIso };
  if (plan) entry.plan = plan;
  rows.push(entry);
  return { ...(doc && typeof doc === "object" ? doc : {}), schema: 1, decisions: rows.slice(-MAX_DECISIONS) };
}

/* ---------- the idea box (shared file fund_ideas) ---------- */

export const MAX_IDEAS = 40;
export const IDEA_MAX_LEN = 240;

export function ideasOf(doc) {
  const rows = doc && Array.isArray(doc.ideas) ? doc.ideas : [];
  return rows.filter((i) => i && typeof i.id === "string" && typeof i.text === "string" && i.text.trim());
}

const SYMBOL_RE = /^[A-Z][A-Z0-9.-]{0,9}$/;

/** A new document with one more open idea. `symbol` is optional (the PC also finds tickers in the text). */
export function withIdea(doc, text, { symbol = "", id, nowIso }) {
  const t = String(text || "").replace(/\s+/g, " ").trim().slice(0, IDEA_MAX_LEN);
  if (!t) throw new Error("empty idea");
  const sym = String(symbol || "").trim().toUpperCase().replace(/^\$/, "");
  const idea = { id, text: t, created_at: nowIso, status: "open" };
  if (sym && SYMBOL_RE.test(sym)) idea.symbol = sym;
  const rows = [...ideasOf(doc), idea];
  // keep every open idea; drop the oldest handled ones beyond the bound
  while (rows.length > MAX_IDEAS) {
    const i = rows.findIndex((x) => x.status === "done");
    if (i < 0) break;
    rows.splice(i, 1);
  }
  return { ...(doc && typeof doc === "object" ? doc : {}), schema: 1, ideas: rows };
}

export function withoutIdea(doc, id) {
  return { ...(doc && typeof doc === "object" ? doc : {}), schema: 1, ideas: ideasOf(doc).filter((i) => i.id !== id) };
}

/** What the report says about an idea (the thesis and what to check), when that run handled it. */
export const ideaResult = (report, id) => (report && Array.isArray(report.ideas) ? report.ideas.find((i) => i && i.id === id) : null) || null;

/* ---------- report facts ---------- */

/** "75% הצליחו (12 ביעד, 4 בסטופ)" facts of the history test, or null when there are too few. */
export function historyFacts(hist) {
  if (!hist || !hist.bucket) return null;
  const closed = hist.closed || 0;
  return {
    bucket: hist.bucket,
    enough: closed >= 8 && isNum(hist.win_rate),
    winRate: hist.win_rate,
    closed,
    median1m: hist.median_1m,
    pos1m: hist.pos_1m,
    avgR: hist.avg_r,
    regime: hist.regime || null,
  };
}

/** Plain counts for the screen head and the home tile. */
export function reportCounts(doc) {
  const props = (doc && doc.proposals) || [];
  const dropped = (doc && doc.dropped) || [];
  return { proposals: props.length, dropped: dropped.length, redTeam: dropped.filter((d) => d.stage === "red_team").length, rules: dropped.filter((d) => d.stage === "rules").length };
}

export const COST_NOTE = "רץ דרך Claude Code במחשב, במנוי שלך: בערך 20 עד 40 הודעות לריצה. המחקר על Haiku, הצוות האדום על Sonnet, ועד 3 בקשות במקביל.";
export const RUN_NOTE = "בערך 10 עד 20 דקות. אפשר לצאת מהמסך: הקרן רצה במחשב, והדוח יופיע כאן בסיום.";
export const FUND_ABOUT = [
  "כפתור אחד מריץ את כל השרשרת במחשב: הסריקה של היום ומצב השוק, יוסטון בוחר עד 10 מועמדים, מחקר, צוות אדום, תוכנית קנייה ומבחן עבר, ובדיקת סיכון מול חוקי הבית.",
  "יוסטון הוא קוד קבוע: ציון כולל גבוה, מחיר בטווח הקנייה או קרוב אליו, המניות שבמעקב והרעיונות מהתיבה. בשוק חלש פחות מועמדים, ורף גבוה יותר.",
  "המחקר כותב תזת שור. הצוות האדום, על מודל אחר, מנסה להפיל את הרעיון. מניה שנופלת יורדת, עם הסיבה.",
  "חוקי הבית נבדקים בקוד, ואף סוכן לא יכול לעקוף אותם. כל הצעה מחכה להחלטה שלך: אין קנייה אוטומטית ואין חיבור לברוקר.",
];
