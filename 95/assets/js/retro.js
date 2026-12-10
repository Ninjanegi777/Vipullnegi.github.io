/* ==========================================================================
   VIPUL 95 — scripts for the 90s version
   - SITE: name, email, links (keep in step with assets/js/main.js)
   - Builds the top menu bar, the yellow "Let's talk!" footer and the taskbar.
   - Pages in 95/work/ set <body data-root="../"> so links resolve.
   - data-page marks the current nav item; data-task is the taskbar label.
   ========================================================================== */

const SITE = {
  name: "Vipul Negi",
  email: "vipul1negi@gmail.com",
  resume: "https://drive.google.com/file/d/1iauAGseeMoaIC74NTz6H7hw4zyhPWUAh/view?usp=sharing",
  linkedin: "https://www.linkedin.com/in/vipul-negi19/",
  instagram: "https://www.instagram.com/",
  nav: [
    { label: "My Work", href: "index.html#work" },
    { label: "About Me", href: "about.html" },
    { label: "Contact", href: "contact.html" },
  ],
};

const ROOT = document.body.dataset.root || "";
const PAGE = document.body.dataset.page || "";
const TASK = document.body.dataset.task || "WELCOME.EXE";

const logoMark = (s = 32) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true" shape-rendering="crispEdges"><rect x="1" y="1" width="30" height="30" fill="#000080"/><path d="M1 1h30v2H3v28H1z" fill="#4f6fd6"/><path d="M8 8h5v4h2v4h2v4h2v-4h2v-4h2V8h5v4h-2v4h-2v4h-2v4h-2v4h-6v-4h-2v-4h-2v-4h-2v-4H8z" fill="#00b3b3"/><path d="M6 6h5v4h2v4h2v4h2v-4h2v-4h2V6h5v4h-2v4h-2v4h-2v4h-2v4h-6v-4h-2v-4h-2v-4H8v-4H6z" fill="#ffeb3b"/></svg>`;

/* ---------- Top menu bar ---------- */
function renderTopbar() {
  const el = document.getElementById("site-header");
  if (!el) return;
  el.className = "topbar";
  const links = SITE.nav
    .map((n) => {
      const cur = !n.href.includes("#") && n.href === PAGE ? ' aria-current="page"' : "";
      return `<a class="btn" href="${ROOT}${n.href}"${cur}>${n.label}</a>`;
    })
    .join("");
  el.innerHTML = `
    <div class="wrap">
      <a class="logo95" href="${ROOT}index.html" aria-label="${SITE.name}, home">${logoMark()}<span>VIPUL.EXE</span></a>
      <nav class="topnav" aria-label="Main">${links}<a class="btn btn--yellow" href="${SITE.resume}" target="_blank" rel="noopener">Resume.pdf</a></nav>
    </div>`;
}

/* ---------- Footer ---------- */
function renderFooter() {
  const el = document.getElementById("site-footer");
  if (!el) return;
  el.innerHTML = `
    <footer class="foot95" id="contact">
      <div class="tape" aria-hidden="true"></div>
      <div class="wrap">
        <p class="prompt">&gt; got a complex product? let's make it enjoyable<span class="blink">_</span></p>
        <h2>Let's<br><span>talk!</span></h2>
        <div class="foot-links">
          <a class="btn" href="mailto:${SITE.email}">✉ ${SITE.email} <span aria-hidden="true">▸</span></a>
          <a class="btn" href="${SITE.linkedin}" target="_blank" rel="noopener">LinkedIn <span aria-hidden="true">▸</span></a>
          <a class="btn" href="${SITE.instagram}" target="_blank" rel="noopener">Instagram <span aria-hidden="true">▸</span></a>
          <a class="btn" href="${ROOT}contact.html">Send a message <span aria-hidden="true">▸</span></a>
        </div>
        <div class="buttons88">
          <span class="b88" style="background:#000080;color:#fff">MADE WITH<br>NOTEPAD</span>
          <span class="b88" style="background:#39ff14">Y2K<br>COMPLIANT</span>
          <span class="b88" style="background:#c2185b;color:#fff">HUMAN<br>CENTRED</span>
          <span class="b88" style="background:#fff">BEST VIEWED<br>ON ANY SCREEN</span>
          <span style="flex:1"></span>
          <a class="btn" href="#top">▲ Back to top</a>
        </div>
        <small>© ${new Date().getFullYear()} ${SITE.name} · Product &amp; UX Designer · Ireland</small>
      </div>
    </footer>`;
}

/* ---------- Games: loaded on first use (Start menu › Games, and the Mines desktop icon) ----------
   Mines lives in mines95.js; Solitaire, Snake and Bug Hunt in games95.js. */
