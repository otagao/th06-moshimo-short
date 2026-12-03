import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, CameraRig, FogPuff, FogPuffs, MobFigure} from '../components/three/World';
import {MapWorld} from '../components/three/MapWorld';
import {heightAt, lerp3, PLACES, projectToScreen, rand} from '../components/three/world';
import {Telop} from '../components/Telop';
import {Callout} from '../components/Hud';
import {SceneShell} from '../components/SceneShell';
import {getScene} from '../data/script';

const scene = getScene('S03_origin');
const M = PLACES.mansion;
const y0 = heightAt(M.x, M.z);
// 洋館のまわりに集めた霧パフ（外側ほど遅れて出る）
const puffs: FogPuff[] = Array.from({length: 150}).map((_, i) => {
  const a = rand(i * 3.3) * Math.PI * 2;
  const r = Math.sqrt(rand(i * 5.1)) * 22;
  return {x: M.x + Math.cos(a) * r + r * 0.4, z: M.z + Math.sin(a) * r * 0.8, y: y0 + 1 + rand(i * 7.7) * (8 - r * 0.2), s: 5 + rand(i) * 8 + r * 0.3, seed: i};
});

export const S03Origin: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps, durationInFrames} = useVideoConfig();
  const k = interpolate(frame, [0, durationInFrames], [0, 1], {easing: Easing.out(Easing.cubic)});
  const cam = {
    pos: lerp3([M.x + 34, 32, M.z + 30], [M.x + 24, y0 + 9, M.z + 14], k),
    target: lerp3([M.x + 2, 2, M.z], [M.x, y0 + 5.5, M.z], k),
    fov: 45,
  };
  const R = interpolate(frame, [8, durationInFrames], [1, 22], {extrapolateLeft: 'clamp'});
  const p = interpolate(frame, [0, durationInFrames], [0.05, 0.25]);
  const callPt = projectToScreen(cam, [M.x, y0 + 9.5, M.z - 0.4], width, height);
  return (
    <SceneShell>
      <ThreeCanvas width={width} height={height}>
        <CameraRig {...cam} />
        <Atmosphere p={p} />
        <MapWorld p={p} mansionLit={0.35} clockAngle={frame * 0.05} />
        {/* M01 門の前の人影 */}
        <MobFigure slot="M01" position={[M.x + 6.1, y0, M.z]} rotationY={Math.PI / 2} pose="stand" scale={1.25} />
        {/* M02 高い窓辺の人影（逆光の窓の前） */}
        <mesh position={[M.x + 1.69, y0 + 2.5, M.z + 0.9]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.5, 0.8]} />
          <meshStandardMaterial color="#ffd08a" emissive="#ff9a3a" emissiveIntensity={1.6} />
        </mesh>
        <MobFigure slot="M02" position={[M.x + 1.73, y0 + 2.05, M.z + 0.9]} rotationY={Math.PI / 2} pose="stand" scale={0.62} color="#120608" />
        <FogPuffs
          puffs={puffs}
          coverage={(x, z, seed) => {
            const d = Math.hypot(x - M.x, z - M.z);
            return Math.min(1, Math.max(0, (R - d) / 4)) * (0.6 + 0.4 * rand(seed + 1));
          }}
          color="#a02a2a"
          opacity={0.32}
          t={frame / fps}
          drift={[1.6, 0.2]}
        />
      </ThreeCanvas>
      <Callout x={callPt.x} y={callPt.y} text="発生源" startFrame={30} dx={150} dy={110} />
      <Telop lines={scene.telop} startFrame={4} />
    </SceneShell>
  );
};
