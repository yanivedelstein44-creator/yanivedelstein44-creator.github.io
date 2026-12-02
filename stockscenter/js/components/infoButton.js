// 1.0.15+: the small "i" next to a card / screen / score title (ideas list #5). API (stable, other features use it):
//   infoButton(id, {label?}) -> <button> or null when js/help/explain.js has no entry for that id.
//   openExplain(id, opener?) -> opens the explanation (returns a handle {el, close()} or null).
//   withInfo(el, id, cls?)   -> el and its "i" side by side in one row (el alone when there is no entry).
// A tap opens three short parts, "מה זה", "איך לקרוא", "דוגמה": a bottom sheet on the phone (stacked above an open
// sheet, so an "i" inside the stock sheet does not close it), a bubble anchored to the button in the desktop window
// (≥ 1024 px). Escape, a tap outside, the close button or Android back (phone) close it; the focus returns to the "i".
import { h, svg, icon, isWide, reducedMotion } from "../dom.js";
import { explainOf } from "../help/explain.js";
import { pushOverlay, registerCloser } from "./overlay.js";
import { enableSwipe } from "./sheet.js";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
let current = null; // the open explanation {id, el, close, opener}
let seq = 0;

export const explainIsOpen = () => !!current;

/** A signed number ("+16.5%", "−0.15%", "+0.4R") keeps its sign on the left inside Hebrew text. A hyphen right after a
 *  Hebrew letter is a prefix ("ב-20"), not a sign. */
const SIGNED = /((?<![\u0590-\u05FF])[+−-]\d[\d.,]*%?R?)/;
export const richText = (text) => String(text).split(SIGNED).map((t, i) => (i % 2 ? h("bdi", { dir: "ltr", class: "num" }, t) : t));

function bodyOf(id, e, titleId) {
  const part = (key, title, text) =>
    text ? h("section", { class: `explain__part explain__part--${key}` }, h("h3", { class: "explain__h" }, title), h("p", { class: "explain__p" }, richText(text))) : null;
  return h(
    "div",
    { class: "explain", "data-testid": `explain-${id}` },
    h("h2", { class: "explain__title", id: titleId }, e.title),
    part("what", "מה זה", e.what),
    part("read", "איך לקרוא", e.read),
    part("example", "דוגמה", e.example)
  );
}

/** Open the explanation of `id`. `opener` gets the focus back and anchors the desktop bubble. */
export function openExplain(id, opener = null) {
  const e = explainOf(id);
  if (!e) return null;
  const from = opener || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  if (current) {
    const same = current.id === id && current.opener === from;
    current.close({ silent: true, keepFocus: true });
    if (same) return null; // a second tap on the same "i" closes its bubble
  }
  return isWide() ? openBubble(id, e, from) : openPanel(id, e, from);
}

/* ---------- phone: a bottom sheet of its own (z above the other sheets) ---------- */

function openPanel(id, e, opener) {
  const titleId = `explain-t-${++seq}`;
  const hist = pushOverlay(() => close({ fromPop: true }));
  const closeBtn = h("button", { class: "iconbtn iconbtn--soft explain-x", type: "button", "aria-label": "סגור הסבר", "data-testid": "explain-close", onClick: () => close() }, icon("close", 18, 2.4));
  const scroller = h("div", { class: "sheet__scroll explain-sheet__scroll" }, bodyOf(id, e, titleId));
  const panel = h(
    "section",
    { class: "sheet explain-sheet", role: "dialog", "aria-modal": "true", "aria-labelledby": titleId, "data-testid": "explain-sheet", "data-explain": id, tabindex: "-1" },
    h("div", { class: "sheet__grab explain-sheet__grab" }, h("span", { class: "sheet__handle", "aria-hidden": "true" }), closeBtn),
    scroller
  );
  const scrim = h("div", { class: "layer__scrim", "aria-hidden": "true", "data-testid": "explain-scrim" });
  const layer = h("div", { class: "layer layer--explain" }, scrim, panel);
  scrim.addEventListener("click", () => close());
  const onKey = (ev) => keyTrap(ev, panel, closeBtn, close);
  window.addEventListener("keydown", onKey, true); // window capture runs before the stock sheet's document listener
  document.body.append(layer);
  document.documentElement.classList.add("has-explain");
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add("is-in")));
  panel.focus({ preventScroll: true });
  enableSwipe(panel, scroller, () => close());
  const unregister = registerCloser(() => close({ detach: true }));
  if (opener) opener.setAttribute("aria-expanded", "true");

  let closed = false;
  function close({ fromPop = false, silent = false, detach = false, keepFocus = false } = {}) {
    if (closed) return Promise.resolve();
    closed = true;
    window.removeEventListener("keydown", onKey, true);
    unregister();
    panel.style.transform = "";
    layer.classList.remove("is-in");
    if (silent || reducedMotion()) layer.remove();
    else setTimeout(() => layer.remove(), 240);
    if (current === handle) current = null;
    if (!current) document.documentElement.classList.remove("has-explain");
    if (opener) opener.setAttribute("aria-expanded", "false");
    if (!detach && !keepFocus && opener && opener.isConnected) opener.focus({ preventScroll: true });
    if (detach) hist.detach();
    else if (!fromPop) return hist.release();
    return Promise.resolve();
  }
  const handle = { id, el: panel, close, opener };
  current = handle;
  return handle;
}

/* ---------- desktop: a bubble anchored to the "i" ---------- */

