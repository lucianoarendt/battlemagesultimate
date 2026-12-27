import { type Page, expect, test } from '@playwright/test';
import { type MatchState, doublesOf } from '@bm/sim';
import { FakePad, withPads } from './fake-pads.ts';
import { Player } from './player.ts';

type Win = { bm: { inspect(): { s: MatchState }; session: { state: MatchState } } };
const state = (p: Page): Promise<MatchState> => p.evaluate(() => (window as unknown as Win).bm.inspect().s);
const fight = async (p: Page): Promise<void> => { await expect.poll(async () => (await state(p)).phase).toBe('fight'); };
const done = (p: Page): Promise<unknown> => p.addInitScript(() => { localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5, 6, 7] })); });
const crona = async (p: Page): Promise<void> => { await p.getByTestId('training').click(); await p.locator('[data-mage=cronos]').click(); await p.getByTestId('action').click(); await fight(p); };
/** Deixa o rival longe e calado, para nenhuma cópia morrer antes da hora. */
const calm = (p: Page): Promise<void> => p.evaluate(() => { const [me, foe] = (window as unknown as Win).bm.session.state.mages; foe.x = me.x + 420; foe.st.push({ k: 'stun', t: 400, v: 0 }); });
/** Abre a Miragem, confere o aviso e troca. `press` aperta e solta o botão da habilidade. */
const swap = async (p: Page, i: 0 | 1, press: () => Promise<unknown>, again: string): Promise<void> => {
  await press(); await expect(p.locator(again).first()).toBeVisible(); expect(doublesOf(await state(p), i)).toHaveLength(2);
  const a = (await state(p)).mages[i]; await press(); await expect(p.locator(again)).toHaveCount(0); const b = (await state(p)).mages[i];
  expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(20); expect(doublesOf(await state(p), i)).toHaveLength(2);
};

test('miragem no teclado: o quadro mostra "Trocar", as cópias atiram junto e o segundo aperto troca', async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message)); await done(page); await page.goto('/?debug'); await crona(page); await calm(page);
  await page.keyboard.press('KeyG', { delay: 90 }); await expect(page.locator('.slot.again')).toBeVisible(); await page.keyboard.down('KeyF');
  await expect.poll(async () => (await state(page)).proj.filter((x) => x.s === 'mirage_hand').length).toBeGreaterThan(1); await page.keyboard.up('KeyF'); await page.screenshot({ path: info.outputPath('trocar.png') });
  const a = (await state(page)).mages[0]; await page.keyboard.press('KeyG', { delay: 90 }); await expect(page.locator('.slot.again')).toHaveCount(0); const b = (await state(page)).mages[0];
  expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(20); expect(errors).toEqual([]);
});

test('miragem no controle', async ({ page }) => {
  await done(page); await withPads(page); await page.goto('/?debug'); const pad = await new FakePad(page, 0, 'ps4').plug(); await pad.tap('select'); await crona(page); await calm(page);
  const before = await state(page); let used: 'west' | 'east' | 'north' | 'l1' | 'r1' | 'l2' | 'south' = 'west';
  for (const b of ['west', 'east', 'north', 'l1', 'r1', 'l2', 'south'] as const) { await pad.tap(b); if (doublesOf(await state(page), 0).length) { used = b; break; } } expect(before.sums).toHaveLength(0);
  await expect(page.locator('.slot.again')).toBeVisible(); const a = (await state(page)).mages[0]; await pad.tap(used); await expect(page.locator('.slot.again')).toHaveCount(0); const c = (await state(page)).mages[0]; expect(Math.hypot(c.x - a.x, c.y - a.y)).toBeGreaterThan(20);
});

test('miragem no toque: o botão 1 acende e troca', async ({ browser }, info) => {
  const page = await (await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })).newPage(); await done(page); await page.goto('/?debug'); await crona(page); await calm(page);
  const one = page.locator('.tbtn.t1'), press = async (): Promise<void> => { await one.dispatchEvent('pointerdown'); await page.waitForTimeout(90); await one.dispatchEvent('pointerup'); };
  await press(); await expect(page.locator('.touch.again')).toBeVisible(); await page.screenshot({ path: info.outputPath('toque.png') });
  const a = (await state(page)).mages[0]; await press(); await expect(page.locator('.touch.again')).toHaveCount(0); const b = (await state(page)).mages[0]; expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(20);
});

test('miragem em dupla, no mesmo teclado', async ({ page }, info) => {
  await done(page); await page.goto('/?debug'); await page.getByTestId('training').click(); await page.locator('[data-mage=cronos]').click(); await page.keyboard.press('Escape');
  await page.getByTestId('duo').click(); await page.keyboard.press('KeyK'); await page.getByTestId('join-go').click(); await page.locator('[data-mage=cronos]').click(); await page.getByTestId('action').click(); await fight(page);
  const i = (await state(page)).mages.findIndex((m) => m.kind === 'cronos') as 0 | 1; await swap(page, i, () => page.keyboard.press(i === 0 ? 'KeyG' : 'KeyL', { delay: 90 }), '.slot.again'); await page.screenshot({ path: info.outputPath('dupla.png') });
});

test('miragem online: o rival vê três iguais, e recarregar a página no meio não perde a troca', async ({ browser }, info) => {
  const a = await Player.open(browser, 41), code = await a.create(), b = await Player.open(browser, 42);
  await b.page.getByTestId('friend').click(); await b.page.locator('#codigo').fill(code); await b.page.getByTestId('join').click();
  await a.choose('cronos'); await b.choose('roberson'); await Promise.all([a.fighting(), b.fighting()]);
  await a.page.keyboard.press('KeyG', { delay: 90 }); await expect(a.page.locator('.slot.again')).toBeVisible(); await expect.poll(async () => doublesOf(await b.state(), 0).length).toBe(2);
  // As cópias duram 5 s: recarrega logo, para sobrar tempo mesmo com a máquina cheia. Enquanto ela está fora, a sala pausa.
  await a.page.reload(); await a.fighting(); await expect(a.page.locator('.slot.again')).toBeVisible();
  const was = (await b.state()).mages[0]; await a.page.keyboard.press('KeyG', { delay: 90 }); await expect(a.page.locator('.slot.again')).toHaveCount(0);
  await expect.poll(async () => { const m = (await b.state()).mages[0]; return Math.hypot(m.x - was.x, m.y - was.y); }).toBeGreaterThan(20);
  await b.page.screenshot({ path: info.outputPath('rival.png') }); await a.page.screenshot({ path: info.outputPath('crona.png') }); expect([...a.errors, ...b.errors]).toEqual([]);
});
