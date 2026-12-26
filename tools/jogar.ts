/** Joga o capítulo inteiro no jogo de verdade, com o piloto dos testes, e fotografa cada acontecimento.
 *  Uso: npx tsx tools/jogar.ts <pasta> [vezes mais rápido]. Precisa de `npm run dev` ou de um vite na porta 5179. */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const dir = process.argv[2] ?? 'jogada', speed = Number(process.argv[3] ?? 4), url = process.env['BM_URL'] ?? 'http://localhost:5179';
mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.addInitScript('globalThis.__name = (f) => f');
p.on('pageerror', (e) => { console.log('ERRO', e.message); }); p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
await p.goto(`${url}/?debug`); await p.getByTestId('story').click(); await p.getByTestId('story-go').click();
let n = 0; const t0 = Date.now();
const shot = async (name: string): Promise<void> => { await p.screenshot({ path: `${dir}/${String(n++).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 }); console.log(((Date.now() - t0) / 1000).toFixed(0), name); };
await p.evaluate(async ({ speed, lib }) => {
  const { Autopilot } = await import(/* @vite-ignore */ lib) as typeof import('../packages/sim/test/autopilot.ts');
  type S = { state: import('@bm/sim').MatchState; sources: unknown[]; paused: boolean; frame(now: number): unknown };
  const w = window as unknown as { bm: { story: { session: S | null } }; beats: string[] }, known = new WeakSet<object>(); w.beats = [];
  setInterval(() => {
    const s = w.bm.story.session; if (!s || known.has(s)) return; known.add(s);
    const pilot = new Autopilot(), orig = s.frame.bind(s); let fake = performance.now(), hold = false;
    s.sources[0] = () => (s.state.story!.over ? { b: 0, a: 0, d: 0 } : pilot.input(s.state));
    s.frame = () => { let r: unknown; const from = s.state.story!.at; for (let i = 0; i < speed; i++) { fake += 16; r = orig(fake); hold = s.paused || !!s.state.story!.pick || s.state.story!.at !== from; if (hold) break; } return r; };
  }, 5);
}, { speed, lib: '/@fs' + new URL('../packages/sim/test/autopilot.ts', import.meta.url).pathname });
const seen = new Set<string>(); let over = false;
while (!over && Date.now() - t0 < 230_000) {
  const st = await p.evaluate(() => { const w = window as unknown as { bm: { story: { session: { state: import('@bm/sim').MatchState } | null } } }, s = w.bm.story.session?.state;
    return { at: s?.story?.at ?? -1, half: !!s?.sums.some((f) => f.e && f.hp < 380 && s.story!.at === 7), cine: !!document.querySelector('.cine'), relic: !!document.querySelector('.relicario'), letter: !!document.querySelector('.carta'), fell: !!document.querySelector('.queda'), end: !document.querySelector('.cine') && !s && !document.querySelector('.mapa'), hint: document.querySelector('.dica.on')?.textContent ?? '' }; });
  const once = async (k: string, wait = 0): Promise<void> => { if (!seen.has(k)) { seen.add(k); if (wait) await p.waitForTimeout(wait); await shot(k); } };
  if (st.cine) { await p.waitForTimeout(300); await p.getByTestId('skip').click({ timeout: 2000 }).catch(() => undefined); }
  else if (st.relic) { await once(`reliquia-${st.at}`, 700); await p.locator('.reliquia').first().click({ timeout: 2000 }).catch(() => undefined); await p.waitForTimeout(500); }
  else if (st.letter) { await once('carta', 500); await p.locator('.carta button, .carta ~ button, [data-testid^=letter]').first().click({ timeout: 2000 }).catch(() => undefined); }
  else if (st.fell) { await shot(`queda-${st.at}`); await p.locator('.queda button').first().click({ timeout: 2000 }).catch(() => undefined); }
  else if (st.end && seen.size > 3) { await p.waitForTimeout(2500); await shot('fim'); over = true; }
  else if (st.at >= 0) { await once(`sala-${st.at}`, 500); if (st.half) await once('chefe-metade', 1500); if (st.hint) await once(`dica-${st.hint.slice(0, 14).replace(/\W/g, '')}`); }
  await p.waitForTimeout(80);
}
console.log(over ? 'terminou' : 'PAROU'); await shot('ultima'); await b.close();
