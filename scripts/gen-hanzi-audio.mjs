#!/usr/bin/env node
/**
 * 识字视频旁白生成 + 时长测量
 *
 * 用法：
 *   node scripts/gen-hanzi-audio.mjs                  # 生成所有缺失的音频
 *   node scripts/gen-hanzi-audio.mjs li               # 只处理 slug 含 li 的字
 *   node scripts/gen-hanzi-audio.mjs --force          # 全部重生成
 *   node scripts/gen-hanzi-audio.mjs --dry            # 只看清单
 *
 * ## 语速为什么是 -25%（比科普集的 -18% 更慢）
 *
 * 受众是刚开始认字的孩子，而且这一批台词有一个特殊性：
 * **里面大量出现笔画名称**（横折钩、竖弯钩、撇、捺）。
 *
 * 笔画名称在正常语速下容易糊成一团——「横折钩」三个音节连读时，
 * 孩子很难分辨是「横折钩」还是「横折勾」。降到 -25% 之后，
 * 每个字的字头字尾都能听清，才谈得上跟着写。
 *
 * 代价是总时长变长，但识字视频本来就是「可以反复看」的内容，
 * 宁可长一点讲清楚，不要短而含糊。
 *
 * ## 为什么和 gen-explain-audio.mjs 分开
 *
 * 两者逻辑相似但数据源不同（那边是 episodes/*.ts 的 Episode，
 * 这边是 scripts.ts 的 HanziScript），且写出的 manifest 分属两个目录。
 * 强行合并会让脚本里出现两套分支，反而更难改。
 * 共享的是「测量 → 写 manifest」这个约定，不是代码。
 */
import {execFileSync} from "node:child_process";
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import path from "node:path";
import os from "node:os";
import process from "node:process";
import {pathToFileURL} from "node:url";

const ROOT = process.cwd();
const OUT_BASE = path.join(ROOT, "public", "hanzi-audio");
const MANIFEST = path.join(ROOT, "src", "hanzi", "audio-manifest.json");

/** 讲笔画名称用 Xiaoxiao：吐字清晰，且不像童声那样把音拉扁 */
const VOICE = process.env.VOICE ?? "zh-CN-XiaoxiaoNeural";
const RATE = process.env.RATE ?? "-25%";

const args = process.argv.slice(2);
const force = args.includes("--force");
const dry = args.includes("--dry");
const filters = args.filter((a) => !a.startsWith("--"));

/**
 * 把 TS 教案打成临时 ESM 再 import。
 * 剧本是唯一内容源，脚本里绝不重复写一份——双写必然漂移。
 */
const loadScripts = async () => {
  const esbuild = path.join(ROOT, "node_modules", "esbuild", "bin", "esbuild");
  const entry = path.join(ROOT, "src", "hanzi", "scripts.ts");
  const tmp = path.join(os.tmpdir(), `hanzi-scripts-${process.pid}.mjs`);

  execFileSync(esbuild, [
    entry,
    "--bundle",
    "--platform=node",
    "--format=esm",
    "--log-level=error",
    `--outfile=${tmp}`,
  ]);

  const mod = await import(`${pathToFileURL(tmp).href}?v=${Date.now()}`);
  return mod.HANZI_SCRIPTS;
};

