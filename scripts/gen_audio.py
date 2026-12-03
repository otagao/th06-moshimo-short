#!/usr/bin/env python3
"""BGM・効果音をすべてコードで合成する（外部素材なし・原作音源とは無関係）。

出力:
  public/audio/se/<name>.wav   … 個別SE（確認・差し替え用）
  public/audio/bgm.wav         … BGMステム（AI検証パート50秒）
  public/audio/se.wav          … SEステム（audio_cues.json の配置どおり）
  public/audio/mix.wav         … BGM+SE（Remotion はこれを再生）
  out/stems/bgm.wav, out/stems/se.wav, out/handoff/transition_se.wav

ラウドネス: mix が -14 LUFS 前後になるよう、両ステムに同じゲインをかける
（ステムを足すと mix と一致する）。
"""
import json
import os
import sys

import numpy as np
import pyloudnorm as pyln
from scipy import signal
from scipy.io import wavfile

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(20020811)


# ---------------------------------------------------------------- 基本部品
def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def noise(dur):
    return rng.standard_normal(int(dur * SR))


def lp(x, f, order=2):
    b, a = signal.butter(order, f / (SR / 2), 'low')
    return signal.lfilter(b, a, x)


def hp(x, f, order=2):
    b, a = signal.butter(order, f / (SR / 2), 'high')
    return signal.lfilter(b, a, x)


def bp(x, lo, hi, order=2):
    b, a = signal.butter(order, [lo / (SR / 2), hi / (SR / 2)], 'band')
    return signal.lfilter(b, a, x)


def sweep_filter(x, f0, f1, kind='band', q=0.25, blocks=64):
    """ブロック単位でカットオフを動かすフィルタ（ウーッシュ用）。"""
    out = np.zeros_like(x)
    n = len(x)
    edges = np.linspace(0, n, blocks + 1).astype(int)
    zi = None
    for i in range(blocks):
        f = f0 * (f1 / f0) ** (i / max(1, blocks - 1))
        if kind == 'band':
            lo, hi = max(30, f * (1 - q)), min(SR / 2 - 100, f * (1 + q))
            b, a = signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band')
        else:
            b, a = signal.butter(2, min(f, SR / 2 - 100) / (SR / 2), 'low')
        if zi is None or len(zi) != max(len(a), len(b)) - 1:
            zi = signal.lfilter_zi(b, a) * 0
        seg, zi = signal.lfilter(b, a, x[edges[i]:edges[i + 1]], zi=zi)
        out[edges[i]:edges[i + 1]] = seg
    return out


def env_ad(n, attack, decay_tau):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    d = np.exp(-np.maximum(0, t - attack) / decay_tau)
    return a * d


def fade(x, fin=0.005, fout=0.02):
    n = len(x)
    i = min(n, int(fin * SR))
    o = min(n, int(fout * SR))
    x = x.copy()
    if i:
        x[:i] *= np.linspace(0, 1, i)
    if o:
        x[-o:] *= np.linspace(1, 0, o)
    return x


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) + 1e-9
    return x / m * peak


_IR_CACHE = {}


def reverb(x, decay=1.2, mix=0.25, tone=4000):
    key = (decay, tone)
    if key not in _IR_CACHE:
        n = int(decay * SR)
        ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR / (decay / 5))
        ir = lp(ir, tone)
        _IR_CACHE[key] = ir / np.sqrt(np.sum(ir ** 2))
    wet = signal.fftconvolve(x, _IR_CACHE[key])[: len(x) + int(decay * SR)]
    dry = np.concatenate([x, np.zeros(len(wet) - len(x))])
    return dry * (1 - mix) + wet * mix


