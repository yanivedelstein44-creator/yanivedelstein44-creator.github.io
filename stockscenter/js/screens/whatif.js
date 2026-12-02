// 1.0.15 "תיק וירטואלי" (#/whatif, SPEC §6.17): the notional "מה אם" portfolio. Positions are added from a stock's
// sheet ("הוסף לתיק וירטואלי") with a notional amount at the scan's price; the PC follows them on daily bars
// (latest/whatif.json). Here: the summary (invested, value now, P/L, against S&P 500), the chart of the portfolio
// against the same money in S&P 500, and one row per position (tap = the stock sheet; "⋯" = details, close, remove).
// A position the PC has not computed yet shows "ממתין לחישוב במחשב". Practice only: no real money, no broker.
import { h, clear, isWide, icon, ltr, svg } from "../dom.js";
import { app } from "../state.js";
import { fmtMoney, fmtPct, fmtPrice, fmtDM, fmtDMY, fmtInt, fmtNum, timeAgo, clock } from "../format.js";
import { skeleton, emptyState } from "../components/states.js";
import { topBar, masthead, metaLine, sectionHead, kicker } from "../components/chrome.js";
import { tag } from "../components/flags.js";
import { openStockSheet, asOfLabel } from "../components/stockSheet.js";
import { openSheet } from "../components/sheet.js";
import { disclaimer } from "../components/report.js";
import { infoButton } from "../components/infoButton.js";
import { whatIfChart } from "../components/whatIfChart.js";
import { loadUniverse } from "../universe.js";
import { whatIfView } from "../whatif.js";
import { loadWhatIf, closeWhatIf, removeWhatIf } from "../whatifStore.js";

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const POLL_MS = 30000; // while a position waits for the PC
const tone = (v) => (isNum(v) ? (v > 0 ? "is-up" : v < 0 ? "is-down" : "") : "");
const signedMoney = (v) => (isNum(v) ? (v > 0 ? "+" : "") + fmtMoney(v) : "—");
const pctL = (v, cls = "") => ltr(fmtPct(v, { signed: true }), (cls + " " + tone(v)).trim());
const moreIcon = () => svg('<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="5.5" cy="12" r="1.9" fill="currentColor"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/><circle cx="18.5" cy="12" r="1.9" fill="currentColor"/></svg>');

export const ABOUT = [
  "פותחים מניה מכל רשימה, ובכרטיס שלה לוחצים ״הוסף לתיק וירטואלי״. בוחרים סכום רעיוני, 10,000 $ אם לא משנים.",
  "המניה נכנסת במחיר הסריקה ובתאריך שלה, עם תוכנית הקנייה של אותו רגע: הסטופ ויעדים 1 ו-2.",
  "התוכנה במחשב עוקבת בכל שעה לפי מחירי הסגירה: כמה הפוזיציה שווה, רווח או הפסד, מה היה קורה לאותו סכום ב-S&P 500 באותם ימים, הירידה הגדולה מהשיא, והאם המחיר נגע בסטופ או ביעד.",
  "מניות מתל אביב מחושבות בדולרים לפי שער הדולר של כל יום. סוגרים פוזיציה כדי לקבע את התוצאה, או מסירים אותה מהתיק.",
];

/* ---------- summary ---------- */

function stat(label, value, testid, { cls = "", sub = null } = {}) {
  return h("div", { class: ("pf-stat " + cls).trim(), "data-testid": testid }, h("span", { class: "pf-stat__k" }, label), h("span", { class: "pf-stat__v" }, value), sub ? h("span", { class: "pf-stat__sub" }, sub) : null);
}

function summaryCard(v) {
  const t = v.totals;
  const none = !t.computed;
  return h(
    "section",
    { class: "card pf-summary wi-summary", "data-testid": "whatif-summary" },
    h("div", { class: "wi-summary__head" }, kicker("סיכום התיק"), h("span", { class: "tag tag--muted" }, "תיק רעיוני, בלי כסף אמיתי")),
    h(
      "div",
      { class: "pf-stats" },
      stat("שווה עכשיו", none ? "—" : ltr(fmtMoney(t.value)), "whatif-value", { cls: "pf-stat--hero", sub: none ? "ממתין לחישוב במחשב" : null }),
      stat("הושקע", none ? "—" : ltr(fmtMoney(t.invested)), "whatif-invested", { sub: `${fmtInt(t.computed)} מתוך ${fmtInt(t.count)} פוזיציות` }),
      stat("רווח / הפסד", none ? "—" : ltr(signedMoney(t.pnl), tone(t.pnl)), "whatif-pnl", { sub: none ? null : pctL(t.pnlPct) }),
      stat("מול S&P 500", isNum(t.excess) ? pctL(t.excess) : "—", "whatif-excess", { sub: isNum(t.spyRet) ? ["המדד באותם ימים ", pctL(t.spyRet)] : null })
    ),
    h("p", { class: "pf-summary__foot" }, "מול S&P 500: התשואה של התיק פחות מה שאותו סכום היה עושה במדד, מאותו יום כניסה לכל פוזיציה. לא ייעוץ השקעות.")
  );
}

