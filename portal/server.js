/**
 * 学习门户（Node 版）。和 Go 版 main.go 等价，零依赖，立刻能跑。
 *
 * 复用 static/ 下写好的 portal.html / admin.html / play.html。
 * 资源存成 portal.db.json（嵌入式文件库）。视频放 files/，静态游戏放 games/。
 * 平板打开 http://局域网IP:8090/ 看到卡片，点开就玩/看。
 */
const crypto = require("crypto");
const { spawn } = require("child_process");
const http = require("http");
const os = require("os");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 8090;
const ROOT = __dirname;
const DB_FILE = path.join(ROOT, "portal.db.json");
const APK_DIR = path.join(ROOT, "apk");
const APK_FILE = path.join(APK_DIR, "portal.apk");
const APK_META = path.join(APK_DIR, "version.json");
const SHARE_DIR = path.resolve(process.env.PORTAL_SHARE || path.join(ROOT, "share"));
const DISK_AUTH = path.join(ROOT, "disk-auth.json");
const AI_FILE = path.join(ROOT, "ai.json");

function lanIP() {
  let best = "127.0.0.1";
  for (const list of Object.values(os.networkInterfaces())) {
    for (const net of list || []) {
      if ((net.family === "IPv4" || net.family === 4) && !net.internal) {
        const s = net.address;
        if (s.startsWith("192.168.") || s.startsWith("10.")) return s;
        best = best === "127.0.0.1" ? s : best;
      }
    }
  }
  return best;
}

function loadDB() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
  catch (e) { return { resources: [], next_id: 1 }; }
}
function saveDB(db) { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }

function loadApp() {
  try { return JSON.parse(fs.readFileSync(APK_META, "utf8")); }
  catch (e) { return { versionCode: 0, versionName: "", notes: "", url: "/apk/portal.apk" }; }
}
function saveApp(meta) {
  fs.mkdirSync(APK_DIR, { recursive: true });
  fs.writeFileSync(APK_META, JSON.stringify(meta, null, 2));
}

