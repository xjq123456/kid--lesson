import type {FC, ReactNode} from "react";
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
import {deriveBreakTenPlan, type BreakTenPlan} from "./plan";

/**
 * 破十法四幕，共 12 秒。
 * 0–2.5s 摆出十几，2.5–5s 发现个位不够减，5–8s 从十里拿走，8–12s 加回个位得出差。
 * 圆片数量和飞走的是哪几片由被减数、减数算出；标题和口诀可以在时间线上单独改。
 */
export const breakTenSchema = z.object({
  minuend: z.number().int().min(11).max(18).describe("被减数，十几"),
  subtrahend: z.number().int().min(1).max(9).describe("减数"),
});

export type BreakTenProps = z.infer<typeof breakTenSchema>;

const FONT =
  '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif';

const PAPER = "#F8FAFC";
const INK = "#1E3A8A";
const TAKE = "#F97316";
const LEFT = "#10B981";
const COUNTER = "#2563EB";

const PRESENT_END = 2.5;
const OBSERVE_END = 5;
const MOVE_END = 8;

const CELL = 86;
const CELL_GAP = 10;
const FRAME_PAD = 16;
const DISC = 62;
const FRAME_W = FRAME_PAD * 2 + CELL * 5 + CELL_GAP * 4;
const FRAME_H = FRAME_PAD * 2 + CELL * 2 + CELL_GAP;
const LEFT_X = 250;
const RIGHT_X = 1160;
const FRAME_Y = 500;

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
        top: 22,
        left: 0,
        width: 1920,
        margin: 0,
        textAlign: "center",
        fontFamily: FONT,
        fontSize: 34,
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
      破十法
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
        left: 250,
        width: 1420,
        height: 124,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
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
          backgroundColor: "#F97316",
          color: "#FFFFFF",
          fontSize: 24,
          fontWeight: 700,
        }}
      >
        记一记
      </span>
      <span style={{fontSize: 38, fontWeight: 800, color: "#1E3A8A"}}>看个位</span>
      <span style={{fontSize: 32, color: "#94A3B8"}}>，</span>
      <span style={{fontSize: 38, fontWeight: 800, color: "#F97316"}}>破成十</span>
      <span style={{fontSize: 32, color: "#94A3B8"}}>，</span>
      <span style={{fontSize: 38, fontWeight: 800, color: "#1E3A8A"}}>十去减</span>
      <span style={{fontSize: 32, color: "#94A3B8"}}>，</span>
      <span style={{fontSize: 38, fontWeight: 800, color: "#10B981"}}>加个位</span>
    </Interactive.Div>
  );
};

