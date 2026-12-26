import { type Browser, type Page, type WebSocketRoute, expect } from '@playwright/test';
import { type Bot, Btn, type MageId, type MatchState, botInput, createBot } from '@bm/sim';

const KEYS: readonly (readonly [number, string])[] = [[Btn.Up, 'KeyW'], [Btn.Down, 'KeyS'], [Btn.Left, 'KeyA'], [Btn.Right, 'KeyD'], [Btn.Basic, 'KeyF'], [Btn.Skill1, 'KeyG'], [Btn.Skill2, 'KeyH'], [Btn.Move, 'Space'], [Btn.Ult, 'KeyT']];
interface Seen { s: MatchState; viewer: 0 | 1; online: boolean; rtt: number }

/** Uma pessoa num navegador próprio: contexto separado, teclado de verdade, conexão que dá para derrubar. */
export class Player {
  readonly page: Page;
  readonly errors: string[] = [];
  private readonly bot: Bot;
  private sockets: WebSocketRoute[] = [];
  private refuse = false;
  private held = 0;

  private constructor(page: Page, seed: number) { this.page = page; this.bot = createBot(seed, 'dificil'); }

  static async open(browser: Browser, seed: number, path = '/'): Promise<Player> {
    const page = await (await browser.newContext()).newPage(), p = new Player(page, seed);
    page.on('pageerror', (e) => p.errors.push(e.message));
    await page.routeWebSocket(/\/api\/room\//, (ws) => {
      if (p.refuse) { void ws.close({ code: 1011 }); return; }
      p.sockets.push(ws); ws.connectToServer();
    });
    await page.addInitScript(() => sessionStorage.setItem('bm:debug', '1'));
    await page.goto(path);
    return p;
  }

  async create(): Promise<string> {
    await this.page.getByTestId('friend').click(); await this.page.getByTestId('create').click();
    const code = this.page.getByTestId('code');
    await expect(code).toHaveText(/^[A-Z2-9]{5}$/);
    return (await code.textContent())!;
  }
  async choose(mage: MageId): Promise<void> { await this.page.locator(`[data-mage=${mage}]`).click(); await this.page.getByTestId('action').click(); }
  see(): Promise<Seen | null> { return this.page.evaluate(() => (window as unknown as { bm?: { inspect(): unknown } }).bm?.inspect() ?? null) as Promise<Seen | null>; }
  async state(): Promise<MatchState> { return (await this.see())!.s; }
  async fighting(round = 1): Promise<void> { await expect.poll(async () => { const v = await this.see(); return v?.online && v.s.phase === 'fight' && v.s.round >= round; }, { timeout: 30_000 }).toBe(true); }

  /** A rede deste jogador some até `up`. O servidor não recebe aviso: tem de notar pelo silêncio. */
  async cut(): Promise<void> { this.refuse = true; for (const ws of this.sockets.splice(0)) await ws.close({ code: 1011 }); }
  up(): void { this.refuse = false; }

  /** Joga com o teclado, com o mesmo cérebro do bot, até `done`. */
  async play(done: (s: MatchState) => boolean, limitMs = 170_000): Promise<MatchState> {
    for (const end = Date.now() + limitMs; Date.now() < end;) {
      const v = await this.see();
      if (!v?.online) { await this.page.waitForTimeout(100); continue; }
      if (done(v.s)) { await this.press(0); return v.s; }
      await this.press(v.s.phase === 'fight' ? this.decide(v) : 0);
      await this.page.waitForTimeout(25);
    }
    throw new Error('a partida não terminou a tempo');
  }
  /** Sem mouse, a mira segue o passo: para atirar, anda na direção do rival, como uma pessoa faria. */
  private decide({ s, viewer }: Seen): number {
    const b = botInput(this.bot, s, viewer).b, me = s.mages[viewer], foe = s.mages[viewer === 0 ? 1 : 0];
    if (!(b & ~15)) return b;
    const k = (Math.round((Math.atan2(foe.y - me.y, foe.x - me.x) / Math.PI) * 4) + 8) % 8;
    return (b & ~15) | [Btn.Right, Btn.Right | Btn.Down, Btn.Down, Btn.Down | Btn.Left, Btn.Left, Btn.Left | Btn.Up, Btn.Up, Btn.Up | Btn.Right][k]!;
  }
  private async press(b: number): Promise<void> {
    for (const [bit, key] of KEYS) if ((b ^ this.held) & bit) await (b & bit ? this.page.keyboard.down(key) : this.page.keyboard.up(key));
    this.held = b;
  }
}
