#!/usr/bin/env node
/**
 * 抓取 12 个字的笔画数据（轮廓 + 骨架中线）。
 *
 * 数据来源：hanzi-writer-data@2.0.1（Make Me a Hanzi 派生的开源笔顺库）。
 * 每字给出：
 *   strokes[i].d      —— 第 i 笔的字形轮廓路径（1024 网格，origin 在左下、y 向上）
 *   strokes[i].median —— 第 i 笔的骨架中线点列（用于笔尖定位与书写进度）
 *
 * 为什么必须抓真实数据而不是自己画：
 * 笔画形状（尤其是折、钩、撇的起收笔）决定了「这个字对不对」。
 * 手画的路径在 1080p 下放大后一眼就能看出歪，而且每个字都要调 78 次。
 * 开源笔顺库是唯一可行来源。
 *
 * 用法：node scripts/build-hanzi-strokes.mjs
 * 输出：src/hanzi/strokes.json
 */
import {execFileSync} from "node:child_process";
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import path from "node:path";

const CHARS = [..."力尖尘众双森林不条心金教"];
const CACHE = path.resolve("scripts/.cache/hanzi-writer");
const OUT = path.resolve("src/hanzi/strokes.json");
const CDN = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/";

mkdirSync(CACHE, {recursive: true});
mkdirSync(path.dirname(OUT), {recursive: true});

const fetchChar = (ch) => {
  const file = path.join(CACHE, `${ch}.json`);
  if (!existsSync(file)) {
    // 沙箱里 node fetch 常被拦，用 curl 更稳
    execFileSync("curl", ["-sL", "-m", "60", `${CDN}${encodeURIComponent(ch)}.json`, "-o", file], {
      stdio: "inherit",
    });
  }
  const raw = readFileSync(file, "utf8");
  if (!raw.trim().startsWith("{")) throw new Error(`${ch} 下载失败`);
  return JSON.parse(raw);
};

const out = {};
for (const ch of CHARS) {
  const data = fetchChar(ch);
  out[ch] = {
    strokes: data.strokes.map((d, i) => ({
      d,
      median: data.medians?.[i] ?? [],
    })),
    count: data.strokes.length,
  };
  console.log(`${ch}  ${data.strokes.length} 笔`);
}

writeFileSync(OUT, `${JSON.stringify(out)}\n`, "utf8");
console.log(`\n已写出 ${OUT}`);
