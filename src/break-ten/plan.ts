/**
 * 破十法的数量关系。
 *
 * 一年级退位减法的操作顺序是：看个位，不够减就破开一个十，
 * 用这个十去减减数，再把个位加回来。
 * 被减数收在 11～18，这样画面上始终是「一捆十」加「几个散的」。
 */
export type BreakTenPlan = {
  readonly minuend: number;
  readonly subtrahend: number;
  readonly answer: number;
  /** 个位上散着的个数。 */
  readonly ones: number;
  /** 个位比减数小，必须破十。够减时直接从个位拿走。 */
  readonly needBreak: boolean;
  /** 从「十」里拿走的个数。破十时等于减数。 */
  readonly takenFromTen: number;
  /** 破开之后，十里面还剩几个。 */
  readonly leftInTen: number;
};

const clamp = (value: number, min: number, max: number, fallback: number) => {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
};

export const deriveBreakTenPlan = (
  rawMinuend: number,
  rawSubtrahend: number,
): BreakTenPlan => {
  const minuend = clamp(rawMinuend, 11, 18, 13);
  const subtrahend = clamp(rawSubtrahend, 1, Math.min(9, minuend - 1), 5);
  const ones = minuend - 10;
  const needBreak = ones < subtrahend;
  const takenFromTen = needBreak ? subtrahend : 0;

  return {
    minuend,
    subtrahend,
    answer: minuend - subtrahend,
    ones,
    needBreak,
    takenFromTen,
    leftInTen: 10 - takenFromTen,
  };
};
