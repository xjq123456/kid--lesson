/**
 * 凑十搭档的中间服务器。
 *
 * 电脑只负责开这一局。两台平板各自打开自己的页面。
 * 一张角色图有 12 块颜色，答对涂上一块，答错褪掉一块。
 * 每一轮出题人先有 8 个数字。答对一次就少一个，8 个都对完，这一轮结束，再开一轮。
 */
const http = require("http");
const os = require("os");
const path = require("path");
const fs = require("fs");
const {exec} = require("child_process");
const {WebSocketServer} = require("ws");
const QRCode = require("qrcode");

const PORT = Number(process.env.PORT) || 8787;
const ROUND_MS = 10000;
const PARTS = 12;
const CAST = 3;
const WAVE = 8;
const htmlPath = path.join(__dirname, "public", "index.html");

function shuffle(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = copy[i];
    copy[i] = copy[j];
    copy[j] = swap;
  }
  return copy;
}

function randomPartner(picked) {
  const options = [];
  for (let other = 1; other <= 9; other++) {
    if (picked + other >= 11) options.push(other);
  }
  return options[Math.floor(Math.random() * options.length)];
}

/** 一轮固定 8 个，6、7、8、9 都会出现，点哪个都能出凑十或加几。 */
function spawnWave() {
  const nums = [6, 7, 8, 9];
  while (nums.length < WAVE) nums.push(6 + Math.floor(Math.random() * 4));
  return shuffle(nums);
}

/** 答题人的选项里一定有凑十的那个数，不依赖出题人还剩哪些球。 */
function spawnThinkChoices(n) {
  const answer = 10 - n;
  const set = new Set([answer]);
  shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((item) => item !== answer)).forEach((item) => {
    if (set.size < 7) set.add(item);
  });
  return [...set];
}

function spawnSums(sum) {
  const want = 6 + Math.floor(Math.random() * 3);
  const set = new Set([sum]);
  shuffle([sum - 2, sum - 1, sum + 1, sum + 2, sum + 3, sum - 3, 10, 12, 15, 18]).forEach((n) => {
    if (set.size < want && n >= 10 && n <= 18) set.add(n);
  });
  for (let n = 10; set.size < Math.min(want, 8) && n <= 18; n++) set.add(n);
  return [...set];
}

function selfCheck() {
  for (let i = 0; i < 20; i++) {
    const wave = spawnWave();
    if (wave.length !== WAVE || wave.some((n) => n < 6 || n > 9)) throw new Error("一轮数字不对");
    [6, 7, 8, 9].forEach((picked) => {
      if (!spawnThinkChoices(picked).includes(10 - picked)) throw new Error(`凑十答案不在选项里 ${picked}`);
      const other = randomPartner(picked);
      const sum = picked + other;
      if (sum < 11 || !spawnSums(sum).includes(sum)) throw new Error(`和题不对 ${picked}+${other}`);
    });
  }
}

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

const sockets = {a: null, b: null};
const hosts = new Set();
let seq = 1;
let bubbleSet = 0;
let round = 0;
let tickTimer = null;
let revealTimer = null;

const state = {
  phase: "wait",
  kind: "think",
  paint: 0,
  cast: 0,
  roundMs: ROUND_MS,
  endsAt: 0,
  question: null,
  picked: null,
  target: null,
  askNumbers: [],
  answerNumbers: [],
  pool: [],
  pickedId: null,
  glowId: null,
  dirty: false,
};

function online(role) {
  return Boolean(sockets[role] && sockets[role].readyState === 1);
}

function ids(nums) {
  return nums.map((n) => ({id: seq++, n}));
}

function send(socket, msg) {
  if (socket && socket.readyState === 1) socket.send(JSON.stringify(msg));
}

