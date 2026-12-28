(function () {
  "use strict";
  var d = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var smooth = function () { return calm.matches ? "auto" : "smooth"; };

  /* Theme */
  var metaTheme = $('meta[name="theme-color"]');
  function paintMeta() { metaTheme.setAttribute("content", d.getAttribute("data-theme") === "light" ? "#f3f0ea" : "#0f0e0d"); }
  paintMeta();
  $("#theme-toggle").addEventListener("click", function () {
    var next = d.getAttribute("data-theme") === "light" ? "dark" : "light";
    d.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    paintMeta();
  });

  /* Menu on small screens */
  var menu = $("#menu"), menuBtn = $("#menu-btn");
  function setMenu(open) {
    menu.hidden = !open;
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  menuBtn.addEventListener("click", function () { setMenu(menu.hidden); });
  $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  document.addEventListener("click", function (e) { if (!menu.hidden && !$("#nav").contains(e.target)) setMenu(false); });

  /* Video player + chapters */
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
        player.scrollIntoView({ behavior: smooth(), block: "center" });
      });
    });
    vid.addEventListener("timeupdate", function () {
      var cur = vid.currentTime, active = -1;
      chBtns.forEach(function (b, i) { if (cur >= +b.getAttribute("data-t") - 0.2) active = i; });
      chBtns.forEach(function (b, i) { b.classList.toggle("on", i === active); });
    });
    vid.addEventListener("ended", function () { player.classList.remove("playing"); vid.removeAttribute("controls"); vid.load(); chBtns.forEach(function (b) { b.classList.remove("on"); }); });
  }

  /* Live builds: tabs + in-page demos */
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
      box.appendChild(fr);
      screen.insertBefore(box, msg);
      screen.classList.add("live");
      $(".bd-stop-demo", panel).hidden = false;
      fitFrame(panel);
    };
    var section = buildsEl.closest("section");
    var selectBuild = function (i, focus) {
      section.setAttribute("data-b", bPanels[i].id); // the section takes the color of the build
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
    // links such as /work/#leuwe open that build
    var fromHash = function () {
      var i = bPanels.findIndex(function (p) { return "#" + p.id === location.hash; });
      if (i > -1) { selectBuild(i); section.scrollIntoView(); }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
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
          $(".bd-stage", panel).scrollIntoView({ behavior: smooth(), block: "start" });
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

  /* Gallery: filters and viewer */
  if ($("#lb")) {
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
        fbtns.forEach(function (x) { var on = x === b; x.setAttribute("aria-pressed", on ? "true" : "false"); });
        filter = f;
        items.forEach(function (it) { it.classList.add("fade"); });
        setTimeout(function () {
          items.forEach(function (it) {
            var show = f === "all" || it.getAttribute("data-category").split(" ").indexOf(f) > -1;
            it.classList.toggle("hide", !show);
          });
          trim();
          requestAnimationFrame(function () { items.forEach(function (it) { it.classList.remove("fade"); }); });
        }, calm.matches ? 0 : 200);
      });
    });

    /* Lightbox with zoom / pan */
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
      $("#lb-meta").textContent = it.getAttribute("data-meta");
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
  }

  /* Copy email */
  var ok = $("#copy-ok");
  $("#copy-mail").addEventListener("click", function () {
    var addr = "jurrisleuwetolosa@gmail.com";
    var say = function (t) { ok.textContent = t; setTimeout(function () { ok.textContent = ""; }, 3000); };
    if (!navigator.clipboard) { say(addr); return; }
    navigator.clipboard.writeText(addr).then(function () { say("Email copied"); }, function () { say(addr); });
  });

  /* Local time in the footer, so clients know when I am awake */
  var clock = $("#clock");
  (function tick() {
    clock.textContent = "Davao City, " + new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }) + " (GMT+8)";
    setTimeout(tick, 30000);
  })();
})();
