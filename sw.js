// Krop+ servis çalışanı: uygulama dosyalarını önbelleğe alır; internetten gelen hava/fiyat verilerine karışmaz.
const SURUM = 'krop-0.1.21-mx51euj0';
const DOSYALAR = ["./","css/app.css","css/mobil.css","data/niche-data.js","data/verim-modeli.js","fonts/fonts.css","fonts/lexend-latin-ext-wght-normal.woff2","fonts/lexend-latin-wght-normal.woff2","img/icon-180.png","img/icon-192.png","img/icon-512.png","img/icon-maskable.png","img/logo.svg","index.html","js/app.js","js/hayvan-ikonlar.js","js/icons.js","js/iller.js","js/krop-web.js","js/mobil.js","js/ornek.js","js/pages/gecmis.js","js/pages/hatirlatici.js","js/pages/hava.js","js/pages/hayvanlar.js","js/pages/maliyet.js","js/pages/nis.js","js/pages/oneri.js","js/pages/tarlalar.js","js/pages/toprak.js","js/surum.js","js/ui.js","js/urunler.js","js/veri.js","js/verim.js","js/weather.js","manifest.webmanifest","vendor/leaflet/images/layers-2x.png","vendor/leaflet/images/layers.png","vendor/leaflet/images/marker-icon-2x.png","vendor/leaflet/images/marker-icon.png","vendor/leaflet/images/marker-shadow.png","vendor/leaflet/leaflet.css","vendor/leaflet/leaflet.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/veri/')) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : self.clients.openWindow('./')));
});