function chartCard(v) {
  const chart = whatIfChart(v.series, { stale: v.stale });
  return h(
    "section",
    { class: "card wi-chart", "data-testid": "whatif-chart-card" },
    h("div", { class: "wi-chart__head" }, kicker("התיק מול S&P 500"), h("span", { class: "wi-chart__note" }, "תשואה על הסכום שהושקע")),
    chart || h("p", { class: "wi-chart__wait", "data-testid": "whatif-chart-empty" }, v.totals.computed ? "הגרף יופיע אחרי יום מסחר נוסף." : "הגרף יופיע אחרי שהמחשב יחשב את הפוזיציות.")
  );
}

/* ---------- one position ---------- */

function badges(r) {
  const out = [];
  if (r.pending) out.push(tag({ tone: "brand", text: "ממתין לחישוב במחשב" }));
  else if (r.noData) out.push(tag({ tone: "warn", text: r.calc.status === "no_fx" ? "אין שער דולר" : "אין נתונים" }));
  const tc = r.calc?.touched || {};
  if (tc.stop) out.push(tag({ tone: "danger", text: `נגע בסטופ ${fmtDM(tc.stop)}` }));
  if (tc.tp2) out.push(tag({ tone: "good", text: `הגיע ליעד 2 ${fmtDM(tc.tp2)}` }));
  else if (tc.tp1) out.push(tag({ tone: "good", text: `הגיע ליעד 1 ${fmtDM(tc.tp1)}` }));
  if (r.closed_at) out.push(tag({ tone: "muted", text: `נסגרה ${fmtDM(r.calc?.end_date || r.closed_at.slice(0, 10))}` }));
  return out;
}

function positionRow(r, { onOpen, onMore }) {
  const c = r.calc;
  const cur = r.yahoo && /\.TA$/i.test(r.yahoo) ? "ILA" : "USD";
  const ok = c && c.status === "ok";
  const hit = h(
    "button",
    {
      class: "rrow__hit wirow__hit",
      type: "button",
      "aria-label": `${r.symbol}${r.name ? ", " + r.name : ""}, מ-${fmtDM(r.start_date)}, ${fmtMoney(r.amount_usd)}${ok ? `, שווה ${fmtMoney(c.value)}, ${fmtPct(c.pnl_pct, { signed: true })}` : r.pending ? ", ממתין לחישוב במחשב" : ""}`,
    },
    h(
      "span",
      { class: "rrow__id" },
      h("span", { class: "rrow__symline wirow__symline" }, h("bdi", { class: "rrow__sym", dir: "ltr" }, String(r.symbol)), r.name ? h("span", { class: "wirow__name", dir: "auto" }, r.name) : null),
      h("span", { class: "wirow__start" }, `מ-${fmtDM(r.start_date)} · `, ltr(fmtPrice(r.start_price, cur)), " · ", ltr(fmtMoney(r.amount_usd)), ok && isNum(c.days) ? [" · ", h("span", { class: "wirow__days" }, c.days === 1 ? "יום אחד" : `${fmtInt(c.days)} ימים`)] : null),
      (() => {
        const b = badges(r);
        return b.length ? h("span", { class: "wirow__tags" }, b) : null;
      })()
    ),
    h(
      "span",
      { class: "wirow__nums" },
      h("span", { class: "wirow__val num", dir: "ltr" }, ok ? fmtMoney(c.value) : "—"),
      ok ? h("span", { class: "wirow__pnl" }, pctL(c.pnl_pct, "wirow__pct"), " ", ltr(signedMoney(c.pnl), "wirow__usd " + tone(c.pnl))) : null,
      ok && isNum(c.excess) ? h("span", { class: "wirow__xs" }, "מול S&P ", pctL(c.excess)) : null
    )
  );
  hit.addEventListener("click", () => onOpen(r, hit));
  const more = h("button", { class: "iconbtn iconbtn--soft wirow__more", type: "button", "aria-label": `פעולות ל-${r.symbol}`, "data-testid": `whatif-more-${r.id}` }, moreIcon());
  more.addEventListener("click", () => onMore(r, more));
  return h("article", { class: "rrow rrow--line wirow" + (r.closed_at ? " is-closed" : "") + (r.pending ? " is-pending" : ""), "data-testid": `whatif-row-${r.symbol}`, "data-id": r.id }, hit, more);
}

