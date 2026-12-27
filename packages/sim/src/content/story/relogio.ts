import type { MapSource } from '../types.ts';
import { hall, layout } from './layout.ts';
import type { DungeonDef } from './types.ts';

/**
 * Capítulo 6. As quatro primeiras salas dão a volta inteira e devolvem à mesma rua, que se joga outra vez. Dali se entra na
 * torre: a sala do pêndulo, onde a Crona toma o lugar do Voltaire, a fogueira, a escada ou o turno da noite, a casa das
 * engrenagens, o escritório e o mostrador. `h` é a corneta da sirene, `k` alavanca, `g` a grade que ela abre, `n` ponte
 * quebrada, `j` roldana e `E` engrenagem. As posições são células do mapa inteiro.
 */
const DIAL = { at: [36, 2] as const, w: 30, h: 23 };
/** O mostrador: redondo, com a entrada embaixo e uma alavanca de SAIR de cada lado. */
const face = (): string[] => Array.from({ length: DIAL.h }, (_, r) => Array.from({ length: DIAL.w }, (_, c) => {
  const edge = Math.min(c, DIAL.w - 1 - c) + Math.min(r, DIAL.h - 1 - r);
  if (edge < 5) return 'T';
  return (c === 2 || c === DIAL.w - 3) && r === 11 ? 'k' : c === 15 && r === 0 ? 'h' : '.';
}).join(''));

export const masmorraRelogio: MapSource = {
  id: 'masmorra_relogio', name: 'O Relógio Partido', desc: 'Todo dia, às seis, o dia volta para o começo.', ambient: '#a08a78', music: 4,
  mechanics: [],
  grid: layout(112, 104, [
    { at: [30, 88], grid: [ // 1 e 5. a rua das mesas
      'T........................T',
      '..........................',
      '....oo...oo....oo...oo....',
      '..........................',
      '..........................',
      '......................@...',
      '......................&...',
      '..........................',
      '..........................',
      '..........................',
      '....oo...oo....oo...oo....',
      '..........................',
      'T........................T'] },
    hall(24, 93, 6, 3),
    { at: [4, 86], grid: [ // 2. o relógio de ponto
      'T..................T',
      '....h...............',
      '....................',
      '....................',
      '...oo..........oo...',
      '....................',
      '....................',
      '.........oo.........',
      '.........oo.........',
      '....................',
      '...oo..........oo...',
      '....................',
      '....................',
      '....................',
      'T..................T'] },
    hall(12, 80, 3, 6),
    { at: [4, 62], grid: [ // 3. a linha de montagem: a alavanca de um lado, a grade do outro
      'T..............##.........',
      '........h......##.........',
      '...............##.........',
      '..k............##.........',
      '...............##.........',
      '..>>>>>>>>>>>..##.........',
      '..>>>>>>>>>>>..##.........',
      '...............##.........',
      '...............gg.........',
      '....oo...oo....gg.........',
      '...............gg.........',
      '...............##.........',
      '..<<<<<<<<<<<..##.........',
      '..<<<<<<<<<<<..##.........',
      '...............##.........',
      '...............##.........',
      '...............##.........',
      'T..............##.........'] },
    hall(30, 70, 6, 3),
    { at: [36, 66], grid: [ // 4. o dormitório
      'T....................T',
      '..oo...h.........oo...',
      '......................',
      '..oo.............oo...',
      '......................',
      '..........oo..........',
      '..........oo..........',
      '......................',
      '..oo.............oo...',
      '......................',
      '..oo.............oo...',
      '..................l...',
      '......................',
      'T....................T'] },
    hall(42, 80, 3, 8),
    hall(56, 93, 4, 3),
    { at: [60, 86], grid: [ // 6. a sala do pêndulo
      'T........................T',
      '....h.......J.............',
      '..........................',
      '...oo................oo...',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '...oo................oo...',
      '..........................',
      '..........................',
      '..........................',
      'T........................T'] },
    hall(72, 81, 3, 5),
    { at: [66, 74], grid: [ // a fogueira que queima para trás
      'T............T',
      '..............',
      '..............',
      '....F.........',
      '..............',
      '..............',
      'T............T'] },
    hall(72, 71, 3, 3),
    { at: [62, 44], grid: [ // 7a. a escada dos minutos: a ponte da saída em cima, a quebrada embaixo
      'T....................T',
      '......................',
      '......................',
      '......................',
      '::::::::::vvv:::::::::',
      '::::::::::vvv:::::::::',
      '::::::::::vvv:::::::::',
      '::::::::::vvv:::::::::',
      '::::::::::vvv:::::::::',
      '::::::::::vvv:::::::::',
      '........j.............',
      '....h.................',
      '...oo............oo...',
      '......................',
      '......................',
      '...oo............oo...',
      '......................',
      '......................',
      '::::::::::vvv:::::::::',
      '::::::::::vvv:::::::::',
      '::::::::::vvv:::::::::',
      '::::::::::vvv:::::::::',
      '::::::::::vvv:::::::::',
      '........n.............',
      '......................',
      '......................',
      'T....................T'] },
    hall(80, 76, 6, 3),
    { at: [86, 66], grid: [ // 7b. o turno da noite
      'T....................T',
      '...h..................',
      '......................',
      '....ooo........ooo....',
      '......................',
      '......................',
      '......................',
      '..........oo..........',
      '..........oo..........',
      '......................',
      '......................',
      '......................',
      '....ooo........ooo....',
      '......................',
      '......................',
      'T....................T'] },
    hall(96, 40, 3, 26),
    hall(72, 40, 3, 4),
    { at: [66, 26], grid: [ // 8. a casa das engrenagens: as placas ficam atrás dos dentes
      'T..........#.........#...........T',
      '...........#..p...p..#............',
      '..h........#.........#............',
      '...........##.......##............',
      '...........###EEEEE###............',
      '..................................',
      '..................................',
      '....oo......................oo....',
      '....oo......................oo....',
      '..................................',
      '..................................',
      '..........oo........oo............',
      '..................................',
      'T................................T'] },
    hall(62, 32, 4, 3),
    { at: [48, 28], grid: [ // 9. o escritório
      'T............T',
      '..............',
      '..oo......oo..',
      '..............',
      '..............',
      '..............',
      '..............',
      '..oo......oo..',
      '..............',
      'T............T'] },
    hall(50, 25, 3, 3),
    { at: DIAL.at, grid: face() }, // 10. o mostrador
  ]).map((row, r) => [...row].map((ch, c) => (DOOR_CELLS().has(`${c},${r}`) ? 'D' : ch)).join('')),
};

