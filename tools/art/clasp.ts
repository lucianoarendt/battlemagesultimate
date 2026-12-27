import { IRON, piece, set } from './foes.ts';
import { type Img, hex, ramp } from './raster.ts';
import type { PropSprite } from './props.ts';

/**
 * Aperto de mãos em close: duas mãos direitas. A dele vem da esquerda e mostra o dorso; a dela vem da direita, atrás, com a palma contra a dele.
 * De trás para a frente: `aperto_dela` (braço e palma), `aperto_dele` (polegar, dorso e dedos, que somem por baixo da mão dela)
 * e `aperto_dela_dedos` (o polegar dela por cima e as pontas dos dedos dando a volta). Quadros: 0 abertas, 1 apertadas, 2 a dela sem força.
 */
const GLOVE = ramp('#121118', '#24232e', '#3b3a48', '#5a5a6c'), ROBE = ramp('#2a0a10', '#541420', '#8a2030', '#b8384a'), CREAM = ramp('#b9824a', '#f0c98e', '#fff0cf', '#ffffff'), SKIN = ramp('#8a4a34', '#d08d66', '#f3bd93', '#ffe2c4'), GOLD = ramp('#4a2c10', '#a86a24', '#e0ac48', '#ffe9a0'), WARM = hex('#5a2a1c');
type P = readonly [number, number];
const dedo = (l: Img, pts: readonly P[], r: number, c: typeof SKIN, ink?: ReturnType<typeof hex>): void => piece(l, (q) => { for (let i = 1; i < pts.length; i++) q.limb(...pts[i - 1]!, ...pts[i]!, r * (1 - (i - 1) * 0.1), r * (1 - i * 0.1), c); }, ink);

