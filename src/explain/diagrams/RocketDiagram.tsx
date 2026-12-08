import React from "react";
import {C} from "../theme";
import type {DiagramProps} from "../ExplainEpisode";
import {Arrow, Big, Panel, Txt, t} from "../viz";

/**
 * 第 6 集示意图：火箭
 *
 * ## 构图：一颗地球 + 三条轨道
 *
 * ```
 *   ┌─────────────────────────────┬────────────┐
 *   │        地球（左下，常驻）      │  右：数据   │
 *   │   三条轨迹：                 │  卡片      │
 *   │   ① 掉下来  ② 飞出去  ③ 绕圈   │            │
 *   └─────────────────────────────┴────────────┘
 * ```
 *
 * ## 为什么用「同一张地球 + 三条轨迹」而不是三张图
 *
 * 这一集的核心认知是「**同样的引力，不同的速度，结果完全不同**」。
 * 三张独立的图会让观众以为这是三种不同的物理情境；
 * 画在同一张地球上的三条轨迹，才能让「速度是唯一变量」这个要点被看见。
 *
 * 所以第二章末尾三条轨迹会同时出现在画面上：一条砸地、一条飞走、一条绕圈。
 * 这个「三选一同时在眼前」的画面，就是整集的认知爆点。
 *
 * ## 地球不画成球
 *
 * 画成左侧一段巨大的圆弧（地球表面的局部），而不是一整个小球。
 * 因为真正需要展示的是「地面在弯曲」这件事——
 * 只有地面足够大、弯曲足够缓，观众才能理解「石头一直往下掉但掉不到地上」。
 */
const EARTH = {
  cx: 260,
  cy: 1060,
  r: 760,
} as const;

/** 地表上的点：角度 0 度 = 正上方 */
const surfacePoint = (angleDeg: number, extra = 0) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: EARTH.cx + Math.cos(rad) * (EARTH.r + extra),
    y: EARTH.cy + Math.sin(rad) * (EARTH.r + extra),
  };
};

export const RocketDiagram: React.FC<DiagramProps> = ({chapter, frame, palette, clock}) => {
  return (
    <>
      <Earth chapter={chapter} frame={frame} palette={palette} clock={clock} />
      <Trajectories chapter={chapter} frame={frame} palette={palette} clock={clock} />

      <g key={`card-${chapter}`}>
        {chapter === 0 && <CardGravity palette={palette} clock={clock} frame={frame} />}
        {chapter === 1 && <CardThrow palette={palette} clock={clock} frame={frame} />}
        {chapter === 2 && <CardSpeed palette={palette} clock={clock} frame={frame} />}
        {chapter === 3 && <CardAscent palette={palette} clock={clock} frame={frame} />}
        {chapter === 4 && <CardStage palette={palette} clock={clock} frame={frame} />}
      </g>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 地球                                                                */
/* ------------------------------------------------------------------ */

const Earth: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, palette, clock}) => {
  const inP = t(clock.local, 0, 22);

  // 第一章：引力箭头从地表向内指
  const gravIn = chapter === 0 ? t(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 28) : 0;

  return (
    <g opacity={inP}>
      {/* 地球本体：一段巨大圆弧。填充暗色，边缘发光 */}
      <circle cx={EARTH.cx} cy={EARTH.cy} r={EARTH.r + 40} fill={palette.accent} opacity={0.05} />
      <circle cx={EARTH.cx} cy={EARTH.cy} r={EARTH.r} fill="rgba(12, 20, 36, 0.92)" stroke={palette.accent} strokeWidth={2.5} opacity={0.9} />

      {/* 大气层：极淡的一圈 */}
      <circle
        cx={EARTH.cx}
        cy={EARTH.cy}
        r={EARTH.r + 30}
        fill="none"
        stroke={palette.accent}
        strokeWidth={1.4}
        opacity={0.22}
        strokeDasharray="3 9"
      />

      {/* 地表上的「山河」线条，提示这是地面 */}
      <g opacity={0.4}>
        {[0, 1, 2].map((i) => {
          const a0 = 26 + i * 10;
          const p1 = surfacePoint(a0);
          const p2 = surfacePoint(a0 + 5);
          return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={palette.accent} strokeWidth={2} />;
        })}
      </g>

      {/* 引力箭头：指向地心 */}
      <g opacity={gravIn}>
        {[-14, 0, 14].map((a, i) => {
          const outer = surfacePoint(a, 108);
          const inner = surfacePoint(a, 26);
          return (
            <g key={a}>
              <Arrow
                from={outer}
                to={inner}
                color={palette.accent}
                width={3.4}
                head={13}
                opacity={i === 1 ? 1 : 0.65}
                progress={t(clock.local, clock.atLine(1) + 6 + Math.abs(i - 1) * 8, clock.atLine(1) + 30 + Math.abs(i - 1) * 8)}
              />
            </g>
          );
        })}
        <Txt x={surfacePoint(-30, 130).x} y={surfacePoint(-30, 130).y} size={24} color={palette.accent} weight={800}>
          引力
        </Txt>
      </g>

      {/* 山：牛顿思想实验的发射点 */}
      {chapter === 1 && <Mountain clock={clock} />}
    </g>
  );
};

