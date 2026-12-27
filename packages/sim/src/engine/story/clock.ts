import { TILE, TICK_RATE, secs } from '../../constants.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import type { DungeonDef, FoeAttack, FoeDef, RoomDef } from '../../content/story/types.ts';
import type { ProjectileSpec, ZoneSpec } from '../../content/types.ts';
import { TAU, dist2, q } from '../../math.ts';
import { rand, randInt } from '../../rng.ts';
import type { ClockState, Foe, MatchState, StoryBeat, Summon, Tick } from '../../state.ts';
import { type Ctx, FOE } from '../ctx.ts';
import { addZone, shootProjectile } from '../spawn.ts';
import { applyStatus } from '../status.ts';
import { raise } from './current.ts';
import { drift, foeDef, prey, standing } from './foes.ts';
import { handled } from './gifts.ts';
import { bubbled } from './siren.ts';

/**
 * O Cronômetro, em três partes. No passado, a sirene repete os golpes do turno anterior na mesma ordem e no mesmo lugar.
 * No futuro, as miragens da Crona mostram onde caem os próximos. No presente não há sirene: ele gasta o que guardou e para,
 * e o dia só acaba quando os dois magos baixam as alavancas de SAIR. Todo golpe tem endereço: uma das doze horas do chão.
 */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };
/** Quanto dura a corda acabada, com o peito aberto. */
export const SPRUNG = secs(4);
const FUTURE = secs(14), LOOK = 3;
/** O que ele sofre com o peito fechado, com o vidro aberto pelo pêndulo e curvado sem corda. */
const SHUT = 0.55, BARE = 1.5;
/** Uma varredura nunca começa perto de outra: sempre há um lugar a salvo. */
const SWEEP_GAP = secs(3.4);
/** No presente: tempo de golpes entre uma parada e outra. */
const LAST_RUN = secs(11);
const LEVER_R = 34;

export interface Dial { x: number; y: number; rx: number; ry: number }
export function dialOf(s: MatchState): Dial | null {
  const r = s.story && s.story.at >= 0 ? (DUNGEONS[s.story.dungeon] as DungeonDef).rooms[s.story.at] : undefined;
  return r?.dial ? { x: r.dial.at[0] * TILE, y: r.dial.at[1] * TILE, rx: r.dial.rx, ry: r.dial.ry } : null;
}
/** Onde fica cada hora no chão: o doze em cima, no sentido do relógio. */
export const hourAt = (d: Dial, h: number): { x: number; y: number } => { const a = (h / 12) * TAU - Math.PI / 2; return { x: d.x + Math.cos(a) * d.rx, y: d.y + Math.sin(a) * d.ry }; };
const hourAngle = (d: Dial, h: number): number => { const p = hourAt(d, h); return Math.atan2(p.y - d.y, p.x - d.x); };
const hourOf = (d: Dial, x: number, y: number): number => { let best = 0, bd = Infinity; for (let h = 0; h < 12; h++) { const a = Math.cos(hourAngle(d, h) - Math.atan2(y - d.y, x - d.x)); if (-a < bd) { bd = -a; best = h; } } return best; };
/** As horas em que um golpe cai. */
export function hoursOf(def: FoeDef, k: Tick): number[] { const dial = def.attacks[k.a]!.dial; return dial === 'watches' ? [k.h, (k.h + 2) % 12, (k.h + 6) % 12, (k.h + 9) % 12] : dial === 'swing' ? [k.h, (k.h + 6) % 12] : dial === 'hour' ? [k.h] : []; }
const fresh = (): ClockState => ({ log: [], old: [], next: [], part: 1, exit: false });
const chime = (c: Ctx): Summon | undefined => c.s.sums.find((sm) => standing(sm) && foeDef(sm).clock);

