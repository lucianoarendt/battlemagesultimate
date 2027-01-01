import { Btn, TICK_RATE, secs } from '../../constants.ts';
import { LENT, LUNGE, SPARKS, VENT } from '../../content/story/barao.ts';
import { LAWN } from '../../content/story/gramado.ts';
import { dist2, q } from '../../math.ts';
import type { BaronMode, BaronState, Foe, Input, LawnStage, LawnState, MatchState, StoryBeat, Summon } from '../../state.ts';
import { type Ctx, FOE, targetable } from '../ctx.ts';
import { addZone, castZone, shootProjectile } from '../spawn.ts';
import { applyStatus } from '../status.ts';
import { startDuel, stepMore, stepReturn } from './duel.ts';
import { foeDef, prey, spawnFoe, standing } from './foes.ts';
import { handled } from './gifts.ts';

/**
 * O Barão, primeira parte. Cinco encaixes em volta do gramado, e ele passa por todos, pulando um, sempre pelo cascalho. Chega
 * primeiro, e a magia é dele; você chega primeiro, e o peito dele fica aberto enquanto você ficar. Depois vem a roda da
 * recusa, que também é um posto: quem sai dela recusa. O duelo e a caminhada estão em duel.ts.
 */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };
/** Quão perto do centro do encaixe o tranca, e onde ele para quando já há alguém. */
export const LOCK_R = 56;
const STOP = 62;
const LOOK = secs(0.8), HOLD = secs(6), QUIET = secs(1.2), SPARK = secs(2.6), CALL = secs(15), RAGE = 0.75, FAST = 165, MEET = 150;
const SHUT = 0.25, BARE = 1.25;
/** Em que ponto do passeio fica cada encaixe, e a ordem deles no sentido do relógio a partir da chama. */
const STOPS = [0, 1, 3, 5, 6] as const;

type Body = Summon & { e: Foe };
const baronOf = (s: MatchState): Body | undefined => s.sums.find((sm): sm is Body => standing(sm) && !!foeDef(sm).baron);
/** O peito está aberto: o encaixe ficou trancado, e a descarga ainda não veio. */
export const grilleOpen = (b: BaronState | undefined): boolean => !!b && (b.mode === 'preso' || b.mode === 'solta');
export function baronScale(s: MatchState, sm: Summon): number { if (!foeDef(sm).baron) return 1; const l = s.story!.lawn!; return l.stage !== 'encaixes' || l.baron!.mode === 'espera' ? 0 : grilleOpen(l.baron) ? BARE : SHUT; }
/** Ele desiste de ganhar na metade: a outra metade da barra nunca é usada. */
export const baronFloor = (sm: Summon): number => (foeDef(sm).baron ? foeDef(sm).hp / 2 : 0);

export function enterStage(l: LawnState, stage: LawnStage): void { l.stage = stage; l.t = 0; l.near = 0; }
/** O herói entra no gramado, e o Barão apara a sebe de costas. */
export function arrive(c: Ctx): void {
  const l = c.s.story!.lawn!; enterStage(l, 'encaixes');
  const sm = spawnFoe(c, 'barao', LAWN.trims.x, LAWN.trims.y, -Math.PI / 2); sm.e!.rise = 0; sm.e!.rest = secs(1);
  l.baron = { mode: 'espera', t: 0, left: 0, to: -1, way: 0, rage: false, call: 0, lent: [], lend: -1, daze: 0, slow: false, sparks: SPARK };
}

const turn = (b: BaronState, mode: BaronMode, left = 0): void => { b.mode = mode; b.t = 0; b.left = left; b.slow = false; };
/** Trancado, a roda perdoa meio passo: um empurrão da tesoura não basta para perdê-la. */
const GRACE = 16;
const holder = (c: Ctx, i: number, r = LOCK_R): boolean => c.s.mages.some((m, k) => targetable(m) && handled(c.s, k) && dist2(m.x, m.y, LAWN.sockets[i]!.x, LAWN.sockets[i]!.y) < r ** 2);
/** Pula sempre um, no sentido do relógio: assim passa pelos cinco sem repetir. */
function onward(b: BaronState): void { b.to = (b.to + 2) % 5; b.lend = -1; turn(b, 'aviso', LOOK); }

