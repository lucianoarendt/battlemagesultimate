import { type Browser, expect, test } from '@playwright/test';
import { Autopilot } from '../packages/sim/test/autopilot.ts';
import { BOONS, DUNGEONS, type Input, MAPS, type MatchState, TILE, dungeonMap } from '../packages/sim/src/index.ts';
import { Player } from './player.ts';

const ASSIST = 'KeyQ';
const story = async (p: Player) => { const v = await p.see(); return v?.s.story ? { ...v.s.story, viewer: v.viewer, tick: v.s.tick, mages: v.s.mages } : null; };
const skip = async (p: Player): Promise<void> => { await expect(p.page.locator('.cine')).toBeVisible({ timeout: 30_000 }); await p.page.getByTestId('skip').click(); };
/** Passa todas as cenas que aparecerem até o jogo andar. */
const rolling = async (...all: Player[]): Promise<void> => {
  let from = Infinity; // cair recomeça a contagem
  await expect.poll(async () => { for (const p of all) for (const id of ['skip', 'retry']) if (await p.page.getByTestId(id).count()) await p.page.getByTestId(id).click({ timeout: 300 }).catch(() => undefined); const t = (await story(all[0]!))?.tick ?? 0; from = Math.min(from, t); return t - from; }, { timeout: 40_000 }).toBeGreaterThan(20);
};
// Uma partida esquecida aberta segue rodando e atrasa os testes seguintes.
test.afterEach(async ({ browser }) => { await Promise.all(browser.contexts().map((c) => c.close())); });

/** Ana abre a sala pelo mapa da história; Beto entra pelo link, sem nenhum capítulo vencido. */
async function room(browser: Browser, chapter: number, done: number[], seed?: object, lag = 0): Promise<[Player, Player, string]> {
  const a = await Player.open(browser, 1, '/', done), b = await Player.open(browser, 2, '/', []);
  if (lag) for (const p of [a, b]) { p.lag(lag); await p.page.setViewportSize({ width: 800, height: 450 }); } // tela menor: a luta com o chefe é longa
  await a.page.addInitScript(() => { const t = setInterval(() => { const w = window as unknown as { bm?: { controls: { solo: unknown } }; hand?: unknown }; if (!w.bm) return; clearInterval(t); const solo = w.bm.controls.solo as (x: unknown) => unknown; w.bm.controls.solo = (x: unknown) => w.hand ?? solo(x); }, 5); });
  if (seed) { await a.page.evaluate((s) => localStorage.setItem('bm:historia', JSON.stringify(s)), seed); await a.page.reload(); }
  await a.page.locator('#nome').fill('Ana'); await b.page.locator('#nome').fill('Beto');
  await a.page.getByTestId('story').click(); await a.page.locator(`[data-chapter="${chapter}"]`).click(); await a.page.getByTestId('story-online').click();
  const code = (await a.page.getByTestId('code').textContent({ timeout: 15_000 }))!; expect(code).toMatch(/^[A-Z2-9]{5}$/);
  return [a, b, code];
}

