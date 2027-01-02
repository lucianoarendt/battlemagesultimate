import { BODY_R, TILE, secs } from '../../constants.ts';
import type { MapDef } from '../../content/load-map.ts';
import { MAPS } from '../../content/maps/index.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import { FOES } from '../../content/story/foes.ts';
import { RELICS } from '../../content/story/relics.ts';
import type { DungeonDef, RoomDef, Spawn } from '../../content/story/types.ts';
import { ALTAR_SOUL } from '../../content/world.ts';
import { dist2, q } from '../../math.ts';
import { rand, randInt } from '../../rng.ts';
import type { Mage, MatchState, Soul, StoryBeat, StorySave, StoryState } from '../../state.ts';
import { SOLID_OBJ, hitSolid, walled } from '../collision.ts';
import type { Ctx } from '../ctx.ts';
import { healMage } from '../damage.ts';
import { shootProjectile } from '../spawn.ts';
import { applyStatus } from '../status.ts';
import { beside, join, span, stepDuo } from './duo.ts';
import { foeDef, foesLeft, prey, spawnFoe } from './foes.ts';
import { lettersGo, stepSighs } from './hug.ts';
import { passage, rankOf, rankSpot, stepPerfume } from './perfume.ts';
import { allLit, blackout, stepCurrent } from './current.ts';
import { smother, stepForge } from './forge.ts';
import { sink, stepIce } from './ice.ts';
import { handled, maxHp, restful, spareCasts, rareChance, roomFrag, roomHeal, roomShield } from './gifts.ts';
import { hush, openTurn, settleRooms, someoneIn, stepSiren } from './siren.ts';
import { posted, settlePosts, stepPosts } from './posts.ts';
import { stepDuel } from './duel.ts';
import { arrive, stepLawn } from './lawn.ts';
import { inRoom, pressPlates } from './plates.ts';

/** O diretor da dungeon: abre e fecha portas, manda as ondas, entrega magias e relíquias, guarda a volta. */
const MAP = (s: MatchState): MapDef => MAPS[s.map];
const TOUCH = 40, INSET = 26;
const ALTAR_FULL = secs(1.6);
const ULT_REST = secs(12);
export const STORY_ALTAR = ALTAR_FULL;
/** Tempo ao lado de uma alma até aceitar o que ela oferece. Começa negativo: elas ainda chegam e se prostram. */
export const SOUL_FULL = secs(1.1);
/** Do canto da tela até a relíquia erguida. */
export const SOUL_RISE = secs(4.4);
/** Quanto falta para a relíquia quando as testas tocam o chão. */
export const SOUL_BOW = secs(1.75);
const SOUL_GAP = 3 * TILE;

export const dungeonOf = (st: StoryState): DungeonDef => DUNGEONS[st.dungeon];
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };
/** Magos nas mãos de alguém: só eles abrem salas, acendem altares e aceitam relíquias. */
const hands = (c: Ctx): Mage[] => c.s.mages.filter((m, i) => !m.dead && !m.ghost && handled(c.s, i));
const reach2 = (c: Ctx, x: number, y: number): number => Math.min(Infinity, ...hands(c).map((m) => dist2(x, y, m.x, m.y)));

export function learn(c: Ctx, slot: number): void {
  const st = c.s.story!, m = c.s.mages[0];
  if (st.known.includes(slot)) return;
  st.known.push(slot); st.known.sort();
  m.cd[slot] = 0; m.mana = Math.max(m.mana, 120);
  beat(c, 'learn', slot);
}
const learnOn = (c: Ctx, r: RoomDef, on: NonNullable<RoomDef['learn']>['on']): void => { if (r.learn?.on === on) learn(c, r.learn.slot); };

