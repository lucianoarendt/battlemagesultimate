import { DUNGEONS, type LawnStage, type MageId, type RoomState } from '@bm/sim';
import { LAWN_FIRST } from './gramado-cenas.ts';

/** O capítulo usa quase o dobro das folhas dos outros, e um celular não guarda todas abertas. Aqui se diz quais cada parte pede; o resto sai da memória. */
const ROOMS = DUNGEONS.gramado.rooms, BOSS = ROOMS.findIndex((r) => r.id === 'estufa');
const ACTORS = ['gramado', 'gramado_dupla', 'gramado_perto', 'parque', 'relogio_parque', 'relogio_torre'];
const WARD_SCENES = new Set(['roberson', 'ignara', 'nivea_fala', 'nivea', 'voltaire_fala', 'voltaire', 'crona_fala', 'crona', 'amora_fala', 'amora']);
/** As cenas das alas. */
export const WARDS = [...ACTORS, 'cena_gram_afetos', 'cena_gram_calor', 'cena_gram_cais', 'cena_gram_estufa', 'cena_gram_gavetas', 'cena_gram_gelo', 'cena_gram_horas', 'cena_gram_sebe', 'cena_gram_sede'];
/** Da estufa ao banco: o Barão e as cinco alas vistas de longe. */
export const BARON = [...ACTORS, 'barao_perto', 'cena_gram_afetos', 'cena_gram_calor', 'cena_gram_estufa', 'cena_gram_gavetas', 'cena_gram_gelo', 'cena_gram_horas', 'cena_gram_sebe'];
/** A cena do fim, que passa por quase todos os capítulos. */
export const FAREWELL = [...ACTORS, 'mage_necromante', 'mage_amora', 'barao_perto', 'cena_gelo', 'cena_gelo_ceu', 'cena_gram_alto', 'cena_gram_cais', 'cena_gram_calor', 'cena_gram_sebe', 'cena_gram_sede', 'cena_gram_torta', 'cena_parque_casinha', 'cena_relogio_lar', 'cena_rio', 'cena_torre_rua_noite', 'cena_vila', 'cena_vila_ceu', 'posters_ruinas', 'posters_torre', 'relogio', 'relogio_gente', 'v1_fundo', 'v1_mago', 'v1_orbe'];

/** O que uma cena do capítulo pede, para quem a vê fora de hora ou chega nela antes das imagens. */
export const sceneSheets = (id: string): readonly string[] => id === 'fim' ? FAREWELL : id === 'abertura' ? LAWN_FIRST : WARD_SCENES.has(id) ? WARDS : BARON;
/** As folhas de agora em diante, até a próxima parte. Cada mago entra com a sala dele e sai depois da seguinte. */
export function lawnSheets(rooms: readonly RoomState[], stage: LawnStage = 'salas'): readonly string[] {
  if (stage === 'volta' || stage === 'cais') return FAREWELL;
  if (stage !== 'salas' || rooms[BOSS]) return ['mage_necromante', ...BARON];
  const next = rooms.findIndex((r) => r !== 2), at = next < 0 ? rooms.length : next, mates = new Set<MageId>(ROOMS.slice(Math.max(0, at - 1), at + 1).flatMap((r) => r.mate ?? []));
  return ['mage_necromante', ...[...mates].map((m) => `mage_${m}`), ...WARDS];
}
