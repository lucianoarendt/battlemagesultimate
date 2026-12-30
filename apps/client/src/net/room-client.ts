import { type ClientMessage, type ErrorCode, KEEPALIVE, type LobbyPlayer, type MapChoice, PROTOCOL_VERSION, type PlanView, type RoomPhase, parseServerMessage } from '@bm/protocol';
import type { DungeonId, MageId } from '@bm/sim';
import { OnlineSession } from '../game/online-session.ts';
import { OnlineStorySession } from '../game/online-story.ts';
import type { InputSource } from '../game/session.ts';

export interface LobbyView { phase: RoomPhase; map: MapChoice; players: [LobbyPlayer | null, LobbyPlayer | null]; plan?: PlanView }
export interface RoomEvents {
  lobby(v: LobbyView, slot: 0 | 1): void;
  match(s: OnlineSession): void;
  /** Uma tentativa na dungeon começou, ou voltou depois de uma queda da rede. */
  quest(s: OnlineStorySession, dungeon: DungeonId): void;
  over(winner: 0 | 1, reason: 'luta' | 'abandono'): void;
  pause(info: { mine: boolean; left: number } | null): void;
  /** true enquanto tenta voltar. */
  reconnecting(on: boolean): void;
  failed(code: ErrorCode | 'rede'): void;
}

const wsUrl = (path: string): string => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${path}`;
const tokenKey = (code: string): string => `bm:lugar:${code}`;
const GIVE_UP_MS = 45_000;

/** Conexão com uma sala. Se cair, volta sozinha para o mesmo lugar com o token guardado nesta aba. */
export class RoomClient {
  readonly code: string;
  slot: 0 | 1 = 0;
  session: OnlineSession | null = null;
  private readonly name: string;
  private readonly source: InputSource;
  private readonly on: RoomEvents;
  private ws: WebSocket | null = null;
  private closed = false;
  private lostAt = 0;
  private tries = 0;
  private timers: number[] = [];

  private readonly mage: MageId | null;
  constructor(code: string, name: string, source: InputSource, on: RoomEvents, mage: MageId | null = null) {
    this.mage = mage; this.code = code; this.name = name; this.source = source; this.on = on;
    this.connect();
    this.timers.push(window.setInterval(() => this.beat(), 1000));
  }

  send(m: ClientMessage): void { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }
  pick(mage: MageId, ready: boolean): void { this.send({ t: 'pick', mage, ready }); }

  leave(): void {
    this.send({ t: 'leave' });
    sessionStorage.removeItem(tokenKey(this.code));
    this.dispose();
  }
  dispose(): void { this.closed = true; this.timers.forEach(clearInterval); this.ws?.close(); this.ws = null; }

  private ticks = 0;
  private beat(): void {
    if (this.session && this.session.authoritative?.phase !== 'matchEnd') this.send({ t: 'ping', c: Math.round(performance.now()) });
    else if (++this.ticks % 20 === 0 && this.ws?.readyState === WebSocket.OPEN) this.ws.send(KEEPALIVE);
  }

  private connect(): void {
    const ws = new WebSocket(wsUrl(`/api/room/${this.code}`));
    this.ws = ws;
    ws.onopen = () => {
      const token = sessionStorage.getItem(tokenKey(this.code));
      this.send({ t: 'hello', v: PROTOCOL_VERSION, name: this.name, ...(token ? { token } : {}), ...(this.mage ? { mage: this.mage } : {}) });
    };
    ws.onmessage = (e) => { if (ws === this.ws) this.receive(e.data); };
    ws.onclose = () => { if (ws === this.ws) this.lost(); };
  }

  private lost(): void {
    if (this.closed) return;
    const now = performance.now();
    this.lostAt ||= now;
    if (this.session) this.session.paused = true;
    if (this.session instanceof OnlineStorySession) this.session.offline = true;
    if (now - this.lostAt > GIVE_UP_MS) { this.dispose(); this.on.failed('rede'); return; }
    this.on.reconnecting(true);
    window.setTimeout(() => { if (!this.closed) this.connect(); }, Math.min(4000, 300 * 2 ** this.tries++));
  }

  private receive(raw: unknown): void {
    const m = parseServerMessage(raw);
    if (!m) return;
    switch (m.t) {
      case 'welcome':
        this.slot = m.slot; this.lostAt = 0; this.tries = 0;
        sessionStorage.setItem(tokenKey(this.code), m.token);
        this.on.reconnecting(false);
        break;
      case 'lobby': if (m.phase === 'lobby') this.session = null; this.on.lobby(m, this.slot); break;
      case 'start':
        this.session = new OnlineSession(m.names, this.slot, this.source, (x) => this.send(x));
        this.on.pause(null);
        this.on.match(this.session);
        break;
      case 's': this.session?.onSnapshot(m.s, m.ev, m.lead, performance.now()); break;
      case 'quest': {
        const s = new OnlineStorySession(this.name, this.slot, m, this.source, (x) => this.send(x)); this.session = s;
        this.on.pause(null); this.on.quest(s, m.dungeon);
        break;
      }
      case 'q': if (this.session instanceof OnlineStorySession) this.session.onQuest(m, performance.now()); break;
      case 'hold': if (this.session instanceof OnlineStorySession) { this.session.paused = m.on; this.session.asked = m.ask; } break;
      case 'pong': if (this.session) this.session.rtt += (Math.min(600, performance.now() - m.c) - this.session.rtt) * 0.25; break;
      case 'pause': if (this.session) this.session.paused = true; this.on.pause({ mine: m.slot === this.slot, left: m.left }); break;
      case 'resume': if (this.session) this.session.paused = false; this.on.pause(null); break;
      case 'over': this.on.pause(null); this.on.over(m.winner, m.reason); break;
      case 'err':
        if (m.code === 'sala-cheia' || m.code === 'sala-inexistente') sessionStorage.removeItem(tokenKey(this.code));
        this.dispose(); this.on.failed(m.code);
        break;
      case 'matched': break;
    }
  }
}

export async function createRoom(): Promise<string> {
  const r = await fetch('/api/rooms', { method: 'POST' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return ((await r.json()) as { code: string }).code;
}

/** Entra na fila; devolve como sair dela. */
export function quickMatch(found: (code: string) => void, failed: () => void): () => void {
  const ws = new WebSocket(wsUrl('/api/quick'));
  let done = false;
  const beat = window.setInterval(() => { if (ws.readyState === WebSocket.OPEN) ws.send(KEEPALIVE); }, 20_000);
  const end = (): void => { done = true; clearInterval(beat); ws.close(); };
  ws.onmessage = (e) => { const m = parseServerMessage(e.data); if (m?.t === 'matched' && !done) { end(); found(m.code); } };
  ws.onclose = () => { if (!done) { end(); failed(); } };
  return end;
}
