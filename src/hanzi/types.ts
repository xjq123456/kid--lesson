import type {Chapter, Episode, Line} from "../explain/types";

/**
 * 识字视频 —— 数据层
 *
 * ## 为什么复用 explain 的时间轴引擎
 *
 * 上一轮做《万物怎么运转》时解决的核心问题是「音画不同步」：
 * 按字数估算帧数 → 慢语速下必然错位。
 * 那套解法（TTS 量真实时长 → 写进 manifest → 画面从音频反推帧数）
 * 与内容无关，识字视频同样需要，而且需求更强烈——
 * 因为「一笔一笔写」这个动画必须和「第一笔，横折钩」严格对上，
 * 差半秒观众就会看到笔画已经写完、旁白才念出笔画名。
 *
 * 所以这里不重写时间轴，直接把识字教案适配成 explain 的 Episode 结构，
 * 复用 buildTimeline。省下的代码量不是重点，
 * 重点是**两个系列共用同一套时间真相来源**，不会出现两套行为不一致。
 *
 * ## 章节结构（每个字都固定这五章）
 *
 * 1. intro    —— 认识：这是哪个字、念什么、几笔
 * 2. strokes  —— 笔顺：分组讲解 + 逐笔书写动画
 * 3. meaning  —— 字义
 * 4. origin   —— 字形为什么这样写（会意字的重点）
 * 5. words    —— 组词 + 组词拼音 + 组词意思
 *
 * 顺序是刻意的：先让孩子把「字形」记住（视觉），再解释「字义」（语义），
 * 然后回到「字形为什么长这样」（把形和义连起来），最后才扩到组词。
 * 如果先讲字义再写字，孩子在写字时脑子里没有意义支撑，字就只是几根线。
 */

/** 笔顺讲解的一个分组。会意字按部件分，其他字按笔画分 */
export type StrokeGroup = {
  /** 图上显示的短标签，如「先写上面的小」 */
  readonly label: string;
  /** 本组包含几笔 */
  readonly count: number;
  /** 旁白怎么念这一组。写成完整句子，不要依赖模板拼接 */
  readonly say: string;
};

export type WordEntry = {
  readonly word: string;
  readonly pinyin: string;
  /** 一句话解释这个词是什么意思，用孩子听得懂的话 */
  readonly meaning: string;
};

/** 一个字的完整教案 */
export type HanziScript = {
  readonly char: string;
  /** 文件名/音频目录用的 slug（拼音无声调） */
  readonly slug: string;
  readonly pinyin: string;
  /** 笔画名称，顺序即笔顺。长度必须等于真实笔画数 */
  readonly strokes: readonly string[];
  readonly strokeGroups: readonly StrokeGroup[];
  /** 字义主句，图上大字显示 */
  readonly meaning: string;
  /** 字义补充，图上小字 */
  readonly meaningDetail: string;
  /** 字形来源主句，图上大字显示 */
  readonly origin: string;
  /** 字形补充 */
  readonly originDetail: string;
  readonly words: readonly WordEntry[];
};

/** 全部五个章节的 id，顺序固定 */
export const SEGMENT_IDS = ["intro", "strokes", "meaning", "origin", "words"] as const;

/**
 * 识字视频的配色。
 *
 * 和《万物怎么运转》的深色工程图完全不同：识字是儿童内容，
 * 必须用浅底（CodeBuddy 项目里那套识字课件的配色已验证过）：
 * 白底 + 橙色田字格边框 + 深蓝墨色 + 绿色完成态。
 *
 * 这里把 ink（墨色）设为田字格里已写笔画的颜色，
 * accent（橙）用于当前正在写的笔画和强调，
 * done（绿）用于「这一笔写完了」的反馈。
 */
export const HANZI_PALETTE = {
  accent: "#F97316",
  accent2: "#2563EB",
  glow: "rgba(249, 115, 22, 0.10)",
} as const;

