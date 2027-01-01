import type { Shot } from '../ui/cine.ts';
import { ARRIVAL } from './gramado-chegada.ts';
import { CRONA, CRONA_TALK, IGNARA, NIVEA, NIVEA_TALK, ROBERSON, VOLTAIRE, VOLTAIRE_TALK } from './gramado-despedidas.ts';

/** As cenas do Gramado, por momento. As falas são as do roteiro. */
export const GRAMADO = { abertura: ARRIVAL, roberson: ROBERSON, ignara: IGNARA, nivea_fala: NIVEA_TALK, nivea: NIVEA, voltaire_fala: VOLTAIRE_TALK, voltaire: VOLTAIRE, crona_fala: CRONA_TALK, crona: CRONA } satisfies Record<string, readonly Shot[]>;
export const LAWN_FIRST = [] as const, LAWN_LATER = [] as const;
