/**
 * העולם שמתחת לים: חמישה איים, ובכל אחד מצב שחמט אחר (engine/variants.js). נכנסים אליו דרך המערבולת שליד אי הבית.
 * ארבעה בחינם ונפתחים בהדרגה; התהום שייכת לחבילת אוצרות המעמקים, ויש בה משחק אחד ביום בחינם.
 */
export const DEEP_IDS = [-11, -12, -13, -14, -15];
export const isDeep = (id) => id <= -11 && id >= -15;
export const DEPTHS_PACK = { id: 'depths_pack', price: null };
export const DEEP = {
  [-11]: { mode: 'hill', key: 'coral', icon: 'crown', he: 'גן האלמוגים', en: 'Coral Garden', mHe: 'מלך הגבעה', mEn: 'King of the hill', dHe: 'הבא את המלך שלך לאחת מארבע המשבצות המסומנות במרכז, וניצחת. גם מט מנצח.', dEn: 'Get your king to one of the four marked centre squares and you win. Checkmate still counts.', climate: 'underwater', monument: 'deepCoral', bot: ['פנינה', 'Pearl', 'f', 'שומרת הגן', 'Garden keeper'], at: [-3.7, 7.4], needs: null },
  [-12]: { mode: 'checks', key: 'wreck', icon: 'swords', he: 'הספינה הטרופה', en: 'The Wreck', mHe: 'שלושה שחים', mEn: 'Three checks', dHe: 'השח השלישי מנצח. שמור על המלך יותר מתמיד.', dEn: 'The third check wins. Guard your king more than ever.', climate: 'underwater', monument: 'deepWreck', bot: ['קפטן ברנע', 'Captain Barna', 'm', 'רב חובל טרוף', 'Shipwrecked skipper'], at: [4.9, 0.6], needs: null },
  [-13]: { mode: 'c960', key: 'ruins', icon: 'temple', he: 'עיר העתיקות', en: 'Sunken City', mHe: 'שחמט 960', mEn: 'Chess 960', dHe: 'השורה האחורית מסודרת אחרת בכל משחק. בלי הצרחה, ובלי פתיחות לשנן.', dEn: 'The back row is shuffled every game. No castling, no openings to memorise.', climate: 'underwater', monument: 'deepRuins', bot: ['קורל', 'Coral', 'f', 'ארכיאולוגית', 'Archaeologist'], at: [-5.2, -5], needs: 'any' },
  [-14]: { mode: 'atomic', key: 'volcano', icon: 'fire', he: 'הר הגעש', en: 'The Vent', mHe: 'שחמט אטומי', mEn: 'Atomic chess', dHe: 'כל אכילה מפוצצת את כל מה שמסביב, חוץ מרגלים. פוצץ את המלך וניצחת.', dEn: 'Every capture blows up everything around it except pawns. Blow up the king to win.', climate: 'abyssal', monument: 'deepVolcano', bot: ['מגמה', 'Magma', 'f', 'שומרת האש', 'Fire warden'], at: [6.6, -10.6], needs: -13 },
  [-15]: { mode: 'fog', key: 'abyss', icon: 'eye', he: 'התהום', en: 'The Abyss', mHe: 'ערפל מלחמה', mEn: 'Fog of war', dHe: 'רואים רק לאן שהכלים שלך מגיעים. אין שח: אוכלים את המלך כדי לנצח.', dEn: 'You only see where your pieces can go. There is no check: take the king to win.', climate: 'abyssal', monument: 'deepAbyss', bot: ['נוקטורן', 'Nocturne', 'm', 'אדון החושך', 'Lord of the dark'], at: [-4.6, -18], needs: 'pack' },
};
export const DEEP_LEVELS = [{ he: 'קל', en: 'Easy', gems: 20, rating: 600 }, { he: 'בינוני', en: 'Medium', gems: 40, rating: 1100 }, { he: 'קשה', en: 'Hard', gems: 60, rating: 1700 }];
