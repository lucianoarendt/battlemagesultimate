import { type Page, devices, expect, test } from '@playwright/test';
import type { MatchState } from '@bm/sim';

const state = (p: Page): Promise<MatchState> => p.evaluate(() => (window as unknown as { bm: { inspect(): { s: MatchState } } }).bm.inspect().s);
const fight = async (p: Page): Promise<void> => { await expect.poll(async () => (await state(p)).phase).toBe('fight'); };

test('dois no mesmo teclado: cada um mexe só no seu mago, e a pausa para a luta', async ({ page }) => {
  await page.goto('/?debug');
  await page.getByTestId('duo').click(); await page.getByTestId('action').click();
  await fight(page);
  const a = await state(page);
  await page.keyboard.down('KeyD'); await page.keyboard.down('KeyK'); await page.waitForTimeout(500); await page.keyboard.up('KeyD'); await page.keyboard.up('KeyK');
  const b = await state(page);
  expect(b.mages[0].x).toBeGreaterThan(a.mages[0].x + 30); expect(b.mages[1].x).toBeCloseTo(a.mages[1].x, 0);
  expect(b.mages[0].mana).toBe(200); expect(b.mages[1].mana).toBeLessThan(200);
  await page.keyboard.press('Escape');
  const c = (await state(page)).ft; await page.waitForTimeout(400); expect((await state(page)).ft).toBe(c);
  await page.getByTestId('back').click(); await expect.poll(async () => (await state(page)).ft).toBeGreaterThan(c);
});

test('no celular, os direcionais andam e atiram ao mesmo tempo', async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices['Pixel 7 landscape'] }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await page.goto('/?debug');
  await page.getByTestId('training').tap(); await page.getByTestId('action').tap();
  await fight(page);
  const mid = async (sel: string): Promise<{ x: number; y: number }> => { const r = (await page.locator(sel).boundingBox())!; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const move = await mid('.stick.move'), aim = await mid('.stick.aim'), a = await state(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...move, id: 1 }, { ...aim, id: 2 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: move.x + 40, y: move.y, id: 1 }, { x: aim.x + 40, y: aim.y, id: 2 }] });
  await page.waitForTimeout(500);
  const b = await state(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  expect(b.mages[0].x).toBeGreaterThan(a.mages[0].x + 30); expect(b.mages[0].mana).toBeLessThan(200);
  await page.waitForTimeout(150);
  const c = await state(page); await page.waitForTimeout(300); expect((await state(page)).mages[0].x).toBeCloseTo(c.mages[0].x, 0);
});

test('só com o teclado: do menu à luta, trocando de mago no meio da animação', async ({ page }) => {
  await page.goto('/?debug');
  await page.getByTestId('quick').waitFor();
  const press = (...keys: string[]): Promise<void> => keys.reduce((p, k) => p.then(() => page.keyboard.press(k)), Promise.resolve());
  await press('ArrowDown'); await expect(page.getByTestId('quick')).toBeFocused();
  await press('ArrowDown', 'ArrowDown', 'Enter'); await expect(page.getByTestId('action')).toBeFocused();
  await page.locator('[data-mage=ignara]').focus();
  // A animação de escolha não segura ninguém: três trocas seguidas valem na hora.
  await press('Enter', 'ArrowRight', 'Enter', 'ArrowRight', 'Enter');
  await expect(page.locator('[data-mage=voltaire]')).toHaveAttribute('aria-pressed', 'true');
  await press('Escape'); await expect(page.getByTestId('quick')).toBeVisible();
  await page.getByTestId('training').click(); await page.locator('[data-mage=amora]').click(); await page.getByTestId('action').click();
  await expect(page.locator('.vs')).toBeVisible(); await press('KeyW'); await expect(page.locator('.vs')).toHaveCount(0, { timeout: 900 });
  await fight(page);
  expect((await state(page)).mages.map((m) => m.kind)).toEqual(['amora', 'roberson']);
});

test('com movimento reduzido, a escolha e a entrada continuam funcionando', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage(), errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?debug');
  await page.getByTestId('training').click(); await page.locator('[data-mage=nivea]').click(); await page.getByTestId('action').click();
  await fight(page);
  expect(errors).toEqual([]);
});
