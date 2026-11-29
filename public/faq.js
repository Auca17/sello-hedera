/* FAQ — acordeón accesible, búsqueda, pills por categoría y deep links. Solo GET/estático. */
(() => {
  const items = Array.from(document.querySelectorAll(".faq-item"));
  const emptyEl = document.getElementById("faq-empty");
  const searchEl = document.getElementById("faq-search");
  const pills = Array.from(document.querySelectorAll(".pills .pill"));

  const norm = (s) => String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

  // Precompute searchable text per item.
  items.forEach((item) => {
    item._text = norm(item.textContent);
  });

  /* ---------- Accordion ---------- */
  function setOpen(item, open) {
    const btn = item.querySelector(".faq-btn");
    item.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
  }

  function openFromHash() {
    if (!location.hash) return;
    const item = items.find((it) => `#${it.id}` === location.hash);
    if (!item) return;
    setOpen(item, true);
    item.scrollIntoView({ block: "start", behavior: Sello.REDUCED_MOTION ? "auto" : "smooth" });
  }

  items.forEach((item) => {
    item.querySelector(".faq-btn").addEventListener("click", () => {
      setOpen(item, !item.classList.contains("open"));
    });
  });

  // Keyboard: ↑ / ↓ move between visible question buttons.
  document.getElementById("faq-list").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    if (!e.target.classList.contains("faq-btn")) return;
    const visible = items.filter((it) => !it.hidden).map((it) => it.querySelector(".faq-btn"));
    const i = visible.indexOf(e.target);
    const next = e.key === "ArrowDown" ? visible[i + 1] : visible[i - 1];
    if (next) { e.preventDefault(); next.focus(); }
  });

  /* ---------- Filter: category pill + search text ---------- */
  let activeCat = "all";

  function applyFilter() {
    const q = norm(searchEl.value.trim());
    let shown = 0;
    items.forEach((item) => {
      const ok = (activeCat === "all" || item.dataset.cat === activeCat) &&
                 (!q || item._text.includes(q));
      item.hidden = !ok;
      if (ok) shown++;
    });
    emptyEl.hidden = shown > 0;
  }

  pills.forEach((pill) => {
    pill.addEventListener("click", () => {
      activeCat = pill.dataset.cat;
      pills.forEach((p) => p.classList.toggle("pill-active", p === pill));
      applyFilter();
    });
  });

  searchEl.addEventListener("input", applyFilter);

  /* ---------- Deep links ---------- */
  window.addEventListener("hashchange", openFromHash);
  openFromHash();

  Sello.revealAll();
})();
