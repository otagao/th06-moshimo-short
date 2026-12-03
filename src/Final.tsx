import React from 'react';
import {AbsoluteFill, CalculateMetadataFunction, OffthreadVideo, Series, staticFile} from 'remotion';
import {getVideoMetadata} from '@remotion/media-utils';
import {AIPart, AI_FRAMES} from './AIPart';

// AI検証パート ＋ public/handmade/ad.mp4（人力パート）を連結した完成版
// ad.mp4 は 1080×1920 を想定。つなぎ目の画面枠は src/data/handoff.json を参照。
const AD = 'handmade/ad.mp4';

type Props = {adFrames: number};

export const calculateFinalMetadata: CalculateMetadataFunction<Props> = async () => {
  const res = await fetch(staticFile(AD), {method: 'HEAD'}).catch(() => null);
  // ad.mp4 がなくても一覧取得を止めないよう、エラーにせず案内画面（1秒）だけを付ける
  if (!res || !res.ok) return {durationInFrames: AI_FRAMES + 30, props: {adFrames: 0}};
  const meta = await getVideoMetadata(staticFile(AD));
  const adFrames = Math.ceil(meta.durationInSeconds * 30);
  return {durationInFrames: AI_FRAMES + adFrames, props: {adFrames}};
};

export const Final: React.FC<Props> = ({adFrames}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <Series>
      <Series.Sequence durationInFrames={AI_FRAMES} name="AIPart">
        <AIPart />
      </Series.Sequence>
      <Series.Sequence durationInFrames={Math.max(1, adFrames)} name="Handmade">
        {adFrames > 0 ? (
          <OffthreadVideo src={staticFile(AD)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        ) : (
          <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', color: 'white', fontSize: 48}}>public/handmade/ad.mp4 がありません</AbsoluteFill>
        )}
      </Series.Sequence>
    </Series>
  </AbsoluteFill>
);
