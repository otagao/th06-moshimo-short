import * as THREE from 'three';

// ---------------------------------------------------------------------------
// 幻想郷ジオラマの地理（すべて独自の創作。原作の位置関係は再現しない）
// x: 右(東)、z: 手前(南)、y: 上。地図は約 120×120 ユニット。
// ---------------------------------------------------------------------------
export const PLACES = {
  mountain: {x: -4, z: -40, label: '妖怪の山'},
  shrine: {x: 17, z: -16, label: '博麗神社'},
  lake: {x: -6, z: 0, r: 9, label: '霧の湖'},
  mansion: {x: -19, z: -8, label: '紅魔館'},
  forest: {x: -21, z: 13, r: 10, label: '魔法の森'},
  village: {x: 13, z: 13, r: 9, label: '人里'},
} as const;

// 決定的な乱数（シード付き）
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const hash2 = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (t: number) => t * t * (3 - 2 * t);
const valueNoise = (x: number, z: number) => {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  const u = smooth(xf), v = smooth(zf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const fbm = (x: number, z: number) => {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < 4; i++) {
    s += amp * valueNoise(x * f, z * f);
    f *= 2.03;
    amp *= 0.5;
  }
  return s;
};

const gauss = (x: number, z: number, cx: number, cz: number, r: number) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// 平らにならす場所（建物の土台）
const FLATS = [
  {x: PLACES.mansion.x, z: PLACES.mansion.z, r: 7.5, h: 0.9},
  {x: PLACES.village.x, z: PLACES.village.z, r: 12, h: 0.7},
];

const rawHeight = (x: number, z: number): number => {
  let h = (fbm(x * 0.045 + 10, z * 0.045 + 3) - 0.45) * 4.5;
  // 妖怪の山（大きな山）
  const mg = gauss(x, z, PLACES.mountain.x, PLACES.mountain.z, 17);
  const ridge = 1 - Math.abs(fbm(x * 0.09 + 40, z * 0.09) * 2 - 1);
  h += mg * (22 + ridge * 9) + gauss(x, z, PLACES.mountain.x + 11, PLACES.mountain.z + 5, 8) * 8 + gauss(x, z, PLACES.mountain.x - 12, PLACES.mountain.z + 2, 9) * 10;
  // 周囲を囲む山並み
  const dist = Math.hypot(x, z * 0.95);
  h += smoothstep(42, 62, dist) * (10 + fbm(x * 0.1, z * 0.1) * 10);
  // 神社の山
  h += gauss(x, z, PLACES.shrine.x, PLACES.shrine.z, 7) * 11 + gauss(x, z, PLACES.shrine.x + 6, PLACES.shrine.z - 4, 9) * 4;
  // 湖のくぼみ
  const ld = Math.hypot(x - PLACES.lake.x, z - PLACES.lake.z);
  const inLake = 1 - smoothstep(PLACES.lake.r - 2, PLACES.lake.r + 3, ld);
  h = h * (1 - inLake) + -1.6 * inLake;
  for (const f of FLATS) {
    const d = Math.hypot(x - f.x, z - f.z);
    const k = 1 - smoothstep(f.r * 0.6, f.r, d);
    h = h * (1 - k) + f.h * k;
  }
  return h;
};

let _shrineH: number | null = null;
export const heightAt = (x: number, z: number): number => {
  const h = rawHeight(x, z);
  // 神社の境内は平らにならす
  const sd = Math.hypot(x - PLACES.shrine.x, z - PLACES.shrine.z);
  if (sd >= 3.8) return h;
  if (_shrineH === null) _shrineH = rawHeight(PLACES.shrine.x, PLACES.shrine.z);
  const k = smoothstep(2.4, 3.8, sd);
  return h * k + _shrineH * (1 - k);
};

export const shrineTop = () => heightAt(PLACES.shrine.x, PLACES.shrine.z);


// 田んぼ（人里のまわり）
export const PADDIES: {x: number; z: number; w: number; d: number}[] = (() => {
  const out: {x: number; z: number; w: number; d: number}[] = [];
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 5; j++) {
      const x = 1 + i * 3.6;
      const z = 30 + j * 3.0;
      if (Math.hypot(x - PLACES.village.x, z - PLACES.village.z) < 11) continue;
      out.push({x, z, w: 3.3, d: 2.7});
    }
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) out.push({x: 26 + i * 3.6, z: 9 + j * 3.0, w: 3.3, d: 2.7});
  return out;
})();

export const isPaddy = (x: number, z: number) => PADDIES.some((p) => Math.abs(x - p.x) < p.w / 2 + 0.6 && Math.abs(z - p.z) < p.d / 2 + 0.6);

