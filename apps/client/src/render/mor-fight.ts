import { type MatchState, type Summon, ZONES, foeClock, plating, secs, spec } from '@bm/sim';
import { type Pose, type V, idle, keys, kneel, mixv, roar, stride } from './mor.ts';

/** A pose do Lenhador-Mor na luta sai só do estado: cada golpe do corpo coincide com o aviso no chão. */
const T = 30, GROUND = -18;
const ray = (a: number, d: number, y = GROUND): V => [Math.cos(a) * d, y + Math.sin(a) * d];
/** `time`: tick fracionário. `s`: o estado, para o gancho achar as marcas onde vai cair. */
export function fightPose(sm: Summon, time: number, s: MatchState): Pose {
  const e = sm.e!, t = time / T, broken = e.phase > 1, flip = Math.cos(sm.f) < 0, local = (a: number): number => (flip ? Math.PI - a : a), a = local(sm.f);
  if (plating(sm) === 'bare') return kneel(t);
  if (e.inv > 0 && broken) return { ...roar(t, 0.36 + (t * 0.5) % 0.45), broken };
  const clock = foeClock(sm), eyes = broken ? [2, 2, 2] as const : [1, 1, 1] as const, base = { ...idle(t, e.go && !clock ? 1 : 0), broken, eyes };
  if (e.st.some((x) => x.k === 'stun')) return { ...base, lean: 0.12 + Math.sin(t * 6) * 0.05, nod: Math.sin(t * 9) * 0.22, bob: 9, saw: [84, -26], crane: [-92, -40], heat: 0.4, eyes: Math.floor(t * 9) % 2 ? [1, 0, 1] : [0, 1, 0] };
  if (!clock) return base;
  const { act, t: q, total } = clock, w = -act.windup, z = act.effects.find((x) => x.type === 'zone'), D = z?.type === 'zone' ? z.delay : 0, end = total, hot = { ...base, eyes: [2, 2, 2] as const };
  switch (act.anim) {
    // A serra recua, o braço estica no pistão e varre o leque de ponta a ponta.
    case 'corta': {
      const n = z?.type === 'zone' ? z : null, span = (n?.turn ?? 0) * ((n?.count ?? 1) - 1), side = flip ? -1 : 1, from = a - (span / 2) * side, sweep = Math.max(0, Math.min(1, (q - D) / 0.5)), at = from + span * side * sweep;
      const back = ray(from - 0.5 * side, 96, -70), blade = ray(at, 178);
      return { ...hot, spin: t * (q > w * 0.4 ? 34 : 12), saw: q < D - 0.12 ? keys<V>(q, [w, base.saw], [0, back], [D - 0.12, back]) : q < D + 0.5 ? mixv(back, blade, Math.min(1, (q - D + 0.12) / 0.12)) : keys<V>(q, [D + 0.55, ray(from + span * side, 178)], [end, base.saw]), lean: keys(q, [w, 0], [0, -0.2], [D - 0.1, -0.22], [D + 0.05, 0.16], [D + 0.5, 0.2], [end, 0]), bob: keys(q, [w, 0], [0, 6], [D, -2], [D + 0.5, 7], [end, 0]), crane: keys<V>(q, [w, base.crane], [0, [-60, -120]], [D, [-116, -120]], [end, base.crane]) };
    }
    // Ergue a serra com as duas mãos e crava no chão.
    case 'crava': {
      const high: V = [26, -246], low: V = [64, -12];
      return { ...hot, spin: t * 30, saw: keys<V>(q, [w, base.saw], [0, high], [D - 0.13, high], [D, low], [D + 0.4, low], [end, base.saw]), crane: keys<V>(q, [w, base.crane], [0, [-58, -226]], [D - 0.13, [-52, -230]], [D, [-52, -34]], [D + 0.4, [-52, -34]], [end, base.crane]), lean: keys(q, [w, 0], [0, -0.22], [D - 0.13, -0.26], [D, 0.3], [D + 0.4, 0.27], [end, 0]), bob: keys(q, [w, 0], [0, -7], [D - 0.13, -9], [D, 17], [D + 0.4, 13], [end, 0]), jaw: q > 0 && q < D + 0.3 ? 0.8 : 0 };
    }
    // Serra no chão à frente, e o corpo todo atrás dela.
    case 'investe': {
      const run = q > D && q < D + (act.rush?.time ?? 0), low = ray(a, 92, -16);
      return { ...hot, spin: t * 36, feet: run ? stride(t * 2.6, 26, 20) : base.feet, saw: keys<V>(q, [w, base.saw], [0, low], [end - 0.4, low], [end, base.saw]), crane: keys<V>(q, [w, base.crane], [0, [-110, -130]], [end - 0.4, [-122, -126]], [end, base.crane]), lean: keys(q, [w, 0], [0, -0.12], [D - 0.1, -0.16], [D + 0.1, 0.32], [end - 0.4, 0.3], [end, 0]), bob: run ? 6 + Math.sin(t * 32) * 3 : 6, heat: 1.3, jaw: run ? 1 : 0.3 };
    }
    // O gancho gira atrás do corpo, dispara pela linha avisada e volta enrolando a corrente.
    case 'fisga': {
      const back: V = [-54, -206], out: V = [Math.cos(a) * 66, -142 + Math.sin(a) * 40], far = ray(a, 384), hand = keys<V>(q, [w, base.crane], [0, back], [D - 0.14, back], [D - 0.02, out], [D + 0.4, out], [end, base.crane]);
      const wind = Math.max(0, Math.min(1, (q - w) / 0.4)), whirl: V = [hand[0] + Math.cos(t * 17) * 34 * wind, hand[1] - 4 + Math.sin(t * 17) * 13 * wind + 20 * (1 - wind)];
      const fly = q < D - 0.1 ? whirl : q < D ? mixv(whirl, far, (q - D + 0.1) / 0.1) : keys<V>(q, [D + 0.12, far], [D + 0.5, [hand[0], hand[1] + 20]]);
      return { ...hot, crane: hand, hook: q > D + 0.5 ? null : fly, lean: keys(q, [w, 0], [0, -0.2], [D - 0.14, -0.24], [D, 0.22], [D + 0.2, 0.2], [D + 0.45, -0.14], [end, 0]), bob: keys(q, [w, 0], [0, 5], [D, 7], [end, 0]), saw: keys<V>(q, [w, base.saw], [0, [96, -72]], [D, [60, -34]], [end, base.saw]) };
    }
    // O guincho no alto deixa o gancho cair em cada marca do chão.
    case 'martela': {
      const mark = s.zones.filter((m) => m.s === 'mor_drop' && m.t > 0).map((m) => ({ m, left: secs(spec(ZONES, m.s).delay) - m.t })).filter((m) => m.left > -7).sort((x, y) => x.left - y.left)[0];
      const beat = mark ? Math.max(0, Math.min(1, 1 - mark.left / 13)) : 0, hand: V = [30 + beat * 26, -246 + beat * 52], rest: V = [hand[0] + 10, hand[1] + 28];
      const spot = mark ? ([(mark.m.x - sm.x) * (flip ? -1 : 1), mark.m.y - sm.y - 34] as const) : rest;
      const hook: V = mark && mark.left < 14 ? (mark.left > 5 ? [spot[0], spot[1] - 190 + beat * 40] : [spot[0], spot[1] - 150 * Math.max(0, mark.left / 5)]) : rest;
      return { ...hot, crane: keys<V>(q, [w, base.crane], [0, hand], [end - 0.4, hand], [end, base.crane]), hook: q > 0 && q < end - 0.4 ? hook : null, lean: -0.1 + beat * 0.3, bob: beat * 9 - 3, nod: -0.12 + beat * 0.25, jaw: beat };
    }
    // As portas da barriga se abrem, ele puxa o ar e despeja fogo num leque.
    case 'sopra': {
      const n = z?.type === 'zone' ? z : null, turn = n?.turn ?? 0, step = n?.stepDelay ?? 0.13, count = n?.count ?? 1, side = flip ? -1 : 1, on = q > D - 0.08 && q < D + step * count, at = a + (-(turn * (count - 1)) / 2 + turn * Math.max(0, Math.min(count - 1, (q - D) / step))) * side;
      const open = keys(q, [w, 0], [w * 0.4, 1], [end - 0.35, 1], [end, 0]);
      return { ...hot, open, heat: keys(q, [w, 0.8], [0, 1.1], [D, 1.5], [end - 0.4, 1.3], [end, 0.8]), jet: on ? { a: at, len: 306, k: Math.min(1, (q - D + 0.08) / 0.1) } : null, lean: keys(q, [w, 0], [0, -0.2], [D - 0.1, -0.26], [D + 0.05, 0.1], [end - 0.4, 0.08], [end, 0]) + (on ? Math.sin(t * 50) * 0.012 : 0), bob: keys(q, [w, 0], [0, -4], [D, 8], [end - 0.4, 8], [end, 0]), saw: keys<V>(q, [w, base.saw], [0, [108, -104]], [end - 0.4, [112, -92]], [end, base.saw]), crane: keys<V>(q, [w, base.crane], [0, [-116, -112]], [end - 0.4, [-118, -100]], [end, base.crane]), jaw: on ? 1 : 0.2 };
    }
    // Arremessa o próprio disco; outro sobe pelo braço no fim.
    case 'lanca': {
      const back: V = [-28, -214], out: V = [Math.cos(a) * 118, -112 + Math.sin(a) * 60];
      return { ...hot, spin: t * 40, blade: q < 0 ? 1 : q > end - 0.35 ? Math.min(1, (q - end + 0.35) / 0.3) : 0, saw: q < 0 ? keys<V>(q, [w, base.saw], [-0.14, back], [0, out]) : keys<V>(q, [0, out], [0.3, ray(a, 96, -70)], [end - 0.35, [70, -96]], [end, base.saw]), lean: q < 0 ? keys(q, [w, 0], [-0.14, -0.3], [0, 0.26]) : keys(q, [0, 0.26], [0.35, 0.2], [end, 0]), bob: keys(q, [w, 0], [-0.14, 5], [0, 9], [end, 0]) };
    }
    // Tosse brasas: a barriga abre num tranco e recua.
    case 'cospe': return { ...hot, open: keys(q, [w, 0], [w * 0.3, 0.35], [-0.02, 0.4], [0.05, 1], [end - 0.3, 1], [end, 0]), heat: 1.5, lean: q < 0 ? keys(q, [w, 0], [-0.08, 0.24], [0, 0.05]) : keys(q, [0, 0.05], [0.12, -0.28], [0.4, -0.1], [end, 0]), bob: q < 0 ? keys(q, [w, 0], [0, 14]) : keys(q, [0, 14], [0.12, -5], [end, 0]), jaw: q > 0 && q < 0.4 ? 1 : 0.2, saw: keys<V>(q, [w, base.saw], [0, [70, -40]], [0.12, [116, -130]], [end, base.saw]), crane: keys<V>(q, [w, base.crane], [0, [-64, -60]], [0.12, [-118, -140]], [end, base.crane]) };
    default: return base;
  }
}
