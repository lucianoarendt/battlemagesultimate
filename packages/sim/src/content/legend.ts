import type { ObjectKind } from './types.ts';

export type Terrain = 'floor' | 'water' | 'lava' | 'ice' | 'tide' | 'spikes';
export type SolidShape = 'box' | 'round';

/** Caracteres da grade ASCII dos mapas. O visual de cada sólido depende do mapa (tools/art). */
export const SOLIDS: Record<string, { shape: SolidShape; r: number }> = {
  '#': { shape: 'box', r: 16 },   // borda / parede
  'T': { shape: 'round', r: 15 }, // árvore, coluna, pilar
  'o': { shape: 'round', r: 14 }, // pedra, lápide, bloco baixo
};
export const TERRAIN: Record<string, Terrain> = { '~': 'water', 'L': 'lava', 'i': 'ice', '-': 'tide', '^': 'spikes' };
export const OBJECTS: Record<string, ObjectKind> = {
  'B': 'barrel', 'C': 'crystal', 'b': 'bush', 'R': 'rune', 'M': 'mushroom', 'A': 'altar', 'X': 'mirror',
  '1': 'portal', '2': 'portal',
};
/** '@' = nascimento do jogador 1, '&' = jogador 2. */
export const SPAWNS = ['@', '&'] as const;
