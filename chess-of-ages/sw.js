/* Service Worker — שחמט העידנים (נוצר אוטומטית בכל build — אל תערוך את dist/sw.js) */
const BUILD = '1.11.0-1798910678584';
const PRECACHE = ["./","./accessibility.html","./assets/atomic-Bkis7ET-.ogg","./assets/boom-e0KLvP31.ogg","./assets/bubble_1-DKKRNOo1.ogg","./assets/bubble_2-tt5j8DJz.ogg","./assets/bubble_3-BJvS78om.ogg","./assets/coin_1-BUyrIoe-.ogg","./assets/coin_2-D1OAkHKF.ogg","./assets/coin_3-DNa0R8vZ.ogg","./assets/court_calm-DsHiTKlD.ogg","./assets/court_tense-Bu0SXnO4.ogg","./assets/deep_calm-BHd7-a-w.ogg","./assets/deep_tense-CgdRA52x.ogg","./assets/east_calm-C1lCkwCZ.ogg","./assets/east_tense-Vre9ndMy.ogg","./assets/esm-Bcqsw8eG.js","./assets/esm-CE4Mycs8.js","./assets/esm-DKOAlYo1.js","./assets/esm-DnkvIK2P.js","./assets/fakeBackend-tqTZDzt7.js","./assets/firebaseBackend-B2YxcfzG.js","./assets/fx_bubbles-VsCmT6vp.ogg","./assets/fx_candy-BLnVdF3Z.ogg","./assets/fx_coins-BY6IK5im.ogg","./assets/fx_gears-BCbUFXWV.ogg","./assets/fx_hearts-DWiODERI.ogg","./assets/fx_ice-DkLExBsZ.ogg","./assets/fx_leaves-BtlCxZ00.ogg","./assets/fx_petals-CgqCp-YM.ogg","./assets/fx_time-CTXlar1r.ogg","./assets/fx_wizard-Dhaj37xq.ogg","./assets/home_calm-DXljEULt.ogg","./assets/index-C8HLMigk.js","./assets/index-oiBsjuL2.css","./assets/lesson-BDJXOZBB.ogg","./assets/level-CKKdkuXX.ogg","./assets/lose-ErstBYXu.ogg","./assets/mv_glass_1-CT-TVrUB.ogg","./assets/mv_glass_2-DJj1PccE.ogg","./assets/mv_glass_3-Bm9eWcbp.ogg","./assets/mv_metal_1-oQLmrEjB.ogg","./assets/mv_metal_2-Y6Wco1k1.ogg","./assets/mv_metal_3-CpB3eb20.ogg","./assets/mv_soft_1-y9V7gJj3.ogg","./assets/mv_soft_2-G_J4jnoE.ogg","./assets/mv_soft_3-CTBaofd1.ogg","./assets/mv_stone_1-CP05J9I4.ogg","./assets/mv_stone_2-DmG1jJ7M.ogg","./assets/mv_stone_3-BhN3q11L.ogg","./assets/mv_wood_1-BEvvkHri.ogg","./assets/mv_wood_2-DD6dJlzS.ogg","./assets/mv_wood_3-B3HDUckh.ogg","./assets/pet_alien-D_85RFFS.ogg","./assets/pet_bee-Bj3rxi2P.ogg","./assets/pet_cat-Ds-JWSjp.ogg","./assets/pet_chick-6_lqKDDC.ogg","./assets/pet_crab-CVwIu7WQ.ogg","./assets/pet_dino-C0V6r2IM.ogg","./assets/pet_elephant-WC9RYRXw.ogg","./assets/pet_frog-CuFD1hNa.ogg","./assets/pet_gummy-DiYix2j6.ogg","./assets/pet_hedgehog-DketZ4cT.ogg","./assets/pet_koala-B2MwoLd8.ogg","./assets/pet_octopus-D8BqZNiC.ogg","./assets/pet_panda-Da73Q7t8.ogg","./assets/pet_penguin-D6JhGdMo.ogg","./assets/pet_robodog-CHVWkKKK.ogg","./assets/rubik-hebrew-400-normal-BQDoxs6C.woff","./assets/rubik-hebrew-400-normal-Dp0lvSRB.woff2","./assets/rubik-hebrew-500-normal--anb7y8_.woff","./assets/rubik-hebrew-500-normal-B_5jqoVI.woff2","./assets/rubik-hebrew-700-normal-B2Hm7hpE.woff","./assets/rubik-hebrew-700-normal-Da14F88e.woff2","./assets/rubik-hebrew-800-normal-CEoY7Wj3.woff2","./assets/rubik-hebrew-800-normal-DgqUxLtA.woff","./assets/rubik-latin-400-normal-BV1Ho3GG.woff","./assets/rubik-latin-400-normal-j0pmKyiQ.woff2","./assets/rubik-latin-700-normal-D-tMm-eS.woff2","./assets/rubik-latin-700-normal-KHOtubUA.woff","./assets/rubik-latin-800-normal-BtaGuVpR.woff2","./assets/rubik-latin-800-normal-Dq1miTTj.woff","./assets/sands_calm-D5BCUFRM.ogg","./assets/sands_tense-B_cpW8ff.ogg","./assets/stars_calm-Lb9HWM41.ogg","./assets/stars_tense-BBhmLsm5.ogg","./assets/take-DrRbTaIT.ogg","./assets/web-B9H8Hyj8.js","./assets/web-Bj6y2Joq.js","./assets/web-DT3ZC6YJ.js","./assets/web-DrnJuUR9.js","./assets/whirlpool-DRdVrGFD.ogg","./assets/wild_calm-wzGv3RRu.ogg","./assets/wild_tense-sgIXBoKI.ogg","./assets/win-K8P3RVtG.ogg","./cinema/trailer-en.jpg","./cinema/trailer-he.jpg","./icons/apple-touch-icon.png","./icons/emblem.webp","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./index.html","./landing.html","./legal-config.js","./legal-page.js","./legal.css","./licenses.html","./manifest.he.json","./manifest.json","./og-image.jpg","./privacy.html","./terms.html","./test.html"];
// מטמונים משותפים לכל ה-Service Workers באותו origin (באתר יש גם את תיקיית ערוץ Google Play ופרויקטים אחרים),
// לכן השם כולל את ה-scope: SW אחד לעולם לא מוחק מטמון של אחר
const SCOPE = self.registration.scope;
const PREFIX = `chess-ages:${new URL(SCOPE).pathname}:`;
const CACHE = `${PREFIX}${BUILD}`;
const LEGACY = /^chess-ages-\d/; // שמות עד 1.3.17 (בלי scope) — תמיד בניות ישנות של המשחק הזה
const scoped = (u) => new URL(u, SCOPE).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PRECACHE.map((u) => new Request(scoped(u), { cache: 'reload' })));
    // התקנה ראשונה — מפעילים מיד. עדכון — ממתינים שהאפליקציה תבקש (ברגע בטוח במשחק)
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('message', (event) => {
  const d = event.data;
  if (d === 'SKIP_WAITING' || (d && d.type === 'SKIP_WAITING')) self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE && (k.startsWith(PREFIX) || LEGACY.test(k))).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // רק קבצים מתוך התיקייה שלנו — תיקיות אחרות באתר (ערוץ Google Play, פרויקטים אחרים) לא שלנו
  if (!req.url.startsWith(SCOPE)) return;
  // קבצי עדכון — תמיד מהרשת
  if (url.pathname.endsWith('/version.json') || url.pathname.includes('/update/')) return;
  if (req.mode === 'navigate') {
    // ניווט לקובץ שאינו דף (APK, zip, תמונה, json) — ישר מהרשת, לא מעטפת המשחק
    if (/\.[a-z0-9]+$/i.test(url.pathname) && !/\.html$/i.test(url.pathname)) return;
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      // עמודים סטטיים נוספים (למשל privacy.html) — מהמטמון או מהרשת, לא מעטפת המשחק
      if (/\.html$/.test(url.pathname) && !url.pathname.endsWith('/index.html')) {
        const page = await cache.match(req, { ignoreSearch: true });
        if (page) return page;
        try { return await fetch(req); } catch { /* offline — נופלים למעטפת */ }
      }
      return (await cache.match(scoped('./index.html'))) || (await cache.match(scoped('./'))) || fetch(req);
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (err) {
      return Response.error();
    }
  })());
});
