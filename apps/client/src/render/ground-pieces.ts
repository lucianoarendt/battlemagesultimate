import { MAPS, type MapId } from '@bm/sim';

/** Mapas cujo chão vem em pedaços deste lado. Inteiro, o do Gramado ocupa 42 MB na memória de vídeo; em pedaços, só ocupam os que a vista toca. */
const SIDE: Partial<Record<MapId, number>> = { masmorra_gramado: 1024 };
/** Cada pedaço avança isto por baixo do seguinte, para a emenda não aparecer quando a vista é reduzida. */
const LAP = 2;
export interface Piece { name: string; x: number; y: number; w: number; h: number }
/** Os pedaços do chão, ou nulo se ele vem numa folha só. */
export function groundPieces(id: MapId): readonly Piece[] | null {
  const side = SIDE[id]; if (!side) return null; const { w, h } = MAPS[id], out: Piece[] = [];
  for (let y = 0; y < h; y += side) for (let x = 0; x < w; x += side) out.push({ name: `ground_${id}_${out.length}`, x, y, w: Math.min(side + LAP, w - x), h: Math.min(side + LAP, h - y) });
  return out;
}
