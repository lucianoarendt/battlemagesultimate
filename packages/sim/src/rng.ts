/** mulberry32: o estado é um inteiro de 32 bits guardado dentro do MatchState. */
export interface RngHolder { rng: number }

export function rand(h: RngHolder): number {
  h.rng = (h.rng + 0x6d2b79f5) | 0;
  let t = h.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const randInt = (h: RngHolder, n: number): number => Math.floor(rand(h) * n);
export const randRange = (h: RngHolder, lo: number, hi: number): number => lo + rand(h) * (hi - lo);
