/**
 * 排队问题单人游戏的本地服务器。
 *
 * 单人游戏不需要 WebSocket。这台电脑只做两件事：
 *  1. 把 public/index.html 当静态页发给平板；
 *  2. 给平板一个二维码，扫一下就打开，省得手输网址。
 *
 * 和 make-ten-game 同样的端口、同样的启动方式，方便两套游戏一起开。
 */
const http = require("http");
const os = require("os");
const path = require("path");
const fs = require("fs");
const {exec} = require("child_process");
const QRCode = require("qrcode");

const PORT = Number(process.env.PORT) || 8788;
const htmlPath = path.join(__dirname, "public", "index.html");

function lanIps() {
  const found = [];
  Object.values(os.networkInterfaces()).forEach((list) => {
    (list || []).forEach((net) => {
      const v4 = net.family === "IPv4" || net.family === 4;
      if (v4 && !net.internal) found.push(net.address);
    });
  });
  found.sort((a, b) => rank(b) - rank(a));
  return found;
}

function rank(ip) {
  if (ip.startsWith("192.168.")) return 3;
  if (ip.startsWith("10.")) return 2;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return 2;
  return 1;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/info") {
    const ips = lanIps();
    const body = JSON.stringify({best: ips[0] || "127.0.0.1", port: PORT});
    res.writeHead(200, {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store"});
    res.end(body);
    return;
  }
  if (url.pathname === "/qr") {
    const best = lanIps()[0] || "127.0.0.1";
    const png = await QRCode.toBuffer(`http://${best}:${PORT}/`, {width: 420, margin: 1, errorCorrectionLevel: "M"});
    res.writeHead(200, {"Content-Type": "image/png", "Cache-Control": "no-store"});
    res.end(png);
    return;
  }
  if (url.pathname === "/" || url.pathname === "/index.html") {
    res.writeHead(200, {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store"});
    res.end(fs.readFileSync(htmlPath));
    return;
  }
  res.writeHead(404);
  res.end();
});

server.listen(PORT, "0.0.0.0", () => {
  const best = lanIps()[0] || "127.0.0.1";
  console.log("");
  console.log("排队问题已启动");
  console.log(`电脑画面  http://127.0.0.1:${PORT}/`);
  console.log(`平板打开  http://${best}:${PORT}/`);
  console.log("两台连同一个 Wi-Fi。打不开就允许这台电脑的传入连接。");
  if (process.platform === "darwin" && !process.env.NO_OPEN) {
    exec(`open http://127.0.0.1:${PORT}/`);
  }
});
