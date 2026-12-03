import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT} from '../theme';
import handoff from '../data/handoff.json';

// 人力パートのプレースホルダー（public/handmade/ad.mp4 を置くと Final で差し替わる）
export const Placeholder: React.FC = () => (
  <AbsoluteFill style={{background: '#000', justifyContent: 'center', alignItems: 'center'}}>
    <div style={{position: 'absolute', left: handoff.screen.x, top: handoff.screen.y, width: handoff.screen.w, height: handoff.screen.h, border: '3px dashed rgba(255,255,255,0.35)', boxSizing: 'border-box'}} />
    <div style={{fontFamily: FONT.body, fontWeight: 900, fontSize: 80, color: 'white'}}>ここに人力パート</div>
    <div style={{position: 'absolute', top: 1120, fontFamily: FONT.mono, fontSize: 30, color: 'rgba(255,255,255,0.6)'}}>public/handmade/ad.mp4</div>
  </AbsoluteFill>
);
