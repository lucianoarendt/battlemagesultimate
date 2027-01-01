import { TAU, angleDiff, clamp, dist2, q } from '../../math.ts';
import { STORY_CHARGE, TICK_RATE, secs } from '../../constants.ts';
import { FOES } from '../../content/story/foes.ts';
import type { StatusSpec } from '../../content/types.ts';
import type { FoeAttack, FoeDef } from '../../content/story/types.ts';
import { rand, randRange } from '../../rng.ts';
import type { Blow, Foe, Mage, Summon } from '../../state.ts';
import { gainCharge } from '../charge.ts';
import { moveBody, touchesMage } from '../collision.ts';
import { type Ctx, FOE, WILD, hostile, nextId, stilled, targetable } from '../ctx.ts';
import { STORY } from '../../content/story/relics.ts';
import { healMage, hurtMage, knock } from '../damage.ts';
import { castZone, shootProjectile } from '../spawn.ts';
import { hasStatus, statusValue } from '../status.ts';
import { hurtSurroundings } from '../targets.ts';
import { brush, conduct, giveBack, ride } from './current.ts';
import { clockFloor, clockScale, stepClock } from './clock.ts';
import { fell, hatch, openBack, paceOf, stepEcho, stopped, unstamp, windNext, windUp } from './siren.ts';
import { baronFloor, baronScale, stepBaron } from './lawn.ts';
import { hugFloor, hugScale, kissBear, stepHug } from './hug.ts';
import { bill, duty, mirror } from './posts.ts';
import { SPITE, beloved, captain, gallop, kissed, lidded, loose, mood, quicken, rankSpot, sideOf, snap, sour } from './perfume.ts';
import { heat, iron, ironFloor, ironScale, pry, squeeze } from './forge.ts';
import { cut, dive, hullFloor, hullScale, ram, shatter, statue } from './ice.ts';
import { burnScale, chargeScale, handled, harvests, hurry, powerScale, preyScale, slowScale, thirdScale } from './gifts.ts';

/** Dano na história enche a barra mais devagar: há muito mais em que bater. */
const CHARGE = 0.3;
const RISE = secs(0.9);
const CHILL_FREEZE = 4;
/** O que passa por um escudo de frente e por uma couraça fechada, e o que uma couraça aberta sofre. */
const BLOCKED = 0.15, PLATED = 0.2, BARE = 1.5;

export const foeDef = (sm: Summon): FoeDef => FOES[sm.s]!;
export const standing = (sm: Summon): sm is Summon & { e: Foe } => !!sm.e && sm.hp > 0;
export const foesLeft = (c: Ctx): number => c.s.sums.reduce((n, sm) => n + (sm.e && !foeDef(sm).tape ? 1 : 0), 0);

export function spawnFoe(c: Ctx, id: string, x: number, y: number, look?: number): Summon {
  const def = FOES[id]!;
  c.s.sums.push({
    id: nextId(c.s), s: id, o: FOE, x: q(x), y: q(y), hp: def.hp, t: secs(9999), cd: 0, f: q(look ?? Math.PI / 2),
    e: { act: -1, wind: 0, after: 0, rest: secs(randRange(c.s, 0.2, 0.9)), rise: RISE, inv: 0, phase: 1, kx: 0, ky: 0, st: [], hurt: -99, go: false, ...(def.clockwork ? { post: { x: q(x), y: q(y) }, coil: windUp(c.s) } : {}) },
  });
  c.ev.push({ k: 'summon', x: q(x), y: q(y), s: id });
  return c.s.sums[c.s.sums.length - 1]!;
}