function DOOR_CELLS(): Set<string> { return new Set(DOORS().flatMap((d) => d.cells.map(([c, r]) => `${c},${r}`))); }
function DOORS(): DungeonDef['doors'] {
  const col = (c: number, r: number): [number, number][] => [[c, r], [c, r + 1], [c, r + 2]], row = (c: number, r: number): [number, number][] => [[c, r], [c + 1, r], [c + 2, r]];
  return [
    { cells: col(26, 93), after: 'rua', seals: ['ponto', 'rua2'] },
    { cells: row(12, 82), after: 'ponto', seals: ['linha'] },
    { cells: col(32, 70), after: 'linha', seals: ['dormitorio'] },
    { cells: row(42, 82), after: 'dormitorio', seals: [] },
    { cells: row(42, 87), seals: ['rua', 'rua2'] },
    { cells: col(58, 93), after: 'rua2', seals: ['pendulo'] },
    { cells: row(72, 83), after: 'pendulo', seals: [] },
    { cells: row(72, 72), seals: ['escada'] },
    { cells: row(72, 42), after: 'escada', seals: ['engrenagens'] },
    { cells: col(83, 76), seals: ['noite'] },
    { cells: row(96, 42), after: 'noite', seals: ['engrenagens'] },
    { cells: col(64, 32), after: 'engrenagens', seals: [] },
    { cells: row(50, 26), seals: ['mostrador'] },
  ];
}

const auto = (...at: [number, number][]): { foe: string; at: [number, number] }[] => at.map((p) => ({ foe: 'automato', at: p }));
const DOWN = Math.PI / 2, UP = -Math.PI / 2;
/** Quem joga conhece estes postos: a segunda visita à rua usa os mesmos. */
const STREET = { first: [[36, 91], [36, 97]] as [number, number][], second: [[33, 94], [41, 90], [41, 98]] as [number, number][] };