/** Details of one position, with "close" and "remove" (each asks first). */
function openPositionSheet(r, opener, { stock }) {
  const c = r.calc;
  const ok = c && c.status === "ok";
  const cur = /\.TA$/i.test(r.yahoo || "") ? "ILA" : "USD";
  const kv = (k, v, testid = null) => h("div", { class: "wips__kv", "data-testid": testid }, h("span", { class: "wips__k" }, k), h("span", { class: "wips__v" }, v));
  const plan = r.plan;
  const tc = c?.touched || {};
  const planRow = (label, px, when, toneOk) =>
    isNum(px) ? kv(label, [ltr(fmtPrice(px, cur)), when ? [" ", tag({ tone: toneOk, text: `${toneOk === "danger" ? "נגע" : "הגיע"} ${fmtDM(when)}` })] : null]) : null;
  const body = h(
    "div",
    { class: "sh wips", "data-testid": "whatif-position-sheet" },
    h("div", { class: "sh-head" }, h("div", { class: "sh-id" }, h("h2", { class: "sh-ticker" }, h("bdi", { dir: "ltr" }, r.symbol)), r.name ? h("p", { class: "sh-name" }, h("bdi", {}, r.name)) : null, h("p", { class: "sh-name" }, "פוזיציה בתיק הווירטואלי · תרגול"))),
    r.pending ? h("p", { class: "sh-note-line", "data-testid": "whatif-pending-note" }, "המחשב עוד לא חישב את השינוי האחרון. זה קורה תוך דקה או שתיים כשהתוכנה פועלת.") : null,
    h(
      "div",
      { class: "wips__grid" },
      kv("יום כניסה", fmtDMY(r.start_date)),
      kv("מחיר כניסה", ltr(fmtPrice(r.start_price, cur))),
      kv("סכום רעיוני", ltr(fmtMoney(r.amount_usd))),
      ok ? kv("מניות", ltr(fmtNum(c.shares, c.shares < 10 ? 2 : 1))) : null,
      ok ? kv(r.closed_at ? "שווי בסגירה" : "שווה עכשיו", ltr(fmtMoney(c.value)), "whatif-sheet-value") : null,
      ok ? kv("רווח / הפסד", [ltr(signedMoney(c.pnl), tone(c.pnl)), " · ", pctL(c.pnl_pct)]) : null,
      ok && isNum(c.spy_ret) ? kv("S&P 500 באותם ימים", pctL(c.spy_ret)) : null,
      ok && isNum(c.excess) ? kv("מול S&P 500", pctL(c.excess)) : null,
      ok && isNum(c.max_dd) ? kv("הירידה הגדולה מהשיא", ltr(fmtPct(c.max_dd), c.max_dd < 0 ? "is-down" : "")) : null,
      ok && isNum(c.days) ? kv(r.closed_at ? "ימים בתיק" : "ימים מאז הכניסה", fmtInt(c.days)) : null,
      ok && c.last_date ? kv("מחיר סגירה אחרון", [ltr(fmtPrice(c.price, cur)), ` · ${fmtDM(c.last_date)}`]) : null
    ),
    plan
      ? h(
          "section",
          { class: "wips__plan", "data-testid": "whatif-sheet-plan" },
          h("span", { class: "kicker sh-kicker" }, "התוכנית ביום הכניסה"),
          h("div", { class: "wips__grid" }, planRow("סטופ", plan.stop, tc.stop, "danger"), planRow("יעד 1", plan.tp1, tc.tp1, "good"), planRow("יעד 2", plan.tp2, tc.tp2, "good")),
          h("p", { class: "wips__note" }, "נגיעה: השפל או השיא היומי הגיעו למחיר, מהיום שאחרי הכניסה. רק מעקב, הפוזיציה לא נסגרת לבד.")
        )
      : null,
    ok && c.partial ? h("p", { class: "wips__note" }, "הנתונים מכסים שנה אחורה, ולכן ההשוואה למדד והירידה מהשיא מתחילות מאז.") : null
  );
  const bar = h("div", { class: "sh-actions wips__actions" });
  let handle = null;
  const cols = (n) => (bar.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`);
  const confirmStep = (question, label, run) => {
    cols(2);
    bar.replaceChildren(
      h("p", { class: "wips__ask", role: "alert" }, question),
      h("button", { class: "btn btn--outline btn--pill", type: "button", "data-testid": "whatif-cancel", onClick: actionsStep }, "ביטול"),
      h(
        "button",
        {
          class: "btn btn--danger btn--pill",
          type: "button",
          "data-testid": "whatif-confirm",
          onClick: async (e) => {
            e.currentTarget.disabled = true;
            try {
              await run();
              handle?.close();
            } catch (err) {
              app.toast(err?.message_he || "השמירה נכשלה");
              actionsStep();
            }
          },
        },
        label
      )
    );
    bar.querySelector("[data-testid=whatif-cancel]").focus();
  };
  function actionsStep() {
    cols((stock ? 1 : 0) + (r.closed_at ? 0 : 1) + 1);
    bar.replaceChildren(
      stock
        ? h("button", { class: "btn btn--outline btn--pill", type: "button", "data-testid": "whatif-open-stock", onClick: () => (handle?.close(), openStockSheet(stock, { asOf: asOfLabel(stock._trade), opener })) }, "כרטיס המניה")
        : null,
      r.closed_at
        ? null
        : h(
            "button",
            { class: "btn btn--outline btn--pill", type: "button", "data-testid": "whatif-close", onClick: () => confirmStep(`לסגור את ${r.symbol}? התוצאה תקובע לפי מחיר הסגירה של היום.`, "סגור פוזיציה", () => closeWhatIf(r.id).then(() => app.toast(`${r.symbol} נסגרה בתיק הווירטואלי`))) },
            "סגור פוזיציה"
          ),
      h(
        "button",
        { class: "btn btn--danger btn--pill", type: "button", "data-testid": "whatif-remove", onClick: () => confirmStep(`להסיר את ${r.symbol} מהתיק הווירטואלי? ההיסטוריה שלה תימחק.`, "הסר", () => removeWhatIf(r.id).then(() => app.toast(`${r.symbol} הוסרה מהתיק הווירטואלי`))) },
        "הסר מהתיק"
      )
    );
  }
  actionsStep();
  handle = openSheet({ label: `פוזיציה ${r.symbol}`, testid: "whatif-sheet", body, footer: bar, opener });
  return handle;
}

function about() {
  return h(
    "article",
    { class: "card report report--compact", "data-testid": "whatif-about" },
    kicker("איך זה עובד"),
    h("h2", { class: "report__head" }, "תיק תרגול, ״מה אם״"),
    ...ABOUT.map((t) => h("p", { class: "report__body" }, t)),
    h("p", { class: "report__foot" }, "סכומים רעיוניים בלבד: אין כסף אמיתי ואין ברוקר. לא ייעוץ השקעות.")
  );
}

/* ---------- the screen ---------- */

export async function mount(root) {
  let alive = true;
  const wide = isWide();
  let view = null;
  let universe = null;
  let pollTimer = null;
  const back = new URLSearchParams((location.hash.split("?")[1] || "")).get("from") === "portfolio" ? "#/portfolio" : "#/home";
  const bar = () => (wide ? null : topBar({ kicker: "CO-TRADE · WHAT IF", back, backLabel: back === "#/portfolio" ? "חזרה לתיק שלי" : "חזרה לבית" }));
  const title = () => h("span", { class: "wi-title" }, "תיק וירטואלי", infoButton("whatif"));

  const meta = () => {
    if (!view || !view.rows.length) return metaLine(["תיק תרגול רעיוני"], { testid: "whatif-meta" });
    const t = view.totals;
    return metaLine(
      [
        t.count === 1 ? "פוזיציה אחת" : `${fmtInt(t.count)} פוזיציות`,
        t.open !== t.count ? `${fmtInt(t.open)} פתוחות` : null,
        view.asOf ? `סגירה של ${fmtDM(view.asOf)}` : null,
        view.updatedAt ? `חושב ${timeAgo(view.updatedAt, clock.now())}` : null,
      ],
      { testid: "whatif-meta" }
    );
  };

  const stockOf = (sym) => universe?.bySymbol.get(sym) || null;
  const handlers = {
    onOpen: (r, opener) => {
      const st = stockOf(r.symbol);
      if (st) openStockSheet(st, { asOf: asOfLabel(st._trade), opener });
      else openPositionSheet(r, opener, { stock: null });
    },
    onMore: (r, opener) => openPositionSheet(r, opener, { stock: stockOf(r.symbol) }),
  };

  function positions() {
    const open = view.rows.filter((r) => !r.closed_at);
    const closed = view.rows.filter((r) => r.closed_at);
    const list = (rows, id, head, note) =>
      rows.length ? h("section", { class: "pf-sec", "data-testid": id, "aria-labelledby": `${id}-h` }, sectionHead(head, note, { id: `${id}-h` }), h("div", { class: "card rank rank--lines wi-card" }, rows.map((r) => positionRow(r, handlers)))) : null;
    return [list(open, "whatif-open", "פוזיציות פתוחות", "הקש לכרטיס המניה"), list(closed, "whatif-closed", "פוזיציות שנסגרו", null)].filter(Boolean);
  }

  function empty() {
    const unpaired = app.adapter?.kind === "github" && !app.adapter.isPaired;
    return unpaired
      ? emptyState({ testid: "whatif-unpaired", title: "חבר את הטלפון למחשב", text: "התיק הווירטואלי נשמר דרך החיבור למחשב, והתוכנה במחשב היא שעוקבת אחריו.", action: { href: "#/settings", label: "להגדרות" } })
      : emptyState({
          testid: "whatif-empty",
          title: "התיק הווירטואלי ריק",
          text: "פתח מניה מכל רשימה, ובכרטיס שלה לחץ ״הוסף לתיק וירטואלי״. בוחרים סכום רעיוני, 10,000 $ אם לא משנים, והמחשב עוקב: כמה הוא שווה, מול S&P 500, והאם נגע בסטופ או ביעד של התוכנית.",
          action: { href: "#/combined", label: "לדירוג המשולב" },
        });
  }

  function render() {
    if (!alive) return;
    const y = window.scrollY;
    clear(root);
    const has = !!(view && view.rows.length);
    const note = h("p", { class: "wi-practice", "data-testid": "whatif-practice" }, icon("alert", 16, 2), "תיק תרגול רעיוני: הסכומים לא אמיתיים, ואין כאן קנייה או מכירה. מעקב אחרי ההחלטות שלך, מול S&P 500.");
    const body = has ? [summaryCard(view), chartCard(view), ...positions()] : [empty()];
    if (wide) {
      root.append(masthead({ kicker: "WHAT IF", title: title(), meta: meta() }));
      if (app.bannerBox) root.append(app.bannerBox);
      root.append(h("div", { class: "cat-grid" }, h("div", { class: "cat-main wi-main" }, note, ...body), h("div", { class: "cat-side" }, about())));
    } else {
      root.append(bar(), masthead({ title: title(), meta: meta() }));
      if (app.bannerBox) root.append(app.bannerBox);
      root.append(h("div", { class: "pad-x pf-phone wi-phone" }, note, ...body, about()), h("div", { class: "pad-x report-row" }, disclaimer()));
    }
    if (y) window.scrollTo(0, y); // a re-render (the PC computed a position) keeps the place
    schedule();
  }

  function schedule() {
    clearTimeout(pollTimer);
    if (alive && view && view.totals.pending) pollTimer = setTimeout(() => refresh(true), POLL_MS);
  }

  // loadWhatIf emits "whatif", and the listener below draws
  const refresh = (force = false) => loadWhatIf({ force });

  clear(root);
  root.append(...[bar(), masthead({ title: title() }), skeleton(3, wide ? "page" : "rows")].filter(Boolean));
  loadUniverse().then((u) => (universe = u), () => {});
  const off = app.bus.on("whatif", (d) => {
    if (!alive || !d) return;
    view = whatIfView(d.shared, d.computed);
    render();
  });
  const offTick = app.bus.on("tick", () => alive && view && root.querySelector("[data-testid=whatif-meta]")?.replaceWith(meta()));
  await refresh(false);
  return () => {
    alive = false;
    clearTimeout(pollTimer);
    off();
    offTick();
  };
}