export function stepStory(c: Ctx): void {
  const st = c.s.story!, def = dungeonOf(st);
  if (st.lawn?.stage === 'duelo') { stepDuel(c); return; }
  if (!stepDuo(c)) { if (!st.over) { st.over = 'morte'; st.save.fell = true; beat(c, 'over', 0); } return; }
  if (c.s.mages.some((m) => m.us) && ++st.spent >= ULT_REST) { for (const m of c.s.mages) { m.us = false; m.ud = 0; } st.spent = 0; }
  if (st.at < 0 && restful(c.s) > 0 && c.s.tick % secs(1) === 0) for (const i of [0, 1] as const) if (c.s.mages[i].hp < maxHp(c.s) / 2) healMage(c, i, restful(c.s));
  if (st.lawn && st.lawn.stage !== 'salas') stepLawn(c); else if (st.at < 0) enter(c, st, def); else fight(c, st, def.rooms[st.at]!);
  stepForge(c);
  stepIce(c);
  stepCurrent(c);
  stepSiren(c);
  stepPerfume(c); stepSighs(c); stepPosts(c);
  setDoors(c.s, def);
  c.map.objects.forEach((o, i) => { if (reach2(c, o.x, o.y) < TOUCH ** 2) touch(c, st, def, i, o.k); else if (o.k === 'altar' && c.s.obj[i]!.v < ALTAR_FULL) c.s.obj[i]!.v = Math.max(0, c.s.obj[i]!.v - 1); });
}

function enter(c: Ctx, st: StoryState, def: DungeonDef): void {
  const at = def.rooms.findIndex((r, i) => st.rooms[i] === 0 && (!r.needs || st.rooms[def.rooms.findIndex((x) => x.id === r.needs)] === 2) && hands(c).some((m) => inRoom(r, m.x, m.y, INSET)));
  if (at < 0) return;
  const r = def.rooms[at]!;
  beat(c, 'room', at);
  learnOn(c, r, 'start');
  if (r.waves.length === 0) { st.rooms[at] = 2; return; }
  const guard = roomShield(c.s, def.rooms.every((x, i) => !x.waves.length || st.rooms[i] === st.save.rooms[i])); // nenhuma luta vencida desde a queda
  st.at = at; st.rooms[at] = 1; delete st.fell; st.wave = 0; st.wait = secs(0.5); st.spare = spareCasts(c.s); openTurn(c, r);
  if (guard) for (const i of [0, 1] as const) if (!c.s.mages[i].dead) applyStatus(c, i, { k: 'shield', t: 20, v: guard });
  if (st.lawn && at === def.rooms.length - 1) { arrive(c); return; }
  // Ninguém fica do lado de fora quando a porta fecha.
  if (st.duo) for (const i of [0, 1] as const) { const m = c.s.mages[i], o = i === 0 ? 1 : 0; if (!m.dead && !m.ghost && !inRoom(r, m.x, m.y, 4) && !c.s.mages[o].dead) beside(c, i, o); }
}

/** Põe um inimigo da onda no lugar dele, ou a fila inteira. */
function muster(c: Ctx, f: Spawn): void {
  const x = (f.at[0] + 0.5) * TILE, y = (f.at[1] + 0.5) * TILE, first = spawnFoe(c, f.foe, x, y, f.face); if (!f.line) return;
  first.e!.line = { lead: first.id, slot: 0 };
  for (let k = 1; k < f.line; k++) { const slot = rankOf(k, f.line), to = rankSpot(first, slot); spawnFoe(c, f.foe, to.x, to.y, f.face).e!.line = { lead: first.id, slot }; }
}

const altarsIn = (c: Ctx, r: RoomDef): number[] => c.map.objects.flatMap((o, i) => (o.k === 'altar' && inRoom(r, o.x, o.y) ? [i] : []));

function fight(c: Ctx, st: StoryState, r: RoomDef): void {
  half(c, r);
  if (foesLeft(c) > 0) return;
  if (st.wait > 0) { st.wait--; return; }
  if (st.wave === 0 && r.arena && !someoneIn(c, r.arena)) return;
  if (st.wave < r.waves.length) {
    for (const f of r.waves[st.wave]!) muster(c, f);
    if (st.wave === r.forms) form(c, st);
    beat(c, 'wave', st.wave++); st.wait = secs(0.7);
    return;
  }
  if (r.altars && altarsIn(c, r).some((i) => c.s.obj[i]!.v < ALTAR_FULL)) return;
  const held = !r.plates || !!r.keeper || st.given.includes(st.at) || pressPlates(c); // uma vez aberta, a comporta fica aberta
  if (r.relays ? !allLit(c, r) : !held) return;
  if (r.reach && !st.given.includes(st.at) && !someoneIn(c, r.reach)) return;
  hush(c, r);
  if (r.rescue && caged(c)) { rescue(c, st); return; }
  if (st.offer) { listen(c, st, st.offer); return; }
  const at = st.at;
  if (r.keeper && r.keeper !== 'kiss' && !passage(c, r)) return;
  if (r.relic && st.rooms[at] === 1 && !st.given.includes(at) && offer(c, st, at, r.relic)) return;
  if (!passage(c, r) || !posted(c, r)) return;
  st.rooms[at] = 2; st.at = -1; st.frag += roomFrag(c.s, r.frag);
  if (roomHeal(c.s)) for (const i of [0, 1] as const) healMage(c, i, roomHeal(c.s));
  c.s.proj = []; c.s.zones = c.s.zones.filter((z) => z.o >= 0 && z.o < 2);
  beat(c, 'clear', at);
  if (at === dungeonOf(st).rooms.length - 1) { st.over = 'vitoria'; beat(c, 'over', 1); return; }
}

