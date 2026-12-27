import { TICK_RATE, TILE, secs } from '../../constants.ts';
import type { MapDef } from '../../content/load-map.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import { COPPER_TRAIL, EIGHTH, JAR_BLAST, ORB_BLAST, SKY_BOLT } from '../../content/story/relics.ts';
import type { DungeonDef, FoeAttack, RoomDef } from '../../content/story/types.ts';
import type { ProjectileSpec } from '../../content/types.ts';
import { MAPS } from '../../content/maps/index.ts';
import { angleDiff, dist2, q, segDist2 } from '../../math.ts';
import { randRange } from '../../rng.ts';
import type { Foe, MatchState, Projectile, StoryBeat, Summon } from '../../state.ts';
import { charAt } from '../collision.ts';
import { type Ctx, FOE, targetable } from '../ctx.ts';
import { hurtMage, knock } from '../damage.ts';
import { addZone } from '../spawn.ts';
import { applyStatus, hasStatus } from '../status.ts';
import { beside } from './duo.ts';
import { foeDef, standing, strikeFoe } from './foes.ts';
import { freezeHold, handled, maxHp, owns } from './gifts.ts';
import { inRoom } from './plates.ts';

/**
 * A corrente da Torre. Sai das bobinas do mapa (`source`), corre por trilhos e poças em pulsos e para onde a Nívea congelou.
 * Num trilho ou poça, `t` é até quando está congelado e `v` até quando as escovas do Dínamo o deixaram vivo.
 * Num relé ou urna, `v` é se está aceso e `t` até quando (0 = para sempre).
 */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };

/** O pulso: calmo, avisando a partir de `warn`, vivo a partir de `live`. */
export const PULSE = { every: secs(3.4), warn: secs(1.9), live: secs(2.75) } as const;
const SHOCK = 12, FOE_SHOCK = 11, NUMB = 0.4;
/** Depois de um choque, tempo para sair de cima do cobre. */
const SPARED = 1.1;
/** O arco entre duas bobinas vivas. */
export const LINK = { every: secs(3.1), warn: secs(1.5), live: secs(2.3) } as const;
/** Quanto tempo o relé e a urna do topo ficam acesos, e quanto o Dínamo passa sobrecarregado. */
export const LIT = secs(10), OVERLOAD = secs(4.8);
const SHARE = 0.09, FED = 0.18, BARE = 1.15;
/** No escuro, o Dínamo não passa daqui: o resto é do oitavo raio. */
const EIGHTH_AT = 0.25;
/** Sem nada que brilhe por tanto tempo, o próprio Dínamo solta uma faísca e olha em volta. */
const PATIENCE = secs(4);
const RODS = { first: 1.9, step: 0.2, live: 0.3 } as const;
const STORM = secs(2.5);

interface Grid { at: Int32Array; sources: number[] }
const grids = new WeakMap<MapDef, Grid>();
function gridOf(map: MapDef): Grid {
  let g = grids.get(map);
  if (!g) {
    g = { at: new Int32Array(map.cols * map.rows).fill(-1), sources: [] };
    for (const [i, o] of map.objects.entries()) { if (o.k === 'wire' || o.k === 'puddle') g.at[cellOf(map, o.x, o.y)] = i; if (o.k === 'source') g.sources.push(i); }
    grids.set(map, g);
  }
  return g;
}
const cellOf = (map: MapDef, x: number, y: number): number => Math.floor(y / TILE) * map.cols + Math.floor(x / TILE);
/** O trilho ou a poça nesta posição, ou -1. */
export const copperAt = (map: MapDef, x: number, y: number): number => gridOf(map).at[cellOf(map, x, y)] ?? -1;
export const wired = (map: MapDef): boolean => gridOf(map).sources.length > 0;
const defOf = (s: MatchState): DungeonDef => DUNGEONS[s.story!.dungeon];
const roomNow = (s: MatchState): RoomDef | undefined => (s.story!.at < 0 ? undefined : defOf(s).rooms[s.story!.at]);

