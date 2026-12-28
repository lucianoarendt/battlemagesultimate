import type { MapSource } from '../types.ts';
import { type Block, hall, layout } from './layout.ts';
import type { DungeonDef, Spawn } from './types.ts';

/**
 * Capítulo 7. A planta é um coração: o portão é a ponta de baixo, o Necromante sobe sozinho pela esquerda, encontra a Amora
 * em cima e desce com ela pela direita. O Ursão está no centro. `U` é frasco de perfume, `Q` torneira e `N` o guarda que
 * segura a porta. As posições são células do mapa inteiro, também dentro de `place`.
 */
type Cells = Record<string, readonly (readonly [number, number])[]>;
/** Uma sala vazia com colunas nos cantos e estas peças. */
function place(c: number, r: number, w: number, h: number, cells: Cells = {}): Block {
  const grid = Array.from({ length: h }, () => Array<string>(w).fill('.'));
  for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]] as const) grid[y]![x] = 'T';
  for (const [ch, at] of Object.entries(cells)) for (const [x, y] of at) grid[y - r]![x - c] = ch;
  return { at: [c, r], grid: grid.map((row) => row.join('')) };
}
const box = (c: number, r: number, w: number, h: number): [number, number][] => Array.from({ length: w * h }, (_, i) => [c + (i % w), r + Math.floor(i / w)]);
const pair = (...at: [number, number][]): [number, number][] => at.flatMap(([c, r]) => box(c, r, 2, 1));

const ISLAND = [101, 74, 5, 6] as const;
/** O fosso da casa das cartas: três células, que só o Passo Sombrio atravessa. A pontezinha desce quando a placa afunda. */
const MOAT = box(98, 71, 8, 12).filter(([c, r]) => !(c >= ISLAND[0] && r >= ISLAND[1] && r < ISLAND[1] + ISLAND[3]) && !(c < ISLAND[0] && (r === 78 || r === 79)));

export const masmorraParque: MapSource = {
  id: 'masmorra_parque', name: 'O Parque Encantado', desc: 'Todos sorriem, e ninguém sabe por quê.', ambient: '#b88aa4', music: 1,
  mechanics: [],
  grid: layout(110, 110, [
    place(40, 94, 22, 12, { '@': [[56, 102]], '&': [[57, 102]], o: pair([45, 97], [55, 97], [45, 102]) }), // 1. o portão
    hall(36, 95, 4, 3),
    place(10, 84, 26, 15, { U: [[16, 88], [23, 91], [30, 88]], o: pair([13, 95], [22, 86], [30, 95]) }), // 2. a avenida dos frascos
    hall(14, 77, 3, 7),
    place(4, 60, 22, 17, { U: [[15, 68]], o: [...box(7, 63, 2, 2), ...box(20, 63, 2, 2), ...box(7, 72, 2, 2), ...box(20, 72, 2, 2)], l: [[5, 61]] }), // 3. o depósito
    hall(16, 52, 3, 8),
    place(10, 28, 28, 24, { U: [[14, 32], [33, 47]], o: [...box(22, 37, 5, 2)], J: [[24, 39]], N: [[37, 37]] }), // 4 e 5. o carrossel e a casinha
    hall(38, 38, 4, 3),
    place(42, 34, 14, 10, { F: [[49, 38]] }), // a fogueira cor-de-rosa
    hall(56, 34, 6, 3),
    place(62, 20, 24, 17, { U: [[74, 28]], Q: [[80, 21]], N: [[85, 27]], o: pair([64, 21], [70, 21]) }), // 6a. a feira
    hall(86, 28, 8, 3),
    hall(94, 28, 3, 36),
    hall(56, 41, 6, 3),
    place(62, 41, 24, 15, { Q: [[70, 54]], N: [[79, 55]], o: [...box(68, 46, 2, 1), ...box(78, 46, 2, 1), ...box(73, 50, 2, 1)] }), // 6b. o túnel do amor
    hall(80, 56, 3, 8),
    place(78, 64, 28, 22, { U: [[82, 70], [93, 81]], N: [[83, 85]], o: box(87, 73, 4, 2), ':': MOAT, v: box(98, 78, 3, 2), p: [[103, 75]] }), // 7. a casa das cartas
    hall(84, 86, 3, 6),
    place(78, 92, 16, 8, { o: pair([80, 98], [90, 98]), l: [[92, 94]] }), // 8. a lojinha fechada
    hall(66, 94, 12, 3),
    hall(66, 88, 3, 6),
    place(42, 60, 30, 28), // 9. o Ursão
  ]).map((row, r) => [...row].map((ch, c) => (DOOR_CELLS().has(`${c},${r}`) ? 'D' : ch)).join('')),
};

function DOOR_CELLS(): Set<string> { return new Set(DOORS().flatMap((d) => d.cells.map(([c, r]) => `${c},${r}`))); }
function DOORS(): DungeonDef['doors'] {
  const col = (c: number, r: number): [number, number][] => [[c, r], [c, r + 1], [c, r + 2]], row = (c: number, r: number): [number, number][] => [[c, r], [c + 1, r], [c + 2, r]];
  return [
    { cells: col(37, 95), after: 'portao', seals: ['avenida'] },
    { cells: row(14, 80), after: 'avenida', seals: ['deposito'] },
    { cells: row(16, 56), after: 'deposito', seals: ['carrossel', 'casinha'] },
    { cells: col(39, 38), after: 'casinha', seals: [] },
    { cells: col(59, 34), seals: ['feira'] },
    { cells: col(59, 41), seals: ['tunel'] },
    { cells: col(87, 28), after: 'feira', seals: [] },
    { cells: row(94, 61), seals: ['cartas'] },
    { cells: row(80, 58), after: 'tunel', seals: ['cartas'] },
    { cells: row(84, 88), after: 'cartas', seals: [] },
    { cells: row(66, 90), seals: ['ursao'] },
  ];
}

