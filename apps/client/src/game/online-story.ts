import type { ClientMessage, ObjPatch } from '@bm/protocol';
import { type Input, type MatchState, type ObjState, type SimEvent, StoryBtn, type Tape, type Wisp } from '@bm/sim';
import { OnlineSession } from './online-session.ts';
import { type Aimer, type InputSource, type RenderState, type StoryPlay, fromWisp, lerpWisp } from './session.ts';
import { paired } from '../story/gramado-modo.ts';
import { nearest } from './story-session.ts';

const other = (i: 0 | 1): 0 | 1 => (i === 0 ? 1 : 0);
/** Uma dungeon em dupla pela rede. O servidor conduz a dungeon; aqui se prevê só o mago desta pessoa. */
export class OnlineStorySession extends OnlineSession implements StoryPlay {
  readonly story = true;
  /** A tentativa, para saber se quem se reconectou voltou à mesma. */
  readonly run: number; readonly fresh: boolean;
  /** A tentativa já tinha acabado quando esta pessoa voltou. */
  readonly late: boolean;
  /** 0 conduz `lead`; 1, o outro mago. Muda quando alguém cai. */
  private seat: 0 | 1;
  private obj: ObjState[] = []; private play: Tape[] = [];
  /** O servidor quer saber se o que acabou de chegar abriu uma cena aqui. */
  asked = false;
  /** Tentando voltar à sala. */
  offline = false;
  /** Esta pessoa está numa cena, numa carta ou no menu. */
  away = false;
  /** A resposta à pergunta de antes do duelo: vai em todos os comandos até a pergunta sair da tela. */
  private readonly said: { b: number };

  constructor(name: string, slot: 0 | 1, q: { run: number; fresh: boolean; over: boolean }, source: InputSource, send: (m: ClientMessage) => void) {
    const said = { b: 0 }; super([name, ''], slot, (a) => { const i = source(a); return said.b ? { ...i, b: i.b | said.b } : i; }, send); this.said = said; this.seat = slot; this.run = q.run; this.fresh = q.fresh; this.late = q.over;
  }

  onQuest(m: { s: MatchState; obj: ObjPatch[]; ev: SimEvent[]; lead: number; seat: 0 | 1; play?: Tape[] }, now: number): void {
    if (m.obj.length) { this.obj = this.obj.slice(); for (const [i, hp, t, v] of m.obj) this.obj[i] = { hp, t, v }; } // lista nova: os estados anteriores guardam a deles
    if (m.play) this.play = m.play;
    this.seat = m.seat; const story = m.s.story!; if (!story.lawn?.duel?.ask) this.said.b = 0;
    this.onSnapshot({ ...m.s, obj: this.obj, story: story.turn ? { ...story, turn: { ...story.turn, play: this.play } } : story }, m.ev, m.lead, now);
  }
  /** O lugar desta pessoa na história: 1 é a segunda. */ get seated(): 0 | 1 { return this.seat; }
  answer(b: number): void { this.said.b = b; }
  /** O segundo mago é o Barão ou o Tales, e esta pessoa o conduz. */
  private baron(s: MatchState): boolean { return this.seat === 1 && paired(s) && !!s.story!.lawn!.duel?.human; }
  /** O outro mago está nas mãos da outra pessoa. */
  get coop(): boolean { return this.latest?.story?.coop ?? false; }
  /** O chefe tirou da luta o mago desta pessoa. */
  get watching(): boolean { const s = this.latest; if (this.seat === 0 || !s) return false; return paired(s) ? !this.baron(s) && !s.story!.wisp : !!s.story!.duo && s.story!.away; }
  get helper(): boolean { const s = this.latest; return this.seat === 1 && !!s && !s.story!.duo && (!paired(s) || !!s.story!.wisp); }
  get lead(): 0 | 1 { return this.viewer; }
  get state(): MatchState { return this.seen(this.latest!); }
  hold(on: boolean): void { this.asked = false; this.away = on; if (on) this.paused = true; this.send({ t: 'busy', on }); }

  /** Cada pessoa vê a história com o seu mago no lugar de quem conduz. */
  private seen(s: MatchState): MatchState { return { ...s, story: { ...s.story!, lead: this.who(s) } }; }
  protected override who(s: MatchState): 0 | 1 { const st = s.story!; if (this.baron(s)) return 1; return this.seat === 0 || !st.duo || st.away ? st.lead : other(st.lead); }
  protected override own(s: MatchState): 0 | 1 | -1 { const st = s.story!; if (this.baron(s)) return st.lawn!.stage === 'mais' ? -1 : 1; return this.seat === 1 && (!st.duo || st.away) ? -1 : this.who(s); }
  protected override ended(s: MatchState): boolean { return !!s.story!.over; }
  protected override aimer(s: MatchState): Aimer { const me = this.who(s); return nearest(s, { me: this.helper ? fromWisp(s.mages[me], s.story!.wisp) : s.mages[me], foe: s.mages[other(me)] }); }
  /** A outra pessoa, na previsão, fica parada. Sem ela, a IA daqui decide igual à do servidor. */
  protected override pair(mine: Input, s: MatchState): [Input, Input] {
    const lead = s.mages[s.story!.lead], mate = s.mages[other(s.story!.lead)];
    if (this.seat === 1) return [{ b: 0, a: lead.aim, d: lead.ad }, { ...mine, b: mine.b | StoryBtn.Here }];
    return [mine, { b: this.coop ? StoryBtn.Here : 0, a: mate.aim, d: mate.ad }];
  }
  protected override compose(now: number, t: number): RenderState {
    const rs = super.compose(now, t), auth = this.latest!.story!, st = rs.s.story!, wisp = this.helper ? st.wisp : this.wispAt(now);
    const { wisp: _, ...rest } = st; void _;
    return { ...rs, s: { ...rs.s, story: { ...rest, ...(wisp ? { wisp } : {}), lead: this.viewer, over: auth.over, down: auth.down, coop: auth.coop } } };
  }
  /** A Vela da outra pessoa aparece no passado, como o rival no x1. */
  private wispAt(now: number): Wisp | undefined {
    const [a, b, t] = this.past(now), from = a.story?.wisp, to = b.story?.wisp; return from && to ? lerpWisp(from, to, t) : to;
  }
}
