import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT} from '../theme';

// 「1時間後」などのタイムカード。黒地＋流れる霧のノイズ＋白の極太文字
export const TimeCard: React.FC<{text: string; heavy?: boolean}> = ({text, heavy}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const s = spring({frame, fps, config: {damping: 12, stiffness: 260, mass: 0.5}});
  const out = interpolate(frame, [durationInFrames - 4, durationInFrames], [1, 0], {extrapolateLeft: 'clamp'});
  const bleed = heavy ? interpolate(frame, [6, durationInFrames], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
  return (
    <AbsoluteFill style={{background: '#050203', justifyContent: 'center', alignItems: 'center'}}>
      <Img
        src={staticFile('tex/fog_noise.png')}
        style={{position: 'absolute', width: 2160, height: 2160, left: -540 - frame * 6, top: -120, opacity: 0.22, filter: 'sepia(1) hue-rotate(-40deg) saturate(4) brightness(0.6)'}}
      />
      <div style={{position: 'absolute', top: 820, width: '100%', textAlign: 'center', opacity: out}}>
        <div
          style={{
            fontFamily: FONT.display,
            fontSize: 150,
            color: heavy ? `rgb(255,${Math.round(255 - 200 * bleed)},${Math.round(255 - 200 * bleed)})` : 'white',
            transform: `scale(${1.25 - 0.25 * s})`,
            letterSpacing: '0.04em',
            textShadow: heavy ? `0 0 ${10 + 50 * bleed}px rgba(255,30,30,${0.4 + 0.5 * bleed})` : '0 0 30px rgba(255,255,255,0.25)',
            filter: heavy ? `blur(${bleed * 1.5}px)` : undefined,
          }}
        >
          {text}
        </div>
        <div style={{width: 520 * s, height: 6, background: heavy ? '#ff3030' : 'white', margin: '28px auto 0', opacity: 0.85}} />
      </div>
    </AbsoluteFill>
  );
};
