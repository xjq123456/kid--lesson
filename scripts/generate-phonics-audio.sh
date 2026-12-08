#!/usr/bin/env bash
# 幼儿英文自然拼读（-at 词族）语音生成脚本
#
# 依赖：edge-tts（Python CLI）
#   pip install edge-tts
#
# 默认使用地道美式童声 en-US-AnaNeural；如需老师女声可运行：
#   VOICE=en-US-JennyNeural ./scripts/generate-phonics-audio.sh
#
# 输出：public/phonics-at/*.mp3（渲染前自动阻塞加载，无需手动拷贝）
# 接线：生成后把 src/phonics-at/data.ts 中对应词条 audio 字段填上，
#       例如 cat 词条：
#         audio: {
#           onset:    "phonics-at/cat-onset.mp3",
#           rime:     "phonics-at/cat-rime.mp3",
#           word:     "phonics-at/cat-word.mp3",
#           sentence: "phonics-at/cat-sentence.mp3",
#         }

set -euo pipefail

VOICE="${VOICE:-en-US-AnaNeural}"
RATE="-15%" # 稍慢语速，适合幼儿跟读
OUT_DIR="public/phonics-at"

mkdir -p "$OUT_DIR"

# 解析 edge-tts 启动命令：优先全局 CLI，没有则降级为 uvx 隔离运行
if command -v edge-tts >/dev/null 2>&1; then
  EDGE_TTS=(edge-tts)
elif command -v uvx >/dev/null 2>&1; then
  echo "ℹ  未找到全局 edge-tts，改用 uvx 隔离运行（首次会自动下载依赖）"
  EDGE_TTS=(uvx edge-tts)
else
  echo "未找到 edge-tts。请先执行：pip install edge-tts（或安装 uv 后用 uvx 自动拉起）"
  exit 1
fi

gen() {
  local name="$1"
  local text="$2"
  echo "生成 $name  <-  \"$text\""
  "${EDGE_TTS[@]}" --voice "$VOICE" --rate="$RATE" --text "$text" --write-media "$OUT_DIR/$name"
}

# ---- 词条表：与 src/phonics-at/data.ts 的 WORDS_DATA 保持一致 ----
# onset 音用近音拟声（kuh/huh/muh）近似 /k/ /h/ /m/，让 TTS 读出单音节拼读音

gen "cat-onset.mp3" "kuh"
gen "cat-rime.mp3" "at"
gen "cat-word.mp3" "cat"
gen "cat-sentence.mp3" "A fat cat."

gen "hat-onset.mp3" "huh"
gen "hat-rime.mp3" "at"
gen "hat-word.mp3" "hat"
gen "hat-sentence.mp3" "A big hat."

gen "mat-onset.mp3" "muh"
gen "mat-rime.mp3" "at"
gen "mat-word.mp3" "mat"
gen "mat-sentence.mp3" "Sit on the mat."

echo ""
echo "全部完成，输出目录：$OUT_DIR/"
echo "下一步：把上述文件名填入 src/phonics-at/data.ts 对应词条的 audio 字段。"
