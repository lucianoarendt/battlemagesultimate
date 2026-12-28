import { ULT } from '../constants.ts';
import { ULT_EFFECTS } from '../content/registry.ts';
import { q } from '../math.ts';
import type { Mage, MatchState } from '../state.ts';

/**
 * A barra da suprema. Enche com dano causado, um pouco com dano sofrido e quase nada com o tempo: fugir não carrega.
 * Passa de uma rodada para a outra. No x1, volta a encher logo depois de usada. Na história, descansa antes (`ULT_REST`).
 */
export function gainCharge(s: MatchState, m: Mage, points: number): void {
  if (!(s.story && m.us) && m.uc < ULT.full) m.uc = q(Math.min(ULT.full, m.uc + points));
}
/** Pronta para soltar. Cheia com a anterior ainda em curso, espera ela acabar. */
export const ultReady = (m: Mage): boolean => m.uc >= ULT.full && !m.us;
export function spendCharge(m: Mage): void { m.uc = 0; m.us = true; m.ud = 0; }
/** No x1, a suprema acaba quando some a última área, tiro ou invocação dela, e o tempo volta a andar. */
export function settleUlts(s: MatchState): void {
  s.mages.forEach((m, i) => {
    const mine = (x: { o: number; s: string }): boolean => x.o === i && ULT_EFFECTS.has(x.s);
    if (m.us && s.halt?.o !== i && !s.zones.some(mine) && !s.sums.some(mine) && !s.proj.some(mine)) m.us = false;
  });
}
/** Interrompe a conjuração em curso. Se era a suprema, metade da barra se perde. */
export function breakCast(m: Mage): void {
  if (m.cast?.slot === 4) m.uc = Math.min(m.uc, ULT.broken);
  m.cast = null;
}
