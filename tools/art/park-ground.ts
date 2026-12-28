import { MAPS, type MapId, TILE } from '@bm/sim';
import { Img, type RGBA, type Ramp, hex, mix, noise, ramp, seeded, tone } from './raster.ts';

/** O chão do Parque: a calçada de bala, o depósito, o carrossel, os túneis, a cozinha das cartas e, no meio, a colcha do Ursão. */
const TAU = Math.PI * 2;
/** Pedra lilás, sem cor forte: quem luta em cima dela usa cor-de-rosa. */
const STONE = ramp('#362c42', '#54465e', '#75627c', '#968299', '#bcaabc'), PALE = ramp('#5a4c5c', '#7c6a78', '#a08c94', '#c4aeb0', '#e4d2cc');
const ROSE = ramp('#5c2a48', '#8c4a68', '#b87490', '#dca0b0', '#f4ccd0'), CREAM = ramp('#7a5460', '#a88084', '#d0aca4', '#ecd4c4', '#fff0e0'), WOOD = ramp('#30161e', '#54302e', '#7c5040', '#a07458', '#c49a78'), LAWN = ramp('#2c4644', '#44685a', '#64906c', '#8cb484', '#b8d4a0');
const NIGHT = ramp('#1a1030', '#2c1c48', '#442e64', '#604684', '#8466a4'), TILES = ramp('#5a4458', '#80667a', '#a88c9c', '#ccb4bc', '#ecdcdc'), SYRUP = ramp('#3c0c34', '#701c54', '#a83c78', '#e070a0', '#ffb8d0'), GOLD = ramp('#5a3a10', '#a8741c', '#e8b84a', '#fff0a8'), PIT = hex('#1c0a1a'), CHALK = hex('#fff4ec');
const PATCH: readonly Ramp[] = [ROSE, ramp('#2c3a60', '#44588a', '#6480ac', '#90aacc', '#c0d4e8'), CREAM, ramp('#40284c', '#604070', '#845e94', '#a888b4', '#d0b8d8'), LAWN, ramp('#602830', '#904044', '#bc6860', '#d89888', '#f0c8b4')];
type Box = readonly [c: number, r: number, w: number, h: number];
const ROOMS: Record<string, Box> = { portao: [40, 94, 22, 12], avenida: [10, 84, 26, 15], deposito: [4, 60, 22, 17], carrossel: [10, 28, 28, 24], fogueira: [42, 34, 14, 10], tunel: [62, 41, 24, 15], feira: [62, 20, 24, 17], cartas: [78, 64, 28, 22], lojinha: [78, 92, 16, 8], ursao: [42, 60, 30, 28] };
const zone = (x: number, y: number): string => { for (const id in ROOMS) { const [a, b, w, h] = ROOMS[id]!, c = x / TILE, r = y / TILE; if (c >= a && c < a + w && r >= b && r < b + h) return id; } return 'rua'; };
const heartIn = (x: number, y: number, r: number): boolean => { const u = Math.abs(x) / r, v = -y / r + 0.1; return u * u + (v - Math.sqrt(u) * 0.72) ** 2 < 0.86; };
/** Os dois trilhos de cavalinho, nas mesmas medidas da simulação. */
const RINGS = [{ x: 24.5, y: 39.5, r: 8.6, flat: 0.86 }, { x: 74.5, y: 28.5, r: 6.4, flat: 0.8 }];

