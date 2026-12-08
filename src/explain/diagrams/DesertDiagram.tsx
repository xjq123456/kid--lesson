import React from "react";
import {C} from "../theme";
import type {DiagramProps} from "../ExplainEpisode";
import {Arrow, Big, Flow, Leader, Panel, Txt, range, since, t} from "../viz";

/**
 * 第 4 集示意图：沙漠
 *
 * ## 构图：左边剖面，右边显微镜
 *
 * ```
 *  ┌──────────────┬───────────────┐
 *  │ 左：大气剖面  │ 右：细节放大   │
 *  │ 下沉气流      │ 沙粒 / 石裂    │
 *  │ 地面地表      │               │
 *  └──────────────┴───────────────┘
 * ```
 *
 * ## 为什么用「下沉箭头」当视觉主角
 *
 * 这一集的核心是「雨为什么下不来」。答案是一个**反向**的运动：
 * 空气在往下沉，而不是往上冲。所以画面里必须出现一条明显的向下箭头，
 * 而且它要贯穿全片——这是与上一集（上升）形成对照的唯一手段。
 *
 * 观众看着这条向下的箭头，就能自己联想到「上一集那个向上的箭头不在了」。
 * 这比任何文字解释都有效。
 *
 * ## 沙丘的形状用数学，不用手绘路径
 *
 * 沙丘是「两坡不对称」的：迎风坡缓、背风坡陡。
 * 这个不对称恰恰是风的证据，所以用两个不同周期的正弦叠加来生成，
 * 而不是随手画几条曲线。这样每一道沙脊都有物理含义。
 */

/* 左栏剖面 */
const SKY = {x: 40, y: 92, w: 1040, h: 400} as const;
/* 左栏地表 */
const GROUND = {x: 40, y: 500, w: 1040, h: 152} as const;
/* 右栏细节 */
const SIDE = {x: 1128, y: 92, w: 600, h: 560} as const;

/** 沙丘高度函数：x 为 0~1 归一化位置，返回 0~1 的相对高度 */
const duneHeight = (u: number): number => {
  // 缓迎风坡 + 陡背风坡：用不对称三角波 + 正弦做柔和处理
  const cycle = (u * 3.4) % 1;
  const asym = cycle < 0.72 ? cycle / 0.72 : 1 - (cycle - 0.72) / 0.28;
  return 0.22 + asym * 0.62 + Math.sin(u * 26) * 0.028;
};

/** 生成沙丘轮廓路径点 */
const dunePoints = (x: number, y: number, w: number, h: number, steps = 120): string => {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    pts.push(`${x + u * w},${y + h - duneHeight(u) * h}`);
  }
  return pts.join(" ");
};

