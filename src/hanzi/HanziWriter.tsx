import React from "react";
import {interpolate} from "remotion";
import {HC, HANZI_FONT} from "./types";
import strokesJson from "./strokes.json";
import type {ChapterClock} from "../explain/viz";

/**
 * 汉字书写动画 + 田字格
 *
 * ## 数据结构
 *
 * 笔画数据来自 hanzi-writer-data（Make Me a Hanzi 派生）：
 * - `d`      —— 第 i 笔的轮廓路径（1024 网格，**原点在左下、y 向上**）
 * - `median` —— 第 i 笔的骨架中线，用于定位笔尖和计算书写进度
 *
 * 注意坐标系：这份数据的 y 轴向上，SVG 向下，所以要 `scale(1,-1) translate(0,-900)`。
 * 这个 900 不是随便取的——它是这个数据集的基线偏移量，
 * 去掉它字会飞出画面顶部。旧项目里验证过这个值，直接沿用。
 */

type RawStroke = {d: string; median: number[][]};
type RawChar = {strokes: RawStroke[]; count: number};

const STROKES = strokesJson as unknown as Record<string, RawChar>;

export const getStrokes = (char: string): RawStroke[] => STROKES[char]?.strokes ?? [];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const medianLength = (pts: number[][]): number => {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return len;
};

const medianPath = (pts: number[][]): string =>
  pts.length ? `M${pts.map((p) => `${p[0]},${p[1]}`).join(" L ")}` : "";

/** 沿骨架按弧长取点，用于笔尖位置 */
const pointAt = (pts: number[][], t: number): number[] | null => {
  if (pts.length === 0) return null;
  if (pts.length === 1) return pts[0];
  const total = medianLength(pts);
  const target = total * t;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + seg >= target) {
      const k = seg === 0 ? 0 : (target - acc) / seg;
      return [
        pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k,
        pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k,
      ];
    }
    acc += seg;
  }
  return pts[pts.length - 1];
};

/* ------------------------------------------------------------------ */
/* 笔画时序：与旁白分组对齐                                              */
/* ------------------------------------------------------------------ */

/**
 * 计算每一笔的书写起止帧（相对整集）。
 *
 * ## 为什么不能平均分配（旧实现的做法）
 *
 * 旧版把「写完所有笔画的总时长」按笔画数均分。那对「一笔一笔念」的讲法没问题，
 * 但新教案是分组讲解的：
 *
 *   第 1 句「先写上面。中间一竖，左边一撇，右边一点。这是一个「小」字。」
 *   第 2 句「再写下面。一横，一撇，一捺。这是一个「大」字。」
 *
 * 两句的音频长度不同（第二句更短），如果平均分配，
 * 第一组的三笔会被拉长到 5 秒，而旁白 4 秒就说完了——
 * 结果画面还在慢慢画第二笔，旁白已经在说「再写下面」了。
 *
 * 所以这里按**分组**分配：第 i 组占「第 i 句旁白的时间窗」，
 * 组内的几笔再在该窗口里均分。这样每一笔都落在它被念出来的那一刻。
 */
export type StrokeTiming = {
  /** 每笔的起止帧（相对整集） */
  readonly ranges: readonly {from: number; to: number}[];
  /** 描红淡出、全字定稿的时刻 */
  readonly doneAt: number;
};

export const strokeTiming = (
  char: string,
  groups: readonly {count: number}[],
  clock: ChapterClock,
): StrokeTiming => {
  const strokes = getStrokes(char);
  const ranges: {from: number; to: number}[] = [];

  let cursor = 0;
  groups.forEach((group, gi) => {
    // 第 gi 句旁白的时间窗（本组讲解对应的那一句）
    const lineStart = clock.atLine(gi);
    const lineEnd = clock.endLine(gi);
    const span = Math.max(30, lineEnd - lineStart);

    // 组内均分。给 12% 的尾部余量，让每笔写完到下一笔开始之间有呼吸
    const per = (span * 0.88) / Math.max(1, group.count);
    for (let k = 0; k < group.count; k++) {
      ranges.push({
        from: Math.round(lineStart + k * per),
        to: Math.round(lineStart + (k + 1) * per),
      });
    }
    cursor = lineEnd;
  });

  // 兜底：分组声明的笔数若与实际笔画数不符（文案写错），
  // 把多余的笔画补在最后一组末尾，而不是干脆不画。
  // 静默失败比画错更危险——画错至少能看出来。
  const actual = strokes.length;
  while (ranges.length < actual) {
    const last = ranges[ranges.length - 1] ?? {from: cursor, to: cursor + 30};
    ranges.push({from: last.to, to: last.to + 24});
  }

  // 「连起来看一遍」那句：全字再完整描一遍的收尾时刻
  const reviewLine = groups.length;
  const doneAt = clock.endLine(reviewLine);

  return {ranges: ranges.slice(0, actual), doneAt};
};

