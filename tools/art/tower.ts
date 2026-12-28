import { fist } from './grip.ts';
import { gear } from './company.ts';
import { type Act, BRASS, COAT, INK, IRON, LEATHER, N, SKIN, WOOD, legs, piece, polar, rig, set } from './foes.ts';
import type { PropSprite } from './props.ts';
import { Img, type RGBA, type Ramp, hex, mix, noise, ramp } from './raster.ts';

/** A Torre dos Raios: quem carrega a corrente, o Dínamo em peças, as crianças diante do vidro, as lâmpadas com perguntas e as relíquias do Voltaire. */
const TAU = Math.PI * 2;
const COPPER = ramp('#33150e', '#6b2e1a', '#a8522a', '#d98548', '#ffc488'), GLASS = ramp('#0e2830', '#1f5a62', '#4aa8a4', '#9fe8d8', '#f0fff8'), VOLT = ramp('#6a4a10', '#d8a020', '#ffe95e', '#fffbd0', '#ffffff'), LIVE = ramp('#1c3f8a', '#4a8bea', '#9fd8ff', '#ffffff');
const STONE = ramp('#14122a', '#26234a', '#3e3a6a', '#5e5a90', '#8a86b8'), HULL = ramp('#14141f', '#262838', '#40445a', '#626880', '#9098b0'), RUBBER = ramp('#1a1420', '#33283c', '#54455e', '#7c6a86'), CREAM = ramp('#a8946a', '#d8c69a', '#f4ead0', '#ffffff');
const BLUE = ramp('#16203a', '#26385e', '#3c588a', '#6484b4'), PLUM = ramp('#2a1430', '#4a2450', '#743c74', '#a8649c'), HAIR = ramp('#24140e', '#4a2c1a', '#7a4c2a', '#a87444');
/** Raiozinho entre dois pontos, com dentes fixos por semente. */
export function arcs(l: Img, x0: number, y0: number, x1: number, y1: number, seed: number, amp = 4, c: Ramp = VOLT): void {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 6)), nx = -(y1 - y0), ny = x1 - x0, d = Math.hypot(nx, ny) || 1; let px = x0, py = y0;
  for (let i = 1; i <= n; i++) { const q = i / n, w = i === n ? 0 : Math.sin(i * 12.9 + seed * 7.7) * amp, x = x0 + (x1 - x0) * q + (nx / d) * w, y = y0 + (y1 - y0) * q + (ny / d) * w; l.line(px, py, x, y, c[1]!, 2); l.line(px, py, x, y, c[3]!); px = x; py = y; }
}
/** Bobina de cobre enrolada, em pé. */
function winding(q: Img, x: number, y: number, w: number, h: number, c: Ramp = COPPER): void { q.fill(x - w, y - h, x + w, y, (px, py) => { const u = (px - x) / w; return c[Math.max(0, Math.min(4, Math.round(2.9 - u * 1.5 - (Math.abs(Math.round(py)) % 3 === 0 ? 1.4 : 0))))]!; }); }
/** Rosca de metal no alto de uma bobina. */
function crown(q: Img, x: number, y: number, w: number, r: Ramp = HULL): void { q.ball(x, y, w, w * 0.42, r, 0.05); q.ball(x, y - w * 0.12, w * 0.45, w * 0.16, r, -0.25); }

