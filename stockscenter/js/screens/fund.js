// "הקרן" (#/fund, 1.0.15, SPEC §6.19): one gold button runs the whole chain on the PC (today's scan, Houston, research,
// red team, plan and history test, house rules), then "דוח הקרן": up to 5 proposals with the bull and bear theses, the
// plan, a suggested size and the rules check, each waiting for the user's "קונה" / "מוותר" / "מחכה". Decision support
// only: nothing here buys anything, and nothing talks to a broker.
import { h, clear, isWide, icon, ltr } from "../dom.js";
import { app, requestFund, pcState, onLive } from "../state.js";
import { fmtInt, fmtPrice, fmtMoney, fmtPct, fmtNum, timeAgo, fmtDM, clock, versionAtLeast } from "../format.js";
import { skeleton, errorState } from "../components/states.js";
import { topBar, masthead, metaLine, sectionHead, kicker } from "../components/chrome.js";
import { totalBadge } from "../components/scoreRing.js";
import { tag } from "../components/flags.js";
import { openStockSheet, asOfLabel } from "../components/stockSheet.js";
import { disclaimer } from "../components/report.js";
import { infoButton } from "../components/infoButton.js";
import { priceRange } from "../components/portfolioCharts.js";
import { holdingPlan } from "../portfolioStats.js";
import { sectorHe } from "../risk.js";
import { BOTTOM_SIGNAL, BOTTOM_STAGE } from "../markets.js";
import {
  FUND_MIN_PC, FUND_STEP_HE, FUND_STEPS, activeFundRun, fundProgress, normalizeRules, RULE_FIELDS, CHECK_HE, STAGE_HE, AGENT_HE, AGENT_ORDER, CONF_HE, HORIZON_HE,
  CHOICE_HE, CHOICE_TONE, SOURCE_HE, BUY_KIND_HE, proposalSize, decisionsOf, decisionFor, withDecision, ideasOf, withIdea, withoutIdea, ideaResult, historyFacts,
  reportCounts, COST_NOTE, RUN_NOTE, FUND_ABOUT, IDEA_MAX_LEN,
} from "../fund.js";

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const nowIso = () => new Date(clock.now()).toISOString().replace(/\.\d{3}Z$/, "Z");
const sym = (s, cls = "fd-sym") => h("bdi", { dir: "ltr", class: cls }, String(s));
const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `i-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);

/** On the phone: the PC program is known and older than the fund (its version), else null. */
function pcTooOld() {
  const st = app.status;
  if (app.mode.desktop || !st || pcState(st).kind === "offline") return null;
  return versionAtLeast(st.app_version, FUND_MIN_PC) ? null : String(st.app_version || "ישנה");
}

/* ---------- the run: the gold button, the progress, the error ---------- */

function runCard({ run, error, oldPc, hasReport }) {
  const off = !!oldPc || (!app.mode.desktop && pcState(app.status).kind === "offline");
  const btn = h(
    "button",
    { class: "fd-run__btn", type: "button", "data-testid": "fund-run", disabled: run || off ? "" : null, "aria-describedby": "fd-run-note" },
    icon("fund", 20, 2.2),
    run ? "הקרן רצה במחשב" : "הפעל קרן"
  );
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    if (!(await requestFund())) btn.disabled = false;
  });
  return h(
    "section",
    { class: "card fd-run", "data-testid": "fund-run-card" },
    h("div", { class: "fd-run__head" }, kicker(hasReport ? "ריצה חדשה" : "הקרן"), infoButton("fund")),
    h("h2", { class: "fd-run__title" }, hasReport ? "רוצה דוח חדש?" : "מערכת שעוזרת להחליט"),
    hasReport ? null : h("p", { class: "fd-run__text" }, "כפתור אחד מריץ במחשב את כל השרשרת: סריקה, יוסטון בוחר מועמדים, מחקר, צוות אדום, תוכנית קנייה ובדיקת סיכון. בסוף מגיע דוח עם עד 5 הצעות, וההחלטה תמיד שלך."),
    error ? h("p", { class: "fd-run__error", role: "alert", "data-testid": "fund-error" }, icon("alert", 16, 2), error) : null,
    oldPc
      ? h("p", { class: "fd-run__old", role: "status", "data-testid": "fund-old-pc" }, icon("alert", 16, 2), h("span", {}, "הקרן עובדת מגרסה ", h("bdi", { dir: "ltr" }, FUND_MIN_PC), " של התוכנה במחשב, ובמחשב מותקנת ", h("bdi", { dir: "ltr" }, oldPc), ". ", h("a", { href: "#/settings" }, "עדכן אותה בהגדרות"), "."))
      : null,
    btn,
    h("p", { class: "fd-run__note", id: "fd-run-note" }, RUN_NOTE),
    h("p", { class: "fd-run__cost", "data-testid": "fund-cost" }, COST_NOTE)
  );
}

function progressCard(run) {
  const at = FUND_STEPS.indexOf(run.state);
  const p = fundProgress(run);
  const since = run.started_at ? `התחילה ${timeAgo(run.started_at, clock.now())}` : null;
  return h(
    "section",
    { class: "card fd-prog", role: "status", "aria-live": "polite", "data-testid": "fund-progress", "data-state": run.state },
    h("div", { class: "fd-run__head" }, kicker("הקרן רצה במחשב"), since ? h("span", { class: "fd-prog__since" }, since) : null),
    h("p", { class: "fd-prog__now" }, run.message_he || FUND_STEP_HE[run.state] || FUND_STEP_HE.queued, isNum(run.done) && isNum(run.total) && run.total ? h("span", { class: "fd-prog__count num" }, ` ${fmtInt(run.done)}/${fmtInt(run.total)}`) : null),
    h("div", { class: "fd-prog__bar", "aria-hidden": "true" }, h("span", { style: `--p:${p.toFixed(3)}` })),
    h(
      "ol",
      { class: "fd-steps" },
      FUND_STEPS.map((s, i) => h("li", { class: "fd-steps__i" + (at > i ? " is-done" : at === i ? " is-now" : ""), "data-step": s }, h("span", { class: "fd-steps__dot", "aria-hidden": "true" }, at > i ? icon("check", 12, 3) : null), FUND_STEP_HE[s]))
    ),
    h("p", { class: "fd-prog__note" }, RUN_NOTE)
  );
}

/* ---------- defense mode (a weak market) ---------- */

function defenseCard(report) {
  const b = report.bottom;
  const stage = b ? BOTTOM_STAGE[b.stage] || BOTTOM_STAGE[0] : null;
  return h(
    "section",
    { class: "card fd-defense", "data-testid": "fund-defense", role: "note" },
    h("div", { class: "fd-defense__head" }, h("span", { class: "fd-defense__icon", "aria-hidden": "true" }, icon("low_vol", 20, 2)), h("div", {}, kicker("מצב הגנה"), h("h2", { class: "fd-defense__title" }, report.regime?.label_he || "שוק חלש"))),
    h("p", { class: "fd-defense__text" }, `בשוק חלש הקרן זהירה יותר: עד ${fmtInt(report.max_proposals || 3)} הצעות, רף גבוה יותר ליוסטון, בלי כניסות בפריצה, וחצי מגודל הפוזיציה הרגיל.`),
    b
      ? h(
          "div",
          { class: "fd-bottom", "data-testid": "fund-bottom" },
          h("div", { class: "fd-bottom__row" }, h("span", { class: "fd-bottom__k" }, "זיהוי תחתית"), h("span", { class: `tag tag--${stage.tone}` }, stage.label)),
          (b.active || []).length ? h("ul", { class: "fd-bottom__list" }, b.active.map((id) => h("li", {}, (BOTTOM_SIGNAL[id] || { name: id }).name))) : null,
          h("a", { class: "more-link", href: "#/markets" }, "לכרטיס המלא בשווקים", icon("chevron", 16, 2.4))
        )
      : null
  );
}

/* ---------- a proposal ---------- */

function agentPill(key, env) {
  if (!env) return null;
  const s = env.score;
  const tone = !isNum(s) ? "muted" : s >= 70 ? "good" : s >= 45 ? "mid" : "bad";
  const title = [AGENT_HE[key], CONF_HE[env.confidence], env.time_horizon ? `אופק: ${HORIZON_HE[env.time_horizon]}` : null, ...(env.risk_flags || [])].filter(Boolean).join(" · ");
  return h("li", { class: `fd-agent is-${tone}`, title, "data-agent": key }, h("span", { class: "fd-agent__k" }, AGENT_HE[key]), h("span", { class: "fd-agent__v num" }, isNum(s) ? String(s) : "—"));
}

function planNums(plan) {
  const cell = (k, v, sub) => h("div", { class: "fd-num" }, h("span", { class: "fd-num__k" }, k), h("bdi", { dir: "ltr", class: "fd-num__v num" }, v), sub ? h("span", { class: "fd-num__sub" }, sub) : null);
  const rr = (x) => (isNum(x) ? x.toFixed(2) : "—");
  const kind = plan.buy?.kind;
  return h(
    "div",
    { class: "fd-nums" },
    cell(kind === "breakout" ? "קנייה מעל" : "מחיר מומלץ", fmtPrice(plan.entry)),
    cell("מקסימום", fmtPrice(plan.max_entry)),
    cell("סטופ", fmtPrice(plan.stop)),
    cell("יעד 1", fmtPrice(plan.tp1), `R:R ${rr(plan.rr1)}`),
    cell("יעד 2", fmtPrice(plan.tp2), `R:R ${rr(plan.rr2)}`)
  );
}

function historyLine(p) {
  const f = historyFacts(p.history);
  if (!f) return null;
  const parts = [h("b", {}, "מבחן עבר: ")];
  if (f.enough) {
    parts.push(`בעבר, בחירות של הסורק בציון ${f.bucket} הגיעו ליעד הראשון ב-`, ltr(fmtPct(f.winRate, { digits: 0 })), ` מהעסקאות שנסגרו (${fmtInt(f.closed)})`);
    if (isNum(f.median1m)) parts.push(", וחציון החודש שאחרי ", ltr(fmtPct(f.median1m / 100, { signed: true })));
    parts.push(".");
  } else parts.push(`עדיין מעט עסקאות שנסגרו בציון ${f.bucket}, אז למבחן העבר משקל קטן.`);
  if (f.regime && isNum(f.regime.median_1m)) parts.push(" במצב שוק כזה, חציון S&P 500 בחודש שאחרי ", ltr(fmtPct(f.regime.median_1m / 100, { signed: true })), ".");
  return h("p", { class: "fd-fact", "data-testid": "fund-history" }, ...parts);
}

function sizeLine(p, report) {
  const s = proposalSize(p, report, app.settings);
  if (!s) return h("p", { class: "fd-fact fd-fact--muted", "data-testid": "fund-size" }, h("b", {}, "גודל מוצע: "), "הגדר את גודל התיק בחוקי הבית או בהגדרות כדי לראות כמה מניות.");
  const half = s.mult && s.mult < 1 ? " (חצי גודל, מצב הגנה)" : "";
  const basis = s.basis === "app" ? " לפי גודל התיק בהגדרות" : "";
  return h(
    "p",
    { class: "fd-fact", "data-testid": "fund-size" },
    h("b", {}, "גודל מוצע: "),
    ltr(`${fmtInt(s.shares)}`),
    " מניות, בערך ",
    ltr(fmtMoney(s.value)),
    ". סיכון עד הסטופ ",
    ltr(fmtMoney(s.risk_usd)),
    ` (${fmtNum(s.risk_pct, 2).replace(/\.?0+$/, "")}% מהתיק)${half}${basis}.`
  );
}

function rulesChips(p) {
  const checks = (p.rules && p.rules.checks) || [];
  return h(
    "ul",
    { class: "fd-rules", "aria-label": "בדיקת חוקי הבית", "data-testid": "fund-rules-check" },
    checks.map((c) =>
      h(
        "li",
        { class: "fd-rule " + (c.ok === true ? "is-ok" : c.ok === false ? "is-bad" : "is-unknown"), title: c.text_he, "data-rule": c.id },
        h("span", { class: "fd-rule__i", "aria-hidden": "true" }, icon(c.ok === true ? "check" : c.ok === false ? "close" : "minus", 12, 3)),
        h("span", { class: "fd-rule__k" }, CHECK_HE[c.id] || c.id),
        h("span", { class: "sr-only" }, `: ${c.text_he}`)
      )
    )
  );
}

function decisionBox(p, report, state) {
  const box = h("div", { class: "fd-decide", "data-testid": `fund-decide-${p.symbol}` });
  const draw = (editing = false) => {
    const d = decisionFor(state.decisions, report.run_id, p.symbol);
    if (d && !editing) {
      box.replaceChildren(
        h(
          "div",
          { class: "fd-decided", "data-testid": "fund-decided", "data-choice": d.choice },
          h("span", { class: "fd-decided__k" }, "ההחלטה שלך"),
          tag({ tone: CHOICE_TONE[d.choice], text: CHOICE_HE[d.choice] }),
          d.reason ? h("span", { class: "fd-decided__why" }, d.reason) : null,
          h("span", { class: "fd-decided__at" }, timeAgo(d.at, clock.now())),
          h("button", { class: "btn btn--ghost btn--sm fd-decided__edit", type: "button", onClick: () => draw(true) }, "שנה")
        )
      );
      return;
    }
    const reason = h("input", { class: "input fd-decide__why", type: "text", maxlength: "300", placeholder: "סיבה (לא חובה)", "aria-label": `סיבה להחלטה על ${p.symbol}`, value: d?.reason || "" });
    const choose = async (choice, btn) => {
      btn.disabled = true;
      const ok = await state.decide(p, choice, reason.value);
      btn.disabled = false;
      if (ok) draw(false);
    };
    const btn = (choice) => {
      const b = h("button", { class: `btn btn--sm fd-choice fd-choice--${choice}`, type: "button", "data-testid": `fund-choice-${choice}`, "aria-pressed": d?.choice === choice ? "true" : "false" }, CHOICE_HE[choice]);
      b.addEventListener("click", () => choose(choice, b));
      return b;
    };
    box.replaceChildren(h("span", { class: "fd-decide__k" }, "ההחלטה שלך"), h("div", { class: "fd-decide__row" }, btn("buy"), btn("wait"), btn("pass")), reason);
  };
  draw();
  onLive(box, "fundDecisions", () => draw());
  return box;
}

function proposalCard(p, i, report, state) {
  const st = p.stock || {};
  const bs = p.plan && p.plan.buy ? BUY_KIND_HE[p.plan.buy.kind] : null;
  const envs = p.envelopes || {};
  const name = p.name && p.name !== p.symbol ? p.name : null;
  const open = () => openStockSheet({ ...st, symbol: p.symbol }, { asOf: asOfLabel(p.trade_date) });
  const bullEnv = envs.research || {};
  const bearEnv = envs.red_team || {};
  const range = priceRange(holdingPlan(st));
  return h(
    "article",
    { class: "card fd-prop", "data-testid": `fund-proposal-${p.symbol}`, "data-symbol": p.symbol },
    h(
      "header",
      { class: "fd-prop__head" },
      h("span", { class: "fd-prop__rank num", "aria-label": `הצעה ${i + 1}` }, String(i + 1)),
      h("button", { class: "fd-prop__id", type: "button", onClick: open, "aria-label": `${p.symbol}${name ? ", " + name : ""}: פתח את כרטיס המניה` }, sym(p.symbol, "fd-prop__sym"), name ? h("span", { class: "fd-prop__name" }, name) : null),
      h("div", { class: "fd-prop__score", title: "ציון הקרן: ממוצע משוקלל של המחקר, הצוות האדום, התוכנית ומבחן העבר" }, h("span", { class: "fd-prop__score-k" }, "ציון הקרן"), h("span", { class: "fd-prop__score-v num" }, String(p.rank_score ?? "—"))),
      totalBadge(p.total, { size: "sm", testid: "fund-total" })
    ),
    h(
      "div",
      { class: "fd-prop__chips" },
      bs ? tag({ tone: bs.tone, text: bs.label }) : null,
      ...(p.sources || []).filter((s) => s !== "scan").map((s) => tag({ tone: "brand", text: SOURCE_HE[s] })),
      p.sector ? tag({ tone: "plain", text: sectorHe(p.sector) }) : null,
      p.earnings_date ? tag({ tone: "muted", text: `דוחות ${fmtDM(p.earnings_date)}` }) : null
    ),
    h(
      "div",
      { class: "fd-debate" },
      h(
        "section",
        { class: "fd-side fd-side--bull", "data-testid": "fund-bull" },
        h("h3", { class: "fd-side__h" }, h("span", { class: "fd-side__mark", "aria-hidden": "true" }), "תזת שור", h("span", { class: "fd-side__by" }, `מחקר · Haiku · ${bullEnv.score ?? "—"}`)),
        h("p", { class: "fd-side__text" }, p.bull?.thesis_he || "—"),
        (p.bull?.points_he || []).length ? h("ul", { class: "fd-side__list" }, p.bull.points_he.map((t) => h("li", {}, t))) : null
      ),
      h(
        "section",
        { class: "fd-side fd-side--bear", "data-testid": "fund-bear" },
        h("h3", { class: "fd-side__h" }, h("span", { class: "fd-side__mark", "aria-hidden": "true" }), "תזת דוב", h("span", { class: "fd-side__by" }, `צוות אדום · Sonnet · ${bearEnv.score ?? "—"}`)),
        h("p", { class: "fd-side__text" }, p.bear?.bear_thesis_he || "—"),
        (p.bear?.risks_he || []).length ? h("ul", { class: "fd-side__list" }, p.bear.risks_he.map((t) => h("li", {}, t))) : null,
        p.bear?.invalidation_he ? h("p", { class: "fd-side__inval" }, h("b", {}, "מה יוכיח טעות: "), p.bear.invalidation_he) : null
      )
    ),
    p.bear?.reason_he ? h("p", { class: "fd-verdict", "data-testid": "fund-verdict" }, icon("check", 15, 2.6), h("span", {}, h("b", {}, "עברה את הצוות האדום: "), p.bear.reason_he)) : null,
    h("div", { class: "fd-plan" }, h("h3", { class: "fd-sub" }, "תוכנית קנייה"), range, p.plan ? planNums(p.plan) : null),
    historyLine(p),
    sizeLine(p, report),
    h("div", { class: "fd-check" }, h("h3", { class: "fd-sub" }, "חוקי הבית", infoButton("fund-rules")), rulesChips(p)),
    h("div", { class: "fd-check" }, h("h3", { class: "fd-sub" }, "הסוכנים"), h("ul", { class: "fd-agents", "data-testid": "fund-agents" }, AGENT_ORDER.map((k) => agentPill(k, envs[k])))),
    (p.contradictions_he || []).length
      ? h("ul", { class: "fd-contra", "data-testid": "fund-contradictions", "aria-label": "סתירות" }, p.contradictions_he.map((t) => h("li", {}, icon("alert", 14, 2), h("span", {}, t))))
      : null,
    decisionBox(p, report, state)
  );
}

/* ---------- dropped, ideas, rules, decisions ---------- */

function droppedSection(report) {
  const rows = report.dropped || [];
  if (!rows.length) return null;
  return h(
    "section",
    { class: "fd-sec", "aria-labelledby": "fd-drop-h", "data-testid": "fund-dropped" },
    sectionHead("ירדו בדרך", `${fmtInt(rows.length)} מניות`, { id: "fd-drop-h" }),
    h(
      "ul",
      { class: "card fd-drops" },
      rows.map((d) =>
        h(
          "li",
          { class: "fd-drop", "data-stage": d.stage, "data-testid": `fund-dropped-${d.symbol}` },
          h("div", { class: "fd-drop__top" }, sym(d.symbol), d.name && d.name !== d.symbol ? h("span", { class: "fd-drop__name" }, d.name) : null, h("span", { class: `tag tag--${d.stage === "red_team" ? "danger" : d.stage === "rules" ? "warn" : "muted"}` }, STAGE_HE[d.stage] || d.stage)),
          h("p", { class: "fd-drop__why" }, d.reason_he)
        )
      )
    )
  );
}

function ideaBox(state) {
  const sec = h("section", { class: "card fd-ideas", "data-testid": "fund-ideas", "aria-labelledby": "fd-ideas-h" });
  const draw = () => {
    const ideas = ideasOf(state.ideas).slice().reverse();
    const text = h("textarea", { class: "input fd-ideas__text", rows: "2", maxlength: String(IDEA_MAX_LEN), placeholder: "רעיון במשפט אחד, למשל: שבבי זיכרון ירוויחו מהביקוש של מרכזי הנתונים", "aria-label": "רעיון חדש", "data-testid": "fund-idea-text" });
    const symIn = h("input", { class: "input fd-ideas__sym", type: "text", dir: "ltr", maxlength: "10", placeholder: "MU", "aria-label": "סימול (לא חובה)", "data-testid": "fund-idea-symbol", autocapitalize: "characters" });
    const add = h("button", { class: "btn btn--primary btn--sm", type: "button", "data-testid": "fund-idea-add" }, icon("plus", 16, 2.4), "הוסף רעיון");
    add.addEventListener("click", async () => {
      if (!text.value.trim()) return text.focus();
      add.disabled = true;
      const ok = await state.addIdea(text.value, symIn.value);
      add.disabled = false;
      if (ok) draw();
    });
    const row = (i) => {
      const res = ideaResult(state.report, i.id);
      const del = i.status === "open" ? h("button", { class: "iconbtn iconbtn--sm fd-idea__del", type: "button", "aria-label": "מחק את הרעיון", "data-testid": "fund-idea-del", onClick: async () => (await state.removeIdea(i.id)) && draw() }, icon("close", 16, 2.2)) : null;
      return h(
        "li",
        { class: "fd-idea" + (i.status === "done" ? " is-done" : ""), "data-testid": "fund-idea" },
        h("div", { class: "fd-idea__top" }, h("p", { class: "fd-idea__text" }, i.text), del),
        h(
          "div",
          { class: "fd-idea__meta" },
          i.status === "done" ? tag({ tone: "good", text: i.done_at ? `טופל ${fmtDM(String(i.done_at).slice(0, 10))}` : "טופל" }) : tag({ tone: "muted", text: "ממתין לריצה הבאה" }),
          ...[...new Set([i.symbol, ...((res && res.symbols) || [])].filter(Boolean))].map((s) => sym(s, "fd-idea__sym"))
        ),
        res && res.thesis_he ? h("p", { class: "fd-idea__thesis" }, res.thesis_he) : null,
        res && (res.checks_he || []).length ? h("ul", { class: "fd-idea__checks", "aria-label": "מה לבדוק" }, res.checks_he.map((t) => h("li", {}, t))) : null
      );
    };
    sec.replaceChildren(
      h("div", { class: "fd-run__head" }, kicker("תיבת יוסטון"), null),
      h("h2", { class: "fd-card__title", id: "fd-ideas-h" }, "יש לך רעיון?"),
      h("p", { class: "fd-card__text" }, "כתוב רעיון במשפט אחד. בריצה הבאה הקרן תהפוך אותו לתזה קצרה ולרשימת בדיקות, והמניות שהוא מזכיר יצטרפו למועמדים."),
      text,
      h("div", { class: "fd-ideas__row" }, h("label", { class: "fd-ideas__label" }, "סימול (לא חובה)", symIn), add),
      ideas.length ? h("ul", { class: "fd-idealist" }, ideas.slice(0, 12).map(row)) : h("p", { class: "fd-empty" }, "עוד אין רעיונות בתיבה.")
    );
  };
  draw();
  onLive(sec, "fundIdeas", draw);
  return sec;
}

function rulesCard(state) {
  const sec = h("section", { class: "card fd-rulesed", "data-testid": "fund-rules", "aria-labelledby": "fd-rules-h" });
  const draw = () => {
    const r = normalizeRules(state.rules);
    const inputs = {};
    const fields = RULE_FIELDS.map((f) => {
      const id = `fd-r-${f.key}`;
      const input = h("input", { class: "input fd-rulesed__in", id, type: "number", inputmode: "decimal", step: f.step, dir: "ltr", value: r[f.key] == null ? "" : String(r[f.key]), placeholder: f.key === "portfolio_usd" && app.settings.portfolio ? String(app.settings.portfolio) : null, "data-testid": `fund-rule-${f.key}` });
      inputs[f.key] = input;
      return h("div", { class: "fd-rulesed__f" }, h("label", { class: "field__label", for: id }, f.label, f.unit ? h("span", { class: "fd-rulesed__unit" }, ` (${f.unit})`) : null), input, h("p", { class: "field__help" }, f.help));
    });
    const auto = h("button", { class: "switch", type: "button", role: "switch", "aria-checked": r.auto_daily ? "true" : "false", "aria-labelledby": "fd-auto-l", "data-testid": "fund-rule-auto" }, h("span", { class: "switch__knob" }));
    auto.addEventListener("click", () => auto.setAttribute("aria-checked", auto.getAttribute("aria-checked") === "true" ? "false" : "true"));
    const save = h("button", { class: "btn btn--primary btn--sm", type: "button", "data-testid": "fund-rules-save" }, "שמור חוקים");
    save.addEventListener("click", async () => {
      const doc = { auto_daily: auto.getAttribute("aria-checked") === "true" };
      for (const f of RULE_FIELDS) doc[f.key] = inputs[f.key].value === "" ? null : inputs[f.key].value;
      save.disabled = true;
      await state.saveRules(normalizeRules(doc));
      save.disabled = false;
    });
    sec.replaceChildren(
      h("div", { class: "fd-run__head" }, kicker("חוקי הבית"), infoButton("fund-rules")),
      h("h2", { class: "fd-card__title", id: "fd-rules-h" }, "החוקים שכל הצעה עוברת"),
      h("p", { class: "fd-card__text" }, "החוקים נבדקים בקוד במחשב, ואף סוכן AI לא יכול לעקוף אותם. מניה שנכשלת בחוק יורדת מהדוח, עם החוק שבגללו."),
      h("div", { class: "fd-rulesed__grid" }, fields),
      h("div", { class: "switchrow fd-rulesed__auto" }, h("span", { id: "fd-auto-l" }, "הפעלה אוטומטית פעם ביום, אחרי הסריקה"), auto),
      h("div", { class: "block__actions" }, save)
    );
  };
  draw();
  onLive(sec, "fundRules", draw);
  return sec;
}

function decisionsCard(state) {
  const sec = h("section", { class: "card fd-hist", "data-testid": "fund-decisions", "aria-labelledby": "fd-hist-h" });
  const draw = () => {
    const rows = decisionsOf(state.decisions).slice().reverse().slice(0, 20);
    sec.replaceChildren(
      kicker("ההחלטות שלך"),
      h("h2", { class: "fd-card__title", id: "fd-hist-h" }, "היסטוריית החלטות"),
      rows.length
        ? h(
            "ul",
            { class: "fd-histlist" },
            rows.map((d) => h("li", { class: "fd-histrow" }, h("span", { class: "fd-histrow__at" }, fmtDM(String(d.at || "").slice(0, 10))), sym(d.symbol), tag({ tone: CHOICE_TONE[d.choice], text: CHOICE_HE[d.choice] }), d.reason ? h("span", { class: "fd-histrow__why" }, d.reason) : null))
          )
        : h("p", { class: "fd-empty" }, "עוד לא נשמרו החלטות. כל החלטה נשמרת ב״מוח״ של הקרן במחשב, והסוכנים קוראים אותה בפעם הבאה שהמניה עולה.")
    );
  };
  draw();
  onLive(sec, "fundDecisions", draw);
  return sec;
}

function about() {
  return h(
    "article",
    { class: "card report report--compact", "data-testid": "fund-about" },
    kicker("איך זה עובד"),
    h("h2", { class: "report__head" }, "הקרן: יוסטון, מחקר וצוות אדום"),
    ...FUND_ABOUT.map((t) => h("p", { class: "report__body" }, t)),
    h("p", { class: "report__foot" }, "מערכת תומכת החלטה, לא ייעוץ השקעות")
  );
}

/* ---------- the screen ---------- */

export async function mount(root) {
  let alive = true;
  const wide = isWide();
  const state = { report: null, ideas: null, rules: null, decisions: null };
  let lastError = null;
  const bar = () => (wide ? null : topBar({ kicker: "CO-TRADE · FUND", back: "#/home", backLabel: "חזרה לבית" }));
  const slot = h("div", { class: "fd-slot" });

  const ad = () => app.adapter;
  async function put(name, doc, event) {
    const prev = state[event];
    state[event] = doc;
    app.bus.emit(`fund${event[0].toUpperCase()}${event.slice(1)}`);
    try {
      const stored = await ad().putShared(name, doc);
      state[event] = stored || doc;
      return true;
    } catch (e) {
      state[event] = prev;
      app.bus.emit(`fund${event[0].toUpperCase()}${event.slice(1)}`);
      app.toast(e?.message_he || "השמירה נכשלה");
      return false;
    }
  }
  state.decide = async (p, choice, reason) => {
    const plan = p.plan ? { entry: p.plan.entry, stop: p.plan.stop, tp1: p.plan.tp1, tp2: p.plan.tp2 } : null;
    const ok = await put("fund_decisions", withDecision(state.decisions, { run_id: state.report.run_id, symbol: p.symbol, choice, reason, plan }, nowIso()), "decisions");
    if (ok) app.toast(`נשמר: ${CHOICE_HE[choice]} ${p.symbol}`);
    return ok;
  };
  state.addIdea = async (text, symbol) => {
    const ok = await put("fund_ideas", withIdea(state.ideas, text, { symbol, id: uid(), nowIso: nowIso() }), "ideas");
    if (ok) app.toast("הרעיון נשמר. הוא ייכנס לריצה הבאה");
    return ok;
  };
  state.removeIdea = (id) => put("fund_ideas", withoutIdea(state.ideas, id), "ideas");
  state.saveRules = async (rules) => {
    const ok = await put("fund_rules", rules, "rules");
    if (ok) app.toast("חוקי הבית נשמרו");
    return ok;
  };

  function drawSlot() {
    const run = activeFundRun(app.status, app.pendingFund, clock.now());
    slot.replaceChildren(run ? progressCard(run) : runCard({ run: null, error: lastError, oldPc: pcTooOld(), hasReport: !!state.report }));
  }

  function meta() {
    const r = state.report;
    if (!r || !r.at) return metaLine(["עוד לא הופעלה"], { testid: "fund-meta" });
    const c = reportCounts(r);
    return metaLine([`הדוח ${timeAgo(r.at, clock.now())}`, c.proposals === 1 ? "הצעה אחת" : `${fmtInt(c.proposals)} הצעות`, r.regime?.label_he].filter(Boolean), { testid: "fund-meta" });
  }

  function reportBlocks() {
    const r = state.report;
    if (!r) return [];
    const props = r.proposals || [];
    const head = sectionHead("דוח הקרן", props.length ? `${fmtInt(props.length)} הצעות · ${fmtInt((r.houston?.candidates || []).length)} מועמדים` : null, { id: "fd-report-h" });
    const freshness = r.data_freshness && r.data_freshness.level !== "fresh" ? h("p", { class: "fd-stale", role: "note", "data-testid": "fund-stale" }, icon("alert", 15, 2), `הדוח מבוסס על הסריקה מ-${fmtDM(r.scan_date)}. הסריקה של היום לא הושלמה.`) : null;
    const list = props.length
      ? h("div", { class: "fd-props", "data-testid": "fund-proposals" }, props.map((p, i) => proposalCard(p, i, r, state)))
      : h("div", { class: "card fd-none", "data-testid": "fund-none" }, h("p", { class: "fd-none__t" }, "היום אין הצעות"), h("p", { class: "fd-card__text" }, r.note_he || "אף מועמד לא עבר את הצוות האדום ואת חוקי הבית. גם זו תשובה: לא חייבים לקנות כל יום."));
    return [r.defense ? defenseCard(r) : null, h("section", { class: "fd-sec", "aria-labelledby": "fd-report-h" }, head, freshness, list), droppedSection(r)].filter(Boolean);
  }

  function render() {
    clear(root);
    drawSlot();
    const has = !!state.report;
    if (wide) {
      root.append(masthead({ kicker: "FUND", title: "הקרן", meta: meta() }));
      if (app.bannerBox) root.append(app.bannerBox);
      root.append(
        h(
          "div",
          { class: "cat-grid fd-grid" },
          h("div", { class: "cat-main fd-main" }, ...(has ? reportBlocks() : [slot, about()])),
          h("div", { class: "cat-side fd-sidecol" }, has ? slot : null, ideaBox(state), rulesCard(state), decisionsCard(state), has ? about() : null)
        ),
        h("div", { class: "report-row" }, disclaimer())
      );
      return;
    }
    root.append(bar(), masthead({ title: "הקרן", meta: meta() }));
    if (app.bannerBox) root.append(app.bannerBox);
    const blocks = reportBlocks();
    const defense = blocks.length && state.report?.defense ? blocks.shift() : null;
    root.append(h("div", { class: "pad-x fd-phone" }, defense, slot, ...blocks, ideaBox(state), rulesCard(state), decisionsCard(state), has ? null : about()), h("div", { class: "pad-x report-row" }, disclaimer()));
  }

  async function load() {
    clear(root);
    root.append(...[bar(), skeleton(3, wide ? "page" : "rows")].filter(Boolean));
    const shared = (n) => (typeof ad()?.getShared === "function" && !(ad().kind === "github" && !ad().isPaired) ? ad().getShared(n).catch(() => null) : Promise.resolve(null));
    try {
      const [rep, ideas, rules, decisions] = await Promise.all([typeof ad()?.getFund === "function" ? ad().getFund() : null, shared("fund_ideas"), shared("fund_rules"), shared("fund_decisions")]);
      Object.assign(state, { report: rep && Array.isArray(rep.proposals) ? rep : null, ideas, rules, decisions });
    } catch (e) {
      if (!alive) return;
      clear(root);
      root.append(...[bar(), masthead({ title: "הקרן" })].filter(Boolean), h("div", { class: "pad-x" }, errorState(e, load)));
      return;
    }
    if (!alive) return;
    const f0 = app.status?.fund;
    if (lastError == null && f0 && f0.state === "error" && (!state.report || String(f0.at) > String(state.report.at))) lastError = f0.message_he || "הרצת הקרן נכשלה";
    render();
  }

  let lastState = app.status?.fund?.state || null;
  const off = app.bus.on("fund", (st) => {
    if (!alive) return;
    const s = st ? st.state : null;
    if (s === "error") lastError = st.message_he || "הרצת הקרן נכשלה";
    else if (s && s !== "done") lastError = null;
    if (s === "done" && lastState !== "done") {
      lastError = null;
      lastState = s;
      load();
      return;
    }
    lastState = s;
    drawSlot();
  });
  const offTick = app.bus.on("tick", () => {
    if (!alive) return;
    root.querySelector("[data-testid=fund-meta]")?.replaceWith(meta());
    if (activeFundRun(app.status, app.pendingFund, clock.now())) drawSlot();
  });
  const offStatus = app.bus.on("status", () => alive && !activeFundRun(app.status, app.pendingFund, clock.now()) && drawSlot());
  await load();
  return () => {
    alive = false;
    off();
    offTick();
    offStatus();
  };
}
