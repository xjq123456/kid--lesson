import React from "react";
import {fontFamily} from "./fonts";

type SpeakerIconProps = {
  readonly scale: number;
  readonly opacity: number;
};

/**
 * 右上角跟读提示图标：小喇叭 SVG。
 * 跳动节奏由父组件按帧插值传入（scale/opacity），本组件保持纯展示。
 */
export const SpeakerIcon: React.FC<SpeakerIconProps> = ({scale, opacity}) => {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 24,
        opacity,
        scale: String(scale),
        backgroundColor: "#FFFFFF",
        borderRadius: 999,
        padding: "20px 36px",
        boxShadow: "0 16px 32px rgba(244, 63, 94, 0.25)",
        border: "6px solid #F43F5E",
      }}
    >
      <svg width={72} height={72} viewBox="0 0 48 48" fill="none">
        <path
          d="M8 18h8l10-8v28l-10-8H8z"
          fill="#F43F5E"
          stroke="#F43F5E"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <path
          d="M32 16c2.5 2.2 4 5 4 8s-1.5 5.8-4 8"
          stroke="#F43F5E"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d="M38 11c4 3.5 6.5 8 6.5 13S42 33.5 38 37"
          stroke="#2563EB"
          strokeWidth={4}
          strokeLinecap="round"
        />
      </svg>
      <div
        style={{
          fontFamily,
          fontWeight: 600,
          fontSize: 34,
          color: "#F43F5E",
        }}
      >
        Repeat!
      </div>
    </div>
  );
};
