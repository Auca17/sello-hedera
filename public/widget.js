/* Sello verification widget.
   <div data-sello-token="0.0.11655320" data-sello-serial="10"
        data-sello-theme="light|dark" data-sello-size="compact|full"></div> */
(function () {
  "use strict";

  var me = document.currentScript ||
    document.querySelector('script[src*="widget.js"]');
  var BASE = me ? new URL(me.src, location.href).origin : location.origin;

  var CSS =
    ":host{display:block;font-family:Inter,-apple-system,'Segoe UI',sans-serif}" +
    "*{box-sizing:border-box;margin:0}" +
    ".card{border:1px solid #e2d9c8;border-radius:10px;background:#fffdfa;color:#1c1517;" +
      "padding:14px;max-width:360px;transition:box-shadow .18s ease}" +
    ".card:hover{box-shadow:0 10px 24px -18px rgba(28,21,23,.5)}" +
    ".dark{background:#1c1517;color:#f6f1e8;border-color:#3a2e2b}" +
    ".badge{display:flex;align-items:center;gap:8px;font-size:15px;padding:8px 12px;" +
      "border-radius:6px;border:1px solid}" +
    ".badge,.t{font-family:Georgia,serif;font-weight:600}" +
    ".ok{background:#edf4ee;color:#256b48;border-color:#256b48}" +
    ".fail{background:#f9ecea;color:#a3312b;border-color:#a3312b}" +
    ".dark .ok{background:rgba(37,107,72,.2);color:#7fce9f}" +
    ".dark .fail{background:rgba(163,49,43,.2);color:#f0a49d}" +
    ".row{display:flex;gap:12px;margin-top:12px;align-items:center}" +
    "img{width:64px;height:64px;object-fit:cover;border-radius:6px;background:#ece5d6;flex-shrink:0}" +
    ".full .row{flex-direction:column;align-items:stretch}" +
    ".full img{width:100%;height:auto;max-height:220px}" +
    ".t{font-size:18px;line-height:1.2}" +
    ".a{font-size:13px;color:#6f625e;margin-top:2px}" +
    ".dark .a,.dark dt{color:#b9a9a0}" +
    "dl{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;margin-top:12px}" +
    "dt{color:#6f625e;font-size:11px;text-transform:uppercase;letter-spacing:.08em}" +
    "dd{margin:2px 0 0;font-size:13px;font-weight:600}" +
    "a{display:inline-block;margin-top:12px;font-size:14px;font-weight:600;color:#6b1f3a;" +
      "text-decoration:none}" +
    ".dark a{color:#e5a3b8}" +
    "a:hover{text-decoration:underline}" +
    "a:focus-visible{outline:2px solid #6b1f3a;outline-offset:2px}" +
    ".loading,.err{font-size:14px}" +
    ".loading{color:#6f625e}.err{color:#a3312b}" +
    "@media (prefers-reduced-motion:reduce){*{transition:none!important}}";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function mount(host) {
    var token = host.getAttribute("data-sello-token");
    var serial = host.getAttribute("data-sello-serial");
    if (!token || !serial || host.hasAttribute("data-sello-mounted")) return;
    host.setAttribute("data-sello-mounted", "1");

    var dark = host.getAttribute("data-sello-theme") === "dark";
    var full = host.getAttribute("data-sello-size") === "full";
    var page = BASE + "/obra/" + encodeURIComponent(token) + "/" + encodeURIComponent(serial);

    var root = host.attachShadow({ mode: "open" });
    var st = el("style");
    st.textContent = CSS;
    root.appendChild(st);
    var card = el("div", "card" + (dark ? " dark" : "") + (full ? " full" : ""));
    card.setAttribute("role", "region");
    card.setAttribute("aria-label", "Certificado Sello");
    card.setAttribute("aria-live", "polite");
    card.appendChild(el("div", "loading", "Verificando…"));
    root.appendChild(card);

    fetch(BASE + "/api/verify/" + encodeURIComponent(token) + "/" + encodeURIComponent(serial))
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        card.textContent = "";
        var ok = j && j.found && !j.counterfeit && j.artwork &&
          (!j.registry || j.registry.official !== false);
        card.appendChild(el("div", "badge " + (ok ? "ok" : "fail"),
          ok ? "✓ Original certificada · Hedera" : "✗ No verificada"));
        if (ok) {
          var a = j.artwork;
          var row = el("div", "row");
          if (a.imageUrl) {
            var img = el("img");
            img.src = a.imageUrl;
            img.alt = "";
            row.appendChild(img);
          }
          var tx = el("div");
          tx.appendChild(el("div", "t", a.title || "Obra certificada"));
          tx.appendChild(el("div", "a", a.artist || ""));
          row.appendChild(tx);
          card.appendChild(row);

          var dl = el("dl");
          dl.appendChild(el("dt", null, "Propietario"));
          dl.appendChild(el("dd", null, (j.owner && (j.owner.alias || j.owner.accountId)) || "—"));
          dl.appendChild(el("dt", null, "Regalías pagadas"));
          dl.appendChild(el("dd", null, (j.royaltiesPaidHbar || 0) + " ℏ"));
          if (full) {
            if (a.technique || a.year) {
              dl.appendChild(el("dt", null, "Técnica"));
              dl.appendChild(el("dd", null, [a.technique, a.year].filter(Boolean).join(" · ")));
            }
            dl.appendChild(el("dt", null, "Verificada"));
            dl.appendChild(el("dd", null, (j.verifications || 0) + " veces"));
          }
          card.appendChild(dl);
        }
        var link = el("a", null, "Ver certificado →");
        link.href = page;
        link.target = "_blank";
        link.rel = "noopener";
        card.appendChild(link);
      })
      .catch(function () {
        card.textContent = "";
        card.appendChild(el("div", "err", "No se pudo verificar. Reintentá más tarde."));
        var link = el("a", null, "Ver certificado →");
        link.href = page;
        link.target = "_blank";
        link.rel = "noopener";
        card.appendChild(link);
      });
  }

  function scan(scope) {
    var list = (scope || document).querySelectorAll("[data-sello-token]");
    for (var i = 0; i < list.length; i++) mount(list[i]);
  }

  window.SelloWidget = { scan: scan, mount: mount };
  scan();
})();
