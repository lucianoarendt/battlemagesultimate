import { rotate180 } from '../mirror.ts';
import type { MapSource } from '../types.ts';

/** O quadrado que os dois cortaram no mato: grama baixa, sebe em volta e nada no meio. A mecânica própria é não ter nenhuma, e por isso só a mira decide. */
export const gramado: MapSource = {
  id: 'gramado', name: 'Gramado', desc: 'Só há grama baixa e uma sebe em volta, então ninguém tem onde se esconder.',
  ambient: '#ffe8c8', music: 1,
  mechanics: [],
  grid: rotate180([
    '##########################',
    '#........................#',
    '#........................#',
    '#...@....................#',
    '#........................#',
    '#........................#',
    '#........................#',
    '#........................#',
    '#........................#',
  ]),
};
