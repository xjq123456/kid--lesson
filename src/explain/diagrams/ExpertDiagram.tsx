import React from "react";
import {C} from "../theme";
import type {DiagramProps} from "../ExplainEpisode";
import {Arrow, Leader, Panel, Txt, range, t} from "../viz";

/**
 * 第 7 集示意图：专家
 *
 * ## 构图：三个同心环 + 一条累积曲线
 *
 * ```
 *  ┌───────────────────────┬─────────────┐
 *  │   同心环（舒适区）      │  右：曲线    │
 *  │   内圈：已经会          │  累积成长    │
 *  │   环带：刚好做不到 ← 关键 │  带台阶     │
 *  │   外圈：太难            │             │
 *  └───────────────────────┴──────┘
 * ```
 *
 * ## 为什么用同心环而不是柱状图
 *
 * 「舒适区边缘」是一个**位置**概念，不是一个数量概念。
 * 柱状图会让人以为「练得多就是好」，而这一集要讲的是「在哪个位置练才有效」。
 * 同心环把这件事变成几何问题：你在哪一圈，决定你练有没有用。
 *
 * 内圈用绿色（安全），环带用主色（唯一有效区），外圈用暗红（挫败区）。
 * 三个区域的颜色语义贯穿全片，观众看两眼就能自己定位。
 *
 * ## 累积曲线用「台阶」而不是平滑曲线
 *
 * 真实的进步是「平台期 + 突然跳跃」，不是一条平滑上升的线。
 * 画成平滑线会让观众误以为每天都有可见进步，一旦现实中遇到平台期就怀疑自己。
 * 台阶图才是诚实的，也正好对应第五章「看不见变化的那段时间」。
 */

/** 同心环的几何 */
const RING = {cx: 480, cy: 340, inner: 96, edge: 168, outer: 250} as const;

/** 右栏曲线区 */
const CHART = {x: 1080, y: 120, w: 700, h: 480} as const;