// ---- quem carrega a corrente
/** Engenheiro de corrente: avental de borracha, luvas até o cotovelo, uma bobina nas costas e a estaca que ele finca. */
function engenheiro(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -15 + r.bob, sh = -32 + r.bob, x = r.lean * 0.6, on = a !== 'walk';
  piece(l, (q) => { q.limb(x - 11, hip + 1, x - 11, sh + 2, 5.6, 5.6, HULL); winding(q, x - 11, sh + 11, 5, 12); crown(q, x - 11, sh - 4, 7.5); }); if (on || f % 3 === 0) arcs(l, x - 16, sh - 5, x - 6, sh - 13 - f * 2, f + 3, 3);
  legs(l, r, hip, 3.4, RUBBER, LEATHER, 4);
  piece(l, (q) => { q.poly([[-9, hip + 9], [10, hip + 9], [x + 9, sh + 5], [x + 5, sh], [x - 6, sh], [x - 8, sh + 5]], (px, py) => COAT[Math.max(0, Math.min(3, Math.round(2.5 - (px - x) / 7 - (py - sh) / 26)))]!); q.poly([[-2, hip + 9], [10, hip + 9], [x + 8, sh + 6], [x + 1, sh + 6]], RUBBER[2]!); q.rect(-8, hip - 2, 18, 3, LEATHER[1]!); q.rect(2, hip - 3, 5, 5, BRASS[2]!); });
  // a estaca: na mão, erguida, fincada
  const [hx, hy, top] = a === 'walk' ? [x + 13, sh + 7 + r.step * 1.5, -46] as const : a === 'wind' ? [x + 9, sh - 2 - f * 4, -60 - f * 5] as const : [x + 15, sh + [12, 13, 8][f]!, -38] as const, foot = a === 'walk' ? -6 : a === 'wind' ? -18 - f * 5 : 0;
  piece(l, (q) => { q.limb(hx, foot - 6, hx, top, 1.8, 1.8, WOOD); q.poly([[hx - 3, foot - 7], [hx + 4, foot - 7], [hx + 0.5, foot]], IRON[3]!); winding(q, hx, top + 14, 3.6, 9); q.ball(hx, top - 2, 4.4, 4.4, GLASS, 0.1); }); l.disc(hx, top - 2, on ? 2.8 : 1.6, on ? VOLT[3]! : VOLT[1]!);
  if (a === 'hit') for (const k of [-1, 1]) arcs(l, hx, -1, hx + k * (12 + f * 3), -2 - f, f * 3 + k, 3, LIVE); if (a === 'wind') arcs(l, hx - 5, top + 2, hx + 7, top - 9, f + 9, 3);
  piece(l, (q) => { q.limb(x - 6, sh + 4, x - 5, sh + 12, 3.4, 3, COAT); q.limb(x - 5, sh + 12, hx - 1, hy + 11, 3.4, 2.6, RUBBER); }); piece(l, (q) => fist(q, hx, hy + 11, -Math.PI / 2, [x - 5, sh + 14], 3.4, RUBBER)); piece(l, (q) => { q.limb(x + 6, sh + 4, x + 10, sh + 9, 3.6, 3.2, COAT); q.limb(x + 10 - (a === 'walk' ? 4 : 0), sh + 9, hx, hy, 3.6, 2.6, RUBBER); }); piece(l, (q) => fist(q, hx, hy, -Math.PI / 2, [x, sh + 6], 3.6, RUBBER));
  piece(l, (q) => q.ball(x + 2, sh - 6, 6.6, 6.8, SKIN)); piece(l, (q) => { q.fill(x - 7, sh - 18, x + 10, sh - 7, (px, py) => (((px - x - 1.5) / 8) ** 2 + ((py - sh + 7) / 9.5) ** 2 <= 1 ? BRASS[px < x ? 2 : px < x + 5 ? 3 : 1]! : null)); q.rect(x - 8, sh - 9, 20, 3, BRASS[1]!); q.limb(x + 1, sh - 16, x + 1, sh - 21, 1.6, 1.2, IRON); });
  for (const k of [2, 7]) { piece(l, (q) => q.ball(x + k, sh - 5.5, 2.9, 2.8, IRON)); l.disc(x + k, sh - 5.5, 1.6, on ? VOLT[2]! : GLASS[3]!); } l.line(x + 3, sh - 1, x + 8, sh - 1, hex('#5a2c1c'));
}
/** Bobina viva: três pernas de arame, o corpo todo enrolado e uma coroa que faísca. Os olhos são duas válvulas. */
function bobina(l: Img, a: Act, f: number): void {
  const p = (f / 6) * TAU, b = a === 'walk' ? Math.abs(Math.sin(p)) * -3 : 0, x = a === 'walk' ? Math.sin(p) * 1.5 : 0, y = -12 + b;
  for (const [bx, k] of [[-10, 0], [0, 2.1], [10, 4.2]] as const) { const s = a === 'walk' ? Math.sin(p + k) * 4 : 0, up = a === 'walk' ? Math.max(0, Math.cos(p + k)) * 4 : 0; piece(l, (q) => { q.limb(x + bx * 0.5, y, bx * 1.3 + s * 0.5, -9 - up, 1.8, 1.6, IRON); q.limb(bx * 1.3 + s * 0.5, -9 - up, bx + s, -1 - up, 1.6, 1.6, IRON); q.ball(bx + s, -1 - up, 3, 1.8, RUBBER); }); }
  piece(l, (q) => { q.rect(x - 11, y - 3, 23, 5, BRASS[2]!); q.rect(x - 11, y - 3, 23, 1, BRASS[3]!); winding(q, x, y - 3, 8.5, 27); q.rect(x - 10, y - 33, 21, 4, BRASS[2]!); q.limb(x, y - 33, x, y - 41, 2.6, 2.2, IRON); }); piece(l, (q) => crown(q, x, y - 43, 14));
  for (const k of [-1, 5]) { piece(l, (q) => q.ball(x + k + 1, y - 19, 3.6, 4, BRASS)); l.disc(x + k + 1, y - 19, 2.4, INK); l.disc(x + k + 1.4, y - 19, 1.5, VOLT[f % 3 ? 2 : 3]!); }
  for (const s of [-1, 1]) arcs(l, x + s * 13, y - 43, x + s * (18 + (f % 2) * 4), y - 50 - (f % 3) * 3, f * 2 + s, 3, LIVE);
}
/** Zangão: uma lente com asas de hélice, um farol na barriga e duas garras de cobre. */
function zangao(l: Img, a: Act, f: number): void {
  const y = -40 + Math.sin((f / 6) * TAU) * 2.4 + (a === 'wind' ? -3 : a === 'hit' ? 3 - f : 0), on = a !== 'walk';
  if (on) l.poly([[-3, y + 12], [5, y + 12], [18, 0], [-16, 0]], hex('#ffe95e', a === 'wind' ? 46 : 74));
  for (const s of [-1, 1]) { const w = [15, 9, 15, 4, 13, 8][(f * 2 + (s > 0 ? 1 : 0)) % 6]!; piece(l, (q) => q.limb(s * 9, y - 6, s * 14, y - 13, 1.6, 1.6, IRON)); l.fill(s * 14 - w, y - 16, s * 14 + w, y - 13, (px, py) => ((((px - s * 14) / w) ** 2 + ((py - y + 14.5) / 1.6) ** 2) < 1 ? hex('#e8ecff', 190) : null)); l.disc(s * 14, y - 14, 1.8, BRASS[3]!); }
  for (const s of [-1, 1]) piece(l, (q) => { q.lock(s * 6, y + 7, s * 12, y + 12, s * 7, y + 18 + (on ? 2 : 0), 1.8, COPPER, 0.3); });
  piece(l, (q) => { q.ball(0, y, 12.5, 11, HULL); q.rect(-11, y + 3, 23, 3, BRASS[2]!); q.poly([[-7, y - 9], [7, y - 9], [4, y - 14], [-4, y - 14]], BRASS[2]!); }); piece(l, (q) => q.ball(4, y - 1, 7, 7, BRASS)); l.disc(4, y - 1, 4.9, INK); l.disc(4.4, y - 1, 3.6, on ? VOLT[2]! : GLASS[2]!); l.disc(3, y - 2.6, 1.3, hex('#ffffff'));
  piece(l, (q) => q.ball(1, y + 11, 4, 3, BRASS)); l.disc(1, y + 11.5, 2.2, on ? VOLT[3]! : VOLT[1]!);
}
/** Condensador: um garrafão de vidro com pernas de latão, que incha com o que engole. */
function condensador(l: Img, a: Act, f: number): void {
  const p = (f / 6) * TAU, w = a === 'walk' ? Math.sin(p) : 0, L = a === 'wind' ? -3 - f : a === 'hit' ? [5, 3, 1][f]! : w, y = -14 + (a === 'wind' ? 2 + f : a === 'hit' ? -2 : -Math.abs(w)), on = a !== 'walk';
  for (const s of [-1, 1]) { const st = s * w * 4, up = Math.max(0, s * Math.cos(p)) * (a === 'walk' ? 3 : 0); piece(l, (q) => { q.limb(s * 8 + L * 0.5, y, s * 11 + st, -6 - up, 3.2, 2.8, BRASS); q.poly([[s * 11 + st - 6, 1 - up], [s * 11 + st + 7, 1 - up], [s * 11 + st + 4, -5 - up], [s * 11 + st - 4, -5 - up]], IRON[2]!); }); }
  piece(l, (q) => { q.rect(-16 + L, y - 4, 33, 7, BRASS[2]!); q.rect(-16 + L, y - 4, 33, 2, BRASS[3]!); });
  piece(l, (q) => q.fill(-18 + L, y - 38, 18 + L, y - 4, (px, py) => { const u = (px - L) / 17, v = (py - y + 18) / 21; if (Math.abs(u) ** 3 + Math.abs(v) ** 3 > 1) return null; const k = 0.4 - u * 0.25 + (py - y + 38) / 60; return py > y - (on ? 27 : 19) + Math.sin(px * 0.5 + f * 2) * 1.6 ? mix(VOLT[Math.max(0, Math.min(3, Math.round(k * 2.6 + (on ? 0.8 : 0))))]!, GLASS[2]!, 0.18) : GLASS[Math.max(0, Math.min(4, Math.round(k * 3)))]!; }));
  for (let i = 0; i < (on ? 3 : 1); i++) arcs(l, L, y - 34, L - 10 + i * 10, y - 9, f * 3 + i, 4); l.line(-13 + L, y - 30, -13 + L, y - 14, hex('#ffffff', 190), 2);
  piece(l, (q) => { q.rect(-11 + L, y - 42, 23, 5, COPPER[2]!); q.rect(-11 + L, y - 42, 23, 2, COPPER[4]!); q.limb(L, y - 42, L, y - 50, 2, 1.8, BRASS); q.ball(L, y - 52, 4.6, 4.6, BRASS); }); if (on) arcs(l, L, y - 56, L + 10, y - 63 - f, f, 3);
  for (const k of [3, 11]) { piece(l, (q) => q.ball(k + L, y - 23, 3.6, 3.6, BRASS)); l.disc(k + L, y - 23, 2, INK); l.disc(k + L + 0.4, y - 23, 1.2, on ? hex('#ff6a3a') : VOLT[3]!); }
  const reach = a === 'hit' ? 9 - f * 2 : a === 'wind' ? -4 : 0; for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 16 + L, y - 18, s * 22 + L + reach * 0.5, y - 14 - (on ? 8 : 0), 2.6, 2.4, BRASS); q.ball(s * 23 + L + reach * 0.5, y - 14 - (on ? 9 : 0), 4, 3.8, COPPER); });
}
/** Repetidor: fraque da Companhia, um vidro aceso no peito e uma corneta no lugar do rosto. */
function repetidor(l: Img, a: Act, f: number): void {
  const r = rig('walk', a === 'walk' ? f : 0), hip = -15 + r.bob, sh = -32 + r.bob, x = 1, say = a !== 'walk', k = a === 'hit' ? 1.25 - f * 0.08 : say ? 1.1 : 1;
  legs(l, { ...r, step: a === 'walk' ? r.step : 0.1 }, hip, 2.4, HULL, LEATHER);
  piece(l, (q) => { q.poly([[-9, hip + 9], [-8, hip - 1], [x - 7, sh + 2], [x - 3, sh], [x + 5, sh], [x + 7, sh + 3], [7, hip], [6, hip + 2], [0, hip + 2], [-3, hip + 11]], (px, py) => PLUM[Math.max(0, Math.min(3, Math.round(2.3 - (px - x) / 6 - (py - sh) / 28)))]!); });
  piece(l, (q) => { q.rect(x - 3, sh + 4, 13, 10, BRASS[2]!); }); l.rect(x - 1, sh + 6, 9, 6, GLASS[say ? 3 : 2]!); for (let i = 0; i < 2; i++) l.rect(x, sh + 7 + i * 2, 5 + ((f + i) % 3), 1, GLASS[0]!);
  const wave = say ? -8 - f * 2 : 4; for (const s of [-1, 1]) piece(l, (q) => { q.limb(x + s * 6, sh + 4, x + s * 11, sh + 9 + wave * 0.4, 2.7, 2.3, PLUM); q.limb(x + s * 11, sh + 9 + wave * 0.4, x + s * 13, sh + 10 + wave, 2.3, 2.1, PLUM); q.ball(x + s * 13, sh + 10 + wave, 2.6, 2.4, CREAM); });
  piece(l, (q) => { q.limb(x, sh + 1, x, sh - 6, 2.6, 2.6, BRASS); q.ball(x - 1, sh - 8, 6, 5.6, HULL); }); piece(l, (q) => { q.poly([[x, sh - 11], [x + 15 * k, sh - 21 * k], [x + 19 * k, sh - 8], [x + 15 * k, sh + 4], [x, sh - 5]], (px, py) => BRASS[Math.max(0, Math.min(3, Math.round(1.6 - (py - sh + 8) / 9 + (Math.round((py - sh) / Math.max(4, px - x) * 14) % 4 === 0 ? -1 : 0))))]!); });
  l.fill(x + 12 * k, sh - 20 * k, x + 20 * k, sh + 3, (px, py) => (((px - x - 16 * k) / 3.6) ** 2 + ((py - sh + 8.4) / (10.6 * k)) ** 2 <= 1 ? BRASS[0]! : null)); if (say) for (const q of [0, 1, 2]) l.line(x + 23 + q * 5, sh - 14 - q * 2, x + 23 + q * 5, sh - 3 + q * 2, VOLT[2]!, 2);
  piece(l, (q) => { q.fill(x - 8, sh - 25, x + 5, sh - 12, (px) => HULL[px < x - 4 ? 3 : 2]!); q.rect(x - 11, sh - 14, 19, 3, HULL[2]!); q.rect(x - 8, sh - 17, 13, 3, VOLT[1]!); });
}

