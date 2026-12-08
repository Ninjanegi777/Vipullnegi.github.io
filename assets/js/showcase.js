/* Showcase viewer: one large screen + a row of thumbnails.
   Markup: <div class="showcase"> … <figure class="sc-main"><img class="zoomable">…<figcaption>
           <div class="sc-thumbs"><button data-src data-alt data-t data-c>…</button>…</div></div>
   Click a thumbnail (or use ‹ › / arrow keys) to swap the large screen. The large screen
   is .zoomable, so assets/js/zoom.js opens it full screen on click.
   Feature notes: a thumbnail can carry data-notes='[{"x":30.9,"y":29,"t":"…"}]' (x/y in % of the
   screenshot). Each note becomes a pin on the large screen; clicking it opens the note beside it.
   Linked viewers: showcases with the same data-sync="name" follow each other. Thumbnails with the
   same data-pair="key" are treated as the same screen (e.g. a rough sketch and its digital wireframe). */
(function () {
  function setup(sc) {
    var img = sc.querySelector(".sc-main img");
    var title = sc.querySelector(".sc-title");
    var text = sc.querySelector(".sc-text");
    var count = sc.querySelector(".sc-count");
    var thumbs = Array.prototype.slice.call(sc.querySelectorAll(".sc-thumbs button"));
    var cur = 0;

    var stage = sc.querySelector(".sc-stage");
    // Phone layout: the image sits in a scrollable .sc-screen; pins belong to the image, so they live there.
    var screen = sc.querySelector(".sc-screen");
    var pinHost = screen || stage;
    var scrollHint = sc.querySelector(".sc-scroll");
    function checkTall() {
      if (!screen || !scrollHint) return;
      var tall = img.naturalHeight && (img.clientHeight > screen.clientHeight + 8);
      scrollHint.hidden = !tall;
      screen.classList.toggle("is-tall", !!tall);
    }
    img.addEventListener("load", checkTall);
    window.addEventListener("resize", checkTall);
    var hint = sc.querySelector(".sc-hint");
    var openPin = null;
    function closeNote() {
      if (!openPin) return;
      openPin.btn.classList.remove("is-open");
      openPin.btn.setAttribute("aria-expanded", "false");
      openPin.pop.remove();
      openPin = null;
    }
    function renderPins(list) {
      closeNote();
      pinHost.querySelectorAll(".sc-pin").forEach(function (n) { n.remove(); });
      if (hint) hint.hidden = !list.length;
      list.forEach(function (n, k) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "sc-pin";
        b.style.left = n.x + "%";
        b.style.top = n.y + "%";
        b.setAttribute("aria-label", "Feature note " + (k + 1));
        b.setAttribute("aria-expanded", "false");
        b.innerHTML = '<span aria-hidden="true">+</span>';
        b.addEventListener("click", function (e) {
          e.stopPropagation();
          var same = openPin && openPin.btn === b;
          closeNote();
          if (same) return;
          var pop = document.createElement("div");
          pop.className = "sc-note" + (n.x > 55 ? " is-left" : "") + (n.y > 55 ? " is-up" : "");
          pop.setAttribute("role", "note");
          pop.style.left = n.x + "%";
          pop.style.top = n.y + "%";
          pop.innerHTML = '<button type="button" class="sc-note-x" aria-label="Close note">×</button><p></p>';
          pop.querySelector("p").textContent = n.t;
          pop.querySelector(".sc-note-x").addEventListener("click", function (ev) { ev.stopPropagation(); closeNote(); b.focus(); });
          pop.addEventListener("click", function (ev) { ev.stopPropagation(); });
          pinHost.appendChild(pop);
          b.classList.add("is-open");
          b.setAttribute("aria-expanded", "true");
          openPin = { btn: b, pop: pop };
        });
        pinHost.appendChild(b);
      });
    }
    document.addEventListener("click", function (e) { if (openPin && !stage.contains(e.target)) closeNote(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openPin && !document.querySelector(".zl")) { var b = openPin.btn; closeNote(); b.focus(); } });

    function show(i, focus) {
      cur = (i + thumbs.length) % thumbs.length;
      var b = thumbs[cur];
      img.src = b.getAttribute("data-src");
      if (screen) screen.scrollTop = 0;
      checkTall();
      img.alt = b.getAttribute("data-alt");
      img.setAttribute("aria-label", img.alt + ". Click to enlarge and zoom");
      title.textContent = b.getAttribute("data-t");
      text.textContent = b.getAttribute("data-c");
      if (count) count.textContent = (cur + 1) + " / " + thumbs.length;
      var notes = [];
      try { notes = JSON.parse(b.getAttribute("data-notes") || "[]"); } catch (e) {}
      renderPins(notes);
      thumbs.forEach(function (t, j) {
        t.classList.toggle("is-on", j === cur);
        t.setAttribute("aria-selected", j === cur ? "true" : "false");
        t.tabIndex = j === cur ? 0 : -1;
      });
      if (focus) thumbs[cur].focus();
      if (!quiet && sc.dataset.sync) {
        var key = b.getAttribute("data-pair");
        document.querySelectorAll('[data-sync="' + sc.dataset.sync + '"]').forEach(function (o) {
          if (o !== sc && o._showPair) o._showPair(key);
        });
      }
      quiet = false;
    }
    var quiet = false;
    sc._showPair = function (key) {
      for (var j = 0; j < thumbs.length; j++) {
        if (thumbs[j].getAttribute("data-pair") === key) {
          if (j !== cur) { quiet = true; show(j); }
          return;
        }
      }
    };

    thumbs.forEach(function (b, i) {
      b.addEventListener("click", function () { show(i); });
      b.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); show(cur + 1, true); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); show(cur - 1, true); }
      });
    });
    var prev = sc.querySelector(".sc-prev"), next = sc.querySelector(".sc-next");
    if (prev) prev.addEventListener("click", function () { show(cur - 1); });
    if (next) next.addEventListener("click", function () { show(cur + 1); });
    quiet = true;
    show(0);
  }
  function init() { document.querySelectorAll(".showcase").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
