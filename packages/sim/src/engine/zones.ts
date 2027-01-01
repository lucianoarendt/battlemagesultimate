import { BODY_R, HURT_R, HURT_UP, RELEASE_LOCK, TICK_RATE, secs } from '../constants.ts';
import { SUMMONS, WALLS, ZONES, spec } from '../content/registry.ts';
import type { ProjectileSpec, ZoneSpec } from '../content/types.ts';
import { TAU, q, segDist2 } from '../math.ts';
import { rand } from '../rng.ts';
import type { Zone } from '../state.ts';
import { hitSolid, moveBody } from './collision.ts';
import { type Ctx, hostile, nextId, stilled, targetable } from './ctx.ts';
import { healMage, hurtMage, knock } from './damage.ts';
import { stopTime } from './halt.ts';
import { applyStatus, hasStatus, sourceOf } from './status.ts';
import { mark, shootProjectile } from './spawn.ts';
import { sproutAt } from './story/duo.ts';
import { prune } from './story/posts.ts';
import { seize, sheltered, stoke } from './story/forge.ts';
import { handled } from './story/gifts.ts';
import { cut, freeze, melt } from './story/ice.ts';
import { blare, stamp } from './story/siren.ts';
import { leapOn, plantRod } from './story/current.ts';
import { claim, drift, strikeFoes } from './story/foes.ts';
import { hurtSurroundings } from './targets.ts';

export function stepZones(c: Ctx): void {
  const list = c.s.zones;
  c.s.zones = [];
  const alive = list.filter((z) => stilled(c.s, z.o) || stepZone(c, z, spec(ZONES, z.s)));
  c.s.zones = alive.concat(c.s.zones);
}

function stepZone(c: Ctx, z: Zone, sp: ZoneSpec): boolean {
  z.t++;
  const owner = z.o === 0 || z.o === 1 ? c.s.mages[z.o] : undefined;
  if (owner && sp.follow) { z.x = owner.x; z.y = owner.y; }
  // Série que caça o rival: cada raio mira onde ele está quando o aviso aparece.
  if (z.t === 1 && sp.at === 'enemy' && z.o >= 0) {
    const foe = mark(c, z.o, z.x, z.y);
    if (foe) { const r = Math.sqrt(rand(c.s)) * (sp.scatter ?? 0), a = rand(c.s) * TAU; z.x = q(foe.x + Math.cos(a) * r); z.y = q(foe.y + Math.sin(a) * r); }
  }
  const active = z.t - secs(sp.delay);
  if (sp.releases) chase(c, z, sp, sp.releases, active);
  if (active < 0) return true;
  if (active === 0) c.ev.push({ k: 'zone', s: z.s, x: z.x, y: z.y, a: z.a });
  if (sp.claims && z.t === 1) claim(c, z.o, z.x, z.y, sp.claims);
  if (c.s.story?.duo && active === 0 && z.o >= 0 && z.o < 2 && handled(c.s, z.o) && sp.status?.some((s) => s.k === 'root')) sproutAt(c, z.x, z.y, sp.radius);
  if (sp.wind) blow(c, z, sp.wind);
  if (sp.pull) draw(c, z, sp, sp.pull);
  if (!sp.scene && (active === 0 || (sp.every && active % secs(sp.every) === 0))) pulse(c, z, sp, active === 0 ? sp.damage : sp.tick ?? sp.damage);
  if (active < secs(sp.duration)) return true;
  if (sp.hardens) harden(c, z, sp);
  return false;
}

/** A criatura acompanha a presa com os olhos, trava o rumo e parte. */
function chase(c: Ctx, z: Zone, sp: ZoneSpec, beast: ProjectileSpec, active: number): void {
  if (active > 0) return;
  const foe = active < -secs(RELEASE_LOCK) ? mark(c, z.o, z.x, z.y) : null;
  if (foe) z.a = q(Math.atan2(foe.y - z.y, foe.x - z.x) + (sp.swerve ?? 0) * (z.id % 2 ? 1 : -1));
  if (active === 0) shootProjectile(c, beast, z.o, z.x, z.y, z.a);
}

function blow(c: Ctx, z: Zone, wind: number): void {
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i];
    if (hostile(c.s, z.o, i) && targetable(m) && !m.dash && !stilled(c.s, i)) { moveBody(c.s, c.map, m, (Math.cos(z.a) * wind) / TICK_RATE, (Math.sin(z.a) * wind) / TICK_RATE, BODY_R, i); m.x = q(m.x); m.y = q(m.y); }
  }
  if (c.s.story) for (const sm of c.s.sums) if (sm.e && hostile(c.s, z.o, sm.o)) drift(c, sm, (Math.cos(z.a) * wind * 0.6) / TICK_RATE, (Math.sin(z.a) * wind * 0.6) / TICK_RATE);
}

