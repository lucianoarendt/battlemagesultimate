import { type DungeonConfig, FOES, type Input, type MatchState, StoryBtn, createDungeon } from '@bm/sim';
import { LocalSession } from './local-session.ts';
import { type Aimer, type InputSource, type StoryPlay, fromWisp } from './session.ts';

const IDLE: Input = { b: 0, a: 0, d: 0 };
/** Uma tentativa na dungeon. Roda como uma partida local: a primeira pessoa conduz um mago, e o outro é da IA ou da segunda pessoa. */
export class StorySession extends LocalSession implements StoryPlay {
  readonly story = true;
  private readonly hero: InputSource;
  /** Quem joga com o outro mago, se houver uma segunda pessoa. */
  guest: InputSource | null = null;
  /** A resposta à pergunta de antes do último duelo, enviada no próximo tick. */ private said = 0;
  constructor(cfg: DungeonConfig, name: string, hero: InputSource) {
    const s = createDungeon(cfg);
    super({ map: s.map, mages: [s.mages[0].kind, s.mages[1].kind], seed: cfg.seed, names: [name, 'Jogador 2'], viewer: null, sources: [hero, hero] }, s);
    this.hero = hero;
  }
  answer(b: number): void { this.said = b; }
  readonly helper = false;
  hold(on: boolean): void { this.paused = on; }
  get lead(): 0 | 1 { return this.state.story!.lead; }
  /** Com duas pessoas na mesma tela, a vista é dos dois. A Vela não a divide: ela é que acompanha o herói. */
  override get viewer(): 0 | 1 | null { const st = this.state?.story; return st?.coop && st.duo && !st.away ? null : st?.lead ?? 0; }
  protected override inputs(): [Input, Input] {
    const s = this.state, { lead } = this, mate = lead === 0 ? 1 : 0, st = s.story!, two = this.guest, said = this.said, baron = !!st.lawn?.duel?.human; this.said = 0;
    const ask = (who: InputSource, i: 0 | 1): Input => who(nearest(s, { me: !st.duo && !baron && i === mate ? fromWisp(s.mages[lead], st.wisp) : s.mages[i], foe: s.mages[i === 0 ? 1 : 0] }));
    const second = two ? ask(two, mate) : IDLE;
    return [ask(this.hero, lead), two ? { ...second, b: second.b | said | StoryBtn.Here } : IDLE];
  }
}
/** A ajuda de mira olha para o inimigo de pé mais à frente e mais perto. */
export function nearest(s: MatchState, { me, foe }: Aimer): Aimer {
  const facing = (me.aim / 1024) * Math.PI * 2; if (s.story?.lawn?.stage === 'duelo') return { me, foe: { ...foe, dead: false, ghost: false }, crowd: [foe] }; // o rival é o outro mago
  let best = { ...foe, dead: false, ghost: true }, bd = Infinity; const crowd: { x: number; y: number }[] = [];
  for (const sm of s.sums) {
    if (!sm.e || sm.hp <= 0 || sm.e.rise > 0) continue;
    const dx = sm.x - me.x, dy = sm.y - me.y, off = Math.abs(((Math.atan2(dy, dx) - facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI), d = Math.hypot(dx, dy) * (1 + off * 0.35) * (FOES[sm.s]!.boss ? 1.3 : 1);
    if (Math.hypot(dx, dy) < 620) crowd.push(sm);
    if (d < bd && d < 620) { bd = d; best = { ...foe, x: sm.x, y: sm.y, dead: false, ghost: false }; }
  }
  return { me, foe: best, crowd };
}
