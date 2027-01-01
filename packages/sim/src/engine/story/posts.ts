import { TILE, secs } from '../../constants.ts';
import { MAGE_IDS, type MageId } from '../../content/mages/index.ts';
import { STEAM_MINE, STEAM_THEIRS } from '../../content/story/barao.ts';
import { LAWN } from '../../content/story/gramado.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import type { DungeonDef, RoomDef, SteamDef } from '../../content/story/types.ts';
import type { ZoneSpec } from '../../content/types.ts';
import { clamp, dist2, q, segDist2 } from '../../math.ts';
import type { Foe, LawnState, MatchState, RoomState, StoryBeat, StoryState, Summon, Zone } from '../../state.ts';
import { charAt, hitSolid } from '../collision.ts';
import { type Ctx, FOE, WILD, targetable } from '../ctx.ts';
import { hurtMage } from '../damage.ts';
import { addZone, shootProjectile } from '../spawn.ts';
import { beside, join } from './duo.ts';
import { foeDef, foesLeft, prey, standing, strikeFoe } from './foes.ts';
import { handled } from './gifts.ts';
import { inRoom } from './plates.ts';

/**
 * O Gramado: aqui tudo só funciona enquanto alguém fica no posto. A roda lisa aceita qualquer peso e liga o vapor contra quem
 * não está nela; a roda com desenho só aceita o mago dela, e é ele ficar ali que abre a porta. O chefe está em lawn.ts.
 */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };
export const WHEEL_R = 26;
const STEAM_EVERY = secs(2.4), STEAM_WARN = secs(0.7), FIRST = secs(0.6), LOOSE = 36;
/** Depois de tanto tempo de luta sem ninguém do seu lado numa roda, a vazia pisca. */
export const IDLE_WHEEL = secs(20);
/** O cano das Horas: uma volta em quatro segundos. */
const SPIN = (Math.PI * 2) / secs(4), HAND_R = 12, AGAIN = secs(1);
const SEAT = 16, UNSEATED = secs(3);

const defOf = (s: MatchState): DungeonDef => DUNGEONS[s.story!.dungeon];
const roomNow = (s: MatchState): RoomDef | undefined => (s.story!.at < 0 ? undefined : defOf(s).rooms[s.story!.at]);
const mid = ([c, r]: readonly [number, number]): { x: number; y: number } => ({ x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
const inside = (c: Pick<Ctx, 'map'>, r: RoomDef, k: string): number[] => c.map.objects.flatMap((o, i) => (o.k === k && inRoom(r, o.x, o.y) ? [i] : []));
const objAt = (c: Pick<Ctx, 'map'>, cell: readonly [number, number]): number => { const p = mid(cell); return c.map.objects.findIndex((o) => o.x === p.x && o.y === p.y); };

/** O mago que anda com o herói quando estas salas já foram vencidas, ou nenhum. */
export const mateOf = (def: DungeonDef, rooms: readonly RoomState[]): MageId | undefined => (def.rooms.some((r) => r.mate) ? def.rooms.find((r, i) => rooms[i] !== 2 && !(r.mate && !r.post))?.mate : undefined);
export const freshLawn = (): LawnState => ({ stage: 'salas', t: 0, up: false, way: false, used: [], locks: [], stay: [-1, -1], idle: 0, near: 0 });

// Rodas lisas e vapor ------------------------------------------------------------------------------------------------------

/** Quem pesa aqui: 1 o lado de quem joga, 2 os inimigos, 3 os dois. */
export function weight(s: MatchState, o: { x: number; y: number }): number {
  const on = (b: { x: number; y: number }): boolean => dist2(b.x, b.y, o.x, o.y) < WHEEL_R ** 2;
  return (s.mages.some((m) => targetable(m) && on(m)) || s.sums.some((sm) => !sm.e && sm.hp > 0 && on(sm)) ? 1 : 0) | (s.sums.some((sm) => standing(sm) && sm.e.rise <= 0 && !foeDef(sm).baron && on(sm)) ? 2 : 0);
}
/** Até onde o vapor vai: para na primeira sebe ou parede. */
function reach(c: Ctx, p: { x: number; y: number }, face: number): number {
  const dx = Math.cos(face), dy = Math.sin(face);
  for (let d = 24; d < 1100; d += 8) { const x = p.x + dx * d, y = p.y + dy * d; if (charAt(c.map, x, y) === '#' || hedged(c, x, y)) return d; }
  return 1100;
}
const hedged = (c: Pick<Ctx, 's' | 'map'>, x: number, y: number): boolean => c.map.objects.some((o, i) => o.k === 'hedge' && c.s.obj[i]!.hp > 0 && Math.abs(o.x - x) < 16 && Math.abs(o.y - y) < 16);
/** Dá para ver daqui até ali, sem parede nem sebe no meio? */
export function sightly(c: Pick<Ctx, 's' | 'map'>, a: { x: number; y: number }, b: { x: number; y: number }, low = true): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 14);
  for (let i = 1; i < n; i++) { const x = a.x + ((b.x - a.x) * i) / n, y = a.y + ((b.y - a.y) * i) / n; if ((low ? '#To' : '#T').includes(charAt(c.map, x, y)) || hedged(c, x, y)) return false; }
  return true;
}
const mute = (c: Ctx, jet: { x: number; y: number }): void => { c.s.zones = c.s.zones.filter((z) => !((z.s === STEAM_MINE.id || z.s === STEAM_THEIRS.id) && z.t < STEAM_WARN && dist2(z.x, z.y, jet.x, jet.y) < 4)); };

