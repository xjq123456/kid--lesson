import React from "react";
import {spring, useCurrentFrame, useVideoConfig} from "remotion";
import {Banner, PARTICLE_COLORS, Star, StarBurst, type CelebrationProps} from "./shared";

/** 烟花盛典：多层彩色几何烟花 + 旋转光环 + 星光带（终极关高燃池成员） */
export const FireworksShow: React.FC<CelebrationProps> = ({message, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const bannerPop = spring({frame: frame - 6, fps, config: {damping: 9, mass: 0.6}});
  const bursts = [
    {cx: 480, cy: 330, delay: 0},
    {cx: 1440, cy: 300, delay: 5},
    {cx: 960, cy: 560, delay: 10},
  ];
  const starPop = (delay: number) =>
    spring({frame: frame - 8 - delay, fps, config: {damping: 8, mass: 0.6}});

  return (
    <>
      {/* 全屏柔光 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 62%)",
          zIndex: 15,
        }}
      />

      {/* 三层礼花 */}
      {bursts.map((burst, b) => {
        const pop = spring({frame: frame - burst.delay, fps, config: {damping: 13, mass: 0.5}});
        return (
          <React.Fragment key={b}>
            <div
              style={{
                position: "absolute",
                left: burst.cx,
                top: burst.cy,
                width: 420 * pop,
                height: 420 * pop,
                borderRadius: "50%",
                border: `5px solid ${PARTICLE_COLORS[(b + 2) % PARTICLE_COLORS.length]}`,
                opacity: Math.max(0, 0.85 - pop * 0.7),
                translate: "-50% -50%",
                zIndex: 16,
              }}
            />
            <StarBurst
              count={14}
              cx={burst.cx}
              cy={burst.cy}
              radius={240}
              pop={pop}
              salt={`fireworks-${b}`}
            />
          </React.Fragment>
        );
      })}

      {/* 旋转光环 */}
      <svg
        width={900}
        height={900}
        viewBox="0 0 200 200"
        style={{
          position: "absolute",
          left: 510,
          top: 90,
          rotate: `${frame * 1.6}deg`,
          opacity: 0.55,
          zIndex: 16,
        }}
      >
        <circle cx="100" cy="100" r="86" fill="none" stroke="#F43F5E" strokeWidth={3} strokeDasharray="14 10" />
        <circle cx="100" cy="100" r="72" fill="none" stroke="#38BDF8" strokeWidth={2.5} strokeDasharray="10 12" />
      </svg>

      {/* 星光弧带 */}
      <svg width={1920} height={1080} style={{position: "absolute", inset: 0, zIndex: 17}}>
        {[
          {from: [560, 330], to: [960, 250], color: "#F43F5E"},
          {from: [960, 250], to: [1360, 330], color: "#38BDF8"},
        ].map((arc, i) => (
          <path
            key={i}
            d={`M ${arc.from[0]} ${arc.from[1]} Q 960 ${arc.from[1] - 130} ${arc.to[0]} ${arc.to[1]}`}
            fill="none"
            stroke={arc.color}
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={600}
            strokeDashoffset={600 * (1 - starPop(i * 4))}
            opacity={0.85}
          />
        ))}
      </svg>
      <Star x={540} y={290} size={110} color="#FACC15" opacity={starPop(0)} scale={starPop(0)} rotate="-10deg" />
      <Star x={915} y={195} size={130} color="#FB923C" opacity={starPop(4)} scale={starPop(4)} rotate="8deg" />
      <Star x={1330} y={290} size={110} color="#F472B6" opacity={starPop(8)} scale={starPop(8)} rotate="-6deg" />

      <Banner message={message} theme={theme} pop={bannerPop} top={620} />
    </>
  );
};