def sine_sweep(f0, f1, dur, exp=True):
    t = t_axis(dur)
    if exp:
        f = f0 * (f1 / f0) ** (t / dur)
    else:
        f = f0 + (f1 - f0) * t / dur
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def stereo(x, width=0.0, pan=0.0):
    """モノ→ステレオ。width>0 なら片側をわずかに遅らせて広げる。"""
    d = int(width * 0.012 * SR)
    l = x
    r = np.concatenate([np.zeros(d), x])[: len(x)] if d else x
    gl = np.cos((pan + 1) * np.pi / 4)
    gr = np.sin((pan + 1) * np.pi / 4)
    return np.stack([l * gl, r * gr], axis=1) * np.sqrt(2)


# ---------------------------------------------------------------- SE
def se_riser_short():
    d = 1.15
    n = noise(d)
    x = sweep_filter(n, 200, 6000, 'band', 0.4) * 0.6
    x += sine_sweep(110, 880, d) * 0.25
    e = (t_axis(d) / d) ** 2.2
    return reverb(fade(x * e, 0.01, 0.01), 0.8, 0.2)


def se_impact_boom():
    d = 2.2
    t = t_axis(d)
    f = 38 + 70 * np.exp(-t / 0.08)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.7)
    crack = lp(noise(d), 2500) * np.exp(-t / 0.06) * 0.6
    body = lp(noise(d), 300) * np.exp(-t / 0.5) * 0.5
    x = np.tanh((sub * 1.3 + crack + body) * 1.5)
    return reverb(x, 2.0, 0.3, 2500)


def se_ui_pop():
    d = 0.09
    t = t_axis(d)
    f = 700 + 900 * (1 - np.exp(-t / 0.01))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(len(t), 0.002, 0.025)
    return reverb(x, 0.4, 0.15) * 0.6


def se_ui_beep():
    d = 0.16
    t = t_axis(d)
    x = (np.sin(2 * np.pi * 1760 * t) + 0.3 * np.sin(2 * np.pi * 3520 * t)) * env_ad(len(t), 0.003, 0.06)
    return reverb(x, 0.5, 0.15) * 0.5


def se_whoosh(d=0.9, f0=300, f1=3000):
    x = sweep_filter(noise(d), f0, f1, 'band', 0.5)
    t = t_axis(d)
    e = np.sin(np.pi * t / d) ** 2
    return reverb(fade(x * e), 0.6, 0.2)


def se_low_hiss():
    d = 2.2
    x = bp(noise(d), 120, 1400)
    t = t_axis(d)
    e = np.clip(t / 0.3, 0, 1) * np.clip((d - t) / 0.8, 0, 1)
    return fade(x * e * 0.8)


def se_tick_impact(heavy=False):
    d = 1.6 if heavy else 1.0
    t = t_axis(d)
    click = hp(noise(d), 3000) * np.exp(-t / 0.004) * 1.2
    f = (34 if heavy else 45) + 60 * np.exp(-t / 0.05)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.5 if heavy else 0.28))
    x = np.tanh((click + boom * (1.4 if heavy else 1.0)) * 1.4)
    if heavy:
        x += lp(noise(d), 600) * np.exp(-t / 0.4) * 0.3
    return reverb(x, 1.4 if heavy else 0.9, 0.25, 3000)


def se_graph_drop():
    d = 0.7
    x = sine_sweep(1100, 180, d) * env_ad(int(d * SR), 0.005, 0.35)
    x += sine_sweep(1650, 270, d) * env_ad(int(d * SR), 0.005, 0.25) * 0.3
    return reverb(x, 0.8, 0.2) * 0.55


def se_lantern_click():
    d = 0.6
    t = t_axis(d)
    click = bp(noise(d), 1500, 6000) * np.exp(-t / 0.003)
    ring = np.sin(2 * np.pi * 2300 * t) * np.exp(-t / 0.12) * 0.15
    warm = lp(noise(d), 900) * np.exp(-t / 0.15) * 0.2  # 火がつく「ボッ」
    return reverb(click + ring + warm, 0.6, 0.2) * 0.7


def se_wind_low(d=5.5):
    n = noise(d + 1)
    x = lp(n, 500) + bp(n, 600, 1800) * 0.25
    t = t_axis(d + 1)
    mod = 0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t + 1.0) * np.sin(2 * np.pi * 0.11 * t)
    x = (x * mod)[: int(d * SR)]
    return fade(x * 0.5, 0.6, 0.8)