/** Todo o cobre e toda a água que se alcança a partir destas células, sem passar pelo gelo. */
function spread(s: MatchState, map: MapDef, from: readonly number[]): Set<number> {
  const g = gridOf(map), seen = new Set<number>(), list = [...from];
  for (let h = 0; h < list.length; h++) for (const d of [1, -1, map.cols, -map.cols]) {
    const n = list[h]! + d, i = g.at[n] ?? -1;
    if (i < 0 || seen.has(i) || s.obj[i]!.t > s.tick) continue;
    seen.add(i); list.push(n);
  }
  return seen;
}
const memo = new WeakMap<MatchState, { tick: number; live: Map<number, 1 | 2> }>();
/** Objetos com corrente agora: 1 avisando, 2 vivo. */
export function liveCells(s: MatchState): ReadonlyMap<number, 1 | 2> {
  const had = memo.get(s); if (had?.tick === s.tick) return had.live;
  const map = MAPS[s.map], live = new Map<number, 1 | 2>(), st = s.story;
  if (st && wired(map)) {
    const rooms = defOf(s).rooms;
    gridOf(map).sources.forEach((i, n) => {
      const o = map.objects[i]!, at = rooms.findIndex((r) => inRoom(r, o.x, o.y)), t = (s.ft + (n % 2) * Math.floor(PULSE.every / 2)) % PULSE.every;
      if (st.rooms[at] === 2 || st.offer || t < PULSE.warn) return;
      const lvl = t >= PULSE.live ? 2 : 1; for (const k of spread(s, map, [cellOf(map, o.x, o.y)])) if (live.get(k) !== 2) live.set(k, lvl);
    });
    map.objects.forEach((o, i) => { if (o.k === 'wire' && s.obj[i]!.v > s.tick) live.set(i, 2); });
  }
  memo.set(s, { tick: s.tick, live });
  return live;
}

export interface HotLine { ax: number; ay: number; bx: number; by: number; r: number; lvl: 1 | 2; dmg: number }
/** As bobinas vivas em pares, da mais antiga para a mais nova. Um par que não se vê não liga. */
export function pairs(s: MatchState): [Summon, Summon][] {
  const free = s.sums.filter((sm) => standing(sm) && foeDef(sm).links && sm.e.rise <= 0 && !sm.e.st.some((x) => x.k === 'stun')), out: [Summon, Summon][] = [];
  while (free.length > 1) {
    const a = free.shift()!, k = free.findIndex((b) => dist2(a.x, a.y, b.x, b.y) < foeDef(a).links! ** 2 && open(MAPS[s.map], a, b)); if (k < 0) continue;
    out.push([a, free.splice(k, 1)[0]!]);
  }
  return out;
}
function open(map: MapDef, a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 16);
  for (let i = 1; i < n; i++) if (charAt(map, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n) === '#') return false;
  return true;
}
/** Linhas que ferem, ou que vão ferir logo: arcos entre bobinas e a corrente entre os para-raios fincados. */
export function hotLines(s: MatchState): HotLine[] {
  if (!s.story) return [];
  const out: HotLine[] = [];
  for (const [a, b] of pairs(s)) {
    const t = (s.ft + a.id * 11) % LINK.every; if (t < LINK.warn) continue;
    out.push({ ax: a.x, ay: a.y - 10, bx: b.x, by: b.y - 10, r: 10, lvl: t >= LINK.live ? 2 : 1, dmg: 12 });
  }
  const rods = s.story.rods ?? [], t = rods[0] ? s.tick - rods[0].t : 0;
  for (let i = 0; i + 1 < rods.length; i++) {
    const at = secs(RODS.first + RODS.step * i); if (t >= at + secs(RODS.live)) continue;
    out.push({ ax: rods[i]!.x, ay: rods[i]!.y, bx: rods[i + 1]!.x, by: rods[i + 1]!.y, r: 12, lvl: t >= at ? 2 : 1, dmg: 14 });
  }
  return out;
}
/** Quanto este ponto vai doer por causa da corrente: 0 nada, 1 logo, 2 agora. */
export function currentAt(s: MatchState, x: number, y: number): 0 | 1 | 2 {
  if (!s.story) return 0;
  const map = MAPS[s.map], i = copperAt(map, x, y); let lvl: 0 | 1 | 2 = i < 0 ? 0 : liveCells(s).get(i) ?? 0;
  for (const l of hotLines(s)) if (l.lvl > lvl && segDist2(x, y - 8, l.ax, l.ay, l.bx, l.by) < (l.r + 18) ** 2) lvl = l.lvl;
  return lvl;
}

