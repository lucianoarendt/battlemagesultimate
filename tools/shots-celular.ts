// O jogo no celular, de toque e deitado. Uso (com npm run dev de pé): npx tsx tools/shots-celular.ts <pasta> [largura] [altura] [url]
import { chromium } from '@playwright/test';

const [, , out = 'docs/capturas', w = '915', hh = '412', url = 'http://localhost:5173'] = process.argv;
const b = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' }), errors: string[] = [];
const c = await b.newContext({ viewport: { width: Number(w), height: Number(hh) }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
await c.addInitScript(() => { sessionStorage.setItem('bm:debug', '1'); localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5, 6, 7] })); });
const open = async () => { const p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(`${url}/?debug`); await p.getByTestId('quick').waitFor(); await p.waitForTimeout(900); return p; };
let p = await open();
const shot = (n: string): Promise<Buffer> => p.screenshot({ path: `${out}/cel-${n}.png`, scale: 'css' });
await shot('1-menu');
await p.getByTestId('friend').tap(); await shot('2-amigo');
await p.getByTestId('options').tap(); await p.waitForTimeout(600); await shot('3-ajustes'); await p.getByTestId('back').tap();
await p.getByTestId('training').tap(); await p.waitForTimeout(1800); await shot('4-selecao');
await p.getByTestId('action').tap(); await p.waitForTimeout(6500); await shot('5-luta');
await p.locator('.gear').tap(); await p.waitForTimeout(600); await shot('6-pausa'); await p.close();
p = await open();
await p.getByTestId('story').tap(); await p.waitForTimeout(1500); await shot('7-mapa');
await p.locator('.ir .main').first().tap(); await p.waitForTimeout(3500); await shot('8-cena');
for (let i = 0; i < 60 && !(await p.locator('.historia').count()); i++) { await p.touchscreen.tap(300, 180); await p.waitForTimeout(350); }
await p.waitForTimeout(1800); await shot('9-historia');
await b.close();
console.log(errors.length ? errors : 'sem erros no console');
