import { type Page, expect, test } from '@playwright/test';
import { FakePad, withPads } from './fake-pads.ts';
import { DUNGEONS, FOES, LAWN, MAPS, type MatchState, TILE, dungeonMap } from '../packages/sim/src/index.ts';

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
  const line = page.locator('.cine .fala'); await expect(line).toContainText('Toda luz do vale', { timeout: 20_000 }); await expect(line).toBeInViewport({ ratio: 1 }); // ter o texto não basta: a legenda precisa estar na tela, no terço de baixo
  const at = (await line.boundingBox())!, tall = page.viewportSize()!.height; expect(at.y).toBeGreaterThan(tall * 0.6); expect(at.width).toBeGreaterThan(300);
  await page.getByTestId('skip').click(); await expect.poll(async () => (await state(page))?.story?.at).toBe(0);
  expect((await state(page))!.story!.known).toEqual([0]);
  const place = page.locator('.historia .top .lugar'); await expect(place).toBeVisible(); expect(await place.evaluate((e) => getComputedStyle(e).borderTopStyle)).toBe('none'); expect((await place.boundingBox())!.width).toBeGreaterThan(60);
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

/** Entra num capítulo com o mago dele já salvo, no lugar pedido. `solto: false` deixa a jaula por abrir. */
async function enter(page: Page, dungeon: 'floresta' | 'vulcao' | 'ruinas' | 'torre' | 'relogio' | 'parque', at: string, col: number, row: number, solto = true): Promise<string[]> {
  const rooms = DUNGEONS[dungeon].rooms, map = MAPS[dungeonMap(dungeon)], till = rooms.findIndex((r) => r.id === at), pick = (...k: string[]): number[] => map.objects.flatMap((o, i) => (k.includes(o.k) ? [i] : []));
  const save = { x: (col + 0.5) * TILE, y: (row + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: rooms.map((_, i) => (i < till ? 2 : 0)), lit: pick('fire'), gone: solto ? pick('cage', 'letter', 'sprout') : pick('letter', 'sprout'), frag: 0, uc: 0, duo: solto || dungeon !== 'parque' }; // no Parque, o Necromante chega sozinho
  await page.addInitScript(([s, d]) => { if (!localStorage.getItem('bm:historia')) localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5, 6].slice(0, { floresta: 1, vulcao: 2, ruinas: 3, torre: 4, relogio: 5, parque: 6 }[d]), seen: ['chefe', 'metade', 'sirene', 'cartao'].map((m) => ({ floresta: 'floresta5:', vulcao: 'vulcao5:', ruinas: 'gelo5:', torre: 'torre6:', relogio: 'relogio4:', parque: 'parque3:' })[d] + m), run: { plan: 2, dungeon: d, save: s } })); }, [save, dungeon] as const);
  const errors = await open(page); await page.getByTestId('story-go').click(); await expect.poll(async () => (await state(page))?.story?.duo, { timeout: 30_000 }).toBe(save.duo);
  return errors;
}
const forest = (page: Page, at: string, col: number, row: number): Promise<string[]> => enter(page, 'floresta', at, col, row);