function loadScript(file, done) {
  const v = (document.querySelector('script[src*="retro.js"]')?.src.match(/\?v=[^&]+/) || [""])[0];
  const sc = document.createElement("script");
  sc.src = `${ROOT}assets/js/${file}${v}`;
  sc.onload = done;
  document.head.appendChild(sc);
}
function openGame(name) {
  if (name === "mines") {
    if (window.openMines) window.openMines(); else loadScript("mines95.js", () => window.openMines && window.openMines());
  } else if (window.openGame95) window.openGame95(name);
  else loadScript("games95.js", () => window.openGame95 && window.openGame95(name));
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-open-game], [data-open-mines]");
  if (t) { e.preventDefault(); openGame(t.dataset.openGame || "mines"); }
});

/* ---------- Taskbar + Start menu + clock ---------- */
function renderTaskbar() {
  const bar = document.createElement("div");
  bar.className = "taskbar";
  bar.innerHTML = `
    <button type="button" class="btn start" id="start-btn" aria-expanded="false" aria-controls="start-menu">${logoMark(20)} Start</button>
    <span class="sunken task-tab">${TASK}</span>
    <span class="task-spacer"></span>
    <span id="mode-switch-slot"></span>
    <span class="sunken clock" id="clock" aria-label="Current time"></span>`;
  const menu = document.createElement("div");
  menu.className = "win startmenu";
  menu.id = "start-menu";
  menu.hidden = true;
  menu.innerHTML = `
    <div class="side"><span>VIPUL 95</span></div>
    <ul>
      <li><a href="${ROOT}index.html">🏠 Home</a></li>
      <li><a href="${ROOT}index.html#work">📁 My Work</a></li>
      <li><a href="${ROOT}about.html">🖥️ About Me</a></li>
      <li><a href="${ROOT}contact.html">✉️ Contact</a></li>
      <li><a href="${SITE.resume}" target="_blank" rel="noopener">📄 Resume.pdf</a></li>
      <li><hr></li>
      <li class="has-sub"><button type="button" class="sub-toggle" aria-expanded="false" aria-controls="games-menu">🎮 Games <span class="sub-arrow" aria-hidden="true">▸</span></button>
        <ul class="win submenu" id="games-menu" hidden>
          <li><button type="button" data-open-game="mines">💣 Mines</button></li>
          <li><button type="button" data-open-game="solitaire">🂡 Solitaire</button></li>
          <li><button type="button" data-open-game="snake">🐍 Snake</button></li>
          <li><button type="button" data-open-game="bughunt">🐞 Bug Hunt</button></li>
        </ul></li>
      <li><hr></li>
      <li><a href="#top">⏻ Shut Down…</a></li>
    </ul>`;
  document.body.append(menu, bar);

  const btn = bar.querySelector("#start-btn");
  const setOpen = (open) => {
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", open);
    if (!open) { const sb = menu.querySelector(".submenu"); if (sb) { sb.hidden = true; menu.querySelector(".sub-toggle").setAttribute("aria-expanded", "false"); } }
    if (open) menu.querySelector("a").focus();
  };
  btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(menu.hidden); });
  document.addEventListener("click", (e) => { if (!menu.hidden && !menu.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setOpen(false); btn.focus(); } });
  menu.querySelectorAll("a, button:not(.sub-toggle)").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  const subBtn = menu.querySelector(".sub-toggle"), sub = menu.querySelector(".submenu"), subLi = menu.querySelector(".has-sub");
  const setSub = (open) => { sub.hidden = !open; subBtn.setAttribute("aria-expanded", open); };
  const hoverable = window.matchMedia("(hover: hover)").matches;
  // with a mouse, hovering already opens the folder, so a click must not close it again
  subBtn.addEventListener("click", (e) => { e.stopPropagation(); setSub(hoverable ? true : sub.hidden); if (!sub.hidden && e.detail === 0) sub.querySelector("button").focus(); });
  if (hoverable) {
    let ht;
    subLi.addEventListener("mouseenter", () => { clearTimeout(ht); setSub(true); });
    subLi.addEventListener("mouseleave", () => { ht = setTimeout(() => setSub(false), 250); });
  }
  sub.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "Escape") { e.stopPropagation(); setSub(false); subBtn.focus(); } });
  subBtn.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { setSub(true); sub.querySelector("button").focus(); } });

  const clock = bar.querySelector("#clock");
  const tick = () => {
    const d = new Date();
    let h = d.getHours();
    const ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    clock.textContent = `${h}:${String(d.getMinutes()).padStart(2, "0")} ${ap}`;
  };
  tick();
  setInterval(tick, 15000);
}

/* ---------- Rotating phrases ---------- */
function initRotators() {
  document.querySelectorAll("[data-rotate]").forEach((el, i) => {
    const words = el.dataset.rotate.split("|").map((s) => s.trim());
    let n = 0;
    el.textContent = words[0];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setTimeout(() => {
      setInterval(() => {
        el.classList.add("is-out");
        setTimeout(() => { n = (n + 1) % words.length; el.textContent = words[n]; el.classList.remove("is-out"); }, 300);
      }, 2800);
    }, i * 500);
  });
}

