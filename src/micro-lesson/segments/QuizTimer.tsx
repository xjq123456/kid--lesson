import React from "react";
import {
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {LevelCelebration} from "../../components/celebrations/CelebrationPool";
import {
  LESSON_FONT,
  type Challenge,
  type LessonTheme,
  type QuizTimerSegment,
} from "../types";

/** 过关庆祝时长：约 1.8 秒（55 帧） */
const CELEBRATION_FRAMES = 55;
/** 题面朗读停留时间（秒），之后进入思考倒计时 */
const QUESTION_HOLD_SEC = 5;

const STAR_PATH =
  "M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z";

/**
 * 顶部星级进度栏：常驻 3 颗星；第 j 颗在第 j 关庆祝开始时刻弹簧点亮。
 */
const StarBar: React.FC<{
  readonly challengeSec: number;
  readonly count: number;
}> = ({challengeSec, count}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  return (
    <div
      style={{
        position: "absolute",
        top: 56,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 30,
        zIndex: 20,
        fontFamily: LESSON_FONT,
      }}
    >
      <span style={{fontSize: 40, fontWeight: 800, color: "#64748B", marginRight: 8}}>
        闯关进度
      </span>
      {Array.from({length: count}).map((_, j) => {
        const litAt = Math.round((j + 1) * challengeSec * fps - CELEBRATION_FRAMES);
        const lit = frame >= litAt;
        const pop = lit
          ? spring({frame: frame - litAt, fps, config: {damping: 8, mass: 0.6}})
          : 0;
        const twinkle = lit ? 1 + 0.06 * Math.sin(frame / 4) : 1;

        return (
          <svg
            key={j}
            width={88}
            height={88}
            viewBox="0 0 24 24"
            style={{
              scale: String((lit ? 0.85 + pop * 0.35 : 0.85) * twinkle),
              opacity: lit ? 1 : 0.32,
              filter: lit ? "drop-shadow(0 0 16px rgba(250, 204, 21, 0.95))" : "none",
            }}
          >
            <path
              d={STAR_PATH}
              fill={lit ? "#FACC15" : "#CBD5E1"}
              stroke={lit ? "#F59E0B" : "#94A3B8"}
              strokeWidth={1}
            />
          </svg>
        );
      })}
    </div>
  );
};

/**
 * 单关视图：关卡徽章 + 题面 → 3 秒思考倒计时（过半弹锦囊）→ 分步解析 + 答案 → 庆祝。
 */
const ChallengeView: React.FC<{
  readonly challenge: Challenge;
  readonly lessonId: string;
  readonly thinkSec: number;
  readonly thinkPrompt: string;
  readonly challengeSec: number;
  readonly theme: LessonTheme;
}> = ({challenge, lessonId, thinkSec, thinkPrompt, challengeSec, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const thinkStart = QUESTION_HOLD_SEC;
  const thinkEnd = thinkStart + thinkSec;
  const hintAt = thinkStart + thinkSec / 2;
  const parseAt = thinkEnd + 0.2;
  const answerAt = challengeSec - 3.0;

  // 徽章与题面弹入
  const badgePop = spring({frame: frame - 2, fps, config: {damping: 10, mass: 0.6}});
  const questionPop = spring({frame: frame - 8, fps, config: {damping: 11, mass: 0.7}});

  // 思考倒计时
  const countdownP = interpolate(frame, [thinkStart * fps, thinkEnd * fps], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const remainSec = Math.max(
    0,
    Math.ceil(thinkSec - Math.max(0, frame / fps - thinkStart)),
  );
  const countdownIn = interpolate(
    frame,
    [thinkStart * fps - 4, thinkStart * fps + 6],
    [0, 1],
    {extrapolateLeft: "clamp", extrapolateRight: "clamp"},
  );

  // 思维锦囊：倒计时过半弹出
  const hintIn = spring({frame: frame - Math.round(hintAt * fps), fps, config: {damping: 12, mass: 0.6}});

  // 解析阶段：题面淡出、步骤逐条弹出
  const questionFade = interpolate(
    frame,
    [parseAt * fps, parseAt * fps + 8],
    [1, 0.25],
    {extrapolateLeft: "clamp", extrapolateRight: "clamp"},
  );
  const answerPop = spring({frame: frame - Math.round(answerAt * fps), fps, config: {damping: 9, mass: 0.6}});

  const toneStyle = (tone?: "good" | "bad" | "answer") => {
    switch (tone) {
      case "bad":
        return {border: "#EF4444", bg: "#FEF2F2", mark: "✗ ", weight: 700, size: 40};
      case "answer":
        return {border: theme.accent, bg: "#FFF7ED", mark: "→ ", weight: 800, size: 48};
      default:
        return {border: "#10B981", bg: "#F0FDF4", mark: "✓ ", weight: 700, size: 40};
    }
  };

  return (
    <div style={{position: "absolute", inset: 0, fontFamily: LESSON_FONT}}>
      {/* 关卡徽章 + 题型 */}
      <div
        style={{
          position: "absolute",
          top: 170,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: badgePop,
          scale: String(badgePop),
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            backgroundColor: "#FFFFFF",
            borderRadius: 999,
            padding: "14px 40px",
            border: `4px solid ${theme.accent}`,
            boxShadow: `0 12px 30px ${theme.accent}44`,
          }}
        >
          <span style={{fontSize: 34, letterSpacing: 2}}>{"⭐".repeat(challenge.level)}</span>
          <span style={{fontSize: 40, fontWeight: 800, color: theme.ink}}>
            第 {challenge.level} 关 · {challenge.type}
          </span>
        </div>
      </div>

      {/* 题面卡片 */}
      <div
        style={{
          position: "absolute",
          top: 270,
          left: 260,
          right: 260,
          display: "flex",
          justifyContent: "center",
          opacity: questionFade * questionPop,
          scale: String(questionPop),
        }}
      >
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: 44,
            padding: "40px 72px",
            boxShadow: "0 20px 48px rgba(15, 23, 42, 0.12)",
            fontSize: 54,
            fontWeight: 700,
            color: theme.ink,
            lineHeight: 1.5,
            textAlign: "center",
          }}
        >
          {challenge.question}
        </div>
      </div>

      {/* 思考倒计时（题面下方） */}
      <div
        style={{
          position: "absolute",
          top: 470,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: countdownIn,
        }}
      >
        <div style={{display: "flex", alignItems: "center", gap: 26}}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              backgroundColor: "#FFFFFF",
              borderRadius: 999,
              padding: "14px 36px",
              border: `4px solid ${theme.accent}`,
            }}
          >
            <svg width={40} height={40} viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="22" fill={theme.accent} />
              <rect x="16" y="14" width="6" height="20" rx="2" fill="#FFFFFF" />
              <rect x="26" y="14" width="6" height="20" rx="2" fill="#FFFFFF" />
            </svg>
            <span style={{fontSize: 40, fontWeight: 700, color: theme.ink}}>
              {thinkPrompt}
            </span>
          </div>
          <span
            style={{
              fontSize: 64,
              fontWeight: 800,
              fontVariantNumeric: "tabular-nums",
              color: countdownP > 0.34 ? theme.accent : "#EF4444",
              width: 76,
              textAlign: "center",
            }}
          >
            {remainSec}
          </span>
        </div>
        <div
          style={{
            marginTop: 26,
            width: 720,
            height: 24,
            borderRadius: 999,
            backgroundColor: "#FFFFFF",
            boxShadow: "inset 0 0 0 3px #E2E8F0",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${countdownP * 100}%`,
              height: "100%",
              borderRadius: 999,
              backgroundColor: countdownP > 0.34 ? theme.accent : "#EF4444",
            }}
          />
        </div>
      </div>

      {/* 思维锦囊（倒计时过半弹出，不直接给答案） */}
      <div
        style={{
          position: "absolute",
          bottom: 200,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: hintIn,
          translate: `0px ${(1 - hintIn) * 30}px`,
        }}
      >
        <div
          style={{
            backgroundColor: "#FEFCE8",
            borderRadius: 999,
            padding: "16px 44px",
            border: "3px dashed #EAB308",
            fontSize: 40,
            fontWeight: 700,
            color: "#854D0E",
          }}
        >
          💡 锦囊：{challenge.hint}
        </div>
      </div>

      {/* 分步解析（两列网格，避免与底部字幕重叠） */}
      <div
        style={{
          position: "absolute",
          top: 540,
          left: 160,
          right: 160,
          display: "grid",
          gridTemplateColumns: "repeat(2, auto)",
          justifyContent: "center",
          alignContent: "start",
          gap: "18px 28px",
        }}
      >
        {challenge.steps.map((step, i) => {
          const start = parseAt * fps + i * 0.75 * fps;
          const pop = spring({frame: frame - start, fps, config: {damping: 11, mass: 0.6}});
          const tone = toneStyle(step.tone);

          return (
            <div
              key={step.text}
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: tone.bg,
                borderRadius: 26,
                padding: "16px 44px",
                border: `3px solid ${tone.border}`,
                opacity: pop,
                scale: String(0.85 + pop * 0.15),
                translate: `0px ${(1 - pop) * 26}px`,
              }}
            >
              <span
                style={{
                  fontSize: tone.size,
                  fontWeight: tone.weight,
                  color: tone.border,
                  letterSpacing: 2,
                }}
              >
                {tone.mark}
                {step.text}
              </span>
            </div>
          );
        })}

        {/* 最终答案大字 */}
        <div
          style={{
            marginTop: 10,
            display: "flex",
            alignItems: "center",
            gap: 22,
            backgroundColor: "#FFFFFF",
            borderRadius: 999,
            padding: "16px 60px",
            border: `6px solid ${theme.accent}`,
            boxShadow: `0 16px 40px ${theme.accent}55`,
            opacity: answerPop,
            scale: String(answerPop),
          }}
        >
          <span style={{fontSize: 44, fontWeight: 800, color: theme.ink}}>答案</span>
          <span style={{fontSize: 72, fontWeight: 800, color: theme.accent, letterSpacing: 4}}>
            {challenge.answer}
          </span>
        </div>
      </div>

      {/* 过关庆祝：每关最后 55 帧 */}
      <Sequence
        from={Math.round(challengeSec * fps) - CELEBRATION_FRAMES}
        durationInFrames={CELEBRATION_FRAMES}
      >
        <LevelCelebration challenge={challenge} lessonId={lessonId} theme={theme} />
      </Sequence>
    </div>
  );
};

/**
 * 第 4 环节：三关难度大挑战。
 */
export const QuizTimer: React.FC<{
  readonly segment: QuizTimerSegment;
  readonly lessonId: string;
  readonly theme: LessonTheme;
}> = ({segment, lessonId, theme}) => {
  const {fps} = useVideoConfig();
  const challengeFrames = Math.round(segment.challengeSec * fps);

  return (
    <>
      <StarBar challengeSec={segment.challengeSec} count={segment.challenges.length} />
      {segment.challenges.map((challenge, index) => (
        <Sequence
          key={challenge.id}
          from={index * challengeFrames}
          durationInFrames={challengeFrames}
        >
          <ChallengeView
            challenge={challenge}
            lessonId={lessonId}
            thinkSec={segment.thinkSec}
            thinkPrompt={segment.thinkPrompt}
            challengeSec={segment.challengeSec}
            theme={theme}
          />
        </Sequence>
      ))}
    </>
  );
};
