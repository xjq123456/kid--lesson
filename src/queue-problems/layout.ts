/**
 * 一排小动物的横向布局工具。
 *
 * 排队题经常要画一长排，这里把"画 N 只、居中、间距均匀"封死，
 * 五集都用同一个，避免每集自己算 x 算错对不齐。
 */

/** 返回 N 只居中排列的中心 x 坐标，画布宽 1920。 */
export function rowXs(count: number, spacing = 120, centerX = 960): number[] {
  const total = (count - 1) * spacing;
  const start = centerX - total / 2;
  return Array.from({length: count}, (_, i) => start + i * spacing);
}
