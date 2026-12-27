import { BODY_R, TICK_RATE, TILE, secs } from '../../constants.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import type { DungeonDef, FoeAttack } from '../../content/story/types.ts';
import type { ZoneSpec } from '../../content/types.ts';
import { clamp, dist2, q } from '../../math.ts';
import { rand } from '../../rng.ts';
import type { Foe, HugState, MatchState, StoryBeat, Summon } from '../../state.ts';
import { type Ctx, FOE, targetable } from '../ctx.ts';
import { healMage, hurtMage, knock } from '../damage.ts';
import { addZone, castZone } from '../spawn.ts';
import { applyStatus } from '../status.ts';
import { raise } from './current.ts';
import { foeDef, prey, spawnFoe, standing } from './foes.ts';
import { rankSpot, spill } from './perfume.ts';

/**
 * O Ursão. A arena é o abraço: os antebraços dele são as paredes, e cada carta que entra no peito os aperta um passo. Na
 * primeira parte, desfazer o laço abre os braços e o peito. Na segunda não há mais perfume: ele fecha sem parar, se curva, e
 * o Beijo da Amora o faz largar tudo e ir atrás dela. No fim, só resta entrar no abraço.
 */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };
/** Meia largura e fundo da arena a cada aperto, em px. No último, sobram oito células. */
const HALF = [440, 330, 236, 172, 128], DEPTH = [690, 610, 520, 450, 400];
const LETTER = secs(10), CLOSE = secs(16), TIED = 2, CRUSH = 4, BENT = 2;
export const CHEST_OPEN = secs(6);
const CHASE = secs(5), SHUT = 0.25, BARE = 1.9, CRUSH_DMG = 20, TOYS = 4;
/** O que as cartas gastas devolvem aos dois, na metade. */
const SPENT = 40;
/** O chão da sala começa abaixo da barriga. */
const LAP = 62, REACHED = 62;

export const bearOf = (s: MatchState): (Summon & { e: Foe }) | undefined => s.sums.find((sm): sm is Summon & { e: Foe } => standing(sm) && !!foeDef(sm).hugs);
const between = (list: readonly number[], v: number): number => { const i = Math.min(list.length - 2, Math.floor(v)); return list[i]! + (list[i + 1]! - list[i]!) * (v - i); };
export interface Embrace { x: number; top: number; half: number; bottom: number }
/** O espaço que sobra entre os braços agora. */
export function embrace(s: MatchState): Embrace | null {
  const h = s.story?.hug; return h ? { x: h.x, top: h.y + LAP, half: between(HALF, h.w), bottom: h.y + between(DEPTH, h.w) } : null;
}
export const chestOpen = (s: MatchState): boolean => { const h = s.story?.hug; return !!h && (h.open > 0 || h.chase > 0); };
export const bending = (s: MatchState): boolean => { const h = s.story?.hug; return !!h && h.part === 2 && h.chase <= 0 && h.w >= BENT; };
export const hugScale = (c: Ctx, sm: Summon): number => (!foeDef(sm).hugs ? 1 : chestOpen(c.s) ? BARE : SHUT);
/** A metade é das cartas, e o fim é do abraço: nenhum golpe passa daqui. */
export const hugFloor = (sm: Summon): number => (!foeDef(sm).hugs ? 0 : sm.e!.phase < 2 ? foeDef(sm).hp / 2 : 1);

const fresh = (sm: Summon): HugState => ({ part: 1, x: sm.x, y: sm.y, w: 0, to: 0, t: LETTER, open: 0, chase: 0 });
const knot = (c: Ctx): Summon | undefined => c.s.sums.find((sm) => sm.s === 'laco' && sm.hp > 0);
const wipe = (c: Ctx): void => { c.s.zones = c.s.zones.filter((z) => z.o !== FOE); c.s.proj = c.s.proj.filter((p) => p.o !== FOE); };
const calm = (e: Foe, rest: number): void => { Object.assign(e, { act: -1, wind: 0, after: 0, rest: secs(rest) }); };
function drop(c: Ctx, keep: (sm: Summon) => boolean): void { for (const sm of c.s.sums) if (sm.e && !foeDef(sm).hugs && !keep(sm)) c.ev.push({ k: 'unsummon', x: sm.x, y: sm.y, s: sm.s }); c.s.sums = c.s.sums.filter((sm) => !sm.e || foeDef(sm).hugs || keep(sm)); }