// ---- o Dínamo, em peças. Quem monta e move é apps/client/src/render/dinamo.ts; o pivô de cada peça é a junta, e y = 0 é o trilho.
type Part = [size: readonly [w: number, h: number, ax: number, ay: number], n: number, draw: (l: Img, f: number) => void];
const plate = (x: number, y: number): RGBA => HULL[Math.max(0, Math.min(4, Math.round(2.6 - x / 60 - y / 60 - ((Math.round(y) + 300) % 17 === 0 ? 1 : 0))))]!;
type Path = readonly (readonly [number, number])[];
const rivets = (l: Img, pts: Path): void => { for (const [x, y] of pts) { l.disc(x, y, 1.4, BRASS[0]!); l.set(x, y - 0.5, BRASS[3]!); } };
const DYNAMO: Record<string, Part> = {
  /** O carro que corre no trilho. */
  carro: [[150, 50, 75, 38], 1, (l) => { for (const x of [-46, -16, 16, 46]) piece(l, (q) => gear(q, x, -8, 9, IRON, x, 10)); piece(l, (q) => { q.poly([[-62, -14], [62, -14], [54, -32], [-54, -32]], plate); q.rect(-66, -18, 133, 6, BRASS[2]!); q.rect(-66, -18, 133, 2, BRASS[3]!); }); rivets(l, [[-46, -25], [-28, -25], [28, -25], [46, -25]]); l.rect(-14, -29, 28, 9, INK); for (let i = 0; i < 5; i++) l.rect(-12 + i * 5.4, -27, 3, 5, VOLT[i % 2 ? 1 : 2]!); }],
  /** O estator: um anel de ferro com polos de cobre, aberto no meio para o rotor. */
  estator: [[136, 132, 68, 66], 2, (l, f) => {
    piece(l, (q) => { q.fill(-60, -58, 60, 58, (x, y) => { const d = Math.hypot(x, y * 1.03); return d > 58 || d < 37 ? null : HULL[Math.max(0, Math.min(4, Math.round((d > 53 ? 3.3 : 2.4) - x / 52 - y / 52)))]!; }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39, [x, y] = polar(0, 0, a, 47); q.ball(x, y, 8, 8, COPPER); } });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39, [x, y] = polar(0, 0, a, 47); l.ring(x, y, 5, 1.4, COPPER[1]!); l.disc(x, y, 2.4, f ? VOLT[3]! : COPPER[4]!); } for (let i = 0; i < 16; i++) { const [x, y] = polar(0, 0, (i / 16) * TAU, 56); l.disc(x, y, 1.3, BRASS[2]!); }
    if (f) for (const pts of [[[-52, -20], [-40, -8], [-46, 4], [-34, 16]], [[30, -44], [34, -30], [44, -26]], [[14, 52], [18, 42], [30, 40]]] as Path[]) for (let i = 0; i + 1 < pts.length; i++) { l.line(...pts[i]!, ...pts[i + 1]!, INK, 4); l.line(...pts[i]!, ...pts[i + 1]!, LIVE[2]!, 2); }
  }],
  rotor: [[84, 84, 42, 42], 1, (l) => { piece(l, (q) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, [x0, y0] = polar(0, 0, a, 9), [x1, y1] = polar(0, 0, a, 30); q.limb(x0, y0, x1, y1, 5, 8.4, i % 2 ? COPPER : IRON); } q.ball(0, 0, 12, 12, BRASS); }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; for (const d of [16, 21, 26, 31]) { const [x, y] = polar(0, 0, a, d), [nx, ny] = polar(0, 0, a + Math.PI / 2, 5 + d * 0.1); l.line(x - nx, y - ny, x + nx, y + ny, i % 2 ? COPPER[1]! : IRON[1]!); } } l.disc(0, 0, 5, IRON[1]!); l.disc(-2, -2, 2, BRASS[3]!); }],
  /** Coluna de bobina do ombro. */
  coluna: [[44, 84, 22, 76], 1, (l) => { piece(l, (q) => { q.rect(-13, -8, 27, 9, BRASS[2]!); q.rect(-13, -8, 27, 2, BRASS[3]!); winding(q, 0, -8, 10, 46); q.rect(-12, -58, 25, 5, BRASS[2]!); q.limb(0, -58, 0, -66, 3, 3, IRON); }); }],
  rosca: [[60, 36, 30, 18], 2, (l, f) => { piece(l, (q) => crown(q, 0, 0, 23, f ? VOLT : HULL)); l.line(-14, -4, 4, -6, hex('#ffffff', 200), 2); }],
  /** O pescoço e a moldura do vidro. O que aparece nele é o jogo que escreve. */
  cabeca: [[116, 92, 58, 78], 1, (l) => {
    piece(l, (q) => { q.limb(0, 8, 0, -10, 13, 11, IRON); for (const y of [-4, 2]) q.rect(-14, y, 29, 3, BRASS[2]!); }); piece(l, (q) => { q.poly([[-46, -14], [-50, -30], [-46, -62], [-32, -72], [32, -72], [46, -62], [50, -30], [46, -14], [34, -8], [-34, -8]], (x, y) => BRASS[Math.max(0, Math.min(3, Math.round(2.2 - x / 40 - (y + 40) / 34)))]!); });
    piece(l, (q) => q.fill(-41, -65, 41, -15, (x, y) => (Math.abs(x / 40) ** 4 + Math.abs((y + 40) / 24.5) ** 4 <= 1 ? hex('#08181c') : null))); rivets(l, [[-44, -24], [44, -24], [-42, -58], [42, -58], [0, -69], [-22, -68], [22, -68], [-24, -11], [24, -11]]);
    for (const s of [-1, 1]) piece(l, (q) => { q.rect(s * 50 - 4, -48, 9, 18, IRON[2]!); for (const y of [-45, -40, -35]) q.line(s * 50 - 3, y, s * 50 + 3, y, IRON[4]!); });
  }],
  /** Rachaduras no vidro, uma por virada. */
  trincado: [[92, 60, 46, 30], 2, (l, f) => { const cracks = [[[-6, 2], [-18, -8], [-34, -10]], [[-6, 2], [4, 14], [2, 22]], [[-6, 2], [10, -6], [16, -20]], [[10, -6], [30, -2], [38, 6]], [[-18, -8], [-20, -22]], [[4, 14], [22, 18]]] as Path[]; for (const pts of cracks.slice(0, f ? 6 : 3)) for (let i = 0; i + 1 < pts.length; i++) { l.line(pts[i]![0], pts[i]![1] + 1, pts[i + 1]![0], pts[i + 1]![1] + 1, GLASS[0]!, 2); l.line(...pts[i]!, ...pts[i + 1]!, hex('#ffffff')); } }],
  /** Uma haste da coroa, com o pivô na base. */
  haste: [[22, 66, 11, 60], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 0, -44, 2.8, 1.8, BRASS); q.ball(0, -14, 4.4, 4, COPPER); q.ball(0, -28, 3.6, 3.2, COPPER); q.poly([[-4, -40], [5, -40], [0.5, -56]], IRON[4]!); }); }],
  /** Braço de cima e escova: quando ele corre, é ela que raspa o cobre. */
  braco: [[70, 26, 10, 13], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 44, 0, 6.6, 5, IRON); q.rect(12, -7, 5, 14, BRASS[2]!); q.rect(32, -6, 5, 12, BRASS[2]!); q.ball(0, 0, 8, 8, BRASS); q.ball(46, 0, 6.6, 6.6, BRASS); }); }],
  escova: [[52, 58, 26, 8], 1, (l) => { piece(l, (q) => { q.rect(-16, 4, 33, 11, HULL[3]!); q.rect(-16, 4, 33, 3, BRASS[3]!); q.limb(0, 0, 0, 6, 5, 5, IRON); }); for (let i = 0; i < 13; i++) l.line(-15 + i * 2.5, 15, -19 + i * 3.2, 36 - Math.abs(i - 6) * 0.6, COPPER[i % 3 === 0 ? 4 : i % 3 === 1 ? 3 : 2]!, 2); }],
};
const DYNAMO_PARTS = (s: number): Record<string, PropSprite> => Object.fromEntries(Object.entries(DYNAMO).map(([id, [[w, h, ax, ay], n, draw]]) => [`din_${id}`, set(w, h, ax, ay, n, draw, s)]));

