import { type Page, devices, expect, test } from '@playwright/test';
import type { MatchState } from '@bm/sim';

const state = (p: Page): Promise<MatchState> => p.evaluate(() => (window as unknown as { bm: { inspect(): { s: MatchState } } }).bm.inspect().s);
const fight = async (p: Page): Promise<void> => { await expect.poll(async () => (await state(p)).phase).toBe('fight'); };
/** Os dois lados do teclado entram e a luta começa. */
const duo = async (p: Page): Promise<void> => { await p.getByTestId('duo').click(); await p.keyboard.press('KeyK'); await p.getByTestId('join-go').click(); };

test('dois no mesmo teclado: cada um mexe só no seu mago, e a pausa para a luta', async ({ page }) => {
  await page.goto('/?debug');
  await duo(page); await page.getByTestId('action').click();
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
  await page.addInitScript(() => { if (!localStorage.getItem('bm:historia')) localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5, 6, 7] })); }); // com a história vencida, ninguém preso
  await page.goto('/?debug');
  await page.getByTestId('quick').waitFor();
  const press = (...keys: string[]): Promise<void> => keys.reduce((p, k) => p.then(() => page.keyboard.press(k)), Promise.resolve());
  await press('ArrowDown'); await expect(page.getByTestId('quick')).toBeFocused();
  await press('ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'); await expect(page.getByTestId('action')).toBeFocused();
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

test('ao abrir a seleção, os magos já marcados entram uma vez; trocar no meio substitui; reabrir toca de novo', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('bm:historia')) localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5, 6, 7] })); }); // com a história vencida, ninguém preso
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?debug');
  const entries = (): Promise<string[]> => page.locator('.duelist').evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset['entries'] ?? '0'));
  await page.getByTestId('training').click();
  await expect.poll(entries).toEqual(['1', '0']); await expect.poll(entries).toEqual(['1', '1']);
  // Mexer no resto da tela não repete a entrada.
  await page.locator('[data-map=cripta]').click(); await page.locator('[data-level=facil]').click(); await page.waitForTimeout(2500);
  expect(await entries()).toEqual(['1', '1']);
  await page.locator('[data-back]').click(); await duo(page);
  // O jogador 2 troca antes de o mago padrão dele entrar: só o novo aparece.
  await page.locator('[data-seat="1"]').click(); await page.locator('[data-mage=ignara]').click();
  await page.waitForTimeout(1500); expect((await entries())[0]).toBe('1');
  expect(Number((await entries())[1])).toBeLessThanOrEqual(2); await expect(page.locator('[data-mage=ignara]')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('action').click(); await fight(page);
  expect((await state(page)).mages[1].kind).toBe('ignara'); expect(errors).toEqual([]);
});

test('suprema: a barra cheia acende o botão, o close entra sem parar a luta, e dá para soltar outra na mesma rodada', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?debug');
  await duo(page); await page.getByTestId('action').click();
  await fight(page);
  const ready = page.locator('.side.s0');
  await expect(ready).not.toHaveClass(/charged/);
  await page.evaluate(() => { (window as unknown as { bm: { session: { state: MatchState } } }).bm.session.state.mages[0].uc = 100; });
  await expect(ready).toHaveClass(/charged/);
  const a = await state(page); await page.keyboard.press('KeyT', { delay: 90 });
  await expect(page.locator('.cutin.s0')).toBeVisible(); expect((await state(page)).ft).toBeGreaterThan(a.ft); // a luta segue
  await expect.poll(async () => (await state(page)).mages[0].us).toBe(true); await expect(ready).not.toHaveClass(/charged/);
  await expect(page.locator('.cutin')).toHaveCount(0); expect((await state(page)).zones.length).toBeGreaterThan(0);
  const used = await state(page); expect(used.mages[0].uc).toBeLessThan(60); await expect(page.locator('.hud')).not.toContainText('×');
  // Cheia de novo, espera a primeira acabar; aí acende e sai outra vez, sem trocar de rodada.
  const fill = (): Promise<void> => page.evaluate(() => { const s = (window as unknown as { bm: { session: { state: MatchState } } }).bm.session.state; s.mages[0].uc = 100; for (const m of s.mages) m.hp = 100; });
  await fill(); await expect.poll(async () => (await state(page)).mages[0].us, { timeout: 15_000 }).toBe(false); await fill(); await expect(ready).toHaveClass(/charged/);
  await page.keyboard.press('KeyT', { delay: 90 }); await expect.poll(async () => (await state(page)).mages[0].us).toBe(true);
  expect((await state(page)).round).toBe(used.round); expect(errors).toEqual([]);
});

test('perder o foco ou abrir o menu com a tecla apertada não prende o mago; Esc abre e fecha o menu', async ({ page }) => {
  await page.goto('/?debug'); await page.getByTestId('training').click(); await page.locator('[data-level=facil]').click(); await page.getByTestId('action').click();
  await fight(page);
  const x = async (): Promise<number> => (await state(page)).mages[0].x, k = page.keyboard;
  await k.down('KeyD'); await page.evaluate(() => { window.dispatchEvent(new Event('blur')); }); await page.waitForTimeout(150);
  const a = await x(); await k.down('KeyD'); await expect.poll(x).toBeGreaterThan(a + 20); await k.up('KeyD'); // o segundo down é a repetição do teclado
  await k.press('Escape'); await expect(page.getByTestId('back')).toBeVisible();
  const b = await x(); await k.down('KeyA'); await k.press('Escape'); await expect(page.getByTestId('back')).toHaveCount(0);
  await expect.poll(x).toBeLessThan(b - 20); await k.up('KeyA');
});
