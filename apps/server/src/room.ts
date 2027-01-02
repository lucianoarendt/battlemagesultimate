import { type ClientMessage, type LobbyPlayer, type MapChoice, PROTOCOL_VERSION, type RoomPhase, type ServerMessage } from '@bm/protocol';
import {
  type ArenaId, DRAWN_MAPS, type LastSeen, type MageId, type MapId, type MatchState, type SimEvent, TICK_RATE,
  createMatch, eventVisible, forfeit, freshLastSeen, isHidden, step, viewFor,
} from '@bm/sim';
import { InputQueue } from './input-queue.ts';
import { Quest, type QuestPlan } from './quest.ts';

type Slot = 0 | 1;
export interface PlayerRecord { token: string; name: string; mage: MageId; ready: boolean; again: boolean }
/** O que sobrevive à hibernação. A luta em si vive só na memória. */
export interface RoomRecord { code: string; phase: RoomPhase; map: MapChoice; players: [PlayerRecord | null, PlayerRecord | null]; /** Só em sala de história. */ plan?: QuestPlan }

/** Tudo que a sala precisa do mundo externo. O Durable Object implementa; os testes imitam. */
export interface RoomIO {
  send(slot: Slot, text: string): void;
  close(slot: Slot, code: number, reason: string): void;
  isOnline(slot: Slot): boolean;
  save(r: RoomRecord): void;
  setTicking(on: boolean): void;
  newToken(): string;
  randomInt(max: number): number;
}

export const SNAPSHOT_EVERY = 2;
/** Tolerância de queda por jogador, somada na partida inteira. */
export const GRACE_TICKS = 25 * TICK_RATE;

export const newRoom = (code: string): RoomRecord => ({ code, phase: 'lobby', map: 'floresta', players: [null, null] });
const SLOTS = [0, 1] as const;

/** Regras da sala, sem nada de Cloudflare: entrada, prontos, luta, queda, revanche. */
export class Room {
  private match: MatchState | null = null;
  /** A tentativa em curso, em sala de história. */
  private quest: Quest | null = null;
  private queues = [new InputQueue(), new InputQueue()] as const;
  private grace: [number, number] = [GRACE_TICKS, GRACE_TICKS];
  private paused = false;
  private events: SimEvent[] = [];
  private seen: LastSeen | null = null;
  readonly rec: RoomRecord;
  private readonly io: RoomIO;

  constructor(rec: RoomRecord, io: RoomIO) {
    this.rec = rec; this.io = io;
    // Memória perdida no meio da luta (reinício do servidor): volta para a sala.
    if (rec.phase === 'match' || (rec.plan && rec.phase === 'over')) { rec.phase = 'lobby'; rec.players.forEach((p) => { if (p) p.ready = false; }); }
  }

  /** Devolve o lugar do jogador, ou null se a sala está cheia. */
  join(msg: Extract<ClientMessage, { t: 'hello' }>): Slot | null {
    const back = SLOTS.find((i) => msg.token !== undefined && this.rec.players[i]?.token === msg.token);
    if (back !== undefined) return back;
    const free = SLOTS.find((i) => !this.rec.players[i]);
    const slot = free ?? (this.rec.phase !== 'match' || this.rec.plan ? SLOTS.find((i) => !this.io.isOnline(i)) : undefined);
    if (slot === undefined) return null;
    this.rec.players[slot] = { token: this.io.newToken(), name: msg.name, mage: msg.mage ?? (slot === 0 ? 'necromante' : 'roberson'), ready: false, again: false };
    if (this.rec.phase === 'over' && !this.rec.plan) this.toLobby();
    return slot;
  }

  /** Chamado depois que a conexão do lugar está valendo. */
  connected(slot: Slot): void {
    const p = this.rec.players[slot]!;
    this.send(slot, { t: 'welcome', v: PROTOCOL_VERSION, slot, token: p.token, code: this.rec.code });
    if (this.rec.plan) {
      // A partida antes da sala: quem caiu no golpe final volta para o fim do capítulo, e não para a sala.
      if (this.quest && this.rec.phase !== 'lobby') { this.quest.enter(slot); this.sendQuest(slot); if (this.rec.phase === 'match') this.io.setTicking(true); }
      this.changed(); return;
    }
    this.changed();
    if (!this.match || this.rec.phase === 'lobby') return;
    this.sendStart(slot);
    this.queues[slot].release();
    if (this.rec.phase === 'match') { this.checkPresence(); this.io.setTicking(true); }
    this.snapshot();
  }

  disconnected(slot: Slot): void {
    const p = this.rec.players[slot];
    if (!p) return;
    this.queues[slot].release();
    if (this.quest) { this.quest.exit(slot); if (!SLOTS.some((i) => this.io.isOnline(i))) this.io.setTicking(false); p.ready = false; this.changed(); return; }
    if (this.rec.phase === 'match') { this.checkPresence(); this.changed(); return; }
    p.ready = false; p.again = false;
    this.changed();
  }

