import React from 'react';
import {AbsoluteFill, interpolate, Sequence, useCurrentFrame, Easing} from 'remotion';
import {S15Shrine} from './S15Shrine';
import {sceneFrames} from '../data/script';
import handoff from '../data/handoff.json';

// 案3「画面引き型」：3Dの映像からカメラが引くと、部屋に置かれたモニターの画面だったとわかる
const SCR = handoff.screen;
const C = {x: SCR.x + SCR.w / 2, y: SCR.y + SCR.h / 2};
const S0 = 4.2; // 引き始めの拡大率（画面の枠がフレームの外にある状態）
const PULL = 42; // 引きの所要フレーム

const Room: React.FC<{glow: number}> = ({glow}) => (
  <AbsoluteFill>
    {/* 壁 */}
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #0d0809 0%, #120a0b 55%, #070405 100%)'}} />
    {/* 画面の紅い光が壁に回り込む */}
    <div style={{position: 'absolute', left: C.x - 900, top: C.y - 700, width: 1800, height: 1400, background: `radial-gradient(ellipse at center, rgba(200,30,30,${0.35 * glow}) 0%, rgba(120,10,10,${0.12 * glow}) 35%, rgba(0,0,0,0) 65%)`}} />
    {/* 机 */}
    <div style={{position: 'absolute', left: -200, top: 1240, width: 1480, height: 700, background: 'linear-gradient(180deg, #2a1a14 0%, #160d0a 40%, #080505 100%)', boxShadow: 'inset 0 6px 0 rgba(255,120,90,0.12)'}} />
    <div style={{position: 'absolute', left: C.x - 600, top: 1240, width: 1200, height: 360, background: `radial-gradient(ellipse at 50% 0%, rgba(255,40,40,${0.28 * glow}) 0%, rgba(0,0,0,0) 70%)`}} />
    {/* モニターの脚 */}
    <div style={{position: 'absolute', left: C.x - 45, top: SCR.y + SCR.h + 20, width: 90, height: 1240 - (SCR.y + SCR.h + 20) + 10, background: 'linear-gradient(90deg, #0c0c0e, #26262a, #0c0c0e)'}} />
    <div style={{position: 'absolute', left: C.x - 190, top: 1228, width: 380, height: 34, borderRadius: '50%', background: 'radial-gradient(ellipse at 50% 30%, #2a2a2e, #0a0a0c)'}} />
    {/* ベゼル */}
    <div style={{position: 'absolute', left: SCR.x - 22, top: SCR.y - 22, width: SCR.w + 44, height: SCR.h + 52, borderRadius: 18, background: 'linear-gradient(180deg, #1c1c20, #0e0e10)', boxShadow: `0 0 0 2px #2c2c30, 0 30px 80px rgba(0,0,0,0.8), 0 0 120px rgba(220,30,30,${0.25 * glow})`}} />
    <div style={{position: 'absolute', left: C.x - 8, top: SCR.y + SCR.h + 12, width: 16, height: 6, borderRadius: 3, background: `rgba(255,80,60,${0.8 * glow})`}} />
    {/* キーボード */}
    <div style={{position: 'absolute', left: C.x - 330, top: 1330, width: 660, height: 120, borderRadius: 16, background: 'linear-gradient(180deg, #19191c, #0b0b0d)', transform: 'perspective(600px) rotateX(55deg)', boxShadow: `0 -10px 40px rgba(255,40,40,${0.12 * glow})`}} />
  </AbsoluteFill>
);

export const S16Transition: React.FC = () => {
  const frame = useCurrentFrame();
  const k = interpolate(frame, [0, PULL], [0, 1], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const S = S0 + (1 - S0) * k;
  const cy = 960 + (C.y - 960) * k;
  // 部屋座標 → フレーム座標
  const toFrame = (x: number, y: number) => ({x: 540 + (x - C.x) * S, y: cy + (y - C.y) * S});
  const tl = toFrame(SCR.x, SCR.y);
  const br = toFrame(SCR.x + SCR.w, SCR.y + SCR.h);
  const rect = {x: Math.max(0, tl.x), y: Math.max(0, tl.y), r: Math.min(1080, br.x), b: Math.min(1920, br.y)};
  const rw = rect.r - rect.x;
  const rh = rect.b - rect.y;
  const sc = 1 + (handoff.content_scale_end * S - 1) * k;
  const focus = 960 + (handoff.content_focus_y - 960) * k;
  // 画面の中身：中身の (540, focus) が画面の中央に来るよう配置
  const cx = (tl.x + br.x) / 2 - rect.x;
  const cyIn = (tl.y + br.y) / 2 - rect.y;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: `translate(${540 - C.x * S}px, ${cy - C.y * S}px) scale(${S})`, transformOrigin: '0 0', width: 1080, height: 1920}}>
        <Room glow={k} />
      </AbsoluteFill>
      <div style={{position: 'absolute', left: rect.x, top: rect.y, width: rw, height: rh, overflow: 'hidden', borderRadius: 4 * k}}>
        <div style={{position: 'absolute', left: cx - 540 * sc, top: cyIn - focus * sc, width: 1080, height: 1920, transform: `scale(${sc})`, transformOrigin: '0 0'}}>
          <Sequence from={-sceneFrames('S15_shrine')} layout="absolute-fill">
            <S15Shrine />
          </Sequence>
        </div>
        {/* 画面らしさ：走査線と映り込み */}
        <AbsoluteFill style={{opacity: k * 0.5, background: 'repeating-linear-gradient(180deg, rgba(0,0,0,0.25) 0px, rgba(0,0,0,0.25) 1px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 4px)'}} />
        <AbsoluteFill style={{opacity: k * 0.6, background: 'linear-gradient(125deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 35%)'}} />
      </div>
      {/* 部屋全体を少し暗く */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 60% at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.7) 100%)', opacity: k}} />
    </AbsoluteFill>
  );
};
