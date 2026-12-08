#!/bin/bash
#
# 12 条识字视频的分块渲染 + 无损拼接
#
# 用法：
#   ./scripts/render-hanzi.sh               # 渲染全部 12 条
#   ./scripts/render-hanzi.sh jian          # 只渲染 slug 含 jian 的
#   ./scripts/render-hanzi.sh --force sen   # 忽略已有分块重渲
#
# 分块理由见 render-explain.sh：一集 3500 帧、约 5 分钟，
# 单条命令中途断开就白做。分块后重跑只补缺失的块。
#
set -euo pipefail

cd "$(dirname "$0")/.."

BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT_DIR="out/hanzi"
CHUNK_DIR=".cache/hanzi-chunks"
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

# 从 Remotion 读 Composition 列表，避免在脚本里手抄时长。
#
# 注意：这里先把完整输出落盘再筛选，不能直接用管道接 awk。
# 因为 awk 一旦匹配完就退出，会让 npx 的 stdout 收到 EPIPE 并让整个脚本失败
# （Remotion 的 compositions 命令在管道关闭时不会安静退出）。
npx remotion compositions --browser-executable="$BROWSER" > /tmp/hanzi-comps-raw.txt 2>/dev/null
awk '/^Hanzi-/ {print $1, $4}' /tmp/hanzi-comps-raw.txt > /tmp/hanzi-comps.txt

if [ ! -s /tmp/hanzi-comps.txt ]; then
  echo "✗ 读不到 Hanzi Composition。先确认 npx remotion compositions 能跑通。"
  exit 1
fi

TOTAL=0
while read -r id frames; do
  case "$id" in
    *"$FILTER"*) ;;
    *) continue ;;
  esac
  TOTAL=$((TOTAL + 1))

  no=$(echo "$id" | sed -E 's/^Hanzi-([0-9]+)-.*/\1/')
  slug=$(echo "$id" | sed -E 's/^Hanzi-[0-9]+-//')
  out_file=$(printf "%s/%s-%s.mp4" "$OUT_DIR" "$no" "$slug")

  echo ""
  echo "━━━ $id  ($frames 帧 / $(echo "scale=1; $frames/30" | bc) 秒)"

  chunk_dir="$CHUNK_DIR/$id"
  mkdir -p "$chunk_dir"
  [ -n "$FORCE" ] && rm -f "$chunk_dir"/*.mp4

  list_file="$chunk_dir/_concat.txt"

  start=0
  idx=0
  while [ "$start" -lt "$frames" ]; do
    end=$((start + CHUNK_FRAMES - 1))
    if [ "$end" -ge "$frames" ]; then end=$((frames - 1)); fi

    part=$(printf "%s/%03d.mp4" "$chunk_dir" "$idx")
    if [ -f "$part" ]; then
      echo "  ✓ 块 $idx 已存在"
    else
      echo "  ▸ 块 $idx ($start-$end)"
      npx remotion render "$id" "$part" \
        --frames="$start-$end" \
        --browser-executable="$BROWSER" \
        --concurrency=8 \
        --log=info
    fi

    start=$((end + 1))
    idx=$((idx + 1))
  done

  # 拼接列表在「渲染完成后」从实际存在的分块文件重建，而不是边渲边追加。
  #
  # 为什么要这样：边渲边追加时，如果脚本中途失败（TTS 路径错、EPIPE、
  # 手动中断）后重跑，旧列表里的行会残留，与新行交错，
  # 结果同一个分块被拼两次 —— 成片时长直接翻倍，
  # 而且 ffmpeg 不会报任何错（它只是在老老实实拼接重复的文件）。
  #
  # 实测踩到这个坑：12 条里有 5 条时长从 110 秒变成 220 秒，
  # 画面上看起来是「同一个字重复讲两遍」。
  # 因此列表必须由「当前真实存在的分块」推导，而不是由「历史执行记录」推导。
  : > "$list_file"
  for part in "$chunk_dir"/[0-9][0-9][0-9].mp4; do
    [ -f "$part" ] || continue
    echo "file '$(cd "$(dirname "$part")" && pwd)/$(basename "$part")'" >> "$list_file"
  done

  ffmpeg -v error -y -f concat -safe 0 -i "$list_file" -c copy "$out_file"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out_file")
  echo "  ✓ $out_file  ${dur}s"
done < /tmp/hanzi-comps.txt

echo ""
echo "完成 $TOTAL 条。产物在 $OUT_DIR/"
