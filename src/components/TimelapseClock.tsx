import React from 'react';
import {interpolate, useCurrentFrame, Easing} from 'remotion';
import {COLOR, FONT} from '../theme';

// 針が高速で回り、DAY が 1→7 と進むタイムラプス時計
export const TimelapseClock: React.FC<{x: number; y: number; size: number; startFrame: number; durFrames: number; dayFrom: number; dayTo: number}> = ({x, y, size, startFrame, durFrames, dayFrom, dayTo}) => {
  const frame = useCurrentFrame();
  const f = Math.max(0, frame - startFrame);
  const prog = interpolate(f, [0, durFrames], [0, 1], {extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)});
  const hours = prog * (dayTo - dayFrom) * 24 + 12;
  const day = Math.min(dayTo, dayFrom + Math.floor((hours - 12 + 12) / 24));
  const hh = Math.floor(hours % 24);
  const mm = Math.floor((hours * 60) % 60);
  const r = size / 2;
  const hand = (deg: number, len: number, w: number, color: string) => (
    <line x1={r} y1={r} x2={r + Math.sin((deg * Math.PI) / 180) * len} y2={r - Math.cos((deg * Math.PI) / 180) * len} stroke={color} strokeWidth={w} strokeLinecap="round" />
  );
  return (
    <div style={{position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 28}}>
      <svg width={size} height={size}>
        <circle cx={r} cy={r} r={r - 6} fill="rgba(10,4,6,0.7)" stroke="white" strokeWidth={6} />
        {Array.from({length: 12}).map((_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          return <line key={i} x1={r + Math.sin(a) * (r - 18)} y1={r - Math.cos(a) * (r - 18)} x2={r + Math.sin(a) * (r - 36)} y2={r - Math.cos(a) * (r - 36)} stroke="white" strokeWidth={i % 3 === 0 ? 7 : 3} />;
        })}
        {hand((hours % 12) * 30, r * 0.5, 12, 'white')}
        {hand((hours * 60 % 60) * 6, r * 0.78, 6, COLOR.warn)}
        <circle cx={r} cy={r} r={10} fill="white" />
      </svg>
      <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
        <div style={{fontFamily: FONT.mono, fontSize: 40, color: 'rgba(255,255,255,0.85)', letterSpacing: '0.15em'}}>DAY</div>
        <div style={{fontFamily: FONT.display, fontSize: 130, lineHeight: 1, color: 'white', WebkitTextStroke: '10px #0b0507', paintOrder: 'stroke fill'}}>{day}</div>
        <div style={{fontFamily: FONT.mono, fontSize: 44, color: 'white'}}>
          {String(hh).padStart(2, '0')}:{String(mm).padStart(2, '0')}
        </div>
      </div>
    </div>
  );
};
