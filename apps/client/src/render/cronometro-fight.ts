import { type MatchState, type Summon, foeClock, sprung } from '@bm/sim';
import { CRO, type CroPose, SCALES, croIdle, croRewind, croRoar, croSprung } from './cronometro.ts';
import { clamp01, keys, mix } from './mor.ts';

/** A pose do Cronômetro na luta sai só do estado: cada golpe começa na peça de onde ele sai. */
const T = 30, SWEEP = { delay: 0.75, long: 13 * 0.11 }, REWIND = 2.6, PRESENT = 2.4;
export function chronoPose(sm: Summon, time: number, s: MatchState): CroPose {
  const e = sm.e!, t = time / T, turn = s.story?.turn, clock = foeClock(sm), half = 700;
  const scars: Partial<CroPose> = e.phase > 2 ? { glass: 2, pendulum: 'partido', scales: Math.round(SCALES * clamp01(sm.hp / half)) } : e.phase > 1 ? { glass: 1 } : {};
  if (s.story?.clock?.exit) return { ...croSprung(t), ...scars, scales: 0, coil: 0, lit: 0, ruin: 1, open: 1 };
  if (e.inv > 0 && e.phase === 2) return { ...croRewind(t, 1 - e.inv / T / REWIND) };
  if (e.inv > 0 && e.phase === 3) return { ...croRoar(t, 1 - e.inv / T / PRESENT), ...scars, siren: false, open: 0.6, ruin: 0.6 };
  if (sprung(sm)) return { ...croSprung(t, clamp01((4 - (e.stuck ?? 0) / T) / 0.5)), ...scars };
  // A mola desce com a corda: quem olha para a barriga dele sabe quanto falta.
  const left = e.phase > 2 ? clamp01((e.cool ?? 0) / T / 11) : turn?.len ? 1 - turn.t / turn.len : 1;
  const base: CroPose = { ...croIdle(t, e.go && !clock ? 1 : 0), ...scars, coil: 0.3 + 0.7 * left, siren: !!turn && !turn.off && turn.len > 0 && turn.t < 12, ruin: e.phase > 2 ? 0.35 : 0 }; if (!clock) return base;
  const { act, t: q, total: end } = clock, w = -act.windup, aim = Math.atan2(Math.sin(sm.f), Math.abs(Math.cos(sm.f)));
  switch (act.anim) {
    // O ponteiro das horas sobe inteiro e desce na hora escolhida.
    case 'horas': { const to = Math.max(0.2, aim * 0.8); return { ...base, hour: keys(q, [w, base.hour], [w * 0.35, -1.95], [0.62, -2.15], [0.8, to], [0.9, to - 0.12], [1.02, to], [end, base.hour]), lean: keys(q, [w, 0], [0.6, -0.09], [0.8, 0.14], [end, 0]), nod: keys(q, [w, 0], [0.6, -0.12], [0.8, 0.18], [end, 0]), bob: keys(q, [w, 0], [0.6, -7], [0.8, 6], [end, 0]) }; }
    // O dos minutos abre e dá a volta toda.
    case 'minutos': { const k = clamp01((q - SWEEP.delay) / SWEEP.long), on = q > SWEEP.delay && k < 1; return { ...base, minute: q < SWEEP.delay ? keys(q, [w, 2.36], [0, 3.5], [SWEEP.delay, 3.7]) : mix(3.7, 3.7 - Math.PI * 2, k) + keys(q, [SWEEP.delay + SWEEP.long, 0], [end, 0]), hour: keys(q, [w, base.hour], [0, 1.2], [end, base.hour]), lean: on ? Math.sin(k * Math.PI * 2) * 0.07 : 0, bob: on ? Math.sin(t * 50) * 1.2 : 0, nod: on ? Math.sin(k * Math.PI * 2 + 1) * 0.1 : keys(q, [w, 0], [SWEEP.delay, -0.08], [SWEEP.delay + 0.02, -0.08]) }; }
    // O peito se abre, e o pêndulo sai para cruzar a arena.
    case 'pendulo': { const out = q > 0.7 && q < end - 0.35; return { ...base, open: keys(q, [w, 0], [0, 1], [end - 0.2, 1], [end, 0]), pendulum: base.pendulum === 'partido' ? 'partido' : out ? 'fora' : 'inteiro', swing: keys(q, [w, 0], [0, -0.3], [0.7, 0.5], [end, 0]), hour: keys(q, [w, base.hour], [0, 0.1], [end, base.hour]), minute: keys(q, [w, base.minute], [0, 3.05], [end, base.minute]), lean: keys(q, [w, 0], [0.6, -0.1], [0.8, 0.06], [end, 0]) }; }
    // Ele se sacode, e os relógios de bolso voam do corpo.
    case 'relogios': { const k = keys(q, [w, 0], [0, 1], [0.2, 1], [end, 0]); return { ...base, lean: Math.sin(t * 42) * 0.05 * k, bob: Math.sin(t * 58) * 2.6 * k, scales: Math.max(0, base.scales - (q > 0 ? 4 : 0)), hour: base.hour - k * 0.7, minute: base.minute + k * 0.7 }; }
    // Joga a cabeça para trás e cospe os cartões.
    case 'cartoes': return { ...base, mouth: true, nod: keys(q, [w, 0], [-0.08, -0.3], [0.06, 0.24], [end, 0]), bob: keys(q, [w, 0], [-0.08, 5], [0.06, -5], [end, 0]), lit: 1.1 };
    default: return { ...CRO, ...base };
  }
}