/** Suga para o centro quem está ao alcance. */
function draw(c: Ctx, z: Zone, sp: ZoneSpec, force: number): void {
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i], d = Math.hypot(z.x - m.x, z.y - m.y);
    if (!hostile(c.s, z.o, i) || !targetable(m) || m.dash || d > sp.radius || d < 50 || stilled(c.s, i)) continue;
    moveBody(c.s, c.map, m, ((z.x - m.x) / d) * (force / TICK_RATE), ((z.y - m.y) / d) * (force / TICK_RATE), BODY_R, i); m.x = q(m.x); m.y = q(m.y);
  }
}
/** O metal derramado esfria e fica de pé. */
function harden(c: Ctx, z: Zone, sp: ZoneSpec): void {
  const w = spec(WALLS, sp.hardens!), first = (sp.length ?? 0) - w.spacing * (w.count - 1);
  for (let i = 0; i < w.count; i++) {
    const d = first + w.spacing * i, x = q(z.x + Math.cos(z.a) * d), y = q(z.y + Math.sin(z.a) * d);
    if (!hitSolid(c.map, x, y, 4) && !c.s.mages.some((m) => targetable(m) && (m.x - x) ** 2 + (m.y - y) ** 2 < 22 ** 2)) c.s.walls.push({ id: nextId(c.s), s: w.id, o: z.o, x, y, hp: w.hp, t: secs(w.life) });
  }
}

function inside(z: Zone, sp: ZoneSpec, m: { x: number; y: number }, body = HURT_R): boolean {
  if (sp.length) {
    const ex = z.x + Math.cos(z.a) * (z.l ?? sp.length), ey = z.y + Math.sin(z.a) * (z.l ?? sp.length);
    return Math.min(segDist2(m.x, m.y, z.x, z.y, ex, ey), segDist2(m.x, m.y - HURT_UP, z.x, z.y, ex, ey)) <= (sp.radius + body) ** 2;
  }
  return (m.x - z.x) ** 2 + (m.y - z.y) ** 2 <= (sp.radius + body * 0.5) ** 2;
}

function pulse(c: Ctx, z: Zone, sp: ZoneSpec, damage: number): void {
  if (sp.halts) stopTime(c, z, sp, (at, r) => inside(z, sp, at, r));
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i];
    if (!hostile(c.s, z.o, i) || !targetable(m) || hasStatus(m, 'air') || !inside(z, sp, m) || (sp.echo && sheltered(c, z, m))) continue;
    if (sp.grabs) seize(c, z.o, i);
    if (sp.stamps) stamp(c, i);
    const dealt = hurtMage(c, i, damage, { x: m.x, y: m.y, src: z.o, s: sp.id, soft: !!sp.every && damage < 10 });
    if (sp.lifesteal && z.o >= 0) healMage(c, z.o, dealt * sp.lifesteal);
    sp.status?.forEach((s) => applyStatus(c, i, s, sourceOf(c, z.o, sp.id)));
    if (sp.knockback) knock(c, i, z.x, z.y, sp.knockback);
  }
  if (c.s.story?.turn && z.s.startsWith('bolt')) blare(c, z.o, (at) => inside(z, sp, at, 22));
  if (sp.cuts) cut(c, z, sp);
  if (sp.prunes) prune(c, z, sp);
  if (sp.plants) plantRod(c, z.x, z.y);
  const lit = sp.leaps && c.s.story ? c.s.sums.filter((sm) => sm.e && sm.hp > 0 && sm.e.rise <= 0 && inside(z, sp, sm, spec(SUMMONS, sm.s).radius)) : [];
  if (sp.freezes) freeze(c, z.x, z.y, sp.radius, z.o, true);
  if (c.s.story && !sp.length && sp.status?.some((s) => s.k === 'burn')) melt(c, z.x, z.y, sp.radius * 0.6, z.o);
  if (sp.stokes) stoke(c, (sm, r) => inside(z, sp, sm, r));
  if (sp.heal && z.o >= 0 && inside(z, sp, c.s.mages[z.o as 0 | 1])) healMage(c, z.o, sp.heal);
  strikeFoes(c, (sm, r) => inside(z, sp, sm, r), { dmg: damage, src: z.o, x: z.x, y: z.y, ...(sp.knockback ? { knock: sp.knockback } : {}), ...(sp.status ? { status: sp.status } : {}), ...(sp.lifesteal ? { steal: sp.lifesteal } : {}) });
  if (lit.length) leapOn(c, lit, sp.leaps!, z.o, damage);
  if (damage <= 0) return;
  if (!sp.length) { hurtSurroundings(c, z.x, z.y, sp.radius, damage, z.o, damage >= 10); return; }
  const n = Math.ceil((z.l ?? sp.length) / 24);
  for (let k = 0; k <= n; k++) {
    const d = ((z.l ?? sp.length) * k) / n;
    hurtSurroundings(c, z.x + Math.cos(z.a) * d, z.y + Math.sin(z.a) * d, sp.radius, damage / 2, z.o, false);
  }
}
