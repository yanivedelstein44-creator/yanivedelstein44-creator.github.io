// FixtureAdapter (?demo=1): reads ../fixtures/demo/ (serve the repo root), simulates an online PC and a fake scan.
// With ?demo=1&desktop=1 it also installs a mock window.pywebview.api so the desktop-only screens can be viewed.
import { clock, versionAtLeast } from "../format.js";

const BASE = new URL("../../../fixtures/demo/", import.meta.url);
const DEMO_NOW = Date.parse("2026-11-12T17:40:00Z"); // just after the fixture's last heartbeat -> stable screenshots
const SCAN_MS = 6000;
const STEPS = ["capturing", "enriching", "scoring", "report", "saving", "uploading"];
const PORTFOLIO_MS = 5000; // 1.0.12: a fake screenshot analysis (?portfolio=none: no analysis yet; ?portfoliofail=1: it fails)
const PORTFOLIO_STEPS = ["reading", "scoring", "writing"];
const FUND_MS = 14000; // 1.0.15 "הקרן": a fake run (?fund=none: no report yet; ?fundfail=1: it fails)
const FUND_PLAN = [["queued", 0.05], ["choosing", 0.12], ["research", 0.42, 7], ["red_team", 0.72, 7], ["plan", 0.8], ["risk", 0.88], ["writing", 1]];
const iso = (t) => new Date(t).toISOString().replace(/\.\d+Z$/, "Z");

export class FixtureAdapter {
  kind = "fixture";
  stale = null;
  isPaired = true;

  constructor() {
    clock.offset = DEMO_NOW - Date.now();
    this.scan = null;
    this.lastScanAt = null;
    this.scannedAt = {}; // category id -> ISO, bumped by fake scans
    this.cmdSeq = 1;
  }

  async _json(path) {
    const res = await fetch(new URL(path, BASE), { cache: "no-store" });
    if (!res.ok) throw Object.assign(new Error(`fixture ${path}: ${res.status}`), { code: "notfound", message_he: "לא נמצא (נתוני דמו)" });
    return res.json();
  }

  _tick() {
    if (this.scan && Date.now() - this.scan.t0 >= SCAN_MS) {
      const done = clock.now();
      this.lastScanAt = iso(done);
      for (const id of this.scan.ids) this.scannedAt[id] = iso(done);
      this.scan = null;
    }
  }

  async getStatus() {
    const base = await this._json("status.json");
    this._tick();
    // ?pcoffline=1: the PC's last heartbeat was two hours ago (the phone shows it offline)
    const offline = new URLSearchParams(location.search).get("pcoffline") === "1";
    const out = { ...base, heartbeat_at: iso(clock.now() - (offline ? 2 * 3600 * 1000 : 0)), local_only: new URLSearchParams(location.search).get("localonly") === "1", queued: 0 };
    if (this.lastScanAt) out.last_scan_at = this.lastScanAt;
    // 1.0.9: the program's own update; ?pcupdate=waiting shows a downloaded version that waits for the PC to be idle
    const upd = new URLSearchParams(location.search).get("pcupdate");
    // ?pcver=1.0.10: an older program on the PC (the phone then asks to update it before "התיק שלי")
    out.app_version = new URLSearchParams(location.search).get("pcver") || "1.0.15";
    out.update = upd === "waiting" ? { state: "waiting", version: "1.0.13", checked_at: iso(clock.now() - 60 * 1000) } : { state: "none", version: null, checked_at: iso(this.updateAskedAt || clock.now() - 6 * 60 * 1000) };
    // 1.0.15: the PC's Web Push key (phone alerts, SPEC §6.18); ?pcver=1.0.14 has none
    const pcver = new URLSearchParams(location.search).get("pcver");
    if (!pcver || versionAtLeast(pcver, "1.0.15")) out.push_public_key = "BDemoKeyOnlyForTheDemoModeXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX";
    const pf = this._portfolioStatus();
    if (pf) out.portfolio = pf;
    const fd = this._fundStatus();
    if (fd) out.fund = fd;
    if (this.scan) {
      const { ids, t0, id } = this.scan;
      const total = ids.length;
      const p = Math.min(0.999, (Date.now() - t0) / SCAN_MS) * total;
      const done = Math.floor(p);
      out.state = "scanning";
      out.current = {
        command_id: id,
        categories: ids,
        done,
        total,
        step: STEPS[Math.min(STEPS.length - 1, Math.floor((p - done) * STEPS.length))],
        category: ids[Math.min(done, total - 1)],
        started_at: iso(clock.now() - (Date.now() - t0)),
      };
    }
    return out;
  }

