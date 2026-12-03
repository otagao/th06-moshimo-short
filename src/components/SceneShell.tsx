import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FilmOverlay, SafeZoneDebug, SimTag} from './Overlay';

// どのシーンにも共通の仕上げ（SIMULATIONタグ・ビネット・グレイン・デバッグ用セーフゾーン）
export const SceneShell: React.FC<{children: React.ReactNode; vignette?: number; grain?: number; simTag?: boolean; showSafeZone?: boolean}> = ({children, vignette, grain, simTag = true, showSafeZone}) => (
  <AbsoluteFill style={{background: '#000'}}>
    {children}
    {simTag ? <SimTag /> : null}
    <FilmOverlay vignette={vignette} grain={grain} />
    {showSafeZone ? <SafeZoneDebug /> : null}
  </AbsoluteFill>
);
