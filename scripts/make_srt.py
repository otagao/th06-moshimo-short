#!/usr/bin/env python3
"""script.json のテロップから out/subtitles.srt を作る（強調記号 [ ] { } は外す）。"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(ROOT, 'src/data/script.json')))
def ts(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
clean = lambda x: re.sub(r'[\[\]{}]', '', x)
out, n = [], 0
for sc in d['scenes']:
    if sc['block'] == '人力パート':
        continue
    lines = [clean(l) for l in sc.get('telop', [])]
    if sc.get('timecard'):
        lines = [sc['timecard']]
    if sc.get('big_number'):
        lines.append(f"{sc['big_number']['label']} {sc['big_number']['value']}")
    if sc.get('footnote'):
        lines.append(sc['footnote'])
    if not lines:
        continue
    n += 1
    start = sc['start_s'] + (0.1 if not sc.get('timecard') else 0)
    out.append(f"{n}\n{ts(start)} --> {ts(sc['start_s'] + sc['duration_s'] - 0.05)}\n" + '\n'.join(lines) + '\n')
open(os.path.join(ROOT, 'out/subtitles.srt'), 'w').write('\n'.join(out))
print(f'{n} cues -> out/subtitles.srt')
