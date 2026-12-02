// 1.0.15 "מה אם": the portfolio against the same money in S&P 500, day by day (latest/whatif.json "series"), as the
// return on the money invested so far: one % axis (never two), 0% = the invested amount (dotted), so adding a position
// is not a jump. The tooltip also gives the dollars. The lines are an SVG stretched to the plot (non-scaling strokes); the axis labels, the
// end dots, the crosshair and the tooltip are HTML on top, so text never scales with the box. Time runs left to right
// (dir="ltr" box), like the other charts of the app. Colors: the portfolio --pfc-cat-1 (solid), S&P 500 --pfc-cat-6
// (dashed), the invested amount a dotted ink line; validated with the dataviz skill on both card surfaces.
import { h, svg } from "../dom.js";
import { fmtMoney, fmtDM, fmtDMY, fmtPct } from "../format.js";
import { chartGeometry } from "../whatif.js";

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const axisPct = (v) => (Math.abs(v) < 1e-9 ? "0%" : fmtPct(v, { signed: true, digits: Math.abs(v) < 0.1 && Math.round(v * 1000) % 10 ? 1 : 0 }));

function legendItem(cls, label, value, testid) {
  return h("li", { class: `wich__lg wich__lg--${cls}`, "data-testid": testid }, h("span", { class: "wich__sw", "aria-hidden": "true" }), h("span", { class: "wich__lgk" }, label), value != null ? h("bdi", { dir: "ltr", class: "num wich__lgv" }, value) : null);
}

