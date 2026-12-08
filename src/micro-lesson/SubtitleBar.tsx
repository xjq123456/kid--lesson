import React from "react";
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import {LESSON_FONT, type CaptionCue} from "./types";

/**
 * 底部字幕条：根据本环节相对帧找到当前 cue，白底圆角胶囊展示。
 */
export const SubtitleBar: React.FC<{readonly captions: readonly CaptionCue[]}> = ({
  captions,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sec = frame / fps;
  const cue = captions.find((c) => sec >= c.fromSec && sec < c.toSec);

  if (!cue) {
    return null;
  }

  const cueStart = cue.fromSec * fps;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 64,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          maxWidth: 1500,
          backgroundColor: "rgba(255, 255, 255, 0.94)",
          borderRadius: 999,
          padding: "22px 56px",
          boxShadow: "0 12px 32px rgba(15, 23, 42, 0.14)",
          fontFamily: LESSON_FONT,
          fontSize: 46,
          fontWeight: 700,
          color: "#1E293B",
          textAlign: "center",
          opacity: interpolate(frame, [cueStart, cueStart + 6], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(
            frame,
            [cueStart, cueStart + 8],
            ["0px 10px", "0px 0px"],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            },
          ),
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};
