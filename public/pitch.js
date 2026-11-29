/* Sello · pitch deck engine — keyboard, halves, swipe, hash, fullscreen, live stats. */
(function () {
  "use strict";

  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var total = slides.length;
  var fill = document.getElementById("progress-fill");
  var counter = document.getElementById("counter");
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STAT_SLIDE = 11; // "No nos creas: verificalo" is slide 12 (0-based index 11)
  var PRINT_MODE = /[?&]print=1\b/.test(location.search);
  var current = -1;

  function clamp(i) { return Math.max(0, Math.min(total - 1, i)); }

  function slideFromHash() {
    var m = /^#(\d+)$/.exec(location.hash || "");
    return m ? clamp(parseInt(m[1], 10) - 1) : 0;
  }

  function go(i, updateHash) {
    i = clamp(i);
    if (i === current) return;
    current = i;
    slides.forEach(function (s, idx) {
      var on = idx === i;
      s.classList.toggle("active", on);
      s.classList.toggle("past", idx < i);
      s.setAttribute("aria-hidden", on ? "false" : "true");
      s.inert = !on;
    });
    fill.style.width = (((i + 1) / total) * 100) + "%";
    counter.textContent = (i + 1) + " / " + total;
    if (updateHash !== false) history.replaceState(null, "", "#" + (i + 1));
    if (i === STAT_SLIDE) showStats();
  }

  function next() { go(current + 1); }
  function prev() { go(current - 1); }

  /* ---------- Keyboard ---------- */
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    switch (e.key) {
      case "ArrowRight":
      case "PageDown":
      case " ":
        e.preventDefault(); next(); break;
      case "ArrowLeft":
      case "PageUp":
        e.preventDefault(); prev(); break;
      case "Home":
        e.preventDefault(); go(0); break;
      case "End":
        e.preventDefault(); go(total - 1); break;
      case "f":
      case "F":
        toggleFullscreen(); break;
      case "p":
      case "P":
        e.preventDefault(); window.print(); break;
    }
  });

  /* ---------- Click/tap halves (links and buttons keep their behaviour) ---------- */
  document.addEventListener("click", function (e) {
    if (e.target.closest("a, button, input, textarea, select")) return;
    if (e.clientX < window.innerWidth / 2) prev(); else next();
  });

  /* ---------- Swipe ---------- */
  var sx = 0, sy = 0, swiping = false;
  document.addEventListener("touchstart", function (e) {
    var t = e.touches[0];
    sx = t.clientX; sy = t.clientY; swiping = true;
  }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (!swiping) return;
    swiping = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next(); else prev();
    }
  }, { passive: true });

  /* ---------- Fullscreen ---------- */
  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(function () {});
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(function () {});
    }
  }

  window.addEventListener("hashchange", function () { go(slideFromHash(), false); });

  /* ---------- Slide 7 · live stats from the API ---------- */
  var stats = null;
  var earnings = null;
  var statsLoaded = false;
  var statsLoading = false;
  var statsPromise = null;

  function fetchJson(url) {
    return fetch(url, { headers: { Accept: "application/json" } }).then(function (r) {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.json();
    });
  }

  function loadStats() {
    if (statsLoading) return statsPromise;
    statsLoading = true;
    statsPromise = Promise.all([
      fetchJson("/api/stats").then(function (d) { stats = d; }, function () { stats = null; }),
      fetchJson("/api/earnings").then(function (d) { earnings = d; }, function () { earnings = null; })
    ]).then(function () {
      statsLoaded = true;
      if (current === STAT_SLIDE) showStats();
    });
    return statsPromise;
  }

  function fmt(n, decimals) {
    return Number(n).toLocaleString("es-UY", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function countUp(el, value, suffix) {
    suffix = suffix || "";
    if (typeof value !== "number" || !isFinite(value)) {
      el.textContent = "—";
      return;
    }
    var decimals = Number.isInteger(value) ? 0 : 1;
    if (REDUCED || PRINT_MODE) {
      el.textContent = fmt(value, decimals) + suffix;
      return;
    }
    var dur = 1100, t0 = null;
    function tick(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(value * eased, decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function setStat(name, value, suffix) {
    var el = document.querySelector('[data-stat="' + name + '"]');
    if (el) countUp(el, value, suffix);
  }

  function showStats() {
    if (!statsLoaded) { loadStats(); return; }
    var s = stats || {};
    setStat("obras", typeof s.artworks === "number" ? s.artworks : null);
    setStat("reventas", typeof s.resales === "number" ? s.resales : null);
    setStat("regalias", typeof s.royaltiesHbar === "number" ? s.royaltiesHbar : null, " ℏ");
    setStat("eventos", typeof s.topicMessages === "number" ? s.topicMessages : null);
    var ingresos = earnings && typeof earnings.totalHbar === "number" ? earnings.totalHbar : null;
    setStat("ingresos", ingresos, " ℏ");
  }

  loadStats(); // prefetch (GET only) so the numbers are ready on the stats slide
  go(slideFromHash());

  /* ---------- PDF export: ?print=1 waits for live numbers, then prints ---------- */
  if (PRINT_MODE) {
    (statsPromise || Promise.resolve()).then(function () {
      showStats(); // ensure real numbers (or — on failure) are rendered
      window.print();
    });
  }
})();
