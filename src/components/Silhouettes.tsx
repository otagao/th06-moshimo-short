import React from 'react';

// 自作の記号的シルエット（公式絵のトレースではない）。viewBox 0 0 200 260
const glow = (c: string) => `drop-shadow(0 0 10px ${c}) drop-shadow(0 0 28px ${c})`;

export const MikoSilhouette: React.FC<{size: number; glowColor?: string}> = ({size, glowColor = 'rgba(255,120,80,0.85)'}) => (
  <svg width={size} height={size * 1.3} viewBox="0 0 200 260" style={{filter: glow(glowColor), overflow: 'visible'}}>
    <g fill="#0a0406">
      {/* 大きなリボン */}
      <path d="M100,50 C80,14 46,10 42,34 C38,60 72,64 100,54 Z" />
      <path d="M100,50 C120,14 154,10 158,34 C162,60 128,64 100,54 Z" />
      <circle cx="100" cy="52" r="8" />
      {/* 頭と髪 */}
      <circle cx="100" cy="74" r="21" />
      <path d="M80,70 Q72,100 80,118 L88,116 Q84,96 86,74 Z" />
      <path d="M120,70 Q128,100 120,118 L112,116 Q116,96 114,74 Z" />
      {/* 胴 */}
      <path d="M86,92 L114,92 L120,136 L80,136 Z" />
      {/* 袖（胴から離れた大きな袖） */}
      <path d="M82,98 L56,104 L34,158 Q54,170 72,158 L80,120 Z" />
      <path d="M118,98 L144,104 L166,158 Q146,170 128,158 L120,120 Z" />
      {/* スカート */}
      <path d="M80,134 L120,134 L142,204 Q100,216 58,204 Z" />
      {/* 脚 */}
      <rect x="88" y="204" width="8" height="40" rx="3" />
      <rect x="104" y="204" width="8" height="40" rx="3" />
      {/* 祓串（棒と紙垂） */}
      <rect x="160" y="70" width="5" height="96" rx="2" transform="rotate(18 162 118)" />
      <path d="M176,64 l10,10 l-8,4 l10,10 l-8,4 l10,10 l-6,2 l-12,-12 l8,-4 l-10,-10 l8,-4 Z" transform="rotate(18 162 118)" />
    </g>
  </svg>
);

export const WitchSilhouette: React.FC<{size: number; glowColor?: string}> = ({size, glowColor = 'rgba(255,200,120,0.8)'}) => (
  <svg width={size * 1.2} height={size * 1.3} viewBox="-20 0 220 260" style={{filter: glow(glowColor), overflow: 'visible'}}>
    <g fill="#0a0406">
      {/* 箒 */}
      <path d="M18,206 L186,140 L189,147 L22,214 Z" />
      <path d="M24,202 L-16,194 L-22,226 L-2,222 L28,214 Z" />
      {/* とんがり帽子 */}
      <ellipse cx="114" cy="92" rx="44" ry="9" transform="rotate(-12 114 92)" />
      <path d="M94,92 L134,84 L150,26 Q122,44 94,92 Z" />
      {/* 頭と髪 */}
      <circle cx="114" cy="106" r="17" />
      <path d="M100,104 Q78,118 72,146 L90,132 Q96,120 104,112 Z" />
      {/* 体（箒にまたがる） */}
      <path d="M98,122 L128,120 L140,172 L84,182 Z" />
      {/* 脚 */}
      <path d="M104,178 L96,222 L106,224 L116,176 Z" />
      {/* 腕 */}
      <path d="M124,128 L146,156 L152,152 L132,124 Z" />
    </g>
  </svg>
);
