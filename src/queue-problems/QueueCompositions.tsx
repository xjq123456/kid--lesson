/**
 * 排队问题系列的 Composition 注册。
 *
 * 五集各一个独立 Composition，不做合集：
 * 单独渲染、单独发布，改一集不用重渲五集。
 * 每集 360 帧 = 12 秒，30fps，1920×1080，和《凑十法》同规格。
 */
import React from "react";
import {Composition} from "remotion";
import {CANVAS} from "./theme";
import {QueueBetween} from "./EpisodeBetween";
import {QueueRead} from "./EpisodeRead";
import {QueueDelay} from "./EpisodeDelay";
import {QueueFront} from "./EpisodeFront";
import {QueueCount} from "./EpisodeCount";

const DURATION = 360; // 12 秒

export const QueueCompositions: React.FC = () => {
  return (
    <>
      <Composition
        id="Queue-Between"
        component={QueueBetween}
        durationInFrames={DURATION}
        fps={CANVAS.fps}
        width={CANVAS.width}
        height={CANVAS.height}
      />
      <Composition
        id="Queue-Read"
        component={QueueRead}
        durationInFrames={DURATION}
        fps={CANVAS.fps}
        width={CANVAS.width}
        height={CANVAS.height}
      />
      <Composition
        id="Queue-Delay"
        component={QueueDelay}
        durationInFrames={DURATION}
        fps={CANVAS.fps}
        width={CANVAS.width}
        height={CANVAS.height}
      />
      <Composition
        id="Queue-Front"
        component={QueueFront}
        durationInFrames={DURATION}
        fps={CANVAS.fps}
        width={CANVAS.width}
        height={CANVAS.height}
      />
      <Composition
        id="Queue-Count"
        component={QueueCount}
        durationInFrames={DURATION}
        fps={CANVAS.fps}
        width={CANVAS.width}
        height={CANVAS.height}
      />
    </>
  );
};
