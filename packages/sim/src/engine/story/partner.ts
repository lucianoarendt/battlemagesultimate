import { Btn, TICK_RATE, secs } from '../../constants.ts';
import { ZONES, PROJECTILES, spec } from '../../content/registry.ts';
import { AIM_STEPS, TAU, clamp, dist2, q } from '../../math.ts';
import type { Input, MatchState } from '../../state.ts';
import { charAt, terrainAt } from '../collision.ts';
import { currentAt } from './current.ts';
import { hazardAt } from '../world.ts';
import { type Ctx, FOE, WILD, mageDef } from '../ctx.ts';
import { sightly, staying } from './posts.ts';
import { galloping } from './perfume.ts';
import { foeDef, prey, rushLane } from './foes.ts';

/**
 * O parceiro quando ninguém o controla. Segue quem lidera, luta e desvia do que está avisado no chão.
 * Não resolve passagens e não gasta a suprema: isso fica para as pessoas. Só olha para o estado, como o resto do motor.
 */
const NEAR = 62, TETHER = 270, REACT = 9;

function clear(c: Ctx, ax: number, ay: number, bx: number, by: number): boolean {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 16);
  for (let i = 1; i < n; i++) if ('#T'.includes(charAt(c.map, ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n))) return false;
  return true;
}

/** Desvia o rumo de lava, maré e prensas. Parado em chão ruim, sai dele. */
export function steer(map: Ctx['map'], ft: number, x: number, y: number, vx: number, vy: number, s?: MatchState, sails = false): [number, number] {
  const at = (px: number, py: number): number => Math.max(sails && terrainAt(map, px, py) !== 'spikes' ? 0 : hazardAt(map, ft, px, py), s ? currentAt(s, px, py) : 0);
  const bad = (a: number, d: number): number => at(x + Math.cos(a) * d, y + Math.sin(a) * d), here = at(x, y), l = Math.hypot(vx, vy);
  if (l < 0.3 && !here) return [vx, vy];
  const to = l < 0.3 ? 0 : Math.atan2(vy, vx);
  let best = to, low = Infinity;
  for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, Math.PI]) { const v = bad(to + off, 26) * 2 + bad(to + off, 48) + Math.abs(off) * 0.1; if (v < low) { low = v; best = to + off; } }
  return [Math.cos(best) * Math.max(1, l), Math.sin(best) * Math.max(1, l)];
}

export function partnerInput(c: Ctx, i: 0 | 1): Input {
  const m = c.s.mages[i], lead = c.s.mages[i === 0 ? 1 : 0], tick = c.s.tick;
  if (m.dead || m.ghost) return { b: 0, a: m.aim, d: 0 };
  let b = 0, a = m.aim, d = 200, vx = 0, vy = 0;
  const lx = lead.x - m.x, ly = lead.y - m.y, ld = Math.hypot(lx, ly) || 1;
  const p = prey(c, i, m.x, m.y, 420);
  if (p?.f && (c.s.story!.lawn ? sightly(c, m, p, false) : clear(c, m.x, m.y, p.x, p.y))) {
    const dx = p.x - m.x, dy = p.y - m.y, dd = Math.hypot(dx, dy) || 1, boss = !!foeDef(p.f).boss || !!foeDef(p.f).big;
    a = Math.round(((Math.atan2(dy, dx) + Math.sin(tick * 0.31 + i) * 0.13 + TAU) / TAU) * AIM_STEPS) % AIM_STEPS; d = dd;
    const def = mageDef(m);
    if (tick % 40 < 22) b |= Btn.Basic;
    // Raízes numa couraça são uma decisão de quem joga: a IA não as gasta no chefe.
    if (tick % secs(3) < 4 && m.kind !== 'amora' && !(foeDef(p.f).plated && def.abilities[1].effects.some((e) => e.type === 'zone'))) b |= Btn.Skill1;
    if (tick % secs(4) < 4 && dd < def.abilities[2].ai.range) b |= Btn.Skill2;
    const want = boss ? 230 : 165, side = Math.floor(tick / 63) % 2 ? 1 : -1, pull = dd > want + 50 ? 1 : dd < want ? -1.1 : 0;
    vx = (dx / dd) * pull - (dy / dd) * side * 0.7; vy = (dy / dd) * pull + (dx / dd) * side * 0.7;
    if (ld > TETHER) { vx += (lx / ld) * 2; vy += (ly / ld) * 2; }
  } else if (ld > NEAR) { vx = lx / ld; vy = ly / ld; a = Math.round(((Math.atan2(ly, lx) + TAU) / TAU) * AIM_STEPS) % AIM_STEPS; }
  for (const z of c.s.zones) {
    if (z.o !== FOE && z.o !== -1 && z.o < WILD) continue;
    const sp = spec(ZONES, z.s); if (z.t < REACT || z.t > secs(sp.delay + (sp.length ? sp.duration : 0)) + 4 || sp.scene) continue;
    let px = z.x, py = z.y;
    if (sp.length) { const t = clamp((m.x - z.x) * Math.cos(z.a) + (m.y - z.y) * Math.sin(z.a), 0, z.l ?? sp.length); px += Math.cos(z.a) * t; py += Math.sin(z.a) * t; }
    const l = Math.hypot(m.x - px, m.y - py) || 1;
    if (l < sp.radius + 28) { vx += ((m.x - px) / l) * 3; vy += ((m.y - py) / l) * 3; }
  }
  for (const sm of c.s.sums) {
    const z = rushLane(sm) ?? (sm.e && galloping(c.s, sm)); if (!z) continue;
    const t = clamp((m.x - z.x) * Math.cos(z.a) + (m.y - z.y) * Math.sin(z.a), 0, z.length), px = z.x + Math.cos(z.a) * t, py = z.y + Math.sin(z.a) * t, l = Math.hypot(m.x - px, m.y - py) || 1;
    if (l < z.radius + 30) { vx += ((m.x - px) / l) * 4; vy += ((m.y - py) / l) * 4; }
  }
  for (const s of c.s.proj) {
    if ((s.o !== FOE && s.o < WILD) || s.t < REACT / 2 || dist2(s.x, s.y, m.x, m.y) > 120 ** 2) continue;
    const dx = m.x - s.x, dy = m.y - s.y; if (dx * s.vx + dy * s.vy <= 0) continue;
    const side = Math.sign(dx * s.vy - dy * s.vx) || 1, v = spec(PROJECTILES, s.s).speed; vx += (s.vy / v) * side * 1.6; vy -= (s.vx / v) * side * 1.6;
  }
  [vx, vy] = steer(c.map, c.s.ft, m.x, m.y, vx, vy, c.s, !!mageDef(m).sails);
  const l = staying(c.s, i) ? 0 : Math.hypot(vx, vy);
  if (l > 0.3) { vx /= l; vy /= l; b |= (vx > 0.38 ? Btn.Right : vx < -0.38 ? Btn.Left : 0) | (vy > 0.38 ? Btn.Down : vy < -0.38 ? Btn.Up : 0); }
  return { b, a, d: q(d) };
}
export const LOST_AFTER = TICK_RATE * 1.2;
