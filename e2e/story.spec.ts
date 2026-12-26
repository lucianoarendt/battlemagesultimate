import { type Page, expect, test } from '@playwright/test';
import { FakePad, withPads } from './fake-pads.ts';
import { DUNGEONS, MAPS, type MatchState, TILE, dungeonMap } from '../packages/sim/src/index.ts';

type Debug = { bm: { session: { state: MatchState } | null } };
const state = (p: Page): Promise<MatchState | null> => p.evaluate(() => { const s = (window as unknown as Debug).bm.session?.state; return s ? structuredClone(s) : null; });
const tweak = (p: Page, what: 'cair' | 'chefe'): Promise<void> => p.evaluate((w) => {
  const s = (window as unknown as Debug).bm.session?.state, me = s?.mages[0]; if (!s || !me) return;
  if (w === 'cair') { me.hp = 0.5; const f = s.sums.find((x) => x.e); if (f) { me.x = f.x - 30; me.y = f.y; } return; }
  for (const m of s.mages) if (!m.dead) { m.hp = 100; m.mana = 200; } const foes = s.sums.filter((x) => x.e && x.hp > 0 && x.e.rise <= 0), foe = foes[0]; for (const f of foes) f.hp = Math.min(f.hp, 1); if (foe) { me.x = foe.x - 70; me.y = foe.y; }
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
  await page.reload(); await page.getByTestId('story').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(1); await expect(page.getByTestId('story-go')).toHaveText('Começar'); // já no capítulo seguinte
  await page.locator('[data-chapter="1"]').click(); await expect(page.getByTestId('story-go')).toHaveText('Jogar de novo');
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

/** Entra na Floresta com o Roberson já salvo, no lugar pedido. */
async function forest(page: Page, at: string, col: number, row: number): Promise<string[]> {
  const rooms = DUNGEONS.floresta.rooms, map = MAPS[dungeonMap('floresta')], till = rooms.findIndex((r) => r.id === at), pick = (...k: string[]): number[] => map.objects.flatMap((o, i) => (k.includes(o.k) ? [i] : []));
  const save = { x: (col + 0.5) * TILE, y: (row + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: rooms.map((_, i) => (i < till ? 2 : 0)), lit: pick('fire'), gone: pick('cage', 'letter', 'sprout'), frag: 0, uc: 0, duo: true };
  await page.addInitScript((s) => { if (!localStorage.getItem('bm:historia')) localStorage.setItem('bm:historia', JSON.stringify({ done: [1], seen: ['floresta:chefe', 'floresta:metade'], run: { plan: 2, dungeon: 'floresta', save: s } })); }, save);
  const errors = await open(page); await page.getByTestId('story-go').click(); await expect.poll(async () => (await state(page))?.story?.duo, { timeout: 30_000 }).toBe(true);
  return errors;
}

test('floresta: cada alma diz a sua última súplica', async ({ page }, info) => {
  const errors = await forest(page, 'beira', 27, 26), at = DUNGEONS.floresta.rooms.findIndex((r) => r.id === 'beira');
  await page.evaluate((i) => { const s = (window as unknown as Debug).bm.session!.state, st = s.story!; s.sums = []; s.zones = []; st.rooms[i] = 1; st.at = i; st.wave = 9; }, at);
  const gift = page.locator('.oferta'); await expect(gift).toContainText('O que ficou por fazer?', { timeout: 10_000 }); await expect.poll(async () => (await state(page))!.story!.offer![0]!.v).toBe(0);
  for (const [i, plea] of ['última coisa seja dada', 'tentei cair devagar', 'tem medo de água'].entries()) {
    await page.evaluate((n) => { const s = (window as unknown as Debug).bm.session!.state, o = s.story!.offer![n]!; Object.assign(s.mages[0], { x: o.x, y: o.y + 54 }); }, i);
    await expect(gift).toContainText(plea); await page.screenshot({ path: info.outputPath(`suplica-${i}.png`) });
  }
  expect(errors).toEqual([]);
});

test('floresta: quem já terminou revê todas as cenas pelo mapa', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2] })); });
  const errors = await open(page); await page.locator('[data-chapter="2"]').click(); await page.getByTestId('story-scenes').click();
  for (let i = 0; i < 6; i++) { await page.getByTestId('skip').click({ timeout: 30_000 }); await page.waitForTimeout(500); }
  await expect(page.locator('.mapa')).toBeVisible(); expect(errors).toEqual([]);
});

