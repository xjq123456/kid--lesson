import React from "react";
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {Banner, StarBurst, type CelebrationProps} from "./shared";

/** 火箭冲天：点火喷焰 + 烟雾云 + 加速升空 */
export const RocketLaunch: React.FC<CelebrationProps> = ({message, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const lift = interpolate(frame, [12, 46], [0, -940], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.quad),
  });
  const preShake = frame < 12 ? Math.sin(frame / 1.4) * 2.5 : 0;
  const ignite = spring({frame: frame - 7, fps, config: {damping: 12, mass: 0.4}});
  const burst = spring({frame: frame - 7, fps, config: {damping: 13, mass: 0.5}});
  const bannerPop = spring({frame: frame - 3, fps, config: {damping: 9, mass: 0.6}});

  const CX = 960;
  const padY = 700;

  return (
    <>
      {/* 点火烟雾云 */}
      {Array.from({length: 7}).map((_, i) => {
        const spread = spring({frame: frame - 7 - i * 1.5, fps, config: {damping: 14, mass: 0.4}});
        const drift = (i - 3) * (46 + spread * 34);

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: CX + drift - 55,
              top: padY + 20 + spread * 30 - 55,
              width: 110,
              height: 110,
              borderRadius: "50%",
              backgroundColor: i % 2 === 0 ? "#E2E8F0" : "#F8FAFC",
              opacity: Math.max(0, 0.95 - spread * 0.55),
              scale: String(0.4 + spread * 0.9),
              zIndex: 18,
            }}
          />
        );
      })}

      <StarBurst count={12} cx={CX} cy={padY - 40} radius={280} pop={burst} salt="rocket" />

      {/* 小火箭（点火后加速升空） */}
      <svg
        width={190}
        height={300}
        viewBox="0 0 190 300"
        style={{
          position: "absolute",
          left: CX - 95,
          top: 380 + lift,
          rotate: `${preShake}deg`,
          zIndex: 25,
          filter: "drop-shadow(0 14px 30px rgba(148, 163, 184, 0.5))",
        }}
      >
        {/* 火焰（点火后喷出，闪烁） */}
        <g opacity={ignite} transform="translate(95 232)">
          <path
            d="M0 0 L-20 34 Q0 56 20 34 Z"
            fill="#FB923C"
            style={{scale: `${ignite} ${ignite * (0.75 + 0.3 * Math.sin(frame * 2.2))}`, transformOrigin: "0 -4px"}}
          />
          <path
            d="M0 0 L-11 22 Q0 34 11 22 Z"
            fill="#FDE047"
            style={{scale: `${ignite} ${ignite * (0.75 + 0.3 * Math.sin(frame * 2.8))}`, transformOrigin: "0 -4px"}}
          />
        </g>
        {/* 尾翼 */}
        <path d="M52 196 Q20 232 30 258 L60 232 Z" fill="#F43F5E" />
        <path d="M138 196 Q170 232 160 258 L130 232 Z" fill="#F43F5E" />
        {/* 铝合金机身 */}
        <path
          d="M95 8 Q40 78 40 170 L40 232 Q95 258 150 232 L150 170 Q150 78 95 8 Z"
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth={5}
        />
        {/* 鼻锥 */}
        <path d="M95 8 Q66 44 60 84 L130 84 Q124 44 95 8 Z" fill="#F43F5E" />
        {/* 舷窗 */}
        <circle cx="95" cy="122" r="26" fill="#38BDF8" stroke="#94A3B8" strokeWidth={6} />
        <circle cx="87" cy="114" r="8" fill="#BAE6FD" />
        {/* 装饰条纹 */}
        <rect x="40" y="196" width="110" height="14" fill="#F43F5E" rx={7} />
      </svg>

      <Banner message={message} theme={theme} pop={bannerPop} />
    </>
  );
};
