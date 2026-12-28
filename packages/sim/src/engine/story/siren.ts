import { TILE, secs } from '../../constants.ts';
import { CUCKOO, ECHO, ECHO_BOLT, ECHO_BURST, PENDULUM, REWIND_CUT, STOLEN_BOLT, STOLEN_BURST } from '../../content/story/cronometro.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import type { DungeonDef, RoomDef } from '../../content/story/types.ts';
import { ZONES, spec } from '../../content/registry.ts';
import type { MapDef } from '../../content/load-map.ts';
import { aimToRad, clamp, dist2, q, segDist2 } from '../../math.ts';
import type { Foe, MatchState, StoryBeat, Summon, Tape, Turn } from '../../state.ts';
import { type Ctx, FOE, nextId } from '../ctx.ts';
import { hurtMage } from '../damage.ts';
import { addZone, shootProjectile } from '../spawn.ts';
import { clockTurn } from './clock.ts';
import { foeDef, foesLeft, standing, strikeFoes } from './foes.ts';
import { handled, owns } from './gifts.ts';
import { inRoom } from './plates.ts';

/**
 * A sirene do Relógio. Ela devolve as coisas ao lugar, mas não devolve quem vive nelas: pontes, alavancas e autômatos voltam,
 * a vida de quem joga não. O que cada pessoa fez no turno fica gravado, e no turno seguinte um eco refaz. Carimbado, o eco
 * trabalha para a Companhia. Quando a sala termina a corneta cai, e o que está aberto fica aberto.
 */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };
/** Grava a posição a cada tantos ticks. */
const EVERY = 3;
/** Nos últimos segundos do turno o autômato já está parado. */
const RUNDOWN = secs(4);
/** A corda de quem anda onde a sirene não toca, e a que o Dá-corda devolve. */
const COIL = secs(14), REWOUND = secs(8);
/** Depois da última onda os turnos encurtam. */
export const BRISK = secs(8);
/** As luzes piscam antes de tocar. */
export const BLINK = secs(3);
const HOLD_R = 30, STUMP_R = 74, GEAR_R = 22, FALL = 9, AGAIN = secs(5);
/** Quanto um autômato parado sofre a mais. */
const OPEN_BACK = 1.8;

const roomNow = (s: MatchState): RoomDef | undefined => (s.story!.at < 0 ? undefined : (DUNGEONS[s.story!.dungeon] as DungeonDef).rooms[s.story!.at]);
const within = (r: readonly [number, number, number, number], x: number, y: number): boolean => x > r[0] * TILE && y > r[1] * TILE && x < (r[0] + r[2]) * TILE && y < (r[1] + r[3]) * TILE;
export const someoneIn = (c: Ctx, r: readonly [number, number, number, number]): boolean => c.s.mages.some((m, i) => !m.dead && !m.ghost && handled(c.s, i) && within(r, m.x, m.y));
/** O que está dentro de uma Bolha do Tempo não volta. */
export const bubbled = (s: MatchState, x: number, y: number, reach = 0): boolean => s.zones.some((z) => z.s.startsWith('time_bubble') && z.t >= secs(spec(ZONES, z.s).delay) && dist2(z.x, z.y, x, y) < (spec(ZONES, z.s).radius + reach) ** 2);

// Gravação ----------------------------------------------------------------------------------------------------------------

const blank = (s: MatchState): [Tape, Tape] => [{ m: 0, kind: s.mages[0].kind, p: [], k: [] }, { m: 1, kind: s.mages[1].kind, p: [], k: [] }];
const freshTurn = (s: MatchState, len: number): Turn => ({ t: 0, len, n: 0, off: false, rec: blank(s), play: [], mark: [false, false], used: [], kept: [], fallen: [], husks: [], falls: 0 });
/** Tira do começo o que passou de `by` ticks e recomeça a contar dali. */
function trim(tape: Tape, by: number): void {
  if (by <= 0) return;
  const cut = (a: number[], w: number): number[] => { const out: number[] = []; for (let i = 0; i < a.length; i += w) if (a[i]! >= by) out.push(a[i]! - by, ...a.slice(i + 1, i + w)); return out; };
  tape.p = cut(tape.p, 3); tape.k = cut(tape.k, 4);
}
function record(c: Ctx, t: Turn): void {
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i], tape = t.rec[i];
    if (t.t % EVERY || m.dead || m.ghost || !handled(c.s, i)) continue;
    if (tape.kind !== m.kind) { tape.kind = m.kind; tape.p = []; tape.k = []; }
    tape.p.push(t.t, Math.round(m.x), Math.round(m.y));
  }
}
/** Toda magia de quem joga entra na gravação. */
export function tapeCast(c: Ctx, owner: number, slot: number): void {
  const t = c.s.story?.turn; if (!t || t.off || (owner !== 0 && owner !== 1) || !handled(c.s, owner)) return;
  const m = c.s.mages[owner]; t.rec[owner].k.push(t.t, slot, m.aim, Math.round(m.ad));
}