/** O frio corta a corrente: o cobre e a água congelados deixam de conduzir por um tempo. */
export function insulate(c: Ctx, x: number, y: number, r: number, hold: number): void {
  const g = gridOf(c.map); if (!g.sources.length) return;
  for (let py = Math.floor((y - r) / TILE); py <= Math.floor((y + r) / TILE); py++) for (let px = Math.floor((x - r) / TILE); px <= Math.floor((x + r) / TILE); px++) {
    const i = g.at[py * c.map.cols + px] ?? -1; if (i < 0) continue;
    const ob = c.s.obj[i]!; if (ob.t <= c.s.tick) beat(c, 'freeze', i);
    ob.t = c.s.tick + Math.round(hold * freezeHold(c.s));
  }
}

function shockMage(c: Ctx, i: 0 | 1, dmg: number, x: number, y: number): void {
  const m = c.s.mages[i]; if (hasStatus(m, 'stun') || hasStatus(m, 'invuln')) return;
  if (hurtMage(c, i, dmg, { x, y, src: -1 }) > 0) { applyStatus(c, i, { k: 'stun', t: NUMB }); applyStatus(c, i, { k: 'invuln', t: SPARED }); beat(c, 'shock', i); }
}
function shockFloor(c: Ctx): void {
  const live = liveCells(c.s), lines = hotLines(c.s).filter((l) => l.lvl === 2);
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i]; if (!targetable(m) || hasStatus(m, 'air') || m.dash) continue;
    if (live.get(copperAt(c.map, m.x, m.y)) === 2) shockMage(c, i, SHOCK, m.x, m.y);
    const l = lines.find((n) => segDist2(m.x, m.y - 8, n.ax, n.ay, n.bx, n.by) < (n.r + 12) ** 2); if (l) shockMage(c, i, l.dmg, m.x, m.y);
  }
  for (const sm of [...c.s.sums]) {
    if (!standing(sm)) continue; const def = foeDef(sm);
    if (def.flies || def.boss || def.links || sm.e.st.some((s) => s.k === 'stun') || live.get(copperAt(c.map, sm.x, sm.y)) !== 2) continue;
    strikeFoe(c, sm, { dmg: FOE_SHOCK, src: -1, x: sm.x, y: sm.y, inside: true, status: [{ k: 'stun', t: 0.7 }] });
  }
}

