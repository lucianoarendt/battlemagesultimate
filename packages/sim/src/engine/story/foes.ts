import { TAU, dist2, q } from '../../math.ts';
import { TICK_RATE, ULT, secs } from '../../constants.ts';
import { FOES } from '../../content/story/foes.ts';
import type { StatusSpec } from '../../content/types.ts';
import type { FoeAttack, FoeDef } from '../../content/story/types.ts';
import { rand, randRange } from '../../rng.ts';
import type { Foe, Mage, Summon } from '../../state.ts';
import { gainCharge } from '../charge.ts';
import { moveBody } from '../collision.ts';
import { type Ctx, FOE, hostile, nextId, targetable } from '../ctx.ts';
import { STORY } from '../../content/story/relics.ts';
import { healMage } from '../damage.ts';
import { castZone, shootProjectile } from '../spawn.ts';
import { hasStatus, statusValue } from '../status.ts';
import { chargeScale, harvests, powerScale } from './gifts.ts';

/** Dano na história enche a barra mais devagar: há muito mais em que bater. */
const CHARGE = 0.3;
const RISE = secs(0.9);
const CHILL_FREEZE = 4;

export const foeDef = (sm: Summon): FoeDef => FOES[sm.s]!;
export const standing = (sm: Summon): sm is Summon & { e: Foe } => !!sm.e && sm.hp > 0;
export const foesLeft = (c: Ctx): number => c.s.sums.reduce((n, sm) => n + (sm.e ? 1 : 0), 0);

export function spawnFoe(c: Ctx, id: string, x: number, y: number): void {
  const def = FOES[id]!;
  c.s.sums.push({
    id: nextId(c.s), s: id, o: FOE, x: q(x), y: q(y), hp: def.hp, t: secs(9999), cd: 0, f: q(Math.PI / 2),
    e: { act: -1, wind: 0, after: 0, rest: secs(randRange(c.s, 0.2, 0.9)), rise: RISE, inv: 0, phase: 1, kx: 0, ky: 0, st: [], hurt: -99, go: false },
  });
  c.ev.push({ k: 'summon', x: q(x), y: q(y), s: id });
}

/** O alvo mais perto de um ponto, para quem é do lado `owner`: inimigo da história ou mago. */
export type Prey = { x: number; y: number; m?: 0 | 1; f?: Summon };
export function prey(c: Ctx, owner: number, x: number, y: number, reach = Infinity): Prey | null {
  let best: Prey | null = null, bd = reach ** 2;
  for (const sm of c.s.sums) {
    if (sm.hp <= 0 || !hostile(c.s, sm.o, owner) || (sm.e && sm.e.rise > 0)) continue;
    const d = dist2(sm.x, sm.y, x, y);
    if (d < bd) { bd = d; best = { x: sm.x, y: sm.y, f: sm }; }
  }
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i], d = dist2(m.x, m.y, x, y);
    if (hostile(c.s, i, owner) && targetable(m) && !hasStatus(m, 'invis') && d < bd) { bd = d; best = { x: m.x, y: m.y, m: i }; }
  }
  return best;
}

