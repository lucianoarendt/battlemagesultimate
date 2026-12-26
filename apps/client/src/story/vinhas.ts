import { type Cine, mixn, rnd } from '../ui/cine.ts';

/** Verde das almas da mata. */
export const SOULS = ['#ffffff', '#c8ffe2', '#6fe0b0'];
/** Uma vinha que cresce de um ponto a outro, com folhas. */
export function vine(s: Cine, x0: number, y0: number, x1: number, y1: number, k: number, seed: number, w = 7): void {
  if (k <= 0) return; const n = 60, bx = (rnd(seed) - 0.5) * 130, by = (rnd(seed + 9) - 0.5) * 110;
  for (const [grow, c] of [[2.4, '#10240f'], [0, '#3f7a2e'], [-3, '#94c858']] as const) for (let i = 0; i <= n * k; i++) { const q = i / n, m = 4 * q * (1 - q), x = mixn(x0, x1, q) + bx * m + Math.sin(q * 11 + seed) * 6, y = mixn(y0, y1, q) + by * m, r = w * (1 - q * 0.6 / Math.max(k, 0.2)) + grow; if (r > 1) s.dot(x + (grow < 0 ? -1 : 0), y + (grow < 0 ? -2 : 0), r, c); if (grow < 0 && i % 9 === 4) { s.dot(x + (i % 2 ? 7 : -7), y - 3, 6, '#51aa4c'); s.dot(x + (i % 2 ? 9 : -9), y - 5, 4, '#b4e68c'); } }
}
