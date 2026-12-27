import { type MageId, type MatchState, TICK_RATE, ZONES, secs, spec, stilled } from '@bm/sim';
import { calm } from '../settings.ts';
import type { Assets } from './assets.ts';
import type { Camera } from './camera.ts';
import { type Shot, drawMage } from './mage-view.ts';

/** O tempo da Crona: os futuros da Miragem, o relógio da última badalada e o mundo parado. */
type G = CanvasRenderingContext2D;
const GOLD = '#ffdd7a', PALE = '#fff7cf', VIOLET = '#d59bff', DEEP = '#43286e', TAU = Math.PI * 2, SQUASH = 0.88, NOON = -Math.PI / 2;
/** Segundos em que os três futuros ainda se separam. Nesse tempo ela também aparece meio apagada. */
export const SPLIT = 0.8;
const pick = (i: number, k = 1): number => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Fração do tick para desenhar o que é deste dono: o que está parado não oscila entre dois quadros. */
export const fracOf = (s: MatchState, owner: number, frac: number): number => (stilled(s, owner) ? 0 : frac);
/** Este mago está com futuros abertos? Então ele e as cópias se desenham igual. */
export const dividing = (s: MatchState, i: number): boolean => s.sums.some((sm) => sm.s === 'mirage' && sm.o === i);

/**
 * Um futuro possível: contorno que oscila, um passo adiantado e um atrasado, e um mostrador nos pés.
 * Vale igual para a Crona e para as cópias; `seed` só muda a fase, para não entregar quem é quem.
 */
export function drawFuture(g: G, assets: Assets, kind: MageId, shot: Shot, x: number, y: number, clock: number, seed: number, alpha: number): void {
  const t = clock + pick(seed) * 9, wave = Math.sin(t * 5), slow = calm(), side = shot.flip ? -1 : 1;
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(1, 0.5); g.globalAlpha = 0.5 * alpha; g.strokeStyle = GOLD; g.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = i % 3 ? 20 : 17; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * 23, Math.sin(a) * 23); g.stroke(); }
  for (const [v, len] of [[2.6, 18], [0.5, 12]] as const) { const a = t * v; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * len, Math.sin(a) * len); g.stroke(); } // ponteiros correndo sob os pés
  g.restore();
  const gap = slow ? 5 : 6 + wave * 3;
  drawMage(g, assets, kind, shot, x - side * gap, y, 0.3 * alpha, { color: VIOLET, k: 0.9 }); // o instante de antes
  drawMage(g, assets, kind, shot, x + side * gap, y, 0.22 * alpha, { color: GOLD, k: 0.9 }); // e o de depois
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) drawMage(g, assets, kind, shot, x + dx, y + dy, 0.8 * alpha, { color: wave > 0 ? GOLD : VIOLET, k: 1 });
  drawMage(g, assets, kind, shot, x, y, alpha, { color: VIOLET, k: 0.16 });
}

/** O segundo relógio, sob quem a última badalada vai pegar: as horas acendem e os ponteiros se fecham no 12. */
export function drawChime(g: G, s: MatchState, frac: number, mine: (o: number) => boolean): void {
  for (const z of s.zones) {
    const sp = spec(ZONES, z.s); if (!sp.halts || z.t <= 0) continue;
    const k = Math.min(1, (z.t + fracOf(s, z.o, frac)) / secs(sp.delay)), r = sp.radius, c = mine(z.o) ? GOLD : '#ff8a6a';
    g.save(); g.translate(Math.round(z.x), Math.round(z.y)); g.scale(1, SQUASH); g.lineCap = 'butt';
    for (let i = 0; i < 12; i++) { const a = NOON + ((i + 1) / 12) * TAU, on = k * 12 > i; g.globalAlpha = on ? 0.95 : 0.3; g.strokeStyle = on ? c : '#ffffff'; g.lineWidth = i % 3 === 2 ? 5 : 3; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84); g.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96); g.stroke(); }
    for (const [a, len, w] of [[NOON + k * TAU, 0.78, 4], [NOON - (1 - k) * (Math.PI / 2), 0.5, 6]] as const) for (const [q, col] of [[w + 3, '#1c1030'], [w, c]] as const) { g.globalAlpha = 0.85; g.strokeStyle = col; g.lineWidth = q; g.beginPath(); g.moveTo(-Math.cos(a) * 10, -Math.sin(a) * 10); g.lineTo(Math.cos(a) * r * len, Math.sin(a) * r * len); g.stroke(); }
    g.restore(); g.globalAlpha = 1;
  }
}

