import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';

// フォントはネットワークに頼らない（Google Fonts の取得はレンダリング中にときどき失敗するため）
// - 見出し数字・タイムカード: Dela Gothic One（public/fonts, SIL OFL）
// - HUD の英数字: Share Tech Mono（public/fonts, SIL OFL）
// - テロップ本文: Noto Sans CJK JP（apt の fonts-noto-cjk / -extra。Black=900 を使う）
const loadLocal = (family: string, file: string) => {
  if (typeof document === 'undefined') return;
  const handle = delayRender(`font: ${family}`);
  const face = new FontFace(family, `url(${staticFile(file)})`);
  face
    .load()
    .then((f) => {
      document.fonts.add(f);
      continueRender(handle);
    })
    .catch((err) => cancelRender(err));
};
loadLocal('Dela Gothic One Local', 'fonts/DelaGothicOne-Regular.ttf');
loadLocal('Share Tech Mono Local', 'fonts/ShareTechMono-Regular.ttf');

export const FONT = {
  display: '"Dela Gothic One Local", "Noto Sans CJK JP", sans-serif',
  body: '"Noto Sans CJK JP", "Noto Sans JP", sans-serif',
  mono: '"Share Tech Mono Local", "Noto Sans Mono CJK JP", monospace',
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