test('floresta: cada alma diz a sua última súplica', async ({ page }, info) => {
  const errors = await forest(page, 'beira', 27, 26), at = DUNGEONS.floresta.rooms.findIndex((r) => r.id === 'beira');
  await page.evaluate((i) => { const s = (window as unknown as Debug).bm.session!.state, st = s.story!; s.sums = []; s.zones = []; st.rooms[i] = 1; st.at = i; st.wave = 9; }, at);
  const gift = page.locator('.oferta'); await expect(gift).toContainText('O que ficou por fazer?', { timeout: 10_000 }); await expect.poll(async () => (await state(page))!.story!.offer![0]!.v).toBe(0);
  for (const [i, plea] of ['última coisa fosse dada', 'tentei cair devagar', 'tem medo de água'].entries()) {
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

test('cripta: um segundo controle vira a Vela, que some quando ele sai', async ({ page }, info) => {
  await withPads(page); const errors = await open(page); await page.getByTestId('story-go').click(); await page.getByTestId('skip').click({ timeout: 30_000 }); await expect.poll(async () => (await state(page))?.tick ?? 0).toBeGreaterThan(20);
  const pad = await new FakePad(page, 0, 'ps4').plug(); await page.keyboard.press('KeyD'); await pad.tap('south'); await expect(page.getByTestId('guest-in')).toBeVisible(); await expect(page.getByText('a Vela')).toBeVisible(); await page.screenshot({ path: info.outputPath('convite-vela.png') });
  await page.waitForTimeout(600); await pad.tap('south'); await expect.poll(async () => !!(await state(page))!.story!.wisp).toBe(true); await expect(page.getByText('Jogador 2 é a Vela')).toBeVisible();
  const a = (await state(page))!; await pad.set([], [1, 0]); await page.waitForTimeout(500); await pad.set([]); const b = (await state(page))!; expect(b.story!.wisp!.x).toBeGreaterThan(a.story!.wisp!.x + 30); expect(b.mages[0].x).toBeCloseTo(a.mages[0].x, 0);
  await page.screenshot({ path: info.outputPath('vela-local.png') }); await pad.unplug(); await expect.poll(async () => (await state(page))!.story!.wisp).toBeUndefined(); expect(errors).toEqual([]);
});

test('floresta: o Lenhador-Mor se monta, prende o Roberson e a vitória liberta ele no x1', async ({ page }, info) => {
  const errors = await forest(page, 'patio', 57, 86); await expect(page.locator('.chefe, .maquina').first()).toBeVisible({ timeout: 30_000 });
  const cine = page.getByTestId('skip'); let caged = false, shots = 0;
  // O que se confere aqui é a luta e as cenas, não a sobrevivência: sem isto, a espera das fotos às vezes matava o herói.
  await page.evaluate(() => { setInterval(() => { for (const m of (window as unknown as Debug).bm.session?.state.mages ?? []) if (!m.dead) m.hp = 100; }, 50); });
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

test('vulcão: na fornalha-mãe o Roberson dá o lugar à Ignara, no jogo e no painel', async ({ page }, info) => {
  const errors = await enter(page, 'vulcao', 'mae', 33, 45, false), at = DUNGEONS.vulcao.rooms.findIndex((r) => r.id === 'mae');
  await expect(page.locator('.magos .mate')).toContainText('Roberson');
  await page.evaluate((i) => { const s = (window as unknown as Debug).bm.session!.state, st = s.story!; s.sums = []; s.zones = []; st.rooms[i] = 1; st.at = i; st.wave = 9; }, at);
  const cine = page.getByTestId('skip');
  await expect.poll(async () => { if (await cine.isVisible()) await cine.click({ timeout: 1000 }).catch(() => undefined); return (await state(page))!.mages[1].kind; }, { timeout: 30_000 }).toBe('ignara');
  await expect(page.locator('.magos .mate')).toContainText('Ignara');
  await expect.poll(async () => { if (await cine.isVisible()) await cine.click({ timeout: 1000 }).catch(() => undefined); return page.locator('.oferta.on').isVisible(); }, { timeout: 30_000 }).toBe(true);
  await expect.poll(async () => (await state(page))!.story!.offer?.[0]?.v).toBe(0); await page.screenshot({ path: info.outputPath('chamas.png') });
  await page.keyboard.press('Tab'); await expect(page.locator('.magos .conduz')).toContainText('Ignara'); await expect(page.locator('.abilities.seat0 .slot').first()).toHaveAttribute('title', /Bola de Fogo/); await page.screenshot({ path: info.outputPath('ignara.png') });
  expect(errors).toEqual([]);
});

test('vulcão: a Bigorna racha, a Ignara se apaga e volta, e a vitória liberta ela no x1', async ({ page }, info) => {
  const errors = await enter(page, 'vulcao', 'boca', 62, 82); await expect(page.locator('.chefe')).toBeVisible({ timeout: 30_000 });
  const cine = page.getByTestId('skip'); let ember = false, lit = false, n = 0;
  await expect.poll(async () => {
    if (await cine.isVisible()) { await cine.click({ timeout: 1000 }).catch(() => undefined); return false; }
    if (n < 8) { await page.waitForTimeout(700); await page.screenshot({ path: info.outputPath(`bigorna-${n++}.png`) }); await page.evaluate(() => { for (const m of (window as unknown as Debug).bm.session!.state.mages) if (!m.dead) m.hp = 100; }); return false; }
    const s = await state(page), em = s?.story?.ember;
    if (em) { // leva as chamas: do forno mais próximo até ela
      if (!ember) { ember = true; await page.waitForTimeout(400); await page.screenshot({ path: info.outputPath('sem-fogo.png') }); }
      await page.evaluate(() => { const q = (window as unknown as Debug).bm.session!.state, e = q.story!.ember; if (!e) return; const m = q.mages[0]; m.hp = 100; if (!e.carry) e.carry = { from: 0, t: 200 }; Object.assign(m, { x: e.x + 20, y: e.y + 24 }); });
      await page.waitForTimeout(150); return false;
    }
    if (ember && !lit) { lit = true; await page.waitForTimeout(500); await page.screenshot({ path: info.outputPath('reacesa.png') }); }
    await page.evaluate(([half, low]) => { const q = (window as unknown as Debug).bm.session?.state, b = q?.sums.find((x) => x.s === 'bigorna'); if (!q || !b?.e) return; for (const m of q.mages) if (!m.dead) { m.hp = 100; m.mana = 200; } if (!half) b.hp = Math.min(b.hp, low); /* com 1 de vida, um golpe o mataria antes da cena da metade */ else b.hp = 1; Object.assign(q.mages[0], { x: b.x - 80, y: b.y + 30 }); }, [ember, FOES['bigorna']!.hp * 0.45] as const);
    await page.mouse.move(1100, 330); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up(); return page.getByTestId('to-map').isVisible();
  }, { timeout: 110_000 }).toBe(true);
  expect(ember).toBe(true); expect(lit).toBe(true); await page.getByTestId('to-map').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(3); await page.waitForTimeout(1200); await page.screenshot({ path: info.outputPath('mapa.png') });
  expect(errors).toEqual([]);
});

test('vulcão: quem já terminou revê todas as cenas pelo mapa', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3] })); });
  const errors = await open(page); await page.locator('[data-chapter="3"]').click(); await page.getByTestId('story-scenes').click();
  for (let i = 0; i < 6; i++) { await page.getByTestId('skip').click({ timeout: 30_000 }); await page.waitForTimeout(500); }
  await expect(page.locator('.mapa')).toBeVisible(); expect(errors).toEqual([]);
});