/** O alvo mais perto de um ponto, para quem é do lado `owner`: inimigo da história ou mago. */
export type Prey = { x: number; y: number; m?: 0 | 1; f?: Summon };
export function prey(c: Ctx, owner: number, x: number, y: number, reach = Infinity): Prey | null {
  const spot = owner === FOE && c.s.story?.dark ? c.s.story.spot : undefined; if (spot) return { x: spot.x, y: spot.y };
  let best: Prey | null = null, bd = reach ** 2;
  for (const sm of c.s.sums) {
    if (sm.hp <= 0 || !hostile(c.s, sm.o, owner) || (sm.e && sm.e.rise > 0) || owner === WILD + sm.id || (sm.e && lidded(sm))) continue;
    const d = dist2(sm.x, sm.y, x, y);
    if (d < bd) { bd = d; best = { x: sm.x, y: sm.y, f: sm }; }
  }
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i], d = dist2(m.x, m.y, x, y);
    if (hostile(c.s, i, owner) && targetable(m) && !hasStatus(m, 'invis') && d < bd) { bd = d; best = { x: m.x, y: m.y, m: i }; }
  }
  return best;
}

/** Couraça fechada, aberta (presa por raízes) ou nenhuma. */
export function plating(sm: Summon): 'shut' | 'bare' | null { const e = sm.e, p = e && foeDef(sm).plated; return !p || e.phase < p.phase ? null : has(e, 'root') ? 'bare' : 'shut'; }
/** Um escudo só vale de frente, e baixa enquanto o dono se recompõe de um golpe. */
function shielded(sm: Summon, e: Foe, b: Blow): boolean {
  if (!foeDef(sm).shield || has(e, 'stun') || (e.act >= 0 && e.wind <= 0)) return false;
  return Math.cos(Math.atan2(b.y - sm.y, b.x - sm.x) - sm.f) > 0.42;
}
/** Único lugar que tira vida de inimigo. */
export function strikeFoe(c: Ctx, sm: Summon, b: Blow): void {
  const e = sm.e;
  if (!e || sm.hp <= 0 || e.rise > 0 || e.inv > 0 || !hostile(c.s, sm.o, b.src) || b.src === WILD + sm.id) return;
  if (foeDef(sm).heart && b.status?.some((s) => s.k === 'charm')) { kissed(c, sm); if (sm.hp <= 0) return; b = { ...b, status: b.status.filter((s) => s.k !== 'charm') }; }
  if (foeDef(sm).hugs && b.status?.some((s) => s.k === 'charm')) kissBear(c, sm);
  if (lidded(sm)) { if (b.dmg > 0) c.ev.push({ k: 'foeblock', id: sm.id, x: q(sm.x), y: q(sm.y - foeDef(sm).radius) }); return; }
  if (stilled(c.s, sm.o)) { c.s.halt!.foes.push({ id: sm.id, b }); c.ev.push({ k: 'pend', x: q(sm.x), y: q(sm.y - foeDef(sm).radius), dmg: b.dmg }); return; }
  const def = foeDef(sm), src = b.src === 0 || b.src === 1 ? c.s.mages[b.src] : undefined;
  const plate = b.inside ? null : plating(sm), held = !b.inside && shielded(sm, e, b);
  // Só as raízes de quem joga abrem a couraça: a IA não resolve o chefe sozinha.
  const root = plate === 'shut' && handled(c.s, b.src) ? b.status?.find((s) => s.k === 'root') : undefined;
  if (root) { afflict(sm, { k: 'root', t: def.plated!.open }); Object.assign(e, { act: -1, wind: 0, after: 0, rest: secs(1.2) }); c.ev.push({ k: 'story', e: 'bare', v: sm.id }); }
  if (e.hold) pry(c, sm, b.src, b.dmg);
  if (b.status?.some((s) => s.k === 'burn')) heat(sm);
  const cold = !!b.status?.some((s) => s.k === 'chill' || s.k === 'stun'), broken = b.src >= 0 && b.dmg > 0 ? shatter(c, sm) : 1;
  const dull = !b.inside && (iron(sm) === 'cold' || hullScale(sm) < 1 || hugScale(c, sm) < 1 || baronScale(c.s, sm) < 1);
  const third = src && b.basic && b.dmg > 0 ? thirdScale(c.s, b.src as 0 | 1, sm.id) : 1;
  const dmg = q(Math.min(Math.max(0, sm.hp - Math.max(ironFloor(c, sm), hullFloor(sm), clockFloor(sm), hugFloor(sm), baronFloor(sm))), b.dmg * (b.src >= WILD ? SPITE : 1) * broken * (b.inside ? 1 : ironScale(sm) * hullScale(sm) * openBack(sm) * clockScale(sm) * hugScale(c, sm) * baronScale(c.s, sm)) * (held ? BLOCKED : root || plate === 'bare' ? BARE : plate ? PLATED : 1) * (src ? powerScale(c.s, b.src) * third * preyScale(c.s, sm) * (1 + statusValue(src, 'power')) : 1)));
  if (dmg > 0 && (held || dull || (plate === 'shut' && !root))) c.ev.push({ k: 'foeblock', id: sm.id, x: q(sm.x), y: q(sm.y - def.radius) });
  if (dmg > 0) {
    sm.hp = q(sm.hp - dmg); e.hurt = c.s.tick;
    c.ev.push({ k: 'foehit', id: sm.id, x: q(sm.x), y: q(sm.y - def.radius), dmg });
    if (src) { gainCharge(c.s, src, dmg * STORY_CHARGE.dealt * CHARGE * chargeScale(c.s)); if (b.steal) healMage(c, b.src, dmg * b.steal * STORY.steal); }
  }
  if (!b.inside) conduct(c, sm, b.src, dmg);
  if (held || statue(c, sm, b.src, cold)) return;
  if (b.knock) shove(sm, b.x, b.y, b.knock);
  b.status?.forEach((s) => { if (!def.plated || s.k !== 'root') afflict(sm, s.k === 'burn' ? { ...s, t: s.t * burnScale(c.s, b.src) } : s.k === 'slow' ? { ...s, t: s.t * slowScale(c.s, b.src) } : s); });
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
  const t = secs(sp.t * ((def.boss || def.big) && hard && !def.plated ? (def.boss ? 0.2 : 0.4) : def.plated && sp.k !== 'root' && hard ? 0.2 : 1)), v = sp.v ?? 1, cur = e.st.find((s) => s.k === sp.k);
  if (sp.k === 'chill' && (cur?.v ?? 0) + v >= CHILL_FREEZE) { e.st = e.st.filter((s) => s.k !== 'chill'); afflict(sm, { k: 'stun', t: 0.9 }); return; }
  if (cur) { cur.t = Math.max(cur.t, t); cur.v = sp.k === 'chill' ? cur.v + v : Math.max(cur.v, v); } else e.st.push({ k: sp.k, t, v });
  if (hard && sp.k !== 'root' && !def.boss && !def.big) { e.act = -1; e.wind = 0; }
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
  if (stilled(c.s, sm.o)) return;
  moveBody(c.s, c.map, sm, dx, dy, Math.min(foeDef(sm).radius, 24), sm.o); sm.x = q(sm.x); sm.y = q(sm.y);
}

