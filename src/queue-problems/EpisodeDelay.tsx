/**
 * 第 3 集 · 推迟几天。
 *
 * 题目：星期一开运动会，下雨推迟 3 天，推迟后星期几开？
 * 演法：一周 7 格日历 → 星期一高亮 → 一朵雨云盖上来 → 箭头往后挪 3 格
 *      → 落到星期四 → 公式 1+3=4 → 口诀"推迟几天就加几"。
 */
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate} from "remotion";
import {C, FONT} from "./theme";
import {Title, QuestionCard, Formula, Mnemonic} from "./ui";

const ACCENT = "#F59E0B";
const DAYS = ["一", "二", "三", "四", "五", "六", "日"];
const FROM = 1; // 星期一 = 第1天
const DELAY = 3;

export const QueueDelay: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const cellW = 150;
  const cellH = 200;
  const gap = 24;
  const totalW = DAYS.length * cellW + (DAYS.length - 1) * gap;
  const startX = (1920 - totalW) / 2;
  const y = 420;

  // 箭头挪动的进度：2.5s 起，到 5.5s 挪完 3 格
  const moveStart = 2.5 * fps;
  const moveDur = 1.0 * fps;
  const progress = interpolate(frame, [moveStart, moveStart + moveDur], [0, DELAY], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{backgroundColor: C.paper}}>
      <Title no={3} title="推迟几天就加几" accent={ACCENT} />
      <QuestionCard frame={frame} fps={fps} appearAt={6}>
        星期一开运动会，下雨推迟 {DELAY} 天，星期几开？
      </QuestionCard>

      <svg width={1920} height={1080} style={{position: "absolute", inset: 0}}>
        {DAYS.map((d, i) => {
          const x = startX + i * (cellW + gap);
          const isStart = i === FROM - 1;
          const isEnd = i === FROM - 1 + DELAY;
          const reached = progress >= i - (FROM - 1);
          const fill = isEnd && reached ? ACCENT : isStart ? "#FEF3C7" : "#FFFFFF";
          const stroke = isEnd && reached ? "#FFFFFF" : isStart ? ACCENT : "#E2E8F0";
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <rect width={cellW} height={cellH} rx={20} fill={fill} stroke={stroke} strokeWidth={isStart || isEnd ? 4 : 2} />
              <text x={cellW / 2} y={44} textAnchor="middle" fontSize={22} fontWeight={700} fill="#94A3B8" fontFamily={FONT}>
                星期
              </text>
              <text x={cellW / 2} y={cellH / 2 + 24} textAnchor="middle" fontSize={84} fontWeight={800} fill={isEnd && reached ? "#FFFFFF" : C.ink} fontFamily={FONT}>
                {d}
              </text>
              {isStart && (
                <text x={cellW / 2} y={cellH - 18} textAnchor="middle" fontSize={22} fontWeight={700} fill={ACCENT} fontFamily={FONT}>
                  原定
                </text>
              )}
              {isEnd && reached && (
                <text x={cellW / 2} y={cellH - 18} textAnchor="middle" fontSize={22} fontWeight={700} fill="#FFFFFF" fontFamily={FONT}>
                  改到这
                </text>
              )}
            </g>
          );
        })}

        {/* 雨云盖在星期一上方 */}
        {frame >= 1.5 * fps && (
          <g opacity={Math.min(1, (frame - 1.5 * fps) / 12)} transform={`translate(${startX + (FROM - 1) * (cellW + gap) + cellW / 2} ${y - 70})`}>
            <ellipse cx={0} cy={0} rx={56} ry={28} fill="#94A3B8" />
            <ellipse cx={-30} cy={6} rx={30} ry={20} fill="#94A3B8" />
            <ellipse cx={30} cy={6} rx={30} ry={20} fill="#94A3B8" />
            <text y={44} textAnchor="middle" fontSize={28} fill="#475569" fontFamily={FONT}>雨</text>
          </g>
        )}

        {/* 箭头：从星期一指向当前挪到的格子 */}
        {frame >= moveStart && (
          <Arrow
            fromX={startX + (FROM - 1) * (cellW + gap) + cellW / 2}
            toX={startX + (FROM - 1 + progress) * (cellW + gap) + cellW / 2}
            y={y - 30}
          />
        )}
      </svg>

      <Formula
        frame={frame}
        fps={fps}
        appearAt={5.8 * fps}
        parts={[
          {text: FROM},
          {text: "+"},
          {text: DELAY, accent: true},
          {text: "="},
          {text: "4", accent: true},
          {text: "（星期四）"},
        ]}
      />
      <Mnemonic frame={frame} fps={fps} appearAt={7.2 * fps} text="推迟几天就加几天" accent={ACCENT} />
    </AbsoluteFill>
  );
};

const Arrow: React.FC<{readonly fromX: number; readonly toX: number; readonly y: number}> = ({fromX, toX, y}) => {
  return (
    <g>
      <path d={`M ${fromX} ${y} L ${toX} ${y}`} stroke="#EF4444" strokeWidth={5} strokeLinecap="round" />
      <path d={`M ${toX} ${y} L ${toX - 14} ${y - 9} L ${toX - 14} ${y + 9} Z`} fill="#EF4444" />
    </g>
  );
};
