import { BODY_R, TILE } from '../../constants.ts';
import type { RoomDef } from '../../content/story/types.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import { dist2 } from '../../math.ts';
import type { Summon } from '../../state.ts';
import type { Ctx } from '../ctx.ts';

/** Placas no chão: cada uma pede um peso em cima. Os esqueletos sem inimigo por perto vão sozinhos segurar as livres. */
export const PLATE_R = 26;
const latched = (c: Ctx): boolean => { const st = c.s.story!; return st.at >= 0 && !!(DUNGEONS[st.dungeon].rooms[st.at] as RoomDef).latch; };
export const inRoom = (r: RoomDef, x: number, y: number, inset = 0): boolean => { const [a, b, w, h] = r.rect; return x > a * TILE + inset && y > b * TILE + inset && x < (a + w) * TILE - inset && y < (b + h) * TILE - inset; };

const roomPlates = (c: Ctx): number[] => {
  const st = c.s.story!, r = st.at >= 0 ? DUNGEONS[st.dungeon].rooms[st.at] as RoomDef : undefined;
  return r?.plates ? c.map.objects.flatMap((o, i) => (o.k === 'plate' && inRoom(r, o.x, o.y) ? [i] : [])) : [];
};
const near = (a: { x: number; y: number }, b: { x: number; y: number }): boolean => dist2(a.x, a.y, b.x, b.y) < PLATE_R ** 2;

/** A placa que este esqueleto deve segurar: a que já segura, ou a livre mais perto que nenhum outro escolheu antes. */
export function freePlate(c: Ctx, sm: Summon): { x: number; y: number } | null {
  const mates = c.s.sums.filter((o) => !o.e && o.o === sm.o && o.hp > 0), taken = new Set<number>();
  const keep = latched(c), plates = roomPlates(c).filter((i) => !(keep && c.s.obj[i]!.v) && !c.s.mages.some((m) => !m.dead && !m.ghost && near(m, c.map.objects[i]!)));
  for (const o of mates) {
    let best = -1, bd = Infinity;
    for (const i of plates) if (!taken.has(i)) { const p = c.map.objects[i]!, d = dist2(p.x, p.y, o.x, o.y); if (d < bd) { bd = d; best = i; } }
    if (best >= 0) taken.add(best);
    if (o === sm) return best < 0 ? null : bd < (BODY_R - 4) ** 2 ? { x: sm.x, y: sm.y } : c.map.objects[best]!;
  }
  return null;
}
/** Atualiza as placas da sala. Verdadeiro quando todas estão pisadas. */
export function pressPlates(c: Ctx): boolean {
  let all = true;
  for (const i of roomPlates(c)) {
    const p = c.map.objects[i]!, ob = c.s.obj[i]!;
    const on = (!!ob.v && latched(c)) || c.s.mages.some((m) => !m.dead && !m.ghost && near(m, p)) || c.s.sums.some((sm) => !sm.e && sm.hp > 0 && near(sm, p));
    if (on && !ob.v) c.ev.push({ k: 'story', e: 'plate', v: i });
    ob.v = on ? 1 : 0; all &&= on;
  }
  return all;
}
