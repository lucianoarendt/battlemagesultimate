// Capturas das telas de controle, com aparelhos simulados. Uso (com npm run dev de pé): npx tsx tools/shots-pads.ts <pasta> [url]
import { chromium } from '@playwright/test';
import { FakePad, withPads } from '../e2e/fake-pads.ts';

const [, , out = 'docs/capturas', url = 'http://localhost:5173'] = process.argv;
const b = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }), errors: string[] = [];
p.on('pageerror', (e) => errors.push(e.message)); await p.addInitScript('globalThis.__name = (f) => f'); await withPads(p); await p.goto(`${url}/?debug`); await p.getByTestId('quick').waitFor();
const shot = async (name: string): Promise<void> => { await p.waitForTimeout(500); await p.screenshot({ path: `${out}/controle-${name}.png` }); };
const a = await new FakePad(p, 0, 'ps2').plug(); await a.tap('select'); await shot('assistente'); await a.configure();
await a.set(['south', 'l1'], [0.7, -0.5], [-0.9, 0.2]); await shot('teste'); await a.set([]); await p.getByTestId('padback').click();
const c = await new FakePad(p, 1, 'ps4').plug(); await c.tap('select');
await p.getByTestId('duo').focus(); await a.tap('south'); await shot('entrar-1'); await c.tap('south'); await shot('entrar');
await a.tap('south'); await p.waitForTimeout(1500); await a.tap('right', 'right'); await c.tap('right'); await shot('cursores');
await a.tap('south'); await c.tap('south'); await p.waitForTimeout(1200); await shot('prontos'); await a.tap('south'); await p.waitForTimeout(3700);
await a.set(['r2'], [0.7, 0.7], [0.6, 0]); await c.set(['r2'], [-0.7, 0], [-0.7, 0.1]); await p.waitForTimeout(900); await shot('luta');
await c.unplug(); await shot('queda');
await b.close(); console.log(errors.length ? errors : 'sem erros na página');
