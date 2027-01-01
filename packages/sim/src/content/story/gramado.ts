import { TILE } from '../../constants.ts';
import type { MapSource } from '../types.ts';
import { type Block, hall, layout } from './layout.ts';
import type { DungeonDef, Spawn, SteamDef } from './types.ts';

/**
 * Capítulo 8. Aqui tudo só funciona enquanto alguém fica no posto. Sobe-se pela esquerda, deixando um mago em cada ala, e
 * desce-se pela direita, sozinho, até o gramado, que está no meio. `O` é roda lisa, `m` a boca do cano, `d` a roda com desenho
 * em terra e `I` a da boia, `S` sebe, `x` a cabine do guarda. As plantas usam células da sala; `put` soma o canto dela.
 */
const AT = {
  cais: [34, 74], calor: [4, 62], lembrancas: [2, 40], respostas: [14, 12], horas: [50, 4], fogueira: [70, 23],
  afetos: [72, 33], galeria: [72, 55], ensaio: [96, 55], estufa: [66, 75], gramado: [32, 36],
} as const;
type Room = keyof typeof AT;
const PLANS: Record<Room, readonly string[]> = {
  cais: [
    '..........................',
    '..........................',
    '..........................',
    '.........................m',
    '..........................',
    '.......O..........O.......',
    '..........................',
    '...........oooo...........',
    '..........................',
    'm.........................',
    '............@&............',
    '..........................',
    '==========================',
    '==========================',
    '====================I=====',
    '=========================='],
  calor: [
    '..................Z.......',
    '..................Z.......',
    '..................Z...d...',
    '..................Z.......',
    '..................Z.......',
    '..................ZZZZZZZZ',
    '............oo............',
    '............oo............',
    '......O.....oo............',
    '..........................',
    '.........................m',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
    '..........................'],
  lembrancas: [
    '........................',
    '........................',
    '........................',
    '........................',
    '...oo...................',
    '...............uuuuuuu..',
    '...............uuuuuuu..',
    '...............uuuuuuu..',
    '...............uuuduuu..',
    '.....O.........uuuuuuu..',
    '...............uuuuuuu..',
    '...............uuuuuuu..',
    '........................',
    '...oo...................',
    'm.......................',
    '........................',
    '........................',
    '........................'],
  respostas: [
    '..............r.....#.......',
    '....................#...d...',
    '....................#.......',
    '....SSSSS...........#.......',
    '........S...........###vvv##',
    '........S....SSSS...###vvv##',
    '........S...........###vvv##',
    '............................',
    '............................',
    '..l..SSS............S.......',
    '..............SSSS..S.......',
    '..........O.........S.......',
    '............................',
    '...SSSS....................m',
    '............................',
    '............................'],
  horas: [
    '.......#.....m............',
    '....d..#..................',
    '.......#..................',
    '.......#..................',
    '###vvv##...........O......',
    '###vvv##..................',
    '###vvv##..................',
    '......n...................',
    '.............oo...........',
    '..........................',
    '..........................',
    '..........................',
    '.........O................',
    '..........................',
    '..........................',
    '..........................'],
  fogueira: ['............', '............', '............', '.......F....', '............', '............', '............'],
  afetos: [
    '........................',
    '........................',
    '........................',
    '........................',
    '..................O.....',
    '.....SSS................',
    'm.......................',
    '........................',
    '............d.x.........',
    '........................',
    '.....O..................',
    '.................SSS....',
    '.......................m',
    '........................',
    '........................',
    '........................'],
  galeria: [
    '....................',
    '....................',
    '....................',
    'm...................',
    '....................',
    '........SSSS........',
    '....................',
    '....O..........O....',
    '....................',
    '........SSSS........',
    '....................',
    '...................m',
    '....................',
    '....................',
    '....................'],
  ensaio: Array.from({ length: 16 }, (_, r) => (r === 7 ? '...SSS......SSS...' : '..................')),
  estufa: ['....................', '....................', '.................l..', '........oo..........', '....................', '....................', '............o.......', '....................', '....................'],
  gramado: [
    '..................................',
    '..................................',
    '..................................',
    '.................d................',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '.........SSSSSSSSSSSSSSSS.........',
    '.........S..............S.........',
    '.........S..............S.........',
    '........mS..............S.........',
    '....d....S..............S....d....',
    '.........S..............Sm........',
    '.........S..............S.........',
    '.........S..............S.........',
    '.........S..............S.........',
    '.........S..............S.........',
    '.........S..............S.........',
    '.........S..............S.........',
    '..O......S..............S......O..',
    '.........S..............S.........',
    '.........SSSSSSSSSSSSSSSS.........',
    '..................................',
    '..................................',
    '..................................',
    '.........d..............d.........',
    '..................................',
    '..................................',
    '..................................',
    '..................................',
    '..................................'],
};
const put = (id: Room, c: number, r: number): [number, number] => [AT[id][0] + c, AT[id][1] + r];
const px = (id: Room, c: number, r: number): { x: number; y: number } => ({ x: (AT[id][0] + c) * TILE, y: (AT[id][1] + r) * TILE });
const rect = (id: Room): [number, number, number, number] => [...AT[id], PLANS[id][0]!.length, PLANS[id].length];
const block = (id: Room): Block => ({ at: AT[id], grid: PLANS[id] });
const col = (c: number, r: number): [number, number][] => [[c, r], [c, r + 1], [c, r + 2]], row = (c: number, r: number): [number, number][] => [[c, r], [c + 1, r], [c + 2, r]];