export const ExpertDiagram: React.FC<DiagramProps> = ({chapter, frame, palette, clock}) => {
  return (
    <>
      <ZoneRings chapter={chapter} frame={frame} palette={palette} clock={clock} />

      <g key={`card-${chapter}`}>
        {chapter === 0 && <CardMyth palette={palette} clock={clock} frame={frame} />}
        {chapter === 1 && <CardFilter palette={palette} clock={clock} frame={frame} />}
        {chapter === 2 && <CardEdge palette={palette} clock={clock} frame={frame} />}
        {chapter === 3 && <CardFeedback palette={palette} clock={clock} frame={frame} />}
        {chapter === 4 && <CardPlateau palette={palette} clock={clock} frame={frame} />}
      </g>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 左栏：三个同心环                                                    */
/* ------------------------------------------------------------------ */

const ZoneRings: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, frame, palette, clock}) => {
  const inP = t(clock.local, 0, 24);

  // 第三章（窄带）才把三个区明确标出来；之前只是一个淡淡的光圈
  const zoneIn = chapter >= 2 ? 1 : 0.28;

  // 「你」的位置：前两章在内圈（舒适），第三章开始移动到环带
  const moveP = chapter === 2 ? t(clock.local, clock.atLine(3) + 6, clock.atLine(4) + 20) : chapter >= 3 ? 1 : 0;
  const meR = RING.inner - 26 + moveP * (RING.edge - RING.inner + 26) * 0.72;
  const meAngle = -52 + Math.sin(frame / 90) * 4;
  const meRad = ((meAngle - 90) * Math.PI) / 180;
  const me = {x: RING.cx + Math.cos(meRad) * meR, y: RING.cy + Math.sin(meRad) * meR};

  return (
    <g opacity={inP}>
      {/* 外圈：太难，会放弃 */}
      <circle
        cx={RING.cx}
        cy={RING.cy}
        r={RING.outer}
        fill={C.warn}
        opacity={0.055 * zoneIn}
      />
      <circle
        cx={RING.cx}
        cy={RING.cy}
        r={RING.outer}
        fill="none"
        stroke={C.warn}
        strokeWidth={1.6}
        strokeDasharray="7 9"
        opacity={0.45 * zoneIn}
      />

      {/* 环带：刚好做不到 —— 唯一有效的区域 */}
      <circle
        cx={RING.cx}
        cy={RING.cy}
        r={RING.edge}
        fill="none"
        stroke={palette.accent}
        strokeWidth={zoneIn > 0.5 ? RING.edge - RING.inner : 2}
        opacity={0.16 * zoneIn}
      />
      <circle cx={RING.cx} cy={RING.cy} r={RING.edge} fill="none" stroke={palette.accent} strokeWidth={2} opacity={0.75 * zoneIn} />
      <circle cx={RING.cx} cy={RING.cy} r={RING.inner} fill="none" stroke={palette.accent2} strokeWidth={2} opacity={0.75 * zoneIn} />

      {/* 内圈：已经会 */}
      <circle cx={RING.cx} cy={RING.cy} r={RING.inner} fill={palette.accent2} opacity={0.1 * zoneIn} />

      {/* 三个区的文字标注 */}
      <g opacity={zoneIn}>
        <Txt x={RING.cx} y={RING.cy - 14} size={22} color={palette.accent2} weight={700}>
          已经会了
        </Txt>
        <Txt x={RING.cx} y={RING.cy + 16} size={17} color={C.inkFaint}>
          练了也没用
        </Txt>

        <Txt x={RING.cx} y={RING.cy - (RING.inner + RING.edge) / 2 - 6} size={20} color={palette.accent} weight={800}>
          刚好做不到
        </Txt>
        <Txt x={RING.cx} y={RING.cy - (RING.inner + RING.edge) / 2 + 20} size={16} color={palette.accent} opacity={0.8}>
          唯一有效的一圈
        </Txt>

        <Txt x={RING.cx} y={RING.cy - RING.outer + 26} size={18} color={C.warn} weight={700}>
          太难了
        </Txt>
      </g>

      {/* 「你」：一个会移动的点。位置本身就是这一集的信息 */}
      <g>
        <circle cx={me.x} cy={me.y} r={13} fill={palette.accent} opacity={0.22} />
        <circle cx={me.x} cy={me.y} r={7} fill={palette.accent} />
        <Txt x={me.x} y={me.y - 22} size={17} color={palette.accent} weight={700}>
          你
        </Txt>
      </g>

      {/* 第一章：把「天赋」这个误解画在被划掉的位置 */}
      {chapter === 0 && (
        <g opacity={t(clock.local, clock.atLine(0) + 6, clock.atLine(0) + 28) * 0.85}>
          <Txt x={RING.cx} y={RING.cy + RING.outer + 44} size={19} color={C.warn}>
            天赋不是起点
          </Txt>
        </g>
      )}

      {/* 第三章：环带被高亮框住 */}
      {chapter === 2 && (
        <g opacity={t(clock.local, clock.atLine(3) + 4, clock.atLine(3) + 30) * 0.9}>
          <Txt x={RING.cx} y={RING.cy + RING.outer + 44} size={19} color={palette.accent} weight={700}>
            只有这一圈，练了才算数
          </Txt>
        </g>
      )}

      {/* 第四章：反馈 = 有人帮你指出错误在哪 */}
      {chapter === 3 && (
        <g opacity={t(clock.local, clock.atLine(4) + 4, clock.atLine(4) + 28)}>
          <Leader from={me} to={{x: me.x + 190, y: me.y + 90}} color={palette.accent2} />
          <Txt x={me.x + 198} y={me.y + 84} size={18} color={palette.accent2} anchor="start">
            错在哪 → 有人指出
          </Txt>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 1：破除天赋论                                                  */
/* ------------------------------------------------------------------ */

const CardMyth: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const uglyIn = t(clock.local, clock.atLine(3) + 4, clock.atLine(3) + 28);

  return (
    <g opacity={inP}>
      <Panel x={1010} y={110} width={770} height={520} radius={26} opacity={0.5} />
      <Txt x={1042} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        先破掉一个想法
      </Txt>

      {/* 误解 */}
      <Txt x={1042} y={198} size={22} color={C.inkFaint} anchor="start">
        专家 = 一开始就比别人厉害
      </Txt>
      <line x1={1042} y1={198} x2={1620} y2={198} stroke={C.warn} strokeWidth={2.6} strokeLinecap="round" opacity={0.8} />

      {/* 真相：大部分时间都不好看 */}
      <g opacity={uglyIn}>
        <Txt x={1042} y={252} size={22} color={C.ink} anchor="start" weight={700}>
          真相：他们做的事大部分不好看
        </Txt>

        {/* 重复的示意：一排几乎一样的短线，表达「反复练同一个动作」 */}
        {Array.from({length: 5}).map((_, row) => (
          <g key={row} opacity={0.35 + row * 0.12}>
            {Array.from({length: 14}).map((_, i) => (
              <line
                key={i}
                x1={1042 + i * 40}
                y1={300 + row * 34}
                x2={1042 + i * 40 + 26}
                y2={300 + row * 34}
                stroke={i === 6 && row === 2 ? palette.accent : C.inkSoft}
                strokeWidth={i === 6 && row === 2 ? 3.4 : 2}
                strokeLinecap="round"
              />
            ))}
          </g>
        ))}
        <Txt x={1042} y={492} size={18} color={C.inkFaint} anchor="start">
          反复练同一个动作，反复改同一个小错
        </Txt>
      </g>

      {/* 结论 */}
      <g opacity={t(clock.local, clock.atLine(5) + 4, clock.atLine(5) + 30)}>
        <line x1={1042} y1={520} x2={1748} y2={520} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1042} y={558} size={21} color={palette.accent} anchor="start" weight={800}>
          讲的是「筛」出来的过程，不是天赋
        </Txt>
        <Txt x={1042} y={596} size={19} color={C.inkSoft} anchor="start">
          筛子有三道：时间、位置、反馈
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 2：时间筛                                                      */
/* ------------------------------------------------------------------ */

const CardFilter: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock, frame}) => {
  const inP = t(clock.local, 2, 24);
  const smallIn = t(clock.local, clock.atLine(5) + 4, clock.atLine(5) + 26);

  // 累积效应：每次只加一点点。用一条不断叠加的柱状图表达
  const bars = 24;
  const gainStart = clock.atLine(3) + 6;

  return (
    <g opacity={inP}>
      <Panel x={1010} y={110} width={770} height={520} radius={26} opacity={0.5} />
      <Txt x={1042} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        第一道筛 · 时间
      </Txt>

      <Txt x={1042} y={198} size={22} color={C.ink} anchor="start" weight={700}>
        每次只差一点点，几乎察觉不到
      </Txt>

      {/* 两条累积曲线：一条每次都 +1，一条每次都 +0.98。
          起初几乎重合，24 次之后差距明显。
          这就是「复利式的差距」，也是这一张图唯一要说的事。 */}
      <g>
        {(() => {
          const x0 = CHART.x - 40;
          const baseY = 520;
          const maxH = 210;
          const grown = range(frame, gainStart, gainStart + 220, 0, bars);

          let lastA = {x: x0, y: baseY};
          let lastB = {x: x0, y: baseY};

          const pathA: string[] = [];
          const pathB: string[] = [];
          for (let i = 0; i <= Math.floor(grown); i++) {
            const x = x0 + (i / bars) * 620;
            const a = (i / bars) ** 1.35;
            const b = (i / bars) ** 1.5;
            const pa = {x, y: baseY - a * maxH};
            const pb = {x, y: baseY - b * maxH};
            pathA.push(`${i === 0 ? "M" : "L"} ${pa.x} ${pa.y}`);
            pathB.push(`${i === 0 ? "M" : "L"} ${pb.x} ${pb.y}`);
            lastA = pa;
            lastB = pb;
          }

          return (
            <g>
              <line x1={x0} y1={baseY} x2={x0 + 630} y2={baseY} stroke={C.edge} strokeWidth={1.5} />
              {/* 每天多一点点 */}
              <path d={pathA.join(" ")} fill="none" stroke={palette.accent2} strokeWidth={3} />
              {/* 每天少一点点 */}
              <path d={pathB.join(" ")} fill="none" stroke={C.inkFaint} strokeWidth={2.4} strokeDasharray="8 7" />

              <Txt x={lastA.x + 12} y={lastA.y} size={17} color={palette.accent2} anchor="start" weight={700}>
                每次都做好一点
              </Txt>
              <Txt x={lastB.x + 12} y={lastB.y} size={17} color={C.inkFaint} anchor="start">
                每次都随便一点
              </Txt>
            </g>
          );
        })()}
      </g>

      {/* 差距标注 */}
      <g opacity={smallIn}>
        <line x1={1042} y1={548} x2={1748} y2={548} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1042} y={584} size={20} color={C.inkSoft} anchor="start">
          当天看不出差别，几年后差距很大
        </Txt>
        <Txt x={1042} y={618} size={21} color={palette.accent} anchor="start" weight={800}>
          筛你的不是风，是反馈
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 3：舒适区边缘                                                  */
/* ------------------------------------------------------------------ */

const CardEdge: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);

  const rows = [
    {at: 1, icon: "✓", text: "闭着眼睛都能做", note: "练一百遍也没用", color: C.inkFaint},
    {at: 3, icon: "◎", text: "刚好做不到", note: "努一努能做到 ← 有效", color: palette.accent},
    {at: 2, icon: "✗", text: "完全做不出来", note: "只会想放弃", color: C.warn},
  ];

  // 按难度排序展示：太简单 / 刚好 / 太难
  const ordered = [rows[0], rows[1], rows[2]];

  return (
    <g opacity={inP}>
      <Panel x={1010} y={110} width={770} height={520} radius={26} opacity={0.5} />
      <Txt x={1042} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        第二道筛 · 位置
      </Txt>

      <Txt x={1042} y={198} size={22} color={C.ink} anchor="start" weight={700}>
        难度必须落在中间那一条窄带
      </Txt>

      {/* 三段难度条：宽度不同，表示"有效区间很窄" */}
      <g>
        {ordered.map((row, i) => {
          const o = t(clock.local, clock.atLine(row.at) + 2, clock.atLine(row.at) + 22);
          if (o <= 0) return null;
          const y = 256 + i * 92;
          const isEdge = i === 1;
          // 有效区画得很窄，其余两段很宽——这个宽度比例本身就是论点
          const w = isEdge ? 150 : 250;
          return (
            <g key={row.text} opacity={o} transform={`translate(${(1 - o) * 16} 0)`}>
              <rect
                x={1042}
                y={y - 34}
                width={w}
                height={68}
                rx={16}
                fill={row.color}
                opacity={isEdge ? 0.18 : 0.07}
              />
              <rect
                x={1042}
                y={y - 34}
                width={w}
                height={68}
                rx={16}
                fill="none"
                stroke={row.color}
                strokeWidth={isEdge ? 2.4 : 1.4}
                opacity={isEdge ? 0.9 : 0.5}
              />
              <Txt x={1062} y={y - 6} size={20} color={row.color} anchor="start" weight={700}>
                {row.icon} {row.text}
              </Txt>
              <Txt x={1062} y={y + 20} size={16} color={isEdge ? row.color : C.inkFaint} anchor="start">
                {row.note}
              </Txt>
            </g>
          );
        })}
      </g>

      {/* 结论 */}
      <g opacity={t(clock.local, clock.atLine(6) + 4, clock.atLine(6) + 30)}>
        <line x1={1042} y1={536} x2={1748} y2={536} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1042} y={572} size={20} color={C.inkSoft} anchor="start">
          出错不舒服，但正说明在学新东西
        </Txt>
        <Txt x={1042} y={612} size={21} color={palette.accent} anchor="start" weight={800}>
          真正的练习，大部分时间是难受的
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 4：反馈                                                        */
/* ------------------------------------------------------------------ */

const CardFeedback: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);

  // 「练 vs 改」的对比：两条通往同一目标的路，一条绕弯
  const refineIn = t(clock.local, clock.atLine(5) + 4, clock.atLine(5) + 28);

  return (
    <g opacity={inP}>
      <Panel x={1010} y={110} width={770} height={520} radius={26} opacity={0.5} />
      <Txt x={1042} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        第三道筛 · 反馈
      </Txt>

      {/* 关键对比：熟 ≠ 对 */}
      <g>
        <Txt x={1042} y={196} size={22} color={C.ink} anchor="start" weight={700}>
          没有人告诉你，你会把错的练成习惯
        </Txt>

        {/* 两条路径：上面是「一直练错」（越走越偏），下面是「被纠正」（回到正轨） */}
        <g>
          {/* 正确方向 */}
          <line x1={1060} y1={300} x2={1700} y2={300} stroke={C.edge} strokeWidth={1.5} strokeDasharray="6 8" opacity={0.55} />
          <Txt x={1700} y={282} size={16} color={C.inkFaint} anchor="end">
            目标
          </Txt>

          {/* 走偏的路径 */}
          <path
            d={`M 1060 300 Q 1260 300 1380 388 T 1700 452`}
            fill="none"
            stroke={C.warn}
            strokeWidth={2.8}
            strokeDasharray="9 7"
            opacity={0.8}
          />
          <Txt x={1430} y={470} size={17} color={C.warn} anchor="start">
            越练越偏
          </Txt>

          {/* 被纠正的路径：走偏后被打回 */}
          <path
            d={`M 1060 300 Q 1200 300 1280 348`}
            fill="none"
            stroke={palette.accent2}
            strokeWidth={2.8}
          />
          <g opacity={t(clock.local, clock.atLine(4) + 6, clock.atLine(4) + 26)}>
            {/* 纠正点 */}
            <circle cx={1280} cy={348} r={10} fill={palette.accent} />
            <circle cx={1280} cy={348} r={22} fill="none" stroke={palette.accent} strokeWidth={2} opacity={0.6} />
            <Txt x={1300} y={344} size={17} color={palette.accent} anchor="start" weight={700}>
              被指出
            </Txt>
            {/* 打回正轨的箭头 */}
            <Arrow from={{x: 1300, y: 366}} to={{x: 1400, y: 306}} color={palette.accent2} width={2.6} head={11} />
            <Txt x={1410} y={300} size={17} color={palette.accent2} anchor="start">
              回到正轨
            </Txt>
          </g>
        </g>
      </g>

      {/* 结论 */}
      <g opacity={refineIn}>
        <line x1={1042} y1={516} x2={1748} y2={516} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1042} y={552} size={20} color={C.inkSoft} anchor="start">
          老师、教练、同行的人，作用是让错误变清楚
        </Txt>
        <Txt x={1042} y={594} size={22} color={palette.accent} anchor="start" weight={800}>
          关键不是练得多，是改得准
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 5：平台期                                                      */
/* ------------------------------------------------------------------ */

const CardPlateau: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock, frame}) => {
  const inP = t(clock.local, 2, 24);

  // 真实的进步曲线：台阶状。平台期很长，跳跃很短
  const cx0 = 1050;
  const baseY = 500;
  const w = 660;
  const h = 260;

  const stepP = range(frame, clock.atLine(1) + 6, clock.atLine(4) + 40, 0, 1);

  /** 台阶曲线：4 段平台 + 4 次跳跃 */
  const stepPath = (progress: number): string => {
    const pts: string[] = [];
    const segs = 4;
    const total = segs * 2;
    const cur = progress * total;
    pts.push(`M ${cx0} ${baseY}`);
    for (let i = 0; i < total; i++) {
      const frac = Math.min(1, Math.max(0, cur - i));
      if (frac <= 0) break;
      const x1 = cx0 + (i / total) * w;
      const x2 = cx0 + ((i + 1) / total) * w;
      if (i % 2 === 0) {
        // 平台
        pts.push(`L ${x1 + (x2 - x1) * frac} ${baseY - (i / total) * h}`);
      } else {
        // 跳跃
        const yFrom = baseY - ((i - 1) / total) * h;
        const yTo = baseY - ((i + 1) / total) * h;
        pts.push(`L ${x2} ${yFrom + (yTo - yFrom) * frac}`);
      }
    }
    return pts.join(" ");
  };

  return (
    <g opacity={inP}>
      <Panel x={1010} y={110} width={770} height={520} radius={26} opacity={0.5} />
      <Txt x={1042} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        真实的时间曲线
      </Txt>

      <Txt x={1042} y={196} size={22} color={C.ink} anchor="start" weight={700}>
        进步是台阶，不是斜坡
      </Txt>

      {/* 坐标轴 */}
      <line x1={cx0} y1={baseY} x2={cx0 + w} y2={baseY} stroke={C.edge} strokeWidth={1.5} />
      <line x1={cx0} y1={baseY} x2={cx0} y2={baseY - h - 20} stroke={C.edge} strokeWidth={1.5} />
      <Txt x={cx0 - 10} y={baseY - h - 16} size={16} color={C.inkFaint} anchor="end">
        能力
      </Txt>
      <Txt x={cx0 + w} y={baseY + 24} size={16} color={C.inkFaint} anchor="end">
        时间
      </Txt>

      {/* 台阶曲线 */}
      <path d={stepPath(stepP)} fill="none" stroke={palette.accent2} strokeWidth={3.2} strokeLinejoin="round" />

      {/* 平台期标注：画在一段平台上 */}
      <g opacity={t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 28) * 0.9}>
        <line
          x1={cx0 + w * 0.06}
          y1={baseY - 4}
          x2={cx0 + w * 0.22}
          y2={baseY - 4}
          stroke={palette.accent}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <Txt x={cx0 + w * 0.26} y={baseY - 10} size={17} color={palette.accent} anchor="start" weight={700}>
          平台期：看起来什么都没变
        </Txt>
      </g>

      {/* 跳跃标注 */}
      <g opacity={t(clock.local, clock.atLine(3) + 4, clock.atLine(3) + 28) * 0.9}>
        <Arrow
          from={{x: cx0 + w * 0.26, y: baseY - h * 0.34 - 18}}
          to={{x: cx0 + w * 0.26, y: baseY - h * 0.56}}
          color={palette.accent2}
          width={2.4}
          head={11}
        />
        <Txt x={cx0 + w * 0.29} y={baseY - h * 0.46} size={17} color={palette.accent2} anchor="start">
          突然跳一下
        </Txt>
      </g>

      {/* 结论 */}
      <g opacity={t(clock.local, clock.atLine(4) + 6, clock.atLine(4) + 30)}>
        <line x1={1042} y1={536} x2={1748} y2={536} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1042} y={572} size={20} color={C.inkSoft} anchor="start">
          最多的人放弃在第一个平台期
        </Txt>
        <Txt x={1042} y={612} size={21} color={palette.accent} anchor="start" weight={800}>
          不是做不到，是看不见进展
        </Txt>
      </g>
    </g>
  );
};