  handle(slot: Slot, msg: ClientMessage): void {
    const p = this.rec.players[slot];
    if (!p) return;
    switch (msg.t) {
      case 'i':
        if (this.quest && this.rec.phase === 'match') this.quest.queues[slot].push(msg.n, { b: msg.b, a: msg.a, d: msg.d }, this.quest.s.tick);
        if (this.match && this.rec.phase === 'match') this.queues[slot].push(msg.n, { b: msg.b, a: msg.a, d: msg.d }, this.match.tick);
        break;
      case 'ping': this.send(slot, { t: 'pong', c: msg.c, n: (this.quest?.s ?? this.match)?.tick ?? 0 }); break;
      case 'pick':
        if (this.rec.phase !== 'lobby') return;
        p.mage = msg.mage; p.ready = msg.ready;
        if (this.rec.plan) { this.changed(); return; }
        if (this.rec.players.every((x) => x?.ready) && SLOTS.every((i) => this.io.isOnline(i))) this.start();
        else this.changed();
        break;
      case 'map':
        if (this.rec.phase !== 'lobby' || slot !== 0) return;
        this.rec.map = msg.map;
        this.changed();
        break;
      case 'again':
        if (this.rec.phase !== 'over') return;
        if (this.rec.plan) { if (msg.want === 'sala') { this.toLobby(); this.changed(); } else if (this.quest?.s.story!.over === 'morte') this.startQuest(false); return; }
        if (msg.want === 'sala') { this.toLobby(); this.changed(); return; }
        p.again = true;
        if (this.rec.players.every((x) => x?.again)) this.start(); else this.changed();
        break;
      case 'plan':
        if (this.rec.phase !== 'lobby' || slot !== 0) return;
        this.rec.plan = { dungeon: msg.dungeon, boons: msg.boons, save: msg.save };
        this.changed();
        break;
      case 'begin': if (this.rec.phase !== 'match' && slot === 0 && this.rec.plan) this.startQuest(!this.rec.plan.save); break;
      case 'busy': this.quest?.setBusy(slot, msg.on); break;
      case 'leave': this.leave(slot); break;
      case 'hello': break;
    }
  }

  /** Um tick de relógio. Pausado, só conta a tolerância de quem caiu. */
  tick(): void {
    if (this.quest) { this.tickQuest(this.quest); return; }
    const m = this.match;
    if (!m || this.rec.phase !== 'match') { this.io.setTicking(false); return; }
    if (this.paused) {
      const gone = SLOTS.filter((i) => !this.io.isOnline(i));
      const [first] = gone;
      if (gone.length === 1 && first !== undefined) {
        const left = --this.grace[first];
        if (left <= 0) { this.finish(forfeit(m, first), 'abandono'); return; }
        if (left % TICK_RATE === 0) this.broadcast({ t: 'pause', slot: first, left: left / TICK_RATE });
      }
      return;
    }
    const n = m.tick + 1;
    const ev = step(m, [this.queues[0].take(n), this.queues[1].take(n)]);
    this.events.push(...ev);
    if (m.phase === 'matchEnd') { this.finish([], 'luta'); return; }
    if (m.tick % SNAPSHOT_EVERY === 0 || ev.some((e) => e.k === 'phase')) this.snapshot();
  }

  private startQuest(fresh: boolean): void {
    const { plan } = this.rec; if (!plan) return;
    this.quest = new Quest(plan, this.io.randomInt(2 ** 31), this.io.randomInt(2 ** 31), fresh);
    this.rec.phase = 'match'; for (const p of this.rec.players) if (p) p.ready = false;
    this.changed();
    for (const i of SLOTS) this.sendQuest(i);
    this.io.setTicking(true);
  }
  private sendQuest(slot: Slot): void {
    const q = this.quest, { plan } = this.rec; if (!q || !plan) return;
    this.send(slot, { t: 'quest', dungeon: plan.dungeon, run: q.run, fresh: q.fresh, over: q.over });
    this.send(slot, { t: 'q', ...q.view(slot) });
    this.send(slot, { t: 'hold', on: q.frozen, ask: false });
  }
  /** Na história ninguém perde por queda: quem fica segue com a IA no lugar do outro. */
  private tickQuest(q: Quest): void {
    const online = [this.io.isOnline(0), this.io.isOnline(1)] as const;
    if (this.rec.phase !== 'match' || (!online[0] && !online[1])) { this.io.setTicking(false); return; }
    const was = q.frozen, { moved, curtain, events } = q.tick(online);
    if (was && (!q.frozen || curtain)) this.broadcast({ t: 'hold', on: false, ask: false });
    if (moved && (curtain || q.over || q.s.tick % SNAPSHOT_EVERY === 0)) for (const i of SLOTS) if (online[i]) this.send(i, { t: 'q', ...q.view(i) });
    if (q.frozen && (!was || curtain)) this.broadcast({ t: 'hold', on: true, ask: curtain });
    if (q.over || events.some((e) => e.k === 'story' && (e.e === 'fire' || e.e === 'refuse'))) this.keep(q);
    if (q.over) { this.rec.phase = 'over'; this.io.setTicking(false); this.changed(); }
  }
  /** A última fogueira, ou o começo do último duelo, sobrevive a um reinício do servidor. Capítulo vencido recomeça do começo. */
  private keep(q: Quest): void {
    const { plan } = this.rec, st = q.s.story!; if (!plan) return;
    plan.save = st.over === 'vitoria' ? null : structuredClone(st.save); this.io.save(this.rec);
  }

