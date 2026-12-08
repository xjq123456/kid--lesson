import React from "react";
import {random, useCurrentFrame} from "remotion";
import {LESSON_FONT, type LessonTheme} from "../../micro-lesson/types";

export const STAR_PATH =
  "M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z";

export const PARTICLE_COLORS = [
  "#F97316",
  "#FACC15",
  "#38BDF8",
  "#10B981",
  "#F43F5E",
  "#A78BFA",
];

/** 所有庆祝动画的统一入参 */
export type CelebrationProps = {
  /** 赞美标题（卡通艺术字横幅） */
  readonly message: string;
  readonly theme: LessonTheme;
};

/**
 * 确定性随机数：基于 Remotion random(seed)，严禁 Math.random()。
 * 同一 seed 在任意帧、任意机器上结果一致，保证渲染稳定。
 */
export const det = (i: number, salt: number | string): number =>
  random(`celebration-${salt}-${i}`);

export const Star: React.FC<{
  readonly size: number;
  readonly color: string;
  readonly opacity: number;
  readonly scale: number;
  readonly rotate?: string;
  readonly x: number;
  readonly y: number;
}> = ({size, color, opacity, scale, rotate = "0deg", x, y}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    style={{
      position: "absolute",
      left: x,
      top: y,
      opacity,
      scale: String(scale),
      rotate,
    }}
  >
    <path d={STAR_PATH} fill={color} />
  </svg>
);

/** 星星炸开粒子 */
export const StarBurst: React.FC<{
  readonly count: number;
  readonly cx: number;
  readonly cy: number;
  readonly radius: number;
  readonly pop: number;
  readonly salt: number | string;
}> = ({count, cx, cy, radius, pop, salt}) => (
  <>
    {Array.from({length: count}).map((_, i) => {
      const angle = (i / count) * Math.PI * 2 + det(i, salt) * 0.8;
      const dist = radius * (0.55 + det(i, `${salt}r`) * 0.65) * pop;
      const size = 22 + det(i, `${salt}s`) * 26;

      return (
        <Star
          key={i}
          x={cx + Math.cos(angle) * dist - size / 2}
          y={cy + Math.sin(angle) * dist - size / 2}
          size={size}
          color={PARTICLE_COLORS[i % PARTICLE_COLORS.length]}
          opacity={Math.max(0, 1 - pop * 0.75)}
          scale={0.4 + pop * 0.8}
          rotate={`${pop * 260 + det(i, `${salt}d`) * 180}deg`}
        />
      );
    })}
  </>
);

/** 彩带雨（内部自取当前帧，确定性下落） */
export const Ribbons: React.FC<{
  readonly count: number;
  readonly pop: number;
  readonly salt?: number | string;
}> = ({count, pop, salt = "ribbons"}) => {
  const frame = useCurrentFrame();

  return (
    <>
      {Array.from({length: count}).map((_, i) => {
        const speed = 14 + det(i, `${salt}v`) * 16;
        const fall = frame * speed + det(i, `${salt}o`) * 1200;
        const y = ((fall % 1200) + 1200) % 1200 - 100;

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 140 + det(i, `${salt}x`) * 1640,
              top: y,
              width: 16,
              height: 44,
              borderRadius: 8,
              backgroundColor: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
              opacity: pop * 0.9,
              rotate: `${fall * 0.4}deg`,
            }}
          />
        );
      })}
    </>
  );
};

/** 卡通艺术字横幅 */
export const Banner: React.FC<{
  readonly message: string;
  readonly theme: LessonTheme;
  readonly pop: number;
  readonly top?: number;
}> = ({message, theme, pop, top = 150}) => (
  <div
    style={{
      position: "absolute",
      top,
      left: 0,
      right: 0,
      display: "flex",
      justifyContent: "center",
      opacity: pop,
      scale: String(0.5 + pop * 0.5),
      rotate: `${(1 - pop) * -6}deg`,
      zIndex: 30,
      fontFamily: LESSON_FONT,
    }}
  >
    <div
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 999,
        padding: "20px 64px",
        border: `8px solid ${theme.accent}`,
        boxShadow: `0 18px 44px ${theme.accent}66`,
        fontSize: 76,
        fontWeight: 800,
        color: theme.accent,
        letterSpacing: 6,
        textShadow: "0 4px 0 rgba(255,255,255,0.6)",
      }}
    >
      {message}
    </div>
  </div>
);