/** `live`: há luta, e por isso há vapor. */
export function stepSteam(c: Ctx, r: RoomDef, live: boolean): void {
  const l = c.s.story!.lawn!, sides = r.steam!.map((p) => { const i = objAt(c, p.wheel), v = weight(c.s, c.map.objects[i]!); c.s.obj[i]!.v = v; return v; });
  l.idle = live && !sides.some((v) => v & 1) ? l.idle + 1 : 0;
  if (r.hand) { spin(c, r, sides, live); return; }
  r.steam!.forEach((p: SteamDef, n) => {
    const i = objAt(c, p.jet), o = c.map.objects[i]!, ob = c.s.obj[i]!, v = live && sides[n] !== 3 ? sides[n]! : 0;
    if (v !== ob.v) { mute(c, o); ob.v = v; ob.t = c.s.tick - STEAM_EVERY + FIRST; }
    if (!v || c.s.tick - ob.t < STEAM_EVERY) return;
    ob.t = c.s.tick; const sp: ZoneSpec = v === 1 ? STEAM_MINE : STEAM_THEIRS;
    addZone(c, sp, v === 1 ? 0 : FOE, o.x, o.y, p.face); c.s.zones.at(-1)!.l = reach(c, o, p.face);
  });
}
/** O ponteiro de vapor: anda com as duas rodas ocupadas e fere o lado que não tem nenhuma. Uma de cada lado, fere todos. */
function spin(c: Ctx, r: RoomDef, sides: readonly number[], live: boolean): void {
  const l = c.s.story!.lawn!, [x, y] = r.hand!.at, h = (l.hand ??= { x: x * TILE, y: y * TILE, a: -Math.PI / 2, l: r.hand!.length, v: 0, hits: [] }), jet = objAt(c, r.steam![0]!.jet);
  h.v = live && sides.every(Boolean) ? sides.reduce((a, b) => a | b, 0) : 0; c.s.obj[jet]!.v = h.v;
  if (!h.v) return;
  h.a = q((h.a + SPIN) % (Math.PI * 2)); h.hits = h.hits.filter(([, t]) => t > c.s.tick);
  const ex = h.x + Math.cos(h.a) * h.l, ey = h.y + Math.sin(h.a) * h.l, fresh = (id: number): boolean => { if (h.hits.some(([k]) => k === id)) return false; h.hits.push([id, c.s.tick + AGAIN]); return true; };
  if (h.v & 2) for (const i of [0, 1] as const) { const m = c.s.mages[i]; if (targetable(m) && segDist2(m.x, m.y, h.x, h.y, ex, ey) < (HAND_R + 12) ** 2 && fresh(-1 - i)) hurtMage(c, i, STEAM_THEIRS.damage, { x: m.x, y: m.y, src: FOE }); }
  for (const sm of [...c.s.sums]) {
    if (sm.hp <= 0 || !(sm.e ? h.v & 1 : h.v & 2) || segDist2(sm.x, sm.y, h.x, h.y, ex, ey) >= (HAND_R + (sm.e ? foeDef(sm).radius : 9)) ** 2 || !fresh(sm.id)) continue;
    if (sm.e) strikeFoe(c, sm, { dmg: STEAM_MINE.damage, src: -1, x: h.x, y: h.y }); else sm.hp = q(sm.hp - STEAM_MINE.damage);
  }
}

