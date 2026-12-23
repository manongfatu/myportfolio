(function () {
  "use strict";
  var d = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var lerp = function (a, b, n) { return a + (b - a) * n; };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  function motionOff() {
    var m = d.getAttribute("data-motion");
    if (m === "off") return true;
    if (m === "on") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* ───────── Theme ───────── */
  var themeBtn = $("#theme-toggle");
  var metaTheme = $('meta[name="theme-color"]');
  function paintMeta() { if (metaTheme) metaTheme.setAttribute("content", d.getAttribute("data-theme") === "light" ? "#f3f0ea" : "#0f0e0d"); }
  paintMeta();
  themeBtn.addEventListener("click", function () {
    var next = d.getAttribute("data-theme") === "light" ? "dark" : "light";
    d.setAttribute("data-theme", next);
    store.set("theme", next);
    paintMeta();
    window.dispatchEvent(new Event("themeChanged"));
  });

  /* ───────── Motion toggle ───────── */
  var motionBtn = $("#motion-toggle");
  function paintMotion() {
    var off = motionOff();
    motionBtn.setAttribute("aria-pressed", off ? "true" : "false");
    motionBtn.title = off ? "Motion is reduced, click to enable" : "Reduce motion";
  }
  paintMotion();
  motionBtn.addEventListener("click", function () {
    var next = motionOff() ? "on" : "off";
    d.setAttribute("data-motion", next);
    store.set("motion", next);
    paintMotion();
    if (next === "off") { revealAll(); }
    window.dispatchEvent(new Event("motionChanged"));
  });

  /* ───────── Preloader ───────── */
  var pre = $("#preloader"), preCount = $("#pre-count"), preBar = $("#pre-bar");
  var introDone = false;
  function finishIntro() {
    if (introDone) return;
    introDone = true;
    pre.classList.add("done");
    d.classList.add("loaded");
    setTimeout(function () { pre.style.display = "none"; }, 1000);
    startCounters();
  }
  if (motionOff()) {
    pre.style.display = "none";
    introDone = true;
    d.classList.add("loaded");
  } else {
    var p = 0, startT = performance.now();
    (function tick(now) {
      var elapsed = now - startT;
      p = Math.min(100, Math.floor((elapsed / 1500) * 100));
      preCount.textContent = p;
      preBar.style.width = p + "%";
      if (p < 100) requestAnimationFrame(tick);
      else setTimeout(finishIntro, 250);
    })(startT);
    setTimeout(finishIntro, 3200); // safety net
  }

  /* ───────── Scroll reveal ───────── */
  var rvEls = $$(".rv");
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  rvEls.forEach(function (el) { io.observe(el); });
  function revealAll() { rvEls.forEach(function (el) { el.classList.add("in"); }); }
  if (motionOff()) revealAll();

  /* ───────── Counters ───────── */
  var countersStarted = false;
  function startCounters() {
    if (countersStarted) return;
    countersStarted = true;
    $$(".cnt").forEach(function (el) {
      var to = +el.getAttribute("data-to");
      if (motionOff()) { el.textContent = to; return; }
      var t0 = performance.now(), dur = 1600;
      el.textContent = "0";
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    });
  }
  if (motionOff()) startCounters();

  /* ───────── Nav: scrolled / hide-on-scroll / active link / progress ───────── */
  var nav = $("#nav"), progress = $("#progress");
  var lastY = 0;
  function onScroll() {
    var y = window.scrollY || 0;
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    progress.style.transform = "scaleX(" + Math.min(1, y / max) + ")";
    nav.classList.toggle("scrolled", y > 24);
    var menuOpen = $("#mob-menu").classList.contains("open");
    nav.classList.toggle("hide", !menuOpen && y > 500 && y > lastY + 6);
    if (y < lastY - 6 || y < 500) nav.classList.remove("hide");
    lastY = y;
    scrubStatement();
    scrubWorkflow();
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  var links = $$("#nav-links a");
  var secs = ["home", "video", "about", "services", "workflow", "portfolio", "contact"].map(function (id) { return document.getElementById(id); });
  var spy = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) {
        links.forEach(function (a) { a.setAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id ? "true" : "false"); });
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  secs.forEach(function (s) { if (s) spy.observe(s); });

  /* ───────── Mobile menu ───────── */
  var burger = $("#hamburger"), menu = $("#mob-menu"), burgerIcon = burger.querySelector(".i");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    burgerIcon.style.transition = "transform .4s";
    burgerIcon.style.transform = open ? "rotate(45deg)" : "none";
    document.body.style.overflow = open ? "hidden" : "";
    nav.classList.remove("hide");
  }
  burger.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
  $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  window.addEventListener("resize", function () { if (window.innerWidth > 1024 && menu.classList.contains("open")) setMenu(false); });

  /* ───────── Smooth anchor (account for fixed nav) ───────── */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (id.length < 2) return;
      var t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: motionOff() ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", id);
    });
  });

  /* ───────── Custom cursor (fine pointers only) ───────── */
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (fine) {
    var cur = $("#cursor"), ring = $("#cursor-ring"), lab = $("#cursor-label");
    var mx = -100, my = -100, rx = -100, ry = -100, shown = false;
    window.addEventListener("pointermove", function (e) {
      mx = e.clientX; my = e.clientY;
      if (!shown) { shown = true; rx = mx; ry = my; d.classList.add("has-cursor"); }
    }, { passive: true });
    d.addEventListener("mouseleave", function () { d.classList.remove("has-cursor"); shown = false; });
    // the pointer belongs to the demo while it is over a live site
    window.addEventListener("demoenter", function () { d.classList.remove("has-cursor"); shown = false; });
    (function loop() {
      rx = lerp(rx, mx, 0.2); ry = lerp(ry, my, 0.2);
      cur.style.transform = "translate(" + mx + "px," + my + "px)";
      ring.style.transform = "translate(" + rx + "px," + ry + "px)";
      requestAnimationFrame(loop);
    })();
    document.addEventListener("pointerover", function (e) {
      var t = e.target.closest ? e.target.closest("[data-cursor],a,button,.chip,.acc-btn") : null;
      ring.classList.remove("link", "view");
      if (!t) return;
      var kind = t.getAttribute("data-cursor");
      if (kind) { lab.textContent = kind.charAt(0).toUpperCase() + kind.slice(1); ring.classList.add("view"); }
      else ring.classList.add("link");
    });
  }

  /* ───────── Soft cursor glow ───────── */
  var glow = $("#glow");
  if (fine && glow) {
    var gx = window.innerWidth * 0.7, gy = window.innerHeight * 0.2, gtx = gx, gty = gy;
    window.addEventListener("pointermove", function (e) { gtx = e.clientX; gty = e.clientY; }, { passive: true });
    (function gl() {
      gx = lerp(gx, gtx, 0.08); gy = lerp(gy, gty, 0.08);
      glow.style.setProperty("--gx", gx + "px"); glow.style.setProperty("--gy", gy + "px");
      requestAnimationFrame(gl);
    })();
  }

  /* ───────── Video player + chapters ───────── */
  var vid = $("#intro-video"), player = $("#player"), playBtn = $("#play-btn");
  if (vid && playBtn) {
    var chBtns = $$("#chapters button");
    function startVid(t) {
      player.classList.add("playing");
      vid.setAttribute("controls", "");
      if (typeof t === "number") {
        var seek = function () { try { vid.currentTime = t; } catch (e) {} };
        if (vid.readyState > 0) seek(); else vid.addEventListener("loadedmetadata", seek, { once: true });
      }
      var p = vid.play();
      if (p && p.catch) p.catch(function () {});
    }
    playBtn.addEventListener("click", function () { startVid(); });
    chBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        var t = +b.getAttribute("data-t");
        startVid(t);
        player.scrollIntoView({ behavior: motionOff() ? "auto" : "smooth", block: "center" });
      });
    });
    vid.addEventListener("timeupdate", function () {
      var cur = vid.currentTime, active = -1;
      chBtns.forEach(function (b, i) { if (cur >= +b.getAttribute("data-t") - 0.2) active = i; });
      chBtns.forEach(function (b, i) { b.classList.toggle("on", i === active); });
    });
    vid.addEventListener("ended", function () { player.classList.remove("playing"); vid.removeAttribute("controls"); vid.load(); chBtns.forEach(function (b) { b.classList.remove("on"); }); });
  }

  /* ───────── Magnetic buttons ───────── */
  if (fine) {
    $$("[data-magnetic]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        if (motionOff()) return;
        var r = el.getBoundingClientRect();
        el.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.22) + "px," + ((e.clientY - r.top - r.height / 2) * 0.3) + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ───────── Spotlight cards ───────── */
  $$(".spot").forEach(function (c) {
    c.addEventListener("pointermove", function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty("--mx", e.clientX - r.left + "px");
      c.style.setProperty("--my", e.clientY - r.top + "px");
    });
  });

  /* ───────── Hero parallax (mouse) ───────── */
  var stageWrap = $("#stage-wrap"), heroImg = $("#hero-img");
  if (fine && stageWrap) {
    var floats = $$(".tag", stageWrap);
    var hero = $("#home");
    hero.addEventListener("pointermove", function (e) {
      if (motionOff()) return;
      var nx = (e.clientX / window.innerWidth - 0.5), ny = (e.clientY / window.innerHeight - 0.5);
      heroImg.style.transform = "scale(1.04) translate(" + nx * -14 + "px," + ny * -10 + "px)";
      floats.forEach(function (f) {
        var k = +f.getAttribute("data-depth");
        f.style.transform = "translate(" + nx * k + "px," + ny * k + "px)";
      });
    });
  }

  /* ───────── Marquee with scroll-velocity boost ───────── */
  var skills = ["WordPress", "Divi", "Elementor Pro", "Claude", "ChatGPT", "Next.js", "Three.js", "Cursor", "Vercel", "Netlify", "PHP", "JavaScript", "HTML & CSS", "Figma", "Illustrator", "Photoshop", "Cloudflare", "WPEngine", "Web3", "OBS Studio"];
  var rows = [];
  ["mq1"].forEach(function (id, idx) {
    var row = document.getElementById(id);
    if (!row) return;
    var list = idx === 0 ? skills : skills.slice().reverse();
    var html = list.map(function (s) { return '<span class="mq-item">' + s + "</span>"; }).join("");
    row.innerHTML = html + html + html + html;
    rows.push({ el: row, dir: +row.getAttribute("data-dir"), x: 0, half: 0 });
  });
  function measure() { rows.forEach(function (r) { r.half = r.el.scrollWidth / 4; if (r.dir > 0) r.x = -r.half; }); }
  measure();
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  var vel = 0, prevY = window.scrollY, mqLast = performance.now();
  (function mq(now) {
    var dt = Math.min(now - mqLast, 50) / 1000; mqLast = now;
    var y = window.scrollY; vel = lerp(vel, Math.abs(y - prevY), 0.1); prevY = y;
    if (!motionOff()) {
      var speed = 60 + Math.min(vel * 24, 500);
      rows.forEach(function (r) {
        r.x += r.dir * speed * dt;
        if (r.dir < 0 && r.x <= -r.half) r.x += r.half;
        if (r.dir > 0 && r.x >= 0) r.x -= r.half;
        r.el.style.transform = "translate3d(" + r.x + "px,0,0)";
      });
    }
    requestAnimationFrame(mq);
  })(mqLast);

  /* ───────── Scroll-scrubbed statement ───────── */
  var st = $("#statement"), words = [];
  if (st) {
    var keys = (st.getAttribute("data-keys") || "").split(",");
    var txt = st.textContent.trim();
    st.setAttribute("aria-label", txt);
    st.innerHTML = txt.split(" ").map(function (w) {
      var clean = w.replace(/[^\w]/g, "");
      return '<span class="w' + (keys.indexOf(clean) > -1 ? " k" : "") + '" aria-hidden="true">' + w + "</span>";
    }).join(" ");
    words = $$(".w", st);
  }
  function scrubStatement() {
    if (!st) return;
    if (motionOff()) { words.forEach(function (w) { w.classList.add("on"); }); return; }
    var r = st.getBoundingClientRect(), vh = window.innerHeight;
    var prog = (vh * 0.85 - r.top) / (r.height + vh * 0.35);
    var n = Math.round(Math.max(0, Math.min(1, prog)) * words.length);
    words.forEach(function (w, i) { w.classList.toggle("on", i < n); });
  }

  /* ───────── Workflow progress line ───────── */
  var wfLine = $("#wf-line i"), wfSec = $("#workflow");
  function scrubWorkflow() {
    if (!wfLine) return;
    var r = wfSec.getBoundingClientRect(), vh = window.innerHeight;
    var prog = (vh * 0.7 - r.top) / (r.height * 0.8);
    wfLine.style.transform = "scaleX(" + Math.max(0, Math.min(1, prog)) + ")";
  }

  /* ───────── Services accordion ───────── */
  $$(".acc-item").forEach(function (item) {
    var btn = item.querySelector(".acc-btn");
    btn.addEventListener("click", function () {
      var open = item.classList.contains("open");
      $$(".acc-item.open").forEach(function (o) {
        o.classList.remove("open");
        o.querySelector(".acc-btn").setAttribute("aria-expanded", "false");
      });
      if (!open) { item.classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
    });
  });

  /* ───────── Live builds: tabs + in-page demos ───────── */
  var buildsEl = $("#builds"), bTabs = $$(".bd-tab"), bPanels = $$(".bd-panel");
  var SIZES = { desktop: [1425, 732], phone: [390, 732] };
  var roomy = window.matchMedia("(min-width: 721px)"); // smaller screens open the real site instead
  if (buildsEl) {
    buildsEl.classList.add("js-builds");
    var fitFrame = function (panel) {
      var screen = $(".bd-screen", panel), fr = $("iframe", panel);
      if (!fr || !screen.clientWidth) return;
      var s = SIZES[screen.getAttribute("data-view")];
      fr.style.width = s[0] + "px"; fr.style.height = s[1] + "px";
      fr.style.transform = "scale(" + screen.clientWidth / s[0] + ")";
    };
    var stopDemo = function (panel) {
      var box = $(".bd-frame", panel);
      if (box) box.remove();
      $(".bd-screen", panel).classList.remove("live");
      $(".bd-load", panel).textContent = "";
      $(".bd-stop-demo", panel).hidden = true;
    };
    var startDemo = function (panel, url) {
      var name = panel.getAttribute("data-name"), screen = $(".bd-screen", panel), msg = $(".bd-load", panel);
      stopDemo(panel);
      var box = document.createElement("div"), fr = document.createElement("iframe");
      box.className = "bd-frame";
      fr.title = "Live demo of " + name;
      fr.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox");
      fr.setAttribute("allow", "autoplay");
      fr.src = url;
      msg.textContent = "Loading " + name;
      // a site is often usable before "load" fires, so the note never stays longer than this
      var clear = function () { clearTimeout(timer); if (box.isConnected) msg.textContent = ""; };
      var timer = setTimeout(clear, 5000);
      fr.addEventListener("load", clear);
      box.addEventListener("mouseenter", function () { window.dispatchEvent(new Event("demoenter")); });
      box.appendChild(fr);
      screen.insertBefore(box, msg);
      screen.classList.add("live");
      $(".bd-stop-demo", panel).hidden = false;
      fitFrame(panel);
    };
    var selectBuild = function (i, focus) {
      bTabs.forEach(function (t, n) {
        var on = n === i;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
        if (!on) stopDemo(bPanels[n]); // only one live site at a time
        bPanels[n].hidden = !on;
        bPanels[n].classList.toggle("enter", on);
      });
    };
    selectBuild(0);
    bTabs.forEach(function (t, i) {
      t.addEventListener("click", function () { if (t.getAttribute("aria-selected") !== "true") selectBuild(i); });
      t.addEventListener("keydown", function (e) {
        var n = bTabs.length, to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (to == null) return;
        e.preventDefault(); selectBuild(to, true);
      });
    });
    $$("[data-build]").forEach(function (a) {
      a.addEventListener("click", function () {
        var i = bPanels.indexOf(document.getElementById("bp-" + a.getAttribute("data-build")));
        if (i > -1) selectBuild(i);
      });
    });
    bPanels.forEach(function (panel) {
      var screen = $(".bd-screen", panel), views = $$("[data-view]", $(".bd-views", panel));
      var plain = function (e) { return e.metaKey || e.ctrlKey || e.shiftKey || !roomy.matches; };
      $(".bd-start", panel).addEventListener("click", function (e) {
        if (plain(e)) return;
        e.preventDefault(); startDemo(panel, this.href); $(".bd-stop-demo", panel).focus({ preventScroll: true });
      });
      $$(".bd-stop", panel).forEach(function (a) {
        a.addEventListener("click", function (e) {
          if (plain(e)) return;
          e.preventDefault(); startDemo(panel, a.href);
          $(".bd-stage", panel).scrollIntoView({ behavior: motionOff() ? "auto" : "smooth", block: "start" });
        });
      });
      $(".bd-stop-demo", panel).addEventListener("click", function () { stopDemo(panel); $(".bd-start", panel).focus({ preventScroll: true }); });
      views.forEach(function (b) {
        b.addEventListener("click", function () {
          screen.setAttribute("data-view", b.getAttribute("data-view"));
          views.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          fitFrame(panel);
        });
      });
    });
    window.addEventListener("resize", function () {
      bPanels.forEach(function (p) { if (!roomy.matches) stopDemo(p); else fitFrame(p); });
    });
  }

  /* ───────── Portfolio filter ───────── */
  var items = $$(".p-item"), fbtns = $$(".f-btn");
  var FIRST = 12, showAll = $("#show-all"), expanded = false, filter = "all";
  function trim() { // "All" starts with a short selection
    var cut = filter === "all" && !expanded;
    items.forEach(function (it, i) { it.classList.toggle("later", cut && i >= FIRST); });
    showAll.hidden = !cut;
  }
  trim();
  showAll.addEventListener("click", function () { expanded = true; trim(); items[FIRST].focus({ preventScroll: true }); });
  fbtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-filter");
      fbtns.forEach(function (x) { var on = x === b; x.classList.toggle("active", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      filter = f;
      items.forEach(function (it) { it.classList.add("fade"); });
      setTimeout(function () {
        items.forEach(function (it) {
          var show = f === "all" || it.getAttribute("data-category").split(" ").indexOf(f) > -1;
          it.classList.toggle("hide", !show);
        });
        trim();
        requestAnimationFrame(function () { items.forEach(function (it) { it.classList.remove("fade"); }); });
      }, motionOff() ? 0 : 250);
    });
  });

  /* ───────── Lightbox with zoom / pan ───────── */
  var lb = $("#lb"), stage = $("#lb-stage"), img = $("#lb-img");
  var list = [], idx = 0, scale = 1, tx = 0, ty = 0, lastFocus = null;
  function visible() { return items.filter(function (it) { return !it.classList.contains("hide") && !it.classList.contains("later"); }); }
  function apply() {
    img.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + scale + ")";
    stage.classList.toggle("zoomed", scale > 1);
  }
  function resetZoom() { scale = 1; tx = 0; ty = 0; apply(); }
  function show(i) {
    idx = (i + list.length) % list.length;
    var it = list[idx], im = it.querySelector("img");
    img.src = im.currentSrc || im.src;
    img.alt = im.alt;
    $("#lb-title").textContent = it.getAttribute("data-title");
    $("#lb-meta").textContent = it.getAttribute("data-cat") + " · " + it.getAttribute("data-tech");
    $("#lb-count").textContent = (idx + 1) + " / " + list.length;
    resetZoom();
  }
  function openLB(it) {
    list = visible();
    lastFocus = document.activeElement;
    lb.classList.add("open"); lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    show(list.indexOf(it));
    setTimeout(function () { $("#lb-close").focus(); }, 60);
  }
  function closeLB() {
    lb.classList.remove("open"); lb.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  function zoomTo(s, cx, cy) {
    var ns = Math.max(1, Math.min(5, s));
    if (cx != null) {
      var r = img.getBoundingClientRect();
      var ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2);
      var k = ns / scale;
      tx -= ox * (k - 1); ty -= oy * (k - 1);
    }
    scale = ns;
    if (scale === 1) { tx = 0; ty = 0; }
    apply();
  }
  items.forEach(function (it) { it.addEventListener("click", function () { openLB(it); }); });
  $("#lb-close").addEventListener("click", closeLB);
  $("#lb-prev").addEventListener("click", function () { show(idx - 1); });
  $("#lb-next").addEventListener("click", function () { show(idx + 1); });
  $("#lb-zin").addEventListener("click", function () { zoomTo(scale * 1.5); });
  $("#lb-zout").addEventListener("click", function () { zoomTo(scale / 1.5); });
  $("#lb-reset").addEventListener("click", resetZoom);
  stage.addEventListener("wheel", function (e) {
    e.preventDefault();
    zoomTo(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY);
  }, { passive: false });

  // drag-to-pan, click-to-zoom, swipe-to-navigate
  var drag = null;
  stage.addEventListener("pointerdown", function (e) {
    drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, moved: false, id: e.pointerId, t: Date.now() };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
    if (scale > 1 && drag.moved) { stage.classList.add("drag"); tx = drag.tx + dx; ty = drag.ty + dy; apply(); }
  });
  function endDrag(e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y, dd = drag;
    drag = null; stage.classList.remove("drag");
    if (!dd.moved) { if (scale > 1) resetZoom(); else zoomTo(2.5, e.clientX, e.clientY); }
    else if (scale === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) show(idx + (dx < 0 ? 1 : -1));
  }
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", function () { drag = null; stage.classList.remove("drag"); });

  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLB();
    else if (e.key === "ArrowRight") show(idx + 1);
    else if (e.key === "ArrowLeft") show(idx - 1);
    else if (e.key === "+" || e.key === "=") zoomTo(scale * 1.5);
    else if (e.key === "-") zoomTo(scale / 1.5);
    else if (e.key === "0") resetZoom();
    else if (e.key === "Tab") { // focus trap
      var f = $$("button", lb);
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLB(); });

  /* ───────── Copy email ───────── */
  var copyBtn = $("#copy-mail"), ok = $("#copy-ok");
  copyBtn.addEventListener("click", function () {
    var addr = "jurrisleuwetolosa@gmail.com";
    var done = function () { ok.classList.add("show"); setTimeout(function () { ok.classList.remove("show"); }, 2200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(done, fallback);
    else fallback();
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = addr; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  });

  /* ───────── Footer clock (GMT+8, Manila) + back to top ───────── */
  var clock = $("#clock");
  function tickClock() {
    var s = new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true });
    clock.textContent = s + ", GMT +8";
  }
  tickClock(); setInterval(tickClock, 1000);
  $("#to-top").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: motionOff() ? "auto" : "smooth" }); });

  onScroll();
})();
