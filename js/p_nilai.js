/* p_nilai.js — Input Nilai: tabel mirip spreadsheet, edit optimis, simpan otomatis (debounce) + tombol Simpan. */
'use strict';
const VALID = {
  N: { maks: 100, bulat: false, pesan: 'Nilai harus 0–100' }, asts: { maks: 100, bulat: false, pesan: 'Nilai harus 0–100' }, asas: { maks: 100, bulat: false, pesan: 'Nilai harus 0–100' },
  S: { maks: 366, bulat: true, pesan: 'Bilangan bulat 0–366' }, I: { maks: 366, bulat: true, pesan: 'Bilangan bulat 0–366' }, A: { maks: 366, bulat: true, pesan: 'Bilangan bulat 0–366' }
};
function cekNilai(f, teks) {
  const v = VALID[f], t = String(teks).trim(); if (t === '') return { ok: true, nilai: '' };
  const n = Number(t.replace(',', '.')); if (!isFinite(n) || n < 0 || n > v.maks || (v.bulat && Math.floor(n) !== n)) return { ok: false, pesan: v.pesan };
  return { ok: true, nilai: n };
}
Pages.nilai = Halaman({
  id: 'nilai', judul: 'Input Nilai', peran: 'admin', tanda: '', sel: {},
  dengar: ['aktif', 'kelas:daftar'],
  gambar(root) {
    if (!S.kelas.length) return isi(root, perluKelas());
    const b = bundleAktif(), k = kelasAktif();
    if (!b) { isi(root, skeleton(3)); muatKelas(S.aktif, { paksa: true }); return; }
    if (!b.murid.length) return isi(root, h('div.h-page', null, h('h2', null, 'Input Nilai')), h('div.card', null, kosongState('users', 'Belum ada murid di kelas ' + k.nama_kelas, 'Tambahkan atau impor murid terlebih dahulu.', { label: 'Kelola Murid', fn: () => location.hash = '#/kelas/' + k.id })));
    const kol = b.kelas.jumlah_kolom_harian, id = S.aktif; this.sel = {}; this.tanda = id + '|' + kol + '|' + b.murid.map(m => m.id).join(',');
    const pil = h('span.savepill'), setPil = () => { const st = Sync.status; pil.className = 'savepill' + (st === 'kotor' ? ' dirty' : st === 'galat' ? ' err' : ''); isi(pil, st === 'tersimpan' ? ['Tersimpan ', ic('check')] : st === 'menyimpan' ? 'Menyimpan…' : st === 'kotor' ? 'Belum disimpan' : 'Gagal menyimpan — mencoba lagi'); if (st === 'tersimpan') this.root.querySelectorAll('td.dirty').forEach(td => td.classList.remove('dirty')); };
    this.setPil = setPil; setPil();
    const drawer = this.drawer(b), btnSimpan = h('button.btn', { onclick: async () => { await Sync.segera(); if (Sync.status === 'tersimpan') toast('Nilai tersimpan.', 'ok'); } }, ic('save'), 'Simpan');
    const thead = h('thead', null,
      h('tr', null, h('th.c-no', { rowspan: 2 }, 'No'), h('th.c-nm', { rowspan: 2, style: 'text-align:left' }, 'Nama Murid'), h('th.grp', { colspan: kol }, 'Nilai Harian'), h('th', { rowspan: 2 }, 'ASTS'), h('th', { rowspan: 2 }, 'ASAS'), h('th.grp', { colspan: 3 }, 'Absen'), h('th', { rowspan: 2 }, 'Sikap'), h('th', { rowspan: 2 }, 'Keaktifan')),
      h('tr', null, Array.from({ length: kol }, (_, i) => h('th', null, 'N' + (i + 1))), h('th', null, 'S'), h('th', null, 'I'), h('th', null, 'A')));
    const tbody = h('tbody'), frag = document.createDocumentFragment();
    const inp = (m, f, i, v) => { const el = h('input', { type: 'text', inputmode: f === 'S' || f === 'I' || f === 'A' ? 'numeric' : 'decimal', autocomplete: 'off', 'data-m': m.id, 'data-f': f, 'data-i': i, 'aria-label': m.nama + ' ' + f + (f === 'N' ? (i + 1) : ''), value: v === '' || v === undefined || v === null ? '' : String(v).replace('.', ',') }); (this.sel[m.id] = this.sel[m.id] || {})[f + (f === 'N' ? i : '')] = el; return h('td', null, el); };
    const pilih = (m, f, opsi, v) => { const el = h('select', { 'data-m': m.id, 'data-f': f, 'aria-label': m.nama + ' ' + f }, h('option', { value: '' }, '–'), opsi.map(o => h('option', { value: o, selected: String(v) === String(o) }, o))); (this.sel[m.id] = this.sel[m.id] || {})[f] = el; return h('td', null, el); };
    b.murid.forEach(m => {
      const n = b.nilai[m.id] || { N: [] }, tr = h('tr', null, h('td.c-no', null, m.no), h('td.c-nm', { title: m.nama }, m.nama));
      for (let i = 0; i < kol; i++) tr.appendChild(inp(m, 'N', i, n.N[i]));
      tr.appendChild(inp(m, 'asts', 0, n.asts)); tr.appendChild(inp(m, 'asas', 0, n.asas)); tr.appendChild(inp(m, 'S', 0, n.S)); tr.appendChild(inp(m, 'I', 0, n.I)); tr.appendChild(inp(m, 'A', 0, n.A));
      tr.appendChild(pilih(m, 'sikap', ['A', 'B', 'C', 'D', 'E'], n.sikap)); tr.appendChild(pilih(m, 'keaktifan', [4, 3, 2, 1], n.keaktifan));
      frag.appendChild(tr);
    });
    tbody.appendChild(frag);
    tbody.addEventListener('input', e => this.saatInput(e)); tbody.addEventListener('change', e => { if (e.target.tagName === 'SELECT') this.saatInput(e); });
    tbody.addEventListener('keydown', e => this.saatKunci(e));
    isi(root, h('div.h-page', null, h('h2', null, 'Input Nilai'), pil, btnSimpan, h('button.btn.sec', { onclick: () => drawer.classList.toggle('open') }, ic('info'), 'Keterangan Sikap & Keaktifan')),
      h('div.gridwrap', null, h('table.g', null, thead, tbody)),
      h('div.gridfoot', null, h('span', null, ic('info'), ' Kosongkan sel yang tidak dipakai. Nilai 0 atau kosong diabaikan. Tersimpan otomatis.'), h('span', null, b.murid.length + ' murid · ' + b.kelas.nama_kelas + ' · ', h('a', { href: '#/hasil', style: 'color:var(--primary);font-weight:600' }, '→ Hasil & Peringkat'))), drawer);
  },
  saatMuncul() {
    // bundel baru dari server (SWR) → sinkronkan sel yang tidak sedang diedit; struktur berubah → bangun ulang
    if (!this.terlihat) return; const b = bundleAktif(); if (!b || !b.murid.length) return;
    const tanda = S.aktif + '|' + b.kelas.jumlah_kolom_harian + '|' + b.murid.map(m => m.id).join(',');
    if (tanda !== this.tanda) this.gambar(this.root); else this.sinkron();
    if (this.setPil) this.setPil();
  },
  sinkron() {
    const b = bundleAktif(), foc = document.activeElement; if (!b) return;
    b.murid.forEach(m => { const n = b.nilai[m.id] || { N: [] }, c = this.sel[m.id]; if (!c) return;
      Object.keys(c).forEach(k => { const el = c[k]; if (el === foc || (Sync.kotor[S.aktif] || {})[m.id]) return;
        const v = k.charAt(0) === 'N' && /^N\d+$/.test(k) ? n.N[Number(k.slice(1))] : n[k]; const t = v === '' || v === undefined || v === null ? '' : String(v).replace('.', ','); if (el.value !== t) el.value = t; }); });
  },
  saatInput(e) {
    const el = e.target, m = el.dataset.m, f = el.dataset.f, i = Number(el.dataset.i || 0), td = el.parentNode; if (!m) return;
    let nilai;
    if (f === 'sikap' || f === 'keaktifan') nilai = f === 'keaktifan' && el.value !== '' ? Number(el.value) : el.value;
    else { const c = cekNilai(f, el.value); td.classList.toggle('bad', !c.ok); el.title = c.ok ? '' : c.pesan; if (!c.ok) return; nilai = c.nilai; }
    td.classList.add('dirty'); Sync.set(S.aktif, m, f === 'N' ? 'N' : f, i, nilai);
  },
  saatKunci(e) {
    const el = e.target; if (el.tagName !== 'INPUT' && !(el.tagName === 'SELECT' && e.key === 'Enter')) return;
    const td = el.parentNode, tr = td.parentNode, idx = [...tr.children].indexOf(td); let tujuan = null;
    if (e.key === 'Enter' || e.key === 'ArrowDown') tujuan = tr.nextElementSibling; else if (e.key === 'ArrowUp') tujuan = tr.previousElementSibling; else return;
    if (tujuan) { e.preventDefault(); const t = tujuan.children[idx].querySelector('input,select'); if (t) { t.focus(); if (t.select) t.select(); } }
  },
  drawer(b) {
    const lama = this.root.querySelector('.drawer'); if (lama) lama.remove();
    const item = (k, d) => h('div.ref-item', null, h('div.k', null, k), h('div', null, h('b', null, d.label + ' · ' + d.nilai), h('span', null, d.deskripsi)));
    const el = h('aside.drawer', { 'aria-label': 'Keterangan sikap dan keaktifan' }, h('h3', null, 'Keterangan Sikap & Keaktifan', h('button.iconbtn', { 'aria-label': 'Tutup', onclick: () => el.classList.remove('open') }, ic('x'))),
      h('div.h-sec', null, 'Nilai sikap (A–E)'), Object.keys(b.set.sikap).map(k => item(k, b.set.sikap[k])), h('div.h-sec', null, 'Keaktifan belajar (1–4)'), Object.keys(b.set.keaktifan).sort((x, y) => y - x).map(k => item(k, b.set.keaktifan[k])));
    return el;
  }
});
Bus.on('sync', () => { if (Pages.nilai.setPil) Pages.nilai.setPil(); });
Bus.on('bundle', id => { if (id === S.aktif && Pages.nilai.terlihat) Pages.nilai.saatMuncul(); });