function swing(c: Ctx, sm: Body, i: number): void { const a = foeDef(sm).attacks[i]!; Object.assign(sm.e, { act: i, wind: Math.max(1, secs(a.windup)), after: 0 }); c.ev.push({ k: 'foeact', s: sm.s, a: a.anim, x: sm.x, y: sm.y }); }
function release(c: Ctx, sm: Body, i: number): void {
  const a = foeDef(sm).attacks[i]!, to = prey(c, FOE, sm.x, sm.y), body = { x: sm.x, y: sm.y, ad: 200 };
  for (const x of a.effects) if (x.type === 'projectile') shootProjectile(c, x, FOE, sm.x, sm.y, sm.f); else if (to || x.at !== 'enemy') castZone(c, x, FOE, body, sm.f - ((x.turn ?? 0) * ((x.count ?? 1) - 1)) / 2);
}
/** Um tick do golpe em curso. */
function strike(c: Ctx, sm: Body, b: BaronState): void {
  const e = sm.e; if (e.act < 0 || (b.slow && c.s.tick % 2)) return;
  const a = foeDef(sm).attacks[e.act]!;
  if (e.wind > 0) { const to = prey(c, FOE, sm.x, sm.y); if (to) sm.f = q(Math.atan2(to.y - sm.y, to.x - sm.x)); if (--e.wind === 0) { release(c, sm, e.act); e.after = Math.max(1, secs((a.hold ?? 0.55) + a.after)); } return; }
  if (--e.after <= 0) { e.rest = secs(a.rest); e.act = -1; }
}
/** Anda pelo cascalho. Verdadeiro quando chega ao encaixe. */
function stroll(c: Ctx, sm: Body, b: BaronState): boolean {
  const step = (b.rage ? FAST : foeDef(sm).speed) / TICK_RATE, goal = STOPS[b.to]!, to = LAWN.path[b.way]!, dx = to.x - sm.x, dy = to.y - sm.y, d = Math.hypot(dx, dy);
  sm.e.go = true; if (sm.e.act < 0) sm.f = q(Math.atan2(dy, dx));
  if (d > step) { sm.x = q(sm.x + (dx / d) * step); sm.y = q(sm.y + (dy / d) * step); return b.way === goal && d - step < STOP && holder(c, b.to); }
  sm.x = q(to.x); sm.y = q(to.y); if (b.way === goal) return true;
  b.way = (b.way + 1) % LAWN.path.length; return false;
}
/** Entra no encaixe livre. */
function plug(c: Ctx, b: BaronState): void { b.lend = -1; turn(b, 'engata', HOLD); beat(c, 'socket', b.to); }

/** Um tick do Barão, depois de vida e estados. */
export function stepBaron(c: Ctx, sm: Body): void {
  const st = c.s.story!, l = st.lawn!, b = l.baron!, e = sm.e; if (l.stage !== 'encaixes') return;
  b.t++; const near = prey(c, FOE, sm.x, sm.y), close = near ? Math.hypot(near.x - sm.x, near.y - sm.y) : Infinity;
  if (b.mode === 'espera') { if (c.s.mages.some((m, i) => targetable(m) && handled(c.s, i) && dist2(m.x, m.y, sm.x, sm.y) < MEET ** 2)) { beat(c, 'meet'); b.to = 0; b.way = 0; turn(b, 'aviso', LOOK * 2); } return; }
  if (b.daze > 0) { b.daze--; return; }
  strike(c, sm, b);
  const stab = (): void => { if (e.act < 0 && e.rest <= 0 && close < foeDef(sm).attacks[LUNGE]!.max) swing(c, sm, LUNGE); };
  switch (b.mode) {
    case 'aviso': sm.f = e.act < 0 ? q(Math.atan2(LAWN.sockets[b.to]!.y - sm.y, LAWN.sockets[b.to]!.x - sm.x)) : sm.f; if (--b.left <= 0) turn(b, 'anda'); break;
    case 'anda':
      if (--b.sparks <= 0) { b.sparks = SPARK; release(c, sm, SPARKS); c.ev.push({ k: 'foeact', s: sm.s, a: 'fagulhas', x: sm.x, y: sm.y }); }
      stab();
      if (!stroll(c, sm, b)) break;
      b.way = STOPS[b.to]!; Object.assign(e, { act: -1, wind: 0, after: 0, rest: QUIET });
      if (!holder(c, b.to)) { plug(c, b); break; }
      turn(b, 'preso', HOLD); if (!b.lent.includes(b.to)) { b.lend = b.to; beat(c, 'lend', b.to); }
      break;
    case 'preso':
      if (!holder(c, b.to, LOCK_R + GRACE)) { plug(c, b); break; } // trancado, só enquanto você ficar
      if (b.left > secs(1)) stab();
      if (--b.left <= 0 && e.act < 0) { turn(b, 'solta'); swing(c, sm, VENT); }
      break;
    case 'engata': {
      const o = LAWN.sockets[b.to]!, d = Math.hypot(o.x - sm.x, o.y - sm.y); if (d > 4) { sm.x = q(sm.x + ((o.x - sm.x) / d) * 4); sm.y = q(sm.y + ((o.y - sm.y) / d) * 4); }
      if (e.act < 0 && e.rest <= 0 && b.left > secs(1)) swing(c, sm, close < 120 && b.t % 2 ? LUNGE : b.to);
      if (--b.left <= 0 && e.act < 0) onward(b);
      break;
    }
    case 'solta': if (e.act < 0) { onward(b); break; } if (e.wind === 0 && e.after === secs(0.55 + foeDef(sm).attacks[VENT]!.after) - secs(0.55)) beat(c, 'vent');
  }
}