// Quem trabalha na sede -----------------------------------------------------------------------------------------------------

/** Toda magia de quem joga acorda o manequim e fica na memória do cobrador. Só as de movimento passam em silêncio. */
export function overheard(c: Ctx, owner: number, slot: number): void {
  const l = c.s.story?.lawn; if (!l || (owner !== 0 && owner !== 1) || !handled(c.s, owner)) return;
  const m = c.s.mages[owner];
  if (slot > 0 && slot < 4) l.used = [{ m: owner as 0 | 1, slot }, ...l.used.filter((u) => u.m !== owner || u.slot !== slot)].slice(0, 4);
  if (slot === 3) return;
  for (const sm of c.s.sums) if (standing(sm) && foeDef(sm).mirrors && sm.e.rise <= 0 && !sm.e.shot) { sm.e.shot = { t: secs(foeDef(sm).attacks[0]!.windup), x: m.x, y: m.y }; Object.assign(sm.e, { act: 0, wind: sm.e.shot.t }); c.ev.push({ k: 'foeact', s: sm.s, a: 'orbe', x: sm.x, y: sm.y }); }
}
/** O manequim: um espelho de quem conduz. Devolve para onde ele anda, em px por segundo. */
export function mirror(c: Ctx, sm: Summon & { e: Foe }): { vx: number; vy: number } {
  const e = sm.e, m = c.s.mages[c.s.story!.lead]; sm.f = q(e.shot ? Math.atan2(e.shot.y - sm.y, e.shot.x - sm.x) : Math.atan2(m.y - sm.y, m.x - sm.x));
  if (e.shot) { e.wind = Math.max(0, e.wind - 1); if (--e.shot.t <= 0) { shootProjectile(c, foeDef(sm).attacks[0]!.effects[0] as Parameters<typeof shootProjectile>[1], WILD + sm.id, sm.x, sm.y, sm.f); delete e.shot; e.act = -1; } }
  if (!targetable(m)) return { vx: 0, vy: 0 };
  e.go = Math.hypot(m.vx, m.vy) > 1; return { vx: -m.vx, vy: m.vy };
}

