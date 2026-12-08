import React from "react";
import {C} from "../theme";
import type {DiagramProps} from "../ExplainEpisode";
import {Arrow, Big, Panel, Txt, range, since, t} from "../viz";

/**
 * 第 5 集示意图：飞机
 *
 * ## 构图：机翼剖面居中，四周留出气流
 *
 * ```
 *  ┌───────────────────────────────────────┐
 *  │        流线（从左侧进入，右侧离开）        │
 *  │         ╭────╮                        │
 *  │    ────▶│ 机翼 │────▶  偏折的下洗气流      │
 *  │         ╰────╯                        │
 *  │   右下角：四种力的平衡图                  │
 *  └───────────────────────────────────────┘
 * ```
 *
 * ## 为什么流线必须真的被"折"下去
 *
 * 这一集讲的是「机翼把空气往下推」。如果流线画成直线穿过机翼，
 * 观众看到的和听到的完全相反，讲得再对也没用。
 *
 * 所以流线的路径用真实的偏折计算：进入时水平，经过机翼时贴着上表面弯曲，
 * 离开时明显朝下。这条「看得见的折角」就是全片最重要的一个视觉证据。
 *
 * ## 攻角可调
 *
 * 第四章讲迎角，机翼会真的转。转到超过临界角后，上表面的流线断裂成涡，
 * 升力曲线同时掉下去——「失速」这个抽象概念变成两个同时发生的画面事件。
 */

/** 机翼剖面几何。用参数化的翼型：前缘圆弧 + 上表面拱起 + 尖后缘 */
const WING = {
  cx: 900,
  cy: 400,
  chord: 460,
  /** 厚度比：最大厚度 / 弦长 */
  thickness: 0.13,
  /** 弯度：上表面比下表面拱起多少（相对弦长） */
  camber: 0.062,
} as const;

/**
 * 翼型上表面 y 偏移（相对弦线）。
 * 用 NACA 四位数翼型的简化公式：上表面 = 厚度分布 + 弯度线。
 */
const upperSurface = (u: number): number => {
  const {thickness: tk, camber: cm} = WING;
  // 厚度分布（NACA 0009 简化）
  const yt =
    (tk / 0.2) *
    (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4);
  // 弯度线
  const yc = cm * 4 * u * (1 - u);
  return -(yt + yc) * WING.chord; // 负号：屏幕坐标向上为负
};

/** 翼型下表面 y 偏移 */
const lowerSurface = (u: number): number => {
  const {thickness: tk, camber: cm} = WING;
  const yt =
    (tk / 0.2) *
    (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4);
  // 下表面：减去厚度，但仍带一点弯度
  const yc = cm * 4 * u * (1 - u);
  return yt - yc * 0.4 + 0; // 正值：屏幕坐标向下
};

/** 生成翼型闭合路径 */
const wingPath = (angleDeg: number): string => {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const {cx, cy, chord} = WING;

  // 局部坐标 (x, y) → 旋转后 → 屏幕坐标
  const toScreen = (u: number, dy: number) => {
    const lx = (u - 0.5) * chord;
    const ly = dy;
    return {
      x: cx + lx * cos - ly * sin,
      y: cy + lx * sin + ly * cos,
    };
  };

  const upper: string[] = [];
  const lower: string[] = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const pu = toScreen(u, upperSurface(u));
    upper.push(`${pu.x},${pu.y}`);
  }
  for (let i = N; i >= 0; i--) {
    const u = i / N;
    const pl = toScreen(u, lowerSurface(u));
    lower.push(`${pl.x},${pl.y}`);
  }
  return `${upper.join(" ")} ${lower.join(" ")}`;
};

/**
 * 流线轨迹。
 *
 * 三条关键处理：
 * 1. 机翼前方（u < 0）完全水平；
 * 2. 经过机翼时，按「到上表面的距离」向弯曲表面靠拢；
 * 3. 机翼后方，气流被明显往下偏（下洗），偏折量随迎角增大。
 *
 * 第三条是「升力」的直接视觉证据，绝对不能省。
 */
