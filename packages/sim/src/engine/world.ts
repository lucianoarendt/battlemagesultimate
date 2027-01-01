import { BODY_R, TICK_RATE, TILE, secs } from '../constants.ts';
import type { Mechanic, ObjectKind } from '../content/types.ts';
import type { MapDef } from '../content/load-map.ts';
import { ALTAR_SOUL } from '../content/world.ts';
import { dist2, q } from '../math.ts';
import { randInt, randRange } from '../rng.ts';
import type { MatchState, ObjState } from '../state.ts';
import { moveBody, terrainAt } from './collision.ts';
import { type Ctx, mageDef, other } from './ctx.ts';
import { healMage, hurtMage } from './damage.ts';
import { addZone, shootProjectile } from './spawn.ts';
import { applyStatus, hasStatus } from './status.ts';
import { copperAt } from './story/current.ts';
import { CRYSTAL_HP } from './targets.ts';

export const RUNES = ['cura', 'mana', 'poder'] as const;
const RUNE_EVERY = secs(13);
const ALTAR_FULL = secs(2.4);
const ALTAR_REST = secs(14);
const LAVA_DPS = 14;
/** Velocidade das esteiras, em px por segundo. */
export const BELT = 78;

export const initialObject = (k: ObjectKind): ObjState => {
  switch (k) {
    case 'crystal': return { hp: CRYSTAL_HP, t: 0, v: 0 };
    case 'tank': return { hp: 8, t: 0, v: 0 };
    case 'bush': return { hp: 12, t: 0, v: 0 };
    case 'rune': return { hp: 0, t: secs(6), v: 0 };
    case 'water': case 'column': return { hp: 0, t: Number.MAX_SAFE_INTEGER, v: 0 };
    default: return { hp: 1, t: 0, v: 0 };
  }
};

type MechanicOf<T extends Mechanic['type']> = Extract<Mechanic, { type: T }>;
export const mechanic = <T extends Mechanic['type']>(map: MapDef, type: T): MechanicOf<T> | undefined =>
  map.mechanics.find((m): m is MechanicOf<T> => m.type === type);

/** 0 = baixo, 1 = avisando, 2 = perigoso. Vale para maré de lava e espinhos. */
export function hazardLevel(map: MapDef, type: 'tide' | 'spikes', ft: number): 0 | 1 | 2 {
  const m = mechanic(map, type);
  if (!m) return 0;
  const [off, on] = m.type === 'tide' ? [m.low, m.high] : [m.period - m.active, m.active];
  const at = ft % secs(off + on);
  if (at >= secs(off)) return 2;
  return at >= secs(off - m.warn) ? 1 : 0;
}

/** Quanto o chão deste ponto machuca: 0 seguro, 1 vai machucar logo, 2 machuca agora. */
export function hazardAt(map: MapDef, ft: number, x: number, y: number): 0 | 1 | 2 {
  const t = terrainAt(map, x, y);
  return t === 'lava' ? 2 : t === 'tide' || t === 'spikes' ? hazardLevel(map, t, ft) : 0;
}

/** Água, lava e maré cheia. Gelo e abismo não contam. */
export function liquidAt(s: MatchState, map: MapDef, x: number, y: number): boolean {
  const t = terrainAt(map, x, y);
  return t === 'water' || t === 'deep' || t === 'lava' || (t === 'tide' && hazardLevel(map, 'tide', s.ft) === 2) || (!!s.story && map.objects[copperAt(map, x, y)]?.k === 'puddle');
}

export function stepWorld(c: Ctx): void {
  c.map.objects.forEach((o, i) => stepObject(c, i, o.k));
  for (const i of [0, 1] as const) stepGround(c, i);
  const rocks = mechanic(c.map, 'meteors');
  if (rocks && c.s.ft > 0 && c.s.ft % secs(rocks.every) === 0) {
    for (let n = 0; n < rocks.count; n++) {
      addZone(c, rocks.zone, -1, randRange(c.s, TILE * 2, c.map.w - TILE * 2), randRange(c.s, TILE * 2, c.map.h - TILE * 2), 0, n * 6);
    }
  }
}

