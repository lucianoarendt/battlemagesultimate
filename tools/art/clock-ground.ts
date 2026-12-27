import { MAPS, type MapId, TILE } from '@bm/sim';
import { Img, type RGBA, type Ramp, hex, mix, noise, ramp, seeded, tone } from './raster.ts';

/** O chão do Relógio Partido: a rua das mesas, a fábrica, a escada sobre a máquina e, no alto, o mostrador deitado. */
const TAU = Math.PI * 2;
const STONE = ramp('#2a1e28', '#443240', '#64495a', '#866674', '#ac8c90'), TILES = ramp('#241c26', '#3a303c', '#564a56', '#746672', '#988890'), WOOD = ramp('#22141a', '#3c2428', '#5c3a36', '#7e5646', '#a47a5c'), PLATE = ramp('#1c1820', '#302a34', '#48404a', '#645a62', '#8c8084');
const PLUM = ramp('#1e1024', '#341c3c', '#4e2c56', '#6c4272', '#906090'), BRASS = ramp('#3a2410', '#7a5420', '#b8883a', '#e8c070'), DIAL = ramp('#5a4638', '#8a7058', '#b89c78', '#d8c29a', '#efe0bc'), PIT = ramp('#0a0610', '#150d1c', '#24162a', '#382440'), CHALK = hex('#efe0d0');
type Box = readonly [c: number, r: number, w: number, h: number];
const inside = (c: number, r: number, [x, y, w, h]: Box): boolean => c >= x && c < x + w && r >= y && r < y + h;
const ROOMS: Record<string, Box> = { ponto: [4, 80, 20, 21], linha: [4, 62, 32, 18], dormitorio: [36, 66, 22, 14], pendulo: [60, 81, 26, 21], fogueira: [66, 71, 20, 10], escada: [62, 40, 22, 31], noite: [86, 40, 22, 42], engrenagens: [62, 26, 38, 14], escritorio: [48, 25, 14, 13], mostrador: [36, 2, 30, 23] };
const zone = (x: number, y: number): string => { for (const id in ROOMS) if (inside(x / TILE, y / TILE, ROOMS[id]!)) return id; return 'rua'; };

