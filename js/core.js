/* core.js — Penyimpanan lokal, bus peristiwa, klien API (dedupe, batch, ukur waktu), status aplikasi,
 * edit optimis + simpan otomatis. Prinsip gas-scale-turbo bagian 4: ukur • dedupe baca • epoch tulis •
 * penggabung batch • stale-while-revalidate. */
'use strict';
const Store = {
  get(k, d) { try { const v = localStorage.getItem('knr.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('knr.' + k, JSON.stringify(v)); } catch (e) { /* kuota penuh: abaikan */ } },
  del(k) { try { localStorage.removeItem('knr.' + k); } catch (e) {} },
  bersihSemua() { try { Object.keys(localStorage).filter(k => k.indexOf('knr.') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {} }
};
const Bus = { m: {}, on(e, f) { (this.m[e] = this.m[e] || []).push(f); }, emit(e, a) { (this.m[e] || []).forEach(f => { try { f(a); } catch (x) { console.error(x); } }); } };

/* ---------- Pengukur ---------- */
const Perf = { log: [], add(r) { this.log.push(r); if (this.log.length > 200) this.log.shift(); },
  table() { console.table(this.log.slice(-30)); },
  summary() { const o = {}; this.log.forEach(r => { const x = o[r.aksi] = o[r.aksi] || { n: 0, total: 0, server: 0 }; x.n++; x.total += r.total; x.server += r.server || 0; }); Object.keys(o).forEach(k => { o[k].rata_total = Math.round(o[k].total / o[k].n); o[k].rata_server = Math.round(o[k].server / o[k].n); }); console.table(o); } };

/* ---------- Klien API ---------- */
const READ = /^(boot|kelas\.muat|ekspor\.daftar|audit\.|sa\.dasbor|pengguna\.daftar|rahasia\.status|auth\.config|impor\.pindai)/;
let _epoch = 0; const _inflight = {};
const Sesi = { token: Store.get('token', ''), set(t) { this.token = t; Store.set('token', t); }, hapus() { this.token = ''; Store.del('token'); } };
function urlOk() { return !/GANTI|XXXX/.test(window.APP_CONFIG.GAS_URL); }

async function apiRun(aksi, data, opts) {
  const t0 = performance.now(); let res;
  for (let coba = 0; coba < 2; coba++) {
    try {
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), (opts && opts.timeout) || 60000);
      const r = await fetch(window.APP_CONFIG.GAS_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ac.signal,   // text/plain: tanpa preflight CORS
        body: JSON.stringify({ action: aksi, token: Sesi.token, data: data || {} })
      });
      clearTimeout(to); res = await r.json(); break;
    } catch (e) {
      if (coba === 1 || !READ.test(aksi)) res = { success: false, message: navigator.onLine ? 'Tidak dapat menghubungi server. Coba lagi.' : 'Anda sedang offline.', code: 'NET' };
    }
  }
  const total = Math.round(performance.now() - t0);
  Perf.add({ aksi, total, server: res.ms || 0, jaringan: Math.max(0, total - (res.ms || 0)), cache: !!res.cached });
  if (res.code === 'AUTH') Bus.emit('auth:habis');
  return res;
}
async function api(aksi, data, opts) {
  if (!READ.test(aksi)) { _epoch++; return apiRun(aksi, data, opts); }
  const k = _epoch + '|' + aksi + '|' + JSON.stringify(data || {});          // epoch tulis mencegah baca basi menumpang
  if (_inflight[k]) return _inflight[k];
  const p = apiRun(aksi, data, opts); _inflight[k] = p;
  const bersih = () => { delete _inflight[k]; }; p.then(bersih, bersih);
  return p;
}
/* Penggabung batch: beberapa baca pada tik yang sama → satu eksekusi server */
const Batcher = { q: null,
  add(aksi, data) { return new Promise(res => { if (!this.q) { this.q = []; setTimeout(() => this.flush(), 0); } this.q.push({ aksi, data: data || {}, res }); }); },
  async flush() {
    const q = this.q; this.q = null; if (!q) return;
    if (q.length === 1) { q[0].res(await api(q[0].aksi, q[0].data)); return; }
    for (let i = 0; i < q.length; i += 10) {
      const sl = q.slice(i, i + 10), r = await api('batch', { calls: sl.map(x => ({ action: x.aksi, data: x.data })) });
      sl.forEach((x, j) => x.res(r.success ? r.data[j] : r));
    }
  } };
const apiQ = (a, d) => Batcher.add(a, d);

/* ---------- Status aplikasi ---------- */
const S = { me: null, standar: null, kelas: [], aktif: Store.get('aktif', ''), saya: [], bundles: {}, bundleAt: {}, sa: null, clientIdAda: false };
const Hasilkan = {
  /** hitung ulang lokal (mesin sama dengan server) → tampilan langsung berubah tanpa menunggu jaringan */
  ulang(id) {
    const b = S.bundles[id]; if (!b) return;
    const murid = b.murid.map(m => { const n = b.nilai[m.id] || {}; return { id: m.id, nama: m.nama, N: n.N || [], asts: n.asts, asas: n.asas, S: n.S, I: n.I, A: n.A, sikap: n.sikap, keaktifan: n.keaktifan }; });
    const h = Hitung.hitungKelas({ murid, kelas: { jumlah_kolom_harian: b.kelas.jumlah_kolom_harian, mode_katrol: b.kelas.mode_katrol }, set: b.set });
    b.hasil = h.hasil; b.peringatan = h.peringatan; b.rentang = h.rentang.gabungan; b.ringkas = Hitung.ringkas(h.hasil);
  }
};
function setBundle(id, b, dariServer) {
  if (!b) return; S.bundles[id] = b; S.bundleAt[id] = Date.now();
  Store.set('kb.' + id, b);
  const k = S.kelas.find(x => x.id === id); if (k) { Object.assign(k, b.kelas); }
  Bus.emit('bundle', id);
}
function bundleLokal(id) { if (!S.bundles[id]) { const b = Store.get('kb.' + id, null); if (b) { S.bundles[id] = b; S.bundleAt[id] = 0; } } return S.bundles[id] || null; }
/** Stale-while-revalidate: tampilkan yang ada, segarkan bila usang (>30 dtk) atau dipaksa */
async function muatKelas(id, o) {
  o = o || {}; bundleLokal(id);
  const segar = S.bundles[id] && Date.now() - S.bundleAt[id] < 30000;
  if (segar && !o.paksa) return S.bundles[id];
  if (Sync.sedangKotor(id)) return S.bundles[id];                           // jangan menimpa edit yang belum tersimpan
  const r = await apiQ('kelas.muat', { id_kelas: id });
  if (r.success && !Sync.sedangKotor(id)) setBundle(id, r.data);
  else if (!r.success && r.message === 'Kelas tidak ditemukan.') { delete S.bundles[id]; Store.del('kb.' + id); }
  return S.bundles[id] || null;
}
function pilihKelas(id) { S.aktif = id; Store.set('aktif', id); Bus.emit('aktif', id); if (id) muatKelas(id); }
function kelasAktif() { return S.kelas.find(k => k.id === S.aktif) || null; }
function bundleAktif() { return S.aktif ? bundleLokal(S.aktif) : null; }

/* ---------- Edit optimis + simpan otomatis ---------- */
const Sync = {
  kotor: {}, timer: null, status: 'tersimpan', sedang: false,
  sedangKotor(id) { return !!(this.kotor[id] && Object.keys(this.kotor[id]).length); },
  adaKotor() { return Object.keys(this.kotor).some(id => this.sedangKotor(id)); },
  set(id, idMurid, field, idx, nilai) {
    const b = bundleLokal(id); if (!b) return;
    const n = b.nilai[idMurid] = b.nilai[idMurid] || { N: [], asts: '', asas: '', S: '', I: '', A: '', sikap: '', keaktifan: '' };
    if (field === 'N') { n.N = n.N.slice(); while (n.N.length < 25) n.N.push(''); n.N[idx] = nilai; } else n[field] = nilai;
    (this.kotor[id] = this.kotor[id] || {})[idMurid] = true;
    this.ubahStatus('kotor');
    clearTimeout(this.timer); this.timer = setTimeout(() => this.kirim(), 1200);
    Bus.emit('edit', id);
  },
  ubahStatus(s) { this.status = s; Bus.emit('sync', s); },
  async kirim() {
    if (this.sedang) { this.ulang = true; return; }
    const ids = Object.keys(this.kotor).filter(i => this.sedangKotor(i)); if (!ids.length) { this.ubahStatus('tersimpan'); return; }
    this.sedang = true; this.ubahStatus('menyimpan'); let gagal = false;
    for (const id of ids) {
      const b = bundleLokal(id), snap = Object.keys(this.kotor[id]); if (!b) { delete this.kotor[id]; continue; }
      const baris = snap.map(m => { const n = b.nilai[m]; return { id_murid: m, N: n.N, asts: n.asts, asas: n.asas, S: n.S, I: n.I, A: n.A, sikap: n.sikap, keaktifan: n.keaktifan }; });
      for (let i = 0; i < baris.length; i += 400) {
        const r = await api('nilai.simpan', { id_kelas: id, baris: baris.slice(i, i + 400) });
        if (!r.success) { gagal = true; Bus.emit('sync:galat', r.message); break; }
      }
      if (!gagal) snap.forEach(m => { delete this.kotor[id][m]; });
    }
    this.sedang = false;
    if (gagal) { this.ubahStatus('galat'); clearTimeout(this.timer); this.timer = setTimeout(() => this.kirim(), 8000); }
    else if (this.ulang || this.adaKotor()) { this.ulang = false; this.kirim(); }
    else { this.ubahStatus('tersimpan'); Store.set('kb.' + S.aktif, S.bundles[S.aktif]); }
  },
  segera() { clearTimeout(this.timer); return this.kirim(); }
};
window.addEventListener('beforeunload', e => { if (Sync.adaKotor()) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('online', () => { if (Sync.adaKotor()) Sync.segera(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && Sync.adaKotor()) Sync.segera(); });

/* ---------- Peringatan & pembantu data ---------- */
function efektifBobot() { const b = bundleAktif(); return b ? b.set : null; }
function hitungNilaiBelumLengkap(b) { return b ? b.murid.filter(m => { const n = b.nilai[m.id]; return !n || n.asas === '' || n.asas === null || n.asas === undefined; }).length : 0; }
function bulatTampil(v, d) { return v === null || v === undefined || v === '' || !isFinite(v) ? '–' : Number(v).toLocaleString('id-ID', { minimumFractionDigits: d === undefined ? 1 : d, maximumFractionDigits: d === undefined ? 1 : d }); }
