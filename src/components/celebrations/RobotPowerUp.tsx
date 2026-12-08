import React from "react";
import {interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {Banner, Star, type CelebrationProps} from "./shared";

/** 能量机器人：头顶电池瞬间满格，眼睛变成闪亮星星 */
export const RobotPowerUp: React.FC<CelebrationProps> = ({message, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const fullPop = spring({frame: frame - 16, fps, config: {damping: 7, mass: 0.7}});
  const bannerPop = spring({frame: frame - 3, fps, config: {damping: 9, mass: 0.6}});
  const hop = Math.abs(Math.sin(frame / 3.4)) * -18 * fullPop;
  const glowOpacity = interpolate(frame, [16, 20, 34, 44], [0, 0.85, 0.85, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const CX = 960;
  const CY = 560;
  const BATTERY_BARS = [6, 9, 12, 15];

  return (
    <>
      {/* 满格能量光环 */}
      <div
        style={{
          position: "absolute",
          left: CX - 260,
          top: CY - 240,
          width: 520,
          height: 520,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(250, 204, 21, 0.5) 0%, rgba(250, 204, 21, 0) 68%)",
          opacity: glowOpacity,
          scale: String(0.7 + glowOpacity * 0.4),
          zIndex: 16,
        }}
      />

      {/* 头顶电池：四格依次点亮 */}
      <svg
        width={220}
        height={110}
        viewBox="0 0 110 55"
        style={{position: "absolute", left: CX - 110, top: CY - 400, zIndex: 25}}
      >
        <rect x="4" y="10" width="94" height="40" rx={8} fill="#FFFFFF" stroke="#334155" strokeWidth={4} />
        <rect x="100" y="22" width="8" height="16" rx={3} fill="#334155" />
        {BATTERY_BARS.map((barFrame, i) => {
          const pop = spring({frame: frame - barFrame, fps, config: {damping: 12, mass: 0.4}});
          return (
            <rect
              key={i}
              x={12 + i * 22}
              y={18}
              width={16}
              height={24}
              rx={4}
              fill={i >= 2 ? "#FACC15" : "#4ADE80"}
              style={{
                transformOrigin: `${12 + i * 22 + 8}px 30px`,
                scale: `1 ${pop}`,
              }}
            />
          );
        })}
      </svg>

      {/* 小机器人 */}
      <svg
        width={320}
        height={400}
        viewBox="0 0 160 200"
        style={{
          position: "absolute",
          left: CX - 160,
          top: CY - 210 + hop,
          zIndex: 25,
        }}
      >
        {/* 天线（满格后亮起） */}
        <line x1="80" y1="18" x2="80" y2="40" stroke="#334155" strokeWidth={5} />
        <circle
          cx="80"
          cy="14"
          r="10"
          fill={frame >= 16 ? "#FACC15" : "#94A3B8"}
          style={{filter: frame >= 16 ? "drop-shadow(0 0 10px rgba(250, 204, 21, 0.95))" : "none"}}
        />
        {/* 头 */}
        <rect x="30" y="40" width="100" height="72" rx={22} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={4} />
        <rect x="42" y="52" width="76" height="48" rx={14} fill="#1E293B" />
        {/* 眼睛：圆 → 星星（满格瞬间变身） */}
        {frame < 16 ? (
          <>
            <circle cx="64" cy="74" r="9" fill="#38BDF8" />
            <circle cx="96" cy="74" r="9" fill="#38BDF8" />
          </>
        ) : (
          <g opacity={fullPop}>
            <path
              d="M64 66 l4 8 9 1 -6.5 6 1.6 9 -8.1 -4.6 -8.1 4.6 1.6 -9 -6.5 -6 9 -1 z"
              fill="#FDE047"
              style={{scale: String(fullPop), transformOrigin: "64px 76px"}}
            />
            <path
              d="M96 66 l4 8 9 1 -6.5 6 1.6 9 -8.1 -4.6 -8.1 4.6 1.6 -9 -6.5 -6 9 -1 z"
              fill="#FDE047"
              style={{scale: String(fullPop), transformOrigin: "96px 76px"}}
            />
          </g>
        )}
        <path d="M64 90 Q76 98 96 90" stroke="#38BDF8" strokeWidth={4} fill="none" strokeLinecap="round" />
        {/* 身体 */}
        <rect x="40" y="116" width="80" height="58" rx={16} fill="#F8FAFC" stroke="#94A3B8" strokeWidth={4} />
        <circle cx="60" cy="136" r="7" fill={theme.accent} />
        <circle cx="80" cy="136" r="7" fill="#38BDF8" />
        <circle cx="100" cy="136" r="7" fill="#10B981" />
        <rect x="56" y="152" width="48" height="10" rx={5} fill="#CBD5E1" />
        {/* 手臂 */}
        <rect x="16" y="122" width="20" height="42" rx={10} fill="#CBD5E1" />
        <rect x="124" y="122" width="20" height="42" rx={10} fill="#CBD5E1" />
        {/* 腿 */}
        <rect x="52" y="174" width="20" height="18" rx={9} fill="#94A3B8" />
        <rect x="88" y="174" width="20" height="18" rx={9} fill="#94A3B8" />
      </svg>

      {/* 满格后的兴奋小星星 */}
      {[
        {x: CX - 300, y: CY - 200, delay: 18},
        {x: CX + 250, y: CY - 230, delay: 22},
        {x: CX - 330, y: CY + 40, delay: 26},
        {x: CX + 290, y: CY + 60, delay: 30},
      ].map((spark, i) => {
        const pop = spring({frame: frame - spark.delay, fps, config: {damping: 9, mass: 0.5}});
        return (
          <Star
            key={i}
            x={spark.x}
            y={spark.y}
            size={64}
            color="#FACC15"
            opacity={pop}
            scale={pop}
            rotate={`${pop * 90}deg`}
          />
        );
      })}

      <Banner message={message} theme={theme} pop={bannerPop} />
    </>
  );
};
