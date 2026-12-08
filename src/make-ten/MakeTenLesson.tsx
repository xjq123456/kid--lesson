import type {CSSProperties, FC, ReactNode} from "react";
import {z} from "zod";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  interpolateColors,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {deriveMakeTenPlan, type MakeTenPlan} from "./plan";

/**
 * 一年级《凑十法》四幕，共 12 秒。
 * 0–2.5s 问题与圆片，2.5–5s 看缺口，5–8s 拆分并移过去，8–12s 写成 10 加剩数。
 * 圆片、分解线和飞行轨迹由两个加数算出来，改 props 会整段重画；
 * 标题和口诀是固定文案，可以在 Studio 时间线上单独改样式。
 */
export const makeTenSchema = z.object({
  numA: z
    .number()
    .int()
    .min(1)
    .max(9)
    .describe("第一个加数，左边十格阵"),
  numB: z
    .number()
    .int()
    .min(1)
    .max(9)
    .describe("第二个加数，右边十格阵"),
});

export type MakeTenProps = z.infer<typeof makeTenSchema>;

const FONT =
  '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif';

const PAPER = "#F8FAFC";
const INK = "#1E3A8A";
const MOVE = "#F97316";
const TEN = "#10B981";
const BLUE = "#2563EB";

/** 四幕的结束时间，单位秒，对应 30fps 下的 75 / 150 / 240 / 360 帧。 */
const PRESENT_END = 2.5;
const OBSERVE_END = 5;
const MOVE_END = 8;

const CELL = 92;
const CELL_GAP = 12;
const FRAME_PAD = 18;
const DISC = 68;
const FRAME_W = FRAME_PAD * 2 + CELL * 5 + CELL_GAP * 4;
const FRAME_H = FRAME_PAD * 2 + CELL * 2 + CELL_GAP;
const GUTTER = 148;
const LEFT_X = (1920 - (FRAME_W * 2 + GUTTER)) / 2;
const RIGHT_X = LEFT_X + FRAME_W + GUTTER;
const FRAME_Y = 528;

const ADDEND_W = 176;
const ANSWER_W = 196;
const OP_W = 72;
const EQUATION_SHIFT = (1920 - (ADDEND_W + OP_W + ADDEND_W + OP_W + ANSWER_W)) / 2;
const ADDEND_A_X = EQUATION_SHIFT;
const ADDEND_B_X = ADDEND_A_X + ADDEND_W + OP_W;
const ANSWER_X = ADDEND_B_X + ADDEND_W + OP_W;
const ADDEND_A_CX = ADDEND_A_X + ADDEND_W / 2;
const ADDEND_B_CX = ADDEND_B_X + ADDEND_W / 2;

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const cellOrigin = (frameX: number, index: number) => {
  const col = index % 5;
  const row = Math.floor(index / 5);

  return {
    x: frameX + FRAME_PAD + col * (CELL + CELL_GAP),
    y: FRAME_Y + FRAME_PAD + row * (CELL + CELL_GAP),
  };
};

