#!/usr/bin/env node
/**
 * 五段式微课 Edge-TTS 批量配音生成脚本（逐句版）
 *
 * 依赖：edge-tts（Python CLI）。没有全局 CLI 时自动降级用 uvx 隔离运行。
 * 用法（在项目根目录）：
 *   node scripts/generate-lesson-audio.mjs                     # 生成全部教案
 *   node scripts/generate-lesson-audio.mjs make-ten --patch    # 指定教案 + 自动写回 audioFile
 *   VOICE=zh-CN-YunxiNeural RATE="-10%" node scripts/generate-lesson-audio.mjs
 *
 * 数据源：src/micro-lesson/lessons/*.json 的 segments[].lines[]
 *   每句一个文件：public/lesson-audio/<lessonId>/<segmentId>-<lineId>.mp3
 *   句级 rate 字段可单独降速（如口诀句 "-25%"），缺省用全局 RATE。
 * 输出后 --patch 会把 audioFile 自动写回 JSON。
 */

import {execFileSync} from "node:child_process";
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const LESSONS_DIR = path.join(ROOT, "src", "micro-lesson", "lessons");
const OUT_BASE = path.join(ROOT, "public", "lesson-audio");

const VOICE = process.env.VOICE ?? "zh-CN-XiaoxiaoNeural";
const RATE = process.env.RATE ?? "-10%";
const PATCH = process.argv.includes("--patch");

/** 解析 edge-tts 启动命令：优先全局 CLI，没有则降级为 uvx 隔离运行 */
const resolveEdgeTtsCommand = () => {
  try {
    execFileSync("which", ["edge-tts"], {stdio: "ignore"});
    return ["edge-tts"];
  } catch {
    try {
      execFileSync("which", ["uvx"], {stdio: "ignore"});
      console.log("ℹ  未找到全局 edge-tts，改用 uvx 隔离运行（首次会自动下载依赖）");
      return ["uvx", "edge-tts"];
    } catch {
      console.error("未找到 edge-tts。请先执行：pip install edge-tts（或安装 uv 后用 uvx 自动拉起）");
      process.exit(1);
    }
  }
};

const edgeTtsCommand = resolveEdgeTtsCommand();

const args = process.argv.slice(2).filter((arg) => arg !== "--patch");
const lessonFiles = readdirSync(LESSONS_DIR).filter(
  (file) =>
    file.endsWith(".json") &&
    (args.length === 0 || args.includes(path.basename(file, ".json"))),
);

if (lessonFiles.length === 0) {
  console.error(`未找到教案 JSON（目录：${LESSONS_DIR}）`);
  process.exit(1);
}

const patchQueue = [];

for (const file of lessonFiles) {
  const lessonPath = path.join(LESSONS_DIR, file);
  const lesson = JSON.parse(readFileSync(lessonPath, "utf8"));
  const outDir = path.join(OUT_BASE, lesson.id);
  mkdirSync(outDir, {recursive: true});

  const lineCount = lesson.segments.reduce(
    (total, segment) => total + (segment.lines?.length ?? 0),
    0,
  );
  console.log(`\n📖 教案：${lesson.title}（${lesson.grade} · ${lesson.subject}），${lesson.segments.length} 个环节 / ${lineCount} 句旁白`);

  for (const segment of lesson.segments) {
    for (const line of segment.lines ?? []) {
      const outFile = path.join(outDir, `${segment.id}-${line.id}.mp3`);
      const rate = line.rate ?? RATE;
      console.log(`  🎙  ${segment.id}/${line.id} @${line.atSec}s rate=${rate}  "${line.text}"`);
      execFileSync(edgeTtsCommand[0], [
        ...edgeTtsCommand.slice(1),
        `--voice=${VOICE}`,
        `--rate=${rate}`,
        `--text=${line.text}`,
        `--write-media=${outFile}`,
      ], {stdio: "inherit"});
      patchQueue.push({
        lessonPath,
        segmentId: segment.id,
        lineId: line.id,
        relative: `lesson-audio/${lesson.id}/${segment.id}-${line.id}.mp3`,
      });
    }
  }
}

if (PATCH) {
  for (const {lessonPath, segmentId, lineId, relative} of patchQueue) {
    const lesson = JSON.parse(readFileSync(lessonPath, "utf8"));
    const segment = lesson.segments.find((seg) => seg.id === segmentId);
    const line = segment?.lines?.find((item) => item.id === lineId);
    if (line) {
      line.audioFile = relative;
    }
    writeFileSync(lessonPath, `${JSON.stringify(lesson, null, 2)}\n`, "utf8");
  }
  console.log(`\n✅ 已把 ${patchQueue.length} 条 audioFile 写回教案 JSON。`);
} else {
  console.log("\n✅ 音频生成完毕。把下面字段填入教案 JSON（或直接加 --patch 自动写回）：");
  for (const {lessonPath, segmentId, lineId, relative} of patchQueue) {
    console.log(`  ${path.basename(lessonPath)} → ${segmentId}/${lineId}.audioFile: "${relative}"`);
  }
}