const has = (e: Foe, k: string): boolean => e.st.some((s) => s.k === k);
const val = (e: Foe, k: string): number => e.st.find((s) => s.k === k)?.v ?? 0;

/** Um tick de vida. Devolve false quando o inimigo cai. */
export function stepFoe(c: Ctx, sm: Summon): boolean {
  const e = sm.e!, def = foeDef(sm);
  if (def.tape) return stepEcho(c, sm);
  if (sm.hp <= 0) { fall(c, sm); return false; }
  if (e.rise > 0) { e.rise--; return true; }
  if (def.flees && sm.hp <= def.hp * def.flees) { c.ev.push({ k: 'foeact', s: sm.s, a: 'foge', x: sm.x, y: sm.y }); if (def.stamper) unstamp(c); return false; }
  if (e.inv > 0) e.inv--;
  for (const s of e.st) s.t--;
  if (has(e, 'burn') && c.s.tick % 10 === 0) strikeFoe(c, sm, { dmg: q((val(e, 'burn') * 10) / TICK_RATE), src: 0, x: sm.x, y: sm.y });
  e.st = e.st.filter((s) => s.t > 0);
  if (e.rest > 0) e.rest--;
  e.go = false;
  mood(c, sm);
  if (def.rail && gallop(c, sm)) return true;
  if (def.clock) { stepClock(c, sm); return true; }
  if (def.baron) { stepBaron(c, sm as Summon & { e: Foe }); return true; }
  if (def.hugs) { stepHug(c, sm as Summon & { e: Foe }); return true; }
  if (e.coil) e.coil--;
  if (squeeze(c, sm) || (e.stuck ?? 0) > 0) return true;
  const held = has(e, 'stun') || e.inv > 0 || (e.act < 0 && stopped(sm)) || (!!def.bills && bill(c, sm as Summon & { e: Foe })), lead = def.ranks ? captain(c, sm) : null, love = def.heart ? beloved(c, sm) : null;
  const post = (def.mans || def.prunes) && !held ? duty(c, sm as Summon & { e: Foe }) : null;
  const errand = love ?? post?.go ?? (def.winds ? windNext(c, sm) : null), target = post?.at ?? (lead ? { x: sm.x + Math.cos(lead.f) * 200, y: sm.y + Math.sin(lead.f) * 200 } : prey(c, sideOf(sm), sm.x, sm.y));
  let vx = 0, vy = 0;
  if (def.mirrors) { if (!held) ({ vx, vy } = mirror(c, sm as Summon & { e: Foe })); }
  else if (!held && errand) {
    const dx = errand.x - sm.x, dy = errand.y - sm.y, d = Math.hypot(dx, dy); if (d > 1) { sm.f = q(Math.atan2(dy, dx)); if (!has(e, 'root')) { const v = def.speed * (1 - Math.min(0.8, val(e, 'slow'))); vx = (dx / d) * v; vy = (dy / d) * v; e.go = true; } }
  } else if (!held && lead && e.act < 0) {
    const to = rankSpot(lead, e.line!.slot), dx = to.x - sm.x, dy = to.y - sm.y, d = Math.hypot(dx, dy); sm.f = lead.f;
    if (lead.e!.act >= 0 && lead.e!.wind > 0) { e.act = lead.e!.act; e.wind = lead.e!.wind; e.after = 0; }
    else if (d > 3 && !has(e, 'root')) { const v = Math.min(d * 8, def.speed * 1.5) * (1 - Math.min(0.8, val(e, 'slow'))); vx = (dx / d) * v; vy = (dy / d) * v; e.go = true; }
  } else if (!held && target) {
    const dx = target.x - sm.x, dy = target.y - sm.y, d = Math.hypot(dx, dy) || 1;
    if (e.act >= 0) attack(c, sm, e, def.attacks[e.act]!, dx, dy);
    else {
      face(sm, def, dx, dy);
      if (def.dives && e.rest <= 0 && d > 170 && dive(c, sm, target)) return true;
      const next = e.rest <= 0 ? choose(c, sm, e, def, d) : -1;
      if (next >= 0) { const a = def.attacks[next]!; e.act = next; e.wind = Math.max(1, secs(a.windup)); e.after = 0; c.ev.push({ k: 'foeact', s: sm.s, a: a.anim, x: sm.x, y: sm.y }); }
      else if (!has(e, 'root')) {
        const go = d > def.keep + 8 ? 1 : d < def.keep * 0.6 && def.keep > 60 ? -0.8 : 0, side = go === 0 && def.keep > 60 ? (sm.id % 2 ? 0.45 : -0.45) : 0;
        const v = def.speed * (1 - Math.min(0.8, val(e, 'slow'))) * (1 - Math.min(0.6, val(e, 'chill') * 0.12)) * paceOf(sm) * quicken(sm);
        vx = ((dx * go - dy * side) / d) * v; vy = ((dy * go + dx * side) / d) * v;
        e.go = go !== 0 || side !== 0;
      }
    }
  }
  if (def.dynamo) { ride(c, sm, held ? null : target); return true; }
  drift(c, sm, (vx + e.kx) / TICK_RATE, (vy + e.ky) / TICK_RATE);
  e.kx = Math.abs(e.kx) < 6 ? 0 : q(e.kx * 0.8); e.ky = Math.abs(e.ky) < 6 ? 0 : q(e.ky * 0.8);
  if (!def.boss && !def.big && !def.box && !lead) for (const o of c.s.sums) if (o !== sm && o.e && dist2(o.x, o.y, sm.x, sm.y) < (def.radius + foeDef(o).radius + 4) ** 2) { sm.x = q(sm.x + Math.sign(sm.x - o.x || sm.id - o.id) * 0.9); sm.y = q(sm.y + Math.sign(sm.y - o.y || 1) * 0.6); }
  return true;
}

