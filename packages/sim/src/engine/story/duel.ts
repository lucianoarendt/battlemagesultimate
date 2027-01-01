import { Btn, StoryBtn, TICK_RATE, TILE, secs } from '../../constants.ts';
import { DUEL } from '../../content/story/barao.ts';
import { LAWN } from '../../content/story/gramado.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import { PROJECTILES, spec } from '../../content/registry.ts';
import { AIM_STEPS, TAU, clamp, dist2, q, radToAim, segDist2 } from '../../math.ts';
import { rand, randRange } from '../../rng.ts';
import type { DuelState, Input, LawnState, MatchState, StoryBeat } from '../../state.ts';
import { moveBody } from '../collision.ts';
import { type Ctx } from '../ctx.ts';
import { roomFrag } from './gifts.ts';
import { enterStage } from './lawn.ts';
import { saveAt } from './story.ts';

/**
 * O último duelo, com as regras de 2017: só o orbe, cinco acertos, mana que volta devagar. O Barão é o segundo mago, na mão da
 * IA ou da segunda pessoa. Quem cai recomeça daqui. Depois do quinto acerto não há mais golpe: só ficar ao lado dele, e levar
 * o Tales até o cais.
 */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };
const ASK = secs(10), HIT = DUEL.kit[0].effects[0]!.type === 'projectile' ? DUEL.kit[0].effects[0]!.damage : 20, MOVES = Btn.Up | Btn.Down | Btn.Left | Btn.Right;

const gates = (c: Ctx, shut: boolean): void => { c.map.objects.forEach((o, i) => { if (o.k === 'hedge' && LAWN.gates.some(([x, y]) => (x + 0.5) * TILE === o.x && (y + 0.5) * TILE === o.y)) c.s.obj[i]!.hp = shut ? 1 : 0; }); };
const fresh = (x: number, y: number, toward: { x: number; y: number }) => ({ x: q(x), y: q(y), vx: 0, vy: 0, kx: 0, ky: 0, hp: 100, aim: radToAim(Math.atan2(toward.y - y, toward.x - x)), ad: 200, uc: 0, us: false, ud: 0, cd: [0, 0, 0, 0, 0], cast: null, dash: null, st: [], hist: [], dead: false, ghost: false, an: 'none' as const, at: 0, rv: 0, pc: 0 });

/** Os dois nos cantos, e tudo o que não é o orbe se apaga. A volta passa a ser daqui. */
export function startDuel(c: Ctx): void {
  const s = c.s, st = s.story!, l = st.lawn!, [a, b] = LAWN.corners, kept = { relics: [...st.relics], boons: { ...st.boons } };
  st.save = { ...saveAt(s, a!.x, a!.y), uc: 0, duel: true };
  enterStage(l, 'duelo'); delete l.ring; delete l.baron; delete st.wisp; st.duo = false; st.away = false; st.lead = 0; st.relics = []; st.boons = {}; delete st.safe;
  s.proj = []; s.zones = []; s.walls = []; s.sums = []; gates(c, true);
  Object.assign(s.mages[0], fresh(a!.x, a!.y, b!), { mana: DUEL.mana }); Object.assign(s.mages[1], fresh(b!.x, b!.y, a!), { kind: 'necromante', mana: DUEL.mana });
  l.duel = { score: [0, 0], ask: -1, human: false, mask: false, won: -1, kept, mind: { b: 0, a: s.mages[1].aim, next: 0, shot: 0, side: -1, seen: [] } };
}

