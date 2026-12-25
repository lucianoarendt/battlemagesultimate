import { rotate180 } from '../mirror.ts';
import type { MapSource } from '../types.ts';
import { VOLCANO_ROCK } from '../world.ts';

/** Mecânica própria: a maré de lava cobre a crosta rachada de tempos em tempos, e pedras caem do céu. */
export const vulcao: MapSource = {
  id: 'vulcao', name: 'Vulcão', desc: 'A crosta rachada vira lava quando a maré sobe. De vez em quando, chovem pedras.',
  ambient: '#ffb890', music: 2,
  mechanics: [
    { type: 'tide', low: 11, high: 5, warn: 2 },
    { type: 'meteors', every: 9, count: 5, zone: VOLCANO_ROCK },
  ],
  grid: rotate180([
    '####################################',
    '#LLL...........o..........LLLLLLLL##',
    '#LL.......................--LLLLL..#',
    '#L....C.....T..............----....#',
    '#...................B..............#',
    '#......---......................R..#',
    '#.....-----...........T.........1..#',
    '#......----......---........bb.....#',
    '#...............-----.......bb.....#',
    '#..........o...--LLL--.............#',
    '#..@..........--LLLLL-------...o...#',
    '#.............--LLLLLL-----LL......#',
    '#......B...R...-LLLLLLL---LLLL..C..#',
  ]),
};
