import React from "react";
import {interpolate} from "remotion";
import {C} from "../theme";
import type {DiagramProps} from "../ExplainEpisode";
import {reveal} from "../ExplainEpisode";
import {Arrow, Big, Dot, Focus, Leader, Panel, Txt, breathe, t} from "../viz";

/**
 * 第 1 集示意图：钟表
 *
 * ## 构图
 *
 * 全片只有一张图，左右两块，位置**永不改变**：
 *
 * ```
 *  ┌──────────────────┬─────────────────┐
 *  │  左侧「来源」舞台 │  右侧钟面（常驻） │
 *  │  日晷 / 摆 / 齿轮 │   三根针         │
 *  └──────────────────┴─────────────────┘
 * ```
 *
 * 为什么让钟面常驻：这一集要讲的是「节拍从哪来、怎么分给三根针」，
 * 如果每次讲到一个新机制就把钟面画一遍、位置换一次，观众就得反复重新定位。
 * 钟面固定不动，左侧舞台换内容——观众的眼睛只需要学一次地图，
 * 之后每次切换都在同一块区域找新东西，认知负担最低。
 *
 * 左侧舞台在四章里依次是：日晷 → 摆 → 齿轮组 → 读表图例。
 * 内容随章切换（用 key 重挂载触发入场动画），但**舞台框本身不动**。
 */

/** 钟面几何：右侧常驻 */
const CLOCK = {
  cx: 1338,
  cy: 358,
  r: 274,
} as const;

/**
 * 时钟角度 → 坐标。
 * 约定 0 度 = 12 点方向，角度顺时针增大（和真实钟表一致）。
 * 用 sin/cos 而不是在组件里各处手算，避免「12 点位置差 90 度」这类低级错误。
 */
const polar = (angleDeg: number, radius: number, cx: number = CLOCK.cx, cy: number = CLOCK.cy) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {x: cx + Math.cos(rad) * radius, y: cy + Math.sin(rad) * radius};
};

/** 本集固定的展示时刻：8 点 20 分。四章都停在这个时刻，方便反复对照 */
const SHOW_HOUR = 8;
const SHOW_MINUTE = 20;
const HOUR_ANGLE = ((SHOW_HOUR + SHOW_MINUTE / 60) / 12) * 360;
const MINUTE_ANGLE = (SHOW_MINUTE / 60) * 360;
/** 秒针停在 12 点，视觉上不抢戏 */
const SECOND_ANGLE = 0;

