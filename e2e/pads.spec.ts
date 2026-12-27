import { type Page, expect, test } from '@playwright/test';
import type { MatchState } from '@bm/sim';
import { FakePad, type Kind, withPads } from './fake-pads.ts';

interface Bm { inspect(): { s: MatchState } | null; session: { state: MatchState } }
const state = (p: Page): Promise<MatchState> => p.evaluate(() => (window as unknown as { bm: Bm }).bm.inspect()!.s);
const fighting = async (p: Page): Promise<void> => { await expect.poll(async () => (await state(p)).phase).toBe('fight'); };
const open = async (page: Page, errors: string[] = []): Promise<string[]> => { page.on('pageerror', (e) => errors.push(e.message)); await withPads(page); await page.goto('/?debug'); await page.getByTestId('quick').waitFor(); return errors; };
/** Liga e aperta um botão. Quem não é padrão passa pelo assistente. */
const connect = async (page: Page, index: number, kind: Kind): Promise<FakePad> => {
  const pad = await new FakePad(page, index, kind).plug(); await pad.tap(kind === 'arcade' ? 'south' : 'select');
  if (kind === 'ps2' || kind === 'ps2-estranho' || kind === 'arcade') { await expect(page.getByTestId('ask')).toBeVisible(); await pad.configure(); await expect(page.getByTestId('raw')).toContainText('Configurado'); await page.getByTestId('padback').click(); }
  return pad;
};
const finish = async (page: Page, step: (s: MatchState) => Promise<unknown>): Promise<MatchState> => {
  for (const end = Date.now() + 170_000; Date.now() < end;) { const s = await state(page); if (s.phase === 'matchEnd') return s; await step(s); await page.waitForTimeout(20); }
  throw new Error('a partida não terminou a tempo');
};

test('cópias de PS2 e de PS4: assistente, entrada, magos e partida inteira só nos controles', async ({ page }, info) => {
  await page.addInitScript(() => { if (!localStorage.getItem('bm:historia')) localStorage.setItem('bm:historia', JSON.stringify({ done: [1, 2, 3, 4, 5, 6, 7] })); }); // com a história vencida, ninguém preso
  const errors = await open(page), a = await connect(page, 0, 'ps2'), b = await connect(page, 1, 'ps4');
  // Do menu até a luta sem encostar no teclado.
  for (let i = 0; i < 8 && !(await page.getByTestId('duo').evaluate((e) => e === document.activeElement)); i++) await a.tap('down');
  await a.tap('south'); await expect(page.locator('.join')).toBeVisible();
  await expect(page.getByTestId('device-0')).toContainText('USB'); await expect(page.getByTestId('join-go')).toBeDisabled();
  await b.tap('start'); await expect(page.getByTestId('device-1')).toContainText('Wireless Controller');
  await page.screenshot({ path: info.outputPath('entrar.png') });
  await a.tap('south'); await expect(page.locator('.select')).toBeVisible();
  // Os dois cursores andam ao mesmo tempo e só o dono confirma.
  await Promise.all([a.tap('right', 'right'), b.tap('left')]);
  await page.screenshot({ path: info.outputPath('cursores.png') });
  await a.tap('south'); await b.tap('south'); await expect(page.locator('.duelist.sealed')).toHaveCount(2);
  await a.tap('south'); await fighting(page);
  const start = await state(page); expect(start.mages[0].kind).not.toBe(start.mages[1].kind);
  // Cada controle mexe só no seu mago.
  await a.set([], [1, 0]); await page.waitForTimeout(400); await a.set([]); const m = await state(page);
  expect(m.mages[0].x).toBeGreaterThan(start.mages[0].x + 25); expect(m.mages[1].x).toBeCloseTo(start.mages[1].x, 0);
  await page.screenshot({ path: info.outputPath('luta.png') });
  const end = await finish(page, (s) => Promise.all([a.fight(s, 0), b.fight(s, 1)])); await a.set([]); await b.set([]);
  expect(Math.max(...end.score)).toBe(2); expect(await page.evaluate(() => (window as unknown as { buzz: number }).buzz)).toBeGreaterThan(5);
  // Revanche pelo controle.
  await expect(page.getByTestId('rematch')).toBeVisible(); await page.waitForTimeout(1000); await b.tap('start'); await expect(page.getByTestId('rematch')).toBeFocused();
  // Trocar mago e Menu são vizinhos: um toque para cada lado, sem passar pela revanche.
  await b.tap('down'); await expect(page.getByTestId('change')).toBeFocused(); await b.tap('right'); await expect(page.locator('.result .row button').nth(1)).toBeFocused(); await b.tap('left'); await expect(page.getByTestId('change')).toBeFocused(); await b.tap('left'); await expect(page.getByTestId('change')).toBeFocused();
  await page.screenshot({ path: info.outputPath('resultado.png') }); await b.tap('up'); await expect(page.getByTestId('rematch')).toBeFocused(); await b.tap('south');
  await expect.poll(async () => (await state(page)).score).toEqual([0, 0]); expect(errors).toEqual([]);
});

