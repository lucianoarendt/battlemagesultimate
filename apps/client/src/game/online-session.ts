import type { ClientMessage } from '@bm/protocol';
import { type Input, type Mage, type MatchState, NO_INPUT, type SimEvent, type Summon, TICK_RATE, doublesOf, step } from '@bm/sim';
import { type InputSource, type RenderState, type Session, cloneState, lerpList, lerpMage, lerpState } from './session.ts';

/** Atraso de exibição do rival, em ticks: cobre a distância entre dois snapshots e um pouco de variação da rede. */
const FOE_DELAY = 3;
const HEARTBEAT_MS = 400;
const AIM_MS = 50;
const HISTORY = 90;
const MAX_STEPS = 10;

/**
 * Partida autoritativa com predição: o servidor manda o estado; aqui a mesma simulação avança com as entradas
 * que ele ainda não viu. O rival é interpolado entre snapshots; o próprio mago responde na hora.
 */
export class OnlineSession implements Session {
  readonly names: [string, string];
  readonly viewer: 0 | 1;
  private readonly source: InputSource;
  private readonly send: (m: ClientMessage) => void;
  private latest: MatchState | null = null;
  private pred: MatchState | null = null;
  private prev: MatchState | null = null;
  private buffer: MatchState[] = [];
  private history = new Map<number, Input>();
  private sent: Input = { ...NO_INPUT };
  private sentAt = 0;
  private events: SimEvent[] = [];
  /** serverTick(now) = now * TICK_RATE / 1000 + offset */
  private offset = -Infinity;
  private margin = 1.5;
  private err = { x: 0, y: 0 };
  private maxTick = 0;
  rtt = 60;
  paused = false;

  constructor(names: [string, string], viewer: 0 | 1, source: InputSource, send: (m: ClientMessage) => void) {
    this.names = names; this.viewer = viewer; this.source = source; this.send = send;
  }

  get authoritative(): MatchState | null { return this.latest; }

  onSnapshot(s: MatchState, ev: SimEvent[], lead: number, now: number): void {
    const seenOffset = s.tick - (now * TICK_RATE) / 1000;
    const jump = Math.abs(seenOffset - this.offset);
    if (!Number.isFinite(this.offset) || jump > 8) { this.offset = seenOffset; this.pred = null; this.buffer = []; }
    else if (seenOffset > this.offset) this.offset = seenOffset;
    else this.offset += (seenOffset - this.offset) * 0.03;
    if (lead < 0) this.margin = Math.min(6, this.margin + 0.25); else if (lead > 3) this.margin = Math.max(1, this.margin - 0.02);

    const roundChanged = this.latest?.round !== s.round;
    this.latest = s;
    this.buffer.push(s);
    if (this.buffer.length > 20) this.buffer.shift();
    // Conjuração e disparo próprios já foram mostrados pela predição.
    const me = this.viewer;
    this.events.push(...ev.filter((e) => !((e.k === 'cast' && e.m === me) || (e.k === 'shoot' && e.o === me) || ((e.k === 'blink' || e.k === 'swap') && e.m === me))));
    this.rebase(s, roundChanged);
  }

  private rebase(s: MatchState, hard: boolean): void {
    const me = this.viewer, before = this.pred;
    const target = Math.min(Math.max(before?.tick ?? 0, s.tick), s.tick + 40);
    const next = cloneState(s);
    let prev = next;
    while (next.tick < target) {
      if (next.tick === target - 1) prev = cloneState(next);
      step(next, this.pair(this.history.get(next.tick + 1) ?? this.sent, next.mages[me === 0 ? 1 : 0]));
    }
    if (before && !hard && before.tick === next.tick) {
      const a = before.mages[me], b = next.mages[me];
      const dx = a.x - b.x, dy = a.y - b.y;
      if (Math.hypot(dx, dy) < 60) { this.err.x += dx; this.err.y += dy; } else this.err = { x: 0, y: 0 };
    } else this.err = { x: 0, y: 0 };
    this.pred = next;
    this.prev = prev === next ? cloneState(next) : prev;
    for (const k of this.history.keys()) if (k < s.tick - 5) this.history.delete(k);
  }

  /** O rival, na predição, fica parado olhando para onde estava: errar pouco é melhor que inventar. */
  private pair(mine: Input, foe: Mage): [Input, Input] {
    const his: Input = { b: 0, a: foe.aim, d: foe.ad };
    return this.viewer === 0 ? [mine, his] : [his, mine];
  }

  private serverTick(now: number): number { return (now * TICK_RATE) / 1000 + this.offset; }

  private sample(tick: number, now: number): Input {
    const p = this.pred!, me = p.mages[this.viewer], foe = p.mages[this.viewer === 0 ? 1 : 0];
    const i = this.source({ me, foe, alike: doublesOf(p, this.viewer === 0 ? 1 : 0) });
    const aimMoved = Math.abs(i.a - this.sent.a) > 3 || Math.abs(i.d - this.sent.d) > 16;
    if (i.b !== this.sent.b || (aimMoved && now - this.sentAt >= AIM_MS) || now - this.sentAt >= HEARTBEAT_MS) {
      this.sent = i; this.sentAt = now;
      this.send({ t: 'i', n: tick, ...i });
    }
    // Só vale o que o servidor também vai usar.
    this.history.set(tick, this.sent);
    if (this.history.size > HISTORY) this.history.delete(this.history.keys().next().value!);
    return this.sent;
  }

