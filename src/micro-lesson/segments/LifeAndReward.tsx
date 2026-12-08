import React from "react";
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import {LESSON_FONT, type LifeAndRewardSegment, type LessonTheme} from "../types";

/** 生活场景在第 9 秒切到鼓励徽章 */
const BADGE_AT_SEC = 9;
const CLOSING_AT_SEC = 11.6;

const SPARKLES = [
  {emoji: "✨", x: 620, y: 300},
  {emoji: "🌟", x: 1300, y: 260},
  {emoji: "✨", x: 1350, y: 720},
  {emoji: "🌟", x: 560, y: 740},
];

/**
 * 生活应用场景 + 鼓励收尾：
 * 0~9s 展示生活应用插画与说明；9s 起弹出"今日小达人"徽章与结束语。
 */
export const LifeAndReward: React.FC<{
  readonly segment: LifeAndRewardSegment;
  readonly theme: LessonTheme;
}> = ({segment, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // 场景卡弹入与淡出
  const sceneIn = interpolate(frame, [0.3 * fps, 1.3 * fps], [0.4, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.spring({damping: 10, mass: 0.7}),
    output: "perceptual-scale",
  });
  const sceneOut = interpolate(frame, [(BADGE_AT_SEC - 0.5) * fps, BADGE_AT_SEC * fps], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 徽章弹出
  const badgeStart = BADGE_AT_SEC * fps;
  const badgePop = interpolate(frame, [badgeStart, badgeStart + 20], [0.3, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.spring({damping: 8, mass: 0.7}),
    output: "perceptual-scale",
  });
  const badgeWobble = interpolate(
    frame,
    [badgeStart, badgeStart + 8, badgeStart + 18, badgeStart + 28],
    ["0deg", "3deg", "-2deg", "0deg"],
    {extrapolateLeft: "clamp", extrapolateRight: "clamp"},
  );

  const closingStart = CLOSING_AT_SEC * fps;
  const closingIn = interpolate(frame, [closingStart, closingStart + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const closingRise = interpolate(frame, [closingStart, closingStart + 14], [36, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <div style={{position: "absolute", inset: 0, fontFamily: LESSON_FONT}}>
      {/* 生活应用场景卡 */}
      <div
        style={{
          position: "absolute",
          top: 190,
          left: 360,
          width: 1200,
          opacity: sceneIn > 0.4 ? sceneOut : 0,
          scale: String(sceneIn),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: 64,
            padding: "64px 96px",
            boxShadow: "0 24px 56px rgba(15, 23, 42, 0.1)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div style={{fontSize: 200, lineHeight: 1}}>{segment.lifeScene.emoji}</div>
          <div style={{fontSize: 64, fontWeight: 800, color: theme.ink, marginTop: 32}}>
            {segment.lifeScene.title}
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 600,
              color: "#475569",
              marginTop: 28,
              lineHeight: 1.6,
              textAlign: "center",
              maxWidth: 980,
            }}
          >
            {segment.lifeScene.text}
          </div>
        </div>
      </div>

      {/* 鼓励徽章 */}
      <div
        style={{
          position: "absolute",
          top: 230,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: badgePop > 0.3 ? 1 : 0,
        }}
      >
        <div
          style={{
            width: 380,
            height: 380,
            borderRadius: 999,
            backgroundColor: "#FFFFFF",
            border: `16px solid ${theme.accent}`,
            boxShadow: `0 28px 64px ${theme.accent}44`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            scale: String(badgePop),
            rotate: badgeWobble,
          }}
        >
          <div style={{fontSize: 130, lineHeight: 1}}>🏅</div>
          <div style={{fontSize: 46, fontWeight: 800, color: theme.ink, marginTop: 18}}>
            {segment.badgeText}
          </div>
        </div>
        {SPARKLES.map((spark, index) => {
          const start = badgeStart + 6 + index * 5;
          const pop = interpolate(frame, [start, start + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.spring({damping: 9, mass: 0.5}),
          });
          return (
            <div
              key={`${spark.x}-${spark.y}`}
              style={{
                position: "absolute",
                left: spark.x,
                top: spark.y,
                fontSize: 72,
                scale: String(pop),
                opacity: pop,
              }}
            >
              {spark.emoji}
            </div>
          );
        })}
      </div>

      {/* 结束语 */}
      <div
        style={{
          position: "absolute",
          bottom: 170,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: closingIn,
          translate: `0px ${closingRise}px`,
        }}
      >
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            color: theme.ink,
            backgroundColor: "#FFFFFF",
            borderRadius: 999,
            padding: "24px 72px",
            boxShadow: "0 16px 40px rgba(15, 23, 42, 0.12)",
          }}
        >
          {segment.closingText}
        </div>
      </div>
    </div>
  );
};
