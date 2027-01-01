import { TICK_RATE, TILE, secs } from '../../constants.ts';
import { HOOF } from '../../content/story/brinquedos.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import type { DungeonDef, FoeAttack, RoomDef } from '../../content/story/types.ts';
import { aimToRad, angleDiff, dist2, q } from '../../math.ts';
import type { Foe, MatchState, StoryBeat, Summon } from '../../state.ts';
import { charAt } from '../collision.ts';
import { type Ctx, FOE, WILD, targetable } from '../ctx.ts';
import { addZone } from '../spawn.ts';
import { applyStatus, hasStatus } from '../status.ts';
import { afflict, foeDef, standing } from './foes.ts';
import { handled } from './gifts.ts';
import { inRoom, pressPlates } from './plates.ts';

/**
 * O perfume do Parque. Dentro da névoa, o inimigo sorri, esquece de que lado está e bate em quem estiver mais perto; quando ela
 * acaba, ele fica amargo. O Beijo da Amora só alcança quem parou de sorrir, e é ele que abre as portas do capítulo.
 */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };
export const MIST = { r: 96, time: secs(6) } as const;
const SOUR = secs(5), QUICK = 1.55;
/** Quanto mais eles se ferem entre si. */
export const SPITE = 1.5;
/** O túnel: a cada `every`, os canos enchem a sala por `time`; o apito vem `warn` antes. */
export const PIPES = { every: secs(12), time: secs(4), warn: secs(2) } as const;
const GAP = 30, LIFTED = secs(3), PASS_KISS = secs(2);

const roomNow = (s: MatchState): RoomDef | undefined => { const st = s.story; return !st || st.at < 0 ? undefined : (DUNGEONS[st.dungeon] as DungeonDef).rooms[st.at]; };

// A névoa -----------------------------------------------------------------------------------------------------------------

/** 0 calmos, 1 o apito, 2 a sala cheia de perfume. */
export function pipesLevel(s: MatchState): 0 | 1 | 2 {
  const st = s.story, r = roomNow(s); if (!st || !r?.pipes || st.offer || (st.wave >= r.waves.length && !s.sums.some(standing))) return 0;
  const t = s.ft % PIPES.every; return t >= PIPES.every - PIPES.time ? 2 : t >= PIPES.every - PIPES.time - PIPES.warn ? 1 : 0;
}
export const inMist = (s: MatchState, x: number, y: number): boolean => pipesLevel(s) === 2 || !!s.story?.mist?.some((m) => dist2(m.x, m.y, x, y) < m.r ** 2);
export function spill(c: Ctx, x: number, y: number, r: number = MIST.r, time: number = MIST.time): void { (c.s.story!.mist ??= []).push({ x: q(x), y: q(y), r, t: c.s.tick + time }); }

/** Está sorrindo: pela névoa, ou pelo frasquinho do peito. O Beijo não pega. */
export const smiling = (sm: Summon): boolean => { const e = sm.e, d = foeDef(sm); return !!e && (!!e.smile || (!!d.vial && !e.broke && !(e.sour ?? 0))); };
export const sour = (sm: Summon): boolean => { const e = sm.e; return !!e && !e.smile && (!!e.broke || (e.sour ?? 0) > 0); };
/** De que lado sai o golpe: fora da névoa, dos inimigos; dentro, só dele mesmo. */
export const sideOf = (sm: Summon): number => (sm.e?.smile || foeDef(sm).prunes ? WILD + sm.id : FOE);
export const quicken = (sm: Summon): number => (sour(sm) ? QUICK : 1);

/** Um tick do rosto: entra na névoa, sai dela, perde o frasquinho. */
export function mood(c: Ctx, sm: Summon): void {
  const e = sm.e!, def = foeDef(sm); if (!def.heart) return;
  const now = inMist(c.s, sm.x, sm.y);
  if (now && !e.smile) { e.smile = true; e.sour = 0; if (!def.box) Object.assign(e, { act: -1, wind: 0, after: 0, rest: Math.min(e.rest, secs(0.35)) }); }
  else if (!now && e.smile) { e.smile = false; e.sour = SOUR; beat(c, 'sour', sm.id); }
  else if (e.sour) e.sour--;
  if (def.vial && !e.broke && sm.hp <= def.hp * def.vial) { e.broke = true; Object.assign(e, { act: -1, wind: 0, after: 0, rest: secs(0.5) }); beat(c, 'vial', sm.id); }
  if (sour(sm) && e.rest > 0) e.rest--;
  if (e.open) e.open--;
}