test('dupla online: sala, abertura juntos, cada um com um mago, pausa, queda e volta', async ({ browser }, info) => {
  const [a, b, code] = await room(browser, 3, [1, 2]);
  await expect(a.page.getByTestId('room-begin')).toHaveText('Começar sem esperar'); await expect(a.page.getByText('Quem entra joga com o Roberson e, depois do resgate, com a Ignara.')).toBeVisible();
  await b.page.goto(`/?sala=${code}`); await expect(b.page.getByRole('heading', { name: 'O Vulcão' })).toBeVisible(); await expect(b.page.getByTestId('room-begin')).toBeHidden();
  await expect(a.page.getByTestId('room-begin')).toHaveText('Começar'); await expect(a.page.getByText('Beto está na sala.')).toBeVisible();
  await a.page.screenshot({ path: info.outputPath('sala-ana.png') }); await b.page.screenshot({ path: info.outputPath('sala-beto.png') });
  await a.page.getByTestId('room-begin').click();

  // A abertura toca nos dois. Quem termina antes espera.
  await skip(a); await skip(a).catch(() => undefined); await expect(b.page.locator('.cine')).toBeVisible();
  await expect(a.page.getByText('Esperando Beto…')).toBeVisible({ timeout: 20_000 }); expect((await story(a))!.tick).toBeLessThan(3);
  await rolling(a, b); await expect(a.page.getByText('Esperando Beto…')).toBeHidden();
  expect((await story(a))!.viewer).toBe(0); expect((await story(b))!.viewer).toBe(1); await expect.poll(async () => (await story(a))!.coop).toBe(true);

  // Cada um anda com o seu, e o outro vê.
  for (const [me, he, i] of [[a, b, 0], [b, a, 1]] as const) {
    const was = (await story(he))!.mages[i]; await me.page.keyboard.down('KeyD'); await expect.poll(async () => { const m = (await story(he))!.mages[i]; return Math.hypot(m.x - was.x, m.y - was.y); }).toBeGreaterThan(25); await me.page.keyboard.up('KeyD');
  }
  await a.page.screenshot({ path: info.outputPath('ana.png') }); await b.page.screenshot({ path: info.outputPath('beto.png') });

  // A pausa de um para os dois.
  await b.page.keyboard.press('Escape'); await expect(a.page.getByText('Esperando Beto…')).toBeVisible(); await a.page.waitForTimeout(300); const t = (await story(a))!.tick; await a.page.waitForTimeout(700); expect((await story(a))!.tick).toBe(t);
  await b.page.keyboard.press('Escape'); await expect.poll(async () => (await story(a))!.tick).toBeGreaterThan(t + 10);

  // A troca passa os magos entre as pessoas.
  await b.page.keyboard.press('KeyX'); await expect.poll(async () => [(await story(a))!.viewer, (await story(b))!.viewer]).toEqual([1, 0]);

  // A rede do Beto cai: a Ana segue, com a IA no lugar dele. Na volta, cada um conduz um mago.
  await b.cut(); await expect(a.page.getByText('Beto saiu')).toBeVisible(); await expect.poll(async () => (await story(a))!.coop).toBe(false); await rolling(a);
  b.up(); await expect(a.page.getByText('Beto entrou')).toBeVisible({ timeout: 20_000 }); await rolling(a, b); await expect.poll(async () => (await story(a))!.coop).toBe(true);
  const apart = async (): Promise<boolean> => { const [x, y] = [await story(a), await story(b)]; return !!x && !!y && x.viewer !== y.viewer; }; await expect.poll(apart).toBe(true);
  await b.page.reload(); await expect.poll(apart, { timeout: 30_000 }).toBe(true); // recarregar a página também volta para a dungeon

  // Sair de vez também não acaba com a partida da Ana.
  await rolling(a, b); await b.page.keyboard.press('Escape'); await b.page.getByTestId('leave').click(); await expect(b.page.getByTestId('story')).toBeVisible(); await rolling(a);
  expect([...a.errors, ...b.errors]).toEqual([]);
});

test('dupla online: começa sozinho, o amigo entra no meio como a Vela, e os dois caem e tentam de novo', async ({ browser }, info) => {
  const [a, b, code] = await room(browser, 2, [1]); await a.page.getByTestId('room-begin').click(); await rolling(a);
  await b.page.goto(`/?sala=${code}`); await expect(b.page.getByText('Depois do resgate, é a vez de jogar com o Roberson.')).toBeVisible({ timeout: 40_000 });
  expect((await story(b))!.viewer).toBe(0); await expect(a.page.locator('.cine')).toHaveCount(0); await b.page.screenshot({ path: info.outputPath('vela-floresta.png') });
  // Parada no meio dos inimigos, a Ana cai.
  await expect.poll(async () => { for (const p of [a, b]) await p.page.getByTestId('skip').click({ timeout: 100 }).catch(() => undefined); return a.page.locator('.queda').isVisible(); }, { timeout: 90_000 }).toBe(true);
  await expect(b.page.locator('.queda')).toBeVisible(); await b.page.getByTestId('retry').click();
  for (const p of [a, b]) { await expect(p.page.locator('.queda')).toHaveCount(0); await expect.poll(async () => (await story(p))?.over).toBe(''); } await rolling(a, b);
  expect([...a.errors, ...b.errors]).toEqual([]);
});

