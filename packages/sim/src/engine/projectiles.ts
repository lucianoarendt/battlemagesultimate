import { TICK_RATE, secs } from '../constants.ts';
import { BASICS, PROJECTILES, SUMMONS, ZONES, spec } from '../content/registry.ts';
import type { ProjectileSpec } from '../content/types.ts';
import { TAU, angleDiff, clamp, dist2, q } from '../math.ts';
import type { Projectile } from '../state.ts';
import { hitSolid, touchesMage } from './collision.ts';
import { type Ctx, hostile, nextId, stilled, targetable } from './ctx.ts';
import { healMage, hurtMage, knock } from './damage.ts';
import { applyStatus, hasStatus, sourceOf } from './status.ts';
import { freeze, melt } from './story/ice.ts';
import { stamp } from './story/siren.ts';
import { owns } from './story/gifts.ts';
import { seek, swallow, touchSwitch } from './story/current.ts';
import { kissBooth, ringBell } from './story/posts.ts';
import { kissKeeper, lidded } from './story/perfume.ts';
import { prey, strikeFoe, strikeFoes } from './story/foes.ts';
import { hurtObject, hurtSurroundings } from './targets.ts';

const REHIT_WALL = 26;

export function stepProjectiles(c: Ctx): void {
  const alive: Projectile[] = [];
  const list = c.s.proj;
  c.s.proj = [];
  for (const p of list) if (stilled(c.s, p.o) || stepOne(c, p, spec(PROJECTILES, p.s))) alive.push(p);
  // Efeitos podem ter criado projéteis novos durante o laço.
  c.s.proj = alive.concat(c.s.proj);
}

/** Devolve false quando o projétil acaba. */
function stepOne(c: Ctx, p: Projectile, sp: ProjectileSpec): boolean {
  if (++p.t > secs(sp.life)) { if (sp.explode) finish(c, p, sp); return false; }
  steer(c, p, sp);
  let slow = 1;
  for (const z of c.s.zones) {
    const zs = spec(ZONES, z.s);
    if (zs.projectileSlow !== undefined && z.o !== p.o && z.t >= secs(zs.delay) && dist2(p.x, p.y, z.x, z.y) < zs.radius ** 2) slow = Math.min(slow, zs.projectileSlow);
  }
  const dx = (p.vx * slow) / TICK_RATE, dy = (p.vy * slow) / TICK_RATE;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
  for (let i = 0; i < steps; i++) {
    p.x += dx / steps; p.y += dy / steps;
    if (!collide(c, p, sp)) return false;
    if (Math.sign(dx) !== Math.sign(p.vx) || Math.sign(dy) !== Math.sign(p.vy)) break; // refletiu neste passo
  }
  p.x = q(p.x); p.y = q(p.y);
  if (sp.freezes && c.s.story && p.t % 2 === 0) freeze(c, p.x, p.y, sp.freezes, p.o);
  if (sp.aura && p.t % secs(sp.aura.every) === 0) auraPulse(c, p, sp.aura);
  return true;
}

function steer(c: Ctx, p: Projectile, sp: ProjectileSpec): void {
  if (sp.boomerang) {
    if (!p.back && p.t >= secs(sp.boomerang.out)) { p.back = true; p.h = []; }
    const owner = p.m !== undefined ? c.s.sums.find((sm) => sm.id === p.m) : p.o === 0 || p.o === 1 ? c.s.mages[p.o] : undefined;
    if (p.back && !owner) p.t = secs(sp.life); // a cópia que atirou já se desfez
    else if (p.back && owner) {
      const d = Math.hypot(owner.x - p.x, owner.y - p.y) || 1;
      p.vx = q(((owner.x - p.x) / d) * sp.speed); p.vy = q(((owner.y - p.y) / d) * sp.speed);
      if (d < 18) p.t = secs(sp.life);
    }
  }
  if (sp.homing) {
    let best: { x: number; y: number } | undefined, bd = Infinity;
    c.s.mages.forEach((m, i) => {
      if (!hostile(c.s, p.o, i) || !targetable(m) || hasStatus(m, 'invis')) return;
      const d = dist2(m.x, m.y, p.x, p.y);
      if (d < bd) { bd = d; best = m; }
    });
    if (c.s.story) best = prey(c, p.o, p.x, p.y, 420) ?? undefined;
    if (!best) return;
    const cur = Math.atan2(p.vy, p.vx);
    const turn = sp.homing / TICK_RATE;
    const a = cur + clamp(angleDiff(Math.atan2(best.y - p.y, best.x - p.x), cur), -turn, turn);
    p.vx = q(Math.cos(a % TAU) * sp.speed); p.vy = q(Math.sin(a % TAU) * sp.speed);
  }
}

