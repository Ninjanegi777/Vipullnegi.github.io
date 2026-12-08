/* ==========================================================================
   VIPUL 95 <-> Modern switch (shared by both versions)

   How it works
   - The 90s site lives in /95/, the modern site at the root. Every page has a
     twin at the same path:  about.html  <->  95/about.html
   - The visitor's choice is saved in localStorage ("siteMode") and kept until
     they press the switch again. First-time visitors get the 90s version.
   - Load this file in the <head> of every page, WITHOUT defer/async, so a
     visitor who chose the other version is redirected before the page paints.
   - The button goes into an element with id="mode-switch-slot" if the page
     has one (taskbar / header). Otherwise it floats bottom-right.
   ========================================================================== */
(function () {
  var KEY = "siteMode";
  var DEFAULT_MODE = "95"; // change to "modern" to make the modern site the default

  var script = document.currentScript;
  var src = script ? script.src : "";
  var ROOT = src.replace(/assets\/js\/switch\.js(\?.*)?$/, "");
  var here = location.href.split("#")[0].split("?")[0];
  var hash = location.hash || "";
  var rel = here.indexOf(ROOT) === 0 ? here.slice(ROOT.length) : "";
  if (rel === "" || /\/$/.test(rel)) rel += "index.html";

  var mode = /^95\//.test(rel) ? "95" : "modern";
  var twin = mode === "95" ? rel.replace(/^95\//, "") : "95/" + rel;
  var twinUrl = ROOT + twin + hash;

  function getSaved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function save(m) {
    try { localStorage.setItem(KEY, m); } catch (e) {}
  }

  // 0) Deep links: index.html#go-<page>[--<section>] opens that page (in the visitor's version).
  //    e.g. #go-lisha, #go-lisha--challenge, #go-about, #go-contact, #go-aita, #go-cox, #go-home.
  //    Used for preview links that should open on a specific page instead of the home page.
  var GO = { home: "index.html", about: "about.html", contact: "contact.html",
             lisha: "work/lisha.html", aita: "work/aita.html", cox: "work/cox-smb.html" };
  // (named deepLink, not "go": go() below is the function that switches versions)
  var deepLink = /^#go-([a-z]+)(?:--([a-z0-9-]+))?$/.exec(hash);
  if (deepLink && GO[deepLink[1]] && ROOT && /(^|\/)index\.html$/.test(rel)) {
    var want = getSavedEarly() || DEFAULT_MODE;
    location.replace(ROOT + (want === "95" ? "95/" : "") + GO[deepLink[1]] + (deepLink[2] ? "#" + deepLink[2] : ""));
    return;
  }
  function getSavedEarly() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }

  // 0b) Preview only (not the live github.io site): when the preview reloads after an edit, it
  //     always starts at index.html. Reopen the page and section that was last on screen instead.
  //     Only on a fresh load (no link click inside the site), and only for a recent visit.
  var RESUME = "previewResume";
  var PREVIEW = (function () {
    // only inside the Claude preview: the page is in a frame, and not on the live site or a local test server
    var framed; try { framed = window.top !== window.self; } catch (e) { framed = true; }
    return framed && !/(^|\.)vipuluxlab\.com$|\.github\.io$|^localhost$|^127\.0\.0\.1$/i.test(location.hostname);
  })();
  // window.name survives link clicks inside the same frame, but a reloaded preview starts with a fresh one
  var MARK = "vn-preview-frame";
  var freshFrame = window.name !== MARK;
  if (PREVIEW) { try { window.name = MARK; } catch (e) {} }
  if (PREVIEW && ROOT && freshFrame && !hash && /(^|\/)index\.html$/.test(rel)) {
    var last = null;
    try { last = JSON.parse(localStorage.getItem(RESUME) || "null"); } catch (e) {}
    if (last && last.rel && Date.now() - last.t < 6 * 3600 * 1000) {
      try { sessionStorage.setItem(RESUME + "Y", String(last.section ? -1 : last.y || 0)); } catch (e) {}
      if (last.rel !== rel) {
        location.replace(ROOT + last.rel + (last.section ? "#" + last.section : ""));
        return;
      }
    }
  }
  if (PREVIEW && ROOT) {
    // remember where we are (page + the case-study section at the top of the screen, or the scroll position)
    var remember = function () {
      var section = "";
      var secs = document.querySelectorAll(".cs-section[id]");
      for (var i = 0; i < secs.length; i++) { if (secs[i].getBoundingClientRect().top <= 140) section = secs[i].id; }
      try { localStorage.setItem(RESUME, JSON.stringify({ rel: rel, section: section, y: Math.round(scrollY), t: Date.now() })); } catch (e) {}
    };
    var rt = null;
    addEventListener("scroll", function () { clearTimeout(rt); rt = setTimeout(remember, 250); }, { passive: true });
    addEventListener("load", function () {
      // after a resume with no section to land on, put the scroll position back
      var y = null;
      try { y = sessionStorage.getItem(RESUME + "Y"); sessionStorage.removeItem(RESUME + "Y"); } catch (e) {}
      if (y !== null && +y > 0 && !location.hash) { scrollTo(0, +y); setTimeout(function () { scrollTo(0, +y); }, 400); }
      remember();
    });
  }

  // 1) Keep visitors in the version they picked.
  var wanted = getSaved() || DEFAULT_MODE;
  if (wanted !== mode && ROOT) {
    location.replace(twinUrl);
    return;
  }

  // 2) The switch button + transition.
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var css =
    ".ms-btn{display:inline-flex;align-items:center;gap:8px;cursor:pointer;font:inherit;white-space:nowrap}" +
    /* modern look: pill toggle (95 | Now), uses the modern site's colour tokens so dark mode works */
    ".ms-pill{min-height:44px;padding:0 4px;background:transparent;border:0;color:var(--ink-2,#3b4658);font-family:'Space Grotesk',system-ui,sans-serif;font-weight:600;font-size:13px;gap:8px}" +
    ".ms-pt{position:relative;display:block;width:44px;height:24px;border-radius:999px;background:var(--brand,#1e4b9a);transition:background .2s}" +
    ".ms-pt i{position:absolute;top:3px;left:23px;width:18px;height:18px;border-radius:50%;background:var(--surface,#fff);box-shadow:0 1px 2px rgba(0,0,0,.25);transition:left .2s cubic-bezier(.2,.7,.2,1)}" +
    ".ms-pill:hover .ms-pt{filter:brightness(1.08)}" +
    ".ms-pill.off .ms-pt{background:var(--muted,#6b7484)}" +
    ".ms-pill.off .ms-pt i{left:3px}" +
    /* 95 look: early-90s slide switch (95 | NOW) */
    ".ms-slide{min-height:40px;padding:0 4px;background:transparent;border:0;color:#000;font:700 12px Arial,Helvetica,sans-serif;gap:6px}" +
    ".ms-trk{position:relative;display:block;width:76px;height:26px;background:#808080;border:2px solid;border-color:#404040 #fff #fff #404040;box-sizing:border-box}" +
    ".ms-thumb{position:absolute;top:1px;left:1px;width:36px;height:20px;background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:3px;transition:left .16s steps(4)}" +
    ".ms-thumb i{display:block;width:2px;height:10px;background:#808080;border-right:1px solid #fff}" +
    ".ms-slide.on .ms-thumb{left:35px}" +
    ".ms-slide:hover .ms-thumb{background:#d4d0c8}" +
    ".ms-slide .ms-tl{letter-spacing:.5px}" +
    ".ms-btn:focus-visible{outline:3px solid #ffeb3b;outline-offset:2px}" +
    /* overlay */
    ".ms-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .25s ease}" +
    ".ms-overlay.on{opacity:1}" +
    ".ms-up{background:#008080}" +
    ".ms-down{background:#000;color:#39ff14;font-family:'VT323',monospace}" +
    ".ms-dialog{width:min(420px,88vw);background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;box-shadow:inset -1px -1px #808080,inset 1px 1px #dfdfdf;font-family:'Space Mono',monospace;color:#000}" +
    ".ms-dialog .ms-t{background:linear-gradient(90deg,#000080,#1084d0);color:#fff;padding:4px 8px;font-family:'VT323',monospace;font-size:20px}" +
    ".ms-dialog .ms-b{padding:20px;font-size:14px;line-height:1.5}" +
    ".ms-bar{margin-top:14px;height:22px;background:#fff;border:2px solid;border-color:#808080 #fff #fff #808080;padding:2px;box-sizing:border-box}" +
    ".ms-bar i{display:block;height:100%;width:0;background:repeating-linear-gradient(90deg,#000080 0 12px,transparent 12px 15px);transition:width 1s steps(14)}" +
    ".ms-crt{font-size:clamp(22px,4vw,34px);line-height:1.4;padding:24px;max-width:640px;width:100%}" +
    ".ms-crt .c{animation:msb 1s steps(2,start) infinite}" +
    "@keyframes msb{to{visibility:hidden}}" +
    ".ms-flash{position:fixed;inset:0;background:#fff;z-index:99998;animation:msf .6s ease-out forwards;pointer-events:none}" +
    "@keyframes msf{from{opacity:1}to{opacity:0}}";

  function addStyles() {
    var s = document.createElement("style");
    s.textContent = css;
    document.head.appendChild(s);
  }

  function makeButton(inSlot) {
    var b = document.createElement("button");
    b.type = "button";
    var target = mode === "95" ? "modern" : "95";
    var label = mode === "95" ? "Switch to the modern website" : "Switch to the 90s website";
    b.setAttribute("aria-label", label);
    b.title = label;
    if (mode === "95") {
      // Slide switch: knob sits on "95"; clicking slides it to "NOW", then switches.
      b.className = "ms-btn ms-slide" + (inSlot ? "" : " ms-float");
      b.setAttribute("role", "switch");
      b.setAttribute("aria-checked", "false");
      b.innerHTML =
        '<span class="ms-tl" aria-hidden="true">95</span>' +
        '<span class="ms-trk" aria-hidden="true"><span class="ms-thumb"><i></i><i></i><i></i></span></span>' +
        '<span class="ms-tl" aria-hidden="true">NOW</span>';
      b.addEventListener("click", function () {
        if (b.classList.contains("on")) return;
        b.classList.add("on");
        b.setAttribute("aria-checked", "true");
        setTimeout(function () { go(target); }, reduce ? 0 : 200);
      });
      return b;
    }
    // Pill toggle: knob sits on "Now"; clicking slides it to "95", then switches.
    b.className = "ms-btn ms-pill" + (inSlot ? "" : " ms-float");
    b.setAttribute("role", "switch");
    b.setAttribute("aria-checked", "true");
    b.innerHTML =
      '<span class="ms-tl" aria-hidden="true">95</span>' +
      '<span class="ms-pt" aria-hidden="true"><i></i></span>' +
      '<span class="ms-tl" aria-hidden="true">Now</span>';
    b.addEventListener("click", function () {
      if (b.classList.contains("off")) return;
      b.classList.add("off");
      b.setAttribute("aria-checked", "false");
      setTimeout(function () { go(target); }, reduce ? 0 : 220);
    });
    return b;
  }

  function go(target) {
    save(target);
    try { sessionStorage.setItem("msSwitched", "1"); } catch (e) {}
    if (reduce) { location.href = twinUrl; return; }

    var o = document.createElement("div");
    o.setAttribute("role", "status");
    o.setAttribute("aria-live", "polite");
    if (target === "modern") {
      o.className = "ms-overlay ms-up";
      o.innerHTML =
        '<div class="ms-dialog"><div class="ms-t">Setup Wizard</div><div class="ms-b">' +
        "Upgrading VIPUL 95 to VIPUL 2026…<br>Please do not turn off your computer." +
        '<div class="ms-bar"><i></i></div></div></div>';
    } else {
      o.className = "ms-overlay ms-down";
      o.innerHTML =
        '<div class="ms-crt">C:\\&gt; REBOOT /YEAR=1995<br>Loading VIPUL 95…<br>' +
        'Memory test: 640K OK<span class="c">_</span></div>';
    }
    document.body.appendChild(o);
    requestAnimationFrame(function () {
      o.classList.add("on");
      var bar = o.querySelector(".ms-bar i");
      if (bar) setTimeout(function () { bar.style.width = "100%"; }, 120);
    });
    setTimeout(function () { location.href = twinUrl; }, 1300);
  }

  function arrive() {
    // A quick flash when you land after switching, then restore scroll.
    var came = null;
    try { came = sessionStorage.getItem("msSwitched"); sessionStorage.removeItem("msSwitched"); } catch (e) {}
    if (came && !reduce) {
      var f = document.createElement("div");
      f.className = "ms-flash";
      document.body.appendChild(f);
      setTimeout(function () { f.remove(); }, 700);
    }
  }

  function mount() {
    addStyles();
    var slot = document.getElementById("mode-switch-slot");
    var btn = makeButton(!!slot);
    (slot || document.body).appendChild(btn);
    arrive();
  }

  // Header/taskbar slots are rendered by the page scripts, so wait for them.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(mount, 0); });
  } else {
    setTimeout(mount, 0);
  }

  // When the browser restores a page from its back/forward cache, re-check the choice.
  window.addEventListener("pageshow", function (e) {
    if (e.persisted && (getSaved() || DEFAULT_MODE) !== mode) location.replace(twinUrl);
  });
})();