/** O mago do capítulo ainda não foi solto. */
const caged = (c: Ctx): boolean => c.map.objects.some((o, i) => o.k === 'cage' && c.s.obj[i]!.hp > 0);
/** O mago do capítulo sai da jaula e passa a lutar junto. */
function rescue(c: Ctx, st: StoryState): void {
  const i = c.map.objects.findIndex((o) => o.k === 'cage'), o = c.map.objects[i]!;
  const { ally, escort } = dungeonOf(st);
  if (escort && ally) { Object.assign(c.s.mages[1], { kind: ally, cd: [0, 0, 0, 0, 0], hist: [], st: [], an: 'none' }); st.lead = 0; c.s.walls = []; }
  c.s.obj[i]!.hp = 0; join(c, o.x, o.y); st.wait = secs(0.8);
  beat(c, 'rescue', i);
}
/** O chefe final se monta e tira o mago salvo da luta. O herói segue sozinho até a metade. */
function form(c: Ctx, st: StoryState): void {
  const [hero, ally] = c.s.mages;
  if (hero.dead) Object.assign(hero, { dead: false, an: 'none', x: ally.x, y: ally.y, hp: maxHp(c.s) * 0.4 });
  hero.ghost = false; st.lead = 0; st.away = true; st.down = [0, 0];
  Object.assign(ally, { dead: true, ghost: true, cast: null, dash: null, st: [] });
  c.s.proj = []; beat(c, 'form');
}

/** O chefe chega à metade: solta-se, quebra os pilares de dentro e a memória que faltava volta. */
function half(c: Ctx, r: RoomDef): void {
  const boss = c.s.sums.find((sm) => sm.e && FOES[sm.s]?.boss);
  if (!boss?.e || boss.e.phase > 1 || foeDef(boss).clock || boss.hp > foeDef(boss).hp / 2) return;
  Object.assign(boss.e, { phase: 2, inv: secs(2.5), act: -1, wind: 0, after: 0, rest: secs(0.5) });
  c.s.zones = c.s.zones.filter((z) => z.o !== 2); c.s.proj = c.s.proj.filter((p) => p.o !== 2);
  c.map.objects.forEach((o, i) => { if (o.k === 'pillar' && c.s.obj[i]!.hp > 0 && dist2(o.x, o.y, boss.x, boss.y) < 300 ** 2) { c.s.obj[i]!.hp = 0; c.ev.push({ k: 'break', i }); } });
  const [a, b, w, h] = r.rect;
  if (r.half?.calls) for (const [x, y] of [[a + 3, b + 7], [a + w - 4, b + 7], [a + 3, b + h - 5], [a + w - 4, b + h - 5]] as const) spawnFoe(c, r.half.calls, (x + 0.5) * TILE, (y + 0.5) * TILE);
  if (r.half?.letters) lettersGo(c, boss); else if (r.half?.dark) blackout(c, boss); else if (r.half?.sinks) sink(c); else if (r.half?.ember) smother(c, r.half.ember); else if (c.s.story!.away) join(c, boss.x, boss.y + 70);
  beat(c, 'half');
  learnOn(c, r, 'half');
  for (const x of c.s.mages) { x.uc = 100; x.us = false; } c.s.story!.spent = 0;
}

