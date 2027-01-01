/* AlatGratis — semua proses lokal di browser. Tidak ada unggahan ke server.
   Slot monetisasi: isi SLOT di bawah saat sponsor/afiliasi/AdSense siap.
   Aturan main: label Sponsor/Afiliasi selalu tampil, slot tidak menutup tombol,
   tidak ada popunder, tidak ada klik paksa, tidak ada tombol unduh samaran. */
'use strict';
const SLOT = {
  // Contoh sponsor lokal: { judul:'...', teks:'...', tautan:'https://...', label:'Sponsor' }
  sponsorAtas: null,
  sponsorTengah: null,
  sponsorBawah: null,
  // Slot afiliasi terisi promosi sendiri (CAMOU/Chattaja) langsung di HTML
  // tiap halaman — tetap tampil walau JavaScript mati. Jangan ditimpa dari sini.
  afiliasi: null,
  // AdSense: isi client+slot setelah disetujui Google, lalu muat skrip resmi di halaman.
  adsenseClient: '',
  adsenseSlot: '',
  adsterra: {
    native: 'f80b83c8d42feb6c068b2e7f281117a4',
    banner300: '7a4832f96b76df35d00d3b08910b961d',
    banner320: '8f6ede84896c51b1c9cc4b50e5b5b0c5',
    banner728: '3466b0702cab78681ed0421de4a32a97'
  }
};

const $ = (s, r = document) => r.querySelector(s);
/* Terjemahan isi penuh (bahasa.js): pesan status & contoh isian ikut bahasa aktif. */
const T = s => (window.__t ? window.__t(s) : s);
const EN_DOK = {'Nama Kamu':'Your Name','Nama Perusahaan':'Company Name','Nama Usaha':'Business Name',
'Nama Pelanggan':'Customer Name','posisi yang dilamar':'the position applied for','Bapak/Ibu HRD':'Dear Hiring Manager',
'Ringkasan':'Summary','Pengalaman Kerja':'Work Experience','Pendidikan':'Education','Keahlian':'Skills',
'Sertifikat & Bahasa':'Certificates & Languages','KWITANSI':'RECEIPT','Sudah terima dari':'Received from',
'Tagihan untuk':'Billed to','Tanggal:':'Date:','Jatuh tempo:':'Due date:','Subtotal':'Subtotal',
'Diskon':'Discount','Pajak/PPN':'Tax/VAT','Ongkos kirim':'Shipping','Jumlah diterima':'Amount received',
'Total tagihan':'Total due','Sudah dibayar':'Already paid','Sisa tagihan':'Balance due','Terbilang:':'Amount in words:',
'Hal: Lamaran Pekerjaan sebagai':'Subject: Job Application for','Kepada Yth.':'Dear Sir/Madam','di tempat':'',
'Hormat saya,':'Sincerely,','Dengan hormat,':'Dear Sir/Madam,',
'Berdasarkan informasi lowongan':'Based on the job vacancy information','dari':'from',
', saya bermaksud melamar pekerjaan sebagai':', I would like to apply for the position of','di':'at',
'Saya memiliki semangat belajar tinggi, disiplin, dan mampu bekerja sama dalam tim maupun secara mandiri.':'I am eager to learn, disciplined, and able to work well both in a team and independently.',
'Keahlian yang saya miliki antara lain':'My skills include',
'Saya siap mengikuti proses seleksi dan wawancara sesuai jadwal yang Bapak/Ibu tentukan.':'I am ready to join the selection process and interview at your scheduled time.',
'Saya dapat dihubungi melalui':'I can be reached at',
'Sebagai bahan pertimbangan, bersama surat ini saya lampirkan':'For your consideration, I have attached',
'Demikian surat lamaran ini saya buat dengan sebenar-benarnya. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.':'This application letter is made truthfully. Thank you for your attention.',
'CV, fotokopi KTP, ijazah, dan pas foto':'CV, copy of ID card, diploma, and ID photo'};
const LATIN = ['id','en','es','pt','de','fr'];
const Tpdf = s => {
  const b = window.__bahasaAktif || 'id';
  if (b === 'id') return s;
  if (LATIN.includes(b)) return T(s);
  return EN_DOK[s] != null ? EN_DOK[s] : s;
};
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function formatUkuran(bytes) {
  const koma = !window.__bahasaAktif || window.__bahasaAktif === 'id';
  const des = n => koma ? n.replace('.', ',') : n;
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return des((bytes / 1024).toFixed(1)) + ' KB';
  return des((bytes / 1024 / 1024).toFixed(2)) + ' MB';
}
function unduhLangsung(blob, nama) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
/* Iklan Sponsor singkat sebelum unduh — berlaku semua alat karena semua
   unduhan lewat unduhBlob(). Aturan jujur: label Sponsor jelas, tombol
   unduh tetap menuju file asli (bukan iklan), tombol unduh aktif sesudah 5 detik, tombol × jelas,
   modal menutup otomatis pada 15 detik lalu file turun, dan sesudah
   tampil sekali unduhan berikutnya 90 detik bebas iklan supaya unduh
   banyak file sekaligus tidak terpotong-potong. */
let antreanUnduh = [], modalUnduhTerbuka = false, iklanUnduhTerakhir = 0;
function unduhBlob(blob, nama) {
  if (modalUnduhTerbuka) { antreanUnduh.push([blob, nama]); return; }
  if (Date.now() - iklanUnduhTerakhir < 90000) { unduhLangsung(blob, nama); return; }
  antreanUnduh.push([blob, nama]);
  tampilIklanUnduh();
}
function tampilIklanUnduh() {
  modalUnduhTerbuka = true;
  iklanUnduhTerakhir = Date.now();
  const latar = document.createElement('div');
  latar.className = 'iklan-unduh-latar';
  latar.innerHTML =
    '<div class="iklan-unduh" role="dialog" aria-modal="true" aria-label="Iklan sponsor sebelum unduh">' +
    '<button type="button" class="iklan-unduh-tutup" aria-label="Tutup iklan">×</button>' +
    '<span class="label">Sponsor</span>' +
    '<p>File kamu sudah siap. Iklan sponsor singkat ini yang bikin alatnya tetap gratis.</p>' +
    '<div class="iklan-unduh-slot"></div>' +
    '<p class="iklan-unduh-hitung" aria-live="polite">Tombol unduh aktif dalam 5 detik. Modal menutup otomatis dalam 15 detik.</p>' +
    '<button type="button" class="btn iklan-unduh-btn" disabled>Tunggu 5 detik…</button>' +
    '</div>';
  document.body.appendChild(latar);
  try { latar.querySelector('.iklan-unduh-slot').appendChild(bingkaiAdsterra('bawah')); } catch (e) { /* iklan gagal muat tidak boleh memblokir unduhan */ }
  const btn = latar.querySelector('.iklan-unduh-btn');
  const teksHitung = latar.querySelector('.iklan-unduh-hitung');
  let sisaAktif = 5, sisaTutup = 15, selesai = false;
  const timer = setInterval(() => {
    sisaTutup--;
    if (sisaAktif > 0) sisaAktif--;
    if (sisaAktif === 0 && btn.disabled) {
      btn.disabled = false;
      btn.textContent = '⬇ Unduh file sekarang';
      btn.focus();
    } else if (sisaAktif > 0) {
      btn.textContent = 'Tunggu ' + sisaAktif + ' detik…';
    }
    teksHitung.textContent = sisaAktif > 0
      ? 'Tombol unduh aktif dalam ' + sisaAktif + ' detik. Modal menutup otomatis dalam ' + sisaTutup + ' detik.'
      : 'Modal menutup otomatis dalam ' + sisaTutup + ' detik.';
    if (sisaTutup <= 0) unduhAntrean();
  }, 1000);
  function tutup() {
    if (selesai) return;
    selesai = true;
    clearInterval(timer);
    document.removeEventListener('keydown', esc);
    latar.remove();
    modalUnduhTerbuka = false;
  }
  function unduhAntrean() {
    const antrean = antreanUnduh; antreanUnduh = [];
    tutup();
    antrean.forEach(([blob, nama], i) => setTimeout(() => unduhLangsung(blob, nama), i * 450));
  }
  function esc(e) { if (e.key === 'Escape') { antreanUnduh = []; tutup(); } }
  document.addEventListener('keydown', esc);
  latar.querySelector('.iklan-unduh-tutup').addEventListener('click', () => { antreanUnduh = []; tutup(); });
  btn.addEventListener('click', unduhAntrean);
}
function status(el, jenis, teks) {
  if (!el) return;
  el.className = 'status ' + jenis;
  el.textContent = window.__t ? window.__t(teks) : teks;
}
async function muatGambar(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((ok, gagal) => { img.onload = ok; img.onerror = gagal; img.src = url; });
    return img;
  } finally { /* URL dibiarkan hidup selama gambar dipakai; dibersihkan browser saat halaman tutup */ }
}
function kanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function blobKanvas(c, tipe, kualitas) {
  return new Promise((ok, gagal) => c.toBlob(b => b ? ok(b) : gagal(new Error('Gagal membuat berkas.')), tipe, kualitas));
}

