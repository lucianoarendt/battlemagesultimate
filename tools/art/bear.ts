import { BRASS, INK, IRON, piece, polar, set } from './foes.ts';
import type { PropSprite } from './props.ts';
import { type Img, type RGBA, type Ramp, hex, ramp, seeded } from './raster.ts';

/**
 * O Ursão, em peças: casacos, vestidos, cobertores e toalhas largados no balcão, costurados numa barriga. Quem monta é
 * apps/client/src/render/ursao.ts. O pivô é a junta. Olhos, sorriso e brilho do peito são camadas à parte, porque mudam sozinhos.
 */
type P = readonly [number, number];
type Part = [size: readonly [w: number, h: number, ax: number, ay: number], n: number, draw: (l: Img, f: number) => void];
const FUR = ramp('#4a2418', '#74402a', '#a0643e', '#c88c58', '#e4b684'), CREAM = ramp('#8a6248', '#c49a74', '#ecd0a4', '#fff0d0'), PINK = ramp('#6a1f48', '#a83c70', '#e0709c', '#ffb0c8'), SEW = hex('#fff0d0'), THREAD = hex('#c8285a');
/** Os panos: cada um foi de alguém. */
const CLOTHS: readonly Ramp[] = [FUR, ramp('#3a2a4a', '#5c4470', '#84689a', '#b094c0'), FUR, ramp('#5a2030', '#903848', '#c4606a', '#e89a94'), ramp('#28405a', '#40648a', '#6a92b4', '#a4c4d4'), FUR, ramp('#4a4a28', '#74743c', '#a4a45c', '#d0cc8c'), ramp('#6a4418', '#a0702c', '#d4a44c', '#f4d488')];
const lit = (r: Ramp, v: number): RGBA => r[Math.max(0, Math.min(r.length - 1, Math.round(v * (r.length - 1))))]!;
/** Estampa do pano, em cima da luz: risca, poá, xadrez ou pelo liso. */
function weave(kind: number, x: number, y: number): number {
  const m = (a: number, n: number): number => ((Math.round(a) % n) + n) % n;
  if (kind === 1) return m(x + y, 9) < 2 ? 0.24 : 0;
  if (kind === 3) return Math.hypot(m(x, 10) - 5, m(y + (m(x, 20) < 10 ? 0 : 5), 10) - 5) < 2 ? 0.34 : 0;
  if (kind === 4) return (m(x, 12) < 3 ? 0.14 : 0) + (m(y, 12) < 3 ? 0.14 : 0);
  if (kind === 6) return m(y, 8) < 2 ? -0.2 : 0;
  if (kind === 7) return m(x - y, 12) < 1 || m(x + y, 12) < 1 ? -0.2 : 0;
  return m(x * 3 + y * 7, 13) === 0 ? 0.12 : 0;
}
interface Patch { x: number; y: number; k: number }
const patches = (seed: number, w: number, h: number, step: number, x0: number, y0: number): Patch[] => {
  const r = seeded(seed), out: Patch[] = []; let n = 0;
  for (let y = y0; y < y0 + h + step; y += step) for (let x = x0; x < x0 + w + step; x += step) out.push({ x: x + (r() - 0.5) * step * 0.8, y: y + (r() - 0.5) * step * 0.8, k: (n++ * 3 + Math.floor(r() * 3)) % CLOTHS.length });
  return out;
};
/** Um volume redondo feito de retalhos, com a costura clara entre um pano e outro. */
function quilt(l: Img, cx: number, cy: number, rx: number, ry: number, list: readonly Patch[], shape: (x: number, y: number) => number = (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry)): void {
  l.fill(cx - rx - 6, cy - ry - 6, cx + rx + 6, cy + ry + 6, (x, y) => {
    const ang = Math.atan2(y - cy, x - cx), d = shape(x, y); if (d > 1 + Math.sin(ang * 46) * 0.012) return null;
    let a = Infinity, b = Infinity, near = list[0]!; for (const q of list) { const e = Math.hypot(q.x - x, q.y - y); if (e < a) { b = a; a = e; near = q; } else if (e < b) b = e; }
    const nx = (x - cx) / rx, ny = (y - cy) / ry, light = 0.66 - nx * 0.22 - ny * 0.3 - d ** 5 * 0.22, gap = b - a;
    if (gap < 1.5) return hex('#2a1220'); if (gap > 3 && gap < 5.4 && Math.floor((x + y * 1.7) / 4) % 2 === 0) return light > 0.4 ? SEW : CREAM[1]!;
    return lit(CLOTHS[near.k]!, light + weave(near.k, x, y));
  });
}
function button(l: Img, x: number, y: number, r: number, c: Ramp, holes = INK): void { piece(l, (q) => { q.ball(x, y, r, r, c); q.ring(x, y, r * 0.78, 1.4, c[1]!); }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) l.disc(x + a * r * 0.26, y + b * r * 0.26, Math.max(1.2, r * 0.13), holes); }
const cross = (l: Img, x: number, y: number, s: number, c: RGBA): void => { l.line(x - s, y - s, x + s, y + s, c, 2); l.line(x + s, y - s, x - s, y + s, c, 2); };
const inHeart = (x: number, y: number, r: number): boolean => { const u = Math.abs(x) / r, v = -y / r + 0.1; return u * u + (v - Math.sqrt(u) * 0.72) ** 2 < 0.86; };

