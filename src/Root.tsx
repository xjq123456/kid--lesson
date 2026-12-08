import {Composition, Folder} from "remotion";
import {MyComposition} from "./Composition";
import {MakeTenLesson, makeTenSchema} from "./make-ten/MakeTenLesson";
import {PhonicsLesson} from "./phonics-at/PhonicsLesson";
import {FRAMES_PER_WORD, WORDS_DATA} from "./phonics-at/data";
import {
  BreakTenMicroLesson,
  MakeTenMicroLesson,
  breakTenLessonData,
  makeTenLessonData,
} from "./micro-lesson/MicroLesson";
import {BreakTenLesson, breakTenSchema} from "./break-ten/BreakTenLesson";
import {lessonDurationFrames} from "./micro-lesson/types";
import {ExplainCompositions} from "./explain/ExplainCompositions";
import {HanziCompositions} from "./hanzi/HanziCompositions";
import {QueueCompositions} from "./queue-problems/QueueCompositions";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Folder name="Grade-1">
        <Composition
          id="MakeTen"
          component={MakeTenLesson}
          durationInFrames={360}
          fps={30}
          width={1920}
          height={1080}
          schema={makeTenSchema}
          defaultProps={{
            numA: 8,
            numB: 5,
          }}
        />
        {/* 幼儿英文自然拼读：-at 词族（cat / hat / mat），每词 5 秒 */}
        <Composition
          id="PhonicsAt"
          component={PhonicsLesson}
          durationInFrames={WORDS_DATA.length * FRAMES_PER_WORD}
          fps={30}
          width={1920}
          height={1080}
        />
      </Folder>
      {/* 五段式微课（JSON 教案驱动）：时长由 lessons/*.json 各环节 durationSec 自动求和 */}
      <Folder name="Micro-Lessons">
        <Composition
          id="MakeTenMicroLesson"
          component={MakeTenMicroLesson}
          durationInFrames={lessonDurationFrames(makeTenLessonData)}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="BreakTen"
          component={BreakTenLesson}
          durationInFrames={360}
          fps={30}
          width={1920}
          height={1080}
          schema={breakTenSchema}
          defaultProps={{
            minuend: 13,
            subtrahend: 5,
          }}
        />
        <Composition
          id="BreakTenMicroLesson"
          component={BreakTenMicroLesson}
          durationInFrames={lessonDurationFrames(breakTenLessonData)}
          fps={30}
          width={1920}
          height={1080}
        />
      </Folder>
      {/* 《万物怎么运转》认知科普系列：七集独立成片，不合并。时长由旁白真实音频时长推导 */}
      <Folder name="Explain">
        <ExplainCompositions />
      </Folder>
      {/* 识字视频：12 个字各一条，浅色田字格布局，复用 explain 的时间轴引擎 */}
      <Folder name="Hanzi">
        <HanziCompositions />
      </Folder>
      {/* 一年级排队问题：五集独立成片（求之间/读书/推迟/前后/左右数） */}
      <Folder name="Queue-Problems">
        <QueueCompositions />
      </Folder>
    </>
  );
};
