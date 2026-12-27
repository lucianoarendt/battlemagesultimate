import { type Input, angleDiff, clamp, radToAim } from '@bm/sim';
import { type Aimer, sighted } from '../game/session.ts';
import { keyboardAim } from './keyboard-aim.ts';

/** Zona morta redonda: o que sobra depois dela volta a ir de 0 a 1, com começo suave. */
export function shape(x: number, y: number, dead: number): { angle: number; mag: number } | null {
  const r = Math.hypot(x, y);
  if (r <= dead) return null;
  const t = Math.min(1, (r - dead) / (0.95 - dead));
  return { angle: Math.atan2(y, x), mag: t ** 1.4 };
}

const EIGHTH = Math.PI / 4;
/** O jogo anda em oito direções, em velocidade cheia. A folga nas fronteiras evita tremer entre duas. */
export function octant(angle: number, prev: number | null): number {
  if (prev !== null && Math.abs(angleDiff(angle, prev * EIGHTH)) < EIGHTH / 2 + 0.12) return prev;
  return ((Math.round(angle / EIGHTH) % 8) + 8) % 8;
}
/** Direita, baixo-direita, baixo... nos bits de `Btn`. */
export const OCTANT_BITS = [8, 10, 2, 6, 4, 5, 1, 9] as const;

/** O que um controle diz num tick. */
export interface PadRead { b: number; /** Botão de trocar de mago, só na história. */ swap?: boolean; move: { angle: number; mag: number } | null; aim: { angle: number; mag: number } | null; lock: boolean; hasAim: boolean }

export const RANGE = 340, NEAR = 50, HOLD = 36, CONE = 0.2, PULL = 0.5;
/**
 * Mira do controle, uma por jogador. O analógico direito manda; solto, a mira fica mais 1,2 s onde estava (dá tempo de apertar um botão) e depois segue o passo.
 * A ajuda é leve: perto do rival, puxa no máximo uma fração do que falta. Quem não tem analógico direito mira como quem joga só no teclado.
 */
export function padAim(start: number): (r: PadRead, a: Aimer, assist: boolean) => Input {
  let angle = start, dist = 180, hold = 0;
  return (r, a, assist) => {
    const target = sighted(a, r.aim?.angle ?? angle), seen = !!target, foe = target ?? a.foe, to = Math.atan2(foe.y - a.me.y, foe.x - a.me.x), far = Math.hypot(foe.x - a.me.x, foe.y - a.me.y);
    const out = (at: number, d: number): Input => ({ b: r.b, a: radToAim(at), d: Math.round(clamp(d, 0, 640)) });
    if (r.lock) return out(angle, dist);
    if (!r.hasAim) {
      const facing = r.move?.angle ?? angle;
      if (assist && seen) { const k = keyboardAim(r.b, facing, a); angle = k.angle; dist = k.dist; } else { angle = facing; dist = 180; }
      return out(angle, dist);
    }
    if (r.aim) { angle = r.aim.angle; hold = HOLD; } else if (hold > 0) hold--; else if (r.move) angle = r.move.angle;
    const off = angleDiff(to, angle), near = assist && seen && Math.abs(off) < CONE;
    // Inclinação pela metade escolhe a distância; no fim do curso, vai até o rival que estiver na mira, ou ao alcance máximo.
    if (r.aim) dist = r.aim.mag < 0.92 ? NEAR + (RANGE - NEAR) * (r.aim.mag / 0.92) : near ? far : RANGE; else if (hold === 0) dist = near ? far : 180;
    return out(near ? angle + off * PULL * (1 - Math.abs(off) / CONE) : angle, dist);
  };
}