// Ecos --------------------------------------------------------------------------------------------------------------------

const isEcho = (sm: Summon): boolean => sm.tp !== undefined;
function raise(c: Ctx, t: Turn, stolen: (i: 0 | 1) => boolean): void {
  c.s.sums = c.s.sums.filter((sm) => !isEcho(sm));
  t.play.forEach((tape, tp) => {
    const [, x, y] = tape.p, bad = stolen(tape.m), base = { id: nextId(c.s), x: x!, y: y!, t: secs(9999), cd: 0, f: 0, tp };
    if (!bad) { c.s.sums.push({ ...base, s: 'eco', o: tape.m, hp: ECHO.hp }); return; }
    const e: Foe = { act: -1, wind: 0, after: 0, rest: 0, rise: 0, inv: 0, phase: 1, kx: 0, ky: 0, st: [], hurt: -99, go: false };
    c.s.sums.push({ ...base, s: 'eco_roubado', o: FOE, hp: 40, e }); beat(c, 'stolen', tape.m);
  });
}
/** Onde a gravação está neste tick do turno. Nos trechos em que ninguém o controlou, o eco espera parado. */
function tapeAt(tape: Tape, t: number): { x: number; y: number; go: boolean; f: number | null } {
  const p = tape.p; let i = 0; while (i + 3 < p.length && p[i + 3]! <= t) i += 3;
  const x = p[i + 1]!, y = p[i + 2]!, near = i + 3 < p.length && p[i + 3]! - p[i]! <= EVERY && t >= p[i]!;
  if (!near) return { x, y, go: false, f: null };
  const k = clamp((t - p[i]!) / EVERY, 0, 1), dx = p[i + 4]! - x, dy = p[i + 5]! - y, go = Math.hypot(dx, dy) > 1.5;
  return { x: q(x + dx * k), y: q(y + dy * k), go, f: go ? q(Math.atan2(dy, dx)) : null };
}
/** Um tick de eco. Falso quando ele acaba. */
export function stepEcho(c: Ctx, sm: Summon): boolean {
  const t = c.s.story?.turn, tape = t?.play[sm.tp!];
  if (!t || t.off || !tape || sm.hp <= 0) { c.ev.push({ k: 'unsummon', x: sm.x, y: sm.y, s: sm.s }); return false; }
  const at = tapeAt(tape, t.t), foe = sm.o === FOE; sm.x = at.x; sm.y = at.y; if (at.f !== null) sm.f = at.f; if (sm.e) sm.e.go = at.go;
  let last = -1; if (foe) for (let i = 0; i < tape.k.length; i += 4) if (tape.k[i + 1]) last = i;
  for (let i = 0; i < tape.k.length; i += 4) {
    if (tape.k[i] !== t.t) continue;
    const slot = tape.k[i + 1]!, a = aimToRad(tape.k[i + 2]!), d = Math.min(tape.k[i + 3]!, 320); sm.f = q(a); sm.cd = c.s.tick;
    if (slot === 0) shootProjectile(c, foe ? STOLEN_BOLT : ECHO_BOLT, sm.o, sm.x, sm.y, a);
    else if (foe ? i === last : slot !== 3) addZone(c, foe ? STOLEN_BURST : ECHO_BURST, sm.o, sm.x + Math.cos(a) * d, sm.y + Math.sin(a) * d, a);
  }
  return true;
}

// O toque -----------------------------------------------------------------------------------------------------------------

