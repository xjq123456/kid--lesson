import React from "react";
import {AbsoluteFill, Sequence, useVideoConfig} from "remotion";
import {COLORS, FRAMES_PER_WORD, WORDS_DATA} from "./data";
import {fontFamily} from "./fonts";
import {WordScene} from "./WordScene";

/**
 * -at 词族自然拼读教学视频主组合。
 * 每个词条一个 WordScene，用 Sequence 顺序连续播放（时长随 fps 自适应）。
 */
export const PhonicsLesson: React.FC = () => {
  const {fps} = useVideoConfig();
  const wordFrames = Math.round((FRAMES_PER_WORD / 30) * fps);

  return (
    <AbsoluteFill
      style={{
        fontFamily,
        background: `linear-gradient(180deg, ${COLORS.bgTop} 0%, ${COLORS.bgBottom} 100%)`,
      }}
    >
      {/* 左上角词族徽章 */}
      <div
        style={{
          position: "absolute",
          top: 80,
          left: 100,
          backgroundColor: COLORS.onset,
          color: "#FFFFFF",
          borderRadius: 999,
          padding: "18px 44px",
          fontSize: 44,
          fontWeight: 600,
          letterSpacing: 2,
          boxShadow: "0 12px 28px rgba(37, 99, 235, 0.3)",
        }}
      >
        Word Family: <span style={{fontWeight: 700}}>-at</span>
      </div>

      {/* 词条场景：按 FRAMES_PER_WORD 连续排列 */}
      {WORDS_DATA.map((entry, index) => (
        <Sequence
          key={entry.word}
          from={index * wordFrames}
          durationInFrames={wordFrames}
        >
          <WordScene entry={entry} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