function view(role) {
  const leftMs = state.phase === "answer" ? Math.max(0, state.endsAt - Date.now()) : 0;
  let numbers = [];
  if (role === "a" && state.phase === "ask") numbers = state.askNumbers;
  if (role === "b" && (state.phase === "answer" || state.phase === "reveal")) numbers = state.answerNumbers;
  return {
    type: "state",
    phase: state.phase,
    kind: state.kind,
    paint: state.paint,
    cast: state.cast,
    parts: PARTS,
    left: state.pool.length,
    wave: WAVE,
    connected: {a: online("a"), b: online("b")},
    question: state.question,
    picked: state.picked,
    numbers,
    bubbleSet,
    fullMs: state.roundMs,
    leftMs,
    glowId: role === "b" && state.phase === "reveal" ? state.glowId : null,
  };
}

function broadcast() {
  send(sockets.a, view("a"));
  send(sockets.b, view("b"));
  hosts.forEach((host) => send(host, view("host")));
}

function fx(payload) {
  const msg = {type: "fx", paint: state.paint, cast: state.cast, parts: PARTS, ...payload};
  send(sockets.a, msg);
  send(sockets.b, msg);
  hosts.forEach((host) => send(host, msg));
}

function clearClocks() {
  clearInterval(tickTimer);
  clearTimeout(revealTimer);
  tickTimer = null;
  revealTimer = null;
}

function bothHere() {
  return online("a") && online("b");
}

function startRound() {
  clearClocks();
  if (!bothHere()) {
    state.phase = "wait";
    state.question = null;
    state.askNumbers = [];
    state.answerNumbers = [];
    broadcast();
    return;
  }
  if (!state.pool.length) state.pool = ids(spawnWave());
  round += 1;
  bubbleSet += 1;
  state.kind = round % 2 === 1 ? "think" : "add";
  state.phase = "ask";
  state.dirty = false;
  state.question = null;
  state.picked = null;
  state.pickedId = null;
  state.target = null;
  state.glowId = null;
  state.askNumbers = state.pool;
  state.answerNumbers = [];
  broadcast();
}

function armTimer() {
  clearInterval(tickTimer);
  state.roundMs = ROUND_MS;
  state.endsAt = Date.now() + state.roundMs;
  tickTimer = setInterval(() => {
    const leftMs = state.endsAt - Date.now();
    if (leftMs <= 0) {
      onTimeout();
      return;
    }
    const msg = JSON.stringify({type: "tick", leftMs});
    [sockets.a, sockets.b, ...hosts].forEach((socket) => {
      if (socket && socket.readyState === 1) socket.send(msg);
    });
  }, 250);
}

function changePaint(delta, name, bubbleId) {
  const prev = state.paint;
  state.paint = Math.max(0, Math.min(PARTS, state.paint + delta));
  const cleared = delta > 0 && state.paint === PARTS && prev < PARTS;
  fx({
    name,
    rose: state.paint > prev,
    dropped: state.paint < prev,
    cleared,
    bubbleId: bubbleId || null,
  });
  return cleared;
}

function beginAnswer(question, target, numbers) {
  bubbleSet += 1;
  state.question = question;
  state.target = target;
  state.answerNumbers = ids(numbers);
  state.phase = "answer";
  state.glowId = null;
  armTimer();
  broadcast();
}

function onAsk(bubble) {
  if (bubble.n < 6 || bubble.n > 9) return;
  state.picked = bubble.n;
  state.pickedId = bubble.id;
  if (state.kind === "think") {
    beginAnswer({kind: "think", n: bubble.n}, 10 - bubble.n, spawnThinkChoices(bubble.n));
    return;
  }
  const partner = randomPartner(bubble.n);
  beginAnswer({kind: "add", a: bubble.n, b: partner}, bubble.n + partner, spawnSums(bubble.n + partner));
}

function onAnswer(bubble) {
  if (bubble.n !== state.target) {
    state.dirty = true;
    changePaint(-1, "wrong", bubble.id);
    broadcast();
    return;
  }
  clearClocks();
  state.pool = state.pool.filter((item) => item.id !== state.pickedId);
  const finished = state.pool.length === 0;
  const cleared = changePaint(1, "right", null);
  state.phase = "reveal";
  state.glowId = null;
  state.askNumbers = state.pool;
  broadcast();
  // 答对后先放烟花。这一轮的数字用完时多停一会，让两边看到橙点已经灭完。
  const hold = Math.max(cleared ? 2400 : 1700, finished ? 2200 : 0);
  revealTimer = setTimeout(() => {
    if (state.paint >= PARTS) {
      state.cast = (state.cast + 1) % CAST;
      state.paint = 0;
    }
    startRound();
  }, hold);
}

