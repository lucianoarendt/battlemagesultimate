import type { ObjectKind } from './types.ts';

export type Terrain = 'floor' | 'water' | 'lava' | 'ice' | 'tide' | 'spikes' | 'pit' | 'deep' | 'east' | 'west';
export type SolidShape = 'box' | 'round';

/** Caracteres da grade ASCII dos mapas. O visual de cada sólido depende do mapa (tools/art). */
export const SOLIDS: Record<string, { shape: SolidShape; r: number; /** Barra quem anda, não o que voa. */ low?: boolean; /** Quem navega passa. */ deep?: boolean }> = {
  '#': { shape: 'box', r: 16 },   // borda / parede
  'T': { shape: 'round', r: 15 }, // árvore, coluna, pilar
  ':': { shape: 'box', r: 16, low: true }, // abismo
  '=': { shape: 'box', r: 16, low: true, deep: true }, // água funda
  'I': { shape: 'box', r: 16, low: true, deep: true }, // a boia do cais: roda com desenho na água funda
  'K': { shape: 'box', r: 16 },   // caixão
  'o': { shape: 'round', r: 14 }, // pedra, lápide, bloco baixo
};
export const TERRAIN: Record<string, Terrain> = { '~': 'water', 'L': 'lava', 'i': 'ice', '-': 'tide', '^': 'spikes', ':': 'pit', '=': 'deep', 'I': 'deep', '>': 'east', '<': 'west' };
export const OBJECTS: Record<string, ObjectKind> = {
  'B': 'barrel', 'C': 'crystal', 'b': 'bush', 'R': 'rune', 'M': 'mushroom', 'A': 'altar', 'X': 'mirror',
  'D': 'door', 'F': 'fire', 'P': 'pillar', 'l': 'letter',
  'y': 'sprout', 'v': 'gap', 'p': 'plate', 'J': 'cage', 'H': 'hearth', 'W': 'tank',
  'f': 'sheet', 'q': 'rotten', 'u': 'water', 'Z': 'rime', 'c': 'column',
  'w': 'wire', 'e': 'puddle', 'G': 'source', 'r': 'relay', 'a': 'urn',
  'h': 'horn', 'k': 'lever', 'g': 'grate', 'n': 'stump', 'j': 'pulley', 'E': 'gear',
  'U': 'flask', 'Q': 'valve', 'N': 'keeper',
  'O': 'wheel', 'm': 'jet', 'd': 'post', 'I': 'post', 'S': 'hedge', 'x': 'booth',
  '1': 'portal', '2': 'portal',
};
/** '@' = nascimento do jogador 1, '&' = jogador 2. */
export const SPAWNS = ['@', '&'] as const;