function send(res, code, body, type) {
  if (code === 404 && body === "Not Found") {
    const html = "<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>回到写字</title></head><body style=\"font-family:sans-serif;padding:28px;font-size:22px;background:#fff6ea;color:#3b2f2f\"><p>这一下没有打开新的一页。</p><p><a href=\"/games/write/?v=8\">回到写字</a></p><p><a href=\"/\">回到首页</a></p></body></html>";
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(html);
    return;
  }
  res.writeHead(code, {"Content-Type": type || "text/plain; charset=utf-8", "Cache-Control": "no-store"});
  res.end(body);
}
function sendJSON(res, code, obj) { send(res, code, JSON.stringify(obj), "application/json; charset=utf-8"); }
function sendFile(res, file) {
  try {
    const data = fs.readFileSync(file);
    const t = file.endsWith(".html") ? "text/html; charset=utf-8" : file.endsWith(".js") ? "application/javascript; charset=utf-8" : file.endsWith(".json") ? "application/json; charset=utf-8" : "application/octet-stream";
    send(res, 200, data, t);
  } catch (e) { send(res, 404, "Not Found"); }
}
function staticPath(url) {
  return path.join(ROOT, "static", url === "/" ? "portal.html" : url + ".html");
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://localhost");
  const p = u.pathname;
  res.on("finish", () => { if (res.statusCode === 404) console.log("404", req.method, req.url); });

  if (p === "/" ) return sendFile(res, path.join(ROOT, "static", "portal.html"));
  if (p === "/admin") return sendFile(res, path.join(ROOT, "static", "admin.html"));
  if (p === "/play") return sendFile(res, path.join(ROOT, "static", "play.html"));
  if (p === "/disk") return sendFile(res, path.join(ROOT, "static", "disk.html"));

  if (p === "/api/app") {
    if (req.method === "GET") {
      const meta = loadApp();
      meta.ready = fs.existsSync(APK_FILE);
      return sendJSON(res, 200, meta);
    }
    if (req.method === "POST") {
      const code = Number(u.searchParams.get("code"));
      const name = u.searchParams.get("name") || "";
      const notes = u.searchParams.get("notes") || "";
      if (!Number.isFinite(code) || code < 1) return sendJSON(res, 400, { error: "code required" });
      fs.mkdirSync(APK_DIR, { recursive: true });
      const out = fs.createWriteStream(APK_FILE);
      req.pipe(out);
      req.on("error", () => sendJSON(res, 500, { error: "upload failed" }));
      out.on("finish", () => {
        saveApp({ versionCode: code, versionName: name, notes, url: "/apk/portal.apk" });
        sendJSON(res, 200, loadApp());
      });
      return;
    }
    return sendJSON(res, 405, { error: "method not allowed" });
  }

  if (p === "/apk/portal.apk") {
    if (!fs.existsSync(APK_FILE)) return send(res, 404, "Not Found");
    res.writeHead(200, {
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Length": fs.statSync(APK_FILE).size,
      "Cache-Control": "no-store",
    });
    fs.createReadStream(APK_FILE).pipe(res);
    return;
  }

  if (p === "/api/ai" && req.method === "GET") {
    const ai = loadAI();
    return sendJSON(res, 200, { baseUrl: ai.baseUrl, chatModel: ai.chatModel, speechModel: ai.speechModel, hasKey: Boolean(ai.apiKey) });
  }
  if (p === "/api/ai" && req.method === "POST") {
    return readBody(req).then((buf) => {
      let body = {};
      try { body = JSON.parse(buf.toString() || "{}"); } catch (e) { return sendJSON(res, 400, { error: "bad json" }); }
      const prev = loadAI();
      const baseUrl = String(body.baseUrl || "").trim().replace(/\/+$/, "");
      const apiKey = String(body.apiKey || "").trim() || prev.apiKey;
      if (!baseUrl || !apiKey) return sendJSON(res, 400, { error: "需要接口地址和密钥" });
      saveAI({
        baseUrl,
        apiKey,
        chatModel: String(body.chatModel || prev.chatModel || "gpt-4o-mini").trim(),
        speechModel: String(body.speechModel || prev.speechModel || "whisper-1").trim(),
      });
      return sendJSON(res, 200, { ok: true });
    });
  }

  if (p === "/api/ask" && req.method === "POST") {
    readBody(req).then((buf) => {
      let question = "";
      let history = [];
      try {
        const body = JSON.parse(buf.toString() || "{}");
        question = body.question || "";
        history = Array.isArray(body.history) ? body.history : [];
      } catch (e) {}
      return askText(res, question, history);
    }).catch(() => { if (!res.headersSent) sendJSON(res, 400, { error: "bad request" }); });
    return;
  }
  if (p === "/api/ask-audio" && req.method === "POST") {
    readBody(req).then((buf) => askAudio(res, buf, req.headers["content-type"] || "")).catch(() => { if (!res.headersSent) sendJSON(res, 400, { error: "bad request" }); });
    return;
  }

  if (p === "/api/resources") {
    const db = loadDB();
    if (req.method === "GET") return sendJSON(res, 200, db.resources);
    if (req.method === "POST") {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        let rsc;
        try { rsc = JSON.parse(body); } catch (e) { return sendJSON(res, 400, {error: "bad json"}); }
        if (rsc.type !== "video") rsc.type = "game";
        if (!String(rsc.remark || "").trim() || !String(rsc.url || "").trim()) return sendJSON(res, 400, {error: "remark and url required"});
        rsc.id = db.next_id++;
        rsc.created_at = Date.now();
        db.resources.push(rsc);
        saveDB(db);
        return sendJSON(res, 200, rsc);
      });
      return;
    }
    if (req.method === "DELETE") {
      const id = Number(u.searchParams.get("id"));
      db.resources = db.resources.filter((r) => r.id !== id);
      saveDB(db);
      return sendJSON(res, 200, {ok: true});
    }
    return sendJSON(res, 405, {error: "method not allowed"});
  }

  if (p.startsWith("/files/")) {
    const rel = decodeURIComponent(p.slice("/files/".length));
    const full = path.join(ROOT, "files", rel);
    if (full.startsWith(path.join(ROOT, "files")) && fs.existsSync(full) && fs.statSync(full).isFile()) {
      const stream = fs.createReadStream(full);
      res.writeHead(200, {"Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "no-store"});
      stream.on("error", () => send(res, 404, "Not Found"));
      req.on("error", () => stream.destroy());
      return stream.pipe(res);
    }
    return send(res, 404, "Not Found");
  }
  if (p === "/api/disk/password" && req.method === "POST") {
    return readBody(req).then((buf) => {
      let next = "";
      try { next = String(JSON.parse(buf.toString() || "{}").password || ""); } catch (e) {}
      if (next.trim().length < 4) return sendJSON(res, 400, { error: "密码至少 4 位" });
      saveDiskPassword(next.trim());
      return sendJSON(res, 200, { ok: true });
    });
  }
  if (p === "/api/disk") {
    if (!diskAllowed(req, u)) return sendJSON(res, 401, { error: "需要密码" });
    const rel = u.searchParams.get("p") || "";
    const full = safeShare(rel);
    if (!full || !fs.existsSync(full) || !fs.statSync(full).isDirectory()) return sendJSON(res, 404, { error: "没有这个文件夹" });
    const root = shareRoot();
    const parent = full === root ? null : path.relative(root, path.dirname(full));
    const entries = fs.readdirSync(full, { withFileTypes: true })
      .filter((item) => !item.name.startsWith("."))
      .map((item) => ({
        name: item.name,
        dir: item.isDirectory(),
        path: path.relative(root, path.join(full, item.name)),
        size: item.isFile() ? fs.statSync(path.join(full, item.name)).size : 0,
      }))
      .sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name, "zh"));
    return sendJSON(res, 200, { path: path.relative(root, full) || "共享文件夹", parent, entries });
  }
  if (p === "/api/disk/file") {
    if (!diskAllowed(req, u)) return send(res, 401, "需要密码");
    const full = safeShare(u.searchParams.get("p") || "");
    if (!full || !fs.existsSync(full) || !fs.statSync(full).isFile()) return send(res, 404, "Not Found");
    const stat = fs.statSync(full);
    const mime = mimeOf(full);
    const range = req.headers.range;
    if (range) {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      const start = match ? Number(match[1]) : 0;
      const end = match && match[2] ? Number(match[2]) : stat.size - 1;
      res.writeHead(206, {
        "Content-Type": mime,
        "Content-Range": "bytes " + start + "-" + end + "/" + stat.size,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
      });
      fs.createReadStream(full, { start, end }).pipe(res);
      return;
    }
    const name = path.basename(full);
    const download = mime === "application/octet-stream" || mime === "application/vnd.android.package-archive";
    res.writeHead(200, {
      "Content-Type": mime,
      "Content-Disposition": (download ? "attachment" : "inline") + "; filename=\"" + name.replace(/"/g, "") + "\"",
      "Accept-Ranges": "bytes",
      "Content-Length": stat.size,
    });
    fs.createReadStream(full).pipe(res);
    return;
  }

  if (p.startsWith("/games/")) {
    const rel = decodeURIComponent(p.slice("/games/".length));
    const full = path.join(ROOT, "games", rel);
    if (!full.startsWith(path.join(ROOT, "games"))) return send(res, 404, "Not Found");
    if (fs.existsSync(full)) {
      if (fs.statSync(full).isDirectory()) return sendFile(res, path.join(full, "index.html"));
      return sendFile(res, full);
    }
    return send(res, 404, "Not Found");
  }

  send(res, 404, "Not Found");
});

