import React from "react";
import {Composition} from "remotion";
import manifest from "./audio-manifest.json";
import {ExplainEpisode} from "./ExplainEpisode";
import {ClockDiagram} from "./diagrams/ClockDiagram";
import {RainDiagram} from "./diagrams/RainDiagram";
import {WindDiagram} from "./diagrams/WindDiagram";
import {DesertDiagram} from "./diagrams/DesertDiagram";
import {FlightDiagram} from "./diagrams/FlightDiagram";
import {RocketDiagram} from "./diagrams/RocketDiagram";
import {ExpertDiagram} from "./diagrams/ExpertDiagram";
import {EPISODES} from "./episodes";
import {buildTimeline, missingAudioCount, type AudioManifest, type Episode} from "./types";
import {CANVAS} from "./theme";

/**
 * 七集《万物怎么运转》的 Composition 注册。
 *
 * 每集一个独立 Composition，不做合集：
 * - 单集时长由 buildTimeline 从真实音频时长推导，改文案/加停顿后自动变长变短；
 * - 每集单独渲染、单独发布，改一集不用重渲七集。
 *
 * 时长来源说明：durationInFrames 必须精确等于时间轴总帧数，
 * 少一帧会截掉最后一句话的尾巴，多一帧会多出黑场。
 * 所以这里直接读 timeline.totalFrames，不写任何魔法数字。
 */
const MANIFEST = manifest as AudioManifest;

/** 每集对应的示意图组件。新增一集只需在这里加一行 */
const DIAGRAMS: Record<string, React.FC<import("./ExplainEpisode").DiagramProps>> = {
  clock: ClockDiagram,
  rain: RainDiagram,
  wind: WindDiagram,
  desert: DesertDiagram,
  flight: FlightDiagram,
  rocket: RocketDiagram,
  expert: ExpertDiagram,
};

const CompositionFor: React.FC<{readonly episode: Episode}> = ({episode}) => {
  const Diagram = DIAGRAMS[episode.id];
  const timeline = buildTimeline(episode, MANIFEST, CANVAS.fps);

  if (!Diagram) {
    throw new Error(`第 ${episode.no} 集《${episode.title}》缺少示意图组件，请在 DIAGRAMS 里注册`);
  }

  return <ExplainEpisode episode={episode} timeline={timeline} Diagram={Diagram} />;
};

export const ExplainCompositions: React.FC = () => {
  return (
    <>
      {EPISODES.map((episode) => {
        const timeline = buildTimeline(episode, MANIFEST, CANVAS.fps);
        const missing = missingAudioCount(timeline);

        // 缺音频时不阻断渲染（用静音 + 字幕仍能预览画面），但要在终端明确警告：
        // 否则很容易渲染出一整集无声片，而且渲染过程没有任何报错。
        if (missing > 0) {
          console.warn(
            `[explain] 第 ${episode.no} 集《${episode.title}》有 ${missing} 句缺音频，` +
              `画面按时长估算排布。生成音频后需重新计算时长：node scripts/gen-explain-audio.mjs`,
          );
        }

        return (
          <Composition
            key={episode.id}
            id={`Explain-${episode.no}-${episode.id}`}
            component={CompositionFor}
            durationInFrames={timeline.totalFrames}
            fps={CANVAS.fps}
            width={CANVAS.width}
            height={CANVAS.height}
            defaultProps={{episode}}
          />
        );
      })}
    </>
  );
};
