// Quiet Room — service worker: kerangka aplikasi + data Al-Qur'an/hadits tersimpan agar bisa dibuka tanpa internet.
const CACHE = 'quiet-room-v15';
const DATA = 'quiet-room-data-v1';
const SHELL = ['./', './index.html', './content.js', './dzikir.js', './kajian-data.js', './quran.js', './kajian.js', './pikiran.js', './home.js', './tahap2.js', './sudoku.js', './azan.js', './mood.js', './peta.js', './belanja.js', './book.js', './bab.js', './doa.js', './sugesti.js', './syukur.js', './kamar.js', './enlevel-data.js', './enlevel.js', './korea-data.js', './korea-sim.js', './korea.js',
  './kamar/kamar1.webp', './kamar/buku.webp', './kamar/bantal.webp', './kamar/gelas.webp', './kamar/baju.webp', './kamar/sajadah.webp', './kamar/jam.webp', './kamar/tanaman.webp', './kamar/mukena.webp',
  './cover.jpg', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  // cache:'reload' agar tidak mengambil salinan lama dari cache browser
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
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
  // Teks Al-Qur'an, tafsir, doa (equran.id) dan hadits (jsDelivr): simpan setelah dibuka sekali. Audio tidak disimpan.
  const isData = (url.hostname === 'equran.id' && url.pathname.indexOf('/api/') === 0) || url.hostname === 'cdn.jsdelivr.net';
  if (isData) {
    e.respondWith(caches.open(DATA).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
      return hit ? (net.catch(() => hit), hit) : net;
    })));
    return;
  }
  // File aplikasi: jaringan dulu (supaya pembaruan langsung terpakai), kalau offline atau lambat pakai simpanan.
  if (url.origin === location.origin) {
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
    return;
  }
  // Font: cache dulu, lalu jaringan.
  if (url.hostname.endsWith('gstatic.com') || url.hostname.endsWith('googleapis.com')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
      return r;
    })));
  }
});
