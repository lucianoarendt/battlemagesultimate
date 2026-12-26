import { BODY_R, TICK_RATE, TILE, secs } from '../../constants.ts';
import { dist2, q, segDist2 } from '../../math.ts';
import type { StoryBeat, Summon } from '../../state.ts';
import { freeSpot, moveBody, terrainAt } from '../collision.ts';
import { type Ctx, FOE, targetable } from '../ctx.ts';
import { hurtMage, knock } from '../damage.ts';
import { applyStatus, removeStatus } from '../status.ts';
import { BELT, hazardAt } from '../world.ts';
import { join } from './duo.ts';
import { drift, foeDef, standing, strikeFoe } from './foes.ts';
import { handled, maxHp } from './gifts.ts';

/** A oficina do Vulcão: ferro quente e frio, água, esteiras, a ponte que arde, a tenaz e o fogo que a Ignara deu. */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };

/** Quanto tempo o ferro fica em brasa, e o que cada estado deixa passar. */
export const GLOW = secs(5);
const COLD = 0.45, HOT = 1.5, CRACKED = 1.35, BOSS_COLD = 0.25, BOSS_HOT = 1.1;
export const TANK_R = 104, HEARTH_R = 66;
/** Quantas placas a Bigorna perde até a metade. */
export const PLATES = 3;

export type Iron = 'cold' | 'hot' | 'cracked';
export function iron(sm: Summon): Iron | null {
  const e = sm.e; if (!e || !foeDef(sm).iron) return null;
  if (foeDef(sm).boss) return (e.hot ?? 0) > 0 || e.phase > 2 ? 'hot' : 'cold';
  return e.cracks ? 'cracked' : (e.hot ?? 0) > 0 ? 'hot' : 'cold';
}
export function ironScale(sm: Summon): number {
  const k = iron(sm); if (!k) return 1;
  return foeDef(sm).boss ? (k === 'hot' ? BOSS_HOT : BOSS_COLD) : k === 'cold' ? COLD : k === 'hot' ? HOT : CRACKED;
}
/** Enquanto a Ignara está apagada, a Bigorna não passa daqui. */
export const ironFloor = (c: Ctx, sm: Summon): number => (c.s.story?.ember && foeDef(sm).boss ? foeDef(sm).hp * 0.38 : 0);
export function heat(sm: Summon, t = GLOW): void { if (sm.e && foeDef(sm).iron) sm.e.hot = Math.max(sm.e.hot ?? 0, t); }
export function stoke(c: Ctx, touches: (sm: Summon, r: number) => boolean): void { for (const sm of c.s.sums) if (standing(sm) && touches(sm, foeDef(sm).radius)) heat(sm); }

/** Um tonel estoura: a água racha o ferro em brasa e apaga quem queima. */
export function quench(c: Ctx, i: number): void {
  const o = c.map.objects[i]!; beat(c, 'splash', i);
  for (const m of c.s.mages) if (dist2(m.x, m.y, o.x, o.y) < TANK_R ** 2) removeStatus(m, 'burn');
  for (const sm of [...c.s.sums]) {
    if (!standing(sm) || iron(sm) !== 'hot' || dist2(sm.x, sm.y, o.x, o.y) > (TANK_R + foeDef(sm).radius) ** 2) continue;
    const def = foeDef(sm), e = sm.e, boss = !!def.boss;
    if (boss && (c.s.story?.ember || e.inv > 0)) continue;
    e.hot = 0; e.cracks = (e.cracks ?? 0) + 1; e.st = e.st.filter((s) => s.k !== 'burn' && s.k !== 'stun');
    strikeFoe(c, sm, { dmg: boss ? def.hp / (2 * PLATES) : 16, src: -1, x: o.x, y: o.y, inside: true });
    e.st.push({ k: 'stun', t: secs(boss ? 2.2 : 1.4), v: 1 }); Object.assign(e, { act: -1, wind: 0, after: 0, rest: secs(0.6) }); release(c, sm);
    beat(c, 'crack', sm.id);
  }
}

