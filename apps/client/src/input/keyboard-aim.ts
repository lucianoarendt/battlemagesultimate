import { Btn, angleDiff } from '@bm/sim';
import { type Aimer, sighted } from '../game/session.ts';

/** Sem mouse, mira para onde anda e gruda no rival se ele estiver mais ou menos nessa direção. */
const ASSIST = 0.95;
export function keyboardAim(b: number, last: number, a: Aimer): { angle: number; dist: number } {
  const dx = (b & Btn.Right ? 1 : 0) - (b & Btn.Left ? 1 : 0), dy = (b & Btn.Down ? 1 : 0) - (b & Btn.Up ? 1 : 0);
  const facing = dx || dy ? Math.atan2(dy, dx) : last;
  const { me } = a, foe = sighted(a, facing);
  if (!foe) return { angle: facing, dist: 180 };
  const to = Math.atan2(foe.y - me.y, foe.x - me.x), dist = Math.hypot(foe.x - me.x, foe.y - me.y);
  const cone = dist < 120 ? Math.PI : ASSIST;
  return Math.abs(angleDiff(to, facing)) < cone ? { angle: to, dist } : { angle: facing, dist: 180 };
}
