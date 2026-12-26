import { rotate180 } from '../mirror.ts';
import type { MapSource } from '../types.ts';

/** Mecânica própria: altar que solta almas contra o rival e espinhos em ritmo. */
export const cripta: MapSource = {
  id: 'cripta', name: 'Cripta', desc: 'Domine um altar para soltar almas contra o rival. Cuidado com os espinhos.',
  ambient: '#8a86b8', music: 2,
  mechanics: [{ type: 'spikes', period: 5, active: 1.3, warn: 0.8, damage: 9 }],
  grid: rotate180([
    '####################################',
    '#.......#..................#.......#',
    '#..C....#....o........o....#....R..#',
    '#.......#..................#.......#',
    '#..........T....^^^^....T..........#',
    '#...............^^^^...............#',
    '#####...bb......................####',
    '#.......bb...T..........T....1.....#',
    '#...............B.....o............#',
    '#....o.......................o.....#',
    '#..@......^^^......A......bb.......#',
    '#.........^^^.............bb...B...#',
    '#.....o..........T.................#',
  ]),
};