/** Solta um golpe, o de agora ou o que se repete: os dois são iguais. */
function emit(c: Ctx, from: { x: number; y: number }, d: Dial, a: FoeAttack, k: Tick): void {
  const [z0, z1] = a.effects as [ZoneSpec, ZoneSpec?], at = hourAngle(d, k.h);
  if (a.dial === 'hour') { const p = hourAt(d, k.h); addZone(c, z0, FOE, from.x, from.y, Math.atan2(p.y - from.y, p.x - from.x)); }
  else if (a.dial === 'swing') addZone(c, z0, FOE, from.x - (Math.cos(at) * z0.length!) / 2, from.y - (Math.sin(at) * z0.length!) / 2, at);
  else if (a.dial === 'cards') { const p = hourAt(d, k.h); shootProjectile(c, a.effects[0] as ProjectileSpec, FOE, from.x, from.y, Math.atan2(p.y - from.y, p.x - from.x)); }
  else if (a.dial === 'watches') hoursOf(FOE_OF(c), k).forEach((h, i) => { const p = hourAt(d, h), f = 0.55 + 0.45 * Math.abs(Math.sin(k.r * 9 + i * 2.3)); addZone(c, z0, FOE, d.x + (p.x - d.x) * f, d.y + (p.y - d.y) * f, 0, i * 5); });
  else if (a.dial === 'sweep') {
    const rim = k.r < 0.5, z = rim ? z0 : z1!, off = rim ? 96 : 0, way = k.r * 10 % 1 < 0.5 ? 1 : -1;
    for (let i = 0; i < z.count!; i++) { const t = at + way * (Math.PI / 2 + z.turn! * i); addZone(c, z, FOE, from.x + Math.cos(t) * off, from.y + Math.sin(t) * off, t, secs(z.stepDelay! * i)); }
  }
}
const FOE_OF = (c: Ctx): FoeDef => foeDef(chime(c)!);
const isSweep = (def: FoeDef, k: Tick): boolean => def.attacks[k.a]!.dial === 'sweep';

/** Sorteia o próximo golpe e a hora dele: perto de quem ele persegue, mas nem sempre em cima. */
function plan(c: Ctx, sm: Summon, d: Dial): Tick {
  const def = foeDef(sm), to = prey(c, FOE, sm.x, sm.y) ?? { x: d.x, y: d.y + 100 }, last = c.s.story!.clock!.next.at(-1);
  const can = def.attacks.map((a, i) => ({ a, i })).filter(({ i }) => !last || last.a !== i || def.attacks[i]!.dial === 'hour');
  let r = rand(c.s) * can.reduce((n, { a }) => n + (a.weight ?? 1), 0), a = can[0]!.i; for (const x of can) { r -= x.a.weight ?? 1; if (r <= 0) { a = x.i; break; } }
  return { t: 0, a, h: (hourOf(d, to.x, to.y) + (last ? randInt(c.s, 5) - 2 : 0) + 12) % 12, r: q(rand(c.s)) };
}
/** Vira golpe de hora a varredura que cairia junto com uma repetida. */
function spare(cl: ClockState, def: FoeDef, k: Tick, at: number): Tick { return isSweep(def, k) && cl.old.some((o) => isSweep(def, o) && Math.abs(o.t - at) < SWEEP_GAP) ? { ...k, a: def.attacks.findIndex((a) => a.dial === 'hour') } : k; }

/** A sirene: o que ele fez neste turno cai de novo no próximo, menos as horas que a Bolha segurou. */
export function clockTurn(c: Ctx, r: RoomDef): void {
  const cl = c.s.story!.clock, sm = chime(c), d = dialOf(c.s); if (!cl || !sm || !d || !r.dial) return;
  const def = foeDef(sm);
  cl.old = cl.log.filter((k) => !hoursOf(def, k).some((h) => { const p = hourAt(d, h); return bubbled(c.s, p.x, p.y, 26); })); cl.log = [];
  Object.assign(sm.e!, { stuck: 0, act: -1, wind: 0, after: 0, rest: secs(0.5) });
}
export const sprung = (sm: Summon): boolean => !!foeDef(sm).clock && (sm.e?.stuck ?? 0) > 0;
/** O vidro está aberto enquanto o pêndulo cruza a arena. */
export function glassOpen(sm: Summon): boolean { const e = sm.e; return !!e && !!foeDef(sm).clock && (sprung(sm) || (e.act >= 0 && e.wind <= 0 && foeDef(sm).attacks[e.act]!.dial === 'swing')); }
export const clockScale = (sm: Summon): number => (!foeDef(sm).clock ? 1 : glassOpen(sm) ? BARE : SHUT);
/** Cada parte tem um fundo que só a virada dela rompe. No fim, quem o derruba são as alavancas. */
export const clockFloor = (sm: Summon): number => (!foeDef(sm).clock ? 0 : sm.e!.phase < 3 ? foeDef(sm).hp / 2 : 1);

