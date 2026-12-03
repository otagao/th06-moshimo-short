import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {atmosphere, Cam, heightAt, HOUSES, PADDIES, PLACES, rand, shrineTop, TREES} from './world';

// ---------------------------------------------------------------- カメラ
export const CameraRig: React.FC<Cam & {shake?: number; seed?: number}> = ({pos, target, fov, shake = 0, seed = 0}) => {
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const sx = shake ? (rand(seed * 3.1) - 0.5) * shake : 0;
  const sy = shake ? (rand(seed * 5.7) - 0.5) * shake : 0;
  cam.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  cam.fov = fov;
  cam.near = 0.1;
  cam.far = 600;
  cam.updateProjectionMatrix();
  cam.lookAt(target[0] + sx * 0.5, target[1] + sy * 0.5, target[2]);
  return null;
};

// ---------------------------------------------------------------- 空気・光
export const Atmosphere: React.FC<{p: number; fogScale?: number; sunDir?: [number, number, number]}> = ({p, fogScale = 1, sunDir = [30, 50, 20]}) => {
  const a = atmosphere(p);
  return (
    <>
      <color attach="background" args={[a.sky]} />
      <fogExp2 attach="fog" args={[a.fogColor, a.fogDensity * fogScale]} />
      <hemisphereLight args={[a.hemiSky, a.hemiGround, a.hemiIntensity]} />
      <directionalLight position={sunDir} intensity={a.sunIntensity} color={a.sunColor} />
    </>
  );
};

// ---------------------------------------------------------------- 地形
const GRASS = new THREE.Color('#5d9a3c');
const GRASS2 = new THREE.Color('#3f7d2e');
const ROCK = new THREE.Color('#7a7a6a');
const SAND = new THREE.Color('#c9b98a');

export const Terrain: React.FC<{p: number; size?: number; seg?: number}> = ({p, size = 130, seg = 170}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = heightAt(x, z);
      pos.setY(i, h);
      const n = rand(i * 0.37);
      tmp.copy(GRASS).lerp(GRASS2, n * 0.6);
      if (h > 9) tmp.lerp(ROCK, Math.min(1, (h - 9) / 10));
      const ld = Math.hypot(x - PLACES.lake.x, z - PLACES.lake.z);
      if (ld < PLACES.lake.r + 2.5 && h < 0.6) tmp.lerp(SAND, 0.7);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [size, seg]);
  const a = atmosphere(p);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors color={a.groundTint} flatShading roughness={0.95} />
    </mesh>
  );
};

export const Water: React.FC<{p: number}> = ({p}) => {
  const a = atmosphere(p);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[PLACES.lake.x, 0.0, PLACES.lake.z]}>
      <circleGeometry args={[PLACES.lake.r + 2.2, 64]} />
      <meshStandardMaterial color={a.waterColor} roughness={0.15} metalness={0.35} transparent opacity={0.92} />
    </mesh>
  );
};

// ---------------------------------------------------------------- 木
export const Trees: React.FC<{p: number; filter?: (x: number, z: number) => boolean}> = ({p, filter}) => {
  const foliage = useRef<THREE.InstancedMesh>(null);
  const trunk = useRef<THREE.InstancedMesh>(null);
  const list = useMemo(() => (filter ? TREES.filter((t) => filter(t.x, t.z)) : TREES), [filter]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const col = new THREE.Color();
    list.forEach((t, i) => {
      const y = heightAt(t.x, t.z);
      m.compose(new THREE.Vector3(t.x, y + 0.5 * t.s + 1.1 * t.s, t.z), q, new THREE.Vector3(t.s, t.s, t.s));
      foliage.current!.setMatrixAt(i, m);
      col.set(t.dark ? '#1d4a2a' : '#2f6e2a').offsetHSL((rand(i) - 0.5) * 0.04, 0, (rand(i + 3) - 0.5) * 0.08);
      foliage.current!.setColorAt(i, col);
      m.compose(new THREE.Vector3(t.x, y + 0.35 * t.s, t.z), q, new THREE.Vector3(t.s, t.s, t.s));
      trunk.current!.setMatrixAt(i, m);
    });
    foliage.current!.instanceMatrix.needsUpdate = true;
    if (foliage.current!.instanceColor) foliage.current!.instanceColor.needsUpdate = true;
    trunk.current!.instanceMatrix.needsUpdate = true;
  }, [list]);
  const a = atmosphere(p);
  return (
    <>
      <instancedMesh ref={foliage} args={[undefined, undefined, list.length]}>
        <coneGeometry args={[0.85, 2.3, 7]} />
        <meshStandardMaterial color={a.groundTint} flatShading roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={trunk} args={[undefined, undefined, list.length]}>
        <cylinderGeometry args={[0.12, 0.16, 0.7, 5]} />
        <meshStandardMaterial color="#4a3423" flatShading />
      </instancedMesh>
    </>
  );
};