test('teclado e mouse contra controle: partida inteira, e nenhum mexe no mago do outro', async ({ page }) => {
  const errors = await open(page), pad = await connect(page, 0, 'xbox');
  await page.mouse.move(5, 5); await page.mouse.move(60, 60); await page.getByTestId('duo').click();
  await expect(page.getByTestId('device-0')).toHaveText('Teclado e mouse'); await pad.tap('south'); await expect(page.getByTestId('device-1')).toContainText('Xbox');
  await page.getByTestId('join-go').click(); await page.keyboard.press('KeyF'); await pad.tap('south'); await pad.tap('south'); await fighting(page);
  const s0 = await state(page); await page.keyboard.down('KeyD'); await page.waitForTimeout(400); await page.keyboard.up('KeyD'); const s1 = await state(page);
  expect(s1.mages[0].x).toBeGreaterThan(s0.mages[0].x + 25); expect(s1.mages[1].x).toBeCloseTo(s0.mages[1].x, 0);
  await page.waitForTimeout(150); const s2 = await state(page); await pad.set([], [-1, 0]); await page.waitForTimeout(400); await pad.set([]); const s3 = await state(page);
  expect(s3.mages[1].x).toBeLessThan(s2.mages[1].x - 25); expect(s3.mages[0].x).toBeCloseTo(s2.mages[0].x, 0);
  await page.mouse.move(900, 360); await page.mouse.down(); // segura o ataque com o mouse
  const end = await finish(page, (s) => pad.fight(s, 1)); await page.mouse.up(); expect(Math.max(...end.score)).toBe(2); expect(errors).toEqual([]);
});

test('controle que cai no meio da luta: pausa, volta, e outro aparelho pode assumir', async ({ page }) => {
  await open(page); const a = await connect(page, 0, 'ps4'), b = await connect(page, 1, 'ps4');
  await page.getByTestId('duo').focus(); await a.tap('south'); await b.tap('south'); await a.tap('south'); await a.tap('south'); await b.tap('south'); await a.tap('south'); await fighting(page);
  await b.set([], [-1, 0]); await b.unplug(); await expect(page.getByRole('heading', { name: 'Controle desligado' })).toBeVisible();
  const ft = (await state(page)).ft; await page.keyboard.press('Escape'); await page.waitForTimeout(300); expect((await state(page)).ft).toBe(ft);
  await b.plug(); await b.tap('south'); await expect(page.locator('.lost')).toHaveCount(0); await expect.poll(async () => (await state(page)).ft).toBeGreaterThan(ft);
  await b.unplug(); await expect(page.locator('.lost')).toBeVisible();
  await a.tap('start'); await expect(page.locator('.lost')).toBeVisible(); // quem já joga não assume os dois
  await page.keyboard.press('ArrowLeft'); await expect(page.locator('.lost')).toHaveCount(0);
  const x = (await state(page)).mages[1].x; await page.keyboard.down('ArrowLeft'); await expect.poll(async () => (await state(page)).mages[1].x).toBeLessThan(x - 20); await page.keyboard.up('ArrowLeft');
});