/* ---------- Tabs (testimonials) ---------- */
function initTabs() {
  document.querySelectorAll("[data-tabs]").forEach((group) => {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const select = (tab) => tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!dir) return;
        e.preventDefault();
        const next = tabs[(i + dir + tabs.length) % tabs.length];
        select(next);
        next.focus();
      });
    });
  });
}

/* ---------- Case studies: table of contents ----------
   Clicking a link scrolls to its section and keeps correcting the landing spot
   while images above it finish loading (they change the page height mid-scroll). */
function initToc() {
  const links = [...document.querySelectorAll(".toc a")];
  if (!links.length) return;
  const map = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  let pinned = null; // while auto-scrolling, keep the clicked link highlighted
  const setActive = (id) => {
    links.forEach((a) => a.classList.remove("is-active"));
    map.get(id)?.classList.add("is-active");
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (pinned) return;
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: "-30% 0px -60% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let job = 0;
  const targetY = (el) => {
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    return Math.max(0, Math.min(max, Math.round(el.getBoundingClientRect().top + scrollY - margin)));
  };
  function goTo(id, smooth) {
    const el = document.getElementById(id);
    if (!el) return;
    const me = ++job, start = performance.now();
    pinned = id; setActive(id);
    // start loading the images on the way, so the page settles sooner
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
      if (img.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) img.loading = "eager";
    });
    let aim = targetY(el), lastY = -1, still = 0;
    window.scrollTo({ top: aim, behavior: smooth && !reduce ? "smooth" : "auto" });
    const cancel = () => { if (job === me) { job++; pinned = null; } stop(); };
    const stop = () => ["wheel", "touchstart", "keydown", "mousedown"].forEach((t) => removeEventListener(t, cancel, true));
    ["wheel", "touchstart", "keydown", "mousedown"].forEach((t) => addEventListener(t, cancel, { capture: true, passive: true }));
    (function tick() {
      if (job !== me) return;
      const now = targetY(el), y = Math.round(scrollY);
      const moving = Math.abs(y - lastY) > 1; lastY = y;
      if (now !== aim) { // the section moved (images loaded): re-aim
        aim = now;
        window.scrollTo({ top: aim, behavior: moving && smooth && !reduce ? "smooth" : "auto" });
        still = 0;
      } else if (!moving && Math.abs(y - aim) > 2) {
        window.scrollTo({ top: aim, behavior: "auto" }); still = 0;
      } else if (!moving) still++;
      if (still >= 4 || performance.now() - start > 4000) { pinned = null; stop(); return; }
      setTimeout(tick, 120);
    })();
  }
  links.forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href").slice(1);
    if (!document.getElementById(id)) return;
    e.preventDefault();
    if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    goTo(id, true);
  }));
  // arriving with #section (deep links, back/forward): land on it once things load
  const fromHash = () => { const id = decodeURIComponent(location.hash.slice(1)); if (id && document.getElementById(id)) goTo(id, false); };
  addEventListener("popstate", fromHash);
  if (location.hash) { fromHash(); addEventListener("load", fromHash, { once: true }); }
}

/* ---------- Image lightbox ---------- */
function initLightbox() {
  const imgs = document.querySelectorAll(".gallery img, .cs-cover img");
  if (!imgs.length) return;
  const box = document.createElement("div");
  box.className = "lightbox";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Image preview");
  box.innerHTML = "<img alt=''>";
  document.body.appendChild(box);
  const big = box.querySelector("img");
  const close = () => { box.hidden = true; document.body.style.overflow = ""; };
  imgs.forEach((img) => img.addEventListener("click", () => {
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    box.hidden = false;
    document.body.style.overflow = "hidden";
  }));
  box.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) close(); });
}

/* ---------- Contact form (mailto by default, or data-endpoint for Formspree) ---------- */
function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const status = form.querySelector("[data-status]");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    const endpoint = form.dataset.endpoint;
    if (endpoint) {
      status.textContent = "Sending… please wait";
      try {
        const res = await fetch(endpoint, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) });
        if (!res.ok) throw new Error();
        form.reset();
        status.textContent = "Message sent! I'll get back to you soon.";
      } catch {
        status.textContent = `Error: something went wrong. Please email me at ${SITE.email}.`;
      }
      return;
    }
    const subject = encodeURIComponent(`Hello from ${data.name}`);
    const body = encodeURIComponent(`${data.message}\n\n— ${data.name} (${data.email})`);
    window.location.href = `mailto:${SITE.email}?subject=${subject}&body=${body}`;
    status.textContent = "Your email app should open with the message ready to send.";
  });
}

renderTopbar();
renderFooter();
renderTaskbar();
initRotators();
initTabs();
initToc();
initLightbox();
initContactForm();
