/* Service worker — cangkang aplikasi siap offline; data TIDAK pernah dicache di sini
 * (data nilai ada di localStorage per-perangkat dan dihapus saat keluar). Naikkan VERSI tiap rilis. */
const VERSI = 'knr-v1.0.0', CANGKANG = ['./', './index.html', './css/style.css?v=1.0.0', './js/config.js?v=1.0.0', './js/hitung.js?v=1.0.0', './js/core.js?v=1.0.0', './js/ui.js?v=1.0.0', './js/impor.js?v=1.0.0', './js/p_guru.js?v=1.0.0', './js/p_nilai.js?v=1.0.0', './js/p_hasil.js?v=1.0.0', './js/p_admin.js?v=1.0.0', './js/app.js?v=1.0.0', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSI).then(c => c.addAll(CANGKANG)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSI).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname.endsWith('script.google.com') || u.hostname.endsWith('googleusercontent.com') || u.hostname.endsWith('accounts.google.com') || u.hostname.endsWith('oauth2.googleapis.com')) return;   // API & login: selalu jaringan
  if (u.origin === location.origin) {                                                       // berkas sendiri: cache dulu, perbarui di belakang
    e.respondWith(caches.match(e.request).then(c => { const net = fetch(e.request).then(r => { if (r.ok) caches.open(VERSI).then(x => x.put(e.request, r.clone())); return r; }).catch(() => c); return c || net; }));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(u.hostname)) {          // font & pustaka CDN: cache setelah dipakai
    e.respondWith(caches.open(VERSI).then(c => c.match(e.request).then(h => h || fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; }))));
  }
});