/** O choque do Voltaire passa pela água: quem divide a poça com o atingido apanha junto. */
export function conduct(c: Ctx, sm: Summon, src: number, dmg: number): void {
  const st = c.s.story!; if ((src !== 0 && src !== 1) || c.s.mages[src].kind !== 'voltaire' || dmg <= 0) return;
  if (owns(c.s, 'oitavo')) { st.hits = (st.hits ?? 0) + 1; if (st.hits % 8 === 0) addZone(c, EIGHTH, src, sm.x, sm.y, 0); }
  if (foeDef(sm).flies || copperAt(c.map, sm.x, sm.y) < 0) return;
  const pool = spread(c.s, c.map, [cellOf(c.map, sm.x, sm.y)]);
  for (const o of [...c.s.sums]) {
    if (o === sm || !standing(o) || foeDef(o).flies || !pool.has(copperAt(c.map, o.x, o.y))) continue;
    c.ev.push({ k: 'spark', x: sm.x, y: sm.y, x2: o.x, y2: o.y });
    strikeFoe(c, o, { dmg: dmg * 0.7, src, x: sm.x, y: sm.y, inside: true, status: [{ k: 'stun', t: 0.35 }] });
  }
}
/** O Relâmpago salta de quem atingiu para os mais próximos que ficaram de fora. */
export function leapOn(c: Ctx, hit: readonly Summon[], n: number, src: number, dmg: number): void {
  const out = new Set<Summon>(hit);
  for (const from of hit) for (let k = 0, at = from; k < n; k++) {
    const to = c.s.sums.filter((o) => standing(o) && !out.has(o) && dist2(o.x, o.y, at.x, at.y) < 210 ** 2).sort((a, b) => dist2(a.x, a.y, at.x, at.y) - dist2(b.x, b.y, at.x, at.y))[0]; if (!to) break;
    out.add(to); c.ev.push({ k: 'spark', x: at.x, y: at.y - 8, x2: to.x, y2: to.y - 8 });
    strikeFoe(c, to, { dmg: dmg * 0.75, src, x: at.x, y: at.y, inside: true, status: [{ k: 'stun', t: 0.35 }] }); at = to;
  }
}
/** O Telerraio com a relíquia: cobre vivo de um ponto ao outro. */
export function trail(c: Ctx, owner: number, x: number, y: number, x2: number, y2: number): void {
  if (c.s.mages[owner as 0 | 1].kind !== 'voltaire' || !owns(c.s, 'rastro_de_cobre')) return;
  const n = Math.max(1, Math.round(Math.hypot(x2 - x, y2 - y) / 30)); for (let i = 0; i <= n; i++) addZone(c, COPPER_TRAIL, owner, x + ((x2 - x) * i) / n, y + ((y2 - y) * i) / n, Math.atan2(y2 - y, x2 - x));
}

// Relés e urnas -----------------------------------------------------------------------------------------------------------

const isSwitch = (k: string): boolean => k === 'relay' || k === 'urn';
const switches = (c: Ctx, r: RoomDef): number[] => c.map.objects.flatMap((o, i) => (isSwitch(o.k) && inRoom(r, o.x, o.y) ? [i] : []));
export const allLit = (c: Ctx, r: RoomDef): boolean => switches(c, r).every((i) => c.s.obj[i]!.v > 0);
const wants = (k: string, kind: string): boolean => (k === 'relay' ? kind === 'voltaire' : kind === 'necromante');
/** Um tiro toca um relé ou uma urna. Só vale na mão de quem joga, e com o mago certo. */
export function touchSwitch(c: Ctx, i: number, owner: number): void {
  const st = c.s.story, r = st && roomNow(c.s), o = c.map.objects[i]!, ob = c.s.obj[i]!; if (!st || !r || (owner !== 0 && owner !== 1) || !handled(c.s, owner) || !wants(o.k, c.s.mages[owner].kind) || !inRoom(r, o.x, o.y)) return;
  if (r.plates && c.map.objects.some((p, k) => p.k === 'plate' && inRoom(r, p.x, p.y) && !c.s.obj[k]!.v)) { beat(c, 'hum', i); return; } // o circuito está partido
  const boss = r.rail && dynamo(c); if (r.rail && (!boss || boss.e!.phase !== 1 || (boss.e!.cool ?? 0) > 0 || boss.e!.inv > 0)) return;
  if (ob.v > 0 && !r.rail) return;
  const fresh = ob.v <= 0; ob.v = 1; ob.t = r.rail ? c.s.tick + LIT : 0; if (fresh) beat(c, o.k === 'urn' ? 'urn' : 'relay', i);
  if (!allLit(c, r)) return;
  if (boss) overload(c, boss, r);
  else if (!r.plates) { let n = 0; c.map.objects.forEach((g, k) => { if (g.k === 'gap' && inRoom(r, g.x, g.y) && c.s.obj[k]!.hp > 0) { c.s.obj[k]!.hp = 0; n++; } }); if (n) beat(c, 'lift', i); }
}
/** Depois de ricochetear, a Faísca procura um relé apagado que esteja perto e à vista. */
export function seek(c: Ctx, p: Projectile, sp: ProjectileSpec): void {
  if (!c.s.story || (p.o !== 0 && p.o !== 1) || c.s.mages[p.o].kind !== 'voltaire' || !handled(c.s, p.o)) return;
  let best = -1, bd = 190 ** 2; c.map.objects.forEach((o, i) => { const d = dist2(o.x, o.y, p.x, p.y); if (o.k === 'relay' && c.s.obj[i]!.v <= 0 && d < bd && open(c.map, p, o)) { bd = d; best = i; } });
  if (best < 0) return;
  const o = c.map.objects[best]!, d = Math.sqrt(bd) || 1; p.vx = q(((o.x - p.x) / d) * sp.speed); p.vy = q(((o.y - p.y) / d) * sp.speed);
}

