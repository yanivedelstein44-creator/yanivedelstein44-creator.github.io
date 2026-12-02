// 1.0.15 "איך הסורק הצליח" (#/track, SPEC §6.15): how the lists did. For every stored scan day the top 20 of each list
// (and of the combined ranking) were followed: the return a week, a month and three months later against the S&P 500,
// and the buy plan as an order (did the price reach the zone, which came first: target 1 or the stop). By list and by
// score bucket. The PC computes it (latest/track_record.json); this only presents it. Past results promise nothing.
import { h, clear, isWide, ltr } from "../dom.js";
import { app, catName, loadTrackRecord } from "../state.js";
import { fmtDMY, fmtInt, fmtNum, timeAgo, clock } from "../format.js";
import { skeleton, emptyState } from "../components/states.js";
import { topBar, masthead, metaLine, sectionHead } from "../components/chrome.js";

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const HORIZONS = [
  ["1w", "שבוע"],
  ["1m", "חודש"],
  ["3m", "3 חודשים"],
];
const H_KEY = "sc.trackHorizon";
const pctNum = (v) => (isNum(v) ? (v > 0 ? "+" : v < 0 ? "−" : "") + fmtNum(Math.abs(v), 1) + "%" : "—");
const pct = (v, cls = "") => ltr(pctNum(v), (cls + " " + (isNum(v) ? (v > 0 ? "is-up" : v < 0 ? "is-down" : "") : "")).trim());
const share = (v) => (isNum(v) ? Math.round(v * 100) + "%" : "—");
const groupName = (id) => (id === "combined" ? "הרשימה המשולבת" : catName(id));

function readHorizon() {
  try {
    const v = localStorage.getItem(H_KEY);
    return HORIZONS.some(([k]) => k === v) ? v : "1m";
  } catch {
    return "1m";
  }
}

function metric(label, value, testid) {
  return h("span", { class: "tr-m", "data-testid": testid }, h("span", { class: "tr-m__k" }, label), h("span", { class: "tr-m__v" }, value));
}

/** One row: a list or a score bucket, at the chosen horizon. */
function row(name, g, hz, testid) {
  const r = g.ret?.[hz] || {};
  const p = g.plan || {};
  const decided = (p.target || 0) + (p.stop || 0);
  const hasRet = isNum(r.n) && r.n > 0;
  return h(
    "li",
    { class: "tr-row", "data-testid": testid },
    h("div", { class: "tr-row__head" }, h("span", { class: "tr-row__name" }, name), h("span", { class: "tr-row__n" }, `${fmtInt(g.picks)} מניות`)),
    hasRet
      ? h(
          "div",
          { class: "tr-row__metrics" },
          metric("חציון", pct(r.median, "tr-big"), `${testid}-median`),
          metric("חיובי", ltr(share(r.pos)), `${testid}-pos`),
          metric("מול S&P 500", pct(r.excess), `${testid}-excess`)
        )
      : h("p", { class: "tr-row__wait" }, "עוד אין מספיק ימים לטווח הזה"),
    h(
      "p",
      { class: "tr-row__plan", "data-testid": `${testid}-plan` },
      decided
        ? ["תוכנית הקנייה: יעד 1 לפני הסטופ ב-", ltr(share(p.win_rate)), ` מהעסקאות שנסגרו (${fmtInt(decided)})`, isNum(p.avg_r) ? [", ממוצע ", ltr((p.avg_r > 0 ? "+" : p.avg_r < 0 ? "−" : "") + fmtNum(Math.abs(p.avg_r), 2) + "R")] : null, isNum(p.fill_rate) ? `. הגיעו לאזור הקנייה: ${share(p.fill_rate)}` : null, "."]
        : p.open || p.pending
          ? `תוכנית הקנייה: ${fmtInt((p.open || 0) + (p.pending || 0))} עדיין פתוחות, עוד אין תוצאה.`
          : "תוכנית הקנייה: עוד אין עסקאות שנסגרו."
    )
  );
}

