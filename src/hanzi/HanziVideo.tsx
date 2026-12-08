import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {buildTimeline, type AudioManifest, type Timeline} from "../explain/types";
import {
  HANZI_FONT,
  HC,
  SEGMENT_IDS,
  scriptToEpisode,
  type HanziScript,
} from "./types";
import {HanziWriter, TianZiGe, StrokeChip, strokeTiming} from "./HanziWriter";

/**
 * 识字视频播放器
 *
 * ## 和《万物怎么运转》的关系
 *
 * 复用：时间轴引擎（buildTimeline）、音频 manifest、字幕规范、章节时钟概念。
 * 不复用：播放器组件本身。
 *
 * 为什么不复用播放器：那一套是深色工程图布局（左侧示意图 + 右侧数据卡），
 * 识字视频是浅色田字格布局（中央大字 + 左侧笔顺表 + 右侧组词）。
 * 强行共用一套布局会让两边都变形，而且条件判断会堆到难以维护。
 *
 * 但**时间轴必须共用**——这是两个系列唯一真正共通的东西，
 * 也是上一轮花了最大代价才解决的部分。
 */

const CH = {
  /** 中央田字格 */
  gridSize: 620,
  gridTop: 168,
  gridLeft: 650,
} as const;

/** 五个章节的固定文案与图标。文案不参与 TTS，只做画面标签 */
const SEGMENT_META = {
  intro: {label: "认识", en: "1"},
  strokes: {label: "笔顺", en: "2"},
  meaning: {label: "字义", en: "3"},
  origin: {label: "字形", en: "4"},
  words: {label: "组词", en: "5"},
} as const;

export type HanziVideoProps = {
  readonly script: HanziScript;
  readonly index: number;
  readonly timeline: Timeline;
};