export function bakePark(id: MapId): Img {
  const map = MAPS[id], { grid } = map, g = new Img(map.w, map.h), n = noise(71), fine = noise(29), rnd = seeded(714);
  const at = (x: number, y: number): string => grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#', solid = (x: number, y: number): boolean => '#:v'.includes(at(x, y));
  const checks = (x: number, y: number, a: Ramp, b: Ramp, s: number): RGBA => { const i = Math.floor(x / s), j = Math.floor(y / s), sx = x % s, sy = y % s; let v = 0.5 + (n(i * 3.1, j * 4.7) - 0.5) * 0.3 + (fine(x / 4, y / 4) - 0.5) * 0.12; if (sx < 1 || sy < 1) v = 0.08; else if (sx < 2.5 || sy < 2.5) v += 0.14; return tone((i + j) % 2 ? a : b, v, x, y, 0.35); };
  const boards = (x: number, y: number, r: Ramp, w: number, len: number): RGBA => { const row = Math.floor(y / w), sx = (x + row * 41) % len, sy = y % w; let v = 0.46 + (n(Math.floor((x + row * 41) / len) * 5.1, row * 3.3) - 0.5) * 0.46 + (fine(x / 14, y / 1.6) - 0.5) * 0.2; if (sy < 1 || sx < 1) v = 0.03; return tone(r, v, x, y, 0.4); };
  const cobble = (x: number, y: number): RGBA => { const row = Math.floor(y / 13), o = (row % 2) * 10 + Math.floor(n(row * 5.1, 2) * 9), sx = (x + o) % 20, sy = y % 13, k = n(Math.floor((x + o) / 20) * 3.1, row * 4.3); return tone(k > 0.86 ? ROSE : k > 0.76 ? PALE : STONE, sx < 1.5 || sy < 1.5 ? 0.06 : 0.42 + (k - 0.5) * 0.26 + (fine(x / 3, y / 3) - 0.5) * 0.14, x, y, 0.35); };
  const grass = (x: number, y: number): RGBA => tone(LAWN, 0.42 + (n(x / 40, y / 40) - 0.5) * 0.4 + (fine(x / 3, y / 5) - 0.5) * 0.34, x, y, 0.5);
  /** A colcha: retalhos tortos com pesponto claro. */
  const quilt = (x: number, y: number): RGBA => { const s = 96, wx = x + Math.sin(y / 47) * 7, wy = y + Math.sin(x / 53) * 7, i = Math.floor(wx / s), j = Math.floor(wy / s), sx = ((wx % s) + s) % s, sy = ((wy % s) + s) % s, e = Math.min(sx, sy, s - sx, s - sy), k = Math.floor(n(i * 7.3, j * 5.9) * 5.99), r = PATCH[k]!; if (e < 1.5) return r[0]!; if (e > 6 && e < 8 && (sx + sy) % 11 < 6) return CREAM[4]!; let v = 0.42 + (n(x / 30, y / 30) - 0.5) * 0.24 + ((Math.floor(x) + Math.floor(y)) % 3 === 0 ? 0.05 : 0); if (k === 0 && Math.hypot((sx % 24) - 12, (sy % 24) - 12) < 4) v += 0.24; if (k === 1 && sx % 16 < 5) v += 0.16; if (k === 3 && (sx + sy) % 20 < 6) v += 0.14; if (e < 5) v -= 0.1; return mix(tone(r, v, x, y, 0.35), PIT, 0.24); };
  const floor = (x: number, y: number): RGBA => {
    switch (zone(x, y)) {
      case 'portao': return checks(x, y, STONE, PALE, 48); case 'avenida': return cobble(x, y); case 'deposito': return boards(x, y, WOOD, 15, 112); case 'carrossel': return grass(x, y); case 'fogueira': return grass(x, y);
      case 'tunel': return checks(x, y, NIGHT, NIGHT, 40); case 'feira': return checks(x, y, PALE, STONE, 32); case 'cartas': return checks(x, y, TILES, CREAM, 32); case 'lojinha': return boards(x, y, WOOD, 13, 80); case 'ursao': return quilt(x, y); default: return cobble(x, y);
    }
  };
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const ch = at(x, y); if (ch === '#') { g.set(x, y, PIT); continue; } if (ch !== ':' && ch !== 'v') { g.set(x, y, floor(x, y)); continue; }
    // O fosso da cozinha: perfume grosso, ainda quente.
    const hole = (c: string): boolean => c === ':' || c === 'v'; let top = 0; while (top < 26 && hole(at(x, y - top))) top++;
    const v = 0.34 + (n(x / 26, y / 18) - 0.5) * 0.7 + Math.sin(x / 19 + n(x / 60, y / 60) * 9) * 0.1; g.set(x, y, !hole(at(x - 3, y)) || !hole(at(x + 3, y)) || !hole(at(x, y + 3)) ? GOLD[1]! : top < 20 ? tone(TILES, 0.34 - top / 60, x, y, 0.4) : tone(SYRUP, v, x, y, 0.5));
  }
  const put = (x: number, y: number, c: RGBA, k: number): void => { const X = Math.round(x), Y = Math.round(y); if (!solid(X, Y)) g.set(X, Y, [c[0], c[1], c[2], Math.round(k * 255)]); };
  // Os trilhos: dois ferros dourados e um dormente claro a cada passo; dentro do primeiro, o estrado de raios.
  for (const [i, q] of RINGS.entries()) { const cx = q.x * TILE, cy = q.y * TILE, r = q.r * TILE; for (let y = Math.floor(cy - r * q.flat - 30); y < cy + r * q.flat + 30; y++) for (let x = Math.floor(cx - r - 30); x < cx + r + 30; x++) { if (solid(x, y)) continue; const u = x - cx, v = (y - cy) / q.flat, d = Math.hypot(u, v), a = Math.atan2(v, u), off = d - r;
    if (Math.abs(Math.abs(off) - 9) < 1.8) g.set(x, y, tone(GOLD, 0.6 + Math.sin(a * 3) * 0.2, x, y, 0.3)); else if (Math.abs(off) < 15 && (((a / TAU) * (i ? 44 : 60)) % 1 + 1) % 1 < 0.42) g.set(x, y, tone(WOOD, 0.52 + (fine(x / 3, y / 3) - 0.5) * 0.2, x, y, 0.4));
    else if (!i && off < -15) { const k = Math.floor((a / TAU) * 16 + 16) % 2, e = r - 15 - d; g.set(x, y, e < 5 ? GOLD[1]! : tone(k ? ROSE : CREAM, 0.42 + (fine(x / 5, y / 5) - 0.5) * 0.14 + (d % 26 < 1.4 ? -0.3 : 0), x, y, 0.35)); } } }
  // O túnel: o canal por onde os cisnes passavam, já seco, com corações pintados no fundo.
  for (let x = 62 * TILE; x < 86 * TILE; x++) for (const row of [45.2, 51.8]) { const y0 = Math.round(row * TILE + Math.sin(x / 70) * 10); for (let y = 0; y < 34; y++) { if (solid(x, y0 + y)) continue; g.set(x, y0 + y, y < 3 || y > 30 ? GOLD[1]! : tone(NIGHT, 0.16 + (n(x / 20, y / 6) - 0.5) * 0.2, x, y0 + y, 0.4)); if (y > 3 && y < 31 && heartIn((x % 80) - 40, y - 17, 9)) g.set(x, y0 + y, mix(NIGHT[1]!, SYRUP[3]!, 0.55)); } }
  // Corações riscados no chão, e os confetes que ninguém varreu.
  for (const [c, r, s] of [[51, 98.4, 76], [22.5, 91, 60], [49.2, 39.6, 74], [86, 96, 44]] as const) for (let y = -s * 1.3; y < s * 1.3; y++) for (let x = -s * 1.3; x < s * 1.3; x++) if (heartIn(x, y, s) && !heartIn(x, y + 1, s - 6)) put(c * TILE + x, r * TILE + y, CHALK, 0.5);
  const BITS = [hex('#ffe08a'), hex('#ff7aa8'), hex('#94c0e4'), hex('#fff4ec'), hex('#90c89a')];
  for (let i = 0; i < 5200; i++) { const x = rnd() * map.w, y = rnd() * map.h, z = zone(x, y), c = BITS[i % 5]!; if (z === 'ursao' || z === 'cartas' || (z === 'tunel' && i % 3)) continue; put(x, y, c, 0.8); put(x + 1, y, c, 0.8); if (i % 2) { put(x, y + 1, c, 0.6); put(x + 1, y + 1, c, 0.6); } }
  // Cartas que voaram do caldeirão.
  for (let i = 0; i < 40; i++) { const x = (79 + rnd() * 18) * TILE, y = (65 + rnd() * 19) * TILE, t = rnd() * 3; for (let v = -4; v <= 4; v++) for (let u = -6; u <= 6; u++) put(x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t), Math.abs(v) < 1 && Math.abs(u) < 4 ? ROSE[1]! : CHALK, 0.9); }
  return g;
}
