// TypeSpark — typing test engine
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  // ---- DOM refs ----
  const wordsEl = $("words");
  const hiddenInput = $("hidden-input");
  const focusHint = $("focus-hint");
  const liveWpm = $("live-wpm");
  const liveAcc = $("live-acc");
  const liveTimer = $("live-timer");
  const timerLbl = $("timer-lbl");
  const restartBtn = $("restart-btn");
  const pbLine = $("pb-line");

  // results
  const resultsEl = $("results");
  const resWpm = $("res-wpm");
  const resAcc = $("res-acc");
  const resRaw = $("res-raw");
  const resChars = $("res-chars");
  const resErr = $("res-err");
  const resTime = $("res-time");
  const resMode = $("res-mode");
  const resCons = $("res-cons");
  const resPb = $("res-pb");
  const chart = $("chart");
  const againBtn = $("again-btn");
  const closeResults = $("close-results");

  // ---- config state ----
  const cfg = {
    mode: "time",      // time | words | quote
    amount: 15,        // seconds (time) or word count (words)
    punctuation: false,
    numbers: false,
  };

  // ---- run state ----
  let targetWords = [];     // array of word strings
  let typedWords = [];      // array of typed strings per word
  let curWord = 0;
  let started = false;
  let startTime = 0;
  let endTime = 0;
  let timerId = null;
  let tickId = null;
  let wpmSamples = [];      // {t, wpm, raw} per second
  let lastSampleChars = 0;

  // ---- corpus helpers ----
  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (arr) => arr[rand(arr.length)];

  function decorate(word) {
    let w = word;
    if (cfg.numbers && Math.random() < 0.12) {
      return String(rand(1000));
    }
    if (cfg.punctuation && Math.random() < 0.22) {
      const p = pick(PUNCT);
      if (p === "'") {
        // contraction-ish: insert apostrophe
        return w + "'" + pick(["s", "t", "re", "ll", "ve"]);
      }
      if (Math.random() < 0.5) w = w.charAt(0).toUpperCase() + w.slice(1);
      return w + p;
    }
    return w;
  }

  function buildWords() {
    if (cfg.mode === "quote") {
      const q = pick(QUOTES);
      return q.split(/\s+/);
    }
    const count = cfg.mode === "words" ? cfg.amount : 60; // time mode: generous buffer, extend as needed
    const out = [];
    let prev = -1;
    for (let i = 0; i < count; i++) {
      let idx = rand(COMMON_WORDS.length);
      while (idx === prev) idx = rand(COMMON_WORDS.length);
      prev = idx;
      out.push(decorate(COMMON_WORDS[idx]));
    }
    return out;
  }

  function extendWords(n) {
    let prev = -1;
    for (let i = 0; i < n; i++) {
      let idx = rand(COMMON_WORDS.length);
      while (idx === prev) idx = rand(COMMON_WORDS.length);
      prev = idx;
      targetWords.push(decorate(COMMON_WORDS[idx]));
    }
  }

  // ---- render ----
  function renderWords() {
    const frag = document.createDocumentFragment();
    targetWords.forEach((word, wi) => {
      const wEl = document.createElement("div");
      wEl.className = "word";
      wEl.dataset.i = wi;
      for (const ch of word) {
        const c = document.createElement("span");
        c.className = "ch";
        c.textContent = ch;
        wEl.appendChild(c);
      }
      frag.appendChild(wEl);
    });
    wordsEl.innerHTML = "";
    wordsEl.appendChild(frag);
    paintWord(0);
  }

  function wordNode(i) { return wordsEl.children[i]; }

  function paintWord(wi) {
    const typed = typedWords[wi] || "";
    const node = wordNode(wi);
    if (!node) return;
    const chars = node.children;
    const target = targetWords[wi];
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      c.classList.remove("correct", "wrong", "extra");
      if (i < typed.length) {
        c.classList.toggle("correct", typed[i] === target[i]);
        c.classList.toggle("wrong", typed[i] !== target[i]);
      }
    }
    // extra chars beyond target length
    // remove old extras
    node.querySelectorAll(".extra").forEach((e) => e.remove());
    if (typed.length > target.length) {
      for (let i = target.length; i < typed.length; i++) {
        const c = document.createElement("span");
        c.className = "ch extra wrong";
        c.textContent = typed[i];
        node.appendChild(c);
      }
    }
  }

  function moveCaret() {
    document.querySelectorAll(".word.active").forEach((w) => w.classList.remove("active"));
    const node = wordNode(curWord);
    if (!node) return;
    node.classList.add("active");
    // caret position
    const typed = typedWords[curWord] || "";
    let caretEl = $("caret");
    if (!caretEl) {
      caretEl = document.createElement("div");
      caretEl.id = "caret";
      caretEl.className = "caret";
      wordsEl.appendChild(caretEl);
    }
    let ref, after = false;
    if (typed.length < node.children.length) {
      ref = node.children[typed.length];
    } else {
      ref = node.children[node.children.length - 1];
      after = true;
    }
    if (ref) {
      const wr = wordsEl.getBoundingClientRect();
      const r = ref.getBoundingClientRect();
      caretEl.style.left = (after ? r.right - wr.left : r.left - wr.left) + "px";
      caretEl.style.top = (r.top - wr.top) + "px";
      caretEl.style.height = r.height + "px";
    }
    // scroll active word into view (line-based)
    const wr = wordsEl.getBoundingClientRect();
    const nr = node.getBoundingClientRect();
    const rel = nr.top - wr.top;
    const lineH = nr.height + 8;
    if (rel > lineH * 1.5) {
      wordsEl.scrollTop += rel - lineH;
    }
  }

  // ---- stats ----
  function countChars() {
    let correct = 0, incorrect = 0, total = 0;
    for (let wi = 0; wi <= curWord && wi < targetWords.length; wi++) {
      const typed = typedWords[wi] || "";
      const target = targetWords[wi];
      for (let i = 0; i < typed.length; i++) {
        total++;
        if (typed[i] === target[i]) correct++;
        else incorrect++;
      }
    }
    return { correct, incorrect, total };
  }

  function elapsedMin() {
    const end = endTime || performance.now();
    return Math.max((end - startTime) / 60000, 0.0001);
  }

  function liveStats() {
    const { correct, incorrect, total } = countChars();
    const mins = elapsedMin();
    const wpm = Math.round((correct / 5) / mins);
    const raw = Math.round((total / 5) / mins);
    const acc = total ? Math.round((correct / total) * 100) : 100;
    return { wpm: isFinite(wpm) ? wpm : 0, raw: isFinite(raw) ? raw : 0, acc, correct, incorrect, total };
  }

  function updateLive() {
    const s = liveStats();
    liveWpm.textContent = s.wpm;
    liveAcc.textContent = s.acc + "%";
  }

  // ---- timer / ticks ----
  function startRun() {
    if (started) return;
    started = true;
    startTime = performance.now();
    focusHint.classList.add("hidden");
    wpmSamples = [];
    lastSampleChars = 0;

    tickId = setInterval(() => {
      updateLive();
      sample();
    }, 250);

    if (cfg.mode === "time") {
      let remaining = cfg.amount;
      liveTimer.textContent = remaining;
      timerId = setInterval(() => {
        remaining--;
        liveTimer.textContent = remaining;
        if (remaining <= 0) finish();
      }, 1000);
    }
  }

  let lastSecond = 0;
  function sample() {
    const sec = Math.floor((performance.now() - startTime) / 1000);
    if (sec === lastSecond) return;
    lastSecond = sec;
    const s = liveStats();
    wpmSamples.push({ t: sec, wpm: s.wpm, raw: s.raw });
  }

  // ---- input handling ----
  function onInput() {
    if (!started) startRun();
    const val = hiddenInput.value;
    typedWords[curWord] = val;
    paintWord(curWord);
    moveCaret();

    // word mode completion check after rendering
    if (cfg.mode === "words" && curWord >= cfg.amount - 1) {
      const target = targetWords[curWord];
      if (val.length >= target.length && val === target) {
        // finalize on exact last word
      }
    }
  }

  function onKeydown(e) {
    if (e.key === "Tab") {
      e.preventDefault();
      reset(true);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      reset(false);
      return;
    }
    if (e.key === " ") {
      e.preventDefault();
      handleSpace();
      return;
    }
    if (e.key === "Backspace") {
      const val = hiddenInput.value;
      if (val.length === 0 && curWord > 0) {
        // go back to previous word if it had errors
        const prevTyped = typedWords[curWord - 1] || "";
        const prevTarget = targetWords[curWord - 1];
        if (prevTyped !== prevTarget) {
          e.preventDefault();
          curWord--;
          hiddenInput.value = typedWords[curWord] || "";
          paintWord(curWord);
          moveCaret();
        }
      }
    }
  }

  function handleSpace() {
    const val = hiddenInput.value;
    if (val.length === 0) return; // ignore leading spaces
    typedWords[curWord] = val;
    paintWord(curWord);

    curWord++;
    hiddenInput.value = "";

    // extend buffer in time mode
    if (cfg.mode === "time" && curWord > targetWords.length - 20) {
      extendWords(30);
      renderWords();
    }

    // completion for words / quote
    const limit = cfg.mode === "quote" ? targetWords.length : (cfg.mode === "words" ? cfg.amount : Infinity);
    if (curWord >= limit) {
      finish();
      return;
    }
    moveCaret();
  }

  // ---- finish ----
  function finish() {
    if (!started) return;
    endTime = performance.now();
    clearInterval(timerId);
    clearInterval(tickId);
    started = false;

    const s = liveStats();
    const secs = Math.round((endTime - startTime) / 1000);

    // consistency = 100 - normalized stddev of wpm samples
    let consistency = 100;
    if (wpmSamples.length > 1) {
      const vals = wpmSamples.map((x) => x.wpm).filter((v) => v > 0);
      if (vals.length > 1) {
        const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
        const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
        const std = Math.sqrt(variance);
        consistency = Math.max(0, Math.round((1 - std / (mean || 1)) * 100));
      }
    }

    showResults({ ...s, secs, consistency });
    saveScore(s.wpm, s.acc);
  }

  function showResults(r) {
    resWpm.textContent = r.wpm;
    resAcc.textContent = r.acc + "%";
    resRaw.textContent = r.raw;
    resChars.textContent = r.correct + "/" + r.total;
    resErr.textContent = r.incorrect;
    resTime.textContent = r.secs + "s";
    resMode.textContent = cfg.mode === "time" ? cfg.amount + "s" : cfg.mode === "words" ? cfg.amount + "w" : "quote";
    resCons.textContent = r.consistency + "%";

    const best = loadBest();
    if (r.wpm > best.wpm) {
      resPb.textContent = "★ new personal best!";
      resPb.className = "res-pb pb-new";
    } else {
      resPb.textContent = "best " + best.wpm + " wpm";
      resPb.className = "res-pb";
    }

    drawChart();
    resultsEl.hidden = false;
    requestAnimationFrame(() => resultsEl.classList.add("show"));
  }

  function hideResults() {
    resultsEl.classList.remove("show");
    setTimeout(() => { resultsEl.hidden = true; }, 250);
  }

  // ---- chart ----
  function drawChart() {
    const ctx = chart.getContext("2d");
    const W = chart.width, H = chart.height;
    ctx.clearRect(0, 0, W, H);
    const pad = { l: 38, r: 14, t: 16, b: 24 };
    const data = wpmSamples.length ? wpmSamples : [{ t: 0, wpm: 0, raw: 0 }];
    const maxWpm = Math.max(40, ...data.map((d) => Math.max(d.wpm, d.raw))) * 1.15;
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;
    const xOf = (i) => pad.l + (data.length <= 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const yOf = (v) => pad.t + plotH - (v / maxWpm) * plotH;

    // grid
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const v = (maxWpm / 4) * g;
      const y = yOf(v);
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(W - pad.r, y);
      ctx.stroke();
      ctx.fillText(String(Math.round(v)), 6, y + 4);
    }

    const line = (key, color, fill) => {
      ctx.beginPath();
      data.forEach((d, i) => {
        const x = xOf(i), y = yOf(d[key]);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      if (fill) {
        ctx.lineTo(xOf(data.length - 1), pad.t + plotH);
        ctx.lineTo(xOf(0), pad.t + plotH);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, pad.t, 0, H);
        grad.addColorStop(0, fill);
        grad.addColorStop(1, "rgba(255,94,154,0)");
        ctx.fillStyle = grad;
        ctx.fill();
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = "round";
        ctx.stroke();
      }
    };

    // raw (faint)
    line("raw", "rgba(120,180,255,0.5)", null);
    // wpm fill + line
    line("wpm", null, "rgba(255,94,154,0.30)");
    line("wpm", "#ff5e9a", null);

    // points
    ctx.fillStyle = "#ff5e9a";
    data.forEach((d, i) => {
      ctx.beginPath();
      ctx.arc(xOf(i), yOf(d.wpm), 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // ---- persistence ----
  const PB_KEY = "typespark.best.v1";
  function loadBest() {
    try { return JSON.parse(localStorage.getItem(PB_KEY)) || { wpm: 0, acc: 0 }; }
    catch { return { wpm: 0, acc: 0 }; }
  }
  function saveScore(wpm, acc) {
    const best = loadBest();
    if (wpm > best.wpm) {
      localStorage.setItem(PB_KEY, JSON.stringify({ wpm, acc, ts: Date.now() }));
    }
    renderPB();
  }
  function renderPB() {
    const best = loadBest();
    const txt = best.wpm ? best.wpm + " wpm · " + best.acc + "%" : "— wpm";
    pbLine.textContent = txt;
  }

  // ---- reset / new test ----
  function reset(newWords) {
    clearInterval(timerId);
    clearInterval(tickId);
    started = false;
    endTime = 0;
    curWord = 0;
    typedWords = [];
    lastSecond = 0;
    wpmSamples = [];
    hiddenInput.value = "";
    if (newWords || targetWords.length === 0) {
      targetWords = buildWords();
    }
    renderWords();
    moveCaret();
    liveWpm.textContent = "0";
    liveAcc.textContent = "100%";
    if (cfg.mode === "time") {
      timerLbl.textContent = "time";
      liveTimer.textContent = cfg.amount;
    } else if (cfg.mode === "words") {
      timerLbl.textContent = "words";
      liveTimer.textContent = "0/" + cfg.amount;
    } else {
      timerLbl.textContent = "words";
      liveTimer.textContent = "0/" + targetWords.length;
    }
    focusHint.classList.remove("hidden");
    hideResults();
    hiddenInput.focus();
  }

  function updateWordCounter() {
    if (cfg.mode === "words") liveTimer.textContent = curWord + "/" + cfg.amount;
    else if (cfg.mode === "quote") liveTimer.textContent = curWord + "/" + targetWords.length;
  }

  // ---- config UI ----
  function setupConfig() {
    document.querySelectorAll("#mode-seg .seg-btn").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll("#mode-seg .seg-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        cfg.mode = b.dataset.mode;
        const amtSeg = $("amount-seg");
        if (cfg.mode === "quote") {
          amtSeg.style.display = "none";
        } else {
          amtSeg.style.display = "";
          // swap labels: time => seconds, words => count
          const opts = cfg.mode === "time" ? [15, 30, 60, 120] : [10, 25, 50, 100];
          const btns = amtSeg.querySelectorAll(".amt-btn");
          btns.forEach((bb, i) => { bb.textContent = opts[i]; bb.dataset.amount = opts[i]; });
          // keep active index, update amount
          const active = amtSeg.querySelector(".amt-btn.active") || btns[0];
          active.classList.add("active");
          cfg.amount = parseInt(active.dataset.amount, 10);
        }
        reset(true);
      });
    });

    document.querySelectorAll("#amount-seg .amt-btn").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll("#amount-seg .amt-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        cfg.amount = parseInt(b.dataset.amount, 10);
        reset(true);
      });
    });

    $("tog-punc").addEventListener("click", () => {
      cfg.punctuation = !cfg.punctuation;
      $("tog-punc").classList.toggle("active", cfg.punctuation);
      reset(true);
    });
    $("tog-num").addEventListener("click", () => {
      cfg.numbers = !cfg.numbers;
      $("tog-num").classList.toggle("active", cfg.numbers);
      reset(true);
    });
  }

  // ---- wiring ----
  function init() {
    setupConfig();
    hiddenInput.addEventListener("input", () => { onInput(); updateWordCounter(); });
    hiddenInput.addEventListener("keydown", onKeydown);
    wordsEl.addEventListener("click", () => hiddenInput.focus());
    $("type-panel").addEventListener("click", () => hiddenInput.focus());
    focusHint.addEventListener("click", () => hiddenInput.focus());
    restartBtn.addEventListener("click", () => reset(true));
    againBtn.addEventListener("click", () => reset(true));
    closeResults.addEventListener("click", () => hideResults());
    document.addEventListener("keydown", (e) => {
      if (resultsEl.hidden === false && e.key === "Enter") { e.preventDefault(); reset(true); }
    });
    window.addEventListener("resize", () => moveCaret());

    renderPB();
    reset(true);
    setTimeout(() => hiddenInput.focus(), 100);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
