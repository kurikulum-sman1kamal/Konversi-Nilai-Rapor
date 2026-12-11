/* p_admin.js — Super Admin: Dashboard, Kelola Akun, Standar Sekolah, Log Audit. (+ "Aktivitas Saya" untuk guru)
 * Super Admin TIDAK pernah menerima data nilai atau nama murid dari server. */
'use strict';
const AKSI_AUDIT = ['LOGIN', 'LOGIN_GAGAL', 'LOGIN_DITOLAK', 'LOGOUT', 'NILAI_SIMPAN', 'PENGATURAN_UBAH', 'PENGATURAN_RESET', 'STANDAR_UBAH', 'EKSPOR', 'IMPOR', 'KELAS_BARU', 'KELAS_UBAH', 'KELAS_HAPUS', 'MURID_SIMPAN', 'MURID_HAPUS', 'PENGGUNA_BARU', 'PENGGUNA_UBAH', 'AKSES_DITOLAK', 'HASIL_HITUNG'];
const LABEL_AKSI = { LOGIN: 'Login ke sistem', LOGIN_GAGAL: 'Login gagal', LOGIN_DITOLAK: 'Login ditolak', LOGOUT: 'Logout', NILAI_SIMPAN: 'Menyimpan nilai', PENGATURAN_UBAH: 'Mengubah pengaturan', PENGATURAN_RESET: 'Reset pengaturan', STANDAR_UBAH: 'Mengubah standar sekolah', EKSPOR: 'Mengunduh berkas', IMPOR: 'Impor murid/nilai', KELAS_BARU: 'Membuat kelas', KELAS_UBAH: 'Mengubah kelas', KELAS_HAPUS: 'Menghapus kelas', MURID_SIMPAN: 'Menyimpan murid', MURID_HAPUS: 'Menghapus murid', PENGGUNA_BARU: 'Membuat akun', PENGGUNA_UBAH: 'Mengubah akun', AKSES_DITOLAK: 'Akses ditolak', HASIL_HITUNG: 'Hitung ulang hasil', LOGIN_DARURAT: 'Login darurat', LOGIN_DARURAT_GAGAL: 'Login darurat gagal', RAHASIA_SIMPAN: 'Mengubah kunci keamanan', DARURAT_ROTASI: 'Rotasi sandi darurat' };

Pages.sa = Halaman({
  id: 'sa', judul: 'Dashboard', peran: 'superadmin', selalu: true,
  async saatMuncul() { if (!this.root) return; const r = await api('sa.dasbor'); if (r.success) { S.sa = r.data; this.gambarIsi(); } },
  gambar(root) { this.gambarIsi(); },
  gambarIsi() {
    const d = S.sa, root = this.root; if (!d) return isi(root, skeleton(3));
    const stat = (j, i, v, k) => h('div.card.stat', null, h('div.top', null, h('span', null, j), h('span.chip', null, ic(i))), h('div.val', null, String(v)), h('div', { style: 'color:var(--muted);font-size:12px;margin-top:2px' }, k));
    isi(root, h('div.h-page', null, h('h2', null, 'Dashboard')),
      h('div.banner.info', null, ic('lock'), h('span', null, 'Anda tidak memiliki akses ke nilai murid demi kerahasiaan.')),
      !S.clientIdAda ? h('div.banner.warn', null, ic('alert'), h('span.grow', null, 'Login Google belum aktif: Client ID belum diisi. Pengguna belum bisa masuk dengan Google.'), h('a.btn.sec.sm', { href: '#/standar' }, 'Isi sekarang')) : null,
      h('div.grid.g3.mb', null, stat('Total Pengguna', 'users', d.total_pengguna, 'Akun terdaftar dalam sistem'), stat('Guru Aktif', 'shield', d.guru_aktif, 'Status akun aktif'), stat('Aktivitas Hari Ini', 'chart', d.aktivitas_hari_ini, 'Tercatat pada log audit')),
      h('div.card', null, h('div.card-h', null, h('h3', null, 'Aktivitas Terbaru'), h('span.badge', null, '5 entri terakhir')), h('div.tw', { style: 'padding:8px 0 4px' }, tabelAudit(d.terbaru))),
      h('div', { style: 'margin-top:12px;display:flex;gap:8px;flex-wrap:wrap' }, h('a.btn.sec.sm', { href: '#/akun' }, 'Kelola Akun'), h('a.btn.sec.sm', { href: '#/standar' }, 'Standar Sekolah'), h('a.btn.sec.sm', { href: '#/audit' }, 'Log Audit')));
  }
});
function tabelAudit(rows) {
  return h('table.t', null, h('thead', null, h('tr', null, h('th', null, 'Waktu'), h('th', null, 'Email'), h('th', null, 'Aksi'), h('th', null, 'Keterangan'))),
    h('tbody', null, rows.length ? rows.map(a => h('tr', null, h('td', { style: 'white-space:nowrap' }, tglWaktu(a.waktu)), h('td', null, a.email), h('td', null, a.aksi === 'AKSES_DITOLAK' || /GAGAL|DITOLAK/.test(a.aksi) ? h('span.badge.err', null, LABEL_AKSI[a.aksi] || a.aksi) : LABEL_AKSI[a.aksi] || a.aksi), h('td', { style: 'color:var(--muted)' }, a.keterangan || ''))) : h('tr', null, h('td', { colspan: 4, style: 'text-align:center;color:var(--muted)' }, 'Belum ada aktivitas.'))));
}

