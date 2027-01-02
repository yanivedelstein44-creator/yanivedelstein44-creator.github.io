/**
 * גנבי הזמן: ספינה מעופפת עם שעון חול ענק מקפיאה עד שלושה איים שכבר ניצחת. זה בונוס, לא עונש: האי נשאר שלך,
 * ומי שמשחרר אותו מקבל יהלומים ושבר זמן. חמישה שברים פותחים את הסיפון, שם מחכה מלך הרגע האחרון.
 * כאן רק כללים ונתונים טהורים (בלי ציור ובלי שעון פנימי), כדי שאפשר יהיה לבדוק אותם לבד: npm run test:thieves
 */
import { islandDef, ratingOf, HUB_ID } from './Islands.js';
import { DECK_ID } from './HomeIsles.js';

export { DECK_ID };
export const MAX_FROZEN = 3, WAVE_MS = 6 * 3600e3, FRESH_MS = 48 * 3600e3, SHIELD_AT = 3, SHARDS = 5;
/** יהלומים על שחרור אי (יש פחות קרבות מאשר בימי הפיראטים, ולכן כל אחד שווה יותר) */
export const thiefGems = (id) => 25 + Math.round(id * 1.7);
export const DECK_FIRST_GEMS = 150, DECK_GEMS = 80, DECK_ITEM = 'staff_hourglass';
/** אחת לכמה קפיאות מגיע הצל שלך, ורק אחרי כמה קפטנים רגילים */
export const SHADOW_ODDS = 0.14, SHADOW_AFTER = 3;

const CAPTAINS = [
  ['קפטן שעון-חול', 'Captain Sandglass', 'm'], ['קפטנית מטוטלת', 'Captain Pendulum', 'f'], ['קפטן טיק-טק', 'Captain Tick-Tock', 'm'], ['קפטנית חצות', 'Captain Midnight', 'f'],
  ['קפטן פרדוקס', 'Captain Paradox', 'm'], ['קפטנית אתמול', 'Captain Yesterday', 'f'], ['קפטן מחרתיים', 'Captain Overmorrow', 'm'], ['קפטנית שבריר', 'Captain Splitsecond', 'f'],
  ['קפטן גלגל-שיניים', 'Captain Cogtooth', 'm'], ['קפטנית ליקוי', 'Captain Eclipse', 'f'], ['קפטן מאה', 'Captain Century', 'm'], ['קפטנית סערה', 'Captain Squall', 'f'],
  ['קפטן חלודה', 'Captain Rust', 'm'], ['קפטנית דקה', 'Captain Minute', 'f'], ['קפטן עידן', 'Captain Epoch', 'm'], ['קפטנית לולאה', 'Captain Loop', 'f'],
];

/** האיים שהגנבים יכולים להקפיא עכשיו */
/** here: האי שאתה עומד בו עכשיו לא קופא באמצע קרב */
export function candidates({ conquered, wonAt = {}, freed = {}, frozen = [], here = 0, now }) {
  const busy = new Set(frozen.map((f) => f.id));
  return conquered.filter((id) => id !== HUB_ID && id > 0 && id !== here && !busy.has(id) && (freed[id] || 0) < SHIELD_AT && now - (wonAt[id] || 0) >= FRESH_MS);
}

/** ממלאים עד שלושה: אחד קל, אחד ברמה שלך ואחד קשה. rand מתקבל מבחוץ כדי שהבדיקות יהיו קבועות */
export function fillFrozen(s, rand = Math.random) {
  const out = [...(s.frozen || [])], goal = [-260, 0, 260];
  for (let slot = 0; slot < MAX_FROZEN && out.length < MAX_FROZEN; slot++) {
    if (out.some((f) => f.slot === slot)) continue;
    const pool = candidates({ ...s, frozen: out }).map((id) => ({ id, d: Math.abs(ratingOf(id) - (s.rating + goal[slot])) })).sort((a, b) => a.d - b.d || a.id - b.id).slice(0, 4);
    if (!pool.length) break;
    const shadow = (s.beaten || 0) >= SHADOW_AFTER && !out.some((f) => f.shadow) && rand() < SHADOW_ODDS;
    out.push({ id: pool[Math.floor(rand() * pool.length)].id, slot, ...(shadow ? { shadow: true } : {}) });
  }
  return out;
}

/** הקפטן ששומר על אי קפוא (n — כמה פעמים האי כבר שוחרר: בכל פעם קפטן אחר). אותה רמת קושי כמו של השליט המקורי */
export function captainOf(id, n = 0) {
  const b = islandDef(id).bot, [he, en, g] = CAPTAINS[(id * 7 + n * 5) % CAPTAINS.length];
  return {
    name: { he, en }, gender: g, title: { he: g === 'f' ? 'גנבת זמן' : 'גנב זמן', en: 'Time Thief' }, rating: b.rating, strength: b.strength, emblem: 'hourglass',
    look: { skin: b.look.skin, hair: 0xdfe8f2, cloth: 0x1d3350 }, loadout: { head: 'hood_time', armor: 'coat_time', weapon: 'blade_hand', aura: 'aura_none' }, pet: b.pet, petHue: (b.petHue + 0.5) % 1, petScale: b.petScale,
  };
}

/** המנהיג: קצת מעל הרמה שלך, ויורד אחרי כל הפסד, כך שתמיד אפשר לנצח אותו */
export const leaderRating = (rating, losses = 0) => Math.max(450, Math.min(2350, Math.round(rating + 60 - losses * 110)));
export const LEADER = {
  name: { he: 'מלך הרגע האחרון', en: 'The Last-Moment King' }, title: { he: 'המנהיג של גנבי הזמן', en: 'Leader of the Time Thieves' }, friend: { he: 'החבר שנשאר', en: 'The friend who stayed' },
  look: { skin: 0xe0b08a, hair: 0xe6ecf4, cloth: 0x24406a }, loadout: { head: 'mask_clock', armor: 'cape_frozen', weapon: DECK_ITEM, aura: 'aura_none' }, pet: 'royal_owl', petHue: 0.55, petScale: 1.1,
};