const DOORS: DungeonDef['doors'] = [
  { cells: col(31, 74), after: 'cais', seals: ['calor'] },
  { cells: row(12, 60), after: 'calor', seals: ['lembrancas'] },
  { cells: row(9, 39), after: 'lembrancas', seals: [] },
  { cells: col(12, 23), after: 'lembrancas', seals: ['respostas'] },
  { cells: col(42, 19), after: 'respostas', seals: [] },
  { cells: col(47, 11), after: 'respostas', seals: ['horas'] },
  { cells: row(73, 21), after: 'horas', seals: [] },
  { cells: row(73, 31), seals: ['afetos'] },
  { cells: row(83, 49), after: 'afetos', seals: [] },
  { cells: row(78, 54), seals: ['galeria'] },
  { cells: row(104, 54), seals: ['ensaio'] },
  { cells: row(78, 72), after: 'galeria', seals: [] },
  { cells: row(106, 73), after: 'ensaio', seals: [] },
  { cells: row(67, 73), latch: true, seals: [] },
  { cells: row(47, 68), seals: ['gramado'] },
  { cells: col(62, 80), last: true, seals: [] },
];
const shut = new Set(DOORS.flatMap((d) => d.cells.map(([c, r]) => `${c},${r}`)));

export const masmorraGramado: MapSource = {
  id: 'masmorra_gramado', name: 'O Gramado', desc: 'Onde tudo começou.', ambient: '#9aa88a', music: 1,
  mechanics: [],
  grid: layout(116, 92, [
    ...(Object.keys(AT) as Room[]).map(block),
    hall(30, 74, 4, 3), // do cais ao Calor
    hall(12, 58, 3, 4), // às Lembranças
    hall(9, 23, 3, 17), hall(12, 23, 2, 3), // às Respostas
    hall(42, 19, 5, 3), hall(44, 11, 3, 8), hall(47, 11, 3, 3), // às Horas
    hall(73, 20, 3, 3), // à fogueira
    hall(73, 30, 3, 3), // aos Afetos
    hall(83, 49, 3, 1), hall(78, 50, 29, 3), hall(78, 53, 3, 2), hall(104, 53, 3, 2), // a bifurcação
    hall(78, 70, 3, 5), hall(106, 71, 3, 7), hall(86, 78, 23, 3), // à estufa
    hall(67, 72, 3, 3), hall(47, 69, 23, 3), hall(47, 68, 3, 1), // ao gramado
    hall(60, 80, 6, 3), // o atalho até o cais
  ]).map((line, r) => [...line].map((ch, c) => (shut.has(`${c},${r}`) ? 'D' : ch)).join('')),
};

