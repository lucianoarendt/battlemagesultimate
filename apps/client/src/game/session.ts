import { AIM_STEPS, type Input, type Mage, type MatchState, type SimEvent } from '@bm/sim';

/** Estado pronto para desenhar num instante: posições já interpoladas. */
export interface RenderState {
  s: MatchState;
  /** Tick fracionário do mundo e de cada mago (o rival online é mostrado um pouco no passado). */
  time: number;
  mageTime: [number, number];
}
export interface Aimer { me: Mage; foe: Mage; /** O rival está escondido: a ajuda de mira do controle não pode entregá-lo. */ hidden?: boolean }
export type InputSource = (a: Aimer) => Input;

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

function lerpList<T extends { id: number; x: number; y: number }>(prev: T[], cur: T[], t: number): T[] {
  if (cur.length === 0) return cur;
  const old = new Map(prev.map((p) => [p.id, p]));
  return cur.map((c) => { const p = old.get(c.id); return p ? { ...c, x: mixv(p.x, c.x, t), y: mixv(p.y, c.y, t) } : c; });
}

export function lerpState(prev: MatchState, cur: MatchState, t: number): MatchState {
  return {
    ...cur,
    mages: [lerpMage(prev.mages[0], cur.mages[0], t), lerpMage(prev.mages[1], cur.mages[1], t)],
    proj: lerpList(prev.proj, cur.proj, t),
    sums: lerpList(prev.sums, cur.sums, t),
  };
}
export const cloneState = (s: MatchState): MatchState => structuredClone(s);