test('dupla online: na Cripta, quem entra é a Vela, que voa, solta fagulhas e ampara o Necromante', async ({ browser }, info) => {
  const [a, b, code] = await room(browser, 1, []); await expect(a.page.getByText('Quem entra é a Vela, a alma que velou o Necromante por mil anos. Ela ajuda só um pouco.')).toBeVisible();
  await b.page.goto(`/?sala=${code}`); await expect(a.page.getByText('Beto está na sala.')).toBeVisible(); await a.page.screenshot({ path: info.outputPath('sala-cripta.png') });
  await b.page.setViewportSize({ width: 740, height: 360 }); await b.page.screenshot({ path: info.outputPath('sala-celular.png') }); await b.page.setViewportSize({ width: 1280, height: 720 });
  await a.page.getByTestId('room-begin').click(); await rolling(a, b); await expect(b.page.getByText('Você é a Vela: voa, e nada a acerta.')).toBeVisible();
  const flame = async (p: Player) => (await story(p))!.wisp!, x = (await flame(a)).x; await b.page.keyboard.down('KeyD'); await expect.poll(async () => (await flame(a)).x).toBeGreaterThan(x + 30); await b.page.keyboard.up('KeyD');
  await b.page.screenshot({ path: info.outputPath('cripta-beto.png') }); await a.page.screenshot({ path: info.outputPath('cripta-ana.png') });
  const spent = async (p: Player): Promise<number> => (await flame(p)).guard; // o escudo pode sumir num golpe antes de ser visto; a espera até o próximo, não
  await b.page.keyboard.down('KeyA'); await expect.poll(async () => Math.abs((await flame(b)).x - (await story(b))!.mages[0].x)).toBeLessThan(40); await b.page.keyboard.up('KeyA');
  await b.page.locator('.abilities.vela').waitFor(); await b.page.keyboard.press(ASSIST, { delay: 120 }); await expect.poll(() => spent(a)).toBeGreaterThan(0); await a.page.waitForTimeout(250); await a.page.screenshot({ path: info.outputPath('amparo-ana.png') }); await b.page.screenshot({ path: info.outputPath('amparo-beto.png') });
  // Sem o Beto, a Vela some, e a Ana segue sozinha.
  await b.cut(); await expect.poll(async () => (await story(a))!.wisp).toBeUndefined(); b.up(); await expect.poll(async () => { await b.page.getByTestId('skip').click({ timeout: 100 }).catch(() => undefined); return !!(await story(a))!.wisp; }, { timeout: 30_000 }).toBe(true);
  expect([...a.errors, ...b.errors]).toEqual([]);
});

test('dupla online: da fogueira, e cada navegador guarda só o que é seu', async ({ browser }) => {
  const { rooms } = DUNGEONS.floresta, map = MAPS[dungeonMap('floresta')], pick = (...k: string[]): number[] => map.objects.flatMap((o, i) => (k.includes(o.k) ? [i] : [])), till = rooms.findIndex((r) => r.id === 'margem');
  const save = { x: 26.5 * TILE, y: 35.5 * TILE, known: [0, 1, 2, 3, 4], relics: ['lanterna'], rooms: rooms.map((_, i) => (i < till ? 2 : 0)), lit: pick('fire'), gone: pick('cage', 'letter', 'sprout'), frag: 4, uc: 0, duo: true };
  const [a, b, code] = await room(browser, 2, [1], { done: [1], run: { plan: 2, dungeon: 'floresta', save } });
  await expect(a.page.getByRole('button', { name: 'Da fogueira' })).toHaveAttribute('aria-pressed', 'true');
  await b.page.goto(`/?sala=${code}`); await expect(a.page.getByText('Beto está na sala.')).toBeVisible(); await a.page.getByTestId('room-begin').click(); await rolling(a, b);
  expect((await story(b))!.viewer).toBe(1); expect((await story(b))!.relics).toEqual(['lanterna']);
  const kept = (p: Player): Promise<{ run: unknown }> => p.page.evaluate(() => JSON.parse(localStorage.getItem('bm:historia') ?? '{}') as { run: unknown }); expect((await kept(a)).run).toBeTruthy(); expect((await kept(b)).run ?? null).toBeNull();
  expect([...a.errors, ...b.errors]).toEqual([]);
});

