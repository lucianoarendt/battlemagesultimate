import { rotate180 } from '../mirror.ts';
import type { MapSource } from '../types.ts';

/** Homenagem ao fundo original: gramado cercado de arbustos redondos. Mecânica própria: cogumelos que arremessam. */
export const floresta: MapSource = {
  id: 'floresta', name: 'Floresta', desc: 'O gramado de sempre, agora com riacho, cogumelos que arremessam e arbustos para se esconder.',
  ambient: '#fff2d8', music: 1,
  mechanics: [],
  //   0         1         2         3
  //   012345678901234567890123456789012345
  grid: rotate180([
    '####################################',
    '#.......bb..................T......#',
    '#..T....bb......B......M...........#',
    '#...............................1..#',
    '#.........o.........T..............#',
    '#..C................TT......bbb....#',
    '#.....................o......bb....#',
    '#.....M.....bbb...............R....#',
    '#...........bb.......~~~...........#',
    '#..................~~~~~~.....B....#',
    '#.......T.........~~~~~~~~.........#',
    '#..@..............~~~....~~~...C...#',
    '#.........B......R...........~~~...#',
  ]),
};
