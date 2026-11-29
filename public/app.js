/* Sello — shared fetch helpers and formatting. */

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
    return Number(n).toLocaleString("es-UY");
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

  function errorBox(msg) {
    return `<div class="error-box" role="alert">${esc(msg)}</div>`;
  }

  const GENERIC_ERROR = "No pudimos conectar con el servidor. Probá de nuevo en unos segundos.";

  function renderStats(data) {
    return `<div class="stats-grid">
      <div class="stat"><div class="stat-num">${hbar(data.artworks)}</div><div class="stat-label">Obras certificadas</div></div>
      <div class="stat"><div class="stat-num">${hbar(data.resales)}</div><div class="stat-label">Reventas</div></div>
      <div class="stat"><div class="stat-num">${hbar(data.royaltiesHbar)} ℏ</div><div class="stat-label">Regalías pagadas a artistas</div></div>
      <div class="stat"><div class="stat-num">${hbar(data.topicMessages)}</div><div class="stat-label">Eventos en Hedera</div></div>
    </div>`;
  }

  // Load /api/stats into an element; shows a Spanish error if it fails.
  async function loadStats(el) {
    try {
      const { ok, data } = await apiGet("/api/stats");
      if (!ok || !data) throw new Error();
      el.innerHTML = renderStats(data);
    } catch (_) {
      el.innerHTML = errorBox("No pudimos cargar las estadísticas todavía.");
    }
  }

  return { apiGet, apiPost, esc, hbar, shortTx, parseObraPath, parseObraInput, errorBox, renderStats, loadStats, STATUS_LABELS, EVENT_LABELS, GENERIC_ERROR };
})();
