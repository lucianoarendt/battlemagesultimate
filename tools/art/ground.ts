import { type ArenaId, MAPS, TILE } from '@bm/sim';
import { decor } from './props.ts';
import { Img, type Ramp, hex, noise, ramp, seeded, tone } from './raster.ts';

const FLOOR: Record<ArenaId, Ramp> = {
  floresta: ramp('#2f7529', '#38822f', '#3f8a33', '#48963a', '#55a342'), // #3f8a33 é o verde de fundo.png
  cripta: ramp('#1d1a30', '#2b2743', '#37324f', '#433d60', '#514a70'),
  vulcao: ramp('#2a1c1e', '#372527', '#453032', '#543b3c', '#664948'),
  gramado: ramp('#24561f', '#327026', '#3f8630', '#52993a', '#74b44c'),
  gelo: ramp('#9fbfd6', '#b7d2e4', '#cde2ee', '#dfeef6', '#f2fafd'),
};
const BANK: Record<string, [string, string]> = { water: ['#8a6b3c', '#5d4526'], lava: ['#6b2a18', '#1a0e10'], tide: ['#43302f', '#251718'], ice: ['#ffffff', '#8fb4cf'] };
const CHAR = { water: '~', lava: 'L', tide: '-', ice: 'i' } as const;

/** Quanto (x,y) está dentro do terreno `ch`: >0.5 é dentro. Suaviza a grade para as margens ficarem orgânicas. */
function field(grid: string[], ch: string, extra = ''): (x: number, y: number) => number {
  const at = (c: number, r: number): number => { const g = grid[r]?.[c] ?? '#'; return g === ch || extra.includes(g) ? 1 : 0; };
  return (x, y) => {
    const gx = x / TILE - 0.5, gy = y / TILE - 0.5, c = Math.floor(gx), r = Math.floor(gy), u = gx - c, v = gy - r;
    return at(c, r) * (1 - u) * (1 - v) + at(c + 1, r) * u * (1 - v) + at(c, r + 1) * (1 - u) * v + at(c + 1, r + 1) * u * v;
  };
}

/** Chão assado: líquidos ficam transparentes para o cliente animar por baixo. A crosta da maré sai numa camada própria. */
export function bakeGround(id: ArenaId): { ground: Img; tide: Img | null } {
  const map = MAPS[id], g = new Img(map.w, map.h), n = noise(77), fine = noise(5), rnd = seeded(id.length * 991 + 7), r = FLOOR[id];
  const joined = map.grid.join('');
  const has = (c: string): boolean => joined.includes(c);
  // Objetos em cima de gelo não abrem buracos na placa.
  const f = { water: field(map.grid, '~'), lava: field(map.grid, 'L'), tide: field(map.grid, '-', 'L'), ice: field(map.grid, 'i', 'BCX') };
  const tide = has('-') ? new Img(map.w, map.h) : null;
  const iceR = ramp('#4f97c4', '#6db3d8', '#8ccbe6', '#aadff2', '#d8f5fd');
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const wob = (n(x / 11, y / 11) - 0.5) * 0.34;
    let v = 0.5 + (n(x / 60, y / 60) - 0.5) * 0.7 + (fine(x / 5, y / 5) - 0.5) * 0.35;
    if ((id === 'floresta' || id === 'gramado') && x % 8 === ((y >> 3) % 2) * 4 && y % 8 === 3) v -= 0.4; // o pontilhado do gramado original
    if (id === 'cripta') { const sx = (x + ((y >> 5) % 2) * 16) % 32, sy = y % 32; v = 0.42 + (n(Math.floor((x + ((y >> 5) % 2) * 16) / 32) * 3.7, (y >> 5) * 5.3) - 0.5) * 0.6 + (fine(x / 4, y / 4) - 0.5) * 0.2; if (sx === 0 || sy === 0) v = 0; else if (sx === 1 || sy === 1) v += 0.2; }
    if (id === 'vulcao' && Math.abs(n(x / 26 + 40, y / 26) - 0.5) < 0.018) v = 0;
    let px = tone(r, v, x, y, 0.55);
    if (has('i')) {
      const k = f.ice(x, y) + wob;
      if (k > 0.5) {
        const crack = Math.abs(n(x / 34 + 9, y / 34 + 3) - 0.5) < 0.005 && n(x / 70 + 5, y / 70) > 0.5;
        const streak = (x + y * 0.6 + n(x / 50, y / 50) * 40) % 118 < 5 && n(x / 40 + 60, y / 40) > 0.42 ? 0.25 : 0;
        px = crack ? iceR[4]! : tone(iceR, 0.32 + (n(x / 45, y / 45) - 0.5) * 0.8 + streak, x, y, 0.5);
        if (k < 0.56) px = hex(BANK['ice']![0]);
      } else if (k > 0.44) px = hex(BANK['ice']![1]);
    }
    for (const kind of ['water', 'lava'] as const) {
      if (!has(CHAR[kind])) continue;
      const k = f[kind](x, y) + wob, below = f[kind](x, y - 5) + wob;
      if (k > 0.5) px = below > 0.5 ? hex('#000000', 0) : hex(BANK[kind]![1]); // barranco sombreado ao norte
      else if (k > 0.42) px = hex(BANK[kind]![0]);
    }
    if (tide && has('-')) {
      const inLava = f.lava(x, y) + wob > 0.42, k = f.tide(x, y) + wob;
      if (!inLava && k > 0.5) {
        const crack = Math.abs(n(x / 13 + 20, y / 13 + 8) - 0.5) < 0.045;
        tide.set(x, y, crack ? hex(n(x / 9, y / 9 + 30) > 0.5 ? '#c8451f' : '#7a2416') : tone(ramp('#231618', '#332123', '#452d2d'), 0.5 + (fine(x / 4, y / 4) - 0.5), x, y));
        px = hex('#000000', 0);
      } else if (!inLava && k > 0.44) px = hex(BANK['tide']![1]);
    }
    if (px[3] > 0) g.set(x, y, px);
  }
  for (let i = 0; i < 520; i++) {
    const x = 40 + rnd() * (map.w - 80), y = 40 + rnd() * (map.h - 80), ch = map.grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#';
    const clear = [f.water, f.lava, f.tide, f.ice].every((fn) => fn(x, y) < 0.15);
    if ('.@&bM'.includes(ch) && clear) decor(id === 'gramado' ? 'floresta' : id, rnd, g, Math.round(x), Math.round(y));
  }
  return { ground: g, tide };
}

