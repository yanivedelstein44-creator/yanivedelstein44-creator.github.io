// Illustrations for the "מצב השוק" card of the markets screen: a bear (weak), a pair of scales (neutral) and a bull
// (supportive). Original drawings, one style: flat shapes with one outline width (2.5 in a 64 box), a front-facing head
// and a small price line under it that falls for the bear and rises for the bull; the scales hang level.
// Colors come from the tokens only, through the .rga--* rules in css/viz.css (light and dark).
// Decorative: the state's name ("שוק חלש") is always written beside the drawing, so the SVG is hidden from readers.
import { svg } from "../dom.js";

export const REGIME_ART_STATES = ["weak", "caution", "supportive"];

// Classes inside a drawing: rga__body (main fill + outline), rga__mid (deeper tone + outline), rga__pale (light fill +
// outline), rga__ink (solid dark detail), rga__line (outline only), rga__trend (the price line).
const ART = {
  // bear: round ears, a wide round head, a pale muzzle, slanted brows, a falling price line
  weak: `
    <circle class="rga__mid" cx="16.5" cy="13.5" r="7.5"/>
    <circle class="rga__mid" cx="47.5" cy="13.5" r="7.5"/>
    <path class="rga__body" d="M32 8.5c12.5 0 21.5 8 21.5 18.8 0 11-9 18.2-21.5 18.2s-21.5-7.200-21.500-18.200C10.500 16.500 19.500 8.500 32 8.500z"/>
    <ellipse class="rga__pale" cx="32" cy="34.5" rx="10" ry="7.8"/>
    <path class="rga__ink" d="M27.6 30.200h8.800c1.300 0 1.800 1.200.900 2.200l-3.600 3.700c-.9.9-2.500.9-3.400 0l-3.600-3.700c-.9-1-.4-2.200.9-2.200z"/>
    <path class="rga__line" d="M28 40.200c2.400-1.700 5.600-1.700 8 0"/>
    <circle class="rga__ink" cx="22.5" cy="25.5" r="2.300"/>
    <circle class="rga__ink" cx="41.5" cy="25.5" r="2.300"/>
    <path class="rga__line" d="M18 19.500l7.500 2.600M46 19.500l-7.500 2.600"/>
    <path class="rga__trend" d="M9 50.500l9.500 2.500 7-2 10.500 6 7.500-1.500 9.500 4.500"/>
    <path class="rga__trend" d="M47 60.300l6 -.3 -1.700-5.700"/>`,
  // scales: a post on a base, a level beam, two hanging pans
  caution: `
    <path class="rga__line" d="M11 20l-7 17M11 20l7 17M53 20l-7 17M53 20l7 17"/>
    <path class="rga__body" d="M2.500 37h17c0 5.200-3.800 8.500-8.500 8.500S2.500 42.200 2.500 37z"/>
    <path class="rga__body" d="M44.500 37h17c0 5.200-3.800 8.500-8.500 8.500s-8.500-3.300-8.500-8.500z"/>
    <path class="rga__mid" d="M30 19h4v34h-4z"/>
    <path class="rga__mid" d="M9 17.500h46a2.500 2.500 0 0 1 0 5H9a2.500 2.500 0 0 1 0-5z"/>
    <circle class="rga__pale" cx="32" cy="12" r="5"/>
    <path class="rga__body" d="M21.500 53h21c1.700 0 3 1.300 3 3v1.500c0 1.100-.9 2-2 2h-23c-1.100 0-2-.9-2-2V56c0-1.700 1.300-3 3-3z"/>`,
  // bull: horns that curve up, leaf ears, a head that narrows to a wide snout, a rising price line
  supportive: `
    <path class="rga__pale" d="M17.500 20.500C9 20.500 4.500 13.500 6.500 4.500c3 6 7.500 8.500 14 8.800z"/>
    <path class="rga__pale" d="M46.500 20.500c8.500 0 13-7 11-16-3 6-7.500 8.500-14 8.800z"/>
    <path class="rga__mid" d="M15.500 24.500c-5-2.300-9.500-1.200-12.500 2.300 3.500 3.400 8.500 4 13 1.700z"/>
    <path class="rga__mid" d="M48.500 24.500c5-2.300 9.500-1.200 12.500 2.300-3.500 3.400-8.500 4-13 1.700z"/>
    <path class="rga__body" d="M18 14.500c8-3 20-3 28 0 3.500 7 2 15.500-2 22-1.500 2.500-5.500 4-12 4s-10.500-1.500-12-4c-4-6.500-5.500-15-2-22z"/>
    <path class="rga__mid" d="M32 31.500c7.200 0 12.500 3.300 12.500 8 0 4.500-5.300 7.500-12.500 7.500s-12.500-3-12.500-7.500c0-4.700 5.300-8 12.500-8z"/>
    <circle class="rga__ink" cx="27.500" cy="39.500" r="1.900"/>
    <circle class="rga__ink" cx="36.500" cy="39.500" r="1.900"/>
    <circle class="rga__ink" cx="24.500" cy="24.500" r="2.300"/>
    <circle class="rga__ink" cx="39.500" cy="24.500" r="2.300"/>
    <path class="rga__line" d="M20.500 19.800l6.500 1.200M43.500 19.800l-6.500 1.200"/>
    <path class="rga__trend" d="M9 60.500l9.500-3.500 7 2 10.500-6.500 7.500 1.500 9.500-5"/>
    <path class="rga__trend" d="M47 48.500l6 .5-1.700 5.700"/>`,
};

/**
 * The drawing of one market state.
 * @param {"weak"|"caution"|"supportive"} state
 * @param {{size?: number}} [opts] size in CSS pixels (the drawing is square; readable from 48)
 * @returns {SVGSVGElement|null} null for an unknown state
 */
export function regimeArt(state, { size = 64 } = {}) {
  if (!Object.hasOwn(ART, state)) return null;
  const px = Number.isFinite(+size) && +size > 0 ? +size : 64;
  return svg(
    `<svg xmlns="http://www.w3.org/2000/svg" class="rga rga--${state}" data-state="${state}" width="${px}" height="${px}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${ART[state]}</svg>`
  );
}