def se_zoom_whoosh():
    return se_whoosh(0.5, 400, 7000)


def se_cell_hum(d=4.5):
    t = t_axis(d)
    x = sum(np.sin(2 * np.pi * 110 * k * t) / k for k in (1, 2, 3, 5))
    x *= 0.6 + 0.4 * np.sin(2 * np.pi * 6 * t)
    x = lp(x, 900) * 0.25
    # 光が弱まる＝後半に向けて音もしぼむ
    x *= np.linspace(1.0, 0.35, len(t))
    return fade(x, 0.3, 0.5)


def se_water_low(d=5.5):
    n = noise(d)
    x = lp(n, 350) * 0.8
    t = t_axis(d)
    # こもった泡
    for i in range(14):
        t0 = rng.uniform(0.2, d - 0.3)
        f0 = rng.uniform(180, 420)
        k = int(t0 * SR)
        m = int(0.12 * SR)
        tt = np.arange(m) / SR
        bub = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2.5 * tt)) / SR) * np.exp(-tt / 0.03)
        x[k:k + m] += lp(bub, 900)[: len(x[k:k + m])] * 0.4
    return fade(x * 0.6, 0.5, 0.8)


def se_clock_tick_fast(d=4.3):
    x = np.zeros(int(d * SR) + SR)
    t, interval, k = 0.0, 0.5, 0
    while t < d:
        m = int(0.05 * SR)
        tt = np.arange(m) / SR
        f = 3200 if k % 2 == 0 else 2600
        tick = (bp(noise(0.05), f * 0.8, f * 1.2) * np.exp(-tt / 0.004))
        i = int(t * SR)
        x[i:i + m] += tick
        t += interval
        interval = max(0.045, interval * 0.9)
        k += 1
    return reverb(x * 0.9, 0.5, 0.15)


def se_ui_error_soft():
    d = 0.7
    x = np.zeros(int(d * SR))
    for i, f in enumerate((660, 495)):
        k = int(i * 0.18 * SR)
        m = int(0.3 * SR)
        tt = np.arange(m) / SR
        tone = (np.sin(2 * np.pi * f * tt) + 0.2 * np.sin(2 * np.pi * 2 * f * tt)) * env_ad(m, 0.005, 0.09)
        x[k:k + m] += tone
    return reverb(x * 0.5, 1.0, 0.3)


def se_bell():
    """鈴（すず）の音。小さな金属球が何度か鳴る様子を加算合成で。"""
    d = 2.8
    x = np.zeros(int(d * SR))
    partials = [(1.0, 1.0, 0.5), (2.76, 0.5, 0.3), (5.40, 0.25, 0.15), (8.93, 0.12, 0.08)]
    strikes = [0.0, 0.11, 0.19, 0.34, 0.41, 0.62, 0.95]
    for j, s in enumerate(strikes):
        f0 = 1850 * (1 + rng.uniform(-0.01, 0.01))
        amp = 0.8 ** j
        k = int(s * SR)
        m = len(x) - k
        tt = np.arange(m) / SR
        tone = sum(a * np.sin(2 * np.pi * f0 * r * tt + rng.uniform(0, 6)) * np.exp(-tt / tau) for r, a, tau in partials)
        tone += hp(noise(m / SR), 4000) * np.exp(-tt / 0.005) * 0.3
        x[k:] += tone * amp
    return reverb(x * 0.35, 2.4, 0.4, 6000)


def se_whoosh_up():
    x = se_whoosh(0.8, 250, 5000)
    x += sine_sweep(200, 900, len(x) / SR) * np.sin(np.pi * np.arange(len(x)) / len(x)) ** 2 * 0.15
    return x


