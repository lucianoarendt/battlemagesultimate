import { FOES, type Summon, clamp, lidded, plating, secs, stopped } from '@bm/sim';
import { FOES as SPRITES } from './assets.ts';

/** Qual desenho usa cada golpe do chefe; os pequenos só armam e batem. */
const BOSS_ACTS: ReadonlySet<string> = new Set(['varre', 'pisa', 'lanca', 'urra', 'gira', 'investe', 'ergue', 'fisga', 'sopra', 'cospe']);
/** Golpes que duram: os quadros se repetem enquanto a máquina trabalha. */
const LOOPS: ReadonlySet<string> = new Set(['gira', 'investe', 'sopra']);

export interface FoeShot { sprite: string; frame: number }
/** Sai só do estado, como nos magos: 0 e 1 armando, o resto batendo. */
export function foeShot(sm: Summon, time: number): FoeShot {
  const e = sm.e!, def = FOES[sm.s]!, act = e.act >= 0 ? def.attacks[e.act] : undefined, step = time / 30 + sm.id * 0.37;
  if (def.boss || def.big) {
    const look = def.look ?? sm.s, id = def.boss && e.phase > 1 ? `${look}2` : look;
    if (plating(sm) === 'bare') return { sprite: `${id}_aberto`, frame: Math.floor(step * 5) % 4 };
    if (e.inv > 0 && e.phase > 1) return { sprite: `${id}_urra`, frame: 1 + (Math.floor(time / 3) % 2) };
    if (act && LOOPS.has(act.anim)) return { sprite: `${id}_${act.anim}`, frame: e.wind > 0 ? 0 : 1 + (Math.floor(time / 2.4) % ((SPRITES[`${id}_${act.anim}`]?.n ?? 3) - 1)) };
    if (act && BOSS_ACTS.has(act.anim)) return { sprite: `${id}_${act.anim}`, frame: e.wind > 0 ? 0 : delayed(act, e.after) ? 0 : 1 + (e.after < secs(act.after) * 0.45 ? 1 : 0) };
    return { sprite: `${id}_idle`, frame: Math.floor(step * (e.go ? 6 : 3)) % 4 };
  }
  if (def.box) { // fechada, é um presente a mais na pilha; de vez em quando a tampa dá um pulo
    if (lidded(sm) && !(act && e.wind > 0)) return { sprite: 'caixa_walk', frame: Math.floor(step * 6) % 23 === 0 ? 5 : 0 };
    if (!act) return { sprite: 'caixa_hit', frame: 2 };
  }
  if (def.bills) { // o cobrador monta o banquinho, sobe, e de cima dele toca a sineta
    const k = e.stool; if (k) return k.t > 1 ? { sprite: 'cobrador_monta', frame: clamp(Math.floor((1 - k.t / secs(def.attacks[0]!.windup)) * 3), 0, 2) } : { sprite: 'cobrador_toca', frame: k.t ? 1 : Math.floor(time / 3) % 4 };
    return { sprite: 'cobrador_walk', frame: e.go ? Math.floor(step * 9) % 6 : 0 };
  }
  const id = def.vial && e.broke ? 'amargo' : sm.s;
  if (stopped(sm)) return { sprite: `${sm.s}_parado`, frame: Math.floor(step * 2) % 2 }; // sem corda, com as costas abertas
  if (act) {
    const ready = { sprite: `${id}_wind`, frame: 1 }, rest = secs(act.after), left = e.after - rest;
    if (e.wind > 0) return e.wind < secs(act.windup) * 0.5 ? ready : { ...ready, frame: 0 };
    // O golpe ainda não caiu: `after` conta também a espera do aviso e a corrida, e passa do descanso.
    if (left > 0) return left > secs((act.rush?.time ?? 0) + 0.1) ? ready : { sprite: `${id}_hit`, frame: 0 };
    return { sprite: `${id}_hit`, frame: clamp(Math.floor((1 - e.after / Math.max(1, rest)) * 3), 0, 2) };
  }
  return { sprite: `${id}_walk`, frame: e.go ? Math.floor(step * 9) % 6 : Math.floor(step * 2) % 2 };
}
/** O golpe do chefe só desce quando o aviso no chão acaba; até lá ele segura o braço no alto. */
function delayed(act: (typeof FOES)[string]['attacks'][number], after: number): boolean {
  const z = act.effects.find((x) => x.type === 'zone');
  return !!z && z.type === 'zone' && secs(act.after) - after < Math.min(secs(z.delay) * 0.5, secs(act.after) * 0.5);
}
