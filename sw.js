// Quiet Room — service worker: kerangka aplikasi + data Al-Qur'an/hadits tersimpan agar bisa dibuka tanpa internet.
const CACHE = 'quiet-room-v15';
const DATA = 'quiet-room-data-v2';
const SHELL = ['./', './index.html', './isi.js', './font.css', './data-ayat.js', './font-amiri-arabic-400.woff2', './font-amiri-arabic-700.woff2', './font-amiri-latin-400.woff2', './font-amiri-latin-700.woff2', './font-amiri-latin-ext-400.woff2', './font-amiri-latin-ext-700.woff2', './font-caveat-latin-600.woff2', './font-caveat-latin-700.woff2', './font-caveat-latin-ext-600.woff2', './font-caveat-latin-ext-700.woff2', './font-patrick-hand-latin-400.woff2', './font-patrick-hand-latin-ext-400.woff2', './content.js', './dzikir.js', './kajian-data.js', './quran.js', './kajian.js', './pikiran.js', './home.js', './tahap2.js', './sudoku.js', './azan.js', './mood.js', './peta.js', './belanja.js', './book.js', './bab.js', './doa.js', './sugesti.js',
  './cover.jpg', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
// Data isi (jarang berubah): diambil dari simpanan dulu. Yang inti disimpan saat pemasangan; tafsir dan kitab hadits tersimpan saat pertama dibuka.
const INTI = ['./data-quran.bin', './data-arbain.json', './data-doa.json', './data-kota.json'];

self.addEventListener('install', e => {
  // cache:'reload' agar tidak mengambil salinan lama dari cache browser
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => caches.open(DATA)).then(c => c.addAll(INTI.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== DATA).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Halaman aplikasi (termasuk ?title=&text=&url= dari menu Bagikan): jaringan dulu, kalau offline pakai cache.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // Permintaan ke luar aplikasi tidak disentuh dan tidak disimpan.
  if (url.origin !== location.origin) return;
  if (/\/data-[a-z-]+\.(bin|json)$/.test(url.pathname)) {
    e.respondWith(caches.open(DATA).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  // File aplikasi: jaringan dulu (supaya pembaruan langsung terpakai), kalau offline atau lambat pakai simpanan.
  e.respondWith(new Promise(resolve => {
      let done = false;
      const fallback = () => caches.match(req).then(hit => { if (!done && hit) { done = true; resolve(hit); } });
      const t = setTimeout(fallback, 4000);
      fetch(req, {cache: 'no-cache'}).then(r => {
        clearTimeout(t);
        if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
        if (!done) { done = true; resolve(r); }
      }).catch(() => { clearTimeout(t); caches.match(req).then(hit => { if (!done) { done = true; resolve(hit || Response.error()); } }); });
    }));
});
