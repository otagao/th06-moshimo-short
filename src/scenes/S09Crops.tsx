import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CameraRig, Glow} from '../components/three/World';
import {Cam, lerp3, projectToScreen, rand} from '../components/three/world';
import {Telop} from '../components/Telop';
import {BigNumber} from '../components/BigNumber';
import {Callout} from '../components/Hud';
import {SceneShell} from '../components/SceneShell';
import {getScene} from '../data/script';
import {FONT, SAFE_RECT} from '../theme';

const scene = getScene('S09_1d_crops');

// 葉の断面（Zack D 風の切断面）。x: 横、y: 上、z: 奥行き（切断面は z=+D/2）
const W = 9;
const D = 3;
const CELLS_P = 14; // 柵状組織
const CELLS_S = 22; // 海綿状組織

const Cells: React.FC<{glow: number}> = ({glow}) => {
  const pal = useRef<THREE.InstancedMesh>(null);
  const spo = useRef<THREE.InstancedMesh>(null);
  const chl = useRef<THREE.InstancedMesh>(null);
  const N_CHL = CELLS_P * 9 + CELLS_S * 5;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    let c = 0;
    for (let i = 0; i < CELLS_P; i++) {
      const x = -W / 2 + (i + 0.5) * (W / CELLS_P);
      m.compose(new THREE.Vector3(x, 0.55, D / 2 - 0.35), q, new THREE.Vector3(1, 1, 1));
      pal.current!.setMatrixAt(i, m);
      for (let k = 0; k < 9; k++) {
        m.compose(new THREE.Vector3(x + (rand(c) - 0.5) * 0.3, 0.1 + k * 0.11, D / 2 - 0.05), q, new THREE.Vector3(1, 1, 1));
        chl.current!.setMatrixAt(c++, m);
      }
    }
    for (let i = 0; i < CELLS_S; i++) {
      const x = -W / 2 + 0.3 + rand(i * 2.3) * (W - 0.6);
      const y = -0.75 + rand(i * 4.1) * 0.6;
      const s = 0.7 + rand(i) * 0.5;
      m.compose(new THREE.Vector3(x, y, D / 2 - 0.3), q, new THREE.Vector3(s, s * 0.8, s));
      spo.current!.setMatrixAt(i, m);
      for (let k = 0; k < 5; k++) {
        m.compose(new THREE.Vector3(x + (rand(c + 3) - 0.5) * 0.4 * s, y + (rand(c + 7) - 0.5) * 0.3, D / 2 - 0.02), q, new THREE.Vector3(0.8, 0.8, 0.8));
        chl.current!.setMatrixAt(c++, m);
      }
    }
    pal.current!.instanceMatrix.needsUpdate = true;
    spo.current!.instanceMatrix.needsUpdate = true;
    chl.current!.instanceMatrix.needsUpdate = true;
  }, [N_CHL]);
  return (
    <>
      <instancedMesh ref={pal} args={[undefined, undefined, CELLS_P]}>
        <capsuleGeometry args={[0.26, 0.6, 4, 10]} />
        <meshStandardMaterial color="#b8e08a" transparent opacity={0.85} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={spo} args={[undefined, undefined, CELLS_S]}>
        <sphereGeometry args={[0.28, 12, 10]} />
        <meshStandardMaterial color="#cfe8a6" transparent opacity={0.8} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={chl} args={[undefined, undefined, N_CHL]}>
        <sphereGeometry args={[0.07, 8, 6]} />
        <meshStandardMaterial color="#2f8a2a" emissive="#5aff4a" emissiveIntensity={glow * 1.6} />
      </instancedMesh>
    </>
  );
};

const LeafSlab: React.FC<{glow: number}> = ({glow}) => (
  <group>
    {/* 上面・下面の表皮 */}
    <mesh position={[0, 1.08, 0]}>
      <boxGeometry args={[W, 0.12, D]} />
      <meshStandardMaterial color="#5fa83a" roughness={0.6} />
    </mesh>
    <mesh position={[0, -1.08, 0]}>
      <boxGeometry args={[W, 0.12, D]} />
      <meshStandardMaterial color="#4f9030" roughness={0.6} />
    </mesh>
    {/* 葉の中身（奥側） */}
    <mesh position={[0, 0, -0.1]}>
      <boxGeometry args={[W, 2.05, D - 0.2]} />
      <meshStandardMaterial color="#3f7a28" roughness={0.8} />
    </mesh>
    {/* 切断面の背景 */}
    <mesh position={[0, 0, D / 2 - 0.6]}>
      <planeGeometry args={[W, 2.05]} />
      <meshStandardMaterial color="#e6f2c8" />
    </mesh>
    <Cells glow={glow} />
  </group>
);