/** Com uma sebe na frente, contorna por um lado, sempre o mesmo para cada um. */
function around(c: Ctx, sm: Summon, to: { x: number; y: number }): { x: number; y: number } {
  const a = Math.atan2(to.y - sm.y, to.x - sm.x), side = sm.id % 2 ? 1 : -1;
  for (const off of [0, 0.6, 1.2, 1.7, 2.3, -0.6, -1.2, -1.7]) { const p = { x: sm.x + Math.cos(a + off * side) * 46, y: sm.y + Math.sin(a + off * side) * 46 }; if (sightly(c, sm, p) && !hitSolid(c.map, p.x, p.y, 12) && !hedged(c, p.x, p.y)) return p; }
  return to;
}
/** O que o vigia e o jardineiro querem agora: `go` é um lugar onde ficar; `at`, em quem ou no que bater. */
export function duty(c: Ctx, sm: Summon & { e: Foe }): { go?: { x: number; y: number }; at?: { x: number; y: number } } | null {
  const def = foeDef(sm), r = roomNow(c.s); if (!r || sm.e.act >= 0) return def.prunes ? { at: victim(c, sm) ?? sm } : null;
  if (def.mans && r.steam) {
    const near = prey(c, FOE, sm.x, sm.y, 48); if (near && sm.e.rest <= 0) return null; // quem encosta nele apanha
    const wheels = r.steam.map((p) => mid(p.wheel)), mine = wheels.find((w) => dist2(w.x, w.y, sm.x, sm.y) < WHEEL_R ** 2); if (mine) return { go: mine };
    const open = wheels.filter((w) => !c.s.sums.some((o) => o !== sm && standing(o) && foeDef(o).mans && dist2(o.x, o.y, w.x, w.y) < dist2(sm.x, sm.y, w.x, w.y)) && sightly(c, sm, w)).sort((a, b) => dist2(a.x, a.y, sm.x, sm.y) - dist2(b.x, b.y, sm.x, sm.y));
    const free = open.find((w) => !(weight(c.s, w) & 1)); if (free) return { go: free };
    const held = open[0] && prey(c, FOE, open[0].x, open[0].y, WHEEL_R + 6); if (held) return { at: held };
    const to = prey(c, FOE, sm.x, sm.y); return to && !sightly(c, sm, to) ? { go: around(c, sm, to) } : null;
  }
  if (!def.prunes) return null;
  const to = victim(c, sm); if (!to) return null;
  const d = Math.hypot(to.x - sm.x, to.y - sm.y); if (d < 70) return { at: to };
  // Uma sebe no caminho vem antes de quem está atrás dela.
  const bush = c.map.objects.filter((o, i) => o.k === 'hedge' && c.s.obj[i]!.hp > 0 && dist2(o.x, o.y, sm.x, sm.y) < 54 ** 2 && (o.x - sm.x) * (to.x - sm.x) + (o.y - sm.y) * (to.y - sm.y) > 0.5 * d * Math.hypot(o.x - sm.x, o.y - sm.y))[0];
  return { at: bush ?? to };
}
/** Quem está num posto; senão, quem está parado atrás de uma sebe; senão, quem estiver mais perto. */
function victim(c: Ctx, sm: Summon): { x: number; y: number } | null {
  const r = roomNow(c.s), all = c.s.mages.filter(targetable).sort((a, b) => dist2(a.x, a.y, sm.x, sm.y) - dist2(b.x, b.y, sm.x, sm.y));
  return all.find((m) => r?.steam?.some((p) => { const w = mid(p.wheel); return dist2(w.x, w.y, m.x, m.y) < WHEEL_R ** 2; }))
    ?? all.find((m) => Math.hypot(m.vx, m.vy) < 20 && c.map.objects.some((o, i) => o.k === 'hedge' && c.s.obj[i]!.hp > 0 && dist2(o.x, o.y, m.x, m.y) < 56 ** 2)) ?? all[0] ?? null;
}
/** O cobrador. Verdadeiro enquanto está no banquinho. */
export function bill(c: Ctx, sm: Summon & { e: Foe }): boolean {
  const e = sm.e, l = c.s.story!.lawn!; if (!l) return false;
  if (e.stool && (e.st.some((s) => s.k === 'stun') || dist2(sm.x, sm.y, e.stool.x, e.stool.y) > SEAT ** 2)) { delete e.stool; Object.assign(e, { act: -1, wind: 0, rest: UNSEATED }); }
  if (!e.stool) {
    if (e.rest > 0 || e.st.length > 0 && e.st.some((s) => s.k === 'root') || !prey(c, FOE, sm.x, sm.y, 330)) return false;
    e.stool = { x: sm.x, y: sm.y, t: secs(foeDef(sm).attacks[0]!.windup) }; Object.assign(e, { act: 0, wind: e.stool.t }); c.ev.push({ k: 'foeact', s: sm.s, a: 'sineta', x: sm.x, y: sm.y });
  }
  const to = prey(c, FOE, sm.x, sm.y); if (to) sm.f = q(Math.atan2(to.y - sm.y, to.x - sm.x));
  if (e.stool.t > 1) { e.stool.t--; e.wind = e.stool.t; return true; }
  if (e.stool.t === 0) return true;
  const last = l.used.find((u) => !l.locks.some((k) => k.m === u.m && k.slot === u.slot)); if (!last) return true; // com a mão na sineta, à espera
  e.stool.t = 0; Object.assign(e, { act: -1, wind: 0 }); l.locks.push({ ...last, by: sm.id }); beat(c, 'locked', last.slot); return true;
}
function unlock(c: Ctx, l: LawnState): void {
  l.locks = l.locks.filter((k) => { const sm = c.s.sums.find((o) => o.id === k.by); if (sm && standing(sm) && sm.e.stool?.t === 0) return true; beat(c, 'unlocked', k.slot); return false; });
}