// ---------------------------------------------------------------- 田んぼ（水を張った区画）
export const Paddies: React.FC<{p: number}> = ({p}) => {
  const a = atmosphere(p);
  const col = new THREE.Color('#86c24a').multiply(a.groundTint);
  const col2 = new THREE.Color('#6fae3e').multiply(a.groundTint);
  return (
    <>
      {PADDIES.map((pd, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[pd.x, heightAt(pd.x, pd.z) + 0.3, pd.z]}>
          <planeGeometry args={[pd.w - 0.35, pd.d - 0.35]} />
          <meshStandardMaterial color={i % 3 === 0 ? col2 : col} roughness={0.6} metalness={0.05} />
        </mesh>
      ))}
    </>
  );
};

// ---------------------------------------------------------------- 田んぼの稲（近景用）
export const RiceField: React.FC<{p: number; cx: number; cz: number; w: number; d: number; count?: number; sway?: number}> = ({p, cx, cz, w, d, count = 900, sway = 0}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const e = new THREE.Euler();
    const q = new THREE.Quaternion();
    for (let i = 0; i < count; i++) {
      const x = cx + (rand(i * 1.3) - 0.5) * w;
      const z = cz + (rand(i * 2.1 + 4) - 0.5) * d;
      e.set((rand(i + 8) - 0.5) * 0.35 + sway, rand(i) * Math.PI, (rand(i + 5) - 0.5) * 0.35);
      q.setFromEuler(e);
      const s = 0.7 + rand(i + 11) * 0.5;
      m.compose(new THREE.Vector3(x, heightAt(x, z) + 0.3 * s, z), q, new THREE.Vector3(s, s, s));
      ref.current!.setMatrixAt(i, m);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [cx, cz, w, d, count, sway]);
  const a = atmosphere(p);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <coneGeometry args={[0.05, 0.6, 3]} />
      <meshStandardMaterial color={new THREE.Color('#7dc040').multiply(a.groundTint)} flatShading />
    </instancedMesh>
  );
};

// ---------------------------------------------------------------- 洋館（オリジナル造形）
const WALL = '#a8212a';
const ROOF = '#3a1418';
const TRIM = '#e8d8c8';

const Windows: React.FC<{w: number; h: number; rows: number; cols: number; z: number; lit: number}> = ({w, h, rows, cols, z, lit}) => (
  <>
    {Array.from({length: rows * cols}).map((_, i) => {
      const r = Math.floor(i / cols), cc = i % cols;
      const x = -w / 2 + (cc + 0.5) * (w / cols);
      const y = 0.4 + (r + 0.5) * ((h - 0.6) / rows);
      const on = rand(i * 9.1) < lit;
      return (
        <mesh key={i} position={[x, y, z]}>
          <planeGeometry args={[0.28, 0.5]} />
          <meshStandardMaterial color={on ? '#ffcf7a' : '#1a0a0c'} emissive={on ? '#ff9a3a' : '#000'} emissiveIntensity={on ? 1.4 : 0} />
        </mesh>
      );
    })}
  </>
);