/** 复刻 src/hanzi/types.ts 的 scriptToEpisode，只取需要朗读的句子 */
const linesOf = (script, index) => {
  const n = script.strokes.length;
  const out = [];

  out.push({id: "intro", i: 0, text: `第 ${index + 1} 个字，${script.char}。`});
  out.push({id: "intro", i: 1, text: `它念 ${script.pinyin}。`});
  out.push({id: "intro", i: 2, text: `这个字，一共 ${n} 笔。`});

  script.strokeGroups.forEach((g, i) => {
    out.push({id: "strokes", i, text: g.say});
  });
  out.push({
    id: "strokes",
    i: script.strokeGroups.length,
    text: "我们把笔画连起来，慢慢看一遍。",
  });

  out.push({id: "meaning", i: 0, text: `${script.char}，是什么意思呢？`});
  out.push({id: "meaning", i: 1, text: script.meaning});
  out.push({id: "meaning", i: 2, text: script.meaningDetail});

  out.push({id: "origin", i: 0, text: "为什么这个字，要这样写呢？"});
  out.push({id: "origin", i: 1, text: script.origin});
  out.push({id: "origin", i: 2, text: script.originDetail});

  out.push({id: "words", i: 0, text: `${script.char}，可以组成这些词。`});
  script.words.forEach((w, i) => {
    out.push({
      id: "words",
      i: i + 1,
      text: `${i === 0 ? "第一个" : "第二个"}词，${w.word}，念 ${w.pinyin}。${w.meaning}`,
    });
  });

  return out;
};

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
        if (String(error.message ?? "").includes("ENOENT")) break;
        execFileSync("sleep", [String(0.8 * attempt)]);
      }
    }
  }
  throw new Error(`TTS 失败：${text}\n${lastError?.message ?? ""}`);
};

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

const scripts = await loadScripts();
const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};

const selected = scripts.filter(
  (s, i) =>
    filters.length === 0 ||
    filters.some((f) => s.slug.includes(f) || s.char === f || String(i + 1) === f),
);

if (selected.length === 0) {
  console.error("没有匹配的字。可用：", scripts.map((s) => `${s.char}(${s.slug})`).join(", "));
  process.exit(1);
}

console.log(`音色 ${VOICE} / 语速 ${RATE}（笔顺讲解需要更慢）\n`);

let generated = 0;
let reused = 0;

for (const script of selected) {
  const index = scripts.indexOf(script);
  mkdirSync(path.join(OUT_BASE, script.slug), {recursive: true});
  console.log(`📖 ${script.char}（${script.pinyin}，${script.strokes.length} 笔）`);

  for (const line of linesOf(script, index)) {
    const key = `${script.slug}/${line.id}/${line.i}`;
    const file = path.join(OUT_BASE, script.slug, `${line.id}-${line.i}.mp3`);

    if (!dry && !force && manifest[key] !== undefined && existsSync(file)) {
      reused++;
      continue;
    }
    if (dry) {
      console.log(`   · ${key}  ${line.text}`);
      continue;
    }

    synthesize(line.text, file);
    const seconds = probe(file);
    manifest[key] = seconds;
    generated++;
    console.log(`   ✓ ${line.id}-${line.i}  ${seconds.toFixed(2)}s  ${line.text}`);
  }
  console.log("");
}

if (!dry) {
  const sorted = {};
  for (const key of Object.keys(manifest).sort()) sorted[key] = manifest[key];
  writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");
  console.log(`新生成 ${generated} 条，复用 ${reused} 条 → ${path.relative(ROOT, MANIFEST)}`);
}

/**
 * 口播密度自检。
 *
 * 识字视频的合理区间比科普集更慢：2.8~3.8 字/秒。
 * 高于 3.8 说明这段讲太快（孩子跟不上写字），
 * 低于 2.8 说明停顿过多或句子过短（听起来像卡带）。
 */
const densities = [];
for (const script of selected) {
  let chars = 0;
  let seconds = 0;
  for (const line of linesOf(script, 0)) {
    const key = `${script.slug}/${line.id}/${line.i}`;
    chars += line.text.length;
    if (manifest[key]) seconds += manifest[key];
  }
  if (seconds > 0) densities.push([script.char, chars / seconds]);
}

if (densities.length > 0) {
  console.log("\n口播密度（纯朗读，不含停顿）：");
  for (const [ch, d] of densities) {
    const flag = d < 2.8 ? "偏慢" : d > 3.8 ? "偏快" : "合适";
    console.log(`  ${ch}  ${d.toFixed(2)} 字/秒  ${flag}`);
  }
}