def se_transition():
    """画面引き型のつなぎ目SE（2秒）：引きのウーッシュ＋モニターに収まる『コトッ』＋モニターのかすかなハム。"""
    d = 2.0
    t = t_axis(d)
    w = sweep_filter(noise(d), 5000, 250, 'band', 0.6)
    w *= np.clip(t / 0.1, 0, 1) * np.exp(-np.maximum(0, t - 0.2) / 0.6)
    x = w * 0.9
    # 1.3秒地点：画面に収まる低い「コトッ」
    k = int(1.3 * SR)
    m = len(x) - k
    tt = np.arange(m) / SR
    thud = np.sin(2 * np.pi * np.cumsum(70 + 50 * np.exp(-tt / 0.03)) / SR) * np.exp(-tt / 0.12)
    x[k:] += thud * 0.7 + bp(noise(m / SR), 800, 3000) * np.exp(-tt / 0.01) * 0.25
    # 部屋のルームトーン＋モニターのハム（だんだん出てくる）
    hum = (np.sin(2 * np.pi * 60 * t) * 0.03 + bp(noise(d), 4000, 9000) * 0.01) * np.clip((t - 0.8) / 1.0, 0, 1)
    room = lp(noise(d), 400) * 0.05 * np.clip((t - 0.5) / 1.0, 0, 1)
    x += hum + room
    return reverb(fade(x, 0.005, 0.05), 0.6, 0.2)


SE = {
    'riser_short': se_riser_short,
    'impact_boom': se_impact_boom,
    'ui_pop': se_ui_pop,
    'ui_beep': se_ui_beep,
    'whoosh': se_whoosh,
    'low_hiss': se_low_hiss,
    'tick_impact': se_tick_impact,
    'tick_impact_heavy': lambda: se_tick_impact(True),
    'graph_drop': se_graph_drop,
    'lantern_click': se_lantern_click,
    'wind_low': se_wind_low,
    'zoom_whoosh': se_zoom_whoosh,
    'cell_hum': se_cell_hum,
    'water_low': se_water_low,
    'clock_tick_fast': se_clock_tick_fast,
    'ui_error_soft': se_ui_error_soft,
    'bell': se_bell,
    'whoosh_up': se_whoosh_up,
    'transition_se': se_transition,
}
DUR_SE = {'wind_low': se_wind_low, 'cell_hum': se_cell_hum, 'water_low': se_water_low, 'clock_tick_fast': se_clock_tick_fast}

# SEごとの配置ゲイン（dB）とパン
SE_GAIN = {
    'riser_short': -3, 'impact_boom': 0, 'ui_pop': -8, 'ui_beep': -9, 'whoosh': -6, 'low_hiss': -10,
    'tick_impact': -2, 'tick_impact_heavy': 0, 'graph_drop': -6, 'lantern_click': -7, 'wind_low': -12,
    'zoom_whoosh': -5, 'cell_hum': -10, 'water_low': -11, 'clock_tick_fast': -6, 'ui_error_soft': -6,
    'bell': -3, 'whoosh_up': -5, 'transition_se': -2,
}


# ---------------------------------------------------------------- BGM
def drone_layer(dur, base, intensity):
    """デチューンした倍音のドローン。intensity(配列0..1)で明るさと音量を動かす。"""
    t = t_axis(dur)
    x = np.zeros_like(t)
    for ratio, amp in ((1, 1.0), (1.5, 0.45), (2, 0.35), (3, 0.15), (2.0 * 1.06, 0.08)):  # 2*1.06 ≈ 短9度の不協和
        for det in (-0.25, 0.0, 0.3):
            f = base * ratio + det
            ph = rng.uniform(0, 2 * np.pi)
            # のこぎり波を数倍音で近似
            for h in range(1, 6):
                x += amp * np.sin(2 * np.pi * f * h * t + ph * h) / h * 0.25
    # 明るさ：低いLPと高いLPを intensity でクロスフェード
    dark = lp(x, 220)
    bright = lp(x, 1400)
    x = dark * (1 - intensity) + bright * intensity
    lfo = 0.8 + 0.2 * np.sin(2 * np.pi * 0.08 * t)
    return x * lfo * (0.45 + 0.55 * intensity)


