/* Service worker undangan 3D.
   - Mesin 3D, skrip, dan gambar tersimpan di perangkat tamu, jadi kunjungan berikutnya
     lebih cepat dan dunia 3D tetap bisa dibuka walau sinyal putus (room obrolan tetap butuh internet).
   - HTML, config.js, dan skrip game memakai "jaringan dulu": perubahan dari halaman admin
     langsung terlihat, dan salinan lama hanya dipakai saat offline.
   - Permintaan API dan WebSocket tidak pernah disentuh.
   Naikkan VERSI kalau ingin memaksa semua perangkat membuang cache lama. */
const VERSI = 'v2';
const CACHE = 'uw-' + VERSI + '-' + new URL(self.registration.scope).pathname;
const INTI = [
  './', 'config.js', 'logo.svg', 'vendor/three.min.js',
  'js/core.js', 'js/sprites.js', 'js/scenes.js', 'js/dialog.js', 'js/story.js', 'js/multi.js', 'js/voice.js', 'js/speaker.js', 'js/promo.js'
];
const FONT_HOST = /^(fonts\.googleapis\.com|fonts\.gstatic\.com)$/;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    /* satu berkas gagal tidak boleh membatalkan pemasangan */
    await Promise.all(INTI.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith('uw-') && n !== CACHE && n.endsWith(new URL(self.registration.scope).pathname)).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function simpan(req, res) {
  if (res && res.ok && (res.type === 'basic' || res.type === 'cors' || res.type === 'opaque')) {
    const c = await caches.open(CACHE);
    await c.put(req, res.clone());
  }
  return res;
}

/* jaringan dulu, cache hanya saat gagal */
async function jaringanDulu(req) {
  try { return await simpan(req, await fetch(req)); }
  catch (err) {
    const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    throw err;
  }
}
/* cache dulu, untuk mesin 3D yang tidak berubah */
async function cacheDulu(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  return simpan(req, await fetch(req));
}
/* tampilkan cache, perbarui di belakang layar */
async function segarkan(req) {
  const hit = await caches.match(req);
  const net = fetch(req).then(r => simpan(req, r)).catch(() => null);
  return hit || (await net) || Response.error();
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return;
  if (u.origin !== self.location.origin) {
    if (FONT_HOST.test(u.hostname)) e.respondWith(segarkan(req));
    return;
  }
  if (u.pathname.startsWith('/api/') || u.pathname === '/ws') return;
  if (!u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (req.headers.has('range')) return; /* audio/video streaming: biarkan browser */
  if (u.pathname.includes('/vendor/')) {
    e.respondWith(cacheDulu(req));
  } else if (/\.(png|jpe?g|webp|gif|svg|mp3|ogg|wav|woff2?|ttf)$/i.test(u.pathname)) {
    e.respondWith(segarkan(req));
  } else {
    e.respondWith(jaringanDulu(req));
  }
});
