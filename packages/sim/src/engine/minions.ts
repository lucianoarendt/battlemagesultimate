import { TICK_RATE, secs } from '../constants.ts';
import { SUMMONS, WALLS, spec } from '../content/registry.ts';
import { TAU, dist2, q } from '../math.ts';
import type { Summon } from '../state.ts';
import { moveBody, touchesMage } from './collision.ts';
import { type Ctx, other, stilled, targetable } from './ctx.ts';
import { bearOf, stepHug } from './story/hug.ts';
import { stepEcho } from './story/siren.ts';
import { boneBurst, owns } from './story/gifts.ts';
import { type Prey, prey, stepFoe, strikeFoe, strikeFoes } from './story/foes.ts';
import { freePlate } from './story/plates.ts';
import { hurtMage } from './damage.ts';
import { stepDouble } from './futures.ts';
import { addZone, shootProjectile } from './spawn.ts';
import { applyStatus, hasStatus } from './status.ts';

/** Invocações e muralhas: tudo que tem vida própria e não é mago. */
export function stepMinions(c: Ctx): void {
  c.s.sums = c.s.sums.filter((sm) => stilled(c.s, sm.o) || stepSummon(c, sm));
  // O Ursão põe e tira gente da sala, e isso se perderia dentro do filtro.
  const bear = bearOf(c.s); if (bear && bear.e.rise <= 0 && !stilled(c.s, bear.o)) stepHug(c, bear);
  c.s.walls = c.s.walls.filter((w) => {
    if (stilled(c.s, w.o)) return true;
    const sp = spec(WALLS, w.s);
    w.t--;
    if (w.t <= 0 || w.hp <= 0) { c.ev.push({ k: 'wallbreak', x: w.x, y: w.y }); return false; }
    if (w.t % secs(0.6) === 0) strikeFoes(c, (sm, r) => dist2(sm.x, sm.y, w.x, w.y) < (sp.radius + r + 4) ** 2, { dmg: sp.contactDamage, src: w.o, x: w.x, y: w.y, ...(sp.status ? { status: sp.status } : {}) });
    const i = other(w.o), foe = c.s.mages[i];
    if (!c.s.story && w.t % secs(0.6) === 0 && targetable(foe) && dist2(foe.x, foe.y, w.x, w.y) < (sp.radius + 16) ** 2) {
      hurtMage(c, i, sp.contactDamage, { x: foe.x, y: foe.y, src: w.o });
      sp.status?.forEach((s) => applyStatus(c, i, s));
    }
    return true;
  });
}

/** No duelo a presa é sempre o rival. Na história, o inimigo mais perto; sem nenhum, a invocação segue o dono. */
function chase(c: Ctx, sm: Summon): Prey | null {
  if (c.s.story) return prey(c, sm.o, sm.x, sm.y, 520);
  const i = other(sm.o), foe = c.s.mages[i];
  return targetable(foe) && !hasStatus(foe, 'invis') ? { x: foe.x, y: foe.y, m: i } : null;
}

function stepSummon(c: Ctx, sm: Summon): boolean {
  if (sm.e) return stepFoe(c, sm);
  const sp = spec(SUMMONS, sm.s);
  if (sp.ai === 'tape') return stepEcho(c, sm);
  sm.t--;
  if (sm.t <= 0 || sm.hp <= 0) { c.ev.push({ k: 'unsummon', x: sm.x, y: sm.y, s: sm.s }); const burst = sp.ai === 'chase' ? boneBurst(c.s) : null; if (sp.ai === 'double' && owns(c.s, 'outra_manha')) { const m = c.s.mages[sm.o as 0 | 1]; m.mana = q(Math.min(200, m.mana + 15)); } if (burst) addZone(c, burst, sm.o, sm.x, sm.y, 0); return false; }
  if (sm.cd > 0) sm.cd--;
  if (sp.ai === 'double') { stepDouble(c, sm, sp); return true; }
  let foe = chase(c, sm);
  const visible = !!foe, owner = c.s.mages[sm.o as 0 | 1];
  const post = foe || !c.s.story ? null : freePlate(c, sm);
  if (!foe) { if (post) foe = post; else if (c.s.story && owner && !owner.dead && dist2(owner.x, owner.y, sm.x, sm.y) > 60 ** 2) foe = { x: owner.x, y: owner.y }; else foe = { x: sm.x, y: sm.y }; }
  const led = visible || foe.x !== sm.x || foe.y !== sm.y;
  if (sp.ai === 'decoy') {
    // Copia o jeito de andar de um jogador: troca de rumo de tempos em tempos.
    if (sm.t % 20 === 0) sm.f = q((sm.f + (((sm.id * 7 + sm.t) % 5) - 2) * 0.7) % TAU);
  } else if (led) sm.f = q(Math.atan2(foe.y - sm.y, foe.x - sm.x));
  else return true;
  if (sm.cd > 0 && sp.ai === 'chase' && sm.t > secs(sp.life) - secs(0.7)) return true; // ainda saindo do chão
  if (sp.shoot && visible && sm.t % secs(sp.every) === 0) shootProjectile(c, sp.shoot, sm.o, sm.x, sm.y, Math.atan2(foe.y - sm.y, foe.x - sm.x));
  const reach = sp.ai === 'chase' && visible && dist2(foe.x, foe.y, sm.x, sm.y) < ((sp.strike ? 64 : 26) + (foe.f?.e ? spec(SUMMONS, foe.f.s).radius : 0)) ** 2;
  if (!reach) {
    const ox = sm.x, oy = sm.y;
    moveBody(c.s, c.map, sm, (Math.cos(sm.f) * sp.speed) / TICK_RATE, (Math.sin(sm.f) * sp.speed) / TICK_RATE, 9, sm.o);
    for (const o of c.s.sums) if (o !== sm && dist2(o.x, o.y, sm.x, sm.y) < 18 ** 2) { sm.x += Math.sign(sm.x - o.x || sm.id - o.id) * 0.8; sm.y += Math.sign(sm.y - o.y || 1) * 0.5; }
    if (sp.ai === 'decoy' && dist2(ox, oy, sm.x, sm.y) < 1) sm.f = q((sm.f + 2.1) % TAU);
    sm.x = q(sm.x); sm.y = q(sm.y);
  } else if (sp.strike) {
    if (sm.cd <= 0) { sm.cd = secs(sp.every); addZone(c, sp.strike, sm.o, foe.x, foe.y, sm.f); }
  } else if (sm.cd <= 0 && foe.f) {
    sm.cd = secs(sp.every);
    strikeFoe(c, foe.f, { dmg: sp.damage, src: sm.o, x: sm.x, y: sm.y, knock: 40 });
  } else if (sm.cd <= 0 && foe.m !== undefined && touchesMage(c.s.mages[foe.m], sm.x, sm.y, 18)) {
    sm.cd = secs(sp.every);
    hurtMage(c, foe.m, sp.damage, { x: foe.x, y: foe.y, src: sm.o, s: sm.s });
  }
  return true;
}