const Equation: FC<{readonly plan: BreakTenPlan}> = ({plan}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const fade = interpolate(frame, [0, 0.35 * fps], [0, 1], clamp);
  const answerP = interpolate(frame, [MOVE_END * fps + 4, MOVE_END * fps + 18], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const splitP = plan.needBreak
    ? interpolate(frame, [OBSERVE_END * fps + 4, OBSERVE_END * fps + 22], [0, 1], {
        ...clamp,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      })
    : 0;

  return (
    <div
      style={{
        position: "absolute",
        top: 78,
        left: 0,
        width: 1920,
        height: 280,
        opacity: fade,
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 28,
          fontSize: 84,
          fontWeight: 800,
          color: INK,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <Token>{plan.minuend}</Token>
        <span style={{fontSize: 64}}>−</span>
        <Token tone="take">{plan.subtrahend}</Token>
        <span style={{fontSize: 64}}>=</span>
        <Token tone={answerP > 0.5 ? "left" : "take"}>
          <span style={{position: "absolute", opacity: 1 - answerP, color: TAKE}}>?</span>
          <span style={{opacity: answerP}}>{plan.answer}</span>
        </Token>
      </div>
      {plan.needBreak ? (
        <div
          style={{
            marginTop: 18,
            display: "flex",
            justifyContent: "center",
            gap: 36,
            opacity: splitP,
            fontSize: 40,
            fontWeight: 800,
          }}
        >
          <SplitChip label="十" value={10} color={LEFT} />
          <SplitChip label="个位" value={plan.ones} color={COUNTER} />
          <SplitChip label="十里还剩" value={plan.leftInTen} color={LEFT} />
          <span style={{alignSelf: "center", color: INK}}>+</span>
          <SplitChip label="个位" value={plan.ones} color={COUNTER} />
          <span style={{alignSelf: "center", color: INK}}>=</span>
          <SplitChip label="差" value={plan.answer} color={INK} />
        </div>
      ) : null}
    </div>
  );
};

const Token: FC<{
  readonly children: ReactNode;
  readonly tone?: "ink" | "take" | "left";
}> = ({children, tone = "ink"}) => {
  const color = tone === "take" ? TAKE : tone === "left" ? LEFT : INK;
  return (
    <div
      style={{
        position: "relative",
        minWidth: 150,
        height: 118,
        padding: "0 18px",
        borderRadius: 28,
        backgroundColor: "#FFFFFF",
        boxShadow: `0 0 0 3px ${color}, 0 10px 24px rgba(15, 23, 42, 0.05)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: INK,
      }}
    >
      {children}
    </div>
  );
};

const SplitChip: FC<{
  readonly label: string;
  readonly value: number;
  readonly color: string;
}> = ({label, value, color}) => (
  <div style={{textAlign: "center", color}}>
    <div style={{fontSize: 22, fontWeight: 700, letterSpacing: 1}}>{label}</div>
    <div style={{fontSize: 48, fontWeight: 800}}>{value}</div>
  </div>
);

const Callout: FC<{readonly plan: BreakTenPlan}> = ({plan}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = PRESENT_END * fps;
  const opacity = interpolate(
    frame,
    [enter, enter + 10, OBSERVE_END * fps - 8, OBSERVE_END * fps + 6],
    [0, 1, 1, 0],
    clamp,
  );

  return (
    <div
      style={{
        position: "absolute",
        top: 372,
        left: 460,
        width: 1000,
        minHeight: 96,
        padding: "18px 28px",
        boxSizing: "border-box",
        borderRadius: 22,
        backgroundColor: "#FFFFFF",
        boxShadow: "0 14px 34px rgba(15, 23, 42, 0.06)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        fontSize: 34,
        fontWeight: 700,
        color: INK,
        fontFamily: FONT,
        opacity,
      }}
    >
      {plan.needBreak ? (
        <span>
          个位 <span style={{color: COUNTER}}>{plan.ones}</span> 比{" "}
          <span style={{color: TAKE}}>{plan.subtrahend}</span> 小，不够减，要破十！
        </span>
      ) : (
        <span>
          个位够减，直接从散着的 {plan.ones} 个里拿走 {plan.subtrahend} 个。
        </span>
      )}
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
}> = ({x, y, color, opacity, scale, shiftX = 0, shiftY = 0}) => (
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

const Boards: FC<{readonly plan: BreakTenPlan}> = ({plan}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frameIn = interpolate(frame, [0, 0.3 * fps], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const popStart = 0.35 * fps;
  const popDur = 8;
  const leaveStart = OBSERVE_END * fps + 8;
  const leaveDur = 26;
  const leaveStagger = 3;
  const taken = plan.needBreak ? plan.takenFromTen : plan.subtrahend;
  const landing = leaveStart + Math.max(0, taken - 1) * leaveStagger + leaveDur;
  const greenMix = plan.needBreak
    ? interpolate(frame, [landing, landing + 14], [0, 1], {
        ...clamp,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      })
    : 0;

  const appear = (index: number) => {
    const start = popStart + index * 2;
    return {
      opacity: interpolate(frame, [start, start + popDur], [0, 1], clamp),
      scale: interpolate(frame, [start, start + popDur], [0.55, 1], {
        ...clamp,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        output: "perceptual-scale",
      }),
    };
  };

  const takenSet = new Set<number>();
  for (let i = 0; i < taken; i++) {
    takenSet.add(plan.needBreak ? 10 - taken + i : plan.ones - taken + i);
  }

  const staticNodes = [];
  for (let index = 0; index < 10; index++) {
    if (takenSet.has(index) && plan.needBreak) {
      continue;
    }
    const origin = cellOrigin(LEFT_X, index);
    const pop = appear(index);
    staticNodes.push(
      <Counter
        key={`ten-${index}`}
        x={origin.x + (CELL - DISC) / 2}
        y={origin.y + (CELL - DISC) / 2}
        color={interpolateColors(greenMix, [0, 1], [COUNTER, LEFT])}
        opacity={frameIn * pop.opacity}
        scale={pop.scale}
      />,
    );
  }

  for (let index = 0; index < plan.ones; index++) {
    if (!plan.needBreak && takenSet.has(index)) {
      continue;
    }
    const origin = cellOrigin(RIGHT_X, index);
    const pop = appear(10 + index);
    staticNodes.push(
      <Counter
        key={`one-${index}`}
        x={origin.x + (CELL - DISC) / 2}
        y={origin.y + (CELL - DISC) / 2}
        color={COUNTER}
        opacity={frameIn * pop.opacity}
        scale={pop.scale}
      />,
    );
  }

  const flying = [];
  for (let i = 0; i < taken; i++) {
    const sourceIndex = plan.needBreak ? 10 - taken + i : plan.ones - taken + i;
    const frameX = plan.needBreak ? LEFT_X : RIGHT_X;
    const from = cellOrigin(frameX, sourceIndex);
    const start = leaveStart + i * leaveStagger;
    const progress = interpolate(frame, [start, start + leaveDur], [0, 1], {
      ...clamp,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
    });
    const pop = appear(plan.needBreak ? sourceIndex : 10 + sourceIndex);
    flying.push(
      <Counter
        key={`away-${i}`}
        x={from.x + (CELL - DISC) / 2}
        y={from.y + (CELL - DISC) / 2}
        color={TAKE}
        opacity={frameIn * pop.opacity * (1 - progress)}
        scale={pop.scale}
        shiftX={120 * progress}
        shiftY={-160 * progress}
      />,
    );
  }

  const tenBorder = interpolateColors(greenMix, [0, 1], ["#E2E8F0", LEFT]);

  return (
    <>
      <Frame
        left={LEFT_X}
        opacity={frameIn}
        border={tenBorder}
        ring={greenMix}
        label={plan.needBreak && greenMix > 0.55 ? String(plan.leftInTen) : "10"}
        labelColor={greenMix > 0.55 ? LEFT : INK}
      />
      <Frame
        left={RIGHT_X}
        opacity={frameIn}
        border="#E2E8F0"
        ring={0}
        label={String(plan.ones)}
        labelColor={COUNTER}
      />
      <div
        style={{
          position: "absolute",
          left: LEFT_X + FRAME_W,
          top: FRAME_Y + FRAME_H / 2 - 36,
          width: RIGHT_X - LEFT_X - FRAME_W,
          height: 72,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 64,
          fontWeight: 700,
          color: INK,
          opacity: frameIn,
          fontFamily: FONT,
        }}
      >
        +
      </div>
      {staticNodes}
      {flying}
      <div
        style={{
          position: "absolute",
          left: 860,
          top: 430,
          padding: "8px 18px",
          borderRadius: 999,
          backgroundColor: TAKE,
          color: "#FFFFFF",
          fontSize: 28,
          fontWeight: 800,
          fontFamily: FONT,
          opacity: interpolate(frame, [leaveStart, leaveStart + 10, landing, landing + 12], [0, 1, 1, 0], clamp),
        }}
      >
        拿走 {plan.subtrahend}
      </div>
    </>
  );
};

const Frame: FC<{
  readonly left: number;
  readonly opacity: number;
  readonly border: string;
  readonly ring: number;
  readonly label: string;
  readonly labelColor: string;
}> = ({left, opacity, border, ring, label, labelColor}) => (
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
    }}
  >
    {new Array(10).fill(null).map((_, index) => (
      <div
        key={`cell-${left}-${index}`}
        style={{
          width: CELL,
          height: CELL,
          borderRadius: 16,
          backgroundColor: PAPER,
          boxShadow: "inset 0 0 0 2px #E2E8F0",
        }}
      />
    ))}
    <div
      style={{
        position: "absolute",
        top: -18,
        left: "50%",
        translate: "-50% 0px",
        padding: "4px 14px",
        borderRadius: 999,
        backgroundColor: "#FFFFFF",
        color: labelColor,
        fontSize: 28,
        fontWeight: 800,
        fontFamily: FONT,
        boxShadow: "0 6px 16px rgba(15, 23, 42, 0.06)",
      }}
    >
      {label}
    </div>
  </div>
);

export const BreakTenLesson: FC<BreakTenProps> = ({minuend, subtrahend}) => {
  const plan = deriveBreakTenPlan(minuend, subtrahend);

  return (
    <AbsoluteFill style={{backgroundColor: PAPER, fontFamily: FONT}}>
      <Title />
      <Equation plan={plan} />
      <Callout plan={plan} />
      <Boards plan={plan} />
      <Mnemonic />
    </AbsoluteFill>
  );
};
