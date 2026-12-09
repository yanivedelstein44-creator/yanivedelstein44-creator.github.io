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

// Facebook's, Instagram's and Messenger's own browsers are not signed in to Google, so the testers' group can't be joined
// there: the banner asks to open the page in Chrome (on Android its button does it, through an intent link)
(function inAppBrowser() {
  const ua = navigator.userAgent || '';
  if (!/FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger|musical_ly|TikTok|Bytedance/i.test(ua)) return;
  const b = document.getElementById('iab'), a = document.getElementById('iab-open');
  if (!b || !a) return;
  b.hidden = false;
  if (/Android/i.test(ua)) a.href = 'intent://' + location.host + location.pathname + location.search + '#Intent;scheme=https;package=com.android.chrome;end';
  else a.hidden = true;
})();
