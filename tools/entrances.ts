// Grava a entrada de cada mago em GIF. Uso, com `npm run dev` no ar: npx tsx tools/entrances.ts [pasta] [url]
import { MAGES, MAGE_IDS } from '@bm/sim';
import { chromium } from '@playwright/test';
import { saveGif } from './gif-encode.ts';

const [, , out = 'docs/capturas/entradas', url = 'http://localhost:5173'] = process.argv;
const W = 480, H = 300, FPS = 20, REST = 0.5;

const browser = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' });
const page = await browser.newPage();
await page.addInitScript('globalThis.__name = (f) => f'); // o tsx marca funções com __name, que não existe na página
await page.goto(url); await page.getByTestId('quick').waitFor();
for (const id of MAGE_IDS) {
  // A entrada é função do tempo: dá para desenhar quadro a quadro, sem depender da velocidade da máquina.
  const frames = await page.evaluate(async ({ id, color, W, H, FPS, REST }) => {
    const { drawEntrance, entranceLength } = await import('/src/ui/entrance.ts' as string) as typeof import('../apps/client/src/ui/entrance.ts');
    const img = new Image(); img.src = `/art/big_${id}.png`; await img.decode();
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true })!, all: string[] = []; g.imageSmoothingEnabled = false;
    const len = entranceLength(id);
    for (let t = 0; t < len + REST; t += 1 / FPS) {
      g.fillStyle = '#120e22'; g.fillRect(0, 0, W, H); g.fillStyle = color;
      for (const [r, a] of [[210, 0.07], [150, 0.08], [95, 0.09]] as const) { g.globalAlpha = a; g.beginPath(); g.ellipse(280, 170, r, r * 0.8, 0, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.save(); g.translate(280, 262); drawEntrance(g, img, id, Math.min(t, len - 0.01), -280); g.restore();
      const d = g.getImageData(0, 0, W, H).data; let s = '';
      for (let k = 0; k < d.length; k += 4) s += String.fromCharCode(d[k]!, d[k + 1]!, d[k + 2]!);
      all.push(btoa(s));
    }
    return all;
  }, { id, color: MAGES[id].color, W, H, FPS, REST });
  saveGif(`${out}/${id}.gif`, frames, W, H, FPS);
}
await browser.close();