/** Os vãos de cada toco ou roldana: os que estão mais perto dele do que de qualquer outro. */
const spans = new WeakMap<MapDef, Map<number, number[]>>();
export function gapsOf(map: MapDef, i: number): number[] {
  let all = spans.get(map);
  if (!all) {
    all = new Map(); const ends = map.objects.flatMap((o, k) => (o.k === 'stump' || o.k === 'pulley' ? [k] : [])); for (const e of ends) all.set(e, []);
    if (ends.length) map.objects.forEach((g, k) => { if (g.k !== 'gap') return; const near = ends.reduce((a, b) => (dist2(map.objects[a]!.x, map.objects[a]!.y, g.x, g.y) < dist2(map.objects[b]!.x, map.objects[b]!.y, g.x, g.y) ? a : b)); all!.get(near)!.push(k); });
    spans.set(map, all);
  }
  return all.get(i) ?? [];
}
const inside = (c: Ctx, r: RoomDef, k: string): number[] => c.map.objects.flatMap((o, i) => (o.k === k && inRoom(r, o.x, o.y) ? [i] : []));
const span = (c: Ctx, i: number, up: boolean): void => { c.s.obj[i]!.v = up ? 1 : 0; for (const g of gapsOf(c.map, i)) c.s.obj[g]!.hp = up ? 0 : 1; };

function ring(c: Ctx, t: Turn, r: RoomDef): void {
  beat(c, 'siren', ++t.n);
  for (const i of inside(c, r, 'pulley')) if (!c.s.obj[i]!.v && bubbled(c.s, c.map.objects[i]!.x, c.map.objects[i]!.y, 10)) { span(c, i, true); beat(c, 'held', i); }
  for (const i of inside(c, r, 'stump')) if (c.s.obj[i]!.v) span(c, i, false);
  plunge(c);
  for (const sm of c.s.sums) {
    if (!standing(sm) || !foeDef(sm).clockwork || bubbled(c.s, sm.x, sm.y)) continue;
    const e = sm.e, post = e.post ?? sm; c.ev.push({ k: 'foeact', s: sm.s, a: 'volta', x: sm.x, y: sm.y });
    Object.assign(sm, { x: post.x, y: post.y }); Object.assign(e, { act: -1, wind: 0, after: 0, rest: secs(0.6), kx: 0, ky: 0, coil: Math.max(secs(5), t.len - RUNDOWN) });
    e.st = e.st.filter((s) => s.k !== 'root' && s.k !== 'stun');
  }
  t.husks = [...t.fallen];
  t.play = t.rec.filter((x) => x.p.length >= 6); const mark = t.mark; t.rec = blank(c.s); t.mark = [false, false];
  t.kept = t.used; t.used = []; t.t = 0;
  raise(c, t, (i) => mark[i] || !!r.siren!.stolen);
  if (r.dial) clockTurn(c, r);
  t.len = Math.min(t.len, lengthOf(c, r));
}
/** Quem estava na ponte recolhida volta à beira e perde vida. */
function plunge(c: Ctx): void {
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i], at = c.s.story!.firm?.[i]; if (m.dead || m.ghost || !at) continue;
    if (!c.map.objects.some((o, k) => o.k === 'gap' && c.s.obj[k]!.hp > 0 && dist2(o.x, o.y, m.x, m.y) < 24 ** 2)) continue;
    Object.assign(m, { x: at.x, y: at.y, kx: 0, ky: 0, dash: null, hist: [] }); hurtMage(c, i, FALL, { x: at.x, y: at.y, src: -1 }); beat(c, 'fallen', i);
  }
}
const lengthOf = (c: Ctx, r: RoomDef): number => (calm(c, r) ? BRISK : secs(r.siren!.every));
/** Sem inimigos e sem onda por vir: quem já entendeu a passagem não fica esperando. */
function calm(c: Ctx, r: RoomDef): boolean { const st = c.s.story!; return foesLeft(c) === 0 && (st.wave >= r.waves.length || (!!r.arena && st.wave === 0)); }

/** O Relâmpago na corneta adianta o toque. A Faísca não serve, para ninguém tocá-la sem querer. */
export function blare(c: Ctx, owner: number, hits: (at: { x: number; y: number }) => boolean): void {
  const t = c.s.story?.turn, r = t && roomNow(c.s); if (!t || !r?.siren || r.dial || t.off || t.t < AGAIN || (owner !== 0 && owner !== 1) || !handled(c.s, owner)) return;
  if (inside(c, r, 'horn').some((i) => hits(c.map.objects[i]!))) t.t = t.len;
}
/** Ao lado de uma ponte quebrada, o Retrocesso reergue a ponte, e quem o conjurou não sai do lugar. */
export function rebuild(c: Ctx, owner: number): boolean {
  const st = c.s.story, r = st && roomNow(c.s), m = c.s.mages[owner as 0 | 1]; if (!r?.siren || !handled(c.s, owner)) return false;
  const i = inside(c, r, 'stump').find((k) => !c.s.obj[k]!.v && dist2(c.map.objects[k]!.x, c.map.objects[k]!.y, m.x, m.y) < STUMP_R ** 2); if (i === undefined) return false;
  span(c, i, true); beat(c, 'rebuild', i); return true;
}
/** O caminho do Retrocesso fere, com a relíquia. */
export function sweepBack(c: Ctx, owner: number, x: number, y: number, x2: number, y2: number): void {
  if (owns(c.s, 'caminho_de_volta')) strikeFoes(c, (sm, r) => segDist2(sm.x, sm.y, x, y, x2, y2) < (REWIND_CUT.radius + r) ** 2, { dmg: REWIND_CUT.damage, src: owner, x, y, knock: 120 });
}

