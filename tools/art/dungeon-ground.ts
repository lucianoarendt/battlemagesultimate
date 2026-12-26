import { MAPS, type MapId, TILE } from '@bm/sim';
import { decor } from './props.ts';
import { Img, type Ramp, hex, mix, noise, ramp, seeded, tone } from './raster.ts';

/** Célula de parede sem nenhum vizinho aberto: é rocha maciça, ninguém a vê. */
export const buried = (grid: readonly string[], c: number, r: number): boolean => {
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((grid[r + j]?.[c + i] ?? '#') !== '#') return false;
  return true;
};
const FLOOR = ramp('#17142a', '#25213b', '#322d49', '#3f395b', '#4e476c'), CLAY = ramp('#1a1016', '#2c1c24', '#40292e', '#573a38', '#6d4c44'), FACE = ramp('#07060d', '#131024', '#221d3a', '#332c50', '#4a4268');
const GLYPH = hex('#6a58b0'), VOID = hex('#040309');

/** Chão de uma dungeon: lajes, terra remexida onde houve invasão, abismos e círculos riscados no chão. */
export function bakeDungeon(id: MapId): Img {
  const map = MAPS[id], { grid } = map, g = new Img(map.w, map.h), n = noise(77), fine = noise(5), rnd = seeded(4201);
  const at = (x: number, y: number): string => grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#';
  // Onde os saqueadores acamparam, a terra tomou conta das lajes.
  const dirt = (x: number, y: number): number => { const c = x / TILE, r = y / TILE; return c < 21 && r > 31 && r < 47 ? Math.min(1, (20 - c) / 5) * (0.35 + n(x / 40, y / 40) * 0.9) : 0; };
  const floor = (x: number, y: number): readonly [number, number, number, number] => {
    const shift = ((y >> 5) % 2) * 16, sx = (x + shift) % 32, sy = y % 32, slab = n(Math.floor((x + shift) / 32) * 3.7, (y >> 5) * 5.3);
    let v = 0.44 + (slab - 0.5) * 0.62 + (n(x / 70, y / 70) - 0.5) * 0.4 + (fine(x / 4, y / 4) - 0.5) * 0.18;
    if (sx === 0 || sy === 0) v = 0; else if (sx === 1 || sy === 1) v += 0.2;
    if (slab > 0.62 && Math.abs(n(x / 9 + 60, y / 9) - 0.5) < 0.03) v -= 0.35; // laje rachada
    const ramp1: Ramp = dirt(x, y) + (fine(x / 6, y / 6) - 0.5) * 0.3 > 0.5 ? CLAY : FLOOR;
    if (ramp1 === CLAY) v = 0.45 + (n(x / 18, y / 18) - 0.5) * 0.7 + (fine(x / 3, y / 3) - 0.5) * 0.3;
    return tone(ramp1, v, x, y, 0.5);
  };
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const ch = at(x, y);
    if (ch === '#') { if (!buried(grid, x >> 5, y >> 5)) g.set(x, y, FACE[1]!); continue; }
    if (ch === ':') {
      let top = 0; while (top < 40 && at(x, y - top) === ':') top++;
      const brick = (y % 9 === 0 || (x + ((Math.floor(y / 9) % 2) * 9)) % 18 === 0) ? -0.4 : 0;
      const edge = at(x - 3, y) !== ':' || at(x + 3, y) !== ':' || at(x, y + 3) !== ':';
      g.set(x, y, edge ? FACE[3]! : top < 34 ? mix(tone(FACE, 0.85 - top / 42 + brick, x, y, 0.4), VOID, Math.min(1, top / 34)) : VOID);
      continue;
    }
    g.set(x, y, at(x, y + 3) === ':' ? FACE[4]! : floor(x, y));
  }
  // Círculos rituais: riscados na pedra, gastos em alguns pontos.
  const circle = (cx: number, cy: number, r: number, spokes: number): void => {
    const put = (x: number, y: number, k = 0.55): void => { const X = Math.round(x), Y = Math.round(y); if (at(X, Y) === '#' || at(X, Y) === ':' || n(X / 14 + 5, Y / 14) < 0.36) return; g.set(X, Y, mix(floor(X, Y), GLYPH, k)); };
    for (const [q, k] of [[1, 0.6], [0.94, 0.35], [0.66, 0.5]] as const) for (let a = 0; a < 6.284; a += 0.6 / (r * q)) { put(cx + Math.cos(a) * r * q, cy + Math.sin(a) * r * q * 0.8, k); }
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 6.283 - 1.57, b = a + (Math.floor(spokes / 2) / spokes) * 6.283; for (let t = 0; t < 1; t += 0.4 / r) put(cx + (Math.cos(a) * (1 - t) + Math.cos(b) * t) * r * 0.94, cy + (Math.sin(a) * (1 - t) + Math.sin(b) * t) * r * 0.94 * 0.8, 0.45); }
    for (let i = 0; i < spokes * 3; i++) { const a = (i / (spokes * 3)) * 6.283, x = cx + Math.cos(a) * r * 0.8, y = cy + Math.sin(a) * r * 0.8 * 0.8, h = Math.max(3, r / 16); for (let j = -h; j <= h; j++) { put(x + (i % 2 ? j * 0.5 : 0), y + j); if (i % 3 === 0) put(x + j * 0.6, y); } }
  };
  map.objects.forEach((o) => { if (o.k === 'altar') circle(o.x, o.y, 62, 6); if (o.k === 'fire') circle(o.x, o.y, 74, 5); });
  grid.forEach((row, r) => { const c = row.indexOf('K'); if (c >= 0) circle(c * TILE + 16, r * TILE + 22, 92, 7); });
  circle(16 * TILE, 60 * TILE, 180, 7); // a arena do Carcereiro
  for (let i = 0; i < 1500; i++) {
    const x = Math.round(rnd() * (map.w - 1)), y = Math.round(rnd() * (map.h - 1));
    if (at(x, y) === '.' && at(x - 8, y) === '.' && at(x + 8, y) === '.' && at(x, y - 8) === '.' && at(x, y + 8) === '.') decor('cripta', rnd, g, x, y);
  }
  return g;
}
