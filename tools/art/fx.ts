import { Img, type RGBA, type Ramp, hex, ramp, tone } from './raster.ts';
import { heart } from './chibi.ts';
import type { PropSprite } from './props.ts';

/** Projéteis apontam para a direita; o cliente gira. Invocações têm o pé na origem. */
function strip(w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number, ph: number) => void, ink: RGBA | null): PropSprite {
  return { ax, ay, frames: Array.from({ length: n }, (_, f) => { const l = new Img(w, h).at(ax, ay); draw(l, f, (f / n) * Math.PI * 2); return ink ? l.outline(ink) : l; }) };
}
const FIRE = ramp('#b3261a', '#e8622c', '#ff9a3d', '#ffd76b', '#fff4c4');
const ICE = ramp('#1f5c8c', '#3f8fc0', '#79c8e8', '#b8ecfb', '#ffffff');
const LOVE = ramp('#c01f55', '#ff4f82', '#ffb0c8', '#ffffff');
const BONE = ramp('#6b6152', '#a79b84', '#ddd3ba', '#f8f2de');

const comet = (r: Ramp, size: number, tail: number) => (l: Img, _f: number, ph: number): void => {
  for (let i = tail; i > 0; i--) { const t = i / tail; l.disc(-i + Math.sin(ph + i * 0.7) * 0.5, Math.sin(ph * 2 + i * 0.6) * 2 * t, size * (1 - t) * 0.85, r[Math.max(0, Math.floor((1 - t) * 2.4))]!); }
  l.ball(0, 0, size, size, r, 0.15); l.disc(1, 0, size * 0.45, r[r.length - 1]!);
};
function skeleton(l: Img, f: number, step: boolean, rise = 1): void {
  const s = step ? Math.sin((f / 6) * 6.28) : 0, y = (1 - rise) * 30, c = BONE;
  const clip = (px: number, py: number, k: RGBA): void => { if (py + y <= 0) l.set(px, py + y, k); };
  const seg = (x0: number, y0: number, x1: number, y1: number, k: RGBA, w = 1): void => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) clip(Math.round(x0 + ((x1 - x0) * i) / n) + j, Math.round(y0 + ((y1 - y0) * i) / n), k); };
  seg(-1, -11, -1 - s * 5, 0, c[1]!, 2); seg(1, -11, 1 + s * 5, 0, c[2]!, 2);
  seg(0, -21, 0, -11, c[1]!, 2); for (const k of [-20, -17, -14]) seg(-4, k, 5, k, c[2]!); seg(-3, -11, 4, -11, c[2]!, 1);
  seg(4, -20, 9 + s * 2, -15, c[2]!, 1); seg(9 + s * 2, -15, 13, -18 + s * 2, c[2]!, 1); seg(-3, -20, -6 - s * 2, -13, c[1]!, 1);
  for (let j = -5; j <= 4; j++) for (let i = -5; i <= 5; i++) if (i * i + j * j < 26) clip(i + 1, -27 + j, tone(c, 0.75 - i / 16 - j / 12, i, j, 0.3));
  clip(3, -27, hex('#5fb2ff')); clip(4, -27, hex('#5fb2ff')); clip(0, -27, hex('#1a1420')); clip(3, -26, hex('#1a1420')); for (const i of [0, 2, 4]) clip(i, -23, hex('#1a1420'));
  seg(12, -13, 14, -26 + s * 2, hex('#8d93a3')); seg(11, -17, 15, -17, hex('#5f420f')); // espadinha
}

