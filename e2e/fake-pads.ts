import { type Page, expect } from '@playwright/test';
import { type Bot, Btn, type MatchState, botInput, createBot } from '@bm/sim';

/** Formatos de controle que o navegador entrega. Os de PS2 seguem o que o Chromium faz com o chip DragonRise (0079:0006). */
export type Kind = 'ps4' | 'xbox' | 'switch' | 'ps2' | 'ps2-estranho' | 'arcade';
const SHAPES: Record<Kind, { id: string; mapping: string; buttons: number; axes: number[] }> = {
  ps4: { id: 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', mapping: 'standard', buttons: 18, axes: [0, 0, 0, 0] },
  xbox: { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', mapping: 'standard', buttons: 17, axes: [0, 0, 0, 0] },
  switch: { id: 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', mapping: 'standard', buttons: 18, axes: [0, 0, 0, 0] },
  ps2: { id: 'Generic   USB  Joystick   (Vendor: 0079 Product: 0006)', mapping: '', buttons: 12, axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 3.2857] },
  // Outra ordem de botões, analógico direito trocado e gatilhos que descansam em -1.
  'ps2-estranho': { id: 'Twin USB Joystick (Vendor: 0810 Product: 0001)', mapping: '', buttons: 12, axes: [0, 0, 0, 0, 0, -1, -1, 0, 0, 1.2857] },
  arcade: { id: 'Arcade Stick (Vendor: 0f0d Product: 0001)', mapping: '', buttons: 10, axes: [0, 0] },
};
type Std = 'south' | 'east' | 'west' | 'north' | 'l1' | 'r1' | 'l2' | 'r2' | 'select' | 'start' | 'l3' | 'r3';
const NAMES: Std[] = ['south', 'east', 'west', 'north', 'l1', 'r1', 'l2', 'r2', 'select', 'start', 'l3', 'r3'];
/** Botão padrão -> botão cru do aparelho. Texto "a5" é um gatilho em eixo. */
const RAW: Record<Kind, Partial<Record<Std, number | string>>> = {
  ps4: Object.fromEntries(NAMES.map((n, i) => [n, i])), xbox: Object.fromEntries(NAMES.map((n, i) => [n, i])), switch: Object.fromEntries(NAMES.map((n, i) => [n, i])),
  ps2: { south: 2, east: 1, west: 3, north: 0, l1: 4, r1: 5, l2: 6, r2: 7, select: 8, start: 9, l3: 10, r3: 11 },
  'ps2-estranho': { south: 1, east: 2, west: 0, north: 3, l1: 6, r1: 7, l2: 'a5', r2: 'a6', select: 8, start: 9, l3: 10, r3: 11 },
  arcade: { south: 0, east: 1, west: 2, north: 3, l1: 4, r1: 5, start: 9 },
};
interface Raw { id: string; index: number; mapping: string; connected: boolean; timestamp: number; buttons: { pressed: boolean; touched: boolean; value: number }[]; axes: number[]; vibrationActuator: unknown }
type Win = Window & { fakePads: (Raw | null)[]; buzz: number };

/** Põe controles de mentira na página. Chame antes do goto. */
export async function withPads(page: Page): Promise<void> {
  await page.addInitScript(() => { const w = window as unknown as Win; w.fakePads = [null, null, null, null]; w.buzz = 0; navigator.getGamepads = () => w.fakePads as unknown as Gamepad[]; });
}
export class FakePad {
  readonly page: Page; readonly kind: Kind; readonly index: number;
  private readonly bot: Bot;
  constructor(page: Page, index: number, kind: Kind) { this.page = page; this.index = index; this.kind = kind; this.bot = createBot(index * 7 + 3, 'dificil'); }
  async plug(): Promise<this> {
    await this.page.evaluate(([i, s]) => {
      const w = window as unknown as Win;
      w.fakePads[i] = { id: s.id, index: i, mapping: s.mapping, connected: true, timestamp: 0, axes: [...s.axes], buttons: Array.from({ length: s.buttons }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: { playEffect: () => { w.buzz++; return Promise.resolve('complete'); } } };
    }, [this.index, SHAPES[this.kind]] as const);
    return this;
  }
  unplug(): Promise<void> { return this.page.evaluate((i) => { (window as unknown as Win).fakePads[i] = null; }, this.index); }
  /** Estado inteiro de uma vez: botões padrão apertados, analógicos e direcional. */
  set(down: Std[], left: [number, number] = [0, 0], right: [number, number] = [0, 0], dpad: 'up' | 'down' | 'left' | 'right' | null = null): Promise<void> {
    const shape = SHAPES[this.kind], buttons = new Set<number>(), axes = [...shape.axes];
    for (const n of down) { const at = RAW[this.kind][n]; if (typeof at === 'number') buttons.add(at); else if (at) axes[Number(at.slice(1))] = 1; }
    if (this.kind !== 'arcade') { axes[0] = left[0]; axes[1] = left[1]; }
    if (shape.mapping === 'standard') { axes[2] = right[0]; axes[3] = right[1]; if (dpad) buttons.add({ up: 12, down: 13, left: 14, right: 15 }[dpad]); }
    else if (this.kind === 'ps2') { axes[2] = right[0]; axes[5] = right[1]; if (dpad) axes[9] = { up: -1, right: -0.4286, down: 0.1429, left: 0.7143 }[dpad]; }
    else if (this.kind === 'ps2-estranho') { axes[3] = right[0]; axes[2] = right[1]; if (dpad) axes[9] = { up: -1, right: -0.4286, down: 0.1429, left: 0.7143 }[dpad]; }
    else if (dpad) { axes[0] = { up: 0, down: 0, left: -1, right: 1 }[dpad]; axes[1] = { up: -1, down: 1, left: 0, right: 0 }[dpad]; }
    return this.page.evaluate(([i, b, a]) => { const p = (window as unknown as Win).fakePads[i]; if (!p) return; p.axes = a; p.buttons = p.buttons.map((_, k) => ({ pressed: b.includes(k), touched: b.includes(k), value: b.includes(k) ? 1 : 0 })); p.timestamp++; }, [this.index, [...buttons], axes] as const);
  }
  async tap(...what: (Std | 'up' | 'down' | 'left' | 'right')[]): Promise<void> {
    for (const w of what) { if (w === 'up' || w === 'down' || w === 'left' || w === 'right') await this.set([], [0, 0], [0, 0], w); else await this.set([w]); await this.frames(); await this.set([]); await this.frames(); }
  }
  /** O jogo só lê o controle uma vez por quadro: espera dois, mesmo com a máquina cheia. */
  private async frames(): Promise<void> { await this.page.waitForTimeout(60); await this.page.evaluate(() => new Promise<void>((ok) => { requestAnimationFrame(() => requestAnimationFrame(() => ok())); }));
  }
  /** Um passo de luta com o cérebro do bot, tudo pelos analógicos e botões. */
  async fight(s: MatchState, seat: 0 | 1): Promise<void> {
    if (s.phase !== 'fight') { await this.set([]); return; }
    const { b, a, d } = botInput(this.bot, s, seat), at = (a / 1024) * Math.PI * 2, x = (b & Btn.Right ? 1 : 0) - (b & Btn.Left ? 1 : 0), y = (b & Btn.Down ? 1 : 0) - (b & Btn.Up ? 1 : 0), k = x && y ? 0.7 : 1, tilt = d > 300 ? 1 : 0.55;
    const down: Std[] = []; if (b & Btn.Basic) down.push('r2'); if (b & Btn.Skill1) down.push('l1'); if (b & Btn.Skill2) down.push('l2'); if (b & Btn.Move) down.push('south'); if (b & Btn.Ult) down.push('north');
    await this.set(down, [x * k, y * k], [Math.cos(at) * tilt, Math.sin(at) * tilt]);
  }
  /** Passa pelo assistente respondendo o que a tela pede, como uma pessoa. */
  async configure(): Promise<void> {
    const ask = this.page.getByTestId('ask'), dirs = { direita: 'right', baixo: 'down', esquerda: 'left', cima: 'up' } as const;
    for (let n = 0; n < 40 && await ask.count(); n++) {
      const t = (await ask.textContent().catch(() => null)) ?? ''; if (!t) break;
      const dir = Object.entries(dirs).find(([w]) => t.endsWith(w))?.[1], vec: [number, number] = dir === 'right' ? [1, 0] : dir === 'left' ? [-1, 0] : dir === 'down' ? [0, 1] : [0, -1];
      const std = ({ xis: 'south', bola: 'east', quadrado: 'west', 'triângulo': 'north' } as Record<string, Std>)[/\((.+)\)/.exec(t)?.[1] ?? ''] ?? (/Aperte (L1|R1|L2|R2|Start|Select)/.exec(t)?.[1]?.toLowerCase() as Std | undefined);
      const has = std ? RAW[this.kind][std] !== undefined : t.startsWith('Direcional') || this.kind !== 'arcade';
      if (!has) await this.page.getByTestId('skip').click();
      else { if (std) await this.set([std]); else if (t.startsWith('Direcional')) await this.set([], [0, 0], [0, 0], dir!); else if (t.includes('esquerdo')) await this.set([], vec); else await this.set([], [0, 0], vec); await this.page.waitForTimeout(80); await this.frames(); await this.set([]); }
      await expect.poll(() => ask.evaluateAll((els) => els[0]?.textContent ?? '')).not.toBe(t);
    }
    await expect(ask).toHaveCount(0);
  }
}
