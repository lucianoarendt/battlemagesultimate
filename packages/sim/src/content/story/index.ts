import type { MapId } from '../maps/index.ts';
import type { MageId } from '../mages/index.ts';
import { cripta } from './cripta.ts';
import { floresta } from './floresta.ts';
import { vulcaoDungeon as vulcao } from './vulcao.ts';
import { ruinas } from './ruinas.ts';
import { torre } from './torre.ts';
import { gramado } from './gramado.ts';
import { parque } from './parque.ts';
import { relogio } from './relogio.ts';
import type { DungeonDef } from './types.ts';

export * from './types.ts';
export { FOES } from './foes.ts';
export { LAWN } from './gramado.ts';
export { LENT, SOCKET_MAGES } from './barao.ts';
export { MOLTEN_WALL } from './bigorna.ts';
export { BOONS, CARRY, RELICS, STORY } from './relics.ts';

export const DUNGEONS = { cripta, floresta, vulcao, ruinas, torre, relogio, parque, gramado } satisfies Record<string, DungeonDef>;
export type DungeonId = keyof typeof DUNGEONS;
export const DUNGEON_IDS = Object.keys(DUNGEONS) as DungeonId[];
export const dungeonMap = (id: DungeonId): MapId => DUNGEONS[id].map as MapId;

export interface Chapter { n: number; name: string; tease: string; /** Mago que passa a valer no x1 ao terminar. */ frees: MageId | null; /** Ausente: ainda não foi feito. */ dungeon?: DungeonId }
export const CHAPTERS: readonly Chapter[] = [
  { n: 1, name: 'A Cripta', tease: 'Fuja do seu próprio túmulo.', frees: 'necromante', dungeon: 'cripta' },
  { n: 2, name: 'A Floresta', tease: 'A mata cai, e ninguém mais atravessa o rio.', frees: 'roberson', dungeon: 'floresta' },
  { n: 3, name: 'O Vulcão', tease: 'Alguém arde dentro da fornalha.', frees: 'ignara', dungeon: 'vulcao' },
  { n: 4, name: 'As Ruínas de Gelo', tease: 'O gelo guardava tudo. Até agora.', frees: 'nivea', dungeon: 'ruinas' },
  { n: 5, name: 'A Torre dos Raios', tease: 'Prometeram a ele o oitavo raio.', frees: 'voltaire', dungeon: 'torre' },
  { n: 6, name: 'O Relógio Partido', tease: 'Você já esteve aqui.', frees: 'cronos', dungeon: 'relogio' },
  { n: 7, name: 'O Parque Encantado', tease: 'Todos sorriem, e ninguém sabe por quê.', frees: 'amora', dungeon: 'parque' },
  { n: 8, name: 'O Gramado', tease: 'Onde tudo começou.', frees: null, dungeon: 'gramado' },
];
/**
 * Magos que a pessoa pode usar no x1. O Necromante é de todos desde o começo.
 * Um mago só fica preso quando o capítulo dele já existe: até lá, continua livre.
 */
export function freeMages(all: readonly MageId[], done: readonly number[], chapters: readonly Chapter[] = CHAPTERS): MageId[] {
  return all.filter((m) => { const c = chapters.find((x) => x.frees === m); return m === 'necromante' || !c?.dungeon || done.includes(c.n); });
}
