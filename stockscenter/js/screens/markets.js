// "שווקים" (SPEC §6.11): the market regime, CPI / rate dates, indices, crypto, commodities, bonds and currencies with
// their day / week / month / YTD changes and trend, and the 11 sectors ranked by strength. Phone: cards with one period
// at a time (chips). Desktop: tables with every period, and a side column with the regime, the dates and the sectors.
import { h, clear, isWide, ltr, svg, icon } from "../dom.js";
import { app, loadMarket, loadMarketAnalysis } from "../state.js";
import { clock, timeAgo, fmtDMY, fmtDM, weekdayHe, fmtNum } from "../format.js";
import { skeleton, emptyState } from "../components/states.js";
import { topBar, masthead, metaLine, sectionHead, kicker } from "../components/chrome.js";
import { REGIME, REGIME_ORDER, TREND, STRENGTH, PERIODS, HINT, BOTTOM_SIGNAL, BOTTOM_STAGE, hasMarket, fmtChange, fmtLevel, toneOf, rankedSectors, upcomingEvents, eventLocalTime, isStale, analysisFor, showBottom, signalNow } from "../markets.js";
import { openMarketSheet } from "../components/marketSheet.js";
import { infoButton, withInfo } from "../components/infoButton.js";
import { regimeArt } from "../components/regimeArt.js";
import { rotationMap } from "../components/rotationMap.js";

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const PERIOD_KEY = "sc.marketsPeriod";

function readPeriod() {
  try {
    const v = localStorage.getItem(PERIOD_KEY);
    return PERIODS.some(([k]) => k === v) ? v : "day";
  } catch {
    return "day";
  }
}

function savePeriod(v) {
  try {
    localStorage.setItem(PERIOD_KEY, v);
  } catch {
    /* private mode */
  }
}

/** A small line of the last month's closes (decorative; the numbers are in the row). */
function spark(values, tone) {
  const v = (values || []).filter(isNum);
  if (v.length < 2) return h("span", { class: "spark spark--none", "aria-hidden": "true" });
  const W = 64;
  const H = 20;
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const span = hi - lo || 1;
  const pts = v.map((x, i) => `${((i / (v.length - 1)) * W).toFixed(1)},${(H - 2 - ((x - lo) / span) * (H - 4)).toFixed(1)}`).join(" ");
  return svg(`<svg class="spark is-${tone}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`);
}

/** A rising VIX is bad news: its colors are the other way round (the words stay the same). */
const flip = (tone, invert) => (!invert ? tone : tone === "up" ? "down" : tone === "down" ? "up" : tone);

/** A change chip: the number stays left-to-right, the "נ״ב" unit of a yield stays outside the LTR run. */
function chg(v, unit, { invert = false } = {}) {
  const tone = flip(toneOf(v), invert);
  if (unit !== "bp" || !isNum(v)) return ltr(fmtChange(v, unit), `mk-chg is-${tone}`);
  const n = Math.round(v);
  return h("span", { class: `mk-chg is-${tone}` }, ltr((n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n)), " נ״ב");
}

function trendChip(t, invert = false) {
  const tr = TREND[t];
  return tr ? h("span", { class: `mk-trend is-${flip(tr.tone, invert)}` }, tr.label) : h("span", { class: "mk-trend is-flat" }, "—");
}

const inverted = (i) => i.kind === "volatility";

/* ---------- regime and dates ---------- */

/** "+12.1%" / "−5.6%" from a percent number (the statistics are already in percent). */
const pctNum = (v) => (isNum(v) ? (v > 0 ? "+" : v < 0 ? "−" : "") + fmtNum(Math.abs(v), 1) + "%" : "—");
const shareNum = (v) => (isNum(v) ? Math.round(v * 100) + "%" : "—");
const pctCell = (v) => ltr(pctNum(v), isNum(v) ? (v > 0 ? "is-up" : v < 0 ? "is-down" : "") : "");
let seq = 0;

