/**
 * 第 5 集 · 排队（从左数第 n，从右数第 m）。
 *
 * 题目：从左数小明是第 3，从右数是第 4，一共几人？
 * 演法：一排 6 只 → 从左画箭头数到第 3 落在小明 → 从右画箭头数到第 4 也落在他
 *      → 小明被数了两次、闪红 → 减掉一次 → 公式 3+4-1=6
 *      → 口诀"左数右数，被数两次减一次"。
 */
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate} from "remotion";
import {C} from "./theme";
import {Critter, type CritterKind} from "./Critter";
import {rowXs} from "./layout";
import {Title, QuestionCard, Formula, Mnemonic} from "./ui";

const ACCENT = "#8B5CF6";
const LEFT_N = 3; // 从左数第 3
const RIGHT_M = 4; // 从右数第 4
const TOTAL = LEFT_N + RIGHT_M - 1; // 6
const ME = LEFT_N - 1; // index 2
const Y = 600;

export const QueueCount: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const xs = rowXs(TOTAL, 130);
  const kinds: CritterKind[] = ["cat", "bunny", "dino", "penguin", "fox", "cat"];
  const items = xs.map((x, i) => ({kind: i === ME ? "cat" : kinds[i % kinds.length], x}));

  // 左箭头：2s 起画到第 3
  const leftStart = 2 * fps;
  const leftDur = 1.2 * fps;
  const leftP = interpolate(frame, [leftStart, leftStart + leftDur], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  // 右箭头：左箭头到后起画
  const rightStart = leftStart + leftDur + 6;
  const rightDur = 1.2 * fps;
  const rightP = interpolate(frame, [rightStart, rightStart + rightDur], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  // 小明闪红（被数两次）
  const flashStart = rightStart + rightDur + 6;
  const meFlash = frame >= flashStart;

  return (
    <AbsoluteFill style={{backgroundColor: C.paper}}>
      <Title no={5} title="左数右数：减掉重复的自己" accent={ACCENT} />
      <QuestionCard frame={frame} fps={fps} appearAt={6}>
        从左数小明是第 {LEFT_N}，从右数是第 {RIGHT_M}，一共几人？
      </QuestionCard>

      <svg width={1920} height={1080} style={{position: "absolute", inset: 0}}>
        {items.map((item, i) => (
          <Critter
            key={i}
            kind={item.kind}
            x={item.x}
            y={Y}
            r={46}
            state={i === ME && meFlash ? "me" : "idle"}
            label={i === ME ? "小明" : undefined}
            opacity={Math.min(1, Math.max(0, (frame - 30) / 15))}
          />
        ))}

        {/* 从左数的箭头：从最左到小明上方 */}
        {frame >= leftStart && (
          <CountArrow
            fromX={xs[0]}
            toX={xs[ME]}
            y={Y - 90}
            progress={leftP}
            label={`第${LEFT_N}`}
            color="#2563EB"
          />
        )}
        {/* 从右数的箭头 */}
        {frame >= rightStart && (
          <CountArrow
            fromX={xs[TOTAL - 1]}
            toX={xs[ME]}
            y={Y - 130}
            progress={rightP}
            label={`第${RIGHT_M}`}
            color={ACCENT}
          />
        )}
      </svg>

      <Formula
        frame={frame}
        fps={fps}
        appearAt={flashStart + 0.6 * fps}
        parts={[
          {text: LEFT_N},
          {text: "+"},
          {text: RIGHT_M},
          {text: "−"},
          {text: "1", accent: true},
          {text: "="},
          {text: TOTAL, accent: true},
        ]}
      />
      <Mnemonic frame={frame} fps={fps} appearAt={flashStart + 1.4 * fps} text="左数右数，自己被数两次，减掉一次" accent={ACCENT} />
    </AbsoluteFill>
  );
};

/** 计数箭头：从 fromX 到 toX，随 progress 画出，末端挂一个标牌。 */
const CountArrow: React.FC<{
  readonly fromX: number;
  readonly toX: number;
  readonly y: number;
  readonly progress: number;
  readonly label: string;
  readonly color: string;
}> = ({fromX, toX, y, progress, label, color}) => {
  const cur = fromX + (toX - fromX) * progress;
  return (
    <g>
      <path d={`M ${fromX} ${y} L ${cur} ${y}`} stroke={color} strokeWidth={5} strokeLinecap="round" />
      {progress >= 1 && (
        <>
          <path d={`M ${toX} ${y} L ${toX - 14} ${y - 9} L ${toX - 14} ${y + 9} Z`} fill={color} />
          <g transform={`translate(${toX} ${y - 34})`}>
            <rect x={-34} y={-18} width={68} height={36} rx={18} fill={color} />
            <text textAnchor="middle" y={6} fontSize={22} fontWeight={800} fill="#FFFFFF" fontFamily='"PingFang SC", sans-serif'>
              {label}
            </text>
          </g>
        </>
      )}
    </g>
  );
};
