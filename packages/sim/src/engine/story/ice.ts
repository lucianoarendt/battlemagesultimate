import { BODY_R, TICK_RATE, TILE, secs } from '../../constants.ts';
import type { MapDef } from '../../content/load-map.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import type { RoomDef } from '../../content/story/types.ts';
import type { ZoneSpec } from '../../content/types.ts';
import { dist2, q, segDist2 } from '../../math.ts';
import type { MatchState, StoryBeat, Summon, Zone } from '../../state.ts';
import { SOLID_OBJ, hitSolid, iceAt, moveBody, terrainAt } from '../collision.ts';
import { type Ctx, FOE, targetable } from '../ctx.ts';
import { hurtMage } from '../damage.ts';
import { applyStatus, hasStatus } from '../status.ts';
import { beside } from './duo.ts';
import { copperAt, dynamoFloor, dynamoScale, insulate } from './current.ts';
import { drift, foeDef, standing, strikeFoe } from './foes.ts';
import { freezeHold, handled, maxHp } from './gifts.ts';

/**
 * O lago das Ruínas. Gelo fino racha sob quem para, o calor abre buracos, e o frio da Nívea põe chão sobre a água.
 * Cada célula de gelo é um objeto: `hp` 0 é água aberta, `v` é quanto já rachou, `t` é quando volta ao que era.
 */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };

/** Quanto se pode ficar parado numa placa de gelo fino. */
export const CRACK_FULL = secs(1.1);
/** Quanto dura um chão que a Nívea fez, e uma coluna que ela ergueu. */
export const FROST_HOLD = secs(8), COLUMN_HOLD = secs(10);
const REFREEZE = secs(7), STILL = 30, FALL = 9, FOE_FALL = 22;
/** Molhado, o inimigo congela inteiro; congelado, o próximo golpe o parte. */
export const WET = secs(7), STATUE = secs(3.2);
const SHATTER = 3;
/** O casco segura quase tudo, menos quando o navio está preso. */
const HULL = 0.2, BARE = 1.15, STRAND = 0.09, GRIP = 0.06, STUCK = secs(4.6);
/** Sem o Necromante, a Nívea leva o navio até aqui, e então o inverno volta. */
export const WINTER_AT = 0.25;
export const GALE = { every: secs(7), warn: secs(4), blow: secs(5.4), force: 118 } as const;

const roomNow = (s: MatchState): RoomDef | undefined => { const st = s.story!; return st.at < 0 ? undefined : DUNGEONS[st.dungeon].rooms[st.at]; };
const ship = (c: Ctx): Summon | undefined => c.s.sums.find((sm) => standing(sm) && foeDef(sm).ship);
export const aground = (sm: Summon): boolean => (sm.e?.stuck ?? 0) > 0;
export function hullScale(sm: Summon): number { return foeDef(sm).dynamo ? dynamoScale(sm) : !foeDef(sm).ship ? 1 : aground(sm) || sm.e!.phase > 2 ? BARE : HULL; }
export const hullFloor = (sm: Summon): number => (foeDef(sm).ship && sm.e!.phase === 2 ? foeDef(sm).hp * WINTER_AT : dynamoFloor(sm));

/** O chão firme mais perto, sem atravessar parede: é para lá que se sai da água. */
function shore(c: Ctx, x: number, y: number): { x: number; y: number } {
  const { map, s } = c, start = Math.floor(y / TILE) * map.cols + Math.floor(x / TILE), seen = new Set([start]), list = [start];
  for (let h = 0; h < list.length && h < 500; h++) {
    const at = list[h]!, col = at % map.cols, row = Math.floor(at / map.cols), px = (col + 0.5) * TILE, py = (row + 0.5) * TILE;
    if (iceAt(map, px, py) < 0 && !hitSolid(map, px, py, BODY_R) && !map.objects.some((o, i) => SOLID_OBJ[o.k] && s.obj[i]!.hp > 0 && dist2(o.x, o.y, px, py) < 34 ** 2)) return { x: px, y: py };
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const n = (row + dr) * map.cols + col + dc, ch = map.grid[row + dr]?.[col + dc] ?? '#';
      if (!seen.has(n) && ch !== '#' && ch !== 'D') { seen.add(n); list.push(n); }
    }
  }
  return { x, y };
}
const onCell = (o: { x: number; y: number }, b: { x: number; y: number }, r = 0): boolean => Math.abs(o.x - b.x) < TILE / 2 + r && Math.abs(o.y - b.y) < TILE / 2 + r;

