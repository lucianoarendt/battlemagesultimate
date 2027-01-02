import { BODY_R, Btn, MAX_AIM_DIST, MAX_MANA, SLOT_BTN, SURF_DASH, TICK_RATE, ULT, secs } from '../constants.ts';
import { DASHES, spec } from '../content/registry.ts';
import { AIM_STEPS, clamp, q } from '../math.ts';
import type { Input, Mage } from '../state.ts';
import { gainCharge, spendCharge, ultReady } from './charge.ts';
import { moveBody, terrainAt, touchesMage } from './collision.ts';
import { DUEL } from '../content/story/barao.ts';
import { type Ctx, dueling, mageDef, other, targetable } from './ctx.ts';
import { hurtMage, knock } from './damage.ts';
import { trySwap } from './futures.ts';
import { HIST_EVERY, HIST_MAX, addZone, needsHistory, releaseAbility } from './spawn.ts';
import { cooldownScale, handled, manaScale, paceScale } from './story/gifts.ts';
import { strikeFoes } from './story/foes.ts';
import { liquidAt } from './world.ts';
import { applyStatus, hasStatus, removeStatus, statusValue } from './status.ts';

const ANIM_TICKS = { none: 0, cast: 9, skill: 15, ult: 42, hurt: 8 } as const;
const ICE_GRIP = 0.075;
const CAST_SLOW = 0.55;
/** Mobilidade: a única habilidade que funciona sob encanto, e que o quebra. */
const MOVE_SLOT = 3, ULT_SLOT = 4;

export function stepMage(c: Ctx, idx: 0 | 1, input: Readonly<Input>): void {
  const m = c.s.mages[idx];
  if (m.dead) return;
  const def = mageDef(m);
  const stunned = hasStatus(m, 'stun');
  for (let i = 0; i < m.cd.length; i++) if (m.cd[i]! > 0) m.cd[i]!--;
  if (m.pc > 0) m.pc--;
  const only = dueling(c.s); // o último duelo usa a mana de 2017
  m.mana = q(Math.min(only ? DUEL.mana : Math.max(MAX_MANA, m.mana), m.mana + (only ? DUEL.regen : def.manaRegen * manaScale(c.s)) / TICK_RATE));
  if (c.s.phase === 'fight' && !c.s.halt && c.s.ft % TICK_RATE === 0) gainCharge(c.s, m, ULT.second);
  if (m.an !== 'none' && c.s.tick - m.at >= ANIM_TICKS[m.an]) m.an = 'none';
  if (!stunned) {
    m.aim = ((input.a % AIM_STEPS) + AIM_STEPS) % AIM_STEPS;
    m.ad = clamp(input.d, 0, MAX_AIM_DIST);
    if (!trySwap(c, idx, m, input.b)) stepCasting(c, idx, m, input);
  }
  if (m.dash) stepDash(c, idx, m);
  else stepWalk(c, idx, m, stunned ? 0 : input.b);
  if (needsHistory(def.abilities) && c.s.tick % HIST_EVERY === 0) {
    m.hist.push(m.x, m.y, m.hp);
    if (m.hist.length > HIST_MAX * 3) m.hist.splice(0, 3);
  }
}

function stepCasting(c: Ctx, idx: number, m: Mage, input: Readonly<Input>): void {
  const abilities = dueling(c.s) ? [DUEL.kit[idx as 0 | 1]] : mageDef(m).abilities;
  if (m.cast) {
    if (--m.cast.t <= 0) {
      const { slot } = m.cast;
      m.cast = null;
      if (slot === ULT_SLOT) spendCharge(m);
      releaseAbility(c, idx, slot, abilities[slot]!);
    }
    return;
  }
  if (m.dash) return;
  // Suprema primeiro, básico por último: segurar o ataque não atrapalha as habilidades.
  for (let slot = SLOT_BTN.length - 1; slot >= 0; slot--) {
    const ab = abilities[slot]; if (!ab) continue;
    if (!(input.b & SLOT_BTN[slot]!) || m.cd[slot]! > 0 || m.mana < ab.mana) continue;
    if (slot === ULT_SLOT && !ultReady(m)) continue;
    if (slot !== MOVE_SLOT && hasStatus(m, 'charm')) continue;
    if (hasStatus(m, 'root') && ab.effects.some((e) => e.type === 'dash')) continue;
    if (slot === MOVE_SLOT) removeStatus(m, 'charm');
    m.mana = q(m.mana - ab.mana);
    m.cd[slot] = secs(ab.cooldown * cooldownScale(c.s, slot));
    if (c.s.story?.spare && slot !== 0 && slot !== ULT_SLOT && handled(c.s, idx)) { c.s.story.spare--; m.cd[slot] = secs(0.4); }
    m.an = slot === 0 ? 'cast' : slot === 4 ? 'ult' : 'skill';
    m.at = c.s.tick;
    if (slot === ULT_SLOT) m.rv = Math.max(m.rv, c.s.tick + secs(ab.windup)); // ninguém carrega a suprema escondido
    if (ab.windup > 0) m.cast = { slot, t: Math.max(1, secs(ab.windup)) };
    else releaseAbility(c, idx, slot, ab);
    return;
  }
}

