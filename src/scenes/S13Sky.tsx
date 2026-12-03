import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, CameraRig, FogPuffs, makeMapPuffs} from '../components/three/World';
import {MapWorld} from '../components/three/MapWorld';
import {lerp3} from '../components/three/world';
import {Telop} from '../components/Telop';
import {BigNumber} from '../components/BigNumber';
import {TimelapseClock} from '../components/TimelapseClock';
import {SceneShell} from '../components/SceneShell';
import {getScene} from '../data/script';

const scene = getScene('S13_1w_sky');
const blanket = [...makeMapPuffs(240, 130, 0.5, 9, 12, 24, 3000), ...makeMapPuffs(60, 130, 12, 24, 26, 40, 3500)];

export const S13Sky: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps, durationInFrames} = useVideoConfig();
  const k = interpolate(frame, [0, durationInFrames], [0, 1], {easing: Easing.inOut(Easing.quad)});
  // 時間は進む（光の向きは回る）が、空の色は変わらない
  const sunA = interpolate(frame, [15, durationInFrames], [0, Math.PI * 2 * 6], {extrapolateLeft: 'clamp', easing: Easing.in(Easing.quad)});
  const cam = {pos: lerp3([4, 60, 62], [4, 92, 80], k), target: [2, 0, -4] as [number, number, number], fov: 46};
  const big = scene.big_number as {value: string; label: string; color: 'warn'};
  return (
    <SceneShell vignette={0.65}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig {...cam} />
        <Atmosphere p={1} sunDir={[Math.cos(sunA) * 60, 40 + Math.sin(sunA) * 30, Math.sin(sunA) * 60]} />
        <MapWorld p={1} lanternsOn={18} mansionLit={0.6} />
        <FogPuffs puffs={blanket} coverage={() => 1} color="#7a2222" opacity={0.6} t={frame / fps} drift={[0.6, 0.1]} />
      </ThreeCanvas>
      <Telop lines={scene.telop} startFrame={4} />
      <TimelapseClock x={90} y={600} size={330} startFrame={15} durFrames={130} dayFrom={1} dayTo={7} />
      <BigNumber value={big.value} label={big.label} color={big.color} startFrame={75} y={960} countFrames={1} />
    </SceneShell>
  );
};