const BEAMS = 7;
const PARTICLES = 160;

const Particles: React.FC<{t: number; density: number}> = ({t, density}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < PARTICLES; i++) {
      const on = rand(i * 1.7) < density;
      const s = on ? 0.6 + rand(i) * 0.8 : 0.0001;
      const x = -W / 2 - 1 + ((rand(i * 3.1) * (W + 2) + t * (0.3 + rand(i) * 0.4)) % (W + 2));
      const y = 3.6 + rand(i * 5.3) * 2.2 + Math.sin(t * 1.3 + i) * 0.1;
      const z = (rand(i * 7.9) - 0.5) * D;
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s));
      ref.current!.setMatrixAt(i, m);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, PARTICLES]}>
      <sphereGeometry args={[0.12, 8, 6]} />
      <meshStandardMaterial color="#d01a20" emissive="#7a0a0e" emissiveIntensity={0.6} roughness={0.4} />
    </instancedMesh>
  );
};

export const S09Crops: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  // 最初の15フレームで一気にズームイン（zoom_whoosh）
  const zoom = interpolate(frame, [0, 15], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const drift = interpolate(frame, [15, durationInFrames], [0, 1], {extrapolateLeft: 'clamp'});
  const cam: Cam = {pos: lerp3(lerp3([0, 30, 70], [-0.6, 4.2, 16], zoom), [0.8, 3.6, 15.5], drift), target: [0, 2.5, 0], fov: 46};
  // 光が届かなくなっていく：ビームの下端が霧の粒子の層まで上がる
  const block = interpolate(frame, [20, 110], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  const glow = 1 - block * 0.85;
  const flash = interpolate(frame, [0, 5], [1, 0], {extrapolateRight: 'clamp'});
  const big = scene.big_number as {value: string; label: string; color: 'warn'};
  const chlPt = projectToScreen(cam, [-W / 2 + 3.5 * (W / CELLS_P), 0.6, D / 2], width, height);
  const partPt = projectToScreen(cam, [2.6, 4.4, D / 2], width, height);
  return (
    <SceneShell>
      <ThreeCanvas width={width} height={height}>
        <CameraRig {...cam} />
        <color attach="background" args={['#3a080c']} />
        <ambientLight intensity={0.55} color="#ffd0c0" />
        <directionalLight position={[2, 10, 8]} intensity={1.4 * (1 - block * 0.6)} color="#fff2d8" />
        <LeafSlab glow={glow} />
        {Array.from({length: BEAMS}).map((_, i) => {
          const x = -W / 2 + (i + 0.5) * (W / BEAMS);
          const bottom = 1.15 + block * (3.4 + rand(i) * 0.8);
          const top = 9;
          const len = top - bottom;
          return (
            <group key={i}>
              <mesh position={[x, bottom + len / 2, 0.4]}>
                <boxGeometry args={[0.18, len, 0.18]} />
                <meshBasicMaterial color="#fff3b0" transparent opacity={0.85 - block * 0.4} />
              </mesh>
              <mesh position={[x, bottom + 0.15, 0.4]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.3, 0.5, 8]} />
                <meshBasicMaterial color="#fff3b0" transparent opacity={0.9 - block * 0.4} />
              </mesh>
              <Glow position={[x, bottom, 0.6]} size={1.2} color={block > 0.3 ? '#ff4030' : '#fff0a0'} intensity={0.6} />
            </group>
          );
        })}
        <Particles t={t} density={0.25 + block * 0.75} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'white', opacity: flash}} />
      <Callout x={chlPt.x} y={chlPt.y} text="葉緑体" startFrame={24} dx={130} dy={150} color="#3fae3a" />
      <Callout x={partPt.x} y={partPt.y} text="紅い霧の粒子" startFrame={60} dx={-330} dy={-40} />
      <Telop lines={scene.telop} startFrame={6} />
      <BigNumber value={big.value} label={big.label} color={big.color} startFrame={90} y={940} size={170} />
      <div style={{position: 'absolute', left: SAFE_RECT.x, width: SAFE_RECT.w, top: 1212, textAlign: 'center', fontFamily: FONT.body, fontWeight: 700, fontSize: 27, color: 'rgba(255,255,255,0.92)', textShadow: '0 2px 6px #000', opacity: interpolate(frame, [100, 110], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
        {scene.footnote as string}
      </div>
    </SceneShell>
  );
};
