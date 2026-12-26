import { ULT } from '../constants.ts';
import { q } from '../math.ts';
import type { Mage } from '../state.ts';

/**
 * A barra da suprema. Enche com dano causado, um pouco com dano sofrido e quase nada com o tempo: fugir não carrega.
 * Passa de uma rodada para a outra. Depois de usada, fica parada até a rodada seguinte, então é no máximo uma por rodada.
 */
export function gainCharge(m: Mage, points: number): void {
  if (!m.us && m.uc < ULT.full) m.uc = q(Math.min(ULT.full, m.uc + points));
}
export const ultReady = (m: Mage): boolean => m.uc >= ULT.full && !m.us;
export function spendCharge(m: Mage): void { m.uc = 0; m.us = true; m.ud = 0; }
/** Interrompe a conjuração em curso. Se era a suprema, metade da barra se perde. */
export function breakCast(m: Mage): void {
  if (m.cast?.slot === 4) m.uc = Math.min(m.uc, ULT.broken);
  m.cast = null;
}
