import { STORY_CHARGE, ULT, secs } from '../constants.ts';
import { ULT_EFFECTS } from '../content/registry.ts';
import { q } from '../math.ts';
import type { Mage } from '../state.ts';
import { gainCharge } from './charge.ts';
import { type Ctx, dueling, stilled } from './ctx.ts';
import { pend } from './halt.ts';
import { armorScale, grace, maxHp, risesAgain, sharedCure, spared, turnsBack } from './story/gifts.ts';
import { applyStatus, getStatus, hasStatus, removeStatus, statusValue } from './status.ts';

export interface HitInfo {
  x: number; y: number;
  /** Índice do mago que causou, ou -1. */
  src: number;
  /** Efeito que causou, para o teto de dano das supremas. */
  s?: string;
  /** Quem ganha carga por este dano, quando não há `src` (queimadura). */
  credit?: number;
  /** Veio de uma suprema, mas fora do teto dela (queimadura). */
  ult?: boolean;
  /** Dano contínuo: não interrompe animação. */
  soft?: boolean;
  /** Já traz o bônus de quem bateu: dano guardado no tempo parado. */
  settled?: boolean;
  /** Ignora escudo e invulnerabilidade (morte súbita). */
  raw?: boolean;
}

/** Único lugar que tira vida de mago. Devolve o dano que passou. */
export function hurtMage(c: Ctx, idx: number, amount: number, hit: HitInfo): number {
  const m = c.s.mages[idx as 0 | 1];
  if (m.dead || m.ghost || c.s.phase !== 'fight' || amount <= 0) return 0;
  if (!hit.raw && (hasStatus(m, 'invuln') || c.s.tick < (c.s.story?.safe?.[idx as 0 | 1] ?? 0))) return 0;
  const src = hit.src === 0 || hit.src === 1 ? c.s.mages[hit.src] : undefined;
  const force = src && !hit.settled ? 1 + statusValue(src, 'power') : 1;
  if (src && !hit.raw && stilled(c.s, idx)) { pend(c, idx as 0 | 1, amount * force, hit.x, hit.y); return 0; }
  let dmg = amount * armorScale(c.s, idx) * force;
  const shield = hit.raw ? undefined : getStatus(m, 'shield');
  if (shield) {
    const absorbed = Math.min(shield.v, dmg);
    shield.v = q(shield.v - absorbed);
    dmg -= absorbed;
    c.ev.push({ k: 'block', m: idx, x: hit.x, y: hit.y });
    if (shield.v <= 0) removeStatus(m, 'shield');
  }
  const ult = src && hit.s !== undefined && ULT_EFFECTS.has(hit.s);
  if (ult) dmg = Math.min(dmg, ULT.cap - src.ud);
  dmg = q(Math.min(dmg, m.hp));
  if (dmg <= 0) return 0;
  m.hp = q(m.hp - dmg);
  if (ult) src.ud = q(src.ud + dmg);
  const by = src ? hit.src : hit.credit;
  if ((by === 0 || by === 1) && by !== idx) charge(c, c.s.mages[by], m, dmg, !!ult || !!hit.ult);
  m.rv = c.s.tick + secs(0.6);
  c.ev.push({ k: 'hit', m: idx, x: q(hit.x), y: q(hit.y), dmg });
  if (!hit.soft) {
    removeStatus(m, 'invis');
    if (m.an === 'none' || m.an === 'hurt') { m.an = 'hurt'; m.at = c.s.tick; }
  }
  if (m.hp <= 0 && turnsBack(c.s, idx)) {
    const [x, y, hp] = m.hist as [number, number, number]; c.s.story!.six = c.s.story!.at;
    c.ev.push({ k: 'blink', m: idx, x: m.x, y: m.y, x2: x, y2: y }); Object.assign(m, { x, y, kx: 0, ky: 0, hp: Math.max(20, hp), hist: [] });
    applyStatus(c, idx, { k: 'invuln', t: 1.5 }); c.ev.push({ k: 'story', e: 'rose', v: 1 });
  } else if (m.hp <= 0 && spared(c.s, idx)) {
    c.s.story!.sent = c.s.story!.at; m.hp = 1; applyStatus(c, idx, { k: 'invuln', t: 0.6 }); applyStatus(c, idx, { k: 'shield', t: 5, v: 30 }); c.ev.push({ k: 'story', e: 'rose', v: 2 });
  } else if (m.hp <= 0 && risesAgain(c.s)) {
    c.s.story!.rose = true; m.hp = 45;
    applyStatus(c, idx, { k: 'invuln', t: 2 });
    c.ev.push({ k: 'story', e: 'rose', v: 0 });
  } else if (m.hp <= 0 && !dueling(c.s)) { // no último duelo, quem decide é engine/story/duel.ts
    m.dead = true; m.cast = null; m.dash = null; m.st = []; m.at = c.s.tick;
    c.ev.push({ k: 'death', m: idx, x: m.x, y: m.y });
  } else if (c.s.story && !hit.soft && !hit.raw && grace(c.s) > 0) (c.s.story.safe ??= [0, 0])[idx as 0 | 1] = c.s.tick + secs(grace(c.s));
  return dmg;
}

/** Carga de um golpe entre magos. No x1, a suprema só enche a barra de quem apanha dela: uma não puxa a outra. */
function charge(c: Ctx, by: Mage, m: Mage, dmg: number, ult: boolean): void {
  const { dealt, taken } = c.s.story ? STORY_CHARGE : ULT;
  if (!ult || c.s.story) gainCharge(c.s, by, dmg * dealt);
  gainCharge(c.s, m, dmg * taken);
}

export function healMage(c: Ctx, idx: number, amount: number, passed = false): void {
  if (!passed && sharedCure(c.s)) healMage(c, idx ? 0 : 1, amount * sharedCure(c.s), true);
  const m = c.s.mages[idx as 0 | 1];
  if (m.dead) return;
  const v = q(Math.min(amount, maxHp(c.s) - m.hp));
  if (v <= 0) return;
  m.hp = q(m.hp + v);
  c.ev.push({ k: 'heal', m: idx, x: m.x, y: m.y, v });
}

export function knock(c: Ctx, idx: number, fromX: number, fromY: number, force: number): void {
  const m = c.s.mages[idx as 0 | 1];
  if (m.dead || m.ghost || hasStatus(m, 'invuln')) return;
  const dx = m.x - fromX, dy = m.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  m.kx = q(m.kx + (dx / len) * force);
  m.ky = q(m.ky + (dy / len) * force);
}