// Carimbo -----------------------------------------------------------------------------------------------------------------

/** COMPARECEU: quem estiver com o carimbo quando a sirene tocar vê o próprio eco trabalhar para a Companhia. */
export function stamp(c: Ctx, i: 0 | 1): void {
  const t = c.s.story?.turn; if (!t || t.off || t.mark[i] || !handled(c.s, i)) return;
  t.mark[i] = true; beat(c, 'stamp', i);
}
export function unstamp(c: Ctx): void { const t = c.s.story?.turn; if (!t?.mark.some(Boolean)) return; t.mark = [false, false]; beat(c, 'unstamp'); }

// Corda -------------------------------------------------------------------------------------------------------------------

/** Com quanta corda um autômato entra em campo: a que falta para a rampa final do turno. */
export function windUp(s: MatchState): number { const t = s.story?.turn; return t?.len ? Math.max(secs(5), t.len - t.t - RUNDOWN) : COIL; }
export const stopped = (sm: Summon): boolean => !!foeDef(sm).clockwork && (sm.e?.coil ?? 1) <= 0;
/** Começa rápido e perde força. */
export const paceOf = (sm: Summon): number => (foeDef(sm).clockwork ? 0.4 + 0.6 * Math.min(1, (sm.e!.coil ?? 0) / secs(7)) : 1);
export const openBack = (sm: Summon): number => (stopped(sm) ? OPEN_BACK : 1);
/** O Dá-corda procura quem parou. Devolve para onde ir, ou nulo se não há ninguém parado. */
export function windNext(c: Ctx, sm: Summon): { x: number; y: number } | null {
  const e = sm.e!, to = c.s.sums.filter((o) => standing(o) && stopped(o)).sort((a, b) => dist2(a.x, a.y, sm.x, sm.y) - dist2(b.x, b.y, sm.x, sm.y))[0];
  if (!to) { e.fill = 0; return null; }
  if (dist2(to.x, to.y, sm.x, sm.y) > 34 ** 2) { e.fill = 0; return to; }
  e.fill = (e.fill ?? 0) + 1; if (e.fill < secs(0.9)) return { x: sm.x, y: sm.y };
  e.fill = 0; Object.assign(to.e!, { coil: REWOUND, rest: secs(0.4) }); beat(c, 'wound', to.id); return null;
}
/** O pássaro sai da casinha, reto. */
export function hatch(c: Ctx, sm: Summon): void {
  shootProjectile(c, CUCKOO, -1, sm.x, sm.y, sm.f); c.s.proj.at(-1)!.h.push(sm.id);
}
export function fell(c: Ctx, sm: Summon): void {
  const t = c.s.story?.turn, d = foeDef(sm); if (d.stamper) unstamp(c); if (!t || !(d.clockwork || d.nest)) return;
  t.falls++; t.fallen.push({ s: sm.s, x: sm.e!.post?.x ?? sm.x, y: sm.e!.post?.y ?? sm.y, f: sm.f });
}

// A sala ------------------------------------------------------------------------------------------------------------------

export function openTurn(c: Ctx, r: RoomDef): void {
  const st = c.s.story!; if (!dungeonHas(c.s)) return;
  const t = freshTurn(c.s, r.siren ? secs(r.siren.every) : 0); st.turn = t;
  if (r.again && st.tapes?.length) { t.play = st.tapes; raise(c, t, () => false); }
}
/** Só o Relógio tem sirene; os outros capítulos não gravam nada. */
const dungeonHas = (s: MatchState): boolean => (DUNGEONS[s.story!.dungeon] as DungeonDef).rooms.some((r) => r.siren);
/** A sala terminou: a corneta cai, e o que está aberto fica aberto. */
export function hush(c: Ctx, r: RoomDef): void {
  const st = c.s.story!, t = st.turn; if (!t || t.off) return;
  t.off = true; t.mark = [false, false]; t.husks = [];
  if (!r.siren) { const by = t.t - secs(20); for (const x of t.rec) trim(x, by); st.tapes = t.rec.filter((x) => x.p.length >= 6); }
  for (const k of ['stump', 'pulley'] as const) for (const i of inside(c, r, k)) span(c, i, true);
  for (const i of inside(c, r, 'grate')) c.s.obj[i]!.hp = 0;
}
/** Ao voltar de uma fogueira, as salas vencidas estão como ficaram. */
export function settleRooms(c: Ctx): void {
  (DUNGEONS[c.s.story!.dungeon] as DungeonDef).rooms.forEach((r, n) => { if (c.s.story!.rooms[n] !== 2 || !r.siren) return; for (const k of ['stump', 'pulley'] as const) for (const i of inside(c, r, k)) span(c, i, true); for (const i of inside(c, r, 'grate')) c.s.obj[i]!.hp = 0; });
}