/** 山顶：扔石头的起点。颜色统一用 C 常量，不依赖本集调色板 */
const Mountain: React.FC<{
  readonly clock: import("../viz").ChapterClock;
}> = ({clock}) => {
  const inP = t(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 30);
  const base = surfacePoint(0, 0);
  const peakY = base.y - 150;

  return (
    <g opacity={inP}>
      <path
        d={`M ${base.x - 120} ${base.y} L ${base.x} ${peakY} L ${base.x + 120} ${base.y} Z`}
        fill={C.panelStrong}
        stroke={C.inkSoft}
        strokeWidth={2}
      />
      <Txt x={base.x} y={peakY - 26} size={20} color={C.inkSoft}>
        很高的山
      </Txt>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 轨迹                                                                */
/* ------------------------------------------------------------------ */

const Trajectories: React.FC<{
  readonly chapter: number;
  readonly frame: number;
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
}> = ({chapter, frame, palette, clock}) => {
  // 第二章：三条轨迹依次出现（慢 / 中 / 快），最后一条绕圈
  // 第三章：只剩绕圈那条，并标注速度
  const showSlow = chapter === 1 && clock.local > clock.atLine(2);
  const showMid = chapter === 1 && clock.local > clock.atLine(3);
  const showFast = chapter === 1 && clock.local > clock.atLine(4) + 10;
  const showOrbit = chapter >= 2 || (chapter === 1 && clock.local > clock.atLine(5) + 10);

  const apex = surfacePoint(0, 0);
  const start = {x: apex.x, y: apex.y - 150};

  /** 抛物线：从山顶扔出，落回地表。speedFactor 决定落点远近 */
  const parabola = (speedFactor: number, pts = 36) => {
    const dist = 200 + speedFactor * 420;
    const out: {x: number; y: number}[] = [];
    for (let i = 0; i <= pts; i++) {
      const u = i / pts;
      const x = start.x + u * dist;
      // 抛物线下坠，落地时贴着地表
      const groundY = surfacePoint((u * dist) / EARTH.r * 57.3).y;
      const y = start.y + (groundY - start.y) * u * u;
      out.push({x, y});
    }
    return out;
  };

  /** 轨道：绕地球的椭圆。只有速度足够快才能闭合 */
  const orbit = (radius: number, pts = 90) => {
    const out: {x: number; y: number}[] = [];
    for (let i = 0; i <= pts; i++) {
      const a = -90 + (i / pts) * 360;
      out.push(surfacePoint(a * 0 + a, radius));
    }
    return out;
  };

  const toPath = (pts: {x: number; y: number}[], upto = 1) => {
    const n = Math.max(2, Math.floor(pts.length * upto));
    return pts.slice(0, n).map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  };

  return (
    <g>
      {/* 慢：砸在近处 */}
      {showSlow && (
        <g opacity={t(clock.local, clock.atLine(2) + 2, clock.atLine(2) + 18)}>
          <path d={toPath(parabola(0.12))} fill="none" stroke={C.inkSoft} strokeWidth={2.4} strokeDasharray="7 6" />
          <Txt x={start.x + 110} y={start.y + 130} size={17} color={C.inkSoft} anchor="start">
            扔得慢 → 很快落地
          </Txt>
        </g>
      )}

      {/* 中：飞得远一些 */}
      {showMid && (
        <g opacity={t(clock.local, clock.atLine(3) + 2, clock.atLine(3) + 18)}>
          <path d={toPath(parabola(0.45))} fill="none" stroke={C.inkSoft} strokeWidth={2.4} strokeDasharray="7 6" />
          <Txt x={start.x + 330} y={start.y + 210} size={17} color={C.inkSoft} anchor="start">
            快一点 → 落得更远
          </Txt>
        </g>
      )}

      {/* 快：几乎绕过去 */}
      {showFast && (
        <g opacity={t(clock.local, clock.atLine(4) + 8, clock.atLine(4) + 24)}>
          <path d={toPath(parabola(0.95))} fill="none" stroke={palette.accent2} strokeWidth={2.6} strokeDasharray="7 6" />
          <Txt x={start.x + 620} y={start.y + 120} size={17} color={palette.accent2} anchor="start">
            再快 → 落到山后面
          </Txt>
        </g>
      )}

      {/* 闭合轨道：第一宇宙速度 */}
      {showOrbit && (
        <g opacity={showOrbit ? 1 : 0}>
          {(() => {
            const pts = orbit(EARTH.r + 190);
            const cycle = chapter >= 2 ? (frame % 210) / 210 : Math.min(1, Math.max(0, (clock.local - clock.atLine(5) - 10) / 70));
            return (
              <>
                <path
                  d={toPath(pts)}
                  fill="none"
                  stroke={palette.accent2}
                  strokeWidth={3}
                  opacity={0.5}
                  strokeDasharray="10 8"
                />
                {/* 沿轨道运动的飞行器 */}
                {(() => {
                  const idx = Math.floor(cycle * (pts.length - 1));
                  const p = pts[idx];
                  const pPrev = pts[Math.max(0, idx - 1)];
                  const ang = (Math.atan2(p.y - pPrev.y, p.x - pPrev.x) * 180) / Math.PI;
                  return (
                    <g transform={`translate(${p.x} ${p.y}) rotate(${ang})`}>
                      <circle r={9} fill={palette.accent2} />
                      <circle r={18} fill={palette.accent2} opacity={0.2} />
                    </g>
                  );
                })()}
                <Txt x={start.x + 40} y={start.y - 96} size={19} color={palette.accent2} weight={700} anchor="start">
                  一直掉，但掉不到地上
                </Txt>
              </>
            );
          })()}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 1：引力                                                        */
/* ------------------------------------------------------------------ */

const CardGravity: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const hardIn = t(clock.local, clock.atLine(4) + 4, clock.atLine(4) + 28);

  return (
    <g opacity={inP}>
      <Panel x={1120} y={110} width={660} height={520} radius={26} opacity={0.5} />
      <Txt x={1152} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        先理解困难在哪
      </Txt>

      <Txt x={1152} y={200} size={23} color={C.ink} anchor="start" weight={700}>
        地球一直把所有东西往下拉
      </Txt>

      {/* 三个示例：跳起、苹果、卫星 */}
      {[
        {y: 258, text: "你跳起来，会落回地面"},
        {y: 302, text: "苹果熟了，会掉下来"},
        {y: 346, text: "月亮没掉下来，是因为它在横着跑"},
      ].map((row, i) => (
        <g key={row.text}>
          <circle cx={1164} cy={row.y - 6} r={4} fill={palette.accent} opacity={0.8} />
          <Txt x={1184} y={row.y} size={20} color={i === 2 ? palette.accent2 : C.inkSoft} anchor="start">
            {row.text}
          </Txt>
        </g>
      ))}

      {/* 误解：力气大就能一直往上顶 */}
      <g opacity={hardIn}>
        <line x1={1152} y1={390} x2={1748} y2={390} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1152} y={426} size={21} color={C.warn} anchor="start" weight={700}>
          ✗ 光用力气往上顶，是不够的
        </Txt>
        <Txt x={1152} y={464} size={20} color={C.inkSoft} anchor="start">
          发动机一关，立刻掉回去
        </Txt>
        <Txt x={1152} y={514} size={21} color={palette.accent2} anchor="start" weight={700}>
          需要的是「快」，不是「力气大」
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 2：扔石头                                                      */
/* ------------------------------------------------------------------ */

const CardThrow: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);

  const rows = [
    {at: 2, label: "慢", result: "很快落地", color: C.inkSoft},
    {at: 3, label: "快一点", result: "落得更远", color: C.inkSoft},
    {at: 4, label: "再快", result: "飞过山河", color: palette.accent2},
    {at: 5, label: "足够快", result: "绕着地球转", color: palette.accent2},
  ];

  return (
    <g opacity={inP}>
      <Panel x={1120} y={110} width={660} height={520} radius={26} opacity={0.5} />
      <Txt x={1152} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        牛顿的思想实验
      </Txt>

      <Txt x={1152} y={196} size={22} color={C.ink} anchor="start" weight={700}>
        站在很高的山上，往前扔石头
      </Txt>

      {/* 四行对比：扔的速度 → 结果 */}
      {rows.map((row, i) => {
        const o = t(clock.local, clock.atLine(row.at) + 2, clock.atLine(row.at) + 22);
        if (o <= 0) return null;
        const y = 252 + i * 66;
        return (
          <g key={row.label} opacity={o} transform={`translate(${(1 - o) * 14} 0)`}>
            <Txt x={1152} y={y} size={21} color={C.inkSoft} anchor="start" weight={700}>
              {row.label}
            </Txt>
            <Arrow from={{x: 1268, y: y - 7}} to={{x: 1330, y: y - 7}} color={row.color} width={2.4} head={10} />
            <Txt x={1352} y={y} size={21} color={row.color} anchor="start" weight={i >= 2 ? 700 : 500}>
              {row.result}
            </Txt>
          </g>
        );
      })}

      {/* 关键洞察 */}
      <g opacity={t(clock.local, clock.atLine(6) + 4, clock.atLine(6) + 32)}>
        <line x1={1152} y1={516} x2={1748} y2={516} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1152} y={556} size={21} color={palette.accent2} anchor="start" weight={800}>
          它一直在往下掉，只是地面也在往后退
        </Txt>
        <Txt x={1152} y={598} size={19} color={C.inkFaint} anchor="start">
          速度足够快时，就永远不会落地
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 3：第一宇宙速度                                                 */
/* ------------------------------------------------------------------ */

const CardSpeed: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);
  const numIn = t(clock.local, clock.atLine(1) + 4, clock.atLine(1) + 32);

  return (
    <g opacity={inP}>
      <Panel x={1120} y={110} width={660} height={520} radius={26} opacity={0.5} />
      <Txt x={1152} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        关键数字
      </Txt>

      {/* 大数字：7.9 km/s */}
      <g opacity={numIn}>
        <Big x={1450} y={252} size={104} color={palette.accent2}>
          7.9
        </Big>
        <Txt x={1450} y={306} size={30} color={palette.accent2} weight={700}>
          公里 / 秒
        </Txt>

        {/* 换算 */}
        <line x1={1152} y1={344} x2={1748} y2={344} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1450} y={386} size={22} color={C.inkSoft}>
          一小时 28000 多公里
        </Txt>
        <Txt x={1450} y={426} size={20} color={C.inkFaint}>
          北京到上海只要两分半
        </Txt>
      </g>

      {/* 第一宇宙速度 */}
      <g opacity={t(clock.local, clock.atLine(4) + 4, clock.atLine(4) + 28)}>
        <Panel x={1250} y={452} width={400} height={54} radius={27} strong />
        <Txt x={1450} y={480} size={24} color={palette.accent} weight={800}>
          第一宇宙速度
        </Txt>
      </g>

      {/* 结论 */}
      <g opacity={t(clock.local, clock.atLine(6) + 4, clock.atLine(6) + 32)}>
        <Txt x={1450} y={548} size={22} color={C.ink} weight={800}>
          关掉发动机也不会掉
        </Txt>
        <Txt x={1450} y={588} size={20} color={C.inkSoft}>
          关键不是力气，是速度
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 4：上升段                                                      */
/* ------------------------------------------------------------------ */

const CardAscent: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);

  // 轨迹：先垂直上升，然后逐渐转弯。用一个四分之一圆弧表示
  const x0 = 1180;
  const y0 = 560;
  const h = 340;

  const turnP = t(clock.local, clock.atLine(4) + 4, clock.atLine(6) + 20);

  return (
    <g opacity={inP}>
      <Panel x={1120} y={110} width={660} height={520} radius={26} opacity={0.5} />
      <Txt x={1152} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        为什么竖着起飞
      </Txt>

      {/* 大气层（底部的厚带） */}
      <rect x={1152} y={y0 - 40} width={600} height={40} rx={8} fill={palette.accent} opacity={0.16} />
      <Txt x={1752} y={y0 - 16} size={16} color={palette.accent} anchor="end" opacity={0.85}>
        稠密大气层
      </Txt>

      {/* 上升段 */}
      <Arrow
        from={{x: x0, y: y0}}
        to={{x: x0, y: y0 - h * Math.min(1, 1)}}
        color={palette.accent2}
        width={4}
        head={15}
        progress={t(clock.local, clock.atLine(1) + 4, clock.atLine(4) + 10)}
      />
      <Txt x={x0 - 16} y={y0 - 60} size={18} color={palette.accent2} anchor="end">
        垂直：尽快穿过空气
      </Txt>

      {/* 转弯段 */}
      <g opacity={turnP}>
        <path
          d={`M ${x0} ${y0 - h} Q ${x0} ${y0 - h * 1.06} ${x0 + 90} ${y0 - h * 1.06}
              L ${x0 + 300} ${y0 - h * 1.06}`}
          fill="none"
          stroke={palette.accent2}
          strokeWidth={4}
          strokeLinecap="round"
          opacity={0.9}
        />
        <Arrow
          from={{x: x0 + 260, y: y0 - h * 1.06}}
          to={{x: x0 + 380, y: y0 - h * 1.06}}
          color={palette.accent2}
          width={4}
          head={15}
          progress={turnP}
        />
        <Txt x={x0 + 200} y={y0 - h * 1.06 - 24} size={18} color={palette.accent2} anchor="start">
          转弯：把速度攒到水平方向
        </Txt>
      </g>

      {/* 说明 */}
      <g opacity={t(clock.local, clock.atLine(2) + 4, clock.atLine(2) + 28)}>
        <Txt x={1152} y={y0 + 56} size={20} color={C.inkSoft} anchor="start">
          空气阻力大，还会摩擦生热
        </Txt>
        <Txt x={1152} y={y0 + 92} size={20} color={C.inkSoft} anchor="start">
          所以先穿出去，再开始加速
        </Txt>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 卡片 5：分级                                                        */
/* ------------------------------------------------------------------ */

const CardStage: React.FC<{
  readonly palette: {readonly accent: string; readonly accent2: string};
  readonly clock: import("../viz").ChapterClock;
  readonly frame: number;
}> = ({palette, clock}) => {
  const inP = t(clock.local, 2, 24);

  // 三节火箭，随旁白逐节分离
  const jettison = [
    t(clock.local, clock.atLine(3) + 6, clock.atLine(4) + 20),
    t(clock.local, clock.atLine(4) + 6, clock.atLine(5) + 20),
  ];

  const cx = 1450;
  const baseY = 540;

  /** 画一节火箭壳 */
  const stageBody = (y: number, h: number, w: number, alpha: number) => (
    <g opacity={alpha}>
      <rect x={cx - w / 2} y={y} width={w} height={h} rx={w * 0.16} fill={C.panelStrong} stroke={C.inkSoft} strokeWidth={2} />
    </g>
  );

  return (
    <g opacity={inP}>
      <Panel x={1120} y={110} width={660} height={520} radius={26} opacity={0.5} />
      <Txt x={1152} y={148} size={19} color={palette.accent} weight={700} anchor="start" letter={3}>
        为什么要扔掉一半
      </Txt>

      <Txt x={1152} y={196} size={22} color={C.ink} anchor="start" weight={700}>
        燃料很重，装燃料的壳也很重
      </Txt>

      {/* 三节火箭：第一节最大（燃料最多），逐级变小 */}
      <g>
        {/* 第一节：烧完扔掉 */}
        <g transform={`translate(${-jettison[0] * 260} ${jettison[0] * 60})`} opacity={1 - jettison[0] * 0.75}>
          {stageBody(baseY - 90, 90, 120, 1)}
          <Txt x={cx} y={baseY - 42} size={17} color={C.inkFaint}>
            一子级
          </Txt>
        </g>

        {/* 第二节 */}
        <g transform={`translate(${-jettison[1] * 260} ${jettison[1] * 60})`} opacity={1 - jettison[1] * 0.75}>
          {stageBody(baseY - 190, 100, 92, 1)}
          <Txt x={cx} y={baseY - 136} size={17} color={C.inkFaint}>
            二子级
          </Txt>
        </g>

        {/* 整流罩 + 载荷：最后留下的那一小块 */}
        <g>
          <path
            d={`M ${cx - 34} ${baseY - 190} L ${cx - 34} ${baseY - 240} Q ${cx} ${baseY - 292} ${cx + 34} ${baseY - 240} L ${cx + 34} ${baseY - 190} Z`}
            fill={palette.accent}
            opacity={0.22}
            stroke={palette.accent}
            strokeWidth={2.2}
          />
          <Txt x={cx} y={baseY - 214} size={17} color={palette.accent} weight={700}>
            载荷
          </Txt>
        </g>

        {/* 分离标记 */}
        {jettison.map((j, i) =>
          j > 0.05 ? (
            <g key={i} opacity={j * 0.9}>
              <line
                x1={cx - 100}
                y1={baseY - (i === 0 ? 90 : 190)}
                x2={cx + 100}
                y2={baseY - (i === 0 ? 90 : 190)}
                stroke={C.warn}
                strokeWidth={2}
                strokeDasharray="6 6"
              />
              <Txt x={cx + 110} y={baseY - (i === 0 ? 90 : 190)} size={16} color={C.warn} anchor="start">
                扔掉
              </Txt>
            </g>
          ) : null,
        )}
      </g>

      {/* 结论 */}
      <g opacity={t(clock.local, clock.atLine(5) + 4, clock.atLine(5) + 28)}>
        <line x1={1152} y1={baseY + 26} x2={1748} y2={baseY + 26} stroke={C.edge} strokeWidth={1.5} opacity={0.7} />
        <Txt x={1152} y={baseY + 62} size={20} color={C.inkSoft} anchor="start">
          越轻，加速越容易
        </Txt>
        <Txt x={1152} y={baseY + 104} size={21} color={palette.accent2} anchor="start" weight={700}>
          减轻负担，比加大力气更有效
        </Txt>
      </g>
    </g>
  );
};