/** Aperta de uma vez: dói em todos, e os braços voltam ao começo. */
function crush(c: Ctx, h: HugState): void {
  for (const i of [0, 1] as const) { const m = c.s.mages[i]; if (targetable(m)) { hurtMage(c, i, CRUSH_DMG, { x: m.x, y: m.y, src: FOE }); applyStatus(c, i, { k: 'slow', t: 1, v: 0.4 }); } }
  drop(c, (sm) => sm.s !== 'laco'); h.to = 0; h.t = LETTER; beat(c, 'crush');
}
/** Uma carta chega ao peito. */
function letter(c: Ctx, sm: Summon & { e: Foe }, h: HugState): void {
  h.t = LETTER; h.to++; beat(c, 'squeeze', h.to);
  if (h.to >= CRUSH) { crush(c, h); return; }
  if (h.to !== TIED) return;
  if (sm.e.act >= 0 && tiedLimb(foeDef(sm).attacks[sm.e.act]!)) calm(sm.e, 0.6);
  spawnFoe(c, 'laco', h.x, h.y + DEPTH[TIED]! - 34); beat(c, 'tied');
}
const tiedLimb = (a: FoeAttack): boolean => a.limb === 'paw' || a.limb === 'claws';

/** A metade: a Amora joga as cartas todas, e o perfume acaba no Parque inteiro. */
export function lettersGo(c: Ctx, sm: Summon): void {
  const st = c.s.story!, h = st.hug!; raise(c); wipe(c); drop(c, () => false); delete st.mist;
  Object.assign(h, { part: 2, to: 0, open: 0, chase: 0, t: 0 }); sm.hp = foeDef(sm).hp / 2; Object.assign(sm.e!, { inv: secs(3), rest: secs(0.8) });
  for (const i of [0, 1] as const) { applyStatus(c, i, { k: 'invuln', t: 2 }); if (targetable(c.s.mages[i])) healMage(c, i, SPENT); }
}
/** O Beijo chega ao Ursão. Só pega quando ele não sorri mais e se curvou. */
export function kissBear(c: Ctx, sm: Summon): void {
  const h = c.s.story!.hug; if (!h || h.part === 3) return;
  if (!bending(c.s)) { if (h.chase <= 0) beat(c, 'rebuff', sm.id); return; }
  h.chase = CHASE; h.to = 0; calm(sm.e!, 0.4); wipe(c); beat(c, 'chase', sm.id);
}
/** O motor apaga, e ele vem de braços abertos. */
function lull(c: Ctx, sm: Summon & { e: Foe }, h: HugState): void {
  raise(c); wipe(c); drop(c, () => false); Object.assign(h, { part: 3, to: 0, open: 0, chase: 0 }); calm(sm.e, 0); sm.e.inv = secs(9999); sm.hp = 1; beat(c, 'lull', sm.id);
}

