import type { MageId } from '@bm/sim';
import { sfx } from '../audio/sfx.ts';
import { arcOf } from '../render/dinamo.ts';
import type { V } from '../render/mor.ts';
import { type Cine, PAN_H, clamp01, mixn, rnd, span } from '../ui/cine.ts';
import { shade, shadow } from './mor-cenas.ts';
import { prop } from './neve.ts';

/** Ferramentas das cenas da Torre dos Raios. */
export const YELLOW = ['#ffffff', '#fffde0', '#ffe95e', '#8a5cff'] as const, BLUE = ['#ffffff', '#c8f4ff', '#6fd0ff', '#3a6ad8'] as const;
export const clap = (): void => { sfx('thunder'); sfx('zap'); };
export function skyline(s: Cine, x: number, dy = 0): void { s.layer('torre_ceu', x, PAN_H - s.H + dy); }
export function street(s: Cine, x: number, dark = 0): void { skyline(s, x * 0.4); s.layer('torre', x * 0.8 + 20, 30); s.layer('torre_rua', x); if (dark) shade(s, dark); }
export function room(s: Cine, x: number, dark = 0): void { skyline(s, x * 0.6); s.layer('torre_sala', x); if (dark) shade(s, dark); }
export function summit(s: Cine, x: number, dark = 0): void { skyline(s, x * 0.6); s.layer('torre_topo', x); if (dark) shade(s, dark); }
/** Um raio do céu até um ponto. `k` de 1 a 0 é quanto dele ainda se vê; `seed` fixo o mantém parado. */
export function bolt(s: Cine, a: V, b: V, k: number, seed: number, w = 3, c: readonly string[] = YELLOW): void { if (k <= 0) return; s.g.save(); s.g.globalAlpha *= clamp01(k); arcOf(s.g, a, b, seed, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.07, w, c); arcOf(s.g, [mixn(a[0], b[0], 0.4) + 6, mixn(a[1], b[1], 0.4)], [b[0] + (rnd(seed) - 0.5) * 160, mixn(a[1], b[1], 0.86)], seed + 9, 12, w * 0.45, c); s.g.restore(); s.glow(b[0], b[1], 46 * k + w * 12, c[2]!, k); }
/** Chuva com relógio próprio: `t` parado deixa cada gota suspensa onde estava. */
export function rain(s: Cine, t: number, n: number, k = 1, slow = 1): void { const { g } = s; g.save(); g.strokeStyle = '#a8b4e8'; g.lineWidth = 1; for (let i = 0; i < n; i++) { const v = 1.4 + rnd(i) * 0.9, q = (t * v + rnd(i + 5)) % 1, x = rnd(i + 60) * (s.W + 90) - 30 - q * 40, y = q * (s.H + 30) - 20, len = mixn(3, 15, slow) * (0.6 + rnd(i + 8) * 0.6); g.globalAlpha = (0.2 + rnd(i + 3) * 0.35) * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x - len * 0.2, y + len); g.stroke(); } g.restore(); }
/** As luzes da cidade, fileira por fileira. `on(fila)` de 0 (a mais longe) a 1 diz se ela ainda está acesa. */
export function lights(s: Cine, x: number, dy: number, t: number, on: (row: number) => number): void { for (let i = 0; i < 340; i++) { const row = rnd(i + 2) ** 0.75, k = on(row) * (rnd(i + Math.floor(t * 3)) > 0.03 ? 1 : 0.4); if (k <= 0) continue; const px = rnd(i + 40) * 760 - x, y = s.H - PAN_H + dy + 232 + row * 164, w = 1.6 + row * 6; s.dot(px, y, w, '#ffe95e', k * 0.9); s.dot(px, y - w * 0.8, w * 0.8, '#fff6b0', k * 0.7); if (i % 9 === 0) s.glow(px, y, 5 + row * 18, '#ffe95e', k * 0.6); } }
export function stars(s: Cine, t: number, k: number, floor: number): void { if (k <= 0) return; for (let i = 0; i < 230; i++) { const own = clamp01(k * 1.8 - rnd(i + 9) * 0.8), y = rnd(i + 31) ** 1.2 * floor; s.dot(rnd(i + 70) * s.W, y, 1.4 + (rnd(i) > 0.9 ? 2 : rnd(i) * 1.2), i % 5 ? '#ffffff' : i % 2 ? '#c8d8ff' : '#fff0c0', own * (0.55 + 0.45 * Math.sin(t * 2 + i))); } }
/** O vidro da Companhia, com a resposta dentro. `k` é o tamanho. */
export function pane(s: Cine, x: number, y: number, k: number, text: string, typed: number, lit = 1): void {
  const { g } = s; prop(s, 'vidro_torre', 0, x, y, { k }); if (lit <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.globalAlpha *= lit; g.fillStyle = '#2a8a8a'; g.fillRect(-92, -173, 184, 135); g.fillStyle = '#7fe0d0'; g.fillRect(-86, -167, 172, 123); g.fillStyle = '#c8fff0'; g.fillRect(-84, -168, 168, 5);
  g.fillStyle = '#0c2a30'; g.textAlign = 'center'; g.textBaseline = 'middle'; const lines = text.slice(0, Math.ceil(text.length * clamp01(typed))).split('\n'); g.font = '24px BattleMages'; lines.forEach((l, i) => g.fillText(l, 0, -105 + (i - (lines.length - 1) / 2) * 28)); g.restore(); s.glow(x, y - 110 * k, 130 * k, '#7fe0d0', lit * 0.4);
}
/** A linha da pipa, com a barriga que o vento faz. */
export function string(s: Cine, a: V, b: V, sag: number, k = 1): void { const { g } = s; g.save(); g.globalAlpha *= k; for (const [c, w] of [['#1a1630', 3], ['#f4f0e0', 1.4]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo((a[0] + b[0]) / 2 + sag * 0.6, (a[1] + b[1]) / 2 + sag, ...b); g.stroke(); } g.restore(); }
/** A linha que passa por dentro de uma mão em (x, y): entra vinda de `far` e sobra em `tail`. */
export function strung(s: Cine, far: V, x: number, y: number, tail: V, sag: number, k = 1): void { string(s, far, [x, y], sag, k); string(s, [x, y], tail, 8, k); }
export function kite(s: Cine, t: number, x: number, y: number, k: number, a = 0): void { s.g.save(); s.g.translate(x, y); s.g.rotate(a + Math.sin(t * 2.3) * 0.09); s.g.translate(-x, -y); prop(s, 'pipa', Math.floor(t * 6) % 4, x, y, { k }); s.g.restore(); }
/** Um mago do tamanho do jogo, com sombra. */
export function actor(s: Cine, id: MageId, t: number, x: number, y: number, o: Parameters<Cine['mage']>[5] & { go?: boolean } = {}): void { shadow(s, x, y + 2, 16 * (o.k ?? 1)); s.mage(id, o.go ? 'walk' : 'idle', t * (o.go ? 9 : 4), x, y, o); }
/** Perguntas que se soltam e sobem, acesas. */
export function asks(s: Cine, t: number, n: number, k: number): void { for (let i = 0; i < n; i++) { const q = (t * (0.1 + rnd(i) * 0.08) + rnd(i + 20)) % 1, x = rnd(i + 50) * s.W + Math.sin(t + i) * 10, y = s.H * 0.95 - q * s.H; prop(s, 'lampada', 1 + (Math.floor(t * 5 + i) % 3), x, y, { k: 0.14 + rnd(i + 4) * 0.2, alpha: Math.sin(q * 3.14) * k }); s.glow(x, y - 20, 18, '#ffe95e', Math.sin(q * 3.14) * k); } }
export const fade = (t: number, at: number, d = 0.45): number => (t < at ? 0 : 1 - span(t, at, at + d));