/* ---------- slot sponsor/afiliasi ---------- */
function bingkaiAdsterra(jenis) {
  const a = SLOT.adsterra;
  let lebar, tinggi, isi;
  if (jenis === 'native') {
    lebar = Math.min(728, document.documentElement.clientWidth - 56);
    tinggi = 280;
    isi = '<script async="async" data-cfasync="false" src="https://bauval.org/21/' + a.native + '"><\/script>' +
      '<div id="container-' + a.native + '"></div>';
  } else {
    const desktop = jenis === 'atas' && window.innerWidth >= 760;
    const key = jenis === 'atas' ? (desktop ? a.banner728 : a.banner320) : a.banner300;
    lebar = jenis === 'atas' ? (desktop ? 728 : 320) : 300;
    tinggi = jenis === 'atas' ? (desktop ? 90 : 50) : 250;
    isi = '<script>atOptions={\'key\':\'' + key + '\',\'format\':\'iframe\',\'height\':' + tinggi +
      ',\'width\':' + lebar + ',\'params\':{}};<\/script>' +
      '<script src="https://bauval.org/22/' + key + '"><\/script>';
  }
  const frame = document.createElement('iframe');
  frame.title = 'Iklan sponsor';
  frame.loading = 'lazy';
  frame.width = lebar; frame.height = tinggi;
  frame.style.cssText = 'display:block;margin:8px auto 0;border:0;max-width:100%;overflow:hidden;background:transparent';
  frame.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;overflow:hidden;background:transparent;text-align:center}</style></head><body>' + isi + '</body></html>';
  return frame;
}
function pasangSlot() {
  const peta = { atas: SLOT.sponsorAtas, tengah: SLOT.sponsorTengah, bawah: SLOT.sponsorBawah, afiliasi: SLOT.afiliasi };
  $$('.slot-iklan[data-slot]').forEach(el => {
    // Promosi sendiri sudah tertulis lengkap di HTML; jangan ditimpa/dihapus.
    if (el.classList.contains('promo-sendiri')) return;
    if (['atas', 'tengah', 'bawah'].includes(el.dataset.slot)) {
      el.innerHTML = '<span class="label">Sponsor</span>';
      el.appendChild(bingkaiAdsterra(el.dataset.slot === 'tengah' ? 'native' : el.dataset.slot));
      return;
    }
    const isi = peta[el.dataset.slot];
    if (isi && isi.tautan) {
      el.innerHTML = '';
      const label = document.createElement('span'); label.className = 'label'; label.textContent = isi.label || 'Sponsor';
      const judul = document.createElement('strong'); judul.textContent = isi.judul;
      const teks = document.createElement('p'); teks.textContent = isi.teks || '';
      const a = document.createElement('a');
      a.href = isi.tautan; a.target = '_blank'; a.rel = 'sponsored noopener'; a.textContent = isi.cta || 'Lihat penawaran →';
      el.append(label, judul, teks, a);
    }
    // Bila kosong: tampil promosi alat sendiri yang sudah tertulis di HTML (bukan iklan samaran).
  });
}

/* Slot kosong jangan jadi kotak putih: cek kreatif nyata di iframe,
   collapse sesudah 6-9 detik bila jaringan no-fill, buka lagi bila terisi. */
function slotTerisi(el) {
  for (const n of el.querySelectorAll('iframe')) {
    if (!n.srcdoc) continue;
    try {
      const d = n.contentDocument;
      const isi = d && d.body && d.body.querySelector('iframe,img,a,ins');
      if (isi) { const r = isi.getBoundingClientRect(); if (r.width > 40 && r.height > 20) return true; }
    } catch (e) {}
  }
  return false;
}
function rapikanSlotKosong() {
  $$('.slot-iklan[data-slot]:not(.promo-sendiri)').forEach(el => {
    const terisi = slotTerisi(el);
    el.classList.toggle('slot-kosong', !terisi);
    el.classList.toggle('slot-menunggu', !terisi);
  });
}
document.addEventListener('DOMContentLoaded', () => {
  [6000, 9000, 15000].forEach(ms => setTimeout(rapikanSlotKosong, ms));
});

/* ---------- dropzone umum ---------- */
function pasangDrop(dropEl, inputEl, terima) {
  if (!dropEl || !inputEl) return;
  // Kotak unggah adalah <label for="berkas">: ketukan membuka pemilih berkas
  // secara native dari browser, TANPA JavaScript. Jangan tambah handler klik
  // programatik di atasnya — klik ganda (label + input.click()) di Chrome HP
  // bisa membuka lalu langsung menutup pemilih berkas. Handler klik hanya
  // untuk cadangan bila suatu hari kotaknya bukan label.
  const labelLangsung = dropEl.tagName === 'LABEL' && dropEl.htmlFor === inputEl.id;
  if (!labelLangsung) {
    dropEl.addEventListener('click', e => { if (e.target !== inputEl) inputEl.click(); });
  }
  dropEl.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputEl.click(); }
  });
  const serahkan = files => {
    if (!files.length) return;
    Promise.resolve(terima(files)).catch(() => {
      status($('#status'), 'gagal',
        'Berkas itu tidak bisa dibaca browser. Untuk foto pilih JPG/PNG/WebP (HEIC sering gagal), untuk PDF pastikan tidak terkunci.');
    });
  };
  ['dragover', 'dragenter'].forEach(ev => dropEl.addEventListener(ev, e => { e.preventDefault(); dropEl.classList.add('serak'); }));
  ['dragleave', 'drop'].forEach(ev => dropEl.addEventListener(ev, e => { e.preventDefault(); dropEl.classList.remove('serak'); }));
  dropEl.addEventListener('drop', e => serahkan([...e.dataTransfer.files]));
  inputEl.addEventListener('change', () => { const f = [...inputEl.files]; inputEl.value = ''; serahkan(f); });
}

