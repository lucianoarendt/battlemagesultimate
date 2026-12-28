import { secs } from '../constants.ts';
import { SUMMONS, spec } from '../content/registry.ts';
import { BARREL_BOOM } from '../content/world.ts';
import { dist2, q } from '../math.ts';
import { randInt } from '../rng.ts';
import { type Ctx, hostile } from './ctx.ts';
import { tap } from './story/perfume.ts';
import { quench } from './story/forge.ts';
import { addZone } from './spawn.ts';

const RESPAWN = { barrel: secs(16), crystal: secs(20), bush: secs(14), tank: secs(13) } as const;
export const CRYSTAL_HP = 30;
export const CRYSTAL_MANA = 60;

/** Objetos quebráveis: barril explode, cristal dá mana a quem quebrou, arbusto some por um tempo. */
export function hurtObject(c: Ctx, i: number, dmg: number, src: number): void {
  const o = c.map.objects[i]!, st = c.s.obj[i]!;
  if (o.k === 'flask' || o.k === 'valve') { tap(c, i, src); return; }
  if (st.hp <= 0 || (o.k !== 'barrel' && o.k !== 'crystal' && o.k !== 'bush' && o.k !== 'tank')) return;
  st.hp = q(Math.max(0, st.hp - dmg));
  if (st.hp > 0) return;
  st.t = c.s.tick + RESPAWN[o.k] + randInt(c.s, 60);
  c.ev.push({ k: 'break', i });
  if (o.k === 'barrel') addZone(c, BARREL_BOOM, -1, o.x, o.y, 0);
  if (o.k === 'tank') quench(c, i);
  if (o.k === 'crystal' && (src === 0 || src === 1)) {
    const m = c.s.mages[src];
    if (!m.dead) m.mana = q(Math.min(200, m.mana + CRYSTAL_MANA));
  }
}

/** Fere quebráveis, muralhas e invocações dentro de um círculo. */
export function hurtSurroundings(c: Ctx, x: number, y: number, r: number, dmg: number, src: number, cutBushes: boolean): void {
  c.map.objects.forEach((o, i) => {
    if (o.k === 'bush' && !cutBushes) return;
    if (dist2(o.x, o.y, x, y) <= (r + 12) ** 2) hurtObject(c, i, dmg, src);
  });
  for (const w of c.s.walls) if (hostile(c.s, w.o, src) && dist2(w.x, w.y, x, y) <= (r + 12) ** 2) w.hp = q(w.hp - dmg);
  for (const sm of c.s.sums) {
    if (!sm.e && hostile(c.s, sm.o, src) && dist2(sm.x, sm.y - 8, x, y) <= (r + spec(SUMMONS, sm.s).radius) ** 2) sm.hp = q(sm.hp - dmg);
  }
}
