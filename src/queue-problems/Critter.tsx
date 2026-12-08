/**
 * 一排可爱小动物 + 一个"小明"主角。
 *
 * 排队问题的核心是"数第几个"，所以小动物要能排成一排、能编号、
 * 能高亮、能打叉、能被"自己"标红。
 *
 * 这里故意画得很简单：一个圆 + 两个小耳朵 + 一张脸。
 * 一是 15 只排一排不能太复杂，二是一年级小朋友看懂"这是一只"就够了，
 * 画太细反而分心。耳朵形状分猫耳、兔耳、恐龙背刺三种，靠形状区分个体。
 */
import type {FC} from "react";
import {CRITTER_R} from "./theme";

export type CritterKind = "cat" | "bunny" | "dino" | "penguin" | "fox";

const EAR: Record<CritterKind, string> = {
  cat: "M -18 -22 L -28 -52 L -6 -30 Z",
  bunny: "M -14 -22 L -10 -58 L 2 -28 Z",
  dino: "M -20 -22 L -14 -44 L -6 -24 Z",
  penguin: "M -18 -20 L -20 -38 L -6 -24 Z",
  fox: "M -18 -20 L -30 -46 L -6 -28 Z",
};

const BODY: Record<CritterKind, string> = {
  cat: "#FB923C",
  bunny: "#F9A8D4",
  dino: "#4ADE80",
  penguin: "#38BDF8",
  fox: "#F97316",
};

/**
 * 单只小动物。
 * state:
 *  - idle：正常颜色
 *  - dim：被排除（两头不算时打叉的那两只）
 *  - on：被选中/正在数
 *  - me：主角小明，标红
 */
export const Critter: FC<{
  readonly kind: CritterKind;
  readonly x: number;
  readonly y: number;
  readonly r?: number;
  readonly state?: "idle" | "dim" | "on" | "me";
  readonly label?: string;
  readonly opacity?: number;
  readonly scale?: number;
}> = ({kind, x, y, r = CRITTER_R, state = "idle", label, opacity = 1, scale = 1}) => {
  const base = BODY[kind];
  const fill =
    state === "dim"
      ? "#E2E8F0"
      : state === "me"
      ? "#EF4444"
      : state === "on"
      ? "#FDE047"
      : base;
  const stroke = state === "dim" ? "#94A3B8" : "#1E3A8A";
  const strokeW = state === "me" ? 5 : 3;
  const earOpacity = state === "dim" ? 0.5 : 1;

  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      opacity={opacity}
      style={{transition: "opacity 0.3s ease"}}
    >
      <path d={EAR[kind]} fill={fill} stroke={stroke} strokeWidth={strokeW} strokeLinejoin="round" opacity={earOpacity} />
      <path
        d={EAR[kind].replace(/-18|-14|-20/g, (m) => String(Number(m) + 36)).replace(/-28 L -6|-10 L 2|-20 L -6|-30 L -6/g, "28 L 6")}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeW}
        strokeLinejoin="round"
        opacity={earOpacity}
      />
      <circle r={r} fill={fill} stroke={stroke} strokeWidth={strokeW} />
      {/* 脸：两只眼 + 嘴 */}
      {state !== "dim" && (
        <>
          <circle cx={-r * 0.32} cy={-r * 0.12} r={r * 0.12} fill="#1E293B" />
          <circle cx={r * 0.32} cy={-r * 0.12} r={r * 0.12} fill="#1E293B" />
          <path
            d={`M ${-r * 0.28} ${r * 0.28} Q 0 ${r * 0.5} ${r * 0.28} ${r * 0.28}`}
            fill="none"
            stroke="#1E293B"
            strokeWidth={r * 0.1}
            strokeLinecap="round"
          />
        </>
      )}
      {state === "dim" && (
        <>
          <path d={`M ${-r * 0.45} ${-r * 0.45} L ${r * 0.45} ${r * 0.45}`} stroke="#EF4444" strokeWidth={5} strokeLinecap="round" />
          <path d={`M ${r * 0.45} ${-r * 0.45} L ${-r * 0.45} ${r * 0.45}`} stroke="#EF4444" strokeWidth={5} strokeLinecap="round" />
        </>
      )}
      {label && (
        <text
          y={r + 34}
          textAnchor="middle"
          fontSize={26}
          fontWeight={700}
          fill={state === "dim" ? "#94A3B8" : "#1E3A8A"}
          fontFamily='"PingFang SC", sans-serif'
        >
          {label}
        </text>
      )}
    </g>
  );
};

/** 一排小动物，给定每只的种类和位置。位置用中心 x。 */
export const CritterRow: FC<{
  readonly items: {kind: CritterKind; x: number; label?: string}[];
  readonly y: number;
  readonly dimIds?: Set<number>;
  readonly onIds?: Set<number>;
  readonly meId?: number;
  readonly opacity?: number;
}> = ({items, y, dimIds = new Set(), onIds = new Set(), meId, opacity = 1}) => {
  return (
    <g opacity={opacity}>
      {items.map((item, i) => {
        const state = i === meId ? "me" : dimIds.has(i) ? "dim" : onIds.has(i) ? "on" : "idle";
        return (
          <Critter key={i} kind={item.kind} x={item.x} y={y} label={item.label} state={state} />
        );
      })}
    </g>
  );
};
