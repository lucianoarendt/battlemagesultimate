// Guarda o jogo no celular, para abrir sem internet. Com internet, a rede sempre vem primeiro: ninguém fica preso numa versão velha.
// O vite.config.ts preenche as duas constantes na hora de montar o jogo.
const CACHE = `bm-${'__VERSAO__'}`, FILES = ['__ARQUIVOS__'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  const saved = () => caches.match(request.mode === 'navigate' ? '/' : request, { ignoreSearch: true, ignoreVary: true });
  // O nome dos arquivos em /assets/ muda junto com o conteúdo: o guardado é sempre o certo.
  if (url.pathname.startsWith('/assets/')) { e.respondWith(saved().then((r) => r ?? fetch(request))); return; }
  e.respondWith(fetch(request).catch(async (err) => { const r = await saved(); if (r) return r; throw err; }));
});