test('ruínas: a Ignara dá o lugar à Nívea, e o lago ergue três lembranças', async ({ page }, info) => {
  const errors = await enter(page, 'ruinas', 'cadeiras', 33, 37, false), at = DUNGEONS.ruinas.rooms.findIndex((r) => r.id === 'cadeiras');
  await expect(page.locator('.magos .mate')).toContainText('Ignara');
  await page.evaluate((i) => { const s = (window as unknown as Debug).bm.session!.state, st = s.story!; s.sums = []; s.zones = []; st.rooms[i] = 1; st.at = i; st.wave = 9; }, at);
  const cine = page.getByTestId('skip'), skip = async (): Promise<void> => { if (await cine.isVisible()) await cine.click({ timeout: 1000 }).catch(() => undefined); };
  await expect.poll(async () => { await skip(); return (await state(page))!.mages[1].kind; }, { timeout: 30_000 }).toBe('nivea');
  await expect(page.locator('.magos .mate')).toContainText('Nívea');
  await expect.poll(async () => { await skip(); return page.locator('.oferta.on').isVisible(); }, { timeout: 30_000 }).toBe(true);
  await expect.poll(async () => (await state(page))!.story!.offer?.[0]?.v).toBe(0);
  await page.evaluate(() => { const s = (window as unknown as Debug).bm.session!.state, o = s.story!.offer![0]!; Object.assign(s.mages[0], { x: o.x, y: o.y + 54 }); });
  await expect(page.locator('.oferta')).toContainText('Fique ao lado do bloco'); await page.screenshot({ path: info.outputPath('lembrancas.png') });
  await page.keyboard.press('Tab'); await expect(page.locator('.magos .conduz')).toContainText('Nívea'); expect(errors).toEqual([]);
});

