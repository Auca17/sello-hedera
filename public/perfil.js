/* Perfil público de artista — datos vivos de la API de Sello. */
(() => {
  const TIMELINE_TYPES = new Set(["MINT", "SALE", "RESALE", "TRANSFER"]);

  Sello.revealAll();

  /* ---------- Portrait fallback: initials in a Malbec circle ---------- */
  const photo = document.getElementById("pf-photo");
  photo.addEventListener("error", () => {
    photo.hidden = true;
    document.getElementById("pf-initials").hidden = false;
  });
  if (photo.complete && photo.naturalWidth === 0) {
    photo.hidden = true;
    document.getElementById("pf-initials").hidden = false;
  }

  /* ---------- Numbers (never fake: "—" when the API fails) ---------- */
  function decimalsOf(n) {
    const s = String(n);
    return s.includes(".") ? Math.min(2, s.split(".")[1].length) : 0;
  }

  function setStat(id, value, suffix = "") {
    const el = document.getElementById(id);
    const num = Number(value);
    if (value === null || value === undefined || !isFinite(num)) {
      el.textContent = "—";
      return;
    }
    el.dataset.count = num;
    el.dataset.suffix = suffix;
    el.dataset.decimals = decimalsOf(num);
    el.textContent = "0" + suffix;
  }

  async function loadNumbers() {
    const [statsR, earnR] = await Promise.allSettled([
      Sello.apiGet("/api/stats"),
      Sello.apiGet("/api/earnings"),
    ]);
    const stats = statsR.status === "fulfilled" && statsR.value.ok ? statsR.value.data : null;
    const earn = earnR.status === "fulfilled" && earnR.value.ok ? earnR.value.data : null;

    setStat("num-obras", stats ? stats.artworks : null);
    setStat("num-ingresos", earn ? earn.totalHbar : null, " ℏ");
    setStat("num-regalias", earn ? earn.royaltiesHbar : null, " ℏ");
    Sello.animateNumbers(document.getElementById("pf-stats"));
  }

  /* ---------- Works grid ---------- */
  const CHIP_CLASS = { artist: "chip-artist", sold: "chip-sold", resold: "chip-resold" };

  function cardHtml(a) {
    const img = a.imageUrl
      ? `<img src="${Sello.esc(a.imageUrl)}" alt="${Sello.esc(a.title || "Obra")}" loading="lazy" onerror="this.outerHTML='<div class=&quot;thumb-none-lg&quot;></div>'">`
      : '<div class="thumb-none-lg"></div>';
    const chipCls = CHIP_CLASS[a.status] || "";
    const chipTxt = Sello.STATUS_LABELS[a.status] || a.status || "";
    return `
      <a class="art-card" href="/obra/${Sello.esc(a.tokenId)}/${Sello.esc(a.serial)}">
        ${img}
        <div class="body">
          <div class="title">${Sello.esc(a.title || "Sin título")}</div>
          <div class="artist">${Sello.esc(a.technique || "")}${a.year ? ` · ${Sello.esc(a.year)}` : ""}</div>
          ${chipTxt ? `<span class="chip ${chipCls}">${Sello.esc(chipTxt)}</span>` : ""}
        </div>
      </a>`;
  }

  async function loadObras() {
    const box = document.getElementById("pf-obras");
    try {
      const { ok, data } = await Sello.apiGet("/api/artworks");
      if (!ok || !data || !Array.isArray(data.artworks)) throw new Error();
      if (!data.artworks.length) {
        box.innerHTML = '<div class="empty">Todavía no hay obras certificadas.</div>';
        return;
      }
      box.innerHTML = `<div class="gallery-grid">${data.artworks.map(cardHtml).join("")}</div>`;
    } catch (_) {
      box.innerHTML = Sello.errorBox("No pudimos cargar las obras todavía.");
    }
  }

  /* ---------- Historia en Hedera (MINT / SALE / RESALE / TRANSFER) ---------- */
  function eventHtml(ev) {
    const label = Sello.EVENT_LABELS[ev.type] || ev.type;
    const title = ev.title ? ` “${Sello.esc(ev.title)}”` : "";
    const who = [ev.from, ev.to].filter(Boolean).map(Sello.esc).join(" → ");
    const price = ev.priceHbar != null ? ` · <span class="ev-price">${Sello.hbar(ev.priceHbar)} ℏ</span>` : "";
    const link = ev.hashscanUrl
      ? ` · <a href="${Sello.esc(ev.hashscanUrl)}" target="_blank" rel="noopener">HashScan ↗</a>`
      : "";
    const meta = [who, Sello.relTime(ev.consensusTimestamp)].filter(Boolean).join(" · ");
    return `<li>
      <div class="ev-title">${Sello.esc(label)}${title}</div>
      <div class="ev-meta">${meta}${price}${link}</div>
    </li>`;
  }

  async function loadHistoria() {
    const box = document.getElementById("pf-historia");
    try {
      const { ok, data } = await Sello.apiGet("/api/activity?limit=30");
      if (!ok || !data || !Array.isArray(data.events)) throw new Error();
      const events = data.events.filter((ev) => TIMELINE_TYPES.has(ev.type));
      if (!events.length) {
        box.innerHTML = '<div class="empty">Todavía no hay movimientos en Hedera.</div>';
        return;
      }
      box.innerHTML = `<ul class="timeline">${events.map(eventHtml).join("")}</ul>`;
    } catch (_) {
      box.innerHTML = Sello.errorBox("No pudimos leer la actividad de Hedera todavía.");
    }
  }

  loadNumbers();
  loadObras();
  loadHistoria();
})();