const SMALL = { engenheiro, bobina, zangao, condensador, repetidor };
export const TOWER_SPRITES: Record<string, PropSprite> = {};
for (const [id, draw] of Object.entries(SMALL)) for (const a of ['walk', 'wind', 'hit'] as const) TOWER_SPRITES[`${id}_${a}`] = set(104, 84, 42, 74, N[a], (l, f) => draw(l, a, f));
Object.assign(TOWER_SPRITES, DYNAMO_PARTS(1));

// ---- a cidade
interface Kid { hair: Ramp; coat: Ramp; tail: 'maria' | 'gorro' | 'curto' }
export const KIDS: readonly Kid[] = [{ hair: HAIR, coat: ramp('#5a1c22', '#94323a', '#cc5a54', '#f08a74'), tail: 'maria' }, { hair: ramp('#1a1620', '#302a3a', '#4c4458', '#70667c'), coat: BLUE, tail: 'gorro' }, { hair: ramp('#6a4418', '#a87428', '#d8a848', '#f8d888'), coat: ramp('#1c3a2c', '#2e5e44', '#4c8a62', '#7cba88'), tail: 'curto' }];
const FACE = ramp('#d89a7c', '#f0c0a0', '#fbdcc2', '#fff0e2');
type Mood = 'anda' | 'olha' | 'cima' | 'aponta';
/** Criança. `lit`: o vidro aceso por baixo do rosto; nele, 0 lê, 1 toca no vidro, 2 pisca, 3 inclina a cabeça para perto. */
export function child(l: Img, k: Kid, mood: Mood, f = 0, lit = false, x = 0): void {
  const walk = mood === 'anda', p = (f / 6) * TAU, st = walk ? Math.sin(p) : 0, b = walk ? -Math.abs(Math.sin(p)) * 1.4 : 0, sh = -20 + b, look = mood === 'cima' ? -1.8 : lit ? (f === 3 ? 2.6 : 1.6) : 0, tap = lit && f === 1;
  for (const s of [-1, 1]) piece(l, (q) => { const fx = x + s * 2.4 + s * st * 4.5; q.limb(x + s * 2.4, -9 + b, fx, -2, 2.1, 1.9, CREAM); q.rect(fx - 2, -2, 6, 3, LEATHER[1]!); });
  piece(l, (q) => q.poly([[x - 5, sh + 1], [x + 5, sh + 1], [x + 9 + st, -6 + b], [x - 9 + st, -6 + b]], (px, py) => k.coat[Math.max(0, Math.min(3, Math.round(2.4 - (px - x) / 7 - (py - sh - 6) / 14)))]!));
  if (k.tail === 'maria') for (const s of [-1, 1]) piece(l, (q) => q.lock(x + s * 7, sh - 9, x + s * 13, sh - 7 + st, x + s * 11, sh + 1 + st, 3, k.hair, 0.3));
  piece(l, (q) => q.ball(x, sh - 7, 9, 8.6, k.hair)); piece(l, (q) => q.ball(x + 1.6, sh - 5.6, 6.8, 6.6, FACE, 0.18)); l.fill(x - 7, sh - 15, x + 9, sh - 7, (px, py) => (((px - x) / 9) ** 2 + ((py - sh + 7) / 8.6) ** 2 < 1 && py < sh - 10.4 + Math.abs(((px - x + 40) % 5) - 2.5) * 0.7 + look * 0.3 ? k.hair[px < x ? 3 : 2]! : null));
  if (k.tail === 'gorro') piece(l, (q) => { q.fill(x - 9, sh - 19, x + 9, sh - 10, (px, py) => (((px - x) / 9.4) ** 2 + ((py - sh + 10) / 8.4) ** 2 <= 1 ? k.coat[px < x ? 3 : 2]! : null)); q.rect(x - 10, sh - 11, 21, 3, CREAM[1]!); q.ball(x, sh - 19, 2.8, 2.6, CREAM); });
  for (const e of [-0.6, 5]) { if (lit && f === 2) { l.rect(x + e - 1, sh - 4.6 + look, 3, 1, INK); continue; } l.fill(x + e - 1, sh - 7.6 + look, x + e + 1, sh - 3.6 + look, (_x, py) => (lit ? GLASS[3]! : py > sh - 5 + look ? hex('#5a3420') : INK)); l.rect(x + e - 1, sh - 7.4 + look, 1.4, 1.4, hex('#ffffff')); } l.rect(x + 1.6, sh - 1.4 + look * 0.5, mood === 'cima' || mood === 'aponta' ? 2 : 1.6, mood === 'cima' ? 2 : 1, hex('#a84a44')); if (!lit) for (const e of [-3, 6.4]) l.disc(x + e, sh - 2.6, 1.2, hex('#f49a90', 150));
  if (lit) { piece(l, (q) => { q.rect(x - 1, sh + 4, 13, 9, BRASS[2]!); }); l.rect(x + 1, sh + 5, 9, 6, GLASS[4]!); l.fill(x - 5, sh - 5, x + 8, sh + 1, (px, py) => (((px - x - 1.6) / 6.6) ** 2 + ((py - sh + 5.6) / 6.4) ** 2 < 1 && py > sh - 3.4 ? hex('#9fe8d8', 110) : null)); }
  const up = mood === 'aponta' || mood === 'cima'; piece(l, (q) => { if (lit) { q.limb(x + 5, sh + 3, x + 12, sh + 6, 2, 1.8, k.coat); q.limb(x - 5, sh + 3, ...(tap ? [x + 1, sh + 5] as const : [x - 3, sh + 8] as const), 2, 1.8, k.coat); } else { const [hx, hy] = up ? [x + 13, sh - 9 + (f % 2)] : [x + 7 - st * 2, sh + 10]; q.limb(x + 5, sh + 3, hx, hy, 2.1, 1.8, k.coat); if (!up) q.ball(hx, hy, 1.9, 1.8, FACE); } }); if (lit) { piece(l, (q) => fist(q, x + 12, sh + 8.6, -Math.PI / 2, [x + 18, sh + 7], 2.3, FACE)); piece(l, (q) => fist(q, tap ? x + 4 : x - 1, sh + (tap ? 5.6 : 8.6), -Math.PI / 2, [x - 8, sh + 7], 2.3, FACE)); } else if (up) piece(l, (q) => fist(q, x + 13, sh - 9 + (f % 2), -1.3, [x + 5, sh + 3], 2.3, FACE));
}
/** Um vidro aceso num pedestal de latão. `word` são as linhas de texto pronto. */
function screen(l: Img, w: number, h: number, on: number, f = 0): void { piece(l, (q) => { q.limb(0, 0, 0, -10, 4, 3.4, IRON); q.rect(-9, -2, 19, 4, BRASS[1]!); q.rect(-w - 3, -h - 13, w * 2 + 7, h + 6, BRASS[2]!); q.rect(-w - 3, -h - 13, w * 2 + 7, 2, BRASS[3]!); }); l.fill(-w, -h - 10, w, -11, (x, y) => (on ? GLASS[Math.max(1, Math.min(4, Math.round(2.6 - Math.hypot(x / w, (y + 11 + h / 2) / h) * 1.4)))]! : hex('#0c1a1e'))); if (on) for (let i = 0; i * 5 < h - 6; i++) l.rect(-w + 4, -h - 6 + i * 5, (w * 2 - 8) * (0.5 + 0.45 * Math.abs(Math.sin(i * 2.4 + f))), 2, GLASS[0]!); }
const strip = (w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number) => void): PropSprite => set(w, h, ax, ay, n, draw);