export const HanziVideo: React.FC<HanziVideoProps> = ({script, index, timeline}) => {
  const frame = useCurrentFrame();

  // 当前章节
  let chapter = 0;
  for (let i = timeline.chapters.length - 1; i >= 0; i--) {
    if (frame >= timeline.chapters[i].at) {
      chapter = i;
      break;
    }
  }

  const chapterStart = timeline.chapters[chapter].at;
  const lineStart = timeline.chapters[chapter].lineStart;
  const local = frame - chapterStart;

  const atLine = (i: number): number => {
    const line = timeline.lines[Math.min(lineStart + i, timeline.lines.length - 1)];
    return line.at - chapterStart;
  };
  const endLine = (i: number): number => {
    const line = timeline.lines[Math.min(lineStart + i, timeline.lines.length - 1)];
    return line.at + line.frames - chapterStart;
  };
  const clock = {local, atLine, endLine, frames: timeline.chapters[chapter].frames};

  const segmentId = SEGMENT_IDS[chapter];

  // 笔顺时序：整集绝对帧，跨章节计算一次即可（不随章节变）
  const strokeChapterIndex = 1;
  const strokeChapter = timeline.chapters[strokeChapterIndex];
  const strokeClock = {
    local: frame - strokeChapter.at,
    frames: strokeChapter.frames,
    atLine: (i: number) => {
      const line = timeline.lines[Math.min(strokeChapter.lineStart + i, timeline.lines.length - 1)];
      return line.at - strokeChapter.at;
    },
    endLine: (i: number) => {
      const line = timeline.lines[Math.min(strokeChapter.lineStart + i, timeline.lines.length - 1)];
      return line.at + line.frames - strokeChapter.at;
    },
  };
  const timing = strokeTiming(script.char, script.strokeGroups, strokeClock);

  return (
    <AbsoluteFill style={{backgroundColor: HC.bg, fontFamily: HANZI_FONT}}>
      <Background />

      <TopBar index={index} chapter={chapter} />

      {/* 左侧笔顺表：整集常驻，随着书写进度逐条点亮。
          为什么常驻而不是只在笔顺章出现：
          孩子写这个字的时候需要随时看到笔顺，整集都在手边才叫「参考」 */}
      <StrokePanel script={script} frame={frame} timing={timing} chapter={chapter} />

      {/* 中央田字格 */}
      <CenterGrid script={script} frame={frame} timing={timing} chapter={chapter} />

      {/* 右侧内容区：按章切换 */}
      <RightPanel
        script={script}
        segmentId={segmentId}
        chapter={chapter}
        clock={clock}
        frame={frame}
      />

      <Subtitle timeline={timeline} frame={frame} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 背景与顶栏                                                          */
/* ------------------------------------------------------------------ */

/** 浅色背景 + 极淡的圆形装饰。静止画面需要一点微动，否则会被当成卡住 */
const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 90) * 14;

  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `linear-gradient(160deg, ${HC.bg} 0%, ${HC.bgAlt} 100%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 780,
          height: 780,
          borderRadius: 999,
          backgroundColor: HC.orange,
          opacity: 0.055,
          top: -320 + drift,
          right: -240,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 620,
          height: 620,
          borderRadius: 999,
          backgroundColor: HC.blue,
          opacity: 0.055,
          bottom: -280 - drift,
          left: -200,
        }}
      />
    </AbsoluteFill>
  );
};

const TopBar: React.FC<{
  readonly index: number;
  readonly chapter: number;
}> = ({index, chapter}) => {
  const frame = useCurrentFrame();
  const appear = fadeFrames(frame, 0, 14);

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 46,
          left: 96,
          display: "flex",
          alignItems: "baseline",
          gap: 16,
          opacity: appear,
        }}
      >
        <span style={{fontSize: 25, fontWeight: 700, letterSpacing: 5, color: HC.orange}}>
          每天一个字
        </span>
        <span style={{fontSize: 22, color: HC.inkFaint, letterSpacing: 1}}>
          第 {index + 1} 个
        </span>
      </div>

      {/* 右侧：章节进度条。五个圆点 + 当前标签，
          让孩子知道「还有几段」，这对维持注意力很有效 */}
      <div
        style={{
          position: "absolute",
          top: 42,
          right: 96,
          display: "flex",
          alignItems: "center",
          gap: 10,
          opacity: appear,
        }}
      >
        {SEGMENT_IDS.map((id, i) => {
          const done = i < chapter;
          const active = i === chapter;
          return (
            <React.Fragment key={id}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "7px 16px",
                  borderRadius: 999,
                  backgroundColor: active ? HC.orange : done ? "rgba(16,185,129,0.12)" : "transparent",
                  border: `1.5px solid ${active ? HC.orange : done ? HC.green : HC.border}`,
                }}
              >
                <span
                  style={{
                    fontSize: 19,
                    fontWeight: 700,
                    color: active ? "#FFFFFF" : done ? HC.green : HC.inkFaint,
                  }}
                >
                  {SEGMENT_META[id].en}
                </span>
                <span
                  style={{
                    fontSize: 20,
                    fontWeight: 600,
                    color: active ? "#FFFFFF" : done ? HC.green : HC.inkFaint,
                  }}
                >
                  {SEGMENT_META[id].label}
                </span>
              </div>
              {i < SEGMENT_IDS.length - 1 && (
                <div
                  style={{
                    width: 14,
                    height: 1.5,
                    backgroundColor: done ? HC.green : HC.border,
                  }}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 左侧：笔顺表                                                        */
/* ------------------------------------------------------------------ */

const StrokePanel: React.FC<{
  readonly script: HanziScript;
  readonly frame: number;
  readonly timing: ReturnType<typeof strokeTiming>;
  readonly chapter: number;
}> = ({script, frame, timing, chapter}) => {
  const appear = fadeFrames(frame, 8, 22);

  // 当前写到第几笔：用于点亮对应的芯片
  const currentStroke = timing.ranges.findIndex(
    (r) => frame >= r.from && frame < r.to,
  );
  /*
   * 已写完的笔数。
   *
   * 这里必须用 `frame >= r.to` 且**只在笔顺章开始之后**才统计，
   * 否则会出现一个很怪的画面：全片第 0 帧（认识章）时，
   * 所有笔画的 from 都还是负数，`filter(r => frame >= r.to)` 会得到 0，
   * 而 `currentStroke` 是 -1，于是第一笔被标成「当前」——
   * 孩子一打开视频就看到第一笔在闪，但他还没开始学笔顺。
   *
   * 认识章应该一笔都不亮（全部 todo），所以在笔顺章之前直接返回 0。
   */
  const writtenCount =
    chapter < 1
      ? 0
      : currentStroke >= 0
        ? currentStroke
        : timing.ranges.filter((r) => frame >= r.to).length;

  return (
    <div
      style={{
        position: "absolute",
        top: CH.gridTop,
        left: 96,
        width: 470,
        opacity: appear,
      }}
    >
      <div
        style={{
          fontSize: 24,
          fontWeight: 700,
          color: HC.inkSoft,
          letterSpacing: 2,
          marginBottom: 20,
        }}
      >
        笔顺（共 {script.strokes.length} 笔）
      </div>

      <div style={{display: "flex", flexDirection: "column", gap: 11}}>
        {script.strokes.map((name, i) => {
          const state =
            i < writtenCount ? "done" : i === currentStroke ? "current" : "todo";
          return (
            <StrokeChip
              // 笔画名称可能重复（如两个「横」），用下标做 key
              key={`${i}-${name}`}
              name={name}
              index={i + 1}
              state={state}
            />
          );
        })}
      </div>

      {/* 笔顺章：显示当前分组说明。其他章节不显示，避免信息过载 */}
      {chapter === 1 && <GroupHint script={script} frame={frame} timing={timing} />}
    </div>
  );
};

/** 分组提示：告诉孩子「现在这一组在写什么」 */
const GroupHint: React.FC<{
  readonly script: HanziScript;
  readonly frame: number;
  readonly timing: ReturnType<typeof strokeTiming>;
}> = ({script, frame, timing}) => {
  // 找当前笔属于哪一组
  let groupIndex = 0;
  let acc = 0;
  const current = timing.ranges.findIndex((r) => frame < r.to);
  const strokeAt = current < 0 ? timing.ranges.length - 1 : current;
  for (let i = 0; i < script.strokeGroups.length; i++) {
    acc += script.strokeGroups[i].count;
    if (strokeAt < acc) {
      groupIndex = i;
      break;
    }
  }
  const group = script.strokeGroups[groupIndex];
  if (!group) return null;

  return (
    <div
      style={{
        marginTop: 26,
        padding: "16px 22px",
        borderRadius: 16,
        backgroundColor: "rgba(249,115,22,0.08)",
        border: `1.5px solid rgba(249,115,22,0.3)`,
      }}
    >
      <div style={{fontSize: 26, fontWeight: 700, color: HC.orange}}>{group.label}</div>
      <div style={{fontSize: 20, color: HC.inkSoft, marginTop: 8, lineHeight: 1.5}}>
        {group.count} 笔
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 中央：田字格                                                        */
/* ------------------------------------------------------------------ */

const CenterGrid: React.FC<{
  readonly script: HanziScript;
  readonly frame: number;
  readonly timing: ReturnType<typeof strokeTiming>;
  readonly chapter: number;
}> = ({script, frame, timing, chapter}) => {
  const appear = fadeFrames(frame, 4, 18);
  const pop = springScale(frame, 4, 22);

  // 写法：
  // - 认识章：显示整字（描红底 + 静止），让孩子先看清字形
  // - 笔顺章：逐笔书写
  // - 字义/字形/组词章：显示完整定稿的字
  const writing = chapter === 1;
  const beforeWriting = chapter === 0;

  return (
    <div
      style={{
        position: "absolute",
        top: CH.gridTop - 24,
        left: CH.gridLeft - 24,
        opacity: appear,
        transform: `scale(${pop})`,
      }}
    >
      {/* 田字格外发光：让格子从浅背景里「浮起来」，不要贴平 */}
      <div
        style={{
          position: "absolute",
          inset: -18,
          borderRadius: 28,
          backgroundColor: "#FFFFFF",
          boxShadow: "0 20px 50px rgba(30,58,138,0.10), 0 2px 0 rgba(255,255,255,0.9)",
        }}
      />
      <div style={{position: "relative"}}>
        <TianZiGe size={CH.gridSize} radius={18} diagonals />

        {/* 字本身：绝对定位压在格子上 */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {writing ? (
            <HanziWriter
              char={script.char}
              size={CH.gridSize}
              frame={frame}
              timing={timing}
              showTrace
              showBrush
            />
          ) : (
            <HanziWriter
              char={script.char}
              size={CH.gridSize}
              // 非笔顺章：直接把时间设为全部完成，用同一个组件保证字形一致
              frame={beforeWriting ? -10000 : timing.doneAt + 60}
              timing={timing}
              showTrace={beforeWriting}
              showBrush={false}
            />
          )}
        </div>
      </div>

      {/* 拼音：挂在格子上方，跟着字走 */}
      <div
        style={{
          position: "absolute",
          top: -74,
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: 56,
          fontWeight: 700,
          color: HC.blue,
          letterSpacing: 2,
          opacity: fadeFrames(frame, 20, 40),
        }}
      >
        {script.pinyin}
      </div>

      {/* 笔画计数：挂在格子下方 */}
      <div
        style={{
          position: "absolute",
          bottom: -66,
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: 26,
          fontWeight: 600,
          color: HC.inkFaint,
          opacity: fadeFrames(frame, 30, 50),
        }}
      >
        共 {script.strokes.length} 笔
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 右侧：按章切换的内容                                                */
/* ------------------------------------------------------------------ */

const RightPanel: React.FC<{
  readonly script: HanziScript;
  readonly segmentId: (typeof SEGMENT_IDS)[number];
  readonly chapter: number;
  readonly clock: {local: number; atLine: (i: number) => number; endLine: (i: number) => number};
  readonly frame: number;
}> = ({script, segmentId, clock, frame}) => {
  const x = 1360;
  const y = CH.gridTop;

  return (
    <div style={{position: "absolute", top: y, left: x, width: 470}} key={segmentId}>
      {segmentId === "intro" && <IntroPanel script={script} clock={clock} frame={frame} />}
      {segmentId === "strokes" && <StrokesGuide script={script} clock={clock} frame={frame} />}
      {segmentId === "meaning" && (
        <BigCard
          tone="blue"
          kicker="字义"
          main={script.meaning}
          detail={script.meaningDetail}
          clock={clock}
          frame={frame}
        />
      )}
      {segmentId === "origin" && (
        <BigCard
          tone="orange"
          kicker="字形来源"
          main={script.origin}
          detail={script.originDetail}
          clock={clock}
          frame={frame}
        />
      )}
      {segmentId === "words" && <WordsPanel script={script} clock={clock} frame={frame} />}
    </div>
  );
};

/** 认识章：大字 + 拼音 + 笔画数 */
const IntroPanel: React.FC<{
  readonly script: HanziScript;
  readonly clock: {atLine: (i: number) => number; local: number};
  readonly frame: number;
}> = ({script, clock}) => {
  return (
    <div style={{paddingTop: 40}}>
      <div
        style={{
          fontSize: 25,
          fontWeight: 700,
          color: HC.orange,
          letterSpacing: 3,
          opacity: fadeFrames(clock.local, 0, 14),
        }}
      >
        认识这个字
      </div>

      <div style={{marginTop: 26, opacity: fadeFrames(clock.local, 10, 30)}}>
        <div style={{fontSize: 34, color: HC.inkSoft, lineHeight: 1.6}}>
          这个字念
        </div>
        <div style={{fontSize: 72, fontWeight: 800, color: HC.ink, marginTop: 6}}>
          {script.pinyin}
        </div>
      </div>

      <div
        style={{
          marginTop: 40,
          display: "flex",
          gap: 16,
          opacity: fadeFrames(clock.local, clock.atLine(2) + 6, clock.atLine(2) + 26),
        }}
      >
        <StatChip label="笔画" value={`${script.strokes.length}`} />
        <StatChip label="部首" value={radicalOf(script.char)} />
      </div>
    </div>
  );
};

const StatChip: React.FC<{readonly label: string; readonly value: string}> = ({
  label,
  value,
}) => (
  <div
    style={{
      flex: 1,
      padding: "20px 0",
      borderRadius: 18,
      backgroundColor: HC.card,
      border: `1.5px solid ${HC.border}`,
      textAlign: "center",
    }}
  >
    <div style={{fontSize: 20, color: HC.inkFaint, marginBottom: 6}}>{label}</div>
    <div style={{fontSize: 40, fontWeight: 800, color: HC.ink}}>{value}</div>
  </div>
);

/** 笔顺章：分组列表，标出当前写到哪一组 */
const StrokesGuide: React.FC<{
  readonly script: HanziScript;
  readonly clock: {local: number; atLine: (i: number) => number; endLine: (i: number) => number};
  readonly frame: number;
}> = ({script, clock}) => {
  return (
    <div style={{paddingTop: 40}}>
      <div style={{fontSize: 25, fontWeight: 700, color: HC.orange, letterSpacing: 3}}>
        一笔一笔写
      </div>

      <div style={{marginTop: 28, display: "flex", flexDirection: "column", gap: 18}}>
        {script.strokeGroups.map((group, i) => {
          const o = fadeFrames(clock.local, clock.atLine(i) + 4, clock.atLine(i) + 24);
          if (o <= 0) return null;
          return (
            <div
              key={i}
              style={{
                padding: "18px 22px",
                borderRadius: 16,
                backgroundColor: HC.card,
                border: `1.5px solid ${HC.border}`,
                opacity: o,
                transform: `translateX(${(1 - o) * 14}px)`,
              }}
            >
              <div style={{display: "flex", alignItems: "center", gap: 12}}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 999,
                    backgroundColor: HC.orange,
                    color: "#FFF",
                    fontSize: 17,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {i + 1}
                </div>
                <div style={{fontSize: 24, fontWeight: 700, color: HC.ink}}>
                  {group.label}
                </div>
              </div>
              <div style={{fontSize: 19, color: HC.inkFaint, marginTop: 8, marginLeft: 42}}>
                共 {group.count} 笔
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 字义 / 字形：一句主句 + 一句补充 */
const BigCard: React.FC<{
  readonly tone: "blue" | "orange";
  readonly kicker: string;
  readonly main: string;
  readonly detail: string;
  readonly clock: {local: number; atLine: (i: number) => number};
  readonly frame: number;
}> = ({tone, kicker, main, detail, clock}) => {
  const color = tone === "blue" ? HC.blue : HC.orange;

  return (
    <div style={{paddingTop: 40}}>
      <div style={{fontSize: 25, fontWeight: 700, color, letterSpacing: 3}}>{kicker}</div>

      <div
        style={{
          marginTop: 30,
          fontSize: 40,
          fontWeight: 800,
          color: HC.ink,
          lineHeight: 1.5,
          opacity: fadeFrames(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 26),
          transform: `translateY(${
            (1 - fadeFrames(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 26)) * 12
          }px)`,
        }}
      >
        {main}
      </div>

      <div
        style={{
          marginTop: 26,
          fontSize: 27,
          color: HC.inkSoft,
          lineHeight: 1.7,
          opacity: fadeFrames(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 26),
        }}
      >
        {detail}
      </div>
    </div>
  );
};

/** 组词章：每个词一张卡，含词、拼音、意思 */
const WordsPanel: React.FC<{
  readonly script: HanziScript;
  readonly clock: {local: number; atLine: (i: number) => number};
  readonly frame: number;
}> = ({script, clock}) => {
  return (
    <div style={{paddingTop: 40}}>
      <div style={{fontSize: 25, fontWeight: 700, color: HC.orange, letterSpacing: 3}}>
        组词
      </div>

      <div style={{marginTop: 26, display: "flex", flexDirection: "column", gap: 22}}>
        {script.words.map((w, i) => {
          // 组词章第 0 句是引导句，所以第 i 个词对应 atLine(i + 1)
          const o = fadeFrames(clock.local, clock.atLine(i + 1) + 4, clock.atLine(i + 1) + 26);
          if (o <= 0) return null;

          return (
            <div
              key={w.word}
              style={{
                padding: "22px 26px",
                borderRadius: 20,
                backgroundColor: HC.card,
                border: `1.5px solid ${HC.border}`,
                boxShadow: "0 8px 22px rgba(30,58,138,0.06)",
                opacity: o,
                transform: `translateY(${(1 - o) * 16}px)`,
              }}
            >
              <div style={{display: "flex", alignItems: "baseline", gap: 14}}>
                <span style={{fontSize: 46, fontWeight: 800, color: HC.ink}}>{w.word}</span>
                <span style={{fontSize: 24, fontWeight: 600, color: HC.blue}}>
                  {w.pinyin}
                </span>
              </div>
              <div
                style={{
                  fontSize: 22,
                  color: HC.inkSoft,
                  lineHeight: 1.6,
                  marginTop: 12,
                }}
              >
                {w.meaning}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 字幕                                                                */
/* ------------------------------------------------------------------ */

/**
 * 字幕条。
 *
 * 字号 52px：比《万物怎么运转》的 50px 略大，因为受众更小。
 * 位置固定在底部安全区，白底深字（浅色画面用深色字幕条，
 * 而不是深底白字——深底在浅色画面上会把画面「切一刀」）。
 */
const Subtitle: React.FC<{readonly timeline: Timeline; readonly frame: number}> = ({
  timeline,
  frame,
}) => {
  const {fps} = useVideoConfig();

  let active: (typeof timeline.lines)[number] | undefined;
  for (let i = timeline.lines.length - 1; i >= 0; i--) {
    if (frame >= timeline.lines[i].at) {
      active = timeline.lines[i];
      break;
    }
  }
  if (!active) return null;

  const hold = active.frames + Math.round(0.35 * fps);
  const elapsed = frame - active.at;
  if (elapsed > hold) return null;

  const opacity = Math.min(
    fadeFrames(elapsed, 0, 5),
    1 - fadeFrames(elapsed, hold - 8, hold),
  );

  return (
    <div
      style={{
        position: "absolute",
        bottom: 52,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        opacity,
      }}
    >
      <div
        style={{
          maxWidth: 1480,
          padding: "16px 42px",
          borderRadius: 20,
          backgroundColor: "rgba(30, 58, 138, 0.92)",
          fontSize: 52,
          fontWeight: 600,
          lineHeight: 1.4,
          color: "#FFFFFF",
          textAlign: "center",
        }}
      >
        <MarkedText text={active.text} />
      </div>
    </div>
  );
};

/** `<<…>>` 内的词用橙色高亮。识字视频的高亮对象是「这个字本身」和「组词」 */
const MarkedText: React.FC<{readonly text: string}> = ({text}) => {
  const parts = text.split(/(<<[^>]*>>)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("<<") && part.endsWith(">>") ? (
          <span key={i} style={{color: "#FDBA74", fontWeight: 800}}>
            {part.slice(2, -2)}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 工具                                                                */
/* ------------------------------------------------------------------ */

/** 帧区间 → 0~1，带缓动 */
const fadeFrames = (frame: number, from: number, to: number): number => {
  if (to <= from) return frame >= from ? 1 : 0;
  // 直接线性即可：识字视频的入场幅度小，用缓动反而显得「表演」
  const v = (frame - from) / (to - from);
  return Math.max(0, Math.min(1, v));
};

/** spring 入场缩放：从 0.94 弹到 1 */
const springScale = (frame: number, from: number, to: number): number => {
  const p = fadeFrames(frame, from, to);
  const eased = Easing.out(Easing.back(1.4))(p);
  return 0.94 + eased * 0.06;
};

/**
 * 部首。
 *
 * 为什么写死一张小表而不是查数据：
 * 只有 12 个字，查部首表要额外引入一份数据文件；
 * 而部首是教学信息里最不该出错的一项（「教」的部首是「攵」不是「孝」）。
 * 12 个字手写一遍，每个都能核对，比接一个可能不准的数据源更可靠。
 */
const RADICALS: Record<string, string> = {
  力: "力",
  尖: "小",
  尘: "小",
  众: "人",
  双: "又",
  森: "木",
  林: "木",
  不: "一",
  条: "木",
  心: "心",
  金: "金",
  教: "攵",
};

const radicalOf = (char: string): string => RADICALS[char] ?? "—";

/* ------------------------------------------------------------------ */
/* 总装：把教案 + manifest 变成可直接注册的组件                          */
/* ------------------------------------------------------------------ */

export const makeHanziVideo = (
  script: HanziScript,
  index: number,
  manifest: AudioManifest,
): {component: React.FC; durationInFrames: number} => {
  const episode = scriptToEpisode(script, index);
  // 音频目录是 hanzi-audio（不是科普系列的 explain-audio），必须显式传入
  const timeline = buildTimeline(episode, manifest, 30, "hanzi-audio");

  const Component: React.FC = () => (
    <>
      <HanziVideo script={script} index={index} timeline={timeline} />
      {/* 旁白：全部挂顶层，按绝对帧定位 */}
      {timeline.lines.map((line) =>
        line.hasAudio ? (
          <Sequence key={line.index} from={line.at} durationInFrames={line.frames + 6}>
            <Audio src={staticFile(line.audio)} />
          </Sequence>
        ) : null,
      )}
    </>
  );

  return {component: Component, durationInFrames: timeline.totalFrames};
};
