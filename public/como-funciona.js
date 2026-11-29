/* Sello · /como-funciona — step engine for the resale explainer + mini-diagram replays.
   No network calls: the whole page works offline of the API. */
(function () {
  "use strict";

  var REDUCED = Sello.REDUCED_MOTION;

  /* ---------- Star: animated resale explainer ---------- */
  var stage = document.getElementById("tx-stage");
  var caption = document.getElementById("tx-caption");
  var playBtn = document.getElementById("tx-play");
  var pills = Array.prototype.slice.call(document.querySelectorAll(".spill"));
  var timers = [];

  var priceEl = document.getElementById("price");
  var priceOut = document.getElementById("price-out");
  var splitLine = document.getElementById("split-line");
  var ledePrice = document.getElementById("lede-price");

  /* HTS royalty math, integers only: artist 10 %, platform 1 %, rest to seller. */
  function split(p) {
    var artist = Math.round(p * 0.10);
    var platform = Math.round(p * 0.01);
    return { artist: artist, platform: platform, seller: p - artist - platform };
  }

  function set(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function captionFor(step) {
    var p = Number(priceEl.value);
    var s = split(p);
    switch (step) {
      case 1:
        return "El comprador paga <b>" + p + " ℏ</b> a la transacción.";
      case 2:
        return "HTS divide el pago solo: <b>" + s.seller + " ℏ</b> al vendedor, <b>" +
          s.artist + " ℏ</b> a la artista (10 %) y <b>" + s.platform + " ℏ</b> a Sello (1 %).";
      case 3:
        return "El certificado pasa del vendedor al comprador, en la misma transacción.";
      case 4:
        return "El evento queda sellado en el historial inmutable de Hedera (HCS).";
      default:
        return "Una reventa de <b>" + p + " ℏ</b>, paso a paso. Dale play o elegí un paso.";
    }
  }

  function refreshCaption() {
    caption.innerHTML = captionFor(Number(stage.dataset.step || 0));
  }

  function renderPrice() {
    var p = Number(priceEl.value);
    var s = split(p);
    priceOut.textContent = p + " ℏ";
    if (ledePrice) ledePrice.textContent = p + " ℏ";
    splitLine.innerHTML =
      "El comprador paga <b>" + p + " ℏ</b> → Vendedor <b>" + s.seller + " ℏ</b> · " +
      "Artista <b>" + s.artist + " ℏ</b> (10 %) · Sello <b>" + s.platform + " ℏ</b> (1 %)";
    set("amt-buyer", "−" + p + " ℏ");
    set("amt-seller", "+" + s.seller + " ℏ");
    set("amt-artist", "+" + s.artist + " ℏ · 10 %");
    set("amt-sello", "+" + s.platform + " ℏ · 1 %");
    set("amt-hcs", String(p));
    refreshCaption();
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function setStep(n) {
    stage.dataset.step = String(n);
    pills.forEach(function (b) {
      var bs = Number(b.dataset.goto);
      b.classList.toggle("on", bs === n);
      b.classList.toggle("done", bs < n);
    });
    refreshCaption();
  }

  function play() {
    clearTimers();
    if (REDUCED) {
      setStep(4); // reduced motion: show the final state directly
    } else {
      setStep(0);
      [[350, 1], [1750, 2], [3400, 3], [4800, 4]].forEach(function (pair) {
        timers.push(setTimeout(function () { setStep(pair[1]); }, pair[0]));
      });
    }
    playBtn.textContent = "Repetir";
  }

  playBtn.addEventListener("click", play);
  pills.forEach(function (b) {
    b.addEventListener("click", function () {
      clearTimers();
      setStep(Number(b.dataset.goto));
      playBtn.textContent = "Repetir";
    });
  });
  priceEl.addEventListener("input", renderPrice);

  /* ---------- Mini diagrams: auto-play on scroll + replay ---------- */
  function wireReplay(stageId, btnId) {
    var st = document.getElementById(stageId);
    var btn = document.getElementById(btnId);
    btn.addEventListener("click", function () {
      st.classList.remove("played");
      void st.offsetWidth; // restart transitions
      st.classList.add("played");
    });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            st.classList.add("played");
            io.disconnect();
          }
        });
      }, { threshold: 0.5 });
      io.observe(st);
    } else {
      st.classList.add("played");
    }
  }

  wireReplay("fb-stage", "fb-play");
  wireReplay("cf-stage", "cf-play");

  renderPrice();
  setStep(0);
  Sello.revealAll();
})();
