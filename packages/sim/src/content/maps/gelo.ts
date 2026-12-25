import { rotate180 } from '../mirror.ts';
import type { MapSource } from '../types.ts';

/** Mecânica própria: chão que escorrega e espelhos de gelo que refletem magias. */
export const gelo: MapSource = {
  id: 'gelo', name: 'Ruínas de Gelo', desc: 'O lago congelado escorrega e os espelhos devolvem as magias.',
  ambient: '#c4dcff', music: 3,
  mechanics: [],
  grid: rotate180([
    '####################################',
    '#...........T...........o..........#',
    '#..R....................bbb.....C..#',
    '#................X.......bb........#',
    '#.....T....iiiiiiiiii.........T....#',
    '#........iiiiiiiiiiiiiii...........#',
    '#..bb...iiiiiiiiiiiiiiiii....B.....#',
    '#..bb..iiiiiiXiiiiiiiiiiii.........#',
    '#......iiiiiiiiiiiiiiiiiiii.....1..#',
    '#......iiiiiiiiiiioiiiiiiiii.......#',
    '#..@...iiiiiiiiiiiiiiiiiiiiii...X..#',
    '#.......iiiiBiiiiiiiiiiiiiiii......#',
    '#...o...iiiiiiiiiCiiiiiiiiiii......#',
  ]),
};
