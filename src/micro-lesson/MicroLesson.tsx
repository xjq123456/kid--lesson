import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import {BreakTenLesson} from "../break-ten/BreakTenLesson";
import {MakeTenLesson} from "../make-ten/MakeTenLesson";
import {IntroGoal} from "./segments/IntroGoal";
import {LifeAndReward} from "./segments/LifeAndReward";
import {QuizTimer} from "./segments/QuizTimer";
import {SubtitleBar} from "./SubtitleBar";
import breakTenJson from "./lessons/break-ten.json";
import lessonJson from "./lessons/make-ten.json";
import {LESSON_FONT, type LessonData, type LessonSegment, type LessonTheme} from "./types";

/**
 * 五段式微课框架：
 * 数据（lessons/*.json）→ MicroLesson 按 durationSec 用 Sequence 串联五段，
 * 每段绑定旁白配音（audioFile）与底部字幕（captions）。
 */
export const MicroLesson: React.FC<{readonly lesson: LessonData}> = ({lesson}) => {
  const {fps} = useVideoConfig();
  let cursor = 0;

  return (
    <AbsoluteFill
      style={{
        fontFamily: LESSON_FONT,
        background: `linear-gradient(180deg, ${lesson.theme.bgTop} 0%, ${lesson.theme.bgBottom} 100%)`,
      }}
    >
      {lesson.segments.map((segment) => {
        const from = cursor;
        const duration = Math.round(segment.durationSec * fps);
        cursor += duration;

        return (
          <Sequence key={segment.id} from={from} durationInFrames={duration}>
            {/* 逐句定点播放；Sequence 时长封顶在本环节末尾，配音再长也不会压进下一环节 */}
            {segment.lines.map((line) => {
              if (!line.audioFile) {
                return null;
              }
              const start = Math.round(line.atSec * fps);
              return (
                <Sequence
                  key={line.id}
                  from={start}
                  durationInFrames={Math.max(1, duration - start)}
                >
                  <Audio src={staticFile(line.audioFile)} />
                </Sequence>
              );
            })}
            <SegmentView segment={segment} lessonId={lesson.id} theme={lesson.theme} />
            <SubtitleBar captions={segment.captions} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

/** 按 segment.kind 分发到各环节组件 */
const SegmentView: React.FC<{
  readonly segment: LessonSegment;
  readonly lessonId: string;
  readonly theme: LessonTheme;
}> = ({segment, lessonId, theme}) => {
  const {fps} = useVideoConfig();

  switch (segment.kind) {
    case "introGoal":
      return <IntroGoal segment={segment} theme={theme} />;

    case "coreConcept":
      return (
        <ConceptAnimation method={segment.method} a={segment.numA} b={segment.numB} />
      );

    case "examplesLoop": {
      // 例题均分本环节时长，逐题完整演示（每题 ≥12 秒）
      const perExample = Math.round((segment.durationSec * fps) / segment.examples.length);
      return (
        <>
          {segment.examples.map((example, index) => (
            <Sequence
              key={`${segment.method ?? "makeTen"}-${example.a}-${example.b}`}
              from={index * perExample}
              durationInFrames={perExample}
            >
              <ConceptAnimation method={segment.method} a={example.a} b={example.b} />
            </Sequence>
          ))}
        </>
      );
    }

    case "quizTimer":
      return <QuizTimer segment={segment} lessonId={lessonId} theme={theme} />;

    case "lifeAndReward":
      return <LifeAndReward segment={segment} theme={theme} />;
  }
};

/**
 * make-ten 教案绑定：JSON 是唯一数据源，改 lessons/make-ten.json 即改全片。
 * JSON 导入的字段类型是宽化的 string，此处断言为 LessonData。
 */
/** 四幕动画：凑十法用两个加数，破十法把 a 当被减数、b 当减数。 */
const ConceptAnimation: React.FC<{
  readonly method: "makeTen" | "breakTen" | undefined;
  readonly a: number;
  readonly b: number;
}> = ({method, a, b}) => {
  if (method === "breakTen") {
    return <BreakTenLesson minuend={a} subtrahend={b} />;
  }
  return <MakeTenLesson numA={a} numB={b} />;
};

export const makeTenLessonData = lessonJson as unknown as LessonData;

export const MakeTenMicroLesson: React.FC = () => {
  return <>
    <MicroLesson lesson={makeTenLessonData} />
  </>;
};

export const breakTenLessonData = breakTenJson as unknown as LessonData;

export const BreakTenMicroLesson: React.FC = () => {
  return <MicroLesson lesson={breakTenLessonData} />;
};
