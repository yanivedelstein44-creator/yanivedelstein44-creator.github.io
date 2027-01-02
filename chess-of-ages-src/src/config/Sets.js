/**
 * הסטים המתואמים: כל סט הוא חמישה פריטים באותו סגנון. שמונה נקנים ביהלומים (כל פריט לבד, או כל מה שחסר בהנחה),
 * ושניים בכסף אמיתי (product). יניב אישר 14.90 ₪ לסט (2.1.2027). בגרסת Google Play סט מוצג רק כשהמוצר קיים שם.
 * כאן גם הפריטים שלא נקנים: פרסי העונה, המציאות מהים והישגים. הכול מראה בלבד, שום פריט לא עוזר לנצח.
 * w(slot, id, מחיר, נדירות, שם בעברית, שם באנגלית)
 */
const w = (slot, id, price, rarity, he, en, x = {}) => ({ slot, id, name: he, en, price, rarity, set: true, ...x });
const paid = { prize: true, paid: true };

/** ההנחה על קניית כל מה שחסר מסט */
export const SET_DISCOUNT = 0.2;

export const SETS = [
  { id: 'forest', he: 'היער', en: 'The Forest', items: ['forest_hat', 'forest_coat', 'forest_pieces', 'forest_throne'], pet: 'set_hedgehog' },
  { id: 'chef', he: 'השף', en: 'The Chef', items: ['chef_hat', 'chef_coat', 'chef_pieces', 'chef_ladle'], pet: 'set_chick' },
  { id: 'captain', he: 'הקפטן', en: 'The Captain', items: ['captain_hat', 'captain_coat', 'captain_pieces', 'captain_throne'], pet: 'set_crab' },
  { id: 'safari', he: 'הספארי', en: 'The Safari', items: ['safari_hat', 'safari_coat', 'safari_pieces', 'safari_net'], pet: 'set_elephant' },
  { id: 'honey', he: 'הדבש', en: 'The Honey', items: ['honey_hat', 'honey_coat', 'honey_pieces', 'honey_dipper'], pet: 'set_bee' },
  { id: 'candy', he: 'הממתקים', en: 'The Sweets', items: ['candy_hat', 'candy_coat', 'candy_pieces', 'candy_fx'], pet: 'set_gummy' },
  { id: 'toys', he: 'הצעצועים', en: 'The Toys', items: ['toys_hat', 'toys_coat', 'toys_pieces', 'toys_throne'], pet: 'set_robodog' },
  { id: 'wizard', he: 'הקוסם', en: 'The Wizard', items: ['wizard_hat', 'wizard_coat', 'wizard_pieces', 'wizard_fx'], pet: 'set_cat' },
  { id: 'space', he: 'החלל', en: 'Space', product: 'set_space', price: 14.9, items: ['space_hat', 'space_coat', 'space_pieces', 'space_throne'], pet: 'set_alien' },
  { id: 'ice', he: 'הקרח', en: 'Ice', product: 'set_ice', price: 14.9, items: ['ice_hat', 'ice_coat', 'ice_pieces', 'ice_fx'], pet: 'set_penguin' },
];
export const PAID_SETS = SETS.filter((s) => s.product);
export const setOf = (id) => SETS.find((s) => s.pet === id || s.items.includes(id)) || null;
/** כל חלקי הסט, עם החיה */
export const setParts = (s) => [...s.items, s.pet];

