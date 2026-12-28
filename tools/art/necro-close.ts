import { piece } from './foes.ts';
import { type Img, hex, ramp } from './raster.ts';

/** O Necromante de perto, do peito para cima: a gola em lâminas numa folha e a cabeça em outra, com a mesma âncora na base do pescoço. */
const COAT = ramp('#1c0509', '#3f0c13', '#6b151c', '#96262a'), LEATHER = ramp('#07060b', '#100e17', '#1c1926', '#2c2839'), PLATE = ramp('#0b0a10', '#1d1a25', '#37323f', '#6a6272');
const BONE = ramp('#5f544f', '#a39686', '#dccfb8', '#fff6e2'), SKIN = ramp('#6f5a63', '#b6a0a2', '#ead9d2', '#ffffff'), HAIR = ramp('#0c0608', '#1e1012', '#35201d', '#6d4335'), TRIM = hex('#c2302f'), CREASE = hex('#3a2a33');
type V = readonly [number, number];

/** O corpo e a gola. 0: a lâmina da direita caída. 1: as duas de pé. */
export function collar(l: Img, f: number): void {
  piece(l, (q) => q.poly([[-88, 90], [-84, 34], [-34, 8], [34, 8], [84, 34], [88, 90]], (x, y) => COAT[Math.abs(x) > 62 ? 1 : x < -20 && y < 60 ? 3 : 2]!));
  piece(l, (q) => { q.poly([[-24, 6], [24, 6], [15, 90], [-15, 90]], (x) => LEATHER[x < -4 ? 3 : 2]!); }); for (const s of [-1, 1]) l.line(s * 25, 8, s * 16, 90, TRIM, 2); for (const y of [34, 52, 70]) { l.line(-13, y, 13, y, BONE[1]!, 2); l.rect(-3, y - 2, 6, 5, BONE[2]!); l.rect(-1, y, 2, 1, BONE[0]!); }
  for (const s of [-1, 1]) { // ombreiras, com os espinhos de osso
    for (const [x, tx, ty] of [[70, 74, -6], [90, 104, 2]] as const) piece(l, (q) => q.poly([[s * (x - 7), 24], [s * tx, ty], [s * (x + 7), 24]], (px) => BONE[px * s < x ? 2 : 1]!));
    piece(l, (q) => { q.ball(s * 86, 40, 29, 21, PLATE, s < 0 ? 0.2 : -0.2); }); l.line(s * 64, 48, s * 108, 50, PLATE[0]!, 1);
  }
  piece(l, (q) => q.poly([[-12, -16], [12, -16], [14, 10], [0, 18], [-14, 10]], (x, y) => SKIN[y < 6 || x > 4 ? 0 : 1]!)); // o pescoço, curto e na sombra do queixo
  for (const s of [-1, 1]) {
    const bent = s > 0 && !f, blade: V[] = bent ? [[s * 9, 24], [s * 26, 0], [s * 62, -4], [s * 92, 22], [s * 60, 18], [s * 42, 34]] : [[s * 7, 26], [s * 24, -4], [s * 76, -58], [s * 68, -8], [s * 46, 32]];
    piece(l, (q) => { q.poly(blade, (x, y) => COAT[bent ? (y < 4 ? 3 : 2) : Math.abs(x) + y * 0.42 > 55 ? 3 : 2]!); if (bent) q.line(s * 30, 5, s * 80, 16, COAT[0]!); else q.line(s * 25, 2, s * 71, -49, COAT[0]!); });
  }
}
/** Uma mecha dura, que começa larga e termina em ponta: escura de um lado, com um fio de luz do outro. */
function tuft(dst: Img, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number): void {
  const at = (t: number, off: number): V => {
    const u = 1 - t, x = u * u * x0 + 2 * t * u * cx + t * t * x1, y = u * u * y0 + 2 * t * u * cy + t * t * y1, dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy), n = Math.hypot(dx, dy) || 1;
    const half = w * (1 - t ** 1.5) * off; return [x - (dy / n) * half, y + (dx / n) * half];
  }, T = Array.from({ length: 13 }, (_, i) => i / 12), strip = (a: number, b: number, from = 0, to = 12): V[] => [...T.slice(from, to + 1).map((t) => at(t, a)), ...T.slice(from, to + 1).reverse().map((t) => at(t, b))];
  const lit = y1 > y0 ? 1 : -1; // a luz vem da esquerda, para cima ou para baixo
  piece(dst, (q) => { q.poly(strip(-1, 1), HAIR[1]!); q.poly(strip(lit * 0.95, lit * -0.1), HAIR[2]!); q.poly(strip(lit * 0.7, lit * 0.36, 2, 7), HAIR[3]!); }, HAIR[0]!);
}

