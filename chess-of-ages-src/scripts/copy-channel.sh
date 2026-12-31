#!/usr/bin/env bash
# מעתיק בנייה לערוץ עדכונים (טסט או Play): רק version.json, החבילה האחרונה ודף מעבר לדפדפן. download/ ו-ads.json נשארים.
# שימוש: copy-channel.sh <תיקיית הבנייה> <תיקיית הערוץ> "<משפט לדף המעבר>"
set -euo pipefail
OUT="$1"; DEST="$2"; TEXT="$3"
BUNDLE="$(node -p "require('$OUT/version.json').bundle")"
rm -rf "$DEST/update" && mkdir -p "$DEST/update"
cp "$OUT/$BUNDLE" "$DEST/$BUNDLE"
cp "$OUT/version.json" "$DEST/version.json"
cat > "$DEST/index.html" <<HTML
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0; url=../chess-of-ages/">
<title>Chess of Ages: Island Realms</title>
</head>
<body>
<p>${TEXT} <a href="../chess-of-ages/">Play Chess of Ages in your browser</a>.</p>
</body>
</html>
HTML
