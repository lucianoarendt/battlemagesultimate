import type { MapSource } from '../types.ts';
import { hall, layout } from './layout.ts';
import type { DungeonDef } from './types.ts';

/** Capítulo 1. Sete etapas; a quarta tem dois caminhos. As posições são células do mapa inteiro. */
export const masmorraCripta: MapSource = {
  id: 'masmorra_cripta', name: 'A Cripta', desc: 'O túmulo do Primeiro Mago.', ambient: '#7d78ac', music: 5,
  mechanics: [{ type: 'spikes', period: 4.2, active: 1.2, warn: 0.8, damage: 9 }],
  grid: layout(72, 69, [
    { at: [2, 2], grid: [ // 1. o caixão
      '.o.........o.',
      '.............',
      '...T.....T...',
      '.............',
      '......K......',
      '......@......',
      '...T..&..T...',
      '.............',
      '.o.........o.'] },
    hall(15, 5, 5, 3),
    { at: [20, 2], grid: [ // 2. corredor dos ossos
      '..o......o........o...',
      '......................',
      '....T.......T.........',
      '.................T....',
      '..........o...........',
      '.................T....',
      '....T.......T.........',
      '......................',
      '...o....B......o...B..'] },
    hall(42, 5, 5, 3),
    { at: [47, 1], grid: [ // 3. sala dos altares
      '.o..................o.',
      '......................',
      '...T......TT......T...',
      '......................',
      '......................',
      '.....A..........A.....',
      '......................',
      '..........oo..........',
      '......................',
      '...T..............T...',
      '......................',
      '........C....C........',
      '......................',
      '......................',
      '.....o................'] },
    hall(36, 12, 11, 3), hall(36, 15, 3, 3), // para o ossário
    { at: [20, 18], grid: [ // 4a. ossário
      '.oo.oo.oo.......oo.oo.',
      '......................',
      '.o..................o.',
      '........T.....T.......',
      '......................',
      '..l.................R.',
      '......................',
      '........T.....T.......',
      '.o..................o.',
      '......................',
      '.oo.oo.........oo.oo..'] },
    hall(30, 29, 3, 5),
    hall(60, 16, 3, 4), // para a galeria
    { at: [49, 20], grid: [ // 4b. galeria dos espinhos
      '......................',
      '....T............T....',
      '......................',
      '.^^^^^^..^^^^..^^^^^^.',
      '.^^^^^^..^^^^..^^^^^^.',
      '......................',
      '...o..............o...',
      '..........CC..........',
      '......................',
      '.^^^^^^..^^^^..^^^^^^.',
      '.^^^^^^..^^^^..^^^^^^.',
      '......................',
      '....T............T....',
      '......................',
      '......................'] },
    hall(50, 35, 3, 1), hall(40, 36, 13, 3),
    { at: [24, 34], grid: [ // 5. fogueira das almas
      '.o............o.',
      '................',
      '...T........T...',
      '................',
      '........F.......',
      '................',
      '...T........T...',
      '................',
      '.o............o.'] },
    { at: [19, 37], grid: ['..::.', '..::.', '..::.'] }, // o abismo do Passo Sombrio
    { at: [1, 32], grid: [ // 6. acampamento dos saqueadores
      'o................o',
      '..B...........B...',
      '..................',
      '....T........T....',
      '..................',
      '.......B..........',
      '..................',
      '..........o.......',
      '..................',
      '....T........T....',
      '..................',
      '..B...............',
      '..................',
      'o................o'] },
    hall(8, 46, 3, 5),
    { at: [2, 51], grid: [ // 7. o portão
      '............................',
      '............................',
      '....P..................P....',
      '............................',
      '............................',
      '............................',
      '.........P........P.........',
      '............................',
      '............................',
      '............................',
      '.........P........P.........',
      '............................',
      '............................',
      '....P..................P....',
      '............................',
      '............................',
      '............................'] },
  ]).map((row, r) => [...row].map((ch, c) => (DOOR_CELLS().has(`${c},${r}`) ? 'D' : ch)).join('')),
};

