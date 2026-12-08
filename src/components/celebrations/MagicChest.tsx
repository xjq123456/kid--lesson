import React from "react";
import {spring, useCurrentFrame, useVideoConfig} from "remotion";
import {Banner, StarBurst, type CelebrationProps} from "./shared";

/** 魔法宝箱：抖动开盖喷出金光与旋转智慧宝石 */
export const MagicChest: React.FC<CelebrationProps> = ({message, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const openPop = spring({frame: frame - 10, fps, config: {damping: 9, mass: 0.6}});
  const burst = spring({frame: frame - 12, fps, config: {damping: 12, mass: 0.5}});
  const bannerPop = spring({frame: frame - 14, fps, config: {damping: 9, mass: 0.6}});
  const shake = frame < 10 ? Math.sin(frame / 1.6) * 2.2 : 0;
  const gemT = spring({frame: frame - 16, fps, config: {damping: 10, mass: 0.6}});
  const gemX = gemT * 250;
  const gemY = -gemT * 300 + gemT * gemT * 240;
  const CX = 960;
  const CY = 560;

  return (
    <>
      {/* 金色光芒 */}
      {Array.from({length: 12}).map((_, i) => {
        const angle = (i / 12) * 360 + frame * 1.2;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: CX,
              top: CY,
              width: 150,
              height: 10,
              borderRadius: 999,
              background: "linear-gradient(90deg, rgba(250, 204, 21, 0.95), rgba(250, 204, 21, 0))",
              opacity: burst * 0.85,
              scale: `${burst} 1`,
              rotate: `${angle}deg`,
              transformOrigin: "0 50%",
              zIndex: 20,
            }}
          />
        );
      })}
      <StarBurst count={10} cx={CX} cy={CY - 60} radius={260} pop={burst} salt="chest" />

      {/* 宝箱：箱体 + 开盖 */}
      <div
        style={{
          position: "absolute",
          left: CX - 170,
          top: CY - 60,
          rotate: `${shake}deg`,
          zIndex: 25,
        }}
      >
        <svg width={340} height={260} viewBox="0 0 170 130">
          <rect x="15" y="55" width="140" height="65" rx={14} fill="#B45309" stroke="#92400E" strokeWidth={4} />
          <rect x="15" y="55" width="140" height="16" rx={8} fill="#D97706" />
          <rect x="75" y="52" width="20" height="26" rx={5} fill="#FACC15" stroke="#B45309" strokeWidth={3} />
          <g style={{transformOrigin: "15px 55px", rotate: `${openPop * -105}deg`}}>
            <path d="M15 55 Q15 18 85 18 Q155 18 155 55 Z" fill="#D97706" stroke="#92400E" strokeWidth={4} />
            <path d="M15 55 Q15 30 85 30 Q155 30 155 55" fill="#F59E0B" opacity={0.5} />
          </g>
        </svg>
      </div>

      {/* 旋转飞出的智慧宝石 */}
      <svg
        width={110}
        height={110}
        viewBox="0 0 40 40"
        style={{
          position: "absolute",
          left: CX + gemX - 20,
          top: CY - 150 + gemY - 20,
          rotate: `${gemT * 720}deg`,
          scale: String(0.6 + gemT * 0.5),
          opacity: Math.min(1, gemT * 2),
          filter: "drop-shadow(0 0 18px rgba(56, 189, 248, 0.9))",
          zIndex: 26,
        }}
      >
        <path d="M20 3 L34 15 L20 37 L6 15 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth={2} />
        <path d="M20 3 L27 15 L20 37 L13 15 Z" fill="#7DD3FC" />
      </svg>

      <Banner message={message} theme={theme} pop={bannerPop} />
    </>
  );
};