function collide(c: Ctx, p: Projectile, sp: ProjectileSpec): boolean {
  const damage = p.back && sp.boomerang ? sp.boomerang.damage * (p.w ? 2 : 1) : sp.damage;
  const over = sp.over !== undefined && p.t <= secs(sp.over);
  const solid = !over && hitSolid(c.map, p.x, p.y, Math.min(sp.radius, 7), true);
  if (solid) {
    if (p.b > 0) { p.b--; reflect(p, solid.nx, solid.ny, solid.depth); if (sp.splits && p.b === (sp.bounce ?? 0) - 1) fork(c, p); seek(c, p, sp); return true; }
    if (sp.boomerang && !p.back) { p.back = true; p.h = []; return true; }
    if (!sp.boomerang) { finish(c, p, sp); return false; }
  }
  if (!over) for (let i = 0; i < c.map.objects.length; i++) {
    const o = c.map.objects[i]!;
    if ((c.s.obj[i]?.hp ?? 0) <= 0) continue;
    const r = o.k === 'mirror' ? 17 : o.k === 'barrel' || o.k === 'crystal' || o.k === 'tank' || o.k === 'flask' ? 14 : o.k === 'valve' ? 22 : o.k === 'keeper' || o.k === 'booth' ? 24 : o.k === 'door' || o.k === 'pillar' || o.k === 'hearth' || o.k === 'rime' || o.k === 'column' || o.k === 'source' || o.k === 'grate' || o.k === 'gear' || o.k === 'hedge' ? 15 : o.k === 'relay' || o.k === 'urn' ? 30 : 0;
    if (!r || dist2(o.x, o.y, p.x, p.y) > (r + sp.radius) ** 2) continue;
    if (o.k === 'mirror') {
      const d = Math.hypot(p.x - o.x, p.y - o.y) || 1;
      reflect(p, (p.x - o.x) / d, (p.y - o.y) / d, r + sp.radius - d);
      if (!sp.boomerang) { p.o = -1; p.h = []; } // espelho devolve: passa a ferir qualquer um
      c.ev.push({ k: 'impact', s: 'mirror', x: q(p.x), y: q(p.y) });
      return true;
    }
    if (o.k === 'relay' || o.k === 'urn') { if (!ringBell(c, i, p.o)) touchSwitch(c, i, p.o); finish(c, p, sp); return false; }
    if (o.k === 'keeper') { if (sp.status?.some((s) => s.k === 'charm')) { kissKeeper(c, i, p.o); dear(c, p.o); } finish(c, p, sp); return false; }
    if (o.k === 'booth') { if (sp.status?.some((s) => s.k === 'charm')) { kissBooth(c, i, p.o); dear(c, p.o); } finish(c, p, sp); return false; }
    if (o.k === 'source' || o.k === 'door' || o.k === 'pillar' || o.k === 'hearth' || o.k === 'rime' || o.k === 'column' || o.k === 'grate' || o.k === 'gear' || o.k === 'hedge') { finish(c, p, sp); return false; }
    if (p.h.includes(-10 - i)) continue;
    hurtObject(c, i, damage + (sp.explode?.damage ?? 0), p.o);
    if (!sp.pierce) { finish(c, p, sp); return false; }
    p.h.push(-10 - i);
  }
  for (const w of c.s.walls) {
    if (!hostile(c.s, w.o, p.o) || dist2(w.x, w.y, p.x, p.y) > (sp.radius + 11) ** 2) continue;
    w.hp = q(w.hp - Math.min(damage, REHIT_WALL));
    finish(c, p, sp);
    return false;
  }
  for (const sm of c.s.sums) {
    if (!hostile(c.s, sm.o, p.o) || (sm.e && sm.e.rise > 0) || p.h.includes(sm.id)) continue;
    if (dist2(sm.x, sm.y - 8, p.x, p.y) > (sp.radius + spec(SUMMONS, sm.s).radius) ** 2) continue;
    if (sm.e && sp.homing && lidded(sm)) continue; // o Coraçãozinho não estraga a surpresa
    if (sm.e && sp.id === 'kiss') dear(c, p.o);
    if (sm.e && swallow(c, sm, damage, p.o)) { finish(c, p, sp); return false; }
    if (sm.e) strikeFoe(c, sm, { dmg: damage, src: p.o, x: p.x - p.vx, y: p.y - p.vy, ...(BASICS.has(p.s) ? { basic: true } : {}), ...(sp.knockback ? { knock: sp.knockback } : {}), ...(sp.status ? { status: sp.status } : {}), ...(sp.lifesteal ? { steal: sp.lifesteal } : {}) });
    else sm.hp = q(sm.hp - damage);
    if (sm.e && sp.boomerang && !p.back && p.m === undefined && owns(c.s, 'ponteiro_dos_segundos')) p.w = true;
    if (!sp.pierce) { finish(c, p, sp); return false; }
    p.h.push(sm.id);
  }
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i];
    if (!hostile(c.s, p.o, i) || !targetable(m) || p.h.includes(i) || !touchesMage(m, p.x, p.y, sp.radius)) continue;
    const dealt = hurtMage(c, i, damage, { x: p.x, y: p.y, src: p.o, s: p.s });
    sp.status?.forEach((s) => applyStatus(c, i, s, sourceOf(c, p.o, p.s))); if (sp.stamps) stamp(c, i);
    if (sp.knockback) knock(c, i, p.x - p.vx, p.y - p.vy, sp.knockback);
    if (sp.lifesteal && p.o >= 0) healMage(c, p.o, dealt * sp.lifesteal);
    if (!sp.pierce) { finish(c, p, sp); return false; }
    p.h.push(i);
    c.ev.push({ k: 'impact', s: p.s, x: q(p.x), y: q(p.y) });
  }
  return true;
}

