import { TICK_RATE, secs } from '../constants.ts';
import { SUMMONS, WALLS, spec } from '../content/registry.ts';
import { TAU, dist2, q } from '../math.ts';
import type { Summon } from '../state.ts';
import { moveBody, touchesMage } from './collision.ts';
import { type Ctx, other, targetable } from './ctx.ts';
import { hurtMage } from './damage.ts';
import { addZone, shootProjectile } from './spawn.ts';
import { applyStatus, hasStatus } from './status.ts';

/** Invocações e muralhas: tudo que tem vida própria e não é mago. */
export function stepMinions(c: Ctx): void {
  c.s.sums = c.s.sums.filter((sm) => stepSummon(c, sm));
  c.s.walls = c.s.walls.filter((w) => {
    const sp = spec(WALLS, w.s);
    w.t--;
    if (w.t <= 0 || w.hp <= 0) { c.ev.push({ k: 'wallbreak', x: w.x, y: w.y }); return false; }
    const i = other(w.o), foe = c.s.mages[i];
    if (w.t % secs(0.6) === 0 && targetable(foe) && dist2(foe.x, foe.y, w.x, w.y) < (sp.radius + 16) ** 2) {
      hurtMage(c, i, sp.contactDamage, { x: foe.x, y: foe.y, src: w.o });
      sp.status?.forEach((s) => applyStatus(c, i, s));
    }
    return true;
  });
}

function stepSummon(c: Ctx, sm: Summon): boolean {
  const sp = spec(SUMMONS, sm.s);
  sm.t--;
  if (sm.t <= 0 || sm.hp <= 0) { c.ev.push({ k: 'unsummon', x: sm.x, y: sm.y, s: sm.s }); return false; }
  const i = other(sm.o), foe = c.s.mages[i];
  if (sm.cd > 0) sm.cd--;
  const visible = targetable(foe) && !hasStatus(foe, 'invis');
  if (sp.ai === 'decoy') {
    // Copia o jeito de andar de um jogador: troca de rumo de tempos em tempos.
    if (sm.t % 20 === 0) sm.f = q((sm.f + (((sm.id * 7 + sm.t) % 5) - 2) * 0.7) % TAU);
  } else if (visible) sm.f = q(Math.atan2(foe.y - sm.y, foe.x - sm.x));
  else return true;
  if (sm.cd > 0 && sp.ai === 'chase' && sm.t > secs(sp.life) - secs(0.7)) return true; // ainda saindo do chão
  if (sp.shoot && visible && sm.t % secs(sp.every) === 0) shootProjectile(c, sp.shoot, sm.o, sm.x, sm.y, Math.atan2(foe.y - sm.y, foe.x - sm.x));
  const reach = sp.ai === 'chase' && visible && dist2(foe.x, foe.y, sm.x, sm.y) < (sp.strike ? 64 : 26) ** 2;
  if (!reach) {
    const ox = sm.x, oy = sm.y;
    moveBody(c.s, c.map, sm, (Math.cos(sm.f) * sp.speed) / TICK_RATE, (Math.sin(sm.f) * sp.speed) / TICK_RATE, 9, sm.o);
    for (const o of c.s.sums) if (o !== sm && dist2(o.x, o.y, sm.x, sm.y) < 18 ** 2) { sm.x += Math.sign(sm.x - o.x || sm.id - o.id) * 0.8; sm.y += Math.sign(sm.y - o.y || 1) * 0.5; }
    if (sp.ai === 'decoy' && dist2(ox, oy, sm.x, sm.y) < 1) sm.f = q((sm.f + 2.1) % TAU);
    sm.x = q(sm.x); sm.y = q(sm.y);
  } else if (sp.strike) {
    if (sm.cd <= 0) { sm.cd = secs(sp.every); addZone(c, sp.strike, sm.o, foe.x, foe.y, sm.f); }
  } else if (sm.cd <= 0 && touchesMage(foe, sm.x, sm.y, 18)) {
    sm.cd = secs(sp.every);
    hurtMage(c, i, sp.damage, { x: foe.x, y: foe.y, src: sm.o, s: sm.s });
  }
  return true;
}