const Title = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  return (
    <Interactive.H1
      name="标题"
      style={{
        position: "absolute",
        top: 28,
        left: 0,
        width: 1920,
        margin: 0,
        textAlign: "center",
        fontFamily: FONT,
        fontSize: 36,
        fontWeight: 700,
        letterSpacing: 8,
        color: "#1E3A8A",
        opacity: interpolate(frame, [0, 0.4 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
      }}
    >
      凑十法
    </Interactive.H1>
  );
};

const Mnemonic = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  return (
    <Interactive.Div
      name="口诀卡片"
      style={{
        position: "absolute",
        top: 888,
        left: 310,
        width: 1300,
        height: 128,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 22,
        backgroundColor: "#FFFFFF",
        borderRadius: 28,
        boxShadow: "0 16px 40px rgba(15, 23, 42, 0.06)",
        fontFamily: FONT,
        opacity: interpolate(frame, [8.15 * fps, 8.45 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        scale: interpolate(frame, [8.15 * fps, 9.15 * fps], [0.86, 1], {
          easing: Easing.spring({damping: 12, stiffness: 140, mass: 0.7}),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          output: "perceptual-scale",
        }),
      }}
    >
      <span
        style={{
          padding: "8px 16px",
          borderRadius: 999,
          backgroundColor: "#10B981",
          color: "#FFFFFF",
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 2,
        }}
      >
        记一记
      </span>
      <span style={{fontSize: 40, fontWeight: 800, color: "#1E3A8A"}}>看大数</span>
      <span style={{fontSize: 34, color: "#94A3B8"}}>，</span>
      <span style={{fontSize: 40, fontWeight: 800, color: "#F97316"}}>分小数</span>
      <span style={{fontSize: 34, color: "#94A3B8"}}>，</span>
      <span style={{fontSize: 40, fontWeight: 800, color: "#10B981"}}>凑成十</span>
      <span style={{fontSize: 34, color: "#94A3B8"}}>，</span>
      <span style={{fontSize: 40, fontWeight: 800, color: "#1E3A8A"}}>加剩数</span>
    </Interactive.Div>
  );
};

const Token: FC<{
  readonly left: number;
  readonly width: number;
  readonly children: ReactNode;
  readonly style?: CSSProperties;
}> = ({left, width, children, style}) => {
  return (
    <div
      style={{
        position: "absolute",
        left,
        top: 0,
        width,
        height: 124,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 28,
        backgroundColor: "#FFFFFF",
        boxShadow: "0 10px 24px rgba(15, 23, 42, 0.05)",
        fontSize: 84,
        fontWeight: 800,
        fontVariantNumeric: "tabular-nums",
        color: INK,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Equation: FC<{readonly plan: MakeTenPlan}> = ({plan}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const splitStart = OBSERVE_END * fps + 4;
  const answerStart = MOVE_END * fps + 4;
  const fade = interpolate(frame, [0, 0.35 * fps], [0, 1], clamp);
  const splitP = interpolate(frame, [splitStart, splitStart + 16], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const mergeP = interpolate(frame, [splitStart + 14, splitStart + 32], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const answerP = interpolate(frame, [answerStart, answerStart + 14], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const pillP = interpolate(frame, [answerStart + 8, answerStart + 22], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const smallCx = plan.anchor === "left" ? ADDEND_B_CX : ADDEND_A_CX;
  const bigCx = plan.anchor === "left" ? ADDEND_A_CX : ADDEND_B_CX;
  // 分出来的那一份画在靠近大数的一侧，连线才不会绕远。
  const gapCx = plan.anchor === "left" ? smallCx - 64 : smallCx + 64;
  const restCx = plan.anchor === "left" ? smallCx + 64 : smallCx - 64;
  const chipY = 158;
  const chipW = 76;
  const chipH = 56;
  const elbowY = 258;
  const chipBottom = chipY + chipH;
  const splitToGap = `M ${smallCx} 124 L ${gapCx} ${chipY}`;
  const splitToRest = `M ${smallCx} 124 L ${restCx} ${chipY}`;
  const mergePath = `M ${bigCx} 124 L ${bigCx} ${elbowY} L ${gapCx} ${elbowY} L ${gapCx} ${chipBottom}`;
  const splitLength = Math.hypot(gapCx - smallCx, chipY - 124) + 8;
  const mergeLength = Math.abs(124 - elbowY) + Math.abs(gapCx - bigCx) + Math.abs(elbowY - chipBottom) + 8;

  return (
    <div
      style={{
        position: "absolute",
        top: 86,
        left: 0,
        width: 1920,
        height: 300,
        opacity: fade,
      }}
    >
      <Token left={ADDEND_A_X} width={ADDEND_W}>
        {plan.numA}
      </Token>
      <div
        style={{
          position: "absolute",
          left: ADDEND_A_X + ADDEND_W,
          top: 0,
          width: OP_W,
          height: 124,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 64,
          fontWeight: 700,
          color: INK,
        }}
      >
        +
      </div>
      <Token left={ADDEND_B_X} width={ADDEND_W}>
        {plan.numB}
      </Token>
      <div
        style={{
          position: "absolute",
          left: ADDEND_B_X + ADDEND_W,
          top: 0,
          width: OP_W,
          height: 124,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 64,
          fontWeight: 700,
          color: INK,
        }}
      >
        =
      </div>
      <Token
        left={ANSWER_X}
        width={ANSWER_W}
        style={{
          boxShadow: `0 0 0 3px ${interpolateColors(answerP, [0, 1], [MOVE, TEN])}, 0 10px 24px rgba(15, 23, 42, 0.05)`,
        }}
      >
        <span
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: 1 - answerP,
            color: MOVE,
          }}
        >
          ?
        </span>
        <span
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: answerP,
          }}
        >
          {plan.sum}
        </span>
      </Token>

      {plan.canMakeTen ? (
        <>
          <svg
            width={1920}
            height={300}
            viewBox="0 0 1920 300"
            style={{position: "absolute", inset: 0, overflow: "visible"}}
          >
            <path
              d={splitToGap}
              fill="none"
              stroke={MOVE}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={splitLength}
              strokeDashoffset={splitLength * (1 - splitP)}
            />
            <path
              d={splitToRest}
              fill="none"
              stroke={MOVE}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={splitLength}
              strokeDashoffset={splitLength * (1 - splitP)}
            />
            <path
              d={mergePath}
              fill="none"
              stroke={TEN}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={mergeLength}
              strokeDashoffset={mergeLength * (1 - mergeP)}
            />
          </svg>
          <Chip left={gapCx - chipW / 2} top={chipY} width={chipW} height={chipH} progress={splitP} tone="move">
            {plan.need}
          </Chip>
          <Chip left={restCx - chipW / 2} top={chipY} width={chipW} height={chipH} progress={splitP} tone="rest">
            {plan.remainder}
          </Chip>
          <div
            style={{
              position: "absolute",
              left: (bigCx + gapCx) / 2 - 32,
              top: elbowY - 20,
              width: 64,
              height: 40,
              borderRadius: 999,
              backgroundColor: TEN,
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
              fontWeight: 800,
              opacity: mergeP,
            }}
          >
            10
          </div>
          <div
            style={{
              position: "absolute",
              top: 318,
              left: 560,
              width: 800,
              height: 76,
              borderRadius: 999,
              backgroundColor: "#FFFFFF",
              boxShadow: "0 12px 30px rgba(15, 23, 42, 0.05), 0 0 0 2px #D1FAE5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              fontSize: 48,
              fontWeight: 800,
              fontVariantNumeric: "tabular-nums",
              color: INK,
              opacity: pillP,
              scale: interpolate(pillP, [0, 1], [0.94, 1]),
            }}
          >
            <span style={{color: TEN}}>10</span>
            <span>+</span>
            <span style={{color: MOVE}}>{plan.remainder}</span>
            <span>=</span>
            <span>{plan.sum}</span>
          </div>
        </>
      ) : null}
    </div>
  );
};

const Chip: FC<{
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly progress: number;
  readonly tone: "move" | "rest";
  readonly children: ReactNode;
}> = ({left, top, width, height, progress, tone, children}) => {
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        borderRadius: 16,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 34,
        fontWeight: 800,
        fontVariantNumeric: "tabular-nums",
        opacity: progress,
        backgroundColor: tone === "move" ? "#FFF7ED" : "#FFFFFF",
        color: tone === "move" ? MOVE : INK,
        boxShadow: tone === "move" ? "0 0 0 3px #F97316" : "0 0 0 2px #E2E8F0",
      }}
    >
      {children}
    </div>
  );
};

const Callout: FC<{readonly plan: MakeTenPlan}> = ({plan}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = PRESENT_END * fps;
  const opacity = interpolate(
    frame,
    [enter, enter + 10, OBSERVE_END * fps - 8, OBSERVE_END * fps + 6],
    [0, 1, 1, 0],
    clamp,
  );
  const anchorX = plan.anchor === "left" ? LEFT_X : RIGHT_X;
  const width = 720;
  const left = Math.max(72, Math.min(1920 - 72 - width, anchorX + FRAME_W / 2 - width / 2));

  return (
    <div
      style={{
        position: "absolute",
        top: 404,
        left,
        width,
        minHeight: 92,
        padding: "22px 28px",
        boxSizing: "border-box",
        borderRadius: 22,
        backgroundColor: "#FFFFFF",
        boxShadow: "0 14px 34px rgba(15, 23, 42, 0.06)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        fontSize: 32,
        fontWeight: 700,
        lineHeight: 1.35,
        color: INK,
        opacity,
        translate: interpolate(
          frame,
          [enter, enter + 12],
          ["0px 8px", "0px 0px"],
          {...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1)},
        ),
      }}
    >
      {plan.canMakeTen ? (
        <span>
          {plan.big} 离 <span style={{color: TEN}}>10</span> 还差几个？还差{" "}
          <span style={{color: MOVE}}>{plan.need}</span> 个！
        </span>
      ) : (
        <span>
          {plan.big} 离 <span style={{color: TEN}}>10</span> 还差{" "}
          <span style={{color: MOVE}}>{plan.need}</span> 个，
          <span style={{color: MOVE}}>{plan.small}</span> 不够分。这个题直接相加。
        </span>
      )}
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: -12,
          width: 0,
          height: 0,
          borderLeft: "12px solid transparent",
          borderRight: "12px solid transparent",
          borderTop: "12px solid #FFFFFF",
          translate: "-50% 0px",
        }}
      />
    </div>
  );
};

