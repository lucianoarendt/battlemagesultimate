import type { Dir, Pose } from './pose.ts';

/** Giro do corpo a partir da frente, para a direita da tela. As direções da esquerda são espelhadas pelo cliente. */
export const YAW: Record<Dir, number> = { down: 0, front: Math.PI / 4, side: Math.PI / 2, rear: (Math.PI * 3) / 4, up: Math.PI };
/** Entre uma direção do corpo e a outra, o braço e o cajado ainda param em três ângulos. */
export const AIM_OFFSETS = [-1, 0, 1] as const;
export const AIM_STEP = Math.PI / 12;

export interface Hold { hx: number; hy: number; /** Ângulo do cajado na tela e quanto dele se vê: apontado para a câmera, encurta. */ ang: number; len: number; butt: number }
/** Mão e cajado apontados para `p.aim`; sem mira (retratos, derrota, vitória), vale a pose em pé. */
export function hold(p: Pose, std: { hx: number; hy: number }, sx: number, sy: number, reach: number, clear: number, size: readonly [number, number]): Hold {
  const [up, head] = size;
  if (p.aim === null) return fit({ ...std, ang: p.staff, len: 1, butt: 99 }, p.fall > 0.3 ? up : 0, head);
  const c = Math.cos(p.aim), vx = Math.sin(p.aim), vy = c * 0.6 - 0.17, out = Math.max(0, -c);
  return fit({
    hx: sx + vx * (reach + p.reach) + out * clear, hy: Math.min(-5, sy + 3 + c * 3 + Math.max(0, c) * p.reach * 0.4 - out * p.reach * 0.5 - p.up * 0.4),
    ang: Math.atan2(vx, -vy) + (p.anim === 'cast' || p.anim === 'walk' || p.anim === 'strafe' ? p.staff * 0.3 : 0), len: Math.hypot(vx, vy), butt: 7,
  }, up, head);
}
/** Recolhe a mão e o cajado até a cabeça dele caber no quadro. `up`: comprimento acima da mão; `head`: o que a ponta ocupa. */
function fit(h: Hold, up: number, head: number): Hold {
  const out = Math.abs(Math.sin(h.ang)), over = (): number => h.hx + out * (up * h.len + head) - 46;
  if (!up || over() <= 0) return h;
  h.hx -= Math.min(6, over() * 0.6);
  if (over() > 0 && out > 0.2) h.len = Math.max(0.25, h.len - over() / (out * up));
  return h;
}
/** Para onde um pé vai no passo: na direção do corpo ou, de lado, atravessado a ele. */
export function stride(dir: Dir, p: Pose): [number, number] {
  const y = YAW[dir]; return p.anim === 'strafe' ? [Math.cos(y), -Math.sin(y) * 0.5] : [Math.sin(y), Math.cos(y) * 0.5];
}