  async getIndex() {
    const idx = await this._json("latest/index.json");
    this._tick();
    idx.categories = idx.categories.map((c) => (this.scannedAt[c.id] ? { ...c, scanned_at: this.scannedAt[c.id] } : c));
    if (this.lastScanAt) idx.updated_at = this.lastScanAt;
    return idx;
  }
  async getCategory(id) {
    const c = await this._json(`latest/${id}.json`);
    if (this.scannedAt[id]) c.scanned_at = this.scannedAt[id];
    return c;
  }
  getCombined() {
    return this._json("latest/combined.json");
  }
  getHistoryIndex() {
    return this._json("history/index.json");
  }
  /** ?market=weak: the demo market turned weak with live bottom signals (stage 2 with ?bottom=2), for screens and tests. */
  async getMarket() {
    const doc = await this._json("latest/market.json");
    const q = new URLSearchParams(location.search);
    if (q.get("market") === "weak" && doc.regime) {
      doc.regime = { ...doc.regime, state: "weak", label_he: "שוק חלש", size_mult: 0.25, spx_above_sma200: false, spx_above_sma50: false, vix: 31.4, vix_level: "high", reasons_he: ["S&P 500 מתחת לממוצע של 200 יום", "S&P 500 מתחת לממוצע של 50 יום", "VIX 31.4 (מדד הפחד): גבוה", "3 מתוך 11 סקטורים מעל הממוצע של 50 יום"] };
      if (doc.bottom) {
        const stage2 = q.get("bottom") === "2";
        const on = new Set(stage2 ? ["dd10", "vix30", "vix_rev", "ftd"] : ["dd10", "rsi30", "vix30", "vix_inv"]);
        const now = { dd10: { drawdown: -12.4 }, dd20: { drawdown: -12.4 }, rsi30: { rsi: stage2 ? 44.1 : 27.8 }, vix30: { vix: 31.4 }, vix_inv: { ratio: 1.08, vix: 31.4, vix3m: 29.1 }, vix_rev: stage2 ? { vix: 25.1, peak: 38.6, peak_date: "2026-11-04", from_peak: -35.0 } : { vix: 31.4, peak: 33.0, peak_date: "2026-11-10", from_peak: -4.8 }, ftd: stage2 ? { in_correction: true, attempt_day: null, date: "2026-11-11", gain: 1.6, day: 5 } : { in_correction: true, attempt_day: 2, date: null, gain: null, day: null } };
        doc.bottom = { ...doc.bottom, stage: stage2 ? 2 : 1, spx: { ...doc.bottom.spx, drawdown: -12.4 }, signals: doc.bottom.signals.map((sg) => ({ ...sg, active: on.has(sg.id), now: now[sg.id] || sg.now })) };
      }
    }
    return doc;
  }
  /** 1.0.15: the analysis sheets of the Markets rows; ?analysis=none: an older PC without them. */
  async getMarketAnalysis() {
    if (new URLSearchParams(location.search).get("analysis") === "none") return null;
    return this._json("latest/market_analysis.json");
  }
  /** 1.0.15: how the lists did; ?track=none: no record yet. */
  async getTrackRecord() {
    if (new URLSearchParams(location.search).get("track") === "none") return null;
    return this._json("latest/track_record.json");
  }
  /** 1.0.15 "מה אם": the PC's numbers; ?whatif=none: an empty portfolio (and nothing computed yet). */
  async getWhatIf() {
    if (new URLSearchParams(location.search).get("whatif") === "none") return null;
    return this._json("latest/whatif.json");
  }
  /** 1.0.15: the phone alerts log (SPEC §6.18), demo items of the demo's trading day; ?alertslog=none: none yet. */
  async getAlertsLog() {
    if (new URLSearchParams(location.search).get("alertslog") === "none") return null;
    const at = (h, m, day = "2026-11-12") => `${day}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00Z`;
    const alerts = [
      { symbol: "CRWD", kind: "breakout", price: 774.1, level: 773.396, at: at(17, 25), text_he: "CRWD עברה את מחיר הפריצה · 774.1$ (פריצה מעל 773.4)" },
      { symbol: "META", kind: "buy_zone", price: 511.2, level: 509.8282, at: at(16, 20), text_he: "META נכנסה לטווח הקנייה · 511.2$ (טווח 509.8-512.6)" },
      { symbol: "ADBE", kind: "stop", price: 106.7, level: 106.7798, at: at(15, 5), text_he: "ADBE ירדה לסטופ · 106.7$ (סטופ 106.8)" },
      { symbol: "UNH", kind: "target", tp: 1, price: 227.4, level: 227.1872, at: at(20, 55, "2026-11-11"), text_he: "UNH הגיעה ליעד 1 · 227.4$ (יעד 227.2)" },
    ];
    return { schema: 1, updated_at: alerts[0].at, alerts };
  }
  getHistoryIndexFor(date) {
    return this._json(`history/${date}/index.json`);
  }
  getHistoryCategory(date, id) {
    return this._json(`history/${date}/${id}.json`);
  }
  getHistoryCombined(date) {
    return this._json(`history/${date}/combined.json`);
  }
  async getImageUrl(path) {
    return new URL(path, BASE).href;
  }
  /* ---------- 1.0.12 "התיק שלי" ---------- */
  _portfolioStatus() {
    const q = new URLSearchParams(location.search);
    const j = this.portfolioJob;
    if (!j) return this.portfolioDone ? { id: this.portfolioDone.id, state: "done", source: "pwa", message_he: null, at: this.portfolioDone.at, count: 5, analyzed: 4 } : null;
    const f = (Date.now() - j.t0) / PORTFOLIO_MS;
    if (f >= 1) {
      this.portfolioJob = null;
      if (q.get("portfoliofail") === "1") return { id: j.id, state: "error", source: "pwa", message_he: "לא זיהיתי בתמונה טבלת אחזקות. צלם את מסך התיק כך שהשמות והכמויות ייראו", at: iso(clock.now()) };
      this.portfolioDone = { id: j.id, at: iso(clock.now()) };
      return this._portfolioStatus();
    }
    const state = f < 0.2 ? "queued" : PORTFOLIO_STEPS[Math.min(2, Math.floor(((f - 0.2) / 0.8) * 3))];
    return { id: j.id, state, source: "pwa", message_he: null, at: iso(clock.now()) };
  }
  async getPortfolio() {
    if (new URLSearchParams(location.search).get("portfolio") === "none" && !this.portfolioDone) return null;
    const doc = await this._json("latest/portfolio.json");
    return this.portfolioDone ? { ...doc, id: this.portfolioDone.id, analyzed_at: this.portfolioDone.at } : doc;
  }
  async submitPortfolio(image) {
    if (!image || typeof image.b64 !== "string" || !image.b64) throw Object.assign(new Error("bad image"), { message_he: "התמונה לא תקינה" });
    const id = `demo-portfolio-${++this.cmdSeq}`;
    this.portfolioJob = { id, t0: Date.now() };
    return { ok: true, id };
  }
  /* ---------- 1.0.15 "הקרן" ---------- */
  _fundStatus() {
    const q = new URLSearchParams(location.search);
    const j = this.fundJob;
    if (!j) return this.fundDone ? { id: this.fundDone.id, state: "done", source: "pwa", message_he: null, at: this.fundDone.at, started_at: this.fundDone.started_at, proposals: 3, dropped: 4, messages: 15 } : null;
    const f = (Date.now() - j.t0) / FUND_MS;
    const started_at = iso(clock.now() - (Date.now() - j.t0));
    if (f >= 1) {
      this.fundJob = null;
      if (q.get("fundfail") === "1") return { id: j.id, state: "error", source: "pwa", message_he: "נגמרה המכסה של החשבון שמחובר ל-Claude Code. נסה שוב כשהיא מתחדשת", at: iso(clock.now()), started_at };
      this.fundDone = { id: j.id, at: iso(clock.now()), started_at };
      return this._fundStatus();
    }
    let prev = 0;
    for (const [state, until, total] of FUND_PLAN) {
      if (f < until) {
        const done = total ? Math.min(total, Math.floor(((f - prev) / (until - prev)) * (total + 1))) : null;
        return { id: j.id, state, source: "pwa", message_he: null, at: iso(clock.now()), started_at, done, total: total || null };
      }
      prev = until;
    }
    return null;
  }
  /** ?market=weak: the report of a weak market (defense mode: 3 proposals at most, half size, the bottom card). */
  async getFund() {
    const q = new URLSearchParams(location.search);
    if (q.get("fund") === "none" && !this.fundDone) return null;
    const doc = await this._json("latest/fund.json");
    if (this.fundDone) Object.assign(doc, { run_id: this.fundDone.id, at: this.fundDone.at, started_at: this.fundDone.started_at });
    if (q.get("market") === "weak") {
      doc.regime = { ...doc.regime, state: "weak", label_he: "שוק חלש", size_mult: 0.25, reasons_he: ["S&P 500 מתחת לממוצע של 200 יום", "VIX 31.4 (מדד הפחד): גבוה"] };
      doc.defense = true;
      doc.size_mult = 0.5;
      doc.max_proposals = 3;
      doc.bottom = { stage: q.get("bottom") === "2" ? 2 : 1, as_of: "2026-11-12", drawdown: -12.4, active: q.get("bottom") === "2" ? ["dd10", "vix30", "vix_rev", "ftd"] : ["dd10", "rsi30", "vix30", "vix_inv"] };
      doc.proposals = doc.proposals.slice(0, 3).map((p) => (p.size ? { ...p, size: { ...p.size, shares: Math.floor(p.size.shares / 2), value: Math.floor(p.size.shares / 2) * p.plan.entry, risk_usd: Math.floor(p.size.shares / 2) * p.plan.risk_per_share, mult: 0.5 } } : p));
    }
    return doc;
  }
  async runFund() {
    if (this.fundJob) throw Object.assign(new Error("busy"), { message_he: "הקרן כבר רצה. הדוח יגיע בסיום" });
    const id = `demo-fund-${++this.cmdSeq}`;
    this.fundJob = { id, t0: Date.now() };
    return { ok: true, id };
  }
  /** Shared phone <-> PC files (SPEC §4.8), kept in sessionStorage for the demo; `?shared=<name>,…` seeds nothing. */
  async getShared(name) {
    let doc = null;
    try {
      doc = JSON.parse(globalThis.sessionStorage?.getItem(`sc.demo.shared.${name}`) || "null");
    } catch {
      doc = null;
    }
    // 1.0.15 "מה אם": until the demo writes its own copy, the positions are those the fixture's whatif.json computed
    if (!doc && name === "whatif" && new URLSearchParams(location.search).get("whatif") !== "none") {
      const computed = await this._json("latest/whatif.json").catch(() => null);
      if (computed) doc = { schema: 1, updated_at: computed.source_updated_at, positions: computed.positions.map(({ id, symbol, name: n, exchange, yahoo, amount_usd, start_date, start_price, plan, created_at, closed_at }) => ({ id, symbol, name: n, exchange, yahoo, amount_usd, start_date, start_price, plan, created_at, closed_at })) };
    }
    return doc;
  }
  async putShared(name, doc) {
    const stored = { ...doc, schema: doc.schema ?? 1, updated_at: new Date(clock.now()).toISOString().replace(/\.\d{3}Z$/, "Z") };
    try {
      globalThis.sessionStorage?.setItem(`sc.demo.shared.${name}`, JSON.stringify(stored));
    } catch {
      /* private mode */
    }
    return stored;
  }
  async requestUpdate() {
    this.updateAskedAt = clock.now();
    return { ok: true, id: `demo-cmd-${++this.cmdSeq}` };
  }
  async requestScan(ids) {
    const all = (await this.getIndex()).categories.map((c) => c.id);
    const list = !ids || !ids.length || ids.includes("all") ? all : ids;
    const id = `demo-cmd-${++this.cmdSeq}`;
    this.scan = { t0: Date.now(), ids: list, id };
    return { ok: true, id };
  }
}

