import { type Browser, type Page, expect, test } from '@playwright/test';
import type { MatchState } from '@bm/sim';
import { Player } from './player.ts';

type Win = { bm: { inspect(): { s: MatchState }; session: { state: MatchState } } };
const state = (p: Page): Promise<MatchState> => p.evaluate(() => (window as unknown as Win).bm.inspect().s);
const fight = async (p: Page): Promise<void> => { await expect.poll(async () => (await state(p)).phase).toBe('fight'); };
const done = async (p: Page): Promise<void> => { await p.addInitScript(() => { localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5, 6, 7] })); }); };
/** Onde o mago i aparece em cada quadro, enquanto o tempo está parado. Os primeiros quadros ainda terminam de desenhar o passo anterior. */
const watch = (p: Page, i: 0 | 1): Promise<{ xs: number[]; hp: number[]; n: number; secs: number }> => p.evaluate((who) => new Promise((ok) => {
  const w = window as unknown as Win, xs: number[] = [], hp: number[] = []; let n = 0, from = 0;
  const look = (): void => {
    const s = w.bm.inspect().s;
    if (s.halt) { from ||= performance.now(); xs.push(s.mages[who].x); hp.push(s.mages[who].hp); n = Math.max(n, s.halt.pile[who].n); }
    else if (from) { ok({ xs, hp, n, secs: (performance.now() - from) / 1000 }); return; }
    requestAnimationFrame(look);
  }; look();
}), i);
const span = (v: number[]): number => Math.max(...v) - Math.min(...v);

test('tempo parado contra o bot: ele congela, os golpes esperam e a pausa segura a contagem', async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message)); await done(page);
  await page.goto('/?debug'); await page.getByTestId('training').click(); await page.locator('[data-mage=cronos]').click(); await page.getByTestId('action').click();
  await fight(page);
  const seen = watch(page, 1);
  await page.evaluate(() => { const s = (window as unknown as Win).bm.session.state, [me, foe] = s.mages; foe.x = me.x + 90; foe.y = me.y; s.zones.push({ id: ++s.nid, s: 'midnight', o: 0, x: foe.x, y: foe.y, a: 0, t: 35 }); });
  await expect.poll(async () => !!(await state(page)).halt).toBe(true);
  await page.keyboard.down('KeyF'); await page.waitForTimeout(500);
  await page.screenshot({ path: info.outputPath('parado.png') });
  await page.keyboard.press('Escape'); const left = (await state(page)).halt!.t; await page.waitForTimeout(500); expect((await state(page)).halt!.t).toBe(left);
  await page.getByTestId('back').click();
  const r = await seen; await page.keyboard.up('KeyF');
  expect(span(r.xs.slice(10))).toBeLessThan(0.01); expect(span(r.hp)).toBe(0); expect(r.n).toBeGreaterThan(0);
  expect((await state(page)).mages[1].hp).toBeLessThan(r.hp[0]!); expect(errors).toEqual([]);
});

test('tempo parado em dupla: a suprema inteira pega quem fica, e só a Crona anda', async ({ page }) => {
  await done(page); await page.goto('/?debug'); await page.getByTestId('training').click(); await page.locator('[data-mage=cronos]').click(); await page.keyboard.press('Escape'); // deixa a Crona marcada
  await page.getByTestId('duo').click(); await page.keyboard.press('KeyK'); await page.getByTestId('join-go').click();
  await page.locator('[data-mage=cronos]').click(); await page.getByTestId('action').click(); await fight(page);
  const c = (await state(page)).mages.findIndex((m) => m.kind === 'cronos') as 0 | 1; expect(c).toBeGreaterThanOrEqual(0); const foe = c === 0 ? 1 : 0;
  await page.evaluate((i) => { (window as unknown as Win).bm.session.state.mages[i].uc = 100; }, c);
  const seen = watch(page, foe); await page.keyboard.press(c === 0 ? 'KeyT' : 'KeyI', { delay: 90 });
  await expect.poll(async () => !!(await state(page)).halt).toBe(true);
  const x = (await state(page)).mages[c].x, go = c === 0 ? 'KeyD' : 'ArrowRight', stuck = c === 0 ? 'ArrowLeft' : 'KeyA';
  await page.keyboard.down(go); await page.keyboard.down(stuck); await page.waitForTimeout(700); const mid = await state(page); await page.keyboard.up(go); await page.keyboard.up(stuck);
  expect(Math.abs(mid.mages[c].x - x)).toBeGreaterThan(30);
  const r = await seen; expect(span(r.xs.slice(10))).toBeLessThan(0.01); expect(r.secs).toBeGreaterThan(1.6); expect(r.secs).toBeLessThan(2.6);
});