function regimeCard(doc) {
  const r = doc.regime;
  const reg = r && REGIME[r.state];
  if (!reg)
    return h("section", { class: "card mk-regime", "data-testid": "markets-regime" }, kicker("מצב השוק", "", { info: "regime" }), h("p", { class: "mk-regime__text" }, "אין מספיק נתונים על S&P 500 כדי לקבוע את מצב השוק."));
  return h(
    "section",
    { class: "card mk-regime", "data-testid": "markets-regime", "data-state": r.state },
    h(
      "div",
      { class: "mk-regime__top" },
      h("div", { class: "mk-regime__main" }, kicker("מצב השוק", "", { info: "regime" }), h("div", { class: "mk-regime__row" }, h("span", { class: `tag tag--${reg.tone} mk-regime__tag`, "data-testid": "regime-label" }, reg.label), h("span", { class: "mk-regime__size" }, reg.size))),
      h("span", { class: "mk-regime__art", "data-testid": "regime-art" }, regimeArt(r.state, { size: 72 }))
    ),
    h("ul", { class: "mk-regime__list" }, (r.reasons_he || []).map((t) => h("li", {}, t))),
    regimeHistory(doc, r.state),
    h("p", { class: "mk-regime__note" }, "הכלל: מתחת לממוצע של 200 יום או VIX מעל 30, שוק חלש. מעל שני הממוצעים, VIX מתחת ל-25 ולפחות 6 סקטורים מעל הממוצע של 50, שוק חזק. כל השאר, שוק ניטרלי. כלל אצבע לגודל הפוזיציה, לא ייעוץ השקעות.")
  );
}

/* 1.0.15: what the S&P 500 did after each market state, since 1950 (market.json -> regime_stats) */
function regimeHistory(doc, current) {
  const rs = doc.regime_stats;
  if (!rs || !rs.states || !rs.base) return null;
  let sel = rs.states[current] ? current : "caution";
  const cols = [
    ["1m", "חודש"],
    ["3m", "3 חודשים"],
    ["12m", "שנה"],
  ];
  const box = h("div", { class: "mk-rhist", "data-testid": "regime-history" });
  const chips = h("div", { class: "mk-rhist__chips", role: "group", "aria-label": "מצב השוק להשוואה" });
  for (const k of REGIME_ORDER) {
    const b = h("button", { class: "chip chip--sm", type: "button", "data-state": k, "aria-pressed": String(k === sel) }, REGIME[k].label);
    b.addEventListener("click", () => {
      sel = k;
      chips.querySelectorAll("[data-state]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.state === sel)));
      draw();
    });
    chips.append(b);
  }
  const body = h("div", { class: "mk-rhist__body" });
  const draw = () => {
    const s = rs.states[sel];
    if (!s) return;
    const row = (label, key, fmt) => h("tr", {}, h("th", { scope: "row" }, label), cols.map(([k]) => h("td", {}, fmt(s.h?.[k]?.[key]))));
    const base = rs.base["12m"] || {};
    body.replaceChildren(
      h(
        "table",
        { class: "mk-rhist__table", "data-testid": "regime-history-table" },
        h("caption", { class: "sr-only" }, `S&P 500 אחרי ${REGIME[sel].label}`),
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, h("span", { class: "sr-only" }, "מדד")), cols.map(([, t]) => h("th", { scope: "col" }, t)))),
        h("tbody", {}, row("חציון", "median", pctCell), row("חיובי", "pos", (v) => ltr(shareNum(v))), row("ב-10% הגרועים", "p10", pctCell))
      ),
      h("p", { class: "mk-rhist__note" }, `${REGIME[sel].label} היה ב-${shareNum(s.share)} מהימים. לעומת כל יום מאז ${rs.since}: אחרי שנה `, pctCell(base.median), `, חיובי ב-${shareNum(base.pos)}.`)
    );
  };
  draw();
  box.append(h("div", { class: "mk-rhist__head" }, withInfo(h("span", { class: "mk-rhist__title" }, `מה עשה S&P 500 אחרי כל מצב, מאז ${rs.since}`), "regime-history"), chips), body, h("p", { class: "mk-rhist__fine" }, "לפני 1990 בלי VIX, לפני 1999 בלי הסקטורים. עבר לא מבטיח עתיד."));
  return box;
}

