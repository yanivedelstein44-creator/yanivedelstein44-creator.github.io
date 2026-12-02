// 1.0.15: the analysis sheet of a Markets row (an index, a sector, gold, silver, oil, crypto, long bonds), opened by
// tapping the row. Built on the fund people buy for that market (latest/market_analysis.json, SPEC §6.11): the name,
// the fund and its cheaper long-term alternatives, the technical and momentum bars, trend / breakout / distance from
// the 52-week high, "expensive or cheap" against bonds for stock funds, and the stock buy plan (entry zone, stop,
// targets). Footer: the fund on TradingView. Display only; not advice.
import { h, ltr } from "../dom.js";
import { app } from "../state.js";
import { fmtPrice, fmtPct, fmtNum, clock, nyToday, fmtDM } from "../format.js";
import { tradingViewUrl } from "../data/links.js";
import { scoreBars } from "./miniBars.js";
import { openExternal } from "./extLink.js";
import { openSheet } from "./sheet.js";
import { withInfo } from "./infoButton.js";
import { planCard } from "./planCard.js";
import { hasPlan } from "../plan.js";
import { VERDICT, BREAKOUT, KIND_NOTE, HINT } from "../markets.js";

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const TREND_HE = { up: { label: "מגמה עולה", tone: "good" }, mixed: { label: "מגמה מעורבת", tone: "muted" }, down: { label: "מגמה יורדת", tone: "danger" } };

function chip(label, tone, testid) {
  return h("span", { class: `tag tag--${tone}`, "data-testid": testid }, label);
}

function head(item, ctx) {
  const st = item.stock;
  const chg = st.change_pct;
  const hint = HINT[item.id];
  return h(
    "div",
    { class: "sh-head msh-head" },
    h(
      "div",
      { class: "sh-id" },
      h("h2", { class: "sh-ticker msh-title" }, item.name_he),
      h("p", { class: "sh-name" }, h("bdi", { dir: "ltr" }, item.fund.symbol), st.name && st.name !== item.fund.symbol ? [" · ", h("bdi", {}, st.name)] : null, hint ? ` (${hint})` : null),
      h(
        "p",
        { class: "sh-px" },
        ltr(fmtPrice(st.price, st.currency), "sh-px__v"),
        isNum(chg) ? " " : null,
        isNum(chg) ? ltr(fmtPct(chg, { signed: true }), "sh-px__chg " + (chg > 0 ? "is-up" : chg < 0 ? "is-down" : "")) : null,
        ctx.asOf ? ` · ${ctx.asOf}` : null
      )
    )
  );
}

function fundLine(item) {
  const f = item.fund || {};
  const alts = (f.alternatives || []).filter(Boolean);
  return h(
    "section",
    { class: "msh-fund", "data-testid": "msh-fund" },
    f.note_he ? h("p", { class: "msh-fund__note" }, f.note_he) : null,
    alts.length ? h("p", { class: "msh-fund__alt", "data-testid": "msh-alternatives" }, "לטווח ארוך יש חלופות בדמי ניהול נמוכים יותר: ", alts.map((a, i) => [i ? ", " : "", ltr(a)])) : null
  );
}

function stateChips(item) {
  const e = item.stock.entry || {};
  const tr = TREND_HE[e.trend];
  const br = item.breakout && BREAKOUT[item.breakout.state];
  const chips = [];
  if (tr) chips.push(chip(tr.label, tr.tone, "msh-trend"));
  if (br) chips.push(chip(br.label + (item.breakout.state === "below" && isNum(item.breakout.dist_pct) ? ` (${fmtNum(Math.abs(item.breakout.dist_pct), 1)}%)` : ""), br.tone, "msh-breakout"));
  if (isNum(item.from_high52)) chips.push(chip(item.from_high52 >= -0.05 ? "בשיא של 52 שבועות" : `${fmtNum(Math.abs(item.from_high52), 1)}% מתחת לשיא השנתי`, item.from_high52 > -5 ? "good" : item.from_high52 > -15 ? "muted" : "warn", "msh-high52"));
  return chips.length ? h("div", { class: "sh-flags msh-chips" }, chips) : null;
}