const streamline = (
  offset: number,
  angleDeg: number,
  phase: number,
  stalled: boolean,
): {x: number; y: number}[] => {
  const rad = (angleDeg * Math.PI) / 180;
  const pts: {x: number; y: number}[] = [];
  const {cx, cy, chord} = WING;

  for (let i = 0; i <= 44; i++) {
    const p = i / 44;
    // 沿弦向的归一化位置：从 -0.7（前）到 1.9（后）
    const u = -0.7 + p * 2.6;
    const baseX = cx + (u - 0.5) * chord;
    // 基准高度：offset 决定这条流线离机翼多远
    let dy = offset * chord * 0.42;

    if (u > -0.15 && u < 1.15) {
      // 在机翼附近：向上表面靠拢。靠得越近，弯得越厉害
      const surf = upperSurface(Math.min(1, Math.max(0, u)));
      const closeness = Math.exp(-Math.abs(offset) * 0.9);
      dy = dy * (1 - closeness * 0.75) + surf * closeness * 0.95;

      // 失速：上表面的流线在机翼中后段开始脱离
      if (stalled && offset < 0.5 && u > 0.25) {
        const sep = (u - 0.25) / 0.9;
        dy -= sep * chord * 0.16 * Math.sin(phase * 2.4 + u * 9);
      }
    } else if (u >= 1.15) {
      // 机翼之后：下洗。偏折量随迎角增大
      const wash = (u - 1.15) * Math.tan(rad) * 0.85;
      dy += wash * chord;
      // 失速时尾部气流更乱
      if (stalled && offset < 0.5) {
        dy += Math.sin(phase * 3.1 + u * 7) * chord * 0.04 * (u - 1.15);
      }
    }

    // 旋转到迎角坐标系
    const lx = baseX - cx;
    pts.push({
      x: cx + lx * Math.cos(rad) - dy * Math.sin(rad),
      y: cy + lx * Math.sin(rad) + dy * Math.cos(rad),
    });
  }
  return pts;
};

