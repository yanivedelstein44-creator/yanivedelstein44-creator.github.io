/**
 * החבילות בכסף אמיתי, המסלול העונתי, ושימושים חדשים ליהלומים. price = null: עוד אין מוצר בחנות, והכפתור מציג "בקרוב".
 */
import { DEPTHS_PACK } from './DeepIsles.js';
import { SEASON_ITEM } from './Sets.js';
export { DEPTHS_PACK };
/** חבילת פתיחה: פעם אחת לכל שחקן */
export const STARTER_PACK = { id: 'starter_pack', price: null, gems: 500, skin: 'heraldBanner', aura: 'aura_golden_sparks' };
/** הכול כלול: איי הפרימיום, המעמקים, כל הלוחות והחיות בתשלום. בלי המסלול העונתי ובלי יהלומים */
export const ALL_IN = { id: 'all_in', price: null };
/** המסלול העונתי נקנה מחדש בכל עונה */
export const SEASON_PASS = { id: 'season_pass', price: null, consumable: true };

/** ארבע עונות קבועות שחוזרות כל שנה, רבעון כל אחת. המראה תוכנן פעם אחת, והעונה מתחלפת לבד */
export const SEASONS = [
  { he: 'חצר החורף', en: 'Winter Court', icon: 'snowflake', skin: 'winterCourt' },
  { he: 'גן האביב', en: 'Spring Garden', icon: 'sparkle', skin: 'springGarden' },
  { he: 'מפרץ הקיץ', en: 'Summer Bay', icon: 'star', skin: 'summerBay' },
  { he: 'ענבר הסתיו', en: 'Autumn Amber', icon: 'fire', skin: 'autumnAmber' },
];
export const LEVELS = 20, LEVEL_POINTS = 40;
/** כמה נקודות נותן כל דבר */
export const POINTS = { win: 10, deep: 15, lesson: 15, puzzle: 10, blitz: 10 };
export const seasonAt = (d = new Date()) => { const q = Math.floor(d.getMonth() / 3), end = new Date(d.getFullYear(), q * 3 + 3, 1); return { id: `${d.getFullYear()}-q${q + 1}`, q, ...SEASONS[q], daysLeft: Math.max(1, Math.ceil((end - d) / 86400000)) }; };
/** הפרסים ברמה n (1..20). בחינם: יהלומים. במסלול: יותר יהלומים, פריט שיש רק בעונה הזו באמצע ולוח העונה בסוף */
export const freeReward = (n) => ({ gems: n % 5 ? 10 : 40 });
export const passReward = (n, s) => (n === LEVELS ? { skin: s.skin } : n === 10 ? { item: SEASON_ITEM[s.q] } : { gems: 30 });

/** קישוטי הבית: נקנים ביהלומים ונשארים באי המרכזי */
export const HOME_DECOR = [
  { id: 'flowers', price: 250, icon: 'sparkle', he: 'ערוגות פרחים', en: 'Flower beds' },
  { id: 'lanterns', price: 400, icon: 'lantern', he: 'פנסי הרחבה', en: 'Plaza lanterns' },
  { id: 'banners', price: 600, icon: 'flag', he: 'דגלי המלך', en: "King's banners" },
  { id: 'statues', price: 1000, icon: 'knight', he: 'פסלי הזהב', en: 'Golden statues' },
  { id: 'fountain', price: 1500, icon: 'gem', he: 'המזרקה', en: 'The fountain' },
];
/** הבועה שיורדת במערבולת */
export const BUBBLES = [
  { id: '', price: 0, he: 'שקופה', en: 'Clear', color: 0x8cf2ff },
  { id: 'pearl', price: 300, he: 'פנינה', en: 'Pearl', color: 0xffd9f2 },
  { id: 'emerald', price: 400, he: 'אזמרגד', en: 'Emerald', color: 0x63ffb0 },
  { id: 'lava', price: 500, he: 'לבה', en: 'Lava', color: 0xff8a4a },
  { id: 'gold', price: 0, pack: DEPTHS_PACK.id, he: 'זהב', en: 'Gold', color: 0xffd35a },
];