test('ruínas: o Quebra-Gelo leva o Necromante, o inverno o devolve, e a vitória liberta a Nívea no x1', async ({ page }, info) => {
  const errors = await enter(page, 'ruinas', 'lago', 60, 62); await expect(page.locator('.chefe')).toBeVisible({ timeout: 30_000 });
  const cine = page.getByTestId('skip'); let sunk = false, winter = false, n = 0;
  await expect.poll(async () => {
    if (await cine.isVisible()) { await cine.click({ timeout: 1000 }).catch(() => undefined); return false; }
    const s = await state(page), st = s?.story;
    if (st?.sunk && !sunk) { sunk = true; expect(st.lead).toBe(1); await expect(page.locator('.magos .conduz')).toContainText('Nívea'); await page.waitForTimeout(500); await page.screenshot({ path: info.outputPath('sozinha.png') }); }
    if (st?.winter && !winter) { winter = true; expect(st.away).toBe(false); await page.waitForTimeout(600); await page.screenshot({ path: info.outputPath('inverno.png') }); }
    if (n < 6) { await page.waitForTimeout(700); await page.screenshot({ path: info.outputPath(`navio-${n++}.png`) }); }
    await page.evaluate(() => { const q = (window as unknown as Debug).bm.session?.state, b = q?.sums.find((x) => x.s === 'quebra_gelo'); if (!q || !b?.e) return; for (const m of q.mages) if (!m.dead) { m.hp = 100; m.mana = 200; } b.hp = Math.min(b.hp, b.e.phase === 1 ? 652 : b.e.phase === 2 ? 327 : 1); const me = q.mages[q.story!.lead]; if (me) Object.assign(me, { x: b.x - 110, y: b.y + 30 }); });
    await page.mouse.move(1100, 330); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up(); return page.getByTestId('to-map').isVisible();
  }, { timeout: 110_000 }).toBe(true);
  expect(sunk).toBe(true); expect(winter).toBe(true); await page.getByTestId('to-map').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(4); await page.waitForTimeout(1200); await page.screenshot({ path: info.outputPath('mapa.png') });
  expect(errors).toEqual([]);
});

test('ruínas: quem já terminou revê todas as cenas pelo mapa', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4] })); });
  const errors = await open(page); await page.locator('[data-chapter="4"]').click(); await page.getByTestId('story-scenes').click();
  for (let i = 0; i < 6; i++) { await page.getByTestId('skip').click({ timeout: 30_000 }); await page.waitForTimeout(500); }
  await expect(page.locator('.mapa')).toBeVisible(); expect(errors).toEqual([]);
});

test('torre: a Nívea fica com a água, o Voltaire desce, e três lâmpadas trazem perguntas', async ({ page }, info) => {
  const errors = await enter(page, 'torre', 'pararaios', 37, 76, false), at = DUNGEONS.torre.rooms.findIndex((r) => r.id === 'pararaios');
  await expect(page.locator('.magos .mate')).toContainText('Nívea'); await page.screenshot({ path: info.outputPath('para-raios.png') });
  const cine = page.getByTestId('skip'), skip = async (): Promise<void> => { if (await cine.isVisible()) await cine.click({ timeout: 1000 }).catch(() => undefined); };
  await expect.poll(async () => { await skip(); return !(await cine.isVisible()) && (await state(page))!.story!.at; }, { timeout: 15_000 }).toBe(at); await page.waitForTimeout(700); await page.screenshot({ path: info.outputPath('sala.png') });
  await page.evaluate((i) => { const s = (window as unknown as Debug).bm.session!.state, st = s.story!; s.sums = []; s.zones = []; st.rooms[i] = 1; st.at = i; st.wave = 9; }, at);
  await expect.poll(async () => { await skip(); return (await state(page))!.mages[1].kind; }, { timeout: 30_000 }).toBe('voltaire');
  await expect(page.locator('.magos .mate')).toContainText('Voltaire');
  await expect.poll(async () => { await skip(); return page.locator('.oferta.on').isVisible(); }, { timeout: 30_000 }).toBe(true);
  await expect.poll(async () => (await state(page))!.story!.offer?.[0]?.v).toBe(0);
  await page.evaluate(() => { const s = (window as unknown as Debug).bm.session!.state, o = s.story!.offer![0]!; Object.assign(s.mages[0], { x: o.x, y: o.y + 54 }); });
  await expect(page.locator('.oferta')).toContainText('Fique embaixo da lâmpada'); await page.screenshot({ path: info.outputPath('lampadas.png') }); expect(errors).toEqual([]);
});