function levers(c: Ctx, t: Turn, r: RoomDef): void {
  const all = inside(c, r, 'lever'); if (!all.length || r.dial) return;
  let open = true;
  for (const i of all) {
    const o = c.map.objects[i]!, ob = c.s.obj[i]!, on = c.s.mages.some((m, k) => !m.dead && !m.ghost && handled(c.s, k) && dist2(m.x, m.y, o.x, o.y) < HOLD_R ** 2);
    if (on && !t.used.includes(i)) t.used.push(i);
    const v = on || t.kept.includes(i) ? 1 : 0; if (v && !ob.v) beat(c, 'lever', i); ob.v = v; open &&= !!v;
  }
  for (const i of inside(c, r, 'grate')) c.s.obj[i]!.hp = open ? 0 : 1;
}

export function stepSiren(c: Ctx): void {
  const st = c.s.story!, t = st.turn, r = roomNow(c.s);
  st.firm ??= [{ x: c.s.mages[0].x, y: c.s.mages[0].y }, { x: c.s.mages[1].x, y: c.s.mages[1].y }];
  for (const i of [0, 1] as const) { const m = c.s.mages[i]; if (!m.dead && !m.ghost && !c.map.objects.some((o) => o.k === 'gap' && dist2(o.x, o.y, m.x, m.y) < 30 ** 2)) st.firm[i] = { x: m.x, y: m.y }; }
  if (!t || t.off || !r) return;
  // A engrenagem é uma só: a Bolha em qualquer ponto dela para a passagem inteira.
  const teeth = inside(c, r, 'gear'), held = teeth.some((i) => bubbled(c.s, c.map.objects[i]!.x, c.map.objects[i]!.y, GEAR_R)) ? 1 : 0;
  if (held && !c.s.obj[teeth[0]!]!.v) beat(c, 'gear', teeth[Math.floor(teeth.length / 2)]!);
  for (const i of teeth) c.s.obj[i]!.v = held;
  record(c, t); levers(c, t, r);
  if (r.pendulum && st.wave > 0 && foesLeft(c) > 0 && c.s.ft % secs(r.pendulum) === 0) {
    const [a, b, w, h] = r.rect, tilt = [0.16, -0.16, 0][Math.floor(c.s.ft / secs(r.pendulum)) % 3]!, len = PENDULUM.length!, x = (a + w / 2) * TILE, y = (b + h / 2) * TILE;
    addZone(c, PENDULUM, -1, x - Math.cos(tilt) * len / 2, y - Math.sin(tilt) * len / 2, tilt);
  }
  t.t++;
  if (!r.siren) { if (t.t > secs(60)) { const by = t.t - secs(30); for (const x of t.rec) trim(x, by); t.t -= by; } return; }
  if (calm(c, r) && t.len > BRISK) t.len = Math.max(BRISK, Math.min(t.len, t.t + BLINK));
  // A primeira não espera o relógio: toca por acontecimento, com alguém ainda de pé para ver a sala voltar.
  if (r.siren.falls && t.n === 0) {
    if (t.falls >= r.siren.falls) t.t = Math.max(t.t, t.len - secs(1));
    else if (t.t >= t.len - BLINK) { for (const x of t.rec) trim(x, 1); t.t--; }
  }
  if (t.t === t.len - BLINK) beat(c, 'blinkers');
  if (t.t >= t.len) ring(c, t, r);
}
/** Quanto falta para a sirene, de 0 (acabou de tocar) a 1; nulo onde ela não toca. */
export function dialAt(s: MatchState): number | null { const t = s.story?.turn; return !t || t.off || !t.len ? null : clamp(t.t / t.len, 0, 1); }
