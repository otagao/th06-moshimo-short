import {loadFont as loadDela} from '@remotion/google-fonts/DelaGothicOne';
import {loadFont as loadNoto} from '@remotion/google-fonts/NotoSansJP';
import {loadFont as loadMono} from '@remotion/google-fonts/ShareTechMono';

const dela = loadDela('normal', {weights: ['400']});
const noto = loadNoto('normal', {weights: ['500', '700', '900']});
const mono = loadMono('normal', {weights: ['400']});

// フォント読み込み失敗時もローカルの Noto CJK で豆腐にならないようにフォールバックを並べる
export const FONT = {
  display: `${dela.fontFamily}, "Noto Sans CJK JP", sans-serif`,
  body: `${noto.fontFamily}, "Noto Sans CJK JP", sans-serif`,
  mono: `${mono.fontFamily}, "Noto Sans Mono CJK JP", monospace`,
};

export const COLOR = {
  white: '#ffffff',
  emph: '#ffe14d', // [ ] 強調（黄）
  warn: '#ff3b3b', // { } 警告（紅）
  cold: '#7fd4ff',
  hudLine: 'rgba(255,255,255,0.85)',
  hudPanel: 'rgba(10,6,8,0.55)',
};

// YouTube Shorts のセーフゾーン（1080×1920）
export const SAFE = {top: 290, bottom: 670, left: 50, right: 190};
export const SAFE_RECT = {x: SAFE.left, y: SAFE.top, w: 1080 - SAFE.left - SAFE.right, h: 1920 - SAFE.top - SAFE.bottom};
