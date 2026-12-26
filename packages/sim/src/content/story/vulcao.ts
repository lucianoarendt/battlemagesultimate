import type { MapSource } from '../types.ts';
import { hall, layout } from './layout.ts';
import type { DungeonDef } from './types.ts';

/**
 * Capítulo 3. Entra-se com o Roberson, que cruza a lava de barca. Vila, cais, patamar, ponte que arde, casa dos moldes e a
 * fornalha-mãe, onde a Ignara toma o lugar dele. Dali, a têmpera (segura) ou o veio vivo (duro, relíquia rara), a linha de
 * montagem e a boca do vulcão. As posições são células do mapa inteiro.
 */
export const masmorraVulcao: MapSource = {
  id: 'masmorra_vulcao', name: 'O Vulcão', desc: 'A vila de ferreiros que a Companhia transformou em fábrica.', ambient: '#a8848a', music: 3,
  mechanics: [
    { type: 'tide', low: 9, high: 4.5, warn: 2 },
    { type: 'spikes', period: 3.2, active: 0.5, warn: 1, damage: 13 }, // as prensas
  ],
  grid: layout(78, 88, [
    { at: [2, 2], grid: [ // 1. a vila sem fogo
      'T....o........o..T',
      '..................',
      '......W......H....',
      '..................',
      '..................',
      '...@&.............',
      '..................',
      '..................',
      '......H......W....',
      '..................',
      '..................',
      'T....o........o..T'] },
    hall(20, 6, 4, 3),
    { at: [24, 2], grid: [ // 2. o cais
      'T....o........o.....',
      '....................',
      '....W...........-...',
      '..............----..',
      '........o.......----',
      '..............H.----',
      '................----',
      '........o.......----',
      '..............----..',
      '....W...........-...',
      '....................',
      'T....o........o.....'] },
    { at: [44, 2], grid: Array.from({ length: 12 }, () => '='.repeat(14)) }, // o rio de lava
    { at: [58, 2], grid: [ // 3. a outra margem
      '......o.........T.',
      '..................',
      '....W.......B.....',
      '..................',
      '..................',
      '.........H........',
      '..................',
      '..................',
      '....B.......W.....',
      '..................',
      '..................',
      '......o.........T.'] },
    hall(65, 14, 3, 2),
    { at: [64, 16], grid: ['.....', '..y..', ...Array.from({ length: 7 }, () => 'vvvvv'), '.....', '..y..', ...Array.from({ length: 7 }, () => 'vvvvv'), '.....'] }, // a ponte que arde
    hall(65, 35, 3, 2),
    { at: [50, 37], grid: [ // 4. a casa dos moldes
      'o........o......o........o',
      '..........................',
      '...p....^^^....^^^....W...',
      '........^^^....^^^........',
      '........^^^....^^^........',
      '..........................',
      '...........H..............',
      '.......................F..',
      '........^^^....^^^........',
      '........^^^....^^^........',
      '...W....^^^....^^^....p...',
      '............p........l....',
      'o........o......o........o'] },
    hall(46, 42, 4, 3),
    { at: [20, 37], grid: [ // 5. a fornalha-mãe
      'T........................T',
      '............J.............',
      '..........................',
      '....H................H....',
      '..........................',
      '.........W......W.........',
      '..........................',
      '..........................',
      '..........................',
      '....W................W....',
      '..........................',
      '..........................',
      '..........................',
      'T.......o........o.......T'] },
    hall(17, 43, 3, 3),
    { at: [2, 36], grid: [ // 6b. o veio vivo
      'LL...........LL',
      'L..............',
      '....--...--....',
      '...----.----...',
      '...----.----...',
      '....--...--....',
      '...............',
      '.W.............',
      '...............',
      '...............',
      '......---......',
      '.....-----.....',
      '...---LLL---...',
      '...--LLLLL--...',
      '...---LLL---...',
      '.....-----.....',
      '......---......',
      '...............',
      '.............W.',
      '....--...--....',
      '...----.----...',
      '....--...--....',
      'L.............L',
      'LL...........LL'] },
    hall(8, 60, 3, 8),
    hall(32, 51, 3, 3),
    { at: [22, 54], grid: [ // 6a. a têmpera
      'o....................o',
      '......................',
      '...W.....~~~~.....W...',
      '........~~~~~~........',
      '...H....~~~~~~....H...',
      '........~~~~~~........',
      '........~~~~~~........',
      '...W.....~~~~.....W...',
      '......................',
      '......................',
      'o....................o'] },
    hall(32, 65, 3, 3),
    { at: [6, 68], grid: [ // 7. a linha de montagem
      'o....................................o',
      '......................................',
      '.....>>>>>>>>>^^>>>>>>>>>^^>>>>>>.....',
      '.....>>>>>>>>>^^>>>>>>>>>^^>>>>>>.....',
      '......................................',
      '..W.......H..........W.........H......',
      '......................................',
      '..W...............H..........W........',
      '......................................',
      '.....<<<<<<^^<<<<<<<<<^^<<<<<<<<<.....',
      '.....<<<<<<^^<<<<<<<<<^^<<<<<<<<<.....',
      '......................................',
      'o....................................o'] },
    hall(44, 73, 4, 3),
    { at: [48, 62], grid: [ // 8. a boca do vulcão
      'LLLL....................LLLL',
      'LL........................LL',
      'L..........................L',
      '.............H..............',
      '............................',
      '.....W................W.....',
      '............................',
      '........P..........P........',
      '....--................--....',
      '...----..............----...',
      '...----..............----...',
      '....--................--....',
      '............................',
      '............................',
      '....--................--....',
      '...----..............----...',
      '....--.P............P.--....',
      '............................',
      '.....W................W.....',
      '...H......................H.',
      '............................',
      'L..........................L',
      'LL.........----...........LL',
      'LLLL......------........LLLL'] },
  ]).map((row, r) => [...row].map((ch, c) => (DOOR_CELLS().has(`${c},${r}`) ? 'D' : ch)).join('')),
};