export const FlightDiagram: React.FC<DiagramProps> = ({chapter, frame, palette, clock}) => {
  return (
    <>
      <StreamField chapter={chapter} frame={frame} palette={palette} clock={clock} />
      <Wing chapter={chapter} frame={frame} palette={palette} clock={clock} />

      <g key={`card-${chapter}`}>
        {chapter === 0 && <CardWeight palette={palette} clock={clock} frame={frame} />}
        {chapter === 1 && <CardDeflect palette={palette} clock={clock} frame={frame} />}
        {chapter === 2 && <CardPressure palette={palette} clock={clock} frame={frame} />}
        {chapter === 3 && <CardAngle palette={palette} clock={clock} frame={frame} />}
        {chapter === 4 && <CardForces palette={palette} clock={clock} frame={frame} />}
      </g>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 流场                                                                */
/* ------------------------------------------------------------------ */

const StreamField: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, frame, palette, clock}) => {
  // 第 2 章（机翼对空气做了什么）起流线才出现；之前只有一架飞机的剪影
  const inP = chapter >= 1 ? t(clock.local, 0, 26) : 0;
  if (inP <= 0) return null;

  // 迎角：第四章随旁白增大，直到失速
  const angleTarget =
    chapter === 3
      ? range(clock.local, clock.atLine(3) + 6, clock.atLine(5) + 30, 2, 21)
      : chapter >= 4
        ? 8
        : 4;

  const stalled = chapter === 3 && clock.local > clock.atLine(5) + 26;

  // 11 条流线，offset 从 -1（下方）到 +1（上方）
  const offsets = Array.from({length: 11}).map((_, i) => -1 + (i / 10) * 2);

  return (
    <g opacity={inP}>
      {/* 流线 */}
      {offsets.map((off, i) => {
        const pts = streamline(off, angleTarget, frame / 30, stalled);
        const d = pts.map((p, j) => `${j === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
        // 靠近机翼的流线更亮：视觉上强调「贴身的这几条」
        const near = 1 - Math.abs(off) * 0.62;
        return (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={palette.accent}
            strokeWidth={1.2 + near * 1.4}
            opacity={0.18 + near * 0.5}
            strokeLinecap="round"
          />
        );
      })}

      {/* 流线上的粒子：让「空气在流」这件事可感 */}
      {[-0.75, -0.25, 0.25, 0.75].map((off, i) => {
        const pts = streamline(off, angleTarget, frame / 30, stalled);
        const phase = ((frame / 96 + i * 0.25) % 1 + 1) % 1;
        const idx = Math.min(pts.length - 1, Math.floor(phase * pts.length));
        const p = pts[idx];
        return <circle key={i} cx={p.x} cy={p.y} r={4} fill={palette.accent} opacity={0.85} />;
      })}

      {/* 「往下推」的提示：机翼后方一股明显的下洗箭头 */}
      {chapter >= 1 && (
        <g opacity={since(chapter, clock, 1, 26)}>
          <Arrow
            from={{x: WING.cx + WING.chord * 0.9, y: WING.cy + 10}}
            to={{
              x: WING.cx + WING.chord * 1.5,
              y: WING.cy + 10 + WING.chord * 0.34,
            }}
            color={palette.accent2}
            width={4}
            head={15}
            progress={t(clock.local, clock.atLine(2) + 10, clock.atLine(2) + 40)}
          />
          <Txt
            x={WING.cx + WING.chord * 1.28}
            y={WING.cy + WING.chord * 0.46}
            size={21}
            color={palette.accent2}
            weight={700}
          >
            空气被推向下
          </Txt>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 机翼                                                                */
/* ------------------------------------------------------------------ */

const Wing: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, frame, palette, clock}) => {
  // 第一章先给一个完整飞机剪影（观众需要先知道"这是个飞机"）；
  // 第二章起切成机翼剖面。
  const planeAlpha = chapter === 0 ? 1 : 0;
  const wingAlpha = chapter >= 1 ? 1 : 0;

  const angle =
    chapter === 3
      ? range(clock.local, clock.atLine(3) + 6, clock.atLine(5) + 30, 2, 21)
      : chapter >= 4
        ? 8
        : 4;

  // 升力箭头：随迎角变化，第 4 章失速时掉下去
  const liftScale =
    chapter === 3
      ? clock.local < clock.atLine(5) + 26
        ? range(angle, 2, 21, 0.5, 1.35)
        : range(clock.local, clock.atLine(5) + 26, clock.atLine(5) + 60, 1.35, 0.42)
      : 0.85;

  return (
    <g>
      {/* 飞机剪影（第一章） */}
      {planeAlpha > 0 && (
        <g opacity={planeAlpha}>
          <PlaneSilhouette frame={frame} palette={palette} clock={clock} />
        </g>
      )}

      {/* 机翼剖面 */}
      <g opacity={wingAlpha}>
        <polygon
          points={wingPath(angle)}
          fill={C.panelStrong}
          stroke={C.ink}
          strokeWidth={2.6}
          strokeLinejoin="round"
        />

        {/* 弦线：机翼前后缘的连线，用来定义迎角 */}
        <g opacity={chapter >= 3 ? 1 : 0}>
          <line
            x1={WING.cx - WING.chord * 0.5 * Math.cos((angle * Math.PI) / 180)}
            y1={WING.cy - WING.chord * 0.5 * Math.sin((angle * Math.PI) / 180)}
            x2={WING.cx + WING.chord * 0.5 * Math.cos((angle * Math.PI) / 180)}
            y2={WING.cy + WING.chord * 0.5 * Math.sin((angle * Math.PI) / 180)}
            stroke={C.inkFaint}
            strokeWidth={1.4}
            strokeDasharray="7 7"
          />
          {/* 气流的水平参考线 */}
          <line
            x1={WING.cx - WING.chord * 0.9}
            y1={WING.cy}
            x2={WING.cx - WING.chord * 0.56}
            y2={WING.cy}
            stroke={C.inkFaint}
            strokeWidth={1.4}
            strokeDasharray="7 7"
          />
          {/* 迎角弧 */}
          {(() => {
            const r = WING.chord * 0.42;
            const a2 = (angle * Math.PI) / 180;
            const p1 = {x: WING.cx - r, y: WING.cy};
            const p2 = {x: WING.cx - r * Math.cos(a2), y: WING.cy + r * Math.sin(a2)};
            return (
              <g opacity={t(clock.local, clock.atLine(2) + 6, clock.atLine(2) + 26)}>
                <path
                  d={`M ${p1.x} ${p1.y} A ${r} ${r} 0 0 1 ${p2.x} ${p2.y}`}
                  fill="none"
                  stroke={palette.accent2}
                  strokeWidth={2.4}
                />
                <Txt
                  x={WING.cx - r * 1.16}
                  y={WING.cy + r * Math.sin(a2) * 0.5 + 8}
                  size={20}
                  color={palette.accent2}
                  anchor="end"
                  weight={700}
                >
                  迎角 {Math.round(angle)}°
                </Txt>
              </g>
            );
          })()}
        </g>

        {/* 升力箭头：从机翼中心向上，长度体现大小 */}
        <g opacity={chapter >= 1 ? 1 : 0}>
          <Arrow
            from={{x: WING.cx, y: WING.cy - 10}}
            to={{x: WING.cx, y: WING.cy - 10 - 190 * liftScale}}
            color={palette.accent2}
            width={5}
            head={17}
            progress={t(clock.local, chapter === 1 ? clock.atLine(5) + 4 : 4, chapter === 1 ? clock.atLine(5) + 30 : 30)}
          />
          <Txt
            x={WING.cx + 22}
            y={WING.cy - 30 - 190 * liftScale}
            size={23}
            color={palette.accent2}
            anchor="start"
            weight={800}
          >
            升力
          </Txt>
        </g>

        {/* 重力箭头：从机翼中心向下 */}
        {chapter >= 1 && (
          <g opacity={t(clock.local, 4, 26)}>
            <Arrow
              from={{x: WING.cx, y: WING.cy + 14}}
              to={{x: WING.cx, y: WING.cy + 14 + 150}}
              color={C.inkSoft}
              width={4}
              head={15}
              progress={t(clock.local, 6, 32)}
            />
            <Txt x={WING.cx + 22} y={WING.cy + 60} size={21} color={C.inkSoft} anchor="start">
              重力
            </Txt>
          </g>
        )}

        {/* 失速警告 */}
        {chapter === 3 && (
          <g opacity={t(clock.local, clock.atLine(5) + 24, clock.atLine(5) + 48)}>
            <Txt x={WING.cx} y={WING.cy - 258} size={27} color={C.warn} weight={800}>
              失速 · 气流脱离
            </Txt>
          </g>
        )}
      </g>
    </g>
  );
};

/** 飞机剪影：第一章用来建立「这是个多大的东西」 */
const PlaneSilhouette: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({frame, palette, clock}) => {
  const inP = t(clock.local, 2, 26);
  const cx = 880;
  const cy = 420;

  // 轻微的上下浮动：让静止剪影不至于像一张贴图
  const bob = Math.sin(frame / 42) * 5;

  return (
    <g opacity={inP} transform={`translate(0 ${bob})`}>
      {/* 机身 */}
      <ellipse cx={cx} cy={cy} rx={286} ry={30} fill={C.panelStrong} stroke={C.ink} strokeWidth={2.4} />
      {/* 机头 */}
      <path d={`M ${cx + 286} ${cy} Q ${cx + 330} ${cy} ${cx + 322} ${cy + 4} L ${cx + 286} ${cy + 12} Z`} fill={C.ink} opacity={0.7} />
      {/* 主翼（后掠） */}
      <path
        d={`M ${cx + 20} ${cy - 6} L ${cx - 130} ${cy - 108} L ${cx - 88} ${cy - 108} L ${cx + 66} ${cy - 4} Z`}
        fill={C.panelStrong}
        stroke={C.ink}
        strokeWidth={2}
      />
      <path
        d={`M ${cx + 20} ${cy + 6} L ${cx - 130} ${cy + 108} L ${cx - 88} ${cy + 108} L ${cx + 66} ${cy + 4} Z`}
        fill={C.panelStrong}
        stroke={C.ink}
        strokeWidth={2}
      />
      {/* 尾翼 */}
      <path d={`M ${cx - 244} ${cy - 4} L ${cx - 288} ${cy - 74} L ${cx - 262} ${cy - 74} L ${cx - 216} ${cy - 4} Z`} fill={C.panelStrong} stroke={C.ink} strokeWidth={2} />
      {/* 发动机 */}
      <ellipse cx={cx - 40} cy={cy + 62} rx={44} ry={17} fill={C.panelStrong} stroke={palette.accent} strokeWidth={2} />
      <ellipse cx={cx + 76} cy={cy + 62} rx={44} ry={17} fill={C.panelStrong} stroke={palette.accent} strokeWidth={2} />

      {/* 重量标注：200 吨 */}
      <g opacity={t(clock.local, clock.atLine(0) + 6, clock.atLine(0) + 30)}>
        <Arrow from={{x: cx, y: cy + 130}} to={{x: cx, y: cy + 210}} color={C.inkSoft} width={4} head={15} />
        <Big x={cx} y={cy + 250} size={58} color={palette.accent}>
          200 吨
        </Big>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 1：重量                                                        */
/* ------------------------------------------------------------------ */

const CardWeight: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const carIn = t(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 26);
  const engIn = t(clock.local, clock.atLine(3) + 4, clock.atLine(3) + 28);
  const glideIn = t(clock.local, clock.atLine(5) + 4, clock.atLine(5) + 28);

  return (
    <g opacity={inP}>
      <Panel x={1320} y={110} width={460} height={520} radius={26} opacity={0.5} />
      <Txt x={1352} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        先排除一个误解
      </Txt>

      {/* 200 吨 ≈ 100 辆小汽车 */}
      <g opacity={carIn}>
        <Txt x={1352} y={202} size={21} color={C.ink} anchor="start" weight={700}>
          相当于 100 辆小汽车
        </Txt>
        {/* 一排小车图标 */}
        {Array.from({length: 10}).map((_, i) => (
          <g key={i} opacity={0.5 + (i % 3) * 0.2}>
            <rect x={1352 + i * 44} y={232} width={34} height={20} rx={5} fill={C.inkSoft} opacity={0.4} />
            <circle cx={1360 + i * 44} cy={254} r={4} fill={C.inkSoft} opacity={0.5} />
            <circle cx={1378 + i * 44} cy={254} r={4} fill={C.inkSoft} opacity={0.5} />
          </g>
        ))}
        <Txt x={1352} y={284} size={18} color={C.inkFaint} anchor="start">
          （图上只画了 10 辆）
        </Txt>
      </g>

      {/* 误解：发动机把飞机推上去 */}
      <g opacity={engIn}>
        <Txt x={1352} y={338} size={21} color={C.warn} anchor="start" weight={700}>
          ✗ 不是发动机把飞机推上去
        </Txt>
        <Txt x={1352} y={376} size={19} color={C.inkSoft} anchor="start">
          发动机的推力是向前的，不是向上的
        </Txt>
      </g>

      {/* 证据：关掉发动机还能滑翔 */}
      <g opacity={glideIn}>
        <line x1={1352} y1={404} x2={1748} y2={404} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1352} y={440} size={20} color={palette.accent} anchor="start" weight={700}>
          证据：关掉发动机也能滑翔
        </Txt>
        <Txt x={1352} y={476} size={19} color={C.inkSoft} anchor="start">
          几百公里外都能飞过去
        </Txt>
        <Txt x={1352} y={522} size={23} color={C.ink} anchor="start" weight={800}>
          托住它的是空气
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 2：偏折                                                        */
/* ------------------------------------------------------------------ */

const CardDeflect: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const shapeIn = t(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 26);
  const newtonIn = t(clock.local, clock.atLine(4) + 4, clock.atLine(4) + 28);

  return (
    <g opacity={inP}>
      <Panel x={1320} y={110} width={460} height={520} radius={26} opacity={0.5} />
      <Txt x={1352} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        核心机制
      </Txt>

      {/* 机翼形状的解剖：上弯下平、前圆后尖 */}
      <g opacity={shapeIn}>
        <Txt x={1352} y={200} size={21} color={C.ink} anchor="start" weight={700}>
          机翼的形状
        </Txt>
        {[
          {y: 244, text: "上面是弯的"},
          {y: 282, text: "下面是平的"},
          {y: 320, text: "前端圆、后端尖"},
        ].map((row) => (
          <g key={row.text}>
            <circle cx={1364} cy={row.y - 6} r={4} fill={palette.accent} opacity={0.8} />
            <Txt x={1384} y={row.y} size={19} color={C.inkSoft} anchor="start">
              {row.text}
            </Txt>
          </g>
        ))}
      </g>

      {/* 牛顿第三定律 */}
      <g opacity={newtonIn}>
        <line x1={1352} y1={370} x2={1748} y2={370} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1352} y={406} size={21} color={palette.accent2} anchor="start" weight={700}>
          牛顿第三定律
        </Txt>

        {/* 两个反向箭头的示意 */}
        <g>
          <Arrow from={{x: 1400, y: 452}} to={{x: 1400, y: 508}} color={palette.accent} width={3.4} head={12} />
          <Txt x={1424} y={484} size={19} color={palette.accent} anchor="start">
            机翼推空气向下
          </Txt>
          <Arrow from={{x: 1400, y: 552}} to={{x: 1400, y: 496}} color={palette.accent2} width={3.4} head={12} />
          <Txt x={1424} y={528} size={19} color={palette.accent2} anchor="start">
            空气推机翼向上
          </Txt>
        </g>

        <Txt x={1352} y={596} size={21} color={C.ink} anchor="start" weight={800}>
          这就是升力
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 3：压力差                                                      */
/* ------------------------------------------------------------------ */

const CardPressure: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const fastIn = t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 28);

  // 伯努利：速度快 → 压力小。用两条并排的流速条表达
  const bars = [
    {label: "机翼上", speed: 0.92, pressure: 0.32, color: palette.accent, y: 220},
    {label: "机翼下", speed: 0.48, pressure: 0.86, color: palette.accent2, y: 340},
  ];

  return (
    <g opacity={inP}>
      <Panel x={1320} y={110} width={460} height={520} radius={26} opacity={0.5} />
      <Txt x={1352} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        另一个角度
      </Txt>

      <Txt x={1352} y={196} size={21} color={C.ink} anchor="start" weight={700}>
        空气越快，压力越小
      </Txt>

      <g opacity={fastIn}>
        {bars.map((b) => (
          <g key={b.label}>
            <Txt x={1352} y={b.y - 26} size={21} color={b.color} anchor="start" weight={700}>
              {b.label}
            </Txt>

            {/* 流速条 */}
            <Txt x={1352} y={b.y + 4} size={16} color={C.inkFaint} anchor="start">
              流速
            </Txt>
            <rect x={1400} y={b.y - 10} width={300} height={20} rx={10} fill={C.panel} stroke={C.edge} strokeWidth={1.2} />
            <rect x={1400} y={b.y - 10} width={300 * b.speed} height={20} rx={10} fill={b.color} opacity={0.55} />

            {/* 压力条 */}
            <Txt x={1352} y={b.y + 48} size={16} color={C.inkFaint} anchor="start">
              压力
            </Txt>
            <rect x={1400} y={b.y + 34} width={300} height={20} rx={10} fill={C.panel} stroke={C.edge} strokeWidth={1.2} />
            <rect x={1400} y={b.y + 34} width={300 * b.pressure} height={20} rx={10} fill={b.color} opacity={0.22} />
          </g>
        ))}
      </g>

      {/* 结论 */}
      <g opacity={t(clock.local, clock.atLine(4) + 4, clock.atLine(4) + 28)}>
        <line x1={1352} y1={432} x2={1748} y2={432} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1352} y={470} size={20} color={C.inkSoft} anchor="start">
          上下压力差 → 把机翼往上托
        </Txt>
        <Txt x={1352} y={512} size={19} color={C.inkFaint} anchor="start">
          差得不多也够：每平方米几百牛即可
        </Txt>
        <Txt x={1352} y={560} size={21} color={palette.accent} anchor="start" weight={800}>
          关键是面积大
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 4：迎角                                                        */
/* ------------------------------------------------------------------ */

const CardAngle: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);

  // 升力随迎角先升后降。临界点约在 15°~16°
  const angleNow =
    clock.local < clock.atLine(3) + 6
      ? 0
      : clock.local < clock.atLine(5) + 30
        ? range(clock.local, clock.atLine(3) + 6, clock.atLine(5) + 30, 2, 21)
        : 21;

  const liftOf = (a: number): number => {
    if (a <= 16) return Math.sin((a * Math.PI) / 34) ;
    // 超过临界角：急剧下降
    return Math.max(0.12, Math.sin((16 * Math.PI) / 34) * (1 - (a - 16) / 8));
  };

  const chart = {x: 1352, y: 250, w: 380, h: 180};

  return (
    <g opacity={inP}>
      <Panel x={1320} y={110} width={460} height={520} radius={26} opacity={0.5} />
      <Txt x={1352} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        迎角与升力
      </Txt>

      {/* 升力曲线 */}
      <g>
        <line x1={chart.x} y1={chart.y + chart.h} x2={chart.x + chart.w} y2={chart.y + chart.h} stroke={C.edge} strokeWidth={1.5} />
        <line x1={chart.x} y1={chart.y} x2={chart.x} y2={chart.y + chart.h} stroke={C.edge} strokeWidth={1.5} />
        <Txt x={chart.x + chart.w + 6} y={chart.y + chart.h} size={16} color={C.inkFaint} anchor="start">
          迎角
        </Txt>
        <Txt x={chart.x - 6} y={chart.y + 10} size={16} color={C.inkFaint} anchor="end">
          升力
        </Txt>

        {/* 曲线本体 */}
        <path
          d={Array.from({length: 45})
            .map((_, i) => {
              const a = (i / 44) * 28;
              const x = chart.x + (a / 28) * chart.w;
              const y = chart.y + chart.h - liftOf(a) * chart.h * 0.95;
              return `${i === 0 ? "M" : "L"} ${x} ${y}`;
            })
            .join(" ")}
          fill="none"
          stroke={palette.accent}
          strokeWidth={3}
        />

        {/* 当前状态的点 */}
        {angleNow > 0 && (
          <g>
            <circle
              cx={chart.x + (angleNow / 28) * chart.w}
              cy={chart.y + chart.h - liftOf(angleNow) * chart.h * 0.95}
              r={7}
              fill={angleNow > 16 ? C.warn : palette.accent2}
            />
            <Txt
              x={chart.x + (angleNow / 28) * chart.w}
              y={chart.y + chart.h - liftOf(angleNow) * chart.h * 0.95 - 18}
              size={17}
              color={angleNow > 16 ? C.warn : palette.accent2}
              weight={700}
            >
              {Math.round(angleNow)}°
            </Txt>
          </g>
        )}

        {/* 临界点标注 */}
        <line
          x1={chart.x + (16 / 28) * chart.w}
          y1={chart.y + 20}
          x2={chart.x + (16 / 28) * chart.w}
          y2={chart.y + chart.h}
          stroke={C.warn}
          strokeWidth={1.4}
          strokeDasharray="5 6"
          opacity={0.75}
        />
        <Txt x={chart.x + (16 / 28) * chart.w + 8} y={chart.y + 28} size={16} color={C.warn} anchor="start">
          临界
        </Txt>
      </g>

      {/* 说明 */}
      <g>
        <Txt x={1352} y={482} size={20} color={palette.accent2} anchor="start" weight={700}>
          迎角越大 → 升力越大
        </Txt>
        <Txt x={1352} y={518} size={20} color={C.warn} anchor="start" weight={700}>
          超过临界 → 失速，升力骤降
        </Txt>
        <Txt x={1352} y={566} size={19} color={C.inkSoft} anchor="start">
          飞行员最怕仰得太高
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 5：四种力                                                      */
/* ------------------------------------------------------------------ */

const CardForces: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);

  const forces = [
    {at: 1, label: "重力", dir: "↓", color: C.inkSoft, eq: "重力"},
    {at: 2, label: "升力", dir: "↑", color: palette.accent2, eq: "升力"},
    {at: 3, label: "阻力", dir: "←", color: C.inkSoft, eq: "阻力"},
    {at: 4, label: "推力", dir: "→", color: palette.accent, eq: "推力"},
  ];

  return (
    <g opacity={inP}>
      <Panel x={1320} y={110} width={460} height={520} radius={26} opacity={0.5} />
      <Txt x={1352} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        四种力
      </Txt>

      {/* 四个方向的力，围绕一个中心点 */}
      {forces.map((f) => {
        const o = t(clock.local, clock.atLine(f.at) + 4, clock.atLine(f.at) + 26);
        if (o <= 0) return null;
        const cx = 1550;
        const cy = 300;
        const dirs: Record<string, {x: number; y: number}> = {
          "↓": {x: cx, y: cy + 110},
          "↑": {x: cx, y: cy - 110},
          "←": {x: cx - 130, y: cy},
          "→": {x: cx + 130, y: cy},
        };
        const to = dirs[f.dir];
        return (
          <g key={f.label} opacity={o}>
            <Arrow from={{x: cx, y: cy}} to={to} color={f.color} width={4} head={15} />
            <Txt
              x={to.x}
              y={to.y > cy ? to.y + 26 : to.y < cy ? to.y - 26 : to.y - 22}
              size={20}
              color={f.color}
              weight={700}
            >
              {f.label}
            </Txt>
          </g>
        );
      })}

      {/* 平衡的结论 */}
      <g opacity={t(clock.local, clock.atLine(5) + 4, clock.atLine(5) + 30)}>
        <line x1={1352} y1={460} x2={1748} y2={460} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1550} y={498} size={21} color={C.ink} anchor="start" weight={700}>
          平飞时正好抵消：
        </Txt>
        <Txt x={1550} y={540} size={20} color={palette.accent2} anchor="start" weight={700}>
          升力 = 重力
        </Txt>
        <Txt x={1550} y={576} size={20} color={palette.accent} anchor="start" weight={700}>
          推力 = 阻力
        </Txt>
      </g>
    </g>
  );
};