test('torre: o Dínamo perde a luz, o oitavo raio chega, e a vitória liberta o Voltaire no x1', async ({ page }, info) => {
  const errors = await enter(page, 'torre', 'topo', 34, 20); await expect(page.locator('.chefe')).toBeVisible({ timeout: 30_000 });
  const cine = page.getByTestId('skip'); let dark = 0, last = false, n = 0;
  await expect.poll(async () => {
    if (await cine.isVisible()) { await cine.click({ timeout: 1000 }).catch(() => undefined); return false; }
    const st = (await state(page))?.story;
    if (st?.dark && dark < 5) { await page.waitForTimeout(600); await page.screenshot({ path: info.outputPath(`escuro-${dark++}.png`) }); }
    if (st?.eighth && !last) { last = true; await page.waitForTimeout(600); await page.screenshot({ path: info.outputPath('oitavo.png') }); }
    if (n < 6) { await page.waitForTimeout(700); await page.screenshot({ path: info.outputPath(`dinamo-${n++}.png`) }); }
    await page.evaluate((busy) => { const q = (window as unknown as Debug).bm.session?.state, b = q?.sums.find((x) => x.s === 'dinamo'); if (!q || !b?.e) return; for (const m of q.mages) if (!m.dead) { m.hp = 100; m.mana = 200; } if (busy) return; b.e.stuck = 60; b.hp = Math.min(b.hp, b.e.phase === 1 ? 1052 : b.e.phase === 2 ? 527 : 1); const me = q.mages[q.story!.lead]; if (me) Object.assign(me, { x: b.x - 110, y: b.y + 30 }); }, n < 6 || (!!st?.dark && dark < 5));
    await page.mouse.move(1100, 330); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up(); return page.getByTestId('to-map').isVisible();
  }, { timeout: 110_000 }).toBe(true);
  expect(dark).toBeGreaterThan(0); expect(last).toBe(true); await page.getByTestId('to-map').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(5); await page.waitForTimeout(1200); await page.screenshot({ path: info.outputPath('mapa.png') });
  expect(errors).toEqual([]);
});

test('torre: quem já terminou revê as sete cenas pelo mapa', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5] })); });
  const errors = await open(page); await page.locator('[data-chapter="5"]').click(); await page.getByTestId('story-scenes').click();
  for (let i = 0; i < 7; i++) { await page.getByTestId('skip').click({ timeout: 30_000 }); await page.waitForTimeout(500); }
  await expect(page.locator('.mapa')).toBeVisible(); expect(errors).toEqual([]);
});

test('relógio: a sirene põe um eco na sala, a Crona entra no lugar do Voltaire, e três relógios se abrem', async ({ page }, info) => {
  const errors = await enter(page, 'relogio', 'pendulo', 73, 97, false), at = DUNGEONS.relogio.rooms.findIndex((r) => r.id === 'pendulo');
  await expect(page.locator('.magos .mate')).toContainText('Voltaire');
  const cine = page.getByTestId('skip'), skip = async (): Promise<void> => { if (await cine.isVisible()) await cine.click({ timeout: 1000 }).catch(() => undefined); };
  await expect.poll(async () => { await skip(); return !(await cine.isVisible()) && (await state(page))!.story!.at; }, { timeout: 15_000 }).toBe(at);
  await expect(page.locator('.turno')).toBeVisible(); await page.mouse.move(900, 300); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
  await page.evaluate(() => { const s = (window as unknown as Debug).bm.session!.state, t = s.story!.turn!; for (const m of s.mages) m.hp = 100; t.t = t.len - 40; });
  await expect(page.locator('.turno')).toHaveClass(/acaba/); await expect.poll(async () => (await state(page))!.sums.some((x) => x.tp !== undefined), { timeout: 10_000 }).toBe(true); await page.screenshot({ path: info.outputPath('eco.png') });
  await page.evaluate((i) => { const s = (window as unknown as Debug).bm.session!.state, st = s.story!; s.sums = []; s.zones = []; st.rooms[i] = 1; st.at = i; st.wave = 9; }, at);
  await expect.poll(async () => { await skip(); return (await state(page))!.mages[1].kind; }, { timeout: 30_000 }).toBe('cronos');
  await expect(page.locator('.magos .mate')).toContainText('Crona');
  await expect.poll(async () => { await skip(); return page.locator('.oferta.on').isVisible(); }, { timeout: 30_000 }).toBe(true);
  await expect.poll(async () => (await state(page))!.story!.offer?.[0]?.v).toBe(0);
  await page.evaluate(() => { const s = (window as unknown as Debug).bm.session!.state, o = s.story!.offer![0]!; Object.assign(s.mages[0], { x: o.x, y: o.y + 54 }); });
  await expect(page.locator('.oferta')).toContainText('Fique ao lado do relógio'); await page.screenshot({ path: info.outputPath('relogios.png') }); expect(errors).toEqual([]);
});

