#!/usr/bin/env python3
"""動画から各シーンの代表フレームを抜き出して out/contact_sheet.png を作る。
使い方: python3 scripts/contact_sheet.py <動画> [出力png]"""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
video = sys.argv[1]
dst = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'out/contact_sheet.png')
d = json.load(open(os.path.join(ROOT, 'src/data/script.json')))
picks = [(sc['id'], sc['start_s'] + sc['duration_s'] * (0.5 if 'card' in sc['id'] else 0.75)) for sc in d['scenes']]
picks.insert(15, ('S15_shrine (end)', 47.8))
picks.append(('S16 last frame', 49.95))
TW, TH = 270, 480
cols = 6
rows = (len(picks) + cols - 1) // cols
sheet = Image.new('RGB', (cols * TW, rows * (TH + 40)), (16, 16, 16))
font = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 22)
draw = ImageDraw.Draw(sheet)
with tempfile.TemporaryDirectory() as tmp:
    for i, (sid, t) in enumerate(picks):
        f = os.path.join(tmp, f'{i}.png')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', f'{t:.3f}', '-i', video, '-frames:v', '1', f], check=True)
        im = Image.open(f).convert('RGB').resize((TW, TH))
        x, y = (i % cols) * TW, (i // cols) * (TH + 40)
        sheet.paste(im, (x, y + 40))
        draw.text((x + 8, y + 6), f'{t:5.1f}s {sid}', fill=(255, 255, 255), font=font)
sheet.save(dst)
print('->', dst)
