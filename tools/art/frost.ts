import { fist } from './grip.ts';
import { MAPS, type MapId, TILE } from '@bm/sim';
import { gear, saw } from './company.ts';
import { drawNivea } from './mages/nivea.ts';
import { FOOT_X, FOOT_Y, FRAME } from './parts.ts';
import { pose } from './pose.ts';
import { type Act, BRASS, COAT, INK, IRON, LEATHER, N, SKIN, WOOD, legs, piece, polar, rig, set } from './foes.ts';
import type { PropSprite } from './props.ts';
import { Img, type RGBA, type Ramp, hex, mix, noise, ramp, seeded, tone } from './raster.ts';

/** As Ruínas de Gelo: quem serra o lago, o Quebra-Gelo em peças, os blocos com lembranças dentro e as relíquias da Nívea. Tudo olha para a direita. */
const TAU = Math.PI * 2;
const HOT = ramp('#5a1408', '#c2380f', '#ff8a2a', '#ffd76b', '#fff6d0'), STEEL = ramp('#23262f', '#474c5a', '#767d8f', '#aab2c2', '#e2e8f2'), COPPER = ramp('#33150e', '#6b2e1a', '#a8522a', '#d98548', '#ffc488');
const ICE = ramp('#1f4a74', '#3f86b8', '#7cc0e0', '#b8e8f8', '#ffffff'), PALE = ramp('#5a9cc4', '#92cbe6', '#c4ecfa', '#ecfbff', '#ffffff'), SNOW = ramp('#7f9ab8', '#b0c6dc', '#d8e6f2', '#f6fbff'), DIRT = ramp('#2c333e', '#4c5866', '#74828f', '#a2b0ba', '#ced8de');
const PARKA = ramp('#10222e', '#1f3f50', '#34667c', '#5a93a8'), FUR = ramp('#5a4a3a', '#94806a', '#cbb89c', '#f0e4cc'), HULL = ramp('#12161f', '#232a38', '#3a4456', '#586478', '#8290a4'), REDLEAD = ramp('#2c0c0e', '#571a18', '#8a2c22', '#b84630', '#d86a48');
const ICE_INK = hex('#143250');
const rivets = (l: Img, pts: readonly (readonly [number, number])[], c: Ramp = BRASS): void => { for (const [x, y] of pts) { l.disc(x, y, 1.3, c[0]!); l.set(x, y - 0.5, c[3]!); } };
const puff = (l: Img, x: number, y: number, t: number, k = 1): void => { for (let i = 0; i < 3; i++) { const q = (t + i / 3) % 1; l.disc(x - q * 7 * k, y - q * 13 * k, (1.8 + q * 3.6) * k, hex('#dfe6ee', Math.round(150 * (1 - q)))); } };

