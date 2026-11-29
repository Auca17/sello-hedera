/* Sello — shared fetch helpers, formatting, motion & UX utilities. */

const Sello = (() => {
  const STATUS_LABELS = {
    artist: "En poder del artista",
    sold: "Vendida",
    resold: "Revendida",
  };

  const EVENT_LABELS = {
    MINT: "Certificada",
    SALE: "Vendida",
    RESALE: "Revendida",
    TRANSFER: "Transferida sin pago",
  };

  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  async function api(path, options = {}) {
    const res = await fetch(path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      // Non-JSON response
    }
    return { ok: res.ok, status: res.status, data };
  }

  function apiGet(path) {
    return api(path);
  }

  function apiPost(path, body) {
    return api(path, { method: "POST", body: JSON.stringify(body) });
  }

  function esc(value) {
    if (value === null || value === undefined) return "";
    return String(value).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[c]);
  }

  function hbar(n) {
    if (n === null || n === undefined || isNaN(n)) return "0";
    return Number(n).toLocaleString("es-UY", { maximumFractionDigits: 2 });
  }

  function shortTx(txId) {
    if (!txId) return "";
    return txId.length > 24 ? txId.slice(0, 24) + "…" : txId;
  }

  // Parse "/obra/:tokenId/:serial" (optionally followed by /vender) from pathname.
  function parseObraPath() {
    const m = location.pathname.match(/^\/obra\/([^/]+)\/(\d+)(\/vender)?\/?$/);
    if (!m) return null;
    return { tokenId: decodeURIComponent(m[1]), serial: m[2], vender: !!m[3] };
  }

  // Extract a /obra/:tokenId/:serial path from free-form user input
  // (pasted URL, "0.0.123/4", "0.0.123 4", or bare "0.0.123/4").
  function parseObraInput(raw) {
    const text = String(raw || "").trim();
    if (!text) return null;
    let m = text.match(/\/obra\/([^/?#\s]+)\/(\d+)/);
    if (m) return { tokenId: decodeURIComponent(m[1]), serial: m[2] };
    m = text.match(/([\d.]+)[/\s]+(\d+)/);
    if (m) return { tokenId: m[1], serial: m[2] };
    return null;
  }

  // Extract an /obra/... path from any decoded QR/link text.
  function obraUrlFromText(text) {
    const m = String(text || "").match(/\/obra\/([^/?#\s]+)\/(\d+)/);
    return m ? `/obra/${m[1]}/${m[2]}` : null;
  }

  function errorBox(msg) {
    return `<div class="error-box" role="alert">${esc(msg)}</div>`;
  }

  const GENERIC_ERROR = "No pudimos conectar con el servidor. Probá de nuevo en unos segundos.";

  /* ---------- Stats ---------- */

  function decimalsOf(n) {
    return Number.isInteger(Number(n)) ? 0 : 1;
  }

  function renderStats(data) {
    const item = (value, suffix, label) => `
      <div class="stat">
        <div class="stat-num" data-count="${Number(value) || 0}" data-suffix="${suffix}" data-decimals="${decimalsOf(value)}">0${suffix}</div>
        <div class="stat-label">${label}</div>
      </div>`;
    return `<div class="stats-grid">
      ${item(data.artworks, "", "Obras certificadas")}
      ${item(data.resales, "", "Reventas")}
      ${item(data.royaltiesHbar, " ℏ", "Regalías pagadas a artistas")}
      ${item(data.topicMessages, "", "Eventos en Hedera")}
    </div>`;
  }

  // Load /api/stats into an element; shows a Spanish error if it fails.
  async function loadStats(el) {
    try {
      const { ok, data } = await apiGet("/api/stats");
      if (!ok || !data) throw new Error();
      el.innerHTML = renderStats(data);
      animateNumbers(el);
    } catch (_) {
      el.innerHTML = errorBox("No pudimos cargar las estadísticas todavía.");
    }
  }

  /* ---------- Motion & feedback ---------- */

  // Animate [data-count] elements when they enter the viewport.
  function animateNumbers(scope = document) {
    const nums = scope.querySelectorAll("[data-count]");
    if (!nums.length) return;
    const run = (el) => countUp(el, Number(el.dataset.count), {
      suffix: el.dataset.suffix || "",
      decimals: Number(el.dataset.decimals || 0),
    });
    if (REDUCED_MOTION || !("IntersectionObserver" in window)) {
      nums.forEach(run);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        run(e.target);
      });
    }, { threshold: 0.4 });
    nums.forEach((n) => io.observe(n));
  }

  // rAF count-up; honors reduced motion by rendering the final value.
  function countUp(el, target, { duration = 900, suffix = "", decimals = 0 } = {}) {
    const render = (v) => {
      el.textContent = Number(v).toLocaleString("es-UY", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }) + suffix;
    };
    if (REDUCED_MOTION || !isFinite(target)) {
      render(target);
      return;
    }
    const start = performance.now();
    (function frame(now) {
      const p = Math.min(1, (now - start) / duration);
      render(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(frame);
    })(start);
  }

  // Scroll-reveal for .reveal elements (IntersectionObserver, one-shot).
  function revealAll(root = document) {
    const els = root.querySelectorAll(".reveal:not(.in)");
    if (!els.length) return;
    if (REDUCED_MOTION || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
  }

  // Bottom toast for copy/share feedback.
  function toast(msg) {
    let t = document.querySelector(".toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "toast";
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.remove("show");
    void t.offsetWidth; // restart transition
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 2800);
  }

  // Relative time in Spanish from a Hedera consensusTimestamp or ISO date.
  function relTime(value) {
    let ms;
    if (typeof value === "number" || /^\d+(\.\d+)?$/.test(String(value))) {
      ms = parseFloat(value) * 1000;
    } else {
      ms = Date.parse(value);
    }
    if (!isFinite(ms)) return "";
    const diff = Math.max(0, Date.now() - ms);
    const min = Math.floor(diff / 60000);
    if (min < 1) return "recién";
    if (min < 60) return `hace ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return `hace ${h} h`;
    return `hace ${Math.floor(h / 24)} d`;
  }

  // Loading skeletons instead of plain text.
  function skeletonCards(n = 3, cls = "skel-card") {
    return `<div class="skel-group" aria-hidden="true">${Array.from({ length: n }, () => `<div class="skel ${cls}"></div>`).join("")}</div>`;
  }

  return {
    apiGet, apiPost, esc, hbar, shortTx, parseObraPath, parseObraInput, obraUrlFromText,
    errorBox, renderStats, loadStats, animateNumbers, countUp, revealAll, toast, relTime,
    skeletonCards, REDUCED_MOTION, STATUS_LABELS, EVENT_LABELS, GENERIC_ERROR,
  };
})();