export function bakeClock(id: MapId): Img {
  const map = MAPS[id], { grid } = map, g = new Img(map.w, map.h), n = noise(67), fine = noise(23), rnd = seeded(610);
  const at = (x: number, y: number): string => grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#', solid = (x: number, y: number): boolean => '#:v'.includes(at(x, y));
  const boards = (x: number, y: number, r: Ramp, w: number, len: number): RGBA => { const row = Math.floor(y / w), sx = (x + row * 37) % len, sy = y % w; let v = 0.46 + (n(Math.floor((x + row * 37) / len) * 5.1, row * 3.3) - 0.5) * 0.5 + (fine(x / 14, y / 1.6) - 0.5) * 0.22; if (sy < 1 || sx < 1) v = 0.02; return tone(r, v, x, y, 0.4); };
  const slabs = (x: number, y: number, r: Ramp, s: number, k = 0.36): RGBA => { const off = (Math.floor(y / s) % 2) * (s / 2), sx = (x + off) % s, sy = y % s; let v = 0.46 + (n(Math.floor((x + off) / s) * 3.1, Math.floor(y / s) * 4.7) - 0.5) * k + (n(x / 60, y / 60) - 0.5) * 0.28 + (fine(x / 4, y / 4) - 0.5) * 0.14; if (sx < 1 || sy < 1) v = 0.03; else if (sx < 2.5 || sy < 2.5) v += 0.17; return tone(r, v, x, y, 0.4); };
  const cobble = (x: number, y: number): RGBA => { const row = Math.floor(y / 12), o = (row % 2) * 9 + Math.floor(n(row * 5.1, 2) * 9), sx = (x + o) % 18, sy = y % 12; return tone(STONE, sx < 1.5 || sy < 1.5 ? 0.08 : 0.46 + (n(Math.floor((x + o) / 18) * 3.1, row * 4.3) - 0.5) * 0.5 + (fine(x / 3, y / 3) - 0.5) * 0.16, x, y, 0.4); };
  const metal = (x: number, y: number): RGBA => { const sx = x % 64, sy = y % 64, k = n(Math.floor(x / 64) * 3.1, Math.floor(y / 64) * 4.7); if ((sx > 5 && sx < 9 && sy > 5 && sy < 9) || (sx > 55 && sx < 59 && sy > 55 && sy < 59)) return BRASS[1]!; let v = 0.43 + (k - 0.5) * 0.34 + (fine(x / 4, y / 4) - 0.5) * 0.14; if (sx < 2 || sy < 2) v = 0.03; else if (k > 0.52 && (sx + sy) % 10 < 2) v += 0.12; return tone(PLATE, v, x, y, 0.4); };
  const floor = (x: number, y: number): RGBA => {
    const z = zone(x, y);
    if (z === 'rua' || z === 'fogueira') return cobble(x, y);
    if (z === 'dormitorio') return boards(x, y, WOOD, 13, 96);
    if (z === 'ponto') return slabs(x, y, TILES, 32);
    if (z === 'escada') return boards(x, y, WOOD, 16, 128);
    if (z === 'pendulo') return slabs(x, y, PLUM, 48);
    if (z === 'escritorio') { const flip = (Math.floor(x / 28) + Math.floor(y / 28)) % 2, a = flip ? (x + y) % 14 : (x - y + 9996) % 14; return tone(WOOD, a < 1 ? 0.05 : 0.5 + (n(Math.floor((flip ? x + y : x - y + 9996) / 14) * 2.3, Math.floor(x / 28) * 1.7) - 0.5) * 0.4, x, y, 0.4); }
    if (z === 'mostrador') return slabs(x, y, TILES, 40);
    return metal(x, y);
  };
  const teeth = (x: number, y: number, cx: number, cy: number, r: number, k: number): number => { const d = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx); return d < r * 0.3 ? 0 : d < r + (Math.cos(a * k) > 0 ? r * 0.12 : 0) ? (d < r * 0.72 && Math.cos(a * 5) < 0.2 ? 0 : 1) : 0; };
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const ch = at(x, y); if (ch === '#') { g.set(x, y, PIT[0]!); continue; } if (ch !== ':' && ch !== 'v') { g.set(x, y, floor(x, y)); continue; }
    // A escada passa por cima da máquina: engrenagens enormes no escuro.
    const hole = (c: string): boolean => c === ':' || c === 'v'; let top = 0; while (top < 40 && hole(at(x, y - top))) top++;
    const u = ((x + 40) % 210) - 105, w = ((y + 60) % 190) - 95, wheel = teeth(u, w, 0, 0, 74, 18) || teeth(u, w, 92, -52, 34, 11), deep = wheel ? PIT[(u + w) % 7 < 1 ? 3 : 2]! : tone(PIT, n(x / 40, y / 40) * 0.5, x, y, 0.5);
    g.set(x, y, !hole(at(x - 3, y)) || !hole(at(x + 3, y)) || !hole(at(x, y + 3)) ? BRASS[1]! : top < 30 ? mix(tone(WOOD, 0.62 - top / 50 - (y % 9 === 0 ? 0.35 : 0), x, y, 0.4), deep, top / 30) : deep);
  }
  const put = (x: number, y: number, c: RGBA, k: number): void => { const X = Math.round(x), Y = Math.round(y); if (!solid(X, Y)) g.set(X, Y, mix(floor(X, Y), c, k)); };
  const stroke = (x0: number, y0: number, x1: number, y1: number, c: RGBA, w: number, k: number): void => { const L = Math.hypot(x1 - x0, y1 - y0) || 1; for (let i = 0; i <= L; i++) for (let j = 0; j < w; j++) put(x0 + ((x1 - x0) * i) / L - ((y1 - y0) / L) * (j - w / 2), y0 + ((y1 - y0) * i) / L + ((x1 - x0) / L) * (j - w / 2), c, k); };
  // A rua: uma amarelinha riscada a giz, que ninguém teve tempo de terminar.
  const hx = 38 * TILE, hy = 94 * TILE; for (let i = 0; i < 5; i++) { const x = hx + i * 30, two = i % 2 === 1; for (const s of two ? [-26, 0] : [-13]) { stroke(x, hy + s, x + 30, hy + s, CHALK, 2, 0.5); stroke(x, hy + s + 26, x + 30, hy + s + 26, CHALK, 2, 0.5); stroke(x, hy + s, x, hy + s + 26, CHALK, 2, 0.5); if (i < 4) stroke(x + 30, hy + s, x + 30, hy + s + 26, CHALK, 2, 0.5); } }
  // O ponto: faixas gastas pelo pé de quem espera a vez, e pegadas por cima.
  for (const r of [89, 95]) { stroke(6 * TILE, r * TILE, 22 * TILE, r * TILE, BRASS[3]!, 5, 0.42); for (let i = 0; i < 15; i++) { const x = (6.6 + i) * TILE; g.fill(x - 4, r * TILE + 22, x + 4, r * TILE + 38, (a, b) => (((a - x) / 4) ** 2 + ((b - r * TILE - 30) / 8) ** 2 < 1 ? mix(floor(Math.round(a), Math.round(b)), TILES[0]!, 0.34) : null)); } }
  // O escritório: o tapete, do tamanho exato da mesa.
  const [ox, oy] = [50 * TILE, 31 * TILE]; for (let y = 0; y < 5 * TILE; y++) for (let x = 0; x < 10 * TILE; x++) { const e = Math.min(x, y, 10 * TILE - 1 - x, 5 * TILE - 1 - y); g.set(ox + x, oy + y, e < 2 ? PLUM[0]! : e < 7 ? BRASS[2]! : e < 10 ? PLUM[0]! : tone(PLUM, 0.5 + (((x >> 4) + (y >> 4)) % 2 ? 0.1 : -0.1), x, y, 0.4)); }
  // A sala do pêndulo: o arco que a lente varre, gravado no chão.
  const round = (cx: number, cy: number, rx: number, ry: number, draw: (d: number, a: number, x: number, y: number) => RGBA | null): void => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / rx, v = (y - cy) / ry, d = Math.hypot(u, v); if (d <= 1 && !solid(x, y) && at(x, y) !== 'T') { const c = draw(d, (Math.atan2(v, u) + TAU * 1.25) % TAU, x, y); if (c) g.set(x, y, c); } } };
  round(73 * TILE, 94 * TILE, 300, 190, (d, a, x, y) => { const m = (a / TAU) * 60; if (d > 0.975 || (d > 0.84 && d < 0.855)) return BRASS[2]!; if (d > 0.855 && Math.abs(m - Math.round(m)) < (Math.round(m) % 5 ? 0.09 : 0.2)) return BRASS[Math.round(m) % 5 ? 1 : 3]!; return d < 0.12 ? (d > 0.1 ? BRASS[2]! : tone(PLUM, 0.75, x, y, 0.4)) : null; });
  // O mostrador, deitado: doze traços e nenhum número.
  const NOTCH = [0.72, 0.9] as const; round(51 * TILE, 13.5 * TILE, 330, 248, (d, a, x, y) => {
    const h = (a / TAU) * 12, off = Math.abs(h - Math.round(h)), m = (a / TAU) * 60, worn = (n(x / 34, y / 34) - 0.5) * 0.3 + (fine(x / 5, y / 5) - 0.5) * 0.1;
    if (d > 0.965) return tone(BRASS, 0.55 + Math.sin(a * 30) * 0.12, x, y, 0.4); if (d > 0.952) return DIAL[0]!; if (d > NOTCH[0] && d < NOTCH[1] && off < 0.05 / d) return Math.round(h) % 3 ? DIAL[0]! : BRASS[0]!; if (d > 0.915 && Math.abs(m - Math.round(m)) < 0.1) return DIAL[0]!;
    if (Math.abs(d - 0.34) < 0.006 || Math.abs(d - 0.68) < 0.005) return DIAL[1]!; if (d < 0.1) return d > 0.084 ? BRASS[1]! : BRASS[2]!; const crack = Math.abs(n(x / 46 + 9, y / 46) - 0.5); return crack < 0.006 ? DIAL[1]! : tone(DIAL, 0.52 + worn - (d > 0.68 ? 0 : 0.08), x, y, 0.4); });
  // Óleo, limalha e fuligem, conforme o lugar.
  for (let i = 0; i < 2600; i++) { const x = Math.round(rnd() * (map.w - 1)), y = Math.round(rnd() * (map.h - 1)); if (at(x, y) !== '.') continue; const z = zone(x, y); if (z === 'mostrador' || z === 'escritorio') continue; if ((z === 'linha' || z === 'engrenagens' || z === 'noite') && i % 6 === 0) { const r = 4 + rnd() * 9; g.fill(x - r, y - r, x + r, y + r, (a, b) => (((a - x) / r) ** 2 + ((b - y) / (r * 0.6)) ** 2 < 1 && !solid(a, b) ? mix(floor(Math.round(a), Math.round(b)), PIT[0]!, 0.42) : null)); } else if (i % 4 === 0) { g.set(x, y, BRASS[2]!); g.set(x + 1, y, BRASS[0]!); } else if (i % 5 === 0) g.disc(x, y, 1 + rnd(), STONE[0]!); }
  return g;
}
