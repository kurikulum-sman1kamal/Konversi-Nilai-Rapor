/* p_guru.js — Halaman guru: Dashboard, Kelas & Murid, Pengaturan Saya, Referensi.
 * Halaman "hidup": dibangun sekali, ditampilkan/disembunyikan; dibangun ulang hanya bila datanya berubah. */
'use strict';
const Pages = {};
function Halaman(def) {
  const p = Object.assign({ root: null, kotor: true, terlihat: false }, def);
  p.pasang = root => { p.root = root; };
  p.segarkan = () => { if (!p.root) return; if (!p.terlihat) { p.kotor = true; return; } p.kotor = false; p.gambar(p.root, p.arg); };
  p.muncul = arg => { const ganti = arg !== p.arg; p.terlihat = true; p.arg = arg; if (p.kotor || p.selalu || ganti) { p.kotor = false; p.gambar(p.root, arg); } if (p.saatMuncul) p.saatMuncul(arg); };
  p.sembunyi = () => { p.terlihat = false; };
  (def.dengar || []).forEach(e => Bus.on(e, () => p.segarkan()));
  return p;
}
function perluKelas(judul) {
  return h('div.card', null, kosongState('school', 'Belum ada kelas', 'Tambahkan kelas pertama untuk mulai mengolah nilai.', { label: 'Tambah Kelas Pertama', fn: () => { location.hash = '#/kelas'; setTimeout(() => Pages.kelas.formKelas && Pages.kelas.formKelas(), 80); } }));
}
function barHist(sebaran) {
  const maks = Math.max(1, ...sebaran), label = ['< 75', '75–79', '80–84', '85–89', '90–100'];
  return h('div', null, h('div.bars', null, sebaran.map((n, i) => h('div.b', null, h('span', null, n), h('i', { style: 'height:' + Math.round(n / maks * 150) + 'px;opacity:' + (0.55 + 0.45 * n / maks) })))), h('div.xl', null, label.map(l => h('span', null, l))));
}
function barKomponen(k) {
  return h('div', null, Object.keys(k).map(n => h('div.hbar', null, h('span', null, n), h('div.track', null, h('i', { style: 'width:' + Math.min(100, k[n] || 0) + '%' })), h('span.v', null, fmt(k[n])))));
}