function onTimeout() {
  if (state.phase !== "answer") return;
  clearClocks();
  if (!state.dirty) {
    state.dirty = true;
    changePaint(-1, "timeout", null);
  } else {
    fx({name: "timeout", rose: false, dropped: false, bubbleId: null});
  }
  const hit = state.answerNumbers.find((item) => item.n === state.target);
  state.glowId = hit ? hit.id : null;
  state.phase = "reveal";
  broadcast();
  revealTimer = setTimeout(startRound, 1300);
}

function onJoin(socket, role) {
  socket.role = role;
  if (role === "host") {
    hosts.add(socket);
    send(socket, view("host"));
    return;
  }
  if (role !== "a" && role !== "b") return;
  if (sockets[role] && sockets[role] !== socket) sockets[role].close();
  sockets[role] = socket;
  if (state.phase === "wait" && bothHere()) startRound();
  else broadcast();
}

function onTap(socket, msg) {
  const id = Number(msg.id);
  if (!Number.isFinite(id)) return;
  if (socket.role === "a" && state.phase === "ask") {
    const bubble = state.askNumbers.find((item) => item.id === id);
    if (bubble) onAsk(bubble);
    return;
  }
  if (socket.role === "b" && state.phase === "answer") {
    const bubble = state.answerNumbers.find((item) => item.id === id);
    if (bubble) onAnswer(bubble);
  }
}

function onClose(socket) {
  hosts.delete(socket);
  if (socket.role && sockets[socket.role] === socket) sockets[socket.role] = null;
  broadcast();
}

selfCheck();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/info") {
    const ips = lanIps();
    const body = JSON.stringify({best: ips[0] || "127.0.0.1", all: ips, port: PORT});
    res.writeHead(200, {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store"});
    res.end(body);
    return;
  }
  if (url.pathname === "/qr/a" || url.pathname === "/qr/b") {
    const best = lanIps()[0] || "127.0.0.1";
    const role = url.pathname.endsWith("a") ? "a" : "b";
    const png = await QRCode.toBuffer(`http://${best}:${PORT}/${role}`, {
      width: 420,
      margin: 1,
      errorCorrectionLevel: "M",
    });
    res.writeHead(200, {"Content-Type": "image/png", "Cache-Control": "no-store"});
    res.end(png);
    return;
  }
  if (url.pathname === "/" || url.pathname === "/a" || url.pathname === "/b") {
    res.writeHead(200, {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store"});
    res.end(fs.readFileSync(htmlPath));
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({noServer: true});
server.on("upgrade", (req, socket, head) => {
  const {pathname} = new URL(req.url, "http://localhost");
  if (pathname !== "/ws") {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});

wss.on("connection", (socket) => {
  socket.on("message", (buf) => {
    let msg;
    try {
      msg = JSON.parse(buf.toString());
    } catch (err) {
      return;
    }
    if (msg.type === "join") onJoin(socket, msg.role);
    else if (msg.type === "tap") onTap(socket, msg);
  });
  socket.on("close", () => onClose(socket));
});

server.listen(PORT, "0.0.0.0", () => {
  const ips = lanIps();
  const best = ips[0] || "127.0.0.1";
  console.log("");
  console.log("凑十搭档已启动");
  console.log(`电脑画面  http://127.0.0.1:${PORT}/`);
  console.log(`出题平板  http://${best}:${PORT}/a`);
  console.log(`答题平板  http://${best}:${PORT}/b`);
  console.log("两台平板和这台电脑连同一个 Wi-Fi。");
  console.log("如果平板打不开，允许这台电脑的传入连接。");
  if (ips.length > 1) console.log(`其他地址  ${ips.slice(1).join("  ")}`);
  console.log("");
  if (!process.env.NO_OPEN && process.platform === "darwin") {
    exec(`open http://127.0.0.1:${PORT}/`);
  }
});
