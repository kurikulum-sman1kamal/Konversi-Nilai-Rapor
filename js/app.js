/* app.js — Masuk (Google OAuth 2.0 + akses darurat), router hash, navigasi, boot SWR, PWA. */
'use strict';
const NAV = {
  admin: [['dashboard', 'Dashboard', 'home'], ['kelas', 'Kelas & Murid', 'users'], ['nilai', 'Input Nilai', 'edit'], ['pengaturan', 'Pengaturan Saya', 'sliders'], ['hasil', 'Hasil & Peringkat', 'chart'], ['laporan', 'Laporan', 'file'], ['referensi', 'Referensi', 'book'], ['aktivitas', 'Aktivitas Saya', 'history']],
  superadmin: [['sa', 'Dashboard', 'home'], ['akun', 'Kelola Akun', 'cog'], ['standar', 'Standar Sekolah', 'sliders'], ['audit', 'Log Audit', 'history']]
};
const BAWAH = { admin: ['dashboard', 'nilai', 'hasil', 'laporan'], superadmin: ['sa', 'akun', 'standar', 'audit'] };
const PICK_HALAMAN = { dashboard: 1, nilai: 1, hasil: 1, laporan: 1, pengaturan: 1 };
const BERANDA = { admin: 'dashboard', superadmin: 'sa' };
let _installEvt = null, _gisMuat = false;

/* ---------------- Tampilan dasar ---------------- */
function tampil(mode) { ['boot', 'login', 'app'].forEach(i => $('#' + i).classList.toggle('hidden', i !== mode)); }
function logoBox() { return h('div.logo', null, ic('school')); }

function tampilLogin(pesan) {
  tampil('login'); const el = $('#login'); const gbtn = h('div#gbtn'), info = h('p.note', null, 'Hanya email yang terdaftar oleh Super Admin yang dapat masuk');
  isi(el, h('div.card.login-card', null, h('div.logo', null, ic('school')), h('h1', null, 'Konversi Nilai Rapor'), h('p.sub', null, 'SMAN 1 Kamal Bangkalan'), h('h2', null, 'Masuk ke Akun Anda'), pesan ? h('div.warnbox', null, pesan) : null, gbtn, info,
    h('p', { style: 'margin-top:18px' }, h('button.btn.ghost.sm', { onclick: tampilDarurat }, ic('lock'), 'Akses darurat Super Admin'))));
  if (!urlOk()) { isi(gbtn, h('div.warnbox', null, 'Aplikasi belum dikonfigurasi: isi GAS_URL di js/config.js lalu muat ulang.')); return; }
  try { fetch(window.APP_CONFIG.GAS_URL + '?w=login', { mode: 'no-cors' }); } catch (e) {}      // pemanasan server saat halaman masuk terbuka
  api('auth.config').then(r => {
    const cid = r.success && r.data.googleClientId;
    if (!cid) { isi(gbtn, h('div.warnbox', null, 'Login Google belum diaktifkan oleh Super Admin. Gunakan akses darurat untuk mengisi Client ID.')); return; }
    muatGis().then(() => {
      google.accounts.id.initialize({ client_id: cid, callback: onKredensial, auto_select: false, cancel_on_tap_outside: true });
      google.accounts.id.renderButton(gbtn, { theme: 'filled_blue', size: 'large', text: 'signin_with', shape: 'rectangular', width: 300, locale: 'id' });
    }).catch(() => isi(gbtn, h('div.warnbox', null, 'Layanan Google tidak dapat dimuat. Periksa koneksi internet.')));
  });
}
function muatGis() {
  if (window.google && google.accounts) return Promise.resolve();
  return new Promise((ok, gagal) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = gagal; document.head.appendChild(s); });
}
async function onKredensial(resp) {
  tampil('boot'); $('#boot').textContent = 'Memverifikasi akun…';
  const r = await api('auth.google', { idToken: resp.credential });
  if (!r.success) { if (r.code === 'DITOLAK') return tampilDitolak(r.message); return tampilLogin(r.message); }
  Sesi.set(r.data.token); S.me = r.data.me; Store.set('me', S.me); await masukAplikasi(false);
}
function tampilDitolak(pesan) {
  tampil('login'); isi($('#login'), h('div.card.login-card.denied', null, h('div.ic-big', null, ic('lock')), h('h2', null, 'Akses Ditolak'), h('p', { style: 'color:var(--muted);margin-bottom:16px' }, pesan || 'Email Anda belum terdaftar atau akun dinonaktifkan. Hubungi Super Admin.'), h('button.btn.sec', { onclick: () => { try { google.accounts.id.disableAutoSelect(); } catch (e) {} tampilLogin(); } }, 'Coba akun lain')));
}
function tampilDarurat() {
  const u = h('input.in', { value: 'darurat', autocomplete: 'username' }), p = h('input.in', { type: 'password', autocomplete: 'current-password' }), err = h('div.err-t'), b = h('button.btn', { style: 'width:100%' }, 'Masuk');
  const kirim = async () => { b.disabled = true; isi(err); const r = await api('auth.darurat', { username: u.value, password: p.value }); b.disabled = false; if (!r.success) { isi(err, r.message); return; } Sesi.set(r.data.token); S.me = r.data.me; Store.set('me', S.me); await masukAplikasi(false); };
  b.addEventListener('click', kirim); p.addEventListener('keydown', e => { if (e.key === 'Enter') kirim(); });
  tampil('login'); isi($('#login'), h('div.card.login-card', { style: 'text-align:left' }, h('h2', { style: 'text-align:center' }, 'Akses Darurat Super Admin'), h('p', { style: 'color:var(--muted);font-size:13px;margin-bottom:14px;text-align:center' }, 'Hanya untuk mengisi Client ID Google atau memulihkan akses. Sandi dibuat saat setup dan tampil sekali di log Apps Script.'),
    field('Nama pengguna', u), field('Kata sandi', p), err, b, h('p', { style: 'text-align:center;margin-top:12px' }, h('button.btn.ghost.sm', { onclick: () => tampilLogin() }, 'Kembali'))));
  setTimeout(() => p.focus(), 50);
}
function keluarTotal(pesan) { Sesi.hapus(); Store.bersihSemua(); S.me = null; S.bundles = {}; S.kelas = []; S.aktif = ''; Sync.kotor = {}; Object.values(Pages).forEach(p => { p.kotor = true; if (p.root) isi(p.root); p.arg = undefined; }); location.hash = ''; tampilLogin(pesan); }
Bus.on('auth:habis', () => { if (S.me || Sesi.token) { toast('Sesi berakhir. Silakan masuk kembali.', 'warn'); keluarTotal(); } });

