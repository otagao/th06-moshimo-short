import React from 'react';
import {AbsoluteFill, Audio, Series, staticFile} from 'remotion';
import {AI_SCENES} from './scenes/registry';
import {sceneFrames} from './data/script';
import {Placeholder} from './scenes/Placeholder';

export const AI_FRAMES = AI_SCENES.reduce((n, s) => n + sceneFrames(s.id), 0);
export const PLACEHOLDER_FRAMES = sceneFrames('P01_handmade_placeholder');

const Scenes: React.FC = () => (
  <Series>
    {AI_SCENES.map((s) => (
      <Series.Sequence key={s.id} durationInFrames={sceneFrames(s.id)} name={s.id}>
        <s.component />
      </Series.Sequence>
    ))}
  </Series>
);

// AI検証パート単体（音声つき）
export const AIPart: React.FC<{withAudio?: boolean}> = ({withAudio = true}) => (
  <AbsoluteFill>
    <Scenes />
    {withAudio ? <Audio src={staticFile('audio/mix.wav')} /> : null}
  </AbsoluteFill>
);

// 人力パートのプレースホルダーつき全体仮組み
export const FullPreview: React.FC = () => (
  <AbsoluteFill>
    <Series>
      <Series.Sequence durationInFrames={AI_FRAMES} name="AIPart">
        <AIPart />
      </Series.Sequence>
      <Series.Sequence durationInFrames={PLACEHOLDER_FRAMES} name="Handmade(placeholder)">
        <Placeholder />
      </Series.Sequence>
    </Series>
  </AbsoluteFill>
);