/** O gramado por dentro, em px. Os encaixes, na ordem de sempre: chama, lágrima, interrogação, ampulheta e lacre. */
export const LAWN = {
  sockets: [px('gramado', 9.5, 26.5), px('gramado', 4.5, 12.5), px('gramado', 17.5, 3.5), px('gramado', 29.5, 12.5), px('gramado', 24.5, 26.5)],
  /** O passeio de cascalho, no sentido do relógio a partir da chama: por ele o Barão anda, e nunca pela grama. */
  path: [[9.5, 26.5], [4.5, 12.5], [7.7, 7.3], [17.5, 3.5], [26.3, 7.3], [29.5, 12.5], [24.5, 26.5]].map(([c, r]) => px('gramado', c!, r!)),
  /** Onde ele apara a sebe, de costas, quando se chega. */ trims: px('gramado', 17.5, 24.3),
  /** O miolo de 2017, 14 por 13 células: x, y, largura e altura em px. */ green: [...Object.values(px('gramado', 10, 9)), 14 * TILE, 13 * TILE] as [number, number, number, number],
  /** Os cantos do duelo: você e ele. */ corners: [px('gramado', 12, 11), px('gramado', 22, 20)],
  center: px('gramado', 17, 15.5),
  /** O banco, na fileira de cima da sebe. */ bench: px('gramado', 17.5, 8.5),
  /** Passagens da sebe, em células do mapa: fechadas só no duelo. */
  gates: [...[16, 17, 18].map((c) => put('gramado', c, 8)), ...[11, 12, 13].flatMap((r) => [put('gramado', 9, r), put('gramado', 24, r)]), ...[12, 13, 14, 20, 21].map((c) => put('gramado', c, 22))],
  /** Por onde os vigias entram, e a beira do cais onde a caminhada termina. */ service: px('gramado', 17.5, 30.5), quay: px('cais', 18, 11),
  /** Por onde se leva o Tales, do gramado à beira do cais. */
  way: [px('gramado', 21, 22.5), px('gramado', 17.5, 25), px('gramado', 16.5, 33), [48.5, 70.5], [68.5, 70.5], [68.5, 77], [67.5, 81.5], [58, 81.5], px('cais', 20, 8.5), px('cais', 18, 11)].map((p) => (Array.isArray(p) ? { x: p[0]! * TILE, y: p[1]! * TILE } : p)),
} as const;

type Cells = [foe: string, ...at: [number, number][]];
const wave = (id: Room, ...foes: Cells[]): Spawn[] => foes.flatMap(([foe, ...at]) => at.map(([c, r]) => ({ foe, at: put(id, c, r) })));
const steam = (id: Room, ...list: [wheel: [number, number], jet: [number, number], face: 0 | 1][]): SteamDef[] => list.map(([w, j, left]) => ({ wheel: put(id, ...w), jet: put(id, ...j), face: left ? Math.PI : 0 }));
/** Onde as vitrines se abrem. */
const shelves = (id: Room, c: number, r: number, rare = false): { at: [number, number]; rare?: boolean } => ({ at: put(id, c, r), ...(rare ? { rare } : {}) });

