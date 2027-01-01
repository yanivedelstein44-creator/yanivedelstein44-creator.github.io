/**
 * Score — המוזיקה המולחנת והצלילים המוקלטים של המשחק (audio/sounds.ede, נוצרו ב-EDE Studio).
 * לכל קבוצת עולמות נושא אחד בשתי שכבות באותו אורך: רגועה, ושכבת מתח שעולה בזמן קרב. רק הנושא שמתנגן נשאר בזיכרון.
 * קובץ שלא נטען (רשת, דפדפן ישן): SoundEngine ממשיך עם הצלילים המסונתזים שלו.
 */
const URLS = Object.fromEntries(Object.entries(import.meta.glob('../../audio/out/*.ogg', { query: '?url', import: 'default', eager: true })).map(([k, v]) => [k.split('/').pop().slice(0, -4), v]));
const BIG = /_(calm|tense)$/;
/** נושא לכל ערכת עולם (1–10). אי הבית, בית הספר ומתחת לים נקבעים לפי המקום */
export const ERA_THEME = { 1: 'wild', 2: 'court', 3: 'court', 4: 'court', 5: 'stars', 6: 'east', 7: 'sands', 8: 'wild', 9: 'deep', 10: 'stars' };
const MUSIC_RATE = 32000;

export class Score {
  constructor(engine) { this.e = engine; this.buf = {}; this.want = null; this.cur = null; this.loadSfx(); }
  async decode(name) {
    const data = await (await fetch(URLS[name])).arrayBuffer();
    if (!BIG.test(name)) return this.e.ctx.decodeAudioData(data);
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    return new O(2, 1, MUSIC_RATE).decodeAudioData(data); // קצב דגימה נמוך: שליש פחות זיכרון
  }
  loadSfx() { for (const n of Object.keys(URLS)) if (!BIG.test(n)) this.decode(n).then((b) => { this.buf[n] = b; }, () => { /* נשאר הצליל המסונתז */ }); }
  /** מנגן צליל. מחזיר false אם הוא עוד לא נטען */
  play(name, { pan = 0, gain = 1, rate = 1, n = 0, dest } = {}) {
    const b = this.buf[n ? `${name}_${1 + Math.floor(Math.random() * n)}` : name]; if (!b || !this.e.ok) return false;
    const c = this.e.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(dest || this.e.out(pan)); s.start(); return true;
  }
  /** מחליף נושא במעבר רך. אותו נושא ממשיך בלי קטיעה */
  async theme(name) {
    if (name === this.want) return; this.want = name; let calm, tense;
    try { [calm, tense] = await Promise.all([this.decode(`${name}_calm`), URLS[`${name}_tense`] ? this.decode(`${name}_tense`) : null]); } catch { if (this.want === name) this.want = null; return; }
    if (this.want !== name) return;
    const c = this.e.ctx, t = c.currentTime + 0.05, out = c.createGain(), hot = c.createGain(), old = this.cur; out.gain.value = 0; hot.gain.value = 0; out.connect(this.e.scoreBus); hot.connect(out);
    const src = [[calm, out], [tense, hot]].filter(([b]) => b).map(([b, d]) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(d); s.start(t); return s; });
    out.gain.setTargetAtTime(1, t, 1.1); this.cur = { src, out, hot }; this.tension(this.e.tension);
    if (old) { old.out.gain.setTargetAtTime(0, t, 0.6); setTimeout(() => { old.src.forEach((s) => { try { s.stop(); } catch { /* ok */ } s.disconnect(); }); old.out.disconnect(); }, 3500); }
  }
  tension(v) { if (this.cur) this.cur.hot.gain.setTargetAtTime(Math.max(0, Math.min(1, (v - 0.12) / 0.45)) * 0.9, this.e.ctx.currentTime, 1.4); }
}