/** A cabeça. 0: olha para a frente. 1: olha para a mão que chega pela direita. 2: pisca. */
export function head(l: Img, f: number): void {
  const lock = (q: Img, ...a: readonly [number, number, number, number, number, number, number]): void => tuft(q, ...a);
  piece(l, (q) => { for (const s of [-1, 1]) { lock(q, s * 24, -44, s * 38, -20, s * 35, 4, 11); lock(q, s * 18, -44, s * 30, -18, s * 24, 8, 9); } }); // o cabelo que cai atrás
  const look = f === 1 ? 2.4 : 0;
  piece(l, (q) => { // o rosto anguloso, com a bochecha funda
    q.poly([[-27, -58], [27, -58], [27.5, -30], [25, -20], [8, 3], [0, 5], [-8, 3], [-25, -20], [-27.5, -30]], (x, y) => SKIN[y < -39 + Math.abs(x) * 0.1 ? 1 : x > 13 + (y + 20) * -0.35 ? 1 : 2]!);
    for (const s of [-1, 1]) q.poly([[s * 25, -23], [s * 17, -15], [s * 11, -2], [s * 17, -9]], SKIN[s < 0 ? 1 : 0]!);
  }, CREASE);
  // nariz e boca
  l.line(3 + look * 0.4, -30, 5 + look * 0.4, -18, SKIN[1]!, 1); l.line(5 + look * 0.4, -18, -1 + look * 0.4, -16, SKIN[0]!, 1); l.line(-9, -8.5, 8, -8.5, CREASE, 1); l.line(8, -8.5, 10, -7, CREASE, 1); l.line(-3, -4, 4, -4, SKIN[1]!, 1);
  // o olho que o cabelo deixa ver
  if (f === 2) { l.line(6, -30, 20, -31, CREASE, 2); l.line(8, -28, 18, -28.6, SKIN[0]!, 1); }
  else {
    piece(l, (q) => q.poly([[5, -31], [9, -36], [18, -36.6], [22, -34], [17, -28.6], [9, -28.4]], hex('#2a0308')), null); const x = 13 + look, y = -32 + (f === 1 ? 1 : 0);
    l.disc(x, y, 5.4, [255, 42, 42, 60]); l.disc(x, y, 3.2, hex('#ff2a2a')); l.disc(x, y, 1.3, hex('#5a0608')); l.disc(x - 1.2, y - 1.3, 0.9, hex('#ffe0c8'));
  }
  l.poly([[3, -35], [9, -39.4], [23, -40.4], [24, -37.6], [10, -36.4]], HAIR[0]!); // a sobrancelha, baixa
  piece(l, (q) => { // o topo, as pontas para cima e a franja que esconde o outro olho
    q.fill(-34, -84, 34, -38, (x, y) => { const u = x / 32, v = (y + 45) / 35; return u * u + v * v > 1 || y > -52 + Math.abs(u) ** 2 * 10 ? null : HAIR[v < -0.45 && u < 0.1 && u > -0.6 ? 2 : 1]!; });
    for (const [a, b, c, d, e, g, w] of [[-20, -62, -46, -70, -58, -66, 9], [-15, -68, -34, -88, -42, -100, 10], [0, -72, -4, -96, -8, -112, 10], [13, -70, 22, -92, 28, -106, 10], [22, -62, 42, -74, 54, -72, 9]] as const) lock(q, a, b, c, d, e, g, w);
    for (const [a, b, c, d, e, g, w] of [[-22, -62, -36, -40, -33, -14, 11], [-14, -70, -26, -44, -21, -8, 13], [-6, -74, -16, -48, -9, -14, 12], [4, -74, 0, -54, 1, -36, 9], [14, -72, 24, -56, 21, -42, 9], [22, -64, 35, -44, 32, -14, 9]] as const) lock(q, a, b, c, d, e, g, w);
  });
}
