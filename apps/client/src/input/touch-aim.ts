import { Btn, type Input, clamp, radToAim } from '@bm/sim';
import { type Aimer, sighted } from '../game/session.ts';
import { padAim } from './pad-aim.ts';

/** O que os dedos dizem num tick. `aim` só existe quando alguém arrasta; toque seco não aponta para lugar nenhum. */
export interface TouchRead { b: number; move: number | null; aim: { angle: number; mag: number } | null }

const ATTACKS = Btn.Basic | Btn.Skill1 | Btn.Skill2 | Btn.Ult;
/** Ticks que a mira fica onde estava depois de atacar, antes de voltar a seguir o passo. */
const STAY = 12;

/**
 * Mira do toque. Arrastar manda, com a mesma ajuda leve do controle. Toque seco mira sozinho em quem está à vista. Sem atacar, a mira segue o passo, e a mobilidade vai para onde se anda.
 */
export function touchAim(start: number): (r: TouchRead, a: Aimer, assist: boolean) => Input {
  const drag = padAim(start);
  let angle = start, dist = 180, auto = false, stay = 0;
  return (r, a, assist) => {
    if (r.aim) {
      const i = drag({ b: r.b, move: null, aim: r.aim, lock: false, hasAim: true }, a, assist);
      angle = r.aim.angle; dist = i.d; auto = false; stay = STAY; return i;
    }
    if (r.b & ATTACKS) { auto = true; stay = STAY; }
    else if (r.b & Btn.Move && r.move !== null) { auto = false; stay = 0; angle = r.move; dist = 180; }
    else if (a.me.cast) { /* a magia ainda vai sair: a mira espera por ela */ }
    else if (stay > 0) stay--;
    else { auto = false; if (r.move !== null) { angle = r.move; dist = 180; } }
    const foe = auto ? sighted(a, angle) : null;
    if (foe) { angle = Math.atan2(foe.y - a.me.y, foe.x - a.me.x); dist = Math.hypot(foe.x - a.me.x, foe.y - a.me.y); }
    return { b: r.b, a: radToAim(angle), d: Math.round(clamp(dist, 0, 640)) };
  };
}
