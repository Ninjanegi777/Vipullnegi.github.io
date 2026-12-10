/* Games for the 90s site: SOL.EXE (Klondike solitaire), SNAKE.EXE, BUGHUNT.EXE.
   Loaded on first use from the Start menu › Games folder (retro.js openGame()).
   window.openGame95(name) opens one: "solitaire" | "snake" | "bughunt".
   Each game is a retro window: drag by the title bar (desktop), minimise to a taskbar button, × or Esc to close.
   All art (card backs, bugs, faces) is drawn here; nothing is copied from Windows. */
(function () {
  "use strict";

  /* ================= shared window ================= */
  var wins = {};
  function makeWin(key, title, cls) {
    if (wins[key]) return wins[key];
    var w = document.createElement("div");
    w.className = "win game-win " + (cls || "");
    w.setAttribute("role", "dialog"); w.setAttribute("aria-label", title);
    w.innerHTML = '<div class="title"><span>' + title + '</span><span class="ctls">' +
      '<button type="button" class="ctl g-min" aria-label="Minimise">_</button>' +
      '<button type="button" class="ctl g-x" aria-label="Close">×</button></span></div><div class="g-body"></div>';
    document.body.appendChild(w);
    var o = { el: w, body: w.querySelector(".g-body"), task: null, onClose: null, key: key };
    w.querySelector(".g-x").addEventListener("click", function () { closeWin(o); });
    w.querySelector(".g-min").addEventListener("click", function () { minWin(o); });
    w.addEventListener("keydown", function (e) { if (e.key === "Escape") closeWin(o); });
    w.addEventListener("pointerdown", function () { front(o); });
    dragWin(w);
    // taskbar button
    var bar = document.querySelector(".taskbar"), spacer = bar && bar.querySelector(".task-spacer");
    if (bar) {
      o.task = document.createElement("button");
      o.task.type = "button"; o.task.className = "btn task-mines is-active"; o.task.textContent = title;
      o.task.addEventListener("click", function () { if (w.hidden) showWin(o); else minWin(o); });
      bar.insertBefore(o.task, spacer);
    }
    wins[key] = o; front(o);
    return o;
  }
  var zTop = 86;
  function front(o) { o.el.style.zIndex = ++zTop; }
  function showWin(o) { o.el.hidden = false; if (o.task) o.task.classList.add("is-active"); front(o); }
  function minWin(o) { o.el.hidden = true; if (o.task) o.task.classList.remove("is-active"); }
  function closeWin(o) {
    if (o.onClose) o.onClose();
    o.el.remove(); if (o.task) o.task.remove(); delete wins[o.key];
  }
  function dragWin(w) {
    var bar = w.querySelector(".title"), sx, sy, ox, oy, on = false;
    bar.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button") || window.innerWidth < 640) return;
      on = true; sx = e.clientX; sy = e.clientY; var r = w.getBoundingClientRect(); ox = r.left; oy = r.top;
      bar.setPointerCapture(e.pointerId); e.preventDefault();
    });
    bar.addEventListener("pointermove", function (e) {
      if (!on) return;
      w.style.left = Math.max(0, Math.min(innerWidth - 80, ox + e.clientX - sx)) + "px";
      w.style.top = Math.max(0, Math.min(innerHeight - 90, oy + e.clientY - sy)) + "px";
      w.style.transform = "none";
    });
    bar.addEventListener("pointerup", function () { on = false; });
  }
  function best(key, val) {
    var k = "vn95-best-" + key, b = 0;
    try { b = +localStorage.getItem(k) || 0; if (val != null && val > b) { localStorage.setItem(k, val); b = val; } } catch (e) {}
    return b;
  }

  /* ================= SOL.EXE: Klondike, draw one ================= */
  var SUITS = ["♠", "♥", "♦", "♣"], RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  function solitaire() {
    var o = makeWin("solitaire", "SOL.EXE", "sol-win");
    if (o.started) { showWin(o); return; }
    o.started = true;
    o.body.innerHTML =
      '<div class="g-menu"><button type="button" class="g-btn sol-new">Deal again</button><span class="g-stat sol-moves">Moves: 0</span></div>' +
      '<div class="sol-board" aria-label="Solitaire table">' +
      '<div class="sol-top"><div class="sol-pile sol-stock" data-p="stock" aria-label="Stock: click to deal"></div><div class="sol-pile sol-waste" data-p="waste"></div><span class="sol-gap"></span>' +
      '<div class="sol-pile sol-found" data-p="f0"></div><div class="sol-pile sol-found" data-p="f1"></div><div class="sol-pile sol-found" data-p="f2"></div><div class="sol-pile sol-found" data-p="f3"></div></div>' +
      '<div class="sol-tab">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<div class="sol-pile sol-col" data-p="t' + i + '"></div>'; }).join("") + "</div></div>" +
      '<p class="g-status sol-status" aria-live="polite">Drag cards, or tap a card and then where it should go. Double-click sends a card home.</p>';
    var board = o.body.querySelector(".sol-board"), P = {}, moves = 0, sel = null, won = false;

    function deal() {
      var deck = [];
      for (var s = 0; s < 4; s++) for (var r = 0; r < 13; r++) deck.push({ s: s, r: r, up: false });
      for (var i = deck.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
      P = { stock: [], waste: [], f0: [], f1: [], f2: [], f3: [] };
      for (var c = 0; c < 7; c++) { P["t" + c] = []; for (var k = 0; k <= c; k++) { var card = deck.pop(); card.up = k === c; P["t" + c].push(card); } }
      P.stock = deck; moves = 0; sel = null; won = false;
      status("Drag cards, or tap a card and then where it should go. Double-click sends a card home.");
      draw();
    }
    function red(c) { return c.s === 1 || c.s === 2; }
    function canTab(card, dest) {
      var top = dest[dest.length - 1];
      if (!top) return card.r === 12;
      return top.up && red(top) !== red(card) && top.r === card.r + 1;
    }
    function canFound(card, dest, count) {
      if (count > 1) return false;
      var top = dest[dest.length - 1];
      return top ? top.s === card.s && top.r === card.r - 1 : card.r === 0;
    }
    function move(from, idx, to) {
      var src = P[from], cards = src.slice(idx), dest = P[to];
      if (from === to || !cards.length || !cards[0].up) return false;
      var ok = to[0] === "f" ? canFound(cards[0], dest, cards.length) : to[0] === "t" ? canTab(cards[0], dest) : false;
      if (!ok) return false;
      P[from] = src.slice(0, idx); P[to] = dest.concat(cards);
      var nt = P[from][P[from].length - 1];
      if (from[0] === "t" && nt && !nt.up) nt.up = true;
      moves++; sel = null; draw(); checkWin();
      return true;
    }
    function autoHome(from, idx) {
      if (idx !== P[from].length - 1) return false;
      for (var f = 0; f < 4; f++) if (move(from, idx, "f" + f)) return true;
      return false;
    }
    function dealStock() {
      if (P.stock.length) { var c = P.stock.pop(); c.up = true; P.waste.push(c); }
      else { P.stock = P.waste.reverse().map(function (c) { c.up = false; return c; }); P.waste = []; }
      moves++; sel = null; draw();
    }
    function checkWin() {
      if (P.f0.length + P.f1.length + P.f2.length + P.f3.length === 52 && !won) {
        won = true; var b = best("solitaire-moves");
        if (!b || moves < b) { try { localStorage.setItem("vn95-best-solitaire-moves", moves); } catch (e) {} }
        status("You won in " + moves + " moves! Deal again for another round.");
        cascade();
      }
    }
    function cascade() { // a little celebration: the foundation cards bounce
      board.querySelectorAll(".sol-found .card").forEach(function (c, i) { c.style.animationDelay = (i % 13) * 60 + "ms"; c.classList.add("is-bounce"); });
    }
    function status(t) { o.body.querySelector(".sol-status").textContent = t; }
    function cardEl(c) {
      var d = document.createElement("div");
      d.className = "card" + (c.up ? (red(c) ? " red" : "") : " back");
      if (c.up) d.innerHTML = '<span class="cr">' + RANKS[c.r] + SUITS[c.s] + '</span><span class="cs">' + SUITS[c.s] + "</span>";
      d.setAttribute("aria-label", c.up ? RANKS[c.r] + " of " + ["spades", "hearts", "diamonds", "clubs"][c.s] : "Face-down card");
      return d;
    }
    function draw() {
      board.querySelectorAll(".sol-pile").forEach(function (pile) {
        var key = pile.dataset.p, arr = P[key]; pile.innerHTML = "";
        if (key === "stock") { if (arr.length) pile.appendChild(cardEl({ up: false })); else pile.classList.add("is-empty"); if (arr.length) pile.classList.remove("is-empty"); return; }
        var from = key === "waste" || key[0] === "f" ? Math.max(0, arr.length - 1) : 0;
        for (var i = from; i < arr.length; i++) {
          var el = cardEl(arr[i]); el.dataset.p = key; el.dataset.i = i;
          if (key[0] === "t") el.style.top = "calc(var(--off) * " + offset(arr, i) + ")";
          if (sel && sel.p === key && i >= sel.i) el.classList.add("is-sel");
          pile.appendChild(el);
        }
        if (key[0] === "t") pile.style.minHeight = "calc(var(--ch) + var(--off) * " + offset(arr, arr.length - 1) + ")";
      });
      o.body.querySelector(".sol-moves").textContent = "Moves: " + moves;
    }
    function offset(arr, i) { var n = 0; for (var k = 0; k < i; k++) n += arr[k].up ? 1 : 0.45; return n; }

    // pointer: drag a card (and the cards on it), or tap to select / tap a destination
    var drag = null, lastTap = { t: 0, p: null, i: -1 };
    board.addEventListener("pointerdown", function (e) {
      var cEl = e.target.closest(".card"), pile = e.target.closest(".sol-pile");
      if (!pile) return;
      if (pile.dataset.p === "stock") { dealStock(); return; }
      if (!cEl || cEl.classList.contains("back")) return;
      var key = cEl.dataset.p, idx = +cEl.dataset.i;
      drag = { p: key, i: idx, x: e.clientX, y: e.clientY, moved: false, els: [], id: e.pointerId };
      e.preventDefault();
    });
    window.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        drag.els = Array.prototype.slice.call(board.querySelectorAll('.card[data-p="' + drag.p + '"]')).filter(function (el) { return +el.dataset.i >= drag.i; });
        drag.els.forEach(function (el) { el.classList.add("is-drag"); });
      }
      drag.els.forEach(function (el) { el.style.transform = "translate(" + dx + "px," + dy + "px)"; });
    });
    window.addEventListener("pointerup", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      if (d.moved) {
        d.els.forEach(function (el) { el.style.visibility = "hidden"; });
        var under = document.elementFromPoint(e.clientX, e.clientY);
        d.els.forEach(function (el) { el.style.visibility = ""; });
        var pile = under && under.closest(".sol-pile");
        if (!(pile && move(d.p, d.i, pile.dataset.p))) draw();
        return;
      }
      // a tap: double tap sends home; otherwise select, or move the selection here
      var now = Date.now();
      if (lastTap.p === d.p && lastTap.i === d.i && now - lastTap.t < 380) { lastTap = { t: 0 }; if (autoHome(d.p, d.i)) return; }
      lastTap = { t: now, p: d.p, i: d.i };
      if (sel && sel.p !== d.p && move(sel.p, sel.i, d.p)) return;
      sel = sel && sel.p === d.p && sel.i === d.i ? null : { p: d.p, i: d.i }; draw();
    });
    board.addEventListener("click", function (e) { // tap an empty pile to move the selection there
      if (!sel || e.target.closest(".card")) return;
      var pile = e.target.closest(".sol-pile"); if (pile && pile.dataset.p !== "stock") move(sel.p, sel.i, pile.dataset.p);
    });
    o.body.querySelector(".sol-new").addEventListener("click", deal);
    deal();
  }

  /* ================= SNAKE.EXE ================= */
  function snake() {
    var o = makeWin("snake", "SNAKE.EXE", "snake-win");
    if (o.started) { showWin(o); return; }
    o.started = true;
    var N = 18;
    o.body.innerHTML =
      '<div class="g-menu"><span class="g-stat sn-score">Score: 0</span><span class="g-stat sn-best">Best: ' + best("snake") + '</span><button type="button" class="g-btn sn-pause">Pause</button></div>' +
      '<div class="sn-wrap"><canvas class="sn-canvas" width="' + N * 18 + '" height="' + N * 18 + '" aria-label="Snake game board"></canvas>' +
      '<div class="sn-overlay"><p>SNAKE.EXE</p><span>Press an arrow key, or tap a button, to start.</span></div></div>' +
      '<div class="sn-pad" aria-label="Direction buttons"><button type="button" data-d="up" aria-label="Up">▲</button><button type="button" data-d="left" aria-label="Left">◀</button><button type="button" data-d="down" aria-label="Down">▼</button><button type="button" data-d="right" aria-label="Right">▶</button></div>' +
      '<p class="g-status sn-status" aria-live="polite">Arrow keys or WASD to steer, Space to pause. On a phone, swipe or use the buttons.</p>';
    var cv = o.body.querySelector("canvas"), ctx = cv.getContext("2d"), S = 18;
    var body, dir, next, food, score, tick, speed, running = false, paused = false, dead = false;
    var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    function reset() {
      body = [[8, 9], [7, 9], [6, 9]]; dir = "right"; next = "right"; score = 0; speed = 140; dead = false;
      placeFood(); upd(); draw();
    }
    function placeFood() {
      do { food = [(Math.random() * N) | 0, (Math.random() * N) | 0]; } while (body.some(function (b) { return b[0] === food[0] && b[1] === food[1]; }));
    }
    function upd() { o.body.querySelector(".sn-score").textContent = "Score: " + score; }
    function start() {
      if (dead) reset();
      running = true; paused = false; o.body.querySelector(".sn-overlay").hidden = true;
      clearInterval(tick); tick = setInterval(step, speed);
    }
    function step() {
      if (paused || o.el.hidden) return;
      dir = next;
      var h = body[0], d = DIRS[dir], nh = [h[0] + d[0], h[1] + d[1]];
      var hit = nh[0] < 0 || nh[1] < 0 || nh[0] >= N || nh[1] >= N || body.some(function (b, i) { return i < body.length - 1 && b[0] === nh[0] && b[1] === nh[1]; });
      if (hit) { over(); return; }
      body.unshift(nh);
      if (nh[0] === food[0] && nh[1] === food[1]) {
        score += 10; upd(); placeFood();
        if (speed > 70) { speed -= 4; clearInterval(tick); tick = setInterval(step, speed); }
      } else body.pop();
      draw();
    }
    function over() {
      clearInterval(tick); running = false; dead = true;
      var b = best("snake", score); o.body.querySelector(".sn-best").textContent = "Best: " + b;
      var ov = o.body.querySelector(".sn-overlay"); ov.hidden = false;
      ov.innerHTML = "<p>GAME OVER</p><span>Score " + score + (score && score >= b ? " · new best!" : "") + ". Press an arrow or tap a button to play again.</span>";
    }
    function draw() {
      ctx.fillStyle = "#9bbc0f"; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = "#8bac0f";
      for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) if ((x + y) % 2) ctx.fillRect(x * S, y * S, S, S);
      ctx.fillStyle = "#d40000"; ctx.fillRect(food[0] * S + 4, food[1] * S + 4, S - 8, S - 8);
      ctx.fillStyle = "#0f380f";
      body.forEach(function (b, i) { ctx.fillRect(b[0] * S + 1, b[1] * S + 1, S - 2, S - 2); if (!i) { ctx.fillStyle = "#306230"; } });
      var h = body[0]; ctx.fillStyle = "#9bbc0f"; ctx.fillRect(h[0] * S + 5, h[1] * S + 5, 3, 3); ctx.fillRect(h[0] * S + 10, h[1] * S + 5, 3, 3);
    }
    function steer(d) {
      var opp = { up: "down", down: "up", left: "right", right: "left" };
      if (!running) { if (d !== opp[dir] || dead) next = d; start(); return; }
      if (d !== opp[dir]) next = d;
    }
    function togglePause() { if (!running) return; paused = !paused; o.body.querySelector(".sn-pause").textContent = paused ? "Resume" : "Pause"; }
    var KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
    function onKey(e) {
      if (o.el.hidden || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (wins.snake !== o || +o.el.style.zIndex !== zTop) return; // only the window in front
      if (KEYS[e.key]) { e.preventDefault(); steer(KEYS[e.key]); }
      else if (e.key === " ") { e.preventDefault(); togglePause(); }
    }
    document.addEventListener("keydown", onKey);
    o.onClose = function () { clearInterval(tick); document.removeEventListener("keydown", onKey); };
    o.body.querySelector(".sn-pause").addEventListener("click", togglePause);
    o.body.querySelectorAll(".sn-pad button").forEach(function (b) { b.addEventListener("click", function () { steer(b.dataset.d); }); });
    var sx = null, sy = null, wrap = o.body.querySelector(".sn-wrap");
    wrap.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    wrap.addEventListener("touchend", function (e) {
      if (sx == null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) { if (!running) start(); return; }
      steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    }, { passive: true });
    wrap.addEventListener("click", function () { if (!running) start(); });
    reset();
  }

  /* ================= BUGHUNT.EXE ================= */
  var BUG = '<svg viewBox="0 0 32 32" aria-hidden="true"><g stroke="#000" stroke-width="2" fill="none"><path d="M9 12L4 9M9 17H3M9 22l-5 3M23 12l5-3M23 17h6M23 22l5 3M13 8l-3-5M19 8l3-5"/></g><ellipse cx="16" cy="18" rx="8" ry="10" fill="#2ea043" stroke="#000" stroke-width="2"/><circle cx="16" cy="9" r="5" fill="#1b6b2a" stroke="#000" stroke-width="2"/><path d="M16 9v19" stroke="#000" stroke-width="1.5"/><circle cx="14" cy="8" r="1.2" fill="#fff"/><circle cx="18" cy="8" r="1.2" fill="#fff"/></svg>';
  var STAR = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l3.8 8.4 9.2 1-6.9 6.1 2 9-8.1-4.7-8.1 4.7 2-9L3 12.4l9.2-1z" fill="#ffd500" stroke="#000" stroke-width="2"/></svg>';
  function bughunt() {
    var o = makeWin("bughunt", "BUGHUNT.EXE", "bug-win");
    if (o.started) { showWin(o); return; }
    o.started = true;
    var SLOTS = 9;
    o.body.innerHTML =
      '<div class="g-menu"><span class="g-stat bh-score">Bugs fixed: 0</span><span class="g-stat bh-time">Time: 30</span><span class="g-stat bh-best">Best: ' + best("bughunt") + "</span></div>" +
      '<div class="bh-grid">' + Array.apply(null, Array(SLOTS)).map(function (_, i) {
        return '<button type="button" class="bh-slot" data-i="' + i + '" aria-label="Screen ' + (i + 1) + '"><span class="bh-screen"><i></i><i></i><i></i></span><span class="bh-thing"></span></button>';
      }).join("") + "</div>" +
      '<div class="g-menu"><button type="button" class="g-btn bh-start">Start shift</button><span class="g-stat">Squash bugs, keep the features (★)</span></div>' +
      '<p class="g-status bh-status" aria-live="polite">Bugs pop up on the screens. Click them before they ship! Clicking a feature costs points.</p>';
    var slots = Array.prototype.slice.call(o.body.querySelectorAll(".bh-slot"));
    var score = 0, time = 30, playing = false, clock = null, spawner = null, live = {};
    function set(sel, t) { o.body.querySelector(sel).textContent = t; }
    function start() {
      score = 0; time = 30; playing = true; live = {};
      slots.forEach(function (s) { s.classList.remove("is-bug", "is-star", "is-hit"); s.querySelector(".bh-thing").innerHTML = ""; });
      set(".bh-score", "Bugs fixed: 0"); set(".bh-time", "Time: 30"); set(".bh-status", "Go! Squash every bug you see.");
      o.body.querySelector(".bh-start").textContent = "Restart";
      clearInterval(clock); clearTimeout(spawner);
      clock = setInterval(function () { if (o.el.hidden) return; time--; set(".bh-time", "Time: " + time); if (time <= 0) end(); }, 1000);
      spawn();
    }
    function spawn() {
      if (!playing) return;
      if (!o.el.hidden) {
        var free = slots.filter(function (s) { return !live[s.dataset.i]; });
        if (free.length) {
          var s = free[(Math.random() * free.length) | 0], i = s.dataset.i, isStar = Math.random() < 0.22;
          var stay = Math.max(550, 1300 - (30 - time) * 22);
          live[i] = setTimeout(function () { hide(s); if (!isStar && playing) { score = Math.max(0, score - 1); set(".bh-score", "Bugs fixed: " + score); } }, stay);
          s.classList.add(isStar ? "is-star" : "is-bug"); s.querySelector(".bh-thing").innerHTML = isStar ? STAR : BUG;
        }
      }
      spawner = setTimeout(spawn, Math.max(320, 800 - (30 - time) * 16));
    }
    function hide(s) { clearTimeout(live[s.dataset.i]); delete live[s.dataset.i]; s.classList.remove("is-bug", "is-star"); s.querySelector(".bh-thing").innerHTML = ""; }
    function end() {
      playing = false; clearInterval(clock); clearTimeout(spawner);
      slots.forEach(hide);
      var b = best("bughunt", score); set(".bh-best", "Best: " + b);
      set(".bh-status", "Shift over: " + score + " bugs fixed" + (score && score >= b ? ". New record!" : ".") + " Press Restart to go again.");
    }
    slots.forEach(function (s) {
      s.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        if (!playing) return;
        if (s.classList.contains("is-bug")) { score++; flash(s, "is-hit"); hide(s); }
        else if (s.classList.contains("is-star")) { score = Math.max(0, score - 2); flash(s, "is-oops"); hide(s); set(".bh-status", "That was a feature! −2"); }
        set(".bh-score", "Bugs fixed: " + score);
      });
    });
    function flash(s, c) { s.classList.add(c); setTimeout(function () { s.classList.remove(c); }, 220); }
    o.body.querySelector(".bh-start").addEventListener("click", start);
    o.onClose = function () { playing = false; clearInterval(clock); clearTimeout(spawner); slots.forEach(hide); };
  }

  window.openGame95 = function (name) {
    if (name === "solitaire") solitaire();
    else if (name === "snake") snake();
    else if (name === "bughunt") bughunt();
    var o = wins[name]; if (o) { showWin(o); var f = o.el.querySelector(".g-body button, .g-body canvas"); if (f) f.focus({ preventScroll: true }); }
  };
})();