/** A tesoura leva as sebes que alcança. */
export function prune(c: Ctx, z: Zone, sp: ZoneSpec): void {
  const ex = z.x + Math.cos(z.a) * (sp.length ?? 0), ey = z.y + Math.sin(z.a) * (sp.length ?? 0);
  c.map.objects.forEach((o, i) => { if (o.k === 'hedge' && c.s.obj[i]!.hp > 0 && segDist2(o.x, o.y, z.x, z.y, ex, ey) < (sp.radius + 14) ** 2) { c.s.obj[i]!.hp = 0; c.ev.push({ k: 'break', i }); } });
}

// Rodas com desenho e as trocas ------------------------------------------------------------------------------------------------

/** Quem foi deixado numa roda lisa fica nela, até voltar às mãos de alguém ou ser empurrado para fora. */
export function leftAt(c: Ctx, i: 0 | 1): void {
  const l = c.s.story?.lawn, r = l && roomNow(c.s), m = c.s.mages[i]; if (!l || !r?.steam || !foesLeft(c)) return;
  l.stay[i] = r.steam.map((p) => objAt(c, p.wheel)).find((k) => dist2(c.map.objects[k]!.x, c.map.objects[k]!.y, m.x, m.y) < WHEEL_R ** 2) ?? -1;
}
export const staying = (s: MatchState, i: number): boolean => (s.story?.lawn?.stay[i as 0 | 1] ?? -1) >= 0;
function stays(c: Ctx, l: LawnState): void {
  for (const i of [0, 1] as const) { const k = l.stay[i], m = c.s.mages[i]; if (k >= 0 && (handled(c.s, i) || !targetable(m) || c.s.story!.at < 0 || !foesLeft(c) || dist2(c.map.objects[k]!.x, c.map.objects[k]!.y, m.x, m.y) > LOOSE ** 2)) l.stay[i] = -1; }
}

