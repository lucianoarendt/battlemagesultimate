// Capturas para olhar o resultado. Uso (com npm run dev de pé): npx tsx tools/shots.ts <pasta> [url]
import { chromium } from '@playwright/test';
const [, , out = 'docs/capturas', url = 'http://localhost:5173'] = process.argv;
const b = await chromium.launch({ channel: 'msedge' });
const errors: string[] = [];
const page = async (w = 1600, h = 900) => { const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); await p.goto(`${url}/?debug`); await p.getByTestId('quick').waitFor(); return p; };

const battle = async (map: string, mage: string, foe: string, wait: number) => {
  const p = await page();
  await p.getByTestId('training').click();
  await p.locator(`[data-mage=${mage}]`).click(); await p.locator('[data-seat="1"]').click(); await p.locator(`[data-mage=${foe}]`).click();
  await p.locator(`[data-map=${map}]`).click(); await p.locator('[data-level=dificil]').click();
  if (map === 'floresta') await p.screenshot({ path: `${out}/selecao.png` });
  await p.getByTestId('action').click();
  await p.waitForTimeout(3300);
  await p.mouse.move(1000, 420); await p.mouse.down(); await p.keyboard.down('d'); await p.waitForTimeout(wait);
  await p.keyboard.press('q'); await p.waitForTimeout(550); await p.screenshot({ path: `${out}/arena-${map}.png` });
  await p.keyboard.up('d'); await p.keyboard.down('r'); await p.waitForTimeout(9000); await p.keyboard.press('r'); await p.waitForTimeout(900); await p.keyboard.up('r'); await p.screenshot({ path: `${out}/arena-${map}-2.png` });
  await p.close();
};
const menu = async () => { const p = await page(); await p.waitForTimeout(6500); await p.screenshot({ path: `${out}/menu.png` }); await p.close(); };
const duo = async () => { const p = await page(); await p.getByTestId('duo').click(); await p.getByTestId('action').click(); await p.waitForTimeout(3500); await p.keyboard.down('d'); await p.keyboard.down('ArrowLeft'); await p.keyboard.down('f'); await p.keyboard.down('k'); await p.waitForTimeout(1600); await p.screenshot({ path: `${out}/dois-no-teclado.png` }); await p.close(); };
await Promise.all([menu(), duo(), battle('floresta', 'necromante', 'roberson', 900), battle('cripta', 'roberson', 'cronos', 1200)]);
await Promise.all([battle('vulcao', 'ignara', 'voltaire', 1000), battle('gelo', 'nivea', 'necromante', 1000)]);
await b.close();
console.log(errors.length ? errors : 'sem erros no console');