/** A tenaz fecha em volta de um mago. */
export function seize(c: Ctx, owner: number, i: 0 | 1): void {
  const boss = owner === FOE ? c.s.sums.find((sm) => standing(sm) && foeDef(sm).boss) : undefined;
  if (!boss?.e || boss.e.hold || !targetable(c.s.mages[i])) return;
  boss.e.hold = { m: i, t: secs(3.2), left: 34 }; beat(c, 'grab', i);
}
function release(c: Ctx, sm: Summon): void { const h = sm.e?.hold; if (!h) return; delete sm.e!.hold; removeStatus(c.s.mages[h.m], 'stun'); knock(c, h.m, sm.x, sm.y, 260); beat(c, 'free', h.m); }
/** Quem está de fora bate no braço até ele abrir. */
export function pry(c: Ctx, sm: Summon, src: number, dmg: number): void {
  const h = sm.e?.hold; if (!h || src === h.m || src < 0) return;
  h.left -= dmg; if (h.left > 0) return;
  release(c, sm); Object.assign(sm.e!, { act: -1, wind: 0, after: 0, rest: secs(1.4) });
}
/** Verdadeiro enquanto a tenaz segura alguém: o chefe só aperta. */
export function squeeze(c: Ctx, sm: Summon): boolean {
  const h = sm.e?.hold; if (!h) return false;
  const m = c.s.mages[h.m], tx = sm.x + Math.cos(sm.f) * 74, ty = sm.y + Math.sin(sm.f) * 50 + 8;
  if (!targetable(m)) { delete sm.e!.hold; return false; }
  moveBody(c.s, c.map, m, (tx - m.x) * 0.3, (ty - m.y) * 0.3, BODY_R, h.m); m.x = q(m.x); m.y = q(m.y); m.cast = null; m.dash = null;
  applyStatus(c, h.m, { k: 'stun', t: 0.15 });
  if (h.t % secs(0.5) === 0) hurtMage(c, h.m, 4, { x: m.x, y: m.y, src: FOE, soft: true });
  if (--h.t <= 0) { release(c, sm); sm.e!.rest = secs(1); }
  return true;
}

/** Há parede ou pilar entre o som e o mago? */
export function sheltered(c: Ctx, z: { x: number; y: number }, m: { x: number; y: number }): boolean {
  const near = (o: { x: number; y: number }, r: number): boolean => segDist2(o.x, o.y, z.x, z.y, m.x, m.y) < r * r;
  return c.s.walls.some((w) => near(w, 17)) || c.map.objects.some((o, i) => o.k === 'pillar' && c.s.obj[i]!.hp > 0 && near(o, 24));
}

/** Raízes não aguentam o calor: passado o tempo, a ponte cai, e com ela quem ficou em cima. */
export function lightFuse(c: Ctx, i: number, burns: number): void { c.s.obj[i]!.t = c.s.tick + secs(burns); }
function burnBridges(c: Ctx): void {
  c.map.objects.forEach((o, i) => {
    const ob = c.s.obj[i]!; if (o.k !== 'sprout' || ob.hp > 0 || ob.t <= 0 || c.s.tick < ob.t || ob.t === Number.MAX_SAFE_INTEGER) return;
    ob.hp = 1; ob.t = 0; beat(c, 'burnt', i);
    const over = new Set<number>();
    c.map.objects.forEach((g, k) => { if (g.k !== 'gap' || dist2(g.x, g.y, o.x, o.y) >= (9 * TILE) ** 2) return; c.s.obj[k]!.hp = 1; c.s.mages.forEach((m, n) => { if (targetable(m) && Math.abs(m.x - g.x) < TILE * 0.5 && Math.abs(m.y - g.y) < TILE * 0.5) over.add(n); }); });
    for (const n of [0, 1] as const) {
      if (!over.has(n)) continue;
      const p = freeSpot(c.s, c.map, o.x, o.y, 0, 1, 0), m = c.s.mages[n]; Object.assign(m, { x: q(p.x + (n ? 24 : -24)), y: q(p.y), kx: 0, ky: 0, vx: 0, vy: 0, dash: null });
      if (handled(c.s, n)) hurtMage(c, n, 12, { x: m.x, y: m.y, src: -1 });
    }
  });
}

