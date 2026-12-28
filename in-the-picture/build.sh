#!/bin/sh
# One command: events -> picture -> score and foley -> master (-14 LUFS) -> poster
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
cd "$LIB"; mkdir -p "$HERE/out"
".venv/bin/python" core/audio/sampler.py --need "$HERE/mix.py"
node core/render/events.mjs "$HERE"
[ "$1" = mix ] || node core/render/video.mjs "$HERE" --fps 30 --workers "${WORKERS:-3}" --out "$HERE/out/video.mp4"
node core/render/readcheck.mjs "$HERE" --q nodraw=1
".venv/bin/python" "$HERE/mix.py"
sh "$HERE/master.sh"