function stepObject(c: Ctx, i: number, k: ObjectKind): void {
  const o = c.map.objects[i]!, st = c.s.obj[i]!;
  if (st.hp <= 0) {
    if (k === 'door' || k === 'pillar' || k === 'letter' || k === 'gap' || k === 'grate' || k === 'cage' || k === 'sprout' || k === 'hearth' || k === 'sheet' || k === 'rotten' || k === 'water' || k === 'rime' || k === 'column' || k === 'flask' || k === 'hedge' || c.s.tick < st.t) return;
    if ((k === 'barrel' || k === 'crystal' || k === 'tank') && c.s.mages.some((m) => !m.dead && dist2(m.x, m.y, o.x, o.y) < 34 ** 2)) return; // não nasce em cima de ninguém
    if (k === 'rune') { st.hp = 1; st.v = randInt(c.s, RUNES.length); }
    else st.hp = initialObject(k).hp;
    c.ev.push({ k: 'spawn', i });
    return;
  }
  if (k === 'altar') { if (!c.s.story) stepAltar(c, i); return; }
  if (k !== 'rune' && k !== 'mushroom' && k !== 'portal') return;
  for (const mi of [0, 1] as const) {
    const m = c.s.mages[mi];
    if (m.dead || m.ghost || dist2(m.x, m.y, o.x, o.y) > (BODY_R + 12) ** 2) continue;
    if (k === 'rune') {
      st.hp = 0; st.t = c.s.story ? Number.MAX_SAFE_INTEGER : c.s.tick + RUNE_EVERY;
      c.ev.push({ k: 'rune', i, m: mi, v: st.v });
      if (st.v === 0) healMage(c, mi, c.s.story ? 40 : 25);
      else if (st.v === 1) m.mana = q(Math.min(200, m.mana + 100));
      else applyStatus(c, mi, { k: 'power', t: 7, v: 0.35 });
      return;
    }
    if (k === 'mushroom' && !hasStatus(m, 'air')) {
      const vx = m.vx + m.kx, vy = m.vy + m.ky;
      const moving = Math.hypot(vx, vy) > 20;
      const dx = moving ? vx : m.x - o.x || 1, dy = moving ? vy : m.y - o.y;
      const len = Math.hypot(dx, dy) || 1;
      m.kx = q((dx / len) * 430); m.ky = q((dy / len) * 430);
      m.dash = null;
      applyStatus(c, mi, { k: 'air', t: 0.55 });
      st.t = c.s.tick;
      c.ev.push({ k: 'bounce', i, m: mi });
    }
    if (k === 'portal' && m.pc <= 0 && o.link !== undefined) {
      const to = c.map.objects[o.link]!;
      c.ev.push({ k: 'portal', m: mi, x: o.x, y: o.y, x2: to.x, y2: to.y });
      m.x = to.x; m.y = to.y; m.pc = secs(3); m.dash = null;
    }
  }
}

/** v > 0: carga do mago 0; v < 0: carga do mago 1. Disputado não anda. */
function stepAltar(c: Ctx, i: number): void {
  const o = c.map.objects[i]!, st = c.s.obj[i]!;
  if (c.s.tick < st.t) return;
  const on = c.s.mages.map((m) => !m.dead && !m.ghost && dist2(m.x, m.y, o.x, o.y) < 34 ** 2);
  if (on[0] && on[1]) return;
  if (on[0]) st.v = Math.max(st.v, 0) + 1;
  else if (on[1]) st.v = Math.min(st.v, 0) - 1;
  else st.v -= Math.sign(st.v);
  if (Math.abs(st.v) < ALTAR_FULL) return;
  const owner = st.v > 0 ? 0 : 1, foe = c.s.mages[other(owner)];
  st.v = 0; st.t = c.s.tick + ALTAR_REST;
  c.ev.push({ k: 'altar', i, m: owner });
  shootProjectile(c, ALTAR_SOUL, owner, o.x, o.y, Math.atan2(foe.y - o.y, foe.x - o.x));
}
export const ALTAR_CHARGE = ALTAR_FULL;

function stepGround(c: Ctx, i: 0 | 1): void {
  const m = c.s.mages[i];
  if (m.dead || m.ghost || hasStatus(m, 'air') || m.dash) return;
  const ground = terrainAt(c.map, m.x, m.y);
  if (ground === 'east' || ground === 'west') { moveBody(c.s, c.map, m, (ground === 'east' ? BELT : -BELT) / TICK_RATE, 0, BODY_R, i); m.x = q(m.x); m.y = q(m.y); }
  if (!mageDef(m).sails && (ground === 'lava' || (ground === 'tide' && hazardLevel(c.map, 'tide', c.s.ft) === 2))) {
    if (c.s.tick % 8 === 0) hurtMage(c, i, q((LAVA_DPS * 8) / TICK_RATE), { x: m.x, y: m.y, src: -1, soft: true });
    applyStatus(c, i, { k: 'slow', t: 0.2, v: 0.3 });
  }
  const spikes = mechanic(c.map, 'spikes');
  if (spikes && ground === 'spikes' && !c.s.story?.offer && hazardLevel(c.map, 'spikes', c.s.ft) === 2 && c.s.ft % secs(0.5) === 0) {
    hurtMage(c, i, spikes.damage, { x: m.x, y: m.y, src: -1 });
  }
}
