import { loadMap } from '../load-map.ts';
import { cripta } from './cripta.ts';
import { floresta } from './floresta.ts';
import { gelo } from './gelo.ts';
import { gramado } from './gramado.ts';
import { masmorraCripta } from '../story/cripta.ts';
import { masmorraFloresta } from '../story/floresta.ts';
import { masmorraVulcao } from '../story/vulcao.ts';
import { masmorraGelo } from '../story/ruinas.ts';
import { masmorraRelogio } from '../story/relogio.ts';
import { masmorraParque } from '../story/parque.ts';
import { masmorraGramado } from '../story/gramado.ts';
import { masmorraTorre } from '../story/torre.ts';
import { vulcao } from './vulcao.ts';

/** Ordem = ordem na tela de seleção. Para adicionar um mapa, siga a skill `adicionar-mapa`. */
export const ARENAS = { floresta: loadMap(floresta), cripta: loadMap(cripta), vulcao: loadMap(vulcao), gelo: loadMap(gelo), gramado: loadMap(gramado) };
/** As arenas do x1 e as dungeons da história, no mesmo índice. Só as arenas aparecem na escolha e na rede. */
export const MAPS = { ...ARENAS, masmorra_cripta: loadMap(masmorraCripta), masmorra_floresta: loadMap(masmorraFloresta), masmorra_vulcao: loadMap(masmorraVulcao), masmorra_gelo: loadMap(masmorraGelo), masmorra_torre: loadMap(masmorraTorre), masmorra_relogio: loadMap(masmorraRelogio), masmorra_parque: loadMap(masmorraParque), masmorra_gramado: loadMap(masmorraGramado) };
export type ArenaId = keyof typeof ARENAS;
export type MapId = keyof typeof MAPS;
export const MAP_IDS = Object.keys(ARENAS) as ArenaId[];
/** As do sorteio. O gramado fica de fora: é de quem terminou a história, e só entra quando alguém o escolhe. */
export const DRAWN_MAPS = MAP_IDS.filter((id) => id !== 'gramado');
export const isMapId = (v: unknown): v is ArenaId => typeof v === 'string' && Object.hasOwn(ARENAS, v);
