import type { Shot } from '../ui/cine.ts';
import { AMORA, AMORA_TALK, ENTER, GREENHOUSE, ORDER } from './gramado-afetos.ts';
import { BOSS, HALF, REFUSAL } from './gramado-barao.ts';
import { BENCH, BENCH_THEIRS, MASK, NAME, ONCE_MORE, THEIRS_CRACKED, THEIRS_WHOLE } from './gramado-duelo.ts';
import { END } from './gramado-fim.ts';
import { ARRIVAL } from './gramado-chegada.ts';
import { CRONA, CRONA_TALK, IGNARA, NIVEA, NIVEA_TALK, ROBERSON, VOLTAIRE, VOLTAIRE_TALK } from './gramado-despedidas.ts';

/** As cenas do Gramado, por momento. As falas são as do roteiro. `mais_dele` e `mais_dele_inteira` tocam no lugar de `mais` quando quem joga com o Barão ganha: com a máscara já rachada, ou ainda inteira. */
export const GRAMADO = { abertura: ARRIVAL, roberson: ROBERSON, ignara: IGNARA, nivea_fala: NIVEA_TALK, nivea: NIVEA, voltaire_fala: VOLTAIRE_TALK, voltaire: VOLTAIRE, crona_fala: CRONA_TALK, crona: CRONA, amora_fala: AMORA_TALK, amora: AMORA, estufa: GREENHOUSE, ordem: ORDER, entrada: ENTER, chefe: BOSS, metade: HALF, recusa: REFUSAL, mascara: MASK, mais: ONCE_MORE, banco: BENCH, banco_dele: BENCH_THEIRS, mais_dele: THEIRS_CRACKED, mais_dele_inteira: THEIRS_WHOLE, nome: NAME, fim: END } satisfies Record<string, readonly Shot[]>;
/** As folhas da chegada, e as que podem vir baixando durante o jogo. */
export const LAWN_FIRST = ['cena_gram_alto', 'cena_gram_cais', 'cena_gram_corredor', 'cena_gram_sede', 'cena_parque_mesa', 'gramado', 'gramado_dupla', 'gramado_perto', 'parque'] as const;
export const LAWN_LATER = ['mage_amora', 'barao_perto', 'cena_gelo', 'cena_gelo_ceu', 'cena_gram_afetos', 'cena_gram_calor', 'cena_gram_estufa', 'cena_gram_gavetas', 'cena_gram_gelo', 'cena_gram_horas', 'cena_gram_sebe', 'cena_gram_torta', 'cena_parque_casinha', 'cena_relogio_lar', 'cena_rio', 'cena_torre_rua_noite', 'cena_vila', 'cena_vila_ceu', 'posters_ruinas', 'posters_torre', 'relogio', 'relogio_gente', 'relogio_parque', 'relogio_torre', 'v1_fundo', 'v1_mago', 'v1_orbe'] as const;
