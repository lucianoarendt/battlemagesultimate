import { TILE } from '../constants.ts';
import { OBJECTS, SOLIDS, SPAWNS, TERRAIN, type Terrain } from './legend.ts';
import type { MapObject, MapSource } from './types.ts';

export interface MapDef extends Omit<MapSource, 'grid'> {
  grid: string[]; cols: number; rows: number; w: number; h: number;
  objects: MapObject[];
  spawns: [{ x: number; y: number }, { x: number; y: number }];
  terrain: Terrain[];
}

/** Transforma a grade ASCII em mapa pronto. Falha cedo se a grade estiver errada. */
export function loadMap(src: MapSource): MapDef {
  const rows = src.grid.length, cols = src.grid[0]?.length ?? 0;
  const objects: MapObject[] = [];
  const terrain: Terrain[] = [];
  const spawns: ({ x: number; y: number } | undefined)[] = [undefined, undefined];
  const portals: Record<string, number[]> = {};
  src.grid.forEach((row, r) => {
    if (row.length !== cols) throw new Error(`Mapa ${src.id}: linha ${r} tem ${row.length} colunas, esperado ${cols}`);
    [...row].forEach((ch, c) => {
      const x = c * TILE + TILE / 2, y = r * TILE + TILE / 2;
      const edge = r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
      if (edge && ch !== '#') throw new Error(`Mapa ${src.id}: borda aberta em ${r},${c}`);
      const kind = OBJECTS[ch];
      if (kind) {
        if (kind === 'portal') (portals[ch] ??= []).push(objects.length);
        objects.push({ k: kind, x, y });
      }
      const spawn = SPAWNS.indexOf(ch as '@');
      if (spawn >= 0) spawns[spawn] = { x, y };
      if (ch !== '.' && !kind && spawn < 0 && !SOLIDS[ch] && !TERRAIN[ch]) throw new Error(`Mapa ${src.id}: caractere '${ch}' desconhecido`);
      terrain.push(TERRAIN[ch] ?? 'floor');
    });
  });
  for (const [ch, ids] of Object.entries(portals)) {
    const [a, b] = ids;
    if (ids.length !== 2 || a === undefined || b === undefined) throw new Error(`Mapa ${src.id}: portal '${ch}' precisa de exatamente 2 pontas`);
    objects[a]!.link = b;
    objects[b]!.link = a;
  }
  const [s0, s1] = spawns;
  if (!s0 || !s1) throw new Error(`Mapa ${src.id}: faltam nascimentos @ e &`);
  return { ...src, cols, rows, w: cols * TILE, h: rows * TILE, objects, spawns: [s0, s1], terrain };
}