function valuationCard(item) {
  const v = item.valuation;
  if (!v) {
    const note = KIND_NOTE[item.kind];
    return note ? h("section", { class: "sh-card msh-val msh-val--none", "data-testid": "msh-valuation-none" }, h("span", { class: "sh-card__k" }, "יקר או זול"), h("p", { class: "msh-val__note" }, note)) : null;
  }
  const verdict = v.verdict && VERDICT[v.verdict];
  const row = (k, val, testid) => h("div", { class: "msh-val__row", "data-testid": testid }, h("span", { class: "msh-val__k" }, k), h("span", { class: "msh-val__v" }, val));
  return h(
    "section",
    { class: "sh-card msh-val", "data-testid": "msh-valuation" },
    h("div", { class: "msh-val__head" }, withInfo(h("span", { class: "sh-card__k" }, "יקר או זול"), "valuation"), verdict ? chip(verdict.label, verdict.tone, "msh-verdict") : null),
    row("מכפיל רווח (P/E)", ltr(fmtNum(v.pe, 1)), "msh-pe"),
    row("תשואת רווח (1 חלקי המכפיל)", ltr(fmtNum(v.earnings_yield, 2) + "%"), "msh-ey"),
    isNum(v.bond_10y) ? row("אג״ח ארה״ב ל-10 שנים", ltr(fmtNum(v.bond_10y, 2) + "%"), "msh-y10") : null,
    isNum(v.spread) ? row("הפער לטובת המניות", [ltr((v.spread > 0 ? "+" : v.spread < 0 ? "−" : "") + fmtNum(Math.abs(v.spread), 2)), " נק׳ אחוז"], "msh-spread") : null,
    h("p", { class: "msh-val__note" }, "כלל אצבע: פער של 3 נקודות ומעלה זול, 1 עד 3 סביר, 0 עד 1 יקר, מתחת ל-0 יקר מאוד. המכפיל של הקרן לפי Yahoo, על רווחי 12 החודשים האחרונים. לא מנבא תזמון.")
  );
}

/**
 * Open the analysis sheet of a Markets row.
 * @param item an item of latest/market_analysis.json
 * @param ctx {opener?: HTMLElement}
 */
export function openMarketSheet(item, ctx = {}) {
  const st = item.stock;
  const asOf = st && st.price != null && ctx.asOfDate ? (ctx.asOfDate === nyToday(clock.now()) ? "היום" : `ב-${fmtDM(ctx.asOfDate)}`) : null;
  let handle = null;
  const sheet = () => handle;
  const body = h(
    "div",
    { class: "sh msh" },
    head(item, { asOf }),
    fundLine(item),
    h("div", { class: "sh-sec" }, scoreBars(st.scores, ["technical", "momentum"], { info: true })),
    stateChips(item),
    valuationCard(item),
    hasPlan(st) ? planCard(st, app.settings, sheet) : h("p", { class: "sh-quiet", "data-testid": "msh-no-plan" }, "אין מספיק נתונים לתוכנית קנייה."),
    h("p", { class: "msh-disclaimer" }, "ניתוח טכני ומספרי של תעודת הסל, באותם כללים של המניות. לא ייעוץ השקעות.")
  );
  const url = tradingViewUrl(item.fund.symbol, item.fund.exchange);
  const footer = h(
    "div",
    { class: "sh-actions sh-actions--one" },
    url
      ? h("a", { class: "btn btn--outline btn--pill", href: url, target: "_blank", rel: "noopener noreferrer", "data-testid": "open-tv", onClick: (e) => openExternal(e, url) }, `פתח את ${item.fund.symbol} ב-TradingView`)
      : null
  );
  handle = openSheet({ label: `ניתוח ${item.name_he}`, testid: "market-sheet", body, footer, opener: ctx.opener || null });
  handle.el.dataset.asset = String(item.id);
  return handle;
}