/** Leva uma sala online até a badalada pegar o rival. Nulo se ele caiu antes. */
async function caught(browser: Browser, seed: number): Promise<{ a: Player; b: Player; seen: ReturnType<typeof watch>[] } | null> {
  const a = await Player.open(browser, 31 + seed), code = await a.create(), b = await Player.open(browser, 32 + seed);
  await b.page.getByTestId('friend').click(); await b.page.locator('#codigo').fill(code); await b.page.getByTestId('join').click();
  await a.choose('cronos'); await b.choose('roberson'); await Promise.all([a.fighting(), b.fighting()]);
  // A barra enche lutando: ela perde uma rodada parada, ganha a segunda e solta a suprema na terceira.
  await b.play((s) => s.score[1] === 1 && s.phase === 'fight'); await a.play((s) => s.mages[0].uc >= 100);
  // Longe dela, só a última badalada alcança: de perto, os golpes de antes derrubariam o rival e o tempo nem pararia.
  const from = (await a.state()).mages[0].x < (await a.state()).mages[1].x ? 'KeyA' : 'KeyD'; await a.page.keyboard.down(from);
  await a.page.waitForTimeout(1600); await a.page.keyboard.up(from);
  const seen = [watch(a.page, 1), watch(b.page, 1)]; await a.page.keyboard.press('KeyT', { delay: 90 });
  let end = ''; await expect.poll(async () => { const s = await b.state(); end = s.halt ? 'parou' : s.phase !== 'fight' ? 'caiu' : ''; return end; }, { timeout: 12_000 }).not.toBe('');
  if (end === 'parou') return { a, b, seen };
  for (const w of seen) w.catch(() => undefined); // a página fecha com a espera no meio
  await Promise.all([a.page.context().close(), b.page.context().close()]); return null;
}

test('tempo parado online: quem foi pego não treme, aperta à toa e volta a andar', async ({ browser }, info) => {
  test.setTimeout(420_000);
  // A luta até encher a barra é de verdade, e às vezes o rival cai antes da última badalada. Só nesse caso, outra sala.
  let ready: Awaited<ReturnType<typeof caught>> = null; for (let n = 0; n < 4 && !ready; n++) ready = await caught(browser, n * 10);
  expect(ready, 'o rival caiu antes da badalada em todas as salas').not.toBeNull(); const { a, b, seen } = ready!;
  const inward = (await b.state()).mages[1].x > 560 ? 'KeyA' : 'KeyD'; // para o meio da arena, sem parede na frente
  await b.page.waitForTimeout(250); await b.page.keyboard.down(inward); await b.page.keyboard.down('KeyF'); await b.page.waitForTimeout(500);
  await a.page.screenshot({ path: info.outputPath('crona.png') }); await b.page.screenshot({ path: info.outputPath('rival.png') });
  const [ra, rb] = await Promise.all(seen);
  expect(span(ra!.xs)).toBeLessThan(6); expect(span(rb!.xs)).toBeLessThan(6); expect(span(rb!.xs.slice(20))).toBeLessThan(0.3); expect(span(rb!.hp.slice(20))).toBe(0);
  const x = (await b.state()).mages[1].x; await b.page.waitForTimeout(600); await b.page.keyboard.up(inward); await b.page.keyboard.up('KeyF');
  if (!(await b.state()).mages[1].dead) expect(Math.abs((await b.state()).mages[1].x - x)).toBeGreaterThan(20);
  expect([...a.errors, ...b.errors]).toEqual([]);
});