export const relogio: DungeonDef = {
  chapter: 6, map: 'masmorra_relogio', name: 'O Relógio Partido', hero: 'necromante', ally: 'cronos', escort: 'voltaire', boss: 'cronometro', known: [0, 1, 2, 3, 4],
  doors: DOORS(),
  rooms: [
    { id: 'rua', name: 'A rua das mesas', rect: [30, 88, 26, 13], frag: 2, waves: [auto(...STREET.first), auto(...STREET.second)] },
    {
      id: 'ponto', name: 'O relógio de ponto', rect: [4, 86, 20, 15], frag: 2, siren: { every: 20, falls: 2 }, relic: { at: [13, 97] },
      waves: [auto([8, 91], [8, 97], [14, 89]), auto([6, 90], [20, 90], [13, 98])],
    },
    {
      id: 'linha', name: 'A linha de montagem', rect: [4, 62, 26, 18], frag: 3, siren: { every: 20 }, reach: [21, 62, 9, 18], relic: { at: [25, 71] },
      waves: [
        [...auto([7, 70], [15, 66]), { foe: 'cuco', at: [11, 62], face: DOWN }],
        [...auto([7, 76], [15, 70], [8, 65]), { foe: 'cuco', at: [9, 79], face: UP }, { foe: 'cuco', at: [16, 62], face: DOWN }],
      ],
    },
    {
      id: 'dormitorio', name: 'O dormitório', rect: [36, 66, 22, 14], frag: 3, siren: { every: 20 }, relic: { at: [47, 76] },
      waves: [
        [...auto([49, 69], [49, 76]), { foe: 'apontador', at: [54, 72] }],
        [...auto([41, 69], [41, 77], [52, 72]), { foe: 'apontador', at: [55, 68] }, { foe: 'apontador', at: [55, 77] }],
      ],
    },
    { id: 'rua2', name: 'A rua, outra vez', rect: [30, 88, 26, 13], frag: 3, needs: 'dormitorio', again: 'rua', siren: { every: 20 }, waves: [auto(...STREET.first, ...STREET.second)] },
    {
      id: 'pendulo', name: 'A sala do pêndulo', rect: [60, 86, 26, 16], frag: 4, rescue: true, siren: { every: 20 }, pendulum: 5, relic: { at: [73, 97] },
      waves: [
        [...auto([66, 90], [78, 90], [78, 99]), { foe: 'dacorda', at: [82, 94] }],
        [...auto([66, 99], [80, 92]), { foe: 'cuco', at: [68, 86], face: DOWN }, { foe: 'apontador', at: [82, 98] }],
        [...auto([66, 90], [66, 99], [80, 94]), { foe: 'dacorda', at: [82, 88] }, { foe: 'apontador', at: [82, 99] }],
      ],
    },
    { id: 'fogueira', name: 'A chama que queima para trás', rect: [66, 74, 14, 7], frag: 0, waves: [] },
    {
      id: 'noite', name: 'O turno da noite', rect: [86, 66, 22, 16], frag: 6, siren: { every: 12, stolen: true }, relic: { rare: true, at: [97, 79] },
      waves: [
        [...auto([100, 70], [100, 78], [104, 74]), { foe: 'dacorda', at: [106, 68] }],
        [...auto([90, 69], [104, 69], [104, 79]), { foe: 'apontador', at: [106, 74] }],
        [...auto([90, 69], [90, 79], [104, 69], [104, 79]), { foe: 'dacorda', at: [97, 68] }],
      ],
    },
    {
      id: 'escada', name: 'A escada dos minutos', rect: [62, 44, 22, 27], frag: 3, siren: { every: 20 }, arena: [62, 54, 22, 8], reach: [62, 44, 22, 4], relic: { at: [73, 59] },
      waves: [
        [...auto([66, 55], [79, 55], [80, 59]), { foe: 'dacorda', at: [82, 57] }],
        [...auto([64, 57], [81, 57], [78, 55]), { foe: 'cuco', at: [62, 58], face: 0 }, { foe: 'cuco', at: [83, 55], face: Math.PI }],
      ],
    },
    {
      id: 'engrenagens', name: 'A casa das engrenagens', rect: [66, 26, 34, 14], frag: 4, siren: { every: 20 }, plates: true, latch: true, relic: { at: [83, 38] },
      waves: [
        [...auto([74, 33], [92, 33], [83, 33]), { foe: 'cuco', at: [70, 26], face: DOWN }, { foe: 'cuco', at: [95, 26], face: DOWN }],
        [...auto([72, 32], [94, 32]), { foe: 'apontador', at: [70, 29] }, { foe: 'apontador', at: [96, 29] }],
        [...auto([70, 32], [96, 32], [78, 32], [89, 32]), { foe: 'dacorda', at: [83, 32] }],
      ],
    },
    { id: 'escritorio', name: 'O escritório', rect: [48, 28, 14, 10], frag: 0, waves: [] },
    { id: 'mostrador', name: 'O mostrador', rect: [36, 2, 30, 23], frag: 22, siren: { every: 20 }, half: { rewinds: true }, dial: { at: [51, 13.5], rx: 268, ry: 196 }, waves: [[{ foe: 'cronometro', at: [50.5, 13] }]] },
  ],
};