/* ============================== DASHBOARD ============================== */
Pages.dashboard = Halaman({
  id: 'dashboard', judul: 'Dashboard', peran: 'admin', dengar: ['bundle', 'aktif', 'kelas:daftar', 'bundle:lokal'],
  gambar(root) {
    const b = bundleAktif();
    if (!S.kelas.length) return isi(root, perluKelas());
    if (!b) return isi(root, skeleton(4));
    const r = b.ringkas, belum = hitungNilaiBelumLengkap(b), hs = b.hasil.slice().sort((x, y) => x.peringkat - y.peringkat || x.nama.localeCompare(y.nama));
    const tinggi = hs[0], rendah = hs[hs.length - 1], nama = id => (b.murid.find(m => m.id === id) || {}).nama;
    const stat = (judul, ikon, nilai, ket) => h('div.card.stat', null, h('div.top', null, h('span', null, judul), h('span.chip', null, ic(ikon))), h('div.val', null, nilai, ket ? h('small', null, ket) : null));
    isi(root,
      belum ? h('div.banner.warn', null, ic('alert'), h('span.grow', null, 'Nilai belum lengkap: ', h('b', null, belum + ' murid'), ' belum memiliki nilai ASAS'), h('button.btn.sec.sm', { onclick: () => location.hash = '#/nilai' }, 'Lengkapi')) : null,
      b.peringatan.indexOf('katrol_tidak_dihitung') >= 0 ? h('div.banner.warn', null, ic('alert'), h('span.grow', null, 'Katrol tidak dapat dihitung: semua nilai sama.')) : null,
      h('div.grid.g4.mb', null,
        stat('Jumlah Murid', 'users', String(r.n), 'murid aktif'),
        stat('Rata-rata Nilai Akhir', 'chart', fmt(r.rata), null),
        stat('Nilai Tertinggi', 'up', fmt(r.tinggi), tinggi ? firstName(tinggi.nama) : ''),
        stat('Nilai Terendah', 'dn', fmt(r.rendah), r.rendah !== null && r.rendah < 75 ? 'Perlu remedial' : '')),
      h('div.grid.g2.mb', null,
        h('div.card', null, h('div.card-h', null, h('div', null, h('h3', null, 'Sebaran Nilai Akhir'), h('p', null, 'Distribusi ' + r.n + ' murid kelas ' + b.kelas.nama_kelas)), h('span.badge', null, 'Rentang 0–100')), h('div.card-b', null, barHist(r.sebaran))),
        h('div.card', null, h('div.card-h', null, h('div', null, h('h3', null, 'Rata-rata per Komponen'), h('p', null, 'Perbandingan capaian tiap komponen penilaian')), h('span.badge', null, 'Skala 100')), h('div.card-b', null, barKomponen(r.komponen)))),
      h('div.card', null, h('div.card-h', null, h('div', null, h('h3', null, '10 Peringkat Teratas'), h('p', null, 'Murid dengan nilai akhir tertinggi di kelas ' + b.kelas.nama_kelas)), h('a.btn.ghost.sm', { href: '#/hasil' }, 'Lihat Semua →')),
        h('div.tw', { style: 'padding:12px 0 4px' }, h('table.t', null, h('thead', null, h('tr', null, h('th', null, 'Peringkat'), h('th', null, 'Nama Murid'), h('th.r', null, 'Harian'), h('th.r', null, 'ASTS'), h('th.r', null, 'ASAS'), h('th.c', null, 'Sikap'), h('th.r', null, 'Nilai Akhir'))),
          h('tbody', null, hs.slice(0, 10).map(x => { const n = b.nilai[x.id] || {}; return h('tr', null, h('td', null, h('span.pill' + (x.peringkat <= 3 ? '.rk' + x.peringkat : ''), null, x.peringkat)), h('td', null, x.nama), h('td.r', null, fmt(x.harian_konv)), h('td.r', null, fmt(x.asts_konv)), h('td.r', null, fmt(x.asas_konv)), h('td.c', null, n.sikap ? h('span.badge.teal', null, n.sikap) : '–'), h('td.r.strong', null, fmt(x.nilai_akhir))); }))))));
  }
});
function firstName(n) { return String(n || '').split(' ').slice(0, 2).join(' '); }