// ---- gente e máquinas
/** Serrador: parca, óculos de latão, e uma serra de bancada que anda na frente dele sobre duas pernas de cobre. */
function serrador(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -15 + r.bob, sh = -31 + r.bob, x = a === 'walk' ? 0 : a === 'wind' ? -5 - f : 1, push = a === 'hit' ? [9, 8, 3][f]! : a === 'wind' ? -4 - f * 2 : 0, up = a === 'wind' ? -4 - f * 3 : 0, step = a === 'walk' ? Math.sin((f / 6) * TAU) * 5 : 0, turn = f * 0.8;
  piece(l, (q) => { q.limb(x - 11, sh + 2, x - 10, hip - 1, 5.4, 5.4, COPPER); q.rect(x - 16, sh + 7, 11, 3, BRASS[2]!); q.limb(x - 12, sh - 2, x - 12, sh - 10, 1.8, 1.8, IRON); }); puff(l, x - 12, sh - 13, f / 6);
  legs(l, r, hip, 3.2, PARKA, LEATHER, 4);
  // bancada
  piece(l, (q) => q.limb(13.6 + push, -18 + up, 10.4 + push, -28 + up, 1.4, 1.4, IRON));
  for (const s of [-1, 1]) piece(l, (q) => { q.limb(16 + push, -17 + up, 20 + push + s * step + s * 3, -8 + up * 0.4, 2, 1.8, COPPER); q.limb(20 + push + s * step + s * 3, -8 + up * 0.4, 17 + push + s * step + s * 5, 0, 1.8, 1.5, COPPER); q.rect(14 + push + s * step + s * 5, -1, 7, 2, IRON[2]!); });
  piece(l, (q) => saw(q, 31 + push, -14 + up, 13, turn)); piece(l, (q) => { q.poly([[9 + push, -22 + up], [31 + push, -24 + up], [33 + push, -17 + up], [11 + push, -13 + up]], COPPER[2]!); q.line(9 + push, -22 + up, 31 + push, -24 + up, COPPER[4]!); }); piece(l, (q) => gear(q, 18 + push, -18 + up, 4.6, BRASS, turn, 7));
  if (a === 'hit') for (let i = 0; i < 9; i++) l.disc(40 + push - i * 3, -2 - Math.abs(Math.sin(i * 1.9 + f)) * 13, 1.6, PALE[2 + (i % 3)]!);
  piece(l, (q) => { q.poly([[-8, hip + 6], [9, hip + 6], [x + 9, sh + 5], [x + 5, sh], [x - 6, sh], [x - 9, sh + 5]], (px, py) => PARKA[Math.max(0, Math.min(3, Math.round(2.4 - (px - x) / 7 - (py - sh) / 24)))]!); q.rect(-8, hip + 5, 18, 3, FUR[2]!); q.rect(-7, hip - 2, 16, 3, LEATHER[2]!); });
  piece(l, (q) => { q.limb(x + 4, sh + 4, x + 8 + push * 0.4, sh + 11, 3.6, 3, PARKA); q.limb(x + 8 + push * 0.4, sh + 11, 11 + push, -23 + up, 2.8, 2.2, PARKA); }); piece(l, (q) => fist(q, 12 + push, -23 + up, -1.9, [x + 6 + push * 0.4, sh + 11], 3.2, LEATHER));
  piece(l, (q) => { q.ball(x + 1, sh - 6, 8.6, 8.4, FUR); }); piece(l, (q) => q.ball(x + 3, sh - 5.6, 5.8, 6, SKIN)); piece(l, (q) => { q.poly([[x - 1, sh - 3], [x + 9, sh - 3], [x + 8, sh + 2], [x + 1, sh + 3]], PARKA[1]!); });
  for (const k of [2, 7]) { piece(l, (q) => q.ball(x + k, sh - 7, 2.9, 2.7, BRASS)); l.disc(x + k, sh - 7, 1.5, a === 'walk' ? PALE[2]! : HOT[3]!); }
}
/** Mergulhador: escafandro de latão com fornalha nas costas, e um arpéu preso ao punho. */
function mergulhador(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -14 + r.bob, sh = -31 + r.bob, x = r.lean * 0.6, RUBBER = ramp('#1c1410', '#3b2a20', '#634834', '#8f6c4c');
  piece(l, (q) => { q.limb(x - 12, sh + 3, x - 11, hip + 1, 6, 6, COPPER); q.rect(x - 18, sh + 6, 13, 3, BRASS[2]!); }); l.disc(x - 13, sh + 13, 2.6, HOT[2]!); l.disc(x - 13, sh + 13, 1.3, HOT[4]!); puff(l, x - 14, sh - 3, f / 6);
  for (const s of [-1, 1]) { const fx = s * 5 + s * r.step * 5, up = Math.max(0, s * r.step) * 3; piece(l, (q) => { q.limb(s * 3, hip, fx, -5 - up, 4.6, 4.2, RUBBER); q.poly([[fx - 6, 1 - up], [fx + 7, 1 - up], [fx + 5, -5 - up], [fx - 5, -5 - up]], IRON[2]!); q.rect(fx - 5, -6 - up, 10, 2, BRASS[2]!); }); }
  piece(l, (q) => { q.ball(x * 0.7, (hip + sh) / 2 + 2, 10.5, 11.5, RUBBER); q.rect(-9, hip - 1, 19, 4, LEATHER[1]!); for (const k of [-6, 0, 6]) q.rect(k - 1, hip, 4, 4, IRON[3]!); });
  piece(l, (q) => { q.poly([[x - 10, sh + 5], [x + 11, sh + 5], [x + 8, sh - 1], [x - 7, sh - 1]], BRASS[2]!); q.line(x - 9, sh + 4, x + 10, sh + 4, BRASS[0]!); }); rivets(l, [[x - 6, sh + 2], [x + 0, sh + 2], [x + 6, sh + 2]]);
  const arm = a === 'walk' ? 0.55 + Math.sin((f / 6) * TAU) * 0.16 : a === 'wind' ? -0.5 - f * 0.25 : [-0.05, 0, 0.3][f]!, [ex, ey] = polar(x + 6, sh + 5, arm + 0.35, 8), [hx, hy] = polar(ex, ey, arm - 0.2, 8), [tx, ty] = polar(hx, hy, arm, a === 'hit' ? [17, 13, 9][f]! : 9);
  piece(l, (q) => { q.limb(x - 7, sh + 5, x - 9, hip - 1, 4, 3.6, RUBBER); q.ball(x - 9, hip + 1, 3.4, 3.2, BRASS); });
  piece(l, (q) => { q.limb(hx, hy, tx, ty, 1.6, 1.6, STEEL); q.lock(tx, ty, tx + 9, ty - 1, tx + 7, ty + 8, 2.6, STEEL, 0.3); q.lock(tx, ty, tx + 8, ty - 2, tx + 5, ty - 8, 2.2, STEEL, 0.3); });
  piece(l, (q) => { q.limb(x + 6, sh + 5, ex, ey, 4.2, 3.8, RUBBER); q.limb(ex, ey, hx, hy, 4, 4.4, BRASS); });
  piece(l, (q) => { q.ball(x + 1, sh - 9, 10.4, 10.2, BRASS, 0.04); q.rect(x - 7, sh - 1, 17, 3, BRASS[1]!); }); piece(l, (q) => q.ball(x + 5, sh - 9, 5.8, 5.8, COPPER)); l.disc(x + 5, sh - 9, 4, hex('#0e2a30')); l.disc(x + 5, sh - 9, 2.8, a === 'walk' ? hex('#9fe8c8') : HOT[3]!); l.line(x + 5, sh - 14, x + 5, sh - 4, COPPER[1]!); l.line(x, sh - 9, x + 10, sh - 9, COPPER[1]!); piece(l, (q) => q.ball(x - 5, sh - 11, 2.8, 2.8, COPPER)); rivets(l, [[x, sh - 17], [x - 4, sh - 15]]);
}
/** Cão a vapor: costelas de latão com a brasa dentro, focinho de chapa e um cano no lugar do rabo. */
function cao(l: Img, a: Act, f: number): void {
  const p = (f / 6) * TAU, run = a === 'walk', L = a === 'wind' ? -5 - f * 2 : a === 'hit' ? [8, 6, 1][f]! : 0, b = run ? Math.sin(p * 2) * 1.6 : a === 'wind' ? 3 : -2, y = -15 + b, jaw = a === 'hit' ? [6, 4, 1][f]! : a === 'wind' ? 3 : 1;
  for (const [i, bx] of [[0, -11], [1, -8], [2, 9], [3, 12]] as const) { const s = run ? Math.sin(p + (i % 2) * 2.6 + (i > 1 ? 1.4 : 0)) : a === 'hit' ? (i > 1 ? 1 : -1) : 0.1, up = run ? Math.max(0, Math.cos(p + (i % 2) * 2.6 + (i > 1 ? 1.4 : 0))) * 4 : 0, c = i % 2 ? STEEL : IRON; piece(l, (q) => { const kx = bx + L * 0.6 + s * 4 + (i > 1 ? 2 : -3), ky = -7 - up * 0.5; q.limb(bx + L * 0.6, y + 3, kx, ky, 2.6, 1.8, c); q.limb(kx, ky, bx + L * 0.4 + s * 8, -1 - up, 1.8, 1.5, c); q.rect(bx + L * 0.4 + s * 8 - 2, -1 - up, 6, 2, IRON[3]!); }); }
  piece(l, (q) => { q.limb(-14 + L, y - 1, -20 + L, y - 10, 1.8, 2.2, COPPER); }); puff(l, -21 + L, y - 13, f / 6, 0.8);
  piece(l, (q) => { q.limb(-11 + L, y, 10 + L, y - 2, 7, 8.4, STEEL); }); for (let i = 0; i < 4; i++) { l.fill(-9 + i * 5 + L, y - 5, -7 + i * 5 + L, y + 4, (_, v) => HOT[v < y - 2 ? 2 : v < y + 2 ? 3 : 1]!); } l.line(-14 + L, y - 7, 12 + L, y - 9, BRASS[3]!, 2);
  piece(l, (q) => q.limb(11 + L, y - 4, 18 + L, y - 11, 4.6, 4, IRON)); piece(l, (q) => gear(q, 9 + L, y - 1, 4, BRASS, f * 0.4, 7));
  piece(l, (q) => { q.poly([[17 + L, y - 8], [29 + L, y - 6 + jaw], [27 + L, y - 3 + jaw], [17 + L, y - 5]], STEEL[1]!); }); for (const k of [21, 24, 27]) l.poly([[k + L, y - 9], [k + 2 + L, y - 9], [k + 1 + L, y - 6]], hex('#ffffff'));
  piece(l, (q) => { q.poly([[13 + L, y - 9], [14 + L, y - 18], [22 + L, y - 18], [32 + L, y - 12], [31 + L, y - 9]], (px, py) => STEEL[Math.max(1, Math.min(4, Math.round(3 - (px - 20 - L) / 9 - (py - y + 14) / 5)))]!); q.poly([[14 + L, y - 17], [11 + L, y - 26], [18 + L, y - 18]], STEEL[3]!); q.poly([[18 + L, y - 17], [17 + L, y - 25], [22 + L, y - 18]], STEEL[2]!); }); l.poly([[21 + L, y - 15], [26 + L, y - 13], [21 + L, y - 12]], HOT[3]!); l.set(23 + L, y - 14, HOT[4]!);
}
/** Estufa ambulante: barriga de ferro fundido, três pés de leão, e o gelo pingando em volta. */
function estufa(l: Img, a: Act, f: number): void {
  const p = (f / 6) * TAU, w = a === 'walk' ? Math.sin(p) * 1.6 : 0, L = a === 'wind' ? -3 : a === 'hit' ? [4, 3, 1][f]! : 0, sq = a === 'wind' ? 1.5 + f : a === 'hit' ? [-2, -1, 0][f]! : Math.abs(w) * 0.6, y = -23 + sq, hot = a !== 'walk';
  for (const [s, k] of [[-1, 0], [1, 0], [0, 1]] as const) { const st = a === 'walk' ? Math.sin(p + s * 2 + k * 3) * 3 : 0; piece(l, (q) => { q.lock(s * 9 + L * 0.5, -12 + sq, s * 17 + st, -10, s * 13 + st, 0, 3, IRON, 0.2); q.ball(s * 13 + st + 1, -1, 3.8, 2.4, BRASS); }); }
  piece(l, (q) => { q.limb(-4 + L, y - 13, -5 + L + w, y - 34, 3.6, 3.4, IRON); q.rect(-10 + L + w, y - 37, 11, 4, BRASS[2]!); q.rect(-10 + L + w, y - 37, 11, 1, BRASS[3]!); }); puff(l, -5 + L + w, y - 40, f / 6, 1.3);
  piece(l, (q) => { q.ball(L, y, 16.5, 16, IRON, -0.05); q.rect(-13 + L, y - 15, 27, 4, IRON[3]!); q.rect(-15 + L, y + 9, 31, 3, IRON[3]!); q.rect(-12 + L, y - 18, 25, 3, BRASS[2]!); });
  l.fill(-8 + L, y - 8, 13 + L, y + 7, (px, py) => { const u = (px - 3 - L) / 9.4, v = (py - y) / 7; if (u * u + Math.min(0, v) ** 2 > 1 || v > 1) return null; const k = (hot ? 0.95 : 0.7) - Math.abs(u) * 0.4 + v * 0.25 + 0.14 * Math.sin(px * 0.9 + f * 2 + py); return HOT[Math.max(0, Math.min(4, Math.floor(k * 4.3)))]!; });
  l.ring(3 + L, y - 0.5, 10, 2, BRASS[2]!); for (const k of [-3, 3, 9]) l.line(k + L, y - 8, k + L, y + 6, IRON[1]!); for (const k of [-6, 12]) l.disc(k + L, y - 11.5, 1.4, HOT[3]!);
  if (a === 'hit' && f < 2) for (let i = 0; i < 6; i++) l.disc(16 + L + i * 3, y - 1 + Math.sin(i * 2) * 3, 5 - i * 0.5, HOT[Math.max(1, 4 - Math.floor(i / 2))]!);
}
/** Fiscal: chapéu-coco, sobretudo, prancheta, e um guarda-chuva contra a goteira que ele mesmo mede. */
function fiscal(l: Img, a: Act, f: number): void {
  const r = rig('walk', a === 'walk' ? f : 0), hip = -14 + r.bob, sh = -30 + r.bob, x = a === 'walk' ? 1 : 0, GREY = ramp('#1c1f28', '#343a48', '#555e70', '#838ea2'), blow = a !== 'walk';
  legs(l, { ...r, step: a === 'walk' ? r.step : 0.1 }, hip, 2.4, IRON, LEATHER);
  piece(l, (q) => { q.limb(x - 12, sh + 12, x - 9, sh - 22, 0.9, 0.9, WOOD); q.lock(x - 12, sh + 11, x - 12, sh + 17, x - 16, sh + 14, 1.2, WOOD, 0); q.poly([[x - 32, sh - 16], [x - 26, sh - 26], [x - 9, sh - 33], [x + 10, sh - 26], [x + 17, sh - 16], [x + 8, sh - 19], [x + 1, sh - 16], [x - 8, sh - 19], [x - 16, sh - 16], [x - 24, sh - 19]], (px, py) => IRON[Math.max(0, Math.min(3, Math.round(2.2 - (px - x + 8) / 14 - (py - sh + 24) / 12)))]!); q.line(x - 9, sh - 33, x - 9, sh - 36, IRON[3]!, 2); });
  piece(l, (q) => { q.poly([[-8, hip + 8], [-7, hip - 1], [x - 6, sh + 2], [x - 3, sh], [x + 5, sh], [x + 7, sh + 3], [8, hip], [9, hip + 8]], (px, py) => GREY[Math.max(0, Math.min(3, Math.round(2.3 - (px - x) / 6 - (py - sh) / 28)))]!); q.poly([[x + 1, sh + 1], [x + 5, sh + 1], [x + 3, sh + 9]], hex('#f0ece0')); q.line(x + 3, sh + 2, x + 3, sh + 8, hex('#8a2c22')); });
  piece(l, (q) => { q.limb(x - 4, sh + 4, x - 7, sh + 10, 2.8, 2.5, GREY); q.limb(x - 7, sh + 10, x - 10, sh + 6, 2.4, 2, GREY); }); piece(l, (q) => fist(q, x - 11.3, sh + 4, -1.48, [x - 7, sh + 10], 2.7, SKIN));
  const hx = blow ? x + 9 : x + 12, hy = blow ? sh - 4 : sh + 11; if (blow) piece(l, (q) => { q.limb(hx - 2, hy, hx + 6, hy - 1.4, 1.6, 1.8, BRASS); }); piece(l, (q) => { q.limb(x + 4, sh + 4, x + 9, sh + 9, 2.8, 2.4, GREY); q.limb(x + 9, sh + 9, hx, hy, 2.4, 2.2, GREY); }); if (blow) piece(l, (q) => fist(q, hx + 1, hy - 0.5, -0.2, [x + 9, sh + 9], 2.5, SKIN));
  if (!blow) { piece(l, (q) => { q.poly([[x + 8, sh + 12], [x + 19, sh + 9], [x + 17, sh - 3], [x + 6, sh]], WOOD[3]!); q.poly([[x + 8, sh + 10], [x + 17, sh + 8], [x + 15, sh - 1], [x + 7, sh + 1]], hex('#f4f0e2')); }); for (const k of [2, 4, 6]) l.line(x + 9, sh + 1 + k, x + 14, sh - 0.4 + k, GREY[2]!); piece(l, (q) => fist(q, x + 13, sh + 10, -0.26, [x + 11, sh + 20], 2.6, SKIN)); }
  piece(l, (q) => q.ball(x + 1.5, sh - 6, 5.8, 6, SKIN)); for (const k of [2, 6]) { l.ring(x + k, sh - 6, 2.4, 1, BRASS[3]!); l.set(x + k, sh - 6, INK); } piece(l, (q) => { q.lock(x + 4, sh - 2, x - 1, sh - 1, x - 2, sh - 4, 1.4, LEATHER, 0); q.lock(x + 4, sh - 2, x + 9, sh - 1, x + 10, sh - 4, 1.4, LEATHER, 0); });
  piece(l, (q) => { q.fill(x - 6, sh - 19, x + 9, sh - 10, (px, py) => (((px - x - 1.5) / 6.4) ** 2 + ((py - sh + 10) / 8) ** 2 <= 1 ? IRON[px < x ? 2 : 1]! : null)); q.rect(x - 8, sh - 11, 20, 2, IRON[2]!); q.rect(x - 5, sh - 13, 13, 2, REDLEAD[2]!); });
  if (blow) { if (a === 'hit') for (const k of [-0.5, 0, 0.5]) l.line(hx + 9, hy - 2 + k * 8, hx + 14 + f, hy - 2 + k * 14, hex('#ffffff')); }
}

