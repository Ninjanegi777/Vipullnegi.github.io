/* MINES.EXE: a retro Minesweeper window for the 90s site only.
   Opened from the Start menu (every 90s page) and the "Mines" icon on the 90s desktop.
   window.openMines() opens it (or brings it back if minimised).
   - Beginner 9×9 / 10 mines, Intermediate 16×16 / 40 mines.
   - First click is always safe. Right-click or long-press to flag; on touch, the flag button switches tap to flagging.
   - Click a revealed number with all its flags placed to open the squares around it.
   - The window drags by its title bar (desktop), minimises to a taskbar button and closes with ×.
   Original art: own smiley faces and colours, not copied from Windows. */
(function () {
  "use strict";
  var LEVELS = { beginner: { w: 9, h: 9, m: 10, label: "Beginner" }, intermediate: { w: 16, h: 16, m: 40, label: "Intermediate" } };
  var win = null, taskBtn = null, state = null, level = "beginner", flagMode = false, timer = null;

  var FACES = {
    smile: '<circle cx="12" cy="12" r="9" fill="#ffd500" stroke="#000" stroke-width="1.5"/><rect x="8" y="8.5" width="2" height="2.5" fill="#000"/><rect x="14" y="8.5" width="2" height="2.5" fill="#000"/><path d="M8 14.5q4 3.5 8 0" fill="none" stroke="#000" stroke-width="1.5"/>',
    wow: '<circle cx="12" cy="12" r="9" fill="#ffd500" stroke="#000" stroke-width="1.5"/><rect x="8" y="8" width="2" height="3" fill="#000"/><rect x="14" y="8" width="2" height="3" fill="#000"/><circle cx="12" cy="15.5" r="2" fill="#000"/>',
    lose: '<circle cx="12" cy="12" r="9" fill="#ffd500" stroke="#000" stroke-width="1.5"/><path d="M7.5 8l3 3m0-3l-3 3M13.5 8l3 3m0-3l-3 3" stroke="#000" stroke-width="1.4"/><path d="M8 16.5q4-3.5 8 0" fill="none" stroke="#000" stroke-width="1.5"/>',
    win: '<circle cx="12" cy="12" r="9" fill="#ffd500" stroke="#000" stroke-width="1.5"/><path d="M5 9.5h14" stroke="#000" stroke-width="1.5"/><rect x="6.5" y="8.5" width="4.5" height="3" fill="#000"/><rect x="13" y="8.5" width="4.5" height="3" fill="#000"/><path d="M8 14.5q4 3.5 8 0" fill="none" stroke="#000" stroke-width="1.5"/>'
  };
  var MINE = '<svg viewBox="0 0 16 16" width="70%" height="70%" aria-hidden="true"><path d="M8 1v14M1 8h14M3 3l10 10M13 3L3 13" stroke="#000" stroke-width="1.5"/><circle cx="8" cy="8" r="4.5" fill="#000"/><rect x="5.5" y="5.5" width="2" height="2" fill="#fff"/></svg>';
  var FLAG = '<svg viewBox="0 0 16 16" width="70%" height="70%" aria-hidden="true"><path d="M8 2v9" stroke="#000" stroke-width="1.5"/><path d="M8 2L3 5l5 3z" fill="#d00"/><path d="M4 13h9v1.5H4zM6 11.5h5V13H6z" fill="#000"/></svg>';

  function face(name) { return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">' + FACES[name] + "</svg>"; }
  function pad(n) { n = Math.max(-99, Math.min(999, n)); return (n < 0 ? "-" + String(-n).padStart(2, "0") : String(n).padStart(3, "0")); }

  function build() {
    win = document.createElement("div");
    win.className = "win mines-win";
    win.setAttribute("role", "dialog");
    win.setAttribute("aria-label", "Mines game");
    win.innerHTML =
      '<div class="title"><span>MINES.EXE</span><span class="ctls">' +
      '<button type="button" class="ctl mines-min" aria-label="Minimise">_</button>' +
      '<button type="button" class="ctl mines-x" aria-label="Close">×</button></span></div>' +
      '<div class="mines-menu"><label>Game: <select class="mines-level" aria-label="Difficulty">' +
      '<option value="beginner">Beginner</option><option value="intermediate">Intermediate</option></select></label>' +
      '<button type="button" class="mines-flagmode" aria-pressed="false" title="Tap to flag">' + FLAG + '<span>Flag</span></button></div>' +
      '<div class="mines-body"><div class="mines-head">' +
      '<span class="mines-led mines-left" aria-label="Mines left">010</span>' +
      '<button type="button" class="mines-face" aria-label="New game">' + face("smile") + "</button>" +
      '<span class="mines-led mines-time" aria-label="Seconds">000</span></div>' +
      '<div class="mines-grid" role="grid" aria-label="Minefield"></div></div>' +
      '<p class="mines-status" aria-live="polite">Right-click or long-press to plant a flag.</p>';
    document.body.appendChild(win);
    win.querySelector(".mines-x").addEventListener("click", close);
    win.querySelector(".mines-min").addEventListener("click", minimise);
    win.querySelector(".mines-face").addEventListener("click", newGame);
    win.querySelector(".mines-level").addEventListener("change", function (e) { level = e.target.value; newGame(); place(); });
    var fm = win.querySelector(".mines-flagmode");
    fm.addEventListener("click", function () { flagMode = !flagMode; fm.setAttribute("aria-pressed", flagMode); });
    win.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    drag();
  }

  // ---------- drag by the title bar (not on small screens, where the window is centred)
  function drag() {
    var bar = win.querySelector(".title"), sx, sy, ox, oy, on = false;
    bar.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button") || window.innerWidth < 640) return;
      on = true; sx = e.clientX; sy = e.clientY; var r = win.getBoundingClientRect(); ox = r.left; oy = r.top;
      bar.setPointerCapture(e.pointerId); e.preventDefault();
    });
    bar.addEventListener("pointermove", function (e) {
      if (!on) return;
      var x = Math.max(0, Math.min(window.innerWidth - 80, ox + e.clientX - sx));
      var y = Math.max(0, Math.min(window.innerHeight - 90, oy + e.clientY - sy));
      win.style.left = x + "px"; win.style.top = y + "px"; win.style.transform = "none";
    });
    bar.addEventListener("pointerup", function () { on = false; });
  }
  function place() { win.style.left = ""; win.style.top = ""; win.style.transform = ""; }

  // ---------- game
  function nb(i) {
    var L = LEVELS[level], x = i % L.w, y = (i / L.w) | 0, r = [];
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      var X = x + dx, Y = y + dy;
      if (X >= 0 && Y >= 0 && X < L.w && Y < L.h) r.push(Y * L.w + X);
    }
    return r;
  }
  function newGame() {
    var L = LEVELS[level];
    clearInterval(timer); timer = null;
    state = { b: new Array(L.w * L.h).fill(0), open: {}, flag: {}, nOpen: 0, nFlag: 0, over: false, first: true, t: 0 };
    var g = win.querySelector(".mines-grid");
    g.style.gridTemplateColumns = "repeat(" + L.w + ", var(--mc))";
    g.innerHTML = "";
    for (var i = 0; i < L.w * L.h; i++) {
      var c = document.createElement("button");
      c.type = "button"; c.className = "mc"; c.dataset.i = i;
      c.setAttribute("aria-label", "Square " + ((i % L.w) + 1) + ", " + (((i / L.w) | 0) + 1));
      g.appendChild(c);
    }
    bindGrid(g);
    win.querySelector(".mines-face").innerHTML = face("smile");
    win.querySelector(".mines-time").textContent = "000";
    win.querySelector(".mines-left").textContent = pad(L.m);
    status("Right-click or long-press to plant a flag.");
  }
  function lay(safe) {
    var L = LEVELS[level], no = {}, k = 0;
    no[safe] = 1; nb(safe).forEach(function (j) { no[j] = 1; });
    while (k < L.m) { var i = (Math.random() * L.w * L.h) | 0; if (state.b[i] === -1 || no[i]) continue; state.b[i] = -1; k++; }
    for (var j = 0; j < state.b.length; j++) if (state.b[j] !== -1) state.b[j] = nb(j).filter(function (q) { return state.b[q] === -1; }).length;
  }
  function cell(i) { return win.querySelector('.mc[data-i="' + i + '"]'); }
  function reveal(i) {
    var stack = [i];
    while (stack.length) {
      var j = stack.pop();
      if (state.open[j] || state.flag[j]) continue;
      state.open[j] = 1; state.nOpen++;
      var c = cell(j), v = state.b[j];
      c.classList.add("is-open"); c.disabled = false;
      if (v > 0) { c.textContent = v; c.classList.add("n" + v); }
      else if (v === 0) nb(j).forEach(function (q) { if (!state.open[q]) stack.push(q); });
    }
  }
  function open(i) {
    if (state.over || state.flag[i]) return;
    if (state.first) {
      state.first = false; lay(i);
      timer = setInterval(function () { state.t++; win.querySelector(".mines-time").textContent = pad(state.t); }, 1000);
    }
    if (state.open[i]) { chord(i); return; }
    if (state.b[i] === -1) { lose(i); return; }
    reveal(i); check();
  }
  function chord(i) {
    var v = state.b[i]; if (v <= 0) return;
    var around = nb(i), flags = around.filter(function (q) { return state.flag[q]; }).length;
    if (flags !== v) return;
    for (var k = 0; k < around.length; k++) {
      var q = around[k];
      if (state.flag[q] || state.open[q]) continue;
      if (state.b[q] === -1) { lose(q); return; }
      reveal(q);
    }
    check();
  }
  function toggleFlag(i) {
    if (state.over || state.open[i]) return;
    var c = cell(i);
    if (state.flag[i]) { delete state.flag[i]; state.nFlag--; c.innerHTML = ""; c.classList.remove("is-flag"); }
    else { state.flag[i] = 1; state.nFlag++; c.innerHTML = FLAG; c.classList.add("is-flag"); }
    win.querySelector(".mines-left").textContent = pad(LEVELS[level].m - state.nFlag);
  }
  function check() {
    var L = LEVELS[level];
    if (state.nOpen === L.w * L.h - L.m) {
      state.over = true; clearInterval(timer);
      state.b.forEach(function (v, j) { if (v === -1 && !state.flag[j]) { state.flag[j] = 1; var c = cell(j); c.innerHTML = FLAG; c.classList.add("is-flag"); } });
      win.querySelector(".mines-left").textContent = "000";
      win.querySelector(".mines-face").innerHTML = face("win");
      status("You cleared the field in " + state.t + " seconds. Nice sweeping!");
    }
  }
  function lose(i) {
    state.over = true; clearInterval(timer);
    state.b.forEach(function (v, j) {
      var c = cell(j);
      if (v === -1 && !state.flag[j]) { c.innerHTML = MINE; c.classList.add("is-open"); }
      if (v !== -1 && state.flag[j]) c.classList.add("is-wrong");
    });
    cell(i).classList.add("is-boom");
    win.querySelector(".mines-face").innerHTML = face("lose");
    status("Boom! Click the face to try again.");
  }
  function status(t) { win.querySelector(".mines-status").textContent = t; }

  function bindGrid(g) {
    var lp = null, lpDone = false;
    g.addEventListener("click", function (e) {
      var c = e.target.closest(".mc"); if (!c) return;
      if (lpDone) { lpDone = false; return; }
      var i = +c.dataset.i;
      if (flagMode && !state.open[i]) toggleFlag(i); else open(i);
    });
    g.addEventListener("contextmenu", function (e) {
      var c = e.target.closest(".mc"); if (!c) return;
      e.preventDefault(); toggleFlag(+c.dataset.i);
    });
    g.addEventListener("pointerdown", function (e) {
      var c = e.target.closest(".mc"); if (!c || state.over) return;
      if (e.button === 0) win.querySelector(".mines-face").innerHTML = face("wow");
      if (e.pointerType === "touch") {
        lpDone = false;
        lp = setTimeout(function () { lp = null; lpDone = true; toggleFlag(+c.dataset.i); if (navigator.vibrate) navigator.vibrate(15); }, 420);
      }
    });
    var up = function () {
      if (lp) { clearTimeout(lp); lp = null; }
      if (!state.over) win.querySelector(".mines-face").innerHTML = face("smile");
    };
    g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up); g.addEventListener("pointerleave", up);
  }

  // ---------- window state
  function openMines() {
    if (!win) { build(); newGame(); }
    win.hidden = false;
    if (taskBtn) taskBtn.classList.add("is-active");
    else addTask();
    win.querySelector(".mines-face").focus({ preventScroll: true });
  }
  function minimise() { win.hidden = true; if (taskBtn) taskBtn.classList.remove("is-active"); }
  function close() {
    clearInterval(timer); timer = null;
    if (win) { win.remove(); win = null; }
    if (taskBtn) { taskBtn.remove(); taskBtn = null; }
  }
  function addTask() {
    var bar = document.querySelector(".taskbar"), spacer = bar && bar.querySelector(".task-spacer");
    if (!bar) return;
    taskBtn = document.createElement("button");
    taskBtn.type = "button"; taskBtn.className = "btn task-mines is-active"; taskBtn.textContent = "MINES.EXE";
    taskBtn.addEventListener("click", function () { if (win.hidden) openMines(); else minimise(); });
    bar.insertBefore(taskBtn, spacer);
  }
  window.openMines = openMines;
})();
