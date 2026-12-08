/* Live prototype: plays real app screens so they behave like an app.
   - fixed header / footer / tab bar, only the content scrolls
   - tabs and toggles switch in place, pushed screens slide, menus open over the page
   - checkboxes tick, radios select, fields take typing, toggles flip (state is kept)
   - loaders, toasts, auto-advancing splash / loading screens, live pulse effects
   Data: window.PROTO_FLOWS[name] (see proto-aita.js). Positions are px on 375-wide screens.
   Markup: <div class="proto" data-proto="aita" data-base="../assets/img/aita/"></div> */
(function () {
  "use strict";
  function px(n) { return "calc(var(--s) * " + n + "px)"; }
  function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function box(e, x, y, w, h) { e.style.left = px(x); e.style.top = px(y); e.style.width = px(w); e.style.height = px(h); }

  function build(root) {
    var flow = (window.PROTO_FLOWS || {})[root.getAttribute("data-proto")]; if (!flow) return;
    var base = root.getAttribute("data-base") || "";
    var byId = {}; flow.screens.forEach(function (s) { byId[s.id] = s; });
    var TB = flow.tabbar;
    var stack = [], cur = null, curEl = null, busy = false, timers = [], state = {};

    root.innerHTML =
      '<div class="pt-device"><div class="pt-status" aria-hidden="true"><span>9:41</span><i></i><span class="pt-sig">▂▄▆ ▮</span></div>' +
      '<div class="pt-viewport" tabindex="0"><div class="pt-tabbar"></div><div class="pt-toast" role="status" aria-live="polite"></div>' +
      '<div class="pt-loader" hidden><span class="pt-spin"></span><span class="pt-load-t"></span></div></div></div>' +
      '<div class="pt-bar"><span class="pt-where"></span>' +
      '<button type="button" class="pt-back">← Back</button>' +
      '<button type="button" class="pt-hints" aria-pressed="false">Show hotspots</button>' +
      '<button type="button" class="pt-restart">↺ Restart</button></div>';
    var vp = root.querySelector(".pt-viewport"), where = root.querySelector(".pt-where");
    var tabbar = root.querySelector(".pt-tabbar"), toastEl = root.querySelector(".pt-toast");
    var loader = root.querySelector(".pt-loader"), hintsBtn = root.querySelector(".pt-hints");

    // scale: 1 design px = --s css px
    function rescale() { root.style.setProperty("--s", (vp.clientWidth / 375) || 0.85); }
    rescale();
    if (window.ResizeObserver) new ResizeObserver(rescale).observe(vp); else window.addEventListener("resize", rescale);
    flow.screens.forEach(function (s) { var i = new Image(); i.src = base + s.f + ".jpg"; });

    // ---------- tab bar (persistent, outside the screens)
    var tbImg = el("img", "pt-slice", tabbar); tbImg.alt = ""; tbImg.draggable = false;
    box(tabbar, 0, 812 - TB.h, 375, TB.h);
    TB.spots.forEach(function (sp) {
      var b = el("button", "pt-spot", tabbar); b.type = "button";
      box(b, sp.r[0], sp.r[1] - TB.y, sp.r[2], sp.r[3]);
      b.setAttribute("aria-label", "Tab: " + byId[sp.go].label);
      b.addEventListener("click", function () { if (cur !== sp.go) nav(sp.go, "tab"); });
    });
    function setTabbar(s) {
      if (!s || !s.tab) return;
      tbImg.src = base + s.f + ".jpg"; tbImg.style.top = px(-TB.y);
      tabbar.classList.add("on");
    }

    // ---------- feedback
    var toastT;
    function toast(msg) {
      if (!msg) return; toastEl.textContent = msg; toastEl.classList.add("on");
      clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2600);
    }
    function load(msg, ms, then) {
      busy = true; loader.hidden = false; loader.querySelector(".pt-load-t").textContent = msg;
      timers.push(setTimeout(function () { loader.hidden = true; busy = false; then(); }, ms));
    }
    function flash(scr) {
      [scr, tabbar].forEach(function (n) { if (!n) return; n.classList.remove("pt-flash"); void n.offsetWidth; n.classList.add("pt-flash"); });
    }

    // ---------- screen rendering
    function render(s) {
      var st = state[s.id] = state[s.id] || {};
      var head = s.head || 0, foot = s.foot || 0, tabH = s.tab ? TB.h : 0;
      var scr = el("div", "pt-screen" + (s.tab ? " has-tab" : ""));
      scr.setAttribute("data-id", s.id);
      var body = el("div", "pt-body", scr);
      body.style.top = px(head); body.style.bottom = px(foot + tabH);
      var doc = el("div", "pt-doc", body); doc.style.height = px(s.h - head - foot - tabH);
      var img = el("img", "pt-slice", doc); img.src = base + s.f + ".jpg"; img.alt = s.label; img.draggable = false; img.style.top = px(-head);
      var hd = null, ft = null;
      if (head) { hd = el("div", "pt-head", scr); hd.style.height = px(head); var hi = el("img", "pt-slice", hd); hi.src = img.src; hi.alt = ""; }
      var footY = s.h - tabH - foot; // where the fixed footer starts in the image
      if (foot) { ft = el("div", "pt-foot", scr); ft.style.height = px(foot); ft.style.bottom = px(tabH);
        var fi = el("img", "pt-slice", ft); fi.src = img.src; fi.alt = ""; fi.style.top = px(-footY); }
      // which layer does a rect at y..y+h live in?
      function place(e, r) {
        var y = r[1], layer = doc, off = head;
        if (hd && y + r[3] <= head) { layer = hd; off = 0; }
        else if (ft && y >= footY) { layer = ft; off = footY; }
        box(e, r[0], y - off, r[2], r[3]); layer.appendChild(e); return e;
      }
      // effects
      (s.fx || []).forEach(function (fx) {
        if (fx.t === "pulse") {
          var p = el("span", "pt-pulse pt-pulse--" + (fx.tone || "w"));
          place(p, [fx.c[0] - fx.rad, fx.c[1] - fx.rad, fx.rad * 2, fx.rad * 2]);
          el("i", "", p); el("i", "", p);
        }
      });
      // controls
      (s.controls || []).forEach(function (c, i) {
        var v = st[i];
        if (c.t === "check" || c.t === "radio") {
          var mark = place(el("span", "pt-" + c.t + (v ? " on" : "")), c.r);
          var hit = place(el("button", "pt-ctl"), c.hit); hit.type = "button";
          hit.setAttribute("role", c.t === "check" ? "checkbox" : "radio"); hit.setAttribute("aria-checked", !!v);
          hit.addEventListener("click", function (e) {
            e.stopPropagation();
            if (c.t === "radio") {
              (s.controls || []).forEach(function (o, j) { if (o.t === "radio" && o.g === c.g) st[j] = false; });
              scr.querySelectorAll('.pt-radio[data-g="' + c.g + '"]').forEach(function (m) { m.classList.remove("on"); });
              st[i] = true;
            } else st[i] = !st[i];
            mark.classList.toggle("on", !!st[i]); hit.setAttribute("aria-checked", !!st[i]);
          });
          if (c.t === "radio") mark.setAttribute("data-g", c.g);
        } else if (c.t === "input") {
          var inp = place(el("input", "pt-input" + (c.big ? " pt-input--big" : "") + (v ? " has-v" : "")), c.r);
          inp.type = c.kind === "number" ? "text" : c.kind; if (c.kind === "number") inp.inputMode = "decimal";
          if (c.kind === "date") inp.type = "date";
          inp.setAttribute("aria-label", "Text field"); inp.autocomplete = "off"; inp.spellcheck = false;
          if (v) inp.value = v;
          inp.addEventListener("input", function () { st[i] = inp.value; inp.classList.toggle("has-v", !!inp.value); });
          inp.addEventListener("click", function (e) { e.stopPropagation(); });
        } else if (c.t === "select") {
          var sel = place(el("select", "pt-select" + (v ? " has-v" : "")), c.r);
          sel.setAttribute("aria-label", c.opts[0]);
          c.opts.forEach(function (o, k) { var op = el("option", "", sel); op.textContent = o; op.value = k ? o : ""; });
          if (v) sel.value = v;
          sel.addEventListener("change", function () { st[i] = sel.value; sel.classList.toggle("has-v", !!sel.value); });
          sel.addEventListener("click", function (e) { e.stopPropagation(); });
        } else if (c.t === "toggle") {
          var on = v !== false; // starts on "Yes"
          var tg = place(el("button", "pt-toggle" + (on ? "" : " off")), c.r); tg.type = "button";
          tg.setAttribute("role", "switch"); tg.setAttribute("aria-checked", on);
          tg.innerHTML = '<i></i><span>Yes</span><span>No</span>';
          tg.addEventListener("click", function (e) {
            e.stopPropagation(); st[i] = tg.classList.contains("off"); tg.classList.toggle("off", !st[i]); tg.setAttribute("aria-checked", st[i]);
          });
        }
      });
      // tap targets
      s.spots.forEach(function (sp) {
        var b = place(el("button", "pt-spot"), sp.r); b.type = "button";
        var tgt = sp.go === "back" ? "Back" : /^pop:/.test(sp.go) ? "Back to " + byId[sp.go.slice(4)].label : byId[sp.go].label;
        b.setAttribute("aria-label", "Go to " + tgt);
        b.addEventListener("click", function (e) {
          e.stopPropagation(); if (busy) return;
          var go = function () {
            if (sp.go === "back") back(); else if (/^pop:/.test(sp.go)) popTo(sp.go.slice(4)); else if (sp.go === cur) {} else nav(sp.go);
            toast(sp.toast);
          };
          sp.load ? load(sp.load, sp.go === "active-date" ? 1500 : 1000, go) : go();
        });
      });
      scr.addEventListener("click", function () { flash(scr); });
      return scr;
    }

    // ---------- navigation
    function modeFor(from, to) {
      var a = byId[from], b = byId[to];
      if (b.overlay) return "overlay";
      if (a && a.group && a.group === b.group) return "swap";
      if (from === "splash") return "fade";
      return "push";
    }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; busy = false; loader.hidden = true; }
    function nav(id, mode) {
      if (busy && mode !== "auto") return;
      var replace = mode === "auto";
      mode = replace ? "fade" : (mode || modeFor(cur, id));
      if (!replace) stack.push({ id: cur, mode: mode });
      show(id, mode, 1);
    }
    function back() {
      if (busy || !stack.length) return;
      var top = stack.pop(); show(top.id, top.mode, -1);
    }
    function popTo(id) {
      if (busy) return;
      var k = stack.length - 1; while (k >= 0 && stack[k].id !== id) k--;
      if (k < 0) { nav(id); return; }
      var m = stack[k].mode; stack = stack.slice(0, k); show(id, m, -1);
    }
    function show(id, mode, dir) {
      clearTimers();
      var s = byId[id], prev = curEl, prevS = byId[cur];
      // leaving an overlay backwards: the page underneath is still there
      if (dir < 0 && prevS && prevS.overlay) {
        var under = vp.querySelector('.pt-screen.pt-under');
        prev.classList.add("pt-fade-out");
        setTimeout(function () { prev.remove(); }, 260);
        if (under) { under.classList.remove("pt-under"); curEl = under; finish(s, id); return; }
      }
      var scr = render(s);
      if (!s.tab && (mode === "push")) scr.classList.add("pt-top");
      if (dir < 0 && prevS && !prevS.tab && mode === "push" && prev) prev.classList.add("pt-top");
      if (s.tab) setTabbar(s);
      vp.insertBefore(scr, tabbar);
      if (mode === "overlay" && dir > 0) {
        prev.classList.add("pt-under"); scr.classList.add("pt-top", "pt-fade-in");
        requestAnimationFrame(function () { requestAnimationFrame(function () { scr.classList.remove("pt-fade-in"); }); });
      } else if (prev) {
        var inCls, outCls;
        if (mode === "push") { inCls = dir > 0 ? "pt-in-r" : "pt-in-l"; outCls = dir > 0 ? "pt-out-l" : "pt-out-r"; if (dir < 0) prev.style.zIndex = prevS && prevS.tab ? 2 : 7; }
        else { inCls = mode === "tab" ? "pt-fade-in pt-quick" : "pt-fade-in"; outCls = ""; scr.classList.add("pt-top2"); }
        scr.className += " " + inCls;
        if (outCls) prev.classList.add(outCls);
        busy = true;
        requestAnimationFrame(function () { requestAnimationFrame(function () {
          inCls.split(" ").forEach(function (c) { if (c !== "pt-quick") scr.classList.remove(c); });
        }); });
        setTimeout(function () {
          prev.remove(); busy = false; scr.classList.remove("pt-top2", "pt-quick");
          // drop any page left under an overlay we navigated away from
          vp.querySelectorAll(".pt-screen.pt-under").forEach(function (u) { u.remove(); });
        }, mode === "push" ? 380 : 240);
      }
      curEl = scr; finish(s, id);
    }
    function finish(s, id) {
      cur = id;
      if (!s.tab && !s.overlay) { setTimeout(function () { if (!byId[cur].tab) tabbar.classList.remove("on"); }, 380); }
      else if (s.tab) setTabbar(s);
      where.textContent = s.label;
      root.querySelector(".pt-back").disabled = !stack.length;
      if (s.auto) timers.push(setTimeout(function () { if (cur === id) nav(s.auto[1], "auto"); }, s.auto[0]));
    }
    function restart() {
      clearTimers(); stack = []; state = {}; cur = null;
      vp.querySelectorAll(".pt-screen").forEach(function (n) { n.remove(); });
      tabbar.classList.remove("on"); toastEl.classList.remove("on");
      curEl = null; show(flow.start, "none", 0);
    }

    root.querySelector(".pt-back").addEventListener("click", back);
    root.querySelector(".pt-restart").addEventListener("click", restart);
    hintsBtn.addEventListener("click", function () {
      var on = root.classList.toggle("pt-show-hints"); hintsBtn.setAttribute("aria-pressed", on);
      hintsBtn.textContent = on ? "Hide hotspots" : "Show hotspots";
    });
    vp.addEventListener("keydown", function (e) {
      if (/INPUT|SELECT/.test(e.target.tagName)) return;
      if (e.key === "Escape" || e.key === "Backspace" || e.key === "ArrowLeft") { e.preventDefault(); back(); }
    });
    var sx = null, sy = null;
    vp.addEventListener("touchstart", function (e) { var t = e.touches[0], r = vp.getBoundingClientRect();
      sx = (t.clientX - r.left < 30) ? t.clientX : null; sy = t.clientY; }, { passive: true });
    vp.addEventListener("touchend", function (e) { if (sx == null) return; var t = e.changedTouches[0];
      if (t.clientX - sx > 60 && Math.abs(t.clientY - sy) < 60) back(); sx = null; }, { passive: true });
    restart();
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll(".proto[data-proto]"), build); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