// ---- o Quebra-Gelo, em peças. Quem monta e move é apps/client/src/render/quebra-gelo.ts; o pivô de cada peça é a junta, e y = 0 é a linha da água.
type Part = [size: readonly [w: number, h: number, ax: number, ay: number], n: number, draw: (l: Img, f: number) => void];
const plate = (x: number, y: number): RGBA => HULL[Math.max(0, Math.min(4, Math.round(2.5 - (y + 34) / 26 - ((Math.round(x) + 300) % 30 === 0 || (Math.round(y) + 300) % 19 === 0 ? 1 : 0))))]!;
const SHIP: Record<string, Part> = {
  /** O casco. 0 inteiro, 1 e 2 cada vez mais rasgado pelo gelo. */
  casco: [[210, 92, 108, 66], 3, (l, f) => {
    piece(l, (q) => { q.poly([[-96, -52], [70, -48], [74, 6], [62, 18], [-78, 18], [-92, 2]], (x, y) => (y > 4 ? REDLEAD[Math.max(0, Math.min(4, Math.round(2.6 - (y - 4) / 8)))]! : plate(x, y))); q.poly([[-98, -56], [72, -52], [72, -46], [-97, -50]], BRASS[2]!); q.line(-98, -56, 72, -52, BRASS[3]!, 2); });
    rivets(l, Array.from({ length: 9 }, (_, i) => [-86 + i * 19, -41 + i * 0.4] as const), STEEL); rivets(l, Array.from({ length: 8 }, (_, i) => [-80 + i * 20, -1] as const), STEEL);
    for (const x of [-74, -54, 46]) { piece(l, (q) => q.ball(x, -28, 6, 6, BRASS)); l.disc(x, -28, 3.8, HOT[1]!); l.disc(x + 0.5, -28.5, 2.4, HOT[3]!); }
    const rip = (pts: readonly (readonly [number, number])[]): void => { for (let i = 0; i + 1 < pts.length; i++) l.line(...pts[i]!, ...pts[i + 1]!, INK, 4); for (let i = 0; i + 1 < pts.length; i++) l.line(...pts[i]!, ...pts[i + 1]!, HOT[2]!, 2); };
    if (f > 0) { rip([[-88, -44], [-78, -32], [-84, -18], [-70, -8]]); rip([[56, -46], [50, -36], [58, -22]]); } if (f > 1) { rip([[-42, -50], [-46, -38], [-38, -28]]); rip([[30, 14], [38, 2], [32, -10], [42, -18]]); rip([[-60, 14], [-54, 4], [-62, -4]]); }
  }],
  /** A boca da fornalha, na barriga do casco: a moldura por cima do fogo que o jogo desenha. */
  fornalha: [[84, 66, 42, 34], 1, (l) => { piece(l, (q) => q.fill(-32, -27, 32, 24, (x, y) => { const o = (x / 31) ** 2 + (Math.min(0, y) / 26) ** 2, i = (x / 24) ** 2 + (Math.min(0, y + 1) / 19) ** 2; return o > 1.02 || (i < 1 && y < 17) ? null : BRASS[y < -12 ? 3 : x > 12 ? 1 : 2]!; })); rivets(l, [[-27, -4], [27, -4], [-27, 12], [27, 12], [0, -23]]); }],
  /** Meia porta blindada, com a dobradiça no pivô. A outra é a mesma, espelhada. */
  porta: [[40, 54, 5, 27], 1, (l) => { piece(l, (q) => { q.fill(0, -20, 24, 18, (x, y) => (((x - 24) / 24) ** 2 + (Math.min(0, y + 1) / 19) ** 2 > 1 ? null : HULL[Math.max(1, Math.min(4, Math.round(3.4 - x / 14 - (y + 10) / 18)))]!)); q.rect(-3, -8, 8, 4, BRASS[2]!); q.rect(-3, 7, 8, 4, BRASS[2]!); }); for (const y of [-6, 0, 6]) l.rect(11, y, 9, 2, INK); }],
  /** Mandíbula de cima: a proa, com o esporão que sobe no gelo. */
  proa: [[142, 96, 22, 62], 1, (l) => {
    piece(l, (q) => { q.poly([[-14, -52], [18, -56], [64, -52], [108, -34], [112, -24], [78, -16], [40, -12], [-12, -8]], plate); q.poly([[16, -57], [64, -53], [109, -35], [108, -30], [62, -46], [16, -50]], BRASS[2]!); q.line(16, -57, 64, -53, BRASS[3]!, 2); q.line(64, -53, 109, -35, BRASS[3]!, 2); });
    piece(l, (q) => { q.poly([[60, -42], [104, -30], [112, -24], [78, -16], [54, -14]], STEEL[2]!); q.line(60, -42, 106, -29, STEEL[4]!, 2); }); rivets(l, [[66, -36], [80, -32], [94, -28], [4, -44], [20, -46], [36, -47]], STEEL);
    for (let i = 0; i < 8; i++) l.poly([[2 + i * 12.6, -14 - i * 1], [13 + i * 12.6, -15 - i * 1], [9 + i * 12.6, 2 - i * 1.1]], i % 2 ? STEEL[3]! : STEEL[4]!); l.line(-4, -11, 104, -20, INK, 2);
  }],
  mandibula: [[126, 62, 16, 22], 1, (l) => { piece(l, (q) => { q.poly([[-10, -8], [40, -6], [94, -12], [74, 12], [40, 26], [-8, 24]], (x, y) => (y > 10 ? REDLEAD[Math.max(0, Math.min(4, Math.round(2.6 - (y - 10) / 7)))]! : plate(x, y))); q.line(-10, -7, 40, -5, STEEL[3]!, 2); q.line(40, -5, 94, -11, STEEL[3]!, 2); }); for (let i = 0; i < 7; i++) l.poly([[4 + i * 12, -6 - i * 0.4], [14 + i * 12, -6 - i * 0.6], [10 + i * 12, -18 - i * 0.4]], STEEL[i % 2 ? 4 : 3]!); piece(l, (q) => gear(q, 0, 4, 9, BRASS, 0.2, 9)); }],
  /** Farol: 0 apagado, 1 âmbar, 2 em brasa. */
  farol: [[34, 34, 17, 17], 3, (l, f) => { piece(l, (q) => { q.ball(0, 0, 11, 11, BRASS); q.poly([[-12, -7], [9, -13], [13, -7], [-10, -1]], IRON[2]!); }); l.fill(-9, -4, 9, 9, (x, y) => (x * x + y * y < 64 && y > -4 + x * -0.3 ? [hex('#2c3440'), HOT[3]!, HOT[2]!][f]! : null)); if (f) l.disc(1, 3, f > 1 ? 2.6 : 3.4, HOT[4]!); }],
  cabine: [[104, 86, 52, 74], 1, (l) => {
    piece(l, (q) => { q.poly([[-40, 0], [38, 0], [34, -34], [-36, -34]], (x, y) => COPPER[Math.max(0, Math.min(4, Math.round(2.4 - x / 34 - (y + 17) / 26)))]!); q.rect(-42, -38, 82, 5, BRASS[2]!); q.rect(-42, -38, 82, 2, BRASS[3]!); q.poly([[-26, -38], [24, -38], [20, -60], [-22, -60]], HULL[3]!); q.rect(-29, -64, 56, 5, BRASS[2]!); q.rect(-29, -64, 56, 2, BRASS[3]!); });
    for (const x of [-18, -4, 10]) { l.rect(x - 4, -55, 10, 10, INK); l.rect(x - 3, -54, 8, 8, HOT[2]!); l.rect(x - 3, -54, 8, 3, HOT[3]!); } for (const x of [-26, -8, 10, 26]) { piece(l, (q) => q.ball(x, -18, 5.4, 5.4, BRASS)); l.disc(x, -18, 3.2, HOT[2]!); }
    // a placa com o nome da Companhia já gasta
    l.rect(-20, -8, 40, 5, HULL[1]!); for (let i = 0; i < 7; i++) l.rect(-17 + i * 5, -7, 3, 3, BRASS[i % 3 ? 2 : 3]!);
  }],
  chamine: [[40, 76, 20, 68], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 0, -50, 10, 9, HULL); q.rect(-12, -58, 25, 8, REDLEAD[3]!); q.rect(-12, -58, 25, 2, REDLEAD[4]!); q.rect(-11, -30, 23, 4, BRASS[2]!); }); rivets(l, [[-6, -20], [4, -20], [-6, -42], [4, -42]], STEEL); }],
  /** Verga do guindaste, em treliça, apontando para a direita. */
  verga: [[112, 40, 14, 20], 1, (l) => { piece(l, (q) => { for (const y of [-7, 7]) q.limb(0, y, 88, y * 0.4, 2.4, 2, COAT); for (let i = 0; i < 8; i++) { const x = i * 11, d = i % 2 ? 1 : -1; q.limb(x, d * (7 - i * 0.5), x + 11, -d * (6.5 - i * 0.5), 1.5, 1.5, COAT); } q.ball(0, 0, 9, 9, IRON); q.ball(0, 0, 4, 4, BRASS); }); piece(l, (q) => gear(q, 88, 0, 6.5, BRASS, 0, 8)); }],
  ancora: [[68, 74, 34, 8], 1, (l) => { piece(l, (q) => { q.ring(0, 0, 6, 2.8, STEEL[3]!); q.limb(0, 6, 0, 48, 4, 4.4, STEEL); q.limb(-13, 13, 13, 13, 2.6, 2.6, STEEL); q.lock(0, 50, -20, 54, -25, 32, 5, STEEL, 0.3); q.lock(0, 50, 20, 54, 25, 32, 5, STEEL, 0.3); }); for (const s of [-1, 1]) piece(l, (q) => q.poly([[s * 25, 24], [s * 31, 38], [s * 18, 36]], STEEL[4]!)); }],
  canhao: [[70, 42, 20, 24], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 38, 0, 8, 6.4, IRON); q.rect(34, -8, 6, 16, BRASS[2]!); q.rect(12, -9, 5, 18, BRASS[2]!); q.ball(-3, 0, 9, 9, IRON); }); piece(l, (q) => gear(q, 0, 2, 7, BRASS, 0, 8)); }],
  arpao: [[58, 34, 12, 17], 1, (l) => { piece(l, (q) => { q.limb(-6, 0, 24, 0, 2.2, 2.2, WOOD); q.poly([[44, 0], [22, -11], [27, 0], [22, 11]], STEEL[4]!); q.poly([[44, 0], [27, 0], [22, 11]], STEEL[2]!); q.ring(-7, 0, 4, 2, STEEL[3]!); }); }],
  /** Hélice de quatro pás, quase de perfil: o jogo a achata para girar. */
  helice: [[92, 92, 46, 46], 1, (l) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): [number, number] => [c * u - s * v, s * u + c * v]; piece(l, (q) => { q.poly([at(4, -3), at(22, -13), at(39, -9), at(40, 4), at(24, 9), at(4, 4)], (x, y) => BRASS[Math.max(0, Math.min(3, Math.round(1.8 - (x * -s + y * c) / 7)))]!); }); } piece(l, (q) => q.ball(0, 0, 9, 9, COPPER)); l.disc(0, 0, 3.4, COPPER[0]!); }],
  apito: [[24, 38, 12, 34], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 0, -14, 3, 3, BRASS); q.limb(0, -18, 0, -27, 5, 5, BRASS); }); l.rect(-3, -17, 7, 2, INK); }],
};
const SHIP_PARTS = (s: number): Record<string, PropSprite> => Object.fromEntries(Object.entries(SHIP).map(([id, [[w, h, ax, ay], n, draw]]) => [`nau_${id}`, set(w, h, ax, ay, n, draw, s)]));

