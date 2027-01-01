import { DUNGEONS, LAWN as SIM, MAPS, type MapId, TILE } from '@bm/sim';
import { Img, type RGBA, type Ramp, hex, mix, noise, ramp, seeded, tone } from './raster.ts';

/** O chão da sede: cada ala com o seu piso, os canos embutidos que ligam cada roda à sua boca, e, no meio de tudo, o gramado de 2017 com o passeio de cascalho. */
const TAU = Math.PI * 2;
const PLANK = ramp('#1c1210', '#33221a', '#4c3426', '#664835', '#826048'), QUAY = ramp('#22242c', '#383b44', '#50545e', '#6c707a', '#8c909a'), IRON = ramp('#1a1618', '#2e272a', '#44393a', '#5c4c4a', '#786460'), FROST = ramp('#3c4854', '#5c6c7c', '#8498a8', '#b0c4d0', '#e4f0f6');
const TILES = ramp('#39414c', '#525c68', '#6c7884', '#8a96a0', '#acb6be'), FLAG = ramp('#2c2a2e', '#434046', '#5a565c', '#747076', '#949096'), ASH = ramp('#242226', '#38363a', '#4c4a4e', '#626064', '#7c7a7e'), DIAL = ramp('#20161a', '#38272a', '#503a38', '#6c5046', '#8c6c58');
const CARPET = ramp('#2c121a', '#481e28', '#642c36', '#803e44', '#a05c5a'), SEAL = ramp('#4a2420', '#6c382c', '#8c503c', '#ac7050', '#cc9468'), MARBLE = ramp('#5c5450', '#7c726a', '#9c9084', '#bcb0a0', '#dcd2c0'), BLACK = ramp('#16141a', '#24212a', '#34303a', '#46424c', '#5c5862'), STAGE = ramp('#2c1a14', '#4a2e20', '#68442e', '#865e40', '#a87e58');
const BRICK = ramp('#2e1a18', '#4a2a24', '#663c30', '#82503e', '#a06c54'), SOIL = ramp('#1a100c', '#2c1c14', '#3e2a1c', '#523a28', '#6a4e38'), EARTH = ramp('#241c1c', '#382c2a', '#4e3e38', '#665248', '#80695a'), BRASS = ramp('#3a2414', '#6a441c', '#a07030', '#d0a04c', '#f4d890');
/** A grama do jogo de 2017, na cor em que ela era; fora da sebe, a mesma, riscada pelo cortador. */
const GRASS = ramp('#24561f', '#327026', '#3f8630', '#52993a', '#74b44c'), LAWN = ramp('#1c481c', '#2c6224', '#3a7a2c', '#4c9038', '#68a848'), GRAVEL = ramp('#5c5040', '#84745a', '#ac9a78', '#ccbc98', '#eadfc0');
const PIT = hex('#08070b'), CHALK = hex('#e8dcc8');
const ROOMS = DUNGEONS.gramado.rooms, boxOf = (id: string): readonly number[] => ROOMS.find((r) => r.id === id)!.rect;
const zone = (x: number, y: number): string => { const c = x / TILE, r = y / TILE; for (const q of ROOMS) { const [a, b, w, h] = q.rect; if (c >= a && c < a + w && r >= b && r < b + h) return q.id; } return 'corredor'; };
const near = (x: number, y: number, a: readonly number[], b: readonly number[]): number => { const dx = b[0]! - a[0]!, dy = b[1]! - a[1]!, k = Math.max(0, Math.min(1, ((x - a[0]!) * dx + (y - a[1]!) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0]! - dx * k, y - a[1]! - dy * k); };

export function bakeLawn(id: MapId): Img {
  const map = MAPS[id], { grid } = map, g = new Img(map.w, map.h), n = noise(83), fine = noise(31), rnd = seeded(2017);
  const at = (x: number, y: number): string => grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#', bare = (x: number, y: number): boolean => '#v=Iu'.includes(at(x, y));
  const boards = (x: number, y: number, r: Ramp, w: number, len: number): RGBA => { const row = Math.floor(y / w), sx = (x + row * 41) % len, sy = y % w; let v = 0.46 + (n(Math.floor((x + row * 41) / len) * 5.1, row * 3.3) - 0.5) * 0.4 + (fine(x / 14, y / 1.6) - 0.5) * 0.18; if (sy < 1 || sx < 1) v = 0.03; else if (sy < 2) v += 0.1; else if ((sx < 5 || sx > len - 5) && Math.abs(sy - w / 2) < 1) v -= 0.3; return tone(r, v, x, y, 0.35); };
  const slabs = (x: number, y: number, r: Ramp, s: number, shift = 0, dark?: Ramp): RGBA => { const j = Math.floor(y / s), X = x + (j % 2) * shift, i = Math.floor(X / s), sx = X % s, sy = y % s; let v = 0.5 + (n(i * 3.1, j * 4.7) - 0.5) * 0.34 + (fine(x / 4, y / 4) - 0.5) * 0.12 + (n(x / 60, y / 60) - 0.5) * 0.2; if (sx < 1 || sy < 1) v = 0.04; else if (sx < 2.5 || sy < 2.5) v += 0.14; return tone(dark && (i + j) % 2 ? dark : r, v, x, y, 0.35); };
  /** Chapas de ferro com rebites nos cantos. */
  const plates = (x: number, y: number, r: Ramp): RGBA => { const sx = x % 64, sy = y % 48, e = Math.min(sx, 63 - sx, sy, 47 - sy), cx = Math.min(sx, 63 - sx), cy = Math.min(sy, 47 - sy); let v = 0.46 + (n(Math.floor(x / 64) * 3, Math.floor(y / 48) * 5) - 0.5) * 0.3 + (n(x / 30, y / 30) - 0.5) * 0.26; if (e < 1) v = 0; else if (Math.hypot(cx - 6, cy - 6) < 2) v += 0.34; else if (Math.hypot(cx - 7, cy - 7) < 2.4) v -= 0.3; else if ((x + y * 2) % 16 < 2 && (x - y * 2 + 9600) % 32 < 16 && e > 12) v += 0.13; return tone(r, v, x, y, 0.35); };
  /** O corredor da fábrica: grelha no meio e ladrilho dos lados. */
  const hall = (x: number, y: number): RGBA => slabs(x, y, FLAG, 24, 12, BLACK);
  const [gx, gy, gw, gh] = SIM.green, path = SIM.path, [lx, ly, lw] = boxOf('gramado') as [number, number, number, number], turf = (x: number, y: number, r: Ramp): RGBA => { let v = 0.46 + (n(x / 34, y / 34) - 0.5) * 0.3 + (fine(x / 2, y / 4) - 0.5) * 0.3; if (x % 8 === ((y >> 3) % 2) * 4 && y % 8 > 4) v += 0.24; return tone(r, v, x, y, 0.35); };
  const gravel = (x: number, y: number): number => { let d = 999; for (let i = 1; i < path.length; i++) d = Math.min(d, near(x, y, [path[i - 1]!.x, path[i - 1]!.y], [path[i]!.x, path[i]!.y])); return Math.min(d, near(x, y, [path[0]!.x, path[0]!.y], [path[6]!.x, path[6]!.y]), near(x, y, [(lx + lw / 2) * TILE - 32, (ly + 26.5) * TILE], [(lx + lw / 2) * TILE - 32, (ly + 33) * TILE])); };
  const lawn = (x: number, y: number): RGBA => {
    if (x >= gx && x < gx + gw && y >= gy && y < gy + gh) return turf(x, y, GRASS);
    const d = gravel(x, y) + (n(x / 9, y / 9) - 0.5) * 7; if (d < 25) return d > 22.5 ? GRAVEL[0]! : tone(GRAVEL, 0.52 + (fine(x / 1.6, y / 1.6) - 0.5) * 0.9 + (d > 18 ? -0.14 : 0), x, y, 0.3);
    const strip = Math.floor((x + y * 0.5) / 48) % 2; return d < 30 ? LAWN[1]! : mix(turf(x, y, LAWN), strip ? LAWN[4]! : LAWN[1]!, 0.13);
  };
  const [hx, hy] = boxOf('horas') as [number, number], dx = (hx + 14) * TILE, dy = (hy + 8.5) * TILE, ice = (x: number, y: number): number => { const [a, b] = boxOf('calor') as [number, number]; const u = x / TILE - a, v = y / TILE - b; return u > 15 && v < 9 ? Math.min(1, (u - 15) / 3.4, (9 - v) / 3.2) * (0.55 + n(x / 22, y / 22) * 0.9) : 0; };
  const floor = (x: number, y: number): RGBA => {
    switch (zone(x, y)) {
      case 'cais': return y > (74 + 10.6) * TILE ? (Math.floor(y) % 6 === 0 ? PLANK[0]! : boards(x, y, PLANK, 18, 96)) : slabs(x, y, QUAY, 40, 20);
      case 'calor': { const k = ice(x, y) + (fine(x / 5, y / 5) - 0.5) * 0.3; return k > 0.62 ? tone(FROST, 0.4 + (n(x / 20, y / 14) - 0.5) * 0.7 + (Math.abs(n(x / 11 + 40, y / 11) - 0.5) < 0.02 ? 0.3 : 0), x, y, 0.4) : mix(plates(x, y, IRON), FROST[2]!, Math.max(0, k) * 0.5); }
      case 'lembrancas': return slabs(x, y, TILES, 32); case 'respostas': { const k = n(x / 40, y / 40) + (fine(x / 4, y / 4) - 0.5) * 0.3; return k > 0.58 ? tone(ASH, 0.44 + (fine(x / 2, y / 5) - 0.5) * 0.5 + (y % 7 < 1.4 ? -0.12 : 0), x, y, 0.4) : slabs(x, y, FLAG, 48, 24); }
      case 'horas': { const r = Math.hypot(x - dx, y - dy) / TILE, a = (Math.atan2(y - dy, x - dx) / TAU + 1) * 60; if (r < 7.2) { const mark = ((a + 0.2) % 1 + 1) % 1 < (Math.round(a) % 5 ? 0.12 : 0.34) && r > (Math.round(a) % 5 ? 6.4 : 5.7) && r < 6.8; return r > 7.06 || Math.abs(r - 6.95) < 0.05 || Math.abs(r - 1.3) < 0.06 || mark ? tone(BRASS, 0.5 + (fine(x / 3, y / 3) - 0.5) * 0.3, x, y, 0.3) : mix(boards(x, y, DIAL, 16, 90), PIT, 0.22); } return boards(x, y, DIAL, 16, 90); }
      case 'fogueira': return tone(EARTH, 0.46 + (n(x / 26, y / 26) - 0.5) * 0.5 + (fine(x / 3, y / 3) - 0.5) * 0.3, x, y, 0.45);
      case 'afetos': { const [a, b, w, h] = boxOf('afetos') as [number, number, number, number], u = Math.min(x - a * TILE, (a + w) * TILE - x), v = Math.min(y - b * TILE, (b + h) * TILE - y), e = Math.min(u, v), sx = ((x + y) % 64) - 32, sy = ((x - y + 6400) % 64) - 32, r = Math.hypot(sx, sy); if (e < 26) return boards(x, y, SEAL, 14, 90); if (e < 34) return tone(BRASS, e > 27 && e < 33 ? 0.3 : 0.62, x, y, 0.3); const v0 = 0.48 + (fine(x / 2, y / 2) - 0.5) * 0.3 + (n(x / 50, y / 50) - 0.5) * 0.24; return tone(CARPET, v0 + (Math.abs(sx) < 1.5 || Math.abs(sy) < 1.5 ? -0.16 : r < 8 && r > 4 ? 0.22 : 0), x, y, 0.35); }
      case 'galeria': { const mid = Math.abs(y / TILE - 62.5); return mid < 1.4 && mid > 1.28 ? BRASS[2]! : slabs(x, y, MARBLE, 32, 0, BLACK); }
      case 'ensaio': return boards(x, y, STAGE, 16, 128); case 'estufa': { const r = Math.floor(y / 9), o = (r % 2) * 9; return (x + o) % 18 < 1 || y % 9 < 1 ? BRICK[0]! : tone(BRICK, 0.48 + (n(Math.floor((x + o) / 18) * 3.1, r * 4.3) - 0.5) * 0.5 + (fine(x / 3, y / 3) - 0.5) * 0.16, x, y, 0.35); }
      case 'gramado': return lawn(x, y); default: return hall(x, y);
    }
  };
  const buried = (c: number, r: number): boolean => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((grid[r + j]?.[c + i] ?? '#') !== '#') return false; return true; };
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const ch = at(x, y); if (ch === '#') { if (!buried(x >> 5, y >> 5)) g.set(x, y, PIT); continue; }
    if ('=Iu'.includes(ch)) { // água à vista: só a borda de pedra é desenhada
      const wet = (c: string): boolean => '=Iu'.includes(c); if (!wet(at(x, y - 9))) g.set(x, y, tone(ch === 'u' ? TILES : QUAY, 0.24 - (fine(x / 6, y / 2) * 0.2) + (at(x, y - 1) === ch ? 0 : 0.7), x, y, 0.3)); else if (ch === 'u' && (!wet(at(x - 3, y)) || !wet(at(x + 3, y)) || !wet(at(x, y + 3)))) g.set(x, y, BRASS[2]!); continue; }
    if (ch === 'v') { let top = 0; while (top < 40 && at(x, y - top) === 'v') top++; const brick = y % 9 === 0 || (x + (Math.floor(y / 9) % 2) * 9) % 18 === 0 ? -0.3 : 0; g.set(x, y, top < 34 ? mix(tone(BRICK, 0.7 - top / 44 + brick, x, y, 0.4), PIT, Math.min(1, top / 34)) : PIT); continue; }
    g.set(x, y, floor(x, y));
  }
  const put = (x: number, y: number, c: RGBA, k: number): void => { const X = Math.round(x), Y = Math.round(y); if (!bare(X, Y)) g.set(X, Y, [c[0], c[1], c[2], Math.round(k * 255)]); };
  // Cada roda lisa e a sua boca: um cano embutido no piso, da roda até a parede, e o chão escaldado por onde o vapor corre.
  for (const room of ROOMS) for (const st of room.steam ?? []) {
    const [wx, wy] = [(st.wheel[0] + 0.5) * TILE, (st.wheel[1] + 0.5) * TILE], [jx, jy] = [(st.jet[0] + 0.5) * TILE, (st.jet[1] + 0.5) * TILE], out = room.id === 'gramado', pipe = (ax: number, ay: number, bx: number, by: number): void => { const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / (len || 1), uy = (by - ay) / (len || 1); for (let d = 0; d <= len; d++) for (let w = -5; w <= 5; w++) put(ax + ux * d - uy * w, ay + uy * d + ux * w, Math.abs(w) > 4 ? PIT : tone(BRASS, d % 32 < 5 ? 0.72 : 0.44 - w * 0.05, d, w, 0.2), out ? 0.9 : 0.85); };
    pipe(wx, wy, wx, jy); pipe(Math.min(wx, jx) - (wx < jx ? 0 : 0), jy, Math.max(wx, jx), jy);
    if (!room.hand && !out) for (let d = 20; d < 1100; d++) { const x = jx + Math.cos(st.face) * d; if (at(x, jy) === '#') break; for (let w = -40; w <= 40; w++) { const y = jy + w, e = 1 - Math.abs(w) / 40, k = e * 0.3 + (fine(x / 5, y / 3) - 0.5) * 0.3; if (k > 0.06) put(x, y, hex('#d8d4d0'), Math.min(0.2, k * 0.6)); } }
  }
  // As marcas de giz da sala de ensaio: o tamanho exato do gramado dos dois, e um X em cada canto onde se começava.
  { const [a, b, w, h] = boxOf('ensaio') as [number, number, number, number], x0 = (a + 2) * TILE, y0 = (b + 1.6) * TILE, W = (w - 4) * TILE, H = (h - 3) * TILE; for (let i = 0; i < W; i++) for (const y of [y0, y0 + H]) for (let j = 0; j < 3; j++) if (fine(i / 3, y + j) > 0.34) put(x0 + i, y + j, CHALK, 0.55); for (let i = 0; i < H; i++) for (const x of [x0, x0 + W]) for (let j = 0; j < 3; j++) if (fine(i / 3, x + j) > 0.34) put(x + j, y0 + i, CHALK, 0.55); for (const [cx, cy] of [[x0 + 64, y0 + 64], [x0 + W - 64, y0 + H - 64]] as const) for (let d = -14; d <= 14; d++) for (let j = 0; j < 4; j++) { put(cx + d + j, cy + d, CHALK, 0.7); put(cx + d + j, cy - d, CHALK, 0.7); } }
  // Os passos do manequim no piso das Lembranças: pares de pés em latão, e um número em cada.
  { const [a, b] = boxOf('lembrancas') as [number, number]; for (let i = 0; i < 9; i++) { const t = i * 0.7, x = (a + 9.5 + Math.cos(t) * 3.4) * TILE, y = (b + 9 + Math.sin(t) * 3.6) * TILE, q = t + 1.57; for (const s of [-1, 1]) for (let v = -9; v <= 9; v++) for (let u = -4; u <= 4; u++) if ((u / (v < 1 ? 4 : 3)) ** 2 + (v / 9) ** 2 < 1 && Math.abs(v - 2) > 1) put(x + Math.cos(q) * v - Math.sin(q) * (u + s * 7), y + (Math.sin(q) * v + Math.cos(q) * (u + s * 7)) * 0.8, BRASS[3]!, 0.5); } }
  // A passadeira da galeria e a fuligem em volta da caldeira.
  { const [a, b, w] = boxOf('galeria') as [number, number, number]; for (let y = (b + 6.2) * TILE; y < (b + 8.8) * TILE; y++) for (let x = a * TILE; x < (a + w) * TILE; x++) { const e = Math.abs(y / TILE - b - 7.5); put(x, y, e > 1.14 && e < 1.2 ? BRASS[3]! : tone(CARPET, 0.5 + (fine(x / 2, y / 2) - 0.5) * 0.3, x, y, 0.3), 1); } }
  { const [a, b] = boxOf('calor') as [number, number], cx = (a + 13) * TILE, cy = (b + 8) * TILE; for (let y = cy - 90; y < cy + 70; y++) for (let x = cx - 110; x < cx + 110; x++) { const d = Math.hypot((x - cx) / 110, (y - cy) / 76) + (n(x / 12, y / 12) - 0.5) * 0.5; if (d < 1) put(x, y, d < 0.55 ? hex('#a0481c') : PIT, (1 - d) * 0.5); } }
  // O canteiro da estufa, e a terra que cai das mesas.
  { const [a, b, w] = boxOf('estufa') as [number, number, number]; for (let x = (a + 1) * TILE; x < (a + w - 7) * TILE; x++) for (let y = b * TILE; y < (b + 1.3) * TILE; y++) put(x, y, y > (b + 1.2) * TILE ? BRICK[4]! : tone(SOIL, 0.5 + (fine(x / 3, y / 3) - 0.5) * 0.7, x, y, 0.4), 1); }
  for (let i = 0; i < 2600; i++) { const x = rnd() * map.w, y = rnd() * map.h, z = zone(x, y), c = z === 'gramado' ? null : z === 'estufa' ? SOIL[2]! : z === 'respostas' ? ASH[i % 2 ? 1 : 4]! : PIT; if (!c) continue; for (let j = 0; j < 3; j++) put(x + j, y + (j % 2), c, 0.45); }
  // Margaridas só do lado de fora; por dentro, a grama é só grama, como era.
  const blooms = [hex('#ffffff'), hex('#ffe08a')]; for (let i = 0; i < 420; i++) { const x = (lx + rnd() * lw) * TILE, y = (ly + rnd() * 32) * TILE; if (gravel(x, y) < 34 || (x > gx - 40 && x < gx + gw + 40 && y > gy - 40 && y < gy + gh + 30)) continue; for (const [u, v] of [[0, -2], [-2, 0], [2, 0], [0, 2]] as const) { put(x + u, y + v, blooms[0]!, 1); put(x + u + 1, y + v, blooms[0]!, 1); } put(x, y, blooms[1]!, 1); put(x + 1, y, blooms[1]!, 1); }
  // A sombra da sebe e a das paredes, do lado de onde o sol não vem.
  for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) { const ch = grid[r]![c]!; if (ch === '#' || ch === 'v') continue; if (grid[r - 1]?.[c] === '#') for (let y = 0; y < 12; y++) for (let x = 0; x < TILE; x++) put(c * TILE + x, r * TILE + y, PIT, 0.42 * (1 - y / 12)); if (grid[r]![c - 1] === '#') for (let y = 0; y < TILE; y++) for (let x = 0; x < 9; x++) put(c * TILE + x, r * TILE + y, PIT, 0.34 * (1 - x / 9)); }
  thrift(g); return g;
}
/** As sombras misturadas abrem milhares de tons quase iguais. Aqui ficam no máximo 255, e a folha cai para menos da metade. */
function thrift(g: Img): void {
  const { d } = g, px = new Uint32Array(d.buffer, d.byteOffset, d.length / 4), count = new Map<number, number>(); for (const c of px) if (c) count.set(c, (count.get(c) ?? 0) + 1);
  const far = (a: number, b: number): number => Math.max(Math.abs((a & 255) - (b & 255)), Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)), Math.abs(((a >> 16) & 255) - ((b >> 16) & 255))), list = [...count].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  let keep: number[] = []; for (let t = 4; t < 40; t++) { keep = []; for (const c of list) if (keep.length < 256 && !keep.some((k) => far(k, c) < t)) keep.push(c); if (keep.length < 256) break; }
  const to = new Map(list.map((c) => [c, keep.reduce((best, k) => (far(k, c) < far(best, c) ? k : best))])); for (let i = 0; i < px.length; i++) if (px[i]) px[i] = to.get(px[i]!)!;
}
