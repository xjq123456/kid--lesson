import React from "react";
import {C} from "../theme";
import type {DiagramProps} from "../ExplainEpisode";
import {Arrow, Big, Flow, Focus, Leader, Panel, Txt, range, since, t} from "../viz";

/**
 * 第 2 集示意图：雨
 *
 * ## 构图：一条固定的高度轴
 *
 * ```
 *  ┌────────────┬───────────┬──────────┐
 *  │ 高度/温度轴 │  大气剖面  │ 细节卡片  │
 *  │  (0~800)   │ 地面→云底  │  三选一   │
 *  └────────────┴───────────┴──────────┘
 * ```
 *
 * 整集的核心是「高度」这一个维度，所以左侧的高度/温度轴全程常驻、永不动。
 * 观众从第一章到第五章都能同一个位置读到「现在这个现象发生在多少米」，
 * 于是「上升 → 变冷 → 凝结」这三件事在空间上是连续的，而不是三段独立动画。
 *
 * 温度轴与高度轴共用同一刻度，直接画出「每 100 米降 0.6 度」这条斜线。
 * 这条线是本集的认知锚点：观众不需要记住数字，只要看到「往上走线往下掉」。
 *
 * ## 右侧细节卡片
 *
 * 三张卡片分别回答：水怎么飞出去（蒸发）、怎么变回水（凝结）、怎么长大（碰并）。
 * 卡片位置固定，只有内容随章切换——和左侧高度轴配合，
 * 形成「左看位置、右看机制」的稳定阅读路径。
 */

/* 大气剖面区（中栏）的几何 */
const SKY = {
  left: 300,
  right: 940,
  ground: 604,
  top: 88,
} as const;

/** 高度 → 屏幕 y。0 米在地面，3000 米在顶部 */
const altitudeY = (meters: number): number =>
  SKY.ground - (meters / 3000) * (SKY.ground - SKY.top);

/** 高度 → 气温（摄氏度）。干空气每上升 100 米降 0.6 度，地面按 26 度算 */
const tempAt = (meters: number): number => 26 - meters * 0.006;

/** 细节卡片区（右栏） */
const CARD = {x: 1000, y: 96, w: 728, h: 556} as const;