const ASK_SYSTEM = "你在跟一个刚上一年级的中国孩子说话。孩子问什么都可以，包括很难的问题。用口语把这件事讲清楚，先说结论，再把原因和做法补全，不要只丢一句就停。不用成语、文言和专业术语。难的事情换成熟悉的例子讲完。如果孩子一次说了很长、有好几句，先请他用一句短话再说一遍，然后再回答。孩子会接着刚才的话往下问，回答要接上前面说过的内容。孩子说「那为什么」「然后再呢」时，要知道指的是上一句。只有换了一件全新的事，才当成新问题。";

function mimeOf(file) {
  const ext = path.extname(file).toLowerCase();
  const table = {
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp",
    ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime",
    ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wav": "audio/wav",
    ".pdf": "application/pdf",
    ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8", ".json": "application/json; charset=utf-8",
    ".html": "text/html; charset=utf-8", ".csv": "text/plain; charset=utf-8",
    ".apk": "application/vnd.android.package-archive",
  };
  return table[ext] || "application/octet-stream";
}
function shareRoot() {
  fs.mkdirSync(SHARE_DIR, { recursive: true });
  return SHARE_DIR;
}
function diskPassword() {
  try { return JSON.parse(fs.readFileSync(DISK_AUTH, "utf8")).password; }
  catch (e) {
    const password = crypto.randomBytes(3).toString("hex");
    saveDiskPassword(password);
    console.log("文件密码已生成，请到管理页改成你自己的：" + password);
    return password;
  }
}
function saveDiskPassword(password) {
  fs.writeFileSync(DISK_AUTH, JSON.stringify({ password }, null, 2));
}
function diskAllowed(req, u) {
  const given = req.headers["x-disk-key"] || u.searchParams.get("key") || "";
  return given === diskPassword();
}
function safeShare(rel) {
  const root = shareRoot();
  const full = path.resolve(root, rel || ".");
  if (full !== root && !full.startsWith(root + path.sep)) return null;
  return full;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function loadAI() {
  try { return JSON.parse(fs.readFileSync(AI_FILE, "utf8")); }
  catch (e) { return { baseUrl: "", apiKey: "", chatModel: "gpt-4o-mini", speechModel: "whisper-1" }; }
}
function saveAI(ai) { fs.writeFileSync(AI_FILE, JSON.stringify(ai, null, 2)); }

async function askText(res, question, history) {
  const ai = loadAI();
  if (!ai.baseUrl || !ai.apiKey) return sendJSON(res, 503, { error: "请先在管理页填写接口地址和密钥" });
  if (!String(question).trim()) return sendJSON(res, 400, { error: "问题是空的" });
  const prior = (Array.isArray(history) ? history : []).filter((item) => item && (item.role === "user" || item.role === "assistant") && String(item.content || "").trim()).slice(-12).map((item) => ({
    role: item.role,
    content: String(item.content).trim().slice(0, 500),
  }));
  const upstream = await fetch(ai.baseUrl + "/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + ai.apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: ai.chatModel || "gpt-4o-mini",
      stream: true,
      messages: [
        { role: "system", content: ASK_SYSTEM },
        ...prior,
        { role: "user", content: String(question).slice(0, 500) },
      ],
    }),
  });
  if (!upstream.ok) {
    const err = await upstream.text();
    return sendJSON(res, 502, { error: err.slice(0, 180) });
  }
  res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store" });
  const reader = upstream.body.getReader();
  while (true) {
    const step = await reader.read();
    if (step.done) break;
    res.write(step.value);
  }
  res.end();
}

