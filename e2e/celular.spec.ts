import { type CDPSession, type Page, expect, test } from '@playwright/test';
import type { MatchState } from '@bm/sim';
import { FakePad, withPads } from './fake-pads.ts';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 915, height: 412 }, deviceScaleFactor: 2 });
const state = (p: Page): Promise<MatchState> => p.evaluate(() => (window as unknown as { bm: { inspect(): { s: MatchState } } }).bm.inspect().s);
const mid = async (p: Page, sel: string): Promise<{ x: number; y: number }> => { const r = (await p.locator(sel).boundingBox())!; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
const fight = async (p: Page): Promise<void> => { await p.getByTestId('training').tap(); await p.getByTestId('action').tap(); await expect.poll(async () => (await state(p)).phase).toBe('fight'); };
type Finger = { x: number; y: number; id: number };
/** Num `touchEnd`, os pontos são os dedos que saem; sem nenhum, saem todos. */
const touch = (c: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: Finger[]): Promise<unknown> => c.send('Input.dispatchTouchEvent', { type, touchPoints });

test('celular: o primeiro toque enche a tela, e quem sai dela de propósito não é puxado de volta', async ({ page }) => {
  await page.goto('/?debug'); await expect(page.getByTestId('fill')).toBeVisible();
  const full = (): Promise<boolean> => page.evaluate(() => !!document.fullscreenElement);
  await page.getByTestId('options').tap(); await expect.poll(full).toBe(true);
  await page.getByTestId('back').tap(); await expect(page.getByTestId('fill')).toBeHidden();
  await page.evaluate(() => document.exitFullscreen()); await page.getByTestId('friend').tap(); await page.waitForTimeout(300); expect(await full()).toBe(false);
  await page.getByTestId('fill').tap(); await expect.poll(full).toBe(true);
});

test('celular: o direcional nasce sob o polegar, e a magia arrastada sai para onde se puxou', async ({ page }) => {
  await page.goto('/?debug'); await fight(page); const cdp = await page.context().newCDPSession(page);
  const thumb = { x: 200, y: 220, id: 1 }, a = await state(page);
  await touch(cdp, 'touchStart', thumb); await touch(cdp, 'touchMove', { ...thumb, y: thumb.y - 40 }); await page.waitForTimeout(500);
  expect((await state(page)).mages[0].y).toBeLessThan(a.mages[0].y - 30);
  // Com o primeiro dedo ainda andando, o segundo arrasta a magia 2 para baixo e solta.
  const two = { ...await mid(page, '.tbtn.t2'), id: 2 }, up = { ...thumb, y: thumb.y - 40 };
  await touch(cdp, 'touchStart', up, two); await touch(cdp, 'touchMove', up, { ...two, y: two.y + 45 }); await page.waitForTimeout(120);
  expect((await state(page)).mages[0].cd[2]).toBe(0); // só sai ao soltar
  await touch(cdp, 'touchEnd', { ...two, y: two.y + 45 }); await expect.poll(async () => (await state(page)).mages[0].cd[2]).toBeGreaterThan(0);
  expect(Math.abs((await state(page)).mages[0].aim - 256)).toBeLessThan(40);
  await touch(cdp, 'touchEnd');
});

test('celular: os quadros das magias ficam exatamente embaixo da área do dedo', async ({ page }) => {
  await page.goto('/?debug'); await fight(page);
  for (const [finger, slot] of [[1, 2], [2, 3], [3, 4], [4, 5]] as const) { const a = await mid(page, `.tbtn.t${finger}`), b = await mid(page, `.abilities .slot:nth-child(${slot})`); expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(3); }
});

test('celular com controle: os botões saem da tela, e voltam quando o controle cai', async ({ page }, info) => {
  await withPads(page); await page.goto('/?debug'); await fight(page); await expect(page.locator('.stick.aim')).toBeVisible();
  const pad = await new FakePad(page, 0, 'ps4').plug(); await pad.tap('west');
  await expect(page.locator('.stick.aim')).toBeHidden(); await expect(page.locator('.abilities .slot').first()).toBeVisible(); await page.screenshot({ path: info.outputPath('com-controle.png') });
  await pad.unplug(); await page.getByTestId('go-touch').tap(); await expect(page.locator('.stick.aim')).toBeVisible();
  const a = (await state(page)).ft; await expect.poll(async () => (await state(page)).ft).toBeGreaterThan(a);
});

test('celular: o voltar do sistema abre a pausa, e ir para o fundo também', async ({ page }) => {
  await page.goto('/?debug'); await fight(page);
  await page.evaluate(() => history.back()); await expect(page.locator('.options')).toBeVisible();
  await page.evaluate(() => history.back()); await expect(page.locator('.options')).toHaveCount(0); await expect(page.locator('.hud')).toBeVisible();
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.locator('.options')).toBeVisible();
});

test('celular sem internet: o jogo abre e o treino funciona', async ({ page, context }) => {
  await page.goto('/?debug'); await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true); await page.reload(); await fight(page);
  const art = await page.evaluate(async () => (await fetch('/art/mage_ignara.png')).ok); expect(art).toBe(true);
});