export const FX: Record<string, PropSprite> = {
  soul_orb: strip(52, 28, 36, 14, 6, comet(ramp('#1d3f9c', '#3f7fe0', '#6fb7ff', '#c4e4ff', '#ffffff'), 7, 26), hex('#0d1a4a')),
  // Mesmo desenho do WoodenArrow original: galho em zigue-zague, duas folhas, ponta de pedra
  wooden_arrow: strip(60, 26, 34, 13, 4, (l, f) => {
    const w = ramp('#7a4a30', '#a5683f', '#b97a56', '#d89a70'), pts = [[-29, -3], [-20, 2], [-4, -2], [4, 5], [14, 1]] as const;
    for (let i = 0; i < 4; i++) { const a = pts[i]!, b = pts[i + 1]!; l.limb(a[0], a[1], b[0], b[1], 1.8, 1.8, w); }
    const q = f % 2; l.poly([[-20, 2], [-14, 2], [-15 - q, 9]], hex('#22b14c')); l.poly([[-13, -1], [-7, -2], [-9 + q, -9]], hex('#5fc77b')); l.line(-9, -3, -9 + q, -7, hex('#b9efc6'));
    l.poly([[13, -6], [24, 1], [13, 8]], (_x, y) => (y < 1 ? hex('#a8a8a8') : hex('#6f6f6f'))); l.line(14, -4, 21, 0, hex('#d6d6d6'));
  }, hex('#2b2320')),
  fireball: strip(56, 30, 40, 15, 6, comet(FIRE, 8, 30), hex('#5a1208')),
  flame: strip(32, 32, 16, 16, 6, (l, f, ph) => { l.ball(Math.cos(ph) * 1.5, Math.sin(ph) * 1.5, 11 - f, 10 - f, FIRE.slice(0, 4)); l.disc(2, 0, 5 - f * 0.6, FIRE[4]!); for (let i = 0; i < 4; i++) l.disc(-9 + i * 5 * Math.cos(ph + i), Math.sin(ph * 2 + i * 2) * 10, 1.6, FIRE[1 + (i % 3)]!); }, null),
  ice_shard: strip(48, 20, 28, 10, 4, (l, f) => { l.poly([[-14, 0], [2, -5], [16, 0]], ICE[3]!); l.poly([[-14, 0], [2, 5], [16, 0]], ICE[1]!); l.line(-6, -1, 10, -1, ICE[4]!); for (let i = 0; i < 4; i++) l.set(-16 - ((i * 5 + f * 3) % 12), ((i * 7) % 9) - 4, ICE[4]!); }, hex('#123a5c')),
  ice_splinter: strip(24, 12, 12, 6, 1, (l) => { l.poly([[-7, 0], [0, -3], [9, 0], [0, 3]], ICE[3]!); l.line(-3, -1, 5, -1, ICE[4]!); }, hex('#123a5c')),
  spark: strip(40, 20, 28, 10, 4, (l, f) => { let y = 0; for (let x = -24; x < 8; x += 5) { const ny = ((f * 7 + x * 3 + 90) % 9) - 4; l.line(x, y, x + 5, x > 0 ? 0 : ny, x > -10 ? hex('#fffde0') : hex('#ffe95e')); y = ny; } l.ball(6, 0, 4, 4, ramp('#e6a820', '#ffe95e', '#fffde0')); }, hex('#6b4a08')),
  static_orb: strip(48, 48, 24, 24, 6, (l, f, ph) => { l.ball(0, 0, 11, 11, ramp('#2a2f7a', '#5a55c9', '#b0a4ff', '#fff7a8')); l.disc(0, 0, 5, hex('#fffde0')); for (let i = 0; i < 5; i++) { const a = ph + i * 1.26, b = a + 0.5 + ((f * 3 + i) % 3) * 0.2; l.line(Math.cos(a) * 9, Math.sin(a) * 9, Math.cos(b) * 15, Math.sin(b) * 15, hex('#ffe95e')); l.line(Math.cos(b) * 15, Math.sin(b) * 15, Math.cos(b + 0.3) * 19, Math.sin(b + 0.3) * 19, hex('#fffde0')); } }, null),
  clock_hand: strip(48, 48, 24, 24, 8, (l, _f, ph) => { const g = ramp('#5f420f', '#d8aa3f', '#ffdd7a', '#fff7cf'); const c = Math.cos(ph), s = Math.sin(ph), at = (x: number, y: number): [number, number] => [x * c - y * s, x * s + y * c]; l.poly([at(-16, 0), at(-3, -4), at(17, 0), at(-3, 4)], (x, y) => ((x * -s + y * c) < 0 ? g[2]! : g[1]!)); l.ring(0, 0, 5, 1.6, g[3]!); l.disc(0, 0, 1.6, hex('#8d5fd3')); }, hex('#2a1849')),
  love_heart: strip(48, 32, 32, 16, 6, (l, f, ph) => { for (let i = 0; i < 5; i++) heart(l, -9 - i * 4.4, Math.sin(ph + i * 1.3) * 4, 3 - i * 0.45, LOVE); heart(l, 0, 0, 8 + (f % 3) * 0.4, LOVE); }, hex('#5a1840')),
  kiss: strip(64, 48, 36, 24, 6, (l, f, ph) => { for (const s of [-1, 1]) l.lock(-3, s * 5, -10, s * (15 + Math.sin(ph) * 3), -19, s * (11 + Math.sin(ph) * 4), 4.4, ramp('#e8a8c8', '#ffe0ec', '#ffffff', '#ffffff'), 0.4); heart(l, 1, 0, 11 + (f % 3) * 0.5, LOVE); }, hex('#5a1840')),
  heart_drop: strip(48, 72, 24, 56, 4, (l, _f, ph) => { for (let j = 0; j < 40; j += 2) l.disc(Math.sin(ph + j * 0.3) * 2, -12 - j, 7 * (1 - j / 42), [255, 156 + j, 196 + j, 190 - j * 4]); heart(l, 0, -8, 14, LOVE); }, null),
  wisp_spark: strip(28, 16, 19, 8, 6, comet(ramp('#24599f', '#6fb7ff', '#c4e4ff', '#ffffff'), 3.4, 11), hex('#0e2550')),
  altar_soul: strip(40, 24, 26, 12, 6, comet(ramp('#1c6b58', '#3fbf9a', '#8cf0cf', '#e6fff6'), 6, 18), hex('#0b2f2a')),
  skeleton_walk: strip(40, 44, 18, 38, 6, (l, f) => skeleton(l, f, true), hex('#0b080d')),
  skeleton_rise: strip(40, 44, 18, 38, 5, (l, f) => skeleton(l, 0, false, (f + 1) / 5), hex('#0b080d')),
  // Golpes no chão
  roots: strip(108, 80, 54, 58, 6, (l, f) => { const g = [0.25, 0.7, 1.1, 1, 0.9, 0.5][f]!, r = ramp('#33271f', '#614f46', '#83705f', '#a08a72'); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + 0.3, x = Math.cos(a) * 38, y = Math.sin(a) * 19; l.limb(x, y, x * 0.45, y * 0.4 - 26 * g, 3.4, 1, r); l.disc(x * 0.62, y * 0.6 - 16 * g, 1.6, hex(i % 2 ? '#22b14c' : '#5fc77b')); } }, hex('#1a120d')),
  great_roots: strip(96, 104, 48, 86, 6, (l, f) => { const g = [0.3, 0.8, 1.15, 1, 0.9, 0.45][f]!, r = ramp('#33271f', '#614f46', '#83705f', '#a08a72'); for (const [x, t, w, h] of [[-26, -34, 5, 44], [24, 34, 5, 40], [-9, -13, 7, 66], [10, 8, 7, 58], [0, 2, 8, 74]] as const) { l.limb(x, 0, (x + t) / 2 + 3, -h * g * 0.55, w, w * 0.7, r); l.limb((x + t) / 2 + 3, -h * g * 0.55, t, -h * g, w * 0.7, 1, r); l.disc(t * 0.8, -h * g * 0.7, 2.4, hex('#22b14c')); l.disc(t * 0.8 + 3, -h * g * 0.6, 2, hex('#5fc77b')); } }, hex('#1a120d')),
  hands: strip(32, 40, 16, 34, 6, (l, f) => { const g = [0.3, 0.8, 1, 1, 0.8, 0.4][f]!, s = Math.sin(f * 1.7) * 3, r = ramp('#24463f', '#3f7a68', '#74b89c', '#bff0d6'); l.limb(0, 0, s, -17 * g, 3, 2.4, r); l.ball(s, -19 * g, 4, 3.4, r); for (const i of [-4, -1.5, 1.5, 4]) l.limb(s + i * 0.8, -20 * g, s + i * 1.5, -27 * g + Math.abs(i), 1.2, 0.8, r); }, hex('#0c1a1a')),
  meteor: strip(56, 72, 28, 56, 4, (l, f, ph) => { for (let j = 0; j < 44; j++) { const t = j / 44, w = 12 * (1 - t); l.disc(j * 0.35 + Math.sin(ph + j * 0.4) * 2, -8 - j, w, FIRE[Math.min(3, Math.floor(t * 3 + ((j + f) % 2)))]!); } l.ball(0, -4, 12, 11, ramp('#241314', '#46292a', '#6d4440', '#99655a')); l.line(-5, -6, 1, -1, FIRE[2]!); l.line(1, -1, 5, -7, FIRE[1]!); }, hex('#3a0c08')),
};