test('floresta: a troca é um toque, e a barca leva os dois', async ({ page }, info) => {
  const errors = await forest(page, 'ilha', 26, 38);
  await expect(page.locator('.magos .mate')).toContainText('Roberson'); await page.keyboard.press('Tab'); await expect.poll(async () => (await state(page))!.story!.lead).toBe(1);
  await expect(page.locator('.magos .conduz')).toContainText('Roberson');
  await page.keyboard.down('KeyS'); await expect.poll(async () => (await state(page))!.mages[0].ghost).toBe(true); await page.waitForTimeout(500); await page.keyboard.up('KeyS'); await page.screenshot({ path: info.outputPath('barca.png') });
  await page.keyboard.down('KeyW'); await expect.poll(async () => (await state(page))!.mages[0].ghost).toBe(false); await page.keyboard.up('KeyW'); expect(errors).toEqual([]);
});

test('floresta: um segundo controle assume o outro mago, e a IA volta quando ele sai', async ({ page }, info) => {
  await withPads(page); const errors = await forest(page, 'ilha', 26, 36), pad = await new FakePad(page, 0, 'ps4').plug(), seat = async (): Promise<boolean> => (await state(page))!.story!.coop;
  await page.keyboard.press('KeyD'); expect(await seat()).toBe(false);
  await pad.tap('south'); await expect(page.getByTestId('guest-in')).toBeVisible(); await page.screenshot({ path: info.outputPath('convite.png') }); await page.waitForTimeout(600); await pad.tap('south');
  await expect.poll(seat).toBe(true);
  const a = (await state(page))!; await pad.set([], [1, 0]); await page.waitForTimeout(500); await pad.set([]); const b = (await state(page))!;
  expect(b.mages[1].x).toBeGreaterThan(a.mages[1].x + 25); expect(b.mages[0].x).toBeCloseTo(a.mages[0].x, 0);
  await page.keyboard.down('KeyA'); await page.waitForTimeout(400); await page.keyboard.up('KeyA'); expect((await state(page))!.mages[0].x).toBeLessThan(b.mages[0].x - 20);
  await page.waitForTimeout(1200); await page.screenshot({ path: info.outputPath('dupla.png') });
  await pad.tap('select'); await expect.poll(async () => (await state(page))!.story!.lead).toBe(1); // quem troca, troca os dois
  await pad.unplug(); await expect.poll(seat).toBe(false); expect(errors).toEqual([]);
});

test('floresta: o Lenhador-Mor se monta, prende o Roberson e a vitória liberta ele no x1', async ({ page }, info) => {
  const errors = await forest(page, 'patio', 57, 86); await expect(page.locator('.chefe, .maquina').first()).toBeVisible({ timeout: 30_000 });
  const cine = page.getByTestId('skip'); let caged = false, shots = 0;
  await expect.poll(async () => {
    if (await cine.isVisible()) { await cine.click({ timeout: 1000 }).catch(() => undefined); return false; }
    const s = await state(page); if (s?.story?.away) caged = true;
    if (s?.sums.some((x) => x.s === 'lenhador_mor') && shots < 3) { await page.waitForTimeout(1400); await page.screenshot({ path: info.outputPath(`mor-${shots++}.png`) }); }
    await page.evaluate(() => { const w = (window as unknown as Debug).bm.session?.state, m = w?.sums.find((x) => x.s === 'lenhador_mor' && x.e && x.e.phase < 2); if (m && m.hp > 371) m.hp = 371; });
    await page.waitForTimeout(shots < 3 && caged ? 300 : 10); await tweak(page, 'chefe'); await page.mouse.move(1100, 360); await page.mouse.down(); await page.waitForTimeout(120); await page.mouse.up(); return page.getByTestId('to-map').isVisible();
  }, { timeout: 100_000 }).toBe(true);
  expect(caged).toBe(true); await page.getByTestId('to-map').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(2); await page.waitForTimeout(1500); await page.screenshot({ path: info.outputPath('mapa.png') });
  expect(errors).toEqual([]);
});