export const RainDiagram: React.FC<DiagramProps> = ({chapter, frame, palette, clock}) => {
  return (
    <>
      <AltitudeAxis chapter={chapter} palette={palette} clock={clock} />

      {/* 大气剖面：地面/海面 + 云 + 气团。整集常驻，位置不变 */}
      <Atmosphere chapter={chapter} frame={frame} palette={palette} clock={clock} />

      {/* 右栏细节卡片：随章切换内容，key 变化触发入场动画 */}
      <g key={`card-${chapter}`}>
        {chapter === 0 && <CardEvaporate palette={palette} clock={clock} frame={frame} />}
        {chapter === 1 && <CardConvection palette={palette} clock={clock} frame={frame} />}
        {chapter === 2 && <CardCondense palette={palette} clock={clock} frame={frame} />}
        {chapter === 3 && <CardGrow palette={palette} clock={clock} frame={frame} />}
        {chapter === 4 && <CardCycle palette={palette} clock={clock} frame={frame} />}
      </g>

      {/* 第五章：整幅剖面上画出一个闭环大箭头，把前面四章串起来 */}
      {chapter === 4 && <CycleLoop palette={palette} clock={clock} frame={frame} />}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 左栏：高度 / 温度轴                                                 */
/* ------------------------------------------------------------------ */

const AltitudeAxis: React.FC<{
  readonly chapter: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, palette, clock}) => {
  // 温度轴在第三章（讲冷却）才成为主角，之前只留一条极淡的刻度线
  const tempAlpha = chapter >= 2 ? 1 : 0.28;

  return (
    <g>
      {/* 高度刻度：每 500 米一条 */}
      {Array.from({length: 7}).map((_, i) => {
        const m = i * 500;
        const y = altitudeY(m);
        return (
          <g key={m}>
            <line
              x1={SKY.left - 14}
              y1={y}
              x2={SKY.right}
              y2={y}
              stroke={C.edge}
              strokeWidth={1}
              opacity={i === 0 ? 0.7 : 0.32}
              strokeDasharray={i === 0 ? undefined : "5 8"}
            />
            <Txt x={SKY.left - 28} y={y} size={19} color={C.inkFaint} anchor="end">
              {m === 0 ? "0" : `${m}`}
            </Txt>
          </g>
        );
      })}
      <Txt x={SKY.left - 28} y={SKY.top - 34} size={19} color={C.inkFaint} anchor="end">
        米
      </Txt>

      {/* 温度曲线：直线下降，颜色用暖色（温度语义） */}
      <g opacity={tempAlpha}>
        {[0, 1000, 2000, 3000].map((m) => (
          <Txt
            key={m}
            x={SKY.left + 6}
            y={altitudeY(m) - 16}
            size={18}
            color={palette.accent2}
            anchor="start"
            opacity={0.85}
          >
            {m === 0 ? "26℃" : `${Math.round(tempAt(m))}℃`}
          </Txt>
        ))}
        {/* 第三章：强调「每百米降 0.6 度」的斜率注释 */}
        {chapter >= 2 && (
          <g opacity={since(chapter, clock, 2, 24)}>
            <Panel x={SKY.left + 2} y={altitudeY(1500) + 10} width={186} height={44} radius={22} strong />
            <Txt x={SKY.left + 95} y={altitudeY(1500) + 33} size={19} color={palette.accent2}>
              每 100 米 −0.6℃
            </Txt>
          </g>
        )}
      </g>

      <Txt
        x={SKY.left - 66}
        y={(SKY.top + SKY.ground) / 2}
        size={20}
        color={C.inkSoft}
        weight={700}
        letter={6}
      >
        {/* 竖向标题，用逐字换行的方式实现，比 SVG rotate 更好控制基线 */}
        {"高\n度".split("\n").map((ch, i) => (
          <tspan key={i} x={SKY.left - 66} dy={i === 0 ? 0 : 30}>
            {ch}
          </tspan>
        ))}
      </Txt>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 中栏：大气剖面                                                      */
/* ------------------------------------------------------------------ */

const Atmosphere: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, frame, palette, clock}) => {
  const accent = palette.accent;

  // 云在第 3 章（凝结）出现，之后常驻。第 4 章起变大变重
  const cloudIn = t(clock.local, 0, 30);
  const cloudVisible = chapter >= 2 ? 1 : 0;
  const cloudPuff = chapter >= 3 ? 1.12 : 1;

  // 雨滴在第 4 章落到地面
  const rainP = chapter === 3 ? t(clock.local, clock.atLine(4) + 6, clock.endLine(4)) : chapter > 3 ? 1 : 0;

  return (
    <g>
      {/* 海面 */}
      <rect
        x={SKY.left}
        y={SKY.ground}
        width={SKY.right - SKY.left}
        height={SKY.ground > 0 ? 120 : 0}
        fill={accent}
        opacity={0.13}
      />
      <line
        x1={SKY.left}
        y1={SKY.ground}
        x2={SKY.right}
        y2={SKY.ground}
        stroke={accent}
        strokeWidth={2.5}
        opacity={0.8}
      />
      <Txt x={SKY.left + 20} y={SKY.ground + 30} size={21} color={accent} anchor="start" opacity={0.9}>
        海面 / 地面
      </Txt>

      {/* 海面的波动：极缓慢的水平起伏，提示「这是水面」 */}
      <path
        d={`M ${SKY.left} ${SKY.ground} ${Array.from({length: 16})
          .map((_, i) => {
            const x = SKY.left + (i + 1) * ((SKY.right - SKY.left) / 16);
            const y = SKY.ground + Math.sin(i * 0.9 + frame / 22) * 5;
            return `L ${x} ${y}`;
          })
          .join(" ")}`}
        fill="none"
        stroke={accent}
        strokeWidth={2}
        opacity={0.5}
      />

      {/* 第一章：蒸发的水汽。用极小的圆点表示「看不见但存在」 */}
      {chapter === 0 && <Evaporation frame={frame} palette={palette} clock={clock} />}

      {/* 第二章：热空气上升 / 冷空气下沉 */}
      {chapter === 1 && <Convection frame={frame} palette={palette} clock={clock} />}

      {/* 第三章：水汽上升变冷，凝结成云 */}
      {chapter >= 2 && (
        <g opacity={cloudVisible * cloudIn}>
          {/* 云体：几个重叠圆，中心在 1800 米左右 */}
          <g
            transform={`translate(${(SKY.left + SKY.right) / 2} ${altitudeY(1900)}) scale(${cloudPuff})`}
          >
            {[
              {dx: -92, dy: 16, r: 46},
              {dx: -38, dy: -8, r: 58},
              {dx: 24, dy: -18, r: 64},
              {dx: 86, dy: 6, r: 50},
              {dx: 130, dy: 22, r: 38},
            ].map((p, i) => (
              <circle
                key={i}
                cx={p.dx}
                cy={p.dy}
                r={p.r}
                fill={C.ink}
                opacity={0.16}
              />
            ))}
            {/* 云的内侧水珠质感：几颗亮点，暗示「云是水滴」而不是烟 */}
            {Array.from({length: 14}).map((_, i) => {
              const a = (i / 14) * Math.PI * 2;
              const rr = 52 + (i % 4) * 12;
              return (
                <circle
                  key={`d${i}`}
                  cx={Math.cos(a) * rr}
                  cy={Math.sin(a) * rr * 0.5 + 4}
                  r={2.6}
                  fill={accent}
                  opacity={0.75}
                />
              );
            })}
          </g>
          <Txt
            x={(SKY.left + SKY.right) / 2}
            y={altitudeY(1900) + 76 * cloudPuff}
            size={20}
            color={C.inkSoft}
          >
            约 1800 米 · 全是小水滴
          </Txt>
        </g>
      )}

      {/* 第三章：上升的水汽流（从海面到云底） */}
      {chapter === 2 && (
        <g opacity={t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 24)}>
          <Flow
            from={{x: (SKY.left + SKY.right) / 2, y: SKY.ground - 10}}
            to={{x: (SKY.left + SKY.right) / 2, y: altitudeY(1700)}}
            color={accent}
            frame={frame}
            count={5}
            speed={70}
            size={6}
            spread={34}
            opacity={0.9}
          />
          <Arrow
            from={{x: (SKY.left + SKY.right) / 2 + 130, y: SKY.ground - 60}}
            to={{x: (SKY.left + SKY.right) / 2 + 130, y: altitudeY(1200)}}
            color={accent}
            width={3}
            dash
            head={12}
            opacity={0.55}
          />
        </g>
      )}

      {/* 第四章：水滴长大并落下 */}
      {chapter >= 3 && (
        <Rainfall progress={rainP} frame={frame} palette={palette} chapter={chapter} clock={clock} />
      )}

      {/* 第五章：落地的水汇成地表径流，回到海里 */}
      {chapter === 4 && (
        <g opacity={t(clock.local, clock.atLine(0) + 6, clock.atLine(0) + 30)}>
          <Arrow
            from={{x: SKY.left + 40, y: SKY.ground + 62}}
            to={{x: SKY.right - 20, y: SKY.ground + 62}}
            color={accent}
            width={3}
            head={13}
            opacity={0.75}
          />
          <Txt x={(SKY.left + SKY.right) / 2} y={SKY.ground + 92} size={20} color={C.inkSoft}>
            流回海里
          </Txt>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第一章：蒸发                                                        */
/* ------------------------------------------------------------------ */

const Evaporation: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({frame, palette, clock}) => {
  const startIn = t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 26);
  // 讲「看不见」那句时，水汽点变淡到几乎消失
  const fadeOut = t(clock.local, clock.atLine(4) + 6, clock.atLine(4) + 34);
  const vaporAlpha = startIn * (1 - fadeOut * 0.85);

  return (
    <g>
      {/* 太阳：加热的源头，放在左上角，压住高度轴的顶部 */}
      <g opacity={startIn}>
        <circle cx={SKY.left + 44} cy={SKY.top + 40} r={34} fill={palette.accent2} opacity={0.16} />
        <circle cx={SKY.left + 44} cy={SKY.top + 40} r={21} fill={palette.accent2} />
        {Array.from({length: 8}).map((_, i) => {
          const a = (i / 8) * Math.PI * 2 + frame / 90;
          return (
            <line
              key={i}
              x1={SKY.left + 44 + Math.cos(a) * 26}
              y1={SKY.top + 40 + Math.sin(a) * 26}
              x2={SKY.left + 44 + Math.cos(a) * 38}
              y2={SKY.top + 40 + Math.sin(a) * 38}
              stroke={palette.accent2}
              strokeWidth={2.4}
              strokeLinecap="round"
              opacity={0.7}
            />
          );
        })}
      </g>

      {/* 水汽：从海面升起的细小分子点，越往上越淡（真实水汽不可见） */}
      <g opacity={vaporAlpha}>
        {Array.from({length: 22}).map((_, i) => {
          const seed = i * 37.7;
          const phase = ((frame / 108 + i / 22) % 1 + 1) % 1;
          const x = SKY.left + 40 + ((seed * 13) % (SKY.right - SKY.left - 80));
          const y = SKY.ground - phase * 240;
          const drift = Math.sin(frame / 40 + i) * 8;
          return (
            <circle
              key={i}
              cx={x + drift}
              cy={y}
              r={3.4}
              fill={palette.accent}
              opacity={(1 - phase) * 0.85}
            />
          );
        })}
      </g>

      {/* 「水分子跑得快」的示意：海面上几个分子在抖动 */}
      <g opacity={startIn}>
        {[0, 1, 2, 3, 4].map((i) => {
          const x = SKY.left + 90 + i * 104;
          const jitter = Math.sin(frame / 5 + i * 2) * 3.2;
          return (
            <g key={i}>
              <circle cx={x + jitter} cy={SKY.ground - 14} r={5} fill={palette.accent} opacity={0.9} />
            </g>
          );
        })}
        <Leader
          from={{x: SKY.left + 194, y: SKY.ground - 14}}
          to={{x: SKY.left + 194, y: SKY.ground - 92}}
          color={C.inkSoft}
          progress={t(clock.local, clock.atLine(3) + 6, clock.atLine(3) + 22)}
        />
        <Txt
          x={SKY.left + 200}
          y={SKY.ground - 108}
          size={20}
          color={C.inkSoft}
          anchor="start"
          opacity={t(clock.local, clock.atLine(3) + 10, clock.atLine(3) + 28)}
        >
          分子跑得越快，越容易飞出去
        </Txt>
      </g>

      {/* 讲「看不见」时，在剖面里放一个空的注视框，强调「这里什么都没有」 */}
      <g opacity={fadeOut * 0.9}>
        <Txt
          x={(SKY.left + SKY.right) / 2}
          y={SKY.top + 130}
          size={23}
          color={C.inkSoft}
          weight={600}
        >
          看不见，但它就在空气里
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第二章：对流                                                        */
/* ------------------------------------------------------------------ */

const Convection: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({frame, palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const densityIn = t(clock.local, clock.atLine(2) + 8, clock.atLine(2) + 30);
  const pushIn = t(clock.local, clock.atLine(3) + 6, clock.atLine(3) + 28);

  const midX = (SKY.left + SKY.right) / 2;

  return (
    <g opacity={inP}>
      {/* 两个对流环：中间上升、两侧下沉。
          用循环箭头表达「热升冷降」，而不是画两个气团然后加文字说明 */}
      {[
        {x: midX - 118, dir: 1},
        {x: midX + 118, dir: -1},
      ].map((cell, i) => (
        <g key={i} opacity={i === 0 ? 1 : 0.75}>
          <Arrow
            from={{x: cell.x, y: SKY.ground - 24}}
            to={{x: cell.x, y: altitudeY(1500)}}
            color={palette.accent2}
            width={i === 0 ? 4 : 3}
            head={13}
            bend={cell.dir * 26}
            opacity={0.9}
            progress={t(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 30)}
          />
          <Arrow
            from={{x: cell.x + cell.dir * 120, y: altitudeY(1500)}}
            to={{x: cell.x + cell.dir * 120, y: SKY.ground - 24}}
            color={palette.accent}
            width={2.6}
            head={11}
            dash
            bend={cell.dir * 22}
            opacity={0.65}
            progress={t(clock.local, clock.atLine(1) + 10, clock.atLine(1) + 34)}
          />
        </g>
      ))}

      {/* 上升气流里的水汽粒子，跟着一起走 */}
      <Flow
        from={{x: midX - 118, y: SKY.ground - 40}}
        to={{x: midX - 118, y: altitudeY(1200)}}
        color={palette.accent2}
        frame={frame}
        count={4}
        speed={64}
        size={5}
        spread={16}
      />

      {/* 「轻 / 重」标注：密度差异是这一章唯一要传递的物理量 */}
      <g opacity={densityIn}>
        <Panel x={midX - 96} y={SKY.ground - 176} width={192} height={52} radius={26} strong />
        <Txt x={midX} y={SKY.ground - 150} size={23} color={palette.accent2}>
          热 · 轻 · 往上
        </Txt>
      </g>

      <g opacity={pushIn}>
        <Txt x={midX - 260} y={SKY.ground - 64} size={21} color={palette.accent} weight={700}>
          冷 · 重 · 下沉
        </Txt>
        <Txt x={midX + 260} y={SKY.ground - 64} size={21} color={palette.accent} weight={700}>
          冷 · 重 · 下沉
        </Txt>
      </g>

      {/* 地面被晒热的示意：海面上方的暖色光晕 */}
      <ellipse cx={midX} cy={SKY.ground} rx={150} ry={16} fill={palette.accent2} opacity={0.28} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第一章卡片：蒸发                                                    */
/* ------------------------------------------------------------------ */

const CardEvaporate: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({frame, palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  // 图解出现时机：第 3 句「海面、湖面…水一直在悄悄变成水汽」说到「水汽」时。
  // 卡片的**标题**跟着章节立刻出现（用 inP），只有图解才跟着旁白——
  // 否则一张卡片会在前 20 秒里只有标题、右边大片空白，观众会以为坏了。
  const heatIn = t(clock.local, clock.atLine(2) + 6, clock.atLine(2) + 28);
  const invisibleIn = t(clock.local, clock.atLine(4) + 4, clock.atLine(4) + 26);

  return (
    <g opacity={inP}>
      <Panel x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} radius={28} opacity={0.6} />
      <Txt x={CARD.x + 34} y={CARD.y + 40} size={21} color={palette.accent} weight={700} anchor="start" letter={3}>
        第一步 · 蒸发
      </Txt>
      <Txt x={CARD.x + 34} y={CARD.y + 96} size={25} color={C.ink} anchor="start" weight={700}>
        水受热，分子跑得越来越快
      </Txt>

      {/* 液态水 → 气态水，用「杯子里的分子逃走」表达，比写化学式直观 */}
      <g opacity={heatIn}>
        {/* 一杯水：杯壁 + 水面 + 里面挤在一起的分子 */}
        <g>
          <rect
            x={CARD.x + 60}
            y={CARD.y + 150}
            width={210}
            height={180}
            rx={14}
            fill={palette.accent}
            opacity={0.1}
          />
          <rect
            x={CARD.x + 60}
            y={CARD.y + 150}
            width={210}
            height={180}
            rx={14}
            fill="none"
            stroke={C.edge}
            strokeWidth={2}
          />
          {/* 水面 */}
          <line
            x1={CARD.x + 60}
            y1={CARD.y + 216}
            x2={CARD.x + 270}
            y2={CARD.y + 216}
            stroke={palette.accent}
            strokeWidth={2.5}
          />
          {/* 杯内的水分子：拥挤、微小抖动 */}
          {Array.from({length: 18}).map((_, i) => {
            const col = i % 6;
            const row = Math.floor(i / 6);
            const jitter = Math.sin(frame / 6 + i * 1.7) * 2.4;
            return (
              <circle
                key={i}
                cx={CARD.x + 84 + col * 32 + jitter}
                cy={CARD.y + 244 + row * 30 + jitter * 0.6}
                r={6}
                fill={palette.accent}
                opacity={0.85}
              />
            );
          })}
          {/* 逃逸出水面、往上飘的分子 */}
          {[0, 1, 2].map((i) => {
            const p = ((frame / 70 + i / 3) % 1 + 1) % 1;
            return (
              <circle
                key={`e${i}`}
                cx={CARD.x + 120 + i * 56 + Math.sin(frame / 28 + i) * 12}
                cy={CARD.y + 210 - p * 96}
                r={7}
                fill={palette.accent}
                opacity={(1 - p) * 0.9}
              />
            );
          })}
        </g>

        <Txt x={CARD.x + 300} y={CARD.y + 226} size={30} color={C.inkSoft} anchor="start">
          →
        </Txt>
        <Txt x={CARD.x + 350} y={CARD.y + 214} size={23} color={palette.accent} anchor="start" weight={700}>
          水汽
        </Txt>
        <Txt x={CARD.x + 350} y={CARD.y + 248} size={19} color={C.inkFaint} anchor="start">
          气态 · 看不出来
        </Txt>
      </g>

      {/* 关键认知：看不见不等于不存在 */}
      <g opacity={invisibleIn}>
        <line
          x1={CARD.x + 34}
          y1={CARD.y + 366}
          x2={CARD.x + CARD.w - 34}
          y2={CARD.y + 366}
          stroke={C.edge}
          strokeWidth={1.5}
          opacity={0.7}
        />
        <Txt x={CARD.x + 34} y={CARD.y + 404} size={23} color={C.ink} anchor="start" weight={700}>
          空气里的水，你是看不见的
        </Txt>
        <Txt x={CARD.x + 34} y={CARD.y + 442} size={20} color={C.inkSoft} anchor="start">
          看得见的是白汽、雾、云——那已经是小水滴了
        </Txt>

        {/* 对比：一杯水 vs 一立方米空气里的水汽 */}
        <Txt x={CARD.x + 34} y={CARD.y + 492} size={19} color={C.inkFaint} anchor="start">
          夏天的闷热感，就是空气里水汽太多
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第二章卡片：对流                                                    */
/* ------------------------------------------------------------------ */

const CardConvection: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({frame, palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  // 两箱对比紧跟「热空气比冷空气轻」这句出现，不留空窗
  const lightIn = t(clock.local, clock.atLine(1) + 2, clock.atLine(1) + 24);
  const pushIn = t(clock.local, clock.atLine(3) + 4, clock.atLine(3) + 26);
  const summerIn = t(clock.local, clock.atLine(4) + 4, clock.atLine(4) + 26);

  return (
    <g opacity={inP}>
      <Panel x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} radius={28} opacity={0.6} />
      <Txt x={CARD.x + 34} y={CARD.y + 40} size={21} color={palette.accent} weight={700} anchor="start" letter={3}>
        第二步 · 上升
      </Txt>

      {/* 同质量、不同体积 → 密度差异 */}
      <g opacity={lightIn}>
        <Txt x={CARD.x + 34} y={CARD.y + 96} size={25} color={C.ink} anchor="start" weight={700}>
          同样多的空气，热了就变大
        </Txt>

        {/* 两个方框：左边冷（分子挤），右边热（分子散） */}
        {[
          {x: CARD.x + 40, label: "冷空气", color: C.inkSoft, spread: 30, count: 16},
          {x: CARD.x + 380, label: "热空气", color: palette.accent2, spread: 46, count: 16},
        ].map((box) => (
          <g key={box.label}>
            <rect
              x={box.x}
              y={CARD.y + 126}
              width={310}
              height={170}
              rx={14}
              fill={C.panel}
              stroke={C.edge}
              strokeWidth={1.5}
            />
            {Array.from({length: box.count}).map((_, i) => {
              const cols = 4;
              const col = i % cols;
              const row = Math.floor(i / cols);
              const jitter = box.spread > 35 ? Math.sin(frame / 9 + i * 2.3) * 5 : Math.sin(frame / 9 + i * 2.3) * 1.4;
              return (
                <circle
                  key={i}
                  cx={box.x + 46 + col * (box.spread * 1.5) + jitter}
                  cy={CARD.y + 172 + row * (box.spread * 1.05) + jitter}
                  r={7}
                  fill={box.color}
                  opacity={0.8}
                />
              );
            })}
            <Txt x={box.x + 155} y={CARD.y + 326} size={21} color={box.color} weight={700}>
              {box.label}
            </Txt>
          </g>
        ))}

        {/* 密度结论：重量相同，体积大的更轻 */}
        <Txt x={CARD.x + CARD.w / 2} y={CARD.y + 372} size={20} color={C.inkSoft}>
          重量一样，占的地方大 → 密度小 → 更轻
        </Txt>
      </g>

      {/* 冷空气下沉把热空气顶上去 */}
      <g opacity={pushIn}>
        <Txt x={CARD.x + 34} y={CARD.y + 412} size={22} color={palette.accent} anchor="start" weight={700}>
          轻的往上浮，重的往下沉，于是就流动起来了
        </Txt>
        <Txt x={CARD.x + 34} y={CARD.y + 446} size={19} color={C.inkFaint} anchor="start">
          这个流动，叫「对流」
        </Txt>
      </g>

      {/* 生活迁移：热气球 / 夏天午后 */}
      <g opacity={summerIn}>
        <Txt x={CARD.x + 34} y={CARD.y + 492} size={20} color={C.inkSoft} anchor="start">
          热气球能飞、暖气片装低处，都是这个道理
        </Txt>
        <Txt x={CARD.x + 34} y={CARD.y + 526} size={20} color={C.inkSoft} anchor="start">
          夏天午后地面最热，上升气流最强 → 雨最多
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第三章：凝结                                                        */
/* ------------------------------------------------------------------ */

const CardCondense: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({frame, palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const overIn = t(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 26);
  const dropIn = t(clock.local, clock.atLine(4) + 4, clock.atLine(4) + 28);

  return (
    <g opacity={inP}>
      <Panel x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} radius={28} opacity={0.6} />
      <Txt x={CARD.x + 34} y={CARD.y + 40} size={21} color={palette.accent} weight={700} anchor="start" letter={3}>
        机制 · 凝结
      </Txt>

      {/* 上半：饱和度示意。一条容量刻度，水汽量超过就溢出 */}
      <g opacity={overIn}>
        <Txt x={CARD.x + 34} y={CARD.y + 96} size={25} color={C.ink} anchor="start" weight={700}>
          冷空气装不下那么多水汽
        </Txt>

        {/* 容量条：底 = 装满，右侧溢出的水滴 */}
        <g>
          <rect
            x={CARD.x + 34}
            y={CARD.y + 132}
            width={300}
            height={44}
            rx={10}
            fill="none"
            stroke={C.edge}
            strokeWidth={2}
          />
          <rect
            x={CARD.x + 34}
            y={CARD.y + 132}
            width={300 * 0.92}
            height={44}
            rx={10}
            fill={palette.accent}
            opacity={0.55}
          />
          <Txt x={CARD.x + 184} y={CARD.y + 155} size={19} color={C.bgTop} weight={700}>
            已装 92%
          </Txt>
          {/* 溢出的水珠，从这个条子的右端掉出来 */}
          {[0, 1, 2].map((i) => {
            const p = ((frame / 46 + i / 3) % 1 + 1) % 1;
            return (
              <circle
                key={i}
                cx={CARD.x + 344 + i * 26}
                cy={CARD.y + 154 + p * 54}
                r={7}
                fill={palette.accent}
                opacity={(1 - p) * overIn}
              />
            );
          })}
        </g>

        <Txt x={CARD.x + 34} y={CARD.y + 216} size={20} color={C.inkSoft} anchor="start">
          温度越低，能装的水汽越少
        </Txt>
      </g>

      {/* 下半：凝结成小水滴并附着在「凝结核」上 */}
      <g opacity={dropIn}>
        <line
          x1={CARD.x + 34}
          y1={CARD.y + 250}
          x2={CARD.x + CARD.w - 34}
          y2={CARD.y + 250}
          stroke={C.edge}
          strokeWidth={1.5}
          opacity={0.7}
        />
        <Txt x={CARD.x + 34} y={CARD.y + 288} size={25} color={C.ink} anchor="start" weight={700}>
          水汽变回小水滴
        </Txt>

        {/* 三颗「核 + 水膜」：核是灰尘/盐粒，水膜包在外面 */}
        {[0, 1, 2].map((i) => {
          const cx = CARD.x + 130 + i * 200;
          const cy = CARD.y + 400;
          const grow = range(frame, i * 12, i * 12 + 60, 0.55, 1);
          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r={40 * grow} fill={palette.accent} opacity={0.18} />
              <circle
                cx={cx}
                cy={cy}
                r={40 * grow}
                fill="none"
                stroke={palette.accent}
                strokeWidth={2}
                opacity={0.8}
              />
              {/* 凝结核：中间的小暗点 */}
              <circle cx={cx} cy={cy} r={6} fill={C.inkSoft} />
            </g>
          );
        })}

        <Txt x={CARD.x + CARD.w / 2} y={CARD.y + 476} size={20} color={C.inkSoft}>
          中间的小颗粒叫「凝结核」，尘埃、海盐都算
        </Txt>
        <Txt x={CARD.x + CARD.w / 2} y={CARD.y + 512} size={22} color={palette.accent} weight={700}>
          没有凝结核，水汽很难变成云
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第四章：水滴长大                                                     */
/* ------------------------------------------------------------------ */

const CardGrow: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({frame, palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const sizeIn = t(clock.local, 4, 26);
  const mergeIn = t(clock.local, clock.atLine(2) + 6, clock.atLine(2) + 28);
  const fallIn = t(clock.local, clock.atLine(3) + 4, clock.atLine(3) + 26);

  // 尺寸对比：云滴 0.02mm 与雨滴 2mm，直径差 100 倍。
  // 画面上不能按 100 倍画（雨滴会占满屏幕），所以按 1:9 压缩，
  // 数字仍然写真实值——视觉给感觉，数字给事实。
  return (
    <g opacity={inP}>
      <Panel x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} radius={28} opacity={0.6} />
      <Txt x={CARD.x + 34} y={CARD.y + 40} size={21} color={palette.accent} weight={700} anchor="start" letter={3}>
        机制 · 长大
      </Txt>

      {/* 尺寸对比 */}
      <g opacity={sizeIn}>
        <circle cx={CARD.x + 130} cy={CARD.y + 150} r={9} fill={palette.accent} opacity={0.9} />
        <Txt x={CARD.x + 176} y={CARD.y + 150} size={23} color={C.inkSoft} anchor="start">
          云滴 · 0.02 毫米
        </Txt>

        <circle cx={CARD.x + 130} cy={CARD.y + 240} r={54} fill={palette.accent} opacity={0.22} />
        <circle cx={CARD.x + 130} cy={CARD.y + 240} r={54} fill="none" stroke={palette.accent} strokeWidth={2} />
        <Txt x={CARD.x + 220} y={CARD.y + 232} size={23} color={palette.accent} anchor="start" weight={700}>
          雨滴 · 2 毫米
        </Txt>
        <Txt x={CARD.x + 220} y={CARD.y + 264} size={19} color={C.inkFaint} anchor="start">
          直径相差约 100 倍
        </Txt>
      </g>

      {/* 碰撞合并：两颗水滴靠近并粘成一颗 */}
      <g opacity={mergeIn}>
        <Txt x={CARD.x + 34} y={CARD.y + 348} size={24} color={C.ink} anchor="start" weight={700}>
          两条路：撞在一起，或者继续凝结
        </Txt>

        {(() => {
          const cycle = (frame % 90) / 90;
          const gap = range(cycle, 0, 1, 130, 0);
          const cx = CARD.x + CARD.w - 150;
          const cy = CARD.y + 430;
          return (
            <g>
              <circle cx={cx - gap / 2} cy={cy} r={20} fill={palette.accent} opacity={0.5} />
              <circle cx={cx + gap / 2} cy={cy} r={20} fill={palette.accent} opacity={0.5} />
              <circle cx={cx} cy={cy} r={20 + (1 - gap / 130) * 22} fill={palette.accent} opacity={cycle > 0.85 ? 0.75 : 0} />
            </g>
          );
        })()}

        <Txt x={CARD.x + 34} y={CARD.y + 496} size={19} color={C.inkSoft} anchor="start">
          撞一次合并一次，几十分钟就能长大
        </Txt>
      </g>

      {/* 空气托不住 → 掉落 */}
      <g opacity={fallIn}>
        <Txt x={CARD.x + CARD.w / 2} y={CARD.y + 540} size={22} color={palette.accent2} weight={700}>
          超过 2 毫米，重力赢过空气
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第五章：水循环                                                      */
/* ------------------------------------------------------------------ */

const CardCycle: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 26);

  // 四个环节，环形排布。这不是装饰性循环图，而是把前四章的关键词重新串一次
  const steps = [
    {label: "蒸发", color: palette.accent2},
    {label: "上升", color: palette.accent2},
    {label: "凝结", color: palette.accent},
    {label: "降水", color: palette.accent},
  ];

  return (
    <g opacity={inP}>
      <Panel x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} radius={28} opacity={0.6} />
      <Txt x={CARD.x + 34} y={CARD.y + 40} size={21} color={palette.accent} weight={700} anchor="start" letter={3}>
        全流程
      </Txt>

      <g transform={`translate(${CARD.x + CARD.w / 2} ${CARD.y + 268})`}>
        {/* 圆环 */}
        <circle r={150} fill="none" stroke={C.edge} strokeWidth={1.5} opacity={0.6} />

        {/* 四个环节 + 环形箭头 */}
        {steps.map((s, i) => {
          const a = -90 + i * 90;
          const rad = (a * Math.PI) / 180;
          const x = Math.cos(rad) * 150;
          const y = Math.sin(rad) * 150;
          const appear = t(clock.local, 6 + i * 14, 26 + i * 14);
          return (
            <g key={s.label} opacity={appear}>
              <circle cx={x} cy={y} r={34} fill={C.bgTop} stroke={s.color} strokeWidth={2.5} />
              <Txt x={x} y={y} size={21} color={s.color} weight={700}>
                {s.label}
              </Txt>
              {/* 顺时针箭头，表示「一直循环」 */}
              <Arrow
                from={{
                  x: Math.cos(((a + 26) * Math.PI) / 180) * 150,
                  y: Math.sin(((a + 26) * Math.PI) / 180) * 150,
                }}
                to={{
                  x: Math.cos(((a + 62) * Math.PI) / 180) * 150,
                  y: Math.sin(((a + 62) * Math.PI) / 180) * 150,
                }}
                color={C.inkFaint}
                width={2.4}
                head={10}
                bend={-16}
                opacity={0.8}
              />
            </g>
          );
        })}

        {/* 中心大字：这一集真正想让观众记住的数字 */}
        <Txt x={0} y={-14} size={22} color={C.inkSoft}>
          已经重复了
        </Txt>
        <Big x={0} y={36} size={62} color={palette.accent}>
          40 亿年
        </Big>
      </g>

      <Txt x={CARD.x + CARD.w / 2} y={CARD.y + 512} size={20} color={C.inkSoft}>
        水不会消失，只会换个地方待着
      </Txt>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第四章：降雨动画                                                    */
/* ------------------------------------------------------------------ */

const Rainfall: React.FC<{
  readonly progress: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly chapter: number;
  readonly clock: import("../viz").ChapterClock;
}> = ({progress, frame, palette, chapter, clock}) => {
  // 落雨阶段：水滴从云底落到地面。用固定种子保证每帧位置可复现（Remotion 要求确定性）
  const drops = Array.from({length: 16}).map((_, i) => {
    const seed = (i * 79.31) % 1;
    const x = SKY.left + 40 + ((i * 53.7) % (SKY.right - SKY.left - 80));
    const phase = ((frame / 34 + seed * 3) % 1 + 1) % 1;
    const fromY = altitudeY(1750);
    const y = fromY + phase * (SKY.ground - fromY);
    return {x, y, phase};
  });

  return (
    <g>
      {/* 只有开始掉之后才画雨丝 */}
      {progress > 0 && (
        <g opacity={Math.min(1, progress * 1.6)}>
          {drops.map((d, i) => {
            // 每滴只有在自己「掉到」地面以下才隐藏，形成连续雨幕
            if (d.phase > progress) return null;
            return (
              <line
                key={i}
                x1={d.x}
                y1={d.y - 22}
                x2={d.x}
                y2={d.y}
                stroke={palette.accent}
                strokeWidth={2.6}
                strokeLinecap="round"
                opacity={0.85}
              />
            );
          })}
        </g>
      )}

      {/* 落地溅起：地面上一圈圈扩大的弧 */}
      {chapter >= 3 && (
        <g opacity={progress}>
          {[0, 1, 2, 3, 4].map((i) => {
            const t0 = ((frame / 40 + i / 5) % 1 + 1) % 1;
            const x = SKY.left + 80 + i * 130;
            return (
              <ellipse
                key={i}
                cx={x}
                cy={SKY.ground + 2}
                rx={6 + t0 * 26}
                ry={(6 + t0 * 26) * 0.3}
                fill="none"
                stroke={palette.accent}
                strokeWidth={2}
                opacity={(1 - t0) * 0.6 * progress}
              />
            );
          })}
        </g>
      )}

      {/* 第四章的高亮：云底到地面之间的「长大区间」 */}
      {chapter === 3 && (
        <g opacity={t(clock.local, clock.atLine(3) + 6, clock.atLine(3) + 28) * 0.9}>
          <Focus
            x={SKY.left + 10}
            y={altitudeY(2400)}
            width={SKY.right - SKY.left - 20}
            height={altitudeY(600) - altitudeY(2400)}
            color={palette.accent2}
            radius={18}
          />
          <Txt x={SKY.right - 24} y={altitudeY(2400) - 22} size={19} color={palette.accent2} anchor="end">
            这一段，水滴一边掉一边长大
          </Txt>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第五章：闭环                                                        */
/* ------------------------------------------------------------------ */

const CycleLoop: React.FC<{
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({palette, clock}) => {
  const p = t(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 40);
  if (p <= 0) return null;

  // 一上一下两条长弧，围成闭环：左边上升（蒸发），右边下降（降水）
  return (
    <g opacity={p * 0.85}>
      <Arrow
        from={{x: SKY.left + 60, y: SKY.ground - 20}}
        to={{x: SKY.left + 60, y: altitudeY(1500)}}
        color={palette.accent2}
        width={3}
        head={13}
        dash
        bend={40}
        progress={p}
      />
      <Arrow
        from={{x: SKY.right - 60, y: altitudeY(1500)}}
        to={{x: SKY.right - 60, y: SKY.ground - 20}}
        color={palette.accent}
        width={3}
        head={13}
        progress={p}
      />
    </g>
  );
};