/* ============================== KELAS & MURID ============================== */
Pages.kelas = Halaman({
  id: 'kelas', judul: 'Kelas & Murid', peran: 'admin', selalu: true, dengar: ['kelas:daftar'], hal: 1, cari: '',
  gambar(root, id) { return id ? this.detail(root, id) : this.daftar(root); },
  daftar(root) {
    const kartu = k => h('div.card.kelas-card', null,
      h('div', { style: 'display:flex;justify-content:space-between;align-items:flex-start' }, h('h3', null, k.nama_kelas), h('div', null, h('button.iconbtn', { 'aria-label': 'Ubah kelas', onclick: () => this.formKelas(k) }, ic('edit')), h('button.iconbtn.del', { 'aria-label': 'Hapus kelas', onclick: () => this.hapusKelas(k) }, ic('trash')))),
      h('div.meta', null, [k.mapel, k.semester, k.tahun_ajaran].filter(Boolean).join(' · ') || 'Belum ada keterangan'),
      h('div.row', null, h('span.badge', null, ic('users'), k.jumlah_murid + ' murid'), h('span.badge' + (k.mode_katrol === 'komponen' ? '.info' : '.teal'), null, k.mode_katrol === 'komponen' ? 'Per Komponen' : 'Gabungan'), k.terkunci_standar ? h('span.badge.warn', null, 'Standar lama') : null),
      h('div.row', null, h('a.btn.sm', { href: '#/kelas/' + k.id, onclick: () => pilihKelas(k.id) }, 'Buka'), h('a.btn.sec.sm', { href: '#/nilai', onclick: () => pilihKelas(k.id) }, ic('edit'), 'Input nilai')));
    isi(root, h('div.h-page', null, h('h2', null, 'Kelas & Murid'), h('button.btn', { onclick: () => this.formKelas() }, ic('plus'), 'Tambah Kelas')),
      S.kelas.length ? h('div.grid.g3', null, S.kelas.map(kartu)) : h('div.card', null, kosongState('school', 'Belum ada kelas', 'Buat kelas pertama Anda, lalu impor daftar murid dari Excel.', { label: 'Tambah Kelas Pertama', fn: () => this.formKelas() })));
  },
  formKelas(k) {
    k = k || {}; const baru = !k.id;
    const f = { nama: h('input.in', { value: k.nama_kelas || '', maxlength: 60, placeholder: 'mis. XI-3' }), mapel: h('input.in', { value: k.mapel || '', placeholder: 'mis. Matematika' }),
      sem: h('select.in', null, ['Ganjil', 'Genap'].map(x => h('option', { selected: k.semester === x }, x))), th: h('input.in', { value: k.tahun_ajaran || '', placeholder: '2026/2027' }),
      kol: h('input.in', { type: 'number', min: 1, max: 25, value: k.jumlah_kolom_harian || 12 }) };
    let mode = k.mode_katrol || 'gabungan';
    const radio = (v, t, d) => { const el = h('label.radio-card' + (mode === v ? '.on' : ''), null, h('input', { type: 'radio', name: 'mk', checked: mode === v }), h('div', null, h('b', null, t), h('div', { style: 'color:var(--muted);font-size:12px' }, d))); el.addEventListener('click', () => { mode = v; [...el.parentNode.children].forEach(c => c.classList.toggle('on', c === el)); }); return el; };
    modal({ judul: baru ? 'Tambah Kelas' : 'Ubah Kelas', isi: h('div', null, field('Nama kelas', f.nama), field('Mata pelajaran', f.mapel), h('div.grid.g2', null, field('Semester', f.sem), field('Tahun ajaran', f.th)), field('Jumlah kolom nilai harian (1–25)', f.kol),
      h('label.f', null, 'Mode katrol'), h('div.grid.g2', null, radio('gabungan', 'Gabungan', 'Satu rentang dari semua nilai (sama dengan Excel).'), radio('komponen', 'Per Komponen', 'Rentang harian, ASTS, ASAS dihitung terpisah.'))),
      aksi: [{ label: 'Batal', kelas: 'sec' }, { label: 'Simpan', fn: async () => {
        const r = await api('kelas.simpan', { id_kelas: k.id || '', nama_kelas: f.nama.value, mapel: f.mapel.value, semester: f.sem.value, tahun_ajaran: f.th.value, jumlah_kolom_harian: f.kol.value, mode_katrol: mode });
        if (!r.success) { toast(r.message, 'err'); return false; }
        S.kelas = r.data.kelas; Store.set('kelas', S.kelas); if (baru) pilihKelas(r.data.id_kelas); else muatKelas(k.id, { paksa: true }); Bus.emit('kelas:daftar'); toast('Kelas tersimpan.', 'ok'); } }] });
  },
  async hapusKelas(k) {
    if (!await konfirmasi('Hapus kelas ' + k.nama_kelas + '?', 'Semua murid dan nilai di kelas ini ikut terhapus dan tidak bisa dikembalikan. Unduh cadangan lebih dulu bila perlu.', 'Hapus kelas', true)) return;
    const r = await api('kelas.hapus', { id_kelas: k.id }); if (!r.success) return toast(r.message, 'err');
    S.kelas = r.data.kelas; Store.set('kelas', S.kelas); delete S.bundles[k.id]; Store.del('kb.' + k.id);
    if (S.aktif === k.id) pilihKelas(S.kelas.length ? S.kelas[0].id : ''); Bus.emit('kelas:daftar'); toast('Kelas dihapus.', 'ok');
  },
  detail(root, id) {
    const k = S.kelas.find(x => x.id === id); if (!k) { location.hash = '#/kelas'; return; }
    if (S.aktif !== id) pilihKelas(id);
    const b = bundleLokal(id), per = 20, cari = h('input.in', { placeholder: 'Cari nama murid…', value: this.cari }), tabel = h('div.card');
    const gambarTabel = () => {
      const bb = bundleLokal(id); if (!bb) return isi(tabel, h('div.card-b', null, skeleton(2)));
      const q = this.cari.trim().toLowerCase(), daf = bb.murid.filter(m => !q || m.nama.toLowerCase().includes(q)), maks = Math.max(1, Math.ceil(daf.length / per)); if (this.hal > maks) this.hal = maks;
      const irisan = daf.slice((this.hal - 1) * per, this.hal * per);
      isi(tabel, daf.length ? h('div.tw', null, h('table.t', null, h('thead', null, h('tr', null, h('th', { style: 'width:70px' }, 'No'), h('th', null, 'Nama Murid'), h('th.r', null, 'Aksi'))),
        h('tbody', null, irisan.map(m => h('tr', null, h('td', null, m.no), h('td', null, m.nama), h('td.r', null, h('button.iconbtn', { 'aria-label': 'Ubah nama', onclick: () => this.formMurid(id, m) }, ic('edit')), h('button.iconbtn.del', { 'aria-label': 'Hapus', onclick: () => this.hapusMurid(id, m) }, ic('trash')))))))) : kosongState('users', q ? 'Tidak ada yang cocok' : 'Belum ada murid', q ? 'Coba kata kunci lain.' : 'Tambahkan nama murid atau impor dari Excel.'),
        daf.length ? paginasi(daf.length, this.hal, per, n => { this.hal = n; gambarTabel(); }) : null);
    };
    cari.addEventListener('input', debounce(() => { this.cari = cari.value; this.hal = 1; gambarTabel(); }, 120));
    this.gambarTabel = gambarTabel; this.hal = 1;
    isi(root, h('div.h-page', null, h('div', null, h('a.btn.ghost.sm', { href: '#/kelas' }, ic('left'), 'Kembali'), h('h2', { style: 'margin-top:4px' }, 'Murid Kelas ' + k.nama_kelas)),
      h('button.btn.sec', { onclick: () => bukaImpor(id) }, ic('upload'), 'Impor Murid'), h('button.btn', { onclick: () => this.formMurid(id) }, ic('plus'), 'Tambah Murid')),
      h('div.toolbar', null, h('div.searchbox.grow', null, ic('search'), cari)), tabel);
    gambarTabel(); if (!b) muatKelas(id, { paksa: true }).then(gambarTabel);
  },
  saatMuncul() { if (this.arg && this.gambarTabel) this.gambarTabel(); },
  formMurid(id, m) {
    const ubah = !!m, nama = h('input.in', { value: m ? m.nama : '', maxlength: 80 }), banyak = h('textarea.in', { rows: 8, placeholder: 'Satu nama per baris' });
    modal({ judul: ubah ? 'Ubah Nama Murid' : 'Tambah Murid', isi: ubah ? field('Nama murid', nama) : h('div', null, field('Nama murid (satu per baris)', banyak), h('p', { style: 'color:var(--muted);font-size:12px' }, 'Bisa tempel banyak nama sekaligus dari Excel.')),
      aksi: [{ label: 'Batal', kelas: 'sec' }, { label: 'Simpan', fn: async () => {
        const murid = ubah ? [{ id_murid: m.id, nama: nama.value }] : banyak.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(s => ({ nama: s }));
        if (!murid.length) { toast('Isi minimal satu nama.', 'err'); return false; }
        const r = await api('murid.simpan', { id_kelas: id, murid }); if (!r.success) { toast(r.message, 'err'); return false; }
        S.kelas = r.data.kelas; setBundle(id, r.data.bundle); Bus.emit('kelas:daftar'); toast('Murid tersimpan.', 'ok'); } }] });
  },
  async hapusMurid(id, m) {
    if (!await konfirmasi('Hapus ' + m.nama + '?', 'Nilai murid ini ikut terhapus.', 'Hapus', true)) return;
    const r = await api('murid.hapus', { id_kelas: id, ids: [m.id] }); if (!r.success) return toast(r.message, 'err');
    S.kelas = r.data.kelas; setBundle(id, r.data.bundle); Bus.emit('kelas:daftar'); toast('Murid dihapus.', 'ok');
  }
});