/** O que cada um aperta fora das salas. No duelo, só o orbe; na roda, no sexto orbe e na caminhada, só andar. */
export function plainInputs(c: Ctx, one: Readonly<Input>, two: Readonly<Input>): [Input, Input] {
  const st = c.s.story!, l = st.lawn!, d = l.duel, idle = (i: number): Input => ({ b: 0, a: c.s.mages[i as 0 | 1].aim, d: 0 });
  if (l.stage !== 'duelo') return [{ ...one, b: one.b & MOVES }, l.stage === 'volta' && d?.human && st.coop ? { ...two, b: two.b & MOVES } : idle(1)];
  if (!d || d.ask !== 0) { if (d && d.ask > 0) answer(d, two); return [idle(0), idle(1)]; }
  if (d.human && !st.coop) d.human = false; // saiu no meio: a IA continua do mesmo ponto
  const orb = MOVES | Btn.Basic; return [{ ...one, b: one.b & orb }, d.human ? { ...two, b: two.b & orb } : baronInput(c.s, d)];
}
function answer(d: DuelState, two: Readonly<Input>): void { if (two.b & StoryBtn.Play) { d.human = true; d.ask = 1; } else if (two.b & StoryBtn.Pass) d.ask = 1; }

// A cabeça do Barão -----------------------------------------------------------------------------------------------------------

/** Reage ao que viu há 0,37 segundo, erra um pouco a mira e guarda mana. */
const LAG = 11, MISS = 0.15, KEEP = 40, PREFER = 250;
const DIRS: readonly [number, number, number][] = [[0, 0, 0], [Btn.Right, 1, 0], [Btn.Right | Btn.Down, 0.71, 0.71], [Btn.Down, 0, 1], [Btn.Left | Btn.Down, -0.71, 0.71], [Btn.Left, -1, 0], [Btn.Left | Btn.Up, -0.71, -0.71], [Btn.Up, 0, -1], [Btn.Right | Btn.Up, 0.71, -0.71]];
function baronInput(s: MatchState, d: DuelState): Input {
  const me = s.mages[1], foe = s.mages[0], k = d.mind; k.seen.push(foe.x, foe.y, foe.vx, foe.vy); if (k.seen.length > LAG * 4) k.seen.splice(0, k.seen.length - LAG * 4);
  const [fx, fy, fvx, fvy] = k.seen as [number, number, number, number], far = Math.hypot(fx - me.x, fy - me.y) || 1, dry = foe.mana < 20;
  if (s.tick >= k.next || s.proj.some((p) => p.o === 0 && p.t === LAG)) {
    k.next = s.tick + 5 + Math.floor(rand(s) * 4); if (rand(s) < 0.09) k.side *= -1;
    // Cada marca da luta muda o jeito dele: sem mana do outro lado, ele avança; depois da máscara, para de recuar.
    const want = dry ? 130 : d.mask ? 180 : PREFER, [gx, gy, gw, gh] = LAWN.green; let best = -Infinity;
    for (const [b, x, y] of DIRS) {
      const px = me.x + x * 56, py = me.y + y * 56; let v = rand(s) * 0.3 - (b ? 0 : 0.25);
      if (px < gx + 24 || py < gy + 24 || px > gx + gw - 24 || py > gy + gh - 24) v -= 2.5;
      const nd = Math.hypot(px - fx, py - fy); v -= Math.abs(nd - want) / 70; if (d.mask && nd > far) v -= 0.35;
      v += ((-(fy - me.y) * x + (fx - me.x) * y) / far) * k.side * 0.7;
      for (const p of s.proj) { // só desvia do tiro que já teve tempo de ver
        if (p.o === 1 || p.t < LAG) continue; const v2 = p.vx * p.vx + p.vy * p.vy || 1, t = ((me.x - p.x) * p.vx + (me.y - p.y) * p.vy) / v2;
        if (t > 0 && t < 0.9 && dist2(px, py - 8, p.x + p.vx * t, p.y + p.vy * t) < 32 ** 2) v -= 2.6;
      }
      if (v > best) { best = v; k.b = b; }
    }
  }
  const lead = (far / spec(PROJECTILES, 'orbe_barao').speed + 0.3) * 0.75, a = Math.atan2(fy + fvy * lead - me.y, fx + fvx * lead - me.x);
  const free = me.mana - 20 >= KEEP || dry, peril = s.proj.some((p) => p.o === 0 && p.t >= LAG && (me.x - p.x) * p.vx + (me.y - p.y) * p.vy > 0), fire = s.tick >= k.shot && free && !peril && !me.cast && me.cd[0]! <= 0;
  if (fire) { k.shot = s.tick + secs(randRange(s, 0.55, 1.5)); k.a = radToAim(a + randRange(s, -MISS, MISS)); }
  return { b: k.b | (fire ? Btn.Basic : 0), a: k.a, d: Math.round(far) };
}