export interface Blow {
  dmg: number; /** Quem bateu: 0, 1 ou -1 (cenário). */ src: number;
  /** De onde vem o empurrão. */ x: number; y: number;
  knock?: number; status?: readonly StatusSpec[]; steal?: number;
}
/** Único lugar que tira vida de inimigo. */
export function strikeFoe(c: Ctx, sm: Summon, b: Blow): void {
  const e = sm.e;
  if (!e || sm.hp <= 0 || e.rise > 0 || e.inv > 0 || !hostile(c.s, sm.o, b.src)) return;
  const def = foeDef(sm), src = b.src === 0 || b.src === 1 ? c.s.mages[b.src] : undefined;
  const dmg = q(Math.min(sm.hp, b.dmg * (src ? powerScale(c.s) * (1 + statusValue(src, 'power')) : 1)));
  if (dmg > 0) {
    sm.hp = q(sm.hp - dmg); e.hurt = c.s.tick;
    c.ev.push({ k: 'foehit', id: sm.id, x: q(sm.x), y: q(sm.y - def.radius), dmg });
    if (src) { gainCharge(src, dmg * ULT.dealt * CHARGE * chargeScale(c.s)); if (b.steal) healMage(c, b.src, dmg * b.steal * STORY.steal); }
  }
  if (b.knock) shove(sm, b.x, b.y, b.knock);
  b.status?.forEach((s) => afflict(sm, s));
}
/** Fere todo inimigo que `touches` alcança, uma vez cada. */
export function strikeFoes(c: Ctx, touches: (sm: Summon, r: number) => boolean, b: Blow): void {
  if (!c.s.story || b.src === FOE) return;
  for (const sm of c.s.sums) if (standing(sm) && touches(sm, foeDef(sm).radius)) strikeFoe(c, sm, b);
}
export function shove(sm: Summon, fx: number, fy: number, force: number): void {
  const e = sm.e!, k = foeDef(sm).push, d = Math.hypot(sm.x - fx, sm.y - fy) || 1;
  e.kx = q(e.kx + ((sm.x - fx) / d) * force * k); e.ky = q(e.ky + ((sm.y - fy) / d) * force * k);
}
/** Estados num inimigo. O chefe quase não para. */
export function afflict(sm: Summon, sp: StatusSpec): void {
  const e = sm.e!, def = foeDef(sm), hard = ['stun', 'root', 'charm'].includes(sp.k);
  const t = secs(sp.t * (def.boss && hard ? 0.2 : 1)), v = sp.v ?? 1, cur = e.st.find((s) => s.k === sp.k);
  if (sp.k === 'chill' && (cur?.v ?? 0) + v >= CHILL_FREEZE) { e.st = e.st.filter((s) => s.k !== 'chill'); afflict(sm, { k: 'stun', t: 0.9 }); return; }
  if (cur) { cur.t = Math.max(cur.t, t); cur.v = sp.k === 'chill' ? cur.v + v : Math.max(cur.v, v); } else e.st.push({ k: sp.k, t, v });
  if (hard && sp.k !== 'root' && !def.boss) { e.act = -1; e.wind = 0; }
}

/** O Portão dos Mortos chama de volta quem é dele: o esqueleto passa a lutar por quem abriu o portão. */
export function claim(c: Ctx, owner: number, x: number, y: number, r: number): void {
  if (!c.s.story) return;
  const taken = c.s.sums.filter((sm) => standing(sm) && foeDef(sm).undead && foeDef(sm).push === 1 && dist2(sm.x, sm.y, x, y) < r * r);
  if (!taken.length) return;
  c.s.sums = c.s.sums.map((sm) => (taken.includes(sm) ? { id: sm.id, s: 'skeleton', o: owner, x: sm.x, y: sm.y, hp: 24, t: secs(9), cd: secs(0.7), f: sm.f } : sm));
  c.ev.push({ k: 'story', e: 'turn', v: taken.length });
}

/** Vento e correntezas: anda o inimigo sem passar por paredes. */
export function drift(c: Ctx, sm: Summon, dx: number, dy: number): void {
  moveBody(c.s, c.map, sm, dx, dy, Math.min(foeDef(sm).radius, 24), sm.o); sm.x = q(sm.x); sm.y = q(sm.y);
}

const has = (e: Foe, k: string): boolean => e.st.some((s) => s.k === k);
const val = (e: Foe, k: string): number => e.st.find((s) => s.k === k)?.v ?? 0;