function choose(c: Ctx, sm: Summon, e: Foe, def: FoeDef, d: number): number {
  const can = def.attacks.map((a, i) => ({ a, i })).filter(({ a }) => d >= a.min && d <= a.max && (a.phase ?? 1) <= e.phase && e.phase <= (a.last ?? 9) && (!a.calls || foesLeft(c) < 4) && (!a.duo || c.s.mages.every(targetable)) && a.weight !== 0 && (!a.mood || (a.mood === 'sour') === sour(sm)) && !(a.rush && has(e, 'root')));
  let r = rand(c.s) * can.reduce((n, { a }) => n + (a.weight ?? 1), 0);
  for (const { a, i } of can) { r -= a.weight ?? 1; if (r <= 0) return i; }
  return -1;
}

/** Quem carrega escudo gira devagar: dá para passar pelas costas. */
function face(sm: Summon, def: FoeDef, dx: number, dy: number): void {
  if (def.nest) return;
  const to = Math.atan2(dy, dx), turn = (def.turns ?? 2.4) / TICK_RATE;
  sm.f = q(def.shield || (def.turns && !sm.e!.smile) ? sm.f + clamp(angleDiff(to, sm.f), -turn, turn) : to);
}
const settle = (a: FoeAttack): number => a.hold ?? Math.min(1.3, Math.max(0, ...a.effects.map((x) => (x.type === 'zone' ? x.delay + (x.stepDelay ?? 0) * ((x.count ?? 1) - 1) : 0))));
/** A investida: reta, depois do aviso, até acabar ou bater em algo. Bater deixa tonto. */
function rush(c: Ctx, sm: Summon, e: Foe, a: FoeAttack): void {
  const r = a.rush!, t = secs(settle(a) + r.time + a.after) - e.after - secs(settle(a));
  if (t < 0 || t >= secs(r.time)) return;
  if (t === 0) e.hit = false;
  const x = sm.x, y = sm.y, step = r.speed / TICK_RATE;
  drift(c, sm, Math.cos(sm.f) * step, Math.sin(sm.f) * step); e.go = true;
  if (ram(c, sm)) return;
  if (r.cuts) cut(c, { x: sm.x, y: sm.y, a: 0 }, { radius: 14 });
  if (!e.hit) for (const i of [0, 1] as const) {
    const m = c.s.mages[i];
    if (!targetable(m) || !touchesMage(m, sm.x, sm.y - 6, r.radius)) continue;
    e.hit = true; hurtMage(c, i, r.damage, { x: m.x, y: m.y, src: FOE }); knock(c, i, x - Math.cos(sm.f) * 20, y - Math.sin(sm.f) * 20, r.knock);
  }
  if (Math.hypot(sm.x - x, sm.y - y) > step * 0.45) return;
  hurtSurroundings(c, sm.x + Math.cos(sm.f) * 20, sm.y + Math.sin(sm.f) * 20, r.radius, 30, FOE, true);
  e.after = secs(a.after); afflict(sm, { k: 'stun', t: foeDef(sm).boss ? 5 : foeDef(sm).big ? 3.5 : 1.1 }); // chefe e máquina aguentam: para eles vale só uma parte
  c.ev.push({ k: 'foeact', s: sm.s, a: 'bate', x: sm.x, y: sm.y });
}

