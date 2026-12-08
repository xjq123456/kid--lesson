import React from "react";
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import {LESSON_FONT, type IntroGoalSegment, type LessonTheme} from "../types";

/**
 * 片头目标导入：课程标题 + 核心学习目标卡片依次弹入。
 */
export const IntroGoal: React.FC<{
  readonly segment: IntroGoalSegment;
  readonly theme: LessonTheme;
}> = ({segment, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const titleScale = interpolate(frame, [0.2 * fps, 1.4 * fps], [0.4, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.spring({damping: 9, mass: 0.7}),
    output: "perceptual-scale",
  });

  const subtitleOpacity = interpolate(frame, [1.2 * fps, 2 * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <>
      {/* 背景装饰圆 */}
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          borderRadius: 999,
          backgroundColor: theme.accent,
          opacity: 0.08,
          top: -300,
          right: -260,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 700,
          height: 700,
          borderRadius: 999,
          backgroundColor: "#2563EB",
          opacity: 0.08,
          bottom: -280,
          left: -200,
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 200,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          fontFamily: LESSON_FONT,
        }}
      >
        <div style={{fontSize: 52, fontWeight: 700, color: theme.accent, letterSpacing: 12}}>
          今日微课
        </div>
        <div
          style={{
            fontSize: 140,
            fontWeight: 800,
            color: theme.ink,
            letterSpacing: 14,
            marginTop: 24,
            scale: String(titleScale),
          }}
        >
          {segment.title}
        </div>
        <div
          style={{
            fontSize: 56,
            fontWeight: 600,
            color: "#64748B",
            marginTop: 28,
            opacity: subtitleOpacity,
          }}
        >
          {segment.subtitle}
        </div>

        {/* 学习目标卡片 */}
        <div style={{display: "flex", gap: 40, marginTop: 96}}>
          {segment.goalCards.map((card, index) => {
            const start = (3 + index * 0.9) * fps;
            const pop = interpolate(frame, [start, start + 16], [0.4, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.spring({damping: 10, mass: 0.6}),
              output: "perceptual-scale",
            });
            const rise = interpolate(frame, [start, start + 14], [40, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            });

            return (
              <div
                key={card}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  backgroundColor: "#FFFFFF",
                  borderRadius: 32,
                  padding: "26px 44px",
                  boxShadow: "0 16px 36px rgba(15, 23, 42, 0.1)",
                  opacity: pop > 0.4 ? 1 : 0,
                  scale: String(pop),
                  translate: `0px ${rise}px`,
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 999,
                    backgroundColor: theme.accent,
                    color: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 30,
                    fontWeight: 800,
                  }}
                >
                  {index + 1}
                </div>
                <span style={{fontSize: 44, fontWeight: 700, color: theme.ink}}>
                  {card}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};
