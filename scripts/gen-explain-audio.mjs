#!/usr/bin/env node
/**
 * 《万物怎么运转》旁白生成 + 时长测量
 *
 * 用法：
 *   node scripts/gen-explain-audio.mjs                  # 生成所有缺失的音频
 *   node scripts/gen-explain-audio.mjs clock            # 只处理 id 含 clock 的集
 *   node scripts/gen-explain-audio.mjs --force          # 全部重生成（改过语速/音色后）
 *   node scripts/gen-explain-audio.mjs --dry            # 只打印清单，不出声
 *
 * ## 为什么这个脚本比「生成音频」多做一件事
 *
 * 讲解类视频的画面是靠旁白驱动的（见 src/explain/types.ts 顶部说明），
 * 所以**真实音频时长是渲染的输入**。这里生成完立刻用 ffprobe 量出秒数，
 * 写进 src/explain/audio-manifest.json；types.ts 在构建时 import 那份清单，
 * 于是画面帧数与音频长度天然一致，不需要任何手工对表。
 *
 * 上一季是「先估帧数 → 渲染 → 发现超窗 → 回来改文案」，一句一句来回调，
 * 一集 40 句根本调不完。这次把测量前置，一次性消掉这类返工。
 *
 * ## 语速为什么是 -18%
 *
 * 讲解要「细致、慢」。实测 -18% 下中文约 3.9 字/秒，
 * 比新闻播报（5.5 字/秒）明显慢，但还不到「一个字一个字崩」的程度。
 * 再配合 types.ts 里显式的句间停顿（默认 0.55 秒、结论句 1.6~2.2 秒），
 * 得到的是「说得清楚 + 停得住」的节奏，而不是单纯拖长音节。
 *
 * ## 依赖
 *
 * 优先 uvx（自动隔离 edge-tts 依赖），没有则用全局 edge-tts —— 与工程里
 * generate-lesson-audio.mjs 的策略一致，避免要求用户手动 pip install。
 */
import {execFileSync} from "node:child_process";
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import path from "node:path";
import os from "node:os";
import process from "node:process";
import {pathToFileURL} from "node:url";

const ROOT = process.cwd();
const OUT_BASE = path.join(ROOT, "public", "explain-audio");
const MANIFEST = path.join(ROOT, "src", "explain", "audio-manifest.json");

/** 讲解用中文女声。语速慢但吐字清楚，适合原理说明（不用童声，这不是儿童剧） */
const VOICE = process.env.VOICE ?? "zh-CN-XiaoxiaoNeural";
const RATE = process.env.RATE ?? "-18%";

const args = process.argv.slice(2);
const force = args.includes("--force");
const dry = args.includes("--dry");
const filters = args.filter((a) => !a.startsWith("--"));

/**
 * 用 esbuild 把 TS 剧本打成一个临时 CJS 文件再 require。
 *
 * 为什么不在 .mjs 里重复写一遍剧本：剧本是唯一内容源，双写必然漂移。
 * esbuild 已在 node_modules 里（Remotion 依赖），不需要额外安装。
 */
const loadEpisodes = async () => {
  const esbuild = path.join(ROOT, "node_modules", "esbuild", "bin", "esbuild");
  const entry = path.join(ROOT, "src", "explain", "episodes", "index.ts");
  const tmp = path.join(os.tmpdir(), `explain-episodes-${process.pid}.mjs`);

  execFileSync(esbuild, [
    entry,
    "--bundle",
    "--platform=node",
    "--format=esm",
    "--log-level=error",
    `--outfile=${tmp}`,
  ]);

  // 用动态 import 读 ESM 打包产物：.mjs 脚本里没有 require
  const mod = await import(`${pathToFileURL(tmp).href}?v=${Date.now()}`);
  return mod.EPISODES;
};