/** O cabelo da Ignara se apaga. O herói fica só, e as três chamas da sala são o caminho de volta. */
export function smother(c: Ctx, [col, row]: readonly [number, number]): void {
  const st = c.s.story!, [hero, ally] = c.s.mages;
  if (hero.dead) Object.assign(hero, { dead: false, an: 'none', x: ally.x, y: ally.y, hp: q(maxHp(c.s) * 0.4) });
  st.lead = 0; st.away = true; st.down = [0, 0];
  st.ember = { x: (col + 0.5) * TILE, y: (row + 0.5) * TILE, got: 0, carry: null };
  Object.assign(ally, { dead: true, ghost: true, cast: null, dash: null, st: [], x: st.ember.x, y: st.ember.y });
  for (const sm of c.s.sums) if (sm.e) { delete sm.e.hold; sm.e.hot = 0; }
  beat(c, 'smother');
}
const FLAMES = 3;
/** Quanto uma chama dura nas mãos frias dele. */
export const FLAME_LIFE = secs(9);
function stepEmber(c: Ctx): void {
  const st = c.s.story!, e = st.ember!, hero = c.s.mages[0]; if (hero.dead) return;
  if (!e.carry) {
    const i = c.map.objects.findIndex((o, k) => o.k === 'hearth' && c.s.obj[k]!.v === 0 && dist2(o.x, o.y, hero.x, hero.y) < 46 ** 2);
    if (i >= 0) { e.carry = { from: i, t: FLAME_LIFE }; c.s.obj[i]!.v = 1; beat(c, 'flame', i); }
    return;
  }
  if (dist2(e.x, e.y, hero.x, hero.y) < 46 ** 2) { e.carry = null; e.got++; beat(c, 'fed', e.got); if (e.got >= FLAMES) blaze(c); return; }
  if (--e.carry.t <= 0) { c.s.obj[e.carry.from]!.v = 0; e.carry = null; beat(c, 'gutter'); }
}
/** Ela volta maior do que era: daí em diante, a Bigorna não esfria mais. */
function blaze(c: Ctx): void {
  const st = c.s.story!, { x, y } = st.ember!, boss = c.s.sums.find((sm) => sm.e && foeDef(sm).boss);
  delete st.ember; join(c, x, y - 40);
  c.map.objects.forEach((o, i) => { if (o.k === 'hearth') c.s.obj[i]!.v = 0; });
  for (const i of [0, 1] as const) { const m = c.s.mages[i]; m.uc = 100; m.us = false; m.ud = 0; applyStatus(c, i, { k: 'power', t: 10, v: 0.35 }); applyStatus(c, i, { k: 'invuln', t: 2 }); }
  st.spent = 0;
  if (boss?.e) Object.assign(boss.e, { phase: 3, inv: secs(2.4), act: -1, wind: 0, after: 0, rest: secs(0.6) });
  c.s.zones = c.s.zones.filter((z) => z.o !== FOE); c.s.proj = c.s.proj.filter((p) => p.o !== FOE);
  beat(c, 'blaze');
}

export function stepForge(c: Ctx): void {
  const st = c.s.story!; if (st.ember) stepEmber(c);
  burnBridges(c);
  for (const sm of c.s.sums) {
    const t = terrainAt(c.map, sm.x, sm.y);
    if (t === 'east' || t === 'west') { const dx = (t === 'east' ? BELT : -BELT) / TICK_RATE; if (sm.e) drift(c, sm, dx, 0); else { moveBody(c.s, c.map, sm, dx, 0, 9, sm.o); sm.x = q(sm.x); } }
    if (!standing(sm) || !foeDef(sm).iron) continue;
    if (sm.e.hot) sm.e.hot--;
    const lit = c.map.objects.some((o, i) => o.k === 'hearth' && c.s.obj[i]!.v === 0 && dist2(o.x, o.y, sm.x, sm.y) < (HEARTH_R + foeDef(sm).radius * 0.5) ** 2);
    if (lit || (t !== 'spikes' && hazardAt(c.map, c.s.ft, sm.x, sm.y) === 2)) heat(sm);
  }
}