/* ---------- desktop bridge mock (?demo=1&desktop=1) ---------- */

function fakeQr(seed = 7) {
  const N = 29;
  let x = seed;
  const rnd = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const finder = (r, c) => {
    const f = (r0, c0) => {
      const dr = r - r0;
      const dc = c - c0;
      if (dr < 0 || dc < 0 || dr > 6 || dc > 6) return null;
      const ring = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
      return ring === 3 || ring <= 1;
    };
    return f(0, 0) ?? f(0, N - 7) ?? f(N - 7, 0);
  };
  let cells = "";
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const fin = finder(r, c);
      const on = fin ?? rnd() > 0.52;
      const quiet = (r < 8 && c < 8) || (r < 8 && c > N - 9) || (r > N - 9 && c < 8);
      if (on && (fin === true || (!quiet && fin === null))) cells += `<rect x="${c}" y="${r}" width="1" height="1"/>`;
    }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${N + 4} ${N + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${N + 4}" height="${N + 4}" fill="#fff"/><g fill="#0F1E36">${cells}</g></svg>`;
}

/**
 * Mock of desktop/stockscenter/app/bridge.py for ?demo=1&desktop=1. Test hooks (query or window):
 *   ?token=0 (no desktop token: wizard opens) · ?phonetoken=0 (no phone token) · ?phoneok=0 (phone_token_ok false) · ?persist=0 (secrets_persistent false)
 *   ?syncerror=<text> or window.__mockSyncError (status.sync_error) · window.__mockFail = ["saveSettings", ...] (those methods answer {ok:false})
 *   ?restoring=1 or window.__mockRestoring (status.restoring) · ?updateerror=<text> or window.__mockUpdateError (status.update_error)
 *   ?coderepo=0 (testGitHub: ok, but code_repo_ok false + warning_he) · window.__openedUrls (what openUrl was asked to open).
 */
