#!/usr/bin/env bash
# audio/sounds.ede → EDE Studio (wav) → audio/out/*.ogg קטנים, שנכנסים לבנייה. דורש ffmpeg ו-EDE Studio (EDE=נתיב ל-bin/ede.js)
set -euo pipefail
cd "$(dirname "$0")/.."
T="${1:-$(mktemp -d)}"; EDE="${EDE:-/home/claude/ede-studio/bin/ede.js}"
[ -d "$T/music" ] || node "$EDE" render audio/sounds.ede -o "$T" --format wav >/dev/null
rm -rf audio/out; mkdir -p audio/out
enc() { ffmpeg -v error -y -i "$1" -af "$2" ${4:-} -c:a libvorbis -q:a "$3" -map_metadata -1 "audio/out/$(basename "${1%.wav}").ogg"; }
for f in "$T"/music/*_calm.wav "$T"/music/*_tense.wav; do enc "$f" anull 0; done
rm -f audio/out/home_calm.ogg; enc "$T/music/home.wav" anull 0; mv audio/out/home.ogg audio/out/home_calm.ogg
for f in "$T"/sfx/mv_*.wav; do enc "$f" "afade=t=out:st=0.32:d=0.3,atrim=0:0.62" 2 "-ac 1"; done
for f in "$T"/sfx/bubble_*.wav "$T"/sfx/coin_*.wav; do enc "$f" "afade=t=out:st=0.5:d=0.35,atrim=0:0.85" 2 "-ac 1"; done
enc "$T/sfx/take.wav" "afade=t=out:st=0.5:d=0.35,atrim=0:0.85" 2 "-ac 1"
for f in "$T"/sfx/pet_*.wav; do enc "$f" "afade=t=out:st=0.55:d=0.3,atrim=0:0.85" 1 "-ac 1"; done
for f in "$T"/sfx/fx_*.wav; do enc "$f" "afade=t=out:st=0.8:d=0.5,atrim=0:1.3" 1 "-ac 1"; done
enc "$T/sfx/boom.wav" "afade=t=out:st=1.2:d=0.7,atrim=0:1.9" 2 "-ac 1"
enc "$T/sfx/atomic.wav" "afade=t=out:st=1.4:d=1.1,atrim=0:2.5" 2
enc "$T/sfx/whirlpool.wav" "afade=t=out:st=2.4:d=0.8,atrim=0:3.2" 1
for f in win lose level lesson; do enc "$T/music/$f.wav" "afade=t=out:st=2.8:d=0.8,atrim=0:3.6" 1; done
du -sh audio/out
