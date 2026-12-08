import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {COLORS, findWordTokenIndex, type WordEntry} from "./data";
import {fontFamily} from "./fonts";
import {LetterCard} from "./LetterCard";
import {SpeakerIcon} from "./SpeakerIcon";

/**
 * 单词音频槽位：src 为空串时不渲染（音频文件生成前预览/渲染不报错）。
 * 文件生成后，把 src/phonics-at/data.ts 对应词条的 audio 字段填上即可接线。
 */
const AudioSlot: React.FC<{
  readonly src: string;
  readonly from: number;
  readonly durationInFrames: number;
}> = ({src, from, durationInFrames}) => {
  if (!src) {
    return null;
  }
  return (
    <Sequence from={Math.round(from)} durationInFrames={durationInFrames}>
      <Audio src={src} />
    </Sequence>
  );
};

const localFile = (path: string): string => {
  if (!path) {
    return "";
  }
  return staticFile(path);
};

/**
 * 单个单词的教学场景（约 5 秒 / 150 帧），三个阶段按场景时长等比切分：
 * - 阶段一 0 ~ 1/3：拆解拼读，onset 与 rime 卡片依次弹跳高亮
 * - 阶段二 1/3 ~ 3/5：磁力合并，卡片加速靠拢、合并成单词卡并弹出口袋图案
 * - 阶段三 3/5 ~ 1：跟读与例句，底部滑出例句、目标词高亮、右上角跟读提示
 */
