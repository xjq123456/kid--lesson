/**
 * 免费穿透的地址会变。这个脚本盯着本机 cpolar，
 * 把新地址写到码云（Gitee）上的 go.txt。平板只读这个国内地址。
 * 令牌放在 portal/tunnel.json，不进仓库。
 */
const crypto = require("crypto");
const http = require("http");
const https = require("https");
const fs = require("fs");
const os = require("os");
const path = require("path");

const CONFIG = path.join(__dirname, "tunnel.json");
const STATE = path.join(os.tmpdir(), "kid-lesson-tunnel-url");
const APIS = [
  process.env.CPOLAR_API,
  "http://127.0.0.1:4040/api/tunnels",
  "http://127.0.0.1:9200/api/tunnels",
].filter(Boolean);

function readConfig() {
  const cfg = JSON.parse(fs.readFileSync(CONFIG, "utf8"));
  if (!cfg.owner || !cfg.repo || !cfg.token || !cfg.aesKey) throw new Error("portal/tunnel.json 里要有 owner、repo、token、aesKey");
  cfg.branch = cfg.branch || "master";
  return cfg;
}

function request(method, url, body) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const data = body ? JSON.stringify(body) : null;
    const req = https.request({
      method,
      hostname: target.hostname,
      path: target.pathname + target.search,
      headers: data ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) } : {},
      timeout: 15000,
    }, (res) => {
      let text = "";
      res.on("data", (chunk) => { text += chunk; });
      res.on("end", () => resolve({ status: res.statusCode, text }));
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("timeout")); });
    if (data) req.write(data);
    req.end();
  });
}

function getLocal(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: 2000 }, (res) => {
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
  return urls.find((item) => String(item).startsWith("https://")) || urls[0] || "";
}

async function currentTunnel() {
  for (const api of APIS) {
    try {
      const url = String(pick(await getLocal(api)) || "").replace(/\/$/, "");
      if (url) return url;
    } catch (e) {}
  }
  return "";
}

function seal(url, passphrase) {
  const key = crypto.createHash("sha256").update(String(passphrase), "utf8").digest();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
  const enc = Buffer.concat([cipher.update(url, "utf8"), cipher.final()]);
  return Buffer.concat([iv, enc]).toString("base64");
}

async function publish(url) {
  const cfg = readConfig();
  const api = "https://gitee.com/api/v5/repos/" + cfg.owner + "/" + cfg.repo + "/contents/go.txt";
  const content = Buffer.from(seal(url, cfg.aesKey)).toString("base64");
  const found = await request("GET", api + "?access_token=" + encodeURIComponent(cfg.token) + "&ref=" + encodeURIComponent(cfg.branch));
  let existing = null;
  try { existing = JSON.parse(found.text); } catch (e) {}
  const sha = existing && existing.sha;
  let res;
  if (found.status === 200 && sha) {
    res = await request("PUT", api, {
      access_token: cfg.token,
      content,
      sha,
      message: "更新平板入口",
      branch: cfg.branch,
    });
  } else {
    res = await request("POST", api, {
      access_token: cfg.token,
      content,
      message: "写入平板入口",
      branch: cfg.branch,
    });
  }
  if (res.status >= 300) {
    let msg = "";
    try { msg = JSON.stringify(JSON.parse(res.text).message || JSON.parse(res.text).error || "").slice(0, 160); } catch (e) {}
    throw new Error("码云写入失败 " + res.status + " " + msg);
  }
}

async function tick() {
  const url = await currentTunnel();
  if (!url) return;
  const prev = fs.existsSync(STATE) ? fs.readFileSync(STATE, "utf8").trim() : "";
  if (url === prev) return;
  await publish(url);
  fs.writeFileSync(STATE, url + "\n");
  console.log("隧道地址已写到码云", url);
}

if (!fs.existsSync(CONFIG)) {
  console.log("还没有 portal/tunnel.json。请先运行 portal/install-public.sh");
  process.exit(0);
}
console.log("在等本机 cpolar。开好后会把地址写到码云。");
tick().catch((e) => console.error(e.message || e));
setInterval(() => { tick().catch((e) => console.error(e.message || e)); }, 20000);
