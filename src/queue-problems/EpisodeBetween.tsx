/**
 * 第 1 集 · 求之间（两头不算）。
 *
 * 题目：第 10 和第 15 之间有几个数？
 * 演法：一排 15 只编号小动物 → 给第 10、第 15 挂牌 → 两只打叉变灰
 *      → 中间 4 只一只只点亮 → 公式 15-10-1=4 → 口诀"两头不算"。
 *
 * 时间线（30fps，360 帧 = 12 秒）：
 *   0–30   标题 + 题目淡入
 *   30–75  一排出现并编号
 *   75–120 给第10/第15挂牌、打叉
 *  120–195 中间 4 只一只只点亮
 *  195–240 公式条出现
 *  240–285 口诀"两头不算"
 *  285–360 收尾停留
 */
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from "remotion";
import {C} from "./theme";
import {Critter, type CritterKind} from "./Critter";
import {rowXs} from "./layout";
import {Title, QuestionCard, Formula, Mnemonic, Tag} from "./ui";

const KINDS: CritterKind[] = ["cat", "bunny", "dino", "penguin", "fox"];
const ACCENT = "#2563EB";
const Y = 560;
const SMALL = 10;
const BIG = 15;

export const QueueBetween: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const count = BIG; // 15 只
  const xs = rowXs(count, 108);
  const items = xs.map((x, i) => ({kind: KINDS[i % KINDS.length], x}));

  // 哪几只被点亮（中间 4 只：索引 10,11,12,13，对应第11-14）
  const litStart = 120;
  const litGap = 18; // 帧
  const onIds = new Set<number>();
  for (let k = 0; k < 4; k++) {
    if (frame >= litStart + k * litGap) onIds.add(SMALL + k); // index 10..13
  }
  const dimIds = new Set<number>([SMALL - 1, BIG - 1]); // index 9, 14

  return (
    <AbsoluteFill style={{backgroundColor: C.paper}}>
      <Title no={1} title="求之间：两头不算" accent={ACCENT} />
      <QuestionCard frame={frame} fps={fps} appearAt={6}>
        第 {SMALL} 和第 {BIG} 之间有几个数？
      </QuestionCard>

      <svg width={1920} height={1080} style={{position: "absolute", inset: 0}}>
        {items.map((item, i) => (
          <Critter
            key={i}
            kind={item.kind}
            x={item.x}
            y={Y}
            r={42}
            state={dimIds.has(i) ? "dim" : onIds.has(i) ? "on" : "idle"}
            label={String(i + 1)}
            opacity={Math.min(1, Math.max(0, (frame - 30) / 15))}
          />
        ))}
      </svg>

      {frame >= 75 && (
        <>
          <Tag x={xs[SMALL - 1]} y={Y - 90} frame={frame} appearAt={75} fps={fps} text={`第${SMALL}`} accent={ACCENT} />
          <Tag x={xs[BIG - 1]} y={Y - 90} frame={frame} appearAt={84} fps={fps} text={`第${BIG}`} accent={ACCENT} />
        </>
      )}

      <Formula
        frame={frame}
        fps={fps}
        appearAt={195}
        parts={[
          {text: BIG},
          {text: "−"},
          {text: SMALL},
          {text: "−"},
          {text: "1", accent: true},
          {text: "="},
          {text: "4", accent: true},
        ]}
      />
      <Mnemonic frame={frame} fps={fps} appearAt={240} text="两头不算，大数减小数再减一" accent={ACCENT} />
    </AbsoluteFill>
  );
};
