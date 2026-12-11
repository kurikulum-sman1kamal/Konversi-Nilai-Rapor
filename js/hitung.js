/* SALINAN OTOMATIS dari shared/hitung.js — jangan diedit di sini. Jalankan ./build.sh */
/* ============================================================================
 * HITUNG — Mesin hitung nilai rapor (fungsi murni, tanpa efek samping)
 * Satu sumber kebenaran: berkas ini disalin ke backend (Hitung.gs) dan
 * frontend (js/hitung.js) oleh build.sh. JANGAN diedit di salinannya.
 * Meniru rumus Excel "Aplikasi_Konversi_Nilai_Rapor.xlsx" (sheet OLAH NILAI RAPOR LENGKAP):
 *   katrol   = ((tinggi - rendah) / (maks - min)) * (nilai - min) + rendah    (hanya nilai > 0)
 *   akhir    = (harian*bobot + ASTS*bobot + ASAS*bobot + hadir*bobot + sikap*bobot + aktif*bobot) / 100
 *   peringkat= 1 + jumlah(akhir lebih besar) + jumlah(akhir sama DAN ASAS asli lebih besar)
 * ========================================================================== */
var Hitung = (function () {
  'use strict';

  var MAKS_KOLOM = 25;

  function angka(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
    return isFinite(n) ? n : null;
  }
  function positif(v) { var n = angka(v); return n !== null && n > 0 ? n : null; }

  /** Skor kehadiran satu komponen. Kosong = 100 (sama dengan Excel). */
  function skorAmbang(nilai, aturan) {
    var n = angka(nilai);
    if (n === null) return 100;
    var tiers = aturan.tiers || [];
    for (var i = 0; i < tiers.length; i++) { if (n < tiers[i][0]) return tiers[i][1]; }
    return aturan.sisa;
  }
  function nilaiKehadiran(S, I, A, keh) {
    return (skorAmbang(S, keh.sakit) + skorAmbang(I, keh.izin) + skorAmbang(A, keh.alpa)) / 3;
  }

  function rentang(daftar) {
    var lo = null, hi = null;
    for (var i = 0; i < daftar.length; i++) {
      var v = daftar[i];
      if (v === null) continue;
      if (lo === null || v < lo) lo = v;
      if (hi === null || v > hi) hi = v;
    }
    return { min: lo, maks: hi };
  }

  /** Katrol linear satu nilai. Mengembalikan null bila tak dapat dihitung. */
  function katrol(v, r, tinggi, rendah) {
    var n = positif(v);
    if (n === null) return null;
    if (r.min === null || r.maks === r.min) return null;
    return ((tinggi - rendah) / (r.maks - r.min)) * (n - r.min) + rendah;
  }

  function rata(daftar) {
    var jml = 0, c = 0;
    for (var i = 0; i < daftar.length; i++) { if (daftar[i] !== null) { jml += daftar[i]; c++; } }
    return c ? jml / c : null;
  }

  function angkaRef(tabel, kunci) {
    if (kunci === null || kunci === undefined || kunci === '') return null;
    var e = tabel[String(kunci)];
    return e ? angka(e.nilai) : null;
  }

  /**
   * hitungKelas({ murid:[{id,nama,N:[],asts,asas,S,I,A,sikap,keaktifan}], kelas:{jumlah_kolom_harian,mode_katrol}, set })
   * set = { bobot:{harian,asts,asas,kehadiran,sikap,keaktifan}, katrol:{tinggi,rendah},
   *         sikap:{A:{nilai}}, keaktifan:{4:{nilai}}, kehadiran:{sakit,izin,alpa} }
   */
  function hitungKelas(inp) {
    var set = inp.set, kelas = inp.kelas || {};
    var kol = Math.max(1, Math.min(MAKS_KOLOM, Number(kelas.jumlah_kolom_harian) || 12));
    var mode = kelas.mode_katrol === 'komponen' ? 'komponen' : 'gabungan';
    var T = angka(set.katrol.tinggi), R = angka(set.katrol.rendah), peringatan = [];

    // 1) kumpulkan nilai asli (>0) per murid
    var data = (inp.murid || []).map(function (m) {
      var N = [];
      for (var i = 0; i < kol; i++) N.push(positif((m.N || [])[i]));
      return { m: m, N: N, asts: positif(m.asts), asas: positif(m.asas) };
    });

    // 2) rentang asli: gabungan (seperti Excel) atau per komponen
    var semua = [], hs = [], ts = [], ss = [];
    data.forEach(function (d) {
      d.N.forEach(function (x) { semua.push(x); hs.push(x); });
      semua.push(d.asts); semua.push(d.asas); ts.push(d.asts); ss.push(d.asas);
    });
    var rG = rentang(semua), rH = rentang(hs), rT = rentang(ts), rS = rentang(ss);
    var rr = mode === 'gabungan' ? { h: rG, t: rG, s: rG } : { h: rH, t: rT, s: rS };
    var adaNilai = rG.min !== null;
    var tak = function (r) { return r.min !== null && r.maks === r.min; };
    var katrolGagal = adaNilai && (mode === 'gabungan' ? tak(rG) : (tak(rH) || tak(rT) || tak(rS)));
    if (katrolGagal) peringatan.push('katrol_tidak_dihitung');

    // 3) hitung tiap murid
    var hasil = data.map(function (d) {
      var m = d.m;
      function kat(v, r) {
        if (v === null) return null;
        if (r.min === null || r.maks === r.min) return v;   // cadangan: pakai nilai asli, ada peringatan
        return katrol(v, r, T, R);
      }
      var konvN = d.N.map(function (x) { return kat(x, rr.h); });
      var harianKonv = rata(konvN), harianAsli = rata(d.N);
      var asts = kat(d.asts, rr.t), asas = kat(d.asas, rr.s);
      var hadir = nilaiKehadiran(m.S, m.I, m.A, set.kehadiran);
      var sk = angkaRef(set.sikap, m.sikap), ak = angkaRef(set.keaktifan, m.keaktifan);
      var b = set.bobot;
      var akhir = ((harianKonv === null ? 0 : harianKonv * b.harian) +
                   (asts === null ? 0 : asts * b.asts) +
                   (asas === null ? 0 : asas * b.asas) +
                   hadir * b.kehadiran +
                   (sk === null ? 0 : sk * b.sikap) +
                   (ak === null ? 0 : ak * b.keaktifan)) / 100;
      return {
        id: m.id, nama: m.nama,
        konvN: konvN, harian_asli: harianAsli, harian_konv: harianKonv,
        asts_asli: d.asts, asts_konv: asts, asas_asli: d.asas, asas_konv: asas,
        kehadiran: hadir, sikap_angka: sk, keaktifan_angka: ak,
        nilai_akhir: akhir, peringkat: null
      };
    });

    // 4) peringkat: nilai akhir, lalu ASAS asli sebagai pemisah (sama seperti Excel)
    var kunci = function (x) { return Math.round(x * 1e6); };
    hasil.forEach(function (h) {
      var p = 1;
      for (var i = 0; i < hasil.length; i++) {
        var o = hasil[i];
        if (kunci(o.nilai_akhir) > kunci(h.nilai_akhir)) p++;
        else if (kunci(o.nilai_akhir) === kunci(h.nilai_akhir) && (o.asas_asli || 0) > (h.asas_asli || 0)) p++;
      }
      h.peringkat = p;
    });

    return { hasil: hasil, rentang: { gabungan: rG, harian: rH, asts: rT, asas: rS }, mode: mode, kolom: kol, peringatan: peringatan };
  }

  /** Statistik ringkas untuk dashboard & laporan. */
  function ringkas(hasil) {
    var akhir = hasil.map(function (h) { return h.nilai_akhir; });
    if (!akhir.length) return { n: 0, rata: null, tinggi: null, rendah: null, sebaran: [0, 0, 0, 0, 0], komponen: {} };
    var jml = akhir.reduce(function (a, b) { return a + b; }, 0);
    var sebaran = [0, 0, 0, 0, 0];
    akhir.forEach(function (v) { sebaran[v < 75 ? 0 : v < 80 ? 1 : v < 85 ? 2 : v < 90 ? 3 : 4]++; });
    function rt(f) { return rata(hasil.map(function (h) { return h[f]; })); }
    return {
      n: akhir.length, rata: jml / akhir.length, tinggi: Math.max.apply(null, akhir), rendah: Math.min.apply(null, akhir),
      sebaran: sebaran,
      komponen: { Harian: rt('harian_konv'), ASTS: rt('asts_konv'), ASAS: rt('asas_konv'), Kehadiran: rt('kehadiran'), Sikap: rt('sikap_angka'), Keaktifan: rt('keaktifan_angka') }
    };
  }

  /** Total bobot (harus 100). */
  function totalBobot(b) {
    return ['harian', 'asts', 'asas', 'kehadiran', 'sikap', 'keaktifan'].reduce(function (a, k) { return a + (angka(b[k]) || 0); }, 0);
  }

  /** Standar sekolah awal (diambil dari Excel). */
  function standarAwal() {
    return {
      bobot: { harian: 30, asts: 20, asas: 30, kehadiran: 5, sikap: 5, keaktifan: 10 },
      katrol: { tinggi: 95, rendah: 72 },
      sikap: {
        A: { nilai: 90, label: 'Sangat Baik', deskripsi: 'Konsisten menunjukkan etika, tanggung jawab, dan kerja sama teladan.' },
        B: { nilai: 85, label: 'Baik', deskripsi: 'Menunjukkan perilaku positif dan menghargai guru serta teman.' },
        C: { nilai: 80, label: 'Cukup', deskripsi: 'Perilaku sesuai standar minimal, sesekali perlu diingatkan.' },
        D: { nilai: 70, label: 'Kurang', deskripsi: 'Sering melanggar tata tertib kelas dan kurang kooperatif.' },
        E: { nilai: 60, label: 'Sangat Kurang', deskripsi: 'Memerlukan pembinaan khusus dari wali kelas dan BK.' }
      },
      keaktifan: {
        '4': { nilai: 100, label: 'Sangat Aktif', deskripsi: 'Selalu berinisiatif bertanya, berdiskusi, dan menyelesaikan tugas tepat waktu.' },
        '3': { nilai: 90, label: 'Aktif', deskripsi: 'Berpartisipasi baik dalam diskusi dan mengikuti instruksi dengan lancar.' },
        '2': { nilai: 80, label: 'Cukup Aktif', deskripsi: 'Terlibat apabila ditunjuk atau diarahkan langsung oleh guru.' },
        '1': { nilai: 70, label: 'Kurang Aktif', deskripsi: 'Pasif selama pembelajaran dan jarang mengumpulkan tugas.' }
      },
      kehadiran: {
        sakit: { tiers: [[5, 100], [7, 95], [10, 85]], sisa: 75 },
        izin: { tiers: [[3, 100], [7, 90], [10, 80]], sisa: 70 },
        alpa: { tiers: [[1, 95], [3, 85], [5, 75]], sisa: 65 }
      }
    };
  }

  return { MAKS_KOLOM: MAKS_KOLOM, angka: angka, hitungKelas: hitungKelas, ringkas: ringkas, totalBobot: totalBobot,
           standarAwal: standarAwal, nilaiKehadiran: nilaiKehadiran, katrol: katrol };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = Hitung; }