// Quem engole tiros --------------------------------------------------------------------------------------------------------

/** Verdadeiro quando o tiro foi engolido e não fere. */
export function swallow(c: Ctx, sm: Summon, dmg: number, owner: number): boolean {
  const e = sm.e, def = foeDef(sm); if (!e || sm.hp <= 0 || e.rise > 0 || (owner !== 0 && owner !== 1)) return false;
  if (def.drinks) {
    e.fill = (e.fill ?? 0) + dmg; beat(c, 'swallow', sm.id); if (e.fill < def.drinks) return true;
    addZone(c, JAR_BLAST, -1, sm.x, sm.y, 0); beat(c, 'overfill', sm.id); sm.hp = 0; return true;
  }
  if (!def.dynamo || e.phase !== 1 || (e.stuck ?? 0) > 0) return false;
  if (handled(c.s, owner)) e.fill = Math.min(90, (e.fill ?? 0) + dmg);
  beat(c, 'swallow', sm.id); return true;
}
/** Quantos cacos o vidro devolve: o que engoliu, e nada mais. */
export function giveBack(e: Foe, count: number): number { const n = count + Math.min(10, Math.floor((e.fill ?? 0) / 8)); e.fill = 0; return n; }

// O Dínamo -----------------------------------------------------------------------------------------------------------------

const dynamo = (c: Ctx): Summon | undefined => c.s.sums.find((sm) => standing(sm) && foeDef(sm).dynamo);
export const overloaded = (sm: Summon): boolean => !!foeDef(sm).dynamo && (sm.e?.stuck ?? 0) > 0;
export const dynamoScale = (sm: Summon): number => { const e = sm.e!; return e.phase === 2 ? 1 : e.phase > 2 || (e.stuck ?? 0) > 0 ? BARE : FED; };
export const dynamoFloor = (sm: Summon): number => (foeDef(sm).dynamo && sm.e!.phase === 2 ? foeDef(sm).hp * EIGHTH_AT : 0);

