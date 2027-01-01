#!/usr/bin/env bash
# האם הקוד שבקומיט עבר את מעגל הבדיקות (qa/gate.py)? אם לא, מריץ אותו עכשיו. רמה: quick או full
set -euo pipefail
cd "$(dirname "$0")/.."
LEVEL="${1:-quick}"; STAMP="$(git rev-parse --git-common-dir)/coa-gate.json"; TREE="$(git rev-parse "HEAD:./")"
if node -e 'const g=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));process.exit(g.ok&&g.tree===process.argv[2]&&(g.level==="full"||process.argv[3]==="quick")?0:1)' "$STAMP" "$TREE" "$LEVEL" 2>/dev/null; then echo "✔ הקוד הזה כבר עבר את מעגל הבדיקות"; exit 0; fi
if command -v python3 >/dev/null; then PY=python3; else PY="py -3"; fi
$PY qa/gate.py "$LEVEL"
