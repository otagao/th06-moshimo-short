import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {COLOR, FONT, SAFE_RECT} from '../theme';

type Props = {
  value: string; // 例 "−62%"、"0.0 h"
  label: string;
  color?: 'warn' | 'cold' | 'emph';
  startFrame?: number;
  y?: number;
  countFrames?: number;
  size?: number;
  dx?: number; // 中央からの横ずらし（px）
};

// 数字部分だけを 0 から（または符号つきで）カウントさせる
const splitNumber = (v: string) => {
  const m = v.match(/^([−\-+]?)(\d+(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  return {sign: m[1], num: parseFloat(m[2]), decimals: (m[2].split('.')[1] ?? '').length, unit: m[3]};
};

export const BigNumber: React.FC<Props> = ({value, label, color = 'warn', startFrame = 20, y = 640, countFrames = 18, size = 210, dx = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f = frame - startFrame;
  if (f < 0) return null;
  const s = spring({frame: f, fps, config: {damping: 9, stiffness: 180, mass: 0.7}});
  const p = interpolate(f, [0, countFrames], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const sp = splitNumber(value);
  const shown = sp ? `${sp.sign}${(sp.num * p).toFixed(sp.decimals)}${sp.unit}` : value;
  const c = color === 'cold' ? COLOR.cold : color === 'emph' ? COLOR.emph : COLOR.warn;
  return (
    <div style={{position: 'absolute', left: SAFE_RECT.x, width: SAFE_RECT.w, top: y, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `translateX(${dx}px) scale(${0.5 + 0.5 * s})`}}>
      <div
        style={{
          fontFamily: FONT.display,
          fontSize: size,
          lineHeight: 1,
          color: c,
          WebkitTextStroke: `${Math.round(size * 0.1)}px #0b0507`,
          paintOrder: 'stroke fill',
          textShadow: `0 0 40px ${c}88, 0 10px 30px rgba(0,0,0,0.7)`,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        {shown}
      </div>
      <div
        style={{
          marginTop: 14,
          fontFamily: FONT.body,
          fontWeight: 900,
          fontSize: 50,
          color: 'white',
          background: 'rgba(0,0,0,0.6)',
          padding: '6px 26px',
          borderRadius: 8,
          border: `3px solid ${c}`,
        }}
      >
        {label}
      </div>
    </div>
  );
};
