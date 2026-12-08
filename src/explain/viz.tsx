import type React from "react";
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from "remotion";
import {C, FONT, SAFE} from "./theme";
import type {Palette, Timeline} from "./types";

/**
 * 《万物怎么运转》绘图工具箱
 *
 * ## 为什么所有示意图共用这一套原语
 *
 * 七集是七个独立原理，画面内容完全不同，但「讲解图的语法」必须一致：
 * 同样的箭头表达因果，同样的虚线表达「看不见的力」，同样的高亮表达「注意这里」。
 * 如果各集自己写箭头，必然出现第 1 集箭头是三角头、第 4 集是开口头、
 * 第 6 集颜色是橙色——观众每次都要重新学一遍图例，认知负担白白浪费。
 *
 * 所以这里只提供**语义化**的原语：Arrow（因果）、Flow（持续流动）、
 * Panel（分区）、Leader（标注引线）、Focus（强调）、since（跨章常驻）。
 * 组件里出现裸 <path> 画箭头，就说明抽象漏了。
 */

/* ------------------------------------------------------------------ */
/* 缓动与动画                                                          */
/* ------------------------------------------------------------------ */

/** 全系列统一的入场缓动：起步快、收尾稳。比 ease-in-out 更「利落」 */
export const EASE = Easing.bezier(0.22, 0.9, 0.28, 1);

/**
 * 0→1 的夹紧插值，最常用。
 *
 * `to <= from` 时直接返回阶跃（0 或 1）而不是抛错：
 * 章节时钟给出的起止帧来自真实音频时长，极端情况下（某句音频特别短、
 * 或者 pauseBefore 把起点推到终点之后）会出现 from > to。
 * Remotion 的 interpolate 遇到这种区间会直接抛异常中断整帧渲染，
 * 而这类错误只会在某一句特定文案上出现，非常难复查。
 * 这里做成阶跃，等于把「数据略怪」降级成「动画瞬间到位」，不影响成片。
 */
export const t = (frame: number, from: number, to: number): number => {
  if (to <= from) return frame >= from ? 1 : 0;
  return interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
};

/** 带缓动的一般区间映射 */
export const range = (
  frame: number,
  from: number,
  to: number,
  outFrom: number,
  outTo: number,
  easing: (input: number) => number = EASE,
): number => {
  if (to <= from) return frame >= from ? outTo : outFrom;
  return interpolate(frame, [from, to], [outFrom, outTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });
};

/**
 * 缓慢呼吸：给静止图形加极轻的缩放/透明度起伏。
 * 讲解视频里一张图会停留 20~40 秒，完全静止会被误认为画面卡住。
 * 幅度必须很小（1.5% 以内），大了就变成「抽搐」。
 */
export const breathe = (frame: number, fps: number, amount = 0.008): number =>
  1 + Math.sin((frame / fps) * Math.PI * 0.8) * amount;

/* ------------------------------------------------------------------ */
/* 章节时钟                                                            */
/* ------------------------------------------------------------------ */

export type ChapterClock = {
  /** 相对本章起点的帧 */
  readonly local: number;
  /** 本章第 i 句旁白「开口」时的局部帧。图元素用它对齐旁白 */
  readonly atLine: (i: number) => number;
  /** 本章第 i 句旁白「读完」时的局部帧 */
  readonly endLine: (i: number) => number;
  /** 本章总帧数 */
  readonly frames: number;
};

/**
 * 章节时钟 —— 画面元素与旁白的唯一对齐手段。
 *
 * 用法：`const clock = chapterClock(timeline, chapter, frame)`
 * 然后 `opacity = t(clock.local, clock.atLine(2), clock.atLine(2) + 14)`
 * 意思是「本章第 3 句一开口，这个元素用 14 帧淡入」。
 *
 * 这样改文案、改停顿、改语速，画面自动跟着挪，不需要重排任何一个数字。
 */
