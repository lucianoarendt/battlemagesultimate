// Folha de contato de uma cinemática da história. Uso: npx tsx tools/cenas.ts <abertura|chefe|memoria|fim> <saida.png> [segundos entre quadros]
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import type { CenaId } from '../apps/client/src/story/cripta-cenas.ts';

const [, , id = 'abertura', out = 'cena.png', every = '1.2'] = process.argv, W = 640, H = 360, COLS = 4, PORT = Number(process.env['PORT'] ?? 5179);
// O Vite só aceita um servidor por pasta: se já há um aberto, usa esse.
const up = await fetch(`http://localhost:${PORT}/`).then(() => true, () => false), vite = up ? null : spawn('node', ['node_modules/vite/bin/vite.js', 'apps/client', '-c', 'apps/client/vite.config.ts', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const browser = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' });
try {
  const page = await browser.newPage({ viewport: { width: W * 2, height: H * 2 } });
  await page.addInitScript('globalThis.__name = (f) => f'); // o tsx marca nomes de função
  for (let i = 0; ; i++) try { await page.goto(`http://localhost:${PORT}/?debug`); break; } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 250)); }
  await page.getByTestId('quick').waitFor();
  const total = await page.evaluate(async (scene) => {
    const at = <T>(p: string): Promise<T> => import(p) as Promise<T>, { bm } = window as unknown as { bm: { assets: import('../apps/client/src/render/assets.ts').Assets; frame: unknown } };
    const { Cine } = await at<typeof import('../apps/client/src/ui/cine.ts')>('/src/ui/cine.ts'), { CENAS, NIGHT, DAWN } = await at<typeof import('../apps/client/src/story/cripta-cenas.ts')>('/src/story/cripta-cenas.ts');
    await bm.assets.ready([...NIGHT, ...DAWN]); while (!bm.assets.mage('necromante')) await new Promise((r) => setTimeout(r, 50));
    bm.frame = () => undefined; // o jogo por baixo fica parado
    const shots = CENAS[scene as CenaId], cine = new Cine(bm.assets, shots, () => undefined); document.querySelector('#ui')!.replaceChildren(cine.el);
    Object.assign(window, { passo: (s: number) => { for (let t = 0; t < s - 1e-6; t += 1 / 30) cine.tick(1 / 30); } });
    return (shots as readonly { secs: number }[]).reduce((n, s) => n + s.secs, 0);
  }, id);
  const pics: string[] = [];
  for (let t = Number(every) / 2; t < total; t += Number(every)) { await page.evaluate((s) => (window as unknown as { passo(s: number): void }).passo(s), pics.length ? Number(every) : Number(every) / 2); pics.push((await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')); }
  const sheet = await browser.newPage({ viewport: { width: 480 * COLS, height: 270 * Math.ceil(pics.length / COLS) } });
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${COLS},480px)">${pics.map((p) => `<img width=480 height=270 src="data:image/jpeg;base64,${p}">`).join('')}`);
  await sheet.screenshot({ path: out });
} finally { await browser.close(); vite?.kill(); }