test('relógio: a barra do Cronômetro enche uma vez, o pêndulo quebra, e as duas alavancas libertam a Crona no x1', async ({ page }, info) => {
  const errors = await enter(page, 'relogio', 'mostrador', 51, 20); await expect(page.locator('.chefe')).toContainText('O Cronômetro', { timeout: 30_000 });
  const cine = page.getByTestId('skip'), parts = new Set<number>(), levers = MAPS[dungeonMap('relogio')].objects.filter((o) => o.k === 'lever' && o.y < 25 * TILE).map(({ x, y }) => ({ x, y: y + 8 })); let exit = false;
  await expect.poll(async () => {
    if (await cine.isVisible()) { await cine.click({ timeout: 1000 }).catch(() => undefined); return false; }
    const clock = (await state(page))?.story?.clock;
    if (clock && !parts.has(clock.part)) { parts.add(clock.part); await page.waitForTimeout(700); await page.screenshot({ path: info.outputPath(`cronometro-${clock.part}.png`) }); }
    if (clock?.exit && !exit) { exit = true; await page.waitForTimeout(500); await page.screenshot({ path: info.outputPath('sair.png') }); }
    if (parts.size) await page.evaluate(() => {
      const s = (window as unknown as Debug).bm.session?.state, b = s?.sums.find((x) => x.s === 'cronometro'); if (!s || !b?.e) return;
      for (const m of s.mages) if (!m.dead) { m.hp = 100; m.mana = 200; }
      b.hp = Math.min(b.hp, (s.story!.clock?.part ?? 1) < 3 ? 1 + b.hp / 2 : 1); Object.assign(s.mages[s.story!.lead]!, { x: b.x - 90, y: b.y + 70 });
    });
    if (exit) await page.evaluate((at) => { const s = (window as unknown as Debug).bm.session?.state; if (s) Object.assign(s.mages[s.story!.lead]!, at[s.story!.lead]); }, levers).then(() => page.waitForTimeout(250)).then(() => page.keyboard.press('Tab')); // cada alavanca quer um mago
    await page.mouse.move(760, 250); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up(); return page.getByTestId('to-map').isVisible();
  }, { timeout: 110_000 }).toBe(true);
  expect([...parts]).toEqual([1, 2, 3]); expect(exit).toBe(true); await page.getByTestId('to-map').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(6); expect(errors).toEqual([]);
});

test('relógio: na casa das engrenagens, a dica leva passo a passo até as placas descerem', async ({ page }, info) => {
  const errors = await enter(page, 'relogio', 'engrenagens', 83, 37), at = DUNGEONS.relogio.rooms.findIndex((r) => r.id === 'engrenagens'), gear = MAPS[dungeonMap('relogio')].objects.filter((o) => o.k === 'gear')[2]!, hud = page.locator('.historia');
  await expect.poll(async () => (await state(page))!.story!.at, { timeout: 15_000 }).toBe(at);
  await page.evaluate(([x, y]) => { const s = (window as unknown as Debug).bm.session!.state; s.sums = []; s.zones = []; s.story!.wave = 9; s.mages.forEach((m, k) => Object.assign(m, { x: x! + k * 40 - 20, y: y! + 100, hp: 100, mana: 200 })); }, [gear.x, gear.y]);
  await expect(hud).toContainText('Chame os esqueletos do Necromante'); await page.mouse.move(640, 170); await page.keyboard.press('q');
  await expect(hud).toContainText('troque para a Crona'); await page.keyboard.press('Tab'); await expect(hud).toContainText('Lance a Bolha do Tempo'); await page.screenshot({ path: info.outputPath('engrenagens.png') });
  await page.evaluate(() => { const m = (window as unknown as Debug).bm.session!.state.mages[1]; m.cd = [0, 0, 0, 0, 0]; m.mana = 200; }); await page.keyboard.press('e');
  await expect.poll(async () => !!(await state(page))!.story!.offer, { timeout: 15_000 }).toBe(true); expect(errors).toEqual([]);
});

test('relógio: quem já terminou revê as cenas pelo mapa', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5, 6] })); });
  const errors = await open(page); await page.locator('[data-chapter="6"]').click(); await page.getByTestId('story-scenes').click();
  await expect.poll(async () => { const s = page.getByTestId('skip'); if (await s.isVisible()) await s.click({ timeout: 1000 }).catch(() => undefined); return page.locator('.mapa').isVisible(); }, { timeout: 60_000, intervals: [500] }).toBe(true); expect(errors).toEqual([]);
});

