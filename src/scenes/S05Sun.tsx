import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, CameraRig, FogPuffs, makeMapPuffs, MobFigure, RiceField, Sun} from '../components/three/World';
import {MapWorld} from '../components/three/MapWorld';
import {heightAt, PADDIES} from '../components/three/world';
import {Telop} from '../components/Telop';
import {BigNumber} from '../components/BigNumber';
import {DropChart} from '../components/Hud';
import {SceneShell} from '../components/SceneShell';
import {getScene} from '../data/script';

const scene = getScene('S05_1h_sun');
const pd = PADDIES[9];
const gy = heightAt(pd.x, pd.z);
const sky = makeMapPuffs(120, 120, 10, 30, 18, 34, 1200);

export const S05Sun: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  // 地上から空へティルトアップ
  const tilt = interpolate(frame, [0, 45], [0, 1], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const p = interpolate(frame, [0, 60], [0.25, 0.55], {extrapolateRight: 'clamp'});
  const cam = {pos: [pd.x - 1, gy + 1.5, pd.z + 3.2] as [number, number, number], target: [pd.x - 1 + 0.2, gy + 1.5 + interpolate(tilt, [0, 1], [-0.25, 2.2]), pd.z - 2] as [number, number, number], fov: 60};
  const big = scene.big_number as {value: string; label: string; color: 'warn'};
  const hud = scene.hud as {metric: string; from: number; to: number};
  return (
    <SceneShell>
      <ThreeCanvas width={width} height={height}>
        <CameraRig {...cam} />
        <Atmosphere p={p} />
        <Sun pos={[pd.x + 6, gy + 70, pd.z - 60]} size={26} p={p} />
        <MapWorld p={p} />
        <RiceField p={p} cx={pd.x} cz={pd.z} w={pd.w} d={pd.d} count={700} />
        <FogPuffs puffs={sky} coverage={() => interpolate(frame, [0, 60], [0.35, 1], {extrapolateRight: 'clamp'})} color="#93302c" opacity={0.6} t={frame / fps} drift={[1.2, 0]} />
        {/* M03 あぜ道で空を見上げる人影 */}
        <MobFigure slot="M03" position={[pd.x - 0.2, gy + 0.05, pd.z + 0.9]} rotationY={Math.PI * 0.95} pose="lookUp" scale={0.9} />
      </ThreeCanvas>
      <Telop lines={scene.telop} startFrame={4} />
      <BigNumber value={big.value} label={big.label} color={big.color} startFrame={75} y={560} />
      <DropChart x={70} y={930} w={800} h={250} from={hud.from} to={hud.to} metric={hud.metric} startFrame={14} dropAt={100} unit="" />
    </SceneShell>
  );
};
