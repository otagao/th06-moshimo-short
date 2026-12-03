import React from 'react';
import {Composition} from 'remotion';
import {TestFogCube} from './scenes/TestFogCube';
import {TestStress} from './scenes/TestStress';

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TestFogCube"
        component={TestFogCube}
        durationInFrames={90}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="TestStress"
        component={TestStress}
        durationInFrames={90}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
