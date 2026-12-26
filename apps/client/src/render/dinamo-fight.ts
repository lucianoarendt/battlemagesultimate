import { type Summon, foeClock, overloaded } from '@bm/sim';
import { DYN, type DynPose, dynIdle, dynRoar, dynStuck } from './dinamo.ts';
import { clamp01, keys } from './mor.ts';

/** A pose do Dínamo na luta sai só do estado: cada golpe começa na peça de onde ele sai. */
const T = 30, ARC = { delay: 0.75, step: 0.14, n: 11 }, ROD = { step: 0.24, n: 5 }, RUN = { from: 0.5, to: 2.2 };
export function dynamoPose(sm: Summon, time: number): DynPose {
  const e = sm.e!, t = time / T, clock = foeClock(sm);
  if (overloaded(sm)) return { ...dynStuck(t), broke: 1 };
  const scars: Partial<DynPose> = e.phase > 2 ? { broke: 2, rent: true, ruin: 1, spear: 1, word: '', core: 1.1 } : e.phase > 1 ? { broke: 1, word: '?', glass: 0.35, coil: [0.12, 0.12], core: 0.15 } : { broke: (e.strands ?? 0) > 0 ? 1 : 0, fill: Math.min(1, (e.fill ?? 0) / 90) };
  if (e.inv > 0 && e.phase > 1) return { ...dynRoar(t, 0.42 + ((t * 0.5) % 0.4), ''), ...scars };
  const base: DynPose = { ...dynIdle(t, e.go && !clock ? 1 : 0, sm.id), ...scars }; if (!clock) return base;
  const { act, t: q, total: end } = clock, w = -act.windup;
  switch (act.anim) {
    // O rotor dispara: puxa tudo para dentro e devolve de uma vez.
    case 'rotor': { const k = keys(q, [w, 0], [0.4, 0.8], [2.2, 1], [2.36, 0], [end, 0]); return { ...base, spin: t * 3.2 + (q < 2.36 ? (q - w) ** 2 * 9 : 0), core: base.core + k, bob: Math.sin(t * 50) * k * 2 + (q > 2.34 ? keys(q, [2.34, -10], [2.6, 3], [end, 0]) : k * 5), nod: k * 0.08 }; }
    // As duas bobinas carregam, e a corrente varre a sala como um ponteiro.
    case 'bobinas': { const i = (q - ARC.delay) / ARC.step, on = i >= -0.5 && i < ARC.n, c = keys(q, [w, 0.3], [0, 0.8], [ARC.delay, 1.4], [ARC.delay + ARC.step * ARC.n, 1.4], [end, 0.4]); return { ...base, coil: [c, c], lean: on ? Math.sin((i / ARC.n - 0.5) * 2.4) * 0.09 : 0, bob: on ? Math.sin(t * 60) * 2 : keys(q, [w, 0], [0.6, 6], [end, 0]), core: base.core + c * 0.3 }; }
    // A coroa se abre em leque e lança as hastes, uma por uma.
    case 'coroa': { const gone = q < 0.1 ? 0 : Math.min(ROD.n, Math.floor((q - 0.1) / ROD.step) + 1), back = q > end - 0.5; return { ...base, crown: keys(q, [w, 0.45], [0, 1.2], [end - 0.5, 1], [end, 0.45]), gone: back ? 0 : gone, bob: gone < ROD.n && q > 0 ? -5 * (1 - ((q - 0.1) / ROD.step) % 1) : 0, nod: keys(q, [w, 0], [0, 0.16], [0.2, -0.12], [end, 0]) }; }
    // As escovas descem ao trilho, e ele corre.
    case 'escovas': { const run = q > RUN.from && q < RUN.to, s = (e.spin ?? 1) * Math.sign(Math.sin(Math.atan2(sm.y, sm.x))) || 1; return { ...base, brush: keys(q, [w, 0], [0.2, 1], [RUN.to, 1], [end, 0]), lean: run ? 0.13 * -s : keys(q, [w, 0], [RUN.from, 0.1 * s], [RUN.from + 0.05, 0.1 * s]) * (q < RUN.from ? 1 : 0), bob: run ? Math.sin(t * 70) * 2 : 3, core: base.core + (run ? 0.6 : 0.2), coil: run ? [0.9, 0.9] : base.coil }; }
    // O vidro clareia e devolve o que engoliu.
    case 'vidro': return { ...base, glass: keys(q, [w, 0.8], [-0.08, 1.5], [0.06, 1.5], [end, 0.7]), word: q < 0 ? 'E VOCÊ?' : base.word, typed: (q - w) * 4, nod: keys(q, [w, 0], [-0.08, 0.2], [0.05, -0.14], [end, 0]), fill: q < 0 ? base.fill * clamp01(-q / -w) : 0 };
    // No escuro, o vidro repete o que viu o Voltaire fazer.
    case 'copia': return { ...base, glass: keys(q, [w, 0.4], [0, 1.4], [end, 0.4]), word: q < 0.3 ? 'EU VI.' : '', typed: (q - w) * 5, coil: [1, 1], nod: keys(q, [w, 0], [0, 0.14], [0.15, -0.12], [end, 0]), core: 0.7 };
    // Furado, a carga sai por todos os lados.
    case 'descarga': { const k = keys(q, [w, 0], [0, 1], [end, 0]); return { ...base, core: 1 + k, coil: [1.2 * k, 1.2 * k], bob: q < 0 ? 8 * k + Math.sin(t * 60) * 2 : keys(q, [0, -9], [0.2, 4], [end, 0]), spin: t * 3 + k * 8 }; }
    case 'fala': return { ...dynRoar(t, clamp01((q - w) / (end - w)), 'VOCÊS\nPERDEM.'), ...scars, ...(e.phase === 1 ? { word: 'VOCÊS\nPERDEM.' } : {}) };
    default: return { ...DYN, ...base };
  }
}
