import { type Page, expect, test } from '@playwright/test';
import { FakePad, withPads } from './fake-pads.ts';

const OLD = { done: [1, 2], frag: 76, boons: { vida: 3, cova: 1 }, carry: ['cova'], seen: ['x'], run: null };
const keys = (p: Page): Promise<string[]> => p.evaluate(() => Object.keys(localStorage).sort());
/** Um progresso, um nome e algo de outro projeto no mesmo endereço. */
async function open(p: Page): Promise<void> {
  await p.goto('/?debug'); await p.evaluate((x) => { localStorage.setItem('bm:historia', x); localStorage.setItem('bm:ajustes', '{"name":"Lu"}'); localStorage.setItem('bm:controles', '{}'); localStorage.setItem('outro', '1'); }, JSON.stringify(OLD));
  await p.reload(); await p.getByTestId('options').click(); await p.getByTestId('wipe').click();
}

test('apagar só a história: avisa o que se perde, e o código a traz de volta', async ({ page }, info) => {
  await open(page); await page.getByTestId('wipe-story').click(); await expect(page.locator('.apagar')).toContainText('2 capítulos vencidos, 76 fragmentos de alma e 2 livros'); await page.waitForTimeout(700); await page.screenshot({ path: info.outputPath('apagar.png') });
  const code = await page.locator('#progresso').inputValue(); await page.keyboard.press('Escape'); await expect(page.getByTestId('wipe-story')).toBeVisible(); expect(await keys(page)).toContain('bm:historia'); // Esc não apaga
  await page.getByTestId('wipe-story').click(); await page.getByTestId('wipe-yes').click(); expect(await keys(page)).toEqual(['bm:ajustes', 'bm:controles', 'outro']);
  await page.getByTestId('wipe-done').click(); await expect(page.locator('#nome')).toHaveValue('Lu'); await page.getByTestId('story').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(0); await expect(page.getByTestId('story-go')).toHaveText('Começar');
  await page.getByTestId('carry').click(); await page.locator('#progresso').fill(code); await page.getByTestId('use-progress').click(); await expect(page.locator('.capitulo.feito')).toHaveCount(2);
});

test('apagar tudo pelo controle começa na saída, não mexe no que é de outros, e a outra aba não grava de volta', async ({ page, context }) => {
  await withPads(page); await open(page); const other = await context.newPage(); await other.goto('/?debug'); await other.getByTestId('story').click(); await expect(other.locator('.capitulo.feito')).toHaveCount(2); await page.bringToFront();
  const pad = await new FakePad(page, 0, 'ps4').plug(); await pad.tap('select'); await page.getByTestId('wipe-all').focus(); await pad.tap('south'); await expect(page.getByTestId('wipe-no')).toBeFocused();
  await pad.tap('down'); await expect(page.getByTestId('wipe-yes')).toBeFocused(); await pad.tap('south'); expect(await keys(page)).toEqual(['outro']);
  await expect(other.getByTestId('story')).toBeVisible(); await other.getByTestId('story').click(); await expect(other.locator('.capitulo.feito')).toHaveCount(0);
  await pad.tap('south'); await expect(page.locator('#nome')).toHaveValue('');
});