/** 调一次 TTS。Edge 的 websocket 偶发提前断开，重试 3 次 */
const synthesize = (text, dest) => {
  const runners = [];
  try {
    execFileSync("which", ["edge-tts"], {stdio: "ignore"});
    runners.push(["edge-tts"]);
  } catch {
    /* 没有全局 CLI，走 uvx */
  }
  runners.push(["uvx", "edge-tts"]);

  let lastError;
  for (const runner of runners) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        execFileSync(
          runner[0],
          [
            ...runner.slice(1),
            `--voice=${VOICE}`,
            `--rate=${RATE}`,
            `--text=${text}`,
            `--write-media=${dest}`,
          ],
          {stdio: "ignore"},
        );
        if (existsSync(dest)) return;
      } catch (error) {
        lastError = error;
        // uvx 没装时直接换下一个 runner，不要浪费时间重试
        if (String(error.message ?? "").includes("ENOENT")) break;
        execFileSync("sleep", [String(0.8 * attempt)]);
      }
    }
  }
  throw new Error(`TTS 失败：${text}\n${lastError?.message ?? ""}`);
};

/** ffprobe 量真实时长（秒，3 位小数） */
const probe = (file) => {
  const out = execFileSync("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    file,
  ]);
  return Math.round(Number.parseFloat(String(out).trim()) * 1000) / 1000;
};

const episodes = await loadEpisodes();
const manifest = existsSync(MANIFEST)
  ? JSON.parse(readFileSync(MANIFEST, "utf8"))
  : {};

const selected = episodes.filter(
  (ep) => filters.length === 0 || filters.some((f) => ep.id.includes(f)),
);

if (selected.length === 0) {
  console.error("没有匹配的集。可用的集 id：", episodes.map((e) => e.id).join(", "));
  process.exit(1);
}

console.log(`音色 ${VOICE} / 语速 ${RATE}\n`);

let generated = 0;
let skipped = 0;
const rows = [];

for (const episode of selected) {
  mkdirSync(path.join(OUT_BASE, episode.id), {recursive: true});
  console.log(`📖 ${episode.title}`);

  for (const chapter of episode.chapters) {
    for (let i = 0; i < chapter.lines.length; i++) {
      const line = chapter.lines[i];
      const speak = line.speak ?? line.text;
      const key = `${episode.id}/${chapter.id}/${i}`;
      const file = path.join(OUT_BASE, episode.id, `${chapter.id}-${i}.mp3`);

      if (!dry && (!force && manifest[key] !== undefined && existsSync(file))) {
        skipped++;
        rows.push([key, manifest[key], speak]);
        continue;
      }

      if (dry) {
        console.log(`   · ${key}  ${speak}`);
        continue;
      }

      synthesize(speak, file);
      const seconds = probe(file);
      manifest[key] = seconds;
      generated++;
      rows.push([key, seconds, speak]);
      console.log(`   ✓ ${chapter.id}-${i}.mp3  ${seconds.toFixed(2)}s  ${speak}`);
    }
  }
  console.log("");
}

if (!dry) {
  // 排序后再写：让 manifest 的 diff 可读，避免「时间戳顺序变了整份文件都在 diff」
  const sorted = {};
  for (const key of Object.keys(manifest).sort()) sorted[key] = manifest[key];
  writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");

  console.log(`新生成 ${generated} 条，复用 ${skipped} 条 → ${path.relative(ROOT, MANIFEST)}`);
}

/**
 * 口播密度自检：字/秒。
 *
 * 讲解类视频的经验区间是 3.2~4.4 字/秒。低于 3.2 说明停顿过多或语速过慢
 * （观众会觉得卡），高于 4.4 说明这段讲太快了、跟不上。
 * 这个数值只报不拦——节奏是创作选择，脚本不该当裁判。
 */
const totals = new Map();
for (const episode of selected) {
  let chars = 0;
  let seconds = 0;
  for (const chapter of episode.chapters) {
    chapter.lines.forEach((line, i) => {
      const key = `${episode.id}/${chapter.id}/${i}`;
      chars += (line.speak ?? line.text).length;
      if (manifest[key]) seconds += manifest[key];
    });
  }
  if (seconds > 0) totals.set(episode.id, chars / seconds);
}

if (totals.size > 0) {
  console.log("\n口播密度（纯朗读时长，不含停顿）：");
  for (const [id, density] of totals) {
    const flag = density < 3.2 ? "偏慢" : density > 4.4 ? "偏快" : "合适";
    console.log(`  ${id.padEnd(22)} ${density.toFixed(2)} 字/秒  ${flag}`);
  }
}
