import { POSTERS } from '../render/assets.ts';
import { type Cine, clamp01, rnd } from '../ui/cine.ts';
import { zoom } from './cripta-cenas.ts';
import { shade } from './mor-cenas.ts';

/** Ferramentas das cenas das Ruínas de Gelo. */
export type Pt = readonly [number, number];
export function hall(s: Cine, x: number, dark = 0): void { s.layer('gelo_sala', x); if (dark) shade(s, dark); }
export function poly(s: Cine, pts: readonly Pt[], c: string, a = 1): void { const { g } = s; g.save(); g.globalAlpha *= a; g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); g.restore(); }
export function prop(s: Cine, id: string, f: number, x: number, y: number, o: Parameters<Cine['sprite']>[5] = {}): void { s.sprite('posters', POSTERS[id], f, x, y, o); }
/** Um close de mão segurando algo: a mão, o que ela segura e, por cima, os dedos (o cartaz `<id>_dedos`). `thing` tem de passar pela palma. */
export function held(s: Cine, id: string, f: number, x: number, y: number, o: Parameters<Cine['sprite']>[5], thing: () => void): void { prop(s, id, f, x, y, o); thing(); prop(s, `${id}_dedos`, f, x, y, o); }
/** Cacos de gelo que voam e caem, `k` segundos depois do estouro. */
export function shards(s: Cine, x: number, y: number, k: number, n = 40, force = 260, size = 9): void {
  if (k < 0 || k > 1.6) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * rnd(i + 3), v = force * (0.35 + rnd(i + 20)), px = x + Math.cos(a) * v * k, py = y + Math.sin(a) * v * k + 330 * k * k, r = size * (0.4 + rnd(i + 9)) * (1 - k / 2), t = k * 9 * (rnd(i) - 0.5) + i;
    poly(s, [[px + Math.cos(t) * r, py + Math.sin(t) * r], [px + Math.cos(t + 2) * r * 0.7, py + Math.sin(t + 2) * r * 0.7], [px + Math.cos(t + 4) * r, py + Math.sin(t + 4) * r]], i % 3 ? '#a8def2' : '#ffffff', clamp01(1.6 - k));
  }
}
/** Aproxima a câmera sem deixar a borda do cenário aparecer. */
export function look(s: Cine, x: number, y: number, k: number, draw: () => void): void { const w = s.W / (2 * k), h = s.H / (2 * k), at = (v: number, r: number, full: number): number => (k < 1 ? full / 2 : Math.max(r, Math.min(full - r, v))); zoom(s, at(x, w, s.W), at(y, h, s.H), k, draw); }
/** Rachaduras que correm de um ponto pelo chão. `k` de 0 a 1. */
export function cracks(s: Cine, x: number, y: number, k: number, len: number, n = 11, flat = 0.3): void {
  if (k <= 0) return;
  for (const [drop, size, c] of [[1.5, 3, '#1f4a74'], [0, 2, '#ecfcff']] as const) for (let i = 0; i < n; i++) {
    let px = x, py = y; const a = (i / n) * 6.28 + 0.2, own = len * (0.55 + rnd(i + 70) * 0.45);
    for (let q = 0; q < (own * k) / 2.4; q++) { const bend = (rnd(i * 60 + Math.floor(q / 6)) - 0.5) * 1.5; px += Math.cos(a + bend) * 2.4; py += Math.sin(a + bend) * 2.4 * flat; s.dot(px, py + drop, size, c); }
  }
}
/** Buraco cortado no lago: a beirada branca, a parede do fundo e a água escura. */
export function cut(s: Cine, x: number, y: number, w: number, d: number): void {
  const l = x - w / 2, r = x + w / 2, sk = d * 0.55, b = y + d;
  poly(s, [[l - 4, y - 3], [r + 4, y - 3], [r + sk + 6, b + 4], [l - sk - 6, b + 4]], '#ecfbff'); poly(s, [[l, y], [r, y], [r + sk, b], [l - sk, b]], '#061226'); poly(s, [[l, y], [r, y], [r + sk * 0.36, y + d * 0.36], [l - sk * 0.36, y + d * 0.36]], '#3f86b8'); poly(s, [[l, y], [r, y], [r + 2, y + 3], [l - 2, y + 3]], '#a8def2');
}
/** Aros na água parada. */
export function ripple(s: Cine, x: number, y: number, q: number, r: number): void { if (q <= 0 || q >= 1) return; const { g } = s; g.save(); g.strokeStyle = '#e8fbff'; g.lineWidth = 2; for (const lag of [0, 0.2]) if (q > lag) { g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(x, y, (q - lag) * r, (q - lag) * r * 0.2, 0, 0, 7); g.stroke(); } g.restore(); }
/** Neve com relógio próprio: `t` parado deixa cada floco suspenso onde estava. */
export function flakes(s: Cine, t: number, n: number, o: { wind?: number; soot?: number; size?: number } = {}): void {
  const { wind = 0, soot = 0, size = 1 } = o;
  for (let i = 0; i < n; i++) { const v = 0.07 + rnd(i) * 0.09, q = (((t * v + rnd(i + 5)) % 1) + 1) % 1, w = s.W + 80, x = (((rnd(i + 60) * w + t * wind * (0.6 + rnd(i + 2)) + Math.sin(t * 0.8 + i) * 14) % w) + w) % w - 40, dark = rnd(i + 31) < soot; s.dot(x, q * s.H, (2 + rnd(i) * 3.4) * size, dark ? (i % 2 ? '#5c5660' : '#7c767e') : '#ffffff', 0.9 * Math.min(1, q * 8, (1 - q) * 8)); }
}
/** O manto azul da Nívea nos ombros de quem estiver em (x, y), no tamanho de jogo vezes `k`. */
export function cloak(s: Cine, x: number, y: number, k: number, sway: number): void {
  const { g } = s; g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(k, k);
  poly(s, [[-9, -27], [9, -27], [13, -9 + sway], [15 + sway * 2, -3], [-15 + sway * 2, -3], [-13, -9]], '#143250'); poly(s, [[-8, -26], [8, -26], [12, -9 + sway], [13 + sway * 2, -5], [-13 + sway * 2, -5], [-12, -9]], '#3565b5'); poly(s, [[-8, -26], [-2, -26], [-5, -5], [-13 + sway * 2, -5], [-12, -9]], '#5a93dc');
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#d8e6f2' : '#ffffff'; g.fillRect(-9 + i * 3, -29 + (i % 2), 4, 5); } for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#d8e6f2' : '#ffffff'; g.fillRect(-14 + i * 3 + sway * 2, -6 + (i % 2), 4, 4); } g.restore();
}