Pages.akun = Halaman({
  id: 'akun', judul: 'Kelola Akun', peran: 'superadmin', selalu: true, daftar: null, f: { cari: '', peran: '', status: '' },
  async saatMuncul() { const r = await api('pengguna.daftar'); if (r.success) { this.daftar = r.data; this.gambar(this.root); } },
  gambar(root) {
    if (!this.daftar) return isi(root, skeleton(3));
    const cari = h('input.in', { placeholder: 'Cari email atau nama…', value: this.f.cari }), tbl = h('div.card');
    const draw = () => {
      const q = this.f.cari.toLowerCase(), rows = this.daftar.filter(u => (!q || u.email.toLowerCase().includes(q) || String(u.nama).toLowerCase().includes(q)) && (!this.f.peran || u.peran === this.f.peran) && (!this.f.status || u.status === this.f.status));
      isi(tbl, h('div.tw', null, h('table.t', null, h('thead', null, h('tr', null, h('th', null, 'Nama'), h('th', null, 'Email Google'), h('th', null, 'Peran'), h('th', null, 'Status'), h('th', null, 'Login Terakhir'), h('th.r', null, 'Aksi'))),
        h('tbody', null, rows.map(u => h('tr', null, h('td', null, u.nama), h('td', null, u.email), h('td', null, peran(u.peran)), h('td', null, h('span.badge' + (u.status === 'Aktif' ? '.ok' : ''), null, u.status)), h('td', { style: 'color:var(--muted)' }, u.login_terakhir ? tglWaktu(u.login_terakhir) : '—'),
          h('td.r', null, h('button.iconbtn', { 'aria-label': 'Ubah', onclick: () => this.form(u) }, ic('edit')), u.status === 'Aktif' ? h('button.btn.ghost.sm', { onclick: () => this.nonaktif(u) }, 'Nonaktifkan') : h('button.btn.ghost.sm', { onclick: () => this.simpan(Object.assign({}, u, { status: 'Aktif' })) }, 'Aktifkan'))))))), h('div.pg', null, h('span', null, rows.length + ' pengguna')));
    };
    const sel = (opsi, k) => { const s = h('select.in', null, opsi.map(([v, t]) => h('option', { value: v, selected: this.f[k] === v }, t))); s.addEventListener('change', () => { this.f[k] = s.value; draw(); }); return s; };
    cari.addEventListener('input', debounce(() => { this.f.cari = cari.value; draw(); }, 120));
    isi(root, h('div.h-page', null, h('h2', null, 'Kelola Akun'), h('button.btn', { onclick: () => this.form() }, ic('plus'), 'Tambah Pengguna')),
      h('div.toolbar', null, h('div.searchbox.grow', null, ic('search'), cari), sel([['', 'Peran: Semua'], ['admin', 'Admin (Guru)'], ['superadmin', 'Super Admin']], 'peran'), sel([['', 'Status: Semua'], ['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif']], 'status')), tbl); draw();
  },
  form(u) {
    u = u || {}; const baru = !u.email, f = { nama: h('input.in', { value: u.nama || '' }), email: h('input.in', { type: 'email', value: u.email || '', readOnly: !baru, placeholder: 'nama@sekolah.sch.id' }), peran: h('select.in', null, h('option', { value: 'admin', selected: u.peran !== 'superadmin' }, 'Admin (Guru)'), h('option', { value: 'superadmin', selected: u.peran === 'superadmin' }, 'Super Admin')), aktif: h('input', { type: 'checkbox', checked: u.status !== 'Nonaktif' }) };
    modal({ judul: baru ? 'Tambah Pengguna' : 'Ubah Pengguna', isi: h('div', null, field('Nama', f.nama), field('Email Google', f.email), field('Peran', f.peran), h('label', { style: 'display:flex;gap:8px;align-items:center' }, f.aktif, 'Akun aktif')),
      aksi: [{ label: 'Batal', kelas: 'sec' }, { label: 'Simpan', fn: async () => (await this.simpan({ nama: f.nama.value, email: f.email.value, peran: f.peran.value, status: f.aktif.checked ? 'Aktif' : 'Nonaktif' })) }] });
  },
  async simpan(d) { const r = await api('pengguna.simpan', d); if (!r.success) { toast(r.message, 'err'); return false; } this.daftar = r.data; this.gambar(this.root); toast('Pengguna tersimpan.', 'ok'); return true; },
  async nonaktif(u) { if (await konfirmasi('Nonaktifkan ' + u.nama + '?', 'Pengguna langsung keluar dan tidak bisa masuk sampai diaktifkan lagi. Data kelasnya tetap tersimpan.', 'Nonaktifkan', true)) this.simpan(Object.assign({}, u, { status: 'Nonaktif' })); }
});

