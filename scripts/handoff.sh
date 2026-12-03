#!/usr/bin/env bash
# つなぎ目の引き渡し素材：末尾2秒のクリップ、最終フレームのPNG（transition_se.wav は gen_audio.py が出力）
# 使い方: scripts/handoff.sh <AI検証パートのmp4>
set -euo pipefail
cd "$(dirname "$0")/.."
src=${1:-out/ai_part.mp4}
mkdir -p out/handoff
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$src")
start=$(python3 -c "print(max(0, $dur - 2.0))")
ffmpeg -hide_banner -loglevel error -y -ss "$start" -i "$src" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k out/handoff/tail_2s.mp4
ffmpeg -hide_banner -loglevel error -y -sseof -0.05 -i "$src" -frames:v 1 -update 1 out/handoff/last_frame.png
[ -f out/handoff/transition_se.wav ] || python3 scripts/gen_audio.py
ls -la out/handoff