// 人里の家（大通りは z = village.z の東西）
export type House = {x: number; z: number; w: number; d: number; h: number; rot: number; lantern: number};
export const HOUSES: House[] = (() => {
  const out: House[] = [];
  let k = 0;
  for (let i = -4; i <= 4; i++) {
    for (const side of [-1, 1]) {
      const x = PLACES.village.x + i * 2.6 + (rand(k) - 0.5) * 0.4;
      const z = PLACES.village.z + side * (2.4 + rand(k + 50) * 0.3);
      out.push({x, z, w: 2.1, d: 1.9 + rand(k + 9) * 0.4, h: 1.5 + rand(k + 3) * 0.4, rot: side > 0 ? Math.PI : 0, lantern: k});
      k++;
    }
  }
  // 裏通りの家
  for (let i = 0; i < 14; i++) {
    const a = rand(i + 200) * Math.PI * 2;
    const r = 5.5 + rand(i + 300) * 4;
    const x = PLACES.village.x + Math.cos(a) * r;
    const z = PLACES.village.z + Math.sin(a) * r;
    if (Math.abs(z - PLACES.village.z) < 3.6) continue;
    out.push({x, z, w: 2, d: 1.8, h: 1.4, rot: Math.round(rand(i) * 4) * (Math.PI / 2), lantern: -1});
  }
  return out;
})();

// 木の配置
export type Tree = {x: number; z: number; s: number; dark: boolean};
export const TREES: Tree[] = (() => {
  const out: Tree[] = [];
  for (let i = 0; out.length < 1700 && i < 9000; i++) {
    const x = (rand(i * 3 + 1) - 0.5) * 118;
    const z = (rand(i * 3 + 2) - 0.5) * 118;
    const inForest = Math.hypot(x - PLACES.forest.x, z - PLACES.forest.z) < PLACES.forest.r;
    const keep = inForest ? 0.95 : fbm(x * 0.08 + 5, z * 0.08) > 0.52 ? 0.6 : 0.06;
    if (rand(i * 3 + 3) > keep) continue;
    if (Math.hypot(x - PLACES.lake.x, z - PLACES.lake.z) < PLACES.lake.r + 1.5) continue;
    if (Math.hypot(x - PLACES.village.x, z - PLACES.village.z) < 11.5) continue;
    if (Math.hypot(x - PLACES.mansion.x, z - PLACES.mansion.z) < 9) continue;
    if (Math.hypot(x - PLACES.shrine.x, z - PLACES.shrine.z) < 3.2) continue;
    if (isPaddy(x, z)) continue;
    const h = heightAt(x, z);
    if (h > 20) continue;
    out.push({x, z, s: (inForest ? 1.2 : 0.8) + rand(i + 7) * 0.7, dark: inForest});
  }
  return out;
})();

// ---------------------------------------------------------------------------
// 霧の進み具合 p（0=快晴の夏、1=真紅）による色・光
// ---------------------------------------------------------------------------
const c = (hex: string) => new THREE.Color(hex);
const mix = (a: string, b: string, t: number) => c(a).lerp(c(b), Math.min(1, Math.max(0, t)));

export const atmosphere = (p: number) => {
  const q = Math.min(1, Math.max(0, p));
  return {
    sky: q < 0.5 ? mix('#8cc8f0', '#b06a5e', q * 2) : mix('#b06a5e', '#4a1416', (q - 0.5) * 2),
    fogColor: q < 0.4 ? mix('#cfe3ee', '#a8544a', q / 0.4) : mix('#a8544a', '#4e1517', (q - 0.4) / 0.6),
    fogDensity: 0.004 + q * q * 0.018,
    sunIntensity: 2.6 * (1 - q * 0.85),
    sunColor: mix('#fff4dc', '#ff5a40', q),
    hemiSky: mix('#cfe8ff', '#ff6a50', q),
    hemiGround: mix('#4a6a30', '#3a0a0a', q),
    hemiIntensity: 1.1 - q * 0.45,
    groundTint: mix('#ffffff', '#9a6a62', q),
    waterColor: mix('#3c7fae', '#4a0e14', q),
  };
};

// ---------------------------------------------------------------------------
// 画面上の位置を求める（DOM のラベルを 3D の場所に合わせるため）
// ---------------------------------------------------------------------------
export type Cam = {pos: [number, number, number]; target: [number, number, number]; fov: number};
const _cam = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.1, 2000);
export const projectToScreen = (cam: Cam, p: [number, number, number], w = 1080, h = 1920) => {
  _cam.fov = cam.fov;
  _cam.aspect = w / h;
  _cam.position.set(...cam.pos);
  _cam.lookAt(...cam.target);
  _cam.updateProjectionMatrix();
  _cam.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(_cam);
  return {x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1};
};

export const lerp3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