/** Lâmpada que ainda guarda uma pergunta. O filamento muda de uma para outra. */
function lamp(l: Img, kind: number, f: number): void {
  const glow = [0.7, 0.9, 1, 0.85][f]!, y = -28; l.disc(0, y - 4, 19, hex('#ffe95e', Math.round(34 * glow))); l.disc(0, y - 4, 15, hex('#ffe95e', Math.round(40 * glow)));
  piece(l, (q) => q.fill(-13, y - 18, 13, y + 13, (x, py) => { const v = py - y, w = kind === 1 ? (v < -4 ? 10.5 - Math.max(0, -4 - v) ** 2 / 24 : 10.5 - (v + 4) * 0.28) : kind === 2 ? (v < -10 ? 8 - (-10 - v) * 0.8 : 8) : v < 2 ? Math.sqrt(Math.max(0, 144 - (v + 4) ** 2)) : 10.4 - (v - 2) * 0.55; return Math.abs(x) > w ? null : mix(VOLT[2]!, x < -4 ? VOLT[4]! : VOLT[1]!, 0.35 + Math.abs(x) / 30); }), hex('#4a3410'));
  const c = hex('#7a4410'), fil: readonly (readonly [number, number])[] = kind === 0 ? [[-4, y + 11], [-4, y + 2], [-6, y - 4], [-3, y - 10], [3, y - 10], [5, y - 5], [1, y - 1], [1, y + 3]] : kind === 1 ? [[-3, y + 11], [-5, y - 2], [-2, y - 9], [0, y - 3], [2, y - 9], [5, y - 2], [3, y + 11]] : [[0, y + 11], [0, y + 5], [-4, y + 2], [4, y - 1], [-4, y - 4], [4, y - 7], [0, y - 10]];
  for (let i = 0; i + 1 < fil.length; i++) { l.line(...fil[i]!, ...fil[i + 1]!, c, 2); l.line(...fil[i]!, ...fil[i + 1]!, hex('#ffffff')); } l.line(-7, y - 9, -8, y, hex('#ffffff', 220), 2);
  piece(l, (q) => { for (let i = 0; i < 4; i++) q.rect(-6 + i * 0.5, y + 12 + i * 3, 13 - i, 2.4, BRASS[i % 2 ? 1 : 2]!); q.ball(0, y + 25, 2.6, 2, IRON); });
}
export const TOWER_PROPS: Record<string, PropSprite> = {
  /** A bobina de onde a corrente sai: calma, avisando, viva. */
  fonte: strip(56, 84, 28, 72, 6, (l, f) => { const s = Math.floor(f / 2), k = f % 2; piece(l, (q) => { q.ball(0, 0, 19, 7, HULL); q.rect(-13, -8, 27, 8, BRASS[2]!); q.rect(-13, -8, 27, 2, BRASS[3]!); winding(q, 0, -8, 9, 34); q.limb(0, -42, 0, -48, 3, 2.6, IRON); }); piece(l, (q) => crown(q, 0, -52, 17, s === 2 ? LIVE.concat(LIVE[3]!) : HULL)); if (s) for (let i = 0; i < s * 2; i++) { const a = -0.4 - i * 0.75 - k * 0.3; arcs(l, Math.cos(a) * 13, -53 + Math.sin(a) * 4, Math.cos(a) * 24, -56 + Math.sin(a) * 13, i + k * 5, 3, s === 2 ? LIVE : VOLT); } }),
  /** Relé: uma esfera de contato entre duas garras. 0 apagado, 1 a 3 aceso. */
  rele: strip(52, 76, 26, 64, 4, (l, f) => { piece(l, (q) => { q.ball(0, 0, 16, 6, HULL); q.limb(0, 0, 0, -20, 5, 4, IRON); q.rect(-11, -23, 23, 4, BRASS[2]!); }); for (const s of [-1, 1]) piece(l, (q) => { q.lock(s * 9, -22, s * 19, -34, s * 10, -48, 3, COPPER, 0.3); q.ball(s * 10, -48, 3.4, 3.4, BRASS); }); piece(l, (q) => q.ball(0, -36, 8, 8, f ? VOLT : HULL, 0.1)); if (f) for (const s of [-1, 1]) arcs(l, s * 10, -48, s * 2, -40, f * 3 + s, 4); else { l.poly([[2, -42], [-4, -35], [0, -35], [-2, -30], [4, -37], [0, -37]], HULL[4]!); } }),
  /** Urna dos mortos, ligada à torre à força: só acende com a mão do Necromante. */
  urna: strip(52, 80, 26, 68, 7, (l, f) => { piece(l, (q) => { q.ball(0, 0, 17, 6, HULL); q.poly([[-7, -1], [8, -1], [13, -14], [14, -26], [8, -36], [-7, -36], [-13, -26], [-12, -14]], (x, y) => STONE[Math.max(0, Math.min(4, Math.round(2.8 - x / 9 - (y + 18) / 20)))]!); q.rect(-10, -40, 21, 5, BRASS[2]!); for (const s of [-1, 1]) q.lock(s * 12, -30, s * 21, -26, s * 13, -15, 2.4, COPPER, 0.3); }); l.ball(0, -21, 5.6, 6, ramp('#8a86b8', '#c4c0e0', '#ffffff')); for (const s of [-1, 1]) l.disc(s * 2.2, -21, 1.5, f ? hex('#5aa0ff') : INK); l.rect(-2, -16, 5, 2, STONE[4]!); if (f) { const flick = Math.sin((f / 6) * TAU) * 3; for (const [k, c] of [[9, '#1f4a94'], [6.5, '#5aa0ff'], [3.6, '#d8ecff']] as const) l.poly([[-k, -40], [k, -40], [k * 0.5 + flick * 0.4, -46 - k * 1.2], [flick, -44 - k * 2.3], [-k * 0.6, -45 - k]], hex(c)); } }),
  /** Um passo do elevador, preso por corrente. */
  estrado: strip(36, 40, 18, 18, 1, (l) => { l.rect(-16, -16, 32, 32, HULL[2]!); for (let i = -14; i < 16; i += 6) l.rect(-16, i, 32, 1, HULL[1]!); l.rect(-16, -16, 32, 2, BRASS[2]!); l.rect(-16, 13, 32, 3, BRASS[1]!); for (const x of [-12, 11]) for (const y of [-11, 9]) l.disc(x, y, 1.4, BRASS[3]!); l.rect(-16, 16, 32, 4, HULL[0]!); }),
  /** Cobre ou água congelados. */
  capa_gelo: strip(36, 36, 18, 18, 2, (l, f) => { const c = ramp('#5a9cc4', '#92cbe6', '#c4ecfa', '#ffffff'); l.fill(-16, -16, 15, 15, (x, y) => ((x * 3 + y * 5 + 300 + f * 7) % 23 < 2 ? c[3]! : hex(['#92cbe6', '#c4ecfa'][(Math.floor((x + y * 0.6 + 60) / 9) + f) % 2]!, 170))); l.line(-12, -8 + f * 4, 2, 4, c[3]!); l.line(2, 4, 12, 0, c[3]!); }),
  /** Pilar de pedra e cobre da torre. */
  tall_torre: strip(56, 112, 28, 100, 1, (l) => { piece(l, (q) => { q.ball(0, 0, 21, 8, STONE); q.fill(-14, -78, 14, -2, (x, y) => STONE[Math.max(0, Math.min(4, Math.round(2.9 - x / 8 - ((Math.round(y) + 200) % 16 < 1 ? 1.4 : 0))))]!); for (const y of [-14, -44, -76]) { q.rect(-17, y, 35, 6, COPPER[2]!); q.rect(-17, y, 35, 2, COPPER[4]!); } q.limb(0, -76, 0, -90, 5, 4, IRON); q.ball(0, -91, 8, 6, GLASS); }); l.disc(0, -91, 3.4, VOLT[2]!); l.disc(0, -91, 1.6, VOLT[4]!); }),
  tall_cano: strip(56, 112, 28, 100, 1, (l) => { piece(l, (q) => { q.ball(0, 0, 20, 7, HULL); q.limb(0, -2, 0, -70, 6, 6, IRON); winding(q, 0, -22, 11, 34); q.rect(-14, -23, 29, 4, BRASS[2]!); q.rect(-14, -60, 29, 4, BRASS[2]!); crown(q, 0, -76, 20); }); l.line(-10, -80, 4, -82, hex('#ffffff', 180), 2); }),
  /** Carteira dupla: duas crianças diante do vidro, de cabeça baixa. */
  low_escola: strip(56, 60, 28, 46, 3, (l, f) => { child(l, KIDS[f]!, 'olha', 0, true, -4); piece(l, (q) => { q.rect(2, -13, 21, 4, WOOD[3]!); q.rect(4, -9, 3, 10, WOOD[1]!); q.rect(19, -9, 3, 10, WOOD[1]!); }); piece(l, (q) => q.rect(9, -25, 11, 12, BRASS[2]!)); l.rect(11, -23, 7, 8, GLASS[3]!); l.rect(12, -21, 5, 1, GLASS[0]!); l.rect(12, -18, 4, 1, GLASS[0]!); }),
  /** Balcão de dúvidas fechado: a tábua, a campainha e a poeira. */
  low_balcao: strip(52, 56, 26, 44, 2, (l, f) => { piece(l, (q) => { q.rect(-20, -24, 41, 25, WOOD[2]!); for (let i = 0; i < 4; i++) q.rect(-20 + i * 10, -22, 1, 22, WOOD[0]!); q.rect(-23, -28, 47, 5, WOOD[3]!); }); piece(l, (q) => { q.poly([[-17, -20], [15, -11], [16, -6], [-16, -15]], CREAM[1]!); }); for (let i = 0; i < 5; i++) l.rect(-11 + i * 5, -16 + i * 1.4, 3, 2, hex('#7a2c22')); if (!f) piece(l, (q) => { q.fill(3, -36, 15, -29, (x, y) => (((x - 9) / 6) ** 2 + ((y + 29) / 6) ** 2 < 1 ? BRASS[x < 8 ? 3 : 2]! : null)); q.rect(8, -38, 3, 3, IRON[3]!); }); }),
  /** O vidro da praça, para onde a fila mudou. */
  low_vidro: strip(64, 84, 32, 72, 3, (l, f) => screen(l, 20, 34, 1, f)),
  /** Arquivo de lâmpadas: as perguntas esperando para serem queimadas. */
  low_arquivo: strip(52, 72, 26, 60, 2, (l, f) => { piece(l, (q) => { q.rect(-19, -46, 39, 48, WOOD[1]!); q.rect(-21, -49, 43, 5, BRASS[2]!); q.rect(-21, -49, 43, 1, BRASS[3]!); }); for (let j = 0; j < 3; j++) { l.rect(-16, -42 + j * 15, 33, 12, INK); for (let i = 0; i < 4; i++) { const on = (i * 3 + j * 5 + f) % 4 !== 0; if (on) l.disc(-11 + i * 7.6, -37 + j * 15, 4.4, hex('#ffe95e', 70)); l.disc(-11 + i * 7.6, -37 + j * 15, 2.7, on ? VOLT[2]! : HULL[1]!); l.disc(-12 + i * 7.6, -38 + j * 15, 1, on ? hex('#ffffff') : HULL[3]!); l.rect(-12 + i * 7.6, -34 + j * 15, 3, 3, BRASS[1]!); } } }),
  /** Brinquedos abertos para ver como funcionavam, e nunca fechados de novo. */
  low_brinquedos: strip(52, 44, 26, 34, 2, (l, f) => { piece(l, (q) => { q.rect(-18, -13, 26, 14, WOOD[2]!); q.rect(-18, -13, 26, 2, WOOD[3]!); }); piece(l, (q) => { gear(q, -10, -17, 5, BRASS, 0, 8); q.limb(-2, -14, 3, -24, 1.6, 1.4, IRON); q.ball(3, -26, 3.6, 3.6, SKIN); }); if (f) piece(l, (q) => { q.poly([[10, 1], [22, 1], [22, -8], [18, -13], [14, -8], [10, -8]], ramp('#5a1c22', '#94323a', '#cc5a54')[1]!); q.ball(13, 2, 2.6, 2.6, IRON); }); else piece(l, (q) => { q.ball(16, -4, 6, 6, COPPER); q.lock(16, -4, 22, -14, 13, -14, 1.6, IRON, 0); }); }),
  /** O para-raios da sala, com o andaime. Quem está na ponta é o próprio Voltaire. */
  pararaio: strip(120, 176, 60, 160, 2, (l, f) => { piece(l, (q) => { q.ball(0, 0, 44, 14, STONE); q.ball(0, -7, 35, 11, STONE, 0.1); }); for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 28, -6, s * 9, -92, 3.6, 2.8, COPPER); }); for (let i = 0; i < 4; i++) { const y = -18 - i * 20, w = 25 - i * 4.4; piece(l, (q) => { q.limb(-w, y, w - 4.4, y - 20, 1.5, 1.5, IRON); q.limb(w, y, -w + 4.4, y - 20, 1.5, 1.5, IRON); q.limb(-w, y, w, y, 1.7, 1.7, BRASS); }); } piece(l, (q) => { q.rect(-19, -100, 39, 8, BRASS[2]!); q.rect(-19, -100, 39, 2, BRASS[3]!); q.ball(0, -90, 9, 5, GLASS); }); if (f) for (const s of [-1, 1]) arcs(l, s * 18, -96, s * 32, -112, s + 4, 5); }),
  ...Object.fromEntries([0, 1, 2].map((k) => [`lampada_${['escuro', 'mar', 'mestre'][k]!}`, strip(48, 64, 24, 56, 4, (l, f) => lamp(l, k, f))])),
};
export const TOWER_SHOTS: Record<string, PropSprite> = {
  rebite: set(30, 16, 16, 8, 2, (l, f) => { for (let i = 0; i < 4; i++) l.disc(-4 - i * 3, f ? 0.6 : -0.6, 2.4 - i * 0.5, VOLT[Math.max(0, 2 - i)]!); piece(l, (q) => { q.rect(-3, -2, 9, 4, IRON[3]!); q.ball(-3, 0, 2, 3.6, IRON); q.poly([[6, -2], [10, 0], [6, 2]], IRON[4]!); }); }),
  centelha: set(34, 30, 17, 15, 4, (l, f) => { l.disc(0, 0, 9, hex('#ffe95e', 70)); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + f * 0.8, [x, y] = polar(0, 0, a, 11); arcs(l, 0, 0, x, y, i + f * 3, 2.6); } l.disc(0, 0, 4.6, VOLT[2]!); l.disc(0, 0, 2.6, VOLT[4]!); }),
  caco: set(34, 26, 17, 13, 2, (l, f) => { l.disc(-6, 0, 6, hex('#9fe8d8', 60)); piece(l, (q) => { q.poly([[13, 0], [1, -7], [-9, -4], [-5, 3], [2, 6]], (x, y) => GLASS[y < -1 ? 4 : x < 0 ? 2 : 3]!); }); l.line(-3, -3, 6, -1, hex('#ffffff')); if (f) l.line(-12, 0, -8, 0, LIVE[2]!, 2); }),
  esfera: set(56, 56, 28, 28, 4, (l, f) => { l.disc(0, 0, 22, hex('#4a8bea', 60)); piece(l, (q) => q.ball(0, 0, 13, 13, ramp('#1c3f8a', '#4a8bea', '#9fd8ff', '#ffffff')), hex('#0e1c44')); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + f * 0.7, [x0, y0] = polar(0, 0, a, 10), [x, y] = polar(0, 0, a + 0.4, 24); arcs(l, x0, y0, x, y, i * 3 + f, 4, LIVE); } l.disc(-3, -4, 3, hex('#ffffff')); }),
  /** Estaca que o Dínamo cospe da coroa. */
  estaca: set(24, 72, 12, 64, 2, (l, f) => { piece(l, (q) => { q.limb(0, 0, 0, -40, 2.4, 1.8, BRASS); q.ball(0, -14, 4, 3.6, COPPER); q.ball(0, -26, 3.4, 3, COPPER); q.poly([[-4, -38], [5, -38], [0.5, -54]], IRON[4]!); }); if (f) { l.disc(0, -48, 6, hex('#9fd8ff', 120)); l.disc(0, -48, 3, hex('#ffffff')); } }),
};
export const TOWER_RELICS: Record<string, (l: Img) => void> = {
  // Uma interrogação quebrada em duas, com a faísca entre as metades.
  pergunta_partida: (l) => { piece(l, (q) => { for (let i = 0; i < 9; i++) { const [x0, y0] = polar(-1, -6, Math.PI + i * 0.42, 7), [x1, y1] = polar(-1, -6, Math.PI + (i + 1) * 0.42, 7); q.limb(x0, y0, x1, y1, 2.6, 2.6, BRASS); } }); piece(l, (q) => { q.limb(6, 1, 1, 5, 2.6, 2.6, COPPER); q.limb(1, 5, 1, 8, 2.6, 2.6, COPPER); q.ball(1, 13.5, 2.8, 2.5, COPPER); }); arcs(l, 5, -4, 11, 3, 2, 3); arcs(l, 11, 3, 5, 6, 4, 2); },
  // Carretel de linha, com o raio ainda na ponta.
  linha_de_pipa: (l) => { piece(l, (q) => { q.rect(-11, 3, 19, 3, WOOD[3]!); q.rect(-11, 12, 19, 3, WOOD[3]!); q.fill(-9, 6, 6, 12, (_x, y) => CREAM[Math.round(y) % 2 ? 2 : 0]!); }); piece(l, (q) => { q.poly([[6, -15], [13, -7], [5, 0], [-1, -9]], (x, y) => ramp('#94323a', '#cc5a54', '#f08a74')[x + y < -4 ? 2 : x > 6 ? 0 : 1]!); }); l.line(6, -15, 5, 0, CREAM[3]!); arcs(l, 5, 0, -3, 6, 3, 2); },
  // Garrafão prestes a estourar.
  vidro_cheio: (l) => { l.disc(0, 1, 13, hex('#ffe95e', 70)); piece(l, (q) => { q.fill(-10, -8, 10, 13, (x, y) => (Math.abs(x / 9.6) ** 3 + Math.abs((y - 2) / 10.6) ** 3 <= 1 ? mix(VOLT[2]!, x < -3 ? VOLT[4]! : VOLT[1]!, 0.4) : null)); q.rect(-6, -11, 13, 4, COPPER[3]!); q.ball(0, -13, 2.6, 2.4, BRASS); }); arcs(l, 0, -7, -5, 10, 1, 3, LIVE); arcs(l, 0, -7, 6, 9, 4, 3, LIVE); l.line(5, -4, 9, 1, INK); l.line(9, 1, 6, 5, INK); },
  // Pegada de cobre que não esfria.
  rastro_de_cobre: (l) => { for (let i = 0; i < 3; i++) piece(l, (q) => { const x = -8 + i * 8, y = 9 - i * 9; q.ball(x, y, 4, 3, COPPER); q.ball(x + 4, y - 3.4, 2.6, 2, COPPER); }); arcs(l, -13, 12, 0, 0, 2, 4, LIVE); arcs(l, 0, 0, 13, -13, 5, 4, LIVE); l.disc(12, -12, 2, hex('#ffffff')); },
  // Oito raios em volta de um ponto que ninguém ouviu.
  oitavo: (l) => { l.disc(0, 0, 14, hex('#ffe95e', 60)); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2, last = i === 0, [x0, y0] = polar(0, 0, a, 5), [x, y] = polar(0, 0, a, last ? 15 : 11.5); if (last) piece(l, (q) => q.poly([[1, -15], [-4, -8], [0, -8], [-2, -3], [5, -10], [1, -10]], VOLT[4]!)); else arcs(l, x0, y0, x, y, i, 2.2); } piece(l, (q) => q.ball(0, 0, 4.4, 4.4, VOLT, 0.1)); l.disc(0, 0, 1.6, INK); },
};