test('parque: a Amora sai da casinha, e na feira o guarda da porta e três frascos esperam por ela', async ({ page }, info) => {
  const errors = await enter(page, 'parque', 'casinha', 24, 47, false), index = (id: string): number => DUNGEONS.parque.rooms.findIndex((r) => r.id === id), fair = DUNGEONS.parque.rooms[index('feira')]!.rect;
  const cine = page.getByTestId('skip'), skip = async (): Promise<void> => { if (await cine.isVisible()) await cine.click({ timeout: 1000 }).catch(() => undefined); };
  const clear = (i: number): Promise<void> => page.evaluate((at) => { const s = (window as unknown as Debug).bm.session!.state, st = s.story!; s.sums = []; s.zones = []; st.wave = 9; for (const m of s.mages) m.hp = 100; st.at = at; }, i);
  await expect.poll(async () => { await skip(); return (await state(page))!.story!.at; }, { timeout: 15_000 }).toBe(index('casinha')); await clear(index('casinha'));
  await expect.poll(async () => { await skip(); return (await state(page))!.story!.duo; }, { timeout: 30_000 }).toBe(true); await expect(page.locator('.magos .mate')).toContainText('Amora');
  await page.evaluate(([at, x, y]) => { const s = (window as unknown as Debug).bm.session!.state, st = s.story!; st.at = -1; st.wave = 0; delete st.door; st.rooms = st.rooms.map((v, i) => (i < at! ? 2 : v)); for (const m of s.mages) Object.assign(m, { x, y }); }, [index('feira'), (fair[0] + 12) * TILE, (fair[1] + 13) * TILE]);
  await expect.poll(async () => { await skip(); return (await state(page))!.story!.at; }, { timeout: 15_000 }).toBe(index('feira')); await clear(index('feira'));
  await expect.poll(async () => { await skip(); return (await state(page))!.story!.door; }, { timeout: 15_000 }).toBe(true); await page.waitForTimeout(600); await page.screenshot({ path: info.outputPath('guarda.png') });
  const keeper = MAPS[dungeonMap('parque')].objects.findIndex((o) => o.k === 'keeper' && o.x > fair[0] * TILE && o.y > fair[1] * TILE && o.y < (fair[1] + fair[3]) * TILE);
  await page.evaluate((i) => { (window as unknown as Debug).bm.session!.state.obj[i]!.v = 3; }, keeper);
  await expect.poll(async () => { await skip(); return page.locator('.oferta.on').isVisible(); }, { timeout: 30_000 }).toBe(true); await expect.poll(async () => (await state(page))!.story!.offer?.[0]?.v).toBe(0);
  await page.evaluate(() => { const s = (window as unknown as Debug).bm.session!.state, o = s.story!.offer![0]!; Object.assign(s.mages[0], { x: o.x, y: o.y + 54 }); });
  await expect(page.locator('.oferta')).toContainText('Fique ao lado do frasco'); await page.screenshot({ path: info.outputPath('frascos.png') }); expect(errors).toEqual([]);
});

test('parque: o Ursão perde as cartas na metade, apaga, e o abraço liberta a Amora no x1', async ({ page }, info) => {
  const errors = await enter(page, 'parque', 'ursao', 57, 84); await expect(page.locator('.chefe')).toContainText('O Ursão', { timeout: 30_000 });
  const cine = page.getByTestId('skip'), parts = new Set<number>(); let hugs = 0;
  await expect.poll(async () => {
    if (await cine.isVisible()) {
      const st = (await state(page))?.story; if (st?.hug?.part === 3) { expect(st.over, 'a cena do abraço espera o abraço').toBe('vitoria'); await page.waitForTimeout(300); await page.screenshot({ path: info.outputPath(`cena-${++hugs}.png`) }); }
      await cine.click({ timeout: 1000 }).catch(() => undefined); return false;
    }
    const part = (await state(page))?.story?.hug?.part;
    if (part && !parts.has(part)) { parts.add(part); await page.waitForTimeout(700); await page.screenshot({ path: info.outputPath(`ursao-${part}.png`) }); }
    if (parts.size) await page.evaluate(() => {
      const s = (window as unknown as Debug).bm.session?.state, b = s?.sums.find((x) => x.s === 'ursao'); if (!s || !b?.e) return;
      for (const m of s.mages) if (!m.dead) m.hp = 100;
      if (s.story!.hug!.part < 3) b.hp = 1; else Object.assign(s.mages[s.story!.lead]!, { x: b.x, y: b.y + 40 });
    });
    return page.getByTestId('to-map').isVisible();
  }, { timeout: 110_000 }).toBe(true);
  expect([...parts]).toEqual([1, 2, 3]); expect(hugs, 'a cena do abraço e o fim').toBeGreaterThan(1); await page.getByTestId('to-map').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(7); expect(errors).toEqual([]);
});

