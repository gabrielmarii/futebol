const CACHE = 'meu-manto-v1';
const ARQUIVOS = ['./','index.html','css/styles.css','js/util.js','js/db.js','js/charts.js','js/export.js','js/app.js',
  'js/vendor/xlsx.mini.min.js','js/vendor/jspdf.umd.min.js','js/vendor/jspdf.plugin.autotable.min.js','manifest.webmanifest','icons/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