/* ---------- 1. Kompres foto target KB ---------- */
async function kompresFoto(img, targetKB, tipe) {
  const target = targetKB * 1024;
  let skala = 1, terbaik = null;
  for (let putaran = 0; putaran < 7; putaran++) {
    const w = Math.max(16, Math.round(img.naturalWidth * skala));
    const h = Math.max(16, Math.round(img.naturalHeight * skala));
    const c = kanvas(w, h);
    const ctx = c.getContext('2d');
    if (tipe === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(img, 0, 0, w, h);
    let lo = 0.05, hi = 0.96, pas = null;
    for (let i = 0; i < 9; i++) {
      const q = (lo + hi) / 2;
      const b = await blobKanvas(c, tipe, q);
      if (!terbaik || b.size < terbaik.blob.size) terbaik = { blob: b, w, h, q };
      if (b.size <= target) { pas = { blob: b, w, h, q }; lo = q; } else hi = q;
    }
    if (pas) return pas;
    skala *= 0.78; // masih kegedean: kecilkan dimensi, coba lagi
  }
  return terbaik;
}
function initKompres() {
  const drop = $('#drop'), input = $('#berkas'), st = $('#status');
  if (!drop || !$('#target')) return;
  let img = null, berkasAsli = null, hasil = null;
  pasangDrop(drop, input, async files => {
    const f = files.find(x => x.type.startsWith('image/'));
    if (!f) return status(st, 'gagal', 'Berkas itu bukan gambar. Pilih foto JPG, PNG, atau WebP.');
    berkasAsli = f; img = await muatGambar(f); hasil = null;
    $('#pratinjau').innerHTML = ''; const p = document.createElement('img'); p.src = URL.createObjectURL(f); p.alt = 'Foto asli';
    $('#pratinjau').appendChild(p);
    $('#stat-asli').textContent = formatUkuran(f.size);
    $('#stat-dimensi').textContent = img.naturalWidth + ' × ' + img.naturalHeight + ' px';
    $('#stat-hasil').textContent = '—'; $('#stat-hemat').textContent = '—';
    $('#btn-proses').disabled = false; $('#btn-unduh').disabled = true;
    status(st, 'info', 'Foto siap. Pilih target ukuran lalu tekan Kompres.');
  });
  $$('.chip[data-target]').forEach(ch => ch.addEventListener('click', () => {
    $$('.chip[data-target]').forEach(x => x.classList.remove('pilih'));
    ch.classList.add('pilih'); $('#target').value = ch.dataset.target;
  }));
  $('#btn-proses').addEventListener('click', async () => {
    if (!img) return;
    const target = Math.max(10, Number($('#target').value) || 200);
    const tipe = $('#format').value;
    status(st, 'info', 'Mengompres di HP/komputer kamu…');
    try {
      hasil = await kompresFoto(img, target, tipe);
      $('#pratinjau').innerHTML = ''; const p = document.createElement('img');
      p.src = URL.createObjectURL(hasil.blob); p.alt = 'Hasil kompres';
      $('#pratinjau').appendChild(p);
      $('#stat-hasil').textContent = formatUkuran(hasil.blob.size);
      const hemat = Math.max(0, Math.round((1 - hasil.blob.size / berkasAsli.size) * 100));
      $('#stat-hemat').textContent = hemat + '% lebih kecil';
      $('#btn-unduh').disabled = false;
      status(st, 'ok', hasil.blob.size <= target * 1024
        ? 'Beres! ' + formatUkuran(berkasAsli.size) + ' → ' + formatUkuran(hasil.blob.size) + ' (' + hasil.w + '×' + hasil.h + ' px). Data lokasi foto (EXIF) ikut terhapus.'
        : 'Sudah sekecil mungkin: ' + formatUkuran(hasil.blob.size) + '. Target ' + target + ' KB terlalu kecil untuk foto ini, coba naikkan target.');
    } catch (e) { status(st, 'gagal', e.message); }
  });
  $('#btn-unduh').addEventListener('click', () => {
    if (!hasil) return;
    const ext = $('#format').value === 'image/webp' ? 'webp' : 'jpg';
    unduhBlob(hasil.blob, 'foto-kompres.' + ext);
  });
}

/* ---------- 2. JPG ke PDF ---------- */
async function buatPDF(daftar, opsi) {
  // daftar: [{img}] ; opsi: {kertas:'a4'|'letter'|'pas', marginMm}
  const halaman = [];
  for (const item of daftar) {
    const c = kanvas(item.img.naturalWidth, item.img.naturalHeight);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(item.img, 0, 0);
    const jpeg = new Uint8Array(await (await blobKanvas(c, 'image/jpeg', 0.92)).arrayBuffer());
    halaman.push({ jpeg, w: c.width, h: c.height });
  }
  const enc = new TextEncoder();
  const potongan = []; let panjang = 0;
  const tulis = s => { const b = typeof s === 'string' ? enc.encode(s) : s; potongan.push(b); panjang += b.length; };
  const offset = [];
  tulis('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  const nObj = 2 + halaman.length * 3;
  const kids = halaman.map((_, i) => (3 + i * 3) + ' 0 R').join(' ');
  const objek = [];
  objek[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objek[2] = '<< /Type /Pages /Kids [' + kids + '] /Count ' + halaman.length + ' >>';
  halaman.forEach((pg, i) => {
    const idHalaman = 3 + i * 3, idGambar = idHalaman + 1, idIsi = idHalaman + 2;
    let lebarPt, tinggiPt;
    if (opsi.kertas === 'pas') { lebarPt = pg.w * 72 / 150; tinggiPt = pg.h * 72 / 150; }
    else {
      const dasar = opsi.kertas === 'letter' ? [612, 792] : [595.28, 841.89];
      const lanskap = pg.w > pg.h;
      lebarPt = lanskap ? dasar[1] : dasar[0];
      tinggiPt = lanskap ? dasar[0] : dasar[1];
    }
    const margin = (opsi.marginMm || 0) * 72 / 25.4;
    const ruangW = lebarPt - margin * 2, ruangH = tinggiPt - margin * 2;
    const skala = Math.min(ruangW / pg.w, ruangH / pg.h);
    const gambarW = pg.w * skala, gambarH = pg.h * skala;
    const x = (lebarPt - gambarW) / 2, y = (tinggiPt - gambarH) / 2;
    objek[idHalaman] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + lebarPt.toFixed(2) + ' ' + tinggiPt.toFixed(2) +
      '] /Resources << /XObject << /Im0 ' + idGambar + ' 0 R >> >> /Contents ' + idIsi + ' 0 R >>';
    objek[idGambar] = { kamus: '<< /Type /XObject /Subtype /Image /Width ' + pg.w + ' /Height ' + pg.h +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.jpeg.length + ' >>', aliran: pg.jpeg };
    const isi = 'q ' + gambarW.toFixed(2) + ' 0 0 ' + gambarH.toFixed(2) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' cm /Im0 Do Q';
    objek[idIsi] = { kamus: '<< /Length ' + isi.length + ' >>', aliran: enc.encode(isi) };
  });
  for (let i = 1; i <= nObj; i++) {
    offset[i] = panjang;
    tulis(i + ' 0 obj\n');
    const o = objek[i];
    if (typeof o === 'string') tulis(o + '\n');
    else { tulis(o.kamus + '\nstream\n'); tulis(o.aliran); tulis('\nendstream\n'); }
    tulis('endobj\n');
  }
  const awalXref = panjang;
  tulis('xref\n0 ' + (nObj + 1) + '\n0000000000 65535 f \n');
  for (let i = 1; i <= nObj; i++) tulis(String(offset[i]).padStart(10, '0') + ' 00000 n \n');
  tulis('trailer\n<< /Size ' + (nObj + 1) + ' /Root 1 0 R >>\nstartxref\n' + awalXref + '\n%%EOF');
  return new Blob(potongan, { type: 'application/pdf' });
}
function initPdf() {
  const drop = $('#drop'), input = $('#berkas'), st = $('#status'), daftarEl = $('#daftar');
  if (!drop || !daftarEl) return;
  let daftar = [];
  function gambarDaftar() {
    daftarEl.innerHTML = '';
    daftar.forEach((item, i) => {
      const li = document.createElement('li');
      const im = document.createElement('img'); im.src = item.url; im.alt = '';
      const nama = document.createElement('span'); nama.className = 'nama';
      nama.textContent = (i + 1) + '. ' + item.nama + ' (' + formatUkuran(item.ukuran) + ')';
      const hapus = document.createElement('button'); hapus.textContent = '✕'; hapus.title = 'Hapus';
      hapus.addEventListener('click', () => { daftar.splice(i, 1); gambarDaftar(); });
      li.append(im, nama, hapus); daftarEl.appendChild(li);
    });
    $('#btn-proses').disabled = daftar.length === 0;
    $('#stat-jumlah').textContent = daftar.length + ' gambar';
  }
  pasangDrop(drop, input, async files => {
    for (const f of files.filter(x => x.type.startsWith('image/'))) {
      daftar.push({ img: await muatGambar(f), nama: f.name, ukuran: f.size, url: URL.createObjectURL(f) });
    }
    gambarDaftar();
    if (daftar.length) status(st, 'info', daftar.length + ' gambar siap. Urutan halaman mengikuti urutan daftar.');
  });
  $('#btn-proses').addEventListener('click', async () => {
    status(st, 'info', 'Menyusun PDF di perangkat kamu…');
    try {
      const pdf = await buatPDF(daftar, { kertas: $('#kertas').value, marginMm: Number($('#margin').value) || 0 });
      $('#stat-hasil').textContent = formatUkuran(pdf.size);
      unduhBlob(pdf, 'gambar-ke-pdf.pdf');
      status(st, 'ok', 'PDF beres (' + formatUkuran(pdf.size) + ', ' + daftar.length + ' halaman). Selesaikan unduhan pada jendela yang muncul.');
    } catch (e) { status(st, 'gagal', e.message); }
  });
}

/* ---------- 3. Buat QR ---------- */
function initQr() {
  const st = $('#status'); if (!$('#teks-qr')) return;
  const jenisEl = $('#jenis');
  function segarkanJenis() {
    ['teks', 'wifi', 'kontak'].forEach(j => { const el = $('#bidang-' + j); if (el) el.style.display = jenisEl.value === j ? '' : 'none'; });
  }
  jenisEl.addEventListener('change', segarkanJenis); segarkanJenis();
  function isiQR() {
    if (jenisEl.value === 'wifi') {
      const esc = s => s.replace(/([\\;,:"])/g, '\\$1');
      return 'WIFI:T:' + $('#wifi-jenis').value + ';S:' + esc($('#wifi-nama').value.trim()) +
        ';P:' + esc($('#wifi-sandi').value) + ';;';
    }
    if (jenisEl.value === 'kontak') {
      return 'BEGIN:VCARD\nVERSION:3.0\nFN:' + $('#kontak-nama').value.trim() +
        '\nTEL:' + $('#kontak-telepon').value.trim() +
        ($('#kontak-email').value.trim() ? '\nEMAIL:' + $('#kontak-email').value.trim() : '') + '\nEND:VCARD';
    }
    return $('#teks-qr').value.trim();
  }
  let kanvasHasil = null;
  $('#btn-proses').addEventListener('click', () => {
    const isi = isiQR();
    if (!isi || isi === 'WIFI:T:WPA;S:;P:;;') return status(st, 'gagal', 'Isi dulu teks/tautan/nama WiFi-nya.');
    try {
      kanvasHasil = kanvas(1024, 1024);
      const r = QRAlat.gambarQR(kanvasHasil, isi, { piksel: 1024, warna: $('#warna').value, latar: '#ffffff' });
      const wadah = $('#pratinjau'); wadah.innerHTML = '';
      const tampil = kanvas(1024, 1024); tampil.getContext('2d').drawImage(kanvasHasil, 0, 0);
      wadah.appendChild(tampil);
      $('#stat-versi').textContent = 'Versi ' + r.versi + ' (' + r.ukuran + '×' + r.ukuran + ' kotak)';
      $('#btn-unduh').disabled = false;
      status(st, 'ok', 'QR beres. Coba pindai pakai kamera HP sebelum dicetak/dibagikan.');
    } catch (e) { status(st, 'gagal', e.message); }
  });
  $('#btn-unduh').addEventListener('click', async () => {
    if (kanvasHasil) unduhBlob(await blobKanvas(kanvasHasil, 'image/png'), 'qr-code.png');
  });
}

/* ---------- 4. Stiker WA ---------- */
function gambarStiker(img, opsi) {
  const S = 512, c = kanvas(S, S), ctx = c.getContext('2d');
  if (opsi.latar !== 'transparan') { ctx.fillStyle = opsi.latar; ctx.fillRect(0, 0, S, S); }
  const skalaDasar = Math.max(S / img.naturalWidth, S / img.naturalHeight) * opsi.zoom;
  const w = img.naturalWidth * skalaDasar, h = img.naturalHeight * skalaDasar;
  const x = (S - w) / 2 + opsi.geserX, y = (S - h) / 2 + opsi.geserY;
  ctx.drawImage(img, x, y, w, h);
  const teks = (opsi.teks || '').trim();
  if (teks) {
    ctx.font = '900 54px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#17233b'; ctx.lineWidth = 12;
    ctx.strokeText(teks, S / 2, S - 22, S - 36);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(teks, S / 2, S - 22, S - 36);
  }
  return c;
}
function initStiker() {
  const drop = $('#drop'), input = $('#berkas'), st = $('#status');
  if (!drop || !$('#zoom')) return;
  let img = null;
  function tampil() {
    if (!img) return;
    const c = gambarStiker(img, {
      zoom: Number($('#zoom').value), geserX: Number($('#geser-x').value),
      geserY: Number($('#geser-y').value), teks: $('#teks-stiker').value, latar: $('#latar').value
    });
    const wadah = $('#pratinjau'); wadah.innerHTML = ''; wadah.appendChild(c);
    $('#btn-unduh').disabled = false; $('#btn-unduh-png').disabled = false;
    return c;
  }
  pasangDrop(drop, input, async files => {
    const f = files.find(x => x.type.startsWith('image/'));
    if (!f) return status(st, 'gagal', 'Berkas itu bukan gambar.');
    img = await muatGambar(f); tampil();
    status(st, 'info', 'Geser/zoom sampai pas, tambah tulisan kalau mau, lalu unduh WebP 512×512.');
  });
  ['zoom', 'geser-x', 'geser-y', 'teks-stiker', 'latar'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', tampil);
  });
  $('#btn-unduh').addEventListener('click', async () => {
    const c = tampil(); if (!c) return;
    let blob = await blobKanvas(c, 'image/webp', 0.9);
    let q = 0.9;
    while (blob.size > 100 * 1024 && q > 0.3) { q -= 0.15; blob = await blobKanvas(c, 'image/webp', q); }
    unduhBlob(blob, 'stiker-512.webp');
    status(st, 'ok', 'Stiker WebP 512×512 (' + formatUkuran(blob.size) + ') siap diunduh. Masukkan ke paket stiker lewat aplikasi pembuat stiker di HP kamu.');
  });
  $('#btn-unduh-png').addEventListener('click', async () => {
    const c = tampil(); if (c) unduhBlob(await blobKanvas(c, 'image/png'), 'stiker-512.png');
  });
}

/* ---------- 5. Ubah ukuran / pas foto ---------- */
function ubahUkuran(img, w, h, mode, latar) {
  const c = kanvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = latar; ctx.fillRect(0, 0, w, h);
  const skala = mode === 'isi'
    ? Math.max(w / img.naturalWidth, h / img.naturalHeight)
    : Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * skala, dh = img.naturalHeight * skala;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  return c;
}
function initResize() {
  const drop = $('#drop'), input = $('#berkas'), st = $('#status');
  if (!drop || !$('#lebar')) return;
  let img = null, berkasAsli = null;
  pasangDrop(drop, input, async files => {
    const f = files.find(x => x.type.startsWith('image/'));
    if (!f) return status(st, 'gagal', 'Berkas itu bukan gambar.');
    berkasAsli = f; img = await muatGambar(f);
    $('#pratinjau').innerHTML = ''; const p = document.createElement('img');
    p.src = URL.createObjectURL(f); p.alt = 'Foto asli'; $('#pratinjau').appendChild(p);
    $('#stat-asli').textContent = img.naturalWidth + ' × ' + img.naturalHeight + ' px';
    $('#btn-proses').disabled = false;
    status(st, 'info', 'Pilih ukuran tujuan lalu tekan Ubah Ukuran.');
  });
  $$('.chip[data-ukuran]').forEach(ch => ch.addEventListener('click', () => {
    $$('.chip[data-ukuran]').forEach(x => x.classList.remove('pilih'));
    ch.classList.add('pilih');
    const [w, h] = ch.dataset.ukuran.split('x');
    $('#lebar').value = w; $('#tinggi').value = h;
  }));
  $('#btn-proses').addEventListener('click', async () => {
    if (!img) return;
    const w = Math.min(6000, Math.max(16, Number($('#lebar').value) || 354));
    const h = Math.min(6000, Math.max(16, Number($('#tinggi').value) || 472));
    const c = ubahUkuran(img, w, h, $('#mode').value, $('#latar').value);
    const tipe = $('#format').value;
    const blob = await blobKanvas(c, tipe, 0.92);
    $('#pratinjau').innerHTML = ''; $('#pratinjau').appendChild(c);
    $('#stat-hasil').textContent = w + ' × ' + h + ' px · ' + formatUkuran(blob.size);
    const ext = tipe === 'image/png' ? 'png' : 'jpg';
    unduhBlob(blob, 'foto-' + w + 'x' + h + '.' + ext);
    status(st, 'ok', 'Beres, hasil ' + w + '×' + h + ' px siap diunduh. Untuk pas foto cetak, ukuran ini setara 300 dpi.');
  });
}


/* ---------- 6. JPG ke PNG / PNG ke JPG ---------- */
function namaDasar(nama) {
  return (nama || 'berkas').replace(/\.[^.]+$/, '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'berkas';
}
function initKonverterGambar() {
  const drop = $('#drop'), input = $('#berkas'), st = $('#status'), arahEl = $('#arah-konversi');
  if (!drop || !arahEl) return;
  const kePng = arahEl.value === 'png';
  let daftar = [], hasil = [];
  function gambarDaftar() {
    const el = $('#daftar'); el.innerHTML = '';
    daftar.forEach((item, i) => {
      const li = document.createElement('li');
      const im = document.createElement('img'); im.src = item.url; im.alt = '';
      const nama = document.createElement('span'); nama.className = 'nama';
      nama.textContent = (i + 1) + '. ' + item.file.name + ' (' + formatUkuran(item.file.size) + ')';
      const hapus = document.createElement('button'); hapus.textContent = '✕'; hapus.title = 'Hapus';
      hapus.addEventListener('click', () => { daftar.splice(i, 1); hasil = []; gambarDaftar(); });
      li.append(im, nama, hapus); el.appendChild(li);
    });
    $('#btn-proses').disabled = daftar.length === 0;
    $('#btn-unduh').disabled = hasil.length === 0;
    $('#stat-jumlah').textContent = daftar.length + ' gambar';
    if (!hasil.length) $('#stat-hasil').textContent = '—';
  }
  pasangDrop(drop, input, async files => {
    const gambar = files.filter(x => x.type.startsWith('image/'));
    if (!gambar.length) return status(st, 'gagal', 'Berkas itu bukan gambar. Pilih JPG, PNG, atau WebP.');
    for (const f of gambar) daftar.push({ file: f, img: await muatGambar(f), url: URL.createObjectURL(f) });
    hasil = []; gambarDaftar();
    const p = $('#pratinjau'); p.innerHTML = '';
    const im = document.createElement('img'); im.src = daftar[daftar.length - 1].url; im.alt = 'Gambar dipilih'; p.appendChild(im);
    status(st, 'info', daftar.length + ' gambar siap diubah ke ' + (kePng ? 'PNG' : 'JPG') + '. Tekan tombol ubah.');
  });
  $('#btn-proses').addEventListener('click', async () => {
    status(st, 'info', 'Mengubah format di perangkat kamu…');
    try {
      hasil = [];
      for (const item of daftar) {
        const c = kanvas(item.img.naturalWidth, item.img.naturalHeight);
        const ctx = c.getContext('2d');
        if (!kePng) { ctx.fillStyle = $('#latar-jpg') ? $('#latar-jpg').value : '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(item.img, 0, 0);
        const blob = kePng ? await blobKanvas(c, 'image/png')
          : await blobKanvas(c, 'image/jpeg', Number(($('#kualitas-jpg') || {}).value || 0.92));
        hasil.push({ blob, nama: namaDasar(item.file.name) + (kePng ? '.png' : '.jpg') });
      }
      const total = hasil.reduce((a, x) => a + x.blob.size, 0);
      $('#stat-hasil').textContent = formatUkuran(total);
      $('#btn-unduh').disabled = false;
      status(st, 'ok', 'Beres! ' + hasil.length + ' gambar jadi ' + (kePng ? 'PNG' : 'JPG') + ' (' + formatUkuran(total) + '). Tekan Unduh Hasil.');
    } catch (e) { status(st, 'gagal', e.message); }
  });
  $('#btn-unduh').addEventListener('click', async () => {
    for (const h of hasil) { unduhBlob(h.blob, h.nama); await new Promise(r => setTimeout(r, 450)); }
  });
}

async function ujiOtomatis() {
  const hasil = {};
  const c = kanvas(1200, 900), ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 1200, 900);
  grad.addColorStop(0, '#6c3df4'); grad.addColorStop(.5, '#00a99d'); grad.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1200, 900);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = 'hsl(' + (i * 37 % 360) + ',85%,' + (35 + i % 45) + '%)';
    ctx.beginPath(); ctx.arc((i * 173) % 1200, (i * 291) % 900, 8 + i % 42, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.font = '900 90px Arial'; ctx.fillText('UJI ALAT', 90, 480);
  const blobAsli = await blobKanvas(c, 'image/jpeg', 0.95);
  const img = await muatGambar(new File([blobAsli], 'uji.jpg', { type: 'image/jpeg' }));
  hasil.asliKB = Math.round(blobAsli.size / 1024);

  const kompres = await kompresFoto(img, 100, 'image/jpeg');
  hasil.kompresKB = Math.round(kompres.blob.size / 1024);
  hasil.kompresLolos = kompres.blob.size <= 100 * 1024;

  const pdf = await buatPDF([{ img }, { img }], { kertas: 'a4', marginMm: 10 });
  const kepalaPdf = new TextDecoder().decode(new Uint8Array(await pdf.slice(0, 8).arrayBuffer()));
  hasil.pdfKB = Math.round(pdf.size / 1024);
  hasil.pdfLolos = kepalaPdf.startsWith('%PDF-1.4') && pdf.size > 10000;

  const qrKanvas = kanvas(512, 512);
  const qr = QRAlat.gambarQR(qrKanvas, 'https://alatgratis.my.id/kompres-foto.html', { piksel: 512 });
  hasil.qrVersi = qr.versi;
  hasil.qrPngKB = Math.round((await blobKanvas(qrKanvas, 'image/png')).size / 1024);
  hasil.qrDecode = 'tidak-didukung-browser';
  if ('BarcodeDetector' in window) {
    try {
      const detektor = new BarcodeDetector({ formats: ['qr_code'] });
      const terbaca = await detektor.detect(qrKanvas);
      hasil.qrDecode = terbaca.length ? terbaca[0].rawValue : 'tidak-terbaca';
    } catch (e) { hasil.qrDecode = 'galat:' + e.message; }
  }

  const stiker = gambarStiker(img, { zoom: 1.1, geserX: 0, geserY: 0, teks: 'Mantap!', latar: 'transparan' });
  const stikerBlob = await blobKanvas(stiker, 'image/webp', 0.9);
  hasil.stikerKB = Math.round(stikerBlob.size / 1024);
  hasil.stikerLolos = stiker.width === 512 && stiker.height === 512 && stikerBlob.size <= 100 * 1024;

  const pas = ubahUkuran(img, 354, 472, 'isi', '#ffffff');
  hasil.pasFoto = pas.width + 'x' + pas.height;
  hasil.pasLolos = pas.width === 354 && pas.height === 472;

  const pngBlob = await blobKanvas(c, 'image/png');
  hasil.jpgKePngKB = Math.round(pngBlob.size / 1024);
  hasil.jpgKePngLolos = pngBlob.type === 'image/png' && pngBlob.size > 1000;
  hasil.pngKeJpgLolos = blobAsli.type === 'image/jpeg';
  hasil.terbilang = terbilang(1500750);
  hasil.terbilangLolos = hasil.terbilang === 'satu juta lima ratus ribu tujuh ratus lima puluh';
  const dokPdf = buatPdfDokumen([{ t: 'CV UJI', s: 16, b: true, rata: 'c' }, { t: 'Isi dokumen uji.', s: 11 }]);
  const kepalaDok = new TextDecoder().decode(new Uint8Array(await dokPdf.slice(0, 8).arrayBuffer()));
  hasil.dokumenPdfLolos = kepalaDok.startsWith('%PDF-1.4') && dokPdf.size > 500;
  const el = document.createElement('pre');
  el.id = 'hasil-uji';
  el.textContent = JSON.stringify(hasil, null, 2);
  document.body.appendChild(el);
  document.title = 'UJI-SELESAI';
}

/* ---------- 7. Dokumen: CV ATS, surat lamaran, invoice & kwitansi ----------
   Semua isian diproses lokal di browser, tidak disimpan dan tidak diunggah.
   PDF dibuat langsung di perangkat (teks asli, bisa dicari/dibaca ATS). */
function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function rupiah(n) {
  n = Math.round(Number(n) || 0);
  return 'Rp' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
function terbilang(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  if (n === 0) return 'nol';
  const satuan = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function sebut(x) {
    if (x < 12) return satuan[x];
    if (x < 20) return sebut(x - 10) + ' belas';
    if (x < 100) return sebut(Math.floor(x / 10)) + ' puluh' + (x % 10 ? ' ' + sebut(x % 10) : '');
    if (x < 200) return 'seratus' + (x % 100 ? ' ' + sebut(x % 100) : '');
    if (x < 1000) return sebut(Math.floor(x / 100)) + ' ratus' + (x % 100 ? ' ' + sebut(x % 100) : '');
    if (x < 2000) return 'seribu' + (x % 1000 ? ' ' + sebut(x % 1000) : '');
    if (x < 1000000) return sebut(Math.floor(x / 1000)) + ' ribu' + (x % 1000 ? ' ' + sebut(x % 1000) : '');
    if (x < 1000000000) return sebut(Math.floor(x / 1000000)) + ' juta' + (x % 1000000 ? ' ' + sebut(x % 1000000) : '');
    if (x < 1000000000000) return sebut(Math.floor(x / 1000000000)) + ' milyar' + (x % 1000000000 ? ' ' + sebut(x % 1000000000) : '');
    return sebut(Math.floor(x / 1000000000000)) + ' triliun' + (x % 1000000000000 ? ' ' + sebut(x % 1000000000000) : '');
  }
  return sebut(n);
}
function terbilangInggris(n) {
  n = Math.floor(Math.abs(n));
  if (n === 0) return 'zero';
  const satu = ['','one','two','three','four','five','six','seven','eight','nine','ten',
    'eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
  const puluh = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
  function sebut(x) {
    if (x < 20) return satu[x];
    if (x < 100) return puluh[Math.floor(x / 10)] + (x % 10 ? '-' + satu[x % 10] : '');
    if (x < 1000) return satu[Math.floor(x / 100)] + ' hundred' + (x % 100 ? ' ' + sebut(x % 100) : '');
    const skala = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];
    for (const [nilai, nama] of skala)
      if (x >= nilai) return sebut(Math.floor(x / nilai)) + ' ' + nama + (x % nilai ? ' ' + sebut(x % nilai) : '');
    return '';
  }
  return sebut(n);
}
function tanggalIndonesia(iso) {
  if (!iso) return '';
  const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
    'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const p = String(iso).split('-');
  if (p.length !== 3) return iso;
  return Number(p[2]) + ' ' + bulan[Number(p[1]) - 1] + ' ' + p[0];
}
function teksPdfAman(s) {
  return String(s == null ? '' : s)
    .replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
    .replace(/•/g, '-').replace(/…/g, '...').replace(/×/g, 'x')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}
/* baris: [{t, s=ukuran, b=tebal, sp=jarak sebelum, rata:'l'|'c'|'r', garis:true}]
   Mengembalikan Blob PDF A4 dengan teks asli (bukan gambar). */
function buatPdfDokumen(baris) {
  const lebar = 595, tinggi = 842, margin = 50, lebarTeks = lebar - margin * 2;
  const halaman = [[]];
  let y = tinggi - margin;
  function bungkus(teks, ukuran, tebal) {
    const maks = Math.max(10, Math.floor(lebarTeks / (ukuran * (tebal ? 0.56 : 0.52))));
    const hasil = [];
    String(teks).split('\n').forEach(par => {
      if (!par.trim()) { hasil.push(''); return; }
      let kini = '';
      par.split(/\s+/).forEach(kata => {
        if (kini && (kini + ' ' + kata).length > maks) { hasil.push(kini); kini = kata; }
        else kini = kini ? kini + ' ' + kata : kata;
        while (kini.length > maks) { hasil.push(kini.slice(0, maks)); kini = kini.slice(maks); }
      });
      hasil.push(kini);
    });
    return hasil;
  }
  baris.forEach(b => {
    const ukuran = b.s || 11, tebal = !!b.b;
    y -= (b.sp || 0);
    if (b.garis) {
      if (y < margin + 20) { halaman.push([]); y = tinggi - margin; }
      halaman[halaman.length - 1].push('0.7 w ' + margin + ' ' + y.toFixed(1) +
        ' m ' + (lebar - margin) + ' ' + y.toFixed(1) + ' l S');
      y -= 8;
      return;
    }
    bungkus(b.t || '', ukuran, tebal).forEach(potong => {
      const lh = ukuran * 1.38;
      if (y - lh < margin) { halaman.push([]); y = tinggi - margin; }
      y -= lh;
      if (!potong) return;
      const lebarKata = potong.length * ukuran * (tebal ? 0.56 : 0.52);
      let x = margin;
      if (b.rata === 'c') x = Math.max(margin, (lebar - lebarKata) / 2);
      if (b.rata === 'r') x = Math.max(margin, lebar - margin - lebarKata);
      halaman[halaman.length - 1].push('BT /' + (tebal ? 'F2' : 'F1') + ' ' + ukuran +
        ' Tf ' + x.toFixed(1) + ' ' + y.toFixed(1) + ' Td (' + teksPdfAman(potong) + ') Tj ET');
    });
  });
  const objek = [];
  objek[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  const anak = halaman.map((_, i) => (5 + i * 2) + ' 0 R').join(' ');
  objek[2] = '<< /Type /Pages /Kids [' + anak + '] /Count ' + halaman.length + ' >>';
  objek[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objek[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  halaman.forEach((isi, i) => {
    const aliran = isi.join('\n');
    objek[5 + i * 2] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + lebar + ' ' + tinggi +
      '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (6 + i * 2) + ' 0 R >>';
    objek[6 + i * 2] = '<< /Length ' + aliran.length + ' >>\nstream\n' + aliran + '\nendstream';
  });
  let pdf = '%PDF-1.4\n';
  const offset = [0];
  for (let i = 1; i < objek.length; i++) {
    offset[i] = pdf.length;
    pdf += i + ' 0 obj\n' + objek[i] + '\nendobj\n';
  }
  const awalXref = pdf.length;
  pdf += 'xref\n0 ' + objek.length + '\n0000000000 65535 f \n';
  for (let i = 1; i < objek.length; i++)
    pdf += String(offset[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size ' + objek.length + ' /Root 1 0 R >>\nstartxref\n' + awalXref + '\n%%EOF';
  return new Blob([pdf], { type: 'application/pdf' });
}
function nilai(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
function pasangPratinjauDokumen(akarId, bangun) {
  const akar = document.getElementById(akarId);
  if (!akar) return null;
  function segarkan() {
    const d = bangun();
    const pv = document.getElementById('pratinjau-dokumen');
    if (pv) pv.innerHTML = d.html;
    return d;
  }
  akar.querySelectorAll('input,textarea,select').forEach(el => {
    el.addEventListener('input', segarkan);
    el.addEventListener('change', segarkan);
  });
  segarkan();
  return segarkan;
}
function unduhDokumenPdf(baris, nama, st) {
  unduhBlob(buatPdfDokumen(baris), nama);
  if (st) status(st, 'ok', 'PDF "' + nama + '" siap diunduh. Sesudah turun, periksa folder Unduhan lalu kirim atau cetak.');
}

/* CV ATS: satu kolom, judul baku, tanpa tabel/foto — ramah sistem ATS. */
function initCv() {
  const akar = document.getElementById('form-cv');
  if (!akar) return;
  const st = document.getElementById('status');
  function bangun() {
    const nama = nilai('cv-nama') || 'Nama Kamu';
    const jabatan = nilai('cv-jabatan');
    const kontak = [nilai('cv-email'), nilai('cv-telepon'), nilai('cv-kota')].filter(Boolean).join(' | ');
    const bagian = [
      ['Ringkasan', nilai('cv-ringkasan')],
      ['Pengalaman Kerja', nilai('cv-pengalaman')],
      ['Pendidikan', nilai('cv-pendidikan')],
      ['Keahlian', nilai('cv-keahlian')],
      ['Sertifikat & Bahasa', nilai('cv-sertifikat')]
    ].filter(([, isi]) => isi);
    let html = '<h3 class="dok-nama">' + escHtml(nama) + '</h3>';
    if (jabatan) html += '<p class="dok-jabatan">' + escHtml(jabatan) + '</p>';
    if (kontak) html += '<p class="dok-kontak">' + escHtml(kontak) + '</p>';
    const baris = [{ t: nama, s: 20, b: true, rata: 'c' }];
    if (jabatan) baris.push({ t: jabatan, s: 12, rata: 'c', sp: 2 });
    if (kontak) baris.push({ t: kontak, s: 10, rata: 'c', sp: 2 });
    baris.push({ garis: true, sp: 8 });
    bagian.forEach(([judul, isi]) => {
      html += '<h4 class="dok-bagian">' + escHtml(T(judul)) + '</h4>';
      baris.push({ t: Tpdf(judul).toUpperCase(), s: 12, b: true, sp: 10 });
      isi.split(/\n\s*\n/).forEach(par => {
        html += '<p>' + escHtml(par).replace(/\n/g, '<br>') + '</p>';
        par.split('\n').forEach((l, i) =>
          baris.push({ t: l, s: 11, b: i === 0 && judul !== 'Ringkasan' && judul !== 'Keahlian', sp: i === 0 ? 4 : 0 }));
      });
    });
    if (!bagian.length) html += '<p class="dok-kosong">Isi formulir di samping, CV kamu tampil di sini.</p>';
    return { html, baris, nama };
  }
  const segarkan = pasangPratinjauDokumen('form-cv', bangun);
  document.getElementById('btn-contoh').addEventListener('click', () => {
    const contoh = {
      'cv-nama': 'Budi Santoso', 'cv-jabatan': T('Staf Administrasi'),
      'cv-email': 'budi.santoso@email.com', 'cv-telepon': '0812-3456-7890', 'cv-kota': 'Jakarta',
      'cv-ringkasan': T('Staf administrasi berpengalaman 3 tahun mengelola arsip, input data, dan laporan harian dengan rapi dan tepat waktu.'),
      'cv-pengalaman': T('Staf Administrasi - PT Contoh Sejahtera (2022-2025)') + '\n' + T('Mengelola arsip 500+ dokumen, input data penjualan, dan membuat laporan mingguan.') + '\n\n' + T('Magang Administrasi - CV Contoh Mandiri (2021-2022)') + '\n' + T('Membantu pendataan stok dan pelayanan pelanggan.'),
      'cv-pendidikan': T('SMK Administrasi Perkantoran - SMKN 1 Jakarta (2018-2021)'),
      'cv-keahlian': T('Microsoft Excel, Microsoft Word, Google Sheets, pengarsipan, komunikasi pelanggan'),
      'cv-sertifikat': T('Sertifikat Komputer Perkantoran (2021)') + '\n' + T('Bahasa Indonesia (aktif), Bahasa Inggris (dasar)')
    };
    Object.entries(contoh).forEach(([id, v]) => { document.getElementById(id).value = v; });
    segarkan();
    status(st, 'info', 'Contoh terisi. Ganti dengan data kamu sendiri sebelum mengunduh.');
  });
  document.getElementById('btn-unduh').addEventListener('click', () => {
    if (!nilai('cv-nama')) return status(st, 'gagal', 'Isi nama dulu ya, baru CV bisa diunduh.');
    const d = bangun();
    unduhDokumenPdf(d.baris, 'CV-' + namaDasar(d.nama) + '.pdf', st);
  });
}

/* Surat lamaran kerja resmi. */
function initSurat() {
  const akar = document.getElementById('form-surat');
  if (!akar) return;
  const st = document.getElementById('status');
  const tgl = document.getElementById('surat-tanggal');
  if (tgl && !tgl.value) tgl.value = new Date().toISOString().slice(0, 10);
  function bangun() {
    const nama = nilai('surat-nama') || 'Nama Kamu';
    const kota = nilai('surat-kota');
    const tanggal = tanggalIndonesia(nilai('surat-tanggal'));
    const perusahaan = nilai('surat-perusahaan') || 'Nama Perusahaan';
    const posisi = nilai('surat-posisi') || T('posisi yang dilamar');
    const penerima = nilai('surat-penerima') || T('Bapak/Ibu HRD');
    const sumber = nilai('surat-sumber');
    const pengalaman = nilai('surat-pengalaman');
    const keahlian = nilai('surat-keahlian');
    const kontak = [nilai('surat-telepon'), nilai('surat-email')].filter(Boolean).join(' / ');
    const lampiran = nilai('surat-lampiran') || T('CV, fotokopi KTP, ijazah, dan pas foto');
    const buatParagraf = F => [
      F('Dengan hormat,'),
      F('Berdasarkan informasi lowongan') + (sumber ? ' ' + F('dari') + ' ' + sumber : '') +
        F(', saya bermaksud melamar pekerjaan sebagai') + ' ' + posisi + ' ' + F('di') + ' ' + perusahaan + '.',
      pengalaman || F('Saya memiliki semangat belajar tinggi, disiplin, dan mampu bekerja sama dalam tim maupun secara mandiri.'),
      (keahlian ? F('Keahlian yang saya miliki antara lain') + ' ' + keahlian + '. ' : '') +
        F('Saya siap mengikuti proses seleksi dan wawancara sesuai jadwal yang Bapak/Ibu tentukan.') +
        (kontak ? ' ' + F('Saya dapat dihubungi melalui') + ' ' + kontak + '.' : ''),
      F('Sebagai bahan pertimbangan, bersama surat ini saya lampirkan') + ' ' + lampiran + '.',
      F('Demikian surat lamaran ini saya buat dengan sebenar-benarnya. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.')
    ];
    const paragraf = buatParagraf(T);
    const paragrafPdf = buatParagraf(Tpdf);
    const kepala = (kota ? kota + ', ' : '') + tanggal;
    let html = '<p class="dok-kanan">' + escHtml(kepala) + '</p>' +
      '<p>Hal: Lamaran Pekerjaan sebagai ' + escHtml(posisi) + '</p>' +
      '<p>Kepada Yth.<br>' + escHtml(penerima) + '<br>' + escHtml(perusahaan) + '<br>di tempat</p>';
    const baris = [
      { t: kepala, s: 11, rata: 'r' },
      { t: Tpdf('Hal: Lamaran Pekerjaan sebagai') + ' ' + posisi, s: 11, b: true, sp: 14 },
      { t: Tpdf('Kepada Yth.'), s: 11, sp: 10 },
      { t: penerima, s: 11 },
      { t: perusahaan, s: 11 },
      { t: Tpdf('di tempat'), s: 11 }
    ];
    paragraf.forEach((p, i) => {
      html += '<p>' + escHtml(p) + '</p>';
      baris.push({ t: paragrafPdf[i], s: 11, sp: 10 });
    });
    html += '<p class="dok-ttd">Hormat saya,<br><br><br><strong>' + escHtml(nama) + '</strong></p>';
    baris.push({ t: Tpdf('Hormat saya,'), s: 11, sp: 16 });
    baris.push({ t: nama, s: 11, b: true, sp: 42 });
    return { html, baris, nama };
  }
  const segarkan = pasangPratinjauDokumen('form-surat', bangun);
  document.getElementById('btn-contoh').addEventListener('click', () => {
    const contoh = {
      'surat-nama': 'Budi Santoso', 'surat-kota': 'Jakarta',
      'surat-perusahaan': T('PT Contoh Sejahtera'), 'surat-posisi': T('Staf Administrasi'),
      'surat-penerima': T('Bapak/Ibu HRD'), 'surat-sumber': T('situs lowongan kerja'),
      'surat-pengalaman': T('Saya berpengalaman 3 tahun sebagai staf administrasi, terbiasa mengelola arsip, input data, dan membuat laporan harian dengan rapi dan tepat waktu.'),
      'surat-keahlian': T('Microsoft Excel, Microsoft Word, dan pengarsipan dokumen'),
      'surat-telepon': '0812-3456-7890', 'surat-email': 'budi.santoso@email.com',
      'surat-lampiran': T('CV, fotokopi KTP, ijazah, dan pas foto 3x4')
    };
    Object.entries(contoh).forEach(([id, v]) => { document.getElementById(id).value = v; });
    segarkan();
    status(st, 'info', 'Contoh terisi. Ganti dengan data kamu sendiri sebelum mengunduh.');
  });
  document.getElementById('btn-unduh').addEventListener('click', () => {
    if (!nilai('surat-nama') || !nilai('surat-perusahaan') || !nilai('surat-posisi'))
      return status(st, 'gagal', 'Isi nama, perusahaan, dan posisi dulu ya.');
    const d = bangun();
    unduhDokumenPdf(d.baris, 'Surat-Lamaran-' + namaDasar(d.nama) + '.pdf', st);
  });
}

/* Invoice & kwitansi UMKM dengan terbilang otomatis. */
function initInvoice() {
  const akar = document.getElementById('form-invoice');
  if (!akar) return;
  const st = document.getElementById('status');
  const wadahItem = document.getElementById('daftar-item');
  const tgl = document.getElementById('inv-tanggal');
  if (tgl && !tgl.value) tgl.value = new Date().toISOString().slice(0, 10);
  function tambahBaris(nama, qty, harga) {
    const div = document.createElement('div');
    div.className = 'item-row';
    div.innerHTML =
      '<input type="text" class="item-nama" placeholder="Nama barang/jasa" value="' + escHtml(nama || '') + '">' +
      '<input type="number" class="item-qty" min="0" step="any" placeholder="Qty" value="' + (qty == null ? 1 : qty) + '">' +
      '<input type="number" class="item-harga" min="0" step="any" placeholder="Harga satuan (Rp)" value="' + (harga == null ? '' : harga) + '">' +
      '<button type="button" class="item-hapus" title="Hapus baris">✕</button>';
    div.querySelector('.item-hapus').addEventListener('click', () => { div.remove(); segarkan(); });
    div.querySelectorAll('input').forEach(el => el.addEventListener('input', segarkan));
    wadahItem.appendChild(div);
  }
  function hitung() {
    const items = [...wadahItem.querySelectorAll('.item-row')].map(r => ({
      nama: r.querySelector('.item-nama').value.trim(),
      qty: Number(r.querySelector('.item-qty').value) || 0,
      harga: Number(r.querySelector('.item-harga').value) || 0
    })).filter(i => i.nama || i.harga);
    const subtotal = items.reduce((a, i) => a + i.qty * i.harga, 0);
    const diskon = subtotal * (Number(nilai('inv-diskon')) || 0) / 100;
    const pajak = (subtotal - diskon) * (Number(nilai('inv-pajak')) || 0) / 100;
    const ongkir = Number(nilai('inv-ongkir')) || 0;
    const total = subtotal - diskon + pajak + ongkir;
    const dibayar = Number(nilai('inv-dibayar')) || 0;
    return { items, subtotal, diskon, pajak, ongkir, total, dibayar, sisa: total - dibayar };
  }
  function bangun() {
    const mode = nilai('inv-mode') || 'invoice';
    const kwitansi = mode === 'kwitansi';
    const usaha = nilai('inv-usaha') || 'Nama Usaha';
    const alamatUsaha = nilai('inv-alamat-usaha');
    const teleponUsaha = nilai('inv-telepon-usaha');
    const nomor = nilai('inv-nomor');
    const tanggal = tanggalIndonesia(nilai('inv-tanggal'));
    const jatuhTempo = tanggalIndonesia(nilai('inv-jatuh-tempo'));
    const pelanggan = nilai('inv-pelanggan') || 'Nama Pelanggan';
    const alamatPelanggan = nilai('inv-alamat-pelanggan');
    const catatan = nilai('inv-catatan');
    const h = hitung();
    const judul = kwitansi ? 'KWITANSI' : 'INVOICE';
    let html = '<h3 class="dok-nama">' + escHtml(usaha) + '</h3>';
    if (alamatUsaha) html += '<p class="dok-kontak">' + escHtml(alamatUsaha) + '</p>';
    if (teleponUsaha) html += '<p class="dok-kontak">' + escHtml(teleponUsaha) + '</p>';
    html += '<h4 class="dok-judul">' + judul + (nomor ? ' ' + escHtml(nomor) : '') + '</h4>' +
      '<p>' + (kwitansi ? 'Sudah terima dari' : 'Tagihan untuk') + ': <strong>' + escHtml(pelanggan) + '</strong>' +
      (alamatPelanggan ? '<br>' + escHtml(alamatPelanggan) : '') +
      '<br>Tanggal: ' + escHtml(tanggal) +
      (!kwitansi && jatuhTempo ? '<br>Jatuh tempo: ' + escHtml(jatuhTempo) : '') + '</p>';
    const baris = [{ t: usaha, s: 17, b: true, rata: 'c' }];
    if (alamatUsaha) baris.push({ t: alamatUsaha, s: 10, rata: 'c', sp: 2 });
    if (teleponUsaha) baris.push({ t: teleponUsaha, s: 10, rata: 'c', sp: 2 });
    baris.push({ garis: true, sp: 8 });
    baris.push({ t: Tpdf(judul) + (nomor ? ' ' + nomor : ''), s: 14, b: true, rata: 'c', sp: 6 });
    baris.push({ t: Tpdf(kwitansi ? 'Sudah terima dari' : 'Tagihan untuk') + ': ' + pelanggan, s: 11, sp: 10 });
    if (alamatPelanggan) baris.push({ t: alamatPelanggan, s: 11 });
    baris.push({ t: Tpdf('Tanggal:') + ' ' + tanggal, s: 11 });
    if (!kwitansi && jatuhTempo) baris.push({ t: Tpdf('Jatuh tempo:') + ' ' + jatuhTempo, s: 11 });
    if (h.items.length) {
      html += '<table class="dok-tabel"><thead><tr><th>Barang/Jasa</th><th>Qty</th><th>Harga</th><th>Jumlah</th></tr></thead><tbody>' +
        h.items.map(i => '<tr><td>' + escHtml(i.nama) + '</td><td>' + i.qty + '</td><td>' +
          rupiah(i.harga) + '</td><td>' + rupiah(i.qty * i.harga) + '</td></tr>').join('') +
        '</tbody></table>';
      baris.push({ garis: true, sp: 10 });
      h.items.forEach(i => baris.push({
        t: i.nama + '  x' + i.qty + '  @ ' + rupiah(i.harga) + '  =  ' + rupiah(i.qty * i.harga), s: 11, sp: 3
      }));
      baris.push({ garis: true, sp: 6 });
    } else {
      html += '<p class="dok-kosong">Tambahkan barang/jasa di formulir, rincian tampil di sini.</p>';
    }
    const ringkas = [['Subtotal', h.subtotal]];
    if (h.diskon) ringkas.push(['Diskon', -h.diskon]);
    if (h.pajak) ringkas.push(['Pajak/PPN', h.pajak]);
    if (h.ongkir) ringkas.push(['Ongkos kirim', h.ongkir]);
    ringkas.push([kwitansi ? 'Jumlah diterima' : 'Total tagihan', h.total]);
    if (!kwitansi && h.dibayar) {
      ringkas.push(['Sudah dibayar', h.dibayar]);
      ringkas.push(['Sisa tagihan', h.sisa]);
    }
    html += '<div class="dok-total">' + ringkas.map(([k, v], i) =>
      '<div' + (i === ringkas.length - 1 || k.startsWith('Total') || k.startsWith('Jumlah') ? ' class="dok-total-akhir"' : '') +
      '><span>' + k + '</span><strong>' + rupiah(v) + '</strong></div>').join('') + '</div>';
    ringkas.forEach(([k, v]) => baris.push({ t: Tpdf(k) + ': ' + rupiah(v), s: 11, b: k.startsWith('Total') || k.startsWith('Jumlah') || k.startsWith('Sisa'), rata: 'r', sp: 3 }));
    const asing = window.__bahasaAktif && window.__bahasaAktif !== 'id';
    const kata = asing ? terbilangInggris(h.total) : terbilang(h.total);
    const terbilangTeks = T('Terbilang:') + ' ' + kata.charAt(0).toUpperCase() + kata.slice(1) + ' rupiah';
    html += '<p class="dok-terbilang"><em>' + escHtml(terbilangTeks) + '</em></p>';
    baris.push({ t: Tpdf('Terbilang:') + ' ' + kata.charAt(0).toUpperCase() + kata.slice(1) + ' rupiah', s: 11, sp: 12 });
    if (catatan) {
      html += '<p>' + escHtml(catatan).replace(/\n/g, '<br>') + '</p>';
      catatan.split('\n').forEach((l, i) => baris.push({ t: l, s: 11, sp: i === 0 ? 8 : 0 }));
    }
    html += '<p class="dok-ttd">' + escHtml(tanggal) + '<br><br><br><strong>' + escHtml(usaha) + '</strong></p>';
    baris.push({ t: tanggal, s: 11, rata: 'r', sp: 18 });
    baris.push({ t: usaha, s: 11, b: true, rata: 'r', sp: 42 });
    return { html, baris, mode, nomor, total: h.total };
  }
  const segarkan = pasangPratinjauDokumen('form-invoice', bangun);
  tambahBaris('', 1, '');
  segarkan();
  document.getElementById('btn-tambah-item').addEventListener('click', () => { tambahBaris('', 1, ''); segarkan(); });
  document.getElementById('btn-contoh').addEventListener('click', () => {
    const contoh = {
      'inv-usaha': T('Toko Contoh Berkah'), 'inv-alamat-usaha': T('Jl. Contoh No. 1, Jakarta'),
      'inv-telepon-usaha': '0812-3456-7890', 'inv-nomor': 'INV-001',
      'inv-pelanggan': 'Budi Santoso', 'inv-alamat-pelanggan': T('Jl. Pelanggan No. 2, Jakarta'),
      'inv-diskon': '0', 'inv-pajak': '0', 'inv-ongkir': '10000', 'inv-dibayar': '0',
      'inv-catatan': T('Pembayaran via transfer BCA 1234567890 a.n. Toko Contoh Berkah. Terima kasih.')
    };
    Object.entries(contoh).forEach(([id, v]) => { document.getElementById(id).value = v; });
    wadahItem.innerHTML = '';
    tambahBaris(T('Kaos polos'), 2, 75000);
    tambahBaris(T('Sablon logo'), 2, 25000);
    segarkan();
    status(st, 'info', 'Contoh terisi. Ganti dengan data usaha kamu sendiri sebelum mengunduh.');
  });
  document.getElementById('btn-unduh').addEventListener('click', () => {
    if (!nilai('inv-usaha') || !nilai('inv-pelanggan'))
      return status(st, 'gagal', 'Isi nama usaha dan pelanggan dulu ya.');
    const d = bangun();
    if (d.total <= 0) return status(st, 'gagal', 'Total masih nol. Isi barang/jasa dan harganya dulu.');
    unduhDokumenPdf(d.baris, (d.mode === 'kwitansi' ? 'Kwitansi' : 'Invoice') +
      (d.nomor ? '-' + namaDasar(d.nomor) : '') + '.pdf', st);
  });
}

/* ---------- iklan overlay (Monetag vignette/in-page push + Adcash) ----------
   Skrip ini menyuntik lapisan melayang dan vignette dipicu ketukan, jadi
   TIDAK boleh jalan sebelum pengguna berhasil memilih berkas — ketukan
   pertama pada kotak unggah bisa termakan lapisan iklan. Muat sesudah
   berkas dipilih (+4 detik), atau sesudah 20 detik di halaman tanpa unggah.
   Banner/native Adsterra tetap langsung karena terkandung di iframe slot. */
let iklanOverlayDimuat = false;
function muatIklanOverlay() {
  /* DIMATIKAN 2027-01-02: in-page push Monetag 12561413 + Adcash 12595906
     menayangkan iklan judi "PERINGATAN JACKPOT 777" tombol X membuka situs judi
     di kompres-foto.html. Format ini mati sampai blokir kategori judi/pinjol/
     crypto/dating terbukti di dashboard kedua jaringan. Banner/native
     Adsterra di slot berlabel tetap jalan. */
  return;
  if (iklanOverlayDimuat) return;
  iklanOverlayDimuat = true;
  [['12561413', 'https://nap5k.com/tag.min.js']].forEach(([zone, src]) => {
    const s = document.createElement('script');
    s.dataset.zone = zone; s.src = src; s.async = true;
    document.head.appendChild(s);
  });
  const s = document.createElement('script');
  s.src = 'https://acscdn.com/script/aclib.js'; s.async = true;
  s.onload = () => {
    if (window.aclib) aclib.runInPagePush({ zoneId: '12595906', refreshRate: 30, maxAds: 2 });
  };
  document.head.appendChild(s);
}
function jadwalkanIklanOverlay() {
  const berkas = $('input[type=file]');
  if (berkas) {
    berkas.addEventListener('change', () => setTimeout(muatIklanOverlay, 4000), { once: true });
  }
  setTimeout(muatIklanOverlay, 20000);
}

document.addEventListener('DOMContentLoaded', () => {
  // Alat dulu, iklan terakhir, dan tiap bagian diisolasi: kegagalan satu
  // slot iklan tidak boleh mematikan unggahan/alat lain di halaman yang sama.
  [initKompres, initPdf, initQr, initStiker, initResize, initKonverterGambar, initCv, initSurat, initInvoice, pasangSlot, jadwalkanIklanOverlay]
    .forEach(fn => { try { fn(); } catch (e) { console.error(fn.name, e); } });
  if (new URLSearchParams(location.search).has('uji')) ujiOtomatis();
});

/* ---------- Sponsor navigasi + iklan nempel bawah ----------
   Klik tautan internal: modal Sponsor dulu, tombol lanjut aktif 5 detik,
   tombol × langsung lanjut, auto-lanjut 15 detik. href asli tidak diubah,
   isi halaman tidak disembunyikan (aman dibaca Google / tanpa JS).
   Slot atas dipindah jadi bar nempel bawah; bar naik mengikuti keyboard
   lewat visualViewport supaya pilihan di atas tidak tertutup. */
(function(){
  let modalNavTerbuka = false;
  function lanjut(url){ location.href = url; }
  function modalNavigasi(url, tujuan){
    if(modalNavTerbuka) return;
    modalNavTerbuka = true;
    const latar = document.createElement('div');
    latar.className = 'iklan-unduh-latar';
    latar.innerHTML =
      '<div class="iklan-unduh" role="dialog" aria-modal="true" aria-label="Iklan sponsor">' +
      '<button type="button" class="iklan-unduh-tutup" aria-label="Tutup iklan dan lanjut">×</button>' +
      '<span class="label">Sponsor</span>' +
      '<p>Iklan sponsor singkat ini yang bikin alatnya tetap gratis.</p>' +
      '<div class="iklan-unduh-slot"></div>' +
      '<p class="iklan-unduh-hitung" aria-live="polite">Tombol lanjut aktif dalam 5 detik. Otomatis lanjut dalam 15 detik.</p>' +
      '<button type="button" class="btn iklan-unduh-btn" disabled>Tunggu 5 detik…</button>' +
      '</div>';
    document.body.appendChild(latar);
    try{ latar.querySelector('.iklan-unduh-slot').appendChild(bingkaiAdsterra('bawah')); }catch(e){}
    const btn = latar.querySelector('.iklan-unduh-btn');
    const teks = latar.querySelector('.iklan-unduh-hitung');
    let sisaAktif = 5, sisaLanjut = 15, selesai = false;
    const pergi = () => { if(selesai) return; selesai = true; clearInterval(timer); lanjut(url); };
    const timer = setInterval(() => {
      sisaLanjut--; if(sisaAktif > 0) sisaAktif--;
      if(sisaAktif === 0 && btn.disabled){
        btn.disabled = false;
        btn.textContent = 'Lanjut' + (tujuan ? ' ke ' + tujuan : '') + ' →';
        btn.focus();
      } else if(sisaAktif > 0) btn.textContent = 'Tunggu ' + sisaAktif + ' detik…';
      teks.textContent = sisaAktif > 0
        ? 'Tombol lanjut aktif dalam ' + sisaAktif + ' detik. Otomatis lanjut dalam ' + sisaLanjut + ' detik.'
        : 'Otomatis lanjut dalam ' + sisaLanjut + ' detik.';
      if(sisaLanjut <= 0) pergi();
    }, 1000);
    latar.querySelector('.iklan-unduh-tutup').addEventListener('click', pergi);
    btn.addEventListener('click', pergi);
    latar.addEventListener('click', e => { if(e.target === latar) pergi(); });
    document.addEventListener('keydown', function esc(e){
      if(e.key === 'Escape'){ document.removeEventListener('keydown', esc); pergi(); }
    });
    latar.querySelector('.iklan-unduh-tutup').focus();
  }
  document.addEventListener('click', e => {
    if(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if(!a || a.target === '_blank' || a.hasAttribute('download')) return;
    let url;
    try{ url = new URL(a.getAttribute('href'), location.href); }catch(err){ return; }
    if(url.origin !== location.origin) return;
    if(!/(\.html|\/)$/.test(url.pathname)) return;
    if(url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    const tujuan = (a.textContent || '').replace(/\s+/g,' ').trim().slice(0, 42);
    modalNavigasi(url.href, tujuan);
  });

  function pasangNempelBawah(){
    try{ if(sessionStorage.getItem('alatgratis-nempel-bawah-tutup')) return; }catch(e){}
    const bar = document.createElement('aside');
    bar.className = 'iklan-nempel-bawah';
    bar.setAttribute('aria-label', 'Iklan sponsor');
    bar.innerHTML = '<span class="iklan-nempel-label">Sponsor</span>' +
      '<button type="button" class="iklan-nempel-x" aria-label="Tutup iklan bawah">×</button>' +
      '<div class="iklan-nempel-isi"></div>';
    const isi = bar.querySelector('.iklan-nempel-isi');
    const slotAtas = document.querySelector('.slot-iklan[data-slot="atas"]');
    if(slotAtas){
      const induk = slotAtas.parentElement;
      isi.appendChild(slotAtas);
      slotAtas.classList.add('slot-dipindah-bawah');
      if(induk && induk.children.length === 0) induk.style.display = 'none';
    } else {
      try{ isi.appendChild(bingkaiAdsterra('atas')); }catch(e){}
    }
    document.body.appendChild(bar);
    const atur = () => {
      const vv = window.visualViewport;
      const naik = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      bar.style.bottom = naik + 'px';
      document.body.style.paddingBottom = (bar.offsetHeight + 10) + 'px';
    };
    atur();
    window.addEventListener('resize', atur);
    if(window.visualViewport){
      window.visualViewport.addEventListener('resize', atur);
      window.visualViewport.addEventListener('scroll', atur);
    }
    document.addEventListener('focusin', () => setTimeout(atur, 60));
    document.addEventListener('focusout', () => setTimeout(atur, 60));
    bar.querySelector('.iklan-nempel-x').addEventListener('click', () => {
      try{ sessionStorage.setItem('alatgratis-nempel-bawah-tutup','1'); }catch(e){}
      bar.remove(); document.body.style.paddingBottom = '';
    });
  }
  document.addEventListener('DOMContentLoaded', pasangNempelBawah);
})();