/* 1.0.15: bottom-detection tools in a weak market (market.json -> bottom) */
function bottomCard(doc) {
  if (!showBottom(doc)) return null;
  const b = doc.bottom;
  const stage = BOTTOM_STAGE[b.stage] || BOTTOM_STAGE[0];
  const group = (n, title) => {
    const sigs = b.signals.filter((x) => x.stage === n);
    return sigs.length ? h("div", { class: "mk-bot__group" }, h("h3", { class: "mk-bot__gtitle" }, title), h("ul", { class: "mk-bot__list" }, sigs.map(signalRow))) : null;
  };
  return h(
    "section",
    { class: "card mk-bot", "data-testid": "bottom-card", "data-stage": String(b.stage) },
    kicker("זיהוי תחתית", "", { info: "bottom" }),
    h("div", { class: "mk-bot__stage" }, h("span", { class: `tag tag--${stage.tone}`, "data-testid": "bottom-stage" }, stage.label), h("p", { class: "mk-bot__text" }, stage.text)),
    group(1, "שלב 1: פחד ומכירת יתר, התחתית קרובה"),
    group(2, "שלב 2: אישור, התחתית כנראה מאחור"),
    h("p", { class: "mk-bot__note" }, "הסטטיסטיקה מחושבת מהנתונים עצמם: S&P 500 מ-1950, VIX מ-1990, הסקטורים מ-1999. לכל סימן: מה עשה S&P 500 אחרי כל פעם שנדלק, לעומת יום רגיל באותן שנים. עבר לא מבטיח עתיד, לא ייעוץ השקעות.")
  );
}

function signalRow(sig) {
  const meta = BOTTOM_SIGNAL[sig.id] || { name: sig.id, what: "" };
  const st = sig.stats;
  const y = st?.h?.["12m"];
  const hist = st && st.n
    ? [`נדלק ${st.n} פעמים מאז ${sig.since}. אחרי שנה: חציון `, pctCell(y?.median), `, חיובי ב-${shareNum(y?.pos)}`, st.drop && isNum(st.drop.median) ? [". בדרך ירד עוד ", ltr(fmtNum(Math.abs(st.drop.median), 1) + "%"), " בחציון"] : null, "."]
    : st ? [`לא נדלק מאז ${sig.since}.`] : ["אין מספיק היסטוריה."];
  const id = `bot-${sig.id}-${++seq}`;
  const cols = [
    ["1m", "חודש"],
    ["3m", "3 ח׳"],
    ["6m", "6 ח׳"],
    ["12m", "שנה"],
  ];
  const details = st && st.n
    ? h(
        "div",
        { class: "mk-bot__details", id, hidden: true, "data-testid": `bottom-${sig.id}-details` },
        h(
          "table",
          { class: "mk-rhist__table mk-bot__table" },
          h("caption", { class: "sr-only" }, `S&P 500 אחרי ${meta.name}`),
          h("thead", {}, h("tr", {}, h("th", { scope: "col" }, h("span", { class: "sr-only" }, "מדד")), cols.map(([, t]) => h("th", { scope: "col" }, t)))),
          h(
            "tbody",
            {},
            h("tr", {}, h("th", { scope: "row" }, "אחרי הסימן"), cols.map(([k]) => h("td", {}, pctCell(st.h?.[k]?.median)))),
            h("tr", {}, h("th", { scope: "row" }, "חיובי"), cols.map(([k]) => h("td", {}, ltr(shareNum(st.h?.[k]?.pos))))),
            sig.base ? h("tr", { class: "is-base" }, h("th", { scope: "row" }, "יום רגיל"), cols.map(([k]) => h("td", {}, pctCell(sig.base?.[k]?.median)))) : null
          )
        ),
        st.drop ? h("p", { class: "mk-bot__fine" }, "הירידה הנוספת בתוך שנה מהיום שנדלק: חציון ", ltr(fmtNum(Math.abs(st.drop.median ?? 0), 1) + "%"), ", הגרועה ", ltr(fmtNum(Math.abs(st.drop.worst ?? 0), 1) + "%"), ".") : null,
        (sig.recent || []).length ? h("p", { class: "mk-bot__fine" }, "נדלק לאחרונה: ", sig.recent.map((d, i) => [i ? ", " : "", ltr(fmtDMY(d))])) : null,
        h("p", { class: "mk-bot__fine" }, meta.what)
      )
    : null;
  const toggle = details ? h("button", { class: "mk-bot__more", type: "button", "aria-expanded": "false", "aria-controls": id }, "פירוט") : null;
  toggle?.addEventListener("click", () => {
    const open = details.hidden;
    details.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "הסתר" : "פירוט";
  });
  return h(
    "li",
    { class: "mk-bot__sig" + (sig.active ? " is-on" : ""), "data-testid": `bottom-${sig.id}`, "data-active": String(!!sig.active) },
    h("span", { class: "mk-bot__dot", "aria-hidden": "true" }),
    h(
      "div",
      { class: "mk-bot__body" },
      h("div", { class: "mk-bot__name" }, meta.name, h("span", { class: "mk-bot__state" }, sig.active ? "פעיל" : "לא פעיל")),
      h("p", { class: "mk-bot__now" }, signalNow(sig)),
      h("p", { class: "mk-bot__hist" }, hist),
      toggle,
      details
    )
  );
}

