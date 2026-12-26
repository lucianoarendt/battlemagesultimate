// Capturas para olhar o resultado. Uso (com npm run dev de pé): npx tsx tools/shots.ts <pasta> [url]
import { type Page, chromium, devices } from '@playwright/test';
import { MAGE_IDS } from '@bm/sim';

const [, , out = 'docs/capturas', url = 'http://localhost:5173'] = process.argv;
const b = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' }), errors: string[] = [];
const open = async (opt: object = { viewport: { width: 1600, height: 900 } }): Promise<Page> => {
  const p = await (await b.newContext(opt)).newPage();
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(`${m.text()} ${m.location().url}`); });
  await p.goto(`${url}/?debug`); await p.getByTestId('quick').waitFor();
  return p;
};
const shot = (p: Page, name: string): Promise<Buffer> => p.screenshot({ path: `${out}/${name}.png` });

const battle = async (map: string, mage: string, foe: string, wait: number): Promise<void> => {
  const p = await open();
  await p.getByTestId('training').click();
  await p.locator('[data-seat="1"]').click(); await p.locator(`[data-mage=${foe}]`).click();
  await p.locator('[data-seat="0"]').click(); await p.locator(`[data-map=${map}]`).click(); await p.locator('[data-level=dificil]').click();
  await p.waitForTimeout(900); await p.locator(`[data-mage=${mage}]`).click(); await p.waitForTimeout(1500);
  if (map === 'floresta') await shot(p, 'selecao');
  await p.getByTestId('action').click(); await p.waitForTimeout(1650);
  if (map === 'floresta') await shot(p, 'entrada');
  await p.waitForTimeout(2200);
  await p.mouse.move(1000, 420); await p.mouse.down(); await p.keyboard.down('d'); await p.waitForTimeout(wait);
  await p.keyboard.press('q'); await p.waitForTimeout(550); await shot(p, `arena-${map}`);
  await p.close();
};
/** Quatro momentos da entrada de cada mago, lado a lado. */
const picks = async (): Promise<void> => {
  const p = await open({ viewport: { width: 1366, height: 768 } }), frames: string[] = [];
  await p.getByTestId('training').click(); await p.waitForTimeout(500);
  for (const id of MAGE_IDS) {
    const t0 = Date.now(); await p.locator(`[data-mage=${id}]`).click();
    for (const t of [250, 650, 1150, 1700]) { await p.waitForTimeout(Math.max(0, t0 + t - Date.now())); frames.push((await p.screenshot({ clip: { x: 0, y: 0, width: 500, height: 540 } })).toString('base64')); }
  }
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(8,200px);background:#07060d">${frames.map((f) => `<img width="200" src="data:image/png;base64,${f}">`).join('')}`);
  await p.waitForTimeout(400); await p.screenshot({ path: `${out}/animacoes.png`, fullPage: true }); await p.close();
};
const menu = async (): Promise<void> => { const p = await open(); await p.waitForTimeout(2200); await shot(p, 'menu'); await p.close(); };
const phone = async (): Promise<void> => {
  const p = await open({ ...devices['Pixel 7 landscape'] });
  await p.waitForTimeout(1800); await shot(p, 'celular-menu');
  await p.getByTestId('training').tap(); await p.locator('[data-mage=nivea]').tap(); await p.waitForTimeout(900); await shot(p, 'celular-selecao');
  await p.getByTestId('action').tap(); await p.waitForTimeout(4400); await shot(p, 'celular'); await p.close();
};
const duo = async (): Promise<void> => { const p = await open(); await p.getByTestId('duo').click(); await p.keyboard.press('KeyK'); await p.getByTestId('join-go').click(); await p.getByTestId('action').click(); await p.waitForTimeout(3500); for (const k of ['d', 'ArrowLeft', 'f', 'k']) await p.keyboard.down(k); await p.waitForTimeout(1600); await shot(p, 'dois-no-teclado'); await p.close(); };
await picks();
await Promise.all([menu(), duo(), phone()]);
await Promise.all([battle('floresta', 'amora', 'roberson', 700), battle('cripta', 'roberson', 'cronos', 1200)]);
await Promise.all([battle('vulcao', 'ignara', 'voltaire', 1000), battle('gelo', 'nivea', 'necromante', 1000)]);
await b.close();
console.log(errors.length ? errors : 'sem erros no console');