/** O chão some: quem estava em cima cai, apanha do frio e sai na beira. */
function sinkAt(c: Ctx, i: number): void {
  const o = c.map.objects[i]!;
  for (const n of [0, 1] as const) {
    const m = c.s.mages[n];
    if (!targetable(m) || hasStatus(m, 'air') || m.dash || !onCell(o, m)) continue;
    const p = shore(c, m.x, m.y), mine = handled(c.s, n);
    Object.assign(m, { x: q(p.x), y: q(p.y), vx: 0, vy: 0, kx: 0, ky: 0, cast: null });
    if (!mine) continue; // a IA escorrega para fora sem se ferir
    hurtMage(c, n, FALL, { x: m.x, y: m.y, src: -1 }); applyStatus(c, n, { k: 'slow', t: 1.6, v: 0.35 }); applyStatus(c, n, { k: 'invuln', t: 0.6 });
    beat(c, 'plunge', n);
  }
  for (const sm of [...c.s.sums]) {
    if (!sm.e) { if (onCell(o, sm)) sm.hp = 0; continue; }
    const def = foeDef(sm); if (!standing(sm) || def.afloat || def.boss || !onCell(o, sm, 4)) continue;
    strikeFoe(c, sm, { dmg: FOE_FALL, src: -1, x: o.x, y: o.y, inside: true }); sm.e.wet = WET;
    const p = shore(c, sm.x, sm.y); sm.x = q(p.x); sm.y = q(p.y);
    sm.e.st.push({ k: 'stun', t: secs(1.1), v: 1 }); Object.assign(sm.e, { act: -1, wind: 0, after: 0 });
    beat(c, 'dunk', sm.id);
  }
}
function open(c: Ctx, i: number, back = REFREEZE): void {
  const o = c.map.objects[i]!, ob = c.s.obj[i]!; if (ob.hp <= 0 || c.s.story!.winter) return;
  ob.hp = 0; ob.v = 0; ob.t = o.k === 'water' ? Number.MAX_SAFE_INTEGER : c.s.tick + back;
  c.ev.push({ k: 'break', i }); sinkAt(c, i);
}
const isIce = (k: string): boolean => k === 'sheet' || k === 'rotten' || k === 'water';
/** Todas as células de gelo ou água a esta distância. */
function cells(c: Ctx, x: number, y: number, r: number): number[] {
  const out: number[] = [];
  for (let py = Math.floor((y - r) / TILE); py <= Math.floor((y + r) / TILE); py++) for (let px = Math.floor((x - r) / TILE); px <= Math.floor((x + r) / TILE); px++) {
    const cx = (px + 0.5) * TILE, cy = (py + 0.5) * TILE, i = iceAt(c.map, cx, cy); if (i >= 0 && dist2(cx, cy, x, y) < (r + 6) ** 2) out.push(i);
  }
  return out;
}

