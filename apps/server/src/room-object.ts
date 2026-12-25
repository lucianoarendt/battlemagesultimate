import { DurableObject } from 'cloudflare:workers';
import { KEEPALIVE, KEEPALIVE_REPLY, PROTOCOL_VERSION, parseClientMessage } from '@bm/protocol';
import { TICK_RATE } from '@bm/sim';
import type { Env } from './env.ts';
import { RateLimit } from './rate-limit.ts';
import { Room, type RoomIO, type RoomRecord, newRoom } from './room.ts';

type Slot = 0 | 1;
const EMPTY_TTL_MS = 3 * 60_000;
const MAX_CATCH_UP = 6;
/** Na luta o cliente fala pelo menos uma vez por segundo. Rede que some sem fechar a conexão só se nota pelo silêncio. */
const SILENCE_MS = 5000;

/** Casca Cloudflare em volta de Room: conexões, relógio, armazenamento e hibernação. */
export class RoomObject extends DurableObject<Env> {
  private room: Room | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private clock = { start: 0, done: 0 };
  private readonly limits = new WeakMap<WebSocket, RateLimit>();
  private readonly heard = new WeakMap<WebSocket, number>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(KEEPALIVE, KEEPALIVE_REPLY));
    void ctx.blockConcurrencyWhile(async () => {
      const rec = await ctx.storage.get<RoomRecord>('room');
      if (rec) this.room = new Room(rec, this.io());
    });
  }

  /** RPC do Worker. false = código já em uso. */
  async create(code: string): Promise<boolean> {
    if (this.room) return false;
    const rec = newRoom(code);
    this.room = new Room(rec, this.io());
    await this.ctx.storage.put('room', rec);
    await this.ctx.storage.setAlarm(Date.now() + EMPTY_TTL_MS);
    return true;
  }

  override fetch(): Response {
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    if (!this.room) {
      pair[1].send(JSON.stringify({ t: 'err', code: 'sala-inexistente' }));
      pair[1].close(4004, 'sala inexistente');
    }
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  override webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): void {
    const now = Date.now();
    this.heard.set(ws, now);
    let limit = this.limits.get(ws);
    if (!limit) this.limits.set(ws, (limit = new RateLimit(now)));
    const verdict = limit.take(now);
    if (verdict === 'kick') ws.close(1008, 'mensagens demais');
    if (verdict !== 'ok') return;
    const msg = parseClientMessage(raw);
    if (!msg || !this.room) return;
    const slot = this.slotOf(ws);
    if (slot !== null) { this.room.handle(slot, msg); return; }
    if (msg.t !== 'hello') return;
    if (msg.v !== PROTOCOL_VERSION) { this.refuse(ws, 'versao'); return; }
    const got = this.room.join(msg);
    if (got === null) { this.refuse(ws, 'sala-cheia'); return; }
    // A conexão nova assume o lugar; a antiga (aba duplicada ou rede que caiu) sai sem contar como queda.
    for (const old of this.ctx.getWebSockets()) if (old !== ws && this.slotOf(old) === got) {
      old.serializeAttachment(null);
      this.refuse(old, 'substituido');
    }
    ws.serializeAttachment(got);
    this.room.connected(got);
  }

  override webSocketClose(ws: WebSocket): void { this.drop(ws); }
  override webSocketError(ws: WebSocket): void { this.drop(ws); }

  /** Sala vazia há tempo demais: apaga tudo. */
  override async alarm(): Promise<void> {
    if (this.ctx.getWebSockets().length > 0) return;
    this.setTicking(false);
    this.room = null;
    await this.ctx.storage.deleteAll();
  }

  private drop(ws: WebSocket): void {
    const slot = this.slotOf(ws);
    ws.serializeAttachment(null);
    if (slot !== null) this.room?.disconnected(slot);
    if (![0, 1].some((i) => this.socketOf(i as Slot))) void this.ctx.storage.setAlarm(Date.now() + EMPTY_TTL_MS);
  }

  private refuse(ws: WebSocket, code: 'versao' | 'sala-cheia' | 'substituido'): void {
    ws.send(JSON.stringify({ t: 'err', code }));
    ws.close(4000, code);
  }

  private slotOf(ws: WebSocket): Slot | null {
    const v: unknown = ws.deserializeAttachment();
    return v === 0 || v === 1 ? v : null;
  }
  private socketOf(slot: Slot): WebSocket | undefined {
    return this.ctx.getWebSockets().find((w) => w.readyState === WebSocket.OPEN && this.slotOf(w) === slot);
  }

  private io(): RoomIO {
    return {
      send: (slot, text) => { try { this.socketOf(slot)?.send(text); } catch { /* fechando: o evento de queda cuida disso */ } },
      close: (slot, code, reason) => { this.socketOf(slot)?.close(code, reason); },
      isOnline: (slot) => this.socketOf(slot) !== undefined,
      save: (rec) => { void this.ctx.storage.put('room', rec); },
      setTicking: (on) => this.setTicking(on),
      newToken: () => crypto.randomUUID(),
      randomInt: (max) => crypto.getRandomValues(new Uint32Array(1))[0]! % max,
    };
  }

  /** setInterval impede a hibernação, então só existe enquanto há luta. */
  private setTicking(on: boolean): void {
    if (!on) { if (this.timer) clearInterval(this.timer); this.timer = null; return; }
    if (this.timer) return;
    const now = Date.now();
    this.clock = { start: now, done: 0 };
    for (const ws of this.ctx.getWebSockets()) this.heard.set(ws, now);
    this.timer = setInterval(() => this.onTimer(), 1000 / TICK_RATE);
  }

  private dropSilent(now: number): void {
    for (const ws of this.ctx.getWebSockets()) {
      if (this.slotOf(ws) === null || now - (this.heard.get(ws) ?? now) < SILENCE_MS) continue;
      ws.close(4001, 'sem sinal');
      this.drop(ws);
    }
  }

  private onTimer(): void {
    const now = Date.now();
    this.dropSilent(now);
    const due = Math.floor(((now - this.clock.start) * TICK_RATE) / 1000);
    let n = due - this.clock.done;
    if (n > MAX_CATCH_UP) { this.clock.done = due - MAX_CATCH_UP; n = MAX_CATCH_UP; }
    for (; n > 0 && this.timer; n--) { this.clock.done++; this.room?.tick(); }
  }
}
