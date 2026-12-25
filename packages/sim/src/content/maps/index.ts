import { loadMap } from '../load-map.ts';
import { cripta } from './cripta.ts';
import { floresta } from './floresta.ts';
import { gelo } from './gelo.ts';
import { vulcao } from './vulcao.ts';

/** Ordem = ordem na tela de seleção. Para adicionar um mapa, siga a skill `adicionar-mapa`. */
export const MAPS = { floresta: loadMap(floresta), cripta: loadMap(cripta), vulcao: loadMap(vulcao), gelo: loadMap(gelo) };
export type MapId = keyof typeof MAPS;
export const MAP_IDS = Object.keys(MAPS) as MapId[];
export const isMapId = (v: unknown): v is MapId => typeof v === 'string' && Object.hasOwn(MAPS, v);
