import React from "react";
import {interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {Banner, StarBurst, type CelebrationProps} from "./shared";

/** 恐龙破壳：斑点蛋摇晃裂开，钻出开心挥手的迷你小恐龙 */
export const DinoHatch: React.FC<CelebrationProps> = ({message, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const shake = Math.sin(frame * 1.8) * Math.min(1, frame / 8) * 6;
  const crackPop = spring({frame: frame - 14, fps, config: {damping: 9, mass: 0.6}});
  const dinoPop = spring({frame: frame - 18, fps, config: {damping: 8, mass: 0.7}});
  const burst = spring({frame: frame - 14, fps, config: {damping: 13, mass: 0.5}});
  const bannerPop = spring({frame: frame - 4, fps, config: {damping: 9, mass: 0.6}});
  const wave = frame > 24 ? Math.sin(frame / 2.4) * 22 : 0;
  const bob = Math.abs(Math.sin(frame / 4)) * -14 * dinoPop;

  const CX = 960;
  const CY = 600;

  return (
    <>
      <StarBurst count={14} cx={CX} cy={CY - 60} radius={280} pop={burst} salt="dino" />

      {/* 迷你小恐龙（从壳里探出） */}
      <svg
        width={300}
        height={320}
        viewBox="0 0 150 160"
        style={{
          position: "absolute",
          left: CX - 150,
          top: CY - 210 + bob,
          scale: String(dinoPop),
          zIndex: 22,
        }}
      >
        {/* 挥手的小手臂 */}
        <g style={{transformOrigin: "98px 92px", rotate: `${wave}deg`}}>
          <rect x="94" y="80" width="34" height="14" rx={7} fill="#059669" />
          <circle cx="130" cy="87" r="9" fill="#34D399" />
        </g>
        {/* 身体 */}
        <ellipse cx="75" cy="112" rx="44" ry="38" fill="#34D399" />
        <ellipse cx="75" cy="122" rx="28" ry="24" fill="#A7F3D0" />
        {/* 头 */}
        <circle cx="75" cy="62" r="36" fill="#34D399" />
        <circle cx="62" cy="55" r="6" fill="#FFFFFF" />
        <circle cx="63" cy="56" r="3.4" fill="#1E3A8A" />
        <circle cx="88" cy="55" r="6" fill="#FFFFFF" />
        <circle cx="89" cy="56" r="3.4" fill="#1E3A8A" />
        <path d="M62 70 Q75 82 88 70" stroke="#065F46" strokeWidth={3.5} fill="none" strokeLinecap="round" />
        {/* 背鳍 */}
        <path d="M52 30 Q56 16 62 30" fill="#10B981" />
        <path d="M70 26 Q75 10 80 26" fill="#10B981" />
        <path d="M88 30 Q93 16 98 30" fill="#10B981" />
        {/* 腮红 */}
        <circle cx="52" cy="68" r="6" fill="#FCA5A5" opacity={0.75} />
        <circle cx="98" cy="68" r="6" fill="#FCA5A5" opacity={0.75} />
      </svg>

      {/* 下半壳（在恐龙前面，形成"钻出"效果） */}
      <svg
        width={300}
        height={200}
        viewBox="0 0 150 100"
        style={{position: "absolute", left: CX - 150, top: CY - 60, zIndex: 24}}
      >
        <path
          d="M18 0 L132 0 Q140 30 132 52 Q120 92 75 92 Q30 92 18 52 Q10 30 18 0 Z"
          fill="#FEF9EF"
          stroke="#E7E5E4"
          strokeWidth={4}
        />
        <circle cx="52" cy="40" r="11" fill="#A7F3D0" />
        <circle cx="96" cy="58" r="9" fill="#FDE68A" />
      </svg>

      {/* 上半壳（裂开后弹飞） */}
      <svg
        width={300}
        height={170}
        viewBox="0 0 150 85"
        style={{
          position: "absolute",
          left: CX - 150 + crackPop * 110,
          top: CY - 250 - crackPop * 120,
          rotate: `${crackPop * -38}deg`,
          opacity: 1,
          zIndex: 26,
        }}
      >
        <path
          d="M18 80 L22 46 L40 62 L52 34 L70 54 L85 26 L102 50 L118 30 L130 48 L132 80 Q75 96 18 80 Z"
          fill="#FEF9EF"
          stroke="#E7E5E4"
          strokeWidth={4}
        />
        <circle cx="62" cy="34" r="9" fill="#A7F3D0" />
        <circle cx="106" cy="40" r="8" fill="#FDE68A" />
      </svg>

      {/* 完整蛋（裂开前） */}
      <svg
        width={260}
        height={300}
        viewBox="0 0 130 150"
        style={{
          position: "absolute",
          left: CX - 130,
          top: CY - 190,
          rotate: `${shake}deg`,
          opacity: interpolate(frame, [13, 14], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          zIndex: 23,
        }}
      >
        <ellipse cx="65" cy="80" rx="52" ry="66" fill="#FEF9EF" stroke="#E7E5E4" strokeWidth={4} />
        <circle cx="46" cy="62" r="13" fill="#A7F3D0" />
        <circle cx="86" cy="96" r="11" fill="#FDE68A" />
        <circle cx="74" cy="42" r="8" fill="#BAE6FD" />
        <path d="M28 92 L44 84 L58 96 L74 86 L90 98 L104 88" stroke="#D6D3D1" strokeWidth={3.5} fill="none" />
      </svg>

      <Banner message={message} theme={theme} pop={bannerPop} />
    </>
  );
};
