// 1.0.15+: the first-visit tour of a screen (ideas list #5): 2–3 coachmarks on real elements, "הבא" / "סיום" / "דלג",
// shown once per screen. After it only the "i" buttons stay. Texts: TOURS in js/help/explain.js.
// Remembered on the phone in localStorage (`sc.tour.<screen>`); in the desktop window (pywebview runs in private mode,
// localStorage does not survive) in the bridge's ui_prefs.tours ({screen: 1}), like the settings and the watchlist.
// `?tour=0` turns tours off for this tab (the smoke tests pass it), `?tour=1` shows each tour again once in this tab.
import { h, reducedMotion, isWide } from "../dom.js";
import { app } from "../state.js";
import { callBridge } from "../data/local.js";
import { registerCloser } from "../components/overlay.js";
import { TOURS, TOUR_UI } from "./explain.js";

const MODE_KEY = "sc.tour.mode";
export const seenKey = (screen) => `sc.tour.${screen}`;

/** "off" | "force" | "auto" from the URL (`?tour=0|1`, remembered for the tab) or what the tab remembered. Pure. */
export function tourMode(search, session) {
  let q = null;
  try {
    q = new URLSearchParams(search || "").get("tour");
  } catch {
    q = null;
  }
  const mode = q === "0" ? "off" : q === "1" ? "force" : null;
  try {
    if (mode) session?.setItem(MODE_KEY, mode);
    return mode || (session?.getItem(MODE_KEY) === "off" ? "off" : session?.getItem(MODE_KEY) === "force" ? "force" : "auto");
  } catch {
    return mode || "auto";
  }
}

/** Whether the tour of `screen` was seen: the desktop's ui_prefs.tours, or localStorage. Pure (storage passed in). */
export function wasSeen(screen, { desktop = false, prefsTours = null, storage = null } = {}) {
  if (desktop && prefsTours && prefsTours[screen]) return true;
  try {
    return storage?.getItem(seenKey(screen)) === "1";
  } catch {
    return false;
  }
}

/** Remember the tour of `screen` (localStorage always; the bridge's ui_prefs too in the desktop window). */
export function markSeen(screen) {
  try {
    localStorage.setItem(seenKey(screen), "1");
  } catch {
    /* private mode */
  }
  if (app.mode.desktop) {
    app.tours = { ...(app.tours || {}), [screen]: 1 };
    callBridge("saveSettings", { ui_prefs: { tours: app.tours } }).catch(() => {});
  }
}

/** Forget every tour (settings: "הצג שוב את ההדרכות"). */
export function resetTours() {
  for (const k of Object.keys(TOURS)) {
    try {
      localStorage.removeItem(seenKey(k));
    } catch {
      /* ignore */
    }
  }
  shown.clear();
  if (app.mode.desktop) {
    app.tours = {};
    return callBridge("saveSettings", { ui_prefs: { tours: {} } }).catch(() => {});
  }
  return Promise.resolve();
}

/* ---------- running a tour ---------- */

const shown = new Set(); // force mode: once per screen in this tab
let active = null;

const visible = (el) => !!el && el.isConnected && el.getClientRects().length > 0 && !el.closest("[hidden]");
const firstVisible = (sel) => {
  try {
    return [...document.querySelectorAll(sel)].find(visible) || null;
  } catch {
    return null;
  }
};
const blocked = () => document.documentElement.classList.contains("has-sheet") || document.documentElement.classList.contains("has-explain");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Start the tour of `screen` if it is due. Waits up to ~1.6 s for the screen's late parts (the market bar, …). */
export async function maybeTour(screen) {
  const steps = TOURS[screen];
  if (!steps || active || typeof document === "undefined") return false;
  const mode = tourMode(location.search, sessionStorage);
  if (mode === "off") return false;
  if (mode === "force" ? shown.has(screen) : wasSeen(screen, { desktop: app.mode.desktop, prefsTours: app.tours, storage: localStorage })) return false;
  let found = [];
  for (let t = 0; t < 12; t++) {
    if (document.body.dataset.route !== screen) return false;
    found = steps.map((s) => ({ ...s, el: firstVisible(s.sel) })).filter((s) => s.el);
    if (found.length === steps.length) break;
    await sleep(140);
  }
  if (!found.length || document.body.dataset.route !== screen || blocked() || active) return false;
  shown.add(screen);
  markSeen(screen);
  run(screen, found);
  return true;
}

