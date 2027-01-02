import { BOOK, BOOK_IDS, CASE, CASES, DESK_X, DOOR_X, HALL, TORCHES } from '../../apps/client/src/story/santuario-plan.ts';
import { Img, type RGBA, type Ramp, hex, mix, noise, ramp, seeded, tone } from './raster.ts';

/** O Santuário: a sala comprida, a estante de cada mago, aberta e trancada, e a capa de cada livro. */
const INK = hex('#07060d');
const BRICK = ramp('#0b0916', '#151126', '#211b38', '#30284d', '#453a69'), SLAB = ramp('#0f0c1c', '#1b162d', '#282140', '#383055', '#4e4472');
const TRIM = ramp('#1a1530', '#352c55', '#594d84', '#8579b4', '#bdb2e0'), RUG = ramp('#1e0a1e', '#38112f', '#571a42', '#7c2a55'), GOLD = ramp('#4a3010', '#8a6320', '#cc9c3c', '#ffe08c');
const OLD = ramp('#1c0f0c', '#352019', '#553527', '#7c523a', '#a67a54');
const on = (dst: Img, draw: (q: Img) => void, ink: RGBA | null = INK): void => { const l = new Img(dst.w, dst.h); l.ox = dst.ox; l.oy = dst.oy; l.dith = 0.4; draw(l); dst.blit(ink ? l.outline(ink) : l); };

