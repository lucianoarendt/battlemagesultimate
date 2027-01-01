// Compara a arena de duas versões do jogo, ponto a ponto, na mesma luta de bots: para otimizar o desenho sem mudar o desenho.
// Uso, com um vite de cada versão no ar: npx tsx tools/comparar.ts <url antiga> <url nova> [pasta para as imagens]
import { mkdirSync } from 'node:fs';
import { type Page, chromium } from '@playwright/test';
import type { MapId, MageId, MatchState } from '@bm/sim';

const [, , before = 'http://localhost:5178', after = 'http://localhost:5179', out] = process.argv;
const CASES: readonly [map: MapId, mages: [MageId, MageId], w: number, h: number, dpr: number][] = [
  ['vulcao', ['ignara', 'voltaire'], 915, 412, 2.625], ['floresta', ['necromante', 'roberson'], 800, 360, 3], ['gelo', ['nivea', 'cronos'], 1920, 1080, 1], ['vulcao', ['amora', 'ignara'], 1366, 768, 1], ['cripta', ['cronos', 'necromante'], 1536, 864, 1.25],
];
interface Debug { bm: { frame: unknown; picks: unknown; offline: string; session: { state: MatchState; frame(n: number): unknown }; versus: unknown; assets: { mage(m: string): unknown; giant(m: string): unknown }; scene: { render(n: number, dt: number): unknown }; fightLocal(n: [string, string]): void } }
const b = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' });

/** Abre, prepara a luta com acaso e relógio fixos e devolve uma foto de cada instante. */
async function shots(url: string, [map, mages, width, height, dpr]: (typeof CASES)[number], name: string): Promise<string[]> {
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dpr }), p: Page = await c.newPage();
  await p.addInitScript('globalThis.__name = (f) => f'); await p.goto(`${url}/?debug`); await p.getByTestId('quick').waitFor();
  await p.evaluate(async ({ map, mages }) => {
    const { bm } = window as unknown as Debug, real = bm.frame; bm.frame = () => null;
    for (const m of mages) { bm.assets.mage(m); bm.assets.giant(m); }
    while (mages.some((m) => !bm.assets.mage(m) || !bm.assets.giant(m))) await new Promise((r) => setTimeout(r, 40));
    void real; let seed = 7, now = 1000; Math.random = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; performance.now = () => now;
    bm.picks = { mages, map, level: 'dificil' }; bm.offline = 'treino'; bm.fightLocal(['A', 'B']); bm.versus = null; document.querySelector<HTMLElement>('#ui')!.style.display = 'none';
    Object.assign(window, { passo: (n: number) => { for (let i = 0; i < n; i++) { now += 50 / 3; for (const m of bm.session.state.mages) m.uc = Math.max(m.uc, 60); bm.scene.render(now, 1 / 60); } } });
  }, { map, mages });
  const all: string[] = [];
  for (let i = 0; i < 4; i++) { await p.evaluate(() => { (window as unknown as { passo(n: number): void }).passo(300); }); const pic = await p.screenshot(out ? { path: `${out}/${map}-${width}-${i}-${name}.png` } : {}); all.push(pic.toString('base64')); }
  await c.close(); return all;
}
if (out) mkdirSync(out, { recursive: true });
const judge = await b.newPage(); await judge.addInitScript('globalThis.__name = (f) => f'); await judge.goto('about:blank');
const rows = await Promise.all(CASES.map(async (it) => {
  const [x, y] = await Promise.all([shots(before, it, 'antes'), shots(after, it, 'depois')]);
  return Promise.all(x.map((a, i) => judge.evaluate(async ({ a, z }) => {
    const read = async (s: string): Promise<Uint8ClampedArray> => { const im = new Image(); im.src = `data:image/png;base64,${s}`; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d')!; g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    const p = await read(a), q = await read(z); let most = 0, n = 0; for (let k = 0; k < p.length; k += 4) { const d = Math.max(Math.abs(p[k]! - q[k]!), Math.abs(p[k + 1]! - q[k + 1]!), Math.abs(p[k + 2]! - q[k + 2]!)); if (d) n++; most = Math.max(most, d); }
    return { pontos: `${((400 * n) / p.length).toFixed(2)}%`, maiorDiferenca: most };
  }, { a, z: y[i]! })));
}));
await b.close();
console.table(rows.flatMap((r, i) => r.map((v, k) => ({ arena: CASES[i]![0], tela: CASES[i]!.slice(2).join('x'), foto: k + 1, ...v }))));
