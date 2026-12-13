#!/bin/zsh
# 在跑门户的这台 Mac 上执行。
# 安装 cpolar，把穿透地址写到码云（Gitee）的公开仓库，供平板读取。
# 令牌只留在本机 portal/tunnel.json，不会提交到仓库。
set -e
cd "$(dirname "$0")"

if ! command -v brew >/dev/null 2>&1; then
  echo "这台电脑还没有 Homebrew。先装好再运行本脚本。"
  exit 1
fi
if ! command -v cpolar >/dev/null 2>&1; then
  echo "正在安装 cpolar…"
  brew tap probezy/core && brew install cpolar
fi

echo "打开 https://dashboard.cpolar.com/ 左侧「验证」，复制 authtoken。"
printf "cpolar authtoken: "
read -r CPOLAR_TOKEN
if [ -z "$CPOLAR_TOKEN" ]; then
  echo "没有填 authtoken。"
  exit 1
fi
cpolar authtoken "$CPOLAR_TOKEN"

echo "码云用户名（打开 gitee.com 右上角自己的名字）："
printf "owner: "
read -r OWNER
echo "仓库名，没有的话脚本会新建一个公开仓库（建议 kid-lesson-go）："
printf "repo: "
read -r REPO
REPO=${REPO:-kid-lesson-go}
echo "码云私人令牌：设置 → 安全设置 → 私人令牌，勾选 projects。"
printf "token: "
read -rs GITEE_TOKEN
echo
echo "对称密钥。平板第一次安装时要填同一串。以后服务端一换，旧平板就解不开地址。"
printf "aes key: "
read -rs AES_KEY
echo
if [ -z "$OWNER" ] || [ -z "$GITEE_TOKEN" ] || [ -z "$AES_KEY" ]; then
  echo "用户名、令牌和密钥都要填。"
  exit 1
fi

umask 077
node -e 'const fs=require("fs"); fs.writeFileSync("tunnel.json", JSON.stringify({owner:process.argv[1],repo:process.argv[2],token:process.argv[3],branch:"master",aesKey:process.argv[4]}, null, 2)+"\n", {mode:0o600})' "$OWNER" "$REPO" "$GITEE_TOKEN" "$AES_KEY"
echo "已写入 portal/tunnel.json（仅本机）。"

CREATE=$(curl -sS -X POST "https://gitee.com/api/v5/user/repos" \
  -H "Content-Type: application/json" \
  -d "{\"access_token\":\"$GITEE_TOKEN\",\"name\":\"$REPO\",\"private\":false,\"auto_init\":true,\"description\":\"平板读取的学习门户入口\"}")
echo "$CREATE" | grep -q '"full_name"' && echo "码云仓库已就绪。" || echo "仓库可能已经存在，继续写入口文件。"

INIT=$(printf '%s' "# 穿透还没开" | openssl base64 | tr -d '\n')
curl -sS -X POST "https://gitee.com/api/v5/repos/$OWNER/$REPO/contents/go.txt" \
  -H "Content-Type: application/json" \
  -d "{\"access_token\":\"$GITEE_TOKEN\",\"content\":\"$INIT\",\"message\":\"初始化平板入口\",\"branch\":\"master\"}" >/dev/null || true

if ! lsof -nP -iTCP:8090 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "门户还没开。请另外开一个终端，在 portal 目录执行：node server.js"
fi

if ! pgrep -f "cpolar http 8090" >/dev/null 2>&1; then
  nohup cpolar http 8090 > /tmp/cpolar-8090.log 2>&1 &
  echo "已在后台启动：cpolar http 8090"
fi
if ! pgrep -f "publish-tunnel.js" >/dev/null 2>&1; then
  nohup node publish-tunnel.js > /tmp/publish-tunnel.log 2>&1 &
  echo "已在后台启动地址发布。"
fi

RAW="https://gitee.com/$OWNER/$REPO/raw/master/go.txt"
echo
echo "平板里只填这一个地址（确认进不去时再改）："
echo "$RAW"
echo "cpolar 给出新地址后，这个文件会自动更新，平板不用再改。"
