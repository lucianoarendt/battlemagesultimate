import { Btn, StoryBtn, TICK_RATE, secs } from '../../constants.ts';
import { WISP, WISP_SPARK } from '../../content/story/vela.ts';
import { AIM_STEPS, TAU, clamp, dist2, q } from '../../math.ts';
import type { Input } from '../../state.ts';
import type { Ctx } from '../ctx.ts';
import { shootProjectile } from '../spawn.ts';
import { applyStatus } from '../status.ts';

/**
 * A Vela: o que a segunda pessoa conduz enquanto há um mago só em campo. Voa por cima de tudo, ninguém a acerta e
 * ela não abre salas nem escolhe relíquias. Existe só enquanto alguém a segura.
 */
export function stepWisp(c: Ctx, i: Readonly<Input>): void {
  const st = c.s.story!, hero = c.s.mages[0];
  if (st.duo || !(i.b & StoryBtn.Here)) { delete st.wisp; return; }
  if (!st.wisp) { st.wisp = { x: q(clamp(hero.x - 34, 0, c.map.w)), y: q(hero.y - 20), vx: 0, vy: 0, a: hero.aim, spark: 0, guard: 0 }; c.ev.push({ k: 'story', e: 'wisp', v: 0 }); }
  const w = st.wisp;
  let dx = (i.b & Btn.Right ? 1 : 0) - (i.b & Btn.Left ? 1 : 0), dy = (i.b & Btn.Down ? 1 : 0) - (i.b & Btn.Up ? 1 : 0);
  if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
  w.vx = q(w.vx + (dx * WISP.speed - w.vx) * WISP.glide); w.vy = q(w.vy + (dy * WISP.speed - w.vy) * WISP.glide);
  // Nunca sai da tela de quem conduz o herói: quando ele anda, ela vem junto.
  w.x = q(clamp(clamp(w.x + w.vx / TICK_RATE, hero.x - WISP.reach.x, hero.x + WISP.reach.x), 0, c.map.w));
  w.y = q(clamp(clamp(w.y + w.vy / TICK_RATE, hero.y - WISP.reach.y, hero.y + WISP.reach.y), 0, c.map.h));
  w.a = i.a; if (w.spark > 0) w.spark--; if (w.guard > 0) w.guard--;
  if (hero.dead) return;
  if (i.b & Btn.Basic && !w.spark) { w.spark = secs(WISP.spark); shootProjectile(c, WISP_SPARK, 1, w.x, w.y, (w.a / AIM_STEPS) * TAU); }
  if (i.b & (Btn.Skill1 | Btn.Skill2 | Btn.Move | Btn.Ult) && !w.guard && wispNear(w, hero)) {
    w.guard = secs(WISP.guard); applyStatus(c, 0, WISP.shield); c.ev.push({ k: 'story', e: 'wisp', v: 1 });
  }
}
/** Perto o bastante para amparar o herói. */
export const wispNear = (w: { x: number; y: number }, m: { x: number; y: number }): boolean => dist2(w.x, w.y, m.x, m.y) < WISP.near ** 2;