test('todas as telas só com o controle: ajustes, teste, código, treino, pausa e volta', async ({ page }, info) => {
  const errors = await open(page), p = await connect(page, 0, 'switch'), focused = (id: string) => expect(page.getByTestId(id)).toBeFocused();
  await p.tap('down'); await expect(page.locator('.padbar')).toHaveText('BEscolherAVoltar');
  const reach = async (sel: string, dir: 'down' | 'up' | 'right' | 'left'): Promise<void> => { for (let i = 0; i < 14; i++) { if (await page.locator(sel).evaluate((e) => e === document.activeElement)) return; await p.tap(dir); } throw new Error(`sem caminho até ${sel}`); };
  await reach('#nome', 'down'); await reach('[data-testid=options]', 'right'); await p.tap('south'); await focused('back');
  await reach('[data-testid=pads]', 'up'); await p.tap('south'); await expect(page.locator('.padscreen')).toBeVisible();
  await page.screenshot({ path: info.outputPath('controle.png') });
  // Trocar a suprema de botão e conferir na luta mais abaixo.
  await page.locator('[data-action=ult]').focus(); await p.tap('south'); await p.tap('r3'); await expect(page.locator('.padscreen [role=status]')).toHaveText('Suprema agora é R3.');
  await reach('[data-testid=padback]', 'down'); await p.tap('south'); await expect(page.locator('.padscreen')).toHaveCount(0); await p.tap('east'); await expect(page.locator('.options')).toHaveCount(0);
  // Código de sala com o teclado na tela.
  await reach('[data-testid=friend]', 'down'); await p.tap('south'); await reach('#codigo', 'right').catch(() => page.locator('#codigo').focus()); await p.tap('south');
  await expect(page.locator('.osk')).toBeVisible(); await p.tap('south', 'right', 'south', 'west', 'south', 'south', 'south', 'south');
  await expect(page.getByTestId('typed')).toHaveText('ABBBB'); await page.screenshot({ path: info.outputPath('codigo.png') }); await focused('osk-ok'); await p.tap('south'); await focused('join'); await p.tap('left', 'left');
  // Treino: a seta anda, a pausa abre e fecha, e o botão que confirmou não vira golpe.
  await reach('[data-testid=training]', 'down'); await p.tap('south'); await focused('action'); await page.screenshot({ path: info.outputPath('escolha.png') }); await p.tap('down', 'down'); await expect(page.locator('.arch:focus')).toHaveCount(1); await p.tap('south'); await reach('[data-testid=action]', 'up'); await p.set(['south']); await page.waitForTimeout(80); await fighting(page);
  expect((await state(page)).mages[0].cd[3]).toBe(0); await p.set([]);
  await expect(page.locator('.slot kbd').nth(4)).toHaveText('R3'); await p.tap('start'); await focused('back'); await p.tap('east'); await expect(page.locator('.options')).toHaveCount(0);
  await page.evaluate(() => { (window as unknown as { bm: Bm }).bm.session.state.mages[0].uc = 100; }); await p.tap('r3'); await expect.poll(async () => (await state(page)).mages[0].us).toBe(true);
  // Teclado no meio da luta: os desenhos acompanham o último aparelho.
  await page.keyboard.press('KeyD'); await expect(page.locator('.slot kbd').nth(4)).toHaveText('R'); await p.tap('left'); await expect(page.locator('.slot kbd').nth(4)).toHaveText('R3');
  await p.tap('start'); await reach('[data-testid=leave]', 'down'); await p.tap('south'); await expect(page.getByTestId('quick')).toBeVisible(); expect(errors).toEqual([]);
});