/* ------------------------------------------------------------------ */
/* 田字格                                                              */
/* ------------------------------------------------------------------ */

/**
 * 田字格。
 *
 * 为什么必须有：汉字教学里「这个字放在什么位置」和「笔画写成什么样」同等重要。
 * 田字格的十字虚线给出中线参照，孩子才能判断「这竖是不是在中间」。
 * 没有格子，字写歪了也不知道歪在哪。
 *
 * 颜色用浅红虚线 + 橙色边框（教材惯例），不能太深——
 * 格子是参照系，不是内容，不能抢字的注意力。
 */
export const TianZiGe: React.FC<{
  readonly size: number;
  /** 是否显示对角虚线（部分教材有，会让画面更密，默认关） */
  readonly diagonals?: boolean;
  readonly radius?: number;
}> = ({size, diagonals = false, radius = 14}) => (
  <div
    style={{
      width: size,
      height: size,
      position: "relative",
      border: `3px solid ${HC.gridEdge}`,
      borderRadius: radius,
      backgroundColor: HC.card,
      overflow: "hidden",
      boxSizing: "border-box",
    }}
  >
    {/* 横中线 */}
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: "50%",
        borderTop: `2px dashed ${HC.grid}`,
        opacity: 0.75,
      }}
    />
    {/* 竖中线 */}
    <div
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: "50%",
        borderLeft: `2px dashed ${HC.grid}`,
        opacity: 0.75,
      }}
    />
    {diagonals && (
      <svg width={size} height={size} style={{position: "absolute", inset: 0, opacity: 0.35}}>
        <line x1={0} y1={0} x2={size} y2={size} stroke={HC.grid} strokeWidth={1.5} strokeDasharray="6 10" />
        <line x1={size} y1={0} x2={0} y2={size} stroke={HC.grid} strokeWidth={1.5} strokeDasharray="6 10" />
      </svg>
    )}
  </div>
);

/* ------------------------------------------------------------------ */
/* 汉字书写                                                            */
/* ------------------------------------------------------------------ */

export type HanziWriterProps = {
  readonly char: string;
  readonly size: number;
  /** 当前帧（整集绝对帧） */
  readonly frame: number;
  readonly timing: StrokeTiming;
  /** 描红底：还没写到的笔画轮廓 */
  readonly showTrace?: boolean;
  /** 是否显示笔尖 */
  readonly showBrush?: boolean;
  /** 高亮当前这一笔（其余已写的降低对比） */
  readonly highlightCurrent?: boolean;
};

/**
 * 汉字逐笔书写。
 *
 * 三层绘制（从下到上）：
 * 1. 描红底：所有笔画的浅色轮廓，让孩子看到「整个字长什么样」
 * 2. 已写笔画：墨色实心
 * 3. 正在写的那一笔：用 clipPath 沿骨架中线逐步显形（模拟毛笔写过去）
 *
 * 第 3 层的关键是 clipPath 的 dasharray 技巧：把骨架中线当成一条描边宽 210 的路径，
 * 用 strokeDashoffset 控制「露出多少」，就能得到「沿笔画方向逐渐出现」的效果。
 * 比逐帧计算多边形裁剪简单得多，也不会有锯齿。
 */