def pulse(n_total, times, gain=0.8):
    """心拍のような低いパルス。"""
    out = np.zeros(n_total)
    m = int(0.45 * SR)
    tt = np.arange(m) / SR
    f = 42 + 40 * np.exp(-tt / 0.03)
    p = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.12)
    for t0 in times:
        for dt, a in ((0.0, 1.0), (0.18, 0.55)):  # ドクン、ドクン
            k = int((t0 + dt) * SR)
            if k + m <= n_total:
                out[k:k + m] += p * a * gain
    return out


def build_bgm(cues):
    total = cues['ai_part_s']
    n = int(total * SR)
    b = cues['bgm']
    t = np.arange(n) / SR
    x = np.zeros(n)

    # 第1ドローン（0〜39秒）：だんだん明るく大きく不穏に
    d1 = b['drone_until_s']
    n1 = int(d1 * SR)
    inten = np.clip(t[:n1] / d1, 0, 1) ** 1.3
    x[:n1] += drone_layer(d1, 55.0, inten) * 0.55
    # 空気感のノイズ層
    air = bp(noise(d1), 200, 2500) * 0.05 * (0.3 + inten)
    x[:n1] += air
    # 心拍パルス
    times = []
    for sec in b['pulse_sections']:
        times += list(np.arange(sec['from'], sec['to'] - 1e-6, sec['interval']))
    x += pulse(n, times, 0.55)
    # 0秒から音があるように（無音スタートにしない）
    x[:int(0.03 * SR)] *= np.linspace(0, 1, int(0.03 * SR))
    # 39秒で即カット（30ms）
    k = n1
    c = int(0.03 * SR)
    x[k - c:k] *= np.linspace(1, 0, c)
    x[k:] = 0

    # 無音区間はかすかなルームトーンだけ
    s0, s1 = b['silence']
    i0, i1 = int(s0 * SR), int(s1 * SR)
    x[i0:i1] += lp(noise(s1 - s0), 300) * 0.012

    # 第2ドローン（42.5〜48秒）：少し温かい響き（D と A の5度）、じわじわ上昇
    a0, a1 = b['second_drone']
    j0, j1 = int(a0 * SR), int(a1 * SR)
    seg_d = a1 - a0
    rise = np.clip((t[j0:j1] - a0) / seg_d, 0, 1)
    d2 = drone_layer(seg_d, 73.42, 0.3 + 0.6 * rise) * 0.5
    # ゆっくり上がるサイン（ドローン上昇）
    d2 += sine_sweep(146.8, 293.6, seg_d) * 0.06 * rise
    d2 *= np.clip((t[j0:j1] - a0) / 1.5, 0, 1)
    x[j0:j1] += d2
    # 48〜50秒：第2ドローンの残りを「モニターのスピーカー」の音にして続ける
    m0 = int(b['monitor_filter_from_s'] * SR)
    tail_d = total - b['monitor_filter_from_s']
    tail = drone_layer(tail_d, 73.42, 0.9) * 0.5 + sine_sweep(293.6, 293.6, tail_d) * 0.06
    tail = bp(tail, 350, 3500, 2) * 0.8  # 小さなスピーカー越し
    tail *= np.linspace(1.0, 0.55, len(tail))  # 遠ざかる
    x[m0:] += tail[: n - m0]
    return stereo(x, width=0.6)


def build_se_track(cues):
    n = int(cues['ai_part_s'] * SR) + SR * 3
    out = np.zeros((n, 2))
    pan_cycle = [-0.25, 0.25, -0.1, 0.1, 0.0]
    for i, c in enumerate(cues['se']):
        name = c['name']
        fn = DUR_SE.get(name)
        x = fn(c['dur']) if fn and 'dur' in c else SE[name]()
        g = 10 ** (SE_GAIN.get(name, -6) / 20)
        pan = pan_cycle[i % len(pan_cycle)] if name in ('ui_pop', 'lantern_click') else 0.0
        width = 0.5 if name in ('wind_low', 'water_low', 'bell', 'impact_boom', 'transition_se') else 0.0
        s = stereo(norm(x, 0.9) * g, width=width, pan=pan)
        k = int(c['t'] * SR)
        out[k:k + len(s)] += s[: n - k]
    return out[: int(cues['ai_part_s'] * SR)]


