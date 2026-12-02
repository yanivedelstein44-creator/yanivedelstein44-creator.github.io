// "התראות לטלפון" settings card (1.0.15, SPEC §6.18). Off by default.
// Phone: the switch asks for notification permission, subscribes this device to Web Push with the PC's public key
// (status.push_public_key) and adds the subscription to the shared `alerts` file; off removes it. The program window
// has the same card without a subscription: the program shows Windows notifications itself.
import { h } from "../dom.js";
import { app, pcState, onLive } from "../state.js";
import { clock } from "../format.js";
import { installState } from "../installPrompt.js";
import { infoButton } from "./infoButton.js";
import { toast } from "./toast.js";
import {
  ALERTS_NAME,
  ALERT_KINDS,
  KIND_HE,
  SUPPORT_HE,
  normalizeAlertsDoc,
  pushSupport,
  subscriptionEntry,
  withSubscription,
  withoutSubscription,
  hasEndpoint,
  b64urlToBytes,
  sameKey,
} from "../alerts.js";

const DEMO_KEY = "sc.demo.push";
const DEMO_ENDPOINT = "https://push.demo.invalid/co-trade/1";
const iso = (t) => new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
const fail = (message_he) => Object.assign(new Error(message_he), { message_he });

function support() {
  const w = typeof window !== "undefined" ? window : {};
  return pushSupport({
    desktop: app.mode.desktop,
    demo: app.mode.demo,
    kind: installState().kind,
    hasSW: typeof navigator !== "undefined" && "serviceWorker" in navigator,
    hasPush: "PushManager" in w,
    hasNotification: "Notification" in w,
    permission: "Notification" in w ? Notification.permission : "default",
    publicKey: app.status?.push_public_key || null,
  });
}

async function registration() {
  const ready = navigator.serviceWorker.ready;
  const reg = await Promise.race([ready, new Promise((r) => setTimeout(() => r(null), 10000))]);
  if (!reg || !reg.pushManager) throw fail("שירות הרקע של האפליקציה לא פעיל. פתח את האפליקציה שהותקנה ונסה שוב");
  return reg;
}

/** This device's current push endpoint, or null. */
async function currentEndpoint() {
  if (app.mode.demo) {
    try {
      return sessionStorage.getItem(DEMO_KEY) ? DEMO_ENDPOINT : null;
    } catch {
      return null;
    }
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
    return sub ? sub.endpoint : null;
  } catch {
    return null;
  }
}

async function subscribeHere() {
  if (app.mode.demo) {
    try {
      sessionStorage.setItem(DEMO_KEY, "1");
    } catch {
      /* ignore */
    }
    return subscriptionEntry({ endpoint: DEMO_ENDPOINT, keys: { p256dh: "demo", auth: "demo" } }, { now: clock.now(), ua: navigator.userAgent });
  }
  const key = app.status?.push_public_key;
  if (!key) throw fail(SUPPORT_HE.nokey);
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw fail(perm === "denied" ? SUPPORT_HE.denied : "לא אושרו התראות. אפשר לנסות שוב");
  const reg = await registration();
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options && sub.options.applicationServerKey && !sameKey(sub.options.applicationServerKey, key)) {
    await sub.unsubscribe().catch(() => {}); // made with another key (the PC made a new pair): subscribe again
    sub = null;
  }
  if (!sub) {
    try {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlToBytes(key) });
    } catch {
      throw fail("הרישום להתראות נכשל. בדוק שיש חיבור לאינטרנט ונסה שוב");
    }
  }
  return subscriptionEntry(sub.toJSON(), { now: clock.now(), ua: navigator.userAgent });
}