const SMALL = { serrador, mergulhador, cao, estufa, fiscal };
export const ICE_SPRITES: Record<string, PropSprite> = {};
for (const [id, draw] of Object.entries(SMALL)) for (const a of ['walk', 'wind', 'hit'] as const) ICE_SPRITES[`${id}_${a}`] = set(104, 84, 42, 74, N[a], (l, f) => draw(l, a, f));
Object.assign(ICE_SPRITES, SHIP_PARTS(1));

// ---- objetos
const strip = (w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number) => void): PropSprite => set(w, h, ax, ay, n, draw);
/** Bloco de gelo serrado, meio transparente; `inside` desenha o que ficou guardado nele. */
function block(l: Img, w: number, h: number, inside: (q: Img) => void, dim = false): void {
  const top = h * 0.16, r = dim ? DIRT : ICE;
  piece(l, (q) => { q.poly([[-w, -h + top], [-w + 5, -h], [w - 3, -h], [w, -h + top], [w, 0], [-w, 0]], (x, y) => (y < -h + top ? r[4]! : r[x > w - 5 ? 1 : (x + y * 0.5 + 400) % 23 < 3 ? 3 : 2]!)); }, ICE_INK);
  l.fill(-w + 4, -h + top + 3, w - 6, -3, (x, y) => mix(r[1]!, r[0]!, 0.35 + 0.3 * Math.sin(x * 0.15 + y * 0.1))); inside(l);
  l.line(-w + 6, -h + top + 5, -w + 6, -8, r[4]!, 2); for (const [x, len] of [[w * 0.35, h * 0.3], [w * 0.5, h * 0.18]] as const) l.line(x, -h + top + 6, x - len * 0.6, -h + top + 6 + len, hex('#ffffff', 120));
}
const GHOST = ramp('#7cc0e0', '#b8e8f8', '#ffffff');
/** Pessoa pequena, clara, vista através do gelo. */
function figure(l: Img, x: number, y: number, k: number, arm: number, lean = 0): void {
  const q = new Img(l.w / l.s, l.h / l.s, l.s).at(l.ox, l.oy); q.dith = 0;
  for (const s of [-1, 1]) q.limb(x + s * 2 * k, y - 11 * k, x + s * 3 * k, y, 1.8 * k, 1.5 * k, GHOST, -0.1); q.limb(x, y - 12 * k, x + lean, y - 23 * k, 4 * k, 4.4 * k, GHOST); q.ball(x + lean * 1.3, y - 31 * k, 4.2 * k, 4.6 * k, GHOST, 0.1);
  const [ex, ey] = polar(x + lean + 3 * k, y - 22 * k, arm, 6 * k), [hx, hy] = polar(ex, ey, arm - 0.7, 6 * k); q.limb(x + lean + 3 * k, y - 22 * k, ex, ey, 1.7 * k, 1.5 * k, GHOST, 0.1); q.limb(ex, ey, hx, hy, 1.5 * k, 1.3 * k, GHOST, 0.1); l.blit(q);
}
const things: ((l: Img) => void)[] = [
  (l) => { l.poly([[-5, -13], [5, -13], [4, -26], [-4, -26]], GHOST[1]!); l.disc(0, -19, 3, hex('#ffe9a8')); l.ring(0, -29, 4, 1.4, GHOST[2]!); }, // lampião
  (l) => { l.poly([[-9, -14], [6, -14], [6, -21], [10, -27], [6, -30], [2, -22], [-9, -21]], GHOST[1]!); for (const x of [-8, 4]) l.line(x, -14, x, -8, GHOST[1]!, 2); l.line(-11, -7, 9, -7, GHOST[2]!, 2); }, // cavalinho
  (l) => { figure(l, -3, -6, 0.75, -0.9); }, // alguém que acena
  (l) => { l.poly([[-9, -12], [9, -12], [7, -24], [-7, -24]], GHOST[1]!); l.poly([[-7, -24], [0, -32], [7, -24]], GHOST[2]!); l.line(0, -24, 0, -12, ICE[1]!, 2); }, // embrulho com laço
];
/** Letras de 3 por 5 para a tinta da régua. */
const GLYPH: Record<string, readonly string[]> = { N: ['x.x', 'xxx', 'xxx', 'x.x', 'x.x'], O: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'], R: ['xx.', 'x.x', 'xx.', 'x.x', 'x.x'], M: ['x.x', 'xxx', 'x.x', 'x.x', 'x.x'], A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'], L: ['x..', 'x..', 'x..', 'x..', 'xxx'] };
const paint = (l: Img, x: number, y: number, word: string, c: RGBA): void => [...word].forEach((ch, i) => l.stamp(x + i * 4, y, GLYPH[ch]!, { x: c }));
/** Cadeira de frente. `snow`: coberta. */
function chair(l: Img, x: number, snow: boolean): void {
  piece(l, (q) => { for (const s of [-1, 1]) { q.rect(x + s * 9 - 1, -38, 3, 36, WOOD[1]!); q.rect(x + s * 10 - 1, -16, 3, 17, WOOD[2]!); } q.rect(x - 9, -37, 19, 4, WOOD[3]!); q.rect(x - 9, -29, 19, 3, WOOD[2]!); q.poly([[x - 11, -18], [x + 12, -18], [x + 13, -12], [x - 12, -12]], WOOD[3]!); });
  if (snow) piece(l, (q) => { q.ball(x, -20, 12, 5, SNOW); q.ball(x - 4, -39, 7, 3, SNOW); q.ball(x + 5, -39, 6, 2.6, SNOW); }, hex('#6f8cac'));
}
/** O que repete cada um dos três blocos que sobem do lago. */
const GESTURES: Record<string, (l: Img, f: number) => void> = {
  bloco_assobio: (l, f) => { figure(l, -2, -5, 1, -0.7 + (f % 2) * 0.1); for (let i = 0; i < 3; i++) { const t = ((f + i * 1.3) % 4) / 4; l.disc(7 + t * 6, -38 - t * 8, 1.4, hex('#ffffff', Math.round(230 * (1 - t)))); } },
  bloco_briga: (l, f) => { figure(l, -8, -5, 0.8, [-0.2, -0.7, -1.1, -0.6][f]!, 1.5); const q = new Img(l.w, l.h).at(l.ox, l.oy); q.dith = 0; figure(q, -8, -5, 0.8, [-1, -0.6, -0.2, -0.7][f]!, 1.5); l.blit(q, 2 * l.ox - l.w + 1, 0, true); },
  bloco_casaco: (l, f) => { const w = Math.sin((f / 4) * TAU); l.poly([[-9 - w * 0.6, -6], [-7, -28], [-2, -33], [3, -33], [8, -28], [10 + w * 0.6, -6]], GHOST[1]!); l.line(0, -32, 0, -7, ICE[2]!); for (const s of [-1, 1]) l.poly([[s * 7, -28], [s * 12, -14 + w], [s * 9, -12 + w], [s * 6, -22]], GHOST[0]!); l.poly([[-3, -34], [4, -34], [1, -27]], ICE[1]!); for (const y of [-24, -18, -12]) l.disc(2, y, 0.9, ICE[0]!); },
};
export const ICE_PROPS: Record<string, PropSprite> = {
  /** Rachaduras por cima de uma célula de gelo: do primeiro estalo até quase ceder. */
  trinca: strip(32, 32, 16, 16, 4, (l, f) => {
    const cracks: (readonly (readonly [number, number])[])[] = [[[0, 0], [5, -4], [6, -10], [12, -13]], [[0, 0], [-6, 3], [-9, 9], [-14, 11]], [[0, 0], [3, 7], [1, 14]], [[0, 0], [-5, -5], [-4, -12], [-9, -15]], [[5, -4], [13, -1], [15, 4]], [[-6, 3], [-14, 0]], [[3, 7], [10, 9], [13, 14]]];
    for (const pts of cracks.slice(0, 2 + f * 2)) for (let i = 0; i + 1 < pts.length; i++) { l.line(pts[i]![0], pts[i]![1] + 1, pts[i + 1]![0], pts[i + 1]![1] + 1, hex('#1d5a8c'), f > 1 ? 2 : 1); l.line(...pts[i]!, ...pts[i + 1]!, hex('#ffffff')); }
    if (f === 3) for (const [x, y] of [[8, 4], [-8, -3], [-3, 9], [4, -9]] as const) l.disc(x, y, 2, hex('#1d5a8c', 150));
  }),
  /** Muro de gelo sujo de fuligem, da largura da célula. */
  rima: strip(40, 72, 20, 60, 2, (l, f) => { piece(l, (q) => { q.poly([[-17, 8], [-17, -26 - f * 7], [-11, -40 + f * 6], [-5, -33], [1, -46 + f * 5], [8, -34 - f * 6], [13, -40], [17, -25], [17, 8]], (x, y) => DIRT[Math.max(0, Math.min(4, Math.round(2.6 - x / 16 - (y + 20) / 30 + ((x * 3 + y * 2 + 400) % 17 < 2 ? 1 : 0))))]!); }, hex('#1a2430')); for (const [x, y] of [[-9, -14], [4, -22], [9, -6], [-4, 0]] as const) l.disc(x, y, 2.6, hex('#1c1f28', 120)); l.line(-12, -30, -8, -12, DIRT[4]!); }),
  /** 0 toco, 1 a 3 subindo, 4 coluna inteira. */
  coluna: strip(64, 104, 32, 88, 5, (l, f) => { const h = [9, 26, 50, 74, 70][f]!; piece(l, (q) => { for (const [x, k, w] of [[-13, 0.62, 8], [13, 0.7, 8], [0, 1, 11]] as const) q.poly([[x - w, 2], [x - w * 0.86, -h * k * 0.8], [x - w * 0.2, -h * k], [x + w * 0.8, -h * k * 0.74], [x + w, 2]], (px, py) => (f ? PALE : ICE)[Math.max(0, Math.min(4, Math.round(2.8 - (px - x) / w * 1.4 - (py + h * 0.5) / 60)))]!); q.ball(0, 2, 22, 6, SNOW); }, ICE_INK); if (f) for (const [x, y0, y1] of [[-3, -h * 0.85, -h * 0.3], [11, -h * 0.5, -10]] as const) l.line(x, y0, x - 3, y1, hex('#ffffff')); }),
  /** A Nívea dentro do gelo, sentada; ao lado, a cadeira que espera. 0 inteiro, 1 aberto. */
  duas_cadeiras: strip(150, 120, 75, 100, 2, (l, f) => { chair(l, -34, false); chair(l, 34, true); l.ball(0, 2, 62, 7, SNOW); if (f) for (const [x, h] of [[-58, 24], [-46, 12], [-22, 10], [-10, 20]] as const) piece(l, (q) => q.poly([[x - 7, 3], [x - 3, -h], [x + 3, -h * 0.7], [x + 8, 3]], (px) => PALE[px < x ? 3 : 1]!), ICE_INK); }),
  /** O gelo em volta dela, por cima. */
  gelo_nivea: strip(90, 112, 45, 98, 1, (l) => { l.poly([[-33, 2], [-36, -62], [-22, -88], [4, -94], [28, -80], [35, -48], [32, 2]], (x, y) => { const k = (x + y * 0.4 + 400) % 31; return k < 3 ? hex('#ffffff', 190) : hex(x > 22 ? '#3f86b8' : '#9fdcf4', x > 26 || x < -30 ? 190 : 78); }); for (const [x0, y0, x1, y1] of [[-33, 2, -36, -62], [-36, -62, -22, -88], [-22, -88, 4, -94], [4, -94, 28, -80], [28, -80, 35, -48], [35, -48, 32, 2]] as const) l.line(x0, y0, x1, y1, PALE[4]!, 2); }),
  bloco: strip(60, 64, 30, 54, 4, (l, f) => block(l, 21, 42, things[f]!)),
  /** Barco deixado no seco, muito acima da água de hoje. */
  barco_seco: strip(88, 56, 44, 42, 1, (l) => { piece(l, (q) => { q.poly([[-36, -18], [34, -22], [40, -28], [32, -2], [-24, 2], [-34, -8]], (_x, y) => WOOD[Math.max(0, Math.min(3, Math.round(2.4 - (y + 12) / 9 - ((Math.round(y) + 60) % 7 === 0 ? 1 : 0))))]!); q.line(-36, -18, 40, -27, WOOD[3]!, 2); }); piece(l, (q) => { q.limb(-12, -14, 10, -36, 1.6, 1.6, WOOD); }); l.poly([[-14, -8], [-4, -9], [-6, -2], [-15, -3]], INK); piece(l, (q) => { q.ball(-4, 3, 34, 5, SNOW); q.ball(-20, -19, 13, 3.4, SNOW); }, hex('#6f8cac')); }),
  /** Estaca que mede o lago. A cada quadro a palavra foi pintada mais embaixo, e as marcas velhas ficam. */
  regua: strip(44, 116, 14, 106, 7, (l, f) => { piece(l, (q) => { q.rect(-5, -98, 11, 100, FUR[3]!); q.rect(3, -98, 3, 100, FUR[1]!); q.rect(-7, -101, 15, 4, IRON[3]!); }); for (let i = 0; i < 18; i++) l.rect(-5, -94 + i * 5, i % 3 ? 4 : 8, 1, INK); const y = (n: number): number => -88 + n * 12; for (let i = 0; i < f; i++) { l.rect(-4, y(i), 9, 5, hex('#b8a890')); l.line(-5, y(i) + 2, 5, y(i) + 1, hex('#8a2c22', 150)); } piece(l, (q) => q.rect(0, y(f) - 2, 27, 9, hex('#f4ead0'))); paint(l, 2, y(f), 'NORMAL', hex('#b0281c')); l.ball(1, 3, 12, 4, SNOW); }),
  low_navio: strip(56, 48, 28, 38, 1, (l) => { piece(l, (q) => { for (const [x, y] of [[-10, -4], [8, -5], [-2, -14]] as const) q.ball(x, y, 9, 6, WOOD); }); for (const [x, y] of [[-10, -4], [8, -5], [-2, -14]] as const) { l.ring(x, y, 5, 1.4, WOOD[0]!, 0.7); } piece(l, (q) => { q.ball(-2, -20, 9, 3, SNOW); }, hex('#6f8cac')); }),
  /** Alguém guardado sob o gelo do lago, visto de cima, para o chefe acender. */
  lembranca: strip(30, 44, 15, 40, 3, (l, f) => figure(l, -1, -2, 0.95, [-0.8, 0.6, -1.4][f]!)),
  ...Object.fromEntries(Object.entries(GESTURES).map(([id, draw]) => [id, strip(60, 72, 30, 62, 4, (l, f) => block(l, 21, 50, (q) => draw(q, f)))])),
};
export const ICE_SHOTS: Record<string, PropSprite> = {
  carvao_aceso: set(36, 28, 20, 14, 4, (l, f) => { for (let i = 0; i < 4; i++) l.disc(-5 - i * 3.6, Math.sin(f * 1.7 + i) * 2, 5 - i, HOT[Math.max(0, 3 - i)]!); piece(l, (q) => q.poly([[8, -3], [3, -8], [-5, -6], [-7, 2], [-1, 8], [6, 5]], IRON[1]!)); l.line(-4, -3, 4, 2, HOT[3]!, 2); l.line(1, -5, -1, 5, HOT[2]!); }),
};
export const ICE_RELICS: Record<string, (l: Img) => void> = {
  // Duas lascas que saíram do mesmo gelo.
  lasca_gemea: (l) => { for (const s of [-1, 1]) piece(l, (q) => { q.poly([[s * 2, 12], [s * 1, 2], [s * 8, -13], [s * 11, -2], [s * 7, 10]], (x) => PALE[Math.max(0, Math.min(4, Math.round(2.4 - x * s * 0.18 + (s < 0 ? 1 : 0))))]!); }, ICE_INK); for (const s of [-1, 1]) l.line(s * 7, -9, s * 4, 6, hex('#ffffff')); piece(l, (q) => q.limb(-6, 11, 6, 11, 2, 2, STEEL)); },
  // Um floco que não para de crescer.
  nova_funda: (l) => { l.disc(0, 0, 12.5, hex('#7cc0e0', 70)); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26, [x, y] = polar(0, 0, a, 12); piece(l, (q) => { q.limb(0, 0, x, y, 1.7, 1.2, PALE); for (const s of [-0.7, 0.7]) { const [mx, my] = polar(0, 0, a, 7), [ex, ey] = polar(mx, my, a + s, 5); q.limb(mx, my, ex, ey, 1.2, 0.9, PALE); } }, ICE_INK); } piece(l, (q) => q.ball(0, 0, 3.6, 3.6, PALE, 0.2), ICE_INK); },
  // Um peitoral feito de lago.
  pele_de_lago: (l) => { piece(l, (q) => { q.poly([[-11, -9], [-5, -12], [0, -8], [5, -12], [11, -9], [9, 3], [0, 13], [-9, 3]], (x, y) => ICE[Math.max(0, Math.min(4, Math.round(2.6 - x / 9 - y / 11)))]!); }, ICE_INK); l.line(0, -7, 0, 11, ICE[0]!); for (const [x0, y0, x1, y1] of [[-7, -7, -3, 0], [4, -8, 7, -2], [-6, 3, -2, 7]] as const) l.line(x0, y0, x1, y1, hex('#ffffff')); l.disc(0, -2, 2, PALE[4]!); },
  // Patins de criança, com a fita ainda amarrada.
  patins_antigos: (l) => { piece(l, (q) => { q.poly([[-8, -12], [1, -12], [2, -3], [10, 0], [11, 5], [-9, 5]], (x, y) => LEATHER[Math.max(0, Math.min(3, Math.round(2.4 - x / 9 - y / 14)))]!); q.rect(-9, -13, 11, 3, FUR[3]!); }); piece(l, (q) => { q.rect(-7, 5, 2, 5, STEEL[2]!); q.rect(6, 5, 2, 5, STEEL[2]!); q.lock(-11, 10, 4, 13, 14, 6, 2, STEEL, 0.4); }); for (const y of [-8, -5, -2]) l.line(-1, y, 4, y + 1, hex('#ffffff')); piece(l, (q) => { q.lock(2, -8, 10, -12, 12, -6, 1.6, REDLEAD, 0.3); q.lock(2, -8, 9, -5, 8, -1, 1.6, REDLEAD, 0.3); }); },
  // Uma janela com neve dos dois lados.
  inverno_eterno: (l) => { l.disc(0, 0, 13, hex('#b8e8f8', 60)); piece(l, (q) => { q.poly([[0, -14], [10, -5], [10, 6], [0, 14], [-10, 6], [-10, -5]], (x, y) => ICE[Math.max(0, Math.min(3, Math.round(1.6 - x / 14 - y / 12)))]!); }, ICE_INK); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.52; l.line(0, 0, ...polar(0, 0, a, 8), hex('#ffffff')); const [mx, my] = polar(0, 0, a, 5); for (const s of [-0.8, 0.8]) l.line(mx, my, ...polar(mx, my, a + s, 3), PALE[3]!); } l.disc(0, 0, 1.8, BRASS[3]!); for (const [x, y] of [[-12, -9], [12, -10], [12, 10], [-12, 10]] as const) l.disc(x, y, 1.2, hex('#ffffff')); },
};

