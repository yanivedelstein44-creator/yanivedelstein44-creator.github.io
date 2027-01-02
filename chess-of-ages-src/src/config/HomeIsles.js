/**
 * איי בית: איים שאינם שלב. אין להם מספר, אין בהם בוט לכבוש, והם לא נספרים ב-129.
 * המזהה שלילי, כדי שלא יתנגש עם האיים הרגילים ועם איי הפרימיום. הם פתוחים תמיד.
 */
export const SCHOOL_ID = -1;
/** הסיפון של גנבי הזמן: לא במפה, מגיעים אליו מהספינה (Thieves.js) */
export const DECK_ID = -21;
export const HOME_ISLES = [SCHOOL_ID];
export const isHomeIsle = (id) => id < 0;
/** מקום במפה (ליד אי הבית, רחוק משאר האיים), גודל, והאי שממנו לקוחה צורת החוף */
export const HOME_ISLE = { [SCHOOL_ID]: { x: 7.8, z: -1.7, scale: 1.4, shape: 21 } };
/** הזרע של צורת האי: לאי בית — של אי קיים, לשאר — המספר שלהם */
export const shapeSeed = (id) => HOME_ISLE[id]?.shape ?? Math.abs(id);
