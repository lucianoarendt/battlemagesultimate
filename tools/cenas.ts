// Folha de contato de uma cinemática da história. Uso: npx tsx tools/cenas.ts [floresta:|vulcao:|ruinas:|torre:|relogio:|parque:|gramado:]<abertura|portao|sirene|encontro|resgate|cartao|fervura|chefe|metade|oitavo|abraco|fim> <saida.png> [segundos entre quadros]
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import type { DungeonId } from '@bm/sim';
import type { Moment } from '../apps/client/src/story/tales.ts';

const [, , what = 'abertura', out = 'cena.png', every = '1.2'] = process.argv, W = 640, H = 360, COLS = 4, [id, dungeon] = what.split(':').reverse() as [Moment, DungeonId | 'gramado' | undefined], PORT = Number(process.env['PORT'] ?? 5179);
// O Vite só aceita um servidor por pasta: se já há um aberto, usa esse.
const up = await fetch(`http://localhost:${PORT}/`).then(() => true, () => false), vite = up ? null : spawn('node', ['node_modules/vite/bin/vite.js', 'apps/client', '-c', 'apps/client/vite.config.ts', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const browser = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' });
try {
  const page = await browser.newPage({ viewport: { width: W * 2, height: H * 2 } });
  await page.addInitScript('globalThis.__name = (f) => f'); // o tsx marca nomes de função
  for (let i = 0; ; i++) try { await page.goto(`http://localhost:${PORT}/?debug`); break; } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 250)); }
  await page.getByTestId('quick').waitFor();
  const total = await page.evaluate(async ({ scene, dungeon }) => {
    const at = <T>(p: string): Promise<T> => import(p) as Promise<T>, { bm } = window as unknown as { bm: { assets: import('../apps/client/src/render/assets.ts').Assets; frame: unknown } };
    const { Cine, paced } = await at<typeof import('../apps/client/src/ui/cine.ts')>('/src/ui/cine.ts'), lawn = dungeon === 'gramado' ? (await at<typeof import('../apps/client/src/story/gramado-cenas.ts')>('/src/story/gramado-cenas.ts')) : null, tale = lawn ? { first: lawn.LAWN_FIRST, later: lawn.LAWN_LATER, scenes: lawn.GRAMADO } : (await at<typeof import('../apps/client/src/story/tales.ts')>('/src/story/tales.ts')).TALES[dungeon as DungeonId];
    await bm.assets.ready([...tale.first, ...tale.later]); const who = ['necromante', 'roberson', 'ignara', 'nivea', 'voltaire', 'cronos', 'amora'] as const; while (who.map((m) => bm.assets.mage(m)).includes(null)) await new Promise((r) => setTimeout(r, 50));
    bm.frame = () => undefined; // o jogo por baixo fica parado
    const shots = (tale.scenes as Partial<Record<string, readonly import('../apps/client/src/ui/cine.ts').Shot[]>>)[scene]!, cine = new Cine(bm.assets, shots, () => undefined); document.querySelector('#ui')!.replaceChildren(cine.el);
    Object.assign(window, { passo: (s: number) => { for (let t = 0; t < s - 1e-6; t += 1 / 30) cine.tick(1 / 30); } });
    return shots.reduce((n, s) => n + paced(s).secs, 0);
  }, { scene: id, dungeon: dungeon ?? 'cripta' });
  const pics: string[] = [];
  for (let t = Number(every) / 2; t < total; t += Number(every)) { await page.evaluate((s) => (window as unknown as { passo(s: number): void }).passo(s), pics.length ? Number(every) : Number(every) / 2); pics.push((await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')); }
  const sheet = await browser.newPage({ viewport: { width: 480 * COLS, height: 270 * Math.ceil(pics.length / COLS) } });
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${COLS},480px)">${pics.map((p) => `<img width=480 height=270 src="data:image/jpeg;base64,${p}">`).join('')}`);
  await sheet.screenshot({ path: out });
} finally { await browser.close(); vite?.kill(); }
