#!/usr/bin/env bash
# Claude Code on the web 環境設定用セットアップスクリプト案
# （環境設定の「Setup script」欄に貼る想定。リポジトリのチェックアウト先の親ディレクトリで実行される）
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
# ffmpeg（イメージに既にある場合も多い）、sox（SE生成）、日本語フォント（テロップの豆腐対策）
apt-get install -y -qq ffmpeg sox fonts-noto-cjk fonts-noto-cjk-extra
fc-cache -f >/dev/null

# Python: BGM・効果音の合成用
pip install -q numpy scipy pillow pyloudnorm

# Node 依存（Remotion 等）
if [ -d th06-moshimo-short ]; then
  (cd th06-moshimo-short && npm ci --no-fund --no-audit)
fi

# ナレーションは行わない方針のため VOICEVOX は不要。
# 将来使う場合のみ有効化（Docker Hub から pull）:
# docker pull voicevox/voicevox_engine:cpu-latest
