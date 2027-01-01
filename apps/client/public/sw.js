// Guarda o jogo no celular, para abrir sem internet. Com internet, a rede sempre vem primeiro: ninguém fica preso numa versão velha.
// O vite.config.ts preenche as duas constantes na hora de montar o jogo.
const CACHE = `bm-${'__VERSAO__'}`, FILES = ['__ARQUIVOS__'];

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
// São uns 13 MB: a página pede um arquivo por vez, só quando ninguém está lutando (offline.ts), e recebe quantos faltam.
self.addEventListener('message', (e) => {
  if (e.data === 'guardar') e.waitUntil(saveNext().then((left) => e.ports[0].postMessage(left), () => e.ports[0].postMessage(-1)));
});
async function saveNext() {
  const cache = await caches.open(CACHE), have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  // A página fica por último: sem internet, o jogo só abre quando está inteiro. Até lá vale a versão guardada antes.
  const missing = FILES.filter((f) => !have.has(f)).sort((a, b) => (a === '/') - (b === '/'));
  if (missing.length) {
    const r = await fetch(missing[0]);
    // Numa publicação no meio do caminho, o servidor responde a página inicial no lugar do arquivo que sumiu.
    if (!r.ok || (missing[0] !== '/' && (r.headers.get('content-type') ?? '').includes('text/html'))) throw new Error(missing[0]);
    await cache.put(missing[0], r);
  }
  if (missing.length > 1) return missing.length - 1;
  await Promise.all((await caches.keys()).filter((k) => k !== CACHE).map((k) => caches.delete(k)));
  return 0;
}
self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  const saved = () => caches.match(request.mode === 'navigate' ? '/' : request, { ignoreSearch: true, ignoreVary: true });
  // O nome dos arquivos em /assets/ muda junto com o conteúdo: o guardado é sempre o certo.
  if (url.pathname.startsWith('/assets/')) { e.respondWith(saved().then((r) => r ?? fetch(request))); return; }
  e.respondWith(fetch(request).catch(async (err) => { const r = await saved(); if (r) return r; throw err; }));
});
