import { type Input, type LastSeen, type MatchConfig, type MatchState, type SimEvent, TICK_RATE, createMatch, doublesOf, freshLastSeen, isHidden, step, viewFor } from '@bm/sim';
import { type InputSource, type RenderState, type Session, cloneState, lerpState } from './session.ts';

export interface LocalOptions extends MatchConfig { names: [string, string]; viewer: 0 | 1 | null; sources: [InputSource, InputSource] }

/** Partida sem rede: treino, dois no teclado e a luta de demonstração do menu. */
export class LocalSession implements Session {
  readonly names: [string, string];
  private readonly side: 0 | 1 | null;
  readonly state: MatchState;
  paused = false;
  /** Parada até as folhas de desenho chegarem. */
  held = false;
  private prev: MatchState;
  private readonly seen: LastSeen;
  private readonly sources: [InputSource, InputSource];
  private events: SimEvent[] = [];
  private last = 0;
  private acc = 0;

  constructor(o: LocalOptions, state = createMatch(o)) {
    this.names = o.names; this.side = o.viewer; this.sources = o.sources;
    this.state = state;
    this.prev = cloneState(this.state);
    this.seen = freshLastSeen(this.state);
  }

  get viewer(): 0 | 1 | null { return this.side; }
  /** Os comandos deste tick, na ordem que a simulação espera. */
  protected inputs(): [Input, Input] {
    const [a, b] = this.state.mages;
    return [this.sources[0]({ me: a, foe: b, hidden: isHidden(this.state, 1), alike: doublesOf(this.state, 1) }), this.sources[1]({ me: b, foe: a, hidden: isHidden(this.state, 0), alike: doublesOf(this.state, 0) })];
  }

  frame(now: number): RenderState {
    const dt = Math.min(0.25, (now - (this.last || now)) / 1000);
    this.last = now;
    if (!this.paused && !this.held) this.acc += dt * TICK_RATE;
    while (this.acc >= 1) {
      this.acc--;
      this.prev = cloneState(this.state);
      this.events.push(...step(this.state, this.inputs()));
    }
    const time = this.state.tick - 1 + this.acc;
    const shown = this.side === null ? this.state : viewFor(this.state, this.side, this.seen);
    return { s: lerpState(this.prev, shown, this.acc), time, mageTime: [time, time] };
  }
  drain(): SimEvent[] { const e = this.events; this.events = []; return e; }
}
