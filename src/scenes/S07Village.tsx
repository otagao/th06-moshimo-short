import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, CameraRig, FogPuffs, makeMapPuffs, MobFigure} from '../components/three/World';
import {MapWorld} from '../components/three/MapWorld';
import {heightAt, PLACES} from '../components/three/world';
import {Telop} from '../components/Telop';
import {BigNumber} from '../components/BigNumber';
import {ClockBadge, Thermometer} from '../components/Hud';
import {SceneShell} from '../components/SceneShell';
import {getScene} from '../data/script';

const scene = getScene('S07_6h_village');
const V = PLACES.village;
const gy = heightAt(V.x, V.z);
const street = makeMapPuffs(90, 40, 0.5, 5, 4, 9, 2000).map((p) => ({...p, x: p.x * 0.8 + V.x, z: p.z * 0.25 + V.z, y: gy + 0.5 + (p.y % 4)}));
// lantern_click：15.5 / 16.3 / 17.1 / 17.9 秒 → このシーンの 30 / 54 / 78 / 102 フレーム
const CLICKS = [30, 54, 78, 102];

export const S07Village: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const x = interpolate(frame, [0, durationInFrames], [V.x - 13, V.x - 7]);
  const cam = {pos: [x, gy + 1.5, V.z + 0.4] as [number, number, number], target: [x + 8, gy + 1.9, V.z - 0.2] as [number, number, number], fov: 58};
  const clicks = CLICKS.filter((c) => frame >= c).length;
  const lanternsOn = clicks * 4 + (clicks > 0 ? 2 : 0);
  const big = scene.big_number as {value: string; label: string; color: 'cold'};
  const hud = scene.hud as {clock: string; temp_from: number; temp_to: number};
  return (
    <SceneShell>
      <ThreeCanvas width={width} height={height}>
        <CameraRig {...cam} />
        <Atmosphere p={0.62} fogScale={2.2} />
        <MapWorld p={0.62} lanternsOn={lanternsOn} />
        <FogPuffs puffs={street} coverage={() => 1} color="#8a2a28" opacity={0.35} t={t} drift={[0.5, 0]} />
        {/* M04 通りを歩く人影 */}
        <MobFigure slot="M04" position={[V.x - 4 + t * 0.6, gy + 0.02, V.z + 0.6]} rotationY={Math.PI / 2} pose="walk" t={t} />
        <MobFigure slot="M04" position={[V.x - 1.5 - t * 0.5, gy + 0.02, V.z - 0.5]} rotationY={-Math.PI / 2} pose="walk" t={t + 0.4} />
        <MobFigure slot="M04" position={[V.x + 2.5 - t * 0.4, gy + 0.02, V.z + 0.3]} rotationY={-Math.PI / 2} pose="walk" t={t + 0.9} scale={0.8} />
        {/* M05 戸口で空を見上げる人影 */}
        <MobFigure slot="M05" position={[V.x - 7.8, gy + 0.02, V.z - 1.2]} rotationY={0.3} pose="lookUp" />
      </ThreeCanvas>
      <Telop lines={scene.telop} startFrame={4} />
      <ClockBadge x={60} y={610} text={hud.clock} sub="現在時刻" />
      <Thermometer x={620} y={600} from={hud.temp_from} to={hud.temp_to} startFrame={10} durFrames={110} />
      <BigNumber value={big.value} label={big.label} color={big.color} startFrame={120} y={990} />
    </SceneShell>
  );
};