function card(title, note, items, testid) {
  return h("section", { class: "mk-group tr-sec", "data-testid": testid }, sectionHead(title, note, { info: testid }), h("ul", { class: "card tr-list" }, items));
}

export async function mount(root) {
  let alive = true;
  const wide = isWide();
  let hz = readHorizon();
  const head = (meta) => [wide ? null : topBar({ kicker: "CO-TRADE · TRACK RECORD", back: "#/history", backLabel: "חזרה להיסטוריה" }), masthead({ kicker: wide ? "TRACK RECORD" : null, title: "איך הסורק הצליח", meta, info: "track" })].filter(Boolean);

  function draw(doc) {
    if (!alive) return;
    clear(root);
    if (!doc || !Array.isArray(doc.groups) || !doc.groups.length) {
      root.append(...head(null), h("div", { class: "pad-x" }, emptyState({ testid: "track-empty", title: "עוד אין מספיק נתונים", text: "התוצאות יופיעו אחרי כמה ימי סריקה: לכל יום, מה קרה ל-20 המניות הראשונות בכל רשימה אחרי שבוע, חודש ו-3 חודשים.", action: { href: "#/history", label: "חזרה להיסטוריה" } })));
      return;
    }
    const meta = metaLine([`${fmtInt(doc.days)} ימי סריקה`, `${fmtDMY(doc.first_day)} עד ${fmtDMY(doc.last_day)}`, doc.updated_at ? `עודכן ${timeAgo(doc.updated_at, clock.now())}` : null], { testid: "track-meta" });
    root.append(...head(meta));
    if (app.bannerBox) root.append(app.bannerBox);
    const chips = h("div", { class: "sortbar tr-hz", role: "group", "aria-label": "הטווח" });
    const body = h("div", { class: "tr-body" });
    for (const [k, t] of HORIZONS) {
      const b = h("button", { class: "chip", type: "button", "aria-pressed": String(k === hz), "data-testid": `track-hz-${k}`, "data-hz": k }, t);
      b.addEventListener("click", () => {
        hz = k;
        try {
          localStorage.setItem(H_KEY, k);
        } catch {
          /* private mode */
        }
        chips.querySelectorAll("[data-hz]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.hz === hz)));
        fill();
      });
      chips.append(b);
    }
    const fill = () =>
      body.replaceChildren(
        card("לפי רשימה", `${doc.top_per_list} המניות הראשונות בכל יום`, doc.groups.map((g) => row(groupName(g.id), g, hz, `track-list-${g.id}`)), "track-lists"),
        card("לפי ציון", "כל מניה פעם אחת ביום", (doc.buckets || []).filter((b) => b.picks).map((b) => row(`ציון ${b.id === "<60" ? "מתחת ל-60" : b.id}`, b, hz, `track-bucket-${b.id.replace(/[^0-9a-z]/gi, "")}`)), "track-buckets"),
        h(
          "div",
          { class: "pad-x" },
          h(
            "p",
            { class: "mk-source tr-note", "data-testid": "track-note" },
            "חציון: התוצאה האמצעית. מול S&P 500: כמה יותר או פחות מהמדד באותם ימים. תוכנית הקנייה: כאילו נקנתה במחיר המומלץ, עם הסטופ ויעד 1 של אותו יום; יום שבו נגעו בשניהם נספר כסטופ. R: רווח או הפסד ביחידות של הסיכון. ההיסטוריה נשמרת 60 יום, והתוצאות במחשב נשמרות עד שנה. עבר לא מבטיח עתיד, לא ייעוץ השקעות."
          )
        )
      );
    fill();
    root.append(h("div", { class: "pad-x" }, chips), body);
  }

  clear(root);
  root.append(...head(null), skeleton(5, wide ? "page" : "rows"));
  const doc = await loadTrackRecord();
  if (!alive) return () => {};
  draw(doc);
  const off = app.bus.on("trackRecord", (d) => alive && draw(d));
  return () => {
    alive = false;
    off();
  };
}