/** A magia emprestada no primeiro botão: uma vez por mago, e só com o encaixe trancado. Devolve os botões que sobram. */
export function borrow(c: Ctx, i: Input): number {
  const l = c.s.story!.lawn!, b = l.baron, sm = baronOf(c.s), m = c.s.mages[0]; if (!b || !sm || l.stage !== 'encaixes' || b.lend < 0 || !(i.b & Btn.Basic) || !targetable(m)) return i.b;
  const k = b.lend, sp = LENT[k]!, a = Math.atan2(sm.y - m.y, sm.x - m.x); b.lend = -1; b.lent.push(k); m.an = 'skill'; m.at = c.s.tick;
  addZone(c, sp, 0, sp.length ? m.x : sm.x, sp.length ? m.y : sm.y, a);
  if (k === 1) { b.daze = secs(1.5); b.left += secs(1.5); sm.e.rest = Math.max(sm.e.rest, secs(0.5)); }
  if (k === 2) Object.assign(sm.e, { act: -1, wind: 0, after: 0, rest: secs(1.6) });
  if (k === 3) b.slow = true;
  if (k === 4) { b.daze = secs(2.5); b.left += secs(1); Object.assign(sm.e, { act: -1, wind: 0, after: 0 }); const d = Math.hypot(m.x - sm.x, m.y - sm.y) || 1, go = Math.max(0, Math.min(40, d - 34)); sm.x = q(sm.x + Math.cos(a + Math.PI) * go); sm.y = q(sm.y + Math.sin(a + Math.PI) * go); }
  return i.b & ~Btn.Basic;
}

const socketObj = (c: Ctx, i: number): number => c.map.objects.findIndex((o) => o.k === 'post' && o.x === LAWN.sockets[i]!.x && o.y === LAWN.sockets[i]!.y);
function lights(c: Ctx, b: BaronState | undefined): void {
  for (let i = 0; i < 5; i++) c.s.obj[socketObj(c, i)]!.v = !b || b.to !== i || b.mode === 'espera' ? 0 : b.mode === 'engata' ? 2 : grilleOpen(b) ? 3 : 1;
}
const wipe = (c: Ctx): void => { c.s.proj = []; c.s.zones = []; c.s.walls = []; };

/** Metade da vida da parte: os vigias da porta de serviço correm para as rodas lisas. */
function guards(c: Ctx, b: BaronState, sm: Body): void {
  const full = foeDef(sm).hp; if (!b.rage && sm.hp <= full * RAGE) { b.rage = true; b.call = 0; }
  const n = c.s.sums.filter((o) => standing(o) && foeDef(o).mans).length; if (!b.rage || n >= 2) return;
  if (--b.call > 0) return; b.call = CALL;
  for (let k = n; k < 2; k++) spawnFoe(c, 'vigia', LAWN.service.x + (k ? 40 : -40), LAWN.service.y);
}

