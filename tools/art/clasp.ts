import { IRON, piece, set } from './foes.ts';
import { type Img, hex, mix, ramp, tone } from './raster.ts';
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
/** Pele macia: muitos tons próximos, sem degrau de sombra, e contorno rosado em vez de escuro. */
const SOFT = ramp('#dc9478', '#e9a688', '#f2b698', '#f8c5a8', '#fcd3b8', '#ffdfc8', '#ffead9'), SOFT_INK = hex('#a4523f'), BLUSH = hex('#ff8a74'), NAIL = ramp('#d8503c', '#f4745a', '#ff9a80', '#ffd9c8');
/** Volume macio: uma cadeia de pontos com raio, sombreada como uma peça só, sem emenda nas juntas. A ponta cora aos poucos. */
export function plump(l: Img, pts: readonly (readonly [number, number, number])[], blush = false, ink: typeof SOFT_INK | null = SOFT_INK): void {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), m = Math.max(...pts.map((p) => p[2])) + 1, [tx, ty, tr] = pts.at(-1)!;
  piece(l, (q) => q.fill(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m, (x, y) => {
    let sum = 0, v = 0, inside = false;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay, ar] = pts[i - 1]!, [bx, by, br] = pts[i]!, dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const r = ar + (br - ar) * t, px = (x - ax - dx * t) / r, py = (y - ay - dy * t) / r, k = px * px + py * py; if (k <= 1) inside = true;
      const w = Math.exp(-5 * k); sum += w; v += w * (0.66 - px * 0.18 - py * 0.36);
    }
    if (!inside) return null;
    const c = tone(SOFT, v / sum, 0, 0, 0), near = blush ? Math.max(0, 1 - Math.hypot(x - tx, y - ty) / (tr * 2.1)) : 0;
    return mix(c, BLUSH, Math.round(near * 5) / 5 * 0.5);
  }), ink);
}
/** Dedo dela: curto e gordinho, com a ponta redonda e corada e a unha pequena. */
export function dedinho(l: Img, pts: readonly P[], r: number): void {
  const n = pts.length - 1, [x1, y1] = pts[n]!, [x0, y0] = pts[n - 1]!, d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d;
  plump(l, pts.map(([x, y], i) => [x, y, r * (1 - (i / n) * 0.12)] as const), true);
  l.limb(x1 + ux * r * 0.1, y1 + uy * r * 0.1, x1 + ux * r * 0.4, y1 + uy * r * 0.4, r * 0.4, r * 0.36, NAIL, 0.1);
}
function hers(l: Img, f: number): void {
  plump(l, [[90, 5, 7.6], [46, 2.5, 6], [41, 2, 6.2]]); plump(l, [[42, 2, 6], [34, 1.6, 9.4], [25, 1, 12.4], [17, 0.4, 11]]); // o punho fino e a palma gordinha
  plump(l, [[39, 1.8, 5.4], [36, 1.8, 6.4]], false, null); piece(l, (q) => q.line(40, -2.4, 41.4, 3.4, SOFT[1]!), null); // a dobrinha do pulso
  if (!f) for (const [y, x, up] of [[7, -1.5, 1.6], [2.4, -5.5, 0.2], [-2.2, -6, -1.4], [-6.6, -2, -3]] as const) dedinho(l, [[13, y], [5, y + up * 0.4], [x, y + up]], 3.7);
  sleeve(l, 1, 52, CREAM, GOLD, WARM, 14);
}
/** O polegar dela nasce de uma almofada gorda, que cobre as pontas dos dedos dele e some no pulso, sem linha entre os dois. */
function herThumb(l: Img, pts: readonly P[]): void {
  const [[mx, my], [kx, ky], [tx, ty]] = pts as [P, P, P], d = Math.hypot(tx - kx, ty - ky), ux = (tx - kx) / d, uy = (ty - ky) / d;
  plump(l, [[mx + 5, my + 3, 6.6], [mx, my, 8.2], [(mx + kx) / 2, (my + ky) / 2 - 0.4, 6.2], [kx, ky, 4.5], [tx, ty, 3.9]], true);
  l.limb(tx + ux * 0.4, ty + uy * 0.4, tx + ux * 1.6, ty + uy * 1.6, 1.6, 1.4, NAIL, 0.1);
  plump(l, [[mx + 4, my + 3, 5.6], [mx + 10, my + 4.6, 5]], false, null);
}
function herGrip(l: Img, f: number): void {
  if (f === 0) { herThumb(l, [[29, -2], [21, -12], [14, -19]]); return; }
  herThumb(l, f === 1 ? [[31, -3], [20, -12.5], [10, -12]] : [[31, -3], [21, -11.5], [13.5, -12.5]]);
  if (f === 1) for (const [x, y, r] of [[3, 14, 3], [-3, 11.6, 3.3], [-9.2, 11.2, 3.4], [-15.2, 12.8, 3.3]] as const) dedinho(l, [[x + 2.6, 19.8], [x + 1.2, 17], [x - 0.6, y]], r);
}
/** O braço da Ignara em volta de quem ela abraça: passa pela frente e segura do outro lado. A âncora é o pé da pessoa abraçada. */
function hug(l: Img): void {
  piece(l, (q) => { q.limb(-29, -26, -14, -18, 4.6, 4.8, CREAM); q.limb(-14, -18, 1, -21, 4.8, 5.2, CREAM, 0.1); }, WARM); piece(l, (q) => q.limb(1.5, -24.5, 2.5, -17.5, 1.6, 1.6, GOLD), WARM);
  piece(l, (q) => q.ball(7, -21.4, 4, 3.6, SKIN), WARM); for (const y of [-23.6, -21.2, -18.8]) piece(l, (q) => q.limb(8, y, 11.4, y + 0.3, 1.5, 1.2, SKIN), WARM);
}
export const CLASP_POSTERS: Record<string, PropSprite> = { abraco: set(56, 32, 38, 34, 1, hug, 2), aperto_dela: set(156, 76, 32, 36, 2, hers, 3), aperto_dele: set(178, 76, 130, 36, 2, his, 3), aperto_dela_dedos: set(84, 72, 44, 40, 3, herGrip, 3) };
