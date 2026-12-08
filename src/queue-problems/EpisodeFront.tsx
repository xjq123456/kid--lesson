/**
 * 第 4 集 · 排队（前后都有人）。
 *
 * 题目：小明前面有 3 人，后面有 4 人，一共几人？
 * 演法：一排 8 只，小明在中间（第 4 个），前面 3 只、后面 4 只
 *      → 先数前面的 3 只 → 再数后面的 4 只 → 小明"自己"蹦一下被加上
 *      → 公式 3+4+1=8 → 口诀"前加后再加自己"。
 */
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from "remotion";
import {C} from "./theme";
import {Critter, type CritterKind} from "./Critter";
import {rowXs} from "./layout";
import {Title, QuestionCard, Formula, Mnemonic} from "./ui";

const ACCENT = "#EC4899";
const FRONT = 3;
const BACK = 4;
const ME = FRONT; // 小明的 index = 3
const Y = 560;

export const QueueFront: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const total = FRONT + BACK + 1; // 8
  const xs = rowXs(total, 116);
  const kinds: CritterKind[] = ["cat", "bunny", "dino", "penguin", "fox"];
  const items = xs.map((x, i) => ({kind: i === ME ? "cat" : kinds[i % kinds.length], x}));

  // 前面 3 只点亮（index 0,1,2），后面 4 只点亮（index 4,5,6,7），小明最后亮
  const onIds = new Set<number>();
  const frontStart = 90;
  const gap = 14;
  for (let k = 0; k < FRONT; k++) if (frame >= frontStart + k * gap) onIds.add(k);
  const backStart = frontStart + FRONT * gap + 10;
  for (let k = 0; k < BACK; k++) if (frame >= backStart + k * gap) onIds.add(ME + 1 + k);
  const meOn = frame >= backStart + BACK * gap + 8;

  return (
    <AbsoluteFill style={{backgroundColor: C.paper}}>
      <Title no={4} title="排队：前加后再加自己" accent={ACCENT} />
      <QuestionCard frame={frame} fps={fps} appearAt={6}>
        小明前面 {FRONT} 人，后面 {BACK} 人，一共几人？
      </QuestionCard>

      <svg width={1920} height={1080} style={{position: "absolute", inset: 0}}>
        {items.map((item, i) => {
          let state: "idle" | "on" | "me" = "idle";
          if (i === ME) state = meOn ? "me" : "idle";
          else if (onIds.has(i)) state = "on";
          return (
            <Critter
              key={i}
              kind={item.kind}
              x={item.x}
              y={Y}
              r={44}
              state={state}
              label={i === ME ? "小明" : undefined}
              opacity={Math.min(1, Math.max(0, (frame - 30) / 15))}
              scale={i === ME && meOn ? 1.12 : 1}
            />
          );
        })}
        {/* 前面/后面括号标注 */}
        {frame >= frontStart && (
          <g opacity={Math.min(1, (frame - frontStart) / 12)}>
            <path d={`M ${xs[0] - 60} ${Y - 80} L ${xs[0] - 60} ${Y - 140} L ${xs[FRONT - 1] + 60} ${Y - 140} L ${xs[FRONT - 1] + 60} ${Y - 80}`} fill="none" stroke={ACCENT} strokeWidth={3} />
            <text x={(xs[0] + xs[FRONT - 1]) / 2} y={Y - 150} textAnchor="middle" fontSize={26} fontWeight={700} fill={ACCENT} fontFamily='"PingFang SC", sans-serif'>
              前 {FRONT} 人
            </text>
          </g>
        )}
        {frame >= backStart && (
          <g opacity={Math.min(1, (frame - backStart) / 12)}>
            <path d={`M ${xs[ME + 1] - 60} ${Y - 80} L ${xs[ME + 1] - 60} ${Y - 140} L ${xs[total - 1] + 60} ${Y - 140} L ${xs[total - 1] + 60} ${Y - 80}`} fill="none" stroke={ACCENT} strokeWidth={3} />
            <text x={(xs[ME + 1] + xs[total - 1]) / 2} y={Y - 150} textAnchor="middle" fontSize={26} fontWeight={700} fill={ACCENT} fontFamily='"PingFang SC", sans-serif'>
              后 {BACK} 人
            </text>
          </g>
        )}
      </svg>

      <Formula
        frame={frame}
        fps={fps}
        appearAt={6.8 * fps}
        parts={[
          {text: FRONT},
          {text: "+"},
          {text: BACK},
          {text: "+"},
          {text: "1", accent: true},
          {text: "="},
          {text: total, accent: true},
        ]}
      />
      <Mnemonic frame={frame} fps={fps} appearAt={8.2 * fps} text="前面后面加起来，再加上自己" accent={ACCENT} />
    </AbsoluteFill>
  );
};
