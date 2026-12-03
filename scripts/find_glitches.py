#!/usr/bin/env python3
"""レンダリング結果から「前後のコマと大きく違うのに、前後同士は似ている」単発の崩れコマを探す。
使い方: python3 scripts/find_glitches.py <mp4>  → 怪しいフレーム番号を出力"""
import subprocess, sys
import numpy as np
W, H = 54, 96
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
bad = []
for i in range(1, len(f) - 1):
    a = np.abs(f[i] - f[i - 1]).mean(); b = np.abs(f[i] - f[i + 1]).mean(); c = np.abs(f[i - 1] - f[i + 1]).mean()
    if min(a, b) > 6 and min(a, b) > 3 * (c + 0.5):
        bad.append((i, round(float(min(a, b)), 1), round(float(c), 1)))
print(len(f), 'frames;', 'suspects:', bad)
