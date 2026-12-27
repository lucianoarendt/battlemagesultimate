import { type Page, expect, test } from '@playwright/test';
import { FakePad, withPads } from './fake-pads.ts';

const OLD = { done: [1, 2, 3, 4, 5], frag: 760, boons: { vida: 3, poder: 3, mana: 3, sombra: 3 }, seen: ['estante:1', 'estante:2', 'estante:3', 'estante:4'], run: null };
type Saved = { frag: number; boons: Record<string, number>; carry: string[]; seen: string[] };
const saved = (p: Page): Promise<Saved> => p.evaluate(() => JSON.parse(localStorage.getItem('bm:historia')!) as Saved);
async function open(p: Page, what: object = OLD): Promise<string[]> {
  const errors: string[] = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript((x) => { if (!localStorage.getItem('bm:historia')) localStorage.setItem('bm:historia', x); }, JSON.stringify(what));
  await p.goto('/?debug'); await p.getByTestId('story').click(); await expect(p.locator('.mapa')).toBeVisible(); return errors;
}

test('mapa: um lugar escolhido por vez, e os botões falam dele', async ({ page }, info) => {
  const errors = await open(page), one = async (n: number, title: string): Promise<void> => { await expect(page.locator('.capitulo.atual')).toHaveCount(1); await expect(page.locator('.capitulo.atual')).toHaveAttribute('data-chapter', String(n)); await expect(page.locator('.mapa h1')).toHaveText(title); };
  await one(6, 'O Relógio Partido'); await expect(page.getByTestId('story-go')).toHaveText('Começar'); await page.locator('[data-chapter="6"]').focus(); await page.keyboard.press('ArrowLeft'); await one(5, 'A Torre dos Raios'); await page.waitForTimeout(2200); await page.screenshot({ path: info.outputPath('mapa.png') });
  await page.getByTestId('story-scenes').focus(); await page.keyboard.press('ArrowDown'); await expect(page.locator('[data-chapter="5"]')).toBeFocused(); await one(5, 'A Torre dos Raios'); // chegar à trilha não muda a escolha
  await page.keyboard.press('ArrowLeft'); await one(4, 'As Ruínas de Gelo'); await expect(page.getByTestId('story-go')).toHaveText('Jogar de novo');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight'); await one(7, 'O Parque Encantado'); await expect(page.getByTestId('story-go')).toHaveCount(0);
  await page.getByTestId('story-locked').focus(); await page.keyboard.press('Enter'); await expect(page.locator('.mapa')).toBeVisible(); expect(errors).toEqual([]);
});

test('santuário pelo teclado: entra, anda, lê um livro e volta com ele na viagem', async ({ page }, info) => {
  const errors = await open(page); await page.getByTestId('sanctuary').click(); await page.getByTestId('enter-hall').click(); await expect(page.locator('.sala')).toBeVisible(); await page.waitForTimeout(2200);
  await page.keyboard.down('KeyD'); await expect(page.locator('.convite')).toContainText('Estante do Necromante'); await page.keyboard.up('KeyD'); await page.keyboard.press('KeyE');
  await expect(page.locator('.estante h1')).toHaveText('Estante do Necromante'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft'); await expect(page.locator('.tomo.atual')).toHaveAttribute('data-boon', 'cova');
  await page.getByTestId('learn').click(); expect(await saved(page)).toMatchObject({ frag: 748, boons: { cova: 1 }, carry: ['cova'] }); await page.screenshot({ path: info.outputPath('estante.png') });
  await page.getByTestId('carry-book').click(); expect((await saved(page)).carry).toEqual([]);
  await page.keyboard.press('Escape'); await expect(page.locator('.estante')).toHaveCount(0); await expect(page.locator('.sala')).toBeVisible();
  await page.keyboard.down('ArrowRight'); await expect.poll(async () => (await saved(page)).seen, { timeout: 12_000 }).toContain('estante:5'); await page.waitForTimeout(800); await page.screenshot({ path: info.outputPath('correntes.png') });
  await expect(page.locator('.convite')).toContainText('Trancada até você vencer o capítulo 6'); await page.keyboard.up('ArrowRight'); await page.keyboard.press('Enter'); await expect(page.locator('.estante')).toHaveCount(0);
  await page.keyboard.press('Escape'); await expect(page.locator('.mapa h1')).toHaveText('Santuário'); expect(errors).toEqual([]);
});

test('santuário pelo controle e pelo clique', async ({ page }) => {
  await withPads(page); const errors = await open(page), pad = await new FakePad(page, 0, 'ps4').plug(); await pad.tap('select');
  await page.getByTestId('sanctuary').focus(); await pad.tap('south'); await expect(page.getByTestId('enter-hall')).toBeFocused(); await pad.tap('south'); await expect(page.locator('.sala')).toBeVisible(); await page.waitForTimeout(2200);
  await pad.set([], [1, 0]); await expect(page.locator('.convite')).toContainText('Mesa do Santuário'); await pad.set([]); await page.waitForTimeout(100); await pad.tap('south');
  await expect(page.locator('.estante h1')).toHaveText('Mesa do Santuário'); await expect(page.getByTestId('learn')).toBeDisabled(); await pad.tap('east'); await expect(page.locator('.estante')).toHaveCount(0);
  await page.mouse.click(740, 260); await expect(page.locator('.estante')).toBeVisible(); await page.getByTestId('shelf-back').click(); // clicar numa estante leva até ela e a abre
  await pad.tap('east'); await expect(page.locator('.mapa')).toBeVisible(); expect(errors).toEqual([]);
});

test('quem está começando encontra só a mesa aberta', async ({ page }) => {
  const errors = await open(page, { done: [], frag: 4, boons: {}, seen: [], run: null }); await expect(page.getByTestId('story-go')).toHaveText('Começar');
  await page.getByTestId('sanctuary').click(); await page.getByTestId('enter-hall').click(); await page.waitForTimeout(2200); await page.keyboard.down('KeyD'); await expect(page.locator('.convite')).toContainText('Trancada até você vencer o capítulo 1'); await page.keyboard.up('KeyD'); expect(errors).toEqual([]);
});

test('capítulo aberto e não vencido mostra o chefe e o mago preso; vencido, o mago livre', async ({ page }, info) => {
  const errors = await open(page, { ...OLD, done: [1, 2] }), shown = page.locator('.mapa > .cativo'), painted = (): Promise<boolean> => shown.evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((v) => v > 0));
  await expect(shown).toHaveAttribute('data-capitulo', '3'); await expect.poll(painted).toBe(true); await expect(page.locator('.mapa > .heroi')).toHaveClass(/fora/); await page.waitForTimeout(1500); await page.screenshot({ path: info.outputPath('cativo.png') });
  await page.locator('[data-chapter="2"]').focus(); await expect(shown).toHaveAttribute('data-capitulo', '0'); await expect.poll(painted).toBe(false); await expect(page.locator('.mapa > .heroi')).not.toHaveClass(/fora/);
  await page.locator('[data-chapter="4"]').focus(); await expect(page.locator('.mapa > .heroi')).toHaveClass(/sombra/); await expect(shown).toHaveAttribute('data-capitulo', '0'); // trancado segue em silhueta
  await page.locator('[data-chapter="3"]').focus(); await expect(shown).toHaveAttribute('data-capitulo', '3'); await expect.poll(painted).toBe(true); expect(errors).toEqual([]);
});
