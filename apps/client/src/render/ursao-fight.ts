import { type MatchState, type Summon, bending, embrace, foeClock, secs, spec, ZONES } from '@bm/sim';
import { type Sheet, type V, clamp01, keys, mix } from './mor.ts';
import { SHOULDER, type UrsArm, type UrsPose, drawUrsArm, ursIdle, ursOpen } from './ursao.ts';

/** O Ursão na luta. O corpo é a marionete de sempre, sem os braços: eles dão a volta na arena e são a parede dela. */
const T = 30, /** Do pesponto ao meio da manga. */ OUT = 31, DEAD = 0.9;
const walks = (s: MatchState): boolean => { const h = s.story?.hug; return !!h && (h.chase > 0 || h.part === 3); };

export function ursaoPose(sm: Summon, time: number, s: MatchState): UrsPose {
  const e = sm.e!, h = s.story?.hug, t = time / T, clock = foeClock(sm), base = ursIdle(t); if (!h) return base;
  if (h.part === 3) return { ...ursOpen(t), eyes: 1, smile: 0, heat: 0, spent: true, stand: 1, step: t * 4, bob: Math.abs(Math.sin(t * 4)) * -4, lean: Math.sin(t * 4) * 0.05 };
  const late = h.part === 2, tight = clamp01(h.w / 4), pose: UrsPose = { ...base, spent: late, smile: late ? 1 : 0, heat: 0.55 + tight * 0.7 + Math.sin(t * 5) * 0.08, open: h.open > 0 ? 1 : 0, tilt: base.tilt * (1 - tight) };
  if (h.chase > 0) return { ...ursOpen(t), spent: true, smile: 2, heat: 0.7, open: 1, stand: 1, step: t * 7, bob: Math.abs(Math.sin(t * 7)) * -6, lean: Math.sin(t * 7) * 0.07 };
  if (e.inv > 0) { const k = 1 - e.inv / T / 3; return { ...pose, open: 1, heat: 1.5 - k, bob: Math.sin(t * 46) * 3 * (1 - k), nod: keys(k, [0, -14], [0.6, -10], [1, 0]), smile: k < 0.5 ? 0 : 1 }; }
  if (h.open > 0) return { ...pose, nod: 10 + Math.sin(t * 8) * 3, tilt: Math.sin(t * 3) * 0.1, eyes: 0, smile: 1, heat: 1.2 };
  // Quanto mais ele aperta, mais se curva; no fim a cabeça fica ao alcance do Beijo.
  const low: UrsPose = { ...pose, nod: pose.nod + (late ? 46 : 10) * tight, bob: tight * 8 }; if (bending(s)) Object.assign(low, { smile: 2, tilt: Math.sin(t * 6) * 0.04 });
  if (!clock) return low;
  const { act, t: q, total: end } = clock, w = -act.windup, k = keys(q, [w, 0], [0, 1], [end - 0.4, 1], [end, 0]);
  switch (act.anim) {
    case 'palmada': return { ...low, lean: Math.cos(aimOf(s, sm)) * 0.1 * k, nod: low.nod + keys(q, [w, 0], [DEAD, -8], [DEAD + 0.08, 14], [end, 0]) };
    case 'cafune': return { ...low, tilt: Math.cos(aimOf(s, sm)) * 0.16 * k, nod: low.nod + 8 * k };
    case 'sacode': return { ...low, lean: Math.sin(t * 34) * 0.05 * k, bob: low.bob + Math.sin(t * 50) * 4 * k };
    case 'suspira': return { ...low, smile: q > 0.1 && q < end - 0.3 ? 3 : low.smile, nod: low.nod + keys(q, [w, 0], [0, -20], [0.9, 16], [end, 0]), bob: low.bob + keys(q, [w, 0], [0, -8], [0.9, 6], [end, 0]) };
    case 'brasas': return { ...low, open: k, heat: 1 + k * 0.5, bob: low.bob + keys(q, [w, 0], [0, -6], [0.3, 5], [end, 0]) };
    default: return low;
  }
}
/** Para que lado está a área que ele acabou de soltar. */
const aimOf = (s: MatchState, sm: Summon): number => { const z = s.zones.find((x) => x.s === 'palmada' || x.s === 'cafune'); return z && z.x < sm.x ? Math.PI : 0; };
/** Os braços só ficam na parede enquanto ele está sentado no lugar dele. */
export const armsOut = (s: MatchState): boolean => !!s.story?.hug && !walks(s);

