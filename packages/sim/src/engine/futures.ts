import { SLOT_BTN, TICK_RATE } from '../constants.ts';
import { SUMMONS, spec } from '../content/registry.ts';
import type { SummonSpec } from '../content/types.ts';
import { TAU, aimToRad, angleDiff, dist2, q } from '../math.ts';
import type { Mage, MatchState, Summon } from '../state.ts';
import { hitSolid, moveBody, terrainAt } from './collision.ts';
import { type Ctx, mageDef, other, targetable } from './ctx.ts';
import { shootProjectile } from './spawn.ts';
import { hasStatus, removeStatus } from './status.ts';
import { prey } from './story/foes.ts';

/** Futuros possíveis: cópias que lutam como a dona, atiram junto com ela e podem trocar de lugar com ela uma vez. */
const isDouble = (sm: Summon): boolean => !sm.e && spec(SUMMONS, sm.s).ai === 'double';
export const doublesOf = (s: MatchState, owner: number): Summon[] => s.sums.filter((sm) => sm.o === owner && isDouble(sm));
/** Em que botão está a troca deste mago, ou -1. */
export const swapSlot = (m: Mage): number => mageDef(m).abilities.findIndex((a) => a.effects.some((e) => e.type === 'summon' && e.ai === 'double'));
/** Apertar de novo agora troca de lugar? */
export const canSwap = (s: MatchState, i: 0 | 1): boolean => s.mages[i].sw === 2 && !s.mages[i].dead && doublesOf(s, i).length > 0;

/** Ponto do mundo para onde o mago aponta. */
export const aimPoint = (m: Mage): { x: number; y: number } => { const a = aimToRad(m.aim); return { x: m.x + Math.cos(a) * m.ad, y: m.y + Math.sin(a) * m.ad }; };

/** Cada básico da dona sai também das cópias, para o mesmo ponto. */
export function echoShot(c: Ctx, owner: number): void {
  const m = c.s.mages[owner as 0 | 1], at = aimPoint(m);
  for (const sm of doublesOf(c.s, owner)) { const sp = spec(SUMMONS, sm.s).shoot; if (sp) shootProjectile(c, sp, owner, sm.x, sm.y, Math.atan2(at.y - sm.y, at.x - sm.x), sm.id); }
}

/** Com qual cópia a troca seria feita: a mais perto de onde a dona aponta. */
export function nextDouble(s: MatchState, i: 0 | 1): Summon | undefined {
  const at = aimPoint(s.mages[i]), far = (sm: Summon): number => dist2(sm.x, sm.y, at.x, at.y);
  return doublesOf(s, i).reduce<Summon | undefined>((to, sm) => (!to || far(sm) < far(to) ? sm : to), undefined);
}
/** Precisa soltar o botão da conjuração antes de trocar. Devolve true no tick da troca. */
export function trySwap(c: Ctx, idx: 0 | 1, m: Mage, b: number): boolean {
  if (!m.sw) return false;
  const all = doublesOf(c.s, idx), down = !!(b & SLOT_BTN[swapSlot(m)]!);
  if (!all.length) { if (m.sw === 2) delete m.sw; return false; }
  if (m.sw === 1) { if (!down) m.sw = 2; return false; }
  if (!down || hasStatus(m, 'charm') || (m.cast && m.cast.slot !== 0)) return false;
  const to = nextDouble(c.s, idx)!, { x, y } = m;
  c.ev.push({ k: 'swap', m: idx, x, y, x2: to.x, y2: to.y });
  m.x = to.x; m.y = to.y; to.x = x; to.y = y;
  m.kx = m.ky = 0; removeStatus(m, 'root'); removeStatus(m, 'invis');
  delete m.sw;
  return true;
}

const HEADING = TAU / 8, KEEP = 210;
/** Anda como quem luta: rodeia o rival a meia distância, em passos retos de teclado, e desvia de parede e lava. */
export function stepDouble(c: Ctx, sm: Summon, sp: SummonSpec): void {
  const beat = 13 + (sm.id % 3) * 4;
  if (sm.t % beat === 0 || blocked(c, sm, sm.f)) {
    const foe = c.s.story ? prey(c, sm.o, sm.x, sm.y, 520) : c.s.mages[other(sm.o)];
    const seen = foe && (c.s.story || (targetable(foe as Mage) && !hasStatus(foe as Mage, 'invis'))) ? foe : null;
    const turn = ((sm.id * 7 + Math.floor(sm.t / beat) * 5) % 11) / 11; // sorte só do estado: o cliente prevê igual
    let want = sm.f + (turn - 0.5) * 2;
    if (seen) {
      const d = Math.hypot(seen.x - sm.x, seen.y - sm.y), to = Math.atan2(seen.y - sm.y, seen.x - sm.x), side = (sm.id % 2 ? 1 : -1) * (turn < 0.3 ? -1 : 1), lean = Math.max(-1, Math.min(1, (d - KEEP - (sm.id % 2) * 60) / 110));
      want = to + side * (Math.PI / 2) * (1 - lean * 0.75);
    }
    let best = want, bs = Infinity;
    for (let k = 0; k < 8; k++) { const a = k * HEADING, v = Math.abs(angleDiff(a, want)) + (blocked(c, sm, a) ? 9 : 0); if (v < bs) { bs = v; best = a; } }
    sm.f = q(best);
  }
  moveBody(c.s, c.map, sm, (Math.cos(sm.f) * sp.speed) / TICK_RATE, (Math.sin(sm.f) * sp.speed) / TICK_RATE, 9, sm.o);
  sm.x = q(sm.x); sm.y = q(sm.y);
}
function blocked(c: Ctx, sm: Summon, a: number): boolean {
  for (const d of [18, 40]) { const x = sm.x + Math.cos(a) * d, y = sm.y + Math.sin(a) * d, g = terrainAt(c.map, x, y); if (hitSolid(c.map, x, y, 11) || g === 'lava' || g === 'tide' || g === 'deep') return true; }
  return false;
}
