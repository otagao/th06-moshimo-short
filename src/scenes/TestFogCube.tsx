import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';

// フェーズ0の計測用：紅い霧の中で立方体が回るだけ
export const TestFogCube: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const t = frame / 30;
  return (
    <AbsoluteFill style={{backgroundColor: '#3a0a0a'}}>
      <ThreeCanvas width={width} height={height} camera={{fov: 50, position: [0, 1.5, 6]}}>
        <color attach="background" args={['#5a1010']} />
        <fogExp2 attach="fog" args={['#7a1515', 0.12]} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 5, 2]} intensity={1.5} color="#ffb0a0" />
        <mesh rotation={[t * 0.6, t, 0]}>
          <boxGeometry args={[1.6, 1.6, 1.6]} />
          <meshStandardMaterial color="#dddddd" roughness={0.5} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]}>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color="#2c4a2a" />
        </mesh>
      </ThreeCanvas>
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', top: 350, bottom: 'auto', height: 300}}>
        <div style={{fontFamily: '"Noto Sans CJK JP", sans-serif', fontWeight: 900, fontSize: 84, color: 'white', WebkitTextStroke: '8px black', paintOrder: 'stroke'}}>
          紅霧テスト
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
