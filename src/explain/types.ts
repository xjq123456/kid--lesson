/**
 * 《万物怎么运转》认知科普系列 —— 数据结构与时间轴引擎
 *
 * ## 这一层要解决的核心问题
 *
 * 讲解类视频最容易崩的地方不是画面，是**音画不同步**。
 * 上一季《一年级超级队长》的做法是「先按字数估算每句要多少帧 → 画面排好 → 再生成音频」，
 * 结果是慢语速讲解必然翻车：TTS 的 -15% 语速下，一句 20 个字可能读 5.8 秒，
 * 而公式估出 6.8 秒，画面就空转 1 秒；反过来估算偏短就会「下一句已经开口，
 * 上一句字幕还没消失」。每改一次文案都要重新对数，20 句就够崩溃。
 *
 * 这一季把因果关系倒过来：**音频是唯一真相，画面跟着音频走**。
 *
 * ```
 * 文案（TS） --TTS--> 音频文件 --ffprobe--> audio-manifest.json（真实秒数）
 *                                              |
 *                                              v
 *                                   buildTimeline() 算出每一句的起止帧
 *                                              |
 *                                              v
 *                              画面里所有元素都用 T(n) 定位到「第 n 句开始」
 * ```
 *
 * 于是「画面上的箭头在旁白说到『下沉』时出现」这种对齐，
 * 变成结构性保证，而不是靠人肉数帧。
 *
 * ## 为什么画面不按「场景」切，而按「章节 + 一张持续存在的图」组织
 *
 * 讲解类视频里，示意图反复重画是最伤理解的做法：
 * 观众刚看明白雨滴在哪，画面一切，位置全变了，理解链条断掉。
 * 所以每一集从头到尾只有**一张图**，章节只改变「镜头看哪里」和「图上强调什么」。
 * 这也让代码量下降一个量级——7 集只需要 7 个图组件，不需要 7×6 个场景组件。
 */

/**
 * 一句旁白。
 *
 * 停顿（pauseBefore / pauseAfter）是这一季的关键表达手段：
 * 讲解「时钟的秒针走一圈，分针才走一格」之后必须停 1.6 秒，
 * 让观众自己在图上把秒针和分针看一遍。TTS 自己生成的停顿不可控（0.15~0.7 秒随机），
 * 所以停顿一律由这里显式声明，音频只负责「把话说慢、说清」。
 */
export type Line = {
  /** 字幕文本。要控制在 24 字以内，超过会换行压住示意图 */
  readonly text: string;
  /**
   * 朗读文本，省略时等于 text。
   * 用途：把画面上的符号改成人话。画面上写「0℃」，念出来要是「零摄氏度」；
   * 画面上写「1 小时 = 60 分钟」，念出来要是「一小时，等于六十分钟」，
   * 否则 TTS 会把「=」念成「等于号」或者直接吞掉。
   */
  readonly speak?: string;
  /** 开口前的静默（秒）。用于「刚讲完上一件事，先让观众看一眼图」 */
  readonly pauseBefore?: number;
  /** 说完后的静默（秒）。默认 0.5；讲完关键结论时给到 1.6~2.2 */
  readonly pauseAfter?: number;
};

/** 一个章节 = 一个讲解步骤。章节切换时镜头会重新构图 */
export type Chapter = {
  /** 章节 id，参与音频文件名与 manifest key，改动会让该章音频重新生成 */
  readonly id: string;
  /** 章节小标题，显示在页眉下方，让观众知道「现在讲到第几步」 */
  readonly title: string;
  readonly lines: readonly Line[];
};

/** 每集配色。三个槽位语义固定（与 theme.ts 的 Palette 同构，这里重导出避免组件到处 import 两个文件） */
export type Palette = {
  readonly accent: string;
  readonly accent2: string;
  readonly glow: string;
};

export type Episode = {
  /** 集 id，同时是音频目录名与 manifest 前缀 */
  readonly id: string;
  /** 集号，显示在页眉 */
  readonly no: number;
  readonly title: string;
  /** 副标题 / 一句话钩子，显示在片头 */
  readonly subtitle: string;
  /** 本集主角色（见 theme.ts 的 Palette 注释） */
  readonly palette: Palette;
  /** 画面里的示意图章节数必须与 chapters 数量一致，图组件按章号取构图 */
  readonly chapters: readonly Chapter[];
};

/* ------------------------------------------------------------------ */
/* 时间轴                                                              */
/* ------------------------------------------------------------------ */

/** 默认句末停顿：0.55 秒。慢节奏讲解的底噪，低于这个值听起来像赶进度。 */
const DEFAULT_PAUSE_AFTER = 0.55;

/** 默认章末停留：1.1 秒。一章讲完，画面再静止一会儿才切下一章 */
const DEFAULT_CHAPTER_TAIL = 1.1;