export function hall(): Img {
  const { w: W, h: H, wall } = HALL, l = new Img(W, H), n = noise(91), fine = noise(17);
  // Parede de blocos, com arcos cegos atrás de cada estante.
  l.fill(0, 0, W - 1, wall - 1, (x, y) => {
    const row = Math.floor(y / 14), sx = (x + (row % 2) * 16) % 32, id = n(row * 4.1, Math.floor((x + (row % 2) * 16) / 32) * 2.7);
    let v = 0.3 + (id - 0.5) * 0.3 + (y / wall) * 0.28 + (fine(x / 5, y / 5) - 0.5) * 0.14;
    if (sx === 0 || y % 14 === 13) v -= 0.3; else if (y % 14 === 0) v += 0.1;
    return tone(BRICK, v, x, y, 0.4);
  });
  for (const c of CASES) l.fill(c.x - 63, 8, c.x + 63, wall - 1, (x, y) => { const d = y < 71 ? Math.hypot(x - c.x, y - 71) : Math.abs(x - c.x); return d > 63 ? null : d > 57 ? tone(TRIM, 0.62 - (x - c.x) / 220 - ((Math.floor((y < 71 ? Math.atan2(y - 71, x - c.x) * 63 : y) / 13) % 2) ? 0.12 : 0), x, y, 0.3) : tone(BRICK, 0.05 + (y / wall) * 0.12, x, y, 0.5); });
  // Pilares entre os arcos e a cornija do alto.
  for (const x of TORCHES) { l.fill(x - 6, 0, x + 6, wall - 1, (px, py) => tone(TRIM, 0.62 - (px - x + 6) / 20 - (py % 28 === 0 ? 0.2 : 0), px, py, 0.3)); for (const [y, h, q] of [[wall - 12, 12, 9], [60, 6, 9], [0, 8, 10]] as const) { l.rect(x - q, y, q * 2 + 1, h, TRIM[2]!); l.rect(x - q, y, q * 2 + 1, 2, TRIM[4]!); } }
  // A rosácea, por onde entra o luar, e a mesa embaixo dela.
  const R = 47, cy = 62;
  l.disc(DESK_X, cy, R + 7, TRIM[1]!); l.ring(DESK_X, cy, R + 6, 4, TRIM[3]!);
  l.fill(DESK_X - R, cy - R, DESK_X + R, cy + R, (x, y) => { const dx = x - DESK_X, dy = y - cy, d = Math.hypot(dx, dy); if (d > R) return null; const a = Math.atan2(dy, dx) + Math.PI / 2, k = ((a / (Math.PI * 2)) * 7 + 14) % 1, petal = Math.abs(k - 0.5) * 2; if (d > 14 && (petal > 0.86 || Math.abs(d - 30) < 1.4)) return TRIM[2]!; if (Math.abs(d - 14) < 1.6) return TRIM[3]!; const glass = [ramp('#1c2a66', '#345cb8', '#7fb0f4', '#dcefff'), ramp('#3a1c66', '#6a3ab8', '#b48cf4', '#eedcff')][d < 14 ? 0 : (Math.floor(((a / 6.2832) * 7 + 14) % 7) + (d > 30 ? 1 : 0)) % 2]!; return tone(glass, 0.75 - d / 90 - dy / 150, x, y, 0.7); });
  // Porta de duas folhas, em arco, à esquerda.
  l.fill(DOOR_X - 38, 72, DOOR_X + 38, wall - 1, (x, y) => { const d = y < 110 ? Math.hypot(x - DOOR_X, y - 110) : Math.abs(x - DOOR_X); if (d > 38) return null; if (d > 31) return tone(TRIM, 0.66 - (x - DOOR_X) / 130, x, y, 0.3); const plank = Math.abs(x - DOOR_X) % 8; return Math.abs(x - DOOR_X) < 1 ? INK : tone(OLD, 0.52 - (plank === 0 ? 0.35 : 0) - Math.abs(x - DOOR_X) / 130 + (n(x / 2, y / 18) - 0.5) * 0.3, x, y, 0.4); });
  for (const y of [122, 178]) for (const s of [-1, 1]) { l.rect(s > 0 ? DOOR_X + 2 : DOOR_X - 30, y, 28, 4, GOLD[1]!); l.rect(s > 0 ? DOOR_X + 2 : DOOR_X - 30, y, 28, 1, GOLD[2]!); }
  for (const s of [-1, 1]) l.ring(DOOR_X + s * 6, 152, 4, 1.5, GOLD[2]!);
  // Cornija e sombra do teto.
  l.fill(0, 0, W - 1, 40, (_x, y) => [4, 3, 9, Math.round(210 * (1 - y / 40) ** 1.4)] as RGBA);
  // Chão de lajes em fuga, com o tapete no meio.
  l.fill(0, wall, W - 1, H - 1, (x, y) => {
    const dy = y - wall, rows = [0, 14, 32, 54, 80, 110, 144, 182], r = rows.findLastIndex((v) => dy >= v), cx = W / 2, k = 1 + dy / 520, u = (x - cx) / k + cx + (r % 2) * 22, e = ((u % 44) + 44) % 44;
    let v = 0.46 + (n(Math.floor(u / 44) * 3.3, r * 5.1) - 0.5) * 0.5 + (fine(x / 5, y / 4) - 0.5) * 0.2 - Math.max(0, 1 - dy / 12) * 0.4;
    if (e < 1 || dy === rows[r]) v -= 0.4; else if (e < 2 || dy === rows[r]! + 1) v += 0.14;
    return tone(SLAB, v, x, y, 0.5);
  });
  l.fill(96, 272, W - 1, 348, (x, y) => { const e = Math.min(y - 272, 348 - y, x - 96); if (e < 0) return null; if (e === 3 || e === 4) return tone(GOLD, 0.5 + (fine(x / 3, y / 3) - 0.5) * 0.5, x, y, 0.4); if (e < 1) return RUG[0]!; const q = Math.abs(((x + 700) % 56) - 28) + Math.abs(y - 310) * 1.1; return Math.abs(q - 22) < 1.2 || Math.abs(q - 9) < 1 ? tone(GOLD, 0.32, x, y, 0.4) : tone(RUG, 0.55 + (q < 22 ? 0.16 : 0) + (fine(x / 2, y / 2) - 0.5) * 0.26, x, y, 0.4); });
  for (let y = 274; y < 348; y += 3) l.rect(91, y, 5, 1, GOLD[2]!);
  l.rect(0, wall, W, 3, hex('#05040b')); l.rect(0, wall - 5, W, 5, TRIM[1]!); l.rect(0, wall - 5, W, 1, TRIM[3]!);
  desk(l); piles(l);
  return l;
}
/** A mesa e o livro aberto em cima dela. */
function desk(l: Img): void {
  const x = DESK_X, y = HALL.wall + 12;
  l.fill(x - 50, y - 6, x + 50, y + 5, (px, py) => (((px - x) / 50) ** 2 + ((py - y) / 5) ** 2 > 1 ? null : [3, 2, 8, 130] as RGBA));
  on(l, (q) => {
    for (const s of [-1, 1]) { q.rect(x + s * 34 - 5, y - 32, 10, 32, OLD[2]!); q.rect(x + s * 34 - 5, y - 32, 3, 32, OLD[3]!); q.ball(x + s * 34, y - 2, 8, 4, OLD); q.ball(x + s * 34, y - 18, 7, 5, OLD); }
    q.fill(x - 46, y - 42, x + 46, y - 29, (px, py) => tone(OLD, py < y - 36 ? 0.85 - (py - y + 42) / 24 : 0.36, px, py, 0.4)); q.rect(x - 46, y - 36, 93, 1, OLD[4]!); q.rect(x - 28, y - 33, 56, 2, GOLD[1]!);
  });
  on(l, (q) => { q.poly([[x - 24, y - 45], [x - 20, y - 60], [x, y - 55], [x + 20, y - 60], [x + 24, y - 45], [x, y - 40]], hex('#6a2740')); for (const s of [-1, 1]) q.poly([[x, y - 42], [x, y - 56], [x + s * 10, y - 62], [x + s * 19, y - 60], [x + s * 22, y - 47], [x + s * 10, y - 48]], (px, py) => (Math.floor(py - y) % 3 === 0 && Math.abs(px - x) > 4 && Math.abs(px - x) < 17 ? hex('#a89878') : s < 0 ? hex('#fff3d8') : hex('#e8d8b4'))); });
  on(l, (q) => { q.rect(x + 32, y - 52, 5, 10, hex('#f0e6d0')); q.rect(x + 30, y - 43, 9, 2, GOLD[2]!); q.rect(x - 42, y - 47, 14, 5, hex('#3a5a8c')); q.rect(x - 40, y - 51, 11, 4, hex('#7c3a4a')); });
}
/** Pilhas de livros que ninguém guardou, encostadas nos pilares. */
function piles(l: Img): void {
  const rnd = seeded(12), pal = ['#6a2740', '#2d4a78', '#3d5c3a', '#7a5a2a', '#4a3470'];
  for (const [i, x0] of TORCHES.entries()) if (i > 0 && i < TORCHES.length - 1) on(l, (q) => { let y = HALL.wall + 9; for (let k = 0; k < 2 + (i % 4); k++) { const w = 13 + Math.floor(rnd() * 7), x = x0 - w / 2 + Math.floor(rnd() * 5 - 2), c = hex(pal[Math.floor(rnd() * 5)]!); q.rect(x, y - 4, w, 4, c); q.rect(x + 1, y - 3, w - 2, 1, hex('#d8c8a4')); q.rect(x, y - 4, 2, 4, mix(c, hex('#ffffff'), 0.25)); y -= 5; } });
}

