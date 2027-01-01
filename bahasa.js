/* Bahasa otomatis AlatGratis: deteksi bahasa browser, isi penuh diterjemahkan.
   Tanpa tombol/menu manual (perintah Kenzo 2027-01-01), tanpa Google Translate,
   tanpa redirect paksa. URL ?lang=xx hanya untuk hreflang/SEO di belakang.
   Kamus isi penuh per bahasa dimuat seperlunya: bahasa-isi-<kode>.js
   (judul, isi, tombol, kaki, formulir, placeholder, pesan status/modal). */
(function () {
  var URUT = ["en", "es", "pt", "de", "fr", "ar", "hi", "ja", "ko", "zh", "ru"];
  function pilihBahasa() {
    var q = new URLSearchParams(location.search).get("lang");
    if (q) { q = q.toLowerCase().split("-")[0]; if (q === "id" || URUT.indexOf(q) >= 0) return q; }
    var daftar = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "id"];
    for (var i = 0; i < daftar.length; i++) {
      var kode = String(daftar[i]).toLowerCase().split("-")[0];
      if (kode === "id" || kode === "in") return "id";
      if (URUT.indexOf(kode) >= 0) return kode;
    }
    return "en"; /* bahasa dunia lain: Inggris sebagai jembatan */
  }
  var bahasa = pilihBahasa();
  document.documentElement.lang = bahasa;
  document.documentElement.dir = bahasa === "ar" ? "rtl" : "ltr";
  if (bahasa === "ar") {
    var logo = document.querySelector(".logo");
    if (logo) logo.style.direction = "ltr"; /* merek AlatGratis tidak terbalik */
  }
  window.__bahasaAktif = bahasa;
  if (bahasa === "id") return;

  var TEKS = {}, POLA = [];
  function rapikan(s) { return String(s).replace(/\s+/g, " ").trim(); }
  function terjemahTeks(asli) {
    if (asli == null) return asli;
    var kunci = rapikan(asli);
    if (!kunci) return asli;
    if (Object.prototype.hasOwnProperty.call(TEKS, kunci)) return TEKS[kunci];
    var hasil = kunci, berubah = false;
    for (var i = 0; i < POLA.length; i++) {
      if (POLA[i][0].test(hasil)) { hasil = hasil.replace(POLA[i][0], POLA[i][1]); berubah = true; }
    }
    return berubah ? hasil : asli;
  }
  /* Dipakai app.js untuk pesan status & contoh isian. */
  window.__t = terjemahTeks;

  function terjemahSimpul(simpul) {
    var asli = simpul.nodeValue;
    if (!asli || !rapikan(asli)) return;
    var induk = simpul.parentNode;
    if (induk && (induk.nodeName === "SCRIPT" || induk.nodeName === "STYLE" || induk.nodeName === "TEXTAREA")) return;
    if (induk && induk.closest && induk.closest(".logo")) return; /* merek AlatGratis utuh */
    var hasil = terjemahTeks(asli);
    if (hasil !== asli) {
      var depan = /^\s/.test(asli) ? " " : "";
      var belakang = /\s$/.test(asli) ? " " : "";
      simpul.nodeValue = depan + hasil + belakang;
    }
  }
  var ATRIBUT = ["placeholder", "title", "aria-label", "alt"];
  function terjemahElemen(el) {
    if (!el || el.nodeType !== 1) return;
    for (var i = 0; i < ATRIBUT.length; i++) {
      var v = el.getAttribute && el.getAttribute(ATRIBUT[i]);
      if (v) { var h = terjemahTeks(v); if (h !== v) el.setAttribute(ATRIBUT[i], h); }
    }
    if (el.nodeName === "INPUT" && /^(button|submit|reset)$/.test(el.type || "") && el.value) {
      var hv = terjemahTeks(el.value); if (hv !== el.value) el.value = hv;
    }
    if (el.nodeName === "META") {
      var nama = el.getAttribute("name") || el.getAttribute("property") || "";
      if (/^(description|og:title|og:description|twitter:title|twitter:description)$/.test(nama)) {
        var isi = el.getAttribute("content");
        if (isi) { var hm = terjemahTeks(isi); if (hm !== isi) el.setAttribute("content", hm); }
      }
      if (nama === "og:locale") el.setAttribute("content", bahasa + "_" + bahasa.toUpperCase());
    }
  }
  function terjemahPohon(akar) {
    if (!akar) return;
    if (akar.nodeType === 3) { terjemahSimpul(akar); return; }
    if (akar.nodeType !== 1 && akar.nodeType !== 9) return;
    if (akar.nodeType === 1) terjemahElemen(akar);
    var jalan = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var simpul;
    while ((simpul = jalan.nextNode())) {
      if (simpul.nodeType === 3) terjemahSimpul(simpul);
      else terjemahElemen(simpul);
    }
  }
  function mulai() {
    var kamus = window.__KAMUS_ISI || {};
    TEKS = kamus.teks || {};
    POLA = (kamus.pola || []).map(function (p) { return [new RegExp(p[0]), p[1]]; });
    if (document.title) { var j = terjemahTeks(document.title); if (j !== document.title) document.title = j; }
    terjemahPohon(document.documentElement);
    /* Pesan dinamis: status alat, modal sponsor/unduh, hitung mundur,
       pratinjau dokumen, daftar berkas — semua ikut bahasa aktif. */
    var pengamat = new MutationObserver(function (daftar) {
      pengamat.disconnect();
      for (var i = 0; i < daftar.length; i++) {
        var m = daftar[i];
        if (m.type === "characterData") terjemahSimpul(m.target);
        else if (m.type === "attributes") terjemahElemen(m.target);
        else for (var k = 0; k < m.addedNodes.length; k++) terjemahPohon(m.addedNodes[k]);
      }
      sambung();
    });
    function sambung() {
      pengamat.observe(document.documentElement, {
        childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ATRIBUT.concat(["content"])
      });
    }
    sambung();
  }
  var skrip = document.createElement("script");
  skrip.src = "bahasa-isi-" + bahasa + ".js?v=20270101a";
  skrip.onload = mulai;
  skrip.onerror = function () { /* kamus gagal muat: halaman tetap utuh bahasa asal */ };
  document.head.appendChild(skrip);
})();
