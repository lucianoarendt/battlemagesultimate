import type { Shot } from '../ui/cine.ts';
import { AMORA, AMORA_TALK, ENTER, GREENHOUSE, ORDER } from './gramado-afetos.ts';
import { BOSS, HALF, REFUSAL } from './gramado-barao.ts';
import { BENCH, BENCH_THEIRS, MASK, NAME, ONCE_MORE, THEIRS_CRACKED, THEIRS_WHOLE } from './gramado-duelo.ts';
import { END } from './gramado-fim.ts';
import { ARRIVAL } from './gramado-chegada.ts';
import { CRONA, CRONA_TALK, IGNARA, NIVEA, NIVEA_TALK, ROBERSON, VOLTAIRE, VOLTAIRE_TALK } from './gramado-despedidas.ts';

/** As cenas do Gramado, por momento. As falas são as do roteiro. */
export const GRAMADO = { abertura: ARRIVAL, roberson: ROBERSON, ignara: IGNARA, nivea_fala: NIVEA_TALK, nivea: NIVEA, voltaire_fala: VOLTAIRE_TALK, voltaire: VOLTAIRE, crona_fala: CRONA_TALK, crona: CRONA, amora_fala: AMORA_TALK, amora: AMORA, estufa: GREENHOUSE, ordem: ORDER, entrada: ENTER, chefe: BOSS, metade: HALF, recusa: REFUSAL, mascara: MASK, mais: ONCE_MORE, banco: BENCH, banco_dele: BENCH_THEIRS, mais_dele: THEIRS_CRACKED, mais_dele_inteira: THEIRS_WHOLE, nome: NAME, fim: END } satisfies Record<string, readonly Shot[]>;
export const LAWN_FIRST = [] as const, LAWN_LATER = [] as const;