function douse(c: Ctx): void { c.map.objects.forEach((o, i) => { if (isSwitch(o.k) && c.s.obj[i]!.t > 0) Object.assign(c.s.obj[i]!, { v: 0, t: 0 }); }); }
function overload(c: Ctx, sm: Summon, r: RoomDef): void {
  const e = sm.e!; e.stuck = OVERLOAD; e.cool = OVERLOAD + secs(4); e.strands = (e.strands ?? 0) + 1; e.fill = 0;
  Object.assign(e, { act: -1, wind: 0, after: 0, rest: secs(0.5) });
  c.s.zones = c.s.zones.filter((z) => z.o !== FOE); c.s.proj = c.s.proj.filter((p) => p.o !== FOE); c.s.story!.rods = [];
  for (const i of switches(c, r)) { const o = c.map.objects[i]!; c.ev.push({ k: 'spark', x: o.x, y: o.y - 20, x2: sm.x, y2: sm.y - 40 }); }
  douse(c); strikeFoe(c, sm, { dmg: foeDef(sm).hp * SHARE, src: -1, x: sm.x, y: sm.y, inside: true });
  beat(c, 'overload', sm.id);
}
/** O Voltaire corta a energia com a própria mão. Daqui até o oitavo raio, o Dínamo só vê o que brilha. */
export function blackout(c: Ctx, sm: Summon): void {
  const st = c.s.story!; raise(c); st.dark = true; st.rods = []; const m = c.s.mages[st.lead]; st.spot = { x: m.x, y: m.y, t: c.s.tick };
  Object.assign(sm.e!, { stuck: 0, cool: 0, fill: 0 }); douse(c); beat(c, 'blackout');
}
/** O raio prometido cai na mão do Voltaire, e ele o crava na máquina. */
function eighth(c: Ctx, sm: Summon): void {
  const st = c.s.story!; raise(c); st.dark = false; delete st.spot; st.eighth = true; st.rods = []; st.spent = 0;
  for (const i of [0, 1] as const) { const m = c.s.mages[i]; m.hp = q(Math.max(m.hp, maxHp(c.s) * 0.5)); m.uc = 100; m.us = false; m.ud = 0; applyStatus(c, i, { k: 'power', t: 10, v: 0.3 }); applyStatus(c, i, { k: 'invuln', t: 2 }); }
  Object.assign(sm.e!, { phase: 3, stuck: 0, inv: secs(2.4), act: -1, wind: 0, after: 0, rest: secs(0.6) });
  c.s.zones = c.s.zones.filter((z) => z.o !== FOE); c.s.proj = c.s.proj.filter((p) => p.o !== FOE);
  beat(c, 'eighth');
}
/** As duas viradas são dos dois: quem estava caído se levanta para elas. */
export function raise(c: Ctx): void {
  for (const i of [0, 1] as const) { const m = c.s.mages[i]; if (!m.dead) continue; Object.assign(m, { dead: false, an: 'none', hp: q(maxHp(c.s) * 0.5) }); c.s.story!.down[i] = 0; beside(c, i, i === 0 ? 1 : 0); }
}
/** Uma magia brilha: no escuro, é ela que diz ao Dínamo onde olhar. */
export function glint(c: Ctx, owner: number): void {
  const st = c.s.story; if (!st?.dark || !handled(c.s, owner)) return;
  const m = c.s.mages[owner as 0 | 1]; st.spot = { x: m.x, y: m.y, t: c.s.tick };
}
export function plantRod(c: Ctx, x: number, y: number): void {
  const st = c.s.story; if (!st) return;
  (st.rods ??= []).push({ x, y, t: c.s.tick }); beat(c, 'link', st.rods.length);
}