/** Em que ponto do golpe o inimigo está, em segundos. Negativo enquanto arma, zero ao soltar, `total` no fim. */
export function foeClock(sm: Summon): { act: FoeAttack; t: number; total: number } | null {
  const e = sm.e, act = e && e.act >= 0 ? foeDef(sm).attacks[e.act] : undefined; if (!e || !act) return null;
  const total = secs(settle(act) + (act.rush?.time ?? 0) + act.after);
  return { act, t: (e.wind > 0 ? -e.wind : total - e.after) / TICK_RATE, total: total / TICK_RATE };
}

/** A faixa que uma investida em curso, ou o pássaro que vai sair, ainda vai varrer, para quem precisa desviar. */
export function rushLane(sm: Summon): { x: number; y: number; a: number; length: number; radius: number } | null {
  const e = sm.e, nest = e && foeDef(sm).nest; if (e && nest && e.act >= 0 && e.wind > 0) return { x: sm.x, y: sm.y, a: sm.f, length: nest.length, radius: 26 };
  const a = e && e.act >= 0 && e.wind <= 0 ? foeDef(sm).attacks[e.act]! : null;
  return !e || !a?.rush || e.after < secs(a.after) ? null : { x: sm.x, y: sm.y, a: sm.f, length: a.rush.speed * a.rush.time, radius: a.rush.radius };
}

