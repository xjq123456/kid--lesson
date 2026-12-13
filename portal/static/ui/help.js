(function () {
  if (window.__portalHelp) return;
  window.__portalHelp = true;

  const css = document.createElement("style");
  css.textContent = [
    "#portal-help{position:fixed;left:12px;top:8px;z-index:50;display:flex;gap:8px}",
    "#portal-help button{min-width:84px;height:44px;border:0;border-radius:14px;font:800 18px/1 'PingFang SC','Microsoft YaHei',sans-serif}",
    "#portal-help .no{background:#f4b942;color:#3b2f2f;box-shadow:0 4px 0 #d39b2e}",
    "#portal-help .pic{background:#7eb6d9;color:#16324a;box-shadow:0 4px 0 #5a8eae}",
    "#portal-help .home{background:#86efac;color:#14532d;box-shadow:0 4px 0 #4ade80}",
    "#portal-sheet{position:fixed;right:12px;bottom:16px;z-index:30;width:min(420px,calc(100vw - 24px));max-height:46vh;overflow:auto;background:#fffaf4;border-radius:24px;box-shadow:0 12px 0 #e7d3b4;padding:16px;color:#3b2f2f}",
    "#portal-sheet[hidden]{display:none !important}",
    "#portal-sheet .card{background:#fffaf4;padding:0}",
    "#portal-sheet .bar{display:flex;align-items:center;gap:8px}",
    "#portal-sheet .x{background:transparent;border:0;font:800 18px 'PingFang SC',sans-serif;color:#7c6a5a}",
    "#portal-sheet .again{margin-left:auto;height:48px;padding:0 16px;border:0;border-radius:14px;background:#f4b942;font:800 18px 'PingFang SC',sans-serif}",
    "#portal-sheet .track{height:16px;margin-top:8px;border-radius:999px;background:#ffe8c2;overflow:hidden}",
    "#portal-sheet .track i{display:block;height:100%;width:38%;border-radius:inherit;background:linear-gradient(90deg,#f4b942,#e85d4c);animation:portal-slide 1.1s ease-in-out infinite}",
    "#portal-sheet .words{margin-top:8px;font:800 20px/1.4 'PingFang SC',sans-serif}",
    "#portal-sheet .ans{font:20px/1.5 'PingFang SC',sans-serif;min-height:48px;margin-top:8px}",
    "@keyframes portal-slide{0%{transform:translateX(-120%)}100%{transform:translateX(300%)}}"
  ].join("");
  document.head.appendChild(css);

  const bar = document.createElement("div");
  bar.id = "portal-help";
  bar.innerHTML = '<button class="no" type="button">不会</button><button class="pic" type="button">这一屏</button><button class="home" type="button">回主页</button>';
  const sheet = document.createElement("div");
  sheet.id = "portal-sheet";
  sheet.hidden = true;
  sheet.innerHTML = '<div class="card"><div class="bar"><button class="x" type="button">关闭</button><button class="again" type="button" hidden>再听一遍</button></div><div class="wait" hidden><div class="track"><i></i></div><div class="words">发出去了，正在想</div></div><div class="ans"></div></div>';
  document.body.appendChild(bar);
  document.body.appendChild(sheet);

  const wait = sheet.querySelector(".wait");
  const ans = sheet.querySelector(".ans");
  const again = sheet.querySelector(".again");
  let turns = [];
  try { turns = JSON.parse(localStorage.getItem("portal-help") || "[]"); } catch (e) { turns = []; }
  if (!Array.isArray(turns)) turns = [];
  let lastSpoken = "";
  let gen = 0;

  function plainForSpeech(s) {
    return String(s || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/__([^_]+)__/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/^\s{0,3}>\s?/gm, "")
      .replace(/^\s{0,3}[-+*]\s+/gm, "")
      .replace(/^\s{0,3}\d+\.\s+/gm, "")
      .replace(/^\s*-{3,}\s*$/gm, "")
      .replace(/\|/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  function speak(text) {
    const line = plainForSpeech(text);
    try { if (window.AndroidTTS) { AndroidTTS.speak(line); return; } } catch (e) {}
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(line);
    u.lang = "zh-CN";
    u.rate = 0.92;
    speechSynthesis.cancel();
    if (line) speechSynthesis.speak(u);
  }
  function setWaiting(on) {
    wait.hidden = !on;
    if (on) again.hidden = true;
  }
  function showAgain(text) {
    lastSpoken = text || "";
    again.hidden = !lastSpoken;
  }
  function loadShotLib() {
    if (window.html2canvas) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "/ui/html2canvas.min.js";
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("画不出这一屏"));
      document.head.appendChild(s);
    });
  }
  async function shot() {
    await loadShotLib();
    const canvas = await window.html2canvas(document.body, {
      scale: 0.5,
      backgroundColor: "#fff6ea",
      useCORS: true,
      ignoreElements: (el) => el.id === "portal-help" || el.id === "portal-sheet"
    });
    const small = document.createElement("canvas");
    const maxW = 960;
    const ratio = Math.min(1, maxW / canvas.width);
    small.width = Math.max(1, Math.round(canvas.width * ratio));
    small.height = Math.max(1, Math.round(canvas.height * ratio));
    small.getContext("2d").drawImage(canvas, 0, 0, small.width, small.height);
    return small.toDataURL("image/jpeg", 0.62);
  }
  function pageText() {
    let extra = "";
    try { if (typeof window.portalLesson === "function") extra = window.portalLesson() || ""; } catch (e) {}
    const visible = (document.body.innerText || "").replace(/\s+/g, " ").slice(0, 700);
    return "标题：" + document.title + "。页面上的字：" + visible + (extra ? "。这一页的情况：" + extra : "");
  }
  async function teach(withPicture, photo) {
    const mine = ++gen;
    sheet.hidden = false;
    ans.textContent = "";
    setWaiting(true);
    speak("");
    let image = "";
    if (photo) {
      image = photo;
    } else if (withPicture) {
      try { image = await shot(); } catch (e) { image = ""; }
    }
    if (mine !== gen) return;
    const lead = photo
      ? "这是孩子拍下来的题目。请看着图片，一步一步教孩子怎么做，不要直接说答案。"
      : withPicture
        ? "这是平板交上来的这一屏。请看着图教孩子下一步。"
        : "这是平板交上来的这一页，不是孩子连着说的很多句。请直接教下一步。";
    const question = photo ? lead : lead + pageText();
    const history = turns.slice(-6).flatMap((t) => [
      { role: "user", content: t.q },
      { role: "assistant", content: t.a }
    ]);
    let res;
    try {
      res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history, image })
      });
    } catch (e) {
      if (mine !== gen) return;
      setWaiting(false);
      ans.textContent = "现在问不了";
      return;
    }
    if (mine !== gen) return;
    if (!res.ok || !res.body) {
      setWaiting(false);
      const err = await res.json().catch(() => ({}));
      ans.textContent = err.error || "现在问不了";
      return;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let started = false;
    while (true) {
      const step = await reader.read();
      if (step.done || mine !== gen) break;
      buf += decoder.decode(step.value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop();
      lines.forEach((line) => {
        if (!line.startsWith("data: ")) return;
        const payload = line.slice(6).trim();
        if (payload === "[DONE]") return;
        try {
          const json = JSON.parse(payload);
          const bit = json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content;
          if (bit) {
            if (!started) { started = true; setWaiting(false); }
            ans.textContent += bit;
          }
        } catch (e) {}
      });
    }
    if (mine !== gen) return;
    setWaiting(false);
    const spoken = ans.textContent.trim();
    if (spoken) {
      turns.push({ q: lead + document.title, a: spoken.slice(0, 500) });
      turns = turns.slice(-6);
      localStorage.setItem("portal-help", JSON.stringify(turns));
    }
    showAgain(spoken);
    speak(spoken);
  }

  bar.querySelector(".no").onclick = () => teach(false);
  bar.querySelector(".pic").onclick = () => teach(true);
  bar.querySelector(".home").onclick = () => { window.location.href = "/"; };
  window.portalPhotoAsk = function (dataUrl) { teach(false, dataUrl); };
  sheet.querySelector(".x").onclick = () => { sheet.hidden = true; gen += 1; speak(""); };
  again.onclick = () => { if (lastSpoken) speak(lastSpoken); };
})();
