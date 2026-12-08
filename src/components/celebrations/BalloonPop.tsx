import React from "react";
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {Banner, det, PARTICLE_COLORS, Ribbons, StarBurst, type CelebrationProps} from "./shared";

/** 气球糖果雨：彩色气球升空逐个炸开，散落星星与彩带 */
export const BalloonPop: React.FC<CelebrationProps> = ({message, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const bannerPop = spring({frame: frame - 3, fps, config: {damping: 9, mass: 0.6}});
  const rainPop = interpolate(frame, [26, 36], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const BALLOONS = 5;

  return (
    <>
      <Ribbons count={12} pop={rainPop} salt="balloon-rain" />

      {Array.from({length: BALLOONS}).map((_, i) => {
        const riseStart = i * 3;
        const finalY = 300 - det(i, "balloon-h") * 120;
        const rise = interpolate(frame, [riseStart, riseStart + 34], [860, finalY], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.2, 0.7, 0.3, 1),
        });
        const sway = Math.sin(frame / 6 + i * 1.7) * 24;
        const popAt = 24 + i * 5;
        const popped = frame >= popAt;
        const wobble = 1 + (popped ? 0 : 0.06 * Math.sin(frame / 2.2 + i));
        const burst = spring({frame: frame - popAt, fps, config: {damping: 12, mass: 0.4}});
        const color = PARTICLE_COLORS[i % PARTICLE_COLORS.length];
        const cx = 400 + i * 280;
        const cy = rise;

        return (
          <React.Fragment key={i}>
            {!popped ? (
              <svg
                width={150}
                height={210}
                viewBox="0 0 60 84"
                style={{
                  position: "absolute",
                  left: cx + sway - 30,
                  top: cy - 42,
                  scale: String(wobble),
                  zIndex: 22,
                }}
              >
                <ellipse cx="30" cy="26" rx="24" ry="29" fill={color} />
                <ellipse cx="21" cy="17" rx="7" ry="10" fill="#FFFFFF" opacity={0.4} />
                <path d="M30 55 L25 62 L35 62 Z" fill={color} />
                <path
                  d="M30 62 Q24 70 30 76 Q36 80 30 84"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  fill="none"
                />
              </svg>
            ) : (
              <>
                {/* 气球碎片（炸开瞬间） */}
                {Array.from({length: 4}).map((_, p) => {
                  const angle = (p / 4) * Math.PI * 2 + i;
                  const dist = burst * 90;
                  return (
                    <div
                      key={p}
                      style={{
                        position: "absolute",
                        left: cx + Math.cos(angle) * dist,
                        top: cy + Math.sin(angle) * dist,
                        width: 26,
                        height: 34,
                        borderRadius: "60% 60% 55% 55%",
                        backgroundColor: color,
                        opacity: Math.max(0, 1 - burst),
                        rotate: `${burst * 160}deg`,
                        zIndex: 21,
                      }}
                    />
                  );
                })}
                <StarBurst
                  count={7}
                  cx={cx}
                  cy={cy}
                  radius={110}
                  pop={burst}
                  salt={`balloon-${i}`}
                />
              </>
            )}
          </React.Fragment>
        );
      })}

      <Banner message={message} theme={theme} pop={bannerPop} />
    </>
  );
};