/** O frio da Nívea: água vira chão, tocos de gelo viram colunas e, na nevasca, o navio fica preso. */
export function freeze(c: Ctx, x: number, y: number, r: number, src: number, grips = false): void {
  if (!c.s.story || (src !== 0 && src !== 1) || c.s.mages[src].kind !== 'nivea') return;
  const until = c.s.tick + Math.round(FROST_HOLD * freezeHold(c.s)); let made = -1;
  for (const i of cells(c, x, y, r)) {
    const ob = c.s.obj[i]!, own = c.map.objects[i]!.k === 'water';
    if (ob.hp <= 0) { ob.hp = 1; made = i; }
    ob.v = 0; ob.t = own ? until : 0;
  }
  if (handled(c.s, src)) {
    insulate(c, x, y, r, FROST_HOLD);
    c.map.objects.forEach((o, i) => {
      const ob = c.s.obj[i]!; if (o.k !== 'column' || dist2(o.x, o.y, x, y) > (r + 16) ** 2) return;
      if (ob.hp <= 0) { if (c.s.mages.some((m) => targetable(m) && dist2(m.x, m.y, o.x, o.y) < 26 ** 2)) return; ob.hp = 1; beat(c, 'column', i); }
      ob.t = c.s.tick + COLUMN_HOLD;
    });
    const sm = grips ? ship(c) : undefined;
    if (sm && sm.e!.phase === 2 && sm.e!.inv <= 0 && !aground(sm) && (sm.e!.cool ?? 0) <= 0 && dist2(sm.x, sm.y, x, y) < (r + foeDef(sm).radius) ** 2) strand(c, sm, GRIP, 'grip');
  }
  if (made >= 0) beat(c, 'freeze', made);
}
/** Fogo da Ignara: derrete a parede suja e também o chão. */
export function melt(c: Ctx, x: number, y: number, r: number, src: number): void {
  if (!c.s.story || (src !== 0 && src !== 1) || c.s.mages[src].kind !== 'ignara' || !handled(c.s, src)) return;
  c.map.objects.forEach((o, i) => { if (o.k === 'rime' && c.s.obj[i]!.hp > 0 && dist2(o.x, o.y, x, y) < (r + 40) ** 2) { c.s.obj[i]!.hp = 0; beat(c, 'thaw', i); } });
  for (const i of cells(c, x, y, r)) open(c, i);
}
/** Serras, brasas e cascos abrem o gelo por onde passam. */
export function cut(c: Ctx, z: Pick<Zone, 'x' | 'y' | 'a'>, sp: Pick<ZoneSpec, 'radius' | 'length'>): void {
  if (!c.s.story) return;
  if (!sp.length) { for (const i of cells(c, z.x, z.y, sp.radius)) open(c, i); return; }
  const ex = z.x + Math.cos(z.a) * sp.length, ey = z.y + Math.sin(z.a) * sp.length;
  c.map.objects.forEach((o, i) => { if (isIce(o.k) && segDist2(o.x, o.y, z.x, z.y, ex, ey) < (sp.radius + 6) ** 2) open(c, i); });
}

/** Frio em quem está molhado. Verdadeiro quando o inimigo vira estátua. */
export function statue(c: Ctx, sm: Summon, src: number, cold: boolean): boolean {
  const e = sm.e!, m = src === 0 || src === 1 ? c.s.mages[src] : undefined;
  if (!cold || !e.wet || e.ice || m?.kind !== 'nivea' || foeDef(sm).boss) return false;
  e.wet = 0; e.ice = STATUE; e.st = e.st.filter((s) => s.k !== 'stun'); e.st.push({ k: 'stun', t: STATUE, v: 1 }); Object.assign(e, { act: -1, wind: 0, after: 0, kx: 0, ky: 0 });
  beat(c, 'statue', sm.id); return true;
}
/** O golpe que parte a estátua vale por três. */
export function shatter(c: Ctx, sm: Summon): number { const e = sm.e!; if (!e.ice) return 1; e.ice = 0; e.st = e.st.filter((s) => s.k !== 'stun'); beat(c, 'shatter', sm.id); return SHATTER; }

/** O navio encalha: a fornalha fica à mostra. */
function strand(c: Ctx, sm: Summon, share: number, how: 'aground' | 'grip'): void {
  const e = sm.e!; e.stuck = STUCK; e.cool = STUCK + secs(2.5); e.strands = (e.strands ?? 0) + 1;
  Object.assign(e, { act: -1, wind: 0, after: 0, rest: secs(0.5), kx: 0, ky: 0 });
  c.s.zones = c.s.zones.filter((z) => z.o !== FOE);
  strikeFoe(c, sm, { dmg: foeDef(sm).hp * share, src: -1, x: sm.x, y: sm.y, inside: true });
  beat(c, how, sm.id);
}
/** A proa, no meio da investida. Verdadeiro quando ela bate numa coluna. */
export function ram(c: Ctx, sm: Summon): boolean {
  if (!foeDef(sm).ship) return false;
  const px = sm.x + Math.cos(sm.f) * 40, py = sm.y + Math.sin(sm.f) * 40;
  const i = c.map.objects.findIndex((o, k) => o.k === 'column' && c.s.obj[k]!.hp > 0 && dist2(o.x, o.y, px, py) < 46 ** 2);
  if (i < 0) return false;
  c.s.obj[i]!.hp = 0; c.ev.push({ k: 'break', i }); strand(c, sm, STRAND, 'aground'); return true;
}