export const HanziWriter: React.FC<HanziWriterProps> = ({
  char,
  size,
  frame,
  timing,
  showTrace = true,
  showBrush = true,
  highlightCurrent = true,
}) => {
  const strokes = getStrokes(char);
  if (strokes.length === 0) return null;

  // 计算每笔的进度（0~1）
  const progress = strokes.map((_, i) => {
    const r = timing.ranges[i];
    if (!r) return frame >= timing.doneAt ? 1 : 0;
    return clamp01((frame - r.from) / Math.max(1, r.to - r.from));
  });

  const activeIndex = progress.findIndex((p) => p > 0 && p < 1);

  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024">
      <defs>
        {strokes.map((s, i) => {
          const len = medianLength(s.median);
          return (
            <clipPath id={`hz-${char}-${i}`} key={i}>
              <path
                d={medianPath(s.median)}
                fill="none"
                stroke="#fff"
                strokeWidth={210}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={len}
                strokeDashoffset={(1 - progress[i]) * len}
              />
            </clipPath>
          );
        })}
      </defs>

      {/* 数据集的字身在 y 轴上方，需翻转 */}
      <g transform="scale(1, -1) translate(0, -900)">
        {/* 1. 描红底 */}
        {showTrace &&
          strokes.map((s, i) => (
            <path
              key={`t${i}`}
              d={s.d}
              fill={HC.trace}
              stroke={HC.grid}
              strokeWidth={7}
              strokeLinejoin="round"
              opacity={0.85}
            />
          ))}

        {/* 2 & 3. 已写 / 正在写的笔画 */}
        {strokes.map((s, i) => {
          const p = progress[i];
          if (p <= 0) return null;

          // 当前正在写的这一笔用橙色，其余墨色——
          // 这是「现在写到哪里」的唯一提示，比画个箭头更不干扰字形
          const isCurrent = highlightCurrent && i === activeIndex;
          const color = isCurrent ? HC.orange : HC.ink;

          if (p >= 1) {
            return <path key={`d${i}`} d={s.d} fill={color} />;
          }
          return (
            <g key={`c${i}`} clipPath={`url(#hz-${char}-${i})`}>
              <path d={s.d} fill={color} />
            </g>
          );
        })}

        {/* 笔尖 */}
        {showBrush &&
          activeIndex >= 0 &&
          (() => {
            const pt = pointAt(strokes[activeIndex].median, progress[activeIndex]);
            if (!pt) return null;
            return (
              <g>
                <circle cx={pt[0]} cy={pt[1]} r={92} fill={HC.orange} opacity={0.16} />
                <circle cx={pt[0]} cy={pt[1]} r={44} fill={HC.card} />
                <circle cx={pt[0]} cy={pt[1]} r={28} fill={HC.orange} />
              </g>
            );
          })()}
      </g>
    </svg>
  );
};

/**
 * 静态整字（不带书写动画）。
 * 用于：封面、组词卡片里的字、以及「定稿」时刻的展示。
 */
export const HanziGlyph: React.FC<{
  readonly char: string;
  readonly size: number;
  readonly color?: string;
  readonly opacity?: number;
}> = ({char, size, color = HC.ink, opacity = 1}) => (
  <div
    style={{
      width: size,
      height: size,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: HANZI_FONT,
      fontSize: size * 0.82,
      fontWeight: 700,
      color,
      opacity,
      lineHeight: 1,
      // 汉字在 flex 里视觉重心偏下，微调让它在格子里看起来居中
      paddingBottom: size * 0.06,
    }}
  >
    {char}
  </div>
);

/** 笔画名称标签，用于笔顺列表 */
export const StrokeChip: React.FC<{
  readonly name: string;
  readonly index: number;
  readonly state: "done" | "current" | "todo";
}> = ({name, index, state}) => {
  const color =
    state === "done" ? HC.ink : state === "current" ? HC.orange : HC.inkFaint;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 20px",
        borderRadius: 999,
        backgroundColor: state === "current" ? "rgba(249,115,22,0.12)" : HC.card,
        border: `1.5px solid ${state === "current" ? HC.orange : HC.border}`,
        opacity: state === "todo" ? 0.55 : 1,
      }}
    >
      <span
        style={{
          fontFamily: HANZI_FONT,
          fontSize: 20,
          fontWeight: 700,
          color: HC.inkFaint,
        }}
      >
        {index}
      </span>
      <span style={{fontFamily: HANZI_FONT, fontSize: 26, fontWeight: 600, color}}>
        {name}
      </span>
    </div>
  );
};

/** 供组件内部使用的小工具：把帧插值成 0~1 */
export const fadeIn = (frame: number, from: number, to: number): number =>
  interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