const wipe = (c: Ctx): void => { c.s.zones = c.s.zones.filter((z) => z.o !== FOE); c.s.proj = c.s.proj.filter((p) => p.o !== FOE); };
/** Ele puxa os ponteiros para trás, e a barra enche. */
function rewind(c: Ctx, sm: Summon, cl: ClockState): void {
  const t = c.s.story!.turn!; wipe(c); c.s.sums = c.s.sums.filter((x) => x.tp === undefined);
  Object.assign(cl, { part: 2, log: [], old: [], next: [] }); sm.hp = foeDef(sm).hp;
  Object.assign(sm.e!, { phase: 2, inv: secs(2.6), act: -1, wind: 0, after: 0, stuck: 0, rest: secs(0.4) });
  Object.assign(t, { t: 0, len: FUTURE, play: [], mark: [false, false] }); for (const x of t.rec) { x.p = []; x.k = []; }
  beat(c, 'rewound', sm.id);
}
/** A Crona quebra o pêndulo: acaba a sirene, e com ela o eco, as horas acesas e as miragens. */
function present(c: Ctx, sm: Summon, cl: ClockState): void {
  const st = c.s.story!; wipe(c); raise(c); st.turn!.off = true; st.turn!.mark = [false, false]; st.spent = 0;
  c.s.sums = c.s.sums.filter((x) => x.tp === undefined && x.s !== 'mirage');
  Object.assign(cl, { part: 3, log: [], old: [], next: [] });
  Object.assign(sm.e!, { phase: 3, inv: secs(2.4), act: -1, wind: 0, after: 0, stuck: 0, cool: LAST_RUN, rest: secs(0.3) });
  for (const i of [0, 1] as const) { Object.assign(c.s.mages[i], { uc: 100, us: false, ud: 0 }); delete c.s.mages[i].sw; applyStatus(c, i, { k: 'invuln', t: 2 }); }
  beat(c, 'present', sm.id);
}
/** Sem corda, ele para. Faltam as duas alavancas. */
function halt(c: Ctx, sm: Summon, cl: ClockState): void {
  wipe(c); raise(c); cl.exit = true; sm.hp = 1; Object.assign(sm.e!, { inv: secs(9999), act: -1, wind: 0, after: 0, stuck: secs(9999) }); beat(c, 'exit', sm.id);
}
/** Cada alavanca quer um mago diferente e fica puxada. `v` guarda quem a puxou, mais um. */
function leave(c: Ctx, sm: Summon, d: Dial): void {
  const all = c.map.objects.flatMap((o, i) => (o.k === 'lever' && dist2(o.x, o.y, d.x, d.y) < 640 ** 2 ? [i] : [])), by = new Set(all.map((i) => c.s.obj[i]!.v));
  for (const i of all) for (const m of [0, 1] as const) {
    const g = c.s.mages[m], o = c.map.objects[i]!, ob = c.s.obj[i]!; if (ob.v || g.dead || g.ghost || !handled(c.s, m) || by.has(m + 1) || dist2(g.x, g.y, o.x, o.y) > LEVER_R ** 2) continue;
    ob.v = m + 1; by.add(m + 1); beat(c, 'lever', i);
  }
  if (all.length && all.every((i) => c.s.obj[i]!.v > 0)) sm.hp = 0;
}

