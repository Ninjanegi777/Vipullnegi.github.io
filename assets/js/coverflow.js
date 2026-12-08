/* Coverflow: one phone in focus, its neighbours fanned out behind it.
   Markup: <div class="cf" data-sync="name">
             <div class="cf-groups"><button class="cf-chip" data-group="…">…</button>…</div>
             <div class="cf-stage"><button class="cf-item" data-group data-src data-alt data-t data-c
                                           [data-notes] [data-pair]></button>…</div>
             <div class="cf-bar"><button class="cf-prev"/><span class="cf-count"/><button class="cf-next"/></div>
             <p class="cf-cap"><span class="cf-group"/><strong class="cf-title"/><span class="cf-text"/><span class="cf-hint"/></p>
           </div>
   - Click a side phone, use ‹ ›, the arrow keys or swipe to move; the group chips jump to a part.
   - The phone in front scrolls if the screen is tall, shows its feature-note pins (data-notes, % of
     the screenshot) and opens the zoom viewer (assets/js/zoom.js) when clicked.
   - data-sync links it to image viewers with the same name (see showcase.js): picking a wireframe
     brings the matching screen (same data-pair) to the front, and the other way round. */
(function () {
  "use strict";
  function setup(cf) {
    var stage = cf.querySelector(".cf-stage");
    var items = Array.prototype.slice.call(cf.querySelectorAll(".cf-item"));
    var chips = Array.prototype.slice.call(cf.querySelectorAll(".cf-chip"));
    var count = cf.querySelector(".cf-count"), title = cf.querySelector(".cf-title");
    var text = cf.querySelector(".cf-text"), groupEl = cf.querySelector(".cf-group"), hint = cf.querySelector(".cf-hint");
    var cur = 0, quiet = false, openNote = null;

    // build each phone
    items.forEach(function (b, i) {
      b.setAttribute("aria-label", b.getAttribute("data-alt"));
      b.innerHTML = '<span class="cf-screen"><img alt="" loading="' + (i < 4 ? "eager" : "lazy") + '" draggable="false"></span>';
      b.querySelector("img").src = b.getAttribute("data-src");
      b.addEventListener("click", function (e) {
        if (i !== cur) { show(i); return; }
        if (e.target.closest(".sc-pin, .sc-note")) return;
        if (window.vnZoom) window.vnZoom(b.getAttribute("data-src"), b.getAttribute("data-alt"), b);
      });
    });

    function layout() {
      var w = stage.clientWidth;
      var step = Math.min(190, Math.max(70, w * 0.3));
      items.forEach(function (b, i) {
        var o = i - cur, a = Math.abs(o);
        var scale = a === 0 ? 1 : a === 1 ? 0.8 : a === 2 ? 0.64 : 0.52;
        var x = o === 0 ? 0 : Math.sign(o) * (step * Math.min(a, 1) + step * 0.62 * Math.max(0, a - 1));
        b.style.transform = "translate(-50%, 0) translateX(" + x + "px) scale(" + scale + ") rotateY(" + (o === 0 ? 0 : o > 0 ? -18 : 18) + "deg)";
        b.style.zIndex = 50 - a;
        b.style.opacity = a > 3 ? 0 : a === 0 ? 1 : a === 1 ? 0.75 : 0.45;
        b.style.pointerEvents = a > 3 ? "none" : "";
        b.classList.toggle("is-front", a === 0);
        b.tabIndex = a === 0 ? 0 : -1;
        b.setAttribute("aria-hidden", a > 3 ? "true" : "false");
      });
    }

    function closeNote() {
      if (!openNote) return;
      openNote.btn.classList.remove("is-open"); openNote.btn.setAttribute("aria-expanded", "false");
      openNote.pop.remove(); openNote = null;
    }
    function pins(b) {
      closeNote();
      cf.querySelectorAll(".cf .sc-pin").forEach(function (n) { n.remove(); });
      var list = [];
      try { list = JSON.parse(b.getAttribute("data-notes") || "[]"); } catch (e) {}
      if (hint) hint.hidden = !list.length;
      var host = b.querySelector(".cf-screen");
      list.forEach(function (n, k) {
        var p = document.createElement("span");
        p.className = "sc-pin"; p.setAttribute("role", "button"); p.tabIndex = 0;
        p.style.left = n.x + "%"; p.style.top = n.y + "%";
        p.setAttribute("aria-label", "Feature note " + (k + 1)); p.setAttribute("aria-expanded", "false");
        p.innerHTML = '<span aria-hidden="true">+</span>';
        var open = function (e) {
          e.stopPropagation(); e.preventDefault();
          var same = openNote && openNote.btn === p; closeNote(); if (same) return;
          var pop = document.createElement("span");
          pop.className = "sc-note" + (n.x > 55 ? " is-left" : "") + (n.y > 55 ? " is-up" : "");
          pop.setAttribute("role", "note"); pop.style.left = n.x + "%"; pop.style.top = n.y + "%";
          pop.innerHTML = '<span class="sc-note-x" role="button" tabindex="0" aria-label="Close note">×</span><span class="sc-note-t"></span>';
          pop.querySelector(".sc-note-t").textContent = n.t;
          pop.querySelector(".sc-note-x").addEventListener("click", function (ev) { ev.stopPropagation(); closeNote(); p.focus(); });
          pop.addEventListener("click", function (ev) { ev.stopPropagation(); });
          host.appendChild(pop); p.classList.add("is-open"); p.setAttribute("aria-expanded", "true");
          openNote = { btn: p, pop: pop };
        };
        p.addEventListener("click", open);
        p.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") open(e); });
        host.appendChild(p);
      });
    }

    function show(i) {
      cur = Math.max(0, Math.min(items.length - 1, i));
      var b = items[cur];
      items.forEach(function (o) { o.querySelector(".cf-screen").scrollTop = 0; });
      layout(); pins(b);
      count.textContent = (cur + 1) + " / " + items.length;
      title.textContent = b.getAttribute("data-t");
      text.textContent = b.getAttribute("data-c");
      var g = b.getAttribute("data-group");
      groupEl.textContent = g;
      chips.forEach(function (c) { var on = c.getAttribute("data-group") === g; c.classList.toggle("is-on", on); c.setAttribute("aria-pressed", on); });
      cf.querySelector(".cf-prev").disabled = cur === 0;
      cf.querySelector(".cf-next").disabled = cur === items.length - 1;
      if (!quiet && cf.dataset.sync) {
        var key = b.getAttribute("data-pair");
        document.querySelectorAll('[data-sync="' + cf.dataset.sync + '"]').forEach(function (o) {
          if (o !== cf && o._showPair) o._showPair(key);
        });
      }
      quiet = false;
    }
    cf._showPair = function (key) {
      for (var j = 0; j < items.length; j++) {
        if (items[j].getAttribute("data-pair") === key) { if (j !== cur) { quiet = true; show(j); } return; }
      }
    };

    cf.querySelector(".cf-prev").addEventListener("click", function () { show(cur - 1); });
    cf.querySelector(".cf-next").addEventListener("click", function () { show(cur + 1); });
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        var g = c.getAttribute("data-group");
        for (var j = 0; j < items.length; j++) if (items[j].getAttribute("data-group") === g) { show(j); break; }
      });
    });
    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); show(cur + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); show(cur - 1); }
      else if (e.key === "Escape") closeNote();
    });
    document.addEventListener("click", function (e) { if (openNote && !openNote.pop.contains(e.target)) closeNote(); });
    // swipe (ignored when scrolling a tall screen vertically)
    var sx = null, sy = null;
    stage.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (sx == null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    window.addEventListener("resize", layout);
    quiet = true; show(0);
  }
  function init() { document.querySelectorAll(".cf").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