export const DesertDiagram: React.FC<DiagramProps> = ({chapter, frame, palette, clock}) => {
  return (
    <>
      <SkyColumn chapter={chapter} frame={frame} palette={palette} clock={clock} />
      <DuneField chapter={chapter} frame={frame} palette={palette} clock={clock} />

      <g key={`side-${chapter}`}>
        {chapter === 0 && <CardSubsidence palette={palette} clock={clock} frame={frame} />}
        {chapter === 1 && <CardSorting palette={palette} clock={clock} frame={frame} />}
        {chapter === 2 && <CardWeathering palette={palette} clock={clock} frame={frame} />}
        {chapter === 3 && <CardMyth palette={palette} clock={clock} frame={frame} />}
        {chapter === 4 && <CardTime palette={palette} clock={clock} frame={frame} />}
      </g>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 左栏：大气剖面                                                      */
/* ------------------------------------------------------------------ */

const SkyColumn: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, frame, palette, clock}) => {
  const inP = t(clock.local, 0, 22);
  const midX = SKY.x + SKY.w / 2;

  /*
   * 下沉气流是这一集的**核心视觉证据**，必须贯穿全片——
   * 它是与上一集（上升气流）唯一的对照物，观众靠它记住「这里雨下不来」。
   * 所以只有「变热」和「无云」两个说明标注是第一章独有的，
   * 箭头本身从第一章起一直存在（用 since 而非 chapter === 0，避免后续章节消失）。
   */
  const sinkIn = since(chapter, clock, 0, 26);
  const heatIn = chapter === 0 ? t(clock.local, clock.atLine(4) + 4, clock.atLine(4) + 26) : 0;
  const noCloudIn = chapter === 0 ? t(clock.local, clock.atLine(5) + 4, clock.atLine(5) + 26) : 0;

  return (
    <g opacity={inP}>
      <Panel x={SKY.x} y={SKY.y} width={SKY.w} height={SKY.h} radius={22} opacity={0.4} />
      <Txt x={SKY.x + 26} y={SKY.y + 32} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        沙漠上空 · 空气在往下沉
      </Txt>

      {/* 下沉气流：三条粗虚线箭头，方向向下且幅度大 */}
      <g opacity={sinkIn}>
        {[-1, 0, 1].map((k) => {
          const x = midX + k * 190;
          return (
            <g key={k}>
              <Arrow
                from={{x, y: SKY.y + 96}}
                to={{x, y: SKY.y + SKY.h - 76}}
                color={palette.accent2}
                width={k === 0 ? 6 : 4}
                head={k === 0 ? 20 : 16}
                progress={
                  chapter > 0
                    ? 1
                    : t(
                        clock.local,
                        clock.atLine(3) + 6 + Math.abs(k) * 6,
                        clock.atLine(3) + 30 + Math.abs(k) * 6,
                      )
                }
                opacity={k === 0 ? 1 : 0.6}
              />
              <Flow
                from={{x, y: SKY.y + 100}}
                to={{x, y: SKY.y + SKY.h - 80}}
                color={palette.accent2}
                frame={frame}
                count={3}
                speed={44}
                size={5}
                opacity={k === 0 ? 0.7 : 0.4}
              />
            </g>
          );
        })}
      </g>

      {/* 下沉变热：在箭头中段加一个「变热」提示 */}
      <g opacity={heatIn}>
        <Panel x={midX - 128} y={SKY.y + SKY.h / 2 - 26} width={256} height={52} radius={26} strong />
        <Txt x={midX} y={SKY.y + SKY.h / 2} size={21} color={palette.accent2} weight={700}>
          下沉 → 被压紧 → 变热
        </Txt>
      </g>

      {/* 没有云：用一个「空」的虚线框表示本该有云的位置 */}
      <g opacity={noCloudIn}>
        <rect
          x={SKY.x + 180}
          y={SKY.y + 110}
          width={SKY.w - 360}
          height={110}
          rx={20}
          fill="none"
          stroke={C.inkFaint}
          strokeWidth={1.6}
          strokeDasharray="8 10"
          opacity={0.5}
        />
        <Txt x={midX} y={SKY.y + 168} size={23} color={C.inkFaint} weight={600}>
          本该有云的地方，是空的
        </Txt>
      </g>

      {/* 对比提示：讲「根本没有机会下」时，右上角显示「需要上升」的回忆图标 */}
      {chapter === 0 && (
        <g opacity={t(clock.local, clock.atLine(2) + 6, clock.atLine(2) + 28) * 0.85}>
          <Arrow
            from={{x: SKY.x + SKY.w - 96, y: SKY.y + SKY.h - 86}}
            to={{x: SKY.x + SKY.w - 96, y: SKY.y + 96}}
            color={C.inkFaint}
            width={2.4}
            head={11}
            dash
            bend={18}
            opacity={0.5}
          />
          <Txt x={SKY.x + SKY.w - 150} y={SKY.y + SKY.h / 2} size={18} color={C.inkFaint} anchor="end">
            ← 上一集：需要上升
          </Txt>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 左栏：沙丘地表                                                      */
/* ------------------------------------------------------------------ */

const DuneField: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, frame, palette, clock}) => {
  const inP = t(clock.local, 0, 22);

  // 沙丘"移动"：第 2 章讲「风把沙粒往前带」时，整个轮廓缓慢平移
  const driftStart = clock.atLine(1) + 6;
  const drift = chapter >= 1 ? Math.min(1, Math.max(0, (clock.local - driftStart) / 240)) : 0;
  const shift = drift * 46 + (chapter >= 1 ? Math.sin(frame / 60) * 2 : 0);

  // 地表细节：第 3 章讲沙子来源时，露出底下的岩石
  const rockIn = since(chapter, clock, 2, 24);

  return (
    <g opacity={inP}>
      {/* 沙丘主体 */}
      <g transform={`translate(${shift} 0)`}>
        <polygon
          points={`${GROUND.x},${GROUND.y + GROUND.h} ${dunePoints(GROUND.x, GROUND.y, GROUND.w, GROUND.h)} ${GROUND.x + GROUND.w},${GROUND.y + GROUND.h}`}
          fill={palette.accent}
          opacity={0.2}
        />
        <polyline
          points={dunePoints(GROUND.x, GROUND.y, GROUND.w, GROUND.h)}
          fill="none"
          stroke={palette.accent}
          strokeWidth={3}
          strokeLinejoin="round"
          opacity={0.9}
        />
      </g>

      {/* 沙脊上的风纹：细线，跟随沙丘移动 */}
      <g transform={`translate(${shift * 1.4} 0)`} opacity={0.4}>
        {Array.from({length: 7}).map((_, i) => {
          const u = 0.08 + i * 0.13;
          const x = GROUND.x + u * GROUND.w;
          const yTop = GROUND.y + GROUND.h - duneHeight(u) * GROUND.h;
          return (
            <line
              key={i}
              x1={x}
              y1={yTop + 12}
              x2={x + 30}
              y2={yTop + 22}
              stroke={palette.accent2}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          );
        })}
      </g>

      {/* 底层岩石：讲「沙子本来是石头」时露出 */}
      <g opacity={rockIn * 0.85}>
        {Array.from({length: 9}).map((_, i) => {
          const x = GROUND.x + 30 + i * 112;
          return (
            <path
              key={i}
              d={`M ${x} ${GROUND.y + GROUND.h} L ${x + 26} ${GROUND.y + GROUND.h - 34 - (i % 3) * 12} L ${x + 62} ${GROUND.y + GROUND.h - 22} L ${x + 92} ${GROUND.y + GROUND.h} Z`}
              fill="none"
              stroke={C.inkSoft}
              strokeWidth={1.8}
              opacity={0.6}
            />
          );
        })}
      </g>

      {/* 第 2 章：风向箭头，压在沙丘上方 */}
      {chapter === 1 && (
        <g opacity={t(clock.local, clock.atLine(1) + 6, clock.atLine(1) + 30)}>
          <Arrow
            from={{x: GROUND.x + 60, y: GROUND.y - 26}}
            to={{x: GROUND.x + GROUND.w - 60, y: GROUND.y - 26}}
            color={palette.accent}
            width={5}
            head={17}
            progress={t(clock.local, clock.atLine(1) + 8, clock.atLine(1) + 36)}
          />
          <Txt x={GROUND.x + GROUND.w / 2} y={GROUND.y - 48} size={21} color={palette.accent} weight={700}>
            风，一遍一遍地吹
          </Txt>
        </g>
      )}

      {/* 第 4 章：昼夜温差。左侧白天太阳，右侧夜晚月亮 */}
      {chapter === 3 && (
        <g opacity={t(clock.local, clock.atLine(3) + 6, clock.atLine(3) + 30) * 0.9}>
          <circle cx={GROUND.x + 120} cy={GROUND.y - 30} r={20} fill={palette.accent2} />
          <Txt x={GROUND.x + 120} y={GROUND.y + 20} size={19} color={palette.accent2}>
            白天 40℃
          </Txt>
          <circle cx={GROUND.x + GROUND.w - 140} cy={GROUND.y - 30} r={18} fill={C.inkSoft} opacity={0.8} />
          <Txt x={GROUND.x + GROUND.w - 140} y={GROUND.y + 20} size={19} color={C.inkSoft}>
            夜里 0℃
          </Txt>
        </g>
      )}

      {/* 第 5 章：时间尺度。地表上叠一个极长的标尺 */}
      {chapter === 4 && (
        <g opacity={t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 30)}>
          <line
            x1={GROUND.x + 40}
            y1={GROUND.y + GROUND.h - 16}
            x2={GROUND.x + GROUND.w - 40}
            y2={GROUND.y + GROUND.h - 16}
            stroke={palette.accent2}
            strokeWidth={2}
            opacity={0.7}
          />
          {[0, 1, 2, 3, 4].map((i) => {
            const x = GROUND.x + 40 + (i / 4) * (GROUND.w - 80);
            return (
              <g key={i}>
                <line x1={x} y1={GROUND.y + GROUND.h - 24} x2={x} y2={GROUND.y + GROUND.h - 8} stroke={palette.accent2} strokeWidth={2} opacity={0.7} />
                <Txt x={x} y={GROUND.y + GROUND.h - 38} size={17} color={palette.accent2} opacity={0.8}>
                  {i * 100}万年
                </Txt>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 右栏卡片 1：下沉                                                      */
/* ------------------------------------------------------------------ */

const CardSubsidence: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const threeIn = t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 26);

  // 三个必要条件的清单，前两个打叉：这一集讲的是「第一个条件不成立」
  const conds = [
    {text: "水汽上升", ok: false},
    {text: "冷却凝结", ok: false},
    {text: "水滴长大", ok: false},
  ];

  return (
    <g opacity={inP}>
      <Panel x={SIDE.x} y={SIDE.y} width={SIDE.w} height={SIDE.h} radius={26} opacity={0.55} />
      <Txt x={SIDE.x + 32} y={SIDE.y + 38} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        对照 · 下雨的三个条件
      </Txt>

      {/* 条件清单：三个都打叉，视觉上一眼看出「一个都不成立」 */}
      <g opacity={threeIn}>
        {conds.map((c, i) => {
          const y = SIDE.y + 108 + i * 82;
          return (
            <g key={c.text}>
              <Panel x={SIDE.x + 32} y={y - 32} width={SIDE.w - 64} height={64} radius={16} />
              <Txt x={SIDE.x + 62} y={y} size={23} color={C.inkSoft} weight={600} anchor="start">
                {c.text}
              </Txt>
              {/* 红色的叉：用两条线段画，比字符 × 更可控 */}
              <g stroke={C.warn} strokeWidth={3.4} strokeLinecap="round" opacity={0.9}>
                <line x1={SIDE.x + SIDE.w - 92} y1={y - 11} x2={SIDE.x + SIDE.w - 68} y2={y + 11} />
                <line x1={SIDE.x + SIDE.w - 68} y1={y - 11} x2={SIDE.x + SIDE.w - 92} y2={y + 11} />
              </g>
            </g>
          );
        })}
      </g>

      {/* 关键结论 */}
      <g opacity={t(clock.local, clock.atLine(6) + 6, clock.atLine(6) + 32)}>
        <Txt x={SIDE.x + SIDE.w / 2} y={SIDE.y + 396} size={22} color={C.inkSoft}>
          第一个条件就不成立
        </Txt>
        <Txt x={SIDE.x + SIDE.w / 2} y={SIDE.y + 442} size={30} color={palette.accent} weight={800}>
          所以云都很难形成
        </Txt>
        <Txt x={SIDE.x + SIDE.w / 2} y={SIDE.y + 494} size={20} color={C.inkFaint}>
          不是雨少，是没有机会
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 右栏卡片 2：风筛                                                      */
/* ------------------------------------------------------------------ */

const CardSorting: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock, frame}) => {
  const inP = t(clock.local, 2, 24);
  const sortIn = t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 28);

  // 三种粒径的颗粒：小/中/大。风把它们吹到不同距离
  const grains = [
    {label: "细沙", size: 5, dist: 0.92, count: 14},
    {label: "粗沙", size: 9, dist: 0.55, count: 10},
    {label: "砾石", size: 14, dist: 0.22, count: 6},
  ];

  return (
    <g opacity={inP}>
      <Panel x={SIDE.x} y={SIDE.y} width={SIDE.w} height={SIDE.h} radius={26} opacity={0.55} />
      <Txt x={SIDE.x + 32} y={SIDE.y + 38} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        机制 · 风在筛选
      </Txt>

      <Txt x={SIDE.x + 32} y={SIDE.y + 92} size={23} color={C.ink} anchor="start" weight={700}>
        越轻的颗粒，被吹得越远
      </Txt>

      {/* 风向 */}
      <Arrow
        from={{x: SIDE.x + 60, y: SIDE.y + 140}}
        to={{x: SIDE.x + SIDE.w - 60, y: SIDE.y + 140}}
        color={palette.accent}
        width={3}
        head={13}
        progress={t(clock.local, 4, 26)}
        opacity={0.7}
      />

      {/* 三种颗粒的落点分布：用横轴上的聚集程度表示「筛」的结果 */}
      <g opacity={sortIn}>
        {grains.map((g, gi) => {
          const baseX = SIDE.x + 60 + g.dist * (SIDE.w - 120);
          const spread = 46 - gi * 6;
          return (
            <g key={g.label}>
              {Array.from({length: g.count}).map((_, i) => {
                // 固定种子：保证每帧位置可复现
                const seed = (i * 37.7 + gi * 91.3) % 1;
                const seed2 = (i * 61.9 + gi * 17.3) % 1;
                const x = baseX + (seed - 0.5) * spread * 2;
                const y = SIDE.y + 188 + seed2 * 56;
                // 极缓慢的抖动，表示「还是会被风吹动」
                const jitter = Math.sin(frame / 22 + i + gi * 3) * 1.6;
                return (
                  <circle
                    key={i}
                    cx={x + jitter}
                    cy={y}
                    r={g.size}
                    fill={gi === 0 ? palette.accent : gi === 1 ? palette.accent2 : C.inkSoft}
                    opacity={0.72}
                  />
                );
              })}
              <Txt x={baseX} y={SIDE.y + 276} size={19} color={C.inkSoft} weight={600}>
                {g.label}
              </Txt>
            </g>
          );
        })}

        {/* 横轴：距离 */}
        <line
          x1={SIDE.x + 60}
          y1={SIDE.y + 306}
          x2={SIDE.x + SIDE.w - 60}
          y2={SIDE.y + 306}
          stroke={C.edge}
          strokeWidth={1.6}
        />
        <Txt x={SIDE.x + SIDE.w / 2} y={SIDE.y + 334} size={18} color={C.inkFaint}>
          离源头越来越远 →
        </Txt>
      </g>

      {/* 结论：沙丘 vs 石滩 */}
      <g opacity={t(clock.local, clock.atLine(4) + 6, clock.atLine(4) + 30)}>
        <line x1={SIDE.x + 32} y1={SIDE.y + 366} x2={SIDE.x + SIDE.w - 32} y2={SIDE.y + 366} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={SIDE.x + 32} y={SIDE.y + 404} size={21} color={palette.accent} anchor="start" weight={700}>
          细沙堆成沙丘
        </Txt>
        <Txt x={SIDE.x + 32} y={SIDE.y + 440} size={21} color={C.inkSoft} anchor="start" weight={700}>
          吹不走的石头留下 → 石头滩
        </Txt>
        <Txt x={SIDE.x + 32} y={SIDE.y + 490} size={19} color={C.inkFaint} anchor="start">
          沙漠的样子，是风筛出来的
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 右栏卡片 3：风化                                                      */
/* ------------------------------------------------------------------ */

const CardWeathering: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const crackIn = t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 26);
  const iceIn = t(clock.local, clock.atLine(3) + 4, clock.atLine(3) + 26);

  // 大石 → 裂开 → 碎块 → 沙粒。四阶段在同一块区域依次演变，
  // 用同一个中心点，观众能看出「这是同一块石头在变」
  const cx = SIDE.x + SIDE.w / 2;
  const cy = SIDE.y + 210;

  // 裂纹数量随时间增长
  const crackCount = Math.floor(range(clock.local, clock.atLine(2) + 10, clock.atLine(3) + 40, 0, 4));

  return (
    <g opacity={inP}>
      <Panel x={SIDE.x} y={SIDE.y} width={SIDE.w} height={SIDE.h} radius={26} opacity={0.55} />
      <Txt x={SIDE.x + 32} y={SIDE.y + 38} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        机制 · 石头怎么变沙
      </Txt>

      {/* 主图：一块石头，逐级碎裂 */}
      <g>
        {/* 石头本体 */}
        <path
          d={`M ${cx - 86} ${cy + 52} L ${cx - 74} ${cy - 26} L ${cx - 22} ${cy - 62} L ${cx + 44} ${cy - 54} L ${cx + 82} ${cy + 6} L ${cx + 62} ${cy + 58} Z`}
          fill={C.panelStrong}
          stroke={C.inkSoft}
          strokeWidth={2.4}
          opacity={0.9}
        />

        {/* 裂纹：随旁白逐步增加 */}
        <g opacity={crackIn} stroke={palette.accent2} strokeWidth={1.8} fill="none">
          {crackCount > 0 && <path d={`M ${cx - 40} ${cy - 50} L ${cx - 16} ${cy - 6} L ${cx - 30} ${cy + 40}`} />}
          {crackCount > 1 && <path d={`M ${cx + 20} ${cy - 52} L ${cx + 4} ${cy + 4} L ${cx + 36} ${cy + 46}`} />}
          {crackCount > 2 && <path d={`M ${cx - 16} ${cy - 6} L ${cx + 40} ${cy - 2}`} />}
          {crackCount > 3 && <path d={`M ${cx - 30} ${cy + 40} L ${cx + 36} ${cy + 46}`} />}
        </g>

        {/* 裂缝中的冰：讲「水结冰把石头撑碎」时出现，蓝色菱形 */}
        <g opacity={iceIn}>
          {[
            {x: cx - 16, y: cy - 6},
            {x: cx + 4, y: cy + 4},
          ].map((p, i) => (
            <g key={i}>
              <path
                d={`M ${p.x} ${p.y - 13} L ${p.x + 9} ${p.y} L ${p.x} ${p.y + 13} L ${p.x - 9} ${p.y} Z`}
                fill={palette.accent}
                opacity={0.75}
              />
            </g>
          ))}
          <Leader from={{x: cx + 26, y: cy + 4}} to={{x: cx + 160, y: cy - 40}} color={C.inkSoft} opacity={0.6} />
          <Txt x={cx + 168} y={cy - 46} size={18} color={C.inkSoft} anchor="start">
            水结冰，体积变大
          </Txt>
        </g>
      </g>

      {/* 三阶段说明，用文字锚定上面那张图的意思 */}
      <g>
        {[
          {at: 2, text: "① 白天晒、夜里冷，一胀一缩就裂", color: C.inkSoft},
          {at: 3, text: "② 裂缝里的水结冰，把缝撑大", color: palette.accent},
          {at: 4, text: "③ 风吹水冲，越磨越小", color: palette.accent2},
        ].map((row, i) => {
          const o = t(clock.local, clock.atLine(row.at) + 6, clock.atLine(row.at) + 28);
          return (
            <Txt
              key={i}
              x={SIDE.x + 32}
              y={SIDE.y + 372 + i * 42}
              size={20}
              color={row.color}
              anchor="start"
              opacity={o}
              weight={600}
            >
              {row.text}
            </Txt>
          );
        })}
      </g>

      {/* 收尾金句 */}
      <g opacity={t(clock.local, clock.atLine(6) + 4, clock.atLine(6) + 30)}>
        <Txt x={SIDE.x + SIDE.w / 2} y={SIDE.y + 522} size={21} color={palette.accent} weight={700}>
          每一粒沙，都是一座山变老的样子
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 右栏卡片 4：破除误解                                                 */
/* ------------------------------------------------------------------ */

const CardMyth: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const fixIn = t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 30);
  const antIn = t(clock.local, clock.atLine(5) + 4, clock.atLine(5) + 30);

  return (
    <g opacity={inP}>
      <Panel x={SIDE.x} y={SIDE.y} width={SIDE.w} height={SIDE.h} radius={26} opacity={0.55} />
      <Txt x={SIDE.x + 32} y={SIDE.y + 38} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        常见误解
      </Txt>

      {/* 误解：划掉 */}
      <g>
        <Panel x={SIDE.x + 32} y={SIDE.y + 76} width={SIDE.w - 64} height={70} radius={16} />
        <Txt x={SIDE.x + 56} y={SIDE.y + 111} size={24} color={C.inkFaint} anchor="start" weight={600}>
          沙漠 = 又热又晒的地方
        </Txt>
        <line
          x1={SIDE.x + 50}
          y1={SIDE.y + 111}
          x2={SIDE.x + SIDE.w - 50}
          y2={SIDE.y + 111}
          stroke={C.warn}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={fixIn * 0.85}
        />
      </g>

      {/* 正解 */}
      <g opacity={fixIn}>
        <Txt x={SIDE.x + 32} y={SIDE.y + 194} size={21} color={C.inkSoft} anchor="start">
          真正决定沙漠的是：
        </Txt>
        <Txt x={SIDE.x + 32} y={SIDE.y + 240} size={34} color={palette.accent} anchor="start" weight={800}>
          有没有水落下来
        </Txt>

        {/* 温差说明：白天 vs 夜晚 */}
        <g opacity={t(clock.local, clock.atLine(3) + 6, clock.atLine(3) + 28)}>
          <line x1={SIDE.x + 32} y1={SIDE.y + 274} x2={SIDE.x + SIDE.w - 32} y2={SIDE.y + 274} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
          <Txt x={SIDE.x + 32} y={SIDE.y + 308} size={20} color={C.inkSoft} anchor="start">
            没有云 ⇒ 白天热得快、夜里散热也快
          </Txt>
          <Txt x={SIDE.x + 32} y={SIDE.y + 342} size={20} color={C.inkSoft} anchor="start">
            所以沙漠的昼夜温差特别大
          </Txt>
        </g>
      </g>

      {/* 南极：这一章的反转 */}
      <g opacity={antIn}>
        <line x1={SIDE.x + 32} y1={SIDE.y + 372} x2={SIDE.x + SIDE.w - 32} y2={SIDE.y + 372} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={SIDE.x + 32} y={SIDE.y + 408} size={21} color={palette.accent} anchor="start" weight={700}>
          地球上最大的沙漠
        </Txt>
        <Big x={SIDE.x + SIDE.w / 2} y={SIDE.y + 466} size={54} color={palette.accent}>
          南极洲
        </Big>
        <Txt x={SIDE.x + SIDE.w / 2} y={SIDE.y + 512} size={19} color={C.inkSoft}>
          冷到极点，几乎不降水 → 也是沙漠
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 右栏卡片 5：时间尺度                                                 */
/* ------------------------------------------------------------------ */

const CardTime: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock, frame}) => {
  const inP = t(clock.local, 2, 24);
  const scaleIn = t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 34);

  // 时间尺度的对比：人一生 vs 沙漠形成
  const bars = [
    {label: "人的一生", value: 0.0001, text: "80 年", color: C.inkSoft},
    {label: "人类文明", value: 0.0012, text: "1 万年", color: C.inkSoft},
    {label: "沙丘形成", value: 1, text: "几百万年", color: palette.accent},
  ];

  return (
    <g opacity={inP}>
      <Panel x={SIDE.x} y={SIDE.y} width={SIDE.w} height={SIDE.h} radius={26} opacity={0.55} />
      <Txt x={SIDE.x + 32} y={SIDE.y + 38} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        时间尺度
      </Txt>

      <g opacity={scaleIn}>
        {/* 三条长度对比条。用对数感（开方）压缩，否则前两条会短到看不见 */}
        {bars.map((b, i) => {
          const y = SIDE.y + 116 + i * 96;
          const w = 60 + Math.sqrt(b.value) * (SIDE.w - 260);
          const grown = range(frame, i * 10, i * 10 + 50, 0, w);
          return (
            <g key={b.label}>
              <Txt x={SIDE.x + 32} y={y - 20} size={19} color={C.inkSoft} anchor="start">
                {b.label}
              </Txt>
              <rect
                x={SIDE.x + 32}
                y={y}
                width={Math.max(4, grown)}
                height={22}
                rx={11}
                fill={b.color}
                opacity={0.55}
              />
              <Txt x={SIDE.x + 44 + w} y={y + 12} size={19} color={b.color} anchor="start" weight={600}>
                {b.text}
              </Txt>
            </g>
          );
        })}
      </g>

      {/* 结论 */}
      <g opacity={t(clock.local, clock.atLine(4) + 4, clock.atLine(4) + 30)}>
        <line x1={SIDE.x + 32} y1={SIDE.y + 396} x2={SIDE.x + SIDE.w - 32} y2={SIDE.y + 396} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={SIDE.x + SIDE.w / 2} y={SIDE.y + 442} size={22} color={C.inkSoft}>
          看起来什么都没发生
        </Txt>
        <Txt x={SIDE.x + SIDE.w / 2} y={SIDE.y + 484} size={26} color={palette.accent} weight={800}>
          其实每一秒都在改变
        </Txt>
      </g>
    </g>
  );
};
