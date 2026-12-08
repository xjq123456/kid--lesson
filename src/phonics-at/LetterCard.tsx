import React from "react";
import {fontFamily} from "./fonts";

type LetterCardProps = {
  readonly letter: string;
  readonly color: string;
  readonly fontSize: number;
  readonly opacity: number;
  readonly scale: number;
  readonly glowOpacity: number;
  readonly glowColor: string;
  readonly translateX: string;
  readonly translateY: string;
};

/**
 * 字母卡片：圆角白底 + 彩色字母。所有动画值由父组件按帧插值后经 props 传入，
 * 本组件不持有 useCurrentFrame，避免无关内容逐帧重渲染。
 */
export const LetterCard: React.FC<LetterCardProps> = ({
  letter,
  color,
  fontSize,
  opacity,
  scale,
  glowOpacity,
  glowColor,
  translateX,
  translateY,
}) => {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 48,
        backgroundColor: "#FFFFFF",
        border: `10px solid ${color}`,
        boxShadow: `0 0 0 ${Math.round(14 * glowOpacity)}px ${glowColor}, 0 24px 48px ${glowColor}`,
        opacity,
        scale: String(scale),
        translate: `${translateX} ${translateY}`,
        padding: "36px 64px",
        fontFamily,
        fontWeight: 700,
        fontSize,
        lineHeight: 1,
        color,
      }}
    >
      {letter}
    </div>
  );
};
