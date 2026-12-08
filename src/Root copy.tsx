import React from 'react';
import { Composition } from 'remotion';
import { TutorialVideo } from './TutorialVideo';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ReactTutorial"
      component={TutorialVideo}
      durationInFrames={270} // 30fps * 9秒 = 270帧
      fps={30}
      width={1920}
      height={1080}
    />
  );
};