/**
 * 排队问题系列共用的视觉常量。
 *
 * 刻意和《凑十法》《万物怎么运转》用同一套字体栈和中性色，
 * 让一年级小朋友打开任意一集都不会觉得风格跳。
 * 五集主色各不相同，方便 Studio 里一眼分集。
 */

export const FONT =
  '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif';

export const CANVAS = {width: 1920, height: 1080, fps: 30};

// 中性色：和 make-ten 一致，纸面底 + 深蓝主字
export const C = {
  paper: "#F8FAFC",
  ink: "#1E3A8A",
  inkSoft: "#475569",
  edge: "#E2E8F0",
  white: "#FFFFFF",
};

// 五集主色。每集一个，从冷到暖排，字幕高亮和公式主色都取自这里
export const ACCENTS = {
  between: "#2563EB", // 求之间：蓝
  read: "#10B981", // 读书：绿
  delay: "#F59E0B", // 推迟：橙
  front: "#EC4899", // 排队前后：粉
  count: "#8B5CF6", // 排队左右数：紫
} as const;

export type EpisodeId = keyof typeof ACCENTS;

// 几何
export const ROW_Y = 560; // 一排小动物的中心 Y
export const CRITTER_R = 46; // 单只小动物半径
export const TITLE_Y = 96; // 标题区
export const FORMULA_Y = 880; // 公式条