/** Um tick do Ursão, depois de vida e estados. */
export function stepHug(c: Ctx, sm: Summon & { e: Foe }): void {
  const st = c.s.story!, e = sm.e, h = (st.hug ??= fresh(sm));
  const pace = h.part === 2 && h.to > 0 ? 1 : 0.07; h.w = Math.abs(h.to - h.w) < pace ? h.to : q(h.w + Math.sign(h.to - h.w) * pace);
  hem(c, h);
  if (h.part === 3) { come(c, sm, 46); if (c.s.mages.some((m) => targetable(m) && dist2(m.x, m.y, sm.x, sm.y) < REACHED ** 2)) { beat(c, 'embrace', sm.id); h.x = sm.x; h.y = sm.y; sm.hp = 0; } return; }
  if (e.phase > 1 && e.inv <= 0 && sm.hp <= 1.01) { lull(c, sm, h); return; }
  if (h.open > 0) h.open--;
  if (e.inv > 0) return;
  if (h.part === 1) {
    if (h.to >= TIED && !knot(c)) { Object.assign(h, { to: 0, t: CHEST_OPEN + secs(4), open: CHEST_OPEN }); wipe(c); calm(e, 1.4); beat(c, 'untied', sm.id); }
    else if (--h.t <= 0) letter(c, sm, h);
  } else if (h.chase > 0) { follow(c, sm, h); return; }
  else if (home(sm, h)) {
    const was = h.to; h.to = q(Math.min(CRUSH, h.to + CRUSH / CLOSE));
    if (was < BENT && h.to >= BENT) beat(c, 'bend', sm.id);
    if (h.to >= CRUSH) crush(c, h);
  }
  if (e.st.some((s) => s.k === 'stun')) return;
  act(c, sm, h);
}
/** Mantém todo mundo dentro dos braços. */
function hem(c: Ctx, h: HugState): void {
  const a = embrace(c.s)!, fit = (b: { x: number; y: number }, r: number): void => { b.x = q(clamp(b.x, a.x - a.half + r, a.x + a.half - r)); b.y = q(clamp(b.y, h.part === 1 || h.part === 2 && h.chase <= 0 ? a.top + r : a.top - 90, a.bottom - r)); };
  for (const m of c.s.mages) if (targetable(m)) fit(m, BODY_R);
  for (const o of c.s.sums) if (o.s !== 'laco' && !(o.e && foeDef(o).hugs)) fit(o, 12);
}
function come(c: Ctx, sm: Summon & { e: Foe }, speed: number, to = nearest(c, sm)): void {
  if (!to) return; const dx = to.x - sm.x, dy = to.y - sm.y, d = Math.hypot(dx, dy) || 1; sm.f = q(Math.atan2(dy, dx)); sm.x = q(sm.x + (dx / d) * speed / TICK_RATE); sm.y = q(sm.y + (dy / d) * speed / TICK_RATE); sm.e.go = true;
}
const nearest = (c: Ctx, sm: Summon): { x: number; y: number } | null => { const near = c.s.mages.filter(targetable).sort((a, b) => dist2(a.x, a.y, sm.x, sm.y) - dist2(b.x, b.y, sm.x, sm.y)); return near[0] ?? null; };
/** Beijado, ele se arrasta atrás da Amora. Se a alcança, o peito se fecha antes da hora. */
function follow(c: Ctx, sm: Summon & { e: Foe }, h: HugState): void {
  const i = c.s.mages.findIndex((m) => m.kind === 'amora'), m = c.s.mages[i as 0 | 1]; h.chase--;
  if (!targetable(m)) { h.chase = 0; return; }
  come(c, sm, foeDef(sm).speed, m);
  if (dist2(m.x, m.y, sm.x, sm.y) > REACHED ** 2) return;
  h.chase = 0; hurtMage(c, i, 8, { x: m.x, y: m.y, src: FOE }); knock(c, i, sm.x, sm.y, 420); beat(c, 'caught', sm.id);
}
/** Volta ao lugar dele, no alto da sala. Verdadeiro quando chegou. */
function home(sm: Summon & { e: Foe }, h: HugState): boolean {
  const dx = h.x - sm.x, dy = h.y - sm.y, d = Math.hypot(dx, dy), v = 220 / TICK_RATE; if (d <= v) { sm.x = h.x; sm.y = h.y; return true; }
  sm.x = q(sm.x + (dx / d) * v); sm.y = q(sm.y + (dy / d) * v); sm.e.go = true; return false;
}

