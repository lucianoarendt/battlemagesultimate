const BUSY = 3000, FAILED = 30_000, SILENT = 60_000;
const rest = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
/** Pede ao `sw.js` para guardar mais um arquivo. Devolve quantos faltam, ou -1 se não deu. */
const saveOne = (sw: ServiceWorker): Promise<number> => new Promise((done) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = (e: MessageEvent<number>) => { done(e.data); port1.close(); }; setTimeout(() => done(-1), SILENT); sw.postMessage('guardar', [port2]); });

/** Guarda o jogo para abrir sem internet, aos poucos e nunca no meio de uma luta ou de uma cena. */
export async function keepOffline(busy: () => boolean): Promise<void> {
  await navigator.serviceWorker.register('/sw.js');
  for (;;) {
    const { active } = await navigator.serviceWorker.ready;
    if (!active || busy() || document.visibilityState !== 'visible') { await rest(BUSY); continue; }
    const left = await saveOne(active); if (left === 0) return;
    if (left < 0) await rest(FAILED);
  }
}
