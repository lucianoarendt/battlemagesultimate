// Grava uma luta de bots em GIF. Uso, com `npm run dev` no ar: npx tsx tools/gif.ts <saida.gif> [segundos] [url]
import { chromium } from '@playwright/test';
import { saveGif } from './gif-encode.ts';

const [, , out = 'docs/capturas/luta.gif', seconds = '4', url = 'http://localhost:5173'] = process.argv;
const FPS = 12.5, W = 480, H = 270;

const browser = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' });
const page = await browser.newPage({ viewport: { width: W * 2, height: H * 2 } });
await page.goto(`${url}/?demo`);
await page.locator('#ui .screen').waitFor({ state: 'detached' });
await page.waitForTimeout(7000); // passa a contagem e deixa os dois se acharem
const frames = await page.evaluate(async ({ n, ms, W, H }) => {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!, src = document.querySelector<HTMLCanvasElement>('#arena')!, all: string[] = [];
  g.imageSmoothingEnabled = false;
  for (let i = 0, t = performance.now(); i < n; i++, t += ms) {
    while (performance.now() < t) await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    g.drawImage(src, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data; let s = '';
    for (let k = 0; k < d.length; k += 4) s += String.fromCharCode(d[k]!, d[k + 1]!, d[k + 2]!);
    all.push(btoa(s));
  }
  return all;
}, { n: Math.round(Number(seconds) * FPS), ms: 1000 / FPS, W, H });
await browser.close();
saveGif(out, frames, W, H, FPS);
