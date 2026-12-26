import type { MapSource } from '../types.ts';
import { hall, layout } from './layout.ts';
import type { DungeonDef } from './types.ts';

/**
 * Capítulo 5. O mapa sobe: a praça fica embaixo e o topo, em cima. Entra-se com a Nívea, que congela a água viva. Praça, escola,
 * cisterna, arquivo e a sala do para-raios, onde o Voltaire toma o lugar dela. Dali, o poço do elevador (seguro) ou o lado de
 * fora (duro, relíquia rara), a casa das bobinas e o topo. `w` é trilho de cobre, `e` é poça, `G` é de onde vem a corrente,
 * `r` é relé (só a mão do Voltaire o liga) e `a` é urna (só o orbe do Necromante). As posições são células do mapa inteiro.
 */
const TOP = { at: [20, 2] as const, w: 30, h: 24, r: 8, flat: 0.62 };
/** O topo: um trilho redondo de cobre, com o relé de um lado e a urna do outro. */
const summit = (): string[] => Array.from({ length: TOP.h }, (_, r) => Array.from({ length: TOP.w }, (_, c) => {
  const x = c + 0.5 - TOP.w / 2, y = (r + 0.5 - TOP.h / 2) / TOP.flat, d = Math.hypot(x, y), off = Math.abs(d - TOP.r) * d / Math.hypot(x, y / TOP.flat), edge = Math.min(c, TOP.w - 1 - c) + Math.min(r, TOP.h - 1 - r);
  if (edge < 4) return 'T';
  if (c === 2 && r === 11) return 'r'; if (c === TOP.w - 3 && r === 11) return 'a';
  return off < 0.55 ? 'w' : '.';
}).join(''));

