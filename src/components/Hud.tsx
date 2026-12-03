import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {COLOR, FONT, SAFE_RECT} from '../theme';

const panel: React.CSSProperties = {
  background: COLOR.hudPanel,
  border: `2px solid ${COLOR.hudLine}`,
  boxShadow: '0 0 24px rgba(0,0,0,0.4)',
  color: 'white',
};

// 角だけ線のあるHUD枠
export const Brackets: React.FC<{w: number; h: number; color?: string}> = ({w, h, color = COLOR.hudLine}) => {
  const L = 26;
  const s = {position: 'absolute' as const, width: L, height: L, borderColor: color, borderStyle: 'solid' as const};
  return (
    <>
      <div style={{...s, left: -6, top: -6, borderWidth: '4px 0 0 4px'}} />
      <div style={{...s, left: w - L + 6, top: -6, borderWidth: '4px 4px 0 0'}} />
      <div style={{...s, left: -6, top: h - L + 6, borderWidth: '0 0 4px 4px'}} />
      <div style={{...s, left: w - L + 6, top: h - L + 6, borderWidth: '0 4px 4px 0'}} />
    </>
  );
};

// 地図ピン＋地名ラベル。点は3D上の位置、ラベルの板はセーフゾーン内に自動で寄せる
export const MapPin: React.FC<{x: number; y: number; label: string; startFrame: number; highlight?: boolean; tag?: string; below?: boolean; minTop?: number}> = ({x, y, label, startFrame, highlight, tag, below, minTop = 500}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f = frame - startFrame;
  if (f < 0) return null;
  const s = spring({frame: f, fps, config: {damping: 10, stiffness: 240, mass: 0.5}});
  const c = highlight ? COLOR.warn : 'white';
  const stem = 64 * s;
  const plateW = [...label].length * 38 + 36 + (tag ? tag.length * 26 + 30 : 0);
  const plateH = 62;
  const isBelow = below ?? y - 64 - plateH < minTop;
  const px = Math.min(SAFE_RECT.x + SAFE_RECT.w - plateW, Math.max(SAFE_RECT.x, x - plateW / 2));
  const py = isBelow ? y + stem : y - stem - plateH;
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <polyline
          points={`${x},${y} ${x},${isBelow ? py : py + plateH} ${Math.min(px + plateW - 10, Math.max(px + 10, x))},${isBelow ? py : py + plateH}`}
          fill="none"
          stroke={c}
          strokeWidth={3}
        />
        <circle cx={x} cy={y} r={9} fill={c} />
        <circle cx={x} cy={y} r={15 + 4 * Math.sin(f / 4)} fill="none" stroke={c} strokeOpacity={0.45} strokeWidth={5} />
      </svg>
      <div style={{position: 'absolute', left: px, top: py, width: plateW, height: plateH, boxSizing: 'border-box', ...panel, borderColor: c, fontFamily: FONT.body, fontWeight: 900, fontSize: 38, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transform: `scale(${s})`, transformOrigin: isBelow ? '50% 0%' : '50% 100%'}}>
        {label}
        {tag ? <span style={{fontSize: 26, background: COLOR.warn, color: 'white', padding: '0 10px', borderRadius: 4}}>{tag}</span> : null}
      </div>
    </>
  );
};

