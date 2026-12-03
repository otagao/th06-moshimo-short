import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, CameraRig, FogPuffs, makeMapPuffs} from '../components/three/World';
import {MapWorld} from '../components/three/MapWorld';
import {Telop} from '../components/Telop';
import {SceneShell} from '../components/SceneShell';
import {getScene} from '../data/script';
import {COLOR, FONT, SAFE_RECT} from '../theme';

const scene = getScene('S14_twist');
const blanket = makeMapPuffs(240, 130, 0.5, 9, 12, 24, 3000);
const RESULT = '予測結果：幻想郷は';

export const S14Twist: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps, durationInFrames} = useVideoConfig();
  const z = interpolate(frame, [0, durationInFrames], [80, 77]);
  const typed = Math.min(RESULT.length, Math.max(0, Math.floor((frame - 4) / 2)));
  const cursor = Math.floor(frame / 8) % 2 === 0;
  // 進捗バーは 99.8% で止まる
  const prog = interpolate(frame, [4, 26], [0, 99.8], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <SceneShell vignette={0.8}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig pos={[4, 92, z]} target={[2, 0, -4]} fov={46} />
        <Atmosphere p={1} sunDir={[0, 10, 60]} />
        <MapWorld p={1} lanternsOn={18} />
        <FogPuffs puffs={blanket} coverage={() => 1} color="#4a1214" opacity={0.7} t={frame / fps + 5} drift={[0.2, 0]} />
      </ThreeCanvas>
      <div style={{position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)'}} />
      <div style={{position: 'absolute', left: SAFE_RECT.x + 20, width: SAFE_RECT.w - 40, top: 800, background: COLOR.hudPanel, border: `2px solid ${COLOR.hudLine}`, padding: '22px 28px', boxSizing: 'border-box'}}>
        <div style={{fontFamily: FONT.mono, fontSize: 26, letterSpacing: '0.2em', color: 'rgba(255,255,255,0.8)'}}>SIMULATION RESULT</div>
        <div style={{fontFamily: FONT.body, fontWeight: 900, fontSize: 54, color: 'white', marginTop: 10, whiteSpace: 'nowrap'}}>
          {RESULT.slice(0, typed)}
          <span style={{opacity: cursor ? 1 : 0}}>▌</span>
        </div>
        <div style={{marginTop: 18, height: 14, background: 'rgba(255,255,255,0.15)'}}>
          <div style={{width: `${prog}%`, height: '100%', background: COLOR.warn}} />
        </div>
        <div style={{fontFamily: FONT.mono, fontSize: 26, color: COLOR.emph, marginTop: 8}}>計算中… {prog.toFixed(1)}%</div>
      </div>
      <Telop lines={scene.telop} startFrame={30} stagger={12} />
    </SceneShell>
  );
};
