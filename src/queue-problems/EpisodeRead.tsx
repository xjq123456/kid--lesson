/**
 * 第 2 集 · 读书（两头都算）。
 *
 * 题目：从第 10 页读到第 14 页，今天读了多少页？（明天读第 15 页）
 * 演法：5 页书排开，10–14 翻亮，第 15 页推到"明天"那侧不算
 *      → 公式 14-10+1=5 → 口诀"两头都算"。
 * 和第 1 集刻意对比：上一集是 -1，这里为什么是 +1？因为"自己也算"。
 */
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from "remotion";
import {C} from "./theme";
import {rowXs} from "./layout";
import {Title, QuestionCard, Formula, Mnemonic} from "./ui";

const ACCENT = "#10B981";
const FROM = 10;
const TO = 14;
const Y = 560;

/** 一页书：白底圆角矩形 + 页码。翻开时变亮，未读时灰。 */
const Page: React.FC<{
  readonly x: number;
  readonly no: number;
  readonly state: "unread" | "reading" | "read" | "tomorrow";
  readonly opacity: number;
}> = ({x, no, state, opacity}) => {
  const fill =
    state === "read" ? "#10B981" : state === "reading" ? "#FDE047" : state === "tomorrow" ? "#E2E8F0" : "#F1F5F9";
  const stroke = state === "tomorrow" ? "#94A3B8" : "#1E3A8A";
  const textColor = state === "read" ? "#FFFFFF" : state === "tomorrow" ? "#94A3B8" : "#1E3A8A";
  return (
    <g opacity={opacity} transform={`translate(${x} ${Y})`}>
      <rect x={-52} y={-130} width={104} height={170} rx={14} fill={fill} stroke={stroke} strokeWidth={3} />
      <text y={20} textAnchor="middle" fontSize={48} fontWeight={800} fill={textColor} fontFamily='"PingFang SC", sans-serif'>
        {no}
      </text>
      {state === "read" && (
        <text y={56} textAnchor="middle" fontSize={20} fontWeight={700} fill="#FFFFFF" fontFamily='"PingFang SC", sans-serif'>
          ✓
        </text>
      )}
    </g>
  );
};

export const QueueRead: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // 5 页今天 + 1 页明天，共 6 个位置，但明天那页偏右
  const pages = [10, 11, 12, 13, 14, 15];
  const xs = rowXs(5, 130, 760); // 今天的 5 页居中偏左
  const tomorrowX = 1280;

  const readStart = 90;
  const readGap = 16;

  return (
    <AbsoluteFill style={{backgroundColor: C.paper}}>
      <Title no={2} title="读书：两头都算" accent={ACCENT} />
      <QuestionCard frame={frame} fps={fps} appearAt={6}>
        从第 {FROM} 页读到第 {TO} 页，今天读了几页？
      </QuestionCard>

      <svg width={1920} height={1080} style={{position: "absolute", inset: 0}}>
        {/* "今天" 分组框 */}
        <rect x={xs[0] - 80} y={Y - 160} width={xs[4] - xs[0] + 160} height={220} rx={20} fill="none" stroke="#CBD5E1" strokeWidth={2} strokeDasharray="8 8" opacity={0.6} />
        <text x={(xs[0] + xs[4]) / 2} y={Y - 178} textAnchor="middle" fontSize={26} fontWeight={700} fill="#475569" fontFamily='"PingFang SC", sans-serif'>
          今天
        </text>

        {pages.slice(0, 5).map((p, i) => {
          const readAt = readStart + i * readGap;
          let state: "unread" | "reading" | "read" = "unread";
          if (frame >= readAt + readGap) state = "read";
          else if (frame >= readAt) state = "reading";
          return (
            <Page key={p} x={xs[i]} no={p} state={state} opacity={Math.min(1, Math.max(0, (frame - 30) / 15))} />
          );
        })}

        {/* 明天的第 15 页 */}
        <Page x={tomorrowX} no={15} state="tomorrow" opacity={Math.min(1, Math.max(0, (frame - 60) / 15))} />
        <text x={tomorrowX} y={Y - 178} textAnchor="middle" fontSize={26} fontWeight={700} fill="#94A3B8" fontFamily='"PingFang SC", sans-serif' opacity={Math.min(1, Math.max(0, (frame - 60) / 15))}>
          明天
        </text>
      </svg>

      <Formula
        frame={frame}
        fps={fps}
        appearAt={210}
        parts={[
          {text: TO},
          {text: "−"},
          {text: FROM},
          {text: "+"},
          {text: "1", accent: true},
          {text: "="},
          {text: "5", accent: true},
        ]}
      />
      <Mnemonic frame={frame} fps={fps} appearAt={255} text="两头都算，大数减小数再加一" accent={ACCENT} />
    </AbsoluteFill>
  );
};