const postIn = (c: Pick<Ctx, 'map'>, r: RoomDef): number => inside(c, r, 'post')[0]!;
/** O caminho até a roda já se abriu? Cada ala tem o seu. */
function opened(c: Ctx, r: RoomDef): boolean {
  const booth = inside(c, r, 'booth')[0], water = inside(c, r, 'water'), gaps = inside(c, r, 'gap');
  if (booth !== undefined) return c.s.obj[booth]!.v === 2;
  if (water.length) return water.some((i) => c.s.obj[i]!.hp > 0);
  return gaps.every((i) => c.s.obj[i]!.hp <= 0);
}
/** Vencida a sala, a roda com desenho sobe e espera o mago dela. Verdadeiro quando a porta pode abrir. */
export function posted(c: Ctx, r: RoomDef): boolean {
  if (!r.post) return true;
  const st = c.s.story!, l = st.lawn!, i = postIn(c, r), o = c.map.objects[i]!, ob = c.s.obj[i]!, booth = inside(c, r, 'booth')[0], scene = booth !== undefined || inside(c, r, 'water').length + inside(c, r, 'gap').length > 0;
  if (!l.up) { l.up = true; l.way = !scene; if (booth === undefined) ob.v = 1; else c.s.obj[booth]!.v = 1; }
  if (booth !== undefined) for (const m of c.s.mages) if (m.kind === r.post) m.cd[1] = Math.min(m.cd[1]!, secs(2));
  if (!l.way && opened(c, r)) { l.way = true; ob.v = 1; beat(c, 'way', st.at); }
  const k = c.s.mages.findIndex((m, n) => m.kind === r.post && targetable(m) && handled(c.s, n) && dist2(m.x, m.y, o.x, o.y) < WHEEL_R ** 2);
  if (!ob.v || k < 0 || c.s.mages[0].dead) return false; // sem o herói de pé, a roda espera
  settle(c, r); seat(c, st); beat(c, 'post', st.at); return true;
}
/** O mago fica. Quem estava a bordo desembarca, e o herói segue sozinho até o próximo sair do grupo. */
function seat(c: Ctx, st: StoryState): void {
  const [hero, mate] = c.s.mages; if (hero.ghost) Object.assign(hero, { ghost: false, x: st.bank.x, y: st.bank.y, kx: 0, ky: 0 });
  Object.assign(mate, { dead: true, ghost: true, cast: null, dash: null, st: [] });
  st.lead = 0; st.duo = false; st.away = false; st.down = [0, 0]; st.lost = 0; Object.assign(st.lawn!, { up: false, way: false, used: [], stay: [-1, -1] });
}
/** O que o mago da ala abriu não fecha mais. */
function settle(c: Pick<Ctx, 's' | 'map'>, r: RoomDef): void {
  for (const i of inside(c, r, 'water')) if (c.s.obj[i]!.hp > 0) c.s.obj[i]!.t = Number.MAX_SAFE_INTEGER;
  c.s.obj[postIn(c, r)]!.v = 2;
}
/** Ao voltar da fogueira, as alas vencidas estão como ficaram: o mago na roda e o caminho aberto. */
export function settlePosts(c: Pick<Ctx, 's' | 'map'>): void {
  const l = c.s.story!.lawn; if (!l) return; const def = defOf(c.s);
  for (const [x, y] of LAWN.gates) c.s.obj[objAt(c, [x, y])]!.hp = 0;
  def.rooms.forEach((r, n) => {
    if (c.s.story!.rooms[n] !== 2 || !r.post) return; const o = c.map.objects[postIn(c, r)]!;
    for (const k of ['gap', 'rime', 'water'] as const) for (const i of inside(c, r, k)) if (k === 'gap' || Math.abs(c.map.objects[i]!.y - o.y) < 20 && c.map.objects[i]!.x < o.x) c.s.obj[i]!.hp = k === 'water' ? 1 : 0;
    for (const k of ['stump', 'relay'] as const) for (const i of inside(c, r, k)) c.s.obj[i]!.v = 1;
    for (const i of inside(c, r, 'booth')) c.s.obj[i]!.v = 2;
    settle(c, r);
  });
}
/** No corredor, o mago seguinte sai do grupo e passa a andar junto. */
function gather(c: Ctx, st: StoryState): void {
  const def = defOf(c.s), hero = c.s.mages[0], kind = mateOf(def, st.rooms); if (!kind || st.duo || st.at >= 0 || hero.dead || def.rooms.some((r) => inRoom(r, hero.x, hero.y))) return;
  Object.assign(c.s.mages[1], { kind, cd: [0, 0, 0, 0, 0], hist: [], us: false, ud: 0, rv: 0 }); join(c, hero.x, hero.y); beside(c, 1, 0); beat(c, 'mate', MAGE_IDS.indexOf(kind));
}
/** O Beijo chega à cabine: o guarda larga a tampa da roda. */
export function kissBooth(c: Ctx, i: number, owner: number): void { const ob = c.s.obj[i]!; if (ob.v === 1 && c.s.story?.lawn?.up && handled(c.s, owner)) ob.v = 2; }
/** Ao lado do toco, o Retrocesso reergue a ponte também onde não há sirene. */
export function relay(c: Ctx, owner: number): boolean {
  const l = c.s.story?.lawn, r = l?.up ? roomNow(c.s) : undefined, m = c.s.mages[owner as 0 | 1]; if (!r || !handled(c.s, owner)) return false;
  const i = inside(c, r, 'stump').find((k) => !c.s.obj[k]!.v && dist2(c.map.objects[k]!.x, c.map.objects[k]!.y, m.x, m.y) < 74 ** 2); if (i === undefined) return false;
  c.s.obj[i]!.v = 1; for (const g of inside(c, r, 'gap')) c.s.obj[g]!.hp = 0; beat(c, 'rebuild', i); return true;
}
/** A Faísca no sino faz a ponte descer. */
export function ringBell(c: Ctx, i: number, owner: number): boolean {
  const l = c.s.story?.lawn; if (!l) return false; const r = l.up ? roomNow(c.s) : undefined;
  if (!r || (owner !== 0 && owner !== 1) || c.s.mages[owner].kind !== r.post || !handled(c.s, owner) || c.s.obj[i]!.v) return true;
  c.s.obj[i]!.v = 1; for (const g of inside(c, r, 'gap')) c.s.obj[g]!.hp = 0; beat(c, 'relay', i); return true;
}