/** A pata que saiu da parede para bater ou riscar, em pontos do mapa. */
interface Reach { side: 1 | -1; x: number; y: number; lift: number; claws: boolean }
function reach(s: MatchState, sm: Summon, frac: number): Reach | null {
  const act = foeClock(sm); if (!act || (act.act.anim !== 'palmada' && act.act.anim !== 'cafune')) return null;
  let best: Reach | null = null, soon = 99;
  for (const z of s.zones) {
    if (z.s !== 'palmada' && z.s !== 'cafune') continue; const sp = spec(ZONES, z.s), left = secs(sp.delay) - z.t - frac, side = z.x < sm.x ? -1 : 1; if (left < -9 || left > soon) continue;
    if (z.s === 'palmada') { soon = left; best = { side, x: z.x, y: z.y, lift: left > 5 ? 118 + Math.sin(left) * 3 : Math.max(0, left) * 22, claws: false }; } else if (left < 12) { soon = left; best = { side, x: z.x, y: z.y + (sp.length ?? 0) * clamp01(1 - (left + 7) / 13), lift: 18, claws: true }; }
  }
  return best;
}
/** Os antebraços, por fora do pesponto: descem pelos lados e se encontram embaixo. Vai por baixo de todos. */
export function drawHugArms(g: CanvasRenderingContext2D, sheet: Sheet, s: MatchState, sm: Summon, frac: number): void {
  const a = embrace(s); if (!a || !armsOut(s)) return;
  const off = reach(s, sm, frac), side = a.half + OUT, foot = a.bottom - sm.y + OUT, shut = clamp01((s.story!.hug!.w - 1) / 1.6), t = s.tick / T;
  g.save(); g.translate(Math.round(sm.x), Math.round(sm.y));
  for (const q of [-1, 1] as const) { if (off?.side === q) continue; const w = side + Math.sin(t * 1.9) * 2, end = mix(side * 0.42, 48, shut), arm: UrsArm = { via: [[q * Math.min(w, 190), -150], [q * w, -20], [q * w, foot * 0.4], [q * w, foot - 70], [q * (w - 46), foot]], hand: [q * end, foot] }; drawUrsArm(g, sheet, arm, q); }
  g.restore();
}
/** O braço que saiu da parede: passa por cima da arena e desce onde o aviso está. */
export function drawHugReach(g: CanvasRenderingContext2D, sheet: Sheet, s: MatchState, sm: Summon, frac: number): { y: number; draw: () => void } | null {
  const r = reach(s, sm, frac); if (!r) return null; const x = r.x - sm.x, y = r.y - sm.y, from: V = [SHOULDER[0] * r.side, SHOULDER[1]];
  return { y: r.y + 2, draw: () => { g.save(); if (r.lift > 6) { g.globalAlpha = 0.35; g.fillStyle = '#1c0a1a'; g.beginPath(); g.ellipse(r.x, r.y, 40, 20, 0, 0, 7); g.fill(); g.globalAlpha = 1; } g.translate(Math.round(sm.x), Math.round(sm.y)); drawUrsArm(g, sheet, { via: [[mix(from[0], x, 0.55) + r.side * 60, mix(from[1], y, 0.45) - 40]], hand: [x, y], paw: r.claws ? 'garras' : 'pata', lift: r.lift }, r.side, from); g.restore(); } };
}