/* ============================== PENGATURAN SAYA ============================== */
Pages.pengaturan = Halaman({
  id: 'pengaturan', judul: 'Pengaturan Saya', peran: 'admin', selalu: true, scope: 'semua', kerja: null,
  asal(param) { const k = this.scope === 'kelas' ? S.aktif : '', ov = n => S.saya.find(r => r.parameter === param && r.id_kelas === n);
    const src = k ? (ov(k) || ov('')) : ov(''); return { nilai: JSON.parse(JSON.stringify(src ? src.nilai : S.standar[param])), ada: !!src, catatan: src ? src.catatan : '' }; },
  gambar(root) {
    if (!S.standar) return isi(root, skeleton(3));
    if (this.scope === 'kelas' && !S.aktif) this.scope = 'semua';
    const kelas = kelasAktif(); this.kerja = {}; this.catatan = {};
    PARAMETER.forEach(p => { const a = this.asal(p); this.kerja[p] = a.nilai; this.catatan[p] = a.catatan; });
    const std = S.standar, K = this.kerja, ubahTanda = (p, el) => { const beda = JSON.stringify(K[p]) !== JSON.stringify(std[p]) || (p === 'sikap' && JSON.stringify(K.keaktifan) !== JSON.stringify(std.keaktifan)); el.classList.toggle('hidden', !beda); };
    const num = (obj, key, opsi) => { const i = h('input.in', Object.assign({ type: 'number', step: 'any', value: obj[key] }, opsi || {})); return i; };
    const badge = h('span.badge.warn.hidden', null, 'diubah');
    // --- bobot
    const kb = ['harian', 'asts', 'asas', 'kehadiran', 'sikap', 'keaktifan'], nb = { harian: 'Harian', asts: 'ASTS', asas: 'ASAS', kehadiran: 'Kehadiran', sikap: 'Sikap', keaktifan: 'Keaktifan' };
    const total = h('span.totpill'), cekTot = () => { const t = Hitung.totalBobot(K.bobot); total.className = 'totpill ' + (Math.abs(t - 100) < 1e-9 ? 'ok' : 'err'); total.textContent = 'Total: ' + t + (Math.abs(t - 100) < 1e-9 ? ' ✓' : ' ✗ (harus 100)'); simpanBtn.disabled = Math.abs(t - 100) > 1e-9; };
    const secBobot = this.seksi('1. Bobot Nilai', 'Total bobot komponen harus berjumlah tepat 100%.', 'bobot', h('table.t.cmp', null, h('thead', null, h('tr', null, h('th', null, 'Komponen'), h('th', null, 'Standar Sekolah'), h('th', null, 'Pengaturan Saya'))),
      h('tbody', null, kb.map(k => { const i = num(K.bobot, k, { min: 0, max: 100 }); i.addEventListener('input', () => { K.bobot[k] = Number(i.value); cekTot(); this.tanda(); }); return h('tr', null, h('td', null, nb[k]), h('td.std', null, std.bobot[k]), h('td', null, i, ' %')); }),
        h('tr', null, h('td', null, h('b', null, 'Total')), h('td.std', null, Hitung.totalBobot(std.bobot)), h('td', null, total)))));
    // --- katrol
    const secKatrol = this.seksi('2. Katrol', 'Batas nilai harapan atas dan bawah untuk penskalaan nilai akhir.', 'katrol', h('table.t.cmp', null, h('thead', null, h('tr', null, h('th', null, 'Parameter'), h('th', null, 'Standar Sekolah'), h('th', null, 'Pengaturan Saya'))),
      h('tbody', null, [['tinggi', 'Nilai tertinggi harapan'], ['rendah', 'Nilai terendah harapan']].map(([k, t]) => { const i = num(K.katrol, k, { min: 0, max: 100 }); i.addEventListener('input', () => { K.katrol[k] = Number(i.value); this.tanda(); }); return h('tr', null, h('td', null, t), h('td.std', null, std.katrol[k]), h('td', null, i)); }))));
    // --- kehadiran
    const nk = { sakit: 'Sakit', izin: 'Izin', alpa: 'Alpa' };
    const secHadir = this.seksi('3. Ambang Kehadiran', 'Skor 100 untuk kolom kosong. Contoh: "< 5 hari → 100" berarti ketidakhadiran kurang dari 5 hari bernilai 100.', 'kehadiran', h('div.tw', null, h('table.t.cmp', null, h('thead', null, h('tr', null, h('th', null, 'Kategori'), h('th', null, 'Standar Sekolah'), h('th', null, 'Pengaturan Saya (batas hari → skor)'))),
      h('tbody', null, Object.keys(nk).map(k => h('tr', null, h('td', null, nk[k]), h('td.std', null, std.kehadiran[k].tiers.map(t => '<' + t[0] + '→' + t[1]).join(' · ') + ' · lainnya→' + std.kehadiran[k].sisa),
        h('td', null, h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, K.kehadiran[k].tiers.map((t, ti) => { const a = h('input.in', { type: 'number', value: t[0], style: 'width:64px', min: 0 }), s = h('input.in', { type: 'number', value: t[1], style: 'width:64px', min: 0, max: 100 }); a.addEventListener('input', () => { t[0] = Number(a.value); this.tanda(); }); s.addEventListener('input', () => { t[1] = Number(s.value); this.tanda(); }); return h('span', { style: 'display:inline-flex;gap:4px;align-items:center' }, '<', a, '→', s); }),
          (() => { const s = h('input.in', { type: 'number', value: K.kehadiran[k].sisa, style: 'width:64px', min: 0, max: 100 }); s.addEventListener('input', () => { K.kehadiran[k].sisa = Number(s.value); this.tanda(); }); return h('span', { style: 'display:inline-flex;gap:4px;align-items:center' }, 'lainnya→', s); })()))))))));
    // --- sikap & keaktifan
    const tabRef = (p, judul) => h('table.t.cmp', null, h('thead', null, h('tr', null, h('th', null, judul), h('th', null, 'Standar Sekolah'), h('th', null, 'Pengaturan Saya'))),
      h('tbody', null, Object.keys(std[p]).map(k => { const i = h('input.in', { type: 'number', value: K[p][k].nilai, min: 0, max: 100 }); i.addEventListener('input', () => { K[p][k].nilai = Number(i.value); this.tanda(); }); return h('tr', null, h('td', null, k + ' — ' + std[p][k].label), h('td.std', null, std[p][k].nilai), h('td', null, i)); })));
    const secSikap = this.seksi('4. Nilai Sikap & Keaktifan', 'Nilai angka untuk tiap kategori.', 'sikap', h('div', null, tabRef('sikap', 'Sikap'), h('div', { style: 'height:12px' }), tabRef('keaktifan', 'Keaktifan')));
    const simpanBtn = h('button.btn', { onclick: () => this.simpan() }, ic('save'), 'Simpan Pengaturan');
    const resetBtn = h('button.btn.sec', { onclick: () => this.reset() }, ic('refresh'), 'Kembalikan ke Standar Sekolah');
    const seg = h('div.seg', null, h('button' + (this.scope === 'semua' ? '.on' : ''), { onclick: () => { this.scope = 'semua'; this.gambar(root); } }, 'Semua Kelas Saya'), h('button' + (this.scope === 'kelas' ? '.on' : ''), { disabled: !kelas, onclick: () => { this.scope = 'kelas'; this.gambar(root); } }, kelas ? 'Kelas ' + kelas.nama_kelas : 'Kelas'));
    this.tanda = () => { Object.keys(this.penanda).forEach(p => ubahTanda(p, this.penanda[p])); };
    isi(root, h('div.h-page', null, h('h2', null, 'Pengaturan Saya'), seg, h('p.sub', null, 'Penyesuaian bobot nilai, katrol, dan ambang kehadiran terhadap standar sekolah.')),
      kelas && kelas.terkunci_standar ? h('div.banner.info', null, ic('info'), h('span', null, 'Kelas ini masih memakai standar sekolah versi lama (dibekukan Super Admin). Kolom "Standar Sekolah" menampilkan standar terbaru.')) : null,
      secBobot, secKatrol, secHadir, secSikap, h('div.sticky-bar', null, resetBtn, simpanBtn));
    cekTot(); this.tanda();
  },
  penanda: {},
  seksi(judul, sub, param, isiTabel) {
    const tanda = h('span.badge.warn.hidden', null, 'diubah'), cat = h('input.in', { placeholder: 'Catatan alasan (mis. kelas banyak alpa karena sakit musiman)', value: this.catatan[param] || '', maxlength: 200 });
    cat.addEventListener('input', () => { this.catatan[param] = cat.value; });
    this.penanda[param] = tanda;
    return h('div.card.mb', null, h('div.card-h', null, h('div', null, h('h3', null, judul), h('p', null, sub)), tanda), h('div.card-b', null, h('div.tw', null, isiTabel), h('div', { style: 'margin-top:12px' }, h('label.f', null, 'Catatan alasan (opsional)'), cat)));
  },
  async simpan() {
    const kelas = kelasAktif(), idk = this.scope === 'kelas' && kelas ? kelas.id : '';
    const params = PARAMETER.filter(p => JSON.stringify(this.kerja[p]) !== JSON.stringify(this.asal(p).nilai) || (this.catatan[p] || '') !== this.asal(p).catatan);
    if (!params.length) return toast('Belum ada perubahan.', 'info');
    for (const p of params) {
      const r = await api('pengaturan.simpan', { id_kelas: idk, parameter: p, nilai: this.kerja[p], catatan: this.catatan[p] || '', kelas_aktif: S.aktif });
      if (!r.success) return toast(r.message, 'err');
      S.saya = r.data.pengaturan_saya; Store.set('saya', S.saya); if (r.data.bundle) setBundle(S.aktif, r.data.bundle);
    }
    toast('Pengaturan tersimpan. Hasil rapor dihitung ulang.', 'ok'); this.gambar(this.root);
  },
  async reset() {
    const kelas = kelasAktif(), idk = this.scope === 'kelas' && kelas ? kelas.id : '';
    if (!await konfirmasi('Kembalikan ke standar sekolah?', 'Penyesuaian Anda ' + (idk ? 'untuk kelas ' + kelas.nama_kelas : 'untuk semua kelas') + ' akan dihapus.', 'Kembalikan')) return;
    const r = await api('pengaturan.reset', { id_kelas: idk, kelas_aktif: S.aktif }); if (!r.success) return toast(r.message, 'err');
    S.saya = r.data.pengaturan_saya; Store.set('saya', S.saya); if (r.data.bundle) setBundle(S.aktif, r.data.bundle); toast('Dikembalikan ke standar sekolah.', 'ok'); this.gambar(this.root);
  }
});
const PARAMETER = ['bobot', 'katrol', 'kehadiran', 'sikap', 'keaktifan'];