/** Onde as três se prostram: em fila diante do herói, onde houver chão livre; senão, no lugar marcado da sala. */
function audience(c: Ctx, r: RoomDef, [col, row]: readonly [number, number]): { x: number; y: number }[] {
  const m = c.s.mages[c.s.story!.lead], line = (x: number, y: number): { x: number; y: number }[] => [-1, 0, 1].map((i) => ({ x: q(x + i * SOUL_GAP), y: q(y) }));
  const reach = (p: { x: number; y: number }): boolean => { const d = Math.hypot(p.x - m.x, p.y - m.y) || 1; return !walled(c.s, c.map, m.x, m.y, (p.x - m.x) / d, (p.y - m.y) / d, d); };
  const free = (p: { x: number; y: number }): boolean => reach(p) && inRoom(r, p.x, p.y, 28) && !hitSolid(c.map, p.x, p.y, 16) && !'^-L><~fquweI'.includes(c.map.grid[Math.floor(p.y / TILE)]![Math.floor(p.x / TILE)]!)
    && c.map.objects.every((o, i) => (!SOLID_OBJ[o.k] && o.k !== 'mushroom') || c.s.obj[i]!.hp <= 0 || dist2(o.x, o.y, p.x, p.y) > 34 ** 2);
  for (const dy of [-92, -112, 92, -72, 112, 150, -150, 190, -190]) for (const dx of [0, 40, -40, 80, -80, 120, -120]) { const at = line(m.x + dx, m.y + dy); if (at.every(free)) return at; }
  return line((col + 0.5) * TILE, (row + 0.5) * TILE);
}
/** Três relíquias diferentes que ainda não se tem e que servem para o que já se sabe. */
function offer(c: Ctx, st: StoryState, at: number, { rare = false, at: spot }: NonNullable<RoomDef['relic']>): boolean {
  st.given.push(at);
  const fits = Object.values(RELICS).filter((r) => !st.relics.includes(r.id) && (!r.duo || st.duo) && (!st.lawn || (!r.duo && (!r.mage || r.mage === c.s.mages[0].kind))) && (r.mage && r.mage !== c.s.mages[0].kind ? st.duo && r.mage === c.s.mages[1].kind && r.mage !== dungeonOf(st).escort : r.slot === undefined || st.known.includes(r.slot)));
  const pool = fits.filter((r) => !!r.rare === rare), out: string[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(randInt(c.s, pool.length), 1)[0]!.id);
  if (!rare && out.length && rareChance(c.s) && rand(c.s) < rareChance(c.s)) { const gems = fits.filter((r) => r.rare); if (gems.length) out[out.length - 1] = gems[randInt(c.s, gems.length)]!.id; }
  const rest = fits.filter((r) => !out.includes(r.id) && !r.rare);
  while (out.length < 3 && rest.length) out.push(rest.splice(randInt(c.s, rest.length), 1)[0]!.id);
  if (!out.length) return false;
  c.s.proj = []; c.s.zones = c.s.zones.filter((z) => z.o >= 0 && z.o < 2);
  st.offer = audience(c, dungeonOf(st).rooms[at]!, spot).slice(0, out.length).map((p, i) => ({ id: out[i]!, ...p, v: -SOUL_RISE }));
  beat(c, 'offer', st.given.length);
  return true;
}
/** O herói aceita a relíquia da alma mais próxima ficando ao lado dela, como nos altares. */
function listen(c: Ctx, st: StoryState, souls: Soul[]): void {
  const near = souls.reduce((a, b) => (reach2(c, b.x, b.y) < reach2(c, a.x, a.y) ? b : a));
  if (near.v === -SOUL_BOW) beat(c, 'bow');
  for (const s of souls) {
    if (s.v < 0) s.v++;
    else if (s === near && reach2(c, s.x, s.y) < TOUCH ** 2) s.v++;
    else s.v = Math.max(0, s.v - 2);
  }
  if (near.v < SOUL_FULL) return;
  st.relics.push(near.id); st.offer = null;
  beat(c, 'relic', souls.indexOf(near));
}

