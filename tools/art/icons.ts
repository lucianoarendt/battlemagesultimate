import { MAGES, MAGE_IDS, type MageId } from '@bm/sim';
import { FX } from './fx.ts';
import { GIANTS } from './giants.ts';
import { heart } from './chibi.ts';
import { PROPS } from './props.ts';
import { Img, type RGBA, hex, mix, ramp, tone } from './raster.ts';

export const ICON = 28;
type Draw = (l: Img, c: RGBA) => void;
const INK = hex('#0b080d'), W = hex('#ffffff'), LOVE = ramp('#c01f55', '#ff4f82', '#ffb0c8', '#ffffff');

/** Carimba um quadro da arte do jogo centrado e, se preciso, reduzido. */
const use = (set: 'fx' | 'props' | MageId, name: string, frame: number, scale = 1, dx = 0, dy = 0): Draw => (l) => {
  const s = (set === 'fx' ? FX : set === 'props' ? PROPS : GIANTS[set])[name]!, f = s.frames[frame]!;
  let x0 = f.w, x1 = 0, y0 = f.h, y1 = 0;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.alpha(x - f.ox, y - f.oy)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (let y = -14; y < 14; y++) for (let x = -14; x < 14; x++) {
    const sx = Math.round((x - dx) / scale + (x0 + x1) / 2), sy = Math.round((y - dy) / scale + (y0 + y1) / 2);
    if (sx < 0 || sy < 0 || sx >= f.w || sy >= f.h) continue;
    const i = (sy * f.w + sx) * 4; if (f.d[i + 3]) l.set(x, y, [f.d[i]!, f.d[i + 1]!, f.d[i + 2]!, 255]);
  }
};
const many = (...ds: Draw[]): Draw => (l, c) => ds.forEach((d) => d(l, c));
const bolt = (x: number, k: number): Draw => (l) => l.poly([[x + 3 * k, -11 * k], [x - 5 * k, 1 * k], [x - 1 * k, 1 * k], [x - 4 * k, 11 * k], [x + 6 * k, -2 * k], [x + 1 * k, -2 * k]], (_x, y) => (y < 0 ? hex('#fffde0') : hex('#ffe95e')));
const arrows: Draw = (l, c) => { for (const x of [-8, -1, 6]) l.poly([[x - 3, -7], [x + 2, 0], [x - 3, 7], [x, 7], [x + 6, 0], [x, -7]], x === 6 ? W : mix(c, W, (x + 8) / 20)); };

const ICONS: Record<MageId, [Draw, Draw, Draw, Draw, Draw]> = {
  necromante: [
    use('fx', 'soul_orb', 0, 0.75), use('fx', 'skeleton_walk', 1, 0.72),
    (l) => { l.line(-11, 9, 8, -8, hex('#7a0f1c'), 5); l.line(-11, 9, 8, -8, hex('#ff5a5a'), 3); l.line(-11, 9, 8, -8, hex('#ffd9d0'), 1); l.ball(7, -7, 4, 4, [hex('#7a1024'), hex('#c92a44'), hex('#ffc4c4')]); },
    (l) => { l.ball(-6, 7, 7, 3, [hex('#120a1c'), hex('#2a1838')]); l.poly([[2, -10], [9, 8], [-3, 8]], hex('#451211')); l.disc(3, -7, 3, hex('#ece0d0')); for (let i = 0; i < 6; i++) l.set(-8 + i * 2, 3 - ((i * 5) % 8), hex('#8f6bd0')); },
    use('necromante', 'giant_hand', 1, 0.2),
  ],
  roberson: [use('fx', 'wooden_arrow', 0, 0.48), use('fx', 'roots', 2, 0.3), use('props', 'thorn', 2, 0.62), (l) => { for (let x = -12; x <= 12; x++) { const u = Math.abs(x / 12), y = 4 - u ** 3 * 12; l.rect(x, y, 1, 5 - u * 2, x % 5 === 0 ? hex('#9a8a7f') : hex('#e6e2dc')); } l.line(4, -10, -2, 9, hex('#614f46'), 2); }, use('roberson', 'skull_tree', 0, 0.2, 0, -2)],
  ignara: [use('fx', 'fireball', 0, 0.7), use('fx', 'meteor', 0, 0.45), many(use('fx', 'flame', 0, 0.6, -7, 4), use('fx', 'flame', 1, 0.7, 1, -1), use('fx', 'flame', 0, 0.8, 7, -6)), (l) => { arrows(l, hex('#e8622c')); for (let i = 0; i < 9; i++) l.set(-12 + i * 3, 10 - (i % 3), hex('#ffd76b')); }, use('ignara', 'dragon_head', 2, 0.24, -1, 0)],
  nivea: [use('fx', 'ice_shard', 0, 0.62), (l) => { for (const r of [11, 7]) l.ring(0, 0, r, 2, hex(r === 11 ? '#79c8e8' : '#ffffff')); for (let a = 0; a < 6; a++) l.line(0, 0, Math.cos(a * 1.047) * 10, Math.sin(a * 1.047) * 10, hex('#b8ecfb')); }, (l) => l.poly([[0, -10], [9, -6], [8, 4], [0, 11], [-8, 4], [-9, -6]], (x, y) => tone([hex('#3f8fc0'), hex('#79c8e8'), hex('#b8ecfb'), W], 0.7 - x / 22 - y / 40, x, y)), (l) => { arrows(l, hex('#3f8fc0')); l.line(-12, 10, 12, 10, W); }, use('nivea', 'colossus', 0, 0.2, 0, 8)],
  voltaire: [use('fx', 'spark', 1, 0.72), bolt(0, 1), use('fx', 'static_orb', 0, 0.66), (l) => { arrows(l, hex('#d1a52a')); }, use('voltaire', 'avatar', 0, 0.2, 0, 7)],
  cronos: [use('fx', 'clock_hand', 1, 0.75), (l) => { for (const [x, c] of [[-7, '#43286e'], [7, '#43286e'], [0, '#8d5fd3']] as const) { l.poly([[x, -6], [x + 6, 10], [x - 6, 10]], hex(c)); l.disc(x, -6, 4, x ? hex('#76597a') : hex('#c9a9c0')); l.line(x - 3, -6, x + 3, -6, hex('#ffdd7a')); } }, (l, c) => { l.ball(0, 0, 11, 11, [hex('#2a1849'), hex('#43286e'), hex('#8d5fd3'), c]); l.line(0, 0, 0, -7, W); l.line(0, 0, 5, 2, W); l.disc(-5, -6, 1.5, W); }, (l) => { l.ring(1, 0, 9, 2, hex('#d8aa3f')); l.rect(-10, -11, 8, 9, [0, 0, 0, 0]); l.poly([[-11, -4], [-3, -10], [-2, -1]], hex('#ffdd7a')); l.line(1, 0, 1, -5, W); l.line(1, 0, 5, 0, W); }, (l) => { l.ring(0, 0, 11, 2, hex('#ffdd7a')); for (let i = 0; i < 12; i++) l.set(Math.sin(i * 0.5236) * 8, -Math.cos(i * 0.5236) * 8, W); l.line(0, 0, 0, -7, W, 2); }],
  amora: [use('fx', 'love_heart', 0, 0.8), (l) => { heart(l, -1, 1, 9, LOVE); for (const [x, y] of [[9, -9], [-10, -8], [10, 6]] as const) { l.line(x - 2, y, x + 2, y, W); l.line(x, y - 2, x, y + 2, W); } }, (l) => { l.poly([[0, -11], [10, -7], [9, 4], [0, 12], [-9, 4], [-10, -7]], (x, y) => tone([hex('#a83c78'), hex('#ee7cae'), hex('#ffd0de'), W], 0.72 - x / 22 - y / 40, x, y)); heart(l, 0, 0, 5, LOVE); }, (l) => { for (let i = 0; i < 40; i++) { const t = i / 39, x = -12 + t * 24, y = Math.sin(t * 9) * 6; l.rect(x, y, 2, 5, Math.cos(t * 9) > 0 ? hex('#ffb0c8') : hex('#dd5a90')); } }, use('amora', 'cupid', 0, 0.24, 0, 11)],
};