test('parque: quem já terminou revê as cenas pelo mapa, e a estante da Amora se abre', async ({ page }, info) => {
  await page.addInitScript(() => { localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5, 6, 7], frag: 200 })); });
  const errors = await open(page); await page.locator('[data-chapter="7"]').click(); await page.waitForTimeout(900); await page.screenshot({ path: info.outputPath('mapa.png') }); await page.getByTestId('story-scenes').click();
  await expect.poll(async () => { const s = page.getByTestId('skip'); if (await s.isVisible()) await s.click({ timeout: 1000 }).catch(() => undefined); return page.locator('.mapa').isVisible(); }, { timeout: 60_000, intervals: [500] }).toBe(true); expect(errors).toEqual([]);
});

test('gramado: no mesmo aparelho, o controle responde a pergunta e joga com o Barão; o fim abre o gramado no x1', async ({ page }, info) => {
  await withPads(page); const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  const save = { x: 2200, y: 900, known: [0, 1, 2, 3, 4], relics: [], rooms: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0], lit: [], gone: [], frag: 0, uc: 0, duel: true };
  await page.addInitScript((run) => { if (!localStorage.getItem('bm:historia')) localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5, 6, 7], run })); }, { plan: 2, dungeon: 'gramado', save });
  await page.goto('/?debug'); await page.getByTestId('story').click(); await page.getByTestId('story-go').click(); await expect(page.locator('.placar')).toBeVisible({ timeout: 30_000 });
  // Sem segunda pessoa não há pergunta. Com ela, a pergunta vem na tentativa seguinte.
  await expect(page.getByTestId('ask-yes')).toHaveCount(0); const pad = await new FakePad(page, 0, 'ps4').plug(); await page.keyboard.press('KeyD'); await pad.tap('south'); await expect(page.getByTestId('guest-in')).toBeVisible(); await page.waitForTimeout(600); await pad.tap('south');
  await page.evaluate(() => { const s = (window as unknown as Debug).bm.session!.state; s.story!.lawn!.duel!.score = [0, 4]; s.mages[0].hp = 20; s.mages[0].x = s.mages[1].x - 60; s.mages[0].y = s.mages[1].y; });
  await page.getByTestId('retry').click({ timeout: 60_000 }); await expect(page.getByTestId('ask-yes')).toBeVisible(); await page.screenshot({ path: info.outputPath('pergunta-local.png') }); await page.waitForTimeout(800); await pad.tap('south', 'south'); // depois do mouse, o primeiro toque só acende o foco
  await expect(page.getByTestId('ask-yes')).toHaveCount(0); await expect.poll(async () => (await state(page))!.story!.lawn!.duel!.human).toBe(true);
  const a = (await state(page))!; await pad.set([], [-1, 0]); await page.waitForTimeout(600); await pad.set([]); const b = (await state(page))!; expect(a.mages[1].x - b.mages[1].x).toBeGreaterThan(40); expect(Math.abs(b.mages[0].x - a.mages[0].x)).toBeLessThan(3);
  await page.screenshot({ path: info.outputPath('barao-local.png') });
  // Direto ao cais: a cena do fim tem três partes, e pular leva de uma à outra.
  await page.evaluate(() => { const s = (window as unknown as Debug).bm.session!.state, l = s.story!.lawn!; l.stage = 'volta'; l.walk = { lit: 1, idle: 0 }; });
  const quay = LAWN.quay; await page.evaluate((q) => { for (const m of (window as unknown as Debug).bm.session!.state.mages) { m.x = q.x; m.y = q.y; } }, quay);
  const skip = page.getByTestId('skip'); for (let i = 0; i < 3; i++) { await skip.click({ timeout: 20_000 }); await page.waitForTimeout(200); if (i < 2) await expect(page.locator('.cine')).toBeVisible(); }
  await expect(page.getByTestId('once-more')).toBeVisible(); await page.screenshot({ path: info.outputPath('ultimo.png') }); await page.getByTestId('once-more').click();
  await expect(page.locator('.screen')).toContainText('Jogador', { timeout: 15_000 }); await page.screenshot({ path: info.outputPath('lugares.png') }); expect(errors).toEqual([]);
});