test('dupla online com atraso de rede: vencem o chefe, os dois guardam o capítulo e seguem juntos para o próximo', async ({ browser }, info) => {
  const { rooms } = DUNGEONS.floresta, map = MAPS[dungeonMap('floresta')], pick = (...k: string[]): number[] => map.objects.flatMap((o, i) => (k.includes(o.k) ? [i] : [])), [c, r, w, hh] = rooms.at(-1)!.rect;
  const save = { x: (c + w / 2) * TILE, y: (r + hh - 3) * TILE, known: [0, 1, 2, 3, 4], relics: ['lanterna', 'colheita'], rooms: rooms.map((_, i) => (i < rooms.length - 1 ? 2 : 0)), lit: pick('fire'), gone: pick('cage', 'letter', 'sprout'), frag: 4, uc: 100, duo: true };
  const [a, b, code] = await room(browser, 2, [1], { done: [1], frag: 4, boons: Object.fromEntries(Object.values(BOONS).filter((x) => !x.shelf).map((x) => [x.id, x.costs.length])), run: { plan: 2, dungeon: 'floresta', save } }, 70);
  await a.page.getByTestId('room-begin').click(); await rolling(a);
  // A Ana joga com o piloto dos testes, e a IA com o outro mago. O Beto entra no meio da luta, a rede dele cai perto do fim e só volta depois do golpe final: o fim do capítulo é dele também.
  const pilot = new Autopilot(3, 0.05, 5), drive = (i: Input): Promise<void> => a.page.evaluate((x) => { (window as unknown as { hand: Input }).hand = x; }, i);
  let came = false, joined = false, gone = false;
  await expect.poll(async () => {
    const s = (await a.see())?.s as MatchState | undefined; if (await a.page.locator('.cine').count()) { await a.page.getByTestId('skip').click({ timeout: 500 }).catch(() => undefined); return ''; }
    if (await a.page.locator('.queda').count()) { await a.page.getByTestId('retry').click({ timeout: 500 }).catch(() => undefined); return ''; }
    const boss = s?.sums.find((x) => x.s === 'lenhador_mor');
    if (!came && boss?.e && boss.hp < 250) { came = true; void b.page.goto(`/?sala=${code}`).catch(() => undefined); }
    if (came && !joined && s?.story?.coop) { joined = true; await b.page.screenshot({ path: info.outputPath('chefe-beto.png') }); }
    if (joined && !gone && boss && boss.hp < 100) { // com mais de 45 s sem rede o jogo desiste de voltar
      gone = true; await b.cut();
    }
    if (await b.page.locator('.cine').count()) await b.page.getByTestId('skip').click({ timeout: 100 }).catch(() => undefined);
    if (s?.story && !s.story.over && s.story.rooms.some((r) => r !== 2)) { const i = pilot.input(s); await drive({ ...i, d: Math.round(Math.min(640, i.d)) }); }
    return s?.story?.over ?? '';
  }, { timeout: 170_000, intervals: [30] }).toBe('vitoria'); expect(gone).toBe(true); b.up();
  for (const p of [a, b]) await expect.poll(async () => { await p.page.getByTestId('skip').click({ timeout: 200 }).catch(() => undefined); return p.page.getByTestId('to-room').isVisible(); }, { timeout: 40_000 }).toBe(true);
  await b.page.screenshot({ path: info.outputPath('fim-beto.png') });
  const kept = (p: Player): Promise<{ done: number[]; run: unknown }> => p.page.evaluate(() => JSON.parse(localStorage.getItem('bm:historia') ?? '{}') as { done: number[]; run: unknown });
  expect((await kept(a)).done).toEqual([1, 2]); expect((await kept(b)).done).toEqual([2]); expect((await kept(a)).run).toBeNull();
  // Quem volta primeiro à sala não tira o outro do fim.
  await a.page.getByTestId('to-room').click(); await expect(a.page.getByText('Beto ainda está vendo o fim do capítulo.')).toBeVisible(); await expect(b.page.getByTestId('to-room')).toBeVisible();
  await b.page.getByTestId('to-room').click(); await expect(a.page.getByText('Beto está na sala.')).toBeVisible();
  await a.page.screenshot({ path: info.outputPath('sala-depois.png') }); await a.page.locator('[data-pick=cap3]').click(); await expect(b.page.getByRole('heading', { name: 'O Vulcão' })).toBeVisible(); await a.page.getByTestId('room-begin').click(); await drive({ b: 0, a: 0, d: 0 }); await rolling(a, b); expect((await story(b))!.dungeon).toBe('vulcao');
  expect([...a.errors, ...b.errors]).toEqual([]);
});

