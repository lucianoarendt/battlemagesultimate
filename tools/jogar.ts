/** Joga o capítulo inteiro no jogo de verdade, com o piloto dos testes, e fotografa cada acontecimento.
 *  Uso: npx tsx tools/jogar.ts <pasta> [vezes mais rápido] [cripta|floresta|vulcao|ruinas|torre|relogio|parque|gramado]. Precisa de `npm run dev` ou de um vite na porta 5179.
 *  `VOLTA` começa de uma fogueira guardada, em JSON; `TELA=844x390` muda o tamanho da janela.
 *  `CADA=5` tira também uma foto a cada 5 segundos de luta. */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const dir = process.argv[2] ?? 'jogada', speed = Number(process.argv[3] ?? 4), dungeon = process.argv[4] ?? 'cripta', url = process.env['BM_URL'] ?? 'http://localhost:5179';
const [W, H] = (process.env['TELA'] ?? '1280x720').split('x').map(Number);
mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' }), p = await b.newPage({ viewport: { width: W!, height: H! }, hasTouch: H! < 500 });
await p.addInitScript('globalThis.__name = (f) => f');
const done = { cripta: [], floresta: [1], vulcao: [1, 2], ruinas: [1, 2, 3], torre: [1, 2, 3, 4], relogio: [1, 2, 3, 4, 5], parque: [1, 2, 3, 4, 5, 6], gramado: [1, 2, 3, 4, 5, 6, 7] }[dungeon] ?? [];
if (done.length) await p.addInitScript((d) => { if (!localStorage.getItem('bm:historia')) localStorage.setItem('bm:historia', JSON.stringify({ done: d.done, frag: 40, boons: { vida: 3, poder: 3, mana: 3, sombra: 3 }, ...(d.run ? { run: JSON.parse(d.run) } : {}) })); }, { done, run: process.env['VOLTA'] ?? '' });
p.on('pageerror', (e) => { console.log('ERRO', e.message); }); p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
await p.goto(`${url}/?debug`); await p.getByTestId('story').click(); await p.getByTestId('story-go').click();
let n = 0; const t0 = Date.now();
const shot = async (name: string): Promise<void> => { await p.screenshot({ path: `${dir}/${String(n++).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 }); console.log(((Date.now() - t0) / 1000).toFixed(0), name); };
await p.evaluate(async ({ speed, lib }) => {
  const { Autopilot } = await import(/* @vite-ignore */ lib) as typeof import('../packages/sim/test/autopilot.ts');
  type S = { state: import('@bm/sim').MatchState; hero: unknown; paused: boolean; frame(now: number): unknown };
  const w = window as unknown as { bm: { story: { session: S | null } }; beats: string[] }, known = new WeakSet<object>(); w.beats = [];
  setInterval(() => {
    const s = w.bm.story.session; if (!s || known.has(s)) return; known.add(s);
    const pilot = new Autopilot(4, 0.05, 1 + Math.floor(Math.random() * 1e4)), orig = s.frame.bind(s); let fake = performance.now(), hold = false;
    s.hero = () => (s.state.story!.over ? { b: 0, a: 0, d: 0 } : pilot.input(s.state));
    s.frame = () => { let r: unknown; const from = s.state.story!.at; for (let i = 0; i < speed; i++) { fake += 16; r = orig(fake); hold = s.paused || s.state.story!.at !== from; if (hold) break; } return r; };
  }, 5);
}, { speed, lib: '/@fs' + new URL('../packages/sim/test/autopilot.ts', import.meta.url).pathname });
const seen = new Set<string>(), every = Number(process.env['CADA'] ?? 0) * 1000; let over = false, last = 0;
while (!over && Date.now() - t0 < Number(process.env['ATE'] ?? 230) * 1000) {
  const st = await p.evaluate(() => { const w = window as unknown as { bm: { story: { session: { state: import('@bm/sim').MatchState } | null } } }, s = w.bm.story.session?.state;
    return { at: s?.story?.at ?? -1, half: !!s?.sums.some((f) => f.e && f.e.phase > 1), cine: !!document.querySelector('.cine'), relic: !!s?.story?.offer?.some((o) => o.v > 0), letter: !!document.querySelector('.carta'), fell: !!document.querySelector('.queda'), last: !!document.querySelector('.ultimo'), talk: document.querySelector('.conversa.on')?.textContent ?? '', stage: s?.story?.lawn?.stage ?? '', end: !document.querySelector('.cine') && !s && !document.querySelector('.mapa'), hint: document.querySelector('.dica.on')?.textContent ?? '' }; });
  const once = async (k: string, wait = 0): Promise<void> => { if (!seen.has(k)) { seen.add(k); if (wait) await p.waitForTimeout(wait); await shot(k); } };
  if (st.cine) { await p.waitForTimeout(300); await p.getByTestId('skip').click({ timeout: 2000 }).catch(() => undefined); }
  else if (st.relic) await once(`almas-${st.at}`);
  else if (st.letter) { await once('carta', 500); await p.locator('.carta button, .carta ~ button, [data-testid^=letter]').first().click({ timeout: 2000 }).catch(() => undefined); }
  else if (st.fell) { await shot(`queda-${st.at}`); await p.locator('.queda button').first().click({ timeout: 2000 }).catch(() => undefined); }
  else if (st.last) { await once('ultimo-quadro', 600); await p.getByTestId('last-go').click(); }
  else if (st.end && seen.size > 3) { await p.waitForTimeout(2500); await shot('fim'); over = true; }
  else if (st.at >= 0) { if (every && Date.now() - last > every) { last = Date.now(); await shot(`foto-${st.at}`); } await once(`sala-${st.at}`, 500); await once(`luta-${st.at}`, 900); if (st.half) await once('chefe-metade', 1500); if (st.stage && st.stage !== 'salas') await once(`etapa-${st.stage}`, 900); if (st.talk) await once(`fala-${st.talk.slice(0, 18).replace(/\W/g, '')}`); if (st.hint) await once(`dica-${st.hint.slice(0, 14).replace(/\W/g, '')}`); }
  await p.waitForTimeout(80);
}
console.log(over ? 'terminou' : 'PAROU'); await shot('ultima'); await b.close();