/** Manga que termina numa boca curva, por cima do punho: `s` é o lado de onde o braço vem. */
function sleeve(l: Img, s: 1 | -1, mouth: number, c: typeof SKIN, hem: typeof SKIN, ink?: ReturnType<typeof hex>, wide = 21): void {
  const edge = (y: number): number => mouth - 7 * (1 - ((y - 5) / 24) ** 2), half = (d: number): number => wide + (d - mouth) * 0.1; // `d` é a distância até o centro do aperto
  piece(l, (q) => q.fill(-140, -40, 140, 50, (x, y) => { const d = x * s; if (d < edge(y) || Math.abs(y - 5 - (d - mouth) * 0.06) > half(d)) return null; const v = (y - 5) / half(d); if (d < edge(y) + 6) return hem[v < -0.5 ? 3 : v < 0.35 ? 2 : 1]!; const fold = Math.abs(v - 0.3 + (d - mouth) * 0.003) < 0.035 || Math.abs(v + 0.35 - (d - mouth) * 0.002) < 0.03; return c[fold ? 0 : v < -0.45 ? 3 : v < 0.45 ? 2 : 1]!; }), ink);
}
function his(l: Img, f: number): void {
  const shut = f > 0;
  dedo(l, shut ? [[-16, -10], [0, -20], [15, -18]] : [[-16, -10], [-4, -24], [8, -29]], 5.4, GLOVE);
  piece(l, (q) => { q.limb(-84, 7, -34, 3, 13, 11.5, GLOVE); q.ball(-14, 1, 23, 16.5, GLOVE); });
  for (const [i, [x, y]] of ([[5, 12], [8, 5.6], [8.5, -1.4], [6, -8.4]] as const).entries()) dedo(l, shut ? [[x - 10, y - 1], [x + 9 + i * 2.6, y + 1.5], [x + 14 + i * 4.4, Math.min(19, y + 12 - i * 0.4)]] : [[x - 10, y - 1], [x + 12, y - 0.4], [x + 24 + (i % 3) * 3, y + 1.4]], 4.6, GLOVE);
  for (const [x, y] of [[4, 12], [7, 5.6], [7.5, -1.4], [5, -8.4]] as const) { piece(l, (q) => q.ball(x, y, 4.8, 3.9, IRON)); l.rect(x - 2, y - 2, 2, 1, IRON[4]!); } // os nós de ferro
  piece(l, (q) => { q.poly([[-31, -9], [-6, -10], [-3, 2], [-7, 11], [-31, 12]], (_, y) => IRON[y < -5 ? 3 : y < 5 ? 2 : 1]!); q.line(-30, -8, -7, -9, IRON[4]!); for (const y of [-4, 7]) q.disc(-26, y, 1.5, GOLD[2]!); }); // a placa do dorso
  piece(l, (q) => q.poly([[-62, -9], [-40, -9], [-37, 3], [-40, 15], [-62, 17]], (_, y) => IRON[y < -3 ? 3 : y < 8 ? 2 : 1]!)); sleeve(l, -1, 52, ROBE, ramp('#1c0508', '#3a0c14', '#641826', '#8a2838'));
}
const NAIL = ramp('#8a1c1c', '#d8452e', '#ff7a4a', '#ffd0a8');
/** Dedo dela: longo, afilado na ponta e com a unha pintada. `r` na base. */
function dedinho(l: Img, pts: readonly P[], r: number, nail = true): void {
  const n = pts.length - 1, [x1, y1] = pts[n]!, [x0, y0] = pts[n - 1]!, d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d;
  piece(l, (q) => { for (let i = 1; i <= n; i++) q.limb(...pts[i - 1]!, ...pts[i]!, r * (1 - ((i - 1) / n) * 0.4), r * (1 - (i / n) * 0.4), SKIN); }, WARM);
  if (nail) { l.limb(x1 - ux * 0.6, y1 - uy * 0.6, x1 + ux * 1.7, y1 + uy * 1.7, 1.7, 1.1, NAIL); l.rect(x1 - 1, y1 - 1, 1, 1, NAIL[3]!); }
}
function hers(l: Img, f: number): void {
  piece(l, (q) => { q.limb(90, 6, 40, 3, 8.6, 6.2, SKIN); q.limb(42, 3, 28, 1, 6.2, 8.6, SKIN); q.ball(16, 0, 17, 11.5, SKIN); }, WARM);
  if (!f) for (const [y, x, up] of [[7, -14, 1.5], [2.4, -22, 0], [-2.2, -23, -1.4], [-6.6, -17, -3]] as const) dedinho(l, [[7, y], [-6, y + up * 0.4], [x, y + up]], 3.5);
  piece(l, (q) => q.line(24, 4, 31, -3, SKIN[1]!, 1), null); sleeve(l, 1, 52, CREAM, GOLD, WARM, 16);
}
function herGrip(l: Img, f: number): void {
  if (f === 0) { dedinho(l, [[24, -7], [15, -18], [6, -25]], 4); return; }
  dedinho(l, f === 1 ? [[25, -7], [11, -17], [-8, -13]] : [[25, -7], [13, -15], [0, -17]], 4.1);
  if (f === 1) for (const [x, y] of [[-3, 6.5], [-10.5, 5], [-18, 5], [-25, 7]] as const) dedinho(l, [[x + 3, 20], [x + 0.6, 14], [x - 1.5, y]], 3.5);
}
/** O braço da Ignara em volta de quem ela abraça: passa pela frente e segura do outro lado. A âncora é o pé da pessoa abraçada. */
function hug(l: Img): void {
  piece(l, (q) => { q.limb(-29, -26, -14, -18, 4.6, 4.8, CREAM); q.limb(-14, -18, 1, -21, 4.8, 5.2, CREAM, 0.1); }, WARM); piece(l, (q) => q.limb(1.5, -24.5, 2.5, -17.5, 1.6, 1.6, GOLD), WARM);
  piece(l, (q) => q.ball(7, -21.4, 4, 3.6, SKIN), WARM); for (const y of [-23.6, -21.2, -18.8]) piece(l, (q) => q.limb(8, y, 11.4, y + 0.3, 1.5, 1.2, SKIN), WARM);
}
export const CLASP_POSTERS: Record<string, PropSprite> = { abraco: set(56, 32, 38, 34, 1, hug, 2), aperto_dela: set(156, 76, 32, 36, 2, hers, 3), aperto_dele: set(178, 76, 130, 36, 2, his, 3), aperto_dela_dedos: set(84, 72, 44, 40, 3, herGrip, 3) };
