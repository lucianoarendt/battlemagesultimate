export const TAU = Math.PI * 2;
/** Passos de ângulo usados na rede e na mira (0..AIM_STEPS-1). */
export const AIM_STEPS = 1024;

/** Quantiza para 2 casas: mantém o estado curto em JSON e estável entre motores JS. */
export const q = (v: number): number => Math.round(v * 100) / 100;
export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const dist2 = (ax: number, ay: number, bx: number, by: number): number => (ax - bx) ** 2 + (ay - by) ** 2;
export const dist = (ax: number, ay: number, bx: number, by: number): number => Math.sqrt(dist2(ax, ay, bx, by));

export const aimToRad = (a: number): number => (a / AIM_STEPS) * TAU;
export const radToAim = (r: number): number => ((Math.round((r / TAU) * AIM_STEPS) % AIM_STEPS) + AIM_STEPS) % AIM_STEPS;

/** Menor diferença com sinal entre dois ângulos, em (-PI, PI]. */
export function angleDiff(to: number, from: number): number {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d <= -Math.PI) d += TAU;
  return d;
}

/** Distância ao quadrado de um ponto a um segmento. */
export function segDist2(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : clamp(((px - ax) * dx + (py - ay) * dy) / len, 0, 1);
  return dist2(px, py, ax + dx * t, ay + dy * t);
}
