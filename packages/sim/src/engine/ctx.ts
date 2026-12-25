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
/** Donos: 0 e 1 são magos; -1 é o cenário, que atinge os dois. */
export const isFoe = (owner: number, mageIdx: number): boolean => owner !== mageIdx;