// 数値パネル（季節・気温など）：セーフゾーン下部に横一列で並べる
export const StatsPanel: React.FC<{items: {label: string; value: string}[]; x: number; y: number; w?: number; startFrame: number; title?: string}> = ({items, x, y, w = 840, startFrame, title = 'ENVIRONMENT DATA'}) => {
  const frame = useCurrentFrame();
  const f = frame - startFrame;
  if (f < 0) return null;
  const open = interpolate(f, [0, 8], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w * open, overflow: 'hidden', ...panel}}>
      <div style={{width: w, fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.2em', padding: '6px 16px', borderBottom: `1px solid ${COLOR.hudLine}`, display: 'flex', justifyContent: 'space-between', boxSizing: 'border-box'}}>
        <span>{title}</span>
        <span style={{color: COLOR.emph}}>●REC</span>
      </div>
      <div style={{width: w, display: 'flex'}}>
        {items.map((it, i) => {
          const vis = f >= 6 + i * 3;
          return (
            <div key={i} style={{flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '8px 4px 10px', borderLeft: i ? '1px solid rgba(255,255,255,0.35)' : undefined, opacity: vis ? 1 : 0}}>
              <span style={{fontFamily: FONT.body, fontWeight: 700, fontSize: 24, color: 'rgba(255,255,255,0.8)'}}>{it.label}</span>
              <span style={{fontFamily: FONT.body, fontWeight: 900, fontSize: 40, whiteSpace: 'nowrap'}}>{it.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 折れ線グラフ（急降下）
export const DropChart: React.FC<{x: number; y: number; w: number; h: number; from: number; to: number; metric: string; startFrame: number; dropAt: number; unit?: string}> = ({x, y, w, h, from, to, metric, startFrame, dropAt, unit = ''}) => {
  const frame = useCurrentFrame();
  const f = frame - startFrame;
  if (f < 0) return null;
  const N = 40;
  const max = from * 1.15;
  const pts: [number, number][] = [];
  const reveal = interpolate(f, [0, dropAt + 14], [0.35, 1], {extrapolateRight: 'clamp'});
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    if (u > reveal) break;
    const k = interpolate(u, [0.4, 0.62], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
    const jitter = Math.sin(i * 2.7) * from * 0.015;
    const v = from + (to - from) * k + jitter;
    pts.push([u * w, h - (v / max) * h]);
  }
  const last = pts[pts.length - 1];
  const lastV = Math.round(max * (1 - last[1] / h));
  const dropped = reveal > 0.62;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h + 60}}>
      <div style={{fontFamily: FONT.body, fontWeight: 900, fontSize: 32, color: 'white', textShadow: '0 2px 6px #000', marginBottom: 6}}>{metric}</div>
      <svg width={w} height={h} style={{overflow: 'visible', background: COLOR.hudPanel, border: `2px solid ${COLOR.hudLine}`}}>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1={0} x2={w} y1={h * g} y2={h * g} stroke="rgba(255,255,255,0.18)" strokeWidth={2} />
        ))}
        <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={dropped ? COLOR.warn : COLOR.emph} strokeWidth={7} strokeLinejoin="round" />
        <circle cx={last[0]} cy={last[1]} r={11} fill={dropped ? COLOR.warn : COLOR.emph} />
        <text x={Math.min(last[0] + 18, w - 150)} y={last[1] - 18} fill="white" fontFamily={FONT.mono} fontSize={36} stroke="#000" strokeWidth={6} paintOrder="stroke">
          {lastV}
          {unit}
        </text>
      </svg>
    </div>
  );
};

// 温度計
export const Thermometer: React.FC<{x: number; y: number; from: number; to: number; startFrame: number; durFrames: number}> = ({x, y, from, to, startFrame, durFrames}) => {
  const frame = useCurrentFrame();
  const f = frame - startFrame;
  if (f < 0) return null;
  const v = interpolate(f, [0, durFrames], [from, to], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  const H = 300;
  const fill = (v - 10) / 25; // 10〜35℃
  return (
    <div style={{position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'flex-end', gap: 14}}>
      <div style={{position: 'relative', width: 44, height: H + 50}}>
        <div style={{position: 'absolute', left: 8, top: 0, width: 28, height: H, borderRadius: 14, background: 'rgba(0,0,0,0.55)', border: '3px solid white'}} />
        <div style={{position: 'absolute', left: 14, bottom: 40, width: 16, height: H * fill, borderRadius: 8, background: v < 25 ? COLOR.cold : COLOR.warn}} />
        <div style={{position: 'absolute', left: 0, bottom: 0, width: 44, height: 44, borderRadius: 22, background: v < 25 ? COLOR.cold : COLOR.warn, border: '3px solid white'}} />
      </div>
      <div style={{fontFamily: FONT.mono, fontSize: 52, color: 'white', textShadow: '0 2px 8px #000', marginBottom: 6}}>{v.toFixed(1)}℃</div>
    </div>
  );
};

// デジタル時計
export const ClockBadge: React.FC<{x: number; y: number; text: string; sub?: string}> = ({x, y, text, sub}) => (
  <div style={{position: 'absolute', left: x, top: y, ...panel, padding: '8px 20px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
    {sub ? <div style={{fontFamily: FONT.body, fontWeight: 700, fontSize: 24, color: 'rgba(255,255,255,0.8)'}}>{sub}</div> : null}
    <div style={{fontFamily: FONT.mono, fontSize: 64, letterSpacing: '0.06em'}}>{text}</div>
  </div>
);

// 3D上の対象に付く吹き出しタグ
export const Callout: React.FC<{x: number; y: number; text: string; startFrame: number; dx?: number; dy?: number; color?: string}> = ({x, y, text, startFrame, dx = 140, dy = -120, color = COLOR.warn}) => {
  const frame = useCurrentFrame();
  const f = frame - startFrame;
  if (f < 0) return null;
  const k = interpolate(f, [0, 8], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const ex = x + dx * k, ey = y + dy * k;
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <circle cx={x} cy={y} r={16 + 6 * Math.sin(f / 3)} fill="none" stroke={color} strokeWidth={5} />
        <line x1={x} y1={y} x2={ex} y2={ey} stroke={color} strokeWidth={4} />
      </svg>
      <div style={{position: 'absolute', left: ex, top: ey, transform: `translate(${dx >= 0 ? '0' : '-100%'}, -50%)`, opacity: k, background: color, color: 'white', fontFamily: FONT.body, fontWeight: 900, fontSize: 40, padding: '6px 18px', whiteSpace: 'nowrap', boxShadow: '0 4px 16px rgba(0,0,0,0.5)'}}>
        {text}
      </div>
    </>
  );
};