export const SET_ITEMS = [
  // כובעים
  w('head', 'captain_hat', 300, 'common', 'כובע הקפטן', "Captain's Hat"),
  w('head', 'forest_hat', 250, 'common', 'כובע פטרייה', 'Mushroom Hat'),
  w('head', 'chef_hat', 250, 'common', 'כובע השף', "Chef's Hat"),
  w('head', 'safari_hat', 350, 'rare', 'כובע הספארי', 'Safari Hat'),
  w('head', 'honey_hat', 450, 'rare', 'כובע הכוורן', 'Bee Hat'),
  w('head', 'candy_hat', 550, 'rare', 'כובע גלידה', 'Ice Cream Hat'),
  w('head', 'toys_hat', 650, 'epic', 'כובע חייל הבדיל', 'Tin Soldier Hat'),
  w('head', 'wizard_hat', 800, 'epic', 'כובע הקוסם', "Wizard's Hat"),
  w('head', 'space_hat', 0, 'legendary', 'קסדת אסטרונאוט', 'Astronaut Helmet', paid),
  w('head', 'ice_hat', 0, 'legendary', 'כתר הקרח', 'Ice Crown', paid),
  // תלבושות
  w('armor', 'captain_coat', 450, 'rare', 'מעיל הקפטן', "Captain's Coat"),
  w('armor', 'forest_coat', 350, 'rare', 'בגד שומר היער', 'Forest Keeper'),
  w('armor', 'chef_coat', 300, 'common', 'סינר השף', "Chef's Apron"),
  w('armor', 'safari_coat', 450, 'rare', 'וסט הספארי', 'Safari Vest'),
  w('armor', 'honey_coat', 600, 'rare', 'חליפת הכוורן', 'Bee Suit'),
  w('armor', 'candy_coat', 750, 'epic', 'חליפת הסוכריות', 'Candy Suit'),
  w('armor', 'toys_coat', 850, 'epic', 'מדי חייל הבדיל', 'Tin Soldier Uniform'),
  w('armor', 'wizard_coat', 1100, 'legendary', 'גלימת הקוסם', "Wizard's Robe"),
  w('armor', 'space_coat', 0, 'legendary', 'חליפת חלל', 'Space Suit', paid),
  w('armor', 'ice_coat', 0, 'legendary', 'גלימת הקרח', 'Ice Robe', paid),
  // ביד
  w('weapon', 'chef_ladle', 300, 'common', 'המצקת הגדולה', 'The Big Ladle'),
  w('weapon', 'safari_net', 400, 'rare', 'רשת הפרפרים', 'Butterfly Net'),
  w('weapon', 'honey_dipper', 500, 'rare', 'מקל הדבש', 'Honey Dipper'),
  // כסאות
  w('throne', 'throne_royal', 0, 'common', 'הכס המלכותי', 'The Royal Throne', { set: false, base: true }),
  w('throne', 'captain_throne', 750, 'epic', 'כס הצדף', 'Shell Throne'),
  w('throne', 'forest_throne', 450, 'rare', 'כס הגזע', 'Stump Throne'),
  w('throne', 'toys_throne', 1300, 'legendary', 'קופסת הצעצועים', 'The Toy Box'),
  w('throne', 'space_throne', 0, 'legendary', 'כס הטייס', "The Pilot's Seat", paid),
  // כלי שחמט
  w('pieces', 'pieces_board', 0, 'common', 'הכלים של הלוח', "The Board's Pieces", { set: false, base: true }),
  w('pieces', 'captain_pieces', 900, 'epic', 'כלים מהים', 'Sea Pieces'),
  w('pieces', 'forest_pieces', 600, 'rare', 'כלי היער', 'Forest Pieces'),
  w('pieces', 'chef_pieces', 700, 'epic', 'כלים מעוגיות', 'Cookie Pieces'),
  w('pieces', 'safari_pieces', 900, 'epic', 'כלי הבמבוק', 'Bamboo Pieces'),
  w('pieces', 'honey_pieces', 1100, 'legendary', 'כלים מדבש', 'Honey Pieces'),
  w('pieces', 'candy_pieces', 1250, 'legendary', 'כלים מסוכריות', 'Candy Pieces'),
  w('pieces', 'toys_pieces', 1400, 'legendary', 'כלי הצעצוע', 'Toy Pieces'),
  w('pieces', 'wizard_pieces', 1500, 'legendary', 'כלי הקריסטל', 'Crystal Pieces'),
  w('pieces', 'space_pieces', 0, 'legendary', 'כלי הירח', 'Moon Pieces', paid),
  w('pieces', 'ice_pieces', 0, 'legendary', 'כלים מקרח', 'Ice Pieces', paid),
  // אפקטים להכאה ולמט
  w('fx', 'fx_classic', 0, 'common', 'האפקט הרגיל', 'Classic Effect', { set: false, base: true }),
  w('fx', 'candy_fx', 850, 'epic', 'קונפטי סוכריות', 'Candy Confetti'),
  w('fx', 'wizard_fx', 1300, 'legendary', 'כוכבי הקסם', 'Magic Stars'),
  w('fx', 'ice_fx', 0, 'legendary', 'סופת שלג', 'Snow Burst', paid),
  // אביזרים לחיה
  w('petacc', 'petacc_none', 0, 'common', 'בלי אביזר', 'No Accessory', { set: false, base: true }),
  // ---- בודדים, בלי סט ----
  w('head', 'top_hat', 500, 'rare', 'צילינדר', 'Top Hat'),
  w('armor', 'tuxedo', 800, 'epic', 'חליפת ערב', 'Tuxedo'),
  w('weapon', 'lollipop', 300, 'common', 'סוכרייה ענקית', 'Giant Lollipop'),
  w('weapon', 'umbrella', 400, 'rare', 'מטרייה', 'Umbrella'),
  w('weapon', 'guitar', 650, 'epic', 'גיטרה', 'Guitar'),
  w('throne', 'cloud_throne', 900, 'epic', 'כס הענן', 'Cloud Throne'),
  w('throne', 'crystal_throne', 1400, 'legendary', 'כס הגבישים', 'Crystal Throne'),
  w('pieces', 'paper_pieces', 800, 'epic', 'כלי אוריגמי', 'Origami Pieces'),
  w('pieces', 'porcelain_pieces', 1000, 'legendary', 'כלי חרסינה', 'Porcelain Pieces'),
  w('pieces', 'clockwork_pieces', 1300, 'legendary', 'כלי שעון', 'Clockwork Pieces'),
  w('pieces', 'lava_pieces', 1400, 'legendary', 'כלי לבה', 'Lava Pieces'),
  w('fx', 'leaves_fx', 450, 'rare', 'עלים ברוח', 'Falling Leaves'),
  w('fx', 'hearts_fx', 500, 'rare', 'לבבות', 'Hearts'),
  w('fx', 'petals_fx', 550, 'rare', 'פריחת דובדבן', 'Cherry Blossom'),
  w('fx', 'bubbles_fx', 600, 'rare', 'בועות סבון', 'Soap Bubbles'),
  w('fx', 'coins_fx', 650, 'epic', 'גשם מטבעות', 'Coin Shower'),
  w('fx', 'gears_fx', 700, 'epic', 'גלגלי שיניים', 'Flying Gears'),
  w('petacc', 'pet_bow', 300, 'common', 'פפיון לחיה', 'Pet Bow Tie'),
  w('petacc', 'pet_glasses', 450, 'rare', 'משקפי שמש לחיה', 'Pet Sunglasses'),
  w('petacc', 'pet_crown', 700, 'epic', 'כתר קטן לחיה', 'Little Pet Crown'),
  w('aura', 'aura_snow', 650, 'epic', 'שלג שקט', 'Quiet Snow'),
  w('aura', 'aura_butterflies', 750, 'epic', 'פרפרים', 'Butterflies'),
  w('aura', 'aura_planets', 1100, 'legendary', 'כוכבי לכת', 'Planets'),
  // ---- לא נקנים ----
  // המסלול העונתי, רמה 10 במסלול המלא
  w('petacc', 'season_winter', 0, 'legendary', 'כובע צמר וצעיף', 'Woolly Hat & Scarf', { prize: true, season: 0 }),
  w('aura', 'season_spring', 0, 'legendary', 'עלי כותרת', 'Petal Aura', { prize: true, season: 1 }),
  w('throne', 'season_summer', 0, 'legendary', 'כיסא החוף', 'Beach Chair', { prize: true, season: 2 }),
  w('armor', 'season_autumn', 0, 'legendary', 'גלימת העלים', 'Leaf Cloak', { prize: true, season: 3 }),
  // מה הים הביא היום: כל ארבעה פתקים נותנים את הבא בתור
  w('petacc', 'sea_pirate', 0, 'epic', 'כובע פיראט לחיה', 'Pet Pirate Hat', { prize: true, sea: 1 }),
  w('weapon', 'sea_fish', 0, 'epic', 'הדג הענק', 'The Giant Fish', { prize: true, sea: 2 }),
  w('petacc', 'sea_flowers', 0, 'legendary', 'שרשרת פרחים לחיה', 'Pet Flower Necklace', { prize: true, sea: 3 }),
  // הישגים
  w('petacc', 'medal_time', 0, 'legendary', 'מדליית הזמן לחיה', 'Medal of Time', { prize: true, ach: 'pirates10' }),
  w('pieces', 'royal_pieces', 0, 'legendary', 'כלי המלוכה', 'Royal Pieces', { prize: true, ach: 'island50' }),
  w('head', 'laurel_wreath', 0, 'legendary', 'זר הדפנה', 'Laurel Wreath', { prize: true, ach: 'beat_hard' }),
  w('weapon', 'hour_staff', 0, 'legendary', 'מטה שעון החול', 'Hourglass Staff', { prize: true, ach: 'streak7' }),
  w('throne', 'book_throne', 0, 'legendary', 'כס הספרים', 'Throne of Books', { prize: true, ach: 'puzzle7' }),
  w('fx', 'time_fx', 0, 'legendary', 'שברי הזמן', 'Time Shards', { prize: true, ach: 'lastking' }),
  w('petacc', 'party_hat', 0, 'legendary', 'כובע מסיבה לחיה', 'Pet Party Hat', { prize: true, ach: 'gifts10' }),
];
export const SEA_PRIZES = SET_ITEMS.filter((x) => x.sea).sort((a, b) => a.sea - b.sea).map((x) => x.id);
export const SEASON_ITEM = Object.fromEntries(SET_ITEMS.filter((x) => x.season != null).map((x) => [x.season, x.id]));
export const NEW_SLOTS = ['throne', 'pieces', 'fx', 'petacc'];