function DOOR_CELLS(): Set<string> { return new Set(DOORS().flatMap((d) => d.cells.map(([c, r]) => `${c},${r}`))); }
function DOORS(): DungeonDef['doors'] {
  const col = (c: number, r: number): [number, number][] => [[c, r], [c, r + 1], [c, r + 2]], row = (c: number, r: number): [number, number][] => [[c, r], [c + 1, r], [c + 2, r]];
  return [
    { cells: col(21, 6), after: 'vila', seals: ['cais'] },
    { cells: row(65, 14), after: 'patamar', seals: [] },
    { cells: row(65, 36), seals: ['moldes'] },
    { cells: col(48, 42), after: 'moldes', seals: ['mae'] },
    { cells: col(18, 43), after: 'mae', seals: ['veio'] },
    { cells: row(32, 52), after: 'mae', seals: ['tempera'] },
    { cells: row(8, 61), after: 'veio', seals: [] },
    { cells: row(8, 66), seals: ['linha'] },
    { cells: row(32, 66), after: 'tempera', seals: ['linha'] },
    { cells: col(45, 73), after: 'linha', seals: [] },
    { cells: col(47, 73), seals: ['boca'] },
  ];
}

export const vulcaoDungeon: DungeonDef = {
  chapter: 3, map: 'masmorra_vulcao', name: 'O Vulcão', hero: 'necromante', ally: 'ignara', escort: 'roberson', boss: 'bigorna', known: [0, 1, 2, 3, 4],
  burns: 3.6,
  doors: DOORS(),
  rooms: [
    {
      id: 'vila', name: 'A vila sem fogo', rect: [2, 2, 18, 12], frag: 1,
      waves: [[{ foe: 'ferreiro', at: [15, 5] }, { foe: 'ferreiro', at: [15, 10] }], [{ foe: 'ferreiro', at: [5, 4] }, { foe: 'ferreiro', at: [17, 8] }, { foe: 'fole', at: [16, 3] }]],
    },
    {
      id: 'cais', name: 'O cais de lava', rect: [24, 2, 20, 12], frag: 2, relic: { at: [32, 8] },
      waves: [
        [{ foe: 'escoria', at: [34, 5] }, { foe: 'fole', at: [38, 8] }],
        [{ foe: 'ferreiro', at: [27, 5] }, { foe: 'capataz', at: [38, 4] }],
      ],
    },
    {
      id: 'patamar', name: 'A outra margem', rect: [58, 2, 18, 12], frag: 3, relic: { at: [66, 9] },
      waves: [
        [{ foe: 'vagonete', at: [70, 4] }, { foe: 'vagonete', at: [70, 11] }, { foe: 'fole', at: [73, 7] }],
        [{ foe: 'ferreiro', at: [70, 5] }, { foe: 'escoria', at: [70, 10] }, { foe: 'capataz', at: [74, 3] }],
      ],
    },
    {
      id: 'moldes', name: 'A casa dos moldes', rect: [50, 37, 26, 13], frag: 3, plates: true, relic: { at: [62, 42] },
      waves: [
        [{ foe: 'escoria', at: [55, 44] }, { foe: 'escoria', at: [70, 44] }, { foe: 'fole', at: [52, 47] }, { foe: 'ferreiro', at: [62, 47] }],
        [{ foe: 'ferreiro', at: [54, 39] }, { foe: 'ferreiro', at: [71, 47] }, { foe: 'vagonete', at: [62, 48] }, { foe: 'capataz', at: [73, 43] }],
      ],
    },
    {
      id: 'mae', name: 'A fornalha-mãe', rect: [20, 37, 26, 14], frag: 4, rescue: true, relic: { at: [32, 45] },
      waves: [
        [{ foe: 'ferreiro', at: [26, 41] }, { foe: 'ferreiro', at: [38, 41] }, { foe: 'fole', at: [32, 48] }, { foe: 'escoria', at: [24, 46] }],
        [{ foe: 'vagonete', at: [25, 48] }, { foe: 'vagonete', at: [40, 48] }, { foe: 'capataz', at: [32, 48] }, { foe: 'fole', at: [23, 42] }],
        [{ foe: 'ferreiro', at: [24, 40] }, { foe: 'ferreiro', at: [41, 40] }, { foe: 'ferreiro', at: [32, 48] }, { foe: 'escoria', at: [28, 47] }, { foe: 'escoria', at: [37, 47] }],
      ],
    },
    {
      id: 'veio', name: 'O veio vivo', rect: [2, 36, 15, 24], frag: 6, relic: { rare: true, at: [9, 45] },
      waves: [
        [{ foe: 'escoria', at: [5, 39] }, { foe: 'escoria', at: [13, 39] }, { foe: 'ferreiro', at: [9, 53] }, { foe: 'fole', at: [4, 53] }],
        [{ foe: 'ferreiro', at: [4, 45] }, { foe: 'ferreiro', at: [14, 53] }, { foe: 'vagonete', at: [9, 57] }, { foe: 'capataz', at: [14, 46] }, { foe: 'fole', at: [4, 55] }],
      ],
    },
    {
      id: 'tempera', name: 'A têmpera', rect: [22, 54, 22, 11], frag: 3, relic: { at: [33, 63] },
      waves: [
        [{ foe: 'ferreiro', at: [27, 57] }, { foe: 'ferreiro', at: [39, 57] }, { foe: 'fole', at: [33, 63] }, { foe: 'vagonete', at: [25, 63] }, { foe: 'escoria', at: [41, 63] }],
        [{ foe: 'ferreiro', at: [27, 62] }, { foe: 'ferreiro', at: [39, 62] }, { foe: 'capataz', at: [33, 63] }, { foe: 'escoria', at: [24, 58] }, { foe: 'escoria', at: [41, 58] }],
      ],
    },
    {
      id: 'linha', name: 'A linha de montagem', rect: [6, 68, 38, 13], frag: 4, relic: { at: [25, 74] },
      waves: [
        [{ foe: 'ferreiro', at: [14, 70] }, { foe: 'ferreiro', at: [18, 78] }, { foe: 'vagonete', at: [40, 74] }, { foe: 'fole', at: [38, 74] }, { foe: 'escoria', at: [36, 77] }],
        [{ foe: 'vagonete', at: [10, 74] }, { foe: 'vagonete', at: [40, 74] }, { foe: 'capataz', at: [25, 79] }, { foe: 'ferreiro', at: [30, 70] }],
        [{ foe: 'ferreiro', at: [12, 74] }, { foe: 'ferreiro', at: [38, 74] }, { foe: 'fole', at: [12, 79] }, { foe: 'fole', at: [38, 69] }, { foe: 'capataz', at: [41, 79] }, { foe: 'escoria', at: [25, 79] }],
      ],
    },
    { id: 'boca', name: 'A boca do vulcão', rect: [48, 62, 28, 24], frag: 14, half: { ember: [61, 74] }, waves: [[{ foe: 'bigorna', at: [62, 69] }]] },
  ],
};
