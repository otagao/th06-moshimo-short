import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, CameraRig, FogPuffs, makeMapPuffs, Sun} from '../components/three/World';
import {MapWorld} from '../components/three/MapWorld';
import {Cam, PLACES, projectToScreen, shrineTop} from '../components/three/world';
import {Telop} from '../components/Telop';
import {MapPin, StatsPanel} from '../components/Hud';
import {FilmOverlay, SimTag} from '../components/Overlay';
import {getScene} from '../data/script';

const scene = getScene('S02_map');
const haze = makeMapPuffs(70, 120, 1, 5, 14, 26, 900);

export const mapCam = (frame: number, dur: number): Cam => {
  const a = interpolate(frame, [0, dur], [-0.12, 0.14]);
  // 縦長画面に地図が収まるよう、真上寄りの高い位置から
  const r = 58;
  return {pos: [Math.sin(a) * r + 2, 88, Math.cos(a) * r + 9], target: [1, 0, 2], fov: 44};
};

// ピンの順番（ui_pop のタイミング 2.8〜3.8秒 → このシーンの 0.3秒から 0.2秒おき）
const PINS: {label: string; pos: [number, number, number]; highlight?: boolean}[] = [
  {label: PLACES.shrine.label, pos: [PLACES.shrine.x, shrineTop() + 2.5, PLACES.shrine.z]},
  {label: PLACES.mansion.label, pos: [PLACES.mansion.x, 9, PLACES.mansion.z], highlight: true},
  {label: PLACES.lake.label, pos: [PLACES.lake.x + 1, 0.3, PLACES.lake.z + 2]},
  {label: PLACES.forest.label, pos: [PLACES.forest.x + 3, 4, PLACES.forest.z - 3]},
  {label: PLACES.village.label, pos: [PLACES.village.x, 3, PLACES.village.z - 4]},
];

export const S02Map: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, durationInFrames, fps} = useVideoConfig();
  const cam = mapCam(frame, durationInFrames);
  const stats = (scene.hud as {items: {label: string; value: string}[]}).items;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height}>
        <CameraRig {...cam} />
        <Atmosphere p={0} />
        <Sun pos={[120, 140, -260]} size={60} p={0} />
        <MapWorld p={0} />
        <FogPuffs puffs={haze} coverage={() => 1} color="#ffffff" opacity={0.18} t={frame / fps} />
      </ThreeCanvas>
      {PINS.map((pin, i) => {
        const s = projectToScreen(cam, pin.pos, width, height);
        return <MapPin key={pin.label} x={s.x} y={s.y} label={pin.label} startFrame={9 + i * 6} highlight={pin.highlight} />;
      })}
      <Telop lines={scene.telop} startFrame={2} />
      <StatsPanel items={stats} x={50} y={1110} startFrame={51} />
      <SimTag />
      <FilmOverlay vignette={0.45} />
    </AbsoluteFill>
  );
};