export const chapterClock = (
  timeline: Timeline,
  chapterIndex: number,
  frame: number,
): ChapterClock => {
  const chapter = timeline.chapters[Math.min(chapterIndex, timeline.chapters.length - 1)];
  const start = chapter.at;
  return {
    local: frame - start,
    atLine: (i) => {
      const line = timeline.lines[Math.min(chapter.lineStart + i, timeline.lines.length - 1)];
      return line.at - start;
    },
    endLine: (i) => {
      const line = timeline.lines[Math.min(chapter.lineStart + i, timeline.lines.length - 1)];
      return line.at + line.frames - start;
    },
    frames: chapter.frames,
  };
};

/**
 * 「自第 k 章起就一直存在」的可见度。**本系列最常用的函数。**
 *
 * 讲解图里大量元素是「第 3 章出现，之后一直留着」（云、气压标记、机翼…）。
 * 如果每次都手写 `chapter >= k ? t(clock.local, ...) : 0`，很容易漏掉
 * 「chapter > k 时应恒为 1」这一支，于是那个元素在每一章都重播一次入场动画
 * ——画面像在抽筋，而且只有渲染出来才看得见（七集 × 五章，肉眼根本过不完）。
 *
 * 把这个语义固化成函数之后，就不可能写错：
 * - chapter < k   → 0（还没到）
 * - chapter === k → 本章前 frames 帧从 0 长到 1
 * - chapter > k   → 1（已经在了，不重播）
 */
export const since = (
  chapter: number,
  clock: ChapterClock,
  k: number,
  frames = 22,
): number => {
  if (chapter < k) return 0;
  if (chapter > k) return 1;
  return t(clock.local, 2, 2 + frames);
};

/* ------------------------------------------------------------------ */
/* 舞台                                                                */
/* ------------------------------------------------------------------ */

/**
 * 背景层：深色渐变 + 中心光晕 + 极淡网格。
 *
 * 网格的意义不是装饰：讲解图里「水平/垂直是否对齐」是重要信息
 * （比如飞机的攻角、火箭的轨迹），有网格观众才能判断「这个角度是斜的」。
 * 所以网格必须刚好可见——alpha 0.055，屏幕好的看得出，差的当没有。
 */
export const Stage: React.FC<{readonly palette: Palette; readonly frame: number}> = ({
  palette,
  frame,
}) => {
  const fps = 30;
  const drift = breathe(frame, fps, 0.02);

  return (
    <AbsoluteFill style={{backgroundColor: C.bgTop}}>
      <AbsoluteFill
        style={{
          background: `linear-gradient(168deg, ${C.bgTop} 0%, #0D1626 46%, ${C.bgBottom} 100%)`,
        }}
      />
      {/* 中心光晕：跟着主色走，给画面一个「视觉重量」的中心 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 62% 54% at 50% 44%, ${palette.glow} 0%, transparent 70%)`,
          opacity: 0.85 * drift,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(to right, ${C.edge} 1px, transparent 1px),
            linear-gradient(to bottom, ${C.edge} 1px, transparent 1px)`,
          backgroundSize: "96px 96px",
          opacity: 0.055,
        }}
      />
      {/* 四角压暗：把注意力收进中间 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 80% 70% at 50% 50%, transparent 40%, ${C.bgTop} 100%)`,
          opacity: 0.9,
        }}
      />
    </AbsoluteFill>
  );
};

/** 页眉：系列名 + 集号标题。整集常驻，给观众稳定的定位锚点 */
export const Header: React.FC<{
  readonly no: number;
  readonly title: string;
  readonly chapterTitle: string;
  /** 章节切换时用于重放入场动画的 key */
  readonly chapterKey: string;
  readonly frame: number;
  readonly palette: Palette;
}> = ({no, title, chapterTitle, chapterKey, frame, palette}) => {
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: SAFE.headerTop,
          left: SAFE.side,
          right: SAFE.side,
          display: "flex",
          alignItems: "baseline",
          gap: 18,
          fontFamily: FONT,
        }}
      >
        <span
          style={{
            fontSize: 26,
            fontWeight: 700,
            letterSpacing: 6,
            color: palette.accent,
            opacity: 0.95,
          }}
        >
          万物怎么运转
        </span>
        <span style={{fontSize: 24, color: C.inkFaint, letterSpacing: 2}}>第 {no} 集</span>
        <span style={{flex: 1}} />
        <span style={{fontSize: 28, fontWeight: 600, color: C.inkSoft, letterSpacing: 2}}>
          {title}
        </span>
      </div>

      {/* 章节小标题：左侧竖条 + 文字，位置固定在页眉下方 */}
      <ChapterTitle key={chapterKey} text={chapterTitle} frame={frame} palette={palette} />
    </>
  );
};

