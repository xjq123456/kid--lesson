/**
 * 排队问题系列共用的 UI 基件：标题、副题、公式条、口诀、字幕。
 *
 * 刻意和 make-ten 的视觉语言对齐：白底圆角卡片、深蓝主字、
 * 主色只在"重点"上出现。这样五集串起来像同一套教材，
 * 而不是五个无关的小动画。
 */
import type {FC, ReactNode} from "react";
import {Easing, interpolate} from "remotion";
import {C, FONT} from "./theme";

const clamp = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;

const ease = Easing.bezier(0.16, 1, 0.3, 1);

/** 顶部标题 + 集号。每集第 0 帧起淡入。 */
export const Title: FC<{readonly no: number; readonly title: string; readonly accent: string}> = ({
  no,
  title,
  accent,
}) => {
  return (
    <div
      style={{
        position: "absolute",
        top: 40,
        left: 0,
        width: 1920,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        fontFamily: FONT,
      }}
    >
      <div style={{fontSize: 24, fontWeight: 700, letterSpacing: 10, color: accent}}>
        排队问题 · 第 {no} 集
      </div>
      <div style={{fontSize: 44, fontWeight: 800, letterSpacing: 4, color: C.ink}}>{title}</div>
    </div>
  );
};

/** 题目卡片：白底圆角，居中显示题目文字。淡入。 */
export const QuestionCard: FC<{
  readonly frame: number;
  readonly fps: number;
  readonly appearAt?: number;
  readonly children: ReactNode;
}> = ({frame, fps, appearAt = 0, children}) => {
  const opacity = interpolate(frame, [appearAt, appearAt + 0.3 * fps], [0, 1], clamp);
  const y = interpolate(frame, [appearAt, appearAt + 0.3 * fps], [12, 0], {...clamp, easing: ease});
  return (
    <div
      style={{
        position: "absolute",
        top: 180,
        left: "50%",
        translate: `calc(-50% + 0px) ${y}px`,
        padding: "22px 40px",
        borderRadius: 24,
        backgroundColor: C.white,
        boxShadow: "0 12px 30px rgba(15,23,42,0.08)",
        fontFamily: FONT,
        fontSize: 38,
        fontWeight: 700,
        color: C.ink,
        opacity,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </div>
  );
};

/** 公式条：底部白底长条，分段高亮主色。淡入 + 弹一下。 */
export const Formula: FC<{
  readonly frame: number;
  readonly fps: number;
  readonly appearAt: number;
  readonly parts: {text: string | number; accent?: boolean}[];
}> = ({frame, fps, appearAt, parts}) => {
  const opacity = interpolate(frame, [appearAt, appearAt + 0.3 * fps], [0, 1], clamp);
  const scale = interpolate(frame, [appearAt, appearAt + 0.5 * fps], [0.9, 1], {
    ...clamp,
    easing: Easing.spring({damping: 12, stiffness: 140, mass: 0.7}),
  });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 120,
        left: "50%",
        translate: `calc(-50% + 0px) 0px`,
        padding: "18px 44px",
        borderRadius: 999,
        backgroundColor: C.white,
        boxShadow: "0 14px 36px rgba(15,23,42,0.08)",
        fontFamily: FONT,
        fontSize: 60,
        fontWeight: 800,
        fontVariantNumeric: "tabular-nums",
        color: C.ink,
        opacity,
        scale,
        display: "flex",
        gap: 18,
        alignItems: "center",
      }}
    >
      {parts.map((p, i) => (
        <span key={i} style={p.accent ? {color: "#F97316"} : undefined}>
          {p.text}
        </span>
      ))}
    </div>
  );
};

/** 口诀小卡：最底部，公式之后出现。 */
export const Mnemonic: FC<{
  readonly frame: number;
  readonly fps: number;
  readonly appearAt: number;
  readonly text: string;
  readonly accent: string;
}> = ({frame, fps, appearAt, text, accent}) => {
  const opacity = interpolate(frame, [appearAt, appearAt + 0.3 * fps], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        bottom: 44,
        left: "50%",
        translate: "-50% 0px",
        padding: "10px 28px",
        borderRadius: 999,
        backgroundColor: accent,
        fontFamily: FONT,
        fontSize: 30,
        fontWeight: 700,
        letterSpacing: 3,
        color: C.white,
        opacity,
      }}
    >
      {text}
    </div>
  );
};

/** 一个会淡入的小数字标牌，画在小动物上方/旁边，用于"第几个"标注。 */
export const Tag: FC<{
  readonly x: number;
  readonly y: number;
  readonly frame: number;
  readonly appearAt: number;
  readonly fps: number;
  readonly text: string;
  readonly accent: string;
}> = ({x, y, frame, appearAt, fps, text, accent}) => {
  const opacity = interpolate(frame, [appearAt, appearAt + 0.2 * fps], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: "-50% -50%",
        opacity,
        padding: "6px 16px",
        borderRadius: 999,
        backgroundColor: accent,
        color: C.white,
        fontFamily: FONT,
        fontSize: 28,
        fontWeight: 800,
        boxShadow: "0 6px 16px rgba(15,23,42,0.12)",
      }}
    >
      {text}
    </div>
  );
};