export const masmorraTorre: MapSource = {
  id: 'masmorra_torre', name: 'A Torre dos Raios', desc: 'Queima as perguntas da cidade e devolve respostas prontas.', ambient: '#8d86c4', music: 4,
  mechanics: [],
  grid: layout(80, 102, [
    { at: [4, 86], grid: [ // 1. a praça
      'T..................T',
      '....................',
      '....o..........o....',
      '....................',
      '....................',
      '..........oo........',
      '.@&.......oo........',
      '..........oo........',
      '....................',
      '....................',
      '....o..........o....',
      '....................',
      'T..................T'] },
    hall(24, 91, 4, 3),
    { at: [28, 86], grid: [ // 2. a escola
      'T......G......G......T',
      '.......w......w.......',
      '.......w......w.......',
      '..oo...w..oo..w..oo...',
      '.......w......w.......',
      '.......w......w.......',
      '.......wwww...wwww....',
      '..oo......w.oo...w....',
      '..........w......w....',
      '..........w......w....',
      '..oo......w.oo...w....',
      '..........w......w....',
      'T.........w......w...T'] },
    hall(50, 91, 4, 3),
    { at: [54, 84], grid: [ // 3. a cisterna
      'T....................T',
      '......................',
      'uuuuuuuuuuuuuuuuuuuuuu',
      'uuuuuuuuuuuuuuuuuuuuuu',
      'uuuuuuuuuuuuuuuuuuuuuu',
      'uuuuuuuuuuuuuuuuuuuuuu',
      '......................',
      '......................',
      '........Gweeee........',
      '.........eeeeee.......',
      '..ee......eeee....ee..',
      '.eeeew...........weee.',
      '.eeeewwwG.....Gwwweee.',
      '..ee..............ee..',
      '......................',
      'T....................T'] },
    hall(63, 79, 3, 5),
    { at: [54, 64], grid: [ // 4. o arquivo
      'o....................o',
      '...ooo....C.....ooo...',
      '......................',
      '.......G..............',
      '...ooo.w........ooo...',
      '.......w..............',
      '.......wwwwwwwww......',
      '...............w......',
      '...ooo.........w.ooo..',
      '...............w......',
      '......C........w......',
      '...ooo.........G.ooo..',
      '......................',
      '..l...................',
      'o....................o'] },
    hall(50, 70, 4, 3),
    { at: [24, 66], grid: [ // 5. a sala do para-raios
      'T........................T',
      '............J.............',
      '..........................',
      '.....G..............G.....',
      '.....w..............w.....',
      '....www............www....',
      '...wwwww..........wwwww...',
      '....www............www....',
      '..........................',
      '..........eeeeee..........',
      '..........eeeeee..........',
      '..........................',
      '...................F......',
      'T........................T'] },
    hall(20, 70, 4, 3),
    { at: [4, 46], grid: [ // 6b. o lado de fora: passarelas sobre a tempestade
      '................',
      '................',
      '................',
      '::...::::::...::',
      '::...::::::...::',
      '::...::::::...::',
      '................',
      '................',
      '....::....::....',
      '....::....::....',
      '................',
      '................',
      '::::...::...::::',
      '::::...::...::::',
      '::::...::...::::',
      '................',
      '................',
      '...::......::...',
      '...::......::...',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................'] },
    hall(16, 43, 3, 3),
    hall(40, 63, 3, 3),
    { at: [28, 47], grid: [ // 6a. o poço do elevador
      'T....................T',
      '......................',
      ':::::::::vvvvv::::::::',
      ':::::::::vvvvv::::::::',
      ':::::::::vvvvv::::::::',
      ':::r:::::vvvvv:::::r::',
      ':::::::::vvvvv::::::::',
      ':::::::::vvvvv::::::::',
      '......................',
      '......ooo....ooo......',
      '......................',
      '...G..............G...',
      '...wwww........wwww...',
      '......w........w......',
      '......w........w......',
      'T.....w........w.....T'] },
    hall(37, 43, 3, 4),
    { at: [16, 30], grid: [ // 7. a casa das bobinas
      'T....................................T',
      '......................................',
      '.....G..........................G.....',
      '.....wwwwww................wwwwww.....',
      '..........w................w..........',
      '..o.......w.......r........w.......o..',
      '..........p................p..........',
      '......................................',
      '....eeee....................eeee......',
      '...eeeeee........oo........eeeeee.....',
      '....eeee....................eeee......',
      '......................................',
      'T....................................T'] },
    hall(33, 26, 4, 4),
    { at: TOP.at, grid: summit() }, // 8. o topo
  ]).map((row, r) => [...row].map((ch, c) => (DOOR_CELLS().has(`${c},${r}`) ? 'D' : ch)).join('')),
};

function DOOR_CELLS(): Set<string> { return new Set(DOORS().flatMap((d) => d.cells.map(([c, r]) => `${c},${r}`))); }
function DOORS(): DungeonDef['doors'] {
  const col = (c: number, r: number): [number, number][] => [[c, r], [c, r + 1], [c, r + 2]], row = (c: number, r: number, n = 3): [number, number][] => Array.from({ length: n }, (_, i) => [c + i, r]);
  return [
    { cells: col(25, 91), after: 'praca', seals: ['escola'] },
    { cells: col(51, 91), after: 'escola', seals: ['cisterna'] },
    { cells: row(63, 82), after: 'cisterna', seals: [] },
    { cells: row(63, 79), seals: ['arquivo'] },
    { cells: col(52, 70), after: 'arquivo', seals: ['pararaios'] },
    { cells: col(21, 70), after: 'pararaios', seals: ['fora'] },
    { cells: row(40, 64), after: 'pararaios', seals: ['poco'] },
    { cells: row(16, 44), after: 'fora', seals: ['bobinas'] },
    { cells: row(37, 44), after: 'poco', seals: ['bobinas'] },
    { cells: row(33, 28, 4), after: 'bobinas', seals: [] },
    { cells: row(33, 26, 4), seals: ['topo'] },
  ];
}

export const torre: DungeonDef = {
  chapter: 5, map: 'masmorra_torre', name: 'A Torre dos Raios', hero: 'necromante', ally: 'voltaire', escort: 'nivea', boss: 'dinamo', known: [0, 1, 2, 3, 4],
  doors: DOORS(),
  rooms: [
    {
      id: 'praca', name: 'A praça', rect: [4, 86, 20, 13], frag: 1,
      waves: [[{ foe: 'zangao', at: [18, 88] }, { foe: 'zangao', at: [18, 96] }, { foe: 'engenheiro', at: [21, 92] }], [{ foe: 'engenheiro', at: [20, 89] }, { foe: 'engenheiro', at: [20, 95] }, { foe: 'zangao', at: [10, 88] }, { foe: 'zangao', at: [10, 96] }]],
    },
    {
      id: 'escola', name: 'A escola', rect: [28, 86, 22, 13], frag: 2, relic: { at: [40, 95] },
      waves: [
        [{ foe: 'bobina', at: [38, 88] }, { foe: 'bobina', at: [38, 96] }, { foe: 'engenheiro', at: [47, 92] }],
        [{ foe: 'bobina', at: [33, 88] }, { foe: 'bobina', at: [47, 96] }, { foe: 'zangao', at: [40, 92] }, { foe: 'zangao', at: [47, 88] }, { foe: 'repetidor', at: [47, 92] }],
      ],
    },
    {
      id: 'cisterna', name: 'A cisterna', rect: [54, 84, 22, 16], frag: 3, relic: { at: [65, 98] },
      waves: [
        [{ foe: 'bobina', at: [58, 98] }, { foe: 'bobina', at: [72, 98] }, { foe: 'zangao', at: [65, 87] }, { foe: 'zangao', at: [70, 87] }],
        [{ foe: 'engenheiro', at: [73, 91] }, { foe: 'engenheiro', at: [73, 98] }, { foe: 'condensador', at: [65, 97] }, { foe: 'zangao', at: [58, 87] }],
      ],
    },
    {
      id: 'arquivo', name: 'O arquivo', rect: [54, 64, 22, 15], frag: 3, relic: { at: [65, 76] },
      waves: [
        [{ foe: 'condensador', at: [59, 67] }, { foe: 'condensador', at: [71, 67] }, { foe: 'zangao', at: [65, 66] }, { foe: 'engenheiro', at: [65, 72] }],
        [{ foe: 'condensador', at: [65, 72] }, { foe: 'bobina', at: [57, 70] }, { foe: 'bobina', at: [73, 70] }, { foe: 'engenheiro', at: [65, 66] }, { foe: 'repetidor', at: [73, 66] }],
      ],
    },
    {
      id: 'pararaios', name: 'A sala do para-raios', rect: [24, 66, 26, 14], frag: 4, rescue: true, relic: { at: [37, 73] },
      waves: [
        [{ foe: 'engenheiro', at: [28, 69] }, { foe: 'engenheiro', at: [28, 77] }, { foe: 'zangao', at: [37, 69] }, { foe: 'zangao', at: [37, 78] }],
        [{ foe: 'bobina', at: [33, 69] }, { foe: 'bobina', at: [33, 78] }, { foe: 'condensador', at: [30, 73] }, { foe: 'condensador', at: [42, 73] }],
        [{ foe: 'engenheiro', at: [27, 73] }, { foe: 'engenheiro', at: [47, 77] }, { foe: 'bobina', at: [42, 69] }, { foe: 'bobina', at: [31, 78] }, { foe: 'zangao', at: [37, 69] }, { foe: 'repetidor', at: [28, 78] }],
      ],
    },
    {
      id: 'fora', name: 'O lado de fora', rect: [4, 46, 16, 26], frag: 6, gale: [0.6, 0.35], storm: true, relic: { rare: true, at: [11, 48] },
      waves: [
        [{ foe: 'zangao', at: [6, 62] }, { foe: 'zangao', at: [16, 62] }, { foe: 'engenheiro', at: [12, 61] }],
        [{ foe: 'bobina', at: [6, 57] }, { foe: 'bobina', at: [17, 57] }, { foe: 'zangao', at: [11, 52] }, { foe: 'zangao', at: [8, 52] }],
        [{ foe: 'engenheiro', at: [8, 48] }, { foe: 'engenheiro', at: [15, 48] }, { foe: 'condensador', at: [12, 53] }, { foe: 'zangao', at: [6, 48] }, { foe: 'zangao', at: [17, 48] }],
      ],
    },
    {
      id: 'poco', name: 'O poço do elevador', rect: [28, 47, 22, 16], frag: 3, relays: true, relic: { at: [39, 60] },
      waves: [
        [{ foe: 'zangao', at: [33, 52] }, { foe: 'zangao', at: [45, 52] }, { foe: 'engenheiro', at: [31, 57] }, { foe: 'bobina', at: [36, 57] }, { foe: 'bobina', at: [47, 57] }],
        [{ foe: 'condensador', at: [33, 58] }, { foe: 'condensador', at: [45, 58] }, { foe: 'engenheiro', at: [39, 56] }, { foe: 'zangao', at: [39, 50] }, { foe: 'zangao', at: [30, 51] }],
      ],
    },
    {
      id: 'bobinas', name: 'A casa das bobinas', rect: [16, 30, 38, 13], frag: 4, plates: true, relays: true, relic: { at: [35, 40] },
      waves: [
        [{ foe: 'bobina', at: [24, 36] }, { foe: 'bobina', at: [24, 41] }, { foe: 'bobina', at: [46, 36] }, { foe: 'bobina', at: [46, 41] }, { foe: 'engenheiro', at: [35, 33] }],
        [{ foe: 'condensador', at: [30, 37] }, { foe: 'condensador', at: [41, 37] }, { foe: 'zangao', at: [20, 33] }, { foe: 'zangao', at: [50, 33] }, { foe: 'repetidor', at: [35, 32] }],
        [{ foe: 'engenheiro', at: [22, 34] }, { foe: 'engenheiro', at: [48, 34] }, { foe: 'bobina', at: [29, 33] }, { foe: 'bobina', at: [42, 33] }, { foe: 'condensador', at: [35, 40] }],
      ],
    },
    { id: 'topo', name: 'O topo', rect: [20, 2, 30, 24], frag: 18, half: { dark: true }, rail: { at: [35, 14], r: TOP.r, flat: TOP.flat }, waves: [[{ foe: 'dinamo', at: [34, 5] }]] },
  ],
};
