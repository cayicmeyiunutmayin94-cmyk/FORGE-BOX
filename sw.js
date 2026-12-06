const V = 'aetherbox-v2';
const CORE = ['/', '/index.html', '/manifest.json', '/icon.svg'];
const CDN = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  // Sayfa açılışı: önce ağ, çevrimdışıysa önbellekteki index (?room= parametresi yok sayılır)
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r).then(res => {
        const copy = res.clone();
        caches.open(V).then(c => c.put('/index.html', copy));
        return res;
      }).catch(() => caches.match('/index.html', { ignoreSearch: true }))
    );
    return;
  }

  // Kendi dosyalarımız ve CDN kütüphaneleri: önbellekten ver, arkada güncelle
  if (u.origin === location.origin || CDN.includes(u.hostname)) {
    e.respondWith(
      caches.match(r).then(hit => {
        const net = fetch(r).then(res => {
          if (res.ok || res.type === 'opaque') {
            const copy = res.clone();
            caches.open(V).then(c => c.put(r, copy));
          }
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
