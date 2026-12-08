import React from "react";
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {C, FONT, SUBTITLE} from "./theme";
import {Stage, Header, Plot, t, range} from "./viz";
import type {Episode, Line, Palette, Timeline} from "./types";

/**
 * 剧集播放器 —— 七集共用的总装组件
 *
 * 职责边界（刻意划清）：
 * - 本文件只管「怎么播」：图层顺序、字幕、音频、章节切换；
 * - 图组件只管「怎么画」：拿到 chapter + 章节时钟，自己决定画什么；
 * - 文案只管「说什么」：全部在 episodes/*.ts。
 *
 * 于是新增第八集 = 写一个图组件 + 一份文案，不碰这里的任何一行。
 */

/**
 * 字幕条。
 *
 * 三个刻意的设计：
 * 1. **大字 + 深底**：讲解视频观众会长时间盯画面，字幕跳来跳去很累，
 *    所以用固定位置的半透明底板，位置永不变化，只有文字在换。
 * 2. **行内高亮**：文案里用 `<<…>>` 包住的词用本集主色高亮。
 *    讲解类内容的关键是「这句话里哪个词是重点」，纯白字幕读完就忘；
 *    高亮把认知负荷从「判断哪句重要」降到「看颜色」。
 * 3. **句间淡入淡出而不是硬切**：句子之间本来就有 0.5 秒以上停顿，
 *    硬切会让字幕闪，淡入 5 帧刚好卡在停顿里，观众感觉不到切换。
 */
export const Subtitle: React.FC<{
  readonly timeline: Timeline;
  readonly frame: number;
  readonly palette: Palette;
}> = ({timeline, frame, palette}) => {
  const {fps} = useVideoConfig();

  // 找到「已经开始说」的最后一句。用倒序保证同一时刻只显示一句
  let active: {index: number; at: number; frames: number; text: string} | undefined;
  for (let i = timeline.lines.length - 1; i >= 0; i--) {
    const line = timeline.lines[i];
    if (frame >= line.at) {
      active = line;
      break;
    }
  }
  if (!active) return null;

  // 语音读完后再挂 0.35 秒（约 10 帧），避免字幕比声音消失得还快
  const holdFrames = active.frames + Math.round(0.35 * fps);
  const elapsed = frame - active.at;
  if (elapsed > holdFrames) return null;

  const fadeIn = t(elapsed, 0, 5);
  const fadeOut = 1 - t(elapsed, holdFrames - 8, holdFrames);
  const opacity = Math.min(fadeIn, fadeOut);

  return (
    <div
      style={{
        position: "absolute",
        bottom: SUBTITLE.fontSize * 0.4 + 30,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: SUBTITLE.maxWidth,
          padding: "18px 44px",
          borderRadius: 22,
          // 深底 + 模糊：深色示意图上放白字，不需要遮光就能读，但要有底板
          // 区分「字幕」和「图注」两种文字层级
          backgroundColor: "rgba(6, 12, 24, 0.78)",
          border: `1px solid ${C.edge}`,
          backdropFilter: "blur(6px)",
          fontFamily: FONT,
          fontSize: SUBTITLE.fontSize,
          fontWeight: 600,
          lineHeight: SUBTITLE.lineHeight,
          color: C.ink,
          textAlign: "center",
          opacity,
          translate: `0px ${range(elapsed, 0, 7, 8, 0)}px`,
        }}
      >
        <Marked text={active.text} accent={palette.accent} />
      </div>
    </div>
  );
};

/**
 * 行内高亮渲染器。
 *
 * 文案约定：`<<重点>>` 会被渲染成主色 + 略大字号 + 发光。
 * 之所以用 `<<>>` 而不是加粗符号：中文文案里 `**` 会让作者分心，
 * 且 `<<>>` 在文本编辑器里视觉上就是「夹住」的语义。
 */
