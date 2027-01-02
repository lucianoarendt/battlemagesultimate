import { AIM_STEPS, angleDiff, type Input, type Mage, type MatchState, type SimEvent, type Wisp } from '@bm/sim';

/** Estado pronto para desenhar num instante: posições já interpoladas. */
export interface RenderState {
  s: MatchState;
  /** Tick fracionário do mundo e de cada mago (o rival online é mostrado um pouco no passado). */
  time: number;
  mageTime: [number, number];
}
export interface Aimer { me: Mage; foe: Mage; /** O rival está escondido: a ajuda de mira do controle não pode entregá-lo. */ hidden?: boolean; /** Cópias iguais ao rival, inclusive para a ajuda de mira. */ alike?: readonly { x: number; y: number }[]; /** Na história: todos os inimigos de pé por perto, para quem aponta escolher entre eles. */ crowd?: readonly { x: number; y: number }[] }
/** Em quem a ajuda de mira pensa: entre o rival à vista e as cópias dele, o que estiver mais perto da direção pedida. */
export function sighted({ me, foe, hidden, alike }: Aimer, angle: number): { x: number; y: number } | null {
  const all = [...(alike ?? []), ...(foe.ghost || foe.dead || hidden ? [] : [foe])];
  const off = (t: { x: number; y: number }): number => Math.abs(angleDiff(Math.atan2(t.y - me.y, t.x - me.x), angle));
  return all.reduce<{ x: number; y: number } | null>((best, t) => (!best || off(t) < off(best) ? t : best), null);
}
/** A Vela mira de onde ela está. */
export const fromWisp = (m: Mage, w: Wisp | undefined): Mage => (w ? { ...m, x: w.x, y: w.y, aim: w.a } : m);
export type InputSource = (a: Aimer) => Input;
/** Uma tentativa na dungeon, local ou em dupla pela rede. */
export interface StoryPlay extends Session {
  readonly story: true;
  /** O estado de agora, com `lead` no mago desta pessoa. */ readonly state: MatchState;
  /** O mago que esta pessoa conduz. */ readonly lead: 0 | 1;
  /** Esta pessoa conduz a Vela, e não um mago. */ readonly helper: boolean;
  /** O jogo está parado: por esta pessoa ou, em dupla pela rede, pela outra. */ readonly paused: boolean;
  /** Responde à pergunta de antes do último duelo. */ answer(b: number): void;
  /** Esta pessoa abriu ou fechou uma cena, uma carta ou o menu. */ hold(on: boolean): void;
}

/** Uma partida em andamento, venha de onde vier. */
export interface Session {
  readonly names: [string, string];
  /** Lado do jogador; null quando os dois lados estão na mesma tela. */
  readonly viewer: 0 | 1 | null;
  /** Uma dungeon da história, e não uma luta entre magos. */
  readonly story?: boolean;
  frame(now: number): RenderState | null;
  /** Eventos ainda não mostrados. */
  drain(): SimEvent[];
}

const SNAP = 70;
const mixv = (a: number, b: number, t: number): number => (Math.abs(b - a) > SNAP ? b : a + (b - a) * t);

/** Mira entre dois instantes, sempre pelo lado mais curto da volta. */
export function lerpAim(a: number, b: number, t: number): number {
  const d = ((b - a + AIM_STEPS * 1.5) % AIM_STEPS) - AIM_STEPS / 2;
  return (a + d * t + AIM_STEPS) % AIM_STEPS;
}

export const lerpMage = (a: Mage, b: Mage, t: number): Mage => (Math.hypot(b.x - a.x, b.y - a.y) > SNAP ? b : { ...b, x: mixv(a.x, b.x, t), y: mixv(a.y, b.y, t), aim: lerpAim(a.aim, b.aim, t) });

export function lerpList<T extends { id: number; x: number; y: number }>(prev: T[], cur: T[], t: number): T[] {
  if (cur.length === 0) return cur;
  const old = new Map(prev.map((p) => [p.id, p]));
  return cur.map((c) => { const p = old.get(c.id); return p && Math.hypot(c.x - p.x, c.y - p.y) <= SNAP ? { ...c, x: mixv(p.x, c.x, t), y: mixv(p.y, c.y, t) } : c; });
}

export function lerpState(prev: MatchState, cur: MatchState, t: number): MatchState {
  return {
    ...cur,
    mages: [lerpMage(prev.mages[0], cur.mages[0], t), lerpMage(prev.mages[1], cur.mages[1], t)],
    proj: lerpList(prev.proj, cur.proj, t),
    sums: lerpList(prev.sums, cur.sums, t),
    ...(cur.story?.wisp && prev.story?.wisp ? { story: { ...cur.story, wisp: lerpWisp(prev.story.wisp, cur.story.wisp, t) } } : {}),
  };
}
export const lerpWisp = (a: Wisp, b: Wisp, t: number): Wisp => ({ ...b, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const cloneState = (s: MatchState): MatchState => structuredClone(s);
