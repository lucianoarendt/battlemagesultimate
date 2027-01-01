import { type BaronState, FOES, LAWN, type MatchState, type Summon, secs } from '@bm/sim';
import { BAR, BAR_POSES, type BarPose, LIGHTS, barIdle, barMix, barWalk } from './barao.ts';
import { type V, clamp01 } from './mor.ts';

/** O Barão na primeira parte: a pose sai do que ele está fazendo agora, e cada golpe, da parte do corpo que o solta. */
export const BARON_SCALE = 1.5;
const T = 30;
export function baronPose(sm: Summon, time: number, s: MatchState): BarPose {
  const e = sm.e!, l = s.story?.lawn, b: BaronState | undefined = l?.baron, t = time / T, dir: 1 | -1 = Math.cos(sm.f) >= 0 ? 1 : -1, near = b && b.to >= 0 ? b.to : -1;
  const lights = l?.stage === 'metade' || l?.stage === 'roda' ? [1, 1, 1, 1, 1].map((v, i) => v + (l.stage === 'roda' ? 0 : 0.6 * Math.sin(t * 9 + i * 1.2))) : LIGHTS.map((_, i) => (b?.lent.includes(i) ? 0.25 : 0.55) + (i === near ? (b!.mode === 'engata' ? 0.9 + 0.3 * Math.sin(t * 10) : b!.mode === 'preso' ? -0.5 : 0.4 * Math.sin(t * 6)) : 0)).map((v) => Math.max(0, v));
  const rage = b?.rage ? 0.25 : 0, base: BarPose = { ...BAR, lights, heat: 0.8 + rage };
  if (!b || l?.stage === 'roda') return { ...barIdle(t, dir, { ...base, shears: null, hat: 0 }), look: 0, nod: 0.05, right: [-17, -31], left: [17, -31], rh: 'aberta', lh: 'aberta', heat: 1.1 };
  if (b.mode === 'espera') return BAR_POSES.apara(t, 1, { ...base, hat: 2, heat: 0.4 });
  if (l?.stage === 'metade') { const p = BAR_POSES.abre(t, dir, base); return { ...p, open: true, heat: 1.5, lid: 1, hip: [Math.sin(t * 50) * 0.7, 2], lean: 0 }; }
  const idle = barIdle(t, dir, base);
  if (b.daze > 0) return { ...idle, hip: [Math.sin(t * 46) * 0.8, 4], lean: dir * 0.24, nod: dir * 0.24, left: [dir > 0 ? 8 : 4, -50], lh: 'solta', right: [-14, -20], shears: { a: 2.2, open: 0.1 }, open: b.mode === 'preso', heat: 0.5 };
  const held = b.mode === 'preso' || b.mode === 'solta', hose: V = [dir * 15, 1];
  // De pé: preso, de peito aberto e puxando a mangueira que não entra; engatado, com ela no chão; andando, pelo cascalho.
  const stance: BarPose = held ? { ...idle, open: true, heat: 1.25, hip: [Math.sin(t * 30) * 0.4, 2], lean: -dir * 0.1, right: [-17, -33 + Math.sin(t * 7)], left: [16, -30 + Math.sin(t * 9)], hose: 'mao', lh: 'punho', lid: 0.25 + 0.15 * Math.sin(t * 12) } : b.mode === 'engata' ? { ...idle, hose, heat: 1.05 } : e.go && b.mode === 'anda' ? barWalk(t, t * (b.rage ? 1.7 : 1.45), dir, { ...base, hose: null }, Math.sin(sm.f) < -0.8) : { ...idle, hose: null, look: near >= 0 ? (LAWN.sockets[near]!.x > sm.x + 30 ? 1 : LAWN.sockets[near]!.x < sm.x - 30 ? -1 : 0) : dir };
  const act = e.act >= 0 ? FOES['barao']!.attacks[e.act] : undefined; if (!act) return stance;
  const wind = secs(act.windup), total = secs((act.hold ?? 0.55) + act.after), q = e.wind > 0 ? -e.wind / wind : clamp01(1 - e.after / total), sway = (time % 1) / total, k = e.wind > 0 ? q : q + sway, out = (p: BarPose, from = 0.72): BarPose => (k > from ? barMix(p, stance, (k - from) / (1 - from)) : p), up = clamp01(1 + k); // 0 a 1 enquanto arma
  switch (act.anim) {
    case 'fogo': { const load: BarPose = { ...stance, open: true, right: [-16, -44], left: [16, -44], rh: 'punho', lh: 'punho', lean: -dir * 0.16, hip: [-dir * 2, 2], heat: 1.3, lid: 0.5, shears: { a: -2.2, open: 0 } }; return k < 0 ? barMix(stance, load, up * 1.6) : out({ ...load, lean: dir * 0.2, hip: [dir * 2, 3], heat: 1.5, lid: 1, right: [-19, -33], left: [19, -33] }); }
    case 'geada': { const load: BarPose = { ...stance, left: [18, -60], lh: 'aberta', la: -Math.PI / 2, lean: -dir * 0.06, lights: lights.map((v, i) => (i === 1 ? 1.8 : v)) }; return k < 0 ? barMix(stance, load, up * 1.8) : out({ ...load, left: [24, -38 + Math.sin(t * 8)], la: 0.3, lean: 0.08 }); }
    case 'raios': { const load: BarPose = { ...stance, right: [-10, -64], shears: { a: -Math.PI / 2, open: 0.3 + 0.7 * up }, left: [13, -28], lights: lights.map((v, i) => (i === 2 ? 1.8 : v)) }; return k < 0 ? barMix(stance, load, up * 1.8) : out({ ...load, hip: [Math.sin(t * 40) * 0.6, 2], shears: { a: -Math.PI / 2, open: 1 } }); }
    case 'corrente': { const load: BarPose = { ...stance, left: [17, -46], lh: 'punho', lean: dir * 0.04, look: 1, lights: lights.map((v, i) => (i === 3 ? 1.8 : v)) }; return k < 0 ? barMix(stance, load, up * 1.8) : out(load); }
    case 'cartas': { const load: BarPose = { ...stance, left: [1, -38], lh: 'punho', lean: dir * 0.14, nod: dir * 0.12, lights: lights.map((v, i) => (i === 4 ? 1.8 : v)) }; return k < 0 ? barMix(stance, load, up * 1.8) : out({ ...load, left: [24, -46], lh: 'aberta', la: -0.4, lean: -0.06, nod: 0 }); }
    case 'estocada': { const a = sm.f, far = (d: number): V => [Math.cos(a) * d + (dir > 0 ? -6 : 0), -38 + Math.sin(a) * d * 0.8], load: BarPose = { ...stance, right: [dir > 0 ? -18 : 4, -36], rh: 'punho', shears: { a, open: 0 }, twist: dir > 0 ? -0.6 : 0.4, lean: -dir * 0.18, hip: [-dir * 3, 5] }, hit: BarPose = { ...load, right: far(26), twist: dir > 0 ? 1 : 0.2, lean: dir * 0.3, hip: [dir * 4, 6], feet: [[dir > 0 ? -10 : -12, 0], [dir > 0 ? 12 : 10, 0]], wind: -dir * 2 }; if (k < 0) return barMix(stance, load, up * 1.5); const z = e.after > total - secs(0.5); return z ? { ...load, hip: [load.hip[0] + Math.sin(t * 60) * 0.5, 6] } : out(hit, 0.85); }
    case 'descarga': { const load: BarPose = { ...stance, open: true, hip: [0, 9], lean: dir * 0.3, nod: dir * 0.2, right: [-9, -24], left: [9, -24], heat: 1 + 0.5 * up, lid: up * 0.6, shears: { a: 2.4, open: 0 } }; return k < 0 ? barMix(stance, load, up * 1.4) : out({ ...load, hip: [Math.sin(t * 60) * 0.8, -1], lean: -dir * 0.14, nod: -dir * 0.24, right: [-20, -46], left: [20, -46], rh: 'punho', lh: 'aberta', lid: 1, heat: 1.5, wind: Math.sin(t * 30) * 2 }); }
    default: return stance;
  }
}
/** O relógio de bolso que ele balança para prender no lugar, e a cinza da cartola quando ela cospe fagulha. Mede em pontos do desenho. */
export function baronExtras(g: CanvasRenderingContext2D, sm: Summon, time: number, hand: V): void {
  const act = sm.e!.act >= 0 ? FOES['barao']!.attacks[sm.e!.act] : undefined; if (act?.anim !== 'corrente') return; const a = Math.sin(time * 0.3) * 0.9, x = hand[0] + Math.sin(a) * 17, y = hand[1] + Math.cos(a) * 17;
  g.strokeStyle = '#0b080d'; g.lineWidth = 2; g.beginPath(); g.moveTo(...hand); g.lineTo(x, y); g.stroke(); g.strokeStyle = '#e8b84a'; g.lineWidth = 1; g.stroke(); for (const [r, c] of [[6, '#0b080d'], [5, '#e8b84a'], [3.6, '#fff8e2']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.strokeStyle = '#5a2016'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(time * 0.9) * 3, y + Math.sin(time * 0.9) * 3); g.stroke();
}