function setDoors(s: MatchState, def: DungeonDef): void {
  const st = s.story!, state = (id: string): number => st.rooms[def.rooms.findIndex((r) => r.id === id)] ?? 0;
  for (const d of def.doors) {
    const home = st.lawn?.stage === 'volta' || st.lawn?.stage === 'cais', shut = !home && (!!d.last || (!!d.latch && !st.lawn?.latch) || (d.after !== undefined && state(d.after) !== 2) || d.seals.some((id) => state(id) === 1));
    for (const [c, r] of d.cells) { const i = doorAt(s, c, r); s.obj[i]!.hp = shut ? 1 : 0; }
  }
}
const doors = new Map<string, Map<string, number>>();
function doorAt(s: MatchState, c: number, r: number): number {
  let index = doors.get(s.map);
  if (!index) { index = new Map(MAP(s).objects.flatMap((o, i) => (o.k === 'door' ? [[`${Math.floor(o.x / TILE)},${Math.floor(o.y / TILE)}`, i] as const] : []))); doors.set(s.map, index); }
  const i = index.get(`${c},${r}`);
  if (i === undefined) throw new Error(`Sem porta em ${c},${r}`);
  return i;
}

function touch(c: Ctx, st: StoryState, def: DungeonDef, i: number, k: string): void {
  const o = c.map.objects[i]!, ob = c.s.obj[i]!;
  if (k === 'altar' && ob.v < ALTAR_FULL) {
    const at = def.rooms.findIndex((r) => inRoom(r, o.x, o.y));
    if (st.rooms[at] !== 1 || ++ob.v < ALTAR_FULL) return;
    beat(c, 'altar', i); learnOn(c, def.rooms[at]!, 'altar');
    const foe = prey(c, 0, o.x, o.y);
    shootProjectile(c, ALTAR_SOUL, 0, o.x, o.y, foe ? Math.atan2(foe.y - o.y, foe.x - o.x) : 0);
  }
  const paper = k === 'letter' ? def.rooms.find((r) => inRoom(r, o.x, o.y))?.paper : undefined;
  if (paper === 'ordem' && ob.hp > 0) { ob.hp = 0; beat(c, 'order'); }
  if (k === 'letter' && ob.hp > 0 && !paper) { ob.hp = 0; st.frag += 2; beat(c, 'letter', i); }
  if (k === 'fire' && st.at < 0 && (ob.v === 0 || st.save.frag !== st.frag)) {
    const fresh = ob.v === 0; ob.v = 1;
    if (fresh) for (const i of [0, 1] as const) { healMage(c, i, maxHp(c.s)); c.s.mages[i].mana = 200; } // cada fogueira cura uma vez só; depois, apenas guarda
    const r = def.rooms.find((x) => inRoom(x, o.x, o.y)); if (r) learnOn(c, r, 'fire');
    st.save = saveAt(c.s, o.x, o.y + BODY_R + 22);
    if (fresh) beat(c, 'fire', i);
  }
}

export function saveAt(s: MatchState, x: number, y: number): StorySave {
  const st = s.story!, map = MAP(s);
  const gone = map.objects.flatMap((o, i) => (s.obj[i]!.hp <= 0 && (o.k === 'letter' || o.k === 'rune' || o.k === 'sprout' || o.k === 'cage' || o.k === 'rime') ? [i] : []));
  const lit = map.objects.flatMap((o, i) => ((o.k === 'altar' || o.k === 'fire') && s.obj[i]!.v > 0 ? [i] : []));
  return { x, y, known: [...st.known], relics: [...st.relics], rooms: st.rooms.map((r) => (r === 2 ? 2 : 0)), lit, gone, frag: st.frag, uc: s.mages[0].uc, ...(st.duo ? { duo: true } : {}) };
}
/** Arruma objetos e portas para quem começa, ou volta de uma fogueira. */
export function setTheStage(s: MatchState): void {
  const st = s.story!, map = MAP(s);
  map.objects.forEach((o, i) => {
    const ob = s.obj[i]!;
    if (o.k === 'rune') { ob.hp = 1; ob.v = 0; }
    if (st.save.gone.includes(i)) { ob.hp = 0; ob.t = Number.MAX_SAFE_INTEGER; if (o.k === 'sprout') span({ s, map }, i); }
    if (st.save.lit.includes(i)) ob.v = o.k === 'altar' ? ALTAR_FULL : 1;
  });
  settleRooms({ s, map, ev: [] }); settlePosts({ s, map });
  setDoors(s, dungeonOf(st));
}
