import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { Player } from './player.ts';

const over = (s: { phase: string }): boolean => s.phase === 'matchEnd';

/** Falhou no meio? Anexa a entrada vista pelos dois navegadores, pelo fio e pelo servidor. */
const playing: Player[] = [];
const open = async (...args: Parameters<typeof Player.open>): Promise<Player> => { const p = await Player.open(...args); playing.push(p); return p; };
// eslint-disable-next-line no-empty-pattern -- o Playwright exige o primeiro parâmetro desestruturado
test.afterEach(async ({}, info) => {
  for (const [i, p] of playing.splice(0).entries()) if (info.status !== info.expectedStatus && !p.page.isClosed()) {
    const body = await p.report().catch((e: unknown) => `sem relatório: ${String(e)}`);
    writeFileSync(info.outputPath(`entrada-${i}.json`), body); console.log(`entrada do jogador ${i}, em ${info.outputPath(`entrada-${i}.json`)}`);
  }
});

test('partida inteira entre dois navegadores, com queda e volta', async ({ browser }, info) => {
  const a = await open(browser, 11);
  await a.page.locator('#nome').fill('Ana');
  const code = await a.create();
  const b = await open(browser, 22);
  await b.page.locator('#nome').fill('Beto');
  await b.page.getByTestId('friend').click();
  await b.page.locator('#codigo').fill(code.toLowerCase());
  await b.page.getByTestId('join').click();
  await expect(b.page.getByTestId('code')).toHaveText(code);
  // O rival entra em cena quando chega à sala, uma vez, dos dois lados.
  for (const p of [a, b]) await expect.poll(() => p.page.locator('.duelist').evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset['entries'] ?? '0'))).toEqual(['1', '1']);
  await a.choose('necromante'); await b.choose('roberson');
  await Promise.all([a.fighting(), b.fighting()]);

  // Quem anda num navegador anda no outro.
  const before = (await b.state()).mages[0];
  await a.page.keyboard.down('KeyD');
  await expect.poll(async () => (await b.state()).mages[0].x).toBeGreaterThan(before.x + 30);
  await a.page.keyboard.up('KeyD');
  // Parado, os dois navegadores têm de concordar sobre onde ele está.
  await expect.poll(async () => { const [p, q] = await Promise.all([a.state(), b.state()]); return Math.hypot(p.mages[0].x - q.mages[0].x, p.mages[0].y - q.mages[0].y); }).toBeLessThan(3);
  // Para onde a Ana mira, o Beto vê: cima, esquerda e baixo.
  for (const [dx, dy, want] of [[0, -200, 768], [-200, 0, 512], [0, 200, 256]] as const) {
    await a.page.mouse.move(640 + dx * 1.6, 360 + dy * 1.6);
    await expect.poll(async () => { const off = Math.abs((await b.state()).mages[0].aim - want); return Math.min(off, 1024 - off); }).toBeLessThan(160);
  }
  await a.page.screenshot({ path: info.outputPath('ana.png') }); await b.page.screenshot({ path: info.outputPath('beto.png') });

  // A rede do Beto cai: a luta para dos dois lados e continua de onde estava.
  await b.cut();
  await expect(a.page.getByText(/Beto caiu\. Esperando \d+ s/)).toBeVisible();
  await expect(b.page.getByText('Conexão perdida')).toBeVisible();
  await a.page.waitForTimeout(500);
  const frozen = (await a.state()).ft;
  await a.page.waitForTimeout(1200);
  expect((await a.state()).ft).toBe(frozen);
  b.up();
  await expect(a.page.getByText(/Beto caiu/)).toBeHidden();
  await expect.poll(async () => (await b.state()).ft).toBeGreaterThan(frozen);

  // Recarregar a página no meio da luta também volta para o mesmo lugar.
  await b.page.reload();
  await b.fighting();
  expect((await b.see())!.viewer).toBe(1);

  const [ea, eb] = await Promise.all([a.play(over), b.play(over)]);
  expect(ea.winner).toBe(eb.winner);
  expect(ea.score).toEqual(eb.score);
  expect(Math.max(...ea.score)).toBe(2);
  // A barra da suprema é do servidor: quem lutou carregou, e os dois lados veem o mesmo valor.
  expect(Math.max(...ea.mages.map((m) => m.uc + (m.us ? 100 : 0)))).toBeGreaterThan(5); expect(ea.mages.map((m) => m.uc)).toEqual(eb.mages.map((m) => m.uc));
  const [win, lose] = ea.winner === 0 ? [a, b] : [b, a];
  await expect(win.page.getByRole('heading', { name: 'Vitória!' })).toBeVisible();
  await expect(lose.page.getByRole('heading', { name: 'Derrota' })).toBeVisible();
  await win.page.waitForTimeout(1500); // a tela termina de entrar
  await win.page.screenshot({ path: info.outputPath('resultado.png') });

  expect([...a.errors, ...b.errors]).toEqual([]);
});

