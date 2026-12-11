/* impor.js — Unggah dokumen (Excel/CSV/tempel) → baris JSON → pindai (dry-run) → impor idempoten.
 * Berkas dibaca di BROWSER (SheetJS dimuat saat dibutuhkan); server hanya menerima baris yang sudah bersih.
 * Mengenali: (1) daftar nama saja, (2) template aplikasi / cadangan kelas, (3) format Excel lama
 * "OLAH NILAI RAPOR LENGKAP" (header dua tingkat, kolom nilai asli dipilih, bukan nilai konversi). */
'use strict';
const Impor = {
  muatXlsx() {
    if (window.XLSX) return Promise.resolve();
    return new Promise((ok, gagal) => {
      const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = ok; s.onerror = () => gagal(new Error('Pustaka Excel gagal dimuat. Periksa koneksi internet.')); document.head.appendChild(s);
    });
  },
  async bacaBerkas(file) {
    await this.muatXlsx();
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const nama = wb.SheetNames.find(n => /olah\s*nilai|data\s*nilai/i.test(n)) || wb.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[nama], { header: 1, defval: '', blankrows: false });
    const r = this.urai(rows); r.info.sheet = nama; return r;
  },
  bacaTempel(teks) { return this.urai(String(teks || '').split(/\r?\n/).filter(l => l.trim()).map(l => l.split('\t'))); },
  num(v) { if (v === '' || v === null || v === undefined) return ''; const n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : v; },
  urai(rows) {
    rows = rows.map(r => r.map(c => typeof c === 'string' ? c.trim() : c));
    let hr = -1, nc = -1;
    for (let i = 0; i < Math.min(rows.length, 25) && hr < 0; i++) for (let j = 0; j < rows[i].length; j++) if (/^nama(\s+(murid|siswa|peserta\s*didik))?$/i.test(String(rows[i][j]))) { hr = i; nc = j; break; }
    if (hr < 0) {   // tanpa header: kolom teks pertama = nama
      const baris = []; rows.forEach(r => { const t = r.find(c => typeof c === 'string' && c && isNaN(Number(c))); if (t) baris.push({ nama: t }); });
      return { baris, info: { format: 'Daftar nama', kolom: 0 } };
    }
    const H = (r, c) => { const v = (rows[r] || [])[c]; return v === undefined || v === null ? '' : String(v).trim(); };
    const maxC = Math.max.apply(null, rows.slice(hr, hr + 3).map(r => r.length).concat([nc + 1]));
    const p = { N: [], asts: -1, asas: -1, S: -1, I: -1, A: -1, sikap: -1, keaktifan: -1 };
    let akhirHeader = hr, ketemu = 0;
    for (let c = 0; c < maxC; c++) for (const r of [hr, hr + 1]) {
      const t = H(r, c); if (!t || c === nc) continue; let m;
      if ((m = t.match(/^nilai\s*(\d+)$/i))) { const k = Number(m[1]) - 1; if (k >= 0 && k < 25 && p.N[k] === undefined) { p.N[k] = c; akhirHeader = Math.max(akhirHeader, r); ketemu++; } }
      else if (/^asts$/i.test(t) && p.asts < 0) { p.asts = c; akhirHeader = Math.max(akhirHeader, r); ketemu++; }
      else if (/^asas$/i.test(t) && p.asas < 0) { p.asas = c; akhirHeader = Math.max(akhirHeader, r); ketemu++; }
      else if (/^(s|sakit)$/i.test(t) && p.S < 0) { p.S = c; akhirHeader = Math.max(akhirHeader, r); ketemu++; }
      else if (/^(i|izin)$/i.test(t) && p.I < 0) { p.I = c; akhirHeader = Math.max(akhirHeader, r); ketemu++; }
      else if (/^(a|alpa|alpha)$/i.test(t) && p.A < 0) { p.A = c; akhirHeader = Math.max(akhirHeader, r); ketemu++; }
      else if (/^sikap$/i.test(t) && p.sikap < 0) { p.sikap = c; akhirHeader = Math.max(akhirHeader, r); ketemu++; }
      else if (/^keaktifan$/i.test(t) && p.keaktifan < 0) { p.keaktifan = c; akhirHeader = Math.max(akhirHeader, r); ketemu++; }
    }
    const baris = []; let kolN = 0;
    for (let i = akhirHeader + 1; i < rows.length; i++) {
      const nama = String(rows[i][nc] === undefined ? '' : rows[i][nc]).trim();
      if (!nama || !isNaN(Number(nama)) || /^(jumlah|rata|total|nama|nilai)/i.test(nama)) continue;
      const o = { nama }; if (ketemu) {
        const N = []; p.N.forEach((c, k) => { if (c !== undefined) { N[k] = this.num(rows[i][c]); kolN = Math.max(kolN, k + 1); } }); for (let k = 0; k < N.length; k++) if (N[k] === undefined) N[k] = '';
        o.N = N; ['asts', 'asas', 'S', 'I', 'A', 'keaktifan'].forEach(f => { if (p[f] >= 0) o[f] = this.num(rows[i][p[f]]); });
        if (p.sikap >= 0) o.sikap = String(rows[i][p.sikap] || '').trim().toUpperCase();
      }
      baris.push(o);
    }
    return { baris, info: { format: ketemu ? (kolN > 0 || p.asts >= 0 ? 'Daftar nilai' : 'Daftar nama') : 'Daftar nama', kolom: kolN } };
  },
  async template(kol) {
    await this.muatXlsx();
    const head = ['No', 'Nama Murid']; for (let i = 1; i <= kol; i++) head.push('Nilai ' + i); head.push('ASTS', 'ASAS', 'S', 'I', 'A', 'Sikap', 'Keaktifan');
    const contoh = (n, base) => { const r = [n, 'Contoh Murid ' + n]; for (let i = 0; i < kol; i++) r.push(i < 3 ? base + i : ''); return r.concat([base, base + 2, '', '', '', 'B', 3]); };
    const ws = XLSX.utils.aoa_to_sheet([head, contoh(1, 70), contoh(2, 78), contoh(3, 85)]), wb = XLSX.utils.book_new();
    ws['!cols'] = [{ wch: 5 }, { wch: 28 }]; XLSX.utils.book_append_sheet(wb, ws, 'Data Nilai'); XLSX.writeFile(wb, 'Template-Impor-Nilai.xlsx');
  }
};

