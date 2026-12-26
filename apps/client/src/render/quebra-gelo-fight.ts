import { type MatchState, type Summon, aground, foeClock } from '@bm/sim';
import { type V, clamp01, keys, mixv } from './mor.ts';
import { type ShipPose, shipIdle, shipRoar, shipStuck } from './quebra-gelo.ts';

/** A pose do Quebra-Gelo na luta sai só do estado: cada golpe do casco coincide com o aviso no chão. */
const T = 30, SWINGS = { from: 0.6, step: 0.09, n: 12, turn: 0.52, r: 205 };
const ray = (a: number, d: number, y = -18): V => [Math.cos(a) * d, y + Math.sin(a) * d];
export function shipPose(sm: Summon, time: number, s: MatchState): ShipPose {
  const e = sm.e!, t = time / T, flip = Math.cos(sm.f) < 0, local = (q: number): number => (flip ? Math.PI - q : q), a = local(sm.f), last = e.phase > 2, rips = last ? 2 : (e.strands ?? 0) > 0 ? 1 : 0;
  const fixed = { rips, ice: last ? 1 : 0, ...(last ? { keel: 14 } : {}) } as const;
  if (aground(sm)) return { ...shipStuck(t), rips: rips || 1 };
  if (e.inv > 0 && e.phase > 1) return { ...shipRoar(t, 0.4 + (t * 0.6) % 0.4), ...fixed };
  const clock = foeClock(sm), base: ShipPose = { ...shipIdle(t, e.go && !clock ? 1 : 0), ...fixed, eyes: e.phase > 1 ? 2 : 1, ...(last ? { open: 0.75 + 0.15 * Math.sin(t * 3), heat: 1.1, smoke: 0.9 } : {}) };
  if (!clock) return base;
  const { act, t: q, total: end } = clock, w = -act.windup, hot: ShipPose = { ...base, eyes: 2 }, aim = Math.max(-1.3, Math.min(1.3, a > Math.PI ? a - 2 * Math.PI : a));
  switch (act.anim) {
    // Recua, ergue a proa, morde o ar e se atira pela faixa.
    case 'proa': {
      const run = q > 0.8 && q < 1.95; return { ...hot, roll: keys(q, [w, 0], [0, -0.2], [0.7, -0.24], [0.86, 0.1], [1.9, 0.04], [2.1, 0.09], [end, 0]), bob: keys(q, [w, 0], [0, -12], [0.7, -15], [0.88, 7], [end, 0]) + (run ? Math.sin(t * 34) * 2 : 0), jaw: run ? 0.5 + 0.5 * Math.sin(t * 24) : keys(q, [w, 0.1], [0, 0.9], [0.8, 1], [1.95, 0.3], [end, 0.1]), prop: t * (q > 0 ? 30 : 12), smoke: 1.3, heat: 1.2, boom: keys(q, [w, -0.7], [0, -1.2], [0.9, -0.3], [end, -0.7]), swing: run ? 0.7 : 0 };
    }
    // A âncora sai da verga, gira em volta do casco e é largada em cima do alvo.
    case 'ancora': {
      const { from, step, n, turn, r } = SWINGS, i = (q - from) / step, z = s.zones.find((x) => x.s === 'ship_anchor'), first = -turn * (n - 1) / 2;
      const spin = (k: number): V => { const b = local(sm.f + first + turn * k); return [Math.cos(b) * r, -20 + Math.sin(b) * r]; }, hang: V = [72, -96];
      const drop: V | null = z ? [(z.x - sm.x) * (flip ? -1 : 1), z.y - sm.y - 46] : null, over = from + step * n; let at: V;
      if (q < from) at = mixv(hang, spin(0), clamp01((q - w) / (from - w)) ** 2); else if (q < over || !drop) at = q < over + 0.1 ? spin(Math.min(n - 1, i)) : mixv(spin(n - 1), hang, clamp01((q - over) / Math.max(0.1, end - over)));
      else { const k = clamp01((q - over) / 0.42); at = [spin(n - 1)[0] + (drop[0] - spin(n - 1)[0]) * k, spin(n - 1)[1] + (drop[1] - spin(n - 1)[1]) * k - Math.sin(k * Math.PI) * 120]; }
      return { ...hot, anchor: at, boom: Math.atan2(at[1] + 58, Math.abs(at[0] - 22) + 40) * 0.5 - 0.5, roll: Math.max(-0.1, Math.min(0.1, at[0] / 1800)), bob: Math.sin(q * 9) * 3, smoke: 1 };
    }
    // O canhão recua, dispara a corrente até o fim da linha e a recolhe.
    case 'arpao': {
      const from: V = [96, -70], far = ray(a, 436); return { ...hot, aim, kick: keys(q, [w, 0], [0, 0.5], [0.66, 0.7], [0.72, 1], [end, 0]), harpoon: q < 0.62 ? null : keys<V>(q, [0.62, from], [0.72, far], [0.86, far], [end - 0.1, from]), roll: keys(q, [w, 0], [0, 0.04], [0.7, 0.03], [0.76, -0.1], [end, 0]) };
    }
    // Tudo o que é válvula abre de uma vez.
    case 'descarga': { const k = keys(q, [w, 0], [0, 0.6], [0.7, 1], [0.8, 0], [end, 0]); return { ...hot, bob: Math.sin(t * 60) * 2.5 * k - k * 5, whistle: k, open: q > 0.65 ? keys(q, [0.65, 0.2], [0.75, 1], [end, base.open]) : base.open, heat: 0.8 + k * 0.7, smoke: 0.6 + k, jaw: q > 0.68 ? keys(q, [0.68, 0], [0.78, 1], [end, 0.1]) : 0 }; }
    // As duas chaminés entopem e cospem fuligem para o alto.
    case 'fumaca': { const pump = q > 0 && q < 1.7 ? Math.abs(Math.sin(q * 11)) : 0; return { ...hot, smoke: q < 0 ? 0.1 : 1.2 + pump, bob: pump * 5, roll: keys(q, [w, 0], [0, 0.07], [0.3, -0.05], [1.6, -0.03], [end, 0]), heat: 0.9 + pump * 0.4 }; }
    // A popa sobe, a hélice puxa a água toda e depois devolve.
    case 'helice': { const k = keys(q, [w, 0], [0.4, 1], [2.45, 1], [2.55, 0], [end, 0]); return { ...hot, roll: 0.17 * k + (q > 2.5 ? keys(q, [2.5, 0.1], [2.62, -0.12], [end, 0]) : 0), lift: k, prop: t * (8 + k * 34), bob: k * 4 + Math.sin(t * 50) * k * 1.5, smoke: 1 + k * 0.4, jaw: 0.3 * k }; }
    // Preso no gelo, ele abre a barriga.
    case 'fornalha': { const k = keys(q, [w, 0.2], [-0.08, 0], [0.04, 1], [end, 0.7]); return { ...hot, open: k, heat: q < 0 ? 0.7 + (q - w) * 1.4 : 1.6 - q * 0.5, bob: q < 0 ? Math.sin(t * 60) * 2 : keys(q, [0, -9], [0.2, 4], [end, 0]), jaw: keys(q, [w, 0], [0, 0.9], [end, 0.1]), smoke: 1.4 }; }
    case 'apito': return { ...shipRoar(t, clamp01((q - w) / (end - w))), ...fixed };
    default: return base;
  }
}