/** O Beijo chega a um inimigo. Verdadeiro quando pega; no sorriso, ele bate e volta. */
export function kissed(c: Ctx, sm: Summon): boolean {
  const e = sm.e!, def = foeDef(sm);
  if (smiling(sm)) { beat(c, 'rebuff', sm.id); return false; }
  beat(c, 'kiss', sm.id);
  if (def.vial) { sm.hp = 0; return true; }
  if (def.box) { e.open = LIFTED; return true; }
  afflict(sm, { k: 'charm', t: 1 }); return true;
}
/** Para onde anda quem foi beijado. */
export const beloved = (c: Ctx, sm: Summon): { x: number; y: number } | null => (sm.e!.st.some((s) => s.k === 'charm') ? c.s.mages.find((m) => m.kind === 'amora' && targetable(m)) ?? null : null);

// Cada brinquedo ------------------------------------------------------------------------------------------------------------

/** Caixa fechada: parece um presente, não sofre dano e não serve de alvo. */
export const lidded = (sm: Summon): boolean => { const e = sm.e; return !!e && !!foeDef(sm).box && !(e.open ?? 0) && !(e.act >= 0 && e.wind <= 0); };

/** Quem dá a ordem a este soldadinho, se a fila ainda está de pé. */
export function captain(c: Ctx, sm: Summon): Summon | null {
  const e = sm.e!; if (!e.line || e.line.slot === 0 || e.smile || sour(sm)) return null;
  const lead = c.s.sums.find((o) => o.id === e.line!.lead); return lead && standing(lead) && !lead.e.smile && !sour(lead) ? lead : null;
}
/** Sem quem mande, o soldadinho atira solto e erra mais. */
export const loose = (c: Ctx, sm: Summon): boolean => !!sm.e!.line && sm.e!.line.slot !== 0 && !captain(c, sm);
export const rankSpot = (lead: Summon, slot: number): { x: number; y: number } => ({ x: lead.x - Math.sin(lead.f) * slot * GAP, y: lead.y + Math.cos(lead.f) * slot * GAP });
/** Lugar de cada um numa fila de `n`: o do meio, ou o primeiro de dois, manda. */
export const rankOf = (k: number, n: number): number => (n < 3 ? k : k === 0 ? 0 : k === 1 ? -1 : 1);

interface Rail { x: number; y: number; r: number; flat: number }
const railOf = (s: MatchState): Rail | null => { const r = roomNow(s)?.carousel; return r ? { x: r.at[0] * TILE, y: r.at[1] * TILE, r: r.r * TILE, flat: r.flat } : null; };
const around = (r: Rail, p: { x: number; y: number }): number => Math.atan2((p.y - r.y) / r.flat, p.x - r.x);
/** Um tick no trilho. Devolve false quando o cavalinho está parado e quem decide é o resto do motor. */
export function gallop(c: Ctx, sm: Summon): boolean {
  const e = sm.e!, rail = railOf(c.s); if (!rail) return false;
  if (e.smile) return false;
  if (e.st.some((s) => s.k === 'stun' || s.k === 'charm' || s.k === 'root')) return true;
  const slow = Math.min(0.8, e.st.find((s) => s.k === 'slow')?.v ?? 0), a = around(rail, sm) + (foeDef(sm).speed * quicken(sm) * (1 - slow)) / rail.r / TICK_RATE;
  const x = q(rail.x + Math.cos(a) * rail.r), y = q(rail.y + Math.sin(a) * rail.r * rail.flat);
  sm.f = q(Math.atan2(y - sm.y, x - sm.x)); sm.x = x; sm.y = y; e.go = true; e.act = -1;
  if (e.rest <= 0 && (c.s.mages.some((m) => targetable(m) && dist2(m.x, m.y, x, y) < 32 ** 2) || c.s.sums.some((o) => !o.e && dist2(o.x, o.y, x, y) < 28 ** 2))) { addZone(c, HOOF, FOE, x, y, sm.f); e.rest = secs(0.7); }
  return true;
}
/** O pedaço de trilho que o cavalinho vai pisar logo. */
export const galloping = (s: MatchState, sm: Summon): { x: number; y: number; a: number; length: number; radius: number } | null => (foeDef(sm).rail && sm.e!.go && railOf(s) ? { x: sm.x, y: sm.y, a: sm.f, length: 110, radius: 20 } : null);

const inCone = (sm: Summon, a: NonNullable<FoeAttack['snap']>, p: { x: number; y: number }): boolean => dist2(sm.x, sm.y, p.x, p.y) < a.range ** 2 && Math.abs(angleDiff(Math.atan2(p.y - sm.y, p.x - sm.x), sm.f)) < a.half;
function seen(c: Ctx, a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 16);
  for (let i = 1; i < n; i++) if ('#To'.includes(charAt(c.map, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n))) return false;
  return true;
}
/** O flash: quem está no cone, virado para a câmera, fica parado em pose. */
export function snap(c: Ctx, sm: Summon, a: NonNullable<FoeAttack['snap']>): void {
  beat(c, 'flash', sm.id);
  const facing = (f: number, p: { x: number; y: number }): boolean => Math.abs(angleDiff(Math.atan2(sm.y - p.y, sm.x - p.x), f)) < 1.35;
  for (const i of [0, 1] as const) { const m = c.s.mages[i]; if (targetable(m) && !hasStatus(m, 'invuln') && inCone(sm, a, m) && facing(aimToRad(m.aim), m) && seen(c, sm, m)) { applyStatus(c, i, { k: 'stun', t: a.time }); beat(c, 'pose', i); } }
  for (const o of c.s.sums) if (o !== sm && standing(o) && !lidded(o) && inCone(sm, a, o) && facing(o.f, o)) afflict(o, { k: 'stun', t: a.time });
}

