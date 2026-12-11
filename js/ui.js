/* ui.js — Pembuat elemen aman (tanpa innerHTML untuk data pengguna), ikon, modal, toast, unduh. */
'use strict';
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  grid: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17.5 14c2.5 0 4 1.7 4 4.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Z"/><path d="M4 5.5V21.5"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 4v7h-7"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6Z"/><path d="m9 12 2 2 4-4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  down: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5M12 7v5l3 2"/>',
  up: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>', dn: '<path d="m3 7 6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
  school: '<path d="m2 9 10-5 10 5-10 5Z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/>',
  save: '<path d="M5 3h11l3 3v15H5Z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
  cog: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6 1 0 2 .2 2.8.5"/><circle cx="18" cy="17" r="2.5"/><path d="M18 12.5v1M18 20.5v1M13.5 17h1M21.5 17h1"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'
};
function ic(n, extra) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic' + (extra ? ' ' + extra : '')); s.setAttribute('aria-hidden', 'true'); s.innerHTML = IC[n] || ''; return s; }

/** h('div.kelas#id', {onclick, dataset…}, anak…) — teks selalu lewat createTextNode (aman dari XSS) */
function h(tag, props, ...anak) {
  const m = tag.match(/^([a-z0-9]+)((?:[.#][\w-]+)*)$/i), el = document.createElement(m[1]);
  (m[2].match(/[.#][\w-]+/g) || []).forEach(x => { if (x[0] === '.') el.classList.add(x.slice(1)); else el.id = x.slice(1); });
  Object.keys(props || {}).forEach(k => {
    const v = props[k]; if (v === null || v === undefined || v === false) return;
    if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
    else if (k === 'class') v.split(' ').forEach(c => c && el.classList.add(c));
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'selected' || k === 'disabled' || k === 'readOnly') el[k] = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  });
  tambahAnak(el, anak); return el;
}
function tambahAnak(el, anak) { anak.flat(Infinity).forEach(a => { if (a === null || a === undefined || a === false) return; el.appendChild(a instanceof Node ? a : document.createTextNode(String(a))); }); }
function kosongkan(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
function isi(el, ...anak) { kosongkan(el); tambahAnak(el, anak); return el; }
const $ = (s, r) => (r || document).querySelector(s);
const fmt = bulatTampil;
function esc(s) { return String(s === null || s === undefined ? '' : s); }
function inisial(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase(); }
function tglWaktu(iso) { const d = new Date(iso); if (isNaN(d)) return ''; return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }
function debounce(f, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; }

function toast(pesan, tipe) {
  const t = h('div.toast' + (tipe ? '.' + tipe : ''), { role: 'status' }, ic(tipe === 'err' ? 'alert' : tipe === 'ok' ? 'check' : 'info'), h('span', null, pesan));
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), tipe === 'err' ? 6000 : 3200);
}
let _modalTutup = null;
function modal(o) {
  const ov = $('#overlay'), tutup = () => { ov.classList.remove('open'); kosongkan(ov); _modalTutup = null; };
  const aksi = (o.aksi || []).map(a => { const b = h('button.btn' + (a.kelas ? '.' + a.kelas.split(' ').join('.') : ''), { type: 'button' }, a.label); b.addEventListener('click', async () => { if (a.fn) { b.disabled = true; const hasil = await a.fn(tutup); b.disabled = false; if (hasil !== false && !a.tetap) tutup(); } else tutup(); }); return b; });
  const box = h('div.modal' + (o.lebar ? '.lg' : ''), { role: 'dialog', 'aria-modal': 'true' },
    h('div.modal-h', null, h('h3', null, o.judul), h('button.iconbtn', { 'aria-label': 'Tutup', onclick: tutup }, ic('x'))),
    h('div.modal-b', null, o.isi), aksi.length ? h('div.modal-f', null, aksi) : null);
  isi(ov, box); ov.classList.add('open'); _modalTutup = tutup;
  ov.onclick = e => { if (e.target === ov) tutup(); };
  const f = box.querySelector('input,select,textarea'); if (f) setTimeout(() => f.focus(), 30);
  return { tutup, box };
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && _modalTutup) _modalTutup(); });
function konfirmasi(judul, pesan, label, bahaya) {
  return new Promise(res => { let selesai = false; const m = modal({ judul, isi: h('p', null, pesan), aksi: [
    { label: 'Batal', kelas: 'sec', fn: () => { selesai = true; res(false); } },
    { label: label || 'Ya, lanjutkan', kelas: bahaya ? 'danger' : '', fn: () => { selesai = true; res(true); } }] });
    const ov = $('#overlay'); const prev = ov.onclick; ov.onclick = e => { if (e.target === ov) { m.tutup(); if (!selesai) res(false); } }; });
}
function unduhBase64(nama, mime, b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([u], { type: mime })), a = document.createElement('a');
  a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function skeleton(n) { const w = h('div'); for (let i = 0; i < (n || 3); i++) w.appendChild(h('div.sk', { style: 'height:' + (i ? 64 : 110) + 'px;margin-bottom:12px' })); return w; }
function kosongState(ikon, judul, teks, cta) {
  return h('div.empty', null, h('div.ill', null, ic(ikon || 'info')), h('h3', null, judul), h('p', null, teks), cta ? h('button.btn', { onclick: cta.fn }, ic('plus'), cta.label) : null);
}
function field(label, input, err) { return h('div.field', null, h('label.f', null, label), input, err ? h('div.err-t', null, err) : null); }
function peran(r) { return r === 'superadmin' ? h('span.badge.amber', null, 'Super Admin') : h('span.badge.teal', null, 'Admin'); }

/** Halaman bertingkat tanpa pembangunan ulang: render sekali, tampil/sembunyi */
function paginasi(total, hal, per, onGo) {
  const maks = Math.max(1, Math.ceil(total / per)), dari = total ? (hal - 1) * per + 1 : 0, ke = Math.min(total, hal * per);
  const tombol = [];
  tombol.push(h('button', { disabled: hal <= 1, onclick: () => onGo(hal - 1) }, ic('left')));
  const mulai = Math.max(1, Math.min(hal - 2, maks - 4)), akhir = Math.min(maks, mulai + 4);
  for (let i = mulai; i <= akhir; i++) tombol.push(h('button' + (i === hal ? '.on' : ''), { onclick: () => onGo(i) }, i));
  tombol.push(h('button', { disabled: hal >= maks, onclick: () => onGo(hal + 1) }, ic('right')));
  return h('div.pg', null, h('span', null, 'Menampilkan ' + dari + '–' + ke + ' dari ' + total + ' murid'), h('div.pages', null, tombol));
}