/* 1.0.15: the sector rotation map (market.json -> rotation) */
function rotationCard(doc) {
  const map = rotationMap(doc.rotation);
  if (!map) return null;
  return h("section", { class: "mk-group mk-rot", "data-testid": "markets-rotation" }, sectionHead("מפת סבב סקטורים", "שבועי, מול S&P 500", { info: "rotation" }), h("div", { class: "card mk-rot__card" }, map));
}

function eventsCard(doc) {
  const list = upcomingEvents(doc, clock.now(), 45);
  if (!list.length) return null;
  return h(
    "section",
    { class: "card mk-events", "data-testid": "markets-events" },
    kicker("תאריכים חשובים", "", { info: "events" }),
    h(
      "ul",
      { class: "mk-events__list" },
      list.map((e) => {
        const local = eventLocalTime(e.date, e.time_et);
        return h(
          "li",
          { class: "mk-event" + (e.days <= 7 ? " is-soon" : "") },
          h("span", { class: "mk-event__name" }, e.name_he),
          h("span", { class: "mk-event__when" }, `${weekdayHe(e.date)}, ${fmtDMY(e.date)}`, local ? [" · ", ltr(local.hm), " שעון ישראל"] : e.type === "earnings" ? " · לרוב אחרי הסגירה" : null, e.days <= 7 ? ` · ${e.when_he === "היום" || e.when_he === "מחר" ? e.when_he : "השבוע"}` : "")
        );
      })
    )
  );
}

function curveLine(doc) {
  const c = doc.curve;
  if (!c || !isNum(c.spread_10y_2y)) return null;
  return h("p", { class: "mk-curve", "data-testid": "markets-curve" }, "פער התשואות 10 שנים פחות 2 שנים: ", ltr(fmtNum(c.spread_10y_2y, 2) + "%"), c.inverted ? ". העקום הפוך, סימן שהשוק מצפה להאטה." : ".", " ", infoButton("yield-curve"));
}

/* ---------- groups ---------- */

/** The name with its short explanation in parentheses (1.0.15). VIX (a row without a sheet) gets its "i". */
function nameWithHint(id, name, analysis = null) {
  const hint = HINT[id];
  const el = h("span", { class: "mk-row__he" }, name, hint ? h("span", { class: "mk-row__hint" }, ` (${hint})`) : null);
  return id === "vix" && !analysisFor(analysis, id) ? withInfo(el, "vix", "has-info--row") : el;
}

/** A row that opens the analysis sheet when there is one (1.0.15): a button; otherwise a plain row. */
function rowEl(id, cls, testid, analysis, children) {
  const an = analysisFor(analysis, id);
  if (!an) return h("div", { class: cls, "data-testid": testid }, children);
  const b = h("button", { class: cls + " mk-row--tap", type: "button", "data-testid": testid, "aria-label": `ניתוח ${an.name_he}` }, children, h("span", { class: "mk-row__go", "aria-hidden": "true" }, icon("chevron", 16, 2.4)));
  b.addEventListener("click", () => openMarketSheet(an, { opener: b, asOfDate: analysis?.as_of }));
  return b;
}

