// Guarda o Ecos no aparelho para abrir rápido e sem internet.
const VERSAO = 'ecos-v4-5';
const ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png', 'icones/apple-touch-icon.png',
  'refs/e02-1.jpg', 'refs/e02-4.jpg', 'refs/e3-4.jpg', 'refs/e4-2.jpg', 'refs/e5-2.jpg', 'refs/e6-4.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // página: tenta a versão nova primeiro; sem internet, usa a guardada
  if (e.request.mode === 'navigate') { const raiz = new URL(e.request.url).pathname.replace(/index\.html$/, '') === new URL(self.registration.scope).pathname; if (!raiz) return; e.respondWith(fetch(e.request, { cache: 'no-store' }).then(r => { const c = r.clone(); caches.open(VERSAO).then(x => x.put('index.html', c)); return r; }).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok && (e.request.url.startsWith(self.location.origin) || /fonts\.(googleapis|gstatic)\.com/.test(e.request.url))) { const c = res.clone(); caches.open(VERSAO).then(x => x.put(e.request, c)); } return res; })));
});