/** Pressa dele: cresce a cada parte e, no presente, morre com a vida. */
const hurry = (sm: Summon): number => { const e = sm.e!; return e.phase === 1 ? 1 : e.phase === 2 ? 0.72 : 0.45 + 0.9 * (1 - Math.min(1, sm.hp / (foeDef(sm).hp / 2))); };
function release(c: Ctx, sm: Summon, d: Dial, k: Tick): void {
  const cl = c.s.story!.clock!, def = foeDef(sm), a = def.attacks[k.a]!; emit(c, sm, d, a, k);
  if (cl.part < 3) cl.log.push({ ...k, t: c.s.story!.turn!.t });
}

/** Um tick do Cronômetro, depois de vida e estados. */
export function stepClock(c: Ctx, sm: Summon): void {
  const st = c.s.story!, d = dialOf(c.s), e = sm.e!, def = foeDef(sm), t = st.turn; if (!d || !t) return;
  const cl = (st.clock ??= fresh());
  if (cl.exit) { leave(c, sm, d); return; }
  if (cl.part < 3 && e.inv <= 0 && sm.hp <= def.hp / 2 + 0.01) { if (cl.part === 1) rewind(c, sm, cl); else present(c, sm, cl); return; }
  if (cl.part === 3 && e.inv <= 0 && sm.hp <= 1.01) { halt(c, sm, cl); return; }
  if (cl.part < 3) for (const k of cl.old) if (k.t === t.t) emit(c, sm, d, def.attacks[k.a]!, k);
  if (e.inv > 0) return;
  if (cl.part < 3 ? t.t >= t.len - SPRUNG && !(e.stuck ?? 0) : --e.cool! <= 0 && !(e.stuck ?? 0)) { Object.assign(e, { stuck: SPRUNG, cool: SPRUNG + LAST_RUN, act: -1, wind: 0, after: 0 }); beat(c, 'spring', sm.id); }
  if ((e.stuck ?? 0) > 0) { e.stuck!--; return; }
  if (e.st.some((s) => s.k === 'stun')) return;
  act(c, sm, e, cl, d);
}
function act(c: Ctx, sm: Summon, e: Foe, cl: ClockState, d: Dial): void {
  const def = foeDef(sm), to = prey(c, FOE, sm.x, sm.y), t = c.s.story!.turn!, pace = hurry(sm);
  if (to) sm.f = q(Math.atan2(to.y - sm.y, to.x - sm.x));
  if (e.act >= 0) {
    if (e.wind > 0) { if (--e.wind === 0) { const a = def.attacks[e.act]!; release(c, sm, d, cl.next.shift()!); e.after = Math.max(1, secs(((a.hold ?? 0) + a.after) * Math.max(0.7, pace))); } return; }
    if (--e.after <= 0) { e.rest = secs(def.attacks[e.act]!.rest * pace); e.act = -1; }
    return;
  }
  // No presente ele larga o eixo e vai atrás, cada vez mais devagar.
  if (cl.part === 3 && to && Math.hypot(to.x - sm.x, to.y - sm.y) > 90) { const v = (def.speed / pace) * 0.62 / TICK_RATE; drift(c, sm, Math.cos(sm.f) * v, Math.sin(sm.f) * v); e.go = true; }
  // As miragens mostram os próximos; fora do futuro, só existe o golpe de agora.
  const want = cl.part === 2 ? LOOK : 1; while (cl.next.length < want) cl.next.push(plan(c, sm, d));
  if (e.rest > 0) return;
  const w = secs(def.attacks[cl.next[0]!.a]!.windup * Math.max(0.75, pace)); cl.next[0] = spare(cl, def, cl.next[0]!, t.t + w);
  if (cl.part !== 2 && to) cl.next[0] = { ...cl.next[0], h: hourOf({ ...d, x: sm.x, y: sm.y }, to.x, to.y) };
  e.act = cl.next[0].a; e.wind = Math.max(1, w); e.after = 0; c.ev.push({ k: 'foeact', s: sm.s, a: def.attacks[e.act]!.anim, x: sm.x, y: sm.y });
}
