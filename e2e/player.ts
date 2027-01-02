import { type Browser, type Page, type WebSocketRoute, expect } from '@playwright/test';
import { type Bot, Btn, type MageId, type MatchState, botInput, createBot } from '@bm/sim';

const KEYS: readonly (readonly [number, string])[] = [[Btn.Up, 'KeyW'], [Btn.Down, 'KeyS'], [Btn.Left, 'KeyA'], [Btn.Right, 'KeyD'], [Btn.Basic, 'KeyF'], [Btn.Skill1, 'KeyG'], [Btn.Skill2, 'KeyH'], [Btn.Move, 'Space'], [Btn.Ult, 'KeyT']];
interface Seen { s: MatchState; viewer: 0 | 1; online: boolean; rtt: number }

/** Uma pessoa num navegador próprio: contexto separado, capítulos `done` já vencidos, teclado de verdade, conexão que dá para derrubar. */
export class Player {
  readonly page: Page;
  readonly errors: string[] = [];
  private readonly bot: Bot;
  /** O que passou pelo fio, para explicar uma falha: entradas que saíram e avisos do servidor, com a hora. */
  private readonly wire: string[] = [];
  private sockets: WebSocketRoute[] = [];
  private refuse = false;
  /** Atraso de rede por sentido, em ms, com variação e sem trocar a ordem. */
  private ms = 0;
  private held = 0;

  private constructor(page: Page, seed: number) { this.page = page; this.bot = createBot(seed, 'dificil'); }

  static async open(browser: Browser, seed: number, path = '/', done: readonly number[] = [1, 2, 3, 4, 5, 6, 7]): Promise<Player> {
    const page = await (await browser.newContext()).newPage(), p = new Player(page, seed);
    page.on('pageerror', (e) => p.errors.push(e.message));
    await page.routeWebSocket(/\/api\/room\//, (ws) => {
      if (p.refuse) { void ws.close({ code: 1011 }); return; }
      p.sockets.push(ws); const server = ws.connectToServer();
      const lines: [(() => void)[], (() => void)[]] = [[], []]; // cada aviso solta o primeiro da fila: a ordem nunca muda
      const late = (way: 0 | 1, run: () => void): void => { if (!p.ms) { run(); return; } lines[way].push(run); setTimeout(() => { const next = lines[way].shift(); if (p.sockets.includes(ws)) next?.(); }, p.ms * (0.7 + Math.random() * 0.6)); };
      ws.onMessage((m) => late(0, () => { p.note('→', m); server.send(m); }));
      server.onMessage((m) => late(1, () => { p.note('←', m); ws.send(m); }));
    });
    await page.addInitScript(() => sessionStorage.setItem('bm:debug', '1'));
    await page.addInitScript((d) => { if (!localStorage.getItem('bm:historia')) localStorage.setItem('bm:historia', JSON.stringify({ done: d })); }, done);
    await page.addInitScript(() => {
      const log: string[] = []; Object.assign(window, { bmLog: log });
      const add = (what: string): void => { log.push(`${Date.now() % 1e6} ${what}`); if (log.length > 60) log.shift(); };
      const w = window as unknown as { bmFrames: number; bmFrameAt: number }; w.bmFrames = 0; w.bmFrameAt = 0;
      const count = (): void => { w.bmFrames++; w.bmFrameAt = performance.now(); requestAnimationFrame(count); }; requestAnimationFrame(count);
      for (const ev of ['blur', 'focus', 'keydown', 'keyup'] as const) addEventListener(ev, (e) => add(e instanceof KeyboardEvent ? `${ev} ${e.code} em ${(e.target as HTMLElement).tagName}${e.repeat ? ' (repetida)' : ''}` : `${ev} ${e.target === window ? 'da janela' : 'de um botão'}`), true);
      document.addEventListener('visibilitychange', () => add(document.visibilityState));
    });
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

  private last: MatchState | null = null;
  private note(dir: string, raw: string | Buffer): void {
    if (!String(raw).startsWith('{')) return; // sinal de vida, não é mensagem
    const m = JSON.parse(String(raw)) as { t: string; s?: MatchState; lead?: number };
    if (m.t === 'q') return;
    if (m.t === 's') { this.last = m.s!; return; }
    if (m.t === 'ping' || m.t === 'pong') return;
    this.wire.push(`${Date.now() % 1e6} ${dir} ${JSON.stringify(m)}`); if (this.wire.length > 60) this.wire.shift();
  }
  /** Estado da entrada dos dois lados: teclas e foco no navegador, o que saiu pelo fio e o que o servidor tem. */
  async report(): Promise<string> {
    const client = await this.page.evaluate(() => {
      const w = window as unknown as { bm: { controls: { enabled: boolean; held: Set<string> }; room: { slot: number; session: Record<string, unknown> & { pred: MatchState | null; latest: MatchState | null } | null } | null }; bmLog: string[]; bmFrames: number; bmFrameAt: number }, s = w.bm.room?.session;
      return { agora: Date.now() % 1e6, foco: document.hasFocus(), aba: document.visibilityState, quadros: w.bmFrames, msDesdeOUltimoQuadro: performance.now() - w.bmFrameAt, ligado: w.bm.controls.enabled, teclas: [...w.bm.controls.held], lugar: w.bm.room?.slot, pausada: s?.['paused'], enviada: s?.['sent'], tickPrevisto: s?.pred?.tick, tickServidor: s?.latest?.tick, folga: s?.['margin'], rtt: s?.['rtt'], eventos: w.bmLog };
    });
    const server = this.last && { tick: this.last.tick, fase: this.last.phase, rodada: this.last.round, magos: this.last.mages.map((m) => ({ x: m.x, y: m.y, vx: m.vx, vy: m.vy, estados: m.st, conjurando: m.cast, morto: m.dead })) };
    return JSON.stringify({ client, server, wire: this.wire.slice(-25) }, null, 1);
  }

  /** A rede deste jogador some até `up`. O servidor não recebe aviso: tem de notar pelo silêncio. */
  async cut(): Promise<void> { this.refuse = true; for (const ws of this.sockets.splice(0)) await ws.close({ code: 1011 }); }
  /** Põe a rede deste jogador a tantos ms do servidor, em cada sentido. */
  lag(ms: number): void { this.ms = ms; }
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