export const Marked: React.FC<{readonly text: string; readonly accent: string}> = ({
  text,
  accent,
}) => {
  const parts = text.split(/(<<[^>]*>>)/g).filter(Boolean);

  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("<<") && part.endsWith(">>")) {
          return (
            <span
              key={i}
              style={{
                color: accent,
                fontWeight: 800,
                // 极轻微的放大比改颜色更容易被眼角捕捉到
                fontSize: SUBTITLE.fontSize * 1.04,
              }}
            >
              {part.slice(2, -2)}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
};

/** 图组件统一签名。七集七个实现，播放器只认这个接口 */
export type DiagramProps = {
  readonly chapter: number;
  readonly frame: number;
  readonly palette: Palette;
  /** 当前章节的时钟，图内一切与旁白的对齐都靠它 */
  readonly clock: import("./viz").ChapterClock;
  readonly timeline: Timeline;
};

/**
 * 剧集播放器主体。
 *
 * 图层顺序（从下到上）：背景 → 章节小标题 → 示意图 → 字幕。
 * 示意图在字幕之下，所以就算某个图不小心画到下方，也是被字幕盖住
 * （而不是把字幕挡掉）——这是刻意的兜底方向，宁可图被挡也不要字幕不可读。
 */
export const ExplainEpisode: React.FC<{
  readonly episode: Episode;
  readonly timeline: Timeline;
  readonly Diagram: React.FC<DiagramProps>;
}> = ({episode, timeline, Diagram}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const palette = episode.palette;

  // 当前章节：最后一个起点 <= 当前帧的章节
  let chapter = 0;
  for (let i = timeline.chapters.length - 1; i >= 0; i--) {
    if (frame >= timeline.chapters[i].at) {
      chapter = i;
      break;
    }
  }

  const chapterClock: import("./viz").ChapterClock = (() => {
    const start = timeline.chapters[chapter].at;
    const lineStart = timeline.chapters[chapter].lineStart;
    return {
      local: frame - start,
      frames: timeline.chapters[chapter].frames,
      atLine: (i) => {
        const line = timeline.lines[Math.min(lineStart + i, timeline.lines.length - 1)];
        return line.at - start;
      },
      endLine: (i) => {
        const line = timeline.lines[Math.min(lineStart + i, timeline.lines.length - 1)];
        return line.at + line.frames - start;
      },
    };
  })();

  return (
    <AbsoluteFill>
      <Stage palette={palette} frame={frame} />

      <Header
        no={episode.no}
        title={episode.title}
        chapterTitle={timeline.chapters[chapter].title}
        chapterKey={`${episode.id}-${chapter}`}
        frame={chapterClock.local}
        palette={palette}
      />

      <Plot>
        <Diagram
          chapter={chapter}
          frame={frame}
          palette={palette}
          clock={chapterClock}
          timeline={timeline}
        />
      </Plot>

      {/*
        片头标题：只在第 0 章的前 3 秒盖一次。
        讲解视频如果在开头就摆满信息，观众会先愣一下再进入状态；
        给 3 秒「只看标题」的时间，反而让后面理解得更快。
        它盖在图之上、字幕之下，用极重的底色把图压掉。
      */}
      <Opening episode={episode} frame={frame} fps={fps} />

      {/* 旁白音轨：全部挂在顶层，按绝对帧定位，句间静默由 buildTimeline 预留 */}
      {timeline.lines.map((line) =>
        line.hasAudio ? (
          <Sequence key={line.index} from={line.at} durationInFrames={line.frames + 6}>
            <Audio src={staticFile(line.audio)} />
          </Sequence>
        ) : null,
      )}

      <Subtitle timeline={timeline} frame={frame} palette={palette} />
    </AbsoluteFill>
  );
};

/** 片头：集号 + 标题 + 副标题，3 秒后淡出 */
const Opening: React.FC<{
  readonly episode: Episode;
  readonly frame: number;
  readonly fps: number;
}> = ({episode, frame, fps}) => {
  const out = t(frame, 2.4 * fps, 3.1 * fps);
  if (out >= 1) return null;

  const titleIn = t(frame, 6, 26);
  const subIn = t(frame, 18, 40);
  const noIn = t(frame, 0, 14);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: C.bgTop,
        opacity: 1 - out,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: 14,
          color: episode.palette.accent,
          opacity: noIn,
          translate: `0px ${range(frame, 0, 14, 14, 0)}px`,
        }}
      >
        万物怎么运转 · 第 {episode.no} 集
      </div>

      <div
        style={{
          marginTop: 34,
          fontSize: 118,
          fontWeight: 800,
          letterSpacing: 6,
          color: C.white,
          opacity: titleIn,
          scale: String(range(frame, 6, 30, 0.94, 1)),
        }}
      >
        {episode.title}
      </div>

      <div
        style={{
          marginTop: 30,
          fontSize: 42,
          fontWeight: 500,
          letterSpacing: 4,
          color: C.inkSoft,
          opacity: subIn,
        }}
      >
        {episode.subtitle}
      </div>
    </AbsoluteFill>
  );
};

/** 供各集图组件复用：把「第 k 章才出现的东西」的淡入进度算出来 */
export const reveal = (
  chapter: number,
  clock: import("./viz").ChapterClock,
  k: number,
  frames = 16,
): number => {
  if (chapter < k) return 0;
  if (chapter > k) return 1;
  return t(clock.local, 4, 4 + frames);
};

/** 只在本章可见：切章后立刻消失（配合 reveal 使用会显得生硬，慎用） */
export const onlyIn = (chapter: number, k: number): number => (chapter === k ? 1 : 0);

/** 把 Line 的类型导出，方便 episodes 文件只 import 一次 */
export type {Line};
