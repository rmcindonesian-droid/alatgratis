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
  // Link afiliasi resmi (mis. Program Afiliasi Penjual Shopee) — label Afiliasi wajib.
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
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function formatUkuran(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1).replace('.', ',') + ' KB';
  return (bytes / 1024 / 1024).toFixed(2).replace('.', ',') + ' MB';
}
function unduhBlob(blob, nama) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
function status(el, jenis, teks) {
  if (!el) return;
  el.className = 'status ' + jenis;
  el.textContent = teks;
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
        'Foto itu tidak bisa dibaca browser (mis. format HEIC). Pilih JPG, PNG, atau WebP lain.');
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
      status(st, 'ok', 'PDF beres (' + formatUkuran(pdf.size) + ', ' + daftar.length + ' halaman) dan langsung diunduh.');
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
    status(st, 'ok', 'Stiker WebP 512×512 (' + formatUkuran(blob.size) + ') diunduh. Masukkan ke paket stiker lewat aplikasi pembuat stiker di HP kamu.');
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
    status(st, 'ok', 'Beres, hasil ' + w + '×' + h + ' px langsung diunduh. Untuk pas foto cetak, ukuran ini setara 300 dpi.');
  });
}

/* ---------- uji otomatis (?uji=1) ---------- */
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

  const el = document.createElement('pre');
  el.id = 'hasil-uji';
  el.textContent = JSON.stringify(hasil, null, 2);
  document.body.appendChild(el);
  document.title = 'UJI-SELESAI';
}

/* ---------- iklan overlay (Monetag vignette/in-page push + Adcash) ----------
   Skrip ini menyuntik lapisan melayang dan vignette dipicu ketukan, jadi
   TIDAK boleh jalan sebelum pengguna berhasil memilih berkas — ketukan
   pertama pada kotak unggah bisa termakan lapisan iklan. Muat sesudah
   berkas dipilih (+4 detik), atau sesudah 20 detik di halaman tanpa unggah.
   Banner/native Adsterra tetap langsung karena terkandung di iframe slot. */
let iklanOverlayDimuat = false;
function muatIklanOverlay() {
  if (iklanOverlayDimuat) return;
  iklanOverlayDimuat = true;
  [['12561380', 'https://n6wxm.com/vignette.min.js'],
   ['12561413', 'https://nap5k.com/tag.min.js']].forEach(([zone, src]) => {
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
  [initKompres, initPdf, initQr, initStiker, initResize, pasangSlot, jadwalkanIklanOverlay]
    .forEach(fn => { try { fn(); } catch (e) { console.error(fn.name, e); } });
  if (new URLSearchParams(location.search).has('uji')) ujiOtomatis();
});
