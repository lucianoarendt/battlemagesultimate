import type { Img, Ramp } from './raster.ts';

type P = readonly [number, number];
/**
 * Punho fechado em volta de um cabo: a palma atrás, quatro dedos que atravessam o cabo e o polegar.
 * Desenhe o objeto antes e chame isto depois, com o mesmo ponto e ângulo do cabo: é o que faz a mão segurar.
 * `ang`: direção do cabo, para cima dele. `from`: o cotovelo, de onde vem o braço. `r`: meia altura do punho.
 */
export function fist(q: Img, x: number, y: number, ang: number, from: P, r: number, ramp: Ramp): void {
  const ux = Math.cos(ang), uy = Math.sin(ang), side = (from[0] - x) * -uy + (from[1] - y) * ux < 0 ? -1 : 1;
  const at = (along: number, across: number): P => [x + (ux * along - uy * side * across) * r, y + (uy * along + ux * side * across) * r];
  if (q.s === 1 && r < 3.4) { q.limb(...at(-0.4, 0.15), ...at(0.4, 0.15), r * 0.9, r * 0.9, ramp, 0.06); return; }
  q.limb(...at(-0.45, 0.4), ...at(0.45, 0.4), r * 0.78, r * 0.78, ramp, -0.08);
  const gap = [ramp[0]!, ramp[0]!];
  const digit = (a: P, b: P, w: number): void => { q.limb(...a, ...b, w * r + 0.34, w * r + 0.34, gap); q.limb(...a, ...b, w * r, w * r * 0.9, ramp, 0.12); };
  for (let i = 0; i < 4; i++) digit(at(-0.84 + i * 0.54, 0.42), at(-0.84 + i * 0.54, -[0.52, 0.72, 0.78, 0.64][i]!), 0.24);
  digit(at(1.06, 0.6), at(0.72, -0.2), 0.25);
}
/** Onde a manga termina para o punho aparecer: um passo antes da mão, no caminho do cotovelo. */
export function wrist(x: number, y: number, from: P, back: number): P { const d = Math.hypot(from[0] - x, from[1] - y) || 1, k = Math.min(0.8, back / d); return [x + (from[0] - x) * k, y + (from[1] - y) * k]; }