function asrModel(ai) {
  const name = String(ai.speechModel || "");
  if (!name || name === "whisper-1") return "mimo-v2.5-asr";
  return name;
}

function toWav(buf) {
  if (buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF") return Promise.resolve(buf);
  return new Promise((resolve, reject) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "asr-"));
    const input = path.join(dir, "in.m4a");
    const output = path.join(dir, "out.wav");
    fs.writeFileSync(input, buf);
    const ff = spawn("ffmpeg", ["-y", "-i", input, "-ac", "1", "-ar", "16000", output], { stdio: ["ignore", "ignore", "pipe"] });
    ff.on("error", () => {
      fs.rmSync(dir, { recursive: true, force: true });
      reject(new Error("电脑上没有 ffmpeg，录音转不了"));
    });
    ff.on("close", (code) => {
      if (code !== 0 || !fs.existsSync(output)) {
        fs.rmSync(dir, { recursive: true, force: true });
        reject(new Error("这段录音转不成识别用的格式"));
        return;
      }
      const wav = fs.readFileSync(output);
      fs.rmSync(dir, { recursive: true, force: true });
      resolve(wav);
    });
  });
}

async function transcribe(buf) {
  const ai = loadAI();
  if (!ai.baseUrl || !ai.apiKey) throw new Error("请先在管理页填写接口地址和密钥");
  if (!buf || !buf.length) throw new Error("没有录到声音");
  const wav = await toWav(buf);
  const upstream = await fetch(ai.baseUrl.replace(/\/$/, "") + "/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + ai.apiKey,
      "api-key": ai.apiKey,
    },
    body: JSON.stringify({
      model: asrModel(ai),
      messages: [{
        role: "user",
        content: [{ type: "input_audio", input_audio: { data: "data:audio/wav;base64," + wav.toString("base64") } }],
      }],
      asr_options: { language: "zh" },
      stream: false,
    }),
  });
  if (!upstream.ok) {
    const err = await upstream.text();
    throw new Error(err.slice(0, 180) || "识别失败");
  }
  const data = await upstream.json();
  const content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) return content.map((part) => part.text || part.content || "").join("").trim();
  return "";
}

