/**
 * איי החוקים המיוחדים: כל אי שמספרו נגמר ב-5 (חוץ מהאי המרכזי) מוצג עם חוק משלו. המנוע משחק את כולם כרגיל,
 * כי כולם שחמט רגיל מעמדת פתיחה אחרת או עם שעון. bonus מתווסף לפרס של הכיבוש הראשון.
 */
export const RULES = {
  blitz: { icon: 'hourglass', clock: [180000, 2000], he: 'בזק', en: 'Blitz', dHe: '3 דקות לכל צד, ועוד 2 שניות לכל מהלך', dEn: '3 minutes each, plus 2 seconds per move' },
  pawns: { icon: 'shield', fen: '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1', he: 'קרב רגלים', en: 'Pawn War', dHe: 'רק מלך ו-8 רגלים. מי שיגיע ראשון להכתרה?', dEn: 'Only a king and 8 pawns. Who will promote first?' },
  cavalry: { icon: 'knight', fen: 'rnnqknnr/pppppppp/8/8/8/8/PPPPPPPP/RNNQKNNR w KQkq - 0 1', he: 'מתקפת פרשים', en: 'Cavalry', dHe: 'פרשים במקום רצים, לשני הצדדים', dEn: 'Knights instead of bishops, on both sides' },
  noqueens: { icon: 'crown', fen: 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1', he: 'בלי מלכות', en: 'No Queens', dHe: 'שני הצדדים מתחילים בלי מלכה', dEn: 'Both sides start without a queen' },
  towers: { icon: 'castle', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', he: 'קרב מגדלים', en: 'Tower Battle', dHe: 'רק מלך, צריחים ורגלים', dEn: 'Only a king, rooks and pawns' },
};
const ORDER = ['cavalry', 'pawns', 'blitz', 'noqueens', 'towers'];
export const RULE_BONUS = 30;
/** מזהה החוק של האי, או null */
export const ruleIdOf = (id) => (id > 1 && id % 10 === 5 ? ORDER[Math.floor(id / 10) % ORDER.length] : null);
export const ruleOf = (id) => RULES[ruleIdOf(id)] || null;
