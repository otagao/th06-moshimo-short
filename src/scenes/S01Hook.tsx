import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, CameraRig, FogPuffs, makeMapPuffs, Sun} from '../components/three/World';
import {MapWorld} from '../components/three/MapWorld';
import {lerp3} from '../components/three/world';
import {Telop} from '../components/Telop';
import {SceneShell} from '../components/SceneShell';
import {getScene} from '../data/script';

const scene = getScene('S01_hook');
// 霧の壁：奥（北）から手前へ押し寄せる。背の高いパフを多めに
const wall = [...makeMapPuffs(260, 130, 0.5, 16, 12, 26, 100), ...makeMapPuffs(80, 130, 10, 26, 22, 36, 400)];
const IMPACT = 33; // 1.1秒：impact_boom

export const S01Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const k = interpolate(frame, [0, 75], [0, 1], {extrapolateRight: 'clamp'});
  const front = interpolate(frame, [0, IMPACT, 75], [-70, 20, 55], {easing: Easing.inOut(Easing.quad)});
  const p = interpolate(frame, [0, IMPACT, 75], [0.02, 0.45, 0.75], {extrapolateRight: 'clamp'});
  const shake = frame >= IMPACT ? 2.2 * Math.exp(-(frame - IMPACT) / 6) : 0;
  const pos = lerp3([6, 46, 82], [4, 36, 60], k);
  const target = lerp3([0, 2, -18], [0, 0, -10], k);
  return (
    <SceneShell>
      <ThreeCanvas width={width} height={height}>
        <CameraRig pos={pos} target={target} fov={50} shake={shake} seed={frame} />
        <Atmosphere p={p} />
        <Sun pos={[60, 120, -260]} size={60} p={p} />
        <MapWorld p={p} />
        <FogPuffs
          puffs={wall}
          coverage={(x, z, seed) => {
            const edge = front - z + ((seed * 37) % 11) - 5;
            return Math.min(1, Math.max(0, edge / 10));
          }}
          color="#9a2626"
          opacity={0.55}
          t={frame / fps}
          drift={[0.2, 3]}
        />
      </ThreeCanvas>
      <Telop lines={scene.telop} variant="title" startFrame={3} stagger={8} />
    </SceneShell>
  );
};
