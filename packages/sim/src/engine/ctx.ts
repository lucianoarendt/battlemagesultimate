import { MAGES } from '../content/mages/index.ts';
import type { MageDef } from '../content/types.ts';
import type { MapDef } from '../content/load-map.ts';
import type { Mage, MatchState, SimEvent } from '../state.ts';

/** O que cada sistema do tick recebe. */
export interface Ctx { s: MatchState; map: MapDef; ev: SimEvent[] }

export const mageDef = (m: Mage): MageDef => MAGES[m.kind];
export const other = (i: number): 0 | 1 => (i === 0 ? 1 : 0);
export const targetable = (m: Mage): boolean => !m.dead && !m.ghost;
export const nextId = (s: MatchState): number => ++s.nid;
/** Dono dos inimigos da história. */
export const FOE = 2;
/** Um inimigo dentro do perfume não tem lado: o golpe dele sai com o dono WILD + id e fere todos, menos ele. */
export const WILD = 100;
/** Donos: 0 e 1 são magos; -1 é o cenário, que atinge todos. Na história os dois magos são do mesmo lado. */
/** Quem para o tempo não é parado por ele. */
const keepsTime = (m: Mage): boolean => mageDef(m).abilities.some((a) => a.effects.some((e) => e.type === 'zone' && !!e.halts));
/** O que pertence a este dono está parado no tempo? Vale para magos, tiros, áreas, invocações, muralhas e o cenário (-1). */
export function stilled(s: MatchState, owner: number): boolean {
  return !!s.halt && hostile(s, s.halt.o, owner) && !((owner === 0 || owner === 1) && keepsTime(s.mages[owner]));
}
/** O último duelo do Gramado, correndo: só ali os dois magos da história são rivais. */
export const dueling = (s: MatchState): boolean => s.story?.lawn?.stage === 'duelo' && s.story.lawn.duel?.ask === 0;
export const hostile = (s: MatchState, a: number, b: number): boolean => (s.story && !dueling(s) && (a === 0 || a === 1) && (b === 0 || b === 1) ? false : a !== b);