/* ---------------- Boot (stale-while-revalidate) ---------------- */
function terapkanBoot(d) {
  S.me = d.me; Store.set('me', S.me); S.standar = d.standar; Store.set('standar', S.standar);
  if (d.me.role === 'admin') {
    S.kelas = d.kelas; Store.set('kelas', S.kelas); S.saya = d.pengaturan_saya; Store.set('saya', S.saya);
    S.aktif = d.kelas_aktif || ''; Store.set('aktif', S.aktif); if (d.bundle) setBundle(S.aktif, d.bundle);
  } else { S.sa = d.sa; S.clientIdAda = d.client_id_ada; }
}
async function masukAplikasi(dariCache) {
  if (!S.me) S.me = Store.get('me', null);
  if (!dariCache) {
    const r = await api('boot', { kelas_aktif: S.aktif || Store.get('aktif', '') });
    if (!r.success) { if (r.code === 'AUTH') return; toast(r.message, 'err'); return tampilLogin(r.message); }
    terapkanBoot(r.data);
  }
  bangunKerangka(); tampil('app'); rute();
  if (S.me.role === 'admin') setTimeout(prefetch, 600);
  Bus.emit('kelas:daftar'); Bus.emit('standar');
}
async function segarkanBoot() {
  const r = await api('boot', { kelas_aktif: S.aktif }); if (!r.success) return;
  if (!Sync.adaKotor()) terapkanBoot(r.data); else { S.standar = r.data.standar; if (S.me.role === 'admin') { S.kelas = r.data.kelas; S.saya = r.data.pengaturan_saya; } }
  bangunKerangka(); Bus.emit('kelas:daftar'); Bus.emit('standar'); Bus.emit('bundle', S.aktif);
}
function prefetch() { S.kelas.filter(k => k.id !== S.aktif).slice(0, 8).forEach(k => { if (!bundleLokal(k.id) || Date.now() - S.bundleAt[k.id] > 60000) muatKelas(k.id, { paksa: true }); }); }

/* ---------------- Kerangka: sidebar, topbar, bottom nav ---------------- */
function bangunKerangka() {
  const role = S.me.role, nav = NAV[role], sb = $('#sidebar');
  const link = (id, t, i) => h('a', { href: '#/' + id, 'data-nav': id, onclick: tutupMenu }, ic(i), t);
  isi(sb, h('div', null, h('div.brand', null, logoBox(), h('div', null, h('b', null, 'Konversi Nilai'), h('small', null, 'SMAN 1 Kamal Bangkalan'))), h('nav.nav', null, nav.map(n => link(n[0], n[1], n[2])))),
    h('div.nav', { style: 'border-top:1px solid rgba(255,255,255,.12);padding-top:12px' }, h('button#btnInstall.hidden', { onclick: pasangAplikasi }, ic('phone'), 'Pasang Aplikasi'), h('button', { onclick: keluar }, ic('logout'), 'Keluar')));
  const bw = BAWAH[role].map(id => { const n = nav.find(x => x[0] === id); return h('a', { href: '#/' + id, 'data-nav': id }, ic(n[2]), n[1].split(' ')[0] === 'Hasil' ? 'Hasil' : n[1].split(' ')[0]); });
  isi($('#bottomnav'), bw, h('button', { onclick: bukaMenu }, ic('more'), 'Lainnya'));
  isi($('#burger'), ic('menu')); $('#burger').onclick = bukaMenu; $('#scrim').onclick = tutupMenu;
  isi($('#who'), h('div.av', null, inisial(S.me.nama || S.me.email)), h('div.tx', null, h('div.nm', null, S.me.nama || S.me.email), h('div.rl', null, peran(S.me.role))));
  segarkanPemilih(); tampilkanInstall();
}
function bukaMenu() { $('#sidebar').classList.add('open'); $('#scrim').classList.add('open'); }
function tutupMenu() { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('open'); }
function segarkanPemilih() {
  const box = $('#kelasPick'); if (!S.me || S.me.role !== 'admin' || !S.kelas.length) { box.classList.add('hidden'); return; }
  const sel = h('select', { 'aria-label': 'Pilih kelas' }, S.kelas.map(k => h('option', { value: k.id, selected: k.id === S.aktif }, k.nama_kelas + (k.mapel ? ' - ' + k.mapel : ''))));
  sel.addEventListener('change', () => pilihKelas(sel.value)); isi(box, ic('school'), sel, ic('down'));
  box.classList.toggle('hidden', !PICK_HALAMAN[halamanAktif]);
}
Bus.on('kelas:daftar', segarkanPemilih); Bus.on('aktif', segarkanPemilih);
async function keluar() { if (Sync.adaKotor()) await Sync.segera(); api('auth.keluar', {}); toast('Anda telah keluar.'); keluarTotal(); }