/** O arpão leva o Necromante para o fundo. Daqui até o inverno voltar, só a Nívea luta. */
export function sink(c: Ctx): void {
  const st = c.s.story!, [hero, ally] = c.s.mages;
  if (ally.dead) Object.assign(ally, { dead: false, an: 'none', x: hero.x, y: hero.y, hp: q(maxHp(c.s) * 0.5) });
  ally.ghost = false; ally.hp = q(Math.max(ally.hp, maxHp(c.s) * 0.5)); ally.mana = 200;
  Object.assign(hero, { dead: true, ghost: true, cast: null, dash: null, st: [] });
  st.lead = 1; st.away = true; st.sunk = true; st.down = [0, 0];
  beat(c, 'sink');
}
/** O lago inteiro congela com o navio dentro, e o Necromante sobe. */
function winter(c: Ctx, sm: Summon): void {
  const st = c.s.story!, hero = c.s.mages[0], ally = c.s.mages[1];
  Object.assign(hero, { hp: maxHp(c.s), mana: 200, dead: false, ghost: false, an: 'none', st: [], kx: 0, ky: 0, cast: null, dash: null });
  st.away = false; st.sunk = false; st.winter = true; st.down = [0, 0]; ally.hp = q(Math.max(ally.hp, maxHp(c.s) * 0.6));
  c.map.objects.forEach((o, i) => { if (isIce(o.k)) Object.assign(c.s.obj[i]!, { hp: 1, v: 0, t: Number.MAX_SAFE_INTEGER }); });
  beside(c, 0, 1);
  for (const i of [0, 1] as const) { const m = c.s.mages[i]; m.uc = 100; m.us = false; m.ud = 0; applyStatus(c, i, { k: 'power', t: 10, v: 0.3 }); applyStatus(c, i, { k: 'invuln', t: 2 }); }
  st.spent = 0;
  Object.assign(sm.e!, { phase: 3, stuck: 0, inv: secs(2.4), act: -1, wind: 0, after: 0, rest: secs(0.6) });
  c.s.zones = c.s.zones.filter((z) => z.o !== FOE); c.s.proj = c.s.proj.filter((p) => p.o !== FOE);
  beat(c, 'winter');
}

/** O mergulhador some num buraco e sai no mais perto do alvo. */
export function dive(c: Ctx, sm: Summon, to: { x: number; y: number }): boolean {
  let best = -1, bd = 150 ** 2;
  for (const i of cells(c, to.x, to.y, 150)) { const o = c.map.objects[i]!, d = dist2(o.x, o.y, to.x, to.y); if (c.s.obj[i]!.hp <= 0 && d > 44 ** 2 && d < bd) { bd = d; best = i; } }
  if (best < 0) return false;
  const o = c.map.objects[best]!; c.ev.push({ k: 'story', e: 'dive', v: best });
  sm.x = o.x; sm.y = o.y; Object.assign(sm.e!, { rise: secs(0.9), rest: secs(0.35), act: -1 }); return true;
}

/** Em que ponto do ciclo está o vento da sala: 0 calmo, 1 avisando, 2 soprando. */
export function galeLevel(s: MatchState): 0 | 1 | 2 { const r = s.story && roomNow(s); if (!r?.gale || s.story!.offer) return 0; const t = s.ft % GALE.every; return t >= GALE.blow ? 2 : t >= GALE.warn ? 1 : 0; }
function gust(c: Ctx): void {
  const lvl = galeLevel(c.s); if (!lvl) return;
  if (c.s.ft % GALE.every === GALE.warn) beat(c, 'gale');
  if (lvl < 2) return;
  const [gx, gy] = roomNow(c.s)!.gale!, dx = (gx * GALE.force) / TICK_RATE, dy = (gy * GALE.force) / TICK_RATE;
  for (const i of [0, 1] as const) { const m = c.s.mages[i]; if (targetable(m) && !m.dash) { moveBody(c.s, c.map, m, dx, dy, BODY_R, i); m.x = q(m.x); m.y = q(m.y); } }
  for (const sm of c.s.sums) if (standing(sm)) drift(c, sm, dx * 0.5, dy * 0.5);
}