/** Um tick de vida. Devolve false quando o inimigo cai. */
export function stepFoe(c: Ctx, sm: Summon): boolean {
  const e = sm.e!, def = foeDef(sm);
  if (sm.hp <= 0) { fall(c, sm); return false; }
  if (e.rise > 0) { e.rise--; return true; }
  if (e.inv > 0) e.inv--;
  for (const s of e.st) s.t--;
  if (has(e, 'burn') && c.s.tick % 10 === 0) strikeFoe(c, sm, { dmg: q((val(e, 'burn') * 10) / TICK_RATE), src: 0, x: sm.x, y: sm.y });
  e.st = e.st.filter((s) => s.t > 0);
  if (e.rest > 0) e.rest--;
  e.go = false;
  const stopped = has(e, 'stun') || e.inv > 0, target = prey(c, FOE, sm.x, sm.y);
  let vx = 0, vy = 0;
  if (!stopped && target) {
    const dx = target.x - sm.x, dy = target.y - sm.y, d = Math.hypot(dx, dy) || 1;
    if (e.act >= 0) attack(c, sm, e, def.attacks[e.act]!, dx, dy);
    else {
      sm.f = q(Math.atan2(dy, dx));
      const next = e.rest <= 0 ? choose(c, e, def, d) : -1;
      if (next >= 0) { const a = def.attacks[next]!; e.act = next; e.wind = Math.max(1, secs(a.windup)); e.after = 0; c.ev.push({ k: 'foeact', s: sm.s, a: a.anim, x: sm.x, y: sm.y }); }
      else if (!has(e, 'root')) {
        const go = d > def.keep + 8 ? 1 : d < def.keep * 0.6 && def.keep > 60 ? -0.8 : 0, side = go === 0 && def.keep > 60 ? (sm.id % 2 ? 0.45 : -0.45) : 0;
        const v = def.speed * (1 - Math.min(0.8, val(e, 'slow'))) * (1 - Math.min(0.6, val(e, 'chill') * 0.12));
        vx = ((dx * go - dy * side) / d) * v; vy = ((dy * go + dx * side) / d) * v;
        e.go = go !== 0 || side !== 0;
      }
    }
  }
  drift(c, sm, (vx + e.kx) / TICK_RATE, (vy + e.ky) / TICK_RATE);
  e.kx = Math.abs(e.kx) < 6 ? 0 : q(e.kx * 0.8); e.ky = Math.abs(e.ky) < 6 ? 0 : q(e.ky * 0.8);
  if (!def.boss) for (const o of c.s.sums) if (o !== sm && o.e && dist2(o.x, o.y, sm.x, sm.y) < (def.radius + foeDef(o).radius + 4) ** 2) { sm.x = q(sm.x + Math.sign(sm.x - o.x || sm.id - o.id) * 0.9); sm.y = q(sm.y + Math.sign(sm.y - o.y || 1) * 0.6); }
  return true;
}

function choose(c: Ctx, e: Foe, def: FoeDef, d: number): number {
  const can = def.attacks.map((a, i) => ({ a, i })).filter(({ a }) => d >= a.min && d <= a.max && (a.phase ?? 1) <= e.phase && (!a.calls || foesLeft(c) < 4));
  let r = rand(c.s) * can.reduce((n, { a }) => n + (a.weight ?? 1), 0);
  for (const { a, i } of can) { r -= a.weight ?? 1; if (r <= 0) return i; }
  return -1;
}

/** A mira acompanha o alvo durante a preparação e trava no golpe: daí em diante, sair da frente resolve. */
function attack(c: Ctx, sm: Summon, e: Foe, a: FoeAttack, dx: number, dy: number): void {
  if (e.wind > 0) {
    sm.f = q(Math.atan2(dy, dx));
    if (--e.wind > 0) return;
    const body: Pick<Mage, 'x' | 'y' | 'ad'> = { x: sm.x, y: sm.y, ad: Math.hypot(dx, dy) };
    // Uma varredura começa antes do alvo e passa por ele.
    for (const x of a.effects) if (x.type === 'projectile') shootProjectile(c, x, FOE, sm.x, sm.y, sm.f); else castZone(c, x, FOE, body, sm.f - ((x.turn ?? 0) * ((x.count ?? 1) - 1)) / 2);
    if (a.calls) for (let i = 0; i < a.calls.count; i++) { const at = (i / a.calls.count) * TAU + sm.f + 0.8; const b = { x: sm.x, y: sm.y }; moveBody(c.s, c.map, b, Math.cos(at) * 90, Math.sin(at) * 90, 14, FOE); spawnFoe(c, a.calls.foe, b.x, b.y); }
    const lead = Math.max(0, ...a.effects.map((x) => (x.type === 'zone' ? x.delay + (x.stepDelay ?? 0) * ((x.count ?? 1) - 1) : 0)));
    e.after = Math.max(1, secs((a.hold ?? Math.min(lead, 1.3)) + a.after));
    return;
  }
  if (--e.after <= 0) { e.act = -1; e.rest = secs(a.rest * randRange(c.s, 0.8, 1.25) * (e.phase > 1 ? 0.65 : 1)); }
}

function fall(c: Ctx, sm: Summon): void {
  c.ev.push({ k: 'foedeath', s: sm.s, x: sm.x, y: sm.y });
  if (harvests(c.s)) { const m = c.s.mages[0]; healMage(c, 0, 2); if (!m.dead) m.mana = q(Math.min(200, m.mana + 20)); }
}