test('dupla online no celular: entra pelo link, é a Vela na Cripta, e sair da tela pausa para os dois', async ({ browser }, info) => {
  const [a, b, code] = await room(browser, 1, []); await b.page.context().close();
  // O Beto abre o link com o aparelho em pé.
  const ctx = await browser.newContext({ hasTouch: true, isMobile: true, deviceScaleFactor: 2, viewport: { width: 412, height: 800 } }), p = await ctx.newPage(), errors: string[] = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => sessionStorage.setItem('bm:debug', '1')); await p.goto(`/?sala=${code}`); const game = p.frameLocator('#moldura'), inner = () => p.frames()[1]!;
  await expect(game.getByRole('heading', { name: 'A Cripta' })).toBeVisible({ timeout: 20_000 }); expect(new URL(p.url()).search).toBe(`?sala=${code}`); await p.screenshot({ path: info.outputPath('sala.png') });
  await a.page.getByTestId('room-begin').click();
  const s = (): Promise<MatchState> => inner().evaluate(() => (window as unknown as { bm: { inspect(): { s: MatchState } } }).bm.inspect().s);
  const skips = async (): Promise<void> => { if (await a.page.getByTestId('skip').count()) await a.page.getByTestId('skip').click({ timeout: 300 }).catch(() => undefined); if (await game.getByTestId('skip').count()) await game.getByTestId('skip').tap({ timeout: 300 }).catch(() => undefined); };
  await expect.poll(async () => { await skips(); return (await a.see())?.s.tick ?? 0; }, { timeout: 40_000 }).toBeGreaterThan(20); await expect.poll(async () => !!(await s()).story!.wisp).toBe(true);
  await expect(game.getByText('Você é a Vela')).toBeVisible(); await expect(game.locator('.tbtn.t1')).toBeVisible(); for (const n of [2, 3, 4]) await expect(game.locator(`.tbtn.t${n}`)).toBeHidden();
  const at = async (sel: string): Promise<{ x: number; y: number }> => { const r = (await game.locator(sel).first().boundingBox())!; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const t1 = await at('.tbtn.t1'), slot = await at('.abilities.vela .slot:nth-child(2)'); expect(Math.hypot(t1.x - slot.x, t1.y - slot.y)).toBeLessThan(3); await p.waitForTimeout(400); await p.screenshot({ path: info.outputPath('vela.png') });
  // Amparo com um toque, ainda perto do herói; depois voa para cima e solta fagulhas.
  await game.locator('.tbtn.t1').tap(); await expect.poll(async () => (await a.state()).story!.wisp!.guard).toBeGreaterThan(0);
  const cdp = await ctx.newCDPSession(p), touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: { x: number; y: number; id: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), from = { ...await at('.tzone'), id: 1 }, stick = { ...await at('.stick.aim'), id: 2 }, y = (await s()).story!.wisp!.y;
  await touch('touchStart', from, stick); await touch('touchMove', { ...from, x: from.x + 40 }, stick); await expect.poll(async () => (await a.state()).story!.wisp!.y).toBeLessThan(y - 30); await expect.poll(async () => (await a.state()).story!.wisp!.spark).toBeGreaterThan(0); await touch('touchEnd');
  // Ir para o fundo abre a pausa aqui, e a Ana espera.
  await inner().evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(game.locator('.options')).toBeVisible(); await expect(a.page.getByText('Esperando Mago…')).toBeVisible(); expect(await inner().evaluate(() => { const r = document.querySelector('.tbtn.t1')!.getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.touch'); })).toBe(false); const t = (await a.state()).tick; await p.goBack(); await expect.poll(async () => (await a.state()).tick).toBeGreaterThan(t + 10);
  expect([...a.errors, ...errors]).toEqual([]);
});

test('dupla online: no último duelo, o Beto escolhe jogar com o Barão, e os dois contam os mesmos acertos', async ({ browser }, info) => {
  const save = { x: 2200, y: 900, known: [0, 1, 2, 3, 4], relics: ['manto_antigo'], rooms: [...DUNGEONS.gramado.rooms.map((_, i, all) => (i < all.length - 1 ? 2 : 0))], lit: [], gone: [], frag: 0, uc: 0, duel: true };
  const [a, b, code] = await room(browser, 8, [1, 2, 3, 4, 5, 6, 7], { done: [1, 2, 3, 4, 5, 6, 7], run: { plan: 2, dungeon: 'gramado', save } });
  await b.page.goto(`/?sala=${code}`); await expect(a.page.getByText('Beto está na sala.')).toBeVisible(); await a.page.getByTestId('room-begin').click();
  const yes = b.page.getByTestId('ask-yes'); await expect(yes).toBeVisible({ timeout: 40_000 }); await expect(a.page.getByText('A outra pessoa está escolhendo…')).toBeVisible(); await expect(a.page.getByTestId('ask-yes')).toHaveCount(0);
  await b.page.screenshot({ path: info.outputPath('pergunta.png') }); await a.page.screenshot({ path: info.outputPath('espera.png') }); await yes.click(); await expect(yes).toHaveCount(0);
  await expect(a.page.locator('.placar')).toBeVisible(); await expect.poll(async () => (await story(b))!.viewer).toBe(1); expect((await story(a))!.viewer).toBe(0); expect((await story(a))!.lawn!.duel!.human).toBe(true);
  // O Beto anda com o Barão, e a Ana o vê andar.
  const was = (await story(a))!.mages[1]; await b.page.keyboard.down('KeyA'); await expect.poll(async () => was.x - (await story(a))!.mages[1].x).toBeGreaterThan(40); await b.page.keyboard.up('KeyA');
  // Ana para e leva cinco: com uma pessoa no lugar do Barão, a história segue.
  const box = (await b.page.locator('canvas').first().boundingBox())!, aim = async (): Promise<void> => { const at = await b.page.evaluate(() => { const w = window as unknown as { bm: { scene: { toScreen(x: number, y: number): { x: number; y: number } }; inspect(): { s: MatchState } } }, m = w.bm.inspect().s.mages[0]; return w.bm.scene.toScreen(m.x, m.y - 10); }); await b.page.mouse.move(box.x + at.x, box.y + at.y); };
  await aim(); await b.page.mouse.down(); await expect.poll(async () => { await aim(); return (await story(a))?.lawn?.stage; }, { timeout: 60_000 }).not.toBe('duelo'); await b.page.mouse.up();
  await expect(a.page.locator('.cine')).toBeVisible({ timeout: 15_000 }); await b.page.screenshot({ path: info.outputPath('mais-beto.png') }); expect((await story(a))!.over).toBe('');
  await rolling(a, b); expect((await story(a))!.lawn!.stage).toBe('mais'); await a.page.screenshot({ path: info.outputPath('mais-ana.png') });
  expect([...a.errors, ...b.errors]).toEqual([]);
});