const toys = (c: Ctx): number => c.s.sums.filter((sm) => standing(sm) && !!foeDef(sm).heart).length;
function act(c: Ctx, sm: Summon & { e: Foe }, h: HugState): void {
  const e = sm.e, def = foeDef(sm), to = prey(c, FOE, sm.x, sm.y); sm.f = q(Math.PI / 2);
  if (e.act >= 0) {
    const a = def.attacks[e.act]!;
    if (e.wind > 0) { if (--e.wind === 0) { release(c, sm, h, a, to ?? { x: h.x, y: h.y + 200 }); e.after = Math.max(1, secs((a.hold ?? 0) + a.after)); } return; }
    if (--e.after <= 0) { e.rest = secs(a.rest); e.act = -1; }
    return;
  }
  if (e.rest > 0 || h.open > 0) return;
  const can = def.attacks.map((a, i) => ({ a, i })).filter(({ a }) => (a.phase ?? 1) <= e.phase && e.phase <= (a.last ?? 9) && !(h.part === 1 && h.to >= TIED && tiedLimb(a)) && (a.limb !== 'seams' || toys(c) < TOYS - 1));
  let r = rand(c.s) * can.reduce((n, { a }) => n + (a.weight ?? 1), 0), pick = can[0]!.i; for (const { a, i } of can) { r -= a.weight ?? 1; if (r <= 0) { pick = i; break; } }
  e.act = pick; e.wind = secs(def.attacks[pick]!.windup); c.ev.push({ k: 'foeact', s: sm.s, a: def.attacks[pick]!.anim, x: sm.x, y: sm.y });
}
function release(c: Ctx, sm: Summon, h: HugState, a: FoeAttack, to: { x: number; y: number }): void {
  const room = embrace(c.s)!, z = a.effects[0] as ZoneSpec | undefined, side = to.x < h.x ? -1 : 1;
  if (a.limb === 'claws') { const n = z!.count!; for (let i = 0; i < n; i++) addZone(c, z!, FOE, h.x + side * ((i + 0.5) / n) * room.half, room.top - 20, Math.PI / 2, secs(z!.stepDelay! * i)); return; }
  if (a.limb === 'seams') {
    const x = clamp(to.x > h.x ? h.x - 110 : h.x + 110, room.x - room.half + 60, room.x + room.half - 60), y = room.top + 60;
    if (rand(c.s) < 0.4) spawnFoe(c, 'caixa', x, y); else { const first = spawnFoe(c, 'soldadinho', x, y, Math.PI / 2), at = rankSpot(first, 1); first.e!.line = { lead: first.id, slot: 0 }; spawnFoe(c, 'soldadinho', at.x, at.y, Math.PI / 2).e!.line = { lead: first.id, slot: 1 }; }
    return;
  }
  if (a.limb === 'snout') {
    const at = Math.atan2(to.y - room.top, to.x - h.x); addZone(c, z!, FOE, h.x, room.top, at);
    for (const d of [90, 200, 310]) h.sighs = [...(h.sighs ?? []), { x: q(h.x + Math.cos(at) * d), y: q(room.top + Math.sin(at) * d), t: c.s.tick + secs(z!.delay) }];
    return;
  }
  castZone(c, z!, FOE, { x: sm.x, y: sm.y, ad: 0 }, 0);
}
/** O suspiro chega ao chão e vira névoa. */
export function stepSighs(c: Ctx): void {
  const h = c.s.story!.hug; if (!h?.sighs) return;
  for (const g of h.sighs) if (g.t <= c.s.tick && h.part === 1) spill(c, g.x, g.y, 66);
  h.sighs = h.sighs.filter((g) => g.t > c.s.tick); if (!h.sighs.length || h.part > 1) delete h.sighs;
}
/** Onde fica a sala do chefe, para o cliente. */
export const bearRoom = (s: MatchState): readonly [number, number, number, number] | null => { const r = s.story ? (DUNGEONS[s.story.dungeon] as DungeonDef).rooms[s.story.at] : undefined; return r?.half?.letters ? [r.rect[0] * TILE, r.rect[1] * TILE, r.rect[2] * TILE, r.rect[3] * TILE] : null; };