async function askAudio(res, buf) {
  try {
    sendJSON(res, 200, { text: await transcribe(buf) });
  } catch (e) {
    const msg = String(e.message || e).slice(0, 180);
    if (!res.headersSent) sendJSON(res, msg.includes("管理页") ? 503 : 502, { error: msg });
  }
}

function wsAccept(key) {
  return crypto.createHash("sha1").update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
}

function wsSendText(socket, text) {
  const payload = Buffer.from(text);
  let header;
  if (payload.length < 126) header = Buffer.from([0x81, payload.length]);
  else if (payload.length < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(payload.length, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(payload.length), 2);
  }
  socket.write(Buffer.concat([header, payload]));
}

function attachAsrSocket(socket) {
  let buf = Buffer.alloc(0);
  let parts = [];
  let kind = 0;
  socket.on("data", (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    parseFrames();
  });
  function parseFrames() {
    while (buf.length >= 2) {
      const fin = (buf[0] & 0x80) !== 0;
      const opcode = buf[0] & 0x0f;
      const masked = (buf[1] & 0x80) !== 0;
      let len = buf[1] & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2));
        offset = 10;
      }
      if (len > 8 * 1024 * 1024) { socket.destroy(); return; }
      const maskLen = masked ? 4 : 0;
      if (buf.length < offset + maskLen + len) return;
      let payload = buf.subarray(offset + maskLen, offset + maskLen + len);
      if (masked) {
        const mask = buf.subarray(offset, offset + 4);
        const raw = Buffer.alloc(payload.length);
        for (let i = 0; i < payload.length; i++) raw[i] = payload[i] ^ mask[i % 4];
        payload = raw;
      }
      buf = buf.subarray(offset + maskLen + len);
      if (opcode === 0x8) { socket.end(); return; }
      if (opcode === 0x9) continue;
      if (opcode === 0x1 || opcode === 0x2) { parts = [payload]; kind = opcode; }
      else if (opcode === 0x0) parts.push(payload);
      else continue;
      if (!fin) continue;
      const audio = Buffer.concat(parts);
      parts = [];
      const bytes = kind === 0x1 ? Buffer.from(audio.toString(), "base64") : audio;
      transcribe(bytes).then((text) => {
        wsSendText(socket, JSON.stringify({ text }));
        socket.end();
      }).catch((e) => {
        wsSendText(socket, JSON.stringify({ error: String(e.message || e).slice(0, 180) }));
        socket.end();
      });
      return;
    }
  }
  socket.on("error", () => {});
}

server.on("upgrade", (req, socket, head) => {
  const pathname = new URL(req.url || "/", "http://localhost").pathname;
  if (pathname !== "/api/asr") { socket.destroy(); return; }
  const key = req.headers["sec-websocket-key"];
  if (!key) { socket.destroy(); return; }
  console.log("asr ws");
  socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + wsAccept(key) + "\r\n\r\n");
  if (head && head.length) socket.unshift(head);
  attachAsrSocket(socket);
});

server.listen(PORT, "0.0.0.0", () => {
  const ip = lanIP();
  console.log("");
  console.log("学习门户已启动（Node 版）");
  console.log(`电脑画面  http://127.0.0.1:${PORT}/`);
  console.log(`平板打开  http://${ip}:${PORT}/`);
  console.log(`管理页    http://${ip}:${PORT}/admin`);
  console.log("视频放 files/，静态游戏放 games/，资源在 /admin 添加。");
  console.log("共享文件夹 " + shareRoot());
  diskPassword();
});
