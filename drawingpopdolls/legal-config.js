/**
 * Public contact details for the legal pages of DrawingPop: Dolls (ציור צץ: בובות):
 * privacy.html, terms.html, accessibility.html and licenses.html.
 * This file is the ONLY place to set them. Until a value is filled in it stays a "[PLACEHOLDER]"
 * and the pages highlight it.
 *
 * Usage in a page (no inline script needed, so it works with a strict CSP):
 *   <script src="./legal-config.js" defer></script>
 *   <span data-legal="developer"></span>   → the developer's name
 *   <span data-legal="studio"></span>      → the studio name shown in Google Play
 *   <span data-legal="country"></span>     → the developer's country (the element's language decides the wording)
 *   <span data-legal="email"></span>       → a mailto: link to the contact email
 *   <a data-legal="devPage">text</a>       → a link to the developer page on Google Play (keeps the link text)
 *   <time data-legal="updated"></time>     → the "last updated" date: 7.12.2026 in Hebrew, 7 December 2026 in English
 */
window.LEGAL = {
  developer: 'Yaniv Edelstein',
  developerHe: 'יניב אדלשטיין',
  studio: 'EDE Studio',
  country: { en: 'Israel', he: 'ישראל' },
  email: 'yanivedelstein44@gmail.com',
  // The "EDE Studio" developer page on Google Play: the same address as the owl of the game (src/ui/edestudio.js DEV_URL).
  devPage: 'https://play.google.com/store/apps/developer?id=EDE+Studio',
  // The app's own Google Play page (package com.edestudio.drawingpopdolls).
  storePage: 'https://play.google.com/store/apps/details?id=com.edestudio.drawingpopdolls',
  updated: '2027-01-01',
};

(function () {
  function isPlaceholder(v) {
    return !v || /^\s*\[[^\]]*\]\s*$/.test(String(v));
  }
  function langOf(el) {
    var n = el.closest('[lang]');
    return (n && n.getAttribute('lang')) || document.documentElement.getAttribute('lang') || 'en';
  }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function formatDate(iso, lang) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
    if (!m) return String(iso);
    var d = +m[3], mo = +m[2], y = m[1];
    return lang === 'he' ? d + '.' + mo + '.' + y : d + ' ' + MONTHS[mo - 1] + ' ' + y;
  }
  function fill(root) {
    var L = window.LEGAL || {};
    var nodes = (root || document).querySelectorAll('[data-legal]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var key = el.getAttribute('data-legal');
      var lang = langOf(el);
      var val = L[key];
      if (key === 'developer' && lang === 'he' && L.developerHe) val = L.developerHe;
      if (val && typeof val === 'object') val = val[lang] || val.en;
      var ph = isPlaceholder(val);
      el.classList.toggle('ph', ph);
      if (key === 'email') {
        var text = val || '[CONTACT EMAIL]';
        if (ph) {
          el.textContent = text;
        } else if (el.tagName === 'A') {
          el.setAttribute('href', 'mailto:' + text);
          el.textContent = text;
        } else {
          var a = document.createElement('a');
          a.setAttribute('href', 'mailto:' + text);
          a.setAttribute('dir', 'ltr');
          a.textContent = text;
          el.textContent = '';
          el.appendChild(a);
        }
      } else if (key === 'devPage' || key === 'storePage') {
        if (el.tagName !== 'A') continue;
        if (ph) {
          el.removeAttribute('href');
          if (!el.hasAttribute('data-ph-shown')) {
            el.setAttribute('data-ph-shown', '');
            el.appendChild(document.createTextNode(' ' + String(val || '[LINK]')));
          }
        } else {
          el.setAttribute('href', String(val));
          el.setAttribute('rel', 'noopener noreferrer');
          el.setAttribute('target', '_blank');
        }
      } else if (key === 'updated') {
        el.textContent = ph ? String(val || '') : formatDate(val, lang);
        if (!ph && el.tagName === 'TIME') el.setAttribute('datetime', String(val));
      } else {
        el.textContent = val == null ? '' : String(val);
      }
    }
  }
  window.LEGAL_FILL = fill;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { fill(); });
  else fill();
})();
