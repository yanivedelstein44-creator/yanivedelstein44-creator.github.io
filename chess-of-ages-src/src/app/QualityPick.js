/**
 * בחירת איכות גרפיקה בהפעלה הראשונה (הסקיל: גבוהה כברירת מחדל, והשחקן יכול להוריד ל-בינונית / נמוכה).
 * ההמלצה משלבת: דגם הטלפון ושם השבב הגרפי (לתצוגה ולרמז), זיכרון ומספר ליבות, ומדידת קצב פריימים של כ-3 שניות
 * בזמן שהמשחק רץ באיכות גבוהה. בחירה באחת האפשרויות מחילה אותה מיד על הסצנה שמאחור (תצוגה מקדימה חיה).
 * אפשר לשנות בכל רגע בהגדרות. נשאל פעם אחת (settings.qualityAsked).
 */
import { h } from '../ui/UI.js';
import { icon } from '../ui/icons.js';
import { tn } from '../ui/i18n.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** דגם הטלפון (Android) — מהדפדפן אם הוא מוסר, אחרת מה-User-Agent */
export async function deviceModel() {
  try {
    const hv = await navigator.userAgentData?.getHighEntropyValues?.(['model']);
    if (hv?.model) return hv.model;
  } catch { /* לא נתמך */ }
  const m = /Android [\d.]+;\s*([^;)]+?)(?:\s+Build\/[^;)]*)?[;)]/.exec(navigator.userAgent || '');
  return m && m[1] !== 'K' ? m[1].trim() : '';
}

const MODEL_NAMES = [[/^SM-S92[18]/, 'Galaxy S24'], [/^SM-S91[168]/, 'Galaxy S23'], [/^SM-S90[168]/, 'Galaxy S22'], [/^SM-A5[0-9]/, 'Galaxy A5x'], [/^SM-A3[0-9]/, 'Galaxy A3x'], [/^SM-A[0-2][0-9]/, 'Galaxy A'], [/^Pixel/, '']];
function prettyModel(m) {
  if (!m) return '';
  if (/^SM-S928/.test(m)) return 'Galaxy S24 Ultra';
  if (/^SM-S918/.test(m)) return 'Galaxy S23 Ultra';
  for (const [re, name] of MODEL_NAMES) if (re.test(m)) return name || m;
  return m;
}

