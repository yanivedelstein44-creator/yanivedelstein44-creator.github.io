// "מפת סבב סקטורים": where each of the 11 S&P 500 sectors stands in the cycle (latest/market.json -> "rotation").
// A square scatter: x = ratio (strength against the market, 100 = like the market), y = momentum (100 = unchanged).
// Each sector is a tail (its last weeks, old -> new) and a head (now). Pure render: data in, DOM out.
// Styles: css/viz.css (the .rot* rules and the --rot-* tokens).
//
// Axis direction: numeric axes run low -> high from LEFT to RIGHT and bottom to top in Hebrew too (like the map in
// portfolioCharts.js), so the SVG is a left-to-right box and the Hebrew captions in it are their own right-to-left runs.
//
// Color: one fixed color per quadrant (--rot-q-*, validated with the dataviz skill's validator, all pairs, both themes).
// Color is never alone: a head's quadrant is also its place on the map, each corner is named, and the list under the
// chart names every sector by quadrant. Labels and numbers wear the text inks, never the quadrant color.
import { h, ltr } from "../dom.js";

const NS = "http://www.w3.org/2000/svg";
const isNum = (x) => typeof x === "number" && Number.isFinite(x);

/** Quadrants in reading order of the cycle (clockwise from the top right). `sx` / `sy`: the side of 100 on each axis. */
export const ROTATION_QUADRANTS = [
  { key: "leading", label: "מובילים", hint: "חזקים מהשוק ומתחזקים", sx: 1, sy: 1 },
  { key: "weakening", label: "נחלשים", hint: "חזקים מהשוק, מאבדים תנופה", sx: 1, sy: -1 },
  { key: "lagging", label: "מפגרים", hint: "חלשים מהשוק ונחלשים", sx: -1, sy: -1 },
  { key: "improving", label: "משתפרים", hint: "חלשים מהשוק, מתחזקים", sx: -1, sy: 1 },
];
const Q_BY_KEY = Object.fromEntries(ROTATION_QUADRANTS.map((q) => [q.key, q]));
const quadrantOf = (ratio, momentum) => (ratio >= 100 ? (momentum >= 100 ? "leading" : "weakening") : momentum >= 100 ? "improving" : "lagging");

const NUM = new Intl.NumberFormat("he-IL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt = (v) => NUM.format(v);

function s(tag, attrs, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) el.setAttribute(k, String(v));
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k);
  return el;
}

/** Valid items only; a missing quadrant is derived from the numbers; a missing tail is the head alone. */
function normalize(rotation) {
  const raw = rotation && Array.isArray(rotation.items) ? rotation.items : [];
  const seen = new Set();
  const items = [];
  for (const it of raw) {
    if (!it || typeof it.etf !== "string" || !it.etf || seen.has(it.etf) || !isNum(it.ratio) || !isNum(it.momentum)) continue;
    seen.add(it.etf);
    const tail = (Array.isArray(it.tail) ? it.tail : []).filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1])).map((p) => [p[0], p[1]]);
    const last = tail[tail.length - 1];
    if (!last || last[0] !== it.ratio || last[1] !== it.momentum) tail.push([it.ratio, it.momentum]);
    items.push({
      etf: it.etf,
      name: typeof it.name_he === "string" && it.name_he ? it.name_he : it.etf,
      ratio: it.ratio,
      momentum: it.momentum,
      quadrant: Q_BY_KEY[it.quadrant] ? it.quadrant : quadrantOf(it.ratio, it.momentum),
      tail,
    });
  }
  return items;
}

/* ---------- geometry ---------- */

const VB_W = 320;
const VB_H = 338;
const PLOT = { x: 28, y: 20, size: 284 }; // square plot; left gutter for the y ticks, bottom for the x ticks and title
const HEAD_R = 5.5;
const HIT_R = 24; // a 48-unit touch target: 44 px and more from a 294 px wide chart up

