import { BODY_R, HURT_R, HURT_UP, TICK_RATE, secs } from '../constants.ts';
import { ZONES, spec } from '../content/registry.ts';
import type { ZoneSpec } from '../content/types.ts';
import { TAU, q, segDist2 } from '../math.ts';
import { rand } from '../rng.ts';
import type { Zone } from '../state.ts';
import { moveBody } from './collision.ts';
import { type Ctx, hostile, targetable } from './ctx.ts';
import { healMage, hurtMage, knock } from './damage.ts';
import { applyStatus, hasStatus } from './status.ts';
import { mark } from './spawn.ts';
import { sproutAt } from './story/duo.ts';
import { handled } from './story/gifts.ts';
import { claim, drift, strikeFoes } from './story/foes.ts';
import { hurtSurroundings } from './targets.ts';

export function stepZones(c: Ctx): void {
  const list = c.s.zones;
  c.s.zones = [];
  const alive = list.filter((z) => stepZone(c, z, spec(ZONES, z.s)));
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
  if (active < 0) return true;
  if (active === 0) c.ev.push({ k: 'zone', s: z.s, x: z.x, y: z.y, a: z.a });
  if (sp.claims && z.t === 1) claim(c, z.o, z.x, z.y, sp.claims);
  if (c.s.story?.duo && active === 0 && z.o >= 0 && z.o < 2 && handled(c.s, z.o) && sp.status?.some((s) => s.k === 'root')) sproutAt(c, z.x, z.y, sp.radius);
  if (sp.wind) blow(c, z, sp.wind);
  if (!sp.scene && (active === 0 || (sp.every && active % secs(sp.every) === 0))) pulse(c, z, sp, active === 0 ? sp.damage : sp.tick ?? sp.damage);
  return active < secs(sp.duration);
}

function blow(c: Ctx, z: Zone, wind: number): void {
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i];
    if (hostile(c.s, z.o, i) && targetable(m) && !m.dash) { moveBody(c.s, c.map, m, (Math.cos(z.a) * wind) / TICK_RATE, (Math.sin(z.a) * wind) / TICK_RATE, BODY_R, i); m.x = q(m.x); m.y = q(m.y); }
  }
  if (c.s.story) for (const sm of c.s.sums) if (sm.e && hostile(c.s, z.o, sm.o)) drift(c, sm, (Math.cos(z.a) * wind * 0.6) / TICK_RATE, (Math.sin(z.a) * wind * 0.6) / TICK_RATE);
}

function inside(z: Zone, sp: ZoneSpec, m: { x: number; y: number }, body = HURT_R): boolean {
  if (sp.length) {
    const ex = z.x + Math.cos(z.a) * sp.length, ey = z.y + Math.sin(z.a) * sp.length;
    return Math.min(segDist2(m.x, m.y, z.x, z.y, ex, ey), segDist2(m.x, m.y - HURT_UP, z.x, z.y, ex, ey)) <= (sp.radius + body) ** 2;
  }
  return (m.x - z.x) ** 2 + (m.y - z.y) ** 2 <= (sp.radius + body * 0.5) ** 2;
}

function pulse(c: Ctx, z: Zone, sp: ZoneSpec, damage: number): void {
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i];
    if (!hostile(c.s, z.o, i) || !targetable(m) || hasStatus(m, 'air') || !inside(z, sp, m)) continue;
    const dealt = hurtMage(c, i, damage, { x: m.x, y: m.y, src: z.o, s: sp.id, soft: !!sp.every && damage < 10 });
    if (sp.lifesteal && z.o >= 0) healMage(c, z.o, dealt * sp.lifesteal);
    sp.status?.forEach((s) => applyStatus(c, i, s));
    if (sp.knockback) knock(c, i, z.x, z.y, sp.knockback);
  }
  if (sp.heal && z.o >= 0 && inside(z, sp, c.s.mages[z.o as 0 | 1])) healMage(c, z.o, sp.heal);
  strikeFoes(c, (sm, r) => inside(z, sp, sm, r), { dmg: damage, src: z.o, x: z.x, y: z.y, ...(sp.knockback ? { knock: sp.knockback } : {}), ...(sp.status ? { status: sp.status } : {}), ...(sp.lifesteal ? { steal: sp.lifesteal } : {}) });
  if (damage <= 0) return;
  if (!sp.length) { hurtSurroundings(c, z.x, z.y, sp.radius, damage, z.o, damage >= 10); return; }
  const n = Math.ceil(sp.length / 24);
  for (let k = 0; k <= n; k++) {
    const d = (sp.length * k) / n;
    hurtSurroundings(c, z.x + Math.cos(z.a) * d, z.y + Math.sin(z.a) * d, sp.radius, damage / 2, z.o, false);
  }
}
