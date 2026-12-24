/* Mesin QR lokal AlatGratis — mode byte, koreksi M, versi 1-10.
   Ditulis sendiri mengikuti spesifikasi QR (ISO/IEC 18004): Reed-Solomon GF(256),
   interleaving blok, format/version BCH, penempatan modul zigzag. Tanpa pustaka luar. */
(function (global) {
  'use strict';
  // [total codeword, ecc per blok, [[jumlah blok, data per blok], ...]]
  var TABEL_M = [
    null,
    [26, 10, [[1, 16]]],
    [44, 16, [[1, 28]]],
    [70, 26, [[1, 44]]],
    [100, 18, [[2, 32]]],
    [134, 24, [[2, 43]]],
    [172, 16, [[4, 27]]],
    [196, 18, [[4, 31]]],
    [242, 22, [[2, 38], [2, 39]]],
    [292, 22, [[3, 36], [2, 37]]],
    [346, 26, [[4, 43], [1, 44]]]
  ];
  var PUSAT = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  var SISA_BIT = [0, 0, 7, 7, 7, 7, 7, 0, 0, 0, 0];

  // GF(256) primitif 0x11d
  var EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function kali(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }

  function polinomGenerator(derajat) {
    var p = [1];
    for (var i = 0; i < derajat; i++) {
      var q = new Array(p.length + 1).fill(0);
      for (var j = 0; j < p.length; j++) {
        q[j] ^= kali(p[j], EXP[i]);       // x * alpha^i
        q[j + 1] ^= p[j];                  // x
      }
      p = q;
    }
    return p; // koefisien pangkat naik, p[derajat]=1
  }
  function eccHitung(data, nEcc) {
    var gen = polinomGenerator(nEcc);
    var sisa = new Array(nEcc).fill(0);
    for (var i = 0; i < data.length; i++) {
      var faktor = data[i] ^ sisa.shift();
      sisa.push(0);
      if (faktor !== 0) {
        for (var j = 0; j < nEcc; j++) sisa[j] ^= kali(gen[j], faktor);
      }
    }
    return sisa;
  }

  function kapasitasData(versi) {
    var t = TABEL_M[versi], total = 0;
    t[2].forEach(function (g) { total += g[0] * g[1]; });
    return total;
  }

  function buatDataCodeword(bytes, versi) {
    var kap = kapasitasData(versi);
    var bit = [];
    function dorong(nilai, panjang) {
      for (var i = panjang - 1; i >= 0; i--) bit.push((nilai >>> i) & 1);
    }
    dorong(0x4, 4); // mode byte
    dorong(bytes.length, versi <= 9 ? 8 : 16);
    bytes.forEach(function (b) { dorong(b, 8); });
    var maksBit = kap * 8;
    var terminator = Math.min(4, maksBit - bit.length);
    for (var i = 0; i < terminator; i++) bit.push(0);
    while (bit.length % 8 !== 0) bit.push(0);
    var pad = [0xec, 0x11], p = 0;
    while (bit.length < maksBit) { dorong(pad[p++ % 2], 8); }
    var cw = [];
    for (var k = 0; k < bit.length; k += 8) {
      var v = 0;
      for (var m = 0; m < 8; m++) v = (v << 1) | bit[k + m];
      cw.push(v);
    }
    return cw;
  }

  function selangSeling(data, versi) {
    var t = TABEL_M[versi], nEcc = t[1];
    var blokData = [], blokEcc = [], pos = 0;
    t[2].forEach(function (g) {
      for (var i = 0; i < g[0]; i++) {
        var d = data.slice(pos, pos + g[1]); pos += g[1];
        blokData.push(d);
        blokEcc.push(eccHitung(d, nEcc));
      }
    });
    var hasil = [], maks = Math.max.apply(null, blokData.map(function (d) { return d.length; }));
    for (var i = 0; i < maks; i++)
      blokData.forEach(function (d) { if (i < d.length) hasil.push(d[i]); });
    for (var j = 0; j < nEcc; j++)
      blokEcc.forEach(function (e) { hasil.push(e[j]); });
    return hasil;
  }

  function bchFormat(mask) {
    var data = (0 << 3) | mask; // ECC M = 00
    var d = data << 10, g = 0x537;
    for (var i = 14; i >= 10; i--) if ((d >>> i) & 1) d ^= g << (i - 10);
    return ((data << 10) | d) ^ 0x5412;
  }
  function bchVersi(versi) {
    var d = versi << 12, g = 0x1f25;
    for (var i = 17; i >= 12; i--) if ((d >>> i) & 1) d ^= g << (i - 12);
    return (versi << 12) | d;
  }

  function buatMatriks(teks) {
    var bytes = Array.from(new TextEncoder().encode(teks));
    var versi = 0;
    for (var v = 1; v <= 10; v++) {
      var perluBit = 4 + (v <= 9 ? 8 : 16) + bytes.length * 8;
      if (perluBit <= kapasitasData(v) * 8) { versi = v; break; }
    }
    if (!versi) throw new Error('Teks terlalu panjang untuk QR versi 10 (maks ±213 byte). Pendekkan teksnya.');
    var ukuran = versi * 4 + 17;
    var modul = [], fungsi = [];
    for (var y = 0; y < ukuran; y++) {
      modul.push(new Array(ukuran).fill(0));
      fungsi.push(new Array(ukuran).fill(false));
    }
    function setF(x, y, nilai) {
      if (x >= 0 && x < ukuran && y >= 0 && y < ukuran) { modul[y][x] = nilai; fungsi[y][x] = true; }
    }
    function polaPencari(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var jarak = Math.max(Math.abs(dx), Math.abs(dy));
        setF(cx + dx, cy + dy, (jarak !== 2 && jarak !== 4) ? 1 : 0);
      }
    }
    polaPencari(3, 3); polaPencari(ukuran - 4, 3); polaPencari(3, ukuran - 4);
    // pola waktu
    for (var i = 0; i < ukuran; i++) {
      if (!fungsi[6][i]) setF(i, 6, i % 2 === 0 ? 1 : 0);
      if (!fungsi[i][6]) setF(6, i, i % 2 === 0 ? 1 : 0);
    }
    // pola penjajaran
    var pusat = PUSAT[versi];
    pusat.forEach(function (cy) {
      pusat.forEach(function (cx) {
        var tumpang = (cx === 6 && cy === 6) || (cx === 6 && cy === ukuran - 7) || (cx === ukuran - 7 && cy === 6);
        if (tumpang) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
          var jarak = Math.max(Math.abs(dx), Math.abs(dy));
          setF(cx + dx, cy + dy, jarak !== 1 ? 1 : 0);
        }
      });
    });
    // modul gelap + cadangan format
    setF(8, ukuran - 8, 1);
    for (var f = 0; f < 9; f++) {
      if (!fungsi[8][f]) setF(f, 8, 0);
      if (!fungsi[f][8]) setF(8, f, 0);
    }
    for (var f2 = 0; f2 < 8; f2++) {
      setF(ukuran - 1 - f2, 8, 0);
      setF(8, ukuran - 1 - f2, 0);
    }
    setF(8, ukuran - 8, 1);
    // info versi
    if (versi >= 7) {
      var infoV = bchVersi(versi);
      for (var k = 0; k < 18; k++) {
        var bitV = (infoV >>> k) & 1;
        setF(ukuran - 11 + (k % 3), Math.floor(k / 3), bitV);
        setF(Math.floor(k / 3), ukuran - 11 + (k % 3), bitV);
      }
    }
    // data
    var cw = selangSeling(buatDataCodeword(bytes, versi), versi);
    var bitData = [];
    cw.forEach(function (c) { for (var b = 7; b >= 0; b--) bitData.push((c >>> b) & 1); });
    for (var s = 0; s < SISA_BIT[versi]; s++) bitData.push(0);

    // coba 8 mask, pilih penalti terkecil (aturan sederhana: run + blok 2x2 + proporsi)
    function terapkanMask(mask) {
      var m = modul.map(function (r) { return r.slice(); });
      var idx = 0, naik = true;
      for (var kanan = ukuran - 1; kanan >= 1; kanan -= 2) {
        if (kanan === 6) kanan = 5;
        for (var vert = 0; vert < ukuran; vert++) {
          var yy = naik ? ukuran - 1 - vert : vert;
          for (var j = 0; j < 2; j++) {
            var xx = kanan - j;
            if (!fungsi[yy][xx]) {
              var bit = idx < bitData.length ? bitData[idx++] : 0;
              var balik;
              switch (mask) {
                case 0: balik = (yy + xx) % 2 === 0; break;
                case 1: balik = yy % 2 === 0; break;
                case 2: balik = xx % 3 === 0; break;
                case 3: balik = (yy + xx) % 3 === 0; break;
                case 4: balik = (Math.floor(yy / 2) + Math.floor(xx / 3)) % 2 === 0; break;
                case 5: balik = ((yy * xx) % 2) + ((yy * xx) % 3) === 0; break;
                case 6: balik = (((yy * xx) % 2) + ((yy * xx) % 3)) % 2 === 0; break;
                default: balik = (((yy + xx) % 2) + ((yy * xx) % 3)) % 2 === 0;
              }
              m[yy][xx] = balik ? bit ^ 1 : bit;
            }
          }
        }
        naik = !naik;
      }
      // format info
      var fmt = bchFormat(mask);
      function bitF(i) { return (fmt >>> i) & 1; }
      for (var i = 0; i <= 5; i++) m[8][i] = bitF(i);
      m[8][7] = bitF(6); m[8][8] = bitF(7); m[7][8] = bitF(8);
      for (var i2 = 9; i2 < 15; i2++) m[14 - i2][8] = bitF(i2);
      for (var i3 = 0; i3 < 8; i3++) m[8][ukuran - 1 - i3] = bitF(i3);
      for (var i4 = 8; i4 < 15; i4++) m[ukuran - 15 + i4][8] = bitF(i4);
      m[ukuran - 8][8] = 1;
      return m;
    }
    function penalti(m) {
      var skor = 0, gelap = 0;
      for (var y = 0; y < ukuran; y++) {
        var run = 1;
        for (var x = 1; x < ukuran; x++) {
          if (m[y][x] === m[y][x - 1]) { run++; if (run === 5) skor += 3; else if (run > 5) skor++; }
          else run = 1;
        }
      }
      for (var x2 = 0; x2 < ukuran; x2++) {
        var run2 = 1;
        for (var y2 = 1; y2 < ukuran; y2++) {
          if (m[y2][x2] === m[y2 - 1][x2]) { run2++; if (run2 === 5) skor += 3; else if (run2 > 5) skor++; }
          else run2 = 1;
        }
      }
      for (var y3 = 0; y3 < ukuran - 1; y3++)
        for (var x3 = 0; x3 < ukuran - 1; x3++)
          if (m[y3][x3] === m[y3][x3 + 1] && m[y3][x3] === m[y3 + 1][x3] && m[y3][x3] === m[y3 + 1][x3 + 1]) skor += 3;
      m.forEach(function (r) { r.forEach(function (c) { gelap += c; }); });
      var persen = gelap * 100 / (ukuran * ukuran);
      skor += Math.floor(Math.abs(persen - 50) / 5) * 10;
      return skor;
    }
    var terbaik = null, skorTerbaik = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var kandidat = terapkanMask(mask);
      var skor = penalti(kandidat);
      if (skor < skorTerbaik) { skorTerbaik = skor; terbaik = kandidat; }
    }
    return { versi: versi, ukuran: ukuran, modul: terbaik };
  }

  function gambarQR(canvas, teks, opsi) {
    opsi = opsi || {};
    var hasil = buatMatriks(teks);
    var piksel = opsi.piksel || 1024;
    var tenang = 4;
    var total = hasil.ukuran + tenang * 2;
    canvas.width = piksel; canvas.height = piksel;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = opsi.latar || '#ffffff';
    ctx.fillRect(0, 0, piksel, piksel);
    ctx.fillStyle = opsi.warna || '#17233b';
    var skala = piksel / total;
    for (var y = 0; y < hasil.ukuran; y++)
      for (var x = 0; x < hasil.ukuran; x++)
        if (hasil.modul[y][x])
          ctx.fillRect(Math.floor((x + tenang) * skala), Math.floor((y + tenang) * skala),
            Math.ceil(skala), Math.ceil(skala));
    return hasil;
  }

  global.QRAlat = { buatMatriks: buatMatriks, gambarQR: gambarQR };
})(typeof window !== 'undefined' ? window : globalThis);