function phoneGroup(g, period, analysis) {
  const label = PERIODS.find(([k]) => k === period)?.[1] || "";
  return h(
    "section",
    { class: "mk-group", "data-testid": `markets-group-${g.id}` },
    sectionHead(g.name_he, label, { info: `group-${g.id}` }),
    h(
      "div",
      { class: "card mk-list" },
      g.items.map((i) =>
        rowEl(i.id, "mk-row", `market-${i.id}`, analysis, [
          h("span", { class: "mk-row__name" }, nameWithHint(i.id, i.name_he, analysis), h("span", { class: "mk-row__lvl" }, ltr(fmtLevel(i)))),
          spark(i.spark, flip(toneOf(i.chg?.month), inverted(i))),
          h("span", { class: "mk-row__end" }, chg(i.chg?.[period], i.unit, { invert: inverted(i) }), trendChip(i.trend, inverted(i))),
        ])
      )
    )
  );
}

function deskGroup(g, analysis) {
  return h(
    "section",
    { class: "mk-group", "data-testid": `markets-group-${g.id}` },
    sectionHead(g.name_he, null, { info: `group-${g.id}` }),
    h(
      "div",
      { class: "card mk-tablecard" },
      h(
        "table",
        { class: "mk-table" },
        h("caption", { class: "sr-only" }, g.name_he),
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "נכס"), h("th", { scope: "col" }, "שער"), PERIODS.map(([, t]) => h("th", { scope: "col" }, t)), h("th", { scope: "col" }, "מגמה"), h("th", { scope: "col" }, h("span", { class: "sr-only" }, "חודש אחרון")))),
        h(
          "tbody",
          {},
          g.items.map((i) =>
            h(
              "tr",
              { "data-testid": `market-${i.id}` },
              h("th", { scope: "row", class: "mk-table__name" }, deskName(i.id, i.name_he, analysis)),
              h("td", {}, ltr(fmtLevel(i))),
              PERIODS.map(([k]) => h("td", {}, chg(i.chg?.[k], i.unit, { invert: inverted(i) }))),
              h("td", {}, trendChip(i.trend, inverted(i))),
              h("td", {}, spark(i.spark, flip(toneOf(i.chg?.month), inverted(i))))
            )
          )
        )
      )
    )
  );
}

/** The desktop name cell: a link-like button to the analysis sheet when there is one. */
function deskName(id, name, analysis) {
  const an = analysisFor(analysis, id);
  const label = nameWithHint(id, name, analysis);
  if (!an) return label;
  const b = h("button", { class: "mk-table__go", type: "button", "data-testid": `mkgo-${id}`, "aria-label": `ניתוח ${an.name_he}` }, label);
  b.addEventListener("click", () => openMarketSheet(an, { opener: b, asOfDate: analysis?.as_of }));
  return b;
}

function sectorsCard(doc, analysis) {
  const rows = rankedSectors(doc);
  if (!rows.some((r) => isNum(r.price))) return null;
  return h(
    "section",
    { class: "mk-group mk-sectors", "data-testid": "markets-sectors" },
    sectionHead("סקטורים", "חוזק בחודש האחרון מול S&P 500", { info: "sectors" }),
    h(
      "div",
      { class: "card mk-list" },
      rows.map((r) => {
        const st = r.strength && STRENGTH[r.strength];
        return rowEl(r.etf, "mk-row mk-row--sector", `sector-${r.etf}`, analysis, [
          h("span", { class: "mk-rank num", "aria-label": isNum(r.rank) ? `מקום ${r.rank}` : null }, isNum(r.rank) ? String(r.rank) : "—"),
          h("span", { class: "mk-row__name" }, h("span", { class: "mk-row__he" }, r.name_he), h("span", { class: "mk-row__lvl" }, ltr(r.etf), r.above_sma50 == null ? null : r.above_sma50 ? " · מעל ממוצע 50" : " · מתחת לממוצע 50")),
          h("span", { class: "mk-row__end" }, chg(r.chg?.month, "pct"), isNum(r.rs_1m) ? h("span", { class: "mk-rs" }, "מול השוק ", ltr(fmtChange(r.rs_1m), `is-${toneOf(r.rs_1m)}`)) : null, st ? h("span", { class: `tag tag--${st.tone} mk-strength` }, st.label) : null),
        ]);
      })
    )
  );
}

