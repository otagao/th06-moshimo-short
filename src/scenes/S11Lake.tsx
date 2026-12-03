import React, {useLayoutEffect, useRef} from 'react';
import {interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CameraRig, Glow, MobFigure} from '../components/three/World';
import {Cam, lerp3, projectToScreen, rand} from '../components/three/world';
import {Telop} from '../components/Telop';
import {BigNumber} from '../components/BigNumber';
import {SceneShell} from '../components/SceneShell';
import {getScene} from '../data/script';
import {COLOR, FONT} from '../theme';

const scene = getScene('S11_3d_lake');

// 湖の断面ジオラマ：地面 / 冷えた湖水 / 紅い霧の層 / 暖かい空気のフタ
const W = 10;
const D = 5;
const WATER_TOP = 0;
const FOG_TOP = 3.0;
const LID_TOP = 4.2;
const N = 140;

const FogParticles: React.FC<{t: number}> = ({t}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const H = FOG_TOP - 0.25 - (WATER_TOP + 0.25);
    for (let i = 0; i < N; i++) {
      const x = (rand(i * 1.9) - 0.5) * W * 0.95 + Math.sin(t * 0.4 + i) * 0.15;
      const z = (rand(i * 2.7) - 0.5) * D * 0.9;
      // 上がってはフタに当たって跳ね返される三角波
      const ph = (t * (0.5 + rand(i) * 0.5) + rand(i * 3.3) * 2) % 2;
      const y = WATER_TOP + 0.25 + (ph < 1 ? ph : 2 - ph) * H;
      const s = 0.6 + rand(i * 4.4) * 0.7;
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s));
      ref.current!.setMatrixAt(i, m);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]}>
      <sphereGeometry args={[0.09, 8, 6]} />
      <meshStandardMaterial color="#ff3040" emissive="#a00a14" emissiveIntensity={0.8} />
    </instancedMesh>
  );
};

const Arrow: React.FC<{x: number; z: number; t: number}> = ({x, z, t}) => {
  const bob = Math.sin(t * 3 + x) * 0.08;
  return (
    <group position={[x, LID_TOP + 0.9 + bob, z]} rotation={[Math.PI, 0, 0]}>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.5, 8]} />
        <meshStandardMaterial color="#ffb050" emissive="#ff7a20" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <coneGeometry args={[0.2, 0.35, 10]} />
        <meshStandardMaterial color="#ffb050" emissive="#ff7a20" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
};

export const S11Lake: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  // 湖面すれすれから引いて断面図へ
  const k = interpolate(frame, [0, 50], [0, 1], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const orbit = interpolate(frame, [50, durationInFrames], [0, 0.18], {extrapolateLeft: 'clamp'});
  const far: [number, number, number] = [Math.sin(-0.35 + orbit) * 21, 7.5, Math.cos(-0.35 + orbit) * 21];
  const cam: Cam = {pos: lerp3([1.5, 0.7, 3.5], far, k), target: lerp3([0, 0.9, -2], [0, -0.6, 0], k), fov: 50};
  const big = scene.big_number as {value: string; label: string; color: 'cold'};
  const labels = [
    {text: '暖かい空気のフタ', y: (FOG_TOP + LID_TOP) / 2, color: '#ffb050', at: 52},
    {text: '紅い霧（滞留）', y: (WATER_TOP + FOG_TOP) / 2, color: COLOR.warn, at: 60},
    {text: '冷えた湖水', y: -1.1, color: COLOR.cold, at: 68},
  ];
  return (
    <SceneShell>
      <ThreeCanvas width={width} height={height}>
        <CameraRig {...cam} />
        <color attach="background" args={['#2a0508']} />
        <fog attach="fog" args={['#2a0508', 18, 40]} />
        <ambientLight intensity={0.6} color="#ffc8c0" />
        <directionalLight position={[4, 10, 6]} intensity={1.2} color="#ffb0a0" />
        {/* 地面（湖底） */}
        <mesh position={[0, -2.9, 0]}>
          <boxGeometry args={[W, 0.8, D]} />
          <meshStandardMaterial color="#4a3426" flatShading />
        </mesh>
        {/* 湖水 */}
        <mesh position={[0, -1.25, 0]}>
          <boxGeometry args={[W, 2.5, D]} />
          <meshStandardMaterial color="#2a6a9a" transparent opacity={0.85} roughness={0.2} metalness={0.2} />
        </mesh>
        <mesh position={[0, WATER_TOP + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W, D]} />
          <meshStandardMaterial color="#9ad4ff" transparent opacity={0.35} roughness={0.1} />
        </mesh>
        {/* 霧の層（半透明の板を重ねる） */}
        {Array.from({length: 6}).map((_, i) => (
          <mesh key={i} position={[0, WATER_TOP + 0.3 + i * 0.45, 0]}>
            <boxGeometry args={[W, 0.45, D]} />
            <meshStandardMaterial color="#a02a2a" transparent opacity={0.13} depthWrite={false} />
          </mesh>
        ))}
        <FogParticles t={t} />
        {/* 暖かい空気のフタ */}
        <mesh position={[0, (FOG_TOP + LID_TOP) / 2, 0]}>
          <boxGeometry args={[W, LID_TOP - FOG_TOP, D]} />
          <meshStandardMaterial color="#ff8a30" transparent opacity={0.28} depthWrite={false} emissive="#ff6a10" emissiveIntensity={0.3} />
        </mesh>
        {[-3.5, -1.2, 1.2, 3.5].map((x) => (
          <Arrow key={x} x={x} z={0.8} t={t} />
        ))}
        {/* M06 湖の上を漂う小さな人影（羽つき） */}
        <MobFigure slot="M06" position={[2.6, 1.1, 1.2]} rotationY={0.5} pose="float" scale={0.55} wings t={t} />
        <Glow position={[2.6, 1.75, 1.3]} size={1.1} color="#9ad0ff" intensity={0.5} />
      </ThreeCanvas>
      {labels.map((l) => {
        const a = projectToScreen(cam, [-W / 2, l.y, D / 2], width, height);
        const f = frame - l.at;
        if (f < 0) return null;
        const o = Math.min(1, f / 6);
        return (
          <React.Fragment key={l.text}>
            <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, opacity: o}}>
              <line x1={a.x} y1={a.y} x2={Math.max(60, a.x - 10) + 0} y2={a.y} stroke={l.color} strokeWidth={4} />
              <circle cx={a.x} cy={a.y} r={8} fill={l.color} />
            </svg>
            <div style={{position: 'absolute', left: 60, top: a.y - 64, opacity: o, fontFamily: FONT.body, fontWeight: 900, fontSize: 36, color: 'white', background: 'rgba(0,0,0,0.6)', borderLeft: `8px solid ${l.color}`, padding: '4px 14px', whiteSpace: 'nowrap'}}>
              {l.text}
            </div>
          </React.Fragment>
        );
      })}
      <Telop lines={scene.telop} startFrame={4} />
      <BigNumber value={big.value} label={big.label} color={big.color} startFrame={75} y={1010} size={170} dx={130} />
    </SceneShell>
  );
};