/* ============================== REFERENSI (baca saja) ============================== */
Pages.referensi = Halaman({
  id: 'referensi', judul: 'Referensi', peran: 'admin', dengar: ['standar'],
  gambar(root) {
    const s = S.standar; if (!s) return isi(root, skeleton(2));
    const tab = (p, judul) => h('div.card.mb', null, h('div.card-h', null, h('h3', null, judul)), h('div.tw', { style: 'padding:8px 0 4px' }, h('table.t', null, h('thead', null, h('tr', null, h('th', null, 'Kategori'), h('th', null, 'Deskripsi'), h('th.r', null, 'Nilai'))), h('tbody', null, Object.keys(s[p]).map(k => h('tr', null, h('td', null, h('span.badge.teal', null, k), ' ', s[p][k].label), h('td', null, s[p][k].deskripsi), h('td.r.strong', null, s[p][k].nilai)))))));
    const nk = { sakit: 'Sakit', izin: 'Izin', alpa: 'Alpa' };
    isi(root, h('div.h-page', null, h('h2', null, 'Referensi'), h('p.sub', null, 'Tabel konversi yang dipakai aplikasi. Hanya baca.')),
      h('div.banner.info', null, ic('info'), h('span', null, 'Standar ditetapkan Super Admin. Anda dapat menyesuaikannya di Pengaturan Saya.')),
      tab('sikap', 'Sikap (A–E)'), tab('keaktifan', 'Keaktifan (1–4)'),
      h('div.card', null, h('div.card-h', null, h('h3', null, 'Skor Kehadiran')), h('div.tw', { style: 'padding:8px 0 4px' }, h('table.t', null, h('thead', null, h('tr', null, h('th', null, 'Komponen'), h('th', null, 'Aturan skor (hari tidak hadir)'))),
        h('tbody', null, Object.keys(nk).map(k => h('tr', null, h('td', null, nk[k]), h('td', null, s.kehadiran[k].tiers.map(t => 'kurang dari ' + t[0] + ' hari → ' + t[1]).join(' · ') + ' · selebihnya → ' + s.kehadiran[k].sisa))))))),
      h('p', { style: 'color:var(--muted);margin-top:10px;font-size:13px' }, 'Nilai kehadiran = rata-rata skor Sakit, Izin, dan Alpa. Kolom yang dikosongkan dianggap 100. Bobot standar: ' + Object.keys(s.bobot).map(k => k + ' ' + s.bobot[k] + '%').join(', ') + '. Katrol: ' + s.katrol.rendah + '–' + s.katrol.tinggi + '.'));
  }
});