const ChapterTitle: React.FC<{
  readonly text: string;
  readonly frame: number;
  readonly palette: Palette;
}> = ({text, frame, palette}) => {
  // 本地帧从 0 开始：key 变化时组件重挂载，frame 归零，动画自动重放
  const appear = t(frame, 2, 16);

  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.headerTop + 46,
        left: SAFE.side,
        display: "flex",
        alignItems: "center",
        gap: 14,
        opacity: appear,
        translate: `${range(frame, 2, 18, -16, 0)}px 0px`,
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          width: 6,
          height: 34,
          borderRadius: 3,
          backgroundColor: palette.accent,
          boxShadow: `0 0 18px ${palette.accent}`,
        }}
      />
      <span style={{fontSize: 34, fontWeight: 700, color: C.ink, letterSpacing: 3}}>{text}</span>
    </div>
  );
};

/**
 * 示意图画布。
 *
 * 固定 1728×696 的 SVG 视口，坐标原点在左上角。
 * 所有图组件都画在这个坐标系里，于是「不压字幕、不出安全区」是结构保证：
 * 容器已经限定在 SAFE 的中间带，组件再怎么写也溢不出去。
 */
export const Plot: React.FC<{
  readonly children: React.ReactNode;
  readonly style?: React.CSSProperties;
}> = ({children, style}) => {
  const width = 1920 - SAFE.side * 2;
  const height = SAFE.contentBottom - SAFE.contentTop;

  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.contentTop,
        left: SAFE.side,
        width,
        height,
        ...style,
      }}
    >
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {children}
      </svg>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 图元：文字                                                          */
/* ------------------------------------------------------------------ */

/** 图内文字。默认居中，讲解图的标注几乎都是居中的 */
export const Txt: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly children: React.ReactNode;
  readonly size?: number;
  readonly color?: string;
  readonly weight?: number;
  readonly anchor?: "start" | "middle" | "end";
  readonly opacity?: number;
  readonly letter?: number;
  readonly mono?: boolean;
}> = ({
  x,
  y,
  children,
  size = 30,
  color = C.ink,
  weight = 600,
  anchor = "middle",
  opacity = 1,
  letter = 0,
  mono = false,
}) => (
  <text
    x={x}
    y={y}
    fill={color}
    fontFamily={mono ? '"SF Mono", "Menlo", monospace' : FONT}
    fontSize={size}
    fontWeight={weight}
    textAnchor={anchor}
    dominantBaseline="middle"
    opacity={opacity}
    letterSpacing={letter}
  >
    {children}
  </text>
);

/** 大号结论数字/算式 */
export const Big: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly children: React.ReactNode;
  readonly size?: number;
  readonly color?: string;
  readonly opacity?: number;
}> = ({x, y, children, size = 72, color = C.white, opacity = 1}) => (
  <Txt x={x} y={y} size={size} color={color} weight={800} opacity={opacity} letter={1}>
    {children}
  </Txt>
);

/* ------------------------------------------------------------------ */
/* 图元：箭头 / 流线                                                    */
/* ------------------------------------------------------------------ */

