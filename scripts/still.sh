#!/usr/bin/env bash
# 使い方: scripts/still.sh <CompositionId> <frame> [出力パス] [追加オプション...]
set -euo pipefail
cd "$(dirname "$0")/.."
id=$1; frame=$2; out=${3:-out/tmp/${id}_f${frame}.png}; shift 3 || shift $#
mkdir -p "$(dirname "$out")"
npx remotion still src/index.ts "$id" "$out" --frame="$frame" --gl=swangle --browser-executable="${CHROME_PATH:-/usr/bin/google-chrome}" --log=error "$@"