/** A Faísca partida: outra igual sai do mesmo ponto, um pouco aberta. */
function fork(c: Ctx, p: Projectile): void {
  const a = Math.atan2(p.vy, p.vx) + 0.42, v = Math.hypot(p.vx, p.vy);
  c.s.proj.push({ ...p, id: nextId(c.s), vx: q(Math.cos(a) * v), vy: q(Math.sin(a) * v), b: 0, h: [] });
}

function reflect(p: Projectile, nx: number, ny: number, depth: number): void {
  const dot = p.vx * nx + p.vy * ny;
  if (dot < 0) { p.vx = q(p.vx - 2 * dot * nx); p.vy = q(p.vy - 2 * dot * ny); }
  p.x += nx * (depth + 1); p.y += ny * (depth + 1);
}

/** Beijo na Testa: o Beijo que acerta volta na metade do tempo. */
function dear(c: Ctx, o: number): void { if ((o === 0 || o === 1) && owns(c.s, 'beijo_na_testa')) c.s.mages[o].cd[1] = Math.ceil(c.s.mages[o].cd[1]! / 2); }
function finish(c: Ctx, p: Projectile, sp: ProjectileSpec): void {
  c.ev.push({ k: 'impact', s: p.s, x: q(p.x), y: q(p.y) });
  if (sp.freezes) freeze(c, p.x, p.y, sp.freezes + 8, p.o);
  if (c.s.story && sp.status?.some((s) => s.k === 'burn')) melt(c, p.x, p.y, 12, p.o);
  if (!sp.explode) return;
  const { radius, damage } = sp.explode;
  hurtSurroundings(c, p.x, p.y, radius, damage, p.o, true);
  strikeFoes(c, (sm, r) => dist2(sm.x, sm.y - 8, p.x, p.y) <= (radius + r) ** 2, { dmg: damage, src: p.o, x: p.x, y: p.y });
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i];
    if (hostile(c.s, p.o, i) && targetable(m) && touchesMage(m, p.x, p.y, radius)) hurtMage(c, i, damage, { x: m.x, y: m.y, src: p.o, s: p.s });
  }
}

function auraPulse(c: Ctx, p: Projectile, aura: NonNullable<ProjectileSpec['aura']>): void {
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i];
    if (!hostile(c.s, p.o, i) || !targetable(m) || !touchesMage(m, p.x, p.y, aura.radius)) continue;
    hurtMage(c, i, aura.damage, { x: m.x, y: m.y, src: p.o, s: p.s, soft: true });
    c.ev.push({ k: 'zone', s: 'zap', x: p.x, y: p.y, a: q(Math.atan2(m.y - 16 - p.y, m.x - p.x)) });
  }
  strikeFoes(c, (sm, r) => dist2(sm.x, sm.y - 8, p.x, p.y) <= (aura.radius + r) ** 2, { dmg: aura.damage, src: p.o, x: p.x, y: p.y });
  hurtSurroundings(c, p.x, p.y, aura.radius * 0.6, aura.damage, p.o, false);
}
