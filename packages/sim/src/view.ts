import { MAPS } from './content/maps/index.ts';
import { hasStatus } from './engine/status.ts';
import { dist2 } from './math.ts';
import type { MatchState, SimEvent } from './state.ts';

const BUSH_R = 24;
const SPOT_R = 62;

export function inBush(s: MatchState, idx: 0 | 1): boolean {
  const m = s.mages[idx];
  return MAPS[s.map].objects.some((o, i) => o.k === 'bush' && (s.obj[i]?.hp ?? 0) > 0 && dist2(o.x, o.y, m.x, m.y) < BUSH_R ** 2);
}

/** O rival enxerga este mago? Conjurar ou apanhar revela; chegar perto também. */
export function isHidden(s: MatchState, idx: 0 | 1): boolean {
  const m = s.mages[idx], foe = s.mages[idx === 0 ? 1 : 0];
  if (m.dead || s.phase !== 'fight' || s.tick < m.rv) return false;
  if (hasStatus(m, 'invis')) return true;
  return inBush(s, idx) && dist2(m.x, m.y, foe.x, foe.y) > SPOT_R ** 2;
}

/** Última posição vista de cada mago, guardada por quem é dono da partida (servidor ou sessão local). */
export type LastSeen = [{ x: number; y: number; aim: number }, { x: number; y: number; aim: number }];
export const freshLastSeen = (s: MatchState): LastSeen =>
  [0, 1].map((i) => { const m = s.mages[i as 0 | 1]; return { x: m.x, y: m.y, aim: m.aim }; }) as LastSeen;

/** Cópia do estado sem a posição real do rival escondido: o cliente nunca recebe o que não deveria mostrar. */
export function viewFor(s: MatchState, viewer: 0 | 1, seen: LastSeen): MatchState {
  const foe = viewer === 0 ? 1 : 0;
  const m = s.mages[foe];
  if (!isHidden(s, foe)) {
    seen[foe] = { x: m.x, y: m.y, aim: m.aim };
    return s;
  }
  const ghost = { ...m, ...seen[foe], vx: 0, vy: 0, kx: 0, ky: 0, hist: [], cast: null, dash: null, ghost: true };
  const mages: MatchState['mages'] = foe === 0 ? [ghost, s.mages[1]] : [s.mages[0], ghost];
  return { ...s, mages };
}

/** Eventos que entregariam a posição de quem está escondido. */
export const eventVisible = (e: SimEvent, foe: 0 | 1, foeHidden: boolean): boolean =>
  !foeHidden || !((e.k === 'heal' || e.k === 'bounce' || e.k === 'portal') && e.m === foe);
