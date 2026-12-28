import { TICK_RATE, secs } from '../constants.ts';
import { ULT_EFFECTS } from '../content/registry.ts';
import type { StatusKind, StatusSpec } from '../content/types.ts';
import { q } from '../math.ts';
import type { Mage, Status } from '../state.ts';
import type { Ctx } from './ctx.ts';
import { breakCast } from './charge.ts';
import { hurtMage } from './damage.ts';
import { maxHp } from './story/gifts.ts';

const CHILL_FREEZE = 4;
const BURN_EVERY = 10;

export const getStatus = (m: Mage, k: StatusKind): Status | undefined => m.st.find((s) => s.k === k);
export const hasStatus = (m: Mage, k: StatusKind): boolean => m.st.some((s) => s.k === k);
export const statusValue = (m: Mage, k: StatusKind): number => getStatus(m, k)?.v ?? 0;
export function removeStatus(m: Mage, k: StatusKind): void { m.st = m.st.filter((s) => s.k !== k); }

const HARMFUL: ReadonlySet<StatusKind> = new Set(['slow', 'root', 'stun', 'burn', 'chill', 'charm']);

/** De onde vem um estado, para a queimadura saber a quem dá carga. Na história isso não conta. */
export const sourceOf = (c: Ctx, o: number, id: string): Status['by'] => (c.s.story ? undefined : o !== 0 && o !== 1 ? 'arena' : ULT_EFFECTS.has(id) ? 'ult' : undefined);

export function applyStatus(c: Ctx, idx: number, spec: StatusSpec, by?: Status['by']): void {
  const m = c.s.mages[idx as 0 | 1];
  if (m.dead || (HARMFUL.has(spec.k) && hasStatus(m, 'invuln'))) return;
  const t = secs(spec.t), v = spec.v ?? 1;
  const cur = getStatus(m, spec.k);
  if (spec.k === 'chill') {
    const stacks = (cur?.v ?? 0) + v;
    if (stacks >= CHILL_FREEZE) {
      removeStatus(m, 'chill');
      applyStatus(c, idx, { k: 'stun', t: 0.9 });
      return;
    }
    if (cur) { cur.v = stacks; cur.t = t; } else m.st.push({ k: 'chill', t, v: stacks });
    return;
  }
  if (cur) { cur.t = Math.max(cur.t, t); cur.v = Math.max(cur.v, v); if (spec.k === 'burn') { if (by) cur.by = by; else delete cur.by; } }
  else {
    m.st.push({ k: spec.k, t, v, ...(by && spec.k === 'burn' ? { by } : {}) });
    c.ev.push({ k: 'status', m: idx, s: spec.k });
  }
  if (spec.k === 'stun' || spec.k === 'charm') breakCast(m);
}

export function tickStatuses(c: Ctx, idx: number): void {
  const m = c.s.mages[idx as 0 | 1];
  if (m.st.length === 0) return;
  for (const s of m.st) s.t--;
  const burn = getStatus(m, 'burn');
  if (burn && c.s.tick % BURN_EVERY === 0) hurtMage(c, idx, q((burn.v * BURN_EVERY) / TICK_RATE), { x: m.x, y: m.y, src: -1, ...(burn.by === 'arena' ? {} : { credit: idx === 0 ? 1 : 0, ult: burn.by === 'ult' }), soft: true });
  const regen = getStatus(m, 'regen');
  if (regen) m.hp = q(Math.min(maxHp(c.s), m.hp + regen.v / TICK_RATE));
  m.st = m.st.filter((s) => s.t > 0);
}
