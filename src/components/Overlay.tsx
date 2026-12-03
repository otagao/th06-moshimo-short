import React from 'react';
import {AbsoluteFill, Img, random, staticFile, useCurrentFrame} from 'remotion';
import {COLOR, FONT, SAFE, SAFE_RECT} from '../theme';

// ビネット＋フィルムグレイン（ポストプロセスの代わりにDOMで重ねる）
export const FilmOverlay: React.FC<{vignette?: number; grain?: number; tint?: string}> = ({vignette = 0.55, grain = 0.07, tint}) => {
  const frame = useCurrentFrame();
  const ox = Math.floor(random(`gx${frame}`) * 60) * 2;
  const oy = Math.floor(random(`gy${frame}`) * 60) * 2;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {tint ? <AbsoluteFill style={{background: tint, mixBlendMode: 'multiply'}} /> : null}
      <AbsoluteFill style={{background: `radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${vignette}) 100%)`}} />
      <AbsoluteFill style={{overflow: 'hidden', opacity: grain, mixBlendMode: 'overlay'}}>
        <Img src={staticFile('tex/grain.png')} style={{position: 'absolute', left: -ox, top: -oy, width: 1160, height: 2000, imageRendering: 'pixelated'}} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// 常時表示の「SIMULATION／数値はすべて推定」タグ（右上・セーフゾーン内）
export const SimTag: React.FC = () => {
  const frame = useCurrentFrame();
  const blink = Math.floor(frame / 15) % 2 === 0;
  return (
    <div style={{position: 'absolute', top: SAFE.top + 6, right: SAFE.right + 6, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 10, background: COLOR.hudPanel, border: `2px solid ${COLOR.hudLine}`, padding: '4px 14px', fontFamily: FONT.mono, fontSize: 30, color: 'white', letterSpacing: '0.12em'}}>
        <span style={{width: 14, height: 14, borderRadius: 7, background: blink ? '#ff3b3b' : '#5a1010'}} />
        SIMULATION
      </div>
      <div style={{fontFamily: FONT.body, fontWeight: 700, fontSize: 22, color: 'rgba(255,255,255,0.85)', textShadow: '0 1px 4px #000'}}>数値はすべて推定</div>
    </div>
  );
};

// デバッグ用：セーフゾーン表示
export const SafeZoneDebug: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: SAFE.top, background: 'rgba(0,120,255,0.25)'}} />
    <div style={{position: 'absolute', left: 0, bottom: 0, width: 1080, height: SAFE.bottom, background: 'rgba(0,120,255,0.25)'}} />
    <div style={{position: 'absolute', left: 0, top: SAFE.top, width: SAFE.left, height: SAFE_RECT.h, background: 'rgba(0,120,255,0.25)'}} />
    <div style={{position: 'absolute', right: 0, top: SAFE.top, width: SAFE.right, height: SAFE_RECT.h, background: 'rgba(0,120,255,0.25)'}} />
    {/* TikTok 想定の左右120px */}
    <div style={{position: 'absolute', left: 120, top: 0, width: 1080 - 240, height: 1920, border: '2px dashed rgba(0,255,120,0.6)', boxSizing: 'border-box'}} />
    <div style={{position: 'absolute', left: SAFE_RECT.x, top: SAFE_RECT.y, width: SAFE_RECT.w, height: SAFE_RECT.h, border: '3px solid rgba(255,255,0,0.8)', boxSizing: 'border-box'}} />
  </AbsoluteFill>
);