/** Ele toma os cinco de uma vez, vence, e desiste. */
function take(c: Ctx, l: LawnState, sm: Body): void {
  const hero = c.s.mages[0]; wipe(c); c.s.sums = c.s.sums.filter((o) => o === sm); Object.assign(sm.e, { act: -1, wind: 0, after: 0, go: false, st: [] });
  l.baron!.lend = -1; enterStage(l, 'metade'); lights(c, undefined); applyStatus(c, 0, { k: 'invuln', t: 9 }); hero.cast = null; hero.dash = null; beat(c, 'take');
}
/** As cinco luzes caem na grama, em roda, cada uma do lado da ala dela. Um passo para fora é a recusa. */
const RING = 188, PARTS = 96, NEAR = 46, SEEN = secs(0.6), FULL = secs(2.2), BEFORE = secs(4), GRIP = secs(2), ALONE = secs(20);
function openRing(c: Ctx, l: LawnState, sm: Body): void {
  const { x, y } = LAWN.center, hero = c.s.mages[0]; enterStage(l, 'roda'); Object.assign(hero, { x, y, kx: 0, ky: 0, vx: 0, vy: 0, hp: Math.max(hero.hp, 30) }); c.s.sums = [sm];
  Object.assign(sm, { x, y: q(y - RING - 46), f: q(Math.PI / 2) });
  l.ring = { x, y, r: RING, idle: 0, parts: LAWN.sockets.map((o) => { const a = Math.atan2(o.y - y, o.x - x); return { x: q(x + Math.cos(a) * PARTS), y: q(y + Math.sin(a) * PARTS), k: 0, seen: false, near: 0, hold: 0 }; }) };
}
function stepRing(c: Ctx, l: LawnState): void {
  const g = l.ring!, m = c.s.mages[0], go = Math.hypot(m.vx, m.vy) > 1; g.idle = go ? 0 : g.idle + 1;
  g.parts.forEach((p, i) => {
    const o = LAWN.sockets[i]!, a = Math.atan2(o.y - g.y, o.x - g.x), d = Math.hypot(p.x - m.x, p.y - m.y), still = g.idle > secs(3);
    // Para quem fica parado, as luzes chegam devagar; para quem anda, voltam ao lugar.
    const r = Math.hypot(p.x - g.x, p.y - g.y), want = still ? 38 : PARTS, next = r + Math.sign(want - r) * Math.min(Math.abs(want - r), 0.35); p.x = q(g.x + Math.cos(a) * next); p.y = q(g.y + Math.sin(a) * next);
    const on = d < NEAR || (still && next < PARTS * 0.6);
    p.k = q(Math.min(1, Math.max(0, p.k + (on ? 1 : -1.5) / FULL))); p.near = d < NEAR ? p.near + 1 : 0;
    if (!p.seen && p.near >= SEEN) { p.seen = true; beat(c, 'part', i); }
    // Insistir não pega nada: a luz treme, ele fecha a mão, e ela volta.
    p.hold = p.hold < 0 ? p.hold + 1 : d < 20 ? (p.hold + 1 > GRIP ? -secs(1.5) : p.hold + 1) : 0;
  });
  const dx = m.x - g.x, dy = m.y - g.y, d = Math.hypot(dx, dy), may = l.t >= BEFORE || g.parts.some((p) => p.seen);
  if (d > g.r && !may) { m.x = q(g.x + (dx / d) * (g.r - 5)); m.y = q(g.y + (dy / d) * (g.r - 5)); return; } // a borda gira para dentro
  if (d <= g.r && g.idle < ALONE) return;
  beat(c, 'refuse'); startDuel(c);
}

/** As etapas que não são a luta de sala. */
export function stepLawn(c: Ctx): void {
  const l = c.s.story!.lawn!, sm = baronOf(c.s);
  if (l.stage === 'encaixes' && sm) { guards(c, l.baron!, sm); lights(c, l.baron); if (sm.hp <= baronFloor(sm) + 0.01) take(c, l, sm); }
  else if (l.stage === 'metade' && sm) { if (l.t > secs(0.6)) openRing(c, l, sm); }
  else if (l.stage === 'roda') stepRing(c, l);
  else if (l.stage === 'mais') stepMore(c, l);
  else if (l.stage === 'volta') stepReturn(c, l);
}
