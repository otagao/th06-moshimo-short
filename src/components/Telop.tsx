import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT, SAFE_RECT} from '../theme';
import {RichText} from './RichText';

type Props = {
  lines: string[];
  startFrame?: number;
  stagger?: number; // 行ごとの遅れ（フレーム）
  y?: number; // 1行目の上端（px）
  size?: number;
  variant?: 'title' | 'caption';
  endFrame?: number; // ここからフェードアウト（省略で出しっぱなし）
};

// 白い極太ゴシック＋黒フチ。1行ずつポンと出る、よくある解説動画のテロップ
// 表示幅（全角=1、半角=0.55）から、セーフゾーン幅に収まるフォントサイズを求める
const visualLen = (line: string) => [...line.replace(/[\[\]{}]/g, '')].reduce((n, ch) => n + (ch.charCodeAt(0) < 0x2000 ? 0.55 : 1), 0);
export const fitSize = (lines: string[], base: number, width = SAFE_RECT.w) => Math.min(base, Math.floor(width / (Math.max(...lines.map(visualLen)) * 1.04 + 0.3)));

export const Telop: React.FC<Props> = ({lines, startFrame = 4, stagger = 7, y = 390, size, variant = 'caption', endFrame}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const fontSize = fitSize(lines, size ?? (variant === 'title' ? 104 : 80));
  const out = endFrame !== undefined ? interpolate(frame, [endFrame, endFrame + 6], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
  return (
    <div style={{position: 'absolute', left: SAFE_RECT.x, width: SAFE_RECT.w, top: y, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: fontSize * 0.12, opacity: out}}>
      {lines.map((line, i) => {
        const f = frame - startFrame - i * stagger;
        const s = spring({frame: f, fps, config: {damping: 11, stiffness: 220, mass: 0.6}});
        const visible = f >= 0;
        return (
          <div
            key={i}
            style={{
              fontFamily: FONT.body, // Dela Gothic は漢字がフチでつぶれるので数字・タイムカード専用
              fontWeight: 900,
              fontSize,
              lineHeight: 1.15,
              color: 'white',
              whiteSpace: 'nowrap',
              letterSpacing: variant === 'title' ? '0.02em' : '0.01em',
              WebkitTextStroke: `${Math.round(fontSize * 0.15)}px #0b0507`,
              paintOrder: 'stroke fill',
              textShadow: `0 ${fontSize * 0.06}px ${fontSize * 0.18}px rgba(0,0,0,0.65)`,
              transform: `scale(${visible ? 0.6 + 0.4 * s : 0}) translateY(${(1 - s) * 20}px)`,
              opacity: visible ? Math.min(1, f / 2) : 0,
            }}
          >
            <RichText text={line} />
          </div>
        );
      })}
    </div>
  );
};