async function unsubscribeHere() {
  if (app.mode.demo) {
    try {
      sessionStorage.removeItem(DEMO_KEY);
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
    if (sub) await sub.unsubscribe();
  } catch {
    /* the shared file is what the PC reads; a stale browser subscription does no harm */
  }
}

const readDoc = async () => normalizeAlertsDoc(await app.adapter.getShared(ALERTS_NAME));

async function writeDoc(doc) {
  try {
    return normalizeAlertsDoc(await app.adapter.putShared(ALERTS_NAME, doc));
  } catch (e) {
    throw fail(e?.message_he || "השמירה נכשלה, נסה שוב");
  }
}

/** @param {{toggle: Function}} deps  the settings screen's switch (passed in to keep the modules acyclic) */
export function alertsCard({ toggle }) {
  const desktop = app.mode.desktop;
  let doc = normalizeAlertsDoc(null);
  let endpoint = null;
  let loaded = false;
  let busy = false; // a switch is saving: the live status repaint leaves the switches alone meanwhile
  const sup = () => support();
  const isOn = () => (desktop ? doc.enabled : doc.enabled && hasEndpoint(doc, endpoint));

  const state = h("p", { class: "field__help", role: "status", "data-testid": "alerts-state" }, "טוען…");
  const main = toggle({
    id: "alerts-on",
    checked: false,
    label: desktop ? "התראות על המניות במעקב" : "התראות בטלפון הזה",
    errorMsg: "השינוי לא נשמר",
    onChange: (v) => guard(async () => {
      if (desktop) {
        doc = await writeDoc({ ...(await readDoc()), enabled: v });
      } else if (v) {
        const entry = await subscribeHere();
        endpoint = entry.endpoint;
        doc = await writeDoc(withSubscription(await readDoc(), entry));
        toast("ההתראות הופעלו בטלפון הזה");
      } else {
        const ep = endpoint || (await currentEndpoint());
        doc = await writeDoc(withoutSubscription(await readDoc(), ep));
        await unsubscribeHere();
        endpoint = null;
        toast("ההתראות כובו בטלפון הזה");
      }
    }),
  });
  async function guard(fn) {
    busy = true;
    try {
      await fn();
    } finally {
      busy = false;
      paint();
    }
  }
  const kindSwitches = ALERT_KINDS.map((k) => {
    const sw = toggle({
      id: `alerts-kind-${k}`,
      checked: true,
      label: KIND_HE[k],
      onChange: (v) =>
        guard(async () => {
          const cur = await readDoc();
          doc = await writeDoc({ ...cur, kinds: { ...cur.kinds, [k]: v } });
        }),
    });
    sw.dataset.testid = `alerts-kind-${k}`;
    return { k, sw, row: h("div", { class: "switchrow switchrow--sub" }, h("label", { for: `alerts-kind-${k}` }, KIND_HE[k]), sw) };
  });
  main.dataset.testid = "alerts-switch";
  const kinds = h("div", { class: "alerts-kinds", "data-testid": "alerts-kinds" }, h("p", { class: "alerts-kinds__title" }, "על מה להתריע"), ...kindSwitches.map((x) => x.row));

  const testBtn = h("button", { class: "btn btn--secondary btn--pill", type: "button", "data-testid": "alerts-test" }, "שלח התראת בדיקה");
  testBtn.addEventListener("click", async () => {
    testBtn.disabled = true;
    try {
      doc = await writeDoc({ ...(await readDoc()), test_at: iso(clock.now()) });
      toast(desktop ? "ההתראה תופיע בעוד רגע ליד השעון, וגם בטלפונים הרשומים" : "הבקשה נשלחה למחשב. ההתראה תגיע בתוך דקה בערך", { ms: 4000 });
    } catch (e) {
      toast(e.message_he || "השליחה נכשלה");
    }
    paint();
  });

  function paint() {
    const s = sup();
    const on = isOn();
    if (!busy) {
      main.setAttribute("aria-checked", String(on));
      for (const { k, sw } of kindSwitches) sw.setAttribute("aria-checked", String(doc.kinds[k] !== false));
    }
    const phones = doc.subscriptions.length;
    const offline = pcState(app.status).kind === "offline";
    let text;
    if (!loaded) text = "טוען…";
    else if (!s.ok && s.reason !== "desktop") text = SUPPORT_HE[s.reason] || SUPPORT_HE.unsupported;
    else if (desktop) text = doc.enabled ? `פועל: התוכנה בודקת את המניות במעקב כל 5 דקות בזמן המסחר בארה״ב ומציגה התראה ליד השעון.${phones ? ` ${phones === 1 ? "טלפון אחד רשום" : `${phones} טלפונים רשומים`} לקבלת ההתראות.` : " עוד אין טלפון רשום: מדליקים בהגדרות של האפליקציה בטלפון."}` : "כבוי. אפשר להדליק כאן או בהגדרות של האפליקציה בטלפון.";
    else if (on) text = `הטלפון הזה רשום להתראות${phones > 1 ? ` (${phones} מכשירים רשומים)` : ""}.${s.reason === "demo" ? " במצב הדגמה לא נשלחות התראות אמיתיות." : ""}`;
    else text = s.reason === "demo" ? "כבוי. במצב הדגמה אפשר לנסות את המתג, בלי התראות אמיתיות." : "כבוי בטלפון הזה.";
    if (loaded && on && !app.watch.length) text += " אין עדיין מניות במעקב: מוסיפים מניה מהכרטיס שלה (״הוסף למעקב״).";
    if (loaded && on && offline && !desktop) text += " המחשב לא מחובר כרגע, ההתראות יתחדשו כשיתחבר.";
    state.textContent = text;
    const blocked = !loaded || (!s.ok && s.reason !== "desktop");
    main.disabled = blocked && !on;
    kinds.hidden = !on;
    testBtn.disabled = !loaded || !on || (!desktop && offline);
  }

  (async () => {
    try {
      [doc, endpoint] = await Promise.all([readDoc(), desktop ? null : currentEndpoint()]);
    } catch {
      /* no shared file yet: the defaults (off) */
    }
    loaded = true;
    paint();
  })();
  onLive(state, "status", paint);

  const info = infoButton("alerts");
  return h(
    "section",
    { class: "card block", "data-testid": "alerts-card" },
    h("h2", { class: "block__kicker block__kicker--row" }, h("span", {}, "התראות לטלפון"), info),
    h(
      "p",
      { class: "field__help" },
      desktop
        ? "כשמניה במעקב נכנסת לטווח הקנייה של התוכנית, פורצת, יורדת לסטופ או מגיעה ליעד, התוכנה מציגה התראה ליד השעון ושולחת אותה לטלפונים הרשומים. בודקת כל 5 דקות בזמן המסחר בארה״ב, ופעם אחת אחרי הסגירה."
        : "כשמניה במעקב נכנסת לטווח הקנייה של התוכנית, פורצת, יורדת לסטופ או מגיעה ליעד, התוכנה במחשב שולחת לטלפון התראה. בודקת כל 5 דקות בזמן המסחר בארה״ב, ופעם אחת אחרי הסגירה."
    ),
    h("div", { class: "switchrow" }, h("label", { for: "alerts-on" }, desktop ? "התראות על המניות במעקב" : "התראות בטלפון הזה"), main),
    state,
    kinds,
    h("div", { class: "block__actions" }, testBtn),
    h("p", { class: "field__help" }, "כל התראה פעם אחת ביום לכל מניה וסוג. ההתראה מתארת מה המחיר עשה מול התוכנית, ואינה ייעוץ השקעות.")
  );
}
