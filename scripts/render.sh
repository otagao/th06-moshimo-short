#!/usr/bin/env bash
# 分割レンダリング → 連結 → 音声を合成
# 使い方: scripts/render.sh <CompositionId> <出力mp4> [scale] [chunk]
#   例: scripts/render.sh FullPreview out/full_preview.mp4 0.5
# 映像はミュートでフレーム範囲ごとに書き出し、最後に public/audio/mix.wav（AI検証パート分）を合成する。
set -euo pipefail
cd "$(dirname "$0")/.."
comp=$1; out=$2; scale=${3:-1}; chunk=${4:-400}
crf=${CRF:-20}
work=out/parts/$comp; mkdir -p "$work" "$(dirname "$out")"
[ -f public/audio/mix.wav ] || python3 scripts/gen_audio.py
npx remotion bundle src/index.ts --out-dir=build --log=error >/dev/null
total=$(npx remotion compositions build 2>/dev/null | awk -v c="$comp" '$1==c {print $4}')
[ -n "$total" ] || { echo "composition not found: $comp"; exit 1; }
echo "[$comp] $total frames, scale=$scale, chunk=$chunk"
: > "$work/list.txt"
for ((s=0; s<total; s+=chunk)); do
  e=$((s+chunk-1)); ((e>=total)) && e=$((total-1))
  part="$work/part_$(printf %05d $s).mp4"
  if [ ! -f "$part" ] || [ "${FORCE:-0}" = 1 ]; then
    t0=$(date +%s)
    npx remotion render build "$comp" "$part" --frames=$s-$e --muted --scale=$scale --crf=$crf \
      --gl=swangle --browser-executable="${CHROME_PATH:-/usr/bin/google-chrome}" --log=error
    echo "  frames $s-$e done in $(( $(date +%s) - t0 ))s"
  fi
  echo "file '$(realpath "$part")'" >> "$work/list.txt"
done
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i "$work/list.txt" -c copy "$work/video.mp4"
# 音声：AI検証パートの mix.wav の後ろに無音を足して全体尺に合わせる
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$work/video.mp4")
ffmpeg -hide_banner -loglevel error -y -i "$work/video.mp4" -i public/audio/mix.wav \
  -filter_complex "[1:a]apad,atrim=0:${dur}[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -movflags +faststart "$out"
echo "wrote $out ($(du -h "$out" | cut -f1))"