  private start(): void {
    const [a, b] = this.rec.players;
    if (!a || !b) return;
    const map: MapId = this.rec.map === 'sorteio' ? DRAWN_MAPS[this.io.randomInt(DRAWN_MAPS.length)]! : this.rec.map;
    this.match = createMatch({ map, mages: [a.mage, b.mage], seed: this.io.randomInt(2 ** 31) });
    this.seen = freshLastSeen(this.match);
    this.queues = [new InputQueue(), new InputQueue()];
    this.grace = [GRACE_TICKS, GRACE_TICKS];
    this.events = []; this.paused = false;
    this.rec.phase = 'match';
    for (const p of [a, b]) { p.again = false; p.ready = false; }
    this.changed();
    for (const i of SLOTS) this.sendStart(i);
    this.checkPresence();
    this.snapshot();
    this.io.setTicking(true);
  }

  private sendStart(slot: Slot): void {
    const [a, b] = this.rec.players;
    if (this.match && a && b) this.send(slot, { t: 'start', map: this.match.map as ArenaId, mages: [this.match.mages[0].kind, this.match.mages[1].kind], names: [a.name, b.name] });
  }

  private finish(ev: SimEvent[], reason: 'luta' | 'abandono'): void {
    this.events.push(...ev);
    this.snapshot();
    this.rec.phase = 'over';
    this.io.setTicking(false);
    this.broadcast({ t: 'over', winner: this.match?.winner === 1 ? 1 : 0, reason });
    this.changed();
  }

  private checkPresence(): void {
    const gone = SLOTS.filter((i) => !this.io.isOnline(i));
    if (gone.length === 0) {
      if (this.paused) { this.paused = false; this.broadcast({ t: 'resume' }); }
      return;
    }
    this.paused = true;
    if (gone.length === 2) this.io.setTicking(false); // ninguém olhando: não gasta cota
    else this.broadcast({ t: 'pause', slot: gone[0]!, left: Math.ceil(this.grace[gone[0]!] / TICK_RATE) });
  }

  private leave(slot: Slot): void {
    if (this.rec.phase === 'match' && this.match && !this.quest) this.finish(forfeit(this.match, slot), 'abandono');
    this.rec.players[slot] = null; this.quest?.exit(slot);
    this.io.close(slot, 1000, 'saiu');
    this.changed();
  }

  private toLobby(): void {
    this.rec.phase = 'lobby'; this.match = null; this.quest = null;
    for (const p of this.rec.players) if (p) { p.ready = false; p.again = false; }
  }

  private snapshot(): void {
    const m = this.match;
    if (!m || !this.seen) return;
    for (const i of SLOTS) {
      if (!this.io.isOnline(i)) continue;
      const foe = i === 0 ? 1 : 0;
      const hidden = isHidden(m, foe);
      this.send(i, { t: 's', s: viewFor(m, i, this.seen), ev: this.events.filter((e) => eventVisible(e, foe, hidden)), lead: this.queues[i].lead });
    }
    this.events = [];
  }

  private changed(): void {
    this.io.save(this.rec);
    const view = (i: Slot): LobbyPlayer | null => {
      const p = this.rec.players[i];
      return p && { name: p.name, mage: p.mage, ready: p.ready, again: p.again, online: this.io.isOnline(i) };
    };
    this.broadcast({ t: 'lobby', phase: this.rec.phase, map: this.rec.map, players: [view(0), view(1)], ...(this.rec.plan ? { plan: { dungeon: this.rec.plan.dungeon, fire: !!this.rec.plan.save } } : {}) });
  }

  private send(slot: Slot, msg: ServerMessage): void { this.io.send(slot, JSON.stringify(msg)); }
  private broadcast(msg: ServerMessage): void { const text = JSON.stringify(msg); for (const i of SLOTS) this.io.send(i, text); }
}