const Counter: FC<{
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly opacity: number;
  readonly scale: number;
  readonly shiftX?: number;
  readonly shiftY?: number;
}> = ({x, y, color, opacity, scale, shiftX = 0, shiftY = 0}) => {
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: DISC,
        height: DISC,
        borderRadius: 999,
        backgroundColor: color,
        backgroundImage:
          "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.55), rgba(255,255,255,0) 46%)",
        boxShadow: "0 7px 0 rgba(15, 23, 42, 0.08), 0 0 0 3px rgba(255,255,255,0.92)",
        opacity,
        scale,
        translate: `${shiftX}px ${shiftY}px`,
        zIndex: 3,
      }}
    />
  );
};

const TenFrames: FC<{readonly plan: MakeTenPlan}> = ({plan}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frameIn = interpolate(frame, [0, 0.3 * fps], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const popStart = 0.4 * fps;
  const popGap = plan.numA + plan.numB > 14 ? 2 : 3;
  const popDur = 8;
  const leftBase = popStart;
  const rightBase = popStart + plan.numA * popGap;
  const flyStart = OBSERVE_END * fps + 22;
  const flyDur = 26;
  const flyStagger = 3;
  const landing =
    plan.moveCount === 0 ? flyStart : flyStart + (plan.moveCount - 1) * flyStagger + flyDur;
  const greenMix = plan.canMakeTen
    ? interpolate(frame, [landing, landing + 14], [0, 1], {
        ...clamp,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      })
    : 0;
  const highlight = interpolate(
    frame,
    [PRESENT_END * fps, PRESENT_END * fps + 8, OBSERVE_END * fps, OBSERVE_END * fps + 10],
    [0, 1, 1, 0],
    clamp,
  );
  const pulse =
    0.45 + 0.55 * (0.5 - 0.5 * Math.cos(((frame - PRESENT_END * fps) / 10) * Math.PI));

  const sourceIsLeft = plan.anchor === "right";
  const flying = new Set<number>();

  for (let i = 0; i < plan.moveCount; i++) {
    flying.add(plan.small - plan.moveCount + i);
  }

  const appear = (base: number, index: number) => {
    const start = base + index * popGap;

    return {
      opacity: interpolate(frame, [start, start + popDur], [0, 1], clamp),
      scale: interpolate(frame, [start, start + popDur], [0.55, 1], {
        ...clamp,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        output: "perceptual-scale",
      }),
    };
  };

  const discColor = (side: "left" | "right", joinsTen: boolean) => {
    const original = side === "left" ? BLUE : MOVE;

    if (!joinsTen) {
      return original;
    }

    return interpolateColors(greenMix, [0, 1], [original, TEN]);
  };

  const renderStatic = (side: "left" | "right", count: number, base: number) => {
    const frameX = side === "left" ? LEFT_X : RIGHT_X;
    const isSource = side === "left" ? sourceIsLeft : !sourceIsLeft;
    const nodes = [];

    for (let index = 0; index < count; index++) {
      if (isSource && flying.has(index)) {
        continue;
      }

      const origin = cellOrigin(frameX, index);
      const pop = appear(base, index);

      nodes.push(
        <Counter
          key={`${side}-${index}`}
          x={origin.x + (CELL - DISC) / 2}
          y={origin.y + (CELL - DISC) / 2}
          color={discColor(side, side === plan.anchor)}
          opacity={frameIn * pop.opacity}
          scale={pop.scale}
        />,
      );
    }

    return nodes;
  };

  const flyingNodes = [];

  for (let i = 0; i < plan.moveCount; i++) {
    const sourceIndex = plan.small - plan.moveCount + i;
    const targetIndex = plan.big + i;
    const sourceX = sourceIsLeft ? LEFT_X : RIGHT_X;
    const destX = sourceIsLeft ? RIGHT_X : LEFT_X;
    const from = cellOrigin(sourceX, sourceIndex);
    const to = cellOrigin(destX, targetIndex);
    const start = flyStart + i * flyStagger;
    const progress = interpolate(frame, [start, start + flyDur], [0, 1], {
      ...clamp,
      easing: Easing.bezier(0.45, 0, 0.2, 1),
    });
    const sourceSide = sourceIsLeft ? "left" : "right";
    const pop = appear(sourceIsLeft ? leftBase : rightBase, sourceIndex);
    const arc = Math.sin(progress * Math.PI) * 64;

    flyingNodes.push(
      <Counter
        key={`fly-${i}`}
        x={from.x + (CELL - DISC) / 2}
        y={from.y + (CELL - DISC) / 2}
        color={discColor(sourceSide, true)}
        opacity={frameIn * pop.opacity}
        scale={pop.scale}
        shiftX={(to.x - from.x) * progress}
        shiftY={(to.y - from.y) * progress - arc}
      />,
    );
  }

  return (
    <>
      <Frame
        left={LEFT_X}
        opacity={frameIn}
        shift={interpolate(frame, [0, 0.35 * fps], [14, 0], clamp)}
        ring={plan.anchor === "left" ? greenMix : 0}
        highlight={plan.anchor === "left" ? highlight * pulse : 0}
        filled={plan.numA}
      />
      <Frame
        left={RIGHT_X}
        opacity={frameIn}
        shift={interpolate(frame, [0, 0.35 * fps], [14, 0], clamp)}
        ring={plan.anchor === "right" ? greenMix : 0}
        highlight={plan.anchor === "right" ? highlight * pulse : 0}
        filled={plan.numB}
      />
      <div
        style={{
          position: "absolute",
          left: LEFT_X + FRAME_W,
          top: FRAME_Y + FRAME_H / 2 - 28,
          width: GUTTER,
          height: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 56,
          fontWeight: 700,
          color: INK,
          opacity: frameIn,
        }}
      >
        +
      </div>
      {renderStatic("left", plan.numA, leftBase)}
      {renderStatic("right", plan.numB, rightBase)}
      {flyingNodes}
      {plan.canMakeTen ? (
        <div
          style={{
            position: "absolute",
            left: (plan.anchor === "left" ? LEFT_X : RIGHT_X) + FRAME_W / 2 - 36,
            top: FRAME_Y - 22,
            width: 72,
            height: 44,
            borderRadius: 999,
            backgroundColor: TEN,
            color: "#FFFFFF",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 28,
            fontWeight: 800,
            opacity: greenMix,
            scale: 0.9 + greenMix * 0.1,
            zIndex: 5,
          }}
        >
          10
        </div>
      ) : null}
    </>
  );
};

const Frame: FC<{
  readonly left: number;
  readonly opacity: number;
  readonly shift: number;
  readonly ring: number;
  readonly highlight: number;
  readonly filled: number;
}> = ({left, opacity, shift, ring, highlight, filled}) => {
  const border = interpolateColors(ring, [0, 1], ["#E2E8F0", TEN]);

  return (
    <div
      style={{
        position: "absolute",
        left,
        top: FRAME_Y,
        padding: FRAME_PAD,
        borderRadius: 28,
        backgroundColor: "#FFFFFF",
        boxShadow: `0 0 0 ${2 + ring * 4}px ${border}, 0 16px 36px rgba(15, 23, 42, 0.05)`,
        display: "grid",
        gridTemplateColumns: `repeat(5, ${CELL}px)`,
        gap: CELL_GAP,
        opacity,
        translate: `0px ${shift}px`,
      }}
    >
      {new Array(10).fill(null).map((_, index) => {
        const isGap = index >= filled;

        return (
          <div
            key={`cell-${left}-${index}`}
            style={{
              width: CELL,
              height: CELL,
              borderRadius: 18,
              backgroundColor: PAPER,
              boxShadow: "inset 0 0 0 2px #E2E8F0",
              position: "relative",
            }}
          >
            {isGap && highlight > 0 ? (
              <div
                style={{
                  position: "absolute",
                  inset: -4,
                  borderRadius: 20,
                  border: "3px dashed #F97316",
                  backgroundColor: `rgba(249, 115, 22, ${0.14 * highlight})`,
                  opacity: highlight,
                }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

export const MakeTenLesson: FC<MakeTenProps> = ({numA, numB}) => {
  const plan = deriveMakeTenPlan(numA, numB);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PAPER,
        fontFamily: FONT,
      }}
    >
      <Title />
      <Equation plan={plan} />
      <TenFrames plan={plan} />
      <Callout plan={plan} />
      <Mnemonic />
    </AbsoluteFill>
  );
};