  frame(now: number): RenderState | null {
    if (!this.latest || !this.pred || !this.prev) return null;
    const exact = this.serverTick(now) + (this.rtt * TICK_RATE) / 1000 + this.margin;
    if (!this.paused && this.latest.phase !== 'matchEnd') {
      const target = Math.floor(exact);
      if (target - this.pred.tick > 30) this.pred.tick = target - 1; // aba dormiu: o próximo snapshot acerta o resto
      for (let n = 0; this.pred.tick < target && n < MAX_STEPS; n++) {
        this.prev = cloneState(this.pred);
        const tick = this.pred.tick + 1;
        const ev = step(this.pred, this.pair(this.sample(tick, now), this.pred.mages[this.viewer === 0 ? 1 : 0]));
        if (tick <= this.maxTick) continue;
        this.maxTick = tick;
        this.events.push(...ev.filter((e) => ((e.k === 'cast' || e.k === 'blink' || e.k === 'swap') && e.m === this.viewer) || (e.k === 'shoot' && e.o === this.viewer)));
      }
    }
    return this.compose(now, Math.max(0, Math.min(1, exact - this.pred.tick)));
  }

  /** A carga vem do servidor, menos entre a previsão soltar a suprema e ele confirmar: aí a barra já aparece gasta. */
  private charge(mine: MatchState['mages'][0], auth: MatchState['mages'][0]): number {
    return mine.us && !auth.us && auth.uc > mine.uc ? mine.uc : auth.uc;
  }

  private compose(now: number, t: number): RenderState {
    const auth = this.latest!, me = this.viewer, foe = me === 0 ? 1 : 0;
    this.err.x *= 0.86; this.err.y *= 0.86;
    const s = lerpState(this.prev!, this.pred!, t);
    const mine = { ...s.mages[me], x: s.mages[me].x + this.err.x, y: s.mages[me].y + this.err.y, hp: auth.mages[me].hp, dead: auth.mages[me].dead, uc: this.charge(s.mages[me], auth.mages[me]) };
    if (auth.phase !== 'fight') Object.assign(mine, { x: auth.mages[me].x, y: auth.mages[me].y, at: auth.mages[me].at, an: auth.mages[me].an });
    const [his, hisTime] = this.foeAt(this.serverTick(now) - FOE_DELAY, foe);
    // As cópias do rival andam no mesmo passado que ele: adiantadas, entregariam qual é a verdadeira.
    const twins = this.doublesAt(this.serverTick(now) - FOE_DELAY, foe), sums = [...s.sums.filter((sm) => sm.o !== foe || !twins.ids.has(sm.id)), ...twins.at];
    const mages: MatchState['mages'] = me === 0 ? [mine, his] : [his, mine];
    const time = this.pred!.tick - 1 + t, myTime = auth.phase === 'fight' ? time : Math.max(auth.tick, this.serverTick(now));
    // Quem é parado sente na hora, pela predição; quem para o tempo espera o servidor dizer que pegou.
    const { halt: guess, ...rest } = s, halt = (guess ?? auth.halt)?.o === me ? auth.halt : guess;
    return {
      s: { ...rest, ...(halt ? { halt } : {}), mages, sums, phase: auth.phase, pt: auth.pt, score: auth.score, winner: auth.winner, round: auth.round, obj: auth.obj, ft: auth.ft },
      time, mageTime: me === 0 ? [myTime, hisTime] : [hisTime, myTime],
    };
  }

  private doublesAt(tick: number, foe: 0 | 1): { ids: Set<number>; at: Summon[] } {
    const buf = this.buffer, ids = new Set(doublesOf(this.pred!, foe).map((sm) => sm.id));
    let i = buf.length - 1; while (i > 0 && buf[i - 1]!.tick > tick) i--;
    const b = buf[i]!, a = buf[i - 1] ?? b, at = lerpList(doublesOf(a, foe), doublesOf(b, foe), Math.max(0, Math.min(1, (tick - a.tick) / (b.tick - a.tick || 1))));
    for (const sm of at) ids.add(sm.id);
    return { ids, at };
  }

  private foeAt(tick: number, foe: 0 | 1): [Mage, number] {
    const buf = this.buffer, last = buf[buf.length - 1]!;
    if (last.phase === 'matchEnd') return [last.mages[foe], Math.max(last.tick, tick)];
    for (let i = buf.length - 1; i > 0; i--) {
      const a = buf[i - 1]!, b = buf[i]!;
      if (a.tick > tick || b.tick < tick) continue;
      if (a.round !== b.round || !!a.mages[foe].ghost !== !!b.mages[foe].ghost) return [b.mages[foe], tick];
      return [lerpMage(a.mages[foe], b.mages[foe], (tick - a.tick) / (b.tick - a.tick || 1)), tick];
    }
    return [last.mages[foe], Math.min(tick, last.tick + 6)];
  }

  drain(): SimEvent[] { const e = this.events; this.events = []; return e; }
}