/** 画面用色。独立于 explain 的深色调色板 */
export const HC = {
  bg: "#F8FAFC",
  bgAlt: "#EFF6FF",
  card: "#FFFFFF",
  ink: "#1E3A8A",
  inkSoft: "#475569",
  inkFaint: "#94A3B8",
  grid: "#FCA5A5",
  gridEdge: "#F97316",
  orange: "#F97316",
  blue: "#2563EB",
  green: "#10B981",
  /** 描红底色：还没写到的部分 */
  trace: "#F1F5F9",
  border: "#E2E8F0",
} as const;

export const HANZI_FONT =
  '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif';

/**
 * 「不」在第四声前面读 bú（不是 bú shì），「一」的声调会随后面的字变。
 * 这些变调在组词拼音里必须写对，否则家长会照着念错。
 * 所以组词拼音一律在 words 里手写，不自动加声调。
 */

/** 把教案转成 explain 的 Episode，供 buildTimeline 使用 */
export const scriptToEpisode = (script: HanziScript, index: number): Episode => {
  const n = script.strokes.length;

  const chapters: Chapter[] = [
    {
      id: "intro",
      title: "认识这个字",
      lines: [
        {
          text: `第 ${index + 1} 个字，<<${script.char}>>。`,
          pauseAfter: 1.1,
        },
        {
          text: `它念 ${script.pinyin}。`,
          pauseAfter: 1.2,
        },
        {
          text: `这个字，一共 <<${n}>> 笔。`,
          pauseAfter: 1.4,
        },
      ],
    },
    {
      id: "strokes",
      title: "一笔一笔写",
      lines: buildStrokeLines(script),
    },
    {
      id: "meaning",
      title: "它是什么意思",
      lines: [
        {
          text: `${script.char}，是什么意思呢？`,
          pauseAfter: 1.3,
        },
        {
          text: script.meaning,
          pauseAfter: 1.5,
        },
        {
          text: script.meaningDetail,
          pauseAfter: 1.5,
        },
      ],
    },
    {
      id: "origin",
      title: "为什么这样写",
      lines: [
        {
          text: "为什么这个字，要这样写呢？",
          pauseAfter: 1.3,
        },
        {
          text: script.origin,
          pauseAfter: 1.5,
        },
        {
          text: script.originDetail,
          pauseAfter: 1.6,
        },
      ],
    },
    {
      id: "words",
      title: "可以组成什么词",
      lines: buildWordLines(script),
    },
  ];

  return {
    id: script.slug,
    no: index + 1,
    title: script.char,
    subtitle: `${script.pinyin} · ${n} 笔`,
    palette: HANZI_PALETTE,
    chapters,
  };
};

/** 笔顺章：每个分组一句，末尾加一句「连起来看一遍」 */
const buildStrokeLines = (script: HanziScript): Line[] => {
  const lines: Line[] = script.strokeGroups.map((group, i) => ({
    text: group.say,
    pauseAfter: i === script.strokeGroups.length - 1 ? 1.4 : 1.1,
  }));

  lines.push({
    // 「慢慢看」是给孩子留出看动画的时间，所以句末停顿给到 2 秒
    text: "我们把笔画连起来，慢慢看一遍。",
    pauseAfter: 2.0,
  });

  return lines;
};

/** 组词章：引导句 + 每个词一句（词、拼音、意思合成一句，避免太长） */
const buildWordLines = (script: HanziScript): Line[] => {
  const lines: Line[] = [
    {
      text: `${script.char}，可以组成这些词。`,
      pauseAfter: 1.1,
    },
  ];

  script.words.forEach((w, i) => {
    lines.push({
      text: `${i === 0 ? "第一个" : "第二个"}词，<<${w.word}>>，念 ${w.pinyin}。${w.meaning}`,
      pauseAfter: i === script.words.length - 1 ? 1.8 : 1.3,
    });
  });

  return lines;
};

/** 笔画数的单字读法，用于「一共十二笔」这种句子（TTS 读 "12" 会念成「十二」，没问题） */
export const strokeCountText = (n: number): string => `${n} 笔`;