function sourceNote(doc) {
  const stale = isStale(doc, clock.now());
  return h(
    "p",
    { class: "mk-source" + (stale ? " is-stale" : ""), "data-testid": "markets-source" },
    stale ? "הנתונים לא התעדכנו יותר מיומיים. הם מתעדכנים בכל סריקה, וכל שעה כשהתוכנה במחשב פועלת. " : "",
    "מחירים מ-Yahoo Finance בעיכוב של כ-15 דקות. תשואות האג״ח מ-FRED, יום מסחר אחד אחורה. לא ייעוץ השקעות."
  );
}

/* ---------- mount ---------- */

export async function mount(root) {
  let alive = true;
  const wide = isWide();
  let period = readPeriod();
  const bar = () => (wide ? null : topBar({ kicker: "CO-TRADE · MARKETS", back: "#/home", backLabel: "חזרה לבית" }));

  function periodChips(onPick) {
    const box = h("div", { class: "sortbar mk-periods", role: "group", "aria-label": "השינוי לפי תקופה" });
    for (const [k, t] of PERIODS) {
      const b = h("button", { class: "chip", type: "button", "aria-pressed": String(k === period), "data-testid": `period-${k}`, "data-period": k }, t);
      b.addEventListener("click", () => {
        period = k;
        savePeriod(k);
        onPick();
      });
      box.append(b);
    }
    return box;
  }

  let analysis = app.marketAnalysis || null;
  function draw(doc) {
    if (!alive) return;
    clear(root);
    const meta = hasMarket(doc)
      ? metaLine([doc.as_of ? `נתונים מ-${fmtDMY(doc.as_of)}` : null, doc.updated_at ? `עודכן ${timeAgo(doc.updated_at, clock.now())}` : null], { testid: "markets-meta" })
      : null;
    const parts = [bar(), masthead({ kicker: wide ? "MARKETS" : null, title: "שווקים", meta, info: "markets" })];
    root.append(...parts.filter(Boolean));
    if (app.bannerBox) root.append(app.bannerBox);
    if (!hasMarket(doc)) {
      root.append(
        h(
          "div",
          { class: "pad-x" },
          emptyState({
            testid: "markets-empty",
            title: "עוד אין נתוני שווקים",
            text: "הם יופיעו אחרי הסריקה הבאה, ומאז יתעדכנו כל שעה כשהתוכנה במחשב פועלת.",
            action: { href: "#/home", label: "חזרה לבית" },
          })
        )
      );
      return;
    }
    if (wide) {
      root.append(
        h(
          "div",
          { class: "cat-grid mk-grid" },
          h("div", { class: "cat-main" }, doc.groups.map((g) => [deskGroup(g, analysis), g.id === "bonds" ? curveLine(doc) : null]), rotationCard(doc), sourceNote(doc)),
          h("div", { class: "cat-side" }, regimeCard(doc), bottomCard(doc), eventsCard(doc), sectorsCard(doc, analysis))
        )
      );
      return;
    }
    const groups = h("div", { class: "mk-groups" });
    const fillGroups = () => groups.replaceChildren(...doc.groups.map((g) => [phoneGroup(g, period, analysis), g.id === "bonds" ? curveLine(doc) : null]).flat().filter(Boolean));
    const chips = periodChips(() => {
      chips.querySelectorAll("[data-period]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.period === period)));
      fillGroups();
    });
    fillGroups();
    root.append(...[h("div", { class: "pad-x mk-top" }, ...[regimeCard(doc), bottomCard(doc), eventsCard(doc)].filter(Boolean)), h("div", { class: "pad-x" }, chips), groups, sectorsCard(doc, analysis), rotationCard(doc), h("div", { class: "pad-x" }, sourceNote(doc))].filter(Boolean));
  }

  clear(root);
  root.append(...[bar(), masthead({ title: "שווקים" }), skeleton(5, wide ? "page" : "rows")].filter(Boolean));
  if (app.market) draw(app.market);
  const doc = await loadMarket();
  if (!alive) return () => {};
  draw(doc);
  const off = app.bus.on("market", (d) => alive && draw(d));
  const offA = app.bus.on("marketAnalysis", (a) => {
    if (!alive) return;
    analysis = a;
    if (app.market) draw(app.market);
  });
  loadMarketAnalysis();
  return () => {
    alive = false;
    off();
    offA();
  };
}
