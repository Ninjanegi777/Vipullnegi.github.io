/* Click-to-zoom viewer for diagrams.
   Usage: put class="zoomable" on an <img>. Clicking (or Enter/Space) opens it full screen.
   Zoom: mouse wheel (at cursor), pinch, +/− buttons or keys, double-click toggles 2×.
   Pan: drag. Close: Esc, × button, or click the dark background. "0" resets. */
(function () {
  var css =
    ".zoomable{cursor:zoom-in}" +
    ".zl{position:fixed;inset:0;z-index:2000;background:rgba(10,14,22,.92);display:flex;flex-direction:column;opacity:0;transition:opacity .2s;touch-action:none}" +
    ".zl.is-open{opacity:1}" +
    ".zl-stage{position:relative;flex:1;overflow:hidden;cursor:grab}" +
    ".zl-stage.is-drag{cursor:grabbing}" +
    ".zl-img{position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;user-select:none;-webkit-user-drag:none;background:#fff;box-shadow:0 10px 40px rgba(0,0,0,.4)}" +
    ".zl-bar{display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;flex-wrap:wrap}" +
    ".zl-bar button{min-width:44px;height:44px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer}" +
    ".zl-bar button:hover{background:rgba(255,255,255,.2)}" +
    ".zl-bar button:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
    ".zl-pct{min-width:64px;text-align:center;color:#fff;font:500 14px system-ui,sans-serif}" +
    ".zl-hint{color:rgba(255,255,255,.65);font:13px system-ui,sans-serif;width:100%;text-align:center}" +
    /* 90s look */
    ".zl--95{background:rgba(0,128,128,.94)}" +
    ".zl--95 .zl-bar{background:#c0c0c0;border-top:2px solid #fff}" +
    ".zl--95 .zl-bar button{border-radius:0;background:#c0c0c0;color:#000;border:2px solid;border-color:#fff #404040 #404040 #fff;box-shadow:1px 1px 0 #000;font:700 14px Arial,sans-serif}" +
    ".zl--95 .zl-bar button:active{border-color:#404040 #fff #fff #404040;box-shadow:none}" +
    ".zl--95 .zl-pct,.zl--95 .zl-hint{color:#000;font-family:'Courier New',monospace}" +
    "@media (prefers-reduced-motion:reduce){.zl{transition:none}}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  var retro = /\/95\//.test(location.pathname);

  function open(src, alt, returnFocus) {
    var box = document.createElement("div");
    box.className = "zl" + (retro ? " zl--95" : "");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", alt || "Enlarged image");
    box.innerHTML =
      '<div class="zl-stage"><img class="zl-img" alt=""></div>' +
      '<div class="zl-bar">' +
      '<button type="button" data-a="out" aria-label="Zoom out">−</button>' +
      '<span class="zl-pct" aria-live="polite"></span>' +
      '<button type="button" data-a="in" aria-label="Zoom in">+</button>' +
      '<button type="button" data-a="fit">Fit</button>' +
      '<button type="button" data-a="close" aria-label="Close">×</button>' +
      '<span class="zl-hint">Scroll or pinch to zoom · drag to move · Esc to close</span>' +
      "</div>";
    document.body.appendChild(box);
    var prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    var stage = box.querySelector(".zl-stage");
    var img = box.querySelector(".zl-img");
    var pct = box.querySelector(".zl-pct");
    img.alt = alt || "";
    var s = 1, x = 0, y = 0, fit = 1, MAXS = 4;

    function apply() {
      img.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ")";
      pct.textContent = Math.round((s / fit) * 100) + "%";
    }
    function clampPan() {
      var W = stage.clientWidth, H = stage.clientHeight;
      var w = img.naturalWidth * s, h = img.naturalHeight * s;
      x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x));
      y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, y));
    }
    function fitView() {
      var W = stage.clientWidth, H = stage.clientHeight;
      fit = Math.min((W - 32) / img.naturalWidth, (H - 32) / img.naturalHeight);
      s = fit;
      clampPan();
      apply();
    }
    function zoomAt(f, cx, cy) {
      var ns = Math.max(fit, Math.min(fit * MAXS * 2, s * f));
      if (cx == null) { cx = stage.clientWidth / 2; cy = stage.clientHeight / 2; }
      x = cx - (cx - x) * (ns / s);
      y = cy - (cy - y) * (ns / s);
      s = ns;
      clampPan();
      apply();
    }

    img.onload = function () { fitView(); };
    img.src = src;
    if (img.complete && img.naturalWidth) fitView();
    requestAnimationFrame(function () { box.classList.add("is-open"); });

    stage.addEventListener("wheel", function (e) {
      e.preventDefault();
      var r = stage.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });

    var pts = new Map(), startDist = 0, startS = 1, last = null, moved = false;
    stage.addEventListener("pointerdown", function (e) {
      stage.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = false;
      if (pts.size === 2) {
        var p = Array.from(pts.values());
        startDist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        startS = s;
      } else {
        last = { x: e.clientX, y: e.clientY };
        stage.classList.add("is-drag");
      }
    });
    stage.addEventListener("pointermove", function (e) {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        var p = Array.from(pts.values()), r = stage.getBoundingClientRect();
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        zoomAt((startS * d / startDist) / s, (p[0].x + p[1].x) / 2 - r.left, (p[0].y + p[1].y) / 2 - r.top);
        moved = true;
      } else if (last) {
        var dx = e.clientX - last.x, dy = e.clientY - last.y;
        if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
        x += dx; y += dy; last = { x: e.clientX, y: e.clientY };
        clampPan(); apply();
      }
    });
    function up(e) {
      pts.delete(e.pointerId);
      if (pts.size < 2) startDist = 0;
      if (pts.size === 0) {
        stage.classList.remove("is-drag");
        // a plain click on the dark background (not the picture) closes
        if (!moved && e.target === stage) close();
        last = null;
      }
    }
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("dblclick", function (e) {
      var r = stage.getBoundingClientRect();
      if (s > fit * 1.05) fitView(); else zoomAt(2, e.clientX - r.left, e.clientY - r.top);
    });

    box.querySelector(".zl-bar").addEventListener("click", function (e) {
      var a = e.target.closest("button");
      if (!a) return;
      var k = a.getAttribute("data-a");
      if (k === "in") zoomAt(1.4);
      else if (k === "out") zoomAt(1 / 1.4);
      else if (k === "fit") fitView();
      else if (k === "close") close();
    });
    function key(e) {
      if (e.key === "Escape") close();
      else if (e.key === "+" || e.key === "=") zoomAt(1.4);
      else if (e.key === "-") zoomAt(1 / 1.4);
      else if (e.key === "0") fitView();
      else if (e.key === "Tab") { // keep focus inside the viewer
        var b = box.querySelectorAll("button"), f = b[0], l = b[b.length - 1];
        if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); }
        else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); }
      }
    }
    document.addEventListener("keydown", key);
    function onResize() { var was = s / fit; fitView(); if (was > 1.01) zoomAt(was); }
    window.addEventListener("resize", onResize);
    box.querySelector('[data-a="close"]').focus();

    function close() {
      document.removeEventListener("keydown", key);
      window.removeEventListener("resize", onResize);
      document.documentElement.style.overflow = prevOverflow;
      box.remove();
      if (returnFocus) returnFocus.focus();
    }
  }

  window.vnZoom = function (src, alt, from) { open(src, alt, from); };
  function init() {
    document.querySelectorAll("img.zoomable").forEach(function (im) {
      im.setAttribute("tabindex", "0");
      im.setAttribute("role", "button");
      im.setAttribute("aria-label", (im.alt ? im.alt + ". " : "") + "Click to enlarge and zoom");
      var go = function () { open(im.currentSrc || im.src, im.alt, im); };
      im.addEventListener("click", go);
      im.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