// ---- para as cinemáticas
/** Pipa de pano remendado, com a rabiola ao vento. */
function kite(l: Img, f: number): void { const w = Math.sin((f / 4) * TAU) * 4, R = KIDS[0]!.coat; for (let i = 0; i < 5; i++) { const x0 = -2 - i * 6, y0 = 20 + i * 7 + Math.sin(i * 1.2 + f * 1.5) * 4, x1 = -2 - (i + 1) * 6, y1 = 20 + (i + 1) * 7 + Math.sin((i + 1) * 1.2 + f * 1.5) * 4; l.line(x0, y0, x1, y1, CREAM[2]!); l.poly([[x1 - 4, y1 - 3], [x1 + 4, y1 + 3], [x1 + 4, y1 - 3], [x1 - 4, y1 + 3]], i % 2 ? VOLT[1]! : BLUE[3]!); } piece(l, (q) => q.poly([[2 + w * 0.3, -24], [17, -3 + w * 0.4], [-2, 20], [-15, -5 - w * 0.4]], (x, y) => (x * 0.4 + y < -4 ? (x < 0 ? R[3]! : BLUE[2]!) : x < 0 ? VOLT[1]! : R[2]!))); l.line(2 + w * 0.3, -24, -2, 20, WOOD[1]!); l.line(-15, -5 - w * 0.4, 17, -3 + w * 0.4, WOOD[1]!); }
/** A mão do Voltaire, de luva. 0 aberta, 1 meio fechada, 2 fechada; a linha da pipa dá três voltas no pulso.
 * `front`: só os dedos que passam na frente do que ela segura. A cena desenha a mão, o objeto e, por cima, estes dedos: ver `held`, em apps/client/src/story/neve.ts. */