function crackUnder(c: Ctx): void {
  const st = c.s.story!; if (st.offer || st.winter) return;
  const gale = galeLevel(c.s) === 2, on = new Set<number>();
  for (const n of [0, 1] as const) {
    const m = c.s.mages[n]; if (!targetable(m) || !handled(c.s, n) || hasStatus(m, 'air') || m.dash) continue;
    const i = iceAt(c.map, m.x, m.y); if (i < 0) continue;
    const k = c.map.objects[i]!.k, ob = c.s.obj[i]!; if (k === 'water' || ob.hp <= 0) continue;
    on.add(i);
    const still = Math.hypot(m.vx, m.vy) < STILL, soot = c.s.zones.some((z) => z.o === FOE && z.t > 0 && SOOT.has(z.s) && dist2(z.x, z.y, m.x, m.y) < SOOT.get(z.s)! ** 2);
    const add = k === 'rotten' ? 6 : (still ? 1 : 0) + (soot ? 1 : 0) + (gale ? 1 : 0); if (!add) continue;
    const was = ob.v; ob.v += add; if (was < CRACK_FULL / 2 && ob.v >= CRACK_FULL / 2) beat(c, 'creak', i);
    if (ob.v < CRACK_FULL) continue;
    open(c, i);
    for (const k2 of cells(c, c.map.objects[i]!.x, c.map.objects[i]!.y, TILE)) if (c.map.objects[k2]!.k === 'sheet' && c.s.obj[k2]!.hp > 0) c.s.obj[k2]!.v = Math.max(c.s.obj[k2]!.v, Math.floor(CRACK_FULL * 0.45));
  }
  // Os esqueletos são leves demais para cair, mas o gelo podre geme debaixo deles.
  for (const sm of c.s.sums) if (!sm.e) for (const i of cells(c, sm.x, sm.y, 26)) if (c.map.objects[i]!.k === 'rotten' && c.s.obj[i]!.hp > 0 && !c.s.obj[i]!.v) { c.s.obj[i]!.v = 1; beat(c, 'creak', i); }
  if (c.s.tick % 3 === 0) c.map.objects.forEach((o, i) => { const ob = c.s.obj[i]!; if (o.k === 'sheet' && ob.v > 0 && ob.hp > 0 && !on.has(i)) ob.v--; });
}
/** Fuligem no gelo: raio de cada mancha que o faz rachar mais depressa. */
const SOOT = new Map([['ship_soot', 58], ['stove_soot', 40]]);

const has = new WeakMap<MapDef, boolean>();
export function icy(map: MapDef): boolean { let v = has.get(map); if (v === undefined) { v = map.objects.some((o) => isIce(o.k)); has.set(map, v); } return v; }

export function stepIce(c: Ctx): void {
  if (!icy(c.map)) return;
  c.map.objects.forEach((o, i) => {
    const ob = c.s.obj[i]!; if (ob.t <= 0 || c.s.tick < ob.t) return;
    if (o.k === 'water' && ob.hp > 0) open(c, i);
    else if ((o.k === 'sheet' || o.k === 'rotten') && ob.hp <= 0) { ob.hp = 1; ob.v = 0; ob.t = 0; }
    else if (o.k === 'column' && ob.hp > 0) { ob.hp = 0; c.ev.push({ k: 'break', i }); }
  });
  gust(c); crackUnder(c);
  for (const sm of [...c.s.sums]) {
    if (!standing(sm)) continue;
    const e = sm.e, def = foeDef(sm);
    if (def.dives || terrainAt(c.map, sm.x, sm.y) === 'water' || (!def.flies && c.map.objects[copperAt(c.map, sm.x, sm.y)]?.k === 'puddle')) e.wet = WET; else if (e.wet) e.wet--;
    if (e.ice) e.ice--;
    if (def.melts && e.rise <= 0 && c.s.tick % 2 === 0) for (const i of cells(c, sm.x, sm.y, def.melts)) { const ob = c.s.obj[i]!; if (ob.hp > 0 && c.map.objects[i]!.k !== 'water' && !onCell(c.map.objects[i]!, sm, 6) && (ob.v += 2) >= CRACK_FULL) open(c, i); }
    if (!def.ship) continue;
    if (e.stuck) e.stuck--; if (e.cool) e.cool--;
    if (e.phase < 3 && e.rise <= 0 && !e.stuck) for (const i of cells(c, sm.x, sm.y, 34)) open(c, i, secs(10));
    if (e.phase === 2 && e.inv <= 0 && sm.hp <= def.hp * WINTER_AT + 0.01) winter(c, sm);
  }
}
