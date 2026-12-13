/**
 * 学习门户（Node 版）。和 Go 版 main.go 等价，零依赖，立刻能跑。
 *
 * 复用 static/ 下写好的 portal.html / admin.html / play.html。
 * 资源存成 portal.db.json（嵌入式文件库）。视频放 files/，静态游戏放 games/。
 * 平板打开 http://局域网IP:8090/ 看到卡片，点开就玩/看。
 */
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
  res.writeHead(code, {"Content-Type": type || "text/plain; charset=utf-8", "Cache-Control": "no-store"});
  res.end(body);
}
function sendJSON(res, code, obj) { send(res, code, JSON.stringify(obj), "application/json; charset=utf-8"); }
function sendFile(res, file) {
  try {
    const data = fs.readFileSync(file);
    const t = file.endsWith(".html") ? "text/html; charset=utf-8" : file.endsWith(".js") ? "application/javascript; charset=utf-8" : "application/octet-stream";
    send(res, 200, data, t);
  } catch (e) { send(res, 404, "Not Found"); }
}
function staticPath(url) {
  return path.join(ROOT, "static", url === "/" ? "portal.html" : url + ".html");
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://localhost");
  const p = u.pathname;

  if (p === "/" ) return sendFile(res, path.join(ROOT, "static", "portal.html"));
  if (p === "/admin") return sendFile(res, path.join(ROOT, "static", "admin.html"));
  if (p === "/play") return sendFile(res, path.join(ROOT, "static", "play.html"));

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

server.listen(PORT, "0.0.0.0", () => {
  const ip = lanIP();
  console.log("");
  console.log("学习门户已启动（Node 版）");
  console.log(`电脑画面  http://127.0.0.1:${PORT}/`);
  console.log(`平板打开  http://${ip}:${PORT}/`);
  console.log(`管理页    http://${ip}:${PORT}/admin`);
  console.log("视频放 files/，静态游戏放 games/，资源在 /admin 添加。");
});