/** החיות של הסטים: [שם, שם באנגלית, שם קצר, שם קצר באנגלית, מחיר, קול, תיאור, תיאור באנגלית] */
const pet = (id, he, en, price, voice, desc, descEn, x = {}) => [id, { id, name: he, en, icon: 'paw', premium: true, set: true, price, voice, desc, descEn, ...x }];
export const SET_PETS = Object.fromEntries([
  pet('set_crab', 'סרטן החוף', 'Beach Crab', 600, 'crab', 'סרטן אדום עם צבתות גדולות', 'A red crab with big claws'),
  pet('set_hedgehog', 'קיפוד היער', 'Forest Hedgehog', 400, 'hedgehog', 'קיפוד עגלגל עם תפוח על הגב', 'A round hedgehog with an apple on its back'),
  pet('set_chick', 'האפרוח הטבח', 'Kitchen Chick', 550, 'chick', 'אפרוח צהוב ורעב', 'A hungry yellow chick'),
  pet('set_elephant', 'פילון', 'Baby Elephant', 900, 'elephant', 'פיל קטן עם אוזניים ענקיות', 'A baby elephant with huge ears'),
  pet('set_bee', 'דבורת הדבש', 'Honey Bee', 850, 'bee', 'דבורה עגולה שמזמזמת מסביב', 'A round bee that buzzes around', { flies: true }),
  pet('set_gummy', 'דובון גומי', 'Gummy Bear', 900, 'gummy', 'דובון מג׳לי אדום ומתוק', 'A sweet red jelly bear'),
  pet('set_robodog', 'כלב רובוט', 'Robot Dog', 1100, 'robodog', 'כלב צעצוע עם מפתח קפיץ', 'A toy dog with a wind-up key'),
  pet('set_cat', 'החתול השחור', 'Black Cat', 1300, 'cat', 'חתול שחור עם עיניים ירוקות', 'A black cat with green eyes'),
  pet('set_frog', 'צפרדע', 'Frog', 600, 'frog', 'צפרדע ירוקה ועגולה עם חיוך ענק', 'A round green frog with a huge smile'),
  pet('set_panda', 'פנדה אדומה', 'Red Panda', 700, 'panda', 'פנדה אדומה עם זנב מפוספס ועבה', 'A red panda with a thick striped tail'),
  pet('set_koala', 'קואלה', 'Koala', 750, 'koala', 'קואלה אפורה ורכה עם אוזניים צמריריות', 'A soft grey koala with woolly ears'),
  pet('set_octopus', 'תמנון', 'Octopus', 950, 'octopus', 'תמנון סגול עם שמונה זרועות', 'A purple octopus with eight arms'),
  pet('set_dino', 'גור דינוזאור', 'Baby Dinosaur', 1300, 'dino', 'טירנוזאור קטן עם ידיים קצרות', 'A little T-rex with tiny arms'),
  pet('set_alien', 'החייזר', 'Little Alien', 0, 'alien', 'חייזר ירוק בתוך צלחת מעופפת', 'A green alien in a flying saucer', { paid: 'set_space', flies: true }),
  pet('set_penguin', 'פינגווין', 'Penguin', 0, 'penguin', 'פינגווין שמנמן עם צעיף', 'A chubby penguin with a scarf', { paid: 'set_ice' }),
]);