const BEAR: Record<string, Part> = {
  /** A barriga, sentada: o chão é y = 0. */
  corpo: [[304, 258, 152, 244], 1, (l) => {
    piece(l, (q) => quilt(q, 0, -118, 138, 118, patches(7, 290, 250, 50, -145, -240)));
    // Um retrato e um bolso de casaco, presos na costura.
    piece(l, (q) => { q.poly([[-112, -120], [-84, -128], [-76, -94], [-104, -86]], BRASS[2]!); q.poly([[-107, -116], [-88, -122], [-82, -98], [-100, -92]], CREAM[2]!); }); l.disc(-97, -110, 5, hex('#5c3a30')); l.poly([[-105, -95], [-90, -106], [-83, -99], [-100, -93]], hex('#6a4a78'));
    piece(l, (q) => { q.poly([[70, -110], [104, -116], [108, -80], [90, -70], [74, -76]], (_x, y) => lit(CLOTHS[4]!, 0.7 - (y + 110) / 110)); q.line(71, -104, 105, -110, SEW, 1); }); piece(l, (q) => q.poly([[80, -110], [96, -113], [92, -126], [82, -122]], CREAM[3]!));
    for (const y of [-50, -34]) { l.line(-22, y, -6, y + 4, THREAD, 2); l.line(6, y + 4, 22, y, THREAD, 2); }
  }],
  /** A sola do pé, virada para nós. */
  pe: [[116, 108, 58, 96], 1, (l) => { piece(l, (q) => quilt(q, 0, -48, 48, 44, patches(23, 110, 100, 38, -55, -96))); piece(l, (q) => q.ball(0, -38, 24, 20, PINK), hex('#6a1f48')); for (const [x, y] of [[-26, -66], [0, -74], [26, -66]] as const) piece(l, (q) => q.ball(x, y, 9, 9, PINK), hex('#6a1f48')); cross(l, 0, -38, 6, SEW); }],
  /** O vão do peito: o motor, o trilho das cartas e os sapatinhos no lugar do coração. */
  vao: [[108, 108, 54, 54], 1, (l) => {
    piece(l, (q) => { q.disc(0, 0, 47, BRASS[1]!); q.ring(0, 0, 45, 5, BRASS[3]!); q.disc(0, 0, 40, hex('#1a0812')); }); for (let i = 0; i < 12; i++) { const [x, y] = polar(0, 0, i * Math.PI / 6, 43); l.disc(x, y, 2, BRASS[0]!); }
    for (const [x, y, r] of [[-20, -18, 11], [21, -20, 9], [24, 14, 10], [-24, 12, 8]] as const) { for (let i = 0; i < 8; i++) { const [a, b] = polar(x, y, i * Math.PI / 4, r); l.disc(a, b, 2.4, IRON[1]!); } l.disc(x, y, r - 1, IRON[2]!); l.disc(x, y, r * 0.4, INK); }
    for (const s of [-1, 1]) piece(l, (q) => { q.ball(s * 8, 6, 6.6, 8.4, ramp('#2e160c', '#5a2f1a', '#8a5030', '#c08452')); q.disc(s * 8, 2, 3.6, hex('#2a0812')); q.rect(s * 8 - 6, 6, 12, 2, hex('#3a1c10')); });
  }],
  /** A porta de fornalha, em forma de coração, com a dobradiça à esquerda: com cartas, e gasta. */
  porta: [[108, 104, 8, 52], 2, (l, f) => {
    piece(l, (q) => q.fill(-2, -48, 92, 48, (x, y) => { const d = Math.hypot(x - 45, y); return d > 45 ? null : d > 39 ? lit(BRASS, 0.75 - (y + x - 45) / 120) : lit(f ? ramp('#2a1a20', '#4a3038', '#6a4850') : ramp('#6a1838', '#a02c54', '#d04c74', '#f08aa0'), 0.66 - (y + x - 45) / 110); }));
    l.fill(18, -30, 72, 30, (x, y) => (inHeart(x - 45, y + 3, 19) && !inHeart(x - 45, y + 3, 15) ? BRASS[3]! : null)); for (let i = 0; i < 3; i++) l.rect(37, -9 + i * 7, 17, 3, hex('#2a0818'));
    for (const y of [-24, 24]) piece(l, (q) => q.rect(-5, y - 5, 12, 10, IRON[2]!)); piece(l, (q) => q.ball(82, 0, 5, 5, BRASS));
  }],
  /** O brilho do motor, para somar por cima. */
  brilho: [[120, 120, 60, 60], 3, (l, f) => l.fill(-58, -58, 58, 58, (x, y) => { const d = Math.hypot(x, y) / (44 + f * 6); if (d > 1) return null; const c = hex(d < 0.35 ? '#fff0c8' : d < 0.68 ? '#ff9ab0' : '#e0386c'); return [c[0], c[1], c[2], Math.round(230 * (1 - d) ** 0.8)]; })],
  /** A cabeça, sem olhos nem boca. Pivô no pescoço. */
  cabeca: [[260, 216, 130, 196], 1, (l) => {
    for (const s of [-1, 1]) { piece(l, (q) => quilt(q, s * 78, -152, 34, 34, patches(31 + s, 80, 80, 40, s * 78 - 40, -192))); piece(l, (q) => q.ball(s * 78, -148, 19, 19, PINK), hex('#6a1f48')); }
    piece(l, (q) => quilt(q, 0, -88, 108, 86, patches(12, 230, 190, 58, -115, -180)));
    piece(l, (q) => { q.fill(-46, -78, 46, -8, (x, y) => { const d = Math.hypot(x / 45, (y + 43) / 34); return d > 1 ? null : lit(CREAM, 0.86 - (y + 60) / 90 - d ** 4 * 0.2); }); }); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; if (i % 2) l.line(Math.cos(a) * 40, -43 + Math.sin(a) * 29, Math.cos(a + 0.16) * 40, -43 + Math.sin(a + 0.16) * 29, THREAD, 1); }
    piece(l, (q) => q.poly([[-15, -70], [15, -70], [10, -58], [0, -51], [-10, -58]], (_x, y) => (y < -65 ? hex('#7a4860') : hex('#3a1828')))); l.line(0, -51, 0, -42, hex('#5c2838'), 2);
    for (const s of [-1, 1]) l.fill(s * 66 - 17, -66, s * 66 + 17, -44, (x, y) => (((x - s * 66) / 16) ** 2 + ((y + 55) / 10) ** 2 <= 1 && (Math.round(x) + Math.round(y)) % 2 === 0 ? PINK[2]! : null));
    // O chapéu de alguém, pequeno demais para ele.
    piece(l, (q) => { q.fill(8, -204, 74, -160, (x, y) => { const u = x - 40 + (y + 164) * -0.2; return (Math.abs(u) < 19 && y < -166) || (Math.abs(u) < 32 && y >= -170 && y < -163) ? lit(CLOTHS[1]!, 0.7 - u / 50) : null; }); }); l.line(24, -173, 59, -173, THREAD, 3);
  }],
  /** Olho de botão: aceso, apagado e pendurado pela linha. */
  olho: [[52, 76, 26, 26], 3, (l, f) => { if (f === 2) { cross(l, 0, 0, 5, INK); l.line(0, 0, 3, 24, SEW, 1); button(l, 4, 32, 14, ramp('#1a1018', '#3a2838', '#5a4456', '#8a7084')); return; } button(l, 0, 0, 17, f ? ramp('#1a1018', '#3a2838', '#5a4456', '#8a7084') : ramp('#2a0c1c', '#5a1c38', '#8c3454', '#d0708a'), f ? INK : hex('#ffd0a0')); l.disc(-6, -7, 3.4, f ? hex('#a898a8') : hex('#ffffff')); }],
  /** A boca bordada: sorriso, meio solta, solta, e o sopro. */
  sorriso: [[92, 52, 46, 16], 4, (l, f) => {
    if (f === 3) { piece(l, (q) => q.ball(0, 8, 9, 10, ramp('#2a0818', '#4a1430', '#6a2444'))); return; }
    const at = (u: number): P => [u * 33, f === 2 ? 9 - Math.cos(u * 1.4) * 3 : 13 * (1 - u * u) - 2], end = f === 0 ? 1 : f === 1 ? 0.15 : -2;
    for (let i = 0; i < 16; i++) { const u = -1 + i / 8, v = u + 0.125; if (u > end) { if (i % 3 === 0) { const [x, y] = at(u); l.disc(x, y, 1.3, hex('#8a5048')); } continue; } l.line(...at(u), ...at(v), THREAD, 3); if (i % 2 === 0) { const [x, y] = at(u); l.line(x, y - 4, x, y + 4, THREAD, 2); } }
    if (f === 1) l.lock(at(0.15)[0], at(0.15)[1], 16, 24, 10, 32, 1.4, PINK, 0); if (f === 2) { l.lock(-30, 6, -36, 20, -28, 31, 1.4, PINK, 0); l.lock(28, 6, 24, 18, 32, 27, 1.4, PINK, 0); }
  }],
  /** Um pedaço de braço, deitado ao longo de x. O jogo enfileira vários na curva do abraço. */
  manga: [[46, 80, 23, 40], 5, (l, f) => { const r = CLOTHS[[0, 3, 5, 4, 1][f]!]!, k = [0, 3, 0, 4, 1][f]!; l.fill(-19, -34, 19, 34, (x, y) => { const e = 33 + Math.sin(x * 0.7) * 1.2; if (Math.abs(y) > e) return null; if (Math.abs(y) > e - 2.4) return INK; if (x < -16.5) return hex('#2a1220'); if (x > -14 && x < -11 && Math.floor(y / 4) % 2 === 0) return SEW; return lit(r, 0.62 - (Math.abs(y) / 34) ** 3 * 0.42 + weave(k, x, y)); }); }],
  /** A pata, vista de cima, apontando para +x: recolhida e com as garras de fora. */
  pata: [[132, 108, 36, 54], 2, (l, f) => {
    if (f) for (const y of [-29, -10, 10, 29]) piece(l, (q) => q.lock(58, y, 80, y * 1.05, 92, y * 0.8, 5, ramp('#6a5a50', '#a89880', '#dccca8', '#fff8e0'), 0.4));
    piece(l, (q) => quilt(q, 26, 0, 44, 44, patches(41, 110, 100, 44, -30, -50))); for (const y of [-27, -9, 9, 27]) piece(l, (q) => q.ball(61 - Math.abs(y) * 0.28, y, 12, 9.4, FUR)); for (const y of [-18, 0, 18]) l.line(46, y, 60, y, hex('#3a1c18'), 2); button(l, 14, 0, 8, BRASS);
  }],
  /** A palma, aberta para um abraço. */
  palma: [[108, 112, 54, 60], 1, (l) => { piece(l, (q) => quilt(q, 0, 0, 44, 44, patches(41, 110, 100, 44, -50, -50))); for (const x of [-31, -11, 11, 31]) piece(l, (q) => { q.ball(x, -38 + Math.abs(x) * 0.3, 11, 12, FUR); }); piece(l, (q) => q.ball(0, 9, 22, 17, PINK), hex('#6a1f48')); for (const x of [-26, -9, 9, 26]) piece(l, (q) => q.ball(x, -20 + Math.abs(x) * 0.35, 7, 7, PINK), hex('#6a1f48')); cross(l, 0, 9, 5, SEW); }],
  /** O laço que amarra as patas: inteiro, puído e solto. */
  laco: [[116, 100, 58, 60], 3, (l, f) => {
    if (f === 2) { piece(l, (q) => { q.lock(-34, 20, -8, 2, 6, 24, 6, PINK, 0.3); q.lock(12, 26, 28, 12, 44, 28, 6, PINK, 0.3); }); return; }
    for (const s of [-1, 1]) { piece(l, (q) => q.lock(s * 4, 2, s * 16, 14, s * (f ? 20 : 26), 34, 7, PINK, 0.3)); piece(l, (q) => { q.poly([[0, -4], [s * 26, -28], [s * 48, -20], [s * 47, 8], [s * 26, 14], [0, 4]], (x, y) => lit(PINK, 0.8 - (y + 8) / 60 - Math.abs(x) / 160)); q.poly([[s * 16, -5], [s * 34, -14], [s * 38, -2], [s * 30, 5]], PINK[0]!); }); }
    piece(l, (q) => q.ball(0, 0, 11, 12, PINK)); if (f) for (const [x, y] of [[-24, -14], [30, 0], [4, 8]] as const) { l.line(x - 5, y - 5, x + 4, y + 6, INK, 2); l.line(x + 4, y + 6, x + 1, y + 13, PINK[3]!, 1); }
  }],
};
export const BEAR_SPRITES: Record<string, PropSprite> = Object.fromEntries(Object.entries(BEAR).map(([id, [[w, h, ax, ay], n, draw]]) => [`urs_${id}`, set(w, h, ax, ay, n, draw, 1)]));