// ---- o chão
type Zone = 'neve' | 'marmore' | 'rocha' | 'tabuas';
const zone = (x: number, y: number): Zone => { const c = x / TILE, r = y / TILE; return r >= 61 && c < 46 ? 'tabuas' : c < 18 && r > 24 && r < 54 ? 'rocha' : r > 26 && r < 43 && c > 18 ? 'marmore' : 'neve'; };
const WHITE = ramp('#9fbfd6', '#b7d2e4', '#cde2ee', '#dfeef6', '#f2fafd'), MARBLE = ramp('#5f7c98', '#8aa8c0', '#aac6da', '#c6dcea', '#e4f0f8'), ROCK = ramp('#2c4058', '#43607e', '#62839f', '#8aa8c0', '#b8d0e0'), PLANK = ramp('#2a2420', '#463a32', '#645446', '#84705e', '#a8947e');
const LAKE = ramp('#3a7cae', '#5a9fcb', '#7cbbdc', '#9cd2ea', '#c8ecf8'), SOOT = hex('#4a5058');
const icy = (ch: string): boolean => ch === 'f' || ch === 'q' || ch === 'u';
/** O chão firme, com buracos onde há lago, e o gelo por cima deles, que o jogo mostra célula por célula. */
export function bakeLake(id: MapId): { ground: Img; ice: Img } {
  const map = MAPS[id], { grid } = map, g = new Img(map.w, map.h), ice = new Img(map.w, map.h), n = noise(71), fine = noise(12), rnd = seeded(404);
  const at = (x: number, y: number): string => grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#', lake = (x: number, y: number): boolean => icy(at(x, y));
  const wob = (x: number, y: number): number => (n(x / 9, y / 9) - 0.5) * 7;
  /** Distância até a margem, até 12. */
  const edge = (x: number, y: number, inside: (x: number, y: number) => boolean): number => { for (const k of [2, 4, 6, 9, 12]) if (!inside(x - k, y) || !inside(x + k, y) || !inside(x, y - k) || !inside(x, y + k)) return k; return 99; };
  const floor = (x: number, y: number): RGBA => {
    const z = zone(x, y), smut = n(x / 60 + 9, y / 60), grey = (c: RGBA, k: number): RGBA => (smut > 0.56 ? mix(c, SOOT, Math.min(k, (smut - 0.56) * 1.6)) : c);
    const snow = (): RGBA => tone(WHITE, 0.52 + (n(x / 40, y / 40) - 0.5) * 0.9 + (fine(x / 3, y / 3) - 0.5) * 0.2, x, y, 0.6);
    if (z === 'neve') return grey(snow(), 0.34);
    const drift = n(x / 34 + 20, y / 34); if (drift > (z === 'tabuas' ? 0.74 : 0.66)) return grey(snow(), 0.4);
    if (z === 'marmore') { const s = 48, sx = (x + (Math.floor(y / s) % 2) * 24) % s, sy = y % s, slab = n(Math.floor((x + (Math.floor(y / s) % 2) * 24) / s) * 3.1, Math.floor(y / s) * 4.7); let v = 0.5 + (slab - 0.5) * 0.4 + (fine(x / 5, y / 5) - 0.5) * 0.12; if (sx < 2 || sy < 2) v = 0.08; else if (sx < 4 || sy < 4) v += 0.2; if (Math.abs(n(x / 26, y / 26) - 0.5) < 0.012) v -= 0.26; return tone(MARBLE, v, x, y, 0.4); }
    if (z === 'rocha') { const v = 0.44 + (n(x / 20, y / 20) - 0.5) * 0.8 + (fine(x / 4, y / 4) - 0.5) * 0.24; return tone(ROCK, v, x, y, 0.5); }
    const row = Math.floor(y / 12), sx = (x + row * 37) % 86, sy = y % 12; let v = 0.46 + (n(Math.floor((x + row * 37) / 86) * 5.1, row * 3.3) - 0.5) * 0.5 + (fine(x / 14, y / 1.6) - 0.5) * 0.24; if (sy < 1 || sx < 1) v = 0.02; if ((sx === 4 || sx === 81) && (sy === 3 || sy === 9)) v = 0; return grey(tone(PLANK, v, x, y, 0.4), 0.5);
  };
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const ch = at(x, y); if (ch === '#') { g.set(x, y, hex('#1a2a3e')); continue; }
    if (ch === '~') { const d = edge(x, y, (a, b) => at(a, b) === '~'); if (d < 5) g.set(x, y, d < 3 ? WHITE[4]! : hex('#2a5f8c')); continue; }
    if (!lake(x, y)) { const near = edge(x, y, (a, b) => !lake(a, b)); g.set(x, y, near < 3 ? WHITE[4]! : near < 7 ? mix(floor(x, y), WHITE[4]!, 0.6) : floor(x, y)); continue; }
    const d = edge(x, y, lake) + wob(x, y) * 0.6;
    if (d < 4) { g.set(x, y, WHITE[4]!); continue; } g.set(x, y, d < 7 ? hex('#1c4468') : hex('#0a2038', 150)); // a água do jogo aparece por baixo, escurecida
    const deep = n(x / 30, y / 30), scratch = Math.abs(n((x + y * 0.5) / 46 + 5, (y - x * 0.7) / 150) - 0.5), web = Math.abs(n(x / 24 + 60, y / 24) - 0.5);
    let c = tone(LAKE, 0.45 + (deep - 0.5) * 1.1, x, y, 0.5); if (scratch < 0.007) c = mix(c, hex('#ffffff'), 0.55); else if (web < 0.006) c = mix(c, hex('#ffffff'), 0.4);
    if (ch === 'q') { const far = Math.hypot(x % TILE - 15.5, y % TILE - 15.5) / 19 + (fine(x / 6, y / 6) - 0.5) * 0.7; if (far < 0.8) c = mix(c, hex('#54788c'), 0.4 * (1 - far)); } // o gelo podre é só um pouco mais turvo
    if (ch === 'u') c = mix(c, hex('#f0fbff'), 0.42 + (fine(x / 4, y / 4) > 0.62 ? 0.25 : 0)); // gelo novo, ainda branco
    ice.set(x, y, d < 7 ? mix(c, WHITE[4]!, 0.7) : c);
  }
  // Gente e coisas presas lá embaixo, quase sem se ver.
  for (const o of map.objects) if (o.k === 'sheet' && rnd() < 0.075) { const l = new Img(48, 64).at(24, 52); l.dith = 0; if (rnd() < 0.6) figure(l, 0, 0, 0.9, -1.4 + rnd() * 2.2, rnd() * 3 - 1); else things[Math.floor(rnd() * things.length)]!(l); for (let y = 0; y < 64; y++) for (let x = 0; x < 48; x++) { const i = (y * 48 + x) * 4, X = Math.round(o.x) + x - 24, Y = Math.round(o.y) + y - 40; if (l.d[i + 3] && ice.alpha(X, Y) && at(X, Y) === 'f') ice.set(X, Y, [16, 62, 110, 74]); } }
  for (let i = 0; i < 1500; i++) { const x = Math.round(rnd() * (map.w - 1)), y = Math.round(rnd() * (map.h - 1)); if (at(x, y) !== '.') continue; if (i % 4 === 0) g.disc(x, y, 1 + rnd() * 1.4, i % 8 ? WHITE[4]! : hex('#5a626c')); else g.set(x, y, WHITE[0]!); }
  return { ground: g, ice };
}

