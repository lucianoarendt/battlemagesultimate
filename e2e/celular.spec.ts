import { type CDPSession, type Page, expect, test } from '@playwright/test';
import { type MatchState, RELICS, TILE, dungeonOf } from '@bm/sim';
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
  // Guarda um arquivo por vez, com a página por último: quando ela está lá, está tudo.
  await expect.poll(() => page.evaluate(async () => !!await caches.match('/')), { timeout: 60_000 }).toBe(true);
  await context.setOffline(true); await page.goto('/'); await expect(page.frameLocator('#moldura').getByTestId('training')).toBeVisible(); await page.goto('/?debug'); await fight(page);
  const art = await page.evaluate(async () => (await fetch('/art/mage_ignara.png')).ok); expect(art).toBe(true);
});

for (const [name, viewport] of [['em pé', { width: 412, height: 800 }], ['deitado', { width: 800, height: 412 }]] as const) test(`celular ${name}: o jogo já abre deitado, antes de qualquer toque, e o dedo acerta`, async ({ browser }, info) => {
  const ctx = await browser.newContext({ hasTouch: true, isMobile: true, deviceScaleFactor: 2, viewport }), p = await ctx.newPage(), tall = viewport.height > viewport.width;
  await p.addInitScript(() => sessionStorage.setItem('bm:debug', '1')); await p.goto('/');
  const game = p.frameLocator('#moldura'), inner = (): ReturnType<Page['frames']>[number] => p.frames()[1]!; await game.getByTestId('training').waitFor();
  expect(await inner().evaluate(() => [innerWidth, innerHeight])).toEqual([800, 412]); await p.screenshot({ path: info.outputPath('menu.png') });
  await game.getByTestId('training').tap(); await expect.poll(() => p.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await game.getByTestId('action').tap(); const s = (): Promise<MatchState> => inner().evaluate(() => (window as unknown as { bm: { inspect(): { s: MatchState } } }).bm.inspect().s);
  await expect.poll(async () => (await s()).phase).toBe('fight'); await p.screenshot({ path: info.outputPath('luta.png') });
  // Para cima no jogo: com o aparelho em pé, é para a direita da tela de fora.
  const box = (await game.locator('.tzone').boundingBox())!, from = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }, a = await s(), cdp = await ctx.newCDPSession(p);
  await touch(cdp, 'touchStart', from); await touch(cdp, 'touchMove', tall ? { ...from, x: from.x + 40 } : { ...from, y: from.y - 40 }); await p.waitForTimeout(500); await touch(cdp, 'touchEnd');
  const b = await s(); expect(b.mages[0].y).toBeLessThan(a.mages[0].y - 30); expect(Math.abs(b.mages[0].x - a.mages[0].x)).toBeLessThan(12);
  await p.goBack(); await expect(game.locator('.options')).toBeVisible();
});

test('celular: a descrição de uma relíquia não cobre o mago nem os botões', async ({ page }, info) => {
  await page.goto('/?debug'); await page.getByTestId('story').tap(); await page.getByTestId('story-go').tap();
  const hud = page.locator('.hud.historia'), cine = page.locator('.cine');
  await expect(async () => { if (await cine.count()) await page.getByTestId('skip').tap({ timeout: 500 }); await expect(hud).toBeVisible({ timeout: 500 }); await expect(cine).toHaveCount(0, { timeout: 500 }); }).toPass({ timeout: 45_000 });
  // As três relíquias de texto mais longo, na primeira sala que oferece alguma, com o mago na beira de baixo: o pior caso.
  const def = dungeonOf((await state(page)).story!), at = def.rooms.findIndex((r) => r.relic), r = def.rooms[at]!, x = (r.relic!.at[0] + 0.5) * TILE, y = (r.rect[1] + r.rect[3] - 2) * TILE;
  const ids = Object.values(RELICS).sort((a, b) => b.desc.length - a.desc.length).slice(0, 3).map((q) => q.id);
  await page.evaluate(({ at, x, y, ids, wave }) => {
    const s = (window as unknown as { bm: { story: { session: { state: MatchState } } } }).bm.story.session.state, st = s.story!;
    Object.assign(st, { at, wave, wait: 0, given: [at] }); st.rooms[at] = 1; s.sums = []; Object.assign(s.mages[0], { x, y });
    st.offer = ids.map((id, i) => ({ id, x: x + (i - 1) * 72, y: y - 50, v: 0 }));
  }, { at, x, y, ids, wave: r.waves.length });
  const card = page.locator('.oferta.on'); await expect(card.locator('.relic')).toBeVisible(); await page.waitForTimeout(700); await page.screenshot({ path: info.outputPath('reliquia.png') });
  const box = (await card.boundingBox())!, feet = await page.evaluate(() => { const { bm } = window as unknown as { bm: { inspect(): { s: MatchState }; scene: { toScreen(x: number, y: number): { x: number; y: number } } } }, m = bm.inspect().s.mages[0]; return bm.scene.toScreen(m.x, m.y).y; });
  expect(box.y).toBeGreaterThan(feet + 20); expect(box.y + box.height).toBeLessThanOrEqual(412); expect(box.height).toBeLessThan(75);
  for (const sel of ['.stick.move', '.tbtn.t1', '.stick.aim']) { const b = (await page.locator(sel).boundingBox())!; expect(b.x >= box.x + box.width || b.x + b.width <= box.x).toBe(true); }
});