/** @param series [{d, invested, value, spy}]  @returns element or null (fewer than two days) */
export function whatIfChart(series, { stale = false } = {}) {
  const g = chartGeometry(series, { width: 100, height: 100, pad: { t: 4, r: 0, b: 4, l: 0 } });
  if (!g) return null;
  const last = g.pts[g.pts.length - 1];
  const first = g.pts[0];
  const lines = svg(
    `<svg class="wich__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">` +
      g.ticks.map((t) => `<line class="wich__grid" x1="0" x2="100" y1="${t.y.toFixed(2)}" y2="${t.y.toFixed(2)}" vector-effect="non-scaling-stroke"/>`).join("") +
      `<path class="wich__line wich__line--inv" d="${g.invested}" vector-effect="non-scaling-stroke"/>` +
      (g.hasSpy ? `<path class="wich__line wich__line--spy" d="${g.spy}" vector-effect="non-scaling-stroke"/>` : "") +
      `<path class="wich__line wich__line--pf" d="${g.value}" vector-effect="non-scaling-stroke"/>` +
      `</svg>`
  );
  const dot = (cls, x, y) => h("span", { class: `wich__dot wich__dot--${cls}`, style: `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%`, "aria-hidden": "true" });
  const li = g.pts.length - 1;
  const ends = [dot("pf", g.X(li), g.Y(last.ret)), g.hasSpy && isNum(last.spyRet) ? dot("spy", g.X(li), g.Y(last.spyRet)) : null];
  const yLabels = h("div", { class: "wich__y", "aria-hidden": "true" }, g.ticks.map((t) => h("span", { class: "wich__yt num", style: `top:${t.y.toFixed(2)}%` }, axisPct(t.v))));
  const xLabels = h("div", { class: "wich__x", "aria-hidden": "true" }, h("span", { class: "num" }, fmtDM(first.d)), h("span", { class: "num" }, fmtDM(last.d)));
  // hover / touch: a crosshair on the nearest day, its dots and a tooltip
  const cross = h("span", { class: "wich__cross", hidden: true, "aria-hidden": "true" });
  const hd = [h("span", { class: "wich__dot wich__dot--pf is-hover", hidden: true }), h("span", { class: "wich__dot wich__dot--spy is-hover", hidden: true })];
  const tip = h("div", { class: "wich__tip", hidden: true, role: "status", "data-testid": "whatif-chart-tip" });
  const plot = h("div", { class: "wich__plot", "data-testid": "whatif-chart-plot" }, lines, ...ends, cross, ...hd, tip);
  const show = (i) => {
    const p = g.pts[i];
    const x = g.X(i);
    cross.hidden = false;
    cross.style.left = `${x}%`;
    hd[0].hidden = false;
    hd[0].style.cssText = `left:${x}%;top:${g.Y(p.ret)}%`;
    hd[1].hidden = !(g.hasSpy && isNum(p.spyRet));
    if (!hd[1].hidden) hd[1].style.cssText = `left:${x}%;top:${g.Y(p.spyRet)}%`;
    const diff = isNum(p.spy) && p.invested > 0 ? (p.value - p.spy) / p.invested : null;
    tip.replaceChildren(
      h("span", { class: "wich__tipd", dir: "rtl" }, fmtDMY(p.d)),
      h("span", { class: "wich__tipr", dir: "rtl" }, h("span", { class: "wich__sw wich__sw--pf", "aria-hidden": "true" }), "התיק ", h("bdi", { dir: "ltr", class: "num" }, fmtPct(p.ret, { signed: true })), " · ", h("bdi", { dir: "ltr", class: "wich__tipm" }, fmtMoney(p.value))),
      isNum(p.spy) ? h("span", { class: "wich__tipr", dir: "rtl" }, h("span", { class: "wich__sw wich__sw--spy", "aria-hidden": "true" }), "S&P 500 ", h("bdi", { dir: "ltr", class: "num" }, fmtPct(p.spyRet, { signed: true })), " · ", h("bdi", { dir: "ltr", class: "wich__tipm" }, fmtMoney(p.spy))) : null,
      h("span", { class: "wich__tipr wich__tipr--muted", dir: "rtl" }, "הושקע ", h("bdi", { dir: "ltr" }, fmtMoney(p.invested)), diff != null ? [" · הפרש ", h("bdi", { dir: "ltr", class: "num" }, fmtPct(diff, { signed: true }))] : null)
    );
    tip.hidden = false;
    tip.style.left = `${x}%`;
    tip.classList.toggle("is-left", x > 55);
  };
  const hide = () => {
    cross.hidden = true;
    hd.forEach((d) => (d.hidden = true));
    tip.hidden = true;
  };
  const at = (clientX) => {
    const r = plot.getBoundingClientRect();
    if (!r.width) return;
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    show(Math.round(f * li));
  };
  plot.addEventListener("pointermove", (e) => at(e.clientX));
  plot.addEventListener("pointerdown", (e) => at(e.clientX));
  plot.addEventListener("pointerleave", hide);
  // keyboard: the plot is focusable; arrows move the day (time runs left to right)
  let ki = li;
  plot.tabIndex = 0;
  plot.setAttribute("role", "group");
  plot.setAttribute("aria-label", "גרף התיק מול S&P 500. חצים ימינה ושמאלה מזיזים את היום");
  plot.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    ki = e.key === "Home" ? 0 : e.key === "End" ? li : Math.min(li, Math.max(0, ki + (e.key === "ArrowRight" ? 1 : -1)));
    show(ki);
  });
  plot.addEventListener("blur", hide);
  // the same numbers as a table, for screen readers
  const table = h(
    "table",
    { class: "sr-only" },
    h("caption", {}, "שווי התיק מול אותו סכום ב-S&P 500, לפי יום"),
    h("thead", {}, h("tr", {}, h("th", {}, "יום"), h("th", {}, "התיק"), h("th", {}, "S&P 500"), h("th", {}, "הושקע"))),
    h("tbody", {}, g.pts.map((p) => h("tr", {}, h("td", {}, fmtDMY(p.d)), h("td", {}, fmtMoney(p.value)), h("td", {}, isNum(p.spy) ? fmtMoney(p.spy) : "—"), h("td", {}, fmtMoney(p.invested)))))
  );
  return h(
    "div",
    { class: "wich", "data-testid": "whatif-chart" },
    h(
      "ul",
      { class: "wich__legend", "aria-label": "מקרא" },
      legendItem("pf", "התיק הווירטואלי", fmtPct(last.ret, { signed: true }), "whatif-legend-pf"),
      g.hasSpy ? legendItem("spy", "אותו סכום ב-S&P 500", isNum(last.spyRet) ? fmtPct(last.spyRet, { signed: true }) : null, "whatif-legend-spy") : null,
      legendItem("inv", "הסכום שהושקע (0%)", null, "whatif-legend-inv")
    ),
    h("div", { class: "wich__box", dir: "ltr" }, yLabels, plot, xLabels),
    stale ? h("p", { class: "wich__stale", "data-testid": "whatif-chart-stale" }, "הגרף יתעדכן אחרי שהמחשב יחשב את השינויים האחרונים.") : null,
    table
  );
}
