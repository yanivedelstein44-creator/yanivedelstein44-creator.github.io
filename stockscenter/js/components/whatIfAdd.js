// 1.0.15 "מה אם": the stock sheet's "הוסף לתיק וירטואלי" card. A notional amount (default 10,000 $, editable) at the
// scan's price and day; the plan of that moment is kept with it. The PC follows it (latest/whatif.json).
import { h, icon, ltr } from "../dom.js";
import { app, onLive } from "../state.js";
import { fmtPrice, fmtMoney, fmtDM, fmtInt, clock, nyToday } from "../format.js";
import { loadUniverse } from "../universe.js";
import { DEFAULT_AMOUNT, parseAmount, openOf } from "../whatif.js";
import { loadWhatIfShared, addToWhatIf } from "../whatifStore.js";

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const fmtAmount = (n) => Math.round(n).toLocaleString("en-US");

/** @param stock <Stock>  @param sheet () => the open sheet handle (for navigating away) */
export function whatIfAdd(stock, sheet) {
  if (!stock || !stock.symbol || !isNum(stock.price) || !(stock.price > 0)) return null;
  const ad = app.adapter;
  if (!ad || typeof ad.putShared !== "function" || (ad.kind === "github" && !ad.isPaired)) return null;
  let src = stock; // the freshest scan copy of the stock (its price and day); else the sheet's own price, dated today
  const priceLine = h("p", { class: "wiadd__note", "data-testid": "whatif-add-price" });
  const paintPrice = () => {
    const day = src._trade || nyToday(clock.now());
    const ila = src.currency === "ILA" || stock.currency === "ILA";
    priceLine.replaceChildren(...["במחיר הסריקה ", ltr(fmtPrice(src.price, src.currency || stock.currency)), ` מ-${fmtDM(day)}`, ila ? ", מחושב בדולרים לפי השער" : "", ". בלי כסף אמיתי."]);
  };
  paintPrice();
  loadUniverse().then(
    (u) => {
      const hit = u.bySymbol.get(stock.symbol);
      if (hit && isNum(hit.price) && hit.price > 0) {
        src = { ...stock, ...hit, currency: stock.currency || hit.currency };
        paintPrice();
      }
    },
    () => {}
  );

  const id = `wi-amount-${String(stock.symbol).replace(/[^A-Za-z0-9]/g, "")}`;
  const input = h("input", { class: "input wiadd__input", id, type: "text", inputmode: "decimal", autocomplete: "off", value: fmtAmount(DEFAULT_AMOUNT), "aria-describedby": `${id}-help`, "data-testid": "whatif-amount" });
  input.addEventListener("blur", () => {
    const n = parseAmount(input.value);
    if (n) input.value = fmtAmount(n);
  });
  const err = h("p", { class: "field__error", role: "alert", hidden: true, "data-testid": "whatif-amount-error" });
  const btn = h("button", { class: "btn btn--secondary btn--sm btn--pill wiadd__btn", type: "button", "data-testid": "whatif-add" }, icon("plus", 18, 2.4), "הוסף לתיק וירטואלי");
  const have = h("p", { class: "wiadd__have", "data-testid": "whatif-have", hidden: true });
  const link = h("a", { class: "wiadd__link", href: "#/whatif", "data-testid": "whatif-open" }, "לתיק הווירטואלי", icon("chevron", 16, 2.2));
  link.addEventListener("click", (e) => {
    e.preventDefault();
    sheet()?.nav("#/whatif");
  });

  const paintHave = (doc) => {
    const open = openOf(doc, stock.symbol);
    have.hidden = !open.length;
    if (open.length) {
      const first = open.slice().sort((a, b) => String(a.start_date).localeCompare(String(b.start_date)))[0];
      have.replaceChildren(icon("check", 16, 2.6), open.length === 1 ? `בתיק מ-${fmtDM(first.start_date)} · ` : `${fmtInt(open.length)} פוזיציות בתיק · `, ltr(fmtMoney(open.reduce((t, p) => t + (p.amount_usd || 0), 0))));
    }
    btn.lastChild.textContent = open.length ? "הוסף עוד" : "הוסף לתיק וירטואלי";
  };
  loadWhatIfShared().then(paintHave, () => {});

  btn.addEventListener("click", async () => {
    const amount = parseAmount(input.value);
    err.hidden = !!amount;
    if (!amount) {
      err.textContent = "כתוב סכום בדולרים, למשל 10,000";
      input.focus();
      return;
    }
    btn.disabled = true;
    try {
      const doc = await addToWhatIf(src, amount, src._trade || null);
      paintHave(doc);
      app.toast(`${stock.symbol} נוספה לתיק הווירטואלי ב-${fmtMoney(amount)}`, { ms: 2600 });
    } catch (e) {
      app.toast(e?.message_he || "השמירה נכשלה");
    } finally {
      btn.disabled = false;
    }
  });

  const el = h(
    "section",
    { class: "wiadd", "data-testid": "whatif-add-card", "aria-labelledby": `${id}-k` },
    h("div", { class: "wiadd__head" }, h("span", { class: "kicker", id: `${id}-k` }, "תיק וירטואלי"), h("span", { class: "tag tag--muted wiadd__tag" }, "תרגול, בלי כסף אמיתי"), link),
    have,
    h(
      "div",
      { class: "wiadd__row" },
      h("label", { class: "wiadd__label", for: id }, "סכום רעיוני בדולרים"),
      h("span", { class: "wiadd__field", dir: "ltr" }, h("span", { class: "wiadd__cur", "aria-hidden": "true" }, "$"), input),
      btn
    ),
    err,
    h("div", { id: `${id}-help` }, priceLine)
  );
  onLive(el, "whatif", (d) => d && paintHave(d.shared));
  return el;
}
