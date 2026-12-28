import { COUNTDOWN, MAX_HP, MAX_MANA, ROUNDS_TO_WIN, ROUND_END, SUDDEN_DEATH, TICK_RATE } from './constants.ts';
import type { MageId } from './content/mages/index.ts';
import { MAPS, type MapId } from './content/maps/index.ts';
import './content/registry.ts';
import { settleUlts } from './engine/charge.ts';
import { type Ctx, stilled } from './engine/ctx.ts';
import { hurtMage } from './engine/damage.ts';
import { holdTime } from './engine/halt.ts';
import { stepMage } from './engine/mage.ts';
import { stepMinions } from './engine/minions.ts';
import { stepProjectiles } from './engine/projectiles.ts';
import { tickStatuses } from './engine/status.ts';
import { stepDuo, storyInputs } from './engine/story/duo.ts';
import { stepStory } from './engine/story/story.ts';
import { initialObject, stepWorld } from './engine/world.ts';
import { stepZones } from './engine/zones.ts';
import { radToAim } from './math.ts';
import { type Input, type Mage, type MatchState, NO_INPUT, type SimEvent } from './state.ts';

export interface MatchConfig { map: MapId; mages: [MageId, MageId]; seed: number }

export function freshMage(kind: MageId, x: number, y: number, aim: number, uc = 0): Mage {
  return {
    kind, x, y, vx: 0, vy: 0, kx: 0, ky: 0, hp: MAX_HP, mana: MAX_MANA, aim, ad: 100,
    uc, us: false, ud: 0, cd: [0, 0, 0, 0, 0],
    cast: null, dash: null, st: [], hist: [], dead: false, pc: 0, rv: 0, an: 'none', at: 0,
  };
}

export function createMatch(cfg: MatchConfig): MatchState {
  const s: MatchState = {
    tick: 0, rng: cfg.seed | 0, nid: 0, map: cfg.map, phase: 'countdown', pt: COUNTDOWN,
    round: 0, score: [0, 0], winner: -1, ft: 0,
    mages: [freshMage(cfg.mages[0], 0, 0, 0), freshMage(cfg.mages[1], 0, 0, 0)],
    proj: [], zones: [], walls: [], sums: [], obj: [],
  };
  startRound(s);
  return s;
}

function startRound(s: MatchState): void {
  const map = MAPS[s.map];
  s.round++;
  s.phase = 'countdown'; s.pt = COUNTDOWN; s.ft = 0; s.winner = -1;
  s.proj = []; s.zones = []; s.walls = []; s.sums = [];
  // Troca de lado a cada rodada.
  const flip = s.round % 2 === 0;
  const [a, b] = flip ? [map.spawns[1], map.spawns[0]] : [map.spawns[0], map.spawns[1]];
  const toward = radToAim(Math.atan2(b.y - a.y, b.x - a.x));
  s.mages = [freshMage(s.mages[0].kind, a.x, a.y, toward, s.mages[0].uc), freshMage(s.mages[1].kind, b.x, b.y, (toward + 512) % 1024, s.mages[1].uc)];
  s.obj = map.objects.map((o) => {
    const st = initialObject(o.k);
    if (st.t > 0) st.t += s.tick + COUNTDOWN;
    return st;
  });
}

/** Avança um tick. Muta `s` e devolve o que aconteceu, para som e efeitos. */
export function step(s: MatchState, inputs: readonly [Readonly<Input>, Readonly<Input>]): SimEvent[] {
  const c: Ctx = { s, map: MAPS[s.map], ev: [] };
  if (s.story?.over) return c.ev;
  s.tick++;
  if (s.phase === 'matchEnd') return c.ev;
  if (s.phase === 'countdown') {
    s.mages.forEach((m, i) => { m.aim = inputs[i as 0 | 1].b || inputs[i as 0 | 1].d ? inputs[i as 0 | 1].a & 1023 : m.aim; });
    if (--s.pt <= 0) setPhase(c, 'fight', -1);
    return c.ev;
  }
  const fighting = s.phase === 'fight', halted = !!s.halt;
  if (fighting && !halted) s.ft++;
  const inp = s.story && fighting ? storyInputs(c, inputs) : inputs;
  for (const i of [0, 1] as const) {
    if (stilled(s, i)) continue;
    tickStatuses(c, i);
    stepMage(c, i, fighting ? inp[i] : { ...NO_INPUT, a: s.mages[i].aim });
  }
  stepProjectiles(c);
  stepZones(c);
  stepMinions(c);
  if (!s.story) settleUlts(s);
  if (fighting) {
    if (halted) { holdTime(c); if (s.story) stepDuo(c); } else { stepWorld(c); if (s.story) stepStory(c); else suddenDeath(c); }
    if (!s.story) judge(c);
  } else if (--s.pt <= 0) {
    if (Math.max(...s.score) >= ROUNDS_TO_WIN) setPhase(c, 'matchEnd', s.winner);
    else { startRound(s); c.ev.push({ k: 'phase', p: 'countdown', w: -1 }); }
  }
  return c.ev;
}

function setPhase(c: Ctx, p: MatchState['phase'], w: number): void {
  c.s.phase = p; c.s.winner = w;
  c.ev.push({ k: 'phase', p, w });
}

function suddenDeath(c: Ctx): void {
  const over = c.s.ft - SUDDEN_DEATH;
  if (over < 0 || over % TICK_RATE !== 0) return;
  const dmg = 2 + Math.floor(over / TICK_RATE / 4);
  for (const i of [0, 1] as const) hurtMage(c, i, dmg, { x: c.s.mages[i].x, y: c.s.mages[i].y, src: -1, soft: true, raw: true });
}

function judge(c: Ctx): void {
  const [a, b] = c.s.mages;
  if (!a.dead && !b.dead) return;
  const w = a.dead && b.dead ? -1 : a.dead ? 1 : 0; // empate não pontua: a rodada se repete
  if (w >= 0) c.s.score[w as 0 | 1]++;
  c.s.pt = ROUND_END;
  c.s.proj = []; c.s.zones = []; delete c.s.halt;
  setPhase(c, 'roundEnd', w);
}

/** Encerra a partida por abandono. */
export function forfeit(s: MatchState, loser: 0 | 1): SimEvent[] {
  if (s.phase === 'matchEnd') return [];
  const w = loser === 0 ? 1 : 0;
  s.score[w] = ROUNDS_TO_WIN; s.winner = w; s.phase = 'matchEnd'; delete s.halt;
  return [{ k: 'phase', p: 'matchEnd', w }];
}
