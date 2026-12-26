import { type Page, expect, test } from '@playwright/test';
import { DUNGEONS, MAPS, type MatchState, TILE, dungeonMap } from '../packages/sim/src/index.ts';

type Debug = { bm: { session: { state: MatchState } | null } };
const state = (p: Page): Promise<MatchState | null> => p.evaluate(() => { const s = (window as unknown as Debug).bm.session?.state; return s ? structuredClone(s) : null; });
const tweak = (p: Page, what: 'cair' | 'chefe'): Promise<void> => p.evaluate((w) => {
  const s = (window as unknown as Debug).bm.session?.state, me = s?.mages[0]; if (!s || !me) return;
  if (w === 'cair') { me.hp = 0.5; const f = s.sums.find((x) => x.e); if (f) { me.x = f.x - 30; me.y = f.y; } return; }
  me.hp = 100; me.mana = 200; const foes = s.sums.filter((x) => x.e && x.hp > 0 && x.e.rise <= 0), foe = foes[0]; for (const f of foes) f.hp = Math.min(f.hp, 1); if (foe) { me.x = foe.x - 70; me.y = foe.y; }
}, what);
const open = async (p: Page): Promise<string[]> => { const errors: string[] = []; p.on('pageerror', (e) => errors.push(e.message)); await p.goto('/?debug'); await p.getByTestId('story').click(); return errors; };

test('história: a cena segura o jogo, a queda deixa tentar de novo e a pausa funciona', async ({ page }) => {
  const errors = await open(page);
  await page.getByTestId('story-go').click(); await expect(page.locator('.cine')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('skip').click(); await expect.poll(async () => (await state(page))?.story?.at).toBe(0);
  expect((await state(page))!.story!.known).toEqual([0]);
  await page.keyboard.press('Escape'); await expect(page.getByTestId('back')).toBeVisible(); const t = (await state(page))!.tick; await page.waitForTimeout(400); expect((await state(page))!.tick).toBe(t);
  await page.keyboard.press('Escape');
  await expect.poll(async () => { await tweak(page, 'cair'); return page.locator('.queda').isVisible(); }, { timeout: 30_000 }).toBe(true);
  await page.locator('.queda button').first().click(); await expect(page.locator('.queda')).toHaveCount(0);
  await expect.poll(async () => (await state(page))?.mages[0].hp).toBe(100); expect(errors).toEqual([]);
});

test('história: continua da fogueira, vence o Carcereiro e guarda o capítulo', async ({ page }) => {
  const rooms = DUNGEONS.cripta.rooms, [c, r, w, h] = rooms.at(-1)!.rect, map = dungeonMap('cripta'), fire = MAPS[map].objects.findIndex((o) => o.k === 'fire');
  const save = { x: (c + w / 2) * TILE, y: (r + h - 3) * TILE, known: [0, 1, 2, 3], relics: [], rooms: rooms.map((_, i) => (i < rooms.length - 1 ? 2 : 0)), lit: [fire], frag: 5 };
  await page.addInitScript((s) => { if (!localStorage.getItem('bm:historia')) localStorage.setItem('bm:historia', JSON.stringify({ frag: 5, run: { plan: 2, dungeon: 'cripta', save: s } })); }, save);
  const errors = await open(page);
  await expect(page.getByTestId('story-go')).toHaveText('Continuar da fogueira'); await page.getByTestId('story-go').click();
  await expect(page.locator('.cine')).toBeVisible({ timeout: 30_000 }); await page.getByTestId('skip').click();
  await expect(page.locator('.chefe')).toBeVisible();
  await expect.poll(async () => { if (await page.getByTestId('skip').isVisible()) await page.getByTestId('skip').click({ timeout: 1000 }).catch(() => undefined);
    await tweak(page, 'chefe'); await page.mouse.move(1100, 360); await page.mouse.down(); await page.waitForTimeout(120); await page.mouse.up(); return page.getByTestId('to-map').isVisible(); }, { timeout: 90_000 }).toBe(true);
  await page.getByTestId('to-map').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(1);
  await page.reload(); await page.getByTestId('story').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(1); await expect(page.getByTestId('story-go')).toHaveText('Jogar de novo');
  expect(errors).toEqual([]);
});

test('história: as almas oferecem três relíquias e a porta só abre com a escolha', async ({ page }, info) => {
  const errors = await open(page);
  await page.getByTestId('story-go').click(); await page.getByTestId('skip').click({ timeout: 30_000 }); await expect.poll(async () => (await state(page))?.story?.at).toBe(0);
  const corridor = DUNGEONS.cripta.rooms.findIndex((r) => r.id === 'corredor');
  await page.evaluate(([at, x, y]) => { const s = (window as unknown as Debug).bm.session!.state, st = s.story!; s.sums = []; s.zones = []; st.rooms[0] = 2; st.rooms[at!] = 1; st.at = at!; st.wave = 9; Object.assign(s.mages[0], { x, y }); }, [corridor, 30.5 * TILE, 8.5 * TILE]);
  await expect(page.locator('.oferta')).toContainText('As almas oferecem', { timeout: 10_000 }); // só depois do cortejo e da reverência
  await expect.poll(async () => (await state(page))!.story!.offer![0]!.v).toBe(0); await page.screenshot({ path: info.outputPath('almas.png') });
  expect((await state(page))!.story!.rooms[corridor]).toBe(1);
  const id = (await state(page))!.story!.offer![1]!.id;
  const stand = (dy: number): Promise<void> => page.evaluate((y) => { const s = (window as unknown as Debug).bm.session!.state, o = s.story!.offer?.[1]; if (o) Object.assign(s.mages[0], { x: o.x, y: o.y + y }); }, dy);
  await stand(54); await expect(page.locator('.oferta')).toContainText('Fique ao lado'); expect((await state(page))!.story!.relics).toEqual([]);
  await stand(12);
  await expect(page.locator('.historia .top .relic')).toHaveCount(1); expect((await state(page))!.story!.relics).toEqual([id]); expect((await state(page))!.story!.rooms[corridor]).toBe(2);
  expect(errors).toEqual([]);
});