/** שם השבב הגרפי, מקוצר (Adreno 750 / Mali-G715 / Apple GPU) */
export function gpuName(renderer) {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const m = /(Adreno[^,()]*\d+|Mali-[A-Z]?\d+[^,()]*|PowerVR[^,()]*|Xclipse[^,()]*\d+|Immortalis[^,()]*|Apple GPU|Intel[^,()]*|NVIDIA[^,()]*|SwiftShader)/i.exec(raw || '');
    if (m) return m[1].replace(/\s*\(TM\)\s*/gi, ' ').replace(/\s+/g, ' ').trim();
    if (/llvmpipe|softpipe/i.test(raw || '')) return 'Software';
    const inner = /^ANGLE \(([^,]+),\s*([^,(]+)/.exec(raw || ''); // ANGLE (Vendor, GPU name, ...)
    return (inner ? inner[2] : raw || '').trim().slice(0, 28);
  } catch { return ''; }
}

/** רמז לפי שם השבב: +1 לשבב חזק, -1 לחלש, 0 לא ידוע */
function gpuHint(g) {
  const ad = /Adreno\D*(\d{3})/i.exec(g);
  if (ad) { const n = +ad[1]; return n >= 730 ? 1 : n >= 640 ? 0 : -1; }
  const ma = /Mali-G(\d+)/i.exec(g);
  if (ma) { const n = +ma[1]; return n >= 710 ? 1 : n >= 68 && n < 100 ? 0 : n >= 610 ? 0 : -1; }
  if (/Immortalis|Xclipse|Apple GPU|NVIDIA/i.test(g)) return 1;
  if (/PowerVR|SwiftShader|Software/i.test(g)) return -1;
  return 0;
}

/** מדידת קצב פריימים ממוצע בזמן ריצה רגילה (באיכות הנוכחית) */
async function measureFps(ms = 3000) {
  return new Promise((resolve) => {
    let frames = 0, start = 0;
    const tick = (now) => {
      if (!start) start = now;
      frames++;
      if (now - start < ms) requestAnimationFrame(tick); else resolve((frames - 1) / ((now - start) / 1000));
    };
    requestAnimationFrame(tick);
  });
}

export function recommend({ fps, mem, cores, hint }) {
  let score = 0;
  score += fps >= 52 ? 2 : fps >= 38 ? 1 : fps >= 26 ? 0 : -2;
  score += mem >= 8 ? 1 : mem && mem <= 3 ? -1 : 0;
  score += cores >= 8 ? 0 : cores && cores <= 4 ? -1 : 0;
  score += hint;
  return score >= 2 ? 'high' : score >= 0 ? 'medium' : 'low';
}

/** נקרא אחרי הפתיחה. שואל פעם אחת, כשאין חלון פתוח */
export async function maybeAskQuality(app) {
  const st = app.store.get('settings') || {};
  if (st.qualityAsked) return;
  for (let i = 0; i < 120 && (app.ui.modals.length || app.busy || document.hidden); i++) await sleep(500);
  if (app.ui.modals.length) return; // ננסה בהפעלה הבאה
  const prev = app.sm.quality.mode;
  app.sm.quality.mode = 'measure'; // בלי ירידה אוטומטית בזמן המדידה
  app.sm.setQuality('high');
  const fps = await measureFps(3000);
  const gpu = gpuName(app.sm.renderer), model = prettyModel(await deviceModel());
  const rec = recommend({ fps, mem: navigator.deviceMemory || 0, cores: navigator.hardwareConcurrency || 0, hint: gpuHint(gpu) });
  app.sm.quality.mode = prev;
  let pick = rec;
  const OPTS = [
    ['high', 'sparkle', tn('גבוהה', 'High'), tn('צללים ופרטים מלאים, הכי יפה', 'Full shadows and detail, the prettiest')],
    ['medium', 'palette', tn('בינונית', 'Medium'), tn('צללים קלים ופחות חלקיקים, חלק יותר', 'Lighter shadows, fewer particles, smoother')],
    ['low', 'bolt', tn('נמוכה', 'Low'), tn('בלי צללים, הכי חסכוני בסוללה', 'No shadows, easiest on the battery')],
  ];
  const btns = OPTS.map(([id, ic, name, desc]) => h('button', { class: 'qp-opt', role: 'radio', 'aria-checked': String(id === pick), onclick: () => choose(id) },
    h('span', { class: 'qp-ic', 'aria-hidden': 'true' }, icon(ic, { size: 26 })),
    h('span', {}, h('b', {}, name), h('small', {}, desc)),
    id === rec ? h('span', { class: 'qp-rec' }, tn('מומלץ', 'Recommended')) : h('span', {})));
  function choose(id) {
    pick = id;
    btns.forEach((b, i) => b.setAttribute('aria-checked', String(OPTS[i][0] === id)));
    app.sound.ui?.();
    app.sm.setQuality(id); // תצוגה מקדימה חיה
  }
  // תצוגה בלבד: "Software" הוא מונח טכני — לשחקן מציגים ניסוח מובן (ההמלצה עצמה לא משתנה)
  const gpuLabel = gpu === 'Software' ? tn('עיבוד גרפי בסיסי', 'Basic graphics') : gpu;
  const dev = [model, gpuLabel].filter(Boolean).join(' · ');
  const body = h('div', { class: 'qpick' },
    dev ? h('div', { class: 'qp-dev' }, icon('device', { size: 18 }), h('span', {}, `${tn('זיהינו', 'Detected')}: `, h('b', {}, dev))) : null,
    h('div', { class: 'qp-list', role: 'radiogroup', 'aria-label': tn('איכות גרפיקה', 'Graphics quality') }, ...btns),
    h('p', { class: 'qp-note' }, tn('אפשר לשנות בכל רגע בהגדרות.', 'You can change this anytime in Settings.')));
  app.sm.setQuality(rec);
  const save = () => {
    app.store.setSetting('qualityAsked', true);
    app.store.setSetting('quality', pick);
    app.applyQuality();
  };
  app.ui.modal({ title: tn('איכות גרפיקה', 'Graphics quality'), titleIcon: 'palette', body, center: true, onClose: save,
    actions: [{ label: tn('אישור', 'OK'), icon: 'check', primary: true, onClick: (c) => { c.close(); } }] });
}