interface Rail { x: number; y: number; r: number; flat: number }
const railOf = (c: Ctx): Rail | null => { const r = roomNow(c.s)?.rail; return r ? { x: r.at[0] * TILE, y: r.at[1] * TILE, r: r.r * TILE, flat: r.flat } : null; };
const around = (r: Rail, p: { x: number; y: number }): number => Math.atan2((p.y - r.y) / r.flat, p.x - r.x);
/** Anda pelo trilho até ficar do lado do alvo, sem nunca sair dele. */
export function ride(c: Ctx, sm: Summon, to: { x: number; y: number } | null): void {
  const rail = railOf(c), e = sm.e!; if (!rail) return;
  let a = around(rail, sm);
  if (to && e.act < 0 && !e.st.some((s) => s.k === 'stun')) { const d = angleDiff(around(rail, to), a), step = foeDef(sm).speed / rail.r / TICK_RATE; if (Math.abs(d) > 0.5) { a += Math.sign(d) * step; e.go = true; } }
  place(sm, rail, a);
}
const place = (sm: Summon, rail: Rail, a: number): void => { sm.x = q(rail.x + Math.cos(a) * rail.r); sm.y = q(rail.y + Math.sin(a) * rail.r * rail.flat); };
const BRUSH_WAIT = 0.5;
/** As escovas: uma corrida pelo trilho, que fica vivo atrás dele. `t` é o tempo desde que soltou o golpe, em ticks. */
export function brush(c: Ctx, sm: Summon, a: FoeAttack, t: number): void {
  const rail = railOf(c), b = a.brushes, e = sm.e!; if (!rail || !b) return;
  let at = around(rail, sm);
  if (t <= 0) { e.hit = false; e.spin = Math.sign(angleDiff(Math.atan2(Math.sin(sm.f), Math.cos(sm.f)), at + Math.PI)) || 1; }
  if (t < secs(BRUSH_WAIT) || t >= secs(BRUSH_WAIT + b.time)) return;
  at += ((e.spin ?? 1) * b.turn) / TICK_RATE; place(sm, rail, at); e.go = true;
  for (const [i, o] of c.map.objects.entries()) if (o.k === 'wire' && dist2(o.x, o.y, sm.x, sm.y) < 34 ** 2) c.s.obj[i]!.v = c.s.tick + secs(2.4);
  if (!e.hit) for (const i of [0, 1] as const) { const m = c.s.mages[i]; if (!targetable(m) || dist2(m.x, m.y, sm.x, sm.y) > 56 ** 2) continue; e.hit = true; hurtMage(c, i, b.damage, { x: m.x, y: m.y, src: FOE }); knock(c, i, sm.x, sm.y, 480); }
}

function storm(c: Ctx): void {
  const r = roomNow(c.s), boss = c.s.story!.eighth ? dynamo(c) : undefined; if (c.s.story!.offer || !(r?.storm || boss) || c.s.ft % STORM) return;
  const m = c.s.mages[c.s.story!.lead]; if (!targetable(m)) return;
  addZone(c, SKY_BOLT, -1, m.x + randRange(c.s, -14, 14), m.y + randRange(c.s, -10, 10), 0);
}

export function stepCurrent(c: Ctx): void {
  const st = c.s.story!; if (!wired(c.map)) return;
  shockFloor(c); storm(c);
  if (st.rods?.length) { const t = c.s.tick - st.rods[0]!.t; if (t > secs(RODS.first + RODS.step * 4 + RODS.live)) st.rods = []; }
  c.map.objects.forEach((o, i) => { const ob = c.s.obj[i]!; if (isSwitch(o.k) && ob.v > 0 && ob.t > 0 && c.s.tick >= ob.t) { ob.v = 0; ob.t = 0; beat(c, 'hum', i); } });
  if (owns(c.s, 'vidro_cheio')) for (const orb of c.s.proj.filter((p) => p.s === 'static_orb')) {
    const hit = c.s.proj.find((p) => p.s.startsWith('spark') && p.o === orb.o && dist2(p.x, p.y, orb.x, orb.y) < 24 ** 2); if (!hit) continue;
    addZone(c, ORB_BLAST, orb.o, orb.x, orb.y, 0); c.s.proj = c.s.proj.filter((p) => p !== orb && p !== hit);
  }
  for (const r of c.s.sums) if (standing(r) && foeDef(r).hastens && r.e.rise <= 0) for (const o of c.s.sums) if (o !== r && standing(o) && o.e.rest > 0 && dist2(o.x, o.y, r.x, r.y) < foeDef(r).hastens! ** 2) o.e.rest--;
  const boss = dynamo(c); if (!boss) { if (st.dark) st.dark = false; return; }
  const e = boss.e!; if (e.stuck) e.stuck--; if (e.cool) e.cool--;
  if (st.dark && st.spot && c.s.tick - st.spot.t > PATIENCE) { const m = c.s.mages[st.lead]; st.spot = { x: m.x, y: m.y, t: c.s.tick }; beat(c, 'hum', -1); }
  if (e.phase === 2 && e.inv <= 0 && boss.hp <= foeDef(boss).hp * EIGHTH_AT + 0.01) eighth(c, boss);
}