test('revanche na mesma sala: a segunda partida começa do zero e também acaba', async ({ browser }) => {
  const a = await open(browser, 33), code = await a.create();
  const b = await open(browser, 44, `/?sala=${code}`);
  await expect(b.page.getByTestId('code')).toHaveText(code);
  await a.choose('ignara'); await b.choose('cronos');
  for (const partida of [1, 2]) {
    await Promise.all([a.fighting(), b.fighting()]);
    const fresh = await a.state();
    expect(fresh.score).toEqual([0, 0]); expect(fresh.round).toBe(1);
    // Beto fica parado: o assunto aqui é a sala, não a luta.
    await a.play(over);
    await expect(a.page.getByRole('heading', { name: 'Vitória!' })).toBeVisible();
    await expect(b.page.getByRole('heading', { name: 'Derrota' })).toBeVisible();
    if (partida === 2) break;
    await a.page.getByTestId('rematch').click();
    await expect(b.page.getByText(/quer revanche!/)).toBeVisible();
    await b.page.getByTestId('rematch').click();
  }
  expect([...a.errors, ...b.errors]).toEqual([]);
});

test('quem cai e não volta perde; o outro volta para a sala', async ({ browser }) => {
  const a = await open(browser, 1), code = await a.create();
  const b = await open(browser, 2, `/?sala=${code}`);
  await expect(b.page.getByTestId('code')).toHaveText(code);
  await a.choose('voltaire'); await b.choose('nivea');
  await a.fighting();
  await b.page.context().close();
  await expect(a.page.getByRole('heading', { name: 'Vitória!' })).toBeVisible({ timeout: 40_000 });
  await expect(a.page.getByText('O rival abandonou a partida.')).toBeVisible();
  await a.page.getByTestId('change').click();
  await expect(a.page.getByTestId('code')).toHaveText(code);
  expect(a.errors).toEqual([]);
});

test('partida rápida junta dois; sala cheia e código errado avisam', async ({ browser }) => {
  const [a, b] = await Promise.all([open(browser, 3), open(browser, 4)]);
  await a.page.getByTestId('quick').click(); await expect(a.page.getByText('Procurando rival…')).toBeVisible();
  await b.page.getByTestId('quick').click();
  await expect(a.page.getByTestId('code')).toBeVisible(); await expect(b.page.getByTestId('code')).toBeVisible();
  const code = (await a.page.getByTestId('code').textContent())!;
  await expect(b.page.getByTestId('code')).toHaveText(code);
  await a.choose('ignara'); await b.choose('cronos');
  await Promise.all([a.fighting(), b.fighting()]);
  const c = await open(browser, 5, `/?sala=${code}`);
  await expect(c.page.getByRole('alert')).toHaveText('Essa sala já tem dois magos.');
  await c.page.locator('#codigo').fill('ZZZZ9'); await c.page.getByTestId('join').click();
  await expect(c.page.getByRole('alert')).toHaveText('Sala não encontrada. Confira o código.');
  // Abandonar pelo menu de pausa encerra na hora.
  await a.page.keyboard.press('Escape'); await a.page.getByTestId('leave').click();
  await expect(b.page.getByText('O rival abandonou a partida.')).toBeVisible();
});

test('amigo sem história chega de Necromante, com o Roberson preso, e entra em cena uma vez só', async ({ browser }) => {
  const a = await open(browser, 11), code = await a.create(), b = await open(browser, 22, `/?sala=${code}`, []);
  await expect(b.page.locator('[data-mage=roberson]')).toHaveClass(/trancado/); await expect(b.page.locator('[data-mage=necromante]')).not.toHaveClass(/trancado/);
  for (const p of [a, b]) await expect(p.page.locator('.duelist.s1 strong')).toHaveText('Necromante');
  const entries = (p: Player): Promise<(string | undefined)[]> => p.page.locator('.duelist').evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset['entries']));
  for (const p of [a, b]) await expect.poll(() => entries(p)).toEqual(['1', '1']);
  await a.page.waitForTimeout(1500); for (const p of [a, b]) expect(await entries(p)).toEqual(['1', '1']);
  await b.page.locator('[data-mage=roberson]').click(); await a.page.waitForTimeout(500);
  await expect(a.page.locator('.duelist.s1 strong')).toHaveText('Necromante');
  await a.choose('roberson'); await b.page.getByTestId('action').click();
  await Promise.all([a.fighting(), b.fighting()]);
});
