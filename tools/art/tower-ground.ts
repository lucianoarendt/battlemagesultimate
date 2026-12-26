import { MAPS, type MapId, TILE } from '@bm/sim';
import { Img, type RGBA, hex, mix, noise, ramp, seeded, tone } from './raster.ts';

/** O chão da Torre dos Raios: a praça embaixo, a escola, a cisterna, o arquivo, as passarelas sobre a tempestade e o topo com o trilho redondo. */
type Zone = 'praca' | 'tabuas' | 'cisterna' | 'arquivo' | 'laje' | 'grade' | 'chapa';
const zone = (x: number, y: number): Zone => { const c = x / TILE, r = y / TILE; return r >= 82 ? (c < 26 ? 'praca' : c < 52 ? 'tabuas' : 'cisterna') : r >= 62 && c >= 52 ? 'arquivo' : r >= 43 && r < 73 && c < 21 ? 'grade' : r >= 28 && r < 64 ? 'chapa' : 'laje'; };
const COBBLE = ramp('#1c1a30', '#2e2c4a', '#444268', '#5e5c86', '#8482a8'), WOOD = ramp('#241820', '#3a2830', '#54403e', '#6e5850', '#8e7868'), BRICK = ramp('#142030', '#20344a', '#305066', '#4a7084', '#7098a4'), PARQUET = ramp('#1e1424', '#30223a', '#463452', '#5e4a6c', '#7c6890'), SLAB = ramp('#1a1834', '#2c2a50', '#424070', '#5a5890', '#807eb4'), PLATE = ramp('#14161f', '#242836', '#383e50', '#50586e', '#747e96');
const COPPER = ramp('#33150e', '#6b2e1a', '#a8522a', '#d98548', '#ffc488'), BRASS = ramp('#3a2a10', '#8c6a30', '#d8b058'), WET = ramp('#0e1c38', '#1a3458', '#2c5480', '#5088b0', '#a0d0e8'), SKY = ramp('#07060f', '#0f0d20', '#1a1734', '#29244c', '#3c3668'), ICE = ramp('#5a9fcb', '#7cbbdc', '#9cd2ea', '#c8ecf8', '#ffffff');
/** Dois metais: o trilho e a sombra dele, a `d` do eixo. */
const rail = (d: number): RGBA | null => { const k = Math.abs(d); return k < 1.6 ? COPPER[d < -0.5 ? 4 : 3]! : k < 3.2 ? COPPER[2]! : k < 4.4 ? COPPER[0]! : null; };

