import { type Page, expect, test } from '@playwright/test';
import type { MatchState } from '@bm/sim';
import { FakePad, withPads } from './fake-pads.ts';

const SIZES = [[1917, 900], [1280, 720], [1024, 640], [844, 390], [412, 860]] as const;
/** Anda por todos os botões da tela nas quatro direções e compara o destino com o desenho. */
const problems = (page: Page): Promise<string[]> => page.evaluate(() => {
  const top = [...document.querySelectorAll<HTMLElement>('#ui > .screen')].at(-1)!, bad: string[] = [], was = document.activeElement as HTMLElement | null;
  const all = [...top.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')].filter((e) => e.getClientRects().length), slider = (e: Element): boolean => e.matches('[type=range]') || (e.matches('input:not([type=checkbox])') && !!(e as HTMLInputElement).value);
  const name = (e: Element | null): string => (e ? e.getAttribute('data-testid') ?? (e.textContent || e.getAttribute('aria-label') || e.parentElement?.textContent || e.id) : 'nada');
  const go = (from: HTMLElement, code: string): HTMLElement => { from.focus(); from.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })); return document.activeElement as HTMLElement; };
  const box = (e: Element): DOMRect => e.getBoundingClientRect(), row = (a: DOMRect, b: DOMRect): boolean => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2, col = (a: DOMRect, b: DOMRect): boolean => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0;
  const edges = new Map<HTMLElement, HTMLElement[]>();
  for (const e of all) {
    const out: HTMLElement[] = []; edges.set(e, out);
    for (const [code, dx, dy, back] of [['ArrowRight', 1, 0, 'ArrowLeft'], ['ArrowLeft', -1, 0, 'ArrowRight'], ['ArrowDown', 0, 1, 'ArrowUp'], ['ArrowUp', 0, -1, 'ArrowDown']] as const) {
      if (dx && slider(e)) continue; // ali os lados mudam o valor
      const to = go(e, code), a = box(e), b = box(to), say = (why: string): void => { bad.push(`${name(e)} ${code} ${name(to)}: ${why}`); };
      out.push(to);
      if (dx) {
        const same = all.filter((o) => o !== e && row(a, box(o)) && (box(o).left + box(o).right - a.left - a.right) * dx > 0 && !(Math.min(a.right, box(o).right) - Math.max(a.left, box(o).left) > Math.min(a.width, box(o).width) / 2)).sort((x, y) => (box(x).left - box(y).left) * dx);
        if (same.length && to !== same[0]) say(`pulou ${name(same[0]!)}`);
        if (!same.length && to !== e && col(a, b)) say('não está ao lado');
        if (same.length && !slider(to) && b.height < a.height * 2 && go(to, back) !== e) /* o retrato do mago é vizinho de várias linhas */ say('a volta não traz de volta');
      } else if (to !== e) {
        if (row(a, b)) say('é a mesma linha'); if ((b.top + b.bottom - a.top - a.bottom) * dy <= 0) say('sentido errado');
        const skipped = all.find((o) => { const c = box(o); return o !== e && o !== to && !('side' in o.dataset) && col(a, c) && (dy > 0 ? c.top >= a.bottom - 4 && c.bottom <= b.top + 4 : c.bottom <= a.top + 4 && c.top >= b.bottom - 4); }); if (skipped) say(`pulou ${name(skipped)}`);
        if (go(to, back) === to) say('não há volta');
      }
    }
  }
  const first = top.querySelector<HTMLElement>('.main:not(:disabled)') ?? all[0]!, seen = new Set([first]); for (const e of seen) for (const n of edges.get(e) ?? []) seen.add(n);
  for (const e of all) if (!seen.has(e)) bad.push(`${name(e)}: inalcançável`);
  was?.focus(); return bad;
});
const overflow = (page: Page): Promise<number> => page.evaluate(() => { const e = [...document.querySelectorAll('#ui > .screen')].at(-1)!; return e.scrollHeight - e.clientHeight; });
/** Confere a tela aberta em todos os tamanhos de janela. */
const sweep = async (page: Page, screen: string, fits = false): Promise<string[]> => {
  const bad: string[] = [];
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(400);
    bad.push(...(await problems(page)).map((p) => `${screen} ${width}x${height}: ${p}`)); const over = fits ? await overflow(page) : 0; if (over > 0) bad.push(`${screen} ${width}x${height}: rola ${over}px`);
  }
  await page.setViewportSize({ width: 1280, height: 720 }); return bad;
};

