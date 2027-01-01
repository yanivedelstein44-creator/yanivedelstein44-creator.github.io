#!/usr/bin/env bash
# טסט: מפרסם את הקוד הנוכחי לערוץ של אפליקציית הטסט בלבד (chess-of-ages-test/). החנות והווב לא משתנים.
# מריצים רק כשיניב מבקש "תעדכן את הטסט".
# שימוש:  npm run beta -- "מה חדש"      (NO_PUSH=1 — בלי commit/push)
set -euo pipefail
NOTES="${1:-}"
cd "$(dirname "$0")/.."
SITE="$(cd .. && pwd)"; SRC="$(basename "$PWD")"
BASE="https://yanivedelstein44-creator.github.io"
DEST="$SITE/chess-of-ages-test"
LOG="$(mktemp)"; OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
fail() { echo "✘ הטסט לא פורסם: $1 (לוג: $LOG)"; exit 1; }
[ -z "$(git status --porcelain -- .)" ] || fail "יש שינויים שלא בקומיט ב-$SRC"
if [ -z "${NO_PUSH:-}" ]; then git pull -q --rebase origin main >>"$LOG" 2>&1 || fail "git pull נכשל"; fi

N=$(( $(node -p "try{require('$DEST/version.json').test||0}catch{0}") + 1 ))
# טביעת האצבע של הקוד: publish-release.sh מפרסם רק קוד שזהה למה שהיה בטסט
SRC_TREE="$(git rev-parse "HEAD:$SRC")"
# מעגל הבדיקות: אם הקוד הזה עוד לא עבר אותו, הוא רץ עכשיו. נכשל: הטסט לא יוצא
bash scripts/need-gate.sh quick || { trap - EXIT; rm -rf "$OUT"; exit 1; }
# הכול פתוח בטסט (איים, פרימיום, סקינים, יהלומים): src/config/OpenTest.js
VITE_OPEN_TEST=1 TEST_NUMBER="$N" SRC_TREE="$SRC_TREE" RELEASE_NOTES="$NOTES" VITE_PUBLIC_URL="$BASE/chess-of-ages/" \
  VITE_UPDATE_BASE="$BASE/chess-of-ages-test/" VITE_APK_URL="$BASE/chess-of-ages-test/download/chess-of-ages-test.apk" \
  npx vite build --outDir "$OUT" --emptyOutDir >>"$LOG" 2>&1 || fail "הבנייה נכשלה"
VER="$(node -p "require('$OUT/version.json').version")"
bash scripts/copy-channel.sh "$OUT" "$DEST" "This folder holds updates for the test app."
if [ -n "${NO_PUSH:-}" ]; then echo "✔ טסט $VER הוכן (NO_PUSH, לא פורסם)"; exit 0; fi
cd "$SITE"
git add chess-of-ages-test || fail "git add נכשל"
git commit -qm "Chess of Ages Test ${VER}${NOTES:+: ${NOTES}}" || fail "git commit נכשל"
git push -q origin HEAD:main >>"$LOG" 2>&1 || fail "git push נדחה"
echo "✔ טסט $VER פורסם, קוד ${SRC_TREE:0:7}"
