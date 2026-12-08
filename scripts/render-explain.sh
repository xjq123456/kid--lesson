#!/bin/bash
#
# 《万物怎么运转》分块渲染 + 无损拼接
#
# 用法：
#   ./scripts/render-explain.sh                # 渲染所有集
#   ./scripts/render-explain.sh clock          # 只渲染 id 含 clock 的集
#   ./scripts/render-explain.sh --force clock  # 忽略已渲染的分块
#
# ## 为什么分块
#
# 一集 6000 帧、渲染 10 分钟。单条命令跑十分钟有两个实际问题：
# 1. 中途任何一次终端/会话断开，整个渲染白做；
# 2. 出错时（比如第 4300 帧某个图组件崩了）要重跑全部。
#
# 分块后每块 600 帧（20 秒成片），渲染完即落盘。重跑脚本会跳过已存在的块，
# 于是「中断 → 改了代码 → 再跑」的循环成本从 10 分钟降到几十秒。
#
# ## 为什么用 concat 而不是重编码
#
# 所有分块由同一套 Remotion 参数产出（同分辨率/同码率/同帧率/同音频编码），
# 所以 -c copy 直接拼接是无损且最快的。重编码会损失画质，且慢得多。
#
# ## 坑：拼接时的音频
#
# Remotion 每个分块都是独立的 mp4，各自带完整音轨（含静音段）。
# 用 concat demuxer 拼接时会按块首尾相接，音频自然连续——
# 因为每块的时间轴严格等于其帧范围，不存在重叠。
#
set -euo pipefail

cd "$(dirname "$0")/.."

BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT_DIR="out/explain"
CHUNK_DIR=".cache/explain-chunks"
CHUNK_FRAMES=600
FORCE=""
FILTER=""

for arg in "$@"; do
  case "$arg" in
    --force) FORCE="1" ;;
    *) FILTER="$arg" ;;
  esac
done

mkdir -p "$OUT_DIR" "$CHUNK_DIR"

# 从 Remotion 读出每集的 id / 帧数 / 标题，而不是在脚本里手抄一份
# （手抄的常量和实际 Composition 必然漂移，尤其改文案后时长会变）
npx remotion compositions --browser-executable="$BROWSER" 2>/dev/null \
  | awk '/^Explain-/ {print $1, $4}' > /tmp/explain-comps.txt

if [ ! -s /tmp/explain-comps.txt ]; then
  echo "✗ 读不到 Composition 列表。先确认 npx remotion compositions 能跑通。"
  exit 1
fi

while read -r id frames; do
  case "$id" in
    *"$FILTER"*) ;;
    *) continue ;;
  esac

  no=$(echo "$id" | sed -E 's/^Explain-([0-9]+)-.*/\1/')
  slug=$(echo "$id" | sed -E 's/^Explain-[0-9]+-//')
  out_file=$(printf "%s/%02d-%s.mp4" "$OUT_DIR" "$no" "$slug")

  echo ""
  echo "━━━ $id  ($frames 帧 / $(echo "scale=1; $frames/30" | bc) 秒) → $out_file"

  chunk_dir="$CHUNK_DIR/$id"
  mkdir -p "$chunk_dir"

  [ -n "$FORCE" ] && rm -f "$chunk_dir"/*.mp4

  list_file="$chunk_dir/_concat.txt"
  : > "$list_file"

  start=0
  idx=0
  while [ "$start" -lt "$frames" ]; do
    end=$((start + CHUNK_FRAMES - 1))
    if [ "$end" -ge "$frames" ]; then end=$((frames - 1)); fi

    part=$(printf "%s/%03d.mp4" "$chunk_dir" "$idx")
    if [ -f "$part" ]; then
      echo "  ✓ 块 $idx ($start-$end) 已存在，跳过"
    else
      echo "  ▸ 块 $idx ($start-$end) 渲染中…"
      npx remotion render "$id" "$part" \
        --frames="$start-$end" \
        --browser-executable="$BROWSER" \
        --concurrency=8 \
        --log=error
    fi

    # concat 列表要求绝对路径，且单引号需转义
    echo "file '$(cd "$(dirname "$part")" && pwd)/$(basename "$part")'" >> "$list_file"

    start=$((end + 1))
    idx=$((idx + 1))
  done

  echo "  ▸ 拼接 $idx 个分块…"
  ffmpeg -v error -y -f concat -safe 0 -i "$list_file" -c copy "$out_file"

  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out_file")
  size=$(du -h "$out_file" | cut -f1)
  echo "  ✓ 完成：$out_file  ${dur}s  $size"
done < /tmp/explain-comps.txt

echo ""
echo "全部完成。产物在 $OUT_DIR/"