export const Mansion: React.FC<{lit?: number; clockAngle?: number}> = ({lit = 0.25, clockAngle = 0}) => {
  const y0 = heightAt(PLACES.mansion.x, PLACES.mansion.z);
  return (
    <group position={[PLACES.mansion.x, y0, PLACES.mansion.z]} rotation={[0, Math.PI / 2, 0]}>
      {/* 本館 */}
      <mesh position={[0, 1.6, 0]}>
        <boxGeometry args={[8, 3.2, 3.4]} />
        <meshStandardMaterial color={WALL} roughness={0.8} />
      </mesh>
      <mesh position={[0, 3.6, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 1]}>
        <cylinderGeometry args={[0, 4.4, 1.4, 4, 1]} />
        <meshStandardMaterial color={ROOF} flatShading />
      </mesh>
      {/* 両翼 */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 5.2, 0, 1.2]}>
          <mesh position={[0, 1.3, 0]}>
            <boxGeometry args={[2.6, 2.6, 5.4]} />
            <meshStandardMaterial color={WALL} roughness={0.8} />
          </mesh>
          <mesh position={[0, 3.1, 0]} rotation={[0, Math.PI / 4, 0]}>
            <cylinderGeometry args={[0, 2.6, 1.0, 4, 1]} />
            <meshStandardMaterial color={ROOF} flatShading />
          </mesh>
          <group rotation={[0, 0, 0]}>
            <Windows w={2.2} h={2.6} rows={2} cols={3} z={2.71} lit={lit} />
          </group>
        </group>
      ))}
      <Windows w={7.4} h={3.2} rows={2} cols={8} z={1.71} lit={lit} />
      {/* 時計塔 */}
      <group position={[0, 0, -0.4]}>
        <mesh position={[0, 4.2, 0]}>
          <boxGeometry args={[1.8, 8.4, 1.8]} />
          <meshStandardMaterial color={WALL} roughness={0.8} />
        </mesh>
        <mesh position={[0, 9.2, 0]} rotation={[0, Math.PI / 4, 0]}>
          <cylinderGeometry args={[0, 1.6, 2.2, 4, 1]} />
          <meshStandardMaterial color={ROOF} flatShading />
        </mesh>
        <mesh position={[0, 7.2, 0.91]}>
          <circleGeometry args={[0.6, 24]} />
          <meshStandardMaterial color={TRIM} emissive="#ffe0b0" emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[0, 7.2, 0.93]} rotation={[0, 0, -clockAngle]}>
          <planeGeometry args={[0.06, 0.9]} />
          <meshBasicMaterial color="#1a0a0c" />
        </mesh>
        <mesh position={[0, 7.2, 0.93]} rotation={[0, 0, -clockAngle / 12]}>
          <planeGeometry args={[0.08, 0.6]} />
          <meshBasicMaterial color="#1a0a0c" />
        </mesh>
      </group>
      {/* 塀と門 */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 4.2, 0.45, 5.6]}>
          <boxGeometry args={[6.4, 0.9, 0.3]} />
          <meshStandardMaterial color={WALL} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`p${s}`} position={[s * 0.95, 0.8, 5.6]}>
          <boxGeometry args={[0.4, 1.6, 0.4]} />
          <meshStandardMaterial color={TRIM} />
        </mesh>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- 神社（オリジナル造形）
export const Shrine: React.FC<{light?: number}> = ({light = 0}) => {
  const y0 = shrineTop();
  const vermilion = '#d8432a';
  return (
    <group position={[PLACES.shrine.x, y0 - 0.05, PLACES.shrine.z]} rotation={[0, -Math.PI / 2 + 0.35, 0]}>
      {/* 拝殿 */}
      <group position={[0, 0, -1.6]}>
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[3.4, 0.5, 2.8]} />
          <meshStandardMaterial color="#8a8070" />
        </mesh>
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[2.8, 1.3, 2.2]} />
          <meshStandardMaterial color="#6a4a32" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.25, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1]}>
          <boxGeometry args={[2.3, 2.3, 2.9]} />
          <meshStandardMaterial color="#2a2624" flatShading />
        </mesh>
        {/* 灯り（賽銭箱の上の吊り灯籠のイメージ） */}
        <mesh position={[0, 1.35, 1.25]}>
          <boxGeometry args={[0.28, 0.4, 0.28]} />
          <meshStandardMaterial color="#ffd9a0" emissive="#ffae4a" emissiveIntensity={0.2 + light * 4} />
        </mesh>
        {light > 0 ? <pointLight position={[0, 1.4, 1.8]} color="#ffb060" intensity={light * 30} distance={14} decay={2} /> : null}
      </group>
      {/* 鳥居 */}
      <group position={[0, 0, 2.4]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 1.1, 1.2, 0]}>
            <cylinderGeometry args={[0.11, 0.13, 2.4, 10]} />
            <meshStandardMaterial color={vermilion} />
          </mesh>
        ))}
        <mesh position={[0, 2.45, 0]}>
          <boxGeometry args={[3.2, 0.18, 0.26]} />
          <meshStandardMaterial color="#1a1414" />
        </mesh>
        <mesh position={[0, 2.25, 0]}>
          <boxGeometry args={[2.8, 0.16, 0.22]} />
          <meshStandardMaterial color={vermilion} />
        </mesh>
        <mesh position={[0, 1.95, 0]}>
          <boxGeometry args={[2.5, 0.12, 0.16]} />
          <meshStandardMaterial color={vermilion} />
        </mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- 光のにじみ（ブルームの代わり）
let _glowTex: THREE.Texture | null = null;
const glowTexture = () => {
  if (_glowTex) return _glowTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(cv);
  return _glowTex;
};
export const Glow: React.FC<{position: [number, number, number]; size: number; color?: string; intensity?: number}> = ({position, size, color = '#ff9a40', intensity = 1}) => (
  <sprite position={position} scale={[size, size, 1]}>
    <spriteMaterial map={glowTexture()} color={color} transparent opacity={Math.min(1, intensity)} depthWrite={false} blending={THREE.AdditiveBlending} />
  </sprite>
);

