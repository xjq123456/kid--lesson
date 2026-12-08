import React from "react";
import {C} from "../theme";
import type {DiagramProps} from "../ExplainEpisode";
import {Arrow, Flow, Leader, Panel, Txt, since, t} from "../viz";

/**
 * 第 3 集示意图：风
 *
 * ## 构图：一张气压地图 + 一条剖面
 *
 * ```
 *  ┌──────────────────────────┬─────────────┐
 *  │  上：气压地图（俯视）      │  右：水池   │
 *  │  H 高压 → L 低压          │  类比示意   │
 *  ├──────────────────────────┤             │
 *  │  下：剖面（侧视）          │             │
 *  │  冷空气下沉 / 热空气上升   │             │
 *  └──────────────────────────┴─────────────┘
 * ```
 *
 * ## 为什么用「水池 + 管子」这个类比
 *
 * 气压是看不见的，观众没有直觉。水池的水位差是**人人都有直觉**的东西。
 * 所以第一章结尾就把水池图摆出来，之后整集都把它留在右侧常驻——
 * 每次说到「气压差」，观众眼睛可以随时飘到右边确认「哦，就是水位差」。
 *
 * 类比必须全程在场，而不是讲完就撤。撤掉之后观众就得靠回忆，
 * 而回忆类比比看着类比难得多。
 *
 * ## H / L 的位置是固定的
 *
 * 高压永远在左、低压永远在右。这样「风从左吹到右」这条主线
 * 在每一章都成立，观众不需要每次重新判断方向。
 * （真实地图上高压低压位置会变，但讲解图要的是可预测性。）
 */

/* 上半区：气压地图 */
const MAP = {x: 40, y: 92, w: 1080, h: 296} as const;
/* 下半区：侧视剖面 */
const SIDE = {x: 40, y: 412, w: 1080, h: 240} as const;
/* 右侧：水池类比（第 2 章起常驻） */
const POOL = {x: 1152, y: 92, w: 576, h: 560} as const;

/** 高压中心与低压中心（地图坐标） */
const HIGH = {x: MAP.x + 208, y: MAP.y + 148} as const;
const LOW = {x: MAP.x + MAP.w - 208, y: MAP.y + 148} as const;