function bukaImpor(idKelas) {
  const kelas = S.kelas.find(k => k.id === idKelas); if (!kelas) return;
  let baris = [], terpindai = false, tab = 'berkas';
  const hasil = h('div'), pratinjau = h('div'), tempel = h('textarea.in', { rows: 6, placeholder: 'Tempel kolom dari Excel/Google Sheets di sini (Nama, Nilai 1…, ASTS, ASAS, …) — baris pertama boleh berisi judul kolom.' });
  const input = h('input', { type: 'file', accept: '.xlsx,.xls,.csv,.tsv,.txt', class: 'hidden' });
  const drop = h('div.drop', { tabindex: 0 }, ic('upload'), h('p', null, 'Seret berkas ke sini atau klik untuk memilih'), h('p', { style: 'font-size:12px' }, '.xlsx · .xls · .csv — maks. 500 murid per impor'));
  const btnPindai = h('button.btn.sec', { disabled: true }), btnJalan = h('button.btn', { disabled: true });
  btnPindai.append('Pindai (tanpa mengubah data)'); btnJalan.append('Jalankan Impor');
  const panelBerkas = h('div', null, drop, input, h('p', { style: 'margin-top:8px' }, h('button.btn.ghost.sm', { onclick: async () => { try { await Impor.template(kelas.jumlah_kolom_harian); } catch (e) { toast(e.message, 'err'); } } }, ic('download'), 'Unduh template')));
  const panelTempel = h('div.hidden', null, tempel);
  const seg = h('div.tabs', null, h('button.on', { onclick: e => ganti('berkas', e.target) }, 'Unggah Excel/CSV'), h('button', { onclick: e => ganti('tempel', e.target) }, 'Tempel dari spreadsheet'));
  function ganti(t, btn) { tab = t; [...seg.children].forEach(b => b.classList.toggle('on', b === btn)); panelBerkas.classList.toggle('hidden', t !== 'berkas'); panelTempel.classList.toggle('hidden', t !== 'tempel'); }
  function setBaris(r, sumber) {
    baris = r.baris; terpindai = false; isi(hasil);
    btnPindai.disabled = btnJalan.disabled = !baris.length;
    if (!baris.length) { isi(pratinjau, h('div.warnbox', null, 'Tidak ada nama murid yang terbaca. Pastikan ada kolom "Nama Murid".')); return; }
    const terisi = baris.filter(b => (b.N || []).some(x => x !== '') || b.asts || b.asas).length;
    isi(pratinjau, h('div.banner.teal', null, ic('check'), h('span.grow', null, baris.length + ' murid terbaca dari ' + sumber + ' · format: ' + r.info.format + (r.info.kolom ? ' · ' + r.info.kolom + ' kolom nilai harian' : '') + (terisi ? ' · ' + terisi + ' baris berisi nilai' : ''))),
      h('div.tw', { style: 'max-height:180px;overflow:auto;border:1px solid var(--border);border-radius:8px' }, h('table.t', null, h('thead', null, h('tr', null, h('th', null, 'No'), h('th', null, 'Nama'), h('th.r', null, 'Nilai terisi'))),
        h('tbody', null, baris.slice(0, 8).map((b, i) => h('tr', null, h('td', null, i + 1), h('td', null, b.nama), h('td.r', null, (b.N || []).filter(x => x !== '').length + (b.asts !== undefined && b.asts !== '' ? 1 : 0) + (b.asas !== undefined && b.asas !== '' ? 1 : 0))))))),
      baris.length > 8 ? h('p', { style: 'color:var(--muted);font-size:12px;margin-top:6px' }, '…dan ' + (baris.length - 8) + ' lainnya') : null);
  }
  async function proses(file) {
    try { setBaris(await Impor.bacaBerkas(file), file.name); } catch (e) { toast(e.message || 'Berkas tidak dapat dibaca.', 'err'); }
  }
  drop.addEventListener('click', () => input.click()); drop.addEventListener('keydown', e => { if (e.key === 'Enter') input.click(); });
  input.addEventListener('change', () => input.files[0] && proses(input.files[0]));
  ['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { if (e.dataTransfer.files[0]) proses(e.dataTransfer.files[0]); });
  tempel.addEventListener('input', debounce(() => setBaris(Impor.bacaTempel(tempel.value), 'teks tempelan'), 300));

  function tampilLaporan(r) {
    const l = r.data.laporan;
    isi(hasil, h('div.grid.g4', { style: 'margin:12px 0' }, [['Di berkas', l.sumber], ['Ditambah', l.ditambah], ['Diperbarui', l.diperbarui], ['Dilewati/sama', l.dilewati + l.sama]].map(([a, b]) => h('div.card.stat', null, h('div.top', null, a), h('div.val', null, b)))),
      r.data.peringatan.length ? h('div.warnbox', null, h('b', null, r.data.peringatan.length + ' peringatan'), h('ul', null, r.data.peringatan.slice(0, 8).map(p => h('li', null, p)), r.data.peringatan.length > 8 ? h('li', null, '…') : null)) : null);
  }
  btnPindai.addEventListener('click', async () => {
    btnPindai.disabled = true; const r = await api('impor.pindai', { id_kelas: idKelas, baris }); btnPindai.disabled = false;
    if (!r.success) return toast(r.message, 'err'); terpindai = true; tampilLaporan(r);
  });
  btnJalan.addEventListener('click', async () => {
    if (!terpindai) { const k = await konfirmasi('Jalankan impor?', 'Anda belum memindai. Data akan langsung ditambahkan ke kelas ' + kelas.nama_kelas + '.', 'Impor sekarang'); if (!k) return; }
    btnJalan.disabled = true; const r = await api('impor.jalankan', { id_kelas: idKelas, baris }); btnJalan.disabled = false;
    if (!r.success) return toast(r.message, 'err');
    S.kelas = r.data.kelas; Store.set('kelas', S.kelas); setBundle(idKelas, r.data.bundle); Bus.emit('kelas:daftar');
    tampilLaporan(r); toast('Impor selesai: ' + r.data.laporan.ditambah + ' baru, ' + r.data.laporan.diperbarui + ' diperbarui.', 'ok'); terpindai = true;
  });
  const m = modal({ judul: 'Impor Murid & Nilai — ' + kelas.nama_kelas, lebar: true,
    isi: h('div', null, h('p', { style: 'color:var(--muted);margin-bottom:10px' }, 'Aman diulang: murid dikenali dari nama. Sel kosong di berkas tidak menimpa nilai yang sudah ada.'), seg, panelBerkas, panelTempel, pratinjau, hasil,
      h('div', { style: 'display:flex;gap:10px;justify-content:flex-end;margin-top:14px' }, btnPindai, btnJalan)) });
}