export function installDesktopMock(adapter) {
  const q = new URLSearchParams(location.search);
  const state = {
    has_github_token: q.get("token") !== "0",
    has_anthropic_key: false,
    has_phone_token: q.get("phonetoken") !== "0",
    phone_token_ok: q.get("phonetoken") === "0" ? null : q.get("phoneok") === "0" ? false : true,
    tv: true,
    settings: {
      github_owner: "yanivedelstein44-creator",
      code_repo: "stockscenter",
      data_repo: "stockscenter-data",
      pwa_url: "https://yanivedelstein44-creator.github.io/stockscenter/",
      atr_mult: 2,
      report_enabled: true,
      claude_code_path: "",
      autostart: true,
      auto_update: true,
      ui_prefs: {},
      categories: [],
    },
  };
  const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));
  let tvLoginUntil = 0;
  // the desktop's getStatus() is the §4.6 object plus local_only, queued and sync_error (null or Hebrew text)
  const baseStatus = adapter.getStatus.bind(adapter);
  const restoring = () => (window.__mockRestoring ?? q.get("restoring") === "1") === true;
  adapter.getStatus = async () => ({
    ...(await baseStatus()),
    local_only: q.get("localonly") === "1",
    queued: 0,
    sync_error: window.__mockSyncError ?? q.get("syncerror") ?? null,
    // desktop round 4 (notes/contract-requests.md): restore before the first scan, and the updater's repo problem
    restoring: restoring(),
    restore_message_he: restoring() ? "משחזר נתונים מ-GitHub…" : null,
    update_error: window.__mockUpdateError ?? q.get("updateerror") ?? null,
  });
  // Shapes follow desktop/stockscenter/app/bridge.py.
  const api = {
    getStatus: () => adapter.getStatus(),
    getIndex: () => adapter.getIndex(),
    getCategory: (id) => adapter.getCategory(id).catch(() => ({ ok: false, message_he: "אין נתונים עדיין. הרץ סריקה כדי להתחיל" })),
    getCombined: () => adapter.getCombined(),
    getHistoryIndex: () => adapter.getHistoryIndex(),
    getMarket: () => adapter.getMarket().catch(() => ({ schema: 1, updated_at: null, as_of: null, regime: null, groups: [], sectors: [], curve: null, events: [], missing: [] })),
    getMarketAnalysis: () => adapter.getMarketAnalysis().catch(() => null),
    getTrackRecord: () => adapter.getTrackRecord().catch(() => null),
    getWhatIf: () => adapter.getWhatIf().catch(() => null),
    getAlertsLog: () => adapter.getAlertsLog().catch(() => null),
    getFund: () => adapter.getFund().catch(() => null),
    runFund: async () => {
      try {
        return await adapter.runFund();
      } catch (e) {
        return { ok: false, message_he: e.message_he || "שגיאה" };
      }
    },
    getHistoryIndexFor: (d) => adapter.getHistoryIndexFor(d).catch(() => ({ ok: false, message_he: "אין נתונים עדיין. הרץ סריקה כדי להתחיל" })),
    getHistoryCategory: (d, id) => adapter.getHistoryCategory(d, id).catch(() => ({ ok: false, message_he: "אין נתונים עדיין. הרץ סריקה כדי להתחיל" })),
    getHistoryCombined: (d) => adapter.getHistoryCombined(d).catch(() => ({ ok: false, message_he: "אין נתונים עדיין. הרץ סריקה כדי להתחיל" })),
    getImage: (p) => adapter.getImageUrl(p),
    getShared: (n) => adapter.getShared(n),
    putShared: async (n, d) => ({ ok: true, doc: await adapter.putShared(n, d) }),
    requestScan: async (ids) => (await adapter.requestScan(ids), { ok: true }),
    async getSettings() {
      if (!state.settings.categories.length) {
        const idx = await adapter.getIndex();
        state.settings.categories = idx.categories.map((c) => ({
          id: c.id,
          name_he: c.name_he,
          name_en: c.name_en,
          tv_url: `https://www.tradingview.com/screener/${c.id.slice(0, 4).toUpperCase()}demo/`,
          screen_name: c.name_en,
        }));
      }
      const warning = state.phone_token_ok === false ? `המפתח הזה רואה גם את מאגר הקוד ${state.settings.code_repo}. צור מפתח לטלפון עם ${state.settings.data_repo} בלבד (בדיקת התוכנה).` : null;
      return { ...state.settings, ui_prefs: { ...state.settings.ui_prefs }, has_github_token: state.has_github_token, has_anthropic_key: state.has_anthropic_key, has_phone_token: state.has_phone_token, phone_token_ok: state.phone_token_ok, phone_token_warning_he: warning, local_only: q.get("localonly") === "1", app_version: "1.0.1", secrets_persistent: q.get("persist") !== "0" };
    },
    async saveSettings(partial) {
      // like the real bridge: ui_prefs is shallow-merged, everything else replaces
      const { ui_prefs, ...rest } = partial || {};
      Object.assign(state.settings, rest);
      if (ui_prefs) state.settings.ui_prefs = { ...state.settings.ui_prefs, ...ui_prefs };
      return { ok: true, settings: await api.getSettings() };
    },
    async setSecret(name, value) {
      if (name === "github_token") state.has_github_token = !!value;
      if (name === "anthropic_api_key") state.has_anthropic_key = !!value;
      if (name === "phone_token") {
        state.has_phone_token = !!value;
        state.phone_token_ok = value ? true : null;
      }
      return { ok: true, has_value: !!value };
    },
    testGitHub: () =>
      wait(
        600,
        q.get("coderepo") === "0"
          ? { ok: true, message_he: "החיבור תקין. נמצא מאגר פרטי ושני הענפים.", code_repo_ok: false, warning_he: `המפתח של המחשב לא רואה את מאגר הקוד ${state.settings.code_repo}, ולכן העדכונים האוטומטיים לא יעבדו. צור מפתח שכולל את שני המאגרים` }
          : { ok: true, message_he: "החיבור תקין. נמצא מאגר פרטי ושני הענפים.", code_repo_ok: true, warning_he: null }
      ),
    // 1.0.13: Claude Code on the PC for "התיק שלי" (?claudecode=0: not installed)
    claudeCodeStatus: () =>
      wait(60, q.get("claudecode") === "0" ? { ok: true, found: false, path: null, configured: "" } : { ok: true, found: true, path: "C:\\Users\\demo\\.local\\bin\\claude.exe", configured: "" }),
    claudeCodeTest: () =>
      wait(700, q.get("claudecode") === "0" ? { ok: true, works: false, message_he: "לא נמצא Claude Code במחשב" } : { ok: true, works: true, message_he: "Claude Code עובד ומחובר לחשבון" }),
    // returns at once; the UI polls tvStatus
    async tvLogin() {
      tvLoginUntil = Date.now() + 1800;
      return { ok: true, started: true };
    },
    async tvStatus() {
      const busy = Date.now() < tvLoginUntil;
      if (!busy && tvLoginUntil) state.tv = true;
      return { ok: true, logged_in: state.tv, checked_at: iso(clock.now()), login_in_progress: busy, last_login: state.tv ? iso(clock.now()) : null };
    },
    getInstallLink: () => wait(80, { ok: true, url: "https://yanivedelstein44-creator.github.io/stockscenter/#/install", qr_svg: fakeQr() }),
    getPairing: () => {
      if (!state.has_phone_token) return { ok: false, message_he: "כדי לחבר את הטלפון צריך קודם להגדיר מפתח לטלפון" };
      const code = "eyJvIjoiZGVtbyIsInIiOiJkZW1vIiwidCI6IkRFTU8tTk9ULUEtUkVBTC1UT0tFTiJ9";
      const url = state.settings.pwa_url + "#pair=" + code;
      return wait(120, { ok: true, url, qr_svg: fakeQr(), code });
    },
    getInstallInfo: () =>
      wait(150, {
        ok: true,
        page_url: "https://demo.example.github.io/stockscenter-app/",
        pwa_url: state.settings.pwa_url,
        qr_svg: fakeQr(),
        // test hook: window.__mockApk replaces the published-app info ({status: "missing" | "offline" | "bad" | "ok", ...})
        apk: window.__mockApk || { status: "missing" }, // like the real site today: no APK published
      }),
    openUrl: async (u) => ((window.__openedUrls = window.__openedUrls || []).push(u), { ok: true }), // test hook
    openLogs: async () => ({ ok: true }),
    getVersion: async () => ({ ok: true, version: "1.0.9" }),
    checkForUpdates: () => wait(700, { ok: true, available: false, version: "1.0.1", message_he: "אתה משתמש בגרסה העדכנית" }),
  };
  // test hook: methods listed in window.__mockFail answer like a failing bridge call
  for (const name of Object.keys(api)) {
    const fn = api[name];
    api[name] = (...args) => ((window.__mockFail || []).includes(name) ? { ok: false, message_he: "שגיאת בדיקה: " + name } : fn(...args));
  }
  window.pywebview = { api };
  return api;
}