/* ---------------- Router ---------------- */
let halamanAktif = '';
function rute() {
  if (!S.me) return;
  const [id0, arg] = location.hash.replace(/^#\/?/, '').split('/'); let id = id0;
  const nav = NAV[S.me.role], ada = (Pages[id] && Pages[id].peran === S.me.role) ? id : null;
  if (!ada) { location.replace('#/' + BERANDA[S.me.role]); return; }
  const p = Pages[id], host = $('#halaman');
  if (!p.root) { const sec = h('section.page.hidden', { 'data-p': id }); host.appendChild(sec); p.pasang(sec); }
  if (halamanAktif && halamanAktif !== id && Pages[halamanAktif]) { Pages[halamanAktif].sembunyi(); Pages[halamanAktif].root.classList.add('hidden'); }
  halamanAktif = id; p.root.classList.remove('hidden');
  $('#judul').textContent = p.judul; document.title = p.judul + ' — Konversi Nilai Rapor';
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === id));
  $('#kelasPick').classList.toggle('hidden', !(S.me.role === 'admin' && S.kelas.length && PICK_HALAMAN[id]));
  p.muncul(arg || undefined); tutupMenu(); window.scrollTo(0, 0);
}
window.addEventListener('hashchange', rute);

/* ---------------- Peristiwa global ---------------- */
Bus.on('edit', debounce(id => { Hasilkan.ulang(id); Bus.emit('bundle:lokal', id); }, 150));
Bus.on('bundle', () => { segarkanPemilih(); });
function statusJaringan() { $('#offline').classList.toggle('hidden', navigator.onLine); }
window.addEventListener('online', statusJaringan); window.addEventListener('offline', statusJaringan);
let _hilangPada = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') _hilangPada = Date.now();
  else if (S.me && _hilangPada && Date.now() - _hilangPada > 60000) { if (S.me.role === 'admin' && S.aktif) muatKelas(S.aktif, { paksa: true }); }
});

/* ---------------- PWA ---------------- */
function tampilkanInstall() {
  const b = $('#btnInstall'); if (!b) return;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  b.classList.toggle('hidden', !!standalone || !(_installEvt || /iphone|ipad|ipod/i.test(navigator.userAgent)));
}
async function pasangAplikasi() {
  if (_installEvt) { _installEvt.prompt(); const c = await _installEvt.userChoice; if (c.outcome === 'accepted') toast('Aplikasi terpasang di perangkat Anda.', 'ok'); _installEvt = null; tampilkanInstall(); return; }
  modal({ judul: 'Pasang di iPhone/iPad', isi: h('ol', { style: 'padding-left:18px;line-height:28px' }, h('li', null, 'Buka halaman ini di Safari.'), h('li', null, 'Ketuk tombol Bagikan (kotak dengan panah ke atas).'), h('li', null, 'Pilih "Tambahkan ke Layar Utama", lalu "Tambah".')), aksi: [{ label: 'Mengerti' }] });
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); _installEvt = e; tampilkanInstall(); });
window.addEventListener('appinstalled', () => { _installEvt = null; tampilkanInstall(); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

/* ---------------- Mulai ---------------- */
(function mulai() {
  statusJaringan();
  if (!Sesi.token) return tampilLogin();
  S.me = Store.get('me', null); const cached = S.me && Store.get('standar', null);
  if (S.me && cached) {                                    // buka seketika dari cache lokal, segarkan di latar belakang
    S.standar = Store.get('standar'); S.kelas = Store.get('kelas', []); S.saya = Store.get('saya', []); S.aktif = Store.get('aktif', S.kelas[0] ? S.kelas[0].id : '');
    if (S.aktif && !S.kelas.some(k => k.id === S.aktif)) S.aktif = S.kelas[0] ? S.kelas[0].id : '';
    if (S.me.role === 'superadmin') { S.sa = null; }
    masukAplikasi(true).then(() => { segarkanBoot(); });
  } else masukAplikasi(false);
})();
