import { type Summon, foeClock } from '@bm/sim';
import { type AnvilPose, anvilIdle, stagger, toll } from './bigorna.ts';
import { type V, clamp01, keys, mixv } from './mor.ts';

/** A pose da Bigorna na luta sai só do estado: cada golpe do corpo coincide com o aviso no chão. */
const T = 30;
const ray = (a: number, d: number, y = -18): V => [Math.cos(a) * d, y + Math.sin(a) * d];
export function anvilPose(sm: Summon, time: number, grabbed: { x: number; y: number } | null): AnvilPose {
  const e = sm.e!, t = time / T, flip = Math.cos(sm.f) < 0, a = flip ? Math.PI - sm.f : sm.f, cracks = Math.min(3, e.cracks ?? 0), rage = e.phase > 1;
  if (e.st.some((x) => x.k === 'stun')) return stagger(t, cracks);
  const eyes = rage || (e.hot ?? 0) > 0 ? 2 : 1, clock = foeClock(sm), base: AnvilPose = { ...anvilIdle(t, e.go && !clock ? 1 : 0), cracks, eyes, glow: rage };
  if (e.inv > 0 && rage) return { ...toll(t, 0.34 + (t * 0.7) % 0.4), cracks, glow: true };
  if (e.hold && grabbed) { const w = Math.sin(t * 16), at: V = [(grabbed.x - sm.x) * (flip ? -1 : 1) - 34, grabbed.y - sm.y - 24]; return { ...base, tongs: at, aim: 0, grip: 0.42 + w * 0.05, lean: 0.12 + w * 0.012, bob: 5, air: 0.4 + w * 0.3, heat: 1.2, hammer: [104, -100 + w * 3], eyes: 2 }; }
  if (!clock) return base;
  const { act, t: q, total: end } = clock, w = -act.windup, z = act.effects.find((x) => x.type === 'zone'), D = z?.type === 'zone' ? z.delay : 0, hot: AnvilPose = { ...base, eyes: 2 };
  switch (act.anim) {
    // O martelo sobe no pistão, trava no alto e desce no lugar marcado.
    case 'martela': {
      const near = (z?.type === 'zone' ? z.step ?? 90 : 90) > 60, high: V = [18, -276], low = ray(a, near ? 96 : 84, -30);
      return { ...hot, glow: true, hammer: keys<V>(q, [w, base.hammer], [0, high], [D - 0.11, [10, -284]], [D, low], [D + 0.4, low], [end, base.hammer]), tilt: keys(q, [w, 0], [0, -0.5], [D - 0.11, -0.6], [D, 0], [end, 0]), lean: keys(q, [w, 0], [0, -0.2], [D - 0.11, -0.24], [D, 0.26], [D + 0.4, 0.22], [end, 0]), bob: keys(q, [w, 0], [0, -6], [D, 14], [D + 0.4, 11], [end, 0]), air: keys(q, [w, 0], [0, 0.9], [D, -0.8], [end, 0]), tongs: keys<V>(q, [w, base.tongs], [0, [-112, -120]], [D, [-88, -50]], [end, base.tongs]), toll: keys(q, [0, 0], [D, -0.1], [D + 0.12, 0.34], [D + 0.4, -0.2], [end, 0]), clap: keys(q, [D, 0], [D + 0.15, -0.5], [end, 0]) };
    }
    // A tenaz abre atrás do corpo, dispara pela linha e volta fechada.
    case 'tenaz': {
      const back: V = [-86, -170], from = ray(a, 60, -70), far = ray(a, 316, -26);
      return { ...hot, tongs: q < D ? keys<V>(q, [w, base.tongs], [0, back], [D - 0.12, back], [D, from]) : keys<V>(q, [D, from], [D + 0.08, far], [D + 0.2, far], [D + 0.5, from], [end, base.tongs]), aim: keys(q, [w, base.aim], [0, a - 0.5], [D - 0.05, a], [D + 0.5, a], [end, base.aim]), grip: keys(q, [w, 0.4], [0, 1], [D + 0.08, 1], [D + 0.15, 0], [end, 0.35]), lean: keys(q, [w, 0], [0, -0.2], [D - 0.1, -0.22], [D + 0.05, 0.24], [D + 0.4, 0.05], [end, 0]), bob: keys(q, [w, 0], [0, 6], [D, 8], [end, 0]), hammer: keys<V>(q, [w, base.hammer], [0, [108, -110]], [D, [70, -40]], [end, base.hammer]) };
    }
    // O cadinho passa por cima da cabeça, vira, e o metal corre pela linha.
    case 'entorna': {
      const k = clamp01((q - D + 0.2) / 0.3) * (1 - clamp01((q - D - 0.75) / 0.25));
      return { ...hot, crane: keys(q, [w, -0.2], [0, -0.3], [D - 0.2, 0.62], [end - 0.4, 0.6], [end, -0.2]), lift: keys(q, [w, 0], [0, 0.6], [D - 0.2, 1], [end - 0.4, 1], [end, 0]), tip: keys(q, [w, 0], [0, -0.2], [D - 0.25, 0.3], [D, 1.7], [end - 0.4, 1.5], [end, 0]), pour: k > 0 ? { a, len: 210, k } : null, lean: keys(q, [w, 0], [0, -0.14], [D, 0.16], [end - 0.4, 0.14], [end, 0]), bob: keys(q, [w, 0], [0, 5], [D, 9], [end, 0]), hammer: keys<V>(q, [w, base.hammer], [0, [110, -96]], [D, [112, -84]], [end, base.hammer]), toll: keys(q, [w, 0], [D, 0.2], [end, 0]), heat: 1.2 };
    }
    // O sino balança cada vez mais alto até soar.
    case 'badala': {
      const k = clamp01((q - w) / (D - w)), swing = Math.sin((q - D) * Math.PI * 2.1) * (q < D ? 0.12 + k * 0.62 : 0.75 * (1 - clamp01((q - D) / 1.1)));
      return { ...hot, toll: swing, clap: -Math.sin((q - D) * Math.PI * 2.1 - 0.7) * (0.2 + k * 0.6), air: 0.3 + k * 0.7 * (q < D ? 1 : 1 - clamp01((q - D) / 0.3)) - (q > D ? 0.5 : 0), lean: -swing * 0.2, bob: q < D ? -k * 5 : keys(q, [D, 10], [end, 0]), hammer: keys<V>(q, [w, base.hammer], [D - 0.5, [118, -160]], [D, [120, -130]], [end, base.hammer]), tongs: keys<V>(q, [w, base.tongs], [D - 0.5, [-126, -170]], [D, [-126, -140]], [end, base.tongs]), aim: keys(q, [w, base.aim], [D - 0.5, 3.9], [end, base.aim]), grip: 0.9, heat: 0.8 + k * 0.7 };
    }
    // A cintura enche puxando o ar da sala, e esvazia de uma vez.
    case 'fole': {
      const blow = act.effects.reduce((m, x) => Math.max(m, x.type === 'zone' ? x.delay + (x.wait ?? 0) : 0), D), full = clamp01((q - D) / (blow - D));
      return { ...hot, air: q < blow ? keys(q, [w, 0], [D, -0.9]) * (1 - full) + full * 1.5 + (q > D ? Math.sin(t * 40) * 0.05 : 0) : keys(q, [blow, 1.5], [blow + 0.1, -1], [end, 0]), lean: q < blow ? -0.14 * full : keys(q, [blow, -0.14], [blow + 0.1, 0.14], [end, 0]), heat: 0.8 + full * 0.8, hammer: mixv(base.hammer, [124, -128], q < blow ? full : 1 - clamp01((q - blow) / (end - blow))), tongs: mixv(base.tongs, [-128, -130], q < blow ? full : 1 - clamp01((q - blow) / (end - blow))), grip: 0.8, bob: q < blow ? 0 : keys(q, [blow, 0], [blow + 0.1, 12], [end, 0]), toll: q > blow ? Math.sin((q - blow) * 14) * 0.3 * (1 - clamp01((q - blow) / 0.8)) : 0 };
    }
    // Bate no próprio corpo, que também é bigorna: as fagulhas saem dali.
    case 'fagulha': {
      const high: V = [84, -276], hit: V = [70, -200];
      return { ...hot, glow: true, hammer: q < 0 ? keys<V>(q, [w, base.hammer], [-0.1, high], [0, hit]) : keys<V>(q, [0, hit], [0.12, [74, -214]], [0.3, hit], [end, base.hammer]), tilt: q < 0 ? keys(q, [w, 0], [-0.1, -0.35], [0, 0]) : 0, bob: q < 0 ? keys(q, [w, 0], [-0.1, -5], [0, 10]) : keys(q, [0, 10], [end, 0]), air: q < 0 ? 0.6 : -0.7 * (1 - clamp01(q / end)), toll: q > 0 ? Math.sin(q * 18) * 0.25 * (1 - q / end) : 0, heat: 1.4 };
    }
    default: return base;
  }
}
