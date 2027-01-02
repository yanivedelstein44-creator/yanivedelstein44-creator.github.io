// ציור צץ: בובות / DrawingPop: Dolls landing page. No analytics, no cookies, no storage.
// The trailer is a click-to-load placeholder: nothing from YouTube is requested until the visitor presses play.
'use strict';

// TODO(trailer): put the YouTube video id here when the trailer is uploaded (e.g. 'AbCdEfGhIjk').
// It is loaded from youtube-nocookie.com only after a click. The CSP in each page already allows that frame.
const TRAILER_VIDEO_ID = '';

(function trailer() {
  const btn = document.querySelector('[data-trailer]');
  if (!btn) return;
  const status = document.querySelector('[data-trailer-status]');
  btn.addEventListener('click', () => {
    const id = TRAILER_VIDEO_ID.trim();
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      if (status) status.textContent = btn.dataset.soon || '';
      return;
    }
    const frame = document.createElement('iframe');
    const lang = document.documentElement.lang === 'he' ? 'he' : 'en';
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
