/* p_hasil.js — Hasil & Peringkat (tabel, filter, unduh) dan Laporan (grafik + tabel).
 * Semua filter/urut/cari dijalankan LOKAL dari bundel yang sudah ada → tanpa menunggu server. */
'use strict';
const BIN = [[0, 75], [75, 80], [80, 85], [85, 90], [90, 101]];
const ModeTampil = { v: 'katrol' };
async function unduhEkspor(opsi, tombol) {
  if (!S.aktif) return; if (Sync.adaKotor()) await Sync.segera();
  if (tombol) tombol.disabled = true; toast('Menyiapkan berkas…');
  const r = await api('ekspor.buat', Object.assign({ id_kelas: S.aktif }, opsi), { timeout: 120000 });
  if (tombol) tombol.disabled = false;
  if (!r.success) return toast(r.message, 'err');
  unduhBase64(r.data.nama, r.data.mime, r.data.base64); toast('Berkas diunduh: ' + r.data.nama, 'ok');
}
function tabelHasil(b, f, hal, per, onGo) {
  const asli = ModeTampil.v === 'asli', nilai = id => b.nilai[id] || {};
  let rows = b.hasil.slice().sort((x, y) => x.peringkat - y.peringkat || x.nama.localeCompare(y.nama));
  const q = (f.cari || '').trim().toLowerCase();
  rows = rows.filter(r => (!q || r.nama.toLowerCase().includes(q)) && (f.rentang === '' || (r.nilai_akhir >= BIN[f.rentang][0] && r.nilai_akhir < BIN[f.rentang][1])) && (!f.sikap || nilai(r.id).sikap === f.sikap) && (!f.aktif || String(nilai(r.id).keaktifan) === f.aktif));
  const total = rows.length, irisan = rows.slice((hal - 1) * per, hal * per), L = { 4: 'Tinggi', 3: 'Baik', 2: 'Sedang', 1: 'Kurang' };
  const tw = h('div.tw', null, h('table.t', null, h('thead', null, h('tr', null, h('th', null, 'Peringkat'), h('th', null, 'Nama'), h('th.r', null, 'Rata-rata Harian'), h('th.r', null, 'ASTS'), h('th.r', null, 'ASAS'), h('th.r', null, 'Kehadiran'), h('th.c', null, 'Sikap'), h('th.c', null, 'Keaktifan'), h('th.r', null, 'Nilai Akhir'))),
    h('tbody', null, irisan.map(r => { const n = nilai(r.id); return h('tr', null, h('td', null, h('span.pill' + (r.peringkat <= 3 ? '.rk' + r.peringkat : ''), null, r.peringkat)), h('td', null, r.nama),
      h('td.r', null, fmt(asli ? r.harian_asli : r.harian_konv, 2)), h('td.r', null, fmt(asli ? r.asts_asli : r.asts_konv, 2)), h('td.r', null, fmt(asli ? r.asas_asli : r.asas_konv, 2)), h('td.r', null, fmt(r.kehadiran, 0) + '%'),
      h('td.c', null, n.sikap || '–'), h('td.c', null, n.keaktifan ? L[n.keaktifan] || n.keaktifan : '–'), h('td.r.strong', null, fmt(r.nilai_akhir, 2))); }))));
  return { el: h('div', null, total ? tw : kosongState('search', 'Tidak ada hasil', 'Ubah filter pencarian.'), total ? paginasi(total, hal, per, onGo) : null), total };
}
function filterBar(f, ubah, b) {
  const cari = h('input.in', { placeholder: 'Cari nama murid…', value: f.cari }), sel = (nama, opsi, kunci) => { const s = h('select.in', null, opsi.map(([v, t]) => h('option', { value: v, selected: String(f[kunci]) === String(v) }, t))); s.addEventListener('change', () => ubah(kunci, s.value)); return s; };
  cari.addEventListener('input', debounce(() => ubah('cari', cari.value), 120));
  return h('div.toolbar', null, h('div.searchbox.grow', null, ic('search'), cari),
    sel('r', [['', 'Rentang nilai: Semua'], ['0', '< 75'], ['1', '75–79'], ['2', '80–84'], ['3', '85–89'], ['4', '90–100']], 'rentang'),
    sel('s', [['', 'Sikap: Semua'], ['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'E']], 'sikap'),
    sel('a', [['', 'Keaktifan: Semua'], ['4', '4 — Sangat aktif'], ['3', '3 — Aktif'], ['2', '2 — Cukup aktif'], ['1', '1 — Kurang aktif']], 'aktif'));
}
function pemilihKelasHalaman(judulKelas) {
  const s = h('select.in', { style: 'width:auto;min-width:170px' }, S.kelas.map(k => h('option', { value: k.id, selected: k.id === S.aktif }, k.nama_kelas + ' (' + k.jumlah_murid + ' murid)')));
  s.addEventListener('change', () => pilihKelas(s.value)); return s;
}

Pages.hasil = Halaman({
  id: 'hasil', judul: 'Hasil & Peringkat', peran: 'admin', dengar: ['bundle', 'aktif', 'kelas:daftar', 'bundle:lokal'], f: { cari: '', rentang: '', sikap: '', aktif: '' }, hal: 1, tutupPeringatan: false,
  gambar(root) {
    if (!S.kelas.length) return isi(root, perluKelas());
    const b = bundleAktif(); if (!b) return isi(root, skeleton(3));
    const per = 15, tbl = h('div.card'), draw = () => { const t = tabelHasil(b, this.f, this.hal, per, n => { this.hal = n; draw(); }); isi(tbl, t.el); };
    const filt = filterBar(this.f, (k, v) => { this.f[k] = v; this.hal = 1; draw(); }, b);
    const tog = h('div.seg', null, ['katrol', 'asli'].map(m => h('button' + (ModeTampil.v === m ? '.on' : ''), { onclick: e => { ModeTampil.v = m; [...tog.children].forEach(x => x.classList.toggle('on', x === e.currentTarget)); draw(); } }, m === 'katrol' ? 'Nilai Katrol' : 'Nilai Asli')));
    const bx = h('button.btn.sec', { onclick: e => unduhEkspor({ format: 'xlsx', mode: ModeTampil.v }, e.currentTarget) }, ic('table'), 'Unduh Excel'), bp = h('button.btn', { onclick: e => unduhEkspor({ format: 'pdf', mode: ModeTampil.v }, e.currentTarget) }, ic('file'), 'Unduh PDF');
    const bh = h('button.btn.sec', { onclick: async e => { e.currentTarget.disabled = true; const r = await api('hasil.hitung', { id_kelas: S.aktif }); e.currentTarget.disabled = false; if (!r.success) return toast(r.message, 'err'); setBundle(S.aktif, r.data.bundle); toast('Hasil dihitung ulang dan disimpan.', 'ok'); } }, ic('refresh'), 'Hitung Ulang');
    isi(root, h('div.h-page', null, h('h2', null, 'Hasil & Peringkat'), pemilihKelasHalaman(), bh, bx, bp, h('p.sub', null, 'Rekapitulasi nilai akhir, peringkat kelas, dan perbandingan nilai asli vs katrol.')),
      h('div.banner.teal', null, ic('sliders'), h('span.grow', null, 'Pengaturan dipakai: ', h('b', null, b.jejak), ' · Katrol ' + b.set.katrol.rendah + '–' + b.set.katrol.tinggi + ' · Mode ' + (b.kelas.mode_katrol === 'komponen' ? 'Per Komponen' : 'Gabungan')), h('a.btn.ghost.sm', { href: '#/pengaturan' }, 'Lihat detail')),
      b.peringatan.indexOf('katrol_tidak_dihitung') >= 0 && !this.tutupPeringatan ? h('div.banner.warn', null, ic('alert'), h('span.grow', null, 'Katrol tidak dapat dihitung: semua nilai sama. Nilai asli dipakai sementara.'), h('button.btn.sec.sm', { onclick: e => { this.tutupPeringatan = true; e.currentTarget.parentNode.remove(); } }, 'Tutup')) : null,
      filt, h('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px' }, h('div', null, h('span', { style: 'color:var(--muted);margin-right:8px' }, 'Tampilkan:'), tog), h('span', { style: 'color:var(--muted);font-size:13px' }, 'Skala 0–100 · Peringkat sama → ASAS asli lebih tinggi unggul')), tbl);
    draw();
  }
});

Pages.laporan = Halaman({
  id: 'laporan', judul: 'Laporan', peran: 'admin', tab: 'grafik', dengar: ['bundle', 'aktif', 'kelas:daftar', 'bundle:lokal'], f: { cari: '', rentang: '', sikap: '', aktif: '' }, hal: 1,
  gambar(root) {
    if (!S.kelas.length) return isi(root, perluKelas());
    const b = bundleAktif(); if (!b) return isi(root, skeleton(3));
    const bp = h('button.btn', { onclick: e => unduhEkspor({ format: 'pdf', mode: 'katrol' }, e.currentTarget) }, ic('file'), 'Unduh Laporan PDF'), bc = h('button.btn.sec', { onclick: e => unduhEkspor({ jenis: 'cadangan' }, e.currentTarget) }, ic('download'), 'Ekspor Cadangan Kelas');
    const tabs = h('div.tabs', null, [['grafik', 'Grafik'], ['tabel', 'Tabel']].map(([k, t]) => h('button' + (this.tab === k ? '.on' : ''), { onclick: () => { this.tab = k; this.gambar(root); } }, t))), r = b.ringkas;
    let isiTab;
    if (this.tab === 'grafik') {
      const hs = b.hasil.slice().sort((x, y) => x.peringkat - y.peringkat), top = hs.slice(0, 10), asli = (f, g) => { const v = b.hasil.map(x => x[f]).filter(x => x !== null && x !== undefined); return v.length ? v.reduce((a, c) => a + c, 0) / v.length : null; };
      const banding = [['Harian', 'harian_asli', 'harian_konv'], ['ASTS', 'asts_asli', 'asts_konv'], ['ASAS', 'asas_asli', 'asas_konv']];
      isiTab = h('div.grid.g2', null,
        h('div.card', null, h('div.card-h', null, h('h3', null, 'Sebaran Nilai Akhir')), h('div.card-b', null, barHist(r.sebaran))),
        h('div.card', null, h('div.card-h', null, h('h3', null, 'Rata-rata per Komponen')), h('div.card-b', null, barKomponen(r.komponen))),
        h('div.card', null, h('div.card-h', null, h('h3', null, 'Nilai Asli vs Nilai Katrol')), h('div.card-b', null, h('div.legend', null, h('span', null, h('i', { style: 'background:#cbd5e1' }), 'Asli'), h('span', null, h('i', { style: 'background:var(--primary)' }), 'Katrol')),
          banding.map(([n, a, k]) => h('div.dual', null, h('span', null, n), h('div.two', null, h('div.hbar', { style: 'margin:0;grid-template-columns:1fr 40px' }, h('div.track', null, h('i.g', { style: 'width:' + Math.min(100, asli(a) || 0) + '%;background:#cbd5e1' })), h('span.v', null, fmt(asli(a)))), h('div.hbar', { style: 'margin:0;grid-template-columns:1fr 40px' }, h('div.track', null, h('i', { style: 'width:' + Math.min(100, asli(k) || 0) + '%' })), h('span.v', null, fmt(asli(k))))))))),
        h('div.card', null, h('div.card-h', null, h('h3', null, '10 Peringkat Teratas')), h('div.card-b', null, top.map(x => h('div.hbar', { style: 'grid-template-columns:140px 1fr 48px' }, h('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, x.peringkat + '. ' + x.nama), h('div.track', null, h('i', { style: 'width:' + Math.min(100, x.nilai_akhir) + '%' })), h('span.v', null, fmt(x.nilai_akhir)))))));
    } else {
      const per = 15, tbl = h('div.card'), draw = () => { const t = tabelHasil(b, this.f, this.hal, per, n => { this.hal = n; draw(); }); isi(tbl, t.el); };
      isiTab = h('div', null, filterBar(this.f, (k, v) => { this.f[k] = v; this.hal = 1; draw(); }, b), h('div.toolbar', null, h('button.btn.sec', { onclick: e => unduhEkspor({ format: 'xlsx', mode: 'katrol' }, e.currentTarget) }, ic('table'), 'Excel'), h('button.btn.sec', { onclick: e => unduhEkspor({ format: 'pdf', mode: 'katrol' }, e.currentTarget) }, ic('file'), 'PDF')), tbl); setTimeout(draw, 0);
    }
    isi(root, h('div.h-page', null, h('h2', null, 'Laporan'), pemilihKelasHalaman(), bc, bp), tabs, isiTab);
  }
});