function DOOR_CELLS(): Set<string> { return new Set(DOORS().flatMap((d) => d.cells.map(([c, r]) => `${c},${r}`))); }
function DOORS(): DungeonDef['doors'] {
  const col = (c: number, r: number): [number, number][] => [[c, r], [c, r + 1], [c, r + 2]], row = (c: number, r: number): [number, number][] => [[c, r], [c + 1, r], [c + 2, r]];
  return [
    { cells: col(17, 5), after: 'caixao', seals: ['corredor'] },
    { cells: col(44, 5), after: 'corredor', seals: ['altares'] },
    { cells: col(45, 12), after: 'altares', seals: [] },
    { cells: row(36, 16), seals: ['ossario'] },
    { cells: row(60, 17), after: 'altares', seals: ['galeria'] },
    { cells: row(30, 31), after: 'ossario', seals: [] },
    { cells: row(50, 35), after: 'galeria', seals: [] },
    { cells: col(19, 37), seals: ['acampamento'] },
    { cells: row(8, 48), after: 'acampamento', seals: ['portao'] },
  ];
}

export const cripta: DungeonDef = {
  chapter: 1, map: 'masmorra_cripta', name: 'A Cripta', hero: 'necromante', boss: 'carcereiro', known: [0],
  doors: DOORS(),
  rooms: [
    { id: 'caixao', name: 'O caixão', rect: [2, 2, 13, 9], frag: 1, waves: [[{ foe: 'ossudo', at: [13, 4] }], [{ foe: 'ossudo', at: [12, 8] }]] },
    {
      id: 'corredor', name: 'Corredor dos ossos', rect: [20, 2, 22, 9], frag: 2, relic: { at: [30, 5] },
      waves: [
        [{ foe: 'ossudo', at: [30, 4] }, { foe: 'ossudo', at: [30, 8] }, { foe: 'ossudo', at: [34, 6] }],
        [{ foe: 'arqueiro', at: [39, 3] }, { foe: 'arqueiro', at: [39, 9] }, { foe: 'ossudo', at: [28, 3] }],
      ],
    },
    {
      id: 'altares', name: 'Sala dos altares', rect: [47, 1, 22, 15], frag: 3, altars: true, learn: { slot: 1, on: 'altar' },
      waves: [
        [{ foe: 'ossudo', at: [52, 3] }, { foe: 'ossudo', at: [63, 3] }, { foe: 'arqueiro', at: [57, 2] }],
        [{ foe: 'guardiao', at: [58, 12] }, { foe: 'ossudo', at: [50, 10] }, { foe: 'arqueiro', at: [66, 2] }],
      ],
    },
    {
      id: 'ossario', name: 'Ossário', rect: [20, 18, 22, 11], frag: 2, relic: { at: [31, 22] },
      waves: [[{ foe: 'ossudo', at: [24, 22] }, { foe: 'ossudo', at: [30, 26] }, { foe: 'arqueiro', at: [22, 25] }, { foe: 'ossudo', at: [27, 20] }],
        [{ foe: 'guardiao', at: [31, 26] }, { foe: 'arqueiro', at: [23, 20] }]],
    },
    {
      id: 'galeria', name: 'Galeria dos espinhos', rect: [49, 20, 22, 15], frag: 5, relic: { rare: true, at: [59, 25] },
      waves: [
        [{ foe: 'guardiao', at: [60, 27] }, { foe: 'arqueiro', at: [51, 31] }, { foe: 'arqueiro', at: [68, 31] }, { foe: 'ossudo', at: [56, 32] }],
        [{ foe: 'guardiao', at: [54, 32] }, { foe: 'guardiao', at: [65, 32] }, { foe: 'ossudo', at: [57, 21] }, { foe: 'ossudo', at: [63, 21] }],
      ],
    },
    { id: 'fogueira', name: 'Fogueira das almas', rect: [24, 34, 16, 9], frag: 0, waves: [], learn: { slot: 3, on: 'fire' } },
    {
      id: 'acampamento', name: 'Acampamento dos saqueadores', rect: [1, 32, 18, 14], frag: 3, relic: { at: [10, 38] }, learn: { slot: 2, on: 'start' },
      waves: [
        [{ foe: 'saqueador', at: [5, 36] }, { foe: 'saqueador', at: [5, 42] }, { foe: 'bacamarte', at: [8, 39] }, { foe: 'saqueador', at: [12, 35] }],
        [{ foe: 'saqueador', at: [10, 34] }, { foe: 'saqueador', at: [12, 44] }, { foe: 'bacamarte', at: [3, 34] }, { foe: 'bacamarte', at: [3, 43] }],
      ],
    },
    { id: 'portao', name: 'O portão', rect: [2, 51, 28, 17], frag: 10, learn: { slot: 4, on: 'half' }, half: { calls: 'ossudo' }, waves: [[{ foe: 'carcereiro', at: [16, 61] }]] },
  ],
};
