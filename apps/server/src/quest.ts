import type { ObjPatch } from '@bm/protocol';
import { type DungeonId, type Input, type MatchState, type SimEvent, type StoryBeat, StoryBtn, type StorySave, TICK_RATE, type Tape, type Turn, createDungeon, step } from '@bm/sim';
import { InputQueue } from './input-queue.ts';

type Slot = 0 | 1;
const SLOTS = [0, 1] as const;
const other = (i: Slot): Slot => (i === 0 ? 1 : 0);

/** O capítulo que a sala vai jogar, como o anfitrião pediu. A fogueira se atualiza durante a partida. */
export interface QuestPlan { dungeon: DungeonId; boons: Record<string, number>; save: StorySave | null }
/** Momentos em que a tela pode abrir uma cena ou uma carta: a dungeon para até os dois responderem. */
const CURTAINS: ReadonlySet<StoryBeat> = new Set<StoryBeat>(['room', 'letter', 'half', 'siren', 'present', 'eighth', 'rescue', 'form',
  'way', 'post', 'order', 'latch', 'meet', 'take', 'refuse', 'mask', 'fifth', 'stay']);
/** O turno sem as gravações, que são grandes. */
const slim = (t: Turn): Turn => ({ ...t, play: [], rec: [{ ...t.rec[0], p: [], k: [] }, { ...t.rec[1], p: [], k: [] }] });
/** Quem já está pronto espera o outro no máximo este tanto por parada. */
export const PATIENCE = 90 * TICK_RATE;

/** Uma tentativa em dupla na dungeon: quem conduz quem, as paradas para cenas e o que cada um ainda não recebeu. Sem nada de rede. */
export class Quest {
  readonly s: MatchState;
  readonly run: number;
  readonly fresh: boolean;
  /** Lugar da sala que é a primeira pessoa da simulação, a que conduz `lead`. */
  first: Slot = 0;
  readonly queues: readonly [InputQueue, InputQueue] = [new InputQueue(), new InputQueue()];
  /** Já carregou o capítulo e pode conduzir um mago. */
  private readonly here: [boolean, boolean] = [false, false];
  /** Vendo cena, lendo ou no menu. */
  private readonly busy: [boolean, boolean] = [true, true];
  frozen = true;
  private left = PATIENCE;
  private events: [SimEvent[], SimEvent[]] = [[], []];
  /** Os objetos do mapa como cada um os tem. Vazio: ainda não recebeu nenhum. */
  private readonly known: [string[], string[]] = [[], []];
  /** O que os ecos do Relógio repetem, como cada um tem. */
  private readonly played: [Tape[] | null, Tape[] | null] = [null, null];

  constructor(plan: QuestPlan, seed: number, run: number, fresh: boolean) {
    this.s = createDungeon({ dungeon: plan.dungeon, boons: plan.boons, seed, ...(plan.save ? { save: plan.save } : {}) });
    this.run = run; this.fresh = fresh;
  }

  get over(): boolean { return this.s.story!.over !== ''; }
  seat(slot: Slot): 0 | 1 { return slot === this.first ? 0 : 1; }

  /** Chegou ou voltou: recebe o mapa inteiro. Só conduz alguém depois de responder que carregou. */
  enter(slot: Slot): void { this.known[slot] = []; this.played[slot] = null; this.events[slot] = []; this.queues[slot].release(); this.here[slot] = this.busy[slot] = false; }
  /** Saiu ou caiu: a IA, ou a outra pessoa, assume no tick seguinte. */
  exit(slot: Slot): void { this.here[slot] = false; this.busy[slot] = false; this.queues[slot].release(); }
  setBusy(slot: Slot, on: boolean): void { this.busy[slot] = on; if (!on) this.here[slot] = true; if (on) this.queues[slot].release(); }

  /** Um tick de relógio, só com alguém na sala. `online` diz quem está conectado. */
  tick(online: readonly [boolean, boolean]): { moved: boolean; curtain: boolean; events: readonly SimEvent[] } {
    const waiting = SLOTS.some((i) => online[i] && this.busy[i]);
    if (this.frozen && waiting) {
      if (SLOTS.some((i) => online[i] && !this.busy[i])) this.left--;
      if (this.left > 0) return { moved: false, curtain: false, events: [] };
      this.busy.fill(false);
    } else if (waiting) { this.freeze(); return { moved: false, curtain: false, events: [] }; }
    this.frozen = false; this.left = PATIENCE;
    this.sit([online[0] && this.here[0], online[1] && this.here[1]]);
    const n = this.s.tick + 1, two = other(this.first), mate = online[two] && this.here[two], one = this.queues[this.first].take(n), second = this.queues[two].take(n);
    const inputs: [Input, Input] = [one, mate ? { ...second, b: second.b | StoryBtn.Here } : { ...second, b: 0 }];
    const events = step(this.s, inputs), curtain = !this.over && events.some((e) => e.k === 'story' && CURTAINS.has(e.e));
    for (const i of SLOTS) this.events[i].push(...events);
    if (curtain) { for (const i of SLOTS) this.busy[i] = online[i]; this.freeze(); }
    return { moved: true, curtain, events };
  }
  private freeze(): void { this.frozen = true; this.left = PATIENCE; }

  /** Quem ficou sozinho assume a condução sem trocar de mago. Com um mago só em campo, ele é do anfitrião. */
  private sit(here: readonly [boolean, boolean]): void {
    const st = this.s.story!, pair = st.duo && !st.away, was = this.first;
    if (here[0] !== here[1]) this.first = here[0] ? 0 : 1; else if (here[0] && !pair) this.first = 0;
    if (this.first !== was && pair) st.lead = other(st.lead);
  }

  /** O que mandar a este lugar: o estado sem os objetos do mapa, e só os objetos que mudaram desde a última vez. */
  view(slot: Slot): { s: MatchState; obj: ObjPatch[]; ev: SimEvent[]; lead: number; seat: 0 | 1; play?: Tape[] } {
    const known = this.known[slot], obj: ObjPatch[] = [];
    this.s.obj.forEach(({ hp, t, v }, i) => { const key = `${hp},${t},${v}`; if (known[i] !== key) { known[i] = key; obj.push([i, hp, t, v]); } });
    const ev = this.events[slot]; this.events[slot] = [];
    const story = { ...this.s.story! }, { turn } = story, news = turn && this.played[slot] !== turn.play ? { play: turn.play } : {}; this.played[slot] = turn?.play ?? null; delete story.tapes;
    return { s: { ...this.s, obj: [], story: turn ? { ...story, turn: slim(turn) } : story }, obj, ev, lead: this.queues[slot].lead, seat: this.seat(slot), ...news };
  }
}