/** Ninguém fica do lado de fora de uma luta: o Retrocesso de quem acabou de entrar leva até antes da porta. */
function corral(c: Ctx, r: RoomDef): void {
  const [a, b, w, h] = r.rect;
  for (const m of c.s.mages) {
    if (m.dead || m.ghost || m.dash || inRoom(r, m.x, m.y, -24)) continue;
    const x = clamp(m.x, a * TILE + 30, (a + w) * TILE - 30), y = clamp(m.y, b * TILE + 30, (b + h) * TILE - 30), cx = (a + w / 2) * TILE, cy = (b + h / 2) * TILE, d = Math.hypot(cx - x, cy - y) || 1;
    let n = 0; while (n < d && (hitSolid(c.map, x + ((cx - x) * n) / d, y + ((cy - y) * n) / d, 12) || hedged(c, x + ((cx - x) * n) / d, y + ((cy - y) * n) / d))) n += 8;
    Object.assign(m, { x: q(x + ((cx - x) * n) / d), y: q(y + ((cy - y) * n) / d), kx: 0, ky: 0 });
  }
}
/** Um tick das salas do Gramado. */
export function stepPosts(c: Ctx): void {
  const st = c.s.story!, l = st.lawn; if (!l) return;
  l.t++; stays(c, l); unlock(c, l);
  const r = roomNow(c.s), live = !!r && foesLeft(c) > 0 && !st.offer;
  if (r?.steam) { stepSteam(c, r, live); if (!live && l.hand) delete l.hand; }
  if (l.stage !== 'salas') return;
  gather(c, st); if (r && st.rooms[st.at] === 1) corral(c, r);
  if (!l.latch) for (const d of defOf(c.s).doors) if (d.latch && d.cells.some((p) => { const o = mid(p), m = c.s.mages[0]; return !m.dead && dist2(o.x, o.y, m.x, m.y) < 46 ** 2; })) { l.latch = true; beat(c, 'latch'); }
}
