import type { MapSource } from '../types.ts';
import { hall, layout } from './layout.ts';
import type { DungeonDef } from './types.ts';

/**
 * Capítulo 2. Vai da mata viva à fábrica: clareira, trilha, tocos, serraria (onde se salva o Roberson), barranco,
 * margem, rio com uma ilha opcional, comportas, fornalha e pátio. As posições são células do mapa inteiro.
 */
export const masmorraFloresta: MapSource = {
  id: 'masmorra_floresta', name: 'A Floresta', desc: 'A mata que a Companhia está derrubando.', ambient: '#9fb0b8', music: 2,
  mechanics: [],
  grid: layout(78, 91, [
    { at: [2, 2], grid: [ // 1. clareira
      '.T...........T.T',
      '................',
      '..b.........b...',
      '................',
      'T..........M....',
      '......@&........',
      '................',
      '..M..........b..',
      '................',
      'T..b......T....T',
      '.T....T.........'] },
    hall(18, 6, 4, 3),
    { at: [22, 2], grid: [ // 2. trilha dos lenhadores
      'T.....T........T.....T',
      '......................',
      '...b......M......b....',
      '......................',
      '........T......T......',
      '......................',
      '.....T........T.......',
      '......................',
      '...M.............b....',
      '......................',
      'T.....T..T........T..T'] },
    hall(44, 6, 4, 3),
    { at: [48, 2], grid: [ // 3. campo de tocos
      'o.........o.........o....o',
      '..........................',
      '....o..........B.....o....',
      '..........................',
      '.........o................',
      '................o.........',
      '..........................',
      '....o.................l...',
      '..........................',
      '..........o......B........',
      '..o.........F.......o.....',
      '..........................',
      'o......o..........o......o'] },
    hall(60, 15, 3, 3),
    { at: [48, 18], grid: [ // 4. serraria
      'o.......o........o.......o',
      '..........................',
      '...B......................',
      '............J.............',
      '..........................',
      '....o.................o...',
      '..........................',
      '..........................',
      '.....................B....',
      '..........................',
      '....o.................o...',
      '..........................',
      '...B...........o..........',
      'o.......o........o.......o'] },
    { at: [37, 23], grid: ['..vvvvvv...', '..vvvvvv.y.', '..vvvvvv...'] }, // o barranco, para a ponte de raízes
    { at: [17, 19], grid: [ // 5. a outra beira
      'T....o........T.....',
      '....................',
      '..b.............b...',
      '....................',
      '......T.......o.....',
      '....................',
      '....................',
      '......M.......T.....',
      '....................',
      '..b..............R..',
      '....................',
      'T......o........o..T'] },
    hall(26, 31, 3, 2),
    { at: [18, 33], grid: [ // 6. margem, onde as almas esperam a barca
      '.T................T.',
      '....................',
      '..b..............b..',
      '....................',
      '....................',
      '....................',
      '...o............o...',
      '....................'] },
    { at: [2, 41], grid: Array.from({ length: 10 }, () => '='.repeat(42)) }, // o rio
    { at: [4, 42], grid: [ // 7. ilha das almas (opcional)
      '..o......T..',
      '............',
      '.b........b.',
      '............',
      '.....T......',
      '............',
      '.M..........',
      'T........o..'] },
    { at: [16, 51], grid: [ // 8. comportas
      '........................',
      '........................',
      '...o.......F........o...',
      '........................',
      '....p..............p....',
      '........................',
      '...........p............',
      '........................',
      '..B..................B..',
      '........................',
      'o.......o......o.......o'] },
    hall(40, 55, 5, 3),
    { at: [45, 51], grid: [ // 9. a fornalha
      'o.........o..........o....o',
      '...........................',
      '....T..................T...',
      '...........................',
      '...........C.....C.........',
      '...........................',
      '...........................',
      '...........................',
      '....T..................T...',
      '..............B............',
      '...........................',
      '...........................',
      'o......................o..o'] },
    { at: [56, 64], grid: ['...', 'y..', 'vvv', 'vvv', 'vvv', 'vvv', 'vvv', 'vvv', '...'] }, // fosso da fábrica
    { at: [42, 73], grid: [ // 10. o pátio
      'o............................o',
      '..............................',
      '..............................',
      '....P....................P....',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '....P....................P....',
      '..............................',
      '..............................',
      '..............................',
      'o............................o'] },
  ]).map((row, r) => [...row].map((ch, c) => (DOOR_CELLS().has(`${c},${r}`) ? 'D' : ch)).join('')),
};

function DOOR_CELLS(): Set<string> { return new Set(DOORS().flatMap((d) => d.cells.map(([c, r]) => `${c},${r}`))); }
function DOORS(): DungeonDef['doors'] {
  const col = (c: number, r: number): [number, number][] => [[c, r], [c, r + 1], [c, r + 2]], row = (c: number, r: number): [number, number][] => [[c, r], [c + 1, r], [c + 2, r]];
  return [
    { cells: col(19, 6), after: 'clareira', seals: ['trilha'] },
    { cells: col(45, 6), after: 'trilha', seals: ['tocos'] },
    { cells: row(60, 16), after: 'tocos', seals: ['serraria'] },
    { cells: col(47, 23), after: 'serraria', seals: [] },
    { cells: col(37, 23), seals: ['beira'] },
    { cells: row(26, 31), after: 'beira', seals: [] },
    { cells: col(41, 55), after: 'comportas', seals: ['fornalha'] },
    { cells: row(56, 64), after: 'fornalha', seals: [] },
    { cells: row(56, 72), seals: ['patio'] },
  ];
}

