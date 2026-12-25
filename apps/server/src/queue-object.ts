import { DurableObject } from 'cloudflare:workers';
import { KEEPALIVE, KEEPALIVE_REPLY } from '@bm/protocol';
import { createRoom } from './codes.ts';
import type { Env } from './env.ts';

/** Fila da partida rápida: um objeto só, que hiberna enquanto alguém espera. */
export class QueueObject extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(KEEPALIVE, KEEPALIVE_REPLY));
  }

  override async fetch(): Promise<Response> {
    const pair = new WebSocketPair();
    const waiting = this.ctx.getWebSockets().filter((w) => w.readyState === WebSocket.OPEN && w.deserializeAttachment() !== 'par');
    this.ctx.acceptWebSocket(pair[1]);
    const rival = waiting[0];
    if (rival) {
      // Marca antes do await para um terceiro não pegar o mesmo rival.
      rival.serializeAttachment('par'); pair[1].serializeAttachment('par');
      const text = JSON.stringify({ t: 'matched', code: await createRoom(this.env) });
      for (const ws of [rival, pair[1]]) { ws.send(text); ws.close(1000, 'par'); }
    }
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  override webSocketMessage(): void { /* nada a dizer na fila */ }
  override webSocketClose(): void { /* getWebSockets já deixa de listar */ }
}