export type Pt = {readonly x: number; readonly y: number};

/**
 * 箭头。
 *
 * `dash` 的语义是「这条流是推演出来的、看不见的」——气流、引力、时间。
 * 实线表示「看得见的实体运动」。这条约定贯穿全系列，
 * 观众看两集就能直觉读懂，不需要每次都用文字解释虚线的意思。
 */
export const Arrow: React.FC<{
  readonly from: Pt;
  readonly to: Pt;
  readonly color: string;
  /** 0→1 的生长进度。用于「跟着旁白长出来」 */
  readonly progress?: number;
  readonly width?: number;
  readonly dash?: boolean;
  readonly opacity?: number;
  readonly head?: number;
  /** 弧线弯曲量（像素）。正值向法线一侧凸 */
  readonly bend?: number;
}> = ({
  from,
  to,
  color,
  progress = 1,
  width = 4,
  dash = false,
  opacity = 1,
  head = 15,
  bend = 0,
}) => {
  if (progress <= 0.001) return null;

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  // 垂直单位向量，用来给控制点施加弯曲
  const nx = -dy / len;
  const ny = dx / len;
  const cx = (from.x + to.x) / 2 + nx * bend;
  const cy = (from.y + to.y) / 2 + ny * bend;

  // 端点按 progress 沿二次贝塞尔推进
  const bez = (p: number): Pt => {
    const a = (1 - p) * (1 - p);
    const b = 2 * (1 - p) * p;
    const c = p * p;
    return {x: a * from.x + b * cx + c * to.x, y: a * from.y + b * cy + c * to.y};
  };
  const tip = bez(progress);
  // 箭头方向取端点附近的一小段切线，避免 progress 很小时方向乱跳
  const back = bez(Math.max(0, progress - 0.06));
  const angle = (Math.atan2(tip.y - back.y, tip.x - back.x) * 180) / Math.PI;

  const path =
    bend === 0
      ? `M ${from.x} ${from.y} L ${tip.x} ${tip.y}`
      : `M ${from.x} ${from.y} Q ${cx} ${cy} ${tip.x} ${tip.y}`;

  return (
    <g opacity={opacity}>
      <path
        d={path}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={dash ? "12 12" : undefined}
      />
      {progress > 0.06 && (
        <polygon
          points={`0,${-head * 0.62} ${head * 1.15},0 0,${head * 0.62}`}
          fill={color}
          transform={`translate(${tip.x} ${tip.y}) rotate(${angle})`}
        />
      )}
    </g>
  );
};

/**
 * 流线粒子：沿贝塞尔方向反复流动的小圆。
 * 用来表达「持续流动」（风、水流、气团），与 Arrow 的一次性生长区分开。
 */
export const Flow: React.FC<{
  readonly from: Pt;
  readonly to: Pt;
  readonly color: string;
  readonly frame: number;
  readonly count?: number;
  readonly speed?: number;
  readonly size?: number;
  readonly bend?: number;
  readonly opacity?: number;
  readonly spread?: number;
}> = ({
  from,
  to,
  color,
  frame,
  count = 3,
  speed = 42,
  size = 7,
  bend = 0,
  opacity = 1,
  spread = 0,
}) => {
  const dots = [];
  const nx = -(to.y - from.y);
  const ny = to.x - from.x;
  const nl = Math.hypot(nx, ny) || 1;

  for (let i = 0; i < count; i++) {
    // 每个粒子错开一个周期，形成连续的「流」
    const phase = (((frame / speed + i / count) % 1) + 1) % 1;
    const p = phase;
    const off = spread * Math.sin(i * 2.1 + frame / 60);
    const ox = (nx / nl) * off;
    const oy = (ny / nl) * off;

    const cx = (from.x + to.x) / 2 + (nx / nl) * bend;
    const cy = (from.y + to.y) / 2 + (ny / nl) * bend;
    const a = (1 - p) * (1 - p);
    const b = 2 * (1 - p) * p;
    const c = p * p;
    const x = a * from.x + b * cx + c * to.x + ox;
    const y = a * from.y + b * cy + c * to.y + oy;

    // 首尾淡出，避免粒子在起点/终点「凭空出现又消失」
    const fade = Math.min(1, Math.min(p, 1 - p) * 5);
    dots.push(<circle key={i} cx={x} cy={y} r={size} fill={color} opacity={fade * opacity} />);
  }
  return <g>{dots}</g>;
};

