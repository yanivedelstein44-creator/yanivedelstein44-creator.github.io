# Chess of Ages — Android (APK)

עטיפת Capacitor לאנדרואיד של המשחק שבתיקייה `../chess-of-ages`.

- **כאן נבנה הטסט, "Chess of Ages Test"**, מהחבילה שבערוץ `chess-of-ages-test/`. עדכון רגיל של הטסט: `npm run beta` ב-`chess-of-ages-src/`, בלי APK.
- **APK חדש** (רק לשינויים נייטיב): שינוי בתיקייה הזו מפעיל את `.github/workflows/chess-of-ages-apk.yml`, שבונה APK לא חתום לענף `chess-of-ages-apk`. חותמים במפתח הקבוע (לא בריפו), והקובץ עולה ל-`chess-of-ages-test/download/chess-of-ages-test.apk`.

## גרסת Google Play (ערוץ נפרד)

שתי גרסאות מאותו קוד:

| | טסט (Chess of Ages Test) | Google Play |
|---|---|---|
| מזהה חבילה | `com.chessofages.kingdombuilder` | `com.chessofages.islandrealms` |
| חתימה | המפתח הקבוע של ה-APK | Play App Signing (מפתח של Google) + מפתח העלאה |
| עדכוני OTA | `chess-of-ages-test/version.json` | `chess-of-ages-play/version.json` |
| עדכון נייטיב | הורדת APK מהאתר | רק דרך Google Play |
| קניות בכסף | קופת בדיקה | רק Google Play Billing (עד החיבור: "בקרוב") |
| בדיקת גיל לפי חוק | אין | Play Age Signals: `native/AgeSignalsPlugin.java` (מעטיפה 1004) |

- **קידום גרסה ל-Play:** אחרי `npm run beta` ובדיקה בטסט — `scripts/publish-release.sh`. הוא בונה את אותה גרסה עם `VITE_STORE=play` ומעתיק ל-`chess-of-ages-play/` רק את `version.json` ואת החבילה. שחקני Play מקבלים אותה כעדכון OTA.
- **AAB חדש** (העלאה ראשונה ושינויים נייטיב): הפעלה ידנית של `.github/workflows/chess-of-ages-aab.yml` (הקובץ `chess-of-ages-aab.yml` כאן), שמריץ את `build-aab.sh` על החבילה שבערוץ Play ודוחף AAB לא חתום לענף `chess-of-ages-aab`. חתימה מקומית במפתח ההעלאה: `sign-aab.sh` (המפתח נוצר פעם אחת ב-`make-upload-key.sh`, מחוץ לריפו). את ה-AAB החתום מעלים ל-Play Console.
- **מעבר ל-Cloudflare Pages בעתיד** (אם התעבורה מתקרבת ל-100 GB בחודש): מגדירים `PLAY_UPDATE_BASE`/`VITE_UPDATE_BASE` לכתובת החדשה ומקדמים פעם אחת לערוץ הישן — האפליקציות עוברות לכתובת החדשה בעדכון OTA רגיל, בלי AAB חדש.