export function bakeTower(id: MapId): { ground: Img; ice: Img } {
  const map = MAPS[id], { grid } = map, g = new Img(map.w, map.h), ice = new Img(map.w, map.h), n = noise(91), fine = noise(14), rnd = seeded(505);
  const at = (x: number, y: number): string => grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#', cell = (c: number, r: number): string => grid[r]?.[c] ?? '#';
  const boards = (x: number, y: number, r: typeof WOOD, w: number, len: number): RGBA => { const row = Math.floor(y / w), sx = (x + row * 37) % len, sy = y % w; let v = 0.46 + (n(Math.floor((x + row * 37) / len) * 5.1, row * 3.3) - 0.5) * 0.55 + (fine(x / 14, y / 1.6) - 0.5) * 0.24; if (sy < 1 || sx < 1) v = 0.02; if ((sx === 4 || sx === len - 5) && (sy === 3 || sy === w - 4)) v = 0; return tone(r, v, x, y, 0.4); };
  const slabs = (x: number, y: number, r: typeof WOOD, s: number, k = 0.4): RGBA => { const off = (Math.floor(y / s) % 2) * (s / 2), sx = (x + off) % s, sy = y % s, slab = n(Math.floor((x + off) / s) * 3.1, Math.floor(y / s) * 4.7); let v = 0.46 + (slab - 0.5) * k + (n(x / 60, y / 60) - 0.5) * 0.3 + (fine(x / 4, y / 4) - 0.5) * 0.16; if (sx < 1 || sy < 1) v = 0.02; else if (sx < 2.5 || sy < 2.5) v += 0.2; return tone(r, v, x, y, 0.4); };
  const floor = (x: number, y: number): RGBA => {
    const z = zone(x, y);
    if (z === 'praca') { const row = Math.floor(y / 12), sx = (x + (row % 2) * 9 + Math.floor(n(row * 5.1, 2) * 9)) % 18, sy = y % 12, slab = n(Math.floor((x + (row % 2) * 9) / 18) * 3.1, row * 4.3); let v = 0.44 + (slab - 0.5) * 0.55 + (fine(x / 3, y / 3) - 0.5) * 0.18; if (sx < 1.5 || sy < 1.5) v = 0.06; const pool = n(x / 26 + 30, y / 18); if (pool > 0.72) return mix(tone(COBBLE, v, x, y, 0.4), WET[3]!, 0.13); return tone(COBBLE, v, x, y, 0.4); }
    if (z === 'tabuas') return boards(x, y, WOOD, 13, 96);
    if (z === 'arquivo') { const u = Math.floor((x + y) / 14), w = Math.floor((x - y + 9999) / 14), flip = (Math.floor(x / 28) + Math.floor(y / 28)) % 2, a = flip ? (x + y) % 14 : (x - y + 9996) % 14; return tone(PARQUET, a < 1 ? 0.05 : 0.45 + (n((flip ? u : w) * 2.3, Math.floor(x / 28) * 1.7 + Math.floor(y / 28) * 3.1) - 0.5) * 0.5, x, y, 0.4); }
    if (z === 'cisterna') return slabs(x, y, BRICK, 24, 0.5);
    if (z === 'grade') { const sx = x % 32, sy = y % 32; if (sx < 2 || sy < 2) return PLATE[sx === 0 || sy === 0 ? 0 : 3]!; return x % 8 < 2 ? PLATE[2]! : y % 8 < 2 ? PLATE[1]! : mix(SKY[1]!, PLATE[0]!, 0.6); }
    if (z === 'chapa') { const sx = x % 64, sy = y % 64, slab = n(Math.floor(x / 64) * 3.1, Math.floor(y / 64) * 4.7); if ((sx < 9 && sx > 5 && sy > 5 && sy < 9) || (sx > 55 && sx < 59 && sy > 55 && sy < 59)) return BRASS[1]!; let v = 0.42 + (slab - 0.5) * 0.36 + (fine(x / 4, y / 4) - 0.5) * 0.14; if (sx < 2 || sy < 2) v = 0.02; else if (sx === 2 || sy === 2) v += 0.24; else if (slab > 0.52 && (sx + sy) % 10 < 2) v += 0.13; return tone(PLATE, v, x, y, 0.4); }
    return slabs(x, y, SLAB, 48);
  };
  /** Lá embaixo: nuvens e, entre elas, as janelas da cidade. */
  const storm = (x: number, y: number): RGBA => { const v = n(x / 70 + 3, y / 34) * 0.7 + fine(x / 20, y / 11) * 0.3; if (v < 0.4 && (Math.floor(x / 5) * 31 + Math.floor(y / 6) * 17) % 13 === 0 && x % 5 < 2 && y % 6 < 2) return hex('#d8a020'); return tone(SKY, v * 1.15 - 0.12, x, y, 0.5); };
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const ch = at(x, y);
    if (ch === '#') { g.set(x, y, SKY[0]!); continue; }
    if (ch === ':' || ch === 'v') {
      const hole = (c: string): boolean => c === ':' || c === 'v'; let top = 0; while (top < 40 && hole(at(x, y - top))) top++;
      const edge = !hole(at(x - 3, y)) || !hole(at(x + 3, y)) || !hole(at(x, y + 3)), out = zone(x, y) === 'grade', deep = out ? storm(x, y) : mix(SKY[1]!, SKY[0]!, 0.5);
      let c = edge ? COPPER[1]! : top < 30 ? mix(tone(PLATE, 0.8 - top / 38 + (y % 9 === 0 ? -0.4 : 0), x, y, 0.4), deep, Math.min(1, top / 30)) : deep; if (ch === 'v' && x % 32 > 13 && x % 32 < 17 && !edge) c = mix(c, BRASS[1]!, 0.5); g.set(x, y, c); continue; // os cabos do elevador
    }
    if (ch === 'u') { // a água da cisterna aparece por baixo, e o gelo da Nívea por cima
      const d = [3, 7].find((k) => at(x - k, y) !== 'u' || at(x + k, y) !== 'u' || at(x, y - k) !== 'u' || at(x, y + k) !== 'u'); g.set(x, y, d === 3 ? BRICK[4]! : d === 7 ? hex('#12304c') : hex('#0a1c34', 120));
      const crack = Math.abs(n(x / 24 + 60, y / 24) - 0.5); ice.set(x, y, mix(tone(ICE, 0.5 + (n(x / 30, y / 30) - 0.5) * 1.1, x, y, 0.5), hex('#ffffff'), crack < 0.008 ? 0.6 : 0.26)); continue;
    }
    g.set(x, y, floor(x, y));
  }
  // Poças: as bordas escorrem para fora da célula.
  const wet = (x: number, y: number): boolean => at(x, y) === 'e', puddles: [number, number][] = []; grid.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'e') puddles.push([c, r]); }));
  for (const [c, r] of puddles) for (let y = r * TILE - 8; y < (r + 1) * TILE + 8; y++) for (let x = c * TILE - 8; x < (c + 1) * TILE + 8; x++) {
    if ('#:v'.includes(at(x, y))) continue; const k = 9, wob = (fine(x / 7, y / 7) - 0.5) * 9; let near = 0; for (const [dx, dy] of [[0, 0], [k, 0], [-k, 0], [0, k], [0, -k]] as const) if (wet(x + dx + wob, y + dy + wob)) near++;
    if (near < 3) { if (near === 2) g.set(x, y, mix(floor(x, y), WET[0]!, 0.5)); continue; } const v = n(x / 30, y / 8); g.set(x, y, near === 3 ? WET[3]! : v > 0.8 ? WET[4]! : tone(WET, 0.24 + v * 0.5, x, y, 0.4));
  }
  // Trilhos de cobre, de centro a centro, mergulhando um pouco nas poças.
  const top = { x: 35 * TILE, y: 14 * TILE, r: 8 * TILE, flat: 0.62 }, links = 'weG';
  for (const [i, o] of map.objects.entries()) {
    if (o.k !== 'wire' || Math.hypot(o.x - top.x, o.y - top.y) < top.r + 40) continue; void i; const c = Math.floor(o.x / TILE), r = Math.floor(o.y / TILE), end = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => links.includes(cell(c + a!, r + b!)));
    for (const [a, b] of end) for (let d = 0; d <= 26; d++) { if (d > 16 && cell(c + a!, r + b!) !== 'e') break; for (let w = -4; w <= 4; w++) { const col = rail(w); if (col && (d > 3 || Math.abs(w) < 4)) g.set(o.x + a! * d + (b ? w : 0), o.y + b! * d + (a ? w : 0), col); } } g.disc(o.x, o.y, 4, COPPER[2]!); g.disc(o.x, o.y, 2, COPPER[4]!);
  }
  // O topo: o trilho onde o Dínamo corre e, por dentro, a rosa dos ventos da Companhia.
  for (let y = top.y - top.r - 20; y <= top.y + top.r + 20; y++) for (let x = top.x - top.r - 20; x <= top.x + top.r + 20; x++) {
    const px = x - top.x, py = (y - top.y) / top.flat, d = Math.hypot(px, py) || 1, a = Math.atan2(py, px), k = (d - top.r) * d / Math.hypot(px, py / top.flat); if (at(x, y) === '#' || at(x, y) === 'T') continue;
    const tie = Math.abs(((a / (Math.PI * 2)) * 72 + 720) % 1 - 0.5) < 0.16; if (Math.abs(k) < 15 && tie) g.set(x, y, tone(WOOD, 0.4, x, y, 0.4));
    for (const s of [-8, 0, 8]) { const c = rail(k - s); if (c) g.set(x, y, c); }
    if (Math.abs(d - 150) < 1.6 || Math.abs(d - 60) < 1.6) g.set(x, y, BRASS[1]!); const star = Math.abs(Math.cos(a * 4)) ** 14; if (d > 62 && d < 62 + star * 84) g.set(x, y, mix(floor(x, y), BRASS[(a * 8 + 99) % 1 > 0.5 ? 2 : 1]!, 0.55)); if (d < 56 && d > 52) g.set(x, y, BRASS[2]!);
  }
  // Fuligem de raio, papéis no chão da escola, vidro no arquivo.
  for (const o of map.objects) if (o.k === 'source' || o.k === 'relay') for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, d = rnd() ** 1.6 * 34; if (!'#:v'.includes(at(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d))) g.set(Math.round(o.x + Math.cos(a) * d), Math.round(o.y + Math.sin(a) * d * 0.8), SKY[1]!); }
  for (let i = 0; i < 2600; i++) { const x = Math.round(rnd() * (map.w - 1)), y = Math.round(rnd() * (map.h - 1)); if (at(x, y) !== '.') continue; const z = zone(x, y);
    if (z === 'tabuas' && i % 9 === 0) { const a = rnd() * 3; g.poly([[x, y], [x + Math.cos(a) * 9, y + Math.sin(a) * 9], [x + Math.cos(a + 0.9) * 12, y + Math.sin(a + 0.9) * 12], [x + Math.cos(a + 1.6) * 7, y + Math.sin(a + 1.6) * 7]], hex('#b8b09c')); } else if (z === 'arquivo' && i % 4 === 0) { g.set(x, y, hex('#ffe95e')); g.set(x + 1, y, hex('#8c6a30')); } else if (i % 5 === 0) g.disc(x, y, 1 + rnd(), SKY[2]!); }
  return { ground: g, ice };
}