function openBubble(id, e, opener) {
  const titleId = `explain-t-${++seq}`;
  const closeBtn = h("button", { class: "iconbtn explain-x explain-x--sm", type: "button", "aria-label": "סגור הסבר", "data-testid": "explain-close", onClick: () => close() }, icon("close", 16, 2.4));
  const arrow = h("span", { class: "explain-pop__arrow", "aria-hidden": "true" });
  const pop = h(
    "section",
    { class: "explain-pop", role: "dialog", "aria-modal": "false", "aria-labelledby": titleId, "data-testid": "explain-sheet", "data-explain": id, tabindex: "-1" },
    arrow,
    closeBtn,
    h("div", { class: "explain-pop__scroll" }, bodyOf(id, e, titleId))
  );
  document.body.append(pop);
  const place = () => placeBubble(pop, arrow, opener);
  place();
  requestAnimationFrame(() => pop.classList.add("is-in"));
  pop.focus({ preventScroll: true });
  if (opener) opener.setAttribute("aria-expanded", "true");

  const onKey = (ev) => {
    if (ev.key === "Escape") {
      ev.stopPropagation();
      ev.preventDefault();
      close();
    }
  };
  // a press outside closes it (and still does what it pressed); a press on the opener is the toggle in openExplain
  const onDown = (ev) => {
    if (pop.contains(ev.target) || (opener && opener.contains(ev.target))) return;
    close({ keepFocus: true });
  };
  const onFocus = (ev) => {
    if (!pop.contains(ev.target) && !(opener && opener.contains(ev.target))) close({ keepFocus: true });
  };
  let raf = 0;
  const onMove = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (opener && !opener.isConnected) return close({ keepFocus: true });
      place();
    });
  };
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("pointerdown", onDown, true);
  document.addEventListener("focusin", onFocus, true);
  window.addEventListener("scroll", onMove, true);
  window.addEventListener("resize", onMove);
  const unregister = registerCloser(() => close({ keepFocus: true }));

  let closed = false;
  function close({ keepFocus = false } = {}) {
    if (closed) return Promise.resolve();
    closed = true;
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("pointerdown", onDown, true);
    document.removeEventListener("focusin", onFocus, true);
    window.removeEventListener("scroll", onMove, true);
    window.removeEventListener("resize", onMove);
    cancelAnimationFrame(raf);
    unregister();
    pop.classList.remove("is-in");
    if (reducedMotion()) pop.remove();
    else setTimeout(() => pop.remove(), 160);
    if (current === handle) current = null;
    if (opener) opener.setAttribute("aria-expanded", "false");
    if (!keepFocus && opener && opener.isConnected) opener.focus({ preventScroll: true });
    return Promise.resolve();
  }
  const handle = { id, el: pop, close, opener };
  current = handle;
  return handle;
}

/** Below the "i" when it fits, else above; centered on it and kept 12 px inside the window. The arrow points at it. */
function placeBubble(pop, arrow, opener) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const M = 12;
  const w = Math.min(360, vw - 2 * M);
  pop.style.width = `${w}px`;
  pop.style.maxHeight = "";
  const r = opener && opener.isConnected ? opener.getBoundingClientRect() : { left: vw / 2, right: vw / 2, top: vh / 3, bottom: vh / 3, width: 0 };
  const ph = pop.offsetHeight;
  const cx = r.left + r.width / 2;
  const below = vh - r.bottom - M;
  const above = r.top - M;
  const down = below >= ph + 10 || below >= above;
  const room = Math.max(160, (down ? below : above) - 10);
  if (ph > room) pop.style.maxHeight = `${room}px`;
  const hgt = Math.min(ph, room);
  const left = Math.max(M, Math.min(vw - M - w, cx - w / 2));
  const top = down ? r.bottom + 10 : r.top - 10 - hgt;
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(Math.max(M, top))}px`;
  pop.dataset.side = down ? "below" : "above";
  arrow.style.left = `${Math.round(Math.max(18, Math.min(w - 18, cx - left)))}px`;
}

/** Escape closes; Tab stays inside the panel. Stops the event so a sheet underneath does not act on it. */
function keyTrap(ev, panel, closeBtn, close) {
  if (ev.key === "Escape") {
    ev.stopPropagation();
    ev.preventDefault();
    close();
  } else if (ev.key === "Tab") {
    ev.stopPropagation();
    const f = [...panel.querySelectorAll(FOCUSABLE)];
    if (!f.length) return ev.preventDefault();
    const first = f[0];
    const last = f[f.length - 1];
    if (ev.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault();
      first.focus();
    } else if (!panel.contains(document.activeElement)) {
      ev.preventDefault();
      first.focus();
    }
  }
}

/* ---------- the button ---------- */

const GLYPH = () =>
  svg(
    `<svg class="infobtn__g" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 10.5v7"/><path d="M12 6.6v.2"/></svg>`
  );

export function infoButton(id, { label } = {}) {
  const e = explainOf(id);
  if (!e) return null;
  return h(
    "button",
    {
      class: "infobtn",
      type: "button",
      "aria-label": label || `הסבר: ${e.title}`,
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
      "data-testid": `info-${id}`,
      "data-info": id,
      onClick: (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        openExplain(id, ev.currentTarget);
      },
    },
    GLYPH()
  );
}

/** `el` with its "i" after it, in one inline row (`cls` adds a class to the row). Just `el` without an entry. */
export function withInfo(el, id, cls = "") {
  const b = id ? infoButton(id) : null;
  if (!b) return el;
  return h("span", { class: ("has-info " + cls).trim() }, el, b);
}