test('PS2 em outra ordem e arcade sem analógicos passam pelo assistente e jogam; recarregar lembra', async ({ page }, info) => {
  await open(page); const odd = await new FakePad(page, 0, 'ps2-estranho').plug(); await odd.tap('select'); await expect(page.getByTestId('ask')).toBeVisible(); await page.screenshot({ path: info.outputPath('assistente.png') }); await odd.configure();
  await odd.set(['l2'], [0, 0], [1, 0]); await page.waitForTimeout(80); await expect(page.locator('.padart .on')).toHaveCount(1); await odd.set([]); await page.getByTestId('padback').click();
  const stick = await connect(page, 2, 'arcade');
  await page.getByTestId('duo').focus(); await odd.tap('south'); await stick.tap('south'); await odd.tap('south'); await odd.tap('south'); await stick.tap('south'); await stick.tap('south'); await fighting(page);
  const a = await state(page); await stick.set([], [0, 0], [0, 0], 'left'); await odd.set([], [0, 0], [0, 1]); await page.waitForTimeout(400); const b = await state(page);
  expect(b.mages[1].x).toBeLessThan(a.mages[1].x - 25); expect(Math.abs(b.mages[0].aim - 256)).toBeLessThan(30);
  // Trava: anda para um lado e continua mirando para o outro.
  await stick.set(['r1'], [0, 0], [0, 0], 'left'); await page.waitForTimeout(80); await stick.set(['r1'], [0, 0], [0, 0], 'right'); const c = (await state(page)).mages[1]; await page.waitForTimeout(300); const d = (await state(page)).mages[1];
  expect(d.x).toBeGreaterThan(c.x + 15); expect(d.aim).toBe(c.aim); await stick.set([]);
  await page.reload(); await page.getByTestId('quick').waitFor(); const again = await new FakePad(page, 0, 'ps2-estranho').plug(); await again.tap('south'); await expect(page.getByTestId('ask')).toHaveCount(0); await again.tap('down'); await expect(page.locator('.padbar')).toHaveClass(/on/);
});

test('online e aparelho que não é controle: joga pela sala, queda avisa e nada entra sozinho', async ({ browser }) => {
  const [a, b] = await Promise.all([0, 1].map(async () => { const p = await (await browser.newContext()).newPage(); await open(p); return p; })) as [Page, Page];
  await a.getByTestId('friend').click(); await a.getByTestId('create').click(); const code = (await a.getByTestId('code').textContent())!; await b.goto(`/?sala=${code}&debug`); await expect(b.getByTestId('code')).toHaveText(code);
  const pad = await connect(a, 0, 'ps4'); await a.getByTestId('action').focus(); await pad.tap('south'); await b.getByTestId('action').click();
  const see = (p: Page): Promise<MatchState | null> => p.evaluate(() => (window as unknown as { bm: Bm }).bm.inspect()?.s ?? null);
  await expect.poll(async () => (await see(b))?.phase).toBe('fight'); const x = (await see(b))!.mages[0].x; await pad.set([], [1, 0]); await expect.poll(async () => (await see(b))!.mages[0].x).toBeGreaterThan(x + 25);
  await pad.unplug(); await expect(a.getByText('Controle desligado. Ligue de novo')).toBeVisible(); await a.waitForTimeout(400); const y = (await see(b))!.mages[0].x; await a.waitForTimeout(400); expect((await see(b))!.mages[0].x).toBeCloseTo(y, 0);
  // Volante ou sensor: eixos mexendo sem botão não senta ninguém.
  const c = await (await browser.newContext()).newPage(); await open(c); await c.evaluate(() => { (window as unknown as { fakePads: unknown[] }).fakePads[3] = { id: 'Racing Wheel (Vendor: 046d Product: c29b)', index: 3, mapping: '', connected: true, axes: [0.9, -1, 1], buttons: Array.from({ length: 12 }, () => ({ pressed: false, value: 0 })) }; });
  await c.getByTestId('duo').click(); await c.waitForTimeout(500); await expect(c.locator('.slotseat.taken')).toHaveCount(1); await expect(c.getByTestId('ask')).toHaveCount(0);
});