// Frascos, torneiras e o guarda da porta --------------------------------------------------------------------------------------

/** Um golpe chega a um frasco ou a uma torneira. Só vale na mão de quem joga. */
export function tap(c: Ctx, i: number, owner: number): void {
  const st = c.s.story, r = roomNow(c.s), o = c.map.objects[i]!, ob = c.s.obj[i]!; if (!st || !r || (owner !== 0 && owner !== 1) || !handled(c.s, owner) || !inRoom(r, o.x, o.y)) return;
  if (o.k === 'flask') { if (ob.hp <= 0) return; ob.hp = 0; spill(c, o.x, o.y); beat(c, 'flask', i); return; }
  if (o.k !== 'valve' || ob.v || !guarding(c.s)) return;
  ob.v = 1; beat(c, 'valve', i); unsmile(c, r);
}
const keeperIn = (c: Ctx, r: RoomDef): number => c.map.objects.findIndex((o) => o.k === 'keeper' && inRoom(r, o.x, o.y));
/** Já se chegou à porta: as ondas acabaram e a janela da guarita subiu. */
export const guarding = (s: MatchState): boolean => !!s.story?.door;
function unsmile(c: Ctx, r: RoomDef): void { const i = keeperIn(c, r); if (i >= 0 && c.s.obj[i]!.v === 1) { c.s.obj[i]!.v = 2; beat(c, 'serious', i); } }
/** O guarda da porta: 0 escondido, 1 sorrindo, 2 pronto para o Beijo, 3 abriu. Verdadeiro quando a passagem está resolvida. */
export function passage(c: Ctx, r: RoomDef): boolean {
  if (!r.keeper) return true;
  const st = c.s.story!, i = keeperIn(c, r), ob = c.s.obj[i]!;
  if (ob.v === 3) { if (st.door) delete st.door; return true; }
  if (!st.door) { st.door = true; ob.v = r.keeper === 'kiss' ? 2 : 1; beat(c, 'keeper', i); for (const m of c.s.mages) m.cd[1] = Math.min(m.cd[1]!, PASS_KISS); }
  for (const m of c.s.mages) if (m.kind === 'amora') m.cd[1] = Math.min(m.cd[1]!, PASS_KISS);
  if (r.keeper === 'plate' && ob.v === 1 && pressPlates(c)) {
    c.map.objects.forEach((g, k) => { if (g.k === 'gap' && inRoom(r, g.x, g.y)) c.s.obj[k]!.hp = 0; });
    beat(c, 'choke', i); unsmile(c, r);
  }
  return false;
}
/** O Beijo chega ao guarda da porta. */
export function kissKeeper(c: Ctx, i: number, owner: number): void {
  const ob = c.s.obj[i]!; if (!guarding(c.s) || !ob.v || ob.v === 3 || !handled(c.s, owner)) return;
  if (ob.v === 1) { beat(c, 'rebuff', -1); return; }
  ob.v = 3; beat(c, 'opened', i);
}
/** A ilha da casa das cartas: coberta de vapor durante a luta. */
export const onIsland = (s: MatchState, p: { x: number; y: number }): boolean => { const r = roomNow(s)?.island; return !!r && p.x > r[0] * TILE && p.y > r[1] * TILE && p.x < (r[0] + r[2]) * TILE && p.y < (r[1] + r[3]) * TILE; };
export const steamed = (s: MatchState, p: { x: number; y: number }): boolean => onIsland(s, p) && !guarding(s);

export function stepPerfume(c: Ctx): void {
  const st = c.s.story!;
  if (st.mist) { st.mist = st.mist.filter((m) => m.t > c.s.tick); if (!st.mist.length || st.at < 0) delete st.mist; }
  if (roomNow(c.s)?.pipes) { const t = c.s.ft % PIPES.every, l = pipesLevel(c.s); if (l === 1 && t === PIPES.every - PIPES.time - PIPES.warn) beat(c, 'whistle'); if (l === 2 && t === PIPES.every - PIPES.time) beat(c, 'pipes'); }
  const left = c.s.sums.filter(standing); // sobraram só presentes fechados: eles se abrem sozinhos
  if (st.at >= 0 && left.length && left.every((sm) => foeDef(sm).box)) for (const sm of left) (sm.e as Foe).open = secs(1);
}