function run(screen, steps) {
  const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  let i = 0;
  let raf = 0;
  const titleId = `tour-t-${screen}`;
  const textId = `tour-x-${screen}`;
  const spot = h("div", { class: "tour__spot", "aria-hidden": "true" });
  const count = h("span", { class: "tour__count", "data-testid": "tour-count" });
  const title = h("h2", { class: "tour__title", id: titleId });
  const text = h("p", { class: "tour__text", id: textId });
  const dots = h("span", { class: "tour__dots", "aria-hidden": "true" }, steps.map(() => h("span", { class: "tour__dot" })));
  const skip = h("button", { class: "btn btn--ghost btn--sm tour__skip", type: "button", "data-testid": "tour-skip" }, TOUR_UI.skip);
  const next = h("button", { class: "btn btn--primary btn--sm tour__next", type: "button", "data-testid": "tour-next" });
  const card = h(
    "section",
    { class: "tour__card", role: "dialog", "aria-modal": "true", "aria-labelledby": titleId, "aria-describedby": textId, "data-testid": "tour", "data-screen": screen },
    h("div", { class: "tour__top" }, count, dots),
    title,
    text,
    h("div", { class: "tour__bar" }, skip, next)
  );
  const layer = h("div", { class: "tour", "data-testid": "tour-layer" }, h("div", { class: "tour__catch" }), spot, card);

  // a screen may redraw itself (the markets page does when its analysis arrives): find the element again when needed
  const target = () => {
    const s = steps[i];
    if (!visible(s.el)) s.el = firstVisible(s.sel) || s.el;
    return s.el;
  };
  const place = () => {
    const el = target();
    if (!visible(el)) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 6;
    const top = Math.max(4, r.top - pad);
    const bottom = Math.min(vh - 4, r.bottom + pad);
    Object.assign(spot.style, { left: `${Math.round(r.left - pad)}px`, top: `${Math.round(top)}px`, width: `${Math.round(r.width + 2 * pad)}px`, height: `${Math.round(Math.max(0, bottom - top))}px` });
    const M = 14;
    const w = Math.min(isWide() ? 340 : 380, vw - 2 * M);
    card.style.width = `${w}px`;
    const ch = card.offsetHeight;
    let y;
    if (bottom + 12 + ch <= vh - M) y = bottom + 12;
    else if (top - 12 - ch >= M) y = top - 12 - ch;
    else y = vh - M - ch; // a tall element: the card sits at the bottom, over it
    const cx = r.left + r.width / 2;
    const x = Math.max(M, Math.min(vw - M - w, cx - w / 2));
    card.style.left = `${Math.round(x)}px`;
    card.style.top = `${Math.round(Math.max(M, y))}px`;
  };
  const onMove = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(place);
  };

  async function show(n) {
    i = n;
    const s = steps[i];
    count.textContent = TOUR_UI.step(i + 1, steps.length);
    title.textContent = s.title;
    text.textContent = s.text;
    [...dots.children].forEach((d, k) => d.classList.toggle("is-on", k === i));
    const last = i === steps.length - 1;
    next.textContent = last ? TOUR_UI.done : TOUR_UI.next;
    skip.hidden = last;
    card.dataset.step = String(i + 1);
    layer.classList.remove("is-in");
    const el = target();
    const r = el.getBoundingClientRect();
    const topSafe = isWide() ? 8 : 64; // the phone's sticky top bar and the nav pill cover the edges
    const botSafe = isWide() ? 8 : 100;
    if (r.top < topSafe || r.bottom > window.innerHeight - botSafe) {
      el.scrollIntoView({ block: r.height > window.innerHeight / 2 ? "start" : "center", behavior: reducedMotion() ? "auto" : "smooth" });
      await sleep(reducedMotion() ? 30 : 380);
    }
    if (closed) return;
    place();
    layer.classList.add("is-in");
    next.focus({ preventScroll: true });
  }

  const onKey = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      end();
    } else if (e.key === "Tab") {
      e.preventDefault();
      e.stopPropagation();
      const f = [skip, next].filter((b) => !b.hidden);
      const at = f.indexOf(document.activeElement);
      f[(at + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  };
  next.addEventListener("click", () => (i < steps.length - 1 ? show(i + 1) : end()));
  skip.addEventListener("click", () => end());

  let closed = false;
  function end() {
    if (closed) return;
    closed = true;
    active = null;
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("scroll", onMove, true);
    window.removeEventListener("resize", onMove);
    unregister();
    layer.classList.remove("is-in");
    document.documentElement.classList.remove("has-tour");
    if (reducedMotion()) layer.remove();
    else setTimeout(() => layer.remove(), 200);
    if (back && back.isConnected && back !== document.body) back.focus({ preventScroll: true });
  }

  window.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", onMove, true);
  window.addEventListener("resize", onMove);
  const unregister = registerCloser(end); // a route change ends it
  document.body.append(layer);
  document.documentElement.classList.add("has-tour");
  active = { screen, end };
  show(0);
}

/** The tour that is running now ({screen, end}) or null (tests). */
export const activeTour = () => active;