/** Half of the range around 100: the farthest tail point with a margin, rounded up to 0.25, the same on both axes. */
function halfRange(items) {
  let dev = 0;
  for (const it of items) for (const [x, y] of it.tail) dev = Math.max(dev, Math.abs(x - 100), Math.abs(y - 100));
  return Math.max(1, Math.ceil(dev * 1.08 * 4) / 4);
}
const tickStep = (half) => (half <= 1.5 ? 0.5 : half <= 4 ? 1 : half <= 8 ? 2 : 5);

const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Greedy label placement: for each head the cheapest of 24 spots (8 directions, 3 distances) against the heads, the
    labels already placed, the corner captions and the plot's edge. Far spots get a leader line. */
function placeLabels(pts, obstacles) {
  const placed = [];
  const heads = pts.map((p) => ({ x: p.cx - HEAD_R - 1, y: p.cy - HEAD_R - 1, w: HEAD_R * 2 + 2, h: HEAD_R * 2 + 2 }));
  const DIRS = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]];
  const DIST = [HEAD_R + 3, HEAD_R + 15, HEAD_R + 28];
  // crowded heads first, so the free ones take what is left around them
  const order = pts
    .map((p, i) => ({ i, n: pts.reduce((t, q) => t + (Math.hypot(q.cx - p.cx, q.cy - p.cy) < 30 ? 1 : 0), 0) }))
    .sort((a, b) => b.n - a.n)
    .map((o) => o.i);
  const out = new Array(pts.length);
  for (const i of order) {
    const p = pts[i];
    const w = p.etf.length * 6.4 + 3;
    const hh = 12;
    let best = null;
    DIST.forEach((d, di) => {
      for (const [dx, dy] of DIRS) {
        const k = dx && dy ? 0.75 : 1;
        const ax = p.cx + dx * d * k;
        const ay = p.cy + dy * d * k;
        const box = { x: dx > 0 ? ax : dx < 0 ? ax - w : ax - w / 2, y: dy > 0 ? ay : dy < 0 ? ay - hh : ay - hh / 2, w, h: hh };
        let cost = di * 14 + (dx && dy ? 2 : 0) + (dx === 0 ? 1 : 0);
        for (let j = 0; j < heads.length; j++) cost += overlap(box, heads[j]) * (j === i ? 0 : 3);
        for (const o of placed) cost += overlap(box, o) * 4;
        for (const o of obstacles) cost += overlap(box, o) * 2;
        const outX = Math.max(0, PLOT.x + 1 - box.x) + Math.max(0, box.x + box.w - (PLOT.x + PLOT.size - 1));
        const outY = Math.max(0, PLOT.y + 1 - box.y) + Math.max(0, box.y + box.h - (PLOT.y + PLOT.size - 1));
        cost += (outX + outY) * 40;
        if (!best || cost < best.cost) best = { cost, box, far: di > 0, dx, dy };
      }
    });
    placed.push(best.box);
    out[i] = best;
  }
  return out;
}

/* ---------- the component ---------- */

/**
 * @param {{as_of?: string, window_weeks?: number, tail_weeks?: number, items: Array}} rotation
 * @param {{onSelect?: (etf: string|null) => void}} [opts] called with the ETF when a sector is selected, null when cleared
 * @returns {HTMLElement|null} null when there is nothing to draw
 */
