/**
 * -at 词族自然拼读（Phonics）教学视频 —— 数据与常量
 *
 * 新增词条：往 WORDS_DATA 里追加一条，并同步更新
 * Root.tsx 中 PhonicsAt 组合的 durationInFrames（词条数 × 每词帧数）。
 */

export type WordAudioSlots = {
  /** 首音（onset）单音音频文件，public/ 下的相对路径；"" 表示暂未接线（不渲染 <Audio>） */
  onset: string;
  /** 词根（rime，-at）音频文件 */
  rime: string;
  /** 完整单词音频文件 */
  word: string;
  /** 例句音频文件 */
  sentence: string;
};

export type WordEntry = {
  /** 首音字母，如 "c" */
  onset: string;
  /** 词根（rime），如 "at" */
  rime: string;
  /** 完整单词，如 "cat" */
  word: string;
  /** 卡通图案（emoji，渲染安全，无网络依赖） */
  emoji: string;
  /** 简单例句，目标单词需出现在句中以便高亮 */
  sentence: string;
  /** 音频接口：生成 mp3 后把文件名填进来（见 scripts/generate-phonics-audio.sh） */
  audio: WordAudioSlots;
};

/** 每个单词的时长（帧）。30fps × 5 秒 = 150 帧。 */
export const FRAMES_PER_WORD = 150;

/** 绘本卡片风配色 */
export const COLORS = {
  /** 辅音（onset）卡片：蓝 */
  onset: "#2563EB",
  /** 元音词根（rime）卡片：珊瑚红 */
  rime: "#F43F5E",
  /** 页面底色渐变 */
  bgTop: "#FFF7ED",
  bgBottom: "#DBEAFE",
  /** 正文深色（例句非目标词） */
  ink: "#1E293B",
  /** 卡片描边/阴影用 */
  cardShadow: "rgba(30, 41, 59, 0.16)",
} as const;

export const WORDS_DATA: WordEntry[] = [
  {
    onset: "c",
    rime: "at",
    word: "cat",
    emoji: "🐱",
    sentence: "A fat cat.",
    audio: {
      onset: "",
      rime: "",
      word: "",
      sentence: "",
    },
  },
  {
    onset: "h",
    rime: "at",
    word: "hat",
    emoji: "🎩",
    sentence: "A big hat.",
    audio: {
      onset: "",
      rime: "",
      word: "",
      sentence: "",
    },
  },
  {
    onset: "m",
    rime: "at",
    word: "mat",
    emoji: "🧘",
    sentence: "Sit on the mat.",
    audio: {
      onset: "",
      rime: "",
      word: "",
      sentence: "",
    },
  },
];

/**
 * 从例句中拆出目标单词的下标（供高亮着色）。
 * 按"去掉大小写与标点后逐 token 比较"匹配，未验证覆盖所有标点形态，
 * 仅覆盖本数据集的句号/空格分隔句式。
 */
export const findWordTokenIndex = (sentence: string, word: string): number => {
  const normalize = (token: string) =>
    token.toLowerCase().replace(/[^a-z]/g, "");
  const tokens = sentence.split(/\s+/);
  return tokens.findIndex((token) => normalize(token) === word.toLowerCase());
};
