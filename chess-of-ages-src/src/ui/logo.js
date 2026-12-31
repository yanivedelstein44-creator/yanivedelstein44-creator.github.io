/**
 * הלוגו של Chess of Ages: Island Realms.
 * סמל: מלך זהב על אי קטן מול הזריחה (אותה תמונה כמו סמל האפליקציה), בתוך טבעת זהב.
 * כיתוב: CHESS OF AGES בזהב מוברש + סרט ארגמן עם ISLAND REALMS.
 * SVG עם תמונה אחת (public/icons/emblem.webp) — משמש במסך הפתיחה, בראש המסך, בסרט ובאייקונים.
 */
let seq = 0;

function defs(p) {
  return `<defs>
<linearGradient id="${p}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff9da"/><stop offset=".38" stop-color="#f8d772"/><stop offset=".52" stop-color="#c8952c"/><stop offset=".66" stop-color="#f4cf63"/><stop offset="1" stop-color="#8a5a14"/></linearGradient>
<linearGradient id="${p}gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3bc"/><stop offset=".45" stop-color="#e6b44c"/><stop offset=".7" stop-color="#b07a22"/><stop offset="1" stop-color="#6e450c"/></linearGradient>
<linearGradient id="${p}rb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3264a"/><stop offset=".55" stop-color="#7a1232"/><stop offset="1" stop-color="#4c0820"/></linearGradient>
<linearGradient id="${p}shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="${p}clip"><circle cx="100" cy="100" r="86"/></clipPath>
<filter id="${p}sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".55"/></filter>
</defs>`;
}

/** הסמל בלבד (viewBox 0 0 200 200): התמונה של הסמל הרשמי (public/icons) בתוך טבעת זהב */
export const EMBLEM_SRC = './icons/emblem.webp';
export function emblemSVG(p) {
  return `<g>
<circle cx="100" cy="100" r="96" fill="url(#${p}gd)" stroke="#2a1704" stroke-width="3"/>
<circle cx="100" cy="100" r="91" fill="none" stroke="#fff3c0" stroke-opacity=".55" stroke-width="1.5"/>
<image href="${EMBLEM_SRC}" x="13" y="13" width="174" height="174" clip-path="url(#${p}clip)"/>
<circle cx="100" cy="100" r="86" fill="none" stroke="#4a2e08" stroke-width="2.5"/>
</g>`;
}

/** The logo markup goes through innerHTML: escape the only text that comes from outside (the translated title) */
const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** לוגו מלא: סמל + כיתוב + סרט (viewBox 0 0 640 400) */
export function fullLogoSVG({ width = 320, title = 'Chess of Ages: Island Realms' } = {}) {
  const p = `lg${++seq}_`;
  return `<svg class="game-logo" direction="ltr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="${Number(width) || 320}" role="img" aria-label="${escAttr(title)}">${defs(p)}
<g transform="translate(220 0) scale(1)">${emblemSVG(p)}</g>
<g font-family="Cinzel, 'Trajan Pro', Georgia, 'Times New Roman', serif" font-weight="700" text-anchor="middle">
  <text x="320" y="282" font-size="70" letter-spacing="5" fill="url(#${p}g)" stroke="#2a1704" stroke-width="5" paint-order="stroke fill" filter="url(#${p}sh)">CHESS OF AGES</text>
</g>
<g filter="url(#${p}sh)">
  <path d="M140 304 H500 L486 322 L500 340 H140 L154 322 Z" fill="url(#${p}rb)" stroke="#f2c14e" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M140 304 L112 300 L124 322 L112 344 L140 340 Z" fill="#5c0c26" stroke="#f2c14e" stroke-width="2" stroke-linejoin="round"/>
  <path d="M500 304 L528 300 L516 322 L528 344 L500 340 Z" fill="#5c0c26" stroke="#f2c14e" stroke-width="2" stroke-linejoin="round"/>
  <text x="320" y="330" font-family="Cinzel, 'Trajan Pro', Georgia, serif" font-weight="700" font-size="22" letter-spacing="6" text-anchor="middle" fill="#ffe9a8">ISLAND REALMS</text>
</g>
</svg>`;
}

/** לוגו מצומצם לראש המסך (viewBox 0 0 252 52) */
export function compactLogoSVG({ height = 34, title = 'Chess of Ages: Island Realms' } = {}) {
  const p = `lc${++seq}_`;
  return `<svg class="game-logo compact" direction="ltr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 252 52" height="${Number(height) || 34}" role="img" aria-label="${escAttr(title)}">${defs(p)}
<g transform="translate(1 1) scale(0.25)">${emblemSVG(p)}</g>
<g font-family="Cinzel, 'Trajan Pro', Georgia, 'Times New Roman', serif" font-weight="700">
  <text x="58" y="30" font-size="19.5" letter-spacing="1" fill="url(#${p}g)" stroke="#2a1704" stroke-width="2.4" paint-order="stroke fill">CHESS OF AGES</text>
  <text x="59" y="45" font-size="9" letter-spacing="4.4" fill="#ffd970">ISLAND REALMS</text>
</g>
</svg>`;
}

/** סמל בלבד (לאייקונים ולמקומות קטנים) */
export function emblemOnlySVG({ size = 64, bg = false } = {}) {
  const p = `le${++seq}_`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}">${defs(p)}${bg ? '<rect width="200" height="200" fill="#120a2a"/>' : ''}${emblemSVG(p)}</svg>`;
}