/**
 * 音频时长的兜底估算（秒）。只在「音频还没生成」时使用。
 *
 * 系数来源：Edge TTS 在 -15% 语速下中文实测约 3.9 字/秒（0.235 秒/字），
 * 再加 0.45 秒覆盖开口的起振和句末收尾。
 * 这个值故意略微偏大：估算偏大只会让画面多停一会儿（像留白），
 * 估算偏小会让画面抢拍（像卡顿），两种错误代价不对称。
 */
const estimateSeconds = (text: string): number => text.length * 0.235 + 0.45;

/** 音频清单：`<集id>/<章id>/<句序>` → 真实时长（秒）。由 gen-explain-audio.mjs 生成 */
export type AudioManifest = Readonly<Record<string, number>>;

export type LaidLine = {
  /** 全片连续句号（从 0 开始）。图组件用 T(n) 指到这一句 */
  readonly index: number;
  readonly chapter: number;
  readonly chapterLineIndex: number;
  readonly text: string;
  readonly speak: string;
  /** 相对整集的绝对起始帧 */
  readonly at: number;
  /** 朗读帧数（不含句末停顿） */
  readonly frames: number;
  /** 音频文件（public/ 下相对路径） */
  readonly audio: string;
  /** 这句是否有真实音频。没有时渲染静音，只用字幕撑时间 */
  readonly hasAudio: boolean;
};

export type LaidChapter = {
  readonly id: string;
  readonly title: string;
  readonly at: number;
  readonly frames: number;
  /** 本章第一句在 LaidLine 里的下标，方便图组件取「本章第几句」 */
  readonly lineStart: number;
};

export type Timeline = {
  readonly lines: readonly LaidLine[];
  readonly chapters: readonly LaidChapter[];
  readonly totalFrames: number;
};

/**
 * 把「章节 + 句子」翻译成绝对帧。
 *
 * 这是全系列唯一的时间真相来源：渲染端、TTS 脚本、校验脚本都调这一个函数。
 * 三处共用同一份实现，就不存在「音频文件按 A 公式编号、画面按 B 公式定位」
 * 这类最难查的错位 bug。
 *
 * @param fps 帧率，缺省 30
 * @param manifest 已测得的音频时长表；缺项时退回估算
 * @param audioBase
 *   音频在 public/ 下的目录名。缺省 `explain-audio`（科普系列）。
 *   识字系列传 `hanzi-audio` —— 两个系列的音频分目录存放，
 *   但共用这套时间轴引擎，所以目录必须由调用方指定，
 *   不能在这里写死（写死的后果是识字视频渲染时
 *   去 explain-audio/li/intro-0.mp3 找文件，一路 404）。
 */
export const buildTimeline = (
  episode: Episode,
  manifest: AudioManifest,
  fps = 30,
  audioBase = "explain-audio",
): Timeline => {
  const lines: LaidLine[] = [];
  const chapters: LaidChapter[] = [];

  /** 时间游标（秒）：下一句最早能开口的时刻 */
  let cursor = 0;

  episode.chapters.forEach((chapter, chapterIndex) => {
    const chapterStartSec = cursor;
    const chapterLineStart = lines.length;

    chapter.lines.forEach((line, chapterLineIndex) => {
      const key = `${episode.id}/${chapter.id}/${chapterLineIndex}`;
      const measured = manifest[key];
      const hasAudio = measured !== undefined;
      const seconds =
        measured !== undefined ? measured : estimateSeconds(line.speak ?? line.text);

      const startSec = cursor + (line.pauseBefore ?? 0);
      lines.push({
        index: lines.length,
        chapter: chapterIndex,
        chapterLineIndex,
        text: line.text,
        speak: line.speak ?? line.text,
        at: Math.round(startSec * fps),
        frames: Math.max(1, Math.round(seconds * fps)),
        audio: `${audioBase}/${episode.id}/${chapter.id}-${chapterLineIndex}.mp3`,
        hasAudio,
      });

      // 游标推进到「这句读完 + 句末静默」之后，下一句才不会盖住这一句的尾巴
      cursor = startSec + seconds + (line.pauseAfter ?? DEFAULT_PAUSE_AFTER);
    });

    // 章末再加一段静止时间，画面停住让观众消化
    cursor += DEFAULT_CHAPTER_TAIL;

    chapters.push({
      id: chapter.id,
      title: chapter.title,
      at: Math.round(chapterStartSec * fps),
      frames: Math.round((cursor - chapterStartSec) * fps),
      lineStart: chapterLineStart,
    });
  });

  return {
    lines,
    chapters,
    totalFrames: Math.round(cursor * fps),
  };
};

/** 本集缺了几条音频。校验脚本据此提示「先跑 TTS 再渲染」 */
export const missingAudioCount = (timeline: Timeline): number =>
  timeline.lines.filter((line) => !line.hasAudio).length;

/** 本集总字数，用来估算口播密度（字/秒），判断语速是否真的慢下来了 */
export const narrationChars = (episode: Episode): number =>
  episode.chapters.reduce(
    (sum, chapter) =>
      sum + chapter.lines.reduce((s, line) => s + (line.speak ?? line.text).length, 0),
    0,
  );
