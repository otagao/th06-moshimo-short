import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, CameraRig, FogPuff, FogPuffs, Glow, makeMapPuffs} from '../components/three/World';
import {MapWorld} from '../components/three/MapWorld';
import {Cam, lerp3, PLACES, projectToScreen, rand, shrineTop} from '../components/three/world';
import {Telop} from '../components/Telop';
import {MikoSilhouette, WitchSilhouette} from '../components/Silhouettes';
import {SceneShell} from '../components/SceneShell';
import {getScene} from '../data/script';
import {COLOR, FONT} from '../theme';

const scene = getScene('S15_shrine');
const S = PLACES.shrine;
const top = shrineTop();
const red = makeMapPuffs(200, 90, 0.5, 14, 10, 22, 5000);
const warm: FogPuff[] = Array.from({length: 26}).map((_, i) => ({
  x: S.x + (rand(i * 2.2) - 0.5) * 12,
  z: S.z + (rand(i * 3.4) - 0.5) * 12,
  y: top + 0.5 + rand(i * 5.6) * 4,
  s: 4 + rand(i) * 5,
  seed: i + 7000,
}));

// bell: 43.0秒 → 15f、whoosh_up: 45.0 / 45.6秒 → 75f / 93f
const LIGHT_AT = 15;
const MIKO_AT = 75;
const WITCH_AT = 93;

export const shrineCam = (frame: number): Cam => {
  const k = interpolate(frame, [0, 140], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const tiltUp = interpolate(frame, [70, 130], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  return {
    pos: lerp3([S.x - 22, top + 4, S.z + 12], [S.x - 11, top + 2.5, S.z + 6], k),
    target: [S.x, top + 1.5 + tiltUp * 5, S.z],
    fov: 50,
  };
};

const Flyer: React.FC<{start: number; from: {x: number; y: number}; to: {x: number; y: number}; children: (size: number) => React.ReactNode; seed: number}> = ({start, from, to, children, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f = frame - start;
  if (f < 0) return null;
  const k = spring({frame: f, fps, config: {damping: 16, stiffness: 70, mass: 1}});
  const hover = Math.sin((f + seed) / 9) * 10;
  const x = from.x + (to.x - from.x) * k;
  const y = from.y + (to.y - from.y) * k + hover - Math.max(0, f - 25) * 0.4;
  const size = 50 + 230 * k;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) rotate(${(1 - k) * -10}deg)`, opacity: Math.min(1, f / 3)}}>
      {children(size)}
    </div>
  );
};

const VarTag: React.FC<{at: number; y: number; n: number; name: string; toX: number; toY: number}> = ({at, y, n, name, toX, toY}) => {
  const frame = useCurrentFrame();
  const f = frame - at;
  if (f < 0) return null;
  const o = Math.min(1, f / 5);
  const glitch = f < 8 && f % 2 === 0 ? 4 : 0;
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, opacity: o * 0.9}}>
        <polyline points={`${toX},${toY} ${toX},${y + 30} ${Math.min(toX, 560)},${y + 30}`} fill="none" stroke={COLOR.emph} strokeWidth={3} strokeDasharray="10 6" />
      </svg>
      <div style={{position: 'absolute', left: 60 + glitch, top: y, opacity: o, background: 'rgba(0,0,0,0.7)', border: `3px solid ${COLOR.emph}`, padding: '6px 16px', fontFamily: FONT.body, fontWeight: 900, fontSize: 34, color: 'white', whiteSpace: 'nowrap'}}>
        <span style={{fontFamily: FONT.mono, color: COLOR.emph, marginRight: 12}}>UNKNOWN VAR #{n}</span>
        {name}
      </div>
    </>
  );
};

export const S15Shrine: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const cam = shrineCam(frame);
  const light = interpolate(frame, [LIGHT_AT, LIGHT_AT + 12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const shrinePt = projectToScreen(cam, [S.x, top + 1.5, S.z], width, height);
  const mikoTo = {x: 330, y: 760};
  const witchTo = {x: 730, y: 700};
  return (
    <SceneShell vignette={0.7}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig {...cam} />
        <Atmosphere p={1} fogScale={1.6} sunDir={[0, 10, 60]} />
        <MapWorld p={1} shrineLight={light} lanternsOn={18} />
        <FogPuffs puffs={red} coverage={() => 1} color="#6e1e1e" opacity={0.55} t={frame / fps} drift={[0.5, 0]} />
        <FogPuffs puffs={warm} coverage={() => light} color="#ff9a50" opacity={0.35} t={frame / fps} drift={[0.3, 0]} />
        <Glow position={[S.x - 0.6, top + 1.5, S.z + 0.6]} size={7 * light + 0.01} color="#ffb060" intensity={light} />
      </ThreeCanvas>
      <Flyer start={MIKO_AT} from={shrinePt} to={mikoTo} seed={0}>
        {(s) => <MikoSilhouette size={s} />}
      </Flyer>
      <Flyer start={WITCH_AT} from={shrinePt} to={witchTo} seed={20}>
        {(s) => <WitchSilhouette size={s} />}
      </Flyer>
      <VarTag at={MIKO_AT + 18} y={1000} n={1} name="博麗の巫女" toX={mikoTo.x} toY={mikoTo.y + 170} />
      <VarTag at={WITCH_AT + 18} y={1090} n={2} name="魔法使い" toX={witchTo.x} toY={witchTo.y + 170} />
      <Telop lines={scene.telop} startFrame={20} />
    </SceneShell>
  );
};
