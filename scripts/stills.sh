#!/usr/bin/env bash
# バンドル済み build/ から複数の静止画を出す。使い方: scripts/stills.sh "CompId:frame" ...
set -uo pipefail
cd "$(dirname "$0")/.."
mkdir -p out/tmp
for spec in "$@"; do
  id=${spec%%:*}; fr=${spec##*:}
  npx remotion still build "$id" "out/tmp/${id}_f${fr}.png" --frame="$fr" --gl=swangle --browser-executable="${CHROME_PATH:-/usr/bin/google-chrome}" --log=error ${STILL_OPTS:-} || echo "FAILED $spec"
done