interface Look { frame: Ramp; inside: string; books: readonly string[]; crown(q: Img): void; extra(q: Img, rnd: () => number): void }
const HW = CASE.w / 2, TOP = -150;
const SHELVES = [-118, -84, -50, -16] as const;
const LOOKS: Record<string, Look> = {
  // Madeira de banco de jardim, gasta de um lado só. Em cima, a cartola com a máscara dentro.
  tales: {
    frame: ramp('#1a120a', '#3a2a18', '#5f4729', '#8c6c40', '#c09a60'), inside: '#0c0a06', books: ['#5a4a2c', '#3d5c3a', '#8a6a34', '#2c2430', '#6e8a4a', '#d8c8a4'],
    crown: (q) => { const hat = ramp('#0c0a12', '#1e1a28', '#38324a', '#5c5474'), b = ramp('#4a2c10', '#8a5a24', '#c98a3a', '#f4c878'); q.ball(0, TOP - 5, 31, 5, hat); q.fill(-17, TOP - 34, 17, TOP - 6, (x, y) => tone(hat, 0.62 - x / 46 - (y > TOP - 13 ? 0.3 : 0), x, y, 0.3)); q.rect(-17, TOP - 13, 35, 4, b[1]!); q.rect(-17, TOP - 13, 35, 1, b[2]!); q.ball(21, TOP - 17, 10, 13, b, 0.1); for (const s of [-1, 1]) q.rect(21 + s * 4 - 2, TOP - 19, 4, 1, b[0]!); q.rect(20, TOP - 16, 2, 4, b[1]!); q.rect(18, TOP - 10, 6, 1, b[0]!); q.line(17, TOP - 29, 20, TOP - 21, b[0]!); q.disc(20, TOP - 7, 1.5, b[1]!); },
    extra: (q) => { q.fill(-HW, TOP + 2, -HW + 8, -8, (x, y) => { const d = Math.sin(y / 9) * 1.5 + 5 - (x + HW); return d < 0 ? null : tone(ramp('#8c6c40', '#b8935c', '#dcc08c', '#f2e0b4'), 0.5 + d / 14, x, y, 0.5); }); for (const s of SHELVES) q.fill(-HW + 10, s, -6, s + 1, (x, y) => tone(ramp('#b8935c', '#dcc08c', '#f2e0b4'), 0.9 - (x + HW) / 60, x, y, 0.5)); const g = ramp('#1e4020', '#3d7034', '#6aa04c', '#a8d078'); q.fill(27, -30, 45, -16, (x, y) => tone(g, 0.78 - (y + 30) / 26 - (x - 27) / 60 + (((x * 7 + y * 5) % 4) - 1.5) * 0.08, x, y, 0.6)); q.poly([[30, -16], [43, -16], [41, -8], [32, -8]], hex('#a05a34')); q.rect(29, -17, 15, 3, hex('#c87a48')); },
  },
  necromante: {
    frame: ramp('#140f22', '#2c2342', '#4c3f69', '#7a6b9a', '#b3a5cc'), inside: '#0b0713', books: ['#6e1626', '#8f1f30', '#3a2350', '#54306e', '#241a34', '#b9a98c'],
    crown: (q) => { const b = ramp('#5a4d5c', '#93869a', '#cbbfc6', '#f4ecea'); for (const s of [-1, 1]) { q.lock(s * 12, TOP - 6, s * 34, TOP - 8, s * 48, TOP - 24, 4, b, 0.4); q.lock(s * 10, TOP - 2, s * 26, TOP + 2, s * 40, TOP - 8, 3, b, 0.4); } q.ball(0, TOP - 10, 12, 11, b, 0.1); q.rect(-6, TOP - 3, 13, 6, b[2]!); for (const k of [-4, 0, 4]) q.line(k, TOP - 1, k, TOP + 3, b[0]!); for (const s of [-1, 1]) { q.disc(s * 5, TOP - 10, 3, hex('#1a0a12')); q.set(s * 5, TOP - 10, hex('#ff4a5a')); } q.poly([[-1, TOP - 5], [2, TOP - 5], [0.5, TOP - 8]], b[0]!); },
    extra: (q) => { for (const [x, y] of [[-34, -84], [30, -50]] as const) { const b = ramp('#6a5c60', '#a89a98', '#e4dad0'); q.ball(x, y - 7, 6, 6, b); q.rect(x - 3, y - 3, 7, 3, b[1]!); q.disc(x - 2, y - 7, 1.4, INK); q.disc(x + 3, y - 7, 1.4, INK); } },
  },
  roberson: {
    frame: ramp('#170f0a', '#33231a', '#553a26', '#7d5a38', '#ab8656'), inside: '#0a0d08', books: ['#2f5a34', '#47793e', '#6a5a2a', '#7a4a2a', '#24402c', '#a8a070'],
    crown: (q) => { const w = ramp('#24170f', '#4a3220', '#775636', '#a98658'), g = ramp('#143d1f', '#2f7d3a', '#5aa84c', '#a4d878'); for (const s of [-1, 1]) { q.lock(s * 6, TOP + 2, s * 22, TOP - 12, s * 26, TOP - 34, 5, w, 0.3); q.lock(s * 21, TOP - 14, s * 36, TOP - 14, s * 44, TOP - 26, 3.4, w, 0.3); q.lock(s * 24, TOP - 22, s * 14, TOP - 26, s * 12, TOP - 36, 2.6, w, 0.3); for (const [x, y, r] of [[40, -4, 9], [52, 4, 7], [26, -2, 8]] as const) q.ball(s * x, TOP + y, r, r * 0.7, g); } q.ball(0, TOP - 4, 14, 8, g, 0.05); for (const [x, y] of [[-6, -6], [6, -3], [0, -9]] as const) q.disc(x, TOP + y, 1.8, hex('#f2a8d0')); },
    extra: (q, r) => { const g = ramp('#143d1f', '#2f7d3a', '#5aa84c', '#a4d878'); for (const s of [-1, 1]) for (let y = TOP + 4; y < -8; y += 7) { const x = s * (HW - 4 + Math.sin(y / 11) * 4); q.disc(x, y, 1.6, g[1]!); q.ball(x + s * (r() * 5 - 3), y + 2, 3.4, 2.4, g); } for (const x of [-20, 12, 34]) q.lock(x, TOP + 8, x + 4, TOP + 20, x - 2, TOP + 26 + (x & 7), 1.8, g, 0.4); },
  },
  ignara: {
    frame: ramp('#150b0b', '#321a17', '#582c22', '#874530', '#c0704a'), inside: '#1a0805', books: ['#b3361a', '#e0662a', '#7a1e14', '#c98a2a', '#4a1a14', '#ffcf7a'],
    crown: (q) => { const f = [hex('#b3261a'), hex('#e8622c'), hex('#ff9a3d'), hex('#ffd76b'), hex('#fff4c4')], st = ramp('#241414', '#4a2a22', '#7a4a34', '#b07850'); for (const [x, h, w] of [[-18, 20, 7], [16, 22, 7], [0, 36, 11]] as const) for (let j = 0; j < h; j++) { const t = j / h, ww = w * (1 - t) ** 0.7; for (let i = Math.round(-ww); i <= ww; i++) q.set(x + i + Math.sin(j * 0.4 + x) * 2 * t, TOP - 6 - j, f[Math.max(0, Math.min(4, Math.floor((1 - Math.abs(i) / (ww + 1)) * (1.15 - t) * 5)))]!); } q.poly([[-32, TOP - 8], [32, TOP - 8], [24, TOP + 4], [-24, TOP + 4]], (x, y) => tone(st, 0.7 - (y - TOP + 8) / 20 - x / 120, x, y, 0.3)); },
    extra: (q, r) => { for (const s of [-1, 1]) { let x = s * (HW - 5), y = -6; while (y > TOP + 10) { const nx = s * (HW - 5) + (r() * 6 - 3), ny = y - 6 - r() * 6; q.line(x, y, nx, ny, hex('#ff8a2a')); q.set(nx, ny, hex('#ffe08c')); x = nx; y = ny; } } const c = ramp('#3a1c14', '#7a4a34', '#c89060'); q.ball(33, -90, 7, 6, c); q.rect(29, -98, 8, 3, c[2]!); q.disc(33, -90, 3, hex('#ffb04a')); },
  },
  nivea: {
    frame: ramp('#16304c', '#2f5a80', '#5a90b8', '#98c8e4', '#e2f5ff'), inside: '#081422', books: ['#3a78b0', '#6ab0dc', '#24507c', '#a8d8f0', '#e8f6ff', '#5a6ab8'],
    crown: (q) => { const ice = ramp('#2f6a9c', '#5aa4d4', '#a0dcf4', '#ffffff'); for (const [x, h, w] of [[-34, 18, 5], [34, 18, 5], [-18, 27, 6], [18, 27, 6], [0, 40, 8]] as const) { q.poly([[x - w, TOP - 2], [x - w * 0.7, TOP - h * 0.7], [x, TOP - h], [x, TOP - 2]], ice[2]!); q.poly([[x, TOP - 2], [x, TOP - h], [x + w * 0.7, TOP - h * 0.7], [x + w, TOP - 2]], ice[1]!); q.line(x - w * 0.5, TOP - h * 0.62, x - w * 0.5, TOP - 8, ice[3]!); } for (let x = -HW; x <= HW; x++) q.rect(x, TOP - 5 + Math.abs(Math.sin(x * 0.13)) * 2, 1, 6, hex('#f4fbff')); },
    extra: (q) => { const ice = ramp('#4a90c0', '#a0dcf4', '#ffffff'); for (let x = -HW + 6; x < HW - 4; x += 7) { const h = 4 + ((x * 13 + 300) % 9); q.poly([[x - 2, TOP + 9], [x + 2, TOP + 9], [x, TOP + 9 + h]], ice[1]!); q.set(x - 1, TOP + 10, ice[2]!); } q.rect(28, -61, 5, 11, hex('#f0f6ff')); q.disc(30, -64, 2, hex('#ffe08c')); },
  },
  voltaire: {
    frame: ramp('#120f28', '#26224a', '#443c74', '#7a6a3c', '#e0b850'), inside: '#090817', books: ['#2a3a8c', '#4a5cc0', '#c0962c', '#1c2458', '#7a5a1c', '#e8d890'],
    crown: (q) => { const c = ramp('#5a2c10', '#a4561c', '#e8923c', '#ffd890'); for (const s of [-1, 1]) { for (let y = 0; y < 22; y += 3) { q.rect(s * 34 - 6, TOP - 4 - y, 13, 2, c[2]!); q.rect(s * 34 - 6, TOP - 3 - y, 13, 1, c[0]!); } q.ball(s * 34, TOP - 30, 8, 6, c); } const g = ramp('#26224a', '#4a4484', '#8a84c4', '#e8e4ff'); q.ball(0, TOP - 14, 13, 13, g); q.poly([[3, TOP - 25], [-6, TOP - 12], [-1, TOP - 12], [-4, TOP - 3], [7, TOP - 17], [1, TOP - 17]], hex('#ffe27a')); q.rect(-10, TOP - 3, 21, 4, GOLD[1]!); },
    extra: (q) => { for (const s of [-1, 1]) for (let y = TOP + 14; y < -10; y += 24) { q.disc(s * (HW - 5), y, 2, GOLD[3]!); } q.ball(-32, -93, 7, 8, ramp('#24408c', '#5a84e0', '#c8e0ff')); q.rect(-36, -86, 9, 2, GOLD[2]!); q.line(-34, -96, -30, -90, hex('#ffffff')); q.disc(32, -24, 6, GOLD[1]!); q.ring(32, -24, 6, 2, GOLD[3]!); q.disc(32, -24, 2, INK); },
  },
  cronos: {
    frame: ramp('#160d26', '#321d50', '#563482', '#8a62b8', '#c8a4e8'), inside: '#0c0616', books: ['#5a2c90', '#8a54c4', '#c49a3c', '#321a58', '#b8a0d8', '#3c2c70'],
    crown: (q) => { q.disc(0, TOP - 14, 19, GOLD[1]!); q.ring(0, TOP - 14, 19, 3, GOLD[2]!); q.disc(0, TOP - 14, 15, hex('#efe6fa')); for (let i = 0; i < 12; i++) q.rect(Math.sin(i * 0.5236) * 12.4 - 0.5, TOP - 14 - Math.cos(i * 0.5236) * 12.4 - 0.5, 1 + (i % 3 ? 0 : 1), 1 + (i % 3 ? 0 : 1), hex('#321a58')); q.line(0, TOP - 14, 0, TOP - 24, hex('#321a58'), 2); q.line(0, TOP - 14, 7, TOP - 10, hex('#321a58'), 2); for (const s of [-1, 1]) q.lock(s * 18, TOP - 4, s * 34, TOP - 2, s * 50, TOP - 12, 4, GOLD, 0.4); },
    extra: () => undefined,
  },
  amora: {
    frame: ramp('#3a1024', '#6e2244', '#a8406c', '#e07ca4', '#ffc4d8'), inside: '#1c0812', books: ['#d84a80', '#f08cb0', '#a02858', '#ffd0e0', '#8c3c8c', '#fff0f4'],
    crown: (q) => { const p = ramp('#a02050', '#e0487c', '#ff8cb0', '#ffe0ea'); q.ball(-8, TOP - 18, 11, 10, p); q.ball(8, TOP - 18, 11, 10, p); q.poly([[-18, TOP - 14], [18, TOP - 14], [0, TOP + 4]], p[1]!); q.disc(-9, TOP - 21, 3, p[3]!); for (const s of [-1, 1]) { q.lock(s * 18, TOP - 4, s * 32, TOP + 2, s * 48, TOP - 10, 4, p, 0.4); q.ball(s * 38, TOP - 4, 5, 5, p); } },
    extra: () => undefined,
  },
};
/** Uma estante, com o pé em (0, 0). */
function bookcase(mage: string): Img {
  const { frame: f, inside, books, crown, extra } = LOOKS[mage]!, l = new Img(CASE.w + 24, CASE.h + 28).at(HW + 12, CASE.h + 18), rnd = seeded(mage.length * 71 + mage.charCodeAt(1)), n = noise(mage.charCodeAt(0));
  on(l, (q) => {
    q.fill(-HW, TOP, HW, 0, (x, y) => (Math.abs(x) < HW - 9 && y > TOP + 8 && y < -8 ? mix(hex(inside), f[1]!, Math.max(0, 0.5 - (y - TOP) / 300)) : tone(f, 0.55 - x / 190 + (n(x / 3, y / 16) - 0.5) * 0.4 + (Math.abs(x) === HW - 9 ? -0.3 : 0), x, y, 0.4)));
    q.rect(-HW - 4, TOP - 4, HW * 2 + 9, 7, f[2]!); q.rect(-HW - 4, TOP - 4, HW * 2 + 9, 2, f[4]!); q.rect(-HW - 4, -7, HW * 2 + 9, 8, f[2]!); q.rect(-HW - 4, -7, HW * 2 + 9, 2, f[3]!);
  });
  for (const base of SHELVES) {
    let x = -HW + 11;
    while (x < HW - 14) {
      const w = 4 + Math.floor(rnd() * 5), h = 17 + Math.floor(rnd() * 9), c = hex(books[Math.floor(rnd() * books.length)]!), gap = rnd();
      if (gap < 0.07) { x += 7; continue; }
      if (gap < 0.15 && x < HW - 26) { for (let k = 0; k < 3; k++) { const d = hex(books[(k * 2 + 1) % books.length]!); l.rect(x, base - 5 - k * 5, 16 - k, 4, d); l.rect(x + 14 - k, base - 4 - k * 5, 2, 2, hex('#dccfb0')); } x += 19; continue; }
      l.rect(x, base - h, w, h, c); l.rect(x, base - h, 1, h, mix(c, hex('#ffffff'), 0.32)); l.rect(x + w - 1, base - h, 1, h, mix(c, INK, 0.55));
      if (w > 4) { l.rect(x + 1, base - h + 4, w - 2, 1, GOLD[2]!); l.rect(x + 1, base - 5, w - 2, 1, GOLD[1]!); }
      x += w + (rnd() < 0.2 ? 1 : 0);
    }
    l.fill(-HW + 10, base - 30, HW - 10, base - 24, (_x, y) => [0, 0, 0, Math.round(120 - (y - base + 30) * 18)] as RGBA);
    l.rect(-HW + 10, base, HW * 2 - 19, 4, f[3]!); l.rect(-HW + 10, base, HW * 2 - 19, 1, f[4]!); l.rect(-HW + 10, base + 3, HW * 2 - 19, 1, f[0]!);
  }
  on(l, (q) => extra(q, rnd)); on(l, crown);
  return l;
}
/** A mesma estante sem cor, no escuro, com correntes cruzadas e um cadeado. */
function sealed(open: Img): Img {
  const l = new Img(open.w, open.h);
  for (let y = 0; y < open.h; y++) for (let x = 0; x < open.w; x++) { const i = (y * open.w + x) * 4, a = open.d[i + 3]!; if (!a) continue; const g = open.d[i]! * 0.3 + open.d[i + 1]! * 0.59 + open.d[i + 2]! * 0.11, c = mix([g, g, g, 255], [open.d[i]!, open.d[i + 1]!, open.d[i + 2]!, 255], 0.25); l.set(x, y, [Math.round(c[0] * 0.34 + 6), Math.round(c[1] * 0.32 + 5), Math.round(c[2] * 0.4 + 12), a]); }
  return l;
}
/** As correntes ficam numa folha à parte: no jogo elas caem quando a estante abre. */
function chains(): Img {
  const l = new Img(CASE.w + 24, CASE.h + 28).at(HW + 12, CASE.h + 18), ir = ramp('#1c1a26', '#474556', '#8a8898', '#d4d2e0');
  const run = (x0: number, y0: number, x1: number, y1: number): void => { const len = Math.hypot(x1 - x0, y1 - y0), n = Math.round(len / 7); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 7; on(l, (q) => { if (i % 2) q.ball(x, y, 4, 3, ir); else { q.ring(x, y, 4, 2, ir[2]!); q.set(x - 2, y - 2, ir[3]!); } }); } };
  run(-HW - 2, -132, HW + 2, -26); run(HW + 2, -132, -HW - 2, -26); run(-HW - 2, -78, HW + 2, -78);
  on(l, (q) => { q.ring(0, -84, 10, 3, ir[2]!); q.fill(-13, -82, 13, -58, (x, y) => tone(GOLD, 0.75 - (x + 13) / 40 - (y + 82) / 60, x, y, 0.3)); q.disc(0, -73, 4, INK); q.rect(-1, -72, 3, 9, INK); });
  return l;
}
/** Uma coluna por mago: em cima aberta, embaixo trancada; na última, as correntes. */
export function bookcases(): Img {
  const cells = CASES.map((c) => bookcase(c.mage)), w = cells[0]!.w, h = cells[0]!.h, l = new Img(w * (cells.length + 1), h * 2);
  cells.forEach((c, i) => { l.blit(c, i * w, 0); l.blit(sealed(c), i * w, h); }); l.blit(chains(), cells.length * w, 0);
  return l;
}