// ---- para as cinemáticas
/** Quem volta todo inverno: xale, botas e um lampião. 0 a 5 andando, 6 parada, 7 com a mão no gelo. */
function mulher(l: Img, f: number): void {
  const WOOL = ramp('#241426', '#45284a', '#6e4470', '#9a6a98'), SKIRT = ramp('#1a1c2e', '#2e3250', '#4a5078', '#6e76a0'), HAIR = ramp('#4a4450', '#7a7482', '#aaa4b0', '#d4d0d8'), walk = f < 6, p = (f / 6) * TAU, st = walk ? Math.sin(p) : 0, b = walk ? -Math.abs(Math.sin(p)) * 1.2 : f === 7 ? 9 : 0, sh = -32 + b;
  for (const s of [-1, 1]) piece(l, (q) => { const x = s * 2 + s * st * 6; q.limb(s * 2, -12 + b, x, -2, 2.6, 2.4, LEATHER); q.rect(x - 3, -2, 8, 3, LEATHER[1]!); });
  piece(l, (q) => q.poly([[-6, sh + 11], [6, sh + 11], [10 + st * 2, -4], [4, -2], [-3, -4], [-10 + st * 2, -2]], (x, y) => SKIRT[Math.max(0, Math.min(3, Math.round(2.2 - x / 7 - (y + 10) / 18 + (Math.round(x + y * 0.2 + 40) % 6 === 0 ? -1 : 0))))]!));
  piece(l, (q) => { q.poly([[-8, sh + 14], [-7, sh + 1], [-2, sh - 3], [4, sh - 2], [8, sh + 4], [8, sh + 13], [1, sh + 18]], (x, y) => WOOL[Math.max(0, Math.min(3, Math.round(2.3 - x / 7 - (y - sh - 6) / 12)))]!); for (let i = 0; i < 5; i++) q.line(-7 + i * 3.4, sh + 15 + (i === 2 ? 3 : 1), -7 + i * 3.4, sh + 18 + (i === 2 ? 3 : 1), WOOL[3]!); });
  piece(l, (q) => { q.ball(1, sh - 8, 6.6, 7, WOOL, 0.05); q.poly([[-6, sh - 5], [-9, sh + 2], [-3, sh - 1]], WOOL[1]!); }); piece(l, (q) => q.ball(3.4, sh - 7.4, 4.8, 5.4, SKIN)); l.lock(1, sh - 13, 6, sh - 13, 7.4, sh - 9, 1.6, HAIR, 0.3); l.rect(5, sh - 8, 2, 2, INK); l.set(7, sh - 4, hex('#8a4a3a'));
  const low = f === 7, hx = low ? 14 : 12, hy = low ? -3 : sh + 9; piece(l, (q) => { q.limb(4, sh + 4, 9, sh + 8, 2.8, 2.4, WOOL); q.limb(9, sh + 8, hx - 1, hy, 2.2, 2, WOOL); if (low) q.ball(hx, hy, 2.2, 2, SKIN); });
  const lx = low ? -14 : 13, ly = low ? -10 : hy + 2.6; piece(l, (q) => { q.ring(lx, ly, 3, 1.2, IRON[3]!); q.rect(lx - 4, ly + 3, 9, 2, BRASS[2]!); q.rect(lx - 4, ly + 12, 9, 2, BRASS[1]!); }); l.rect(lx - 3, ly + 5, 7, 7, hex('#ffb04a')); l.rect(lx - 1, ly + 6, 3, 5, hex('#fff6d0')); for (const k of [-4, 4]) l.line(lx + k, ly + 4, lx + k, ly + 12, IRON[2]!);
  if (!low) piece(l, (q) => fist(q, lx, hy, 0, [6, sh + 2], 2.5, SKIN));
}
/** Mão pequena da Nívea, de palma para cima. 0 vazia, 1 com a lágrima ainda água, 2 com ela congelada, 3 fechada. */
function palm(l: Img, f: number): void {
  const ROBE = ramp('#1f3a78', '#3562b0', '#5b93dc', '#9cc8f6'), HAND = ramp('#c9a3b8', '#efd3d8', '#fdeee9', '#ffffff'), EDGE = hex('#3a3f70'), FOLD = hex('#c795a6'), TIP = hex('#f6bcc4');
  type P = readonly [number, number];
  const finger = (q: Img, a: P, b: P, c: P, w: number): void => { q.limb(...a, ...b, w, w * 0.86, HAND); q.limb(...b, ...c, w * 0.86, w * 0.6, HAND); };
  const curve = (pts: readonly P[], c: RGBA, w = 0.4): void => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1]!, [x1, y1] = pts[i]!; for (let t = 0; t <= 1; t += 0.04) l.disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w, c); } };
  const sleeve = (): void => { piece(l, (q) => q.poly([[-160, -2], [-52, -9], [-46, 4], [-52, 18], [-160, 27]], (_, y) => ROBE[y < 0 ? 3 : y < 13 ? 2 : 1]!), hex('#1c2c5a')); piece(l, (q) => { for (let i = 0; i < 5; i++) q.ball(-47 + Math.sin(i * 0.8) * 2, -8 + i * 6, 5.4, 4.6, SNOW, 0.1); }, hex('#6f86b4')); };
  if (f === 3) { // os dedos dobrados por cima da lágrima, e o polegar por cima deles
    piece(l, (q) => { q.limb(-46, 5, -22, 5, 6, 7.4, HAND); q.limb(-22, 5, -6, 4, 7.4, 11, HAND); q.ball(2, 3, 14, 11.5, HAND); }, EDGE);
    for (let i = 0; i < 4; i++) piece(l, (q) => { const y = -7.5 + i * 5.4, out = [13, 16, 15.4, 12.5][i]!; q.limb(out, y, out - 13, y + 1.2, 3.5, 3.1, HAND); }, FOLD);
    piece(l, (q) => { q.limb(-13, -2, -3, -8.2, 4.6, 3.9, HAND); q.limb(-3, -8.2, 8.4, -2.2, 3.9, 2.8, HAND); }, FOLD);
    return sleeve();
  }
  const tips: readonly (readonly [P, P, P, number])[] = [[[6, -4], [21, -6], [31, -13], 3.4], [[9, -0.5], [27, -2], [39, -9], 3.7], [[9, 4], [28, 3.6], [41, -3], 3.8], [[6, 8.4], [25, 9.4], [37, 4], 3.6]];
  piece(l, (q) => { q.limb(-13, -3, -3, -11, 4.6, 3.8, HAND); q.limb(-3, -11, 9, -15, 3.8, 2.4, HAND); for (const [a, b, c, w] of tips) finger(q, a, b, c, w); q.limb(-46, 5, -24, 5, 6, 6.8, HAND); q.limb(-24, 5, -8, 4, 6.8, 11, HAND); q.ball(-1, 3, 15, 11, HAND); }, EDGE);
  for (const [a, b, c, w] of tips.slice(1)) curve([[a[0] + 3, a[1] - w * 0.9], [b[0], b[1] - w * 0.86], [c[0] - 2.4, c[1] - w * 0.5]], FOLD, 0.36);
  for (const [, , c] of tips) l.disc(c[0] - 0.3, c[1] + 0.2, 1.5, TIP);
  l.fill(-12, -5, 9, 9, (x, y) => (((x + 1) / 10) ** 2 + ((y - 2) / 5.6) ** 2 <= 1 ? HAND[1]! : null)); // a concha da palma
  curve([[-13, -2.6], [-8, 1.4], [-7, 6], [-9.6, 10]], FOLD, 0.36); curve([[8.6, -4], [6.6, 1], [7.4, 7.6]], FOLD, 0.3);
  sleeve();
  if (f === 1) { l.ball(0, 0, 4.6, 3.2, ICE, 0.2); l.disc(-1.5, -1, 1.1, hex('#ffffff')); } if (f === 2) { piece(l, (q) => q.poly([[0, -13], [5.4, -2], [3.6, 3], [-3.6, 3], [-5.4, -2]], (x) => PALE[x < -1 ? 4 : x < 3 ? 3 : 1]!), ICE_INK); l.line(-2, -7, -3, -1, hex('#ffffff')); }
}
/** O bloco mais fundo: a forma de um homem deitado, vazia, quebrada de dentro para fora. */
function hollow(l: Img): void {
  piece(l, (q) => q.poly([[-92, 26], [-96, -18], [-84, -32], [80, -36], [96, -22], [92, 26]], (x, y) => (y < -20 ? ICE[3]! : ICE[(x + y * 0.6 + 600) % 37 < 4 ? 2 : 1]!)), ICE_INK);
  const dark = hex('#06162c'), rim = ICE[4]!, body = (q: Img, g: number, c: RGBA): void => { q.ball(-58, -4, 11 + g, 11 + g, [c, c]); q.limb(-46, -3, 6, -2, 13 + g, 11 + g, [c, c]); for (const s of [-1, 1]) { q.limb(4, s * 5 - 1, 74, s * 6 - 1, 6 + g, 4.6 + g, [c, c]); q.limb(-38, s * 11 - 3, 8, s * 14 - 3, 4.4 + g, 3.6 + g, [c, c]); } };
  body(l, 2.4, rim); body(l, 0, dark);
  for (const [x0, y0, a, n] of [[-60, -14, -2, 30], [-30, -16, -1.4, 26], [10, -12, -1.1, 34], [60, -8, -0.7, 34], [-40, 12, 1.9, 24], [30, 10, 1.2, 26], [70, 6, 0.5, 26]] as const) { const [x1, y1] = polar(x0, y0, a, n * 0.5), [x2, y2] = polar(x1, y1, a + 0.5, n * 0.5); l.line(x0, y0, x1, y1, rim, 2); l.line(x1, y1, x2, y2, rim, 1); }
  for (const [x, y, k] of [[-30, -44, 9], [6, -50, 12], [44, -46, 8], [-70, -44, 7]] as const) piece(l, (q) => q.poly([[x - k, y + k * 0.6], [x - k * 0.3, y - k], [x + k, y - k * 0.2], [x + k * 0.4, y + k * 0.8]], (px) => PALE[px < x ? 3 : 1]!), ICE_INK);
}
export const ICE_POSTERS: Record<string, PropSprite> = {
  ...SHIP_PARTS(2),
  /** O rosto dela de lado: sorrindo, piscando, sem o sorriso, a pálpebra descendo, brava. */ nivea_rosto: set(FRAME, FRAME, FOOT_X, FOOT_Y, 5, (l, f) => drawNivea(l, 'side', { ...pose('idle', f === 1 ? 4 : 0, Math.PI / 2), bob: 0, nod: 0, mad: [0, 0, 0.35, 0.7, 1][f]! }), 3),
  mulher: set(52, 60, 24, 54, 8, mulher, 3), palma: set(170, 56, 122, 26, 4, palm, 3), vazio: set(208, 104, 104, 70, 1, (l) => hollow(l), 2),
  cadeira: set(36, 58, 18, 50, 2, (l, f) => chair(l, 0, f === 1), 3), guardado: set(30, 44, 15, 40, 3, (l, f) => figure(l, -1, -2, 0.95, [-0.8, 0.6, -1.4][f]!), 3), bloco_gelo: set(56, 60, 28, 52, 4, (l, f) => block(l, 21, 42, things[f]!), 3),
  redoma: { ...set(90, 112, 45, 98, 1, (l) => { const pts = [[-33, 2], [-36, -62], [-22, -88], [4, -94], [28, -80], [35, -48], [32, 2]] as const; l.poly(pts, (x, y) => ((x + y * 0.4 + 400) % 31 < 3 ? hex('#ffffff', 170) : hex(x > 22 ? '#3f86b8' : '#9fdcf4', x > 26 || x < -30 ? 170 : 74))); pts.forEach((a, i) => l.line(a[0]!, a[1]!, pts[(i + 1) % pts.length]![0]!, pts[(i + 1) % pts.length]![1]!, PALE[4]!, 2)); }, 3) },
  serrador: set(96, 72, 36, 64, 6, (l, f) => serrador(l, 'walk', f), 3), fiscal: set(64, 80, 36, 72, 1, (l) => fiscal(l, 'walk', 1), 3), regua: set(44, 116, 14, 106, 7, (l, f) => (ICE_PROPS['regua']!.frames[f] ? l.blit(ICE_PROPS['regua']!.frames[f]!) : undefined)),
};