const DOWN = Math.PI / 2;
const line = (n: number, c: number, r: number, face = DOWN): Spawn => ({ foe: 'soldadinho', at: [c, r], line: n, face });
const all = (foe: string, ...at: [number, number][]): Spawn[] => at.map((p) => ({ foe, at: p }));
const RING = { at: [24.5, 39.5] as const, r: 8.6, flat: 0.86 }, FAIR = { at: [74.5, 28.5] as const, r: 6.4, flat: 0.8 };
/** Cavalinhos em volta do trilho, a distâncias iguais. */
const horses = (ring: typeof RING | typeof FAIR, n: number): Spawn[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - 1; return { foe: 'cavalinho', at: [ring.at[0] - 0.5 + Math.cos(a) * ring.r, ring.at[1] - 0.5 + Math.sin(a) * ring.r * ring.flat] }; });

export const parque: DungeonDef = {
  chapter: 7, map: 'masmorra_parque', name: 'O Parque Encantado', hero: 'necromante', ally: 'amora', boss: 'ursao', known: [0, 1, 2, 3, 4],
  doors: DOORS(),
  rooms: [
    { id: 'portao', name: 'O portão', rect: [40, 94, 22, 12], frag: 2, waves: [[line(3, 48, 99, 0)], [line(2, 43, 97, 0), line(2, 48, 104, -DOWN)]] },
    { id: 'avenida', name: 'A avenida dos frascos', rect: [10, 84, 26, 15], frag: 3, relic: { at: [23, 94] }, waves: [[line(3, 17, 90, 0)], [...all('guarda', [14, 92]), line(2, 21, 88, 0)]] },
    { id: 'deposito', name: 'O depósito', rect: [4, 60, 22, 17], frag: 3, relic: { at: [15, 73] }, waves: [[...all('guarda', [9, 66]), ...all('caixa', [14, 70])], [...all('guarda', [15, 62]), line(3, 15, 65), ...all('caixa', [10, 71], [19, 70])]] },
    { id: 'carrossel', name: 'O carrossel', rect: [10, 28, 28, 24], frag: 3, carousel: RING, relic: { at: [24, 45] }, waves: [horses(RING, 3), [...horses(RING, 4), ...all('guarda', [24, 43])]] },
    {
      id: 'casinha', name: 'A casinha', rect: [10, 28, 28, 24], frag: 4, needs: 'carrossel', arena: [21, 39, 7, 4], rescue: true, relic: { at: [24, 45] }, keeper: 'kiss',
      waves: [
        [...all('guarda', [17, 48], [31, 48]), ...all('camera', [24, 49])],
        [line(3, 14, 41, 0), ...all('guarda', [33, 34]), ...all('camera', [33, 44])],
        [...all('guarda', [15, 33], [33, 33], [24, 50]), ...all('camera', [14, 45]), ...all('caixa', [29, 43])],
      ],
    },
    { id: 'fogueira', name: 'A chama cor-de-rosa', rect: [42, 34, 14, 10], frag: 0, waves: [] },
    {
      id: 'tunel', name: 'O túnel do amor', rect: [62, 41, 24, 15], frag: 6, pipes: true, keeper: 'valve', relic: { rare: true, at: [74, 53] },
      waves: [[...all('guarda', [74, 43], [82, 45], [82, 52]), ...all('camera', [83, 49])], [line(3, 80, 49, Math.PI), ...all('guarda', [74, 43], [74, 53])], [...all('guarda', [66, 43], [82, 43], [82, 53], [66, 53]), ...all('camera', [74, 43])]],
    },
    {
      id: 'feira', name: 'A feira', rect: [62, 20, 24, 17], frag: 4, carousel: FAIR, keeper: 'valve', relic: { at: [74, 34] },
      waves: [[line(3, 81, 28, Math.PI), ...all('caixa', [66, 24], [72, 34])], [...horses(FAIR, 2), ...all('guarda', [82, 23], [82, 34]), ...all('caixa', [74, 25])]],
    },
    {
      id: 'cartas', name: 'A casa das cartas', rect: [78, 64, 28, 22], frag: 5, plates: true, latch: true, keeper: 'plate', island: ISLAND, relic: { at: [88, 79] },
      waves: [[...all('guarda', [81, 82], [92, 83]), line(3, 88, 80, -DOWN)], [...all('guarda', [80, 75], [88, 83], [95, 75]), ...all('camera', [80, 83], [95, 84])], [...all('guarda', [80, 68], [95, 68], [80, 82], [95, 82]), ...all('caixa', [85, 77], [92, 77])]],
    },
    { id: 'lojinha', name: 'A lojinha fechada', rect: [78, 92, 16, 8], frag: 0, waves: [] },
    { id: 'ursao', name: 'O Ursão', rect: [42, 60, 30, 28], frag: 24, half: { letters: true }, waves: [[{ foe: 'ursao', at: [56.5, 65] }]] },
  ],
};