// ---------------------------------------------------------------- 人里
export const Village: React.FC<{p: number; lanternsOn?: number}> = ({p, lanternsOn = 0}) => {
  const a = atmosphere(p);
  const wall = new THREE.Color('#d9c9a8').multiply(a.groundTint);
  return (
    <group>
      {/* 大通り */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[PLACES.village.x, heightAt(PLACES.village.x, PLACES.village.z) + 0.02, PLACES.village.z]}>
        <planeGeometry args={[26, 2.2]} />
        <meshStandardMaterial color={new THREE.Color('#a8957a').multiply(a.groundTint)} roughness={1} />
      </mesh>
      {HOUSES.map((h, i) => {
        const y = heightAt(h.x, h.z);
        const on = h.lantern >= 0 && h.lantern < lanternsOn;
        return (
          <group key={i} position={[h.x, y, h.z]} rotation={[0, h.rot, 0]}>
            <mesh position={[0, h.h / 2, 0]}>
              <boxGeometry args={[h.w, h.h, h.d]} />
              <meshStandardMaterial color={wall} roughness={0.9} />
            </mesh>
            <mesh position={[0, h.h + 0.45, 0]} rotation={[0, Math.PI / 4, 0]} scale={[h.w / h.d, 1, 1]}>
              <cylinderGeometry args={[0, h.d * 0.95, 0.9, 4, 1]} />
              <meshStandardMaterial color="#3b3836" flatShading />
            </mesh>
            {/* 戸口 */}
            <mesh position={[0, 0.55, h.d / 2 + 0.01]}>
              <planeGeometry args={[0.7, 1.1]} />
              <meshStandardMaterial color={on ? '#3a2010' : '#1e1612'} emissive={on ? '#ff8030' : '#000'} emissiveIntensity={on ? 0.5 : 0} />
            </mesh>
            {h.lantern >= 0 ? (
              <group position={[0.62, 1.15, h.d / 2 + 0.25]}>
                <mesh>
                  <cylinderGeometry args={[0.13, 0.13, 0.34, 10]} />
                  <meshStandardMaterial color={on ? '#ffb070' : '#8a3a2a'} emissive={on ? '#ff6a20' : '#000'} emissiveIntensity={on ? 3 : 0} />
                </mesh>
                {on ? <Glow position={[0, 0, 0.05]} size={1.6} color="#ff8a30" intensity={0.9} /> : null}
              </group>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- 太陽
export const Sun: React.FC<{pos: [number, number, number]; size: number; p: number}> = ({pos, size, p}) => {
  const tex = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const ctx = cv.getContext('2d')!;
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(255,255,255,1)');
    g.addColorStop(0.34, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(cv);
  }, []);
  const q = Math.min(1, Math.max(0, p));
  const color = new THREE.Color('#fffbe8').lerp(new THREE.Color('#a01a14'), q);
  return (
    <sprite position={pos} scale={[size, size, 1]}>
      <spriteMaterial map={tex} color={color} transparent opacity={1 - q * 0.55} depthWrite={false} fog={false} />
    </sprite>
  );
};

// ---------------------------------------------------------------- 霧（半透明スプライトの群れ）
let _fogTex: THREE.Texture | null = null;
const fogTexture = () => {
  if (_fogTex) return _fogTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const ctx = cv.getContext('2d')!;
  for (let i = 0; i < 40; i++) {
    const r = 30 + rand(i + 0.5) * 60;
    const x = 128 + (rand(i + 1.5) - 0.5) * (200 - r * 1.4);
    const y = 128 + (rand(i + 2.5) - 0.5) * (200 - r * 1.4);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  _fogTex = new THREE.CanvasTexture(cv);
  return _fogTex;
};

export type FogPuff = {x: number; y: number; z: number; s: number; seed: number};

// coverage(x,z) が 0..1 を返し、その値で各パフの不透明度を決める
export const FogPuffs: React.FC<{
  puffs: FogPuff[];
  coverage: (x: number, z: number, seed: number) => number;
  color?: string;
  opacity?: number;
  t?: number; // 秒（ゆっくり流す）
  drift?: [number, number];
}> = ({puffs, coverage, color = '#c41e1e', opacity = 0.55, t = 0, drift = [0.4, 0.1]}) => {
  const tex = fogTexture();
  return (
    <>
      {puffs.map((pf, i) => {
        const x = pf.x + drift[0] * t * (0.6 + rand(pf.seed) * 0.8);
        const z = pf.z + drift[1] * t;
        const cov = coverage(x, z, pf.seed);
        if (cov <= 0.01) return null;
        return (
          <sprite key={i} position={[x, pf.y + Math.sin(t * 0.5 + pf.seed) * 0.2, z]} scale={[pf.s * (0.6 + 0.4 * cov), pf.s * 0.62 * (0.6 + 0.4 * cov), 1]}>
            <spriteMaterial map={tex} color={color} transparent opacity={opacity * cov} depthWrite={false} rotation={rand(pf.seed + 3) * Math.PI * 2} />
          </sprite>
        );
      })}
    </>
  );
};

// 地図全体に低く敷き詰めた霧パフ
export const makeMapPuffs = (n = 220, spread = 110, yMin = 0.5, yMax = 7, sMin = 10, sMax = 22, seed = 0): FogPuff[] =>
  Array.from({length: n}).map((_, i) => {
    const x = (rand(i * 7 + seed) - 0.5) * spread;
    const z = (rand(i * 7 + 1 + seed) - 0.5) * spread;
    const ground = Math.max(0, heightAt(x, z));
    return {x, z, y: ground + yMin + rand(i * 7 + 2 + seed) * (yMax - yMin), s: sMin + rand(i * 7 + 3 + seed) * (sMax - sMin), seed: i + seed};
  });

// ---------------------------------------------------------------- モブ（後でキャラに置き換える枠）
export type MobPose = 'stand' | 'lookUp' | 'walk' | 'float';
export const MobFigure: React.FC<{
  slot: string; // M01 など。docs/storyboard.md のモブ配置枠に対応
  position: [number, number, number];
  rotationY?: number;
  pose?: MobPose;
  scale?: number;
  t?: number;
  wings?: boolean;
  color?: string;
}> = ({position, rotationY = 0, pose = 'stand', scale = 1, t = 0, wings = false, color = '#2b2427'}) => {
  const walk = pose === 'walk' ? Math.sin(t * 7) : 0;
  const bob = pose === 'walk' ? Math.abs(Math.sin(t * 7)) * 0.04 : pose === 'float' ? Math.sin(t * 2.2) * 0.12 : 0;
  const headTilt = pose === 'lookUp' ? -0.55 : 0;
  const mat = <meshStandardMaterial color={color} roughness={0.85} />;
  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, rotationY, 0]} scale={scale}>
      {/* 胴（着物のような裾広がり） */}
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.17, 0.3, 0.95, 10]} />
        {mat}
      </mesh>
      {/* 脚 */}
      {pose === 'walk'
        ? [-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.08, 0.16, walk * 0.08 * s]} rotation={[walk * 0.4 * s, 0, 0]}>
              <cylinderGeometry args={[0.055, 0.05, 0.34, 6]} />
              {mat}
            </mesh>
          ))
        : null}
      {/* 頭 */}
      <group position={[0, 1.2, 0]} rotation={[headTilt, 0, 0]}>
        <mesh>
          <sphereGeometry args={[0.16, 14, 12]} />
          {mat}
        </mesh>
      </group>
      {/* 腕 */}
      <mesh position={[-0.22, 0.82, 0]} rotation={[pose === 'walk' ? -walk * 0.5 : 0, 0, 0.18]}>
        <cylinderGeometry args={[0.05, 0.045, 0.5, 6]} />
        {mat}
      </mesh>
      {pose === 'lookUp' ? (
        // 額に手をかざす
        <mesh position={[0.15, 1.12, 0.12]} rotation={[-1.2, 0, -0.9]}>
          <cylinderGeometry args={[0.05, 0.045, 0.5, 6]} />
          {mat}
        </mesh>
      ) : (
        <mesh position={[0.22, 0.82, 0]} rotation={[pose === 'walk' ? walk * 0.5 : 0, 0, -0.18]}>
          <cylinderGeometry args={[0.05, 0.045, 0.5, 6]} />
          {mat}
        </mesh>
      )}
      {wings
        ? [-1, 1].map((s) => (
            <mesh key={`w${s}`} position={[s * 0.25, 0.95, -0.12]} rotation={[0, s * (0.5 + Math.sin(t * 14) * 0.25), s * 0.3]}>
              <planeGeometry args={[0.5, 0.32]} />
              <meshStandardMaterial color="#d8eaff" transparent opacity={0.55} side={THREE.DoubleSide} emissive="#9ad0ff" emissiveIntensity={0.5} />
            </mesh>
          ))
        : null}
    </group>
  );
};