export function rotationMap(rotation, { onSelect } = {}) {
  const items = normalize(rotation);
  if (!items.length) return null;

  const half = halfRange(items);
  const lo = 100 - half;
  const X = (v) => PLOT.x + ((v - lo) / (half * 2)) * PLOT.size;
  const Y = (v) => PLOT.y + PLOT.size - ((v - lo) / (half * 2)) * PLOT.size;
  const mid = PLOT.x + PLOT.size / 2;
  const midY = PLOT.y + PLOT.size / 2;
  const right = PLOT.x + PLOT.size;
  const bottom = PLOT.y + PLOT.size;

  const chart = s("svg", { class: "rot__svg", viewBox: `0 0 ${VB_W} ${VB_H}`, role: "group", "aria-label": "מפת סבב סקטורים: חוזק מול השוק ומומנטום" });

  // plot ground, the four quadrant tints, the grid and the two 100 lines
  chart.append(s("rect", { class: "rot__plot", x: PLOT.x, y: PLOT.y, width: PLOT.size, height: PLOT.size, rx: 10 }));
  const clip = `rotclip-${Math.random().toString(36).slice(2, 8)}`;
  chart.append(s("clipPath", { id: clip }, s("rect", { x: PLOT.x, y: PLOT.y, width: PLOT.size, height: PLOT.size, rx: 10 })));
  const tints = s("g", { "clip-path": `url(#${clip})`, "aria-hidden": "true" });
  const captions = [];
  const capBoxes = [];
  for (const q of ROTATION_QUADRANTS) {
    tints.append(s("rect", { class: `rot__quad rot__quad--${q.key}`, x: q.sx > 0 ? mid : PLOT.x, y: q.sy > 0 ? PLOT.y : midY, width: PLOT.size / 2, height: PLOT.size / 2 }));
    const tx = q.sx > 0 ? right - 8 : PLOT.x + 8;
    const ty = q.sy > 0 ? PLOT.y + 16 : bottom - 8;
    const cap = s("text", { class: "rot__qname", x: tx, y: ty, "text-anchor": q.sx > 0 ? "end" : "start" });
    cap.textContent = q.label;
    captions.push(cap);
    capBoxes.push({ x: q.sx > 0 ? tx - 50 : tx, y: ty - 11, w: 50, h: 14 });
  }
  chart.append(tints);

  const axes = s("g", { "aria-hidden": "true" });
  const step = tickStep(half);
  for (let v = 100 - Math.floor(half / step) * step; v <= 100 + half + 1e-9; v += step) {
    const t = Math.round(v * 100) / 100;
    if (Math.abs(t - 100) > half - step * 0.25 || t === 100) continue;
    axes.append(s("line", { class: "rot__grid", x1: X(t), x2: X(t), y1: PLOT.y, y2: bottom }), s("line", { class: "rot__grid", x1: PLOT.x, x2: right, y1: Y(t), y2: Y(t) }));
    const lx = s("text", { class: "rot__tick", x: X(t), y: bottom + 13, "text-anchor": "middle" });
    lx.textContent = String(t);
    const ly = s("text", { class: "rot__tick", x: PLOT.x - 5, y: Y(t) + 3.5, "text-anchor": "end" });
    ly.textContent = String(t);
    axes.append(lx, ly);
  }
  axes.append(s("line", { class: "rot__mid", x1: mid, x2: mid, y1: PLOT.y, y2: bottom }), s("line", { class: "rot__mid", x1: PLOT.x, x2: right, y1: midY, y2: midY }));
  const t100x = s("text", { class: "rot__tick rot__tick--mid", x: mid, y: bottom + 13, "text-anchor": "middle" });
  t100x.textContent = "100";
  const t100y = s("text", { class: "rot__tick rot__tick--mid", x: PLOT.x - 5, y: midY + 3.5, "text-anchor": "end" });
  t100y.textContent = "100";
  axes.append(t100x, t100y);
  // axis titles; the arrows are drawn (a glyph arrow would be reordered by the bidi algorithm)
  const xt = s("text", { class: "rot__atitle", x: mid - 7, y: VB_H - 5, "text-anchor": "middle" });
  xt.textContent = "חוזק מול השוק";
  const yt = s("text", { class: "rot__atitle", x: PLOT.x + 12, y: 12, "text-anchor": "start" });
  yt.textContent = "מומנטום";
  axes.append(xt, s("path", { class: "rot__arrow", d: `M${mid + 38} ${VB_H - 9}h13m-4.500-4 4.500 4-4.500 4` }), yt, s("path", { class: "rot__arrow", d: `M${PLOT.x + 4} 14.500v-11m-4 4.500 4-4.500 4 4.500` }));
  chart.append(axes, ...captions);

  // tails under heads; every sector is one group in each layer, so selection can raise and dim them
  const pts = items.map((it) => ({ ...it, cx: X(it.ratio), cy: Y(it.momentum) }));
  const labels = placeLabels(pts, capBoxes);
  const tailLayer = s("g", { class: "rot__tails", "aria-hidden": "true" });
  const labelLayer = s("g", { class: "rot__labels", "aria-hidden": "true" });
  const headLayer = s("g", { class: "rot__heads" });
  const parts = new Map(); // etf -> { nodes: [...], head, chip }

  pts.forEach((p, i) => {
    const q = Q_BY_KEY[p.quadrant];
    const tail = s("g", { class: `rot__tail rot__q--${p.quadrant}`, "data-etf": p.etf });
    if (p.tail.length > 1) {
      tail.append(s("polyline", { class: "rot__tail-line", points: p.tail.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ") }));
      p.tail.slice(0, -1).forEach(([x, y]) => tail.append(s("circle", { class: "rot__tail-dot", cx: X(x).toFixed(1), cy: Y(y).toFixed(1), r: 2 })));
    }
    tailLayer.append(tail);

    const L = labels[i];
    const lab = s("g", { class: "rot__label", "data-etf": p.etf });
    if (L.far) {
      const ex = Math.max(L.box.x, Math.min(p.cx, L.box.x + L.box.w));
      const ey = Math.max(L.box.y, Math.min(p.cy, L.box.y + L.box.h));
      lab.append(s("line", { class: "rot__leader", x1: p.cx, y1: p.cy, x2: ex, y2: ey }));
    }
    const txt = s("text", { class: "rot__sym", x: L.box.x + L.box.w / 2, y: L.box.y + L.box.h - 2.500, "text-anchor": "middle" });
    txt.textContent = p.etf;
    lab.append(txt);
    labelLayer.append(lab);

    const head = s(
      "g",
      {
        class: `rot__head rot__q--${p.quadrant}`,
        "data-etf": p.etf,
        "data-testid": `rot-pt-${p.etf}`,
        role: "button",
        tabindex: 0,
        "aria-pressed": "false",
        "aria-label": `${p.name} (${p.etf}): ${q.label}. חוזק מול השוק ${fmt(p.ratio)}, מומנטום ${fmt(p.momentum)}`,
      },
      s("circle", { class: "rot__hit", cx: p.cx, cy: p.cy, r: HIT_R }),
      s("circle", { class: "rot__halo", cx: p.cx, cy: p.cy, r: HEAD_R + 5 }),
      s("circle", { class: "rot__dot", cx: p.cx, cy: p.cy, r: HEAD_R })
    );
    headLayer.append(head);
    parts.set(p.etf, { item: p, nodes: [tail, lab, head], head, chip: null });
  });
  chart.append(tailLayer, labelLayer, headLayer);

  // the line under the chart: a hint, or the selected / hovered sector
  const readout = h("p", { class: "rot__readout", "data-testid": "rot-readout", "aria-live": "polite" });
  const hint = () => h("span", { class: "rot__hint" }, "הקישו על סקטור במפה או ברשימה כדי לראות את הנתונים שלו.");
  const detail = (p) => {
    const q = Q_BY_KEY[p.quadrant];
    return [
      h("span", { class: "rot__r-name" }, h("i", { class: `rot__sw rot__q--${p.quadrant}`, "aria-hidden": "true" }), h("b", null, p.name), " ", ltr(p.etf, "rot__r-sym"), h("span", { class: "rot__r-q" }, q.label)),
      h("span", { class: "rot__r-nums" }, h("span", null, "חוזק ", ltr(fmt(p.ratio), "rot__r-v")), h("span", null, "מומנטום ", ltr(fmt(p.momentum), "rot__r-v"))),
    ];
  };
  const show = (etf) => readout.replaceChildren(...(etf && parts.has(etf) ? detail(parts.get(etf).item) : [hint()]));

  // the accessible list: four groups, every sector with its Hebrew name and its symbol
  const list = h(
    "div",
    { class: "rot__list", "data-testid": "rot-list" },
    ROTATION_QUADRANTS.map((q) => {
      const members = pts.filter((p) => p.quadrant === q.key);
      return h(
        "section",
        { class: `rot__grp rot__grp--${q.key}`, "aria-label": `${q.label}: ${q.hint}` },
        h("h4", { class: "rot__grp-h" }, h("i", { class: `rot__sw rot__q--${q.key}`, "aria-hidden": "true" }), h("span", { class: "rot__grp-name" }, q.label), h("span", { class: "rot__grp-hint" }, q.hint)),
        members.length
          ? h(
              "ul",
              { class: "rot__chips" },
              members.map((p) => {
                const chip = h("button", { type: "button", class: "rot__chip", "data-etf": p.etf, "aria-pressed": "false", onClick: () => toggle(p.etf) }, h("span", { class: "rot__chip-name" }, p.name), ltr(p.etf, "rot__chip-sym"));
                parts.get(p.etf).chip = chip;
                return h("li", null, chip);
              })
            )
          : h("p", { class: "rot__none" }, "אין סקטורים כרגע")
      );
    })
  );

  const weeks = isNum(rotation.window_weeks) ? rotation.window_weeks : 10;
  const tailWeeks = isNum(rotation.tail_weeks) ? rotation.tail_weeks : 5;
  const note = h("p", { class: "rot__note" }, `מבוסס על ${weeks} השבועות האחרונים. הזנב: ${tailWeeks} שבועות. לא ייעוץ השקעות.`);

  const root = h("section", { class: "rot", "data-testid": "rotation-map", "aria-label": "מפת סבב סקטורים" }, h("div", { class: "rot__body" }, h("div", { class: "rot__chart", dir: "ltr" }, chart), readout, list, note));

  let selected = null;
  function select(etf) {
    const next = etf && parts.has(etf) ? etf : null;
    if (next === selected) return;
    selected = next;
    root.classList.toggle("rot--has-sel", !!selected);
    if (selected) root.dataset.selected = selected;
    else delete root.dataset.selected;
    for (const [key, part] of parts) {
      const on = key === selected;
      for (const n of part.nodes) n.classList.toggle("is-sel", on);
      part.head.setAttribute("aria-pressed", String(on));
      if (part.chip) {
        part.chip.classList.toggle("is-sel", on);
        part.chip.setAttribute("aria-pressed", String(on));
      }
    }
    if (selected) {
      // the selected sector is drawn last in each layer (above its neighbors)
      const [tail, lab, head] = parts.get(selected).nodes;
      tailLayer.append(tail);
      labelLayer.append(lab);
      headLayer.append(head);
    }
    show(selected);
    if (typeof onSelect === "function") onSelect(selected);
  }
  const toggle = (etf) => select(etf === selected ? null : etf);

  const headOf = (ev) => (ev.target instanceof Element ? ev.target.closest(".rot__head") : null);
  chart.addEventListener("click", (ev) => {
    const head = headOf(ev);
    if (head) toggle(head.dataset.etf);
    else select(null); // the background clears
  });
  chart.addEventListener("keydown", (ev) => {
    const head = headOf(ev);
    if (head && (ev.key === "Enter" || ev.key === " ")) {
      ev.preventDefault();
      toggle(head.dataset.etf);
    } else if (ev.key === "Escape" && selected) select(null);
  });
  // hover (mouse only) previews a sector in the line under the chart while nothing is selected
  chart.addEventListener("pointerover", (ev) => {
    const head = headOf(ev);
    if (head && ev.pointerType === "mouse" && !selected) show(head.dataset.etf);
  });
  chart.addEventListener("pointerout", (ev) => {
    if (headOf(ev) && ev.pointerType === "mouse" && !selected) show(null);
  });

  show(null);
  return root;
}