export const WordScene: React.FC<{readonly entry: WordEntry}> = ({entry}) => {
  const frame = useCurrentFrame();
  const {durationInFrames: dur} = useVideoConfig();

  // 阶段边界（随 fps 自适应）
  const mergeStart = dur / 3; // 阶段二开始（≈50 帧）
  const mergedAt = mergeStart + dur * (4 / 30); // 合并完成瞬间（≈70 帧）
  const sentenceAt = dur * 0.6; // 阶段三开始（≈90 帧）

  // ---- 阶段一：卡片依次弹跳出现 + 高亮 ----
  const onsetScale = interpolate(frame, [4, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.spring({damping: 9, mass: 0.6}),
    output: "perceptual-scale",
  });
  const rimeScale = interpolate(frame, [24, 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.spring({damping: 9, mass: 0.6}),
    output: "perceptual-scale",
  });
  const onsetGlow = interpolate(frame, [10, 16, 30], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rimeGlow = interpolate(frame, [30, 36, 48], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // ---- 阶段二：加速靠拢（cubic-in）→ 合并 ----
  const slideProgress = interpolate(frame, [mergeStart, mergedAt], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const onsetSlide = `${slideProgress * 150}px`;
  const rimeSlide = `${slideProgress * -150}px`;
  const slideGrow = 1 + slideProgress * 0.08;

  const separateOpacity = interpolate(frame, [mergedAt - 2, mergedAt], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 合并卡：弹簧放大 + "砰"的轻微震动（rotate 抖两下归零）
  const mergedScale = interpolate(frame, [mergedAt, mergedAt + 14], [0.5, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.spring({damping: 7, mass: 0.7}),
    output: "perceptual-scale",
  });
  const mergedWobble = interpolate(
    frame,
    [mergedAt, mergedAt + 6, mergedAt + 14, mergedAt + 22],
    ["0deg", "3.5deg", "-2deg", "0deg"],
    {extrapolateLeft: "clamp", extrapolateRight: "clamp"},
  );
  const mergedOpacity = interpolate(frame, [mergedAt, mergedAt + 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 卡通图案：合并瞬间弹出
  const emojiScale = interpolate(frame, [mergedAt + 4, mergedAt + 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.spring({damping: 8, mass: 0.6}),
    output: "perceptual-scale",
  });
  const emojiBounce = interpolate(
    frame,
    [mergedAt + 4, mergedAt + 14, mergedAt + 24],
    ["60px", "0px", "8px"],
    {extrapolateLeft: "clamp", extrapolateRight: "clamp"},
  );

  // ---- 阶段三：例句滑出 + 跟读提示 ----
  const sentenceOpacity = interpolate(frame, [sentenceAt, sentenceAt + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const sentenceSlide = interpolate(
    frame,
    [sentenceAt, sentenceAt + 12],
    ["160px", "0px"],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    },
  );

  const speakerIn = interpolate(frame, [sentenceAt + 6, sentenceAt + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.spring({damping: 10, mass: 0.6}),
  });
  // 跳动节奏：确定性正弦脉冲，渲染稳定
  const speakerPulse = 1 + 0.08 * Math.sin(Math.max(0, frame - sentenceAt - 6) / 2.2);

  // 例句分词着色
  const highlightIndex = findWordTokenIndex(entry.sentence, entry.word);

  return (
    <AbsoluteFill style={{fontFamily}}>
      {/* 阶段一 & 二：两张独立字母卡片 */}
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          opacity: separateOpacity,
        }}
      >
        <div style={{display: "flex", alignItems: "center", gap: 120}}>
          <LetterCard
            letter={entry.onset}
            color={COLORS.onset}
            fontSize={220}
            opacity={onsetScale > 0 ? 1 : 0}
            scale={onsetScale * slideGrow}
            glowOpacity={onsetGlow}
            glowColor={COLORS.onset}
            translateX={onsetSlide}
            translateY="0px"
          />
          <LetterCard
            letter={entry.rime}
            color={COLORS.rime}
            fontSize={220}
            opacity={rimeScale > 0 ? 1 : 0}
            scale={rimeScale * slideGrow}
            glowOpacity={rimeGlow}
            glowColor={COLORS.rime}
            translateX={rimeSlide}
            translateY="0px"
          />
        </div>
      </AbsoluteFill>

      {/* 合并后的完整单词卡（双拼色） */}
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          opacity: mergedOpacity,
        }}
      >
        <div style={{position: "relative", display: "flex", flexDirection: "column", alignItems: "center"}}>
          <div
            style={{
              fontSize: 150,
              translate: `0px ${emojiBounce}`,
              scale: String(emojiScale),
              marginBottom: 8,
              lineHeight: 1,
            }}
          >
            {entry.emoji}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 56,
              backgroundColor: "#FFFFFF",
              border: `12px solid ${COLORS.rime}`,
              boxShadow: `0 28px 56px rgba(244, 63, 94, 0.3)`,
              padding: "32px 72px",
              fontWeight: 700,
              fontSize: 220,
              lineHeight: 1,
              scale: String(mergedScale),
              rotate: mergedWobble,
            }}
          >
            <span style={{color: COLORS.onset}}>{entry.onset}</span>
            <span style={{color: COLORS.rime}}>{entry.rime}</span>
          </div>
        </div>
      </AbsoluteFill>

      {/* 阶段三：例句条（目标词高亮） */}
      <div
        style={{
          position: "absolute",
          bottom: 90,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: sentenceOpacity,
          translate: `0px ${sentenceSlide}`,
        }}
      >
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: 48,
            padding: "28px 72px",
            boxShadow: "0 20px 40px rgba(30, 41, 59, 0.14)",
            fontSize: 84,
            fontWeight: 600,
            color: COLORS.ink,
            letterSpacing: 2,
          }}
        >
          {entry.sentence.split(/\s+/).map((token, i) => (
            <span
              key={`${token}-${i}`}
              style={{
                color: i === highlightIndex ? COLORS.rime : COLORS.ink,
                fontWeight: i === highlightIndex ? 700 : 600,
              }}
            >
              {token}
              {i < entry.sentence.split(/\s+/).length - 1 ? " " : ""}
            </span>
          ))}
        </div>
      </div>

      {/* 跟读提示：右上角跳动的小喇叭 */}
      <div
        style={{
          position: "absolute",
          top: 90,
          right: 110,
          opacity: speakerIn,
        }}
      >
        <SpeakerIcon scale={speakerIn * speakerPulse} opacity={1} />
      </div>

      {/* 音频接口：单音节 / 词根 / 单词 / 例句（文件生成后在 data.ts 中接线） */}
      <AudioSlot src={localFile(entry.audio.onset)} from={6} durationInFrames={dur} />
      <AudioSlot src={localFile(entry.audio.rime)} from={26} durationInFrames={dur} />
      <AudioSlot src={localFile(entry.audio.word)} from={mergedAt} durationInFrames={dur} />
      <AudioSlot src={localFile(entry.audio.sentence)} from={sentenceAt + 8} durationInFrames={dur} />

      {/* 合并音效（远程 SFX，来自 remotion-media 官方音效库） */}
      <Sequence from={Math.round(mergeStart)} durationInFrames={30}>
        <Audio src="https://remotion.media/whoosh.wav" />
      </Sequence>
      <Sequence from={Math.round(mergedAt)} durationInFrames={30}>
        <Audio src="https://remotion.media/ding.wav" />
      </Sequence>
    </AbsoluteFill>
  );
};