export const gramado: DungeonDef = {
  chapter: 8, map: 'masmorra_gramado', name: 'O Gramado', hero: 'necromante', boss: 'barao', known: [0, 1, 2, 3, 4],
  doors: DOORS,
  rooms: [
    { id: 'cais', name: 'O cais', rect: rect('cais'), frag: 2, mate: 'roberson', post: 'roberson', steam: steam('cais', [[18, 5], [25, 3], 1], [[7, 5], [0, 9], 0]),
      waves: [wave('cais', ['vigia', [3, 7], [22, 7], [13, 2]]), wave('cais', ['vigia', [3, 2], [22, 2], [3, 10], [22, 10], [12, 2]])] },
    { id: 'calor', name: 'Divisão do Calor', rect: rect('calor'), frag: 3, mate: 'ignara', post: 'ignara', relic: shelves('calor', 10, 11), steam: steam('calor', [[6, 8], [25, 10], 1]),
      waves: [wave('calor', ['vigia', [9, 5], [9, 13], [3, 9]], ['cobrador', [4, 4]]), wave('calor', ['vigia', [15, 3], [3, 12], [20, 8]], ['cobrador', [5, 3], [12, 13]])] },
    { id: 'lembrancas', name: 'Divisão das Lembranças', rect: rect('lembrancas'), frag: 3, mate: 'nivea', post: 'nivea', relic: shelves('lembrancas', 8, 11), steam: steam('lembrancas', [[5, 9], [0, 14], 0]),
      waves: [wave('lembrancas', ['manequim', [7, 9], [13, 9]]), wave('lembrancas', ['manequim', [11, 3], [11, 13]], ['vigia', [3, 6], [18, 3]]), wave('lembrancas', ['manequim', [9, 4], [13, 13]], ['vigia', [3, 11], [20, 14]], ['cobrador', [18, 2]])] },
    { id: 'respostas', name: 'Divisão das Respostas', rect: rect('respostas'), frag: 3, mate: 'voltaire', post: 'voltaire', paper: 'placa', relic: shelves('respostas', 12, 8), steam: steam('respostas', [[10, 11], [27, 13], 1]),
      waves: [wave('respostas', ['jardineiro', [18, 8]], ['vigia', [15, 2], [22, 9]]), wave('respostas', ['jardineiro', [11, 2]], ['manequim', [10, 8], [18, 8]]), wave('respostas', ['jardineiro', [2, 2], [24, 9]], ['cobrador', [17, 3]], ['vigia', [12, 2], [17, 14]], ['manequim', [22, 14]])] },
    { id: 'horas', name: 'Divisão das Horas', rect: rect('horas'), frag: 3, mate: 'cronos', post: 'cronos', relic: shelves('horas', 13, 12), hand: { at: put('horas', 14, 8.5), length: 7 * TILE }, steam: steam('horas', [[19, 4], [13, 0], 0], [[9, 12], [13, 0], 0]),
      waves: [wave('horas', ['vigia', [17, 7], [21, 7], [7, 10], [12, 13]]), wave('horas', ['vigia', [22, 2], [5, 13]], ['manequim', [11, 4], [18, 11]], ['cobrador', [22, 12]]), wave('horas', ['vigia', [17, 2], [23, 5], [5, 11], [12, 14]], ['jardineiro', [21, 12]], ['cobrador', [10, 2]])] },
    { id: 'fogueira', name: 'A fogueira', rect: rect('fogueira'), frag: 0, mate: 'amora', waves: [] },
    { id: 'afetos', name: 'Divisão dos Afetos', rect: rect('afetos'), frag: 4, mate: 'amora', post: 'amora', relic: shelves('afetos', 12, 11), steam: steam('afetos', [[18, 4], [23, 12], 1], [[5, 10], [0, 6], 0]),
      waves: [wave('afetos', ['vigia', [20, 7], [8, 11], [20, 2]], ['manequim', [10, 5], [16, 11]]), wave('afetos', ['jardineiro', [20, 12], [3, 12]], ['vigia', [21, 4], [3, 8]], ['cobrador', [20, 9]]), wave('afetos', ['manequim', [8, 4], [17, 8]], ['vigia', [21, 6], [3, 11]], ['cobrador', [20, 13]], ['jardineiro', [12, 13]])] },
    { id: 'galeria', name: 'A galeria', rect: rect('galeria'), frag: 4, relic: shelves('galeria', 10, 11), steam: steam('galeria', [[4, 7], [0, 3], 0], [[15, 7], [19, 11], 1]),
      waves: [wave('galeria', ['vigia', [2, 11], [17, 4], [14, 12]], ['cobrador', [10, 12]], ['manequim', [10, 3]]), wave('galeria', ['vigia', [2, 5], [17, 9], [16, 13]], ['jardineiro', [10, 12]], ['manequim', [10, 7], [6, 12]])] },
    { id: 'ensaio', name: 'A sala de ensaio', rect: rect('ensaio'), frag: 6, relic: shelves('ensaio', 9, 9, true),
      waves: [wave('ensaio', ['manequim', [3, 4], [14, 4], [9, 12]]), wave('ensaio', ['manequim', [3, 3], [14, 3], [3, 12], [14, 12]], ['cobrador', [9, 14]])] },
    { id: 'estufa', name: 'A estufa', rect: rect('estufa'), paper: 'ordem', frag: 0, waves: [] },
    { id: 'gramado', name: 'O gramado', rect: rect('gramado'), frag: 30, steam: steam('gramado', [[2, 20], [8, 11], 0], [[31, 20], [25, 13], 1]), waves: [[{ foe: 'barao', at: put('gramado', 17, 23.8) }]] },
  ],
};