/** 5 colunas (habilidades), uma linha por mago. */
export function buildIcons(file: string): void {
  const sheet = new Img(ICON * 5, ICON * MAGE_IDS.length);
  MAGE_IDS.forEach((id, row) => ICONS[id].forEach((draw, col) => {
    const magic = hex(MAGES[id].magic), bg = new Img(ICON, ICON).at(ICON / 2, ICON / 2), l = new Img(ICON, ICON).at(ICON / 2, ICON / 2);
    for (let y = -14; y < 14; y++) for (let x = -14; x < 14; x++) bg.set(x, y, tone([hex('#120d18'), mix(hex('#120d18'), magic, 0.18), mix(hex('#120d18'), magic, 0.36), mix(hex('#120d18'), magic, col === 4 ? 0.7 : 0.5)], 1 - Math.hypot(x + 1, y + 1) / 17, x, y, 0.8));
    draw(l, magic);
    l.outline(INK); bg.blit(l);
    sheet.blit(bg, col * ICON, row * ICON);
  }));
  sheet.save(file);
}

/** Ícone da aba: o orbe do Necromante, o primeiro feitiço que o jogo teve. */
export function buildFavicon(file: string): void {
  const l = new Img(ICON, ICON).at(ICON / 2, ICON / 2), big = new Img(ICON * 2, ICON * 2);
  ICONS.necromante[0]!(l, hex(MAGES.necromante.magic));
  l.outline(INK).at(0, 0);
  for (let y = 0; y < ICON; y++) for (let x = 0; x < ICON; x++) { const i = (y * ICON + x) * 4; big.rect(x * 2, y * 2, 2, 2, [l.d[i]!, l.d[i + 1]!, l.d[i + 2]!, l.d[i + 3]!]); }
  big.save(file);
}

/** O ícone do jogo instalado no celular: o orbe num fundo escuro, com folga para o sistema recortar a borda. */
export function buildAppIcon(file: string, size: number): void {
  const l = new Img(ICON, ICON).at(ICON / 2, ICON / 2), k = Math.floor((size * 0.62) / ICON), big = new Img(size, size), o = Math.round((size - ICON * k) / 2), glow = hex(MAGES.necromante.magic), night = hex('#0f0b1c');
  ICONS.necromante[0]!(l, glow); l.outline(INK).at(0, 0);
  for (let y = 0; y < size; y += k) for (let x = 0; x < size; x += k) big.rect(x, y, k, k, mix(night, glow, Math.max(0, 0.42 - Math.hypot(x + k / 2 - size / 2, y + k / 2 - size / 2) / size) * 0.9));
  for (let y = 0; y < ICON; y++) for (let x = 0; x < ICON; x++) { const i = (y * ICON + x) * 4; if (l.d[i + 3]) big.rect(o + x * k, o + y * k, k, k, [l.d[i]!, l.d[i + 1]!, l.d[i + 2]!, 255]); }
  big.save(file);
}
