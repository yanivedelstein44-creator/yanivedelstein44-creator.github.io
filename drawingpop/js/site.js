// ציור צץ / DrawingPop landing page. No analytics, no cookies, no storage.
// The trailer is a click-to-load placeholder: nothing from YouTube is requested until the visitor presses play.
'use strict';

// The trailer on YouTube (unlisted, made for kids), one per language. It is loaded from youtube-nocookie.com only after a click. The CSP in each page already allows that frame.
const TRAILER_IDS = { he: 'qzCCEO6fHtY', en: 'ucoP3SbVSw0' };

(function trailer() {
  const btn = document.querySelector('[data-trailer]');
  if (!btn) return;
  const status = document.querySelector('[data-trailer-status]');
  btn.addEventListener('click', () => {
    const lang = document.documentElement.lang === 'he' ? 'he' : 'en';
    const id = TRAILER_IDS[lang];
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      if (status) status.textContent = btn.dataset.soon || '';
      return;
    }
    const frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) +
      '?autoplay=1&rel=0&modestbranding=1&hl=' + lang;
    frame.title = btn.dataset.frameTitle || 'Trailer';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    btn.replaceWith(frame);
    frame.focus();
  });
})();