/* ------------------------------------------------------------------ */
/* 图元：面板与标注                                                    */
/* ------------------------------------------------------------------ */

/** 半透明圆角面板：装一段说明文字或一组图例 */
export const Panel: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly opacity?: number;
  readonly radius?: number;
  readonly strong?: boolean;
}> = ({x, y, width, height, opacity = 1, radius = 20, strong = false}) => (
  <rect
    x={x}
    y={y}
    width={width}
    height={height}
    rx={radius}
    fill={strong ? C.panelStrong : C.panel}
    stroke={C.edge}
    strokeWidth={1.5}
    opacity={opacity}
  />
);

/**
 * 标注引线：从图上某点拉一条折线到文字旁边。
 * 讲解图里「这个点是什么」必须靠引线，纯靠文字位置猜测会看错。
 */
export const Leader: React.FC<{
  readonly from: Pt;
  readonly to: Pt;
  readonly color?: string;
  readonly progress?: number;
  readonly opacity?: number;
}> = ({from, to, color = C.inkSoft, progress = 1, opacity = 0.7}) => {
  if (progress <= 0) return null;
  // 折线：先水平再斜，比直线更不容易压到图形
  const midX = from.x + (to.x - from.x) * 0.55;
  const path = `M ${from.x} ${from.y} L ${midX} ${from.y} L ${to.x} ${to.y}`;
  const len = Math.abs(midX - from.x) + Math.hypot(to.x - midX, to.y - from.y);

  return (
    <path
      d={path}
      stroke={color}
      strokeWidth={1.6}
      fill="none"
      opacity={opacity}
      strokeDasharray={len}
      strokeDashoffset={len * (1 - progress)}
    />
  );
};

/** 圆点标记：指定「看这里」 */
export const Dot: React.FC<{
  readonly at: Pt;
  readonly color: string;
  readonly radius?: number;
  readonly opacity?: number;
  /** 0→1 的脉冲进度，用于强调 */
  readonly pulse?: number;
}> = ({at, color, radius = 7, opacity = 1, pulse}) => (
  <g opacity={opacity}>
    {pulse !== undefined && pulse > 0 && (
      <circle
        cx={at.x}
        cy={at.y}
        r={radius + pulse * 26}
        fill="none"
        stroke={color}
        strokeWidth={2}
        opacity={(1 - pulse) * 0.55}
      />
    )}
    <circle cx={at.x} cy={at.y} r={radius} fill={color} />
  </g>
);

/**
 * 强调框：给图上的某个区域加一圈发光描边。
 * 讲解的核心动作是「把注意力引到这一块」，所以这个原语使用频率最高。
 */
export const Focus: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly color: string;
  readonly opacity?: number;
  readonly radius?: number;
}> = ({x, y, width, height, color, opacity = 1, radius = 24}) => (
  <g opacity={opacity}>
    <rect
      x={x - 10}
      y={y - 10}
      width={width + 20}
      height={height + 20}
      rx={radius}
      fill={color}
      opacity={0.09}
    />
    <rect
      x={x - 10}
      y={y - 10}
      width={width + 20}
      height={height + 20}
      rx={radius}
      fill="none"
      stroke={color}
      strokeWidth={2.5}
      opacity={0.85}
    />
  </g>
);

/** 当前帧（供子组件直接取） */
export const useFrame = useCurrentFrame;
