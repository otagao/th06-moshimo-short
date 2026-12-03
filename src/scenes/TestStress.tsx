import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';

// フェーズ0の計測用：本番相当の負荷（地形4万頂点・木2000本・半透明霧板30枚）
// 注: @react-three/postprocessing は Remotion の ThreeCanvas と組み合わせると透明フレームになるため不使用
const seeded = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const Terrain: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(80, 80, 200, 200);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const h = Math.sin(x * 0.15) * Math.cos(y * 0.12) * 2.5 + Math.max(0, 8 - Math.hypot(x + 15, y - 20) * 0.6) * 1.2;
      pos.setZ(i, h);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]}>
      <meshStandardMaterial color="#3d6b35" flatShading />
    </mesh>
  );
};

const Trees: React.FC = () => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const N = 2000;
  React.useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      const x = (seeded(i) - 0.5) * 70;
      const z = (seeded(i + 999) - 0.5) * 70;
      const s = 0.6 + seeded(i + 77) * 0.8;
      m.compose(new THREE.Vector3(x, 1 + s, z), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.8, s));
      ref.current!.setMatrixAt(i, m);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]}>
      <coneGeometry args={[0.7, 2, 6]} />
      <meshStandardMaterial color="#1f4a22" flatShading />
    </instancedMesh>
  );
};

const FogPlanes: React.FC<{t: number}> = ({t}) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d')!;
    for (let i = 0; i < 60; i++) {
      const x = seeded(i) * 256, y = seeded(i + 5) * 256, r = 30 + seeded(i + 9) * 70;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    return tx;
  }, []);
  return (
    <>
      {new Array(30).fill(0).map((_, i) => (
        <mesh key={i} position={[(seeded(i) - 0.5) * 30 + t * 0.5, 1 + i * 0.25, -i * 1.5]}>
          <planeGeometry args={[60, 12]} />
          <meshBasicMaterial map={tex} color="#c41e1e" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
};

export const TestStress: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const t = frame / 30;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} camera={{fov: 55, position: [0 + t, 14, 30 - t * 2]}} onCreated={({camera}) => camera.lookAt(0, 0, 0)}>
        <color attach="background" args={['#6b1414']} />
        <fogExp2 attach="fog" args={['#8a1a1a', 0.03]} />
        <hemisphereLight args={['#ffb0a0', '#301010', 0.6]} />
        <directionalLight position={[10, 20, 5]} intensity={1.2} color="#ff9080" />
        <Terrain />
        <Trees />
        <FogPlanes t={t} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