/** Força do véu cinza, de 0 a 1: entra em 0,2 s e vai embora de estalo. */
export function haltLevel(s: MatchState, frac: number): number {
  const h = s.halt; return h ? Math.min(1, (s.tick - h.at + frac) / 6) : 0;
}
/** Tira a cor da arena inteira. Quem não parou é desenhado de novo, por cima e colorido. */
export function drainWorld(g: G, cam: Camera, k: number): void {
  g.save(); g.fillStyle = '#808080'; g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.92 * k; g.fillRect(0, 0, cam.w, cam.h);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = '#a79cc8'; g.globalAlpha = 0.55 * k; g.fillRect(0, 0, cam.w, cam.h); g.restore();
}

/** Por cima do véu: o tempo que falta em volta de quem parou, as marcas dos golpes guardados e as horas na borda da tela. */
export function drawHalt(g: G, s: MatchState, frac: number, cam: Camera, viewer: 0 | 1 | null): void {
  const h = s.halt; if (!h) return;
  const total = secs(spec(ZONES, h.s).halts!), left = Math.max(0, (h.t - frac) / total), held = ([0, 1] as const).filter((i) => stilled(s, i)), ring = held.length ? held : [h.o];
  for (const i of ring) {
    const m = s.mages[i]; if (m.ghost) continue;
    g.save(); g.translate(Math.round(m.x), Math.round(m.y)); g.scale(1, 0.6);
    for (let q = 0; q < 12; q++) { const a = NOON + ((q + 0.5) / 12) * TAU, on = left * 12 > q; g.globalAlpha = on ? 1 : 0.25; for (const [w, c] of [[7, '#1c1030'], [4, on ? GOLD : '#8d86a4']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 40, a - 0.19, a + 0.19); g.stroke(); } }
    g.restore();
  }
  for (const i of held) {
    const m = s.mages[i], p = h.pile[i]; if (m.ghost) continue;
    for (let q = 0; q < Math.min(p.n, 16); q++) { // cada golpe fica cravado, à espera
      const a = pick(q, 3) * TAU, x = m.x + (pick(q, 4) - 0.5) * 24, y = m.y - 12 - pick(q, 5) * 34, c = Math.cos(a) * 9, d = Math.sin(a) * 9;
      for (const [w, col] of [[5, DEEP], [2, PALE]] as const) { g.globalAlpha = 0.95; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(Math.round(x - c), Math.round(y - d)); g.lineTo(Math.round(x + c), Math.round(y + d)); g.stroke(); }
    }
    if (p.n) { const x = Math.round(m.x), y = Math.round(m.y) - 88, text = String(Math.round(p.dmg)); g.globalAlpha = 1; g.font = '20px BattleMages'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#140b12'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]] as const) g.fillText(text, x + dx, y + dy); g.fillStyle = GOLD; g.fillText(text, x, y); }
  }
  // A moldura diz ao jogador parado que isto é a magia, e não um travamento: as horas continuam a contar.
  const frozen = viewer !== null && stilled(s, viewer), n = 60, W = cam.w, H = cam.h, per = 2 * (W + H);
  g.fillStyle = frozen ? '#efe6ff' : GOLD;
  for (let q = 0; q < n; q++) {
    const d = (((q / n) * per + W / 2) % per), len = q % 5 ? 5 : 11, wide = q % 5 ? 2 : 4; g.globalAlpha = q / n < left ? 0.9 : 0.18;
    const [x, y, w, k] = d < W ? [d, 0, wide, len] : d < W + H ? [W - len, d - W, len, wide] : d < 2 * W + H ? [2 * W + H - d, H - len, wide, len] : [0, per - d, len, wide];
    g.fillRect(Math.round(cam.ox + x), Math.round(cam.oy + y), w, k);
  }
  g.globalAlpha = 1;
}
/** Segundos desde que uma cópia nasceu. */
export const ageOf = (t: number, life: number): number => (secs(life) - t) / TICK_RATE;
