/**
 * 凑十法的数量关系。
 *
 * 一年级的操作顺序是：看大数，分小数，凑成十，加剩数。
 * 画面上左边永远是第一个加数，右边永远是第二个加数；
 * 飞过去的是小数末尾的那几片，落点是大数十格阵里还空着的格子。
 * 两个数一样大时凑左边，这样和从左往右读算式的顺序一致。
 */
export type MakeTenPlan = {
  readonly numA: number;
  readonly numB: number;
  readonly sum: number;
  /** 被凑成 10 的那一侧。 */
  readonly anchor: "left" | "right";
  readonly big: number;
  readonly small: number;
  /** 大数离 10 还差几，也是小数要分出去的片数。和小于 10 时只用来讲解，不移动。 */
  readonly need: number;
  /** 真正飞过去的片数。和小于 10 时为 0，因为小数不够补满。 */
  readonly moveCount: number;
  /** 小数分走缺口之后留下的数。凑十不成立时等于小数本身。 */
  readonly remainder: number;
  /** 和至少为 10，才走拆分、飞行、变绿这一整条因果。 */
  readonly canMakeTen: boolean;
};

const clampDigit = (value: number): number => {
  if (!Number.isFinite(value)) {
    return 1;
  }

  return Math.min(9, Math.max(1, Math.round(value)));
};

export const deriveMakeTenPlan = (rawA: number, rawB: number): MakeTenPlan => {
  const numA = clampDigit(rawA);
  const numB = clampDigit(rawB);
  const sum = numA + numB;
  const anchor = numA >= numB ? "left" : "right";
  const big = anchor === "left" ? numA : numB;
  const small = anchor === "left" ? numB : numA;
  const need = 10 - big;
  const canMakeTen = small >= need;

  return {
    numA,
    numB,
    sum,
    anchor,
    big,
    small,
    need,
    moveCount: canMakeTen ? need : 0,
    remainder: canMakeTen ? small - need : small,
    canMakeTen,
  };
};