Pages.standar = Halaman({
  id: 'standar', judul: 'Standar Sekolah', peran: 'superadmin', selalu: true, kerja: null, terap: 'kelas_baru',
  gambar(root) {
    if (!S.standar) return isi(root, skeleton(3));
    const K = this.kerja = JSON.parse(JSON.stringify(S.standar)); this.terap = S.standar.penerapan || 'kelas_baru';
    const num = (o, k, ops) => { const i = h('input.in', Object.assign({ type: 'number', step: 'any', value: o[k] }, ops || {})); return i; };
    const kb = ['harian', 'asts', 'asas', 'kehadiran', 'sikap', 'keaktifan'], nb = { harian: 'Harian (%)', asts: 'ASTS (%)', asas: 'ASAS (%)', kehadiran: 'Kehadiran (%)', sikap: 'Sikap (%)', keaktifan: 'Keaktifan (%)' };
    const tot = h('span.totpill'), cek = () => { const t = Hitung.totalBobot(K.bobot), ok = Math.abs(t - 100) < 1e-9; tot.className = 'totpill ' + (ok ? 'ok' : 'err'); tot.textContent = 'Total: ' + t + (ok ? ' ✓ (wajib 100)' : ' ✗ (wajib 100)'); btn.disabled = !ok; };
    const btn = h('button.btn', { onclick: () => this.simpan() }, ic('save'), 'Simpan Standar Sekolah');
    const kartu = (j, sub, aksi, isiK) => h('div.card.mb', null, h('div.card-h', null, h('div', null, h('h3', null, j), h('p', null, sub)), aksi), h('div.card-b', null, isiK));
    const ref = (p) => h('table.t', null, h('thead', null, h('tr', null, h('th', null, 'Kategori'), h('th', null, 'Deskripsi'), h('th', null, 'Nilai'))), h('tbody', null, Object.keys(K[p]).map(k => { const d = h('input.in', { value: K[p][k].deskripsi, maxlength: 200 }), n = num(K[p][k], 'nilai', { min: 0, max: 100, style: 'width:90px' }); d.addEventListener('input', () => K[p][k].deskripsi = d.value); n.addEventListener('input', () => K[p][k].nilai = Number(n.value)); return h('tr', null, h('td', { style: 'white-space:nowrap' }, h('span.badge.teal', null, k), ' ' + K[p][k].label), h('td', null, d), h('td', null, n)); })));
    const nk = { sakit: 'Sakit', izin: 'Izin', alpa: 'Alpa' };
    const radio = (v, t, d) => { const el = h('label.radio-card' + (this.terap === v ? '.on' : ''), null, h('input', { type: 'radio', name: 'terap', checked: this.terap === v }), h('div', null, h('b', null, t), h('div', { style: 'color:var(--muted);font-size:13px' }, d))); el.addEventListener('click', () => { this.terap = v; [...el.parentNode.children].forEach(c => c.classList.toggle('on', c === el)); }); return el; };
    isi(root, h('div.h-page', null, h('h2', null, 'Standar Sekolah'), h('a.btn.sec.sm', { href: '#/audit' }, 'Log Audit'), h('p.sub', null, 'Konfigurasi global. Guru dapat menyesuaikan untuk kelasnya sendiri di Pengaturan Saya.')),
      kartu('1. Bobot Standar', 'Persentase komponen penilaian default untuk seluruh kelas baru.', tot, h('div.grid.g3', null, kb.map(k => { const i = num(K.bobot, k, { min: 0, max: 100 }); i.addEventListener('input', () => { K.bobot[k] = Number(i.value); cek(); }); return field(nb[k], i); }))),
      kartu('2. Harapan Katrol', 'Batas atas dan bawah rentang nilai akhir setelah konversi katrol.', null, h('div.grid.g2', null, (() => { const a = num(K.katrol, 'tinggi', { min: 0, max: 100 }), b = num(K.katrol, 'rendah', { min: 0, max: 100 }); a.addEventListener('input', () => K.katrol.tinggi = Number(a.value)); b.addEventListener('input', () => K.katrol.rendah = Number(b.value)); return [field('Nilai tertinggi', a), field('Nilai terendah', b)]; })())),
      kartu('3. Referensi Sikap & Keaktifan', 'Tabel konversi nilai kualitatif ke skor numerik (dapat diedit langsung).', null, h('div', null, h('div.tw', null, ref('sikap')), h('div', { style: 'height:12px' }), h('div.tw', null, ref('keaktifan')))),
      kartu('4. Ambang Kehadiran', 'Batas ketidakhadiran (hari) sebelum skor berkurang. Kolom kosong = 100.', null, h('div.tw', null, h('table.t', null, h('thead', null, h('tr', null, h('th', null, 'Komponen'), h('th', null, 'Batas (hari) → Skor'))), h('tbody', null, Object.keys(nk).map(k => h('tr', null, h('td', null, nk[k]), h('td', null, h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' }, K.kehadiran[k].tiers.map(t => { const a = h('input.in', { type: 'number', value: t[0], style: 'width:70px' }), s = h('input.in', { type: 'number', value: t[1], style: 'width:70px' }); a.addEventListener('input', () => t[0] = Number(a.value)); s.addEventListener('input', () => t[1] = Number(s.value)); return h('span', { style: 'display:inline-flex;gap:4px;align-items:center' }, '<', a, '→', s); }), (() => { const s = h('input.in', { type: 'number', value: K.kehadiran[k].sisa, style: 'width:70px' }); s.addEventListener('input', () => K.kehadiran[k].sisa = Number(s.value)); return h('span', { style: 'display:inline-flex;gap:4px;align-items:center' }, 'selebihnya→', s); })())))))))),
      kartu('5. Penerapan Perubahan', 'Tentukan cakupan pemberlakuan standar baru saat disimpan.', null, h('div.grid.g2', null, radio('kelas_baru', 'Hanya kelas baru', 'Kelas yang sudah berjalan tetap memakai konfigurasi sebelumnya.'), radio('semua', 'Hitung ulang semua kelas', 'Seluruh nilai akhir dan peringkat kelas aktif dikalkulasi ulang.'))),
      this.keamanan(),
      h('div.sticky-bar', null, h('button.btn.sec', { onclick: () => this.gambar(root) }, 'Batal'), btn)); cek();
  },
  keamanan() {
    const cid = h('input.in', { placeholder: S.clientIdAda ? 'Tersimpan (kosongkan bila tidak diubah)' : 'xxxx.apps.googleusercontent.com', autocomplete: 'off' }), sandi = h('input.in', { type: 'password', autocomplete: 'new-password', placeholder: 'Sandi baru, min. 12 karakter, huruf + angka' });
    const kartu = h('div.card.mb', null, h('div.card-h', null, h('div', null, h('h3', null, '6. Keamanan Login'), h('p', null, 'Client ID Google (OAuth 2.0) dan akses darurat. Nilai disimpan di Script Properties dan tidak pernah ditampilkan utuh.')), S.clientIdAda ? h('span.badge.ok', null, 'Client ID aktif') : h('span.badge.err', null, 'Belum diisi')),
      h('div.card-b', null, field('Google Client ID', cid), h('button.btn.sec', { onclick: async () => { const r = await api('rahasia.simpan', { kunci: 'GOOGLE_CLIENT_ID', nilai: cid.value }); if (!r.success) return toast(r.message, 'err'); cid.value = ''; S.clientIdAda = r.data.ada; toast('Client ID tersimpan (' + r.data.samar + ').', 'ok'); this.gambar(this.root); } }, 'Simpan Client ID'),
        S.me && S.me.darurat ? h('div', { style: 'margin-top:18px' }, field('Rotasi sandi akses darurat', sandi), h('button.btn.sec', { onclick: async () => { const r = await api('darurat.rotasi', { sandi_baru: sandi.value }); if (!r.success) return toast(r.message, 'err'); sandi.value = ''; toast('Sandi darurat diperbarui. Masuk ulang.', 'ok'); setTimeout(() => Bus.emit('auth:habis'), 1200); } }, 'Rotasi sandi')) : null));
    return kartu;
  },
  async simpan() {
    const K = this.kerja, r = await api('standar.simpan', { bobot: K.bobot, katrol: K.katrol, sikap: K.sikap, keaktifan: K.keaktifan, kehadiran: K.kehadiran, penerapan: this.terap });
    if (!r.success) return toast(r.message, 'err');
    S.standar = r.data.standar; Store.set('standar', S.standar); toast(r.message, 'ok'); Bus.emit('standar'); this.gambar(this.root);
  }
});

function halamanAudit(id, judul, peranHalaman, aksiApi) {
  return Halaman({
    id, judul, peran: peranHalaman, selalu: true, data: null, f: { dari: '', sampai: '', email: '', aksi: '' }, hal: 1,
    async saatMuncul() { const r = await api(aksiApi, { batas: 600 }); if (r.success) { this.data = r.data; this.gambar(this.root); } },
    gambar(root) {
      if (!this.data) return isi(root, skeleton(3));
      const tbl = h('div.card'), per = 20, draw = () => {
        const rows = this.data.filter(a => (!this.f.aksi || a.aksi === this.f.aksi) && (!this.f.email || a.email.toLowerCase().includes(this.f.email.toLowerCase())) && (!this.f.dari || String(a.waktu).slice(0, 10) >= this.f.dari) && (!this.f.sampai || String(a.waktu).slice(0, 10) <= this.f.sampai));
        isi(tbl, h('div.tw', null, tabelAudit(rows.slice((this.hal - 1) * per, this.hal * per))), rows.length ? paginasi(rows.length, this.hal, per, n => { this.hal = n; draw(); }) : null);
      };
      const inp = (t, k, ph) => { const i = h('input.in', { type: t, value: this.f[k], placeholder: ph }); i.addEventListener('input', debounce(() => { this.f[k] = i.value; this.hal = 1; draw(); }, 150)); return i; };
      const aksi = h('select.in', null, h('option', { value: '' }, 'Aksi: Semua'), AKSI_AUDIT.map(a => h('option', { value: a, selected: this.f.aksi === a }, LABEL_AKSI[a] || a))); aksi.addEventListener('change', () => { this.f.aksi = aksi.value; this.hal = 1; draw(); });
      isi(root, h('div.h-page', null, h('h2', null, judul), h('p.sub', null, peranHalaman === 'admin' ? 'Hanya aktivitas akun Anda.' : 'Semua aktivitas pengguna. Tidak memuat nilai murid.')),
        h('div.toolbar', null, inp('date', 'dari'), inp('date', 'sampai'), peranHalaman === 'superadmin' ? inp('text', 'email', 'Cari email…') : null, aksi, h('button.btn.sec', { onclick: () => this.saatMuncul() }, ic('refresh'), 'Segarkan')), tbl); draw();
    }
  });
}
Pages.audit = halamanAudit('audit', 'Log Audit', 'superadmin', 'audit.daftar');
Pages.aktivitas = halamanAudit('aktivitas', 'Aktivitas Saya', 'admin', 'audit.saya');