def limiter_gain(x, ceiling_db=-2.0, attack=0.003, release=0.10):
    """先読みリミッタのゲイン包絡（ステレオ共通）。"""
    ceil = 10 ** (ceiling_db / 20)
    # トゥルーピーク検出：4倍オーバーサンプリングして各サンプル区間の最大値
    up = np.abs(signal.resample_poly(x, 4, 1, axis=0))
    peak = np.max(up[: len(x) * 4].reshape(len(x), 4, 2), axis=(1, 2))
    want = np.minimum(1.0, ceil / np.maximum(peak, 1e-9))
    # 先読み：平均窓より広い窓で最小値を取り、その後に対称な移動平均で角を丸める
    # （ピーク位置での平均値は必ず want 以下になる）
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    a = max(1, int(attack * SR))
    want = minimum_filter1d(want, size=4 * a + 1)
    # リリース：下降は即時、上昇は一次遅れで戻す（前向き）
    rel = np.exp(-1 / (release * SR))
    g = np.empty_like(want)
    cur = 1.0
    for i, w in enumerate(want):
        cur = w if w < cur else w + (cur - w) * rel
        g[i] = cur
    return uniform_filter1d(g, size=2 * a + 1)


def write(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    wavfile.write(path, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))


def main():
    cues = json.load(open(os.path.join(ROOT, 'src/data/audio_cues.json')))
    se_dir = os.path.join(ROOT, 'public/audio/se')
    for name, fn in SE.items():
        write(os.path.join(se_dir, f'{name}.wav'), stereo(norm(fn(), 0.8), 0.3))

    bgm = build_bgm(cues)
    se = build_se_track(cues)
    mix = bgm + se

    meter = pyln.Meter(SR)
    target = -14.0
    total_gain = 1.0
    # 「ゲイン合わせ → 先読みリミッタ」を数回くり返して -14 LUFS / -1.5 dBTP に寄せる
    for _ in range(4):
        g = 10 ** ((target - meter.integrated_loudness(bgm + se)) / 20)
        bgm *= g
        se *= g
        total_gain *= g
        env = limiter_gain(bgm + se, ceiling_db=-1.7)
        bgm *= env[:, None]
        se *= env[:, None]
    mix = bgm + se
    tp = np.max(np.abs(signal.resample_poly(mix, 4, 1, axis=0)))
    tp_ceil = 10 ** (-1.5 / 20)
    if tp > tp_ceil:
        r = tp_ceil / tp
        bgm *= r
        se *= r
        mix = bgm + se
    gain = total_gain
    final_lufs = meter.integrated_loudness(mix)
    peak_db = 20 * np.log10(np.max(np.abs(mix)) + 1e-9)

    write(os.path.join(ROOT, 'public/audio/bgm.wav'), bgm)
    write(os.path.join(ROOT, 'public/audio/se.wav'), se)
    write(os.path.join(ROOT, 'public/audio/mix.wav'), mix)
    write(os.path.join(ROOT, 'out/stems/bgm.wav'), bgm)
    write(os.path.join(ROOT, 'out/stems/se.wav'), se)
    # つなぎ目SE単体（ミックスと同じゲイン感で）
    tr = stereo(norm(se_transition(), 0.9) * 10 ** (SE_GAIN['transition_se'] / 20) * gain, width=0.5)
    write(os.path.join(ROOT, 'out/handoff/transition_se.wav'), tr)
    print(f'mix: {final_lufs:.2f} LUFS, peak {peak_db:.2f} dBFS, gain {20*np.log10(gain):+.1f} dB')


if __name__ == '__main__':
    sys.exit(main())