/** A mira acompanha o alvo durante a preparação e trava no golpe: daí em diante, sair da frente resolve. */
function attack(c: Ctx, sm: Summon, e: Foe, a: FoeAttack, dx: number, dy: number): void {
  if (e.wind > 0) {
    if (!a.snap || e.wind > secs(0.6)) face(sm, foeDef(sm), dx, dy); // a câmera trava a mira antes do último clique
    if (--e.wind > 0) return;
    const side = sideOf(sm), aim = foeDef(sm).ranks && loose(c, sm) ? sm.f + randRange(c.s, -0.24, 0.24) : sm.f;
    if (a.snap) snap(c, sm, a.snap);
    const body: Pick<Mage, 'x' | 'y' | 'ad'> = { x: sm.x, y: sm.y, ad: Math.hypot(dx, dy) };
    // Uma varredura começa antes do alvo e passa por ele.
    for (const x of a.effects) if (x.type === 'projectile') shootProjectile(c, a.returns ? { ...x, count: giveBack(e, x.count ?? 1) } : x, side, sm.x, sm.y, aim); else castZone(c, x, side, body, sm.f - ((x.turn ?? 0) * ((x.count ?? 1) - 1)) / 2);
    if (foeDef(sm).nest) hatch(c, sm);
    if (a.calls) for (let i = 0; i < a.calls.count; i++) { const at = (i / a.calls.count) * TAU + sm.f + 0.8; const b = { x: sm.x, y: sm.y }; moveBody(c.s, c.map, b, Math.cos(at) * 90, Math.sin(at) * 90, 14, FOE); spawnFoe(c, a.calls.foe, b.x, b.y); }
    e.after = Math.max(1, secs(settle(a) + (a.rush?.time ?? 0) + a.after));
    return;
  }
  if (a.rush) rush(c, sm, e, a);
  if (a.brushes) brush(c, sm, a, secs(settle(a) + a.after) - e.after);
  if (--e.after <= 0) {
    const d = Math.hypot(dx, dy), next = a.follow ? foeDef(sm).attacks.findIndex((x) => x.anim === a.follow && d <= x.max) : -1;
    if (next >= 0) { const n = foeDef(sm).attacks[next]!; e.act = next; e.wind = Math.max(1, secs(n.windup)); c.ev.push({ k: 'foeact', s: sm.s, a: n.anim, x: sm.x, y: sm.y }); return; }
    e.act = -1; e.rest = secs(a.rest * randRange(c.s, 0.8, 1.25) * (e.phase > 1 ? 0.65 : 1));
  }
}

function fall(c: Ctx, sm: Summon): void {
  c.ev.push({ k: 'foedeath', s: sm.s, x: sm.x, y: sm.y }); fell(c, sm);
  const { splits } = foeDef(sm); if (splits && iron(sm) === 'cold') for (const d of [-14, 14]) { const b = { x: sm.x, y: sm.y }; moveBody(c.s, c.map, b, d, 6, 9, FOE); spawnFoe(c, splits, b.x, b.y); }
  c.s.story!.frag += foeDef(sm).coin ?? 0;
  const early = hurry(c.s); if (early) for (const m of c.s.mages) m.cd = m.cd.map((t) => Math.max(0, t - early));
  if (harvests(c.s)) { const i = c.s.story!.lead, m = c.s.mages[i]; healMage(c, i, 2); if (!m.dead) m.mana = q(Math.min(200, m.mana + 20)); }
}