function stepWalk(c: Ctx, idx: number, m: Mage, b: number): void {
  let dx = (b & Btn.Right ? 1 : 0) - (b & Btn.Left ? 1 : 0);
  let dy = (b & Btn.Down ? 1 : 0) - (b & Btn.Up ? 1 : 0);
  if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
  const charm = statusValue(m, 'charm');
  if (charm) { // anda até quem encantou e para a um passo dele
    const foe = c.s.mages[other(idx)], fx = foe.x - m.x, fy = foe.y - m.y, d = Math.hypot(fx, fy);
    const k = d > BODY_R * 3 && !foe.dead ? charm / d : 0;
    dx = fx * k; dy = fy * k;
  }
  const airborne = hasStatus(m, 'air');
  const ground = airborne ? 'floor' : terrainAt(c.map, m.x, m.y);
  let speed = mageDef(m).speed * paceScale(c.s) * (1 + statusValue(m, 'haste')) * (1 - statusValue(m, 'slow'));
  if (m.cast) speed *= CAST_SLOW;
  const swift = mageDef(m).sails;
  if (swift && !airborne && liquidAt(c.s, c.map, m.x, m.y)) speed *= swift;
  else if (ground === 'water' && !swift) speed *= 0.62;
  if (hasStatus(m, 'root')) speed = 0;
  if (ground === 'ice') {
    m.vx = q(m.vx + (dx * speed * 1.12 - m.vx) * ICE_GRIP);
    m.vy = q(m.vy + (dy * speed * 1.12 - m.vy) * ICE_GRIP);
  } else { m.vx = q(dx * speed); m.vy = q(dy * speed); }
  moveBody(c.s, c.map, m, (m.vx + m.kx) / TICK_RATE, (m.vy + m.ky) / TICK_RATE, BODY_R, idx);
  m.x = q(m.x); m.y = q(m.y);
  const decay = airborne ? 0.95 : 0.8;
  m.kx = Math.abs(m.kx) < 6 ? 0 : q(m.kx * decay);
  m.ky = Math.abs(m.ky) < 6 ? 0 : q(m.ky * decay);
}

function stepDash(c: Ctx, idx: number, m: Mage): void {
  const d = m.dash!;
  const sp = spec(DASHES, d.s);
  const total = Math.max(1, secs(sp.time));
  if (sp.trail && d.t % Math.max(1, secs(sp.trailEvery ?? 0.1)) === 0) addZone(c, sp.trail, idx, m.x, m.y, 0);
  const step = (sp.distance / total) * (mageDef(m).sails && liquidAt(c.s, c.map, m.x, m.y) ? SURF_DASH : 1);
  moveBody(c.s, c.map, m, d.dx * step, d.dy * step, BODY_R, idx);
  m.x = q(m.x); m.y = q(m.y);
  m.vx = q(d.dx * step * TICK_RATE * 0.5); m.vy = q(d.dy * step * TICK_RATE * 0.5);
  const foeIdx = other(idx), foe = c.s.mages[foeIdx];
  if (!d.hit && sp.damage > 0) strikeFoes(c, (sm, r) => (sm.x - m.x) ** 2 + (sm.y - m.y) ** 2 <= (sp.radius + r) ** 2 && (d.hit = true), { dmg: sp.damage, src: idx, x: m.x - d.dx * 20, y: m.y - d.dy * 20, ...(sp.knockback ? { knock: sp.knockback } : {}), ...(sp.status ? { status: sp.status } : {}) });
  if (!d.hit && sp.damage > 0 && !c.s.story && targetable(foe) && touchesMage(foe, m.x, m.y - 6, sp.radius)) {
    d.hit = true;
    hurtMage(c, foeIdx, sp.damage, { x: foe.x, y: foe.y, src: idx, s: d.s });
    if (sp.knockback) knock(c, foeIdx, m.x - d.dx * 20, m.y - d.dy * 20, sp.knockback);
    sp.status?.forEach((s) => applyStatus(c, foeIdx, s));
  }
  if (++d.t >= total) m.dash = null;
}