/** Emblema de cada capa, em 13 por 13. `#` é o dourado, `o` o tom claro. */
const MARKS: Record<(typeof BOOK_IDS)[number], readonly string[]> = {
  vida: ['..##...##..', '.####.####.', '###########', '##oo#######', '###o#######', '.#########.', '..#######..', '...#####...', '....###....', '.....#.....'],
  poder: ['....###....', '..##...##..', '.#..ooo..#.', '.#.ooooo.#.', '#..ooooo..#', '#..ooooo..#', '.#.ooooo.#.', '.#..ooo..#.', '..##...##..', '....###....'],
  mana: ['.....#.....', '....##.....', '....###....', '...####....', '..######...', '.###o####..', '.##oo####..', '.##oo####..', '..######...', '...####....'],
  sombra: ['.......###.', '.....###...', '...####....', '..####.....', '..####.....', '..####.....', '..#####....', '...#####.#.', '....######.', '......###..'],
  cova: ['...#####...', '..#######..', '.####o####.', '.####o####.', '.##ooooo##.', '.####o####.', '.####o####.', '.####o####.', '.#########.', '###########'],
  sono: ['...........', '..#.....#..', '.#.#####.#.', '#.#..o..#.#', '..#.ooo.#..', '..#.ooo.#..', '..##.o.##..', '....###....', '.#..#.#..#.', '...........'],
  dizimo: ['.....#.....', '....#o#....', '...#ooo#...', '..#o#oo##..', '.#oo#oo#o#.', '..#o#oo##..', '...#oo##...', '....##.....', '.#...#...#.', '#o#.....#o#'],
  remada: ['........##.', '.......####', '......##o##', '.....##o##.', '......###..', '.....##....', '....##.....', '...##......', '..##.......', '.##........'],
  travessia: ['.....#.....', '.....##....', '.....###...', '.....####..', '.....#.....', '#.........#', '##ooooooo##', '.#########.', '..#######..', 'o.o.o.o.o.o'],
  suplica: ['.....#.....', '....###....', '....#o#....', '...##o##...', '...##o##...', '..###o###..', '..###o###..', '..###o###..', '...#####...', '....###....'],
  faisca: ['......##...', '.....##....', '....##.....', '...######..', '.....##....', '....##.....', '...##...o..', '..##...ooo.', '..#.....o..', '...........'],
  calor: ['..#..#..#..', '.#..#..#...', '..#..#..#..', '...........', '.#########.', '.#ooooooo##', '.#ooooooo#.', '.#########.', '..#######..', '...#####...'],
  fornalha: ['...#####...', '..#######..', '.##.....##.', '.#...o...#.', '.#..ooo..#.', '.#.ooooo.#.', '.#.ooooo.#.', '.##.ooo.##.', '.#########.', '.#########.'],
  geada: ['.####.####.', '.#ooo#ooo#.', '.#ooo#ooo#.', '.#ooo#ooo#.', '.#########.', '.#ooo#ooo#.', '..#oo#oo#..', '...#o#o#...', '....###....', '.....#.....'],
  neve: ['.....#.....', '..#.###.#..', '...#.#.#...', '.#..#o#..#.', '####ooo####', '.#..#o#..#.', '...#.#.#...', '..#.###.#..', '.....#.....', '...........'],
  passo: ['...##......', '..####.....', '..####.....', '...##...##.', '.......####', '..oo...####', '..oo....##.', '...........', '........oo.', '........oo.'],
  pergunta: ['...#####...', '..##...##..', '..#.....#..', '........#..', '......##...', '.....##....', '.....#.....', '...........', '.....o.....', '.....o.....'],
  fio: ['##.........', '#o##.......', '.#..#......', '.....#.....', '.....#..##.', '....#..#..#', '...#...#..#', '..#.....##.', '..#....#...', '...####....'],
  antena: ['#..#.o.#..#', '.#..ooo..#.', '#..#.o.#..#', '.....#.....', '....###....', '....#.#....', '...#.#.#...', '...#.#.#...', '..#.###.#..', '..###.###..'],
  minuto: ['....###....', '.....#.....', '..#######..', '.##.....##.', '.#...o...#.', '.#...o...#.', '.#...oo..#.', '.##.....##.', '..#######..', '...........'],
  dormir: ['..#######..', '.#.......#.', '.#..ooo..#.', '.#.o.....#.', '.#.o.....#.', '.#..ooo..#.', '.#.......#.', '.#########.', '.#..#.#..#.', '...........'],
  vizinhanca: ['...........', '...###.....', '..#ooo#....', '.#ooooo#...', '....#..###.', '....#.#ooo#', '..#.##ooooo', '...#...#...', '....#..#...', '.....##....'],
  cafune: ['..##...##..', '.####.####.', '.#########.', '.#o#####o#.', '.####o####.', '..##ooo##..', '...#####...', '.#.......#.', '..#..#..#..', '...........'],
  postal: ['...........', '###########', '#......ooo#', '#.##...ooo#', '#.....ooo.#', '#.####....#', '#.........#', '#.###..##.#', '###########', '...........'],
  poda: ['.#.......#.', '.##.....##.', '..##...##..', '...##.##...', '....###....', '.....o.....', '....###....', '..###.###..', '.#..#.#..#.', '..##...##..'],
  regras: ['.#####.....', '.#ooo#.....', '.#####.....', '...........', '.########..', '.#oooooo#..', '.########..', '...........', '.#########.', '.#########.'],
  remo: ['..o.....o..', '..#.....#..', '..#.....#..', '..#.....#..', '..#.....#..', '.###...###.', '.###...###.', '.#o#...#o#.', '.###...###.', '..#.....#..'],
  reserva: ['.##.....##.', '#..#...#..#', '#..#...#..#', '.####.####.', '....###....', '.....#.....', '....ooo....', '...o.o.o...', '....ooo....', '...........'],
};
const COVER: readonly Ramp[] = [ramp('#1c2050', '#2f3a86', '#4c5cba', '#8494e4'), ramp('#3a0c18', '#6e1626', '#a02a3a', '#d8606a'), ramp('#143020', '#24563a', '#3c8454', '#7cc088'), ramp('#5a1c0c', '#a43c14', '#e0702a', '#ffb468'), ramp('#1c4468', '#347aa8', '#64b0d8', '#b8e8fc'), ramp('#2c2464', '#4a40a0', '#7a70d4', '#b8b0f8'), ramp('#38204a', '#64387a', '#9a5ea8', '#d8a0dc'), ramp('#5a1840', '#9c3468', '#d8608c', '#ffb0c8'), ramp('#2a2410', '#54501e', '#867e34', '#c4bc68')];
export function covers(): Img {
  const l = new Img(BOOK.w * BOOK_IDS.length, BOOK.h);
  BOOK_IDS.forEach((id, i) => {
    const c = COVER[i < 4 ? 0 : 1 + Math.floor((i - 4) / 3)]!, q = new Img(BOOK.w, BOOK.h);
    q.rect(4, 3, 20, 27, hex('#e8dcbc')); q.rect(4, 28, 20, 1, hex('#a89870')); q.fill(2, 2, 22, 27, (x, y) => (x < 5 ? c[0]! : tone(c, 0.62 - (x + y) / 90, x, y, 0.4))); q.rect(5, 2, 1, 26, c[3]!);
    for (const [x, y] of [[7, 3], [20, 3], [7, 25], [20, 25]] as const) q.rect(x, y, 2, 2, GOLD[2]!);
    q.outline(INK); q.stamp(9, 9, MARKS[id], { '#': GOLD[3]!, o: hex('#ffffff') }); l.blit(q, i * BOOK.w, 0);
  });
  return l;
}
