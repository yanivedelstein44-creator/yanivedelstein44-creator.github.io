/**
 * חתימת EDE Studio (הסקיל ede-studio-signature): סמל הינשוף, שורת זכויות היוצרים והקישור לדף המפתח ב-Google Play.
 * מקור אחד לכל המשחק — לא מעתיקים את הסמל או את השורה למקומות אחרים.
 */
import { Capacitor } from '@capacitor/core';
import { getLang } from './i18n.js';
import { APP_VERSION, BUILD_TIME } from '../config/AppConfig.js';

const FIRST_YEAR = 2026;
const BUILD_YEAR = BUILD_TIME ? new Date(BUILD_TIME).getFullYear() : FIRST_YEAR;
export const COPYRIGHT_YEARS = BUILD_YEAR > FIRST_YEAR ? `${FIRST_YEAR}–${BUILD_YEAR}` : `${FIRST_YEAR}`;

const DEV_MARKET = 'market://search?q=pub:EDE+Studio';
const DEV_WEB = 'https://play.google.com/store/apps/developer?id=EDE+Studio';

/** סמל הינשוף. small = הגרסה לגדלים של 24–32px (קו עבה יותר) */
export function owlSVG({ line = '#FFF6D8', eyes = '#F2C94C', small = false, cls = '' } = {}) {
  return small
    ? `<svg class="${cls}" viewBox="2 8 108 75" aria-hidden="true" focusable="false"><g fill="none" stroke="${line}" stroke-width="11" stroke-linecap="round"><circle cx="28" cy="46" r="18.5"/><circle cx="84" cy="46" r="18.5"/><path d="M36.69 29.67 L9.32 15.12 M75.31 29.67 L102.68 15.12"/></g><path d="M48 66 H64 L56 81 Z" fill="${line}"/><g fill="${eyes}"><circle cx="30" cy="45" r="6"/><circle cx="82" cy="45" r="6"/></g></svg>`
    : `<svg class="${cls}" viewBox="4 12 104 69.5" aria-hidden="true" focusable="false"><g fill="none" stroke="${line}" stroke-width="8" stroke-linecap="round"><circle cx="29" cy="46" r="19"/><circle cx="83" cy="46" r="19"/><path d="M36.12 28.38 L10.16 17.89 M75.88 28.38 L101.84 17.89"/></g><path d="M49 64.5 H63 L56 78.5 Z" fill="${line}" stroke="${line}" stroke-width="2" stroke-linejoin="round"/><g fill="${eyes}"><circle cx="31.5" cy="44.5" r="7"/><circle cx="80.5" cy="44.5" r="7"/></g></svg>`;
}

/** "© 2026 EDE Studio. כל הזכויות שמורות." בשפת המשחק */
export function copyrightText() {
  return getLang() === 'he' ? `© ${COPYRIGHT_YEARS} EDE Studio. כל הזכויות שמורות.` : `© ${COPYRIGHT_YEARS} EDE Studio. All rights reserved.`;
}
export const versionText = () => `${getLang() === 'he' ? 'גרסה' : 'Version'} ${APP_VERSION}`;
export const licensesText = () => (getLang() === 'he' ? 'רישיונות' : 'Licenses');
export const moreGamesLabel = () => (getLang() === 'he' ? 'EDE Studio · עוד משחקים ב-Google Play' : 'EDE Studio · More games on Google Play');

/** דף המפתח ב-Google Play (כל המשחקים והאפליקציות). באפליקציה: חנות Play; אחרת: בדפדפן */
export function openDeveloperPage() {
  const native = Capacitor?.isNativePlatform?.() || false;
  if (native) {
    try { location.href = DEV_MARKET; return; } catch { /* נופל לדפדפן */ }
  }
  window.open(DEV_WEB, '_blank', 'noopener');
}