export const LIQUID = 128;
const FRAMES = 12, TAU = Math.PI * 2;
/** Quadros que se repetem sem emenda, no espaço e no tempo. */
export const liquidSheet = (kind: 'water' | 'lava'): Img => (kind === 'water' ? water() : lava());

/** Fundo calmo com reflexos curtos que ondulam, acendem e apagam. */
function water(): Img {
  const S = LIQUID, img = new Img(S * FRAMES, S), r = ramp('#205c96', '#2766a3', '#2f73b0', '#3b83be'), rnd = seeded(41);
  const glints = Array.from({ length: 34 }, (_, i) => ({ x: rnd() * S, y: ((i + rnd()) / 34) * S, w: 5 + rnd() * 11, a: rnd() * TAU, big: rnd() > 0.55 }));
  for (let f = 0; f < FRAMES; f++) {
    const t = (f / FRAMES) * TAU, put = (x: number, y: number, c: string): void => img.set(f * S + ((Math.round(x) % S) + S) % S, ((Math.round(y) % S) + S) % S, hex(c));
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) img.set(f * S + x, y, tone(r, 0.42 + 0.3 * Math.sin((x / S) * TAU + Math.sin((y / S) * TAU) + t) * Math.sin((y / S) * TAU * 2 - t) + 0.12 * Math.sin((y / S) * TAU * 5 + Math.sin((x / S) * TAU * 2 + t)), x, y, 0.6));
    for (const s of glints) {
      const k = Math.sin(t + s.a), len = s.w * Math.max(0, k * 0.7 + 0.45);
      for (let d = -len; d <= len; d++) {
        const x = s.x + d + Math.cos(t + s.a) * 2, y = s.y + Math.sin(d * 0.42 + s.a) * 1.3;
        put(x, y, k > 0.35 && s.big && Math.abs(d) < len * 0.6 ? '#d3f1fb' : '#6fb6dd');
        put(x, y + 1, '#235f99');
      }
    }
  }
  return img;
}

/** Placas escuras boiando com fendas claras: células num toro, cada centro andando num pequeno círculo. */
function lava(): Img {
  const S = LIQUID, img = new Img(S * FRAMES, S), rnd = seeded(97), side = 4, r = ramp('#5c130c', '#8f2210', '#c93c12', '#ee6a1a', '#ffa733', '#ffe48a');
  const pts = Array.from({ length: side * side }, (_, i) => ({ x: ((i % side) + 0.15 + rnd() * 0.7) * (S / side), y: (Math.floor(i / side) + 0.15 + rnd() * 0.7) * (S / side), a: rnd() * TAU, m: rnd() }));
  const wrap = (d: number): number => { const a = Math.abs(d) % S; return Math.min(a, S - a); };
  for (let f = 0; f < FRAMES; f++) {
    const t = (f / FRAMES) * TAU, now = pts.map((p) => ({ x: p.x + Math.cos(p.a + t) * 4, y: p.y + Math.sin(p.a + t) * 3, m: p.m }));
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const bx = x + Math.sin((y / S) * TAU * 2 + t) * 3, by = y + Math.sin((x / S) * TAU * 2 - t) * 3;
      let a = 1e9, b = 1e9, m = 0;
      for (const p of now) { const d = Math.hypot(wrap(bx - p.x), wrap(by - p.y) * 1.35); if (d < a) { b = a; a = d; m = p.m; } else if (d < b) b = d; }
      const edge = b - a, swell = Math.sin((x / S) * TAU + t) * Math.sin((y / S) * TAU - t) * 0.5 + 0.5;
      img.set(f * S + x, y, tone(r, edge < 2.2 ? 0.92 : edge < 5 ? 0.72 : 0.5 - Math.min(0.32, (edge - 5) / 45) - m * 0.1 + swell * 0.12, x, y, 0.55));
    }
  }
  return img;
}
