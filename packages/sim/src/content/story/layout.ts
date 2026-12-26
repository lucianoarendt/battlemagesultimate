export interface Block { at: readonly [col: number, row: number]; grid: readonly string[] }

/** Monta o mapa de uma dungeon colando salas e corredores num bloco de parede. */
export function layout(cols: number, rows: number, blocks: readonly Block[]): string[] {
  const g = Array.from({ length: rows }, () => Array<string>(cols).fill('#'));
  for (const { at: [c, r], grid } of blocks) grid.forEach((row, j) => {
    if (row.length !== grid[0]!.length) throw new Error(`Bloco em ${c},${r}: linha ${j} tem ${row.length} colunas, esperado ${grid[0]!.length}`);
    [...row].forEach((ch, i) => {
      if (!g[r + j] || g[r + j]![c + i] === undefined) throw new Error(`Bloco em ${c},${r} sai do mapa`);
      g[r + j]![c + i] = ch;
    });
  });
  return g.map((row) => row.join(''));
}
/** Corredor liso. */
export const hall = (c: number, r: number, w: number, h: number): Block => ({ at: [c, r], grid: Array.from({ length: h }, () => '.'.repeat(w)) });
