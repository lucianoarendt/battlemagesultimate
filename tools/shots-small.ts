// Telas pequenas: notebook e celular deitado. Uso: npx tsx tools/shots-small.ts <pasta> [url]
import { chromium, devices } from '@playwright/test';
const [, , out = 'docs/capturas', url = 'http://localhost:5173'] = process.argv;
const b = await chromium.launch({ channel: 'msedge' });
const errors: string[] = [];
const run = async (tag: string, opt: object): Promise<void> => {
  const p = await (await b.newContext(opt)).newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(`${url}/?debug`); await p.getByTestId('quick').waitFor(); await p.waitForTimeout(600); await p.screenshot({ path: `${out}/${tag}-menu.png` });
  await p.getByTestId('options').click(); await p.screenshot({ path: `${out}/${tag}-opcoes.png` }); await p.getByTestId('back').click();
  await p.getByTestId('training').click(); await p.locator('[data-mage=voltaire]').click(); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/${tag}-selecao.png` });
  await p.getByTestId('action').click(); await p.waitForTimeout(4200); await p.screenshot({ path: `${out}/${tag}-luta.png` });
};
await Promise.all([run('notebook', { viewport: { width: 1366, height: 768 } }), run('celular', { ...devices['Pixel 7 landscape'] })]);
await b.close();
console.log(errors.length ? errors : 'sem erros');
