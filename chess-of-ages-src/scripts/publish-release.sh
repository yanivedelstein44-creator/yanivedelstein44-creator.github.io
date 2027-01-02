#!/usr/bin/env bash
# הגרסה הרשמית: מפרסם יחד לווב (chess-of-ages/) ולעדכון הפנימי של Google Play (chess-of-ages-play/), בקומיט אחד.
# מריצים רק באישור יניב. נעצר אם הקוד לא זהה למה שפורסם אחרון לטסט (npm run beta).
# AAB חדש לחנות (שינוי נייטיב) הוא תהליך נפרד: chess-of-ages-app/build-aab.sh.
# שימוש:  npm run publish:release -- "מה חדש"      (BUMP=minor; NO_PUSH=1 — בלי commit/push)
set -euo pipefail
unset VITE_OPEN_TEST TEST_NUMBER # גרסה רשמית אף פעם לא נבנית פתוחה
NOTES="${1:-}"
cd "$(dirname "$0")/.."
SITE="$(cd .. && pwd)"; SRC="$(basename "$PWD")"
BASE="https://yanivedelstein44-creator.github.io"
WEB="$(mktemp -d)"; PLAY="$(mktemp -d)"; trap 'rm -rf "$WEB" "$PLAY"' EXIT
[ -z "$(git status --porcelain -- .)" ] || { echo "✘ יש שינויים שלא בקומיט ב-$SRC"; exit 1; }
[ -n "${NO_PUSH:-}" ] || git pull -q --rebase origin main

TESTED="$(node -p "try{require('$SITE/chess-of-ages-test/version.json').src}catch{''}")"
[ "$TESTED" = "$(git rev-parse "HEAD:$SRC")" ] || { echo "✘ הקוד שונה ממה שבטסט. קודם npm run beta ובדיקה בטלפון."; exit 1; }
# מעגל הבדיקות המלא (כל האיים, השיעורים, הקניות והזיכרון) על הקוד הזה בדיוק
bash scripts/need-gate.sh full

npm version "${BUMP:-patch}" --no-git-tag-version >/dev/null
VER="$(node -p "require('./package.json').version")"
export VITE_PUBLIC_URL="$BASE/chess-of-ages/" RELEASE_NOTES="$NOTES"
# ווב. כתובת ה-APK נשארת רק בשביל התקנות ישנות מהאתר, והיא מובילה לטסט
VITE_APK_URL="$BASE/chess-of-ages-test/download/chess-of-ages-test.apk" npx vite build --outDir "$WEB" --emptyOutDir
# Google Play: אסור להציע APK
VITE_STORE=play VITE_UPDATE_BASE="$BASE/chess-of-ages-play/" VITE_APK_URL="" npx vite build --outDir "$PLAY" --emptyOutDir
[ -z "$(node -p "require('$PLAY/version.json').apk||''")" ] || { echo "✘ לגרסת Play אסור להציע APK"; exit 1; }
# הטסט נבנה פתוח (VITE_OPEN_TEST). אם הערך נצרב בבנייה רשמית, עוצרים לפני שמשהו מוחלף
! grep -rqE 'VITE_OPEN_TEST["`'"'"']?:' "$WEB/assets" "$PLAY/assets" || { echo "✘ הגרסה הרשמית נבנתה פתוחה (VITE_OPEN_TEST)"; exit 1; }

find "$SITE/chess-of-ages" -mindepth 1 -maxdepth 1 ! -name download -exec rm -rf {} +
cp -r "$WEB/." "$SITE/chess-of-ages/"
rm -f "$SITE/chess-of-ages/_headers"
bash scripts/copy-channel.sh "$PLAY" "$SITE/chess-of-ages-play" "This folder holds updates for the Google Play app."

if [ -n "${NO_PUSH:-}" ]; then echo "✔ v${VER} הוכנה לווב ול-Play (NO_PUSH, לא פורסמה)"; exit 0; fi
cd "$SITE"
git add chess-of-ages chess-of-ages-play "$SRC/package.json" "$SRC/package-lock.json"
git commit -qm "Chess of Ages ${VER}: web + Google Play${NOTES:+: ${NOTES}}"
# ייתכן שפרויקט אחר באותו מאגר נדחף בזמן הבדיקות: מצרפים אותו ואז דוחפים
git pull -q --rebase origin main
git push -q origin HEAD:main
echo "✔ v${VER} פורסמה לווב ול-Google Play"