// Um tick do duelo ------------------------------------------------------------------------------------------------------------

/** Conta os acertos. No mesmo instante, o do herói vale primeiro. */
export function stepDuel(c: Ctx): void {
  const st = c.s.story!, l = st.lawn!, d = l.duel!, [hero] = c.s.mages; l.t++;
  if (d.ask) {
    if (d.ask < 0 && st.coop) { d.ask = ASK; return; }
    if (d.ask > 1 && st.coop) { d.ask--; return; }
    d.ask = 0; st.safe = [0, 0]; beat(c, 'duel'); return;
  }
  const was = [100 - d.score[1] * HIT, 100 - d.score[0] * HIT];
  for (const i of [1, 0] as const) { // primeiro o que o Barão sofreu
    const m = c.s.mages[i]; if (m.hp >= was[i]! - 0.01) continue; const by = i ? 0 : 1;
    d.score[by]++; (st.safe ??= [0, 0])[i] = c.s.tick + secs(DUEL.touch); beat(c, 'score', d.score[0] * 10 + d.score[1]);
    if (by === 0 && d.score[0] === 1) d.mind.side = 1;
    if (by === 0 && d.score[0] === 3 && !d.mask) { d.mask = true; c.s.proj = []; beat(c, 'mask'); }
    if (d.score[by] < DUEL.hits) continue;
    if (by === 1 && !d.human) { hero.dead = true; hero.at = c.s.tick; c.ev.push({ k: 'death', m: 0, x: hero.x, y: hero.y }); st.over = 'morte'; beat(c, 'over', 0); return; }
    d.won = by; if (!d.mask) { d.mask = true; beat(c, 'mask', 1); }
    beat(c, 'fifth', by); rest(c, l, d); return;
  }
}
/** O quinto acerto: ele cai, levanta e pede mais uma. */
function rest(c: Ctx, l: LawnState, d: DuelState): void {
  const st = c.s.story!, [hero, baron] = c.s.mages; st.relics = [...d.kept.relics]; st.boons = { ...d.kept.boons }; delete st.safe; c.s.proj = []; c.s.zones = []; enterStage(l, 'mais');
  const at = [...LAWN.corners].sort((a, b) => dist2(b.x, b.y, hero.x, hero.y) - dist2(a.x, a.y, hero.x, hero.y))[0]!;
  Object.assign(hero, { dead: false, hp: 100, mana: 200, cast: null, an: 'none', st: [], kx: 0, ky: 0 }); Object.assign(baron, { dead: false, hp: 1, x: at.x, y: at.y, cast: null, an: 'none', st: [], kx: 0, ky: 0, vx: 0, vy: 0 });
}
const BESIDE = 52, STAY = secs(2), COMES = secs(15), WALK = 110, ARM = 60, NUDGE = secs(15);
/** O sexto orbe não sai. Basta ficar ao lado dele. */
export function stepMore(c: Ctx, l: LawnState): void {
  const [hero, baron] = c.s.mages, d = Math.hypot(hero.x - baron.x, hero.y - baron.y); l.near = d < BESIDE ? l.near + 1 : 0;
  if (l.t > COMES && d > 36) step(c, hero, 46); else { baron.vx = 0; baron.vy = 0; }
  if (l.near < STAY) return;
  beat(c, 'stay', l.duel!.won); gates(c, false); enterStage(l, 'volta'); l.walk = { lit: 1, idle: 0 };
  const { x, y } = LAWN.bench; Object.assign(baron, { x: q(x + 18), y: q(y + 46), vx: 0, vy: 0 }); Object.assign(hero, { x: q(x - 18), y: q(y + 46), vx: 0, vy: 0, kx: 0, ky: 0, hp: 100 }); beat(c, 'walk');
}
/** O Tales dá um passo na direção deste ponto. */
function step(c: Ctx, to: { x: number; y: number }, speed: number): void {
  const m = c.s.mages[1], dx = to.x - m.x, dy = to.y - m.y, d = Math.hypot(dx, dy) || 1, v = Math.min(speed, d * TICK_RATE), x = m.x, y = m.y;
  moveBody(c.s, c.map, m, (dx / d) * v / TICK_RATE, (dy / d) * v / TICK_RATE, 12, 1); m.x = q(m.x); m.y = q(m.y); m.vx = q((m.x - x) * TICK_RATE); m.vy = q((m.y - y) * TICK_RATE);
  m.aim = Math.round(((Math.atan2(dy, dx) + TAU) / TAU) * AIM_STEPS) % AIM_STEPS;
}
/** A caminhada. Perto de alguém o fogo dele segue aceso e ele anda; longe, baixa, e ele espera. */
export function stepReturn(c: Ctx, l: LawnState): void {
  const st = c.s.story!, [hero, tales] = c.s.mages, w = l.walk!, d = Math.hypot(hero.x - tales.x, hero.y - tales.y), near = d < ARM, human = l.duel!.human && st.coop;
  w.lit = q(clamp(w.lit + (near ? 0.04 : -0.012), 0.25, 1)); w.idle = Math.hypot(hero.vx, hero.vy) > 1 ? 0 : w.idle + 1;
  if (!human) {
    if (near && d > 34 && w.idle < NUDGE) step(c, hero, WALK);
    else if (w.idle >= NUDGE && w.idle < NUDGE + secs(0.5) && near) step(c, ahead(tales), 48);
    else { tales.vx = 0; tales.vy = 0; }
    if (w.idle > NUDGE + secs(4)) w.idle = 0;
  } else if (!near) { // de braço dado: longe demais, ele só volta
    tales.x = q(hero.x + ((tales.x - hero.x) / d) * ARM); tales.y = q(hero.y + ((tales.y - hero.y) / d) * ARM);
  }
  const end = LAWN.quay; if (dist2(hero.x, hero.y, end.x, end.y) > 84 ** 2 || dist2(tales.x, tales.y, end.x, end.y) > 130 ** 2) return;
  const r = st.rooms.length - 1; st.rooms[r] = 2; st.at = -1; st.frag += roomFrag(c.s, DUNGEONS[st.dungeon].rooms[r]!.frag); enterStage(l, 'cais'); beat(c, 'quay'); st.over = 'vitoria'; beat(c, 'over', 1);
}
/** O próximo ponto do caminho até o cais. */
export function ahead(p: { x: number; y: number }): { x: number; y: number } {
  const [x, y, w, h] = LAWN.green; if (p.x > x && p.x < x + w && p.y > y && p.y < y + h) return LAWN.way[0]!; // de dentro, primeiro a saída
  const list = LAWN.way; let best = 1, bd = Infinity; for (let i = 1; i < list.length; i++) { const d = segDist2(p.x, p.y, list[i - 1]!.x, list[i - 1]!.y, list[i]!.x, list[i]!.y); if (d <= bd + 1) { bd = d; best = i; } }
  return list[Math.min(dist2(p.x, p.y, list[best]!.x, list[best]!.y) < 16 ** 2 ? best + 1 : best, list.length - 1)]!;
}
/** Volta direto ao duelo quem já tinha chegado a ele. */
export function resumeDuel(c: Ctx): void { const st = c.s.story!; st.at = st.rooms.length - 1; st.rooms[st.at] = 1; st.lawn!.latch = true; startDuel(c); }