test('andar pelos botões segue o desenho em todas as telas e tamanhos', async ({ page }, info) => {
  test.setTimeout(120_000); await withPads(page); await page.goto('/?debug'); const on = (id: string) => page.getByTestId(id), bad: string[] = [];
  await on('quick').waitFor(); bad.push(...await sweep(page, 'menu', true)); await on('friend').click(); await page.locator('#codigo').fill('ABCDE'); bad.push(...await sweep(page, 'menu com código'));
  await page.locator('#codigo').fill(''); const pad = await new FakePad(page, 0, 'ps4').plug(); await pad.tap('select'); await page.locator('#codigo').focus(); await pad.tap('south'); await expect(page.locator('.osk')).toBeVisible(); bad.push(...await sweep(page, 'teclado na tela')); await pad.tap('east'); await expect(page.locator('.osk')).toHaveCount(0);
  await on('options').click(); bad.push(...await sweep(page, 'ajustes')); await on('wipe').click(); bad.push(...await sweep(page, 'apagar')); await on('wipe-all').click(); bad.push(...await sweep(page, 'apagar tudo', true)); await on('wipe-no').click(); await on('wipe-cancel').click(); await on('pads').click(); await expect(page.locator('.padscreen')).toBeVisible(); bad.push(...await sweep(page, 'controle'));
  await on('wizard').click(); await expect(on('ask')).toBeVisible(); bad.push(...await sweep(page, 'assistente')); await on('ask').page().getByText('Agora não').click(); if (await on('padback').count()) await on('padback').click();
  await on('back').click(); await on('story').click(); bad.push(...await sweep(page, 'história', true)); await on('carry').click(); bad.push(...await sweep(page, 'levar o progresso')); await on('carry-close').click(); await page.locator('.mapa .back, .mapa [data-back]').first().click();
  await on('duo').click(); await expect(page.locator('.join')).toBeVisible(); // aqui as setas são de cada jogador, não do foco
  await page.locator('.join [data-back]').click();
  await on('friend').click(); await on('create').click(); await expect(on('code')).toBeVisible(); bad.push(...await sweep(page, 'sala')); await page.goto('/?debug'); await on('quick').waitFor();
  await on('training').click(); await on('action').waitFor(); bad.push(...await sweep(page, 'seleção')); await on('action').click();
  const state = () => page.evaluate(() => (window as unknown as { bm: { inspect(): { s: MatchState } | null } }).bm.inspect()?.s ?? null); await expect.poll(async () => (await state())?.phase, { timeout: 30_000 }).toBe('fight');
  await page.keyboard.press('Escape'); await expect(page.locator('.options')).toBeVisible(); bad.push(...await sweep(page, 'pausa')); await page.keyboard.press('Escape');
  await page.evaluate(() => { const s = (window as unknown as { bm: { session: { state: MatchState } } }).bm.session.state; s.score = [1, 0]; s.mages[1].hp = 1; s.ft = 30 * 200; });
  await expect(on('rematch')).toBeVisible({ timeout: 30_000 }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.querySelector('.result h1')!.textContent = 'Jogador 1 venceu!'; }); // o título mais comprido
  bad.push(...await sweep(page, 'resultado', true)); for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); await page.waitForTimeout(200); await page.screenshot({ path: info.outputPath(`resultado-${width}.png`) }); }
  expect(bad).toEqual([]);
});

test('direcional, analógico e setas do teclado andam igual', async ({ page }) => {
  await withPads(page); await page.goto('/?debug'); await page.getByTestId('quick').waitFor(); const pad = await new FakePad(page, 0, 'ps4').plug(); await pad.tap('select');
  const at = () => page.evaluate(() => { const e = document.activeElement!; return e.getAttribute('data-testid') ?? (e.id || e.tagName); }), route = ['down', 'down', 'down', 'right', 'left', 'up', 'up'] as const, paths: string[][] = [];
  for (const how of ['direcional', 'analogico', 'setas']) {
    const path: string[] = []; await page.getByTestId('quick').focus();
    for (const d of route) {
      if (how === 'direcional') await pad.tap(d); else if (how === 'setas') await page.keyboard.press(`Arrow${d[0]!.toUpperCase()}${d.slice(1)}`);
      else { await pad.set([], [d === 'left' ? -1 : d === 'right' ? 1 : 0, d === 'up' ? -1 : d === 'down' ? 1 : 0]); await pad.frames(); await pad.set([]); await pad.frames(); }
      path.push(await at());
    }
    paths.push(path);
  }
  expect(paths[1]).toEqual(paths[0]); expect(paths[2]).toEqual(paths[0]); expect(new Set(paths[0]).size).toBeGreaterThan(3);
});