function hand(l: Img, f: number, front = false): void {
  const GLOVE = ramp('#1a1626', '#332c44', '#564c6c', '#857a9c', '#b8aed0'), cuff = ramp('#3a2a10', '#8c6a30', '#d8b058', '#fff0b0'), SLEEVE = ramp('#1c1830', '#2e2850', '#4a4278', '#6a60a0'), EDGE = hex('#0b080d');
  type P = readonly [number, number];
  const sleeve = (): void => {
    piece(l, (q) => { q.poly([[-150, -20], [-44, -14], [-40, 2], [-44, 18], [-150, 27]], (_x, y) => SLEEVE[y < -7 ? 3 : y < 4 ? 2 : y < 13 ? 1 : 0]!); q.poly([[-48, -15], [-39, -14], [-36, 2], [-39, 18], [-48, 19], [-45, 2]], (_x, y) => cuff[y < -6 ? 3 : y < 9 ? 2 : 1]!); });
    for (const x of [-32, -28, -24]) { for (let t = 0; t <= 1; t += 0.05) l.disc(x + Math.sin(t * Math.PI) * 2.4, -5.4 + t * 15, 1.1, INK); for (let t = 0; t <= 1; t += 0.05) l.disc(x + Math.sin(t * Math.PI) * 2.4, -5.4 + t * 15, 0.6, CREAM[3]!); } for (let t = 0; t <= 1; t += 0.03) l.disc(-24 - t * 8 + Math.sin(t * 5) * 2, 9 + t * 22, 0.6, CREAM[3]!);
  };
  if (f === 2) { // punho: quatro dedos dobrados e o polegar, que na mão aberta está no alto, descendo por cima deles
    if (!front) piece(l, (q) => { q.limb(-46, 3, -20, 3, 8, 8.6, GLOVE); q.limb(-20, 3, -4, 2, 8.6, 13, GLOVE); q.ball(3, 1, 16, 14, GLOVE); }, EDGE);
    for (let i = 0; i < 4; i++) piece(l, (q) => { const y = -10 + i * 6.6, out = [15, 18.6, 18, 14.6][i]!; q.limb(out, y, out - 15, y + 1.4, 4.2, 3.8, GLOVE, 0.12); }, EDGE);
    piece(l, (q) => { q.limb(-15, -4, -3, -11, 5.6, 4.9, GLOVE); q.limb(-3, -11, 10.6, -3.4, 4.9, 3.6, GLOVE, 0.12); }, EDGE);
    return front ? undefined : sleeve();
  }
  const bend = f ? 1 : 0, tips: readonly (readonly [P, P, P, number])[] = f ? [[[7, -7], [21, -13], [24, -3], 4], [[10, -2], [27, -7], [31, 3], 4.4], [[10, 4], [27, 2], [30, 11], 4.4], [[7, 10], [22, 10], [24, 17], 4]] : [[[7, -7], [23, -13], [36, -17], 4], [[10, -2], [29, -5], [44, -7], 4.4], [[10, 4], [30, 4.4], [45, 4], 4.4], [[7, 10], [26, 13], [38, 14.6], 4]];
  if (front) { if (f) for (const [, b, c, w] of tips) piece(l, (q) => q.limb(...b, ...c, w * 0.9, w * 0.66, GLOVE, 0.08), EDGE); return; }
  piece(l, (q) => { q.limb(-46, 3, -20, 3, 8, 8.6, GLOVE); q.limb(-20, 3, -6, 2, 8.6, 13, GLOVE); q.ball(-1, 1.6, 16, 14, GLOVE); }, EDGE);
  for (const [a, b, c, w] of tips) piece(l, (q) => { q.limb(...a, ...b, w, w * 0.9, GLOVE); q.limb(...b, ...c, w * 0.9, w * 0.66, GLOVE, 0.08); }, EDGE);
  piece(l, (q) => { q.limb(-13, -5, -1, -16 + bend * 3, 5.4, 4.6, GLOVE); q.limb(-1, -16 + bend * 3, 12 + bend * 3, -21 + bend * 9, 4.6, 3.2, GLOVE, 0.1); }, EDGE);
  l.fill(-13, -7, 11, 12, (x, y) => (((x + 1) / 11.5) ** 2 + ((y - 2.6) / 8.4) ** 2 <= 1 ? GLOVE[1]! : null)); sleeve();
}
/** Mão de criança, vinda da direita. 0 aberta, 1 fechada em volta da linha. */
function smallHand(l: Img, f: number, front = false): void {
  const S = ramp('#d89a86', '#f2c4ac', '#fde2d0', '#fff6ec'), EDGE = hex('#8a5444'), FOLD = hex('#cf9280'), coat = KIDS[0]!.coat;
  if (front && !f) return;
  if (f) { if (!front) piece(l, (q) => { q.limb(32, 1, 12, 1, 5.4, 6, S); q.ball(3, 1, 11, 9.4, S, 0.1); }, EDGE); for (let i = 0; i < 4; i++) piece(l, (q) => { const y = -6 + i * 4.3, out = [-9.6, -11.6, -11.2, -9][i]!; q.limb(out, y, out + 10, y + 0.8, 2.7, 2.4, S, 0.15); }, FOLD); piece(l, (q) => { q.limb(13, -4, 4.6, -7.6, 3.8, 3.3, S); q.limb(4.6, -7.6, -5, -2, 3.2, 2.4, S, 0.15); }, FOLD); }
  else { piece(l, (q) => { q.limb(32, 1, 12, 1, 5.4, 6, S); q.ball(3, 1, 11, 9.4, S, 0.1); for (const [y0, x, y, w] of [[-5, -18, -9, 2.6], [-1, -22, -3, 2.8], [3, -22, 3, 2.8], [6.6, -17, 8.6, 2.5]] as const) q.limb(-3, y0, x, y, w, w * 0.72, S, 0.1); q.limb(8, -6, 0, -13, 3.4, 2.9, S); q.limb(0, -13, -7, -16, 2.9, 2.1, S, 0.1); }, EDGE); l.fill(-5, -4, 10, 7, (x, y) => (((x - 2.6) / 7) ** 2 + ((y - 1.4) / 4.8) ** 2 <= 1 ? S[1]! : null)); }
  if (!front) piece(l, (q) => { q.poly([[132, -15], [31, -8], [28, 1], [31, 11], [132, 18]], (_x, y) => coat[y < -3 ? 3 : y < 7 ? 2 : 1]!); q.rect(28, -9, 5, 21, CREAM[2]!); q.rect(28, -9, 5, 6, CREAM[3]!); });
}
/** O pai que chega tarde, para o gancho: de costas para o relógio. 0 a 5 andando. */
function father(l: Img, f: number): void {
  const r = rig('walk', f), hip = -16 + r.bob, sh = -34 + r.bob; legs(l, r, hip, 2.8, HULL, LEATHER); piece(l, (q) => q.poly([[-9, hip + 7], [8, hip + 7], [8, sh + 4], [4, sh], [-5, sh], [-8, sh + 4]], (x, y) => BLUE[Math.max(0, Math.min(3, Math.round(2.2 - x / 7 - (y - sh) / 26)))]!)); piece(l, (q) => { q.limb(5, sh + 4, 8, sh + 14, 2.8, 2.4, BLUE); }); piece(l, (q) => { q.rect(2, sh + 20, 14, 9, BRASS[1]!); q.rect(2, sh + 20, 14, 2, BRASS[3]!); for (const k of [5, 12]) q.rect(k, sh + 17, 1.4, 3, LEATHER[2]!); q.rect(5, sh + 16, 8.4, 1.6, LEATHER[2]!); }); piece(l, (q) => fist(q, 9, sh + 16.6, 0, [8, sh + 6], 2.5, SKIN));
  piece(l, (q) => q.ball(1, sh - 6, 6.2, 6.6, SKIN)); piece(l, (q) => { q.fill(-7, sh - 17, 9, sh - 7, (x, y) => (((x - 0.5) / 7.4) ** 2 + ((y - sh + 8) / 7.6) ** 2 < 1 ? HULL[x < 0 ? 3 : 2]! : null)); q.rect(1, sh - 9, 10, 2, HULL[1]!); }); l.rect(3, sh - 6, 2, 2, INK); l.line(3, sh - 2, 6, sh - 2, hex('#7a4030')); l.line(-1, sh - 3, 1, sh - 1, hex('#b8806a'));
}
const grain = noise(17);
export const TOWER_POSTERS: Record<string, PropSprite> = {
  ...DYNAMO_PARTS(2),
  pipa: set(76, 96, 42, 32, 4, kite, 3), mao_voltaire: set(208, 80, 148, 40, 3, hand, 3), mao_menina: set(160, 44, 30, 22, 2, smallHand, 3), mao_voltaire_dedos: set(72, 64, 32, 32, 3, (l, f) => hand(l, f, true), 3), mao_menina_dedos: set(44, 36, 22, 18, 2, (l, f) => smallHand(l, f, true), 3),
  /** A menina: 0 a 5 andando, 6 olhando o vidro, 7 olhando para cima, 8 e 9 com o braço erguido. */
  menina: set(52, 52, 24, 46, 10, (l, f) => child(l, KIDS[0]!, f < 6 ? 'anda' : f === 6 ? 'olha' : f === 7 ? 'cima' : 'aponta', f), 3),
  crianca_a: set(52, 52, 24, 46, 3, (l, f) => child(l, KIDS[1]!, f === 0 ? 'olha' : f === 1 ? 'cima' : 'aponta', f, f === 0), 3), crianca_b: set(52, 52, 24, 46, 3, (l, f) => child(l, KIDS[2]!, f === 0 ? 'olha' : f === 1 ? 'cima' : 'aponta', f, f === 0), 3), menina_vidro: set(52, 52, 24, 46, 1, (l) => child(l, KIDS[0]!, 'olha', 0, true), 3),
  pai: set(56, 72, 26, 62, 6, father, 3), vidro_torre: set(120, 100, 60, 92, 2, (l, f) => screen(l, 46, 66, f, 0), 2),
  /** Um andar da torre visto de dentro, para o Dínamo montar o corpo com ele. */
  andar: set(200, 60, 100, 50, 1, (l) => { piece(l, (q) => { q.fill(-90, -44, 90, 0, (x, y) => STONE[Math.max(0, Math.min(4, Math.round(2.4 - x / 90 - ((Math.round(y) + 90) % 11 === 0 ? 1 : 0) + (grain(x / 9, y / 9) - 0.5))))]!); q.rect(-95, -48, 191, 6, COPPER[2]!); q.rect(-95, -48, 191, 2, COPPER[4]!); q.rect(-95, -3, 191, 6, COPPER[2]!); }); for (let i = 0; i < 6; i++) { l.rect(-72 + i * 27, -34, 12, 20, INK); l.rect(-70 + i * 27, -32, 8, 16, VOLT[i % 3 ? 2 : 1]!); } }, 2),
  engenheiro: set(104, 84, 42, 74, 6, (l, f) => engenheiro(l, 'walk', f), 3), repetidor: set(104, 84, 42, 74, 6, (l, f) => repetidor(l, 'walk', f), 3), lampada: set(48, 64, 24, 56, 4, (l, f) => lamp(l, 0, f), 3), pararaio: set(120, 176, 60, 160, 2, (l, f) => l.blit(TOWER_PROPS['pararaio']!.frames[f]!), 1),
};