export const ClockDiagram: React.FC<DiagramProps> = ({chapter, frame, palette, clock}) => {
  const accent = palette.accent;

  // 钟面在前两章只是「预告」，压暗处理；第三章起成为主角
  const clockAlpha = interpolate(chapter, [0, 2], [0.22, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <>
      <StageFrame palette={palette} chapter={chapter} />

      {/* 左侧舞台内容：随章切换，key 变化触发重挂载 → 入场动画自动重放 */}
      <g key={`stage-${chapter}`}>
        {chapter === 0 && <Sundial frame={frame} palette={palette} clock={clock} />}
        {chapter === 1 && <Pendulum frame={frame} palette={palette} clock={clock} />}
        {chapter === 2 && <GearTrain frame={frame} palette={palette} clock={clock} />}
        {chapter === 3 && <ReadingGuide frame={frame} palette={palette} clock={clock} />}
      </g>

      <ClockFace
        alpha={clockAlpha}
        frame={frame}
        palette={palette}
        chapter={chapter}
        clock={clock}
      />

      {/* 箭头：左侧「来源」→ 右侧「钟面」。只在第一、二章出现，表明因果关系 */}
      {chapter <= 1 && (
        <Arrow
          from={{x: 900, y: 358}}
          to={{x: 1010, y: 358}}
          color={accent}
          width={3}
          dash
          opacity={0.5 * reveal(chapter, clock, chapter, 18)}
          progress={t(clock.local, 20, 44)}
          head={12}
          bend={-14}
        />
      )}

      {/* 第三章：齿轮 → 三根针，三根虚线箭头分叉 */}
      {chapter === 2 && <GearToHands frame={frame} palette={palette} clock={clock} />}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 左侧舞台的框                                                        */
/* ------------------------------------------------------------------ */

const STAGE = {x: 40, y: 96, w: 900, h: 556} as const;

const StageFrame: React.FC<{
  readonly palette: {readonly accent: string};
  readonly chapter: number;
}> = ({palette, chapter}) => (
  <g>
    <Panel
      x={STAGE.x}
      y={STAGE.y}
      width={STAGE.w}
      height={STAGE.h}
      radius={28}
      opacity={0.55}
    />
    {/* 顶部标签：说明这块区域在讲什么，四章各一个短标签 */}
    <Txt
      x={STAGE.x + 34}
      y={STAGE.y + 40}
      size={22}
      color={palette.accent}
      weight={700}
      anchor="start"
      letter={3}
      opacity={0.8}
    >
      {["来源 · 影子", "来源 · 摆动", "来源 · 传动", "读法"][chapter] ?? ""}
    </Txt>
  </g>
);

/* ------------------------------------------------------------------ */
/* 第一章：日晷                                                        */
/* ------------------------------------------------------------------ */

/** 日晷圆盘的圆心与半径 */
const DIAL = {cx: 490, cy: 470, r: 232} as const;

const Sundial: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({palette, clock}) => {
  const {cx, cy, r} = DIAL;

  // 太阳沿天空弧从「东」（左）走到「西」（右）。
  // 用旁白进度驱动而不是独立计时器：讲到「影子往西边挪」时太阳必须真的在挪。
  const sweepStart = clock.atLine(3);
  const sweepEnd = clock.endLine(4);
  const sunP = t(clock.local, sweepStart, sweepEnd);

  // 太阳角度：180°（左）→ 0°（右），走天顶
  const sunAngle = 180 - sunP * 180;
  const sunPos = {
    x: cx + Math.cos((sunAngle * Math.PI) / 180) * 300,
    y: cy - Math.sin((sunAngle * Math.PI) / 180) * 300,
  };

  // 影子方向与太阳相反：上午影子指西（右），正午最短，下午指东（左）
  const shadowLen = 150 + (1 - Math.sin((sunAngle * Math.PI) / 180)) * 190;
  const shadowAngle = sunAngle + 180;
  const shadowEnd = {
    x: cx + Math.cos((shadowAngle * Math.PI) / 180) * shadowLen,
    y: cy - Math.sin((shadowAngle * Math.PI) / 180) * shadowLen * 0.32,
  };

  const dialIn = t(clock.local, 2, 22);
  const gnomonIn = t(clock.local, clock.atLine(5), clock.atLine(5) + 18);

  return (
    <g>
      {/* 地平线 */}
      <line
        x1={STAGE.x + 30}
        y1={cy}
        x2={STAGE.x + STAGE.w - 30}
        y2={cy}
        stroke={C.edge}
        strokeWidth={2}
        opacity={dialIn}
      />

      {/* 刻度盘：12 个时辰刻线，表示影子扫过的整圈 */}
      <g opacity={dialIn * 0.75}>
        {Array.from({length: 13}).map((_, i) => {
          const a = 150 + (i / 12) * -120; // 从左（晨）扫到右（昏）
          const p1 = {x: cx + Math.cos((a * Math.PI) / 180) * (r * 0.94), y: cy - Math.sin((a * Math.PI) / 180) * (r * 0.3)};
          const p2 = {x: cx + Math.cos((a * Math.PI) / 180) * r, y: cy - Math.sin((a * Math.PI) / 180) * (r * 0.32)};
          return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={C.inkFaint} strokeWidth={2} />;
        })}
      </g>

      {/* 影子：从棍子底部延伸出去的一条粗线 */}
      <line
        x1={cx}
        y1={cy}
        x2={shadowEnd.x}
        y2={shadowEnd.y}
        stroke={C.inkFaint}
        strokeWidth={13}
        strokeLinecap="round"
        opacity={0.5 * dialIn}
      />

      {/* 影子尖端的圆点：讲解「影子尖走到哪」时是视觉锚点 */}
      <Dot at={shadowEnd} color={palette.accent2} radius={8} opacity={dialIn} />

      {/* 棍子（晷针）。竖直插在地上 */}
      <line
        x1={cx}
        y1={cy}
        x2={cx}
        y2={cy - 196 * gnomonIn}
        stroke={C.ink}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <Txt x={cx} y={cy - 214} size={24} color={C.inkSoft} opacity={gnomonIn}>
        一根棍子
      </Txt>

      {/* 太阳 */}
      <g opacity={dialIn}>
        <circle cx={sunPos.x} cy={sunPos.y} r={26} fill={palette.accent2} opacity={0.28} />
        <circle cx={sunPos.x} cy={sunPos.y} r={15} fill={palette.accent2} />
      </g>

      {/* 东 / 西 标注：建立「影子为什么会动」的方向感 */}
      <Txt x={STAGE.x + 70} y={cy - 16} size={24} color={C.inkFaint} anchor="start" opacity={dialIn}>
        东
      </Txt>
      <Txt x={STAGE.x + STAGE.w - 70} y={cy - 16} size={24} color={C.inkFaint} anchor="end" opacity={dialIn}>
        西
      </Txt>

      {/* 结论标签：讲到最后一句时才出现 */}
      <g opacity={t(clock.local, clock.atLine(5) + 10, clock.atLine(5) + 34)}>
        <Panel
          x={STAGE.x + 210}
          y={STAGE.y + STAGE.h - 84}
          width={480}
          height={52}
          radius={26}
          strong
        />
        <Txt x={STAGE.x + 450} y={STAGE.y + STAGE.h - 57} size={26} color={palette.accent}>
          最早的钟 = 一根棍子
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第二章：摆                                                          */
/* ------------------------------------------------------------------ */

const PIVOT = {x: 490, y: 190} as const;
const ARM = 292;
const SWING = 21; // 摆幅（度）

const Pendulum: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 22);

  // 摆角 = 幅度 × cos(相位)。周期 1.6 秒，接近真实秒摆的视觉节奏
  const periodFrames = 1.6 * 30;
  const angle = SWING * Math.cos((clock.local / periodFrames) * Math.PI * 2);
  const rad = (angle * Math.PI) / 180;
  const bob = {x: PIVOT.x + Math.sin(rad) * ARM, y: PIVOT.y + Math.cos(rad) * ARM};

  // 摆动轨迹弧线
  const arcPts = [];
  for (let i = 0; i <= 24; i++) {
    const a = ((-SWING + (i / 24) * SWING * 2) * Math.PI) / 180;
    arcPts.push(`${PIVOT.x + Math.sin(a) * ARM},${PIVOT.y + Math.cos(a) * ARM}`);
  }

  // 「来回一次」的指示：讲第 3 句时高亮一个完整周期
  const beatIn = t(clock.local, clock.atLine(2) + 8, clock.atLine(2) + 30);
  // 「幅度不大」的注释：讲第 4 句时出现
  const amplitudeIn = t(clock.local, clock.atLine(3) + 6, clock.atLine(3) + 26);
  const conclusionIn = t(clock.local, clock.atLine(4) + 8, clock.atLine(4) + 32);

  return (
    <g>
      {/* 摆杆 */}
      <line
        x1={PIVOT.x}
        y1={PIVOT.y}
        x2={bob.x}
        y2={bob.y}
        stroke={C.ink}
        strokeWidth={5}
        strokeLinecap="round"
        opacity={inP}
      />
      {/* 摆锤 */}
      <circle cx={bob.x} cy={bob.y} r={30} fill={palette.accent} opacity={inP} />
      <circle cx={bob.x} cy={bob.y} r={46} fill={palette.accent} opacity={inP * 0.14} />

      {/* 支点 */}
      <circle cx={PIVOT.x} cy={PIVOT.y} r={9} fill={C.inkSoft} opacity={inP} />
      <Txt x={PIVOT.x} y={PIVOT.y - 30} size={22} color={C.inkFaint} opacity={inP}>
        固定支点
      </Txt>

      {/* 轨迹弧 */}
      <polyline
        points={arcPts.join(" ")}
        fill="none"
        stroke={C.inkFaint}
        strokeWidth={2}
        strokeDasharray="8 10"
        opacity={inP * 0.55}
      />

      {/* 一个完整来回的标注：两根竖向虚线夹住最左最右 */}
      <g opacity={beatIn * 0.9}>
        {[-SWING, SWING].map((a, i) => {
          const r2 = (a * Math.PI) / 180;
          const x = PIVOT.x + Math.sin(r2) * (ARM + 52);
          return (
            <line
              key={i}
              x1={x}
              y1={PIVOT.y + 40}
              x2={x}
              y2={PIVOT.y + ARM + 46}
              stroke={palette.accent2}
              strokeWidth={2}
              strokeDasharray="7 9"
            />
          );
        })}
        <Arrow
          from={{x: PIVOT.x - 116, y: PIVOT.y + ARM + 78}}
          to={{x: PIVOT.x + 116, y: PIVOT.y + ARM + 78}}
          color={palette.accent2}
          width={2.5}
          head={11}
          opacity={0.85}
        />
        <Txt x={PIVOT.x} y={PIVOT.y + ARM + 108} size={24} color={palette.accent2}>
          一次来回，时间一样长
        </Txt>
      </g>

      {/* 幅度注释 */}
      <g opacity={amplitudeIn}>
        <Leader
          from={{x: PIVOT.x + Math.sin((SWING * Math.PI) / 180) * ARM, y: PIVOT.y + Math.cos((SWING * Math.PI) / 180) * ARM}}
          to={{x: STAGE.x + STAGE.w - 40, y: PIVOT.y + 96}}
          color={C.inkSoft}
        />
        <Txt x={STAGE.x + STAGE.w - 40} y={PIVOT.y + 88} size={22} color={C.inkSoft} anchor="end">
          摆幅小 → 更准确
        </Txt>
      </g>

      {/* 结论 */}
      <g opacity={conclusionIn}>
        <Panel x={STAGE.x + 150} y={STAGE.y + STAGE.h - 86} width={600} height={54} radius={27} strong />
        <Txt x={STAGE.x + 450} y={STAGE.y + STAGE.h - 58} size={26} color={palette.accent}>
          找到永远不变的节拍
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第三章：齿轮传动                                                    */
/* ------------------------------------------------------------------ */

/** 画一个齿轮：齿数由 teeth 决定，angle 为当前旋转角 */
const Gear: React.FC<{
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly teeth: number;
  readonly angle: number;
  readonly color: string;
  readonly opacity?: number;
  readonly filled?: boolean;
}> = ({cx, cy, r, teeth, angle, color, opacity = 1, filled = false}) => {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = angle + i * step;
    // 每个齿：外半径 → 内半径，形成梯形齿廓
    const outer = r;
    const inner = r * 0.87;
    const s = step * 0.5;
    pts.push(`${cx + Math.cos(a - s * 0.55) * inner},${cy + Math.sin(a - s * 0.55) * inner}`);
    pts.push(`${cx + Math.cos(a - s * 0.28) * outer},${cy + Math.sin(a - s * 0.28) * outer}`);
    pts.push(`${cx + Math.cos(a + s * 0.28) * outer},${cy + Math.sin(a + s * 0.28) * outer}`);
    pts.push(`${cx + Math.cos(a + s * 0.55) * inner},${cy + Math.sin(a + s * 0.55) * inner}`);
  }
  return (
    <g opacity={opacity}>
      <polygon points={pts.join(" ")} fill={filled ? color : "none"} fillOpacity={0.16} stroke={color} strokeWidth={2.4} strokeLinejoin="round" />
      <circle cx={cx} cy={cy} r={r * 0.16} fill={color} opacity={0.85} />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="none" stroke={color} strokeWidth={1.2} opacity={0.25} />
    </g>
  );
};

const GearTrain: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({frame, palette, clock}) => {
  const inP = t(clock.local, 2, 24);

  /*
   * 三级减速齿轮的几何。
   *
   * 关键约束：**齿数必须与半径成正比**（这里比例固定为 1 齿 ≈ 5.6px），
   * 这样两个齿轮才会在外缘正确「咬合」，画面上看起来才是真齿轮。
   * 而角速度与半径成反比，于是半径越大转得越慢——这正是钟表里
   * 「秒轴快速转、时轴慢速转」的实现方式。
   *
   * 三档半径 56 → 112 → 168，即每级减速约 2 倍、1.5 倍。
   * 真实钟表是 60 倍、12 倍，但那样画出来大齿轮会超出画面；
   * 这里用「可见的减速」表达概念，具体倍数靠旁白说明，不靠画面比例。
   */
  const R1 = 56;
  const R2 = 112;
  const R3 = 168;
  const teethOf = (r: number) => Math.round(r / 5.6);

  // 中心距 = 两半径之和，保证齿与齿刚好啮合
  const g1 = {cx: 186, cy: 392, r: R1, teeth: teethOf(R1)};
  const g2 = {cx: g1.cx + R1 + R2, cy: 392, r: R2, teeth: teethOf(R2)};
  const g3 = {cx: g2.cx + R2 + R3, cy: 392, r: R3, teeth: teethOf(R3)};

  // 转速：与半径成反比。相邻齿轮转向相反（真实的啮合关系）
  const baseAngle = frame * 0.09;
  const speed1 = 1;
  const speed2 = -speed1 * (R1 / R2);
  const speed3 = -speed2 * (R2 / R3);

  const labelIn = t(clock.local, clock.atLine(6) + 10, clock.atLine(6) + 32);

  /** 齿轮下方标签的 y：统一放在「大齿轮底边」之下，避免三个标签高低不齐 */
  const labelY = 392 + R3 + 26;

  return (
    <g>
      <Gear cx={g1.cx} cy={g1.cy} r={g1.r} teeth={g1.teeth} angle={baseAngle * speed1} color={palette.accent} opacity={inP} />
      <Gear cx={g2.cx} cy={g2.cy} r={g2.r} teeth={g2.teeth} angle={baseAngle * speed2 + 0.09} color={C.inkSoft} opacity={inP} />
      <Gear cx={g3.cx} cy={g3.cy} r={g3.r} teeth={g3.teeth} angle={baseAngle * speed3 + 0.05} color={palette.accent2} opacity={inP} />

      {/* 三个齿轮各自驱动哪根针。颜色与钟面指针严格一致，这是唯一的图例 */}
      {[
        {g: g1, label: "秒针", color: palette.accent},
        {g: g2, label: "分针", color: C.inkSoft},
        {g: g3, label: "时针", color: palette.accent2},
      ].map(({g, label, color}) => (
        <g key={label} opacity={inP}>
          {/* 从齿轮中心往下的短引线，避免标签和小齿轮对不齐 */}
          <line
            x1={g.cx}
            y1={g.cy + g.r + 4}
            x2={g.cx}
            y2={labelY - 18}
            stroke={color}
            strokeWidth={1.4}
            opacity={0.4}
            strokeDasharray="4 5"
          />
          <Txt x={g.cx} y={labelY} size={25} color={color} weight={700}>
            {label}
          </Txt>
        </g>
      ))}

      {/* 转速递减提示：每个齿轮外圈的弧长差别直接体现「转得越来越慢」 */}
      <g opacity={labelIn * 0.95}>
        {[
          {g: g1, span: 300},
          {g: g2, span: 150},
          {g: g3, span: 74},
        ].map(({g, span}, i) => (
          <Arrow
            key={i}
            from={polar(-90, g.r + 18, g.cx, g.cy)}
            to={polar(-90 + span, g.r + 18, g.cx, g.cy)}
            color={C.inkFaint}
            width={2}
            head={9}
            opacity={0.7}
          />
        ))}
        <Txt x={STAGE.x + STAGE.w / 2} y={STAGE.y + STAGE.h - 40} size={23} color={C.inkSoft}>
          每咬合一次，转速就降一档
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第三章：齿轮 → 三根针的连线                                          */
/* ------------------------------------------------------------------ */

const GearToHands: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({palette, clock}) => {
  // 最后一句话说到「被齿轮传到了三个不同的速度上」时，三条虚线同时伸向钟面。
  // 起点取该句开口后 14 帧（等语音先把主谓说完），终点取该句结束。
  const from = clock.atLine(6) + 14;
  const to = Math.max(from + 12, clock.endLine(6));
  const p = t(clock.local, from, to);
  if (p <= 0) return null;

  const targets = [
    {y: CLOCK.cy - 96, color: palette.accent},
    {y: CLOCK.cy - 30, color: C.inkSoft},
    {y: CLOCK.cy + 40, color: palette.accent2},
  ];

  return (
    <g>
      {targets.map((tgt, i) => (
        <Arrow
          key={i}
          from={{x: 962, y: 400 + (i - 1) * 26}}
          to={{x: CLOCK.cx - CLOCK.r - 34, y: tgt.y}}
          color={tgt.color}
          width={2.2}
          dash
          head={10}
          progress={p}
          bend={-8 * (i - 1)}
          opacity={0.7}
        />
      ))}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第四章：读表图例                                                    */
/* ------------------------------------------------------------------ */

const ReadingGuide: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({palette, clock}) => {
  const rowIn = (i: number) => t(clock.local, clock.atLine(Math.min(i * 2, 6)) + 6, clock.atLine(Math.min(i * 2, 6)) + 26);

  const rows = [
    {
      v: "时针",
      desc: "走一格 = 一小时",
      color: palette.accent2,
      width: 10,
      len: 44,
      speed: "慢",
    },
    {
      v: "分针",
      desc: "走一格 = 一分",
      color: palette.accent,
      width: 6,
      len: 68,
      speed: "快",
    },
  ];

  /*
   * 纵向排布（相对于 STAGE 的 y=96，总高 556，底边 652）：
   *   行 1 面板 180~292 · 行 2 面板 310~422 · 读数标签 480 · 大字 545 · 警示 612
   * 留 40px 余量到底边，避免字体渲染差异导致压边。
   */
  return (
    <g>
      {rows.map((row, i) => {
        const y = 226 + i * 130;
        const o = rowIn(i);
        return (
          <g key={row.v} opacity={o} transform={`translate(0 ${(1 - o) * 14})`}>
            <Panel x={STAGE.x + 40} y={y - 46} width={STAGE.w - 80} height={112} radius={20} />
            {/* 针的样子：长短粗细直接对应钟面上的两根针，观众靠形状就能对上 */}
            <line
              x1={STAGE.x + 96}
              y1={y + 20}
              x2={STAGE.x + 96}
              y2={y + 20 - row.len}
              stroke={row.color}
              strokeWidth={row.width}
              strokeLinecap="round"
            />
            <Txt x={STAGE.x + 156} y={y} size={34} color={row.color} weight={800} anchor="start">
              {row.v}
            </Txt>
            <Txt x={STAGE.x + 156} y={y + 34} size={23} color={C.inkSoft} weight={500} anchor="start">
              {row.desc}
            </Txt>
            <Txt x={STAGE.x + STAGE.w - 74} y={y + 8} size={22} color={C.inkFaint} anchor="end">
              {row.speed}
            </Txt>
          </g>
        );
      })}

      {/* 最终读数 */}
      <g opacity={t(clock.local, clock.atLine(3) + 6, clock.atLine(3) + 30)}>
        <Txt x={STAGE.x + STAGE.w / 2} y={482} size={23} color={C.inkSoft} letter={4}>
          现在是
        </Txt>
        <Big x={STAGE.x + STAGE.w / 2} y={546} size={82} color={palette.accent}>
          8:20
        </Big>
      </g>

      {/* 常见错误：两根针看反。讲第 6 句时出现 */}
      <g opacity={t(clock.local, clock.atLine(5) + 8, clock.atLine(5) + 28)}>
        <Txt x={STAGE.x + STAGE.w / 2} y={614} size={22} color={C.warn} weight={600}>
          看反两根针 → 会读成 4:40
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 右侧：常驻钟面                                                      */
/* ------------------------------------------------------------------ */

const ClockFace: React.FC<{
  readonly alpha: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string; readonly glow: string};
  readonly chapter: number;
  readonly clock: import("../viz").ChapterClock;
}> = ({alpha, frame, palette, chapter, clock}) => {
  const {cx, cy, r} = CLOCK;
  const pulsate = breathe(frame, 30, 0.014);

  // 第三章：讲「秒针一圈 = 分针一格」时，画出秒针扫过的整圈弧
  const secondArc = t(clock.local, clock.atLine(2) + 6, clock.atLine(2) + 34);
  // 讲「分针一圈 = 时针一大格」时，画分针整圈弧
  const minuteArc = t(clock.local, clock.atLine(4) + 6, clock.atLine(4) + 34);
  // 「一格」的高亮：秒针扫完后的那一小格分针刻度
  const tickFocus = t(clock.local, clock.atLine(3) + 2, clock.atLine(3) + 18);

  return (
    <g opacity={alpha}>
      {/* 外圈光晕 */}
      <circle cx={cx} cy={cy} r={r + 26} fill={palette.glow} opacity={0.7 * pulsate} />
      {/* 表盘 */}
      <circle cx={cx} cy={cy} r={r} fill="rgba(10, 17, 32, 0.55)" stroke={C.edge} strokeWidth={2} />
      <circle cx={cx} cy={cy} r={r - 14} fill="none" stroke={C.edge} strokeWidth={1} opacity={0.5} />

      {/* 60 条分刻度，每 5 条一个长刻度（小时） */}
      {Array.from({length: 60}).map((_, i) => {
        const isHour = i % 5 === 0;
        const a = i * 6;
        const p1 = polar(a, r - (isHour ? 30 : 18));
        const p2 = polar(a, r - 8);
        return (
          <line
            key={i}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={isHour ? C.ink : C.inkFaint}
            strokeWidth={isHour ? 3.4 : 1.6}
            opacity={isHour ? 0.9 : 0.5}
            strokeLinecap="round"
          />
        );
      })}

      {/* 数字 1-12 */}
      {Array.from({length: 12}).map((_, i) => {
        const n = i + 1;
        const p = polar(n * 30, r - 66);
        return (
          <Txt key={n} x={p.x} y={p.y} size={34} color={C.inkSoft} weight={700}>
            {n}
          </Txt>
        );
      })}

      {/* 秒针整圈弧：只在第三章出现，颜色用主色，明确「这一圈等于一分钟」 */}
      {secondArc > 0 && (
        <circle
          cx={cx}
          cy={cy}
          r={r - 40}
          fill="none"
          stroke={palette.accent}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * (r - 40)}
          strokeDashoffset={2 * Math.PI * (r - 40) * (1 - secondArc)}
          transform={`rotate(-90 ${cx} ${cy})`}
          opacity={0.65}
        />
      )}

      {/* 分针整圈弧 */}
      {minuteArc > 0 && (
        <circle
          cx={cx}
          cy={cy}
          r={r - 62}
          fill="none"
          stroke={palette.accent2}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * (r - 62)}
          strokeDashoffset={2 * Math.PI * (r - 62) * (1 - minuteArc)}
          transform={`rotate(-90 ${cx} ${cy})`}
          opacity={0.5}
        />
      )}

      {/* 三根针。用 polygon 画指针形状（根部略宽），比直线更像真表 */}
      <Hand angle={HOUR_ANGLE} length={r * 0.5} width={13} color={palette.accent2} dim={chapter === 3 ? 1 : 0.85} />
      <Hand angle={MINUTE_ANGLE} length={r * 0.72} width={8} color={palette.accent} dim={chapter === 3 ? 1 : 0.85} />
      <Hand angle={SECOND_ANGLE} length={r * 0.8} width={2.6} color={C.inkSoft} dim={0.6} />

      {/* 中心轴 */}
      <circle cx={cx} cy={cy} r={9} fill={C.ink} />
      <circle cx={cx} cy={cy} r={3.5} fill={C.bgTop} />

      {/* 第四章：两根针的聚焦圈 + 引线，讲「先看短的」时用 */}
      {chapter === 3 && (
        <>
          <Focus
            x={cx - 120}
            y={cy - 120}
            width={240}
            height={240}
            color={palette.accent2}
            radius={999}
            opacity={t(clock.local, clock.atLine(0) + 4, clock.atLine(0) + 22) * 0.8}
          />
          {/* 分针所指的那一小格刻度：第三章结尾强调「一格」，第四章用来解释 20 分 */}
          <g opacity={tickFocus}>
            <circle
              cx={polar(MINUTE_ANGLE, r - 24).x}
              cy={polar(MINUTE_ANGLE, r - 24).y}
              r={16}
              fill="none"
              stroke={palette.accent}
              strokeWidth={3}
            />
          </g>
        </>
      )}

      {/* 表盘下方的说明（只在第二、三章出现，解释指针速度关系） */}
      {chapter === 2 && (
        <g opacity={t(clock.local, clock.atLine(3) + 6, clock.atLine(3) + 26)}>
          <Txt x={cx} y={cy + r + 46} size={26} color={palette.accent}>
            秒针一圈 = 1 分钟
          </Txt>
        </g>
      )}
    </g>
  );
};

/** 一根指针：从圆心指向 angle 方向 */
const Hand: React.FC<{
  readonly angle: number;
  readonly length: number;
  readonly width: number;
  readonly color: string;
  readonly dim?: number;
}> = ({angle, length, width, color, dim = 1}) => {
  const tip = polar(angle, length);
  // 尾部反向伸出一点，像真实指针
  const tail = polar(angle + 180, length * 0.16);
  const ax = polar(angle + 90, width / 2);
  const bx = polar(angle - 90, width / 2);

  return (
    <polygon
      points={`${tip.x},${tip.y} ${ax.x},${ax.y} ${tail.x},${tail.y} ${bx.x},${bx.y}`}
      fill={color}
      opacity={dim}
    />
  );
};