export const floresta: DungeonDef = {
  chapter: 2, map: 'masmorra_floresta', name: 'A Floresta', hero: 'necromante', ally: 'roberson', boss: 'lenhador_mor', known: [0, 1, 2, 3, 4],
  doors: DOORS(),
  rooms: [
    {
      id: 'clareira', name: 'A clareira', rect: [2, 2, 16, 11], frag: 1,
      waves: [[{ foe: 'lenhador', at: [15, 4] }, { foe: 'lenhador', at: [15, 10] }], [{ foe: 'lenhador', at: [4, 4] }, { foe: 'mercante', at: [16, 3] }]],
    },
    {
      id: 'trilha', name: 'Trilha dos lenhadores', rect: [22, 2, 22, 11], frag: 2, relic: { at: [32, 6] },
      waves: [
        [{ foe: 'lenhador', at: [34, 5] }, { foe: 'mercante', at: [40, 8] }],
        [{ foe: 'cavaleiro', at: [38, 7] }, { foe: 'lenhador', at: [26, 4] }],
      ],
    },
    {
      id: 'tocos', name: 'Campo de tocos', rect: [48, 2, 26, 13], frag: 3,
      waves: [
        [{ foe: 'serrote', at: [58, 4] }, { foe: 'serrote', at: [58, 12] }],
        [{ foe: 'cavaleiro', at: [64, 6] }, { foe: 'lenhador', at: [64, 11] }, { foe: 'mercante', at: [71, 4] }],
        [{ foe: 'serra', at: [66, 8] }],
      ],
    },
    {
      id: 'serraria', name: 'A serraria', rect: [48, 18, 26, 14], frag: 3, rescue: true, relic: { at: [60, 26] },
      waves: [
        [{ foe: 'lenhador', at: [52, 27] }, { foe: 'lenhador', at: [69, 27] }, { foe: 'serrote', at: [61, 29] }],
        [{ foe: 'cavaleiro', at: [55, 28] }, { foe: 'mercante', at: [70, 20] }, { foe: 'mercante', at: [51, 20] }, { foe: 'serrote', at: [66, 29] }],
        [{ foe: 'guindaste', at: [61, 26] }],
      ],
    },
    {
      id: 'beira', name: 'A outra beira', rect: [17, 19, 20, 12], frag: 3, relic: { at: [27, 24] },
      waves: [
        [{ foe: 'cavaleiro', at: [28, 21] }, { foe: 'cavaleiro', at: [28, 28] }, { foe: 'lenhador', at: [24, 25] }, { foe: 'serrote', at: [20, 22] }],
        [{ foe: 'cavaleiro', at: [20, 25] }, { foe: 'mercante', at: [19, 21] }, { foe: 'mercante', at: [19, 28] }, { foe: 'serrote', at: [32, 21] }, { foe: 'serrote', at: [32, 28] }],
      ],
    },
    { id: 'margem', name: 'A margem', rect: [18, 33, 20, 8], frag: 0, waves: [] },
    {
      id: 'ilha', name: 'Ilha das almas', rect: [4, 42, 12, 8], frag: 5, relic: { rare: true, at: [10, 45] },
      waves: [[{ foe: 'cavaleiro', at: [7, 44] }, { foe: 'cavaleiro', at: [12, 47] }, { foe: 'lenhador', at: [6, 47] }], [{ foe: 'cavaleiro', at: [6, 45] }, { foe: 'cavaleiro', at: [13, 44] }, { foe: 'mercante', at: [9, 43] }, { foe: 'serrote', at: [13, 48] }]],
    },
    {
      id: 'comportas', name: 'As comportas', rect: [16, 51, 24, 11], frag: 3, plates: true, relic: { at: [28, 56] },
      waves: [
        [{ foe: 'serrote', at: [20, 58] }, { foe: 'serrote', at: [36, 58] }, { foe: 'mercante', at: [28, 60] }, { foe: 'lenhador', at: [28, 57] }],
        [{ foe: 'cavaleiro', at: [22, 58] }, { foe: 'cavaleiro', at: [34, 58] }, { foe: 'mercante', at: [38, 59] }, { foe: 'mercante', at: [18, 59] }],
      ],
    },
    {
      id: 'fornalha', name: 'A fornalha', rect: [45, 51, 27, 13], frag: 4, relic: { at: [58, 57] },
      waves: [
        [{ foe: 'cavaleiro', at: [60, 55] }, { foe: 'cavaleiro', at: [60, 60] }, { foe: 'serrote', at: [66, 54] }, { foe: 'serrote', at: [66, 61] }, { foe: 'mercante', at: [70, 57] }],
        [{ foe: 'fornalha', at: [63, 57] }, { foe: 'lenhador', at: [55, 61] }],
      ],
    },
    {
      id: 'patio', name: 'O pátio', rect: [42, 73, 30, 17], frag: 12, forms: 1, half: { calls: 'serrote' },
      waves: [[{ foe: 'serra_final', at: [49, 81] }, { foe: 'guindaste_final', at: [57, 86] }, { foe: 'fornalha_final', at: [65, 81] }], [{ foe: 'lenhador_mor', at: [57, 84] }]],
    },
  ],
};
