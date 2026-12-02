// Phone alerts (1.0.15, SPEC §6.18): the shared `alerts` file, this device's Web Push subscription and the log
// latest/alerts.json. DOM-free (node tests import it); the settings card is components/alertsCard.js.

import { nyToday } from "./format.js";

export const ALERTS_NAME = "alerts";
export const ALERT_KINDS = ["buy_zone", "breakout", "stop", "target"];
export const KIND_HE = { buy_zone: "כניסה לטווח הקנייה", breakout: "פריצה מעל מחיר הקנייה", stop: "ירידה לסטופ", target: "הגעה ליעד 1 או 2" };
export const KIND_SHORT_HE = { buy_zone: "טווח קנייה", breakout: "פריצה", stop: "סטופ", target: "יעד" };
export const KIND_TONE = { buy_zone: "ok", breakout: "info", stop: "danger", target: "ok" };
export const MAX_SUBS = 10;

const iso = (t) => new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");

/** The shared document with its defaults (off; every kind on). Junk subscriptions are dropped. */
export function normalizeAlertsDoc(raw) {
  const d = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const k = d.kinds && typeof d.kinds === "object" ? d.kinds : {};
  const subs = (Array.isArray(d.subscriptions) ? d.subscriptions : []).filter(
    (s) => s && typeof s === "object" && typeof s.endpoint === "string" && /^https:\/\//.test(s.endpoint) && s.keys && typeof s.keys.p256dh === "string" && typeof s.keys.auth === "string"
  );
  return {
    schema: 1,
    updated_at: d.updated_at || null,
    enabled: d.enabled === true,
    kinds: Object.fromEntries(ALERT_KINDS.map((x) => [x, k[x] !== false])),
    subscriptions: subs.slice(0, MAX_SUBS),
    test_at: typeof d.test_at === "string" ? d.test_at : null,
  };
}

/** A short, non-identifying device label ("Android · Chrome"). */
export function deviceLabel(ua = "") {
  const s = String(ua);
  const os = /Android/.test(s) ? "Android" : /iPhone|iPad/.test(s) ? "iPhone" : /Windows/.test(s) ? "Windows" : /Mac/.test(s) ? "Mac" : "מכשיר";
  const br = /SamsungBrowser/.test(s) ? "Samsung Internet" : /EdgA?\//.test(s) ? "Edge" : /Firefox\//.test(s) ? "Firefox" : /Chrome\//.test(s) ? "Chrome" : /Safari\//.test(s) ? "Safari" : "";
  return br ? `${os} · ${br}` : os;
}

/** PushSubscription.toJSON() -> the shared entry. */
export function subscriptionEntry(json, { now, ua, id } = {}) {
  return {
    id: id || `sub-${Math.random().toString(36).slice(2, 10)}`,
    endpoint: String(json?.endpoint || ""),
    keys: { p256dh: String(json?.keys?.p256dh || ""), auth: String(json?.keys?.auth || "") },
    device: deviceLabel(ua),
    created_at: iso(now ?? Date.now()),
  };
}

/** NEW doc: this device's subscription added (replacing any copy with the same endpoint) and alerts on. */
export function withSubscription(doc, entry) {
  const d = normalizeAlertsDoc(doc);
  const subs = [entry, ...d.subscriptions.filter((s) => s.endpoint !== entry.endpoint)].slice(0, MAX_SUBS);
  return { ...d, enabled: true, subscriptions: subs };
}

/** NEW doc: this device's subscription removed; with no phone left the alerts go off (the PC stops checking). */
export function withoutSubscription(doc, endpoint) {
  const d = normalizeAlertsDoc(doc);
  const subs = d.subscriptions.filter((s) => s.endpoint !== endpoint);
  return { ...d, subscriptions: subs, enabled: subs.length ? d.enabled : false };
}

export const hasEndpoint = (doc, endpoint) => !!endpoint && normalizeAlertsDoc(doc).subscriptions.some((s) => s.endpoint === endpoint);

/** base64url (VAPID public key) -> Uint8Array for pushManager.subscribe. */
export function b64urlToBytes(s) {
  const b64 = String(s || "").replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (String(s || "").length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export const sameKey = (buf, b64) => {
  if (!buf) return false;
  const a = new Uint8Array(buf);
  const b = b64urlToBytes(b64);
  return a.length === b.length && a.every((x, i) => x === b[i]);
};

/**
 * Can this phone get alerts? {ok, reason}: reason "desktop" (the program window: Windows notifications), "shell"
 * (the Android WebView app), "unsupported" (no service worker / Push API), "nokey" (the program on the PC is older
 * than 1.0.15), "denied" (notifications blocked for the site), "demo".
 */
export function pushSupport({ desktop = false, demo = false, kind = "", hasSW = false, hasPush = false, hasNotification = false, permission = "default", publicKey = null } = {}) {
  if (desktop) return { ok: false, reason: "desktop" };
  if (kind === "shell") return { ok: false, reason: "shell" };
  if (demo) return { ok: true, reason: "demo" };
  if (!hasSW || !hasPush || !hasNotification) return { ok: false, reason: "unsupported" };
  if (!publicKey) return { ok: false, reason: "nokey" };
  if (permission === "denied") return { ok: false, reason: "denied" };
  return { ok: true, reason: "" };
}

export const SUPPORT_HE = {
  shell: "באפליקציית האנדרואיד אין התראות. כדי לקבל התראות, פתח את האפליקציה שהותקנה מ-Chrome (״התקן את האפליקציה״ בהגדרות) והדלק כאן.",
  unsupported: "הדפדפן הזה לא תומך בהתראות. התראות עובדות באפליקציה שהותקנה מ-Chrome באנדרואיד.",
  nokey: "התוכנה במחשב עוד לא שולחת התראות. היא תתחיל אחרי העדכון לגרסה 1.0.15.",
  denied: "ההתראות חסומות לאתר הזה. אפשר לאשר אותן בהגדרות האתר ב-Chrome (סמל המנעול ליד הכתובת) ואז לנסות שוב.",
};

/** The log's alerts of the New York trading day of `now`, newest first. */
export function todaysAlerts(log, now) {
  const items = Array.isArray(log?.alerts) ? log.alerts : [];
  const day = nyToday(now);
  return items
    .filter((a) => a && typeof a.symbol === "string" && typeof a.at === "string" && nyToday(Date.parse(a.at)) === day)
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/** The symbol a notification click opens: `#/home?stock=NVDA` (or a bare symbol); null otherwise. */
export function stockFromHash(hash) {
  const m = /[?&]stock=([A-Za-z0-9.\-_]{1,15})(?:&|$)/.exec(String(hash || ""));
  return m ? m[1].toUpperCase() : null;
}
