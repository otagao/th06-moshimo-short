import React from 'react';
import {Composition} from 'remotion';
import {TestFogCube} from './scenes/TestFogCube';
import {TestStress} from './scenes/TestStress';
import {AI_SCENES} from './scenes/registry';
import {Placeholder} from './scenes/Placeholder';
import {AIPart, AI_FRAMES, FullPreview, PLACEHOLDER_FRAMES} from './AIPart';
import {sceneFrames} from './data/script';
import {calculateFinalMetadata, Final} from './Final';

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

const toId = (id: string) => id.replace(/_/g, '-');

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="AIPart" component={AIPart} durationInFrames={AI_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="FullPreview" component={FullPreview} durationInFrames={AI_FRAMES + PLACEHOLDER_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="Final" component={Final} durationInFrames={AI_FRAMES + 30} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{adFrames: 0}} calculateMetadata={calculateFinalMetadata} />
      {/* シーン単体（プレビュー・個別レンダリング用） */}
      {AI_SCENES.map((s) => (
        <Composition key={s.id} id={toId(s.id)} component={s.component} durationInFrames={sceneFrames(s.id)} fps={FPS} width={WIDTH} height={HEIGHT} />
      ))}
      <Composition id="P01-placeholder" component={Placeholder} durationInFrames={PLACEHOLDER_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="TestFogCube" component={TestFogCube} durationInFrames={90} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="TestStress" component={TestStress} durationInFrames={90} fps={FPS} width={WIDTH} height={HEIGHT} />
    </>
  );
};
