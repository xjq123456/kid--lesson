/**
 * 免费穿透的地址会变。这个脚本盯着本机 cpolar，
 * 把新地址写进仓库 main 上的 go.txt。平板只读这个固定文件。
 */
const http = require("http");
const https = require("https");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const REPO = path.resolve(__dirname, "..");
const STATE = path.join(os.tmpdir(), "kid-lesson-tunnel-url");
const WORK = path.join(os.tmpdir(), "kid-lesson-go");
const APIS = [
  process.env.CPOLAR_API,
  "http://127.0.0.1:4040/api/tunnels",
  "http://127.0.0.1:9200/api/tunnels",
].filter(Boolean);

function get(url) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith("https") ? https : http;
    const req = lib.get(url, { timeout: 2000 }, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => resolve(data));
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("timeout")); });
  });
}

function pick(body) {
  let json;
  try { json = JSON.parse(body); } catch (e) { return ""; }
  const list = json.tunnels || json.data || [];
  const urls = [];
  for (const item of list) {
    if (item.public_url) urls.push(item.public_url);
    if (item.publicUrl) urls.push(item.publicUrl);
  }
  return urls.find((item) => item.startsWith("https://")) || urls[0] || "";
}

async function currentTunnel() {
  for (const api of APIS) {
    try {
      const url = pick(await get(api)).replace(/\/$/, "");
      if (url) return url;
    } catch (e) {}
  }
  return "";
}

function git(args, cwd) {
  execFileSync("git", args, { cwd, stdio: "inherit" });
}

function publish(url) {
  git(["fetch", "origin", "main"], REPO);
  try { git(["worktree", "remove", "--force", WORK], REPO); } catch (e) {}
  fs.rmSync(WORK, { recursive: true, force: true });
  git(["worktree", "add", "--detach", WORK, "origin/main"], REPO);
  fs.writeFileSync(path.join(WORK, "go.txt"), url + "\n");
  git(["add", "go.txt"], WORK);
  const dirty = execFileSync("git", ["status", "--porcelain"], { cwd: WORK }).toString().trim();
  if (!dirty) {
    git(["worktree", "remove", "--force", WORK], REPO);
    return;
  }
  git(["-c", "user.name=xiongjunqiao", "-c", "user.email=xiongjunqiao@local", "commit", "-m", "Point the tablet at the current tunnel"], WORK);
  git(["push", "origin", "HEAD:main"], WORK);
  git(["worktree", "remove", "--force", WORK], REPO);
}

async function tick() {
  const url = await currentTunnel();
  if (!url) return;
  const prev = fs.existsSync(STATE) ? fs.readFileSync(STATE, "utf8").trim() : "";
  if (url === prev) return;
  publish(url);
  fs.writeFileSync(STATE, url + "\n");
  console.log("隧道地址已写到公网", url);
}

console.log("在等本机 cpolar。开好后会把地址写进 go.txt。");
tick().catch((e) => console.error(e.message || e));
setInterval(() => { tick().catch((e) => console.error(e.message || e)); }, 20000);