export const WindDiagram: React.FC<DiagramProps> = ({chapter, frame, palette, clock}) => {
  return (
    <>
      <AirMassMap chapter={chapter} frame={frame} palette={palette} clock={clock} />
      <CrossSection chapter={chapter} frame={frame} palette={palette} clock={clock} />

      {/* 水池类比：第 2 章（讲气压差）起出现，之后常驻 */}
      <g key={`pool-${chapter >= 1 ? "on" : "off"}`}>
        {chapter >= 1 && <PoolAnalogy chapter={chapter} frame={frame} palette={palette} clock={clock} />}
      </g>

      {/* 第四章：三种尺度的风，在地图上叠加标注 */}
      {chapter === 3 && <WindScales palette={palette} clock={clock} frame={frame} />}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 气压地图                                                            */
/* ------------------------------------------------------------------ */

const AirMassMap: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, frame, palette, clock}) => {
  const inP = t(clock.local, 0, 24);

  // 第 1 章：只显示「空气在动」；第 2 章才出现 H / L 与气压等值线
  const showPressure = chapter >= 1;
  /*
   * H / L 的入场时机必须用**固定局部帧**，不能用 clock.atLine(n)。
   *
   * atLine(n) 取的是「当前本章第 n 句」，而章节切换后本章的句子下标会归零重排。
   * 早期版本写成 atLine(5)，结果在第三章（空气流动）里它会指向该章的第 6 句——
   * 于是已经出现过的 H / L 在整个第三、四章里反复消失又重新入场。
   * 这里改为「进入气压章后 4 帧即出现」，之后所有章节保持常亮。
   */
  const hIn = since(chapter, clock, 1, 24);

  // 等值线：围绕高压中心的同心椭圆，越靠内气压越高（用透明度表达）
  const rings = [0.92, 0.74, 0.56, 0.38];

  return (
    <g opacity={inP}>
      <Panel x={MAP.x} y={MAP.y} width={MAP.w} height={MAP.h} radius={24} opacity={0.5} />
      <Txt x={MAP.x + 26} y={MAP.y + 34} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        俯视 · 地面气压
      </Txt>

      {/* 等压线 */}
      {showPressure &&
        rings.map((r, i) => (
          <ellipse
            key={`h${i}`}
            cx={HIGH.x}
            cy={HIGH.y}
            rx={190 * r}
            ry={126 * r}
            fill="none"
            stroke={palette.accent2}
            strokeWidth={1.6}
            opacity={0.34 * (1 - i * 0.12)}
            strokeDasharray="6 9"
          />
        ))}
      {showPressure &&
        rings.map((r, i) => (
          <ellipse
            key={`l${i}`}
            cx={LOW.x}
            cy={LOW.y}
            rx={190 * r}
            ry={126 * r}
            fill="none"
            stroke={palette.accent}
            strokeWidth={1.6}
            opacity={0.34 * (1 - i * 0.12)}
            strokeDasharray="6 9"
          />
        ))}

      {/* 高压 / 低压标记。H 用暖色、L 用冷色，和「热=高压（其实是热低压，
          但这里指空气堆积的高压区）」的直觉保持一致：暖色区域空气多 */}
      {showPressure && (
        <g opacity={hIn}>
          <circle cx={HIGH.x} cy={HIGH.y} r={46} fill={palette.accent2} opacity={0.16} />
          <Txt x={HIGH.x} y={HIGH.y - 6} size={40} color={palette.accent2} weight={800} mono>
            H
          </Txt>
          <Txt x={HIGH.x} y={HIGH.y + 58} size={19} color={palette.accent2}>
            高压 · 空气挤
          </Txt>

          <circle cx={LOW.x} cy={LOW.y} r={46} fill={palette.accent} opacity={0.16} />
          <Txt x={LOW.x} y={LOW.y - 6} size={40} color={palette.accent} weight={800} mono>
            L
          </Txt>
          <Txt x={LOW.x} y={LOW.y + 58} size={19} color={palette.accent}>
            低压 · 空气稀
          </Txt>
        </g>
      )}

      {/* 风：一串从 H 流向 L 的箭头。第 3 章起才是主角 */}
      {chapter >= 2 && (
        <g>
          {[0, 1, 2].map((row) => {
            const y = HIGH.y - 56 + row * 56;
            /*
             * 同理，入场动画只在「第 3 章（空气流动）」这一章播放。
             * 后面的章节必须保持 1，否则每次换章风箭头都会重新生长一遍，
             * 看起来像画面在抽搐。
             */
            const appear = since(chapter, clock, 2, 22 + row * 6);
            return (
              <g key={row} opacity={appear}>
                <Arrow
                  from={{x: HIGH.x + 54, y}}
                  to={{x: LOW.x - 54, y}}
                  color={palette.accent}
                  width={row === 1 ? 4 : 2.6}
                  head={13}
                  bend={row === 1 ? 0 : row === 0 ? 18 : -18}
                  opacity={row === 1 ? 1 : 0.66}
                  progress={since(chapter, clock, 2, 30)}
                />
                <Flow
                  from={{x: HIGH.x + 54, y}}
                  to={{x: LOW.x - 54, y}}
                  color={palette.accent}
                  frame={frame}
                  count={3}
                  speed={52}
                  size={4.5}
                  bend={row === 1 ? 0 : row === 0 ? 18 : -18}
                  opacity={0.75}
                />
              </g>
            );
          })}

          {/* 「气压差越大，风越大」的量化标注 */}
          <g opacity={t(clock.local, clock.atLine(4) + 6, clock.atLine(4) + 28)}>
            <Leader
              from={{x: (HIGH.x + LOW.x) / 2, y: HIGH.y - 74}}
              to={{x: (HIGH.x + LOW.x) / 2, y: MAP.y + 68}}
              color={C.inkSoft}
            />
            <Panel
              x={(HIGH.x + LOW.x) / 2 - 132}
              y={MAP.y + 20}
              width={264}
              height={44}
              radius={22}
              strong
            />
            <Txt x={(HIGH.x + LOW.x) / 2} y={MAP.y + 43} size={20} color={C.ink}>
              差得越大，风越大
            </Txt>
          </g>
        </g>
      )}

      {/* 第 1 章的引导语：先让观众接受「空气是一团实体」 */}
      {chapter === 0 && (
        <g opacity={t(clock.local, clock.atLine(2) + 6, clock.atLine(2) + 30)}>
          <Txt x={MAP.x + MAP.w / 2} y={MAP.y + MAP.h - 58} size={24} color={C.ink} weight={700}>
            空气是一大团实实在在的东西
          </Txt>
          <Txt x={MAP.x + MAP.w / 2} y={MAP.y + MAP.h - 24} size={19} color={C.inkSoft}>
            它很轻，但确实有重量、有体积
          </Txt>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 侧视剖面                                                            */
/* ------------------------------------------------------------------ */

const CrossSection: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, frame, palette, clock}) => {
  const inP = t(clock.local, 4, 26);
  if (inP <= 0) return null;

  const groundY = SIDE.y + SIDE.h - 34;
  const hotX = SIDE.x + 260;
  const coldX = SIDE.x + SIDE.w - 260;

  // 第三章：讲「从高压流向低压」时，底层出现一条横向风的箭头
  const windIn = chapter >= 2 ? t(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 30) : 0;

  return (
    <g opacity={inP}>
      <Panel x={SIDE.x} y={SIDE.y} width={SIDE.w} height={SIDE.h} radius={24} opacity={0.5} />
      <Txt x={SIDE.x + 26} y={SIDE.y + 32} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        侧视 · 空气怎么走
      </Txt>

      {/* 地面 */}
      <line
        x1={SIDE.x + 20}
        y1={groundY}
        x2={SIDE.x + SIDE.w - 20}
        y2={groundY}
        stroke={C.edge}
        strokeWidth={2}
      />

      {/* 热源：左下的暖色区 */}
      <ellipse cx={hotX} cy={groundY} rx={132} ry={18} fill={palette.accent2} opacity={0.3} />
      <Txt x={hotX} y={groundY + 24} size={18} color={palette.accent2}>
        受热 → 空气变轻上升
      </Txt>

      {/* 冷源：右下 */}
      <ellipse cx={coldX} cy={groundY} rx={132} ry={18} fill={palette.accent} opacity={0.24} />
      <Txt x={coldX} y={groundY + 24} size={18} color={palette.accent}>
        变冷 → 空气变重下沉
      </Txt>

      {/* 上升箭头 */}
      <Arrow
        from={{x: hotX, y: groundY - 16}}
        to={{x: hotX, y: SIDE.y + 84}}
        color={palette.accent2}
        width={3.4}
        head={12}
        bend={-22}
        progress={t(clock.local, 16, 42)}
      />
      <Flow
        from={{x: hotX, y: groundY - 16}}
        to={{x: hotX, y: SIDE.y + 90}}
        color={palette.accent2}
        frame={frame}
        count={3}
        speed={56}
        size={4.5}
        bend={-22}
      />

      {/* 下沉箭头 */}
      <Arrow
        from={{x: coldX, y: SIDE.y + 84}}
        to={{x: coldX, y: groundY - 16}}
        color={palette.accent}
        width={3.4}
        head={12}
        bend={22}
        dash
        progress={t(clock.local, 20, 46)}
      />

      {/* 高空回流：从热区上方流向冷区上方，形成闭环 */}
      <Arrow
        from={{x: hotX + 40, y: SIDE.y + 76}}
        to={{x: coldX - 40, y: SIDE.y + 76}}
        color={C.inkFaint}
        width={2.4}
        head={10}
        dash
        bend={-16}
        opacity={0.7}
      />

      {/* 底层风：从冷（高压）吹向热（低压）——这是观众实际感受到的「风」 */}
      <g opacity={windIn}>
        <Arrow
          from={{x: coldX - 60, y: groundY - 52}}
          to={{x: hotX + 60, y: groundY - 52}}
          color={palette.accent}
          width={5}
          head={16}
          progress={t(clock.local, clock.atLine(1) + 6, clock.atLine(1) + 30)}
        />
        <Txt x={(hotX + coldX) / 2} y={groundY - 74} size={22} color={palette.accent} weight={700}>
          这就是风
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 水池类比                                                            */
/* ------------------------------------------------------------------ */

const PoolAnalogy: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, frame, palette, clock}) => {
  const inP = t(clock.local, 6, 30);

  // 左池水位高、右池水位低。连管一旦打开，水从左流到右，水位逐渐接近
  const baseH = 300;
  const diff = 120;
  const openP = t(clock.local, clock.atLine(7) + 6, clock.endLine(7));
  // 水位在流动中趋同，但永远差一点（保留差值，隐喻气压差持续存在）
  const leftH = baseH - diff * openP * 0.56;
  const rightH = baseH - diff + diff * openP * 0.56;

  const poolW = 200;
  const leftX = POOL.x + 60;
  const rightX = POOL.x + POOL.w - 60 - poolW;
  const bottomY = POOL.y + 400;

  return (
    <g opacity={inP}>
      <Panel x={POOL.x} y={POOL.y} width={POOL.w} height={POOL.h} radius={24} opacity={0.5} />
      <Txt x={POOL.x + 26} y={POOL.y + 34} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        类比 · 两个水池
      </Txt>

      {/* 左池（高水位 = 高压） */}
      {[
        {x: leftX, h: leftH, color: palette.accent2, label: "多"},
        {x: rightX, h: rightH, color: palette.accent, label: "少"},
      ].map((pool) => (
        <g key={pool.x}>
          <rect
            x={pool.x}
            y={bottomY - pool.h}
            width={poolW}
            height={pool.h}
            rx={6}
            fill={pool.color}
            opacity={0.26}
          />
          <rect
            x={pool.x}
            y={bottomY - pool.h}
            width={poolW}
            height={pool.h}
            rx={6}
            fill="none"
            stroke={pool.color}
            strokeWidth={2}
          />
          <Txt x={pool.x + poolW / 2} y={bottomY - pool.h - 20} size={21} color={pool.color} weight={700}>
            {pool.label}
          </Txt>
        </g>
      ))}

      {/* 连通管 */}
      <rect
        x={leftX + poolW}
        y={bottomY - 56}
        width={rightX - leftX - poolW}
        height={56}
        fill="none"
        stroke={C.edge}
        strokeWidth={2}
      />

      {/* 管中流动的水：只在第 2 章讲「水一定从多流向少」时出现 */}
      {openP > 0 && (
        <g opacity={openP}>
          <Flow
            from={{x: leftX + poolW + 10, y: bottomY - 28}}
            to={{x: rightX - 10, y: bottomY - 28}}
            color={palette.accent2}
            frame={frame}
            count={5}
            speed={34}
            size={6}
            opacity={0.95}
          />
        </g>
      )}

      {/* 文字说明：随着章节推进换一句，但位置固定 */}
      <g>
        <Txt x={POOL.x + POOL.w / 2} y={POOL.y + 456} size={21} color={C.ink} weight={700}>
          {chapter === 1 ? "水从多的流向少的" : chapter === 2 ? "空气也一样" : "气压差一直在，风就不会停"}
        </Txt>
      </g>

      {/* 第四章：把三种风对应到这张类比图上 */}
      {chapter === 3 && (
        <g opacity={t(clock.local, clock.atLine(1) + 6, clock.atLine(1) + 30)}>
          <Txt x={POOL.x + POOL.w / 2} y={POOL.y + 498} size={19} color={C.inkSoft}>
            差别只在「池子有多大、水位差多少」
          </Txt>
          <Txt x={POOL.x + POOL.w / 2} y={POOL.y + 528} size={19} color={C.inkSoft}>
            小池子 → 微风；巨大水池 → 台风
          </Txt>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 第四章：三种尺度                                                    */
/* ------------------------------------------------------------------ */

const WindScales: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock, frame}) => {
  const rows = [
    {at: 1, label: "海风 / 陆风", scale: "几公里", note: "海边白天与夜晚"},
    {at: 4, label: "季风", scale: "上千公里", note: "季节变化"},
    {at: 5, label: "台风", scale: "几百公里", note: "气压差极端大"},
  ];

  return (
    <g>
      {rows.map((row, i) => {
        const appear = t(clock.local, clock.atLine(row.at) + 8, clock.atLine(row.at) + 32);
        if (appear <= 0) return null;
        const y = MAP.y + 56 + i * 78;
        return (
          <g key={row.label} opacity={appear} transform={`translate(${(1 - appear) * 18} 0)`}>
            <Panel x={MAP.x + MAP.w - 372} y={y - 30} width={348} height={62} radius={18} strong />
            <Txt x={MAP.x + MAP.w - 352} y={y} size={21} color={palette.accent} weight={700} anchor="start">
              {row.label}
            </Txt>
            <Txt x={MAP.x + MAP.w - 352} y={y + 22} size={17} color={C.inkFaint} anchor="start">
              {row.note}
            </Txt>
            <Txt x={MAP.x + MAP.w - 40} y={y + 4} size={18} color={C.inkSoft} anchor="end">
              {row.scale}
            </Txt>
          </g>
        );
      })}

      {/* 台风特写：螺旋。放在地图中央，因为它是第四章的高潮 */}
      {t(clock.local, clock.atLine(5) + 6, clock.atLine(5) + 34) > 0 && (
        <g
          opacity={t(clock.local, clock.atLine(5) + 6, clock.atLine(5) + 34)}
          transform={`translate(${MAP.x + MAP.w / 2} ${MAP.y + MAP.h / 2 + 16})`}
        >
          {[0, 1, 2].map((ring) => {
            const r = 34 + ring * 30;
            const rot = frame * (1.6 - ring * 0.3);
            return (
              <g key={ring} transform={`rotate(${rot})`}>
                {Array.from({length: 5}).map((_, i) => {
                  const a0 = (i / 5) * Math.PI * 2;
                  const a1 = a0 + 0.62;
                  return (
                    <Arrow
                      key={i}
                      from={{x: Math.cos(a0) * r, y: Math.sin(a0) * r * 0.66}}
                      to={{x: Math.cos(a1) * r, y: Math.sin(a1) * r * 0.66}}
                      color={palette.accent}
                      width={2.4}
                      head={9}
                      bend={-10}
                      opacity={0.5 + ring * 0.16}
                    />
                  );
                })}
              </g>
            );
          })}
          {/* 台风眼 */}
          <circle r={15} fill={C.bgTop} stroke={palette.accent} strokeWidth={2} opacity={0.9} />
          <Txt x={0} y={-54} size={18} color={palette.accent} weight={700}>
            台风眼
          </Txt>
        </g>
      )}
    </g>
  );
};
