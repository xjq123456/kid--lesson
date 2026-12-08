/**
 * 五段式微课框架 —— 教案数据类型（JSON 驱动全片）
 *
 * 数据源：src/micro-lesson/lessons/*.json
 * 批量生成新微课：复制一份 JSON 改文案/数字 → 新建绑定组件 → Root.tsx 注册。
 */

export type CaptionCue = {
  readonly text: string;
  /** 字幕出现时刻，相对本环节开始（秒） */
  readonly fromSec: number;
  readonly toSec: number;
};

/**
 * 旁白单句：一句一个音频文件，按 atSec 定点播放，句间自然留白。
 * 相比整段连读，这样才能在倒计时、跟读口诀等节拍处真正"慢下来"。
 */
export type NarrationLine = {
  /** 句 id，配音文件名后缀：<segmentId>-<lineId>.mp3 */
  readonly id: string;
  readonly text: string;
  /** 朗读时刻，相对本环节开始（秒） */
  readonly atSec: number;
  /** 本句单独语速（如 "-25%"），缺省用脚本全局 RATE */
  readonly rate?: string;
  /** 配音文件（public/ 下相对路径）；"" 表示未生成，不渲染 <Audio> */
  readonly audioFile: string;
};

type SegmentCommon = {
  /** 环节 id，同时是配音文件名前缀 */
  readonly id: string;
  readonly durationSec: number;
  /** 旁白句列表：atSec + 各句时长必须落在 durationSec 内（组件会用 durationInFrames 封顶） */
  readonly lines: readonly NarrationLine[];
  /** 底部字幕，时间相对本环节开始 */
  readonly captions: readonly CaptionCue[];
};

export type IntroGoalSegment = SegmentCommon & {
  readonly kind: "introGoal";
  readonly title: string;
  readonly subtitle: string;
  /** 学习目标卡片，每张一张 */
  readonly goalCards: readonly string[];
};

export type LessonMethod = "makeTen" | "breakTen";

export type CoreConceptSegment = SegmentCommon & {
  readonly kind: "coreConcept";
  /**
   * makeTen：numA、numB 是两个一位加数。
   * breakTen：numA 是被减数（十几），numB 是减数。
   * 缺省按凑十法，旧教案不用改。
   */
  readonly method?: LessonMethod;
  /** 传给四幕动画（固定 12 秒，剩余时长停在结论画面） */
  readonly numA: number;
  readonly numB: number;
};

export type ExamplesLoopSegment = SegmentCommon & {
  readonly kind: "examplesLoop";
  readonly title: string;
  /** 与 coreConcept 相同：缺省凑十法。 */
  readonly method?: LessonMethod;
  /** 例题数组，均分本环节时长逐题演示（每题至少 12 秒才能放完四幕动画） */
  readonly examples: readonly {readonly a: number; readonly b: number}[];
};

export type ChallengeStep = {
  readonly text: string;
  /** good=正确步骤（绿），bad=找茬错误点（红），answer=答案步骤（橙，加大） */
  readonly tone?: "good" | "bad" | "answer";
};

/** 三关难度挑战的单关数据 */
export type Challenge = {
  readonly id: string;
  /** 星级难度 1~3 */
  readonly level: 1 | 2 | 3;
  /** 题型名称，如 "火眼金睛找茬" */
  readonly type: string;
  /** 题面文案（屏幕展示） */
  readonly question: string;
  /** 思维小锦囊（倒计时过半时弹出，不直接给答案） */
  readonly hint: string;
  /** 分步解析：解析阶段逐条弹出 */
  readonly steps: readonly ChallengeStep[];
  /** 最终答案（大字展示） */
  readonly answer: string;
  /** 过关艺术字文案 */
  readonly celebrationText: string;
  /** 过关短音效；"" 静默跳过；支持 http(s) 远程音效或 public/ 相对路径 */
  readonly sfxFile: string;
};

export type QuizTimerSegment = SegmentCommon & {
  readonly kind: "quizTimer";
  readonly title: string;
  readonly thinkSec: number;
  readonly thinkPrompt: string;
  /** 每关时长（秒）：题面朗读 + 3s 思考倒计时 + 解析 + 最后 1.8s（55 帧）庆祝 */
  readonly challengeSec: number;
  readonly challenges: readonly Challenge[];
};

export type LifeAndRewardSegment = SegmentCommon & {
  readonly kind: "lifeAndReward";
  readonly lifeScene: {
    readonly emoji: string;
    readonly title: string;
    readonly text: string;
  };
  readonly badgeText: string;
  readonly closingText: string;
};

export type LessonSegment =
  | IntroGoalSegment
  | CoreConceptSegment
  | ExamplesLoopSegment
  | QuizTimerSegment
  | LifeAndRewardSegment;

export type LessonTheme = {
  readonly bgTop: string;
  readonly bgBottom: string;
  readonly accent: string;
  readonly ink: string;
};

export type LessonData = {
  /** 教案 id，同时是配音输出目录名 */
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly grade: string;
  readonly theme: LessonTheme;
  readonly segments: readonly LessonSegment[];
};

/** 中文课件的字体栈（与 make-ten 保持一致） */
export const LESSON_FONT =
  '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif';

/** 五段总时长（帧）：按 JSON 里各环节 durationSec 求和换算 */
export const lessonDurationFrames = (lesson: LessonData, fps = 30): number => {
  return lesson.segments.reduce(
    (total, segment) => total + Math.round(segment.durationSec * fps),
    0,
  );
};
