import { fist } from './grip.ts';
import { MAPS, type MapId, TILE } from '@bm/sim';
import { gear } from './company.ts';
import { type Act, BRASS, COAT, INK, IRON, LEATHER, N, RUST, SKIN, WOOD, legs, piece, polar, rig, set } from './foes.ts';
import { drawIgnara } from './mages/ignara.ts';
import { FOOT_X, FOOT_Y, FRAME } from './parts.ts';
import { pose } from './pose.ts';
import type { PropSprite } from './props.ts';
import { Img, type RGBA, type Ramp, hex, mix, noise, ramp, seeded, tone } from './raster.ts';

/** O Vulcão: a vila que virou fábrica, o ferro que anda, a Bigorna em peças, as chamas da vila e o chão. Tudo olha para a direita. */
const TAU = Math.PI * 2;
const HOT = ramp('#5a1408', '#c2380f', '#ff8a2a', '#ffd76b', '#fff6d0'), STEEL = ramp('#23262f', '#474c5a', '#767d8f', '#aab2c2', '#e2e8f2'), COPPER = ramp('#33150e', '#6b2e1a', '#a8522a', '#d98548', '#ffc488'), BRONZE = ramp('#2a1c10', '#57401f', '#8c6a30', '#c29a4a', '#f2d68c');
const SLAG = ramp('#0f0b10', '#211a22', '#382c34', '#54444a', '#786468'), WATER = ramp('#123a58', '#1f6a94', '#4aa8cc', '#a8e4f4', '#ffffff'), BRICK = ramp('#1a1014', '#33201f', '#4f3230', '#6e4a42', '#94685a'), TILES = ramp('#1c1a26', '#2f2d40', '#494860', '#6c6c88');
const FLAME = ramp('#8a2410', '#e0561c', '#ff9a34', '#ffd76b', '#fffbe0'), EDGE = hex('#6a1c0c');
const strip = (w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number) => void, ink: RGBA | null = hex('#0b080d')): PropSprite => ({ ax, ay, frames: Array.from({ length: n }, (_, f) => { const l = new Img(w, h).at(ax, ay); l.dith = 0; draw(l, f); return ink ? l.outline(ink) : l; }) });
/** Língua de fogo: nasce em (x, y) e sobe `h`. */
function tongue(q: Img, x: number, y: number, w: number, h: number, ph: number, r: Ramp = FLAME, lean = 0): void {
  q.fill(x - w - 4 - Math.abs(lean), y - h, x + w + 4 + Math.abs(lean), y + w * 0.5, (a, b) => {
    const j = y - b, t = j / h, base = t < 0 ? Math.sqrt(Math.max(0, 1 - (j / (w * 0.5)) ** 2)) : (1 - t) ** 0.8 * (0.86 + 0.2 * Math.sin(ph + j * 0.6)), c = x + Math.sin(ph * 1.3 + j * 0.4) * w * 0.28 * Math.max(0, t) + lean * Math.max(0, t) ** 2, d = Math.abs(a - c) / (w * base + 0.01);
    return d > 1 ? null : r[Math.max(0, Math.min(r.length - 1, Math.floor((1 - d * 0.75) * (1.2 - Math.max(0, t)) * r.length)))]!;
  });
}
const rivets = (l: Img, pts: readonly (readonly [number, number])[], c: Ramp = BRASS): void => { for (const [x, y] of pts) { l.disc(x, y, 1.3, c[0]!); l.set(x, y - 0.5, c[3]!); } };

// ---- o ferro que anda
/** Ferreiro oco: a armadura não tem ninguém dentro. O elmo não tem furos, e a chama roubada arde atrás da grade do peito. */
function ferreiro(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -16 + r.bob, sh = -36 + r.bob, x = r.lean * 0.8, ph = f * 1.4 + (a === 'walk' ? 0 : 3);
  // cano de escape nas costas
  piece(l, (q) => { q.limb(x - 10, sh + 14, x - 11, sh - 6, 2.6, 2.4, IRON); q.rect(x - 15, sh - 9, 8, 4, BRASS[2]!); q.rect(x - 15, sh - 9, 8, 1, BRASS[3]!); }); for (let i = 0; i < 2; i++) { const t = (f / 6 + i / 2) % 1; l.disc(x - 11 - t * 5, sh - 12 - t * 10, 1.6 + t * 3, hex('#c9c3cc', Math.round(140 * (1 - t)))); }
  for (const s of [-1, 1]) { const fx = s * 4 + s * r.step * 6, up = Math.max(0, s * r.step) * 3; piece(l, (q) => { q.limb(s * 4, hip, fx, -6 - up, 3.6, 3.2, STEEL); q.ball((s * 4 + fx) / 2 + 1, hip * 0.55 - up, 3.6, 3.4, BRASS); q.poly([[fx - 5, 1 - up], [fx + 7, 1 - up], [fx + 5, -6 - up], [fx - 4, -7 - up]], IRON[3]!); }); }
  piece(l, (q) => { q.ball(x * 0.8, (hip + sh) / 2 + 1, 12, 12.5, STEEL, -0.08); q.rect(-9, hip - 2, 18, 4, LEATHER[2]!); q.poly([[-7, hip + 1], [7, hip + 1], [9, hip + 10], [3, hip + 8], [-1, hip + 11], [-8, hip + 9]], LEATHER[1]!); });
  // a janela do peito
  const cx = x * 0.8 + 3, cy = (hip + sh) / 2; l.fill(cx - 7, cy - 8, cx + 7, cy + 7, (px, py) => (((px - cx) / 6.6) ** 2 + ((py - cy) / 7.4) ** 2 <= 1 ? hex('#1c0806') : null)); tongue(l, cx, cy + 5, 4.4, 12, ph); for (const s of [-1.5, 1.5]) l.disc(cx + s, cy + 1, 0.8, EDGE);
  l.ring(cx, cy, 7.6, 1.4, BRASS[2]!); for (const k of [-3.4, 0, 3.4]) l.line(cx + k, cy - 7, cx + k, cy + 7, IRON[1]!);
  const arm = r.arm, [ex, ey] = polar(x + 7, sh + 5, arm + 0.3, 9), [hx, hy] = polar(ex, ey, arm - 0.3, 8), pa = arm - (a === 'walk' ? 1.2 : 0.5), [tx, ty] = polar(hx, hy, pa, 15), nx = -Math.sin(pa), ny = Math.cos(pa), c = Math.cos(pa), s = Math.sin(pa);
  piece(l, (q) => { q.limb(x - 9, sh + 5, x - 12, sh + 14, 4, 3.4, STEEL); q.ball(x - 12, sh + 16, 3.4, 3.2, IRON); });
  piece(l, (q) => q.limb(hx - c * 5, hy - s * 5, tx, ty, 1.6, 1.6, WOOD)); piece(l, (q) => { q.poly([[tx - c * 4.5 + nx * 9, ty - s * 4.5 + ny * 9], [tx + c * 4.5 + nx * 9, ty + s * 4.5 + ny * 9], [tx + c * 4.5 - nx * 7, ty + s * 4.5 - ny * 7], [tx - c * 4.5 - nx * 7, ty - s * 4.5 - ny * 7]], IRON[3]!); q.line(tx - c * 4.5 + nx * 9, ty - s * 4.5 + ny * 9, tx + c * 4.5 + nx * 9, ty + s * 4.5 + ny * 9, STEEL[4]!, 2); });
  piece(l, (q) => { q.limb(x + 7, sh + 5, ex, ey, 4, 3.4, STEEL); q.limb(ex, ey, hx, hy, 3, 2.4, IRON); }); piece(l, (q) => fist(q, hx, hy, pa, [ex, ey], 3.8, IRON));
  for (const k of [-9, 8]) piece(l, (q) => { q.ball(x + k, sh + 3, 6, 5, STEEL, 0.05); }); rivets(l, [[x + 6, sh + 2], [x + 10, sh + 3]]);
  // elmo cego: uma chapa lisa, com a solda no meio
  piece(l, (q) => { q.fill(x - 7, sh - 16, x + 9, sh + 2, (px, py) => { const u = (px - x - 1) / 7.6; return Math.abs(u) > 1 || py < sh - 8 - Math.sqrt(Math.max(0, 1 - u * u)) * 8 ? null : STEEL[Math.max(0, Math.min(4, Math.round(2.6 - u * 1.6)))]!; }); q.rect(x - 7, sh - 1, 17, 2, BRASS[2]!); }); l.line(x + 4, sh - 15, x + 4, sh - 2, STEEL[0]!); rivets(l, [[x + 7, sh - 9], [x + 7, sh - 4], [x, sh - 9], [x, sh - 4]], STEEL); l.line(x + 1, sh - 7, x + 7, sh - 7, STEEL[1]!);
}
/** Fole ambulante: um acordeão de couro com pernas de metal e um bico que cospe fogo. */
function fole(l: Img, a: Act, f: number): void {
  const p = (f / 6) * TAU, puff = a === 'walk' ? 0.5 + Math.sin(p * 2) * 0.12 : a === 'wind' ? 1 + f * 0.25 : [0.15, 0.1, 0.35][f]!, b = a === 'walk' ? -Math.abs(Math.sin(p)) * 2 : 0, L = a === 'wind' ? -3 : a === 'hit' ? [4, 3, 1][f]! : 0, h = 12 + puff * 13, y = -14 + b;
  for (const s of [-1, 1]) { const st = a === 'walk' ? Math.sin(p) * s : 0, up = Math.max(0, st) * 3; piece(l, (q) => { q.limb(s * 6, y, s * 7 + st * 4, -5 - up, 2.2, 2, IRON); q.limb(s * 7 + st * 4, -5 - up, s * 7 + st * 4, -1 - up, 2, 2, STEEL); q.rect(s * 7 + st * 4 - 4, -2 - up, 10, 3, IRON[2]!); }); }
  piece(l, (q) => { q.poly([[-15 + L, y - 1], [13 + L, y - 1], [11 + L, y + 4], [-13 + L, y + 4]], WOOD[2]!); q.rect(-15 + L, y - 1, 28, 2, WOOD[3]!); });
  piece(l, (q) => { const n = 4; for (let i = 0; i < n; i++) { const yy = y - 3 - (h * (i + 0.5)) / n; q.ball(-1 + L, yy, 13 + (i % 2 ? 0 : 1.6), h / n / 1.4 + 1, LEATHER, i % 2 ? -0.15 : 0.08); } });
  piece(l, (q) => { q.poly([[-15 + L, y - h - 3], [14 + L, y - h - 1], [13 + L, y - h - 7], [-14 + L, y - h - 8]], WOOD[2]!); q.line(-14 + L, y - h - 8, 13 + L, y - h - 7, WOOD[3]!); q.limb(-9 + L, y - h - 8, -15 + L, y - h - 14, 1.6, 1.6, BRASS); q.ball(-15 + L, y - h - 15, 2.6, 2.4, BRASS); });
  piece(l, (q) => { q.limb(8 + L, y - 5, 21 + L, y - 6, 4.6, 2.6, BRASS); q.limb(21 + L, y - 6, 24 + L, y - 6, 4, 4, COPPER); }); l.disc(25 + L, y - 6, 2.4, a === 'walk' ? HOT[1]! : HOT[3]!);
  l.disc(4 + L, y - h - 4.4, 1.7, HOT[3]!); l.disc(9 + L, y - h - 4, 1.7, HOT[3]!);
  if (a === 'hit' && f < 2) for (let i = 0; i < 6; i++) l.disc(29 + L + i * 3, y - 6 + Math.sin(i * 2) * 2, 4 - i * 0.35, HOT[Math.max(1, 4 - Math.floor(i / 2))]!);
}
/** Escória: o que sobra do metal, ainda com raiva. `k` dá o tamanho. */
function escoria(l: Img, a: Act, f: number, k = 1): void {
  const p = (f / 6) * TAU, sq = a === 'walk' ? Math.sin(p) * 0.1 : a === 'wind' ? 0.22 + f * 0.06 : [-0.28, -0.2, 0][f]!, L = a === 'hit' ? [6, 5, 1][f]! : a === 'wind' ? -3 : 0, w = 13 * (1 + sq) * k, h = 12 * (1 - sq) * k, y = -h + 1;
  piece(l, (q) => { for (const [dx, dy, r] of [[-0.62, 0.35, 0.55], [0.6, 0.42, 0.5], [0, 0, 1], [-0.35, -0.55, 0.5], [0.3, -0.6, 0.42]] as const) q.ball(L + dx * w, y + dy * h, r * w, r * h, SLAG, 0.04); });
  for (const [x0, y0, x1, y1] of [[-0.7, 0.3, -0.3, -0.1], [-0.3, -0.1, -0.4, -0.6], [0.1, 0.6, 0.35, 0.25], [0.35, 0.25, 0.75, 0.4], [-0.1, 0.75, -0.3, 0.45]] as const) l.line(L + x0 * w, y + y0 * h, L + x1 * w, y + y1 * h, HOT[a === 'walk' ? 2 : 3]!, k < 1 ? 1 : 2);
  for (const s of [0.18, 0.6]) l.poly([[L + (s - 0.14) * w, y - 0.24 * h], [L + (s + 0.17) * w, y - (s < 0.4 ? 0.06 : 0.3) * h], [L + (s + 0.02) * w, y + 0.12 * h]], HOT[4]!);
  l.fill(L + 0.1 * w, y + 0.25 * h, L + 0.75 * w, y + 0.6 * h, (px, py) => (((px - L - 0.42 * w) / (0.3 * w)) ** 2 + ((py - y - 0.4 * h) / ((a === 'walk' ? 0.08 : 0.2) * h)) ** 2 <= 1 ? HOT[2]! : null));
}
/** Vagonete de minério: aríete na frente, brasa dentro e ninguém guiando. */
function vagonete(l: Img, a: Act, f: number): void {
  const b = a === 'walk' ? (f % 2 ? -1 : 0) : 0, L = a === 'wind' ? -5 - f * 2 : a === 'hit' ? [6, 5, 2][f]! : 0, y = -9 + b, turn = f * 0.5 + (a === 'hit' ? 2 : 0);
  for (let i = 0; i < 5; i++) l.ball(-11 + i * 6 + L, y - 21 - (i % 2) * 2, 5, 4.4, SLAG); for (let i = 0; i < 3; i++) tongue(l, -8 + i * 8 + L, y - 21, 3.4, 9 + ((f + i) % 3) * 3, f + i * 2, FLAME, a === 'hit' ? -6 : 0);
  piece(l, (q) => { q.poly([[-20 + L, y - 21], [21 + L, y - 21], [15 + L, y], [-14 + L, y]], (px, py) => RUST[Math.max(0, Math.min(3, Math.round(2.4 - (px - L) / 16 - (py - y + 10) / 18)))]!); q.rect(-21 + L, y - 23, 43, 4, IRON[3]!); q.rect(-21 + L, y - 23, 43, 1, IRON[4]!); q.limb(-8 + L, y - 19, -6 + L, y - 1, 1.6, 1.6, IRON); q.limb(9 + L, y - 19, 7 + L, y - 1, 1.6, 1.6, IRON); }); rivets(l, [[-14 + L, y - 14], [1 + L, y - 14], [14 + L, y - 14]]);
  piece(l, (q) => { q.poly([[18 + L, y - 16], [31 + L, y - 9], [16 + L, y - 1]], STEEL[3]!); q.line(18 + L, y - 16, 31 + L, y - 9, STEEL[4]!, 2); });
  for (const s of [-9, 10]) piece(l, (q) => { q.ball(s + L, -5, 6, 6, IRON); q.ring(s + L, -5, 4, 1.4, STEEL[3]!); for (let i = 0; i < 4; i++) { const [px, py] = polar(s + L, -5, turn + (i / 4) * TAU, 4); q.line(s + L, -5, px, py, STEEL[2]!); } });
  if (a === 'wind') for (let i = 0; i < 4; i++) l.disc(-22 - i * 4, -4 - i * 2, 2 + i * 0.8, hex('#e8e2e8', 170 - i * 35));
}
/** Capataz: gente de verdade, de máscara contra a fumaça, com um cadinho na ponta da vara. */
function capataz(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -15 + r.bob, sh = -32 + r.bob, x = r.lean * 0.8, OIL = ramp('#1a1712', '#38301e', '#5f5030', '#8c7848');
  legs(l, r, hip, 3, IRON, LEATHER, 4);
  piece(l, (q) => { q.limb(x - 11, sh + 1, x - 10, hip, 4.6, 4.6, BRASS); q.ball(x - 11, sh - 2, 4.6, 3, BRASS, 0.2); });
  piece(l, (q) => { q.poly([[-10, hip + 8], [-8, hip - 1], [x - 9, sh + 3], [x - 5, sh], [x + 6, sh], [x + 9, sh + 4], [9, hip], [11, hip + 8], [3, hip + 6], [0, hip + 9], [-4, hip + 6]], (px, py) => OIL[Math.max(0, Math.min(3, Math.round(2.4 - (px - x) / 7 - (py - sh) / 26)))]!); q.rect(-8, hip - 2, 17, 3, LEATHER[1]!); q.rect(-1, hip - 3, 5, 5, BRASS[3]!); q.line(x + 1, sh + 2, 1, hip - 3, OIL[0]!); });
  const arm = a === 'walk' ? 0.4 : a === 'wind' ? -1.1 - f * 0.2 : [0.2, 0.7, 0.8][f]!, [ex, ey] = polar(x + 5, sh + 4, arm + 0.4, 8), [hx, hy] = polar(ex, ey, arm - 0.2, 7), pa = a === 'walk' ? -0.9 : arm - 0.1, [bx, by] = polar(hx, hy, pa + Math.PI, 10), [tx, ty] = polar(hx, hy, pa, 19);
  piece(l, (q) => q.limb(bx, by, tx, ty, 1.3, 1.3, IRON)); piece(l, (q) => { q.poly([[tx - 6, ty - 3], [tx + 6, ty - 3], [tx + 4, ty + 6], [tx - 4, ty + 6]], IRON[2]!); q.line(tx - 6, ty - 3, tx + 6, ty - 3, IRON[4]!); }); l.rect(tx - 4, ty - 4, 9, 2, HOT[3]!); l.disc(tx, ty - 5, 1.6, HOT[4]!);
  piece(l, (q) => { q.limb(x + 5, sh + 4, ex, ey, 3.6, 3, OIL); q.limb(ex, ey, hx, hy, 2.8, 2.2, LEATHER); }); piece(l, (q) => fist(q, hx, hy, pa, [ex, ey], 3.3, LEATHER));
  piece(l, (q) => q.ball(x + 1, sh - 6, 6.6, 6.8, SKIN)); piece(l, (q) => { q.ball(x + 6, sh - 3, 4.6, 4.2, LEATHER); q.ball(x + 9, sh - 2, 2.6, 2.6, BRASS, 0.1); q.lock(x + 5, sh, x + 2, sh + 8, x - 6, sh + 4, 1.8, LEATHER, 0.2); }); l.disc(x + 9.5, sh - 2, 1.2, INK);
  piece(l, (q) => { q.ball(x + 4.5, sh - 8.4, 3.4, 3, BRASS); q.disc(x + 5, sh - 8.4, 2, HOT[3]!); }); l.set(x + 4, sh - 9, HOT[4]!);
  piece(l, (q) => { q.fill(x - 8, sh - 19, x + 10, sh - 10, (px, py) => (((px - x - 1) / 7.8) ** 2 + ((py - sh + 10) / 8) ** 2 <= 1 ? COAT[px < x - 1 ? 3 : px > x + 4 ? 1 : 2]! : null)); q.rect(x - 9, sh - 11, 20, 2, COAT[3]!); }); piece(l, (q) => q.ball(x + 6, sh - 14, 2.2, 2.2, BRASS, 0.3), null);
}

// ---- a Bigorna, em peças. Quem monta e move é apps/client/src/render/bigorna.ts; o pivô de cada peça é a junta.
type Part = [size: readonly [w: number, h: number, ax: number, ay: number], n: number, draw: (l: Img, f: number) => void];
const BIG: Record<string, Part> = {
  coxa: [[62, 42, 18, 21], 1, (l) => { piece(l, (q) => q.limb(0, 0, 26, 0, 15, 13, IRON)); piece(l, (q) => { q.rect(6, -15, 6, 30, BRASS[1]!); q.rect(6, -15, 6, 3, BRASS[3]!); }); }],
  canela: [[72, 44, 18, 22], 1, (l) => { piece(l, (q) => { q.limb(6, -8, 32, -7, 3, 3, BRASS); q.limb(0, 1, 32, 1, 11, 10, STEEL); }); for (const x of [14, 21, 28]) l.line(x, -7, x, 10, STEEL[1]!); piece(l, (q) => q.ball(0, 0, 13, 13, COPPER)); l.disc(0, 0, 5, COPPER[0]!); l.disc(0, 0, 2.4, HOT[2]!); }],
  pe: [[72, 36, 34, 28], 1, (l) => { piece(l, (q) => { q.poly([[-28, 4], [32, 4], [24, -14], [-18, -16]], IRON[2]!); q.line(-18, -15, 24, -13, IRON[4]!, 2); q.rect(-27, 0, 58, 3, IRON[1]!); }); rivets(l, [[-13, -6], [3, -6], [18, -6]]); }],
  quadril: [[104, 40, 52, 18], 1, (l) => { piece(l, (q) => { q.poly([[-44, -12], [44, -12], [32, 14], [-32, 14]], IRON[2]!); q.rect(-44, -12, 88, 4, IRON[4]!); q.rect(-34, 0, 68, 4, BRASS[1]!); q.rect(-34, 0, 68, 1, BRASS[3]!); }); }],
  /** Uma dobra do fole da cintura. */
  dobra: [[92, 24, 46, 12], 1, (l) => { piece(l, (q) => { q.ball(0, 0, 40, 8, LEATHER, 0.05); }); for (let i = -4; i <= 4; i++) l.line(i * 9, -5, i * 9.6, 5, LEATHER[0]!); }],
  /** O corpo é uma bigorna de verdade: o chifre à frente, o calço atrás, e a forja acesa no meio. 0 a 3: quantas placas já racharam. */
  corpo: [[210, 104, 92, 84], 4, (l, f) => {
    piece(l, (q) => q.poly([[-38, 0], [40, 0], [34, -14], [44, -36], [62, -44], [102, -58], [108, -64], [104, -68], [62, -72], [-70, -72], [-80, -66], [-80, -50], [-58, -44], [-40, -34], [-32, -14]], (px, py) => IRON[Math.max(0, Math.min(4, Math.round(2.3 - px / 90 - (py + 40) / 34)))]!));
    piece(l, (q) => { q.poly([[-80, -66], [-70, -72], [62, -72], [104, -68], [62, -65], [-78, -62]], STEEL[3]!); q.line(-70, -72, 62, -72, STEEL[4]!, 2); }, null);
    piece(l, (q) => { q.rect(-37, -8, 76, 7, BRASS[1]!); q.rect(-37, -8, 76, 2, BRASS[3]!); }); rivets(l, [[-70, -56], [-56, -56], [52, -56], [66, -58], [80, -61], [-30, -4], [-14, -4], [2, -4], [18, -4], [32, -4]]);
    const crack = (pts: readonly (readonly [number, number])[]): void => { for (let i = 0; i + 1 < pts.length; i++) { l.line(pts[i]![0], pts[i]![1], pts[i + 1]![0], pts[i + 1]![1], HOT[1]!, 3); } for (let i = 0; i + 1 < pts.length; i++) l.line(pts[i]![0], pts[i]![1], pts[i + 1]![0], pts[i + 1]![1], HOT[3]!); };
    if (f > 0) crack([[48, -71], [54, -62], [47, -54], [56, -45]]); if (f > 1) { crack([[-54, -71], [-48, -60], [-58, -54], [-50, -45]]); crack([[-48, -60], [-38, -56]]); } if (f > 2) { crack([[84, -69], [78, -62], [84, -57]]); crack([[-32, -70], [-26, -62], [-34, -50], [-28, -36], [-34, -24]]); crack([[40, -34], [32, -26], [36, -14], [28, -8]]); }
  }],
  /** A boca da forja no meio do corpo, por cima do fogo que o jogo desenha. */
  grade: [[72, 60, 36, 30], 1, (l) => { piece(l, (q) => { q.fill(-28, -24, 28, 22, (x, y) => { const o = (x / 27) ** 2 + (Math.min(0, y) / 23) ** 2, i = (x / 21) ** 2 + (Math.min(0, y + 2) / 17) ** 2; return o > 1.02 || (i < 1 && y < 16) ? null : BRASS[y < -10 ? 3 : x > 10 ? 1 : 2]!; }); }); for (const x of [-12, 0, 12]) { l.rect(x - 1, -20 + Math.abs(x) * 0.3, 3, 38 - Math.abs(x) * 0.3, IRON[1]!); l.rect(x - 1, -20 + Math.abs(x) * 0.3, 1, 38 - Math.abs(x) * 0.3, IRON[3]!); } }],
  pescoco: [[36, 40, 18, 34], 1, (l) => { piece(l, (q) => { q.limb(0, 2, 0, -24, 9, 7, IRON); q.rect(-10, -10, 20, 5, BRASS[2]!); }); }],
  /** O sino da vila, com o rosto que o fogo abriu nele. O pivô é a coroa, por onde ele balança. */
  sino: [[96, 92, 48, 14], 2, (l, f) => { // 1: o sino como a vila o fez, sem rosto
    piece(l, (q) => { q.ring(0, -4, 8, 4, BRONZE[3]!); });
    piece(l, (q) => q.fill(-42, 0, 42, 66, (x, y) => { const w = y < 8 ? 14 + Math.sqrt(y / 8) * 8 : y < 48 ? 22 + (y - 8) * 0.16 : 28.4 + ((y - 48) / 18) ** 1.6 * 11; return Math.abs(x) > w ? null : BRONZE[Math.max(0, Math.min(4, Math.round(2.7 - (x / w) * 1.8 - (y > 60 ? 0.6 : 0))))]!; }));
    for (const y of [12, 15, 50, 54]) l.fill(-32, y, 32, y, (x) => (Math.abs(x) < (y < 20 ? 23 : y < 52 ? 28 : 30) ? BRONZE[y % 3 ? 1 : 4]! : null));
    // olhos rasgados e, na borda, os nomes gastos dos que fundiram o sino
    if (!f) for (const s of [-1, 1]) { l.poly([[4 + s * 17, 25 + (s < 0 ? 0 : 1)], [4 + s * 4, 32], [4 + s * 7, 38], [4 + s * 16, 35]], INK); } for (let i = 0; i < 11; i++) l.rect(-27 + i * 5, 57 + (i % 2), 2, 3, BRONZE[1]!); l.line(-10, 16, -14, 27, BRONZE[0]!); l.line(-14, 27, -11, 33, BRONZE[0]!);
  }],
  olhos: [[40, 24, 8, 4], 2, (l, f) => { for (const s of [-1, 1]) { l.poly([[13 + s * 15, 3], [13 + s * 5, 9], [13 + s * 7.4, 13], [13 + s * 14, 11]], HOT[f ? 3 : 2]!); if (f) l.disc(13 + s * 9.5, 8.4, 1.8, HOT[4]!); } }, ],
  badalo: [[28, 60, 14, 4], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 0, 36, 2.4, 2.6, IRON); q.ball(0, 42, 9, 9, IRON, 0.1); q.limb(0, 48, 0, 52, 3, 2.4, IRON); }); }],
  ombro: [[52, 44, 26, 22], 1, (l) => { piece(l, (q) => { q.ball(0, 0, 21, 18, COPPER, 0.04); q.rect(-19, 4, 38, 4, BRASS[2]!); }); piece(l, (q) => gear(q, 0, -1, 8, BRASS, 0.2, 9)); }],
  braco: [[78, 40, 16, 20], 1, (l) => { piece(l, (q) => q.limb(0, 0, 48, 0, 13, 11, IRON)); piece(l, (q) => { q.rect(16, -13, 6, 26, BRASS[2]!); q.rect(32, -12, 6, 24, BRASS[2]!); }); }],
  punho: [[78, 40, 16, 20], 1, (l) => { piece(l, (q) => q.limb(0, 0, 42, 0, 10, 10, STEEL)); for (const x of [15, 24, 33]) l.rect(x, -9, 2, 18, STEEL[1]!); piece(l, (q) => q.ball(0, 0, 12.5, 12.5, COPPER)); l.disc(0, 0, 5, COPPER[0]!); l.disc(0, 0, 2.4, HOT[2]!); }],
  haste: [[24, 20, 0, 10], 1, (l) => { l.fill(0, -7, 23, 7, (_, y) => (Math.abs(y) > 5.4 ? INK : STEEL[y < -2 ? 4 : y < 2 ? 3 : 1]!)); }],
  /** Cabeça do martelo a vapor; o golpe é para baixo. 1: em brasa. */
  martelo: [[92, 84, 46, 42], 2, (l, f) => { const R = f ? HOT : IRON; piece(l, (q) => { q.poly([[-26, -30], [26, -30], [30, -22], [30, 14], [36, 20], [36, 32], [-36, 32], [-36, 20], [-30, 14], [-30, -22]], (x, y) => (f && y > 10 ? HOT[y > 24 ? 3 : 2]! : IRON[Math.max(0, Math.min(4, Math.round(2.6 - x / 22 - y / 34)))]!)); q.rect(-36, 28, 73, 4, R[f ? 4 : 1]!); }); piece(l, (q) => { q.rect(-31, -10, 62, 6, BRASS[2]!); q.rect(-31, -10, 62, 2, BRASS[3]!); }); rivets(l, [[-20, -20], [0, -20], [20, -20], [-20, 6], [0, 6], [20, 6]]); }],
  /** Meia garra da tenaz. A outra é a mesma, espelhada. */
  garra: [[84, 40, 10, 26], 1, (l) => { piece(l, (q) => { q.lock(0, 0, 26, -28, 56, -10, 7, STEEL, 0.3); q.lock(40, -17, 62, -12, 66, 6, 7, STEEL, 0.3); }); piece(l, (q) => q.ball(2, -1, 7, 7, BRASS)); for (let i = 0; i < 3; i++) l.poly([[44 + i * 7, -11 + i * 3], [50 + i * 7, -8 + i * 3], [44 + i * 6, -2 + i * 3]], STEEL[4]!); }],
  haste_cadinho: [[26, 74, 13, 66], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 0, -54, 4.6, 4, IRON); q.ball(0, 0, 8, 8, BRASS); }); }],
  /** O cadinho; o pivô é o eixo, por onde ele vira. */
  cadinho: [[74, 66, 37, 24], 1, (l) => { l.fill(-26, -17, 26, -8, (x, y) => ((x / 25) ** 2 + ((y + 12) / 5) ** 2 <= 1 ? HOT[y < -12 ? 2 : 3]! : null)); piece(l, (q) => { q.poly([[-28, -12], [28, -12], [21, 28], [12, 34], [-12, 34], [-21, 28]], (x, y) => SLAG[Math.max(0, Math.min(4, Math.round(2.6 - x / 16 - y / 40)))]!); q.poly([[24, -14], [35, -16], [27, -3]], SLAG[3]!); q.rect(-28, -13, 57, 4, IRON[3]!); q.rect(-24, 6, 48, 4, BRASS[1]!); }); l.ball(0, -12, 24, 4, HOT, 0.2); piece(l, (q) => q.ball(0, 0, 5, 5, BRASS)); for (const x of [-15, 4, 13]) l.line(x, -10, x - 1, 2, HOT[3]!, 2); }],
  polia: [[34, 34, 17, 17], 1, (l) => piece(l, (q) => gear(q, 0, 0, 12, BRASS, 0, 10))],
};
const BIG_PARTS = (s: number): Record<string, PropSprite> => Object.fromEntries(Object.entries(BIG).map(([id, [[w, h, ax, ay], n, draw]]) => [`big_${id}`, set(w, h, ax, ay, n, draw, s)]));

const SMALL = { ferreiro, fole, escoria, vagonete, capataz, lasca: (l: Img, a: Act, f: number): void => escoria(l, a, f, 0.6) };
export const FORGE_SPRITES: Record<string, PropSprite> = {};
for (const [id, draw] of Object.entries(SMALL)) for (const a of ['walk', 'wind', 'hit'] as const) FORGE_SPRITES[`${id}_${a}`] = set(id === 'lasca' ? 44 : 96, id === 'lasca' ? 36 : 76, id === 'lasca' ? 22 : 42, id === 'lasca' ? 30 : 68, N[a], (l, f) => draw(l, a, f));
Object.assign(FORGE_SPRITES, BIG_PARTS(1));
/** Pingentes de gelo no beiral das ruínas: a gota é da cena. */
function icicles(l: Img): void {
  const ice = ramp('#2a5a80', '#5a9cc4', '#a4dcf0', '#e4f8ff', '#ffffff');
  for (const [x, w, h] of [[-46, 7, 34], [-32, 5, 22], [-17, 8, 46], [0, 10, 74], [18, 7, 40], [31, 5, 25], [45, 8, 50]] as const) piece(l, (q) => { q.fill(x - w, 0, x + w, h, (a, b) => { const t = b / h, r = w * (1 - t) ** 0.8 * (0.9 + 0.1 * Math.sin(b * 0.9)), d = (a - x) / Math.max(0.6, r); return Math.abs(d) > 1 ? null : ice[Math.max(0, Math.min(4, Math.round(2.6 - d * 1.7)))]!; }); }, hex('#1a3a58'));
  piece(l, (q) => q.fill(-60, -12, 60, 3, (x, y) => ice[y < -8 ? 4 : y < -3 ? 3 : (x + 60) % 9 < 5 ? 2 : 1]!), hex('#1a3a58'));
}
/** Máscara mortuária de bronze: olhos fechados, boca em paz, nenhum furo. */
export function deathMask(l: Img, x: number, y: number, k: number): void {
  piece(l, (q) => q.fill(x - 12 * k, y - 15 * k, x + 12 * k, y + 16 * k, (a, b) => { const u = (a - x) / (11 * k), v = (b - y) / (14.5 * k), w = v > 0 ? 1 - v * v * 0.42 : 1; return (u / w) ** 2 + v * v > 1 ? null : BRONZE[Math.max(0, Math.min(4, Math.round(2.9 - u * 1.5 - v * 0.9)))]!; }));
  for (const s of [-1, 1]) { l.line(x + s * 2.6 * k, y - 4.6 * k, x + s * 8 * k, y - 5.6 * k, BRONZE[1]!, k); l.lock(x + s * 2.4 * k, y - 0.6 * k, x + s * 5 * k, y + 1.8 * k, x + s * 8 * k, y - 0.4 * k, 0.9 * k, [BRONZE[0]!, BRONZE[0]!, BRONZE[0]!, BRONZE[0]!], 0); }
  l.line(x + 0.6 * k, y - 4 * k, x + 1.6 * k, y + 4 * k, BRONZE[1]!, k); l.line(x - 1.2 * k, y - 4 * k, x - 1 * k, y + 3 * k, BRONZE[4]!, k); l.line(x - 1.6 * k, y + 5 * k, x + 1.8 * k, y + 5 * k, BRONZE[1]!, k);
  l.lock(x - 4 * k, y + 8.6 * k, x, y + 9.6 * k, x + 4 * k, y + 8.6 * k, 0.8 * k, [BRONZE[0]!, BRONZE[0]!, BRONZE[0]!, BRONZE[0]!], 0);
}
/** O dono da Companhia, como o vidro o reflete: a máscara, a aba da cartola e a gola. */
function baron(l: Img): void {
  piece(l, (q) => q.poly([[-22, 30], [-15, 14], [15, 14], [22, 30]], SLAG[1]!)); piece(l, (q) => { q.poly([[-15, 14], [-5, 17], [-9, 24]], SLAG[2]!); q.poly([[15, 14], [5, 17], [9, 24]], SLAG[2]!); });
  deathMask(l, 0, 2, 1); piece(l, (q) => { q.rect(-11, -34, 22, 24, SLAG[1]!); q.rect(-11, -34, 4, 24, SLAG[2]!); q.rect(-11, -15, 22, 4, COPPER[1]!); }); piece(l, (q) => q.ball(0, -10, 18, 2.8, SLAG));
}
export const FORGE_POSTERS: Record<string, PropSprite> = { barao: set(52, 70, 26, 38, 1, baron, 3), ignara_so: set(FRAME, FRAME, FOOT_X, FOOT_Y, 2, (l, f) => drawIgnara(l, 'down', { ...pose('idle', f ? 4 : 0), sad: true }), 3), sincelo: set(124, 92, 62, 14, 1, icicles, 3), ...BIG_PARTS(2), ferreiro: set(88, 72, 40, 64, 6, (l, f) => ferreiro(l, 'walk', f), 3), capataz: set(88, 72, 36, 64, 1, (l) => capataz(l, 'walk', 1), 3) };

// ---- as chamas da vila: pequenas, com braços de fogo e um martelo cada uma
type Kid = 'vela' | 'lareira' | 'brasa';
/** De pé, curvada, oferecendo, e batendo na bigorna. */
function kid(l: Img, who: Kid, pose: number, f: number): void {
  const ph = (f / 4) * TAU, tall = { vela: 31, lareira: 25, brasa: 21 }[who], wide = { vela: 7, lareira: 11, brasa: 9 }[who], hit = pose === 3, up = hit && f % 2 === 0, bow = pose === 1 ? 4 : 0, y = pose === 0 ? -3 + Math.sin(ph) * 1.4 : -1;
  if (hit || pose === 2) piece(l, (q) => { q.poly([[7, 0], [23, 0], [19, -4], [20, -8], [27, -11], [4, -11], [9, -7], [10, -4]], IRON[2]!); q.line(4, -11, 27, -11, IRON[4]!); });
  piece(l, (q) => { tongue(q, -2 + bow * 0.3, y, wide, tall * (pose === 1 ? 0.8 : 1), ph + tall, FLAME, bow * 1.5); if (who === 'lareira') for (const s of [-1, 1]) tongue(q, -2 + s * 7, y - 2, 4, 13, ph + s, FLAME, s * 3); if (who === 'brasa') q.ball(-2, y + 1, 8, 3.4, SLAG); }, EDGE);
  const ex = -2 + bow, ey = y - tall * 0.36; for (const s of [-2.6, 3]) { if (f === 3 && pose === 0) l.line(ex + s - 1, ey, ex + s + 1, ey, EDGE); else l.disc(ex + s, ey, 1.4, EDGE); } l.line(ex - 0.6, ey + 3.4, ex + 1.4, ey + 3.4, EDGE);
  const hx = pose === 2 ? 11 : up ? 6 : 13, hy = pose === 2 ? y - 22 : up ? y - 27 : y - 15;
  piece(l, (q) => { q.limb(3, y - 9, hx, hy, 2.2, 1.7, FLAME); if (pose !== 2) q.limb(-7, y - 9, -10, y - 5, 2, 1.5, FLAME); else q.limb(-5, y - 9, 7, hy + 1, 2, 1.5, FLAME); }, EDGE);
  if (pose === 0 || hit) piece(l, (q) => { const a = up ? -1.9 : hit ? 0.5 : -1.2, [tx, ty] = polar(hx, hy, a, 9), [bx, by] = polar(hx, hy, a + Math.PI, 4); q.limb(bx, by, tx, ty, 1, 1, WOOD); q.limb(tx - Math.sin(a) * 4, ty + Math.cos(a) * 4, tx + Math.sin(a) * 4, ty - Math.cos(a) * 4, 2.4, 2.4, IRON, 0.1); }); if (pose === 0 || hit) piece(l, (q) => fist(q, hx + 0.6, hy, up ? -1.9 : hit ? 0.5 : -1.2, [3, y - 9], 2.2, FLAME), EDGE);
  if (hit && !up) for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.44; l.line(17 + Math.cos(a) * 4, -12 + Math.sin(a) * 4, 17 + Math.cos(a) * (9 + (i % 2) * 4), -12 + Math.sin(a) * (9 + (i % 2) * 4), HOT[i % 2 ? 4 : 3]!); }
}
const kids = (who: Kid): PropSprite => strip(68, 64, 30, 54, 16, (l, i) => kid(l, who, Math.floor(i / 4), i % 4), null);

/** A avó na cadeira e a criança no joelho dela. */
function hearthside(l: Img, f: number): void {
  const warm = f === 1 || f === 2, DRESS = warm ? ramp('#2c1410', '#5a2a1c', '#8a4628', '#c27038', '#f0b060') : ramp('#141828', '#232a44', '#38446a', '#56669a', '#8398cc'), PALE = warm ? ramp('#8a5038', '#c08058', '#eab488', '#ffdcb4') : ramp('#2c3558', '#4a5888', '#7288bc', '#a8bce4'), SHAWL = warm ? ramp('#4a1220', '#7a2230', '#b03c3c', '#e07050') : ramp('#1a1a30', '#2c2c50', '#454674', '#6668a0'), GREY = warm ? ramp('#6a5a58', '#94827a', '#c0b0a0', '#e8dcc8') : DRESS;
  piece(l, (q) => { q.rect(-22, -54, 5, 56, WOOD[0]!); q.rect(-22, -20, 34, 5, WOOD[1]!); q.rect(8, -18, 4, 20, WOOD[0]!); for (const y of [-50, -40]) q.rect(-22, y, 5, 3, WOOD[2]!); });
  piece(l, (q) => { q.limb(-6, -18, 13, -18, 7, 6, DRESS); q.limb(13, -18, 14, -3, 5, 4, DRESS); q.rect(9, -4, 13, 5, WOOD[0]!); });
  piece(l, (q) => { q.poly([[-17, -16], [6, -16], [5, -34], [0, -41], [-10, -42], [-16, -35]], (x, y) => SHAWL[Math.max(0, Math.min(3, Math.round(2.2 - (x + 6) / 9 - (y + 30) / 18)))]!); q.line(-14, -20, 4, -20, SHAWL[3]!); });
  piece(l, (q) => { q.ball(-4, -50, 8.6, 9, PALE); q.fill(-14, -62, 6, -46, (x, y) => (((x + 5) / 9.4) ** 2 + ((y + 52) / 9.6) ** 2 <= 1 && (y < -54 || x < -8) ? GREY[x < -6 ? 2 : 1]! : null)); q.ball(-13, -52, 4, 4.4, GREY); });
  const dull = hex('#eef4ff');
  if (warm) { for (const x of [-3, 2]) l.rect(x - 1, -49, 3, 1, INK); if (f === 1) l.rect(-1, -45, 3, 2, PALE[0]!); else l.line(-2, -44, 2, -44, PALE[0]!); } else { for (const x of [-3, 2]) { l.rect(x - 1, -50, 3, 3, dull); l.set(x, -49, INK); } l.line(-2, -44, 1, -44, PALE[0]!); }
  const [ex, ey, hx, hy] = [[4, -29, 12, -22], [9, -33, 14, -45], [10, -30, 21, -40], [10, -30, 21, -40]][f] as [number, number, number, number];
  piece(l, (q) => { q.limb(0, -34, ex, ey, 3.6, 3.2, SHAWL); q.limb(ex, ey, hx, hy, 3.2, 2.4, SHAWL); q.ball(hx, hy, 3, 2.6, PALE); });
  const up = f ? -1 : 0; // quem ouve uma história levanta o rosto
  piece(l, (q) => { q.poly([[15, 0], [29, 0], [27, -17], [18, -17]], (x) => DRESS[x < 21 ? 3 : 2]!); q.limb(19, -13, 13, -19, 2, 1.8, DRESS); q.ball(21, -23 + up, 6.6, 6.8, PALE); q.fill(13, -34, 30, -20, (x, y) => (((x - 22) / 7.4) ** 2 + ((y + 25 - up) / 7.4) ** 2 <= 1 && (y < -26 + up || x > 25) ? WOOD[x > 24 ? 0 : 1]! : null)); });
  for (const x of [18, 22]) { l.rect(x - 1, -24 + up, 2, 3, warm ? INK : dull); l.set(x - 1, -23 + up, warm ? dull : INK); } if (f === 1) l.rect(19, -19, 2, 1, PALE[0]!);
}
export const FORGE_PROPS: Record<string, PropSprite> = {
  chama_vela: kids('vela'), chama_lareira: kids('lareira'), chama_brasa: kids('brasa'),
  /** 0 a 3 aceso, 4 sem fogo. */
  forno: strip(60, 76, 30, 64, 5, (l, f) => {
    piece(l, (q) => { q.fill(-22, -52, 22, 4, (x, y) => (y < -30 && (x / 22) ** 2 + ((y + 30) / 20) ** 2 > 1 ? null : BRICK[Math.max(0, Math.min(4, Math.round(2.8 - (x + 22) / 22 - ((y + 200) % 8 === 0 || (x + (Math.floor((y + 200) / 8) % 2) * 6 + 44) % 12 === 0 ? 1.2 : 0))))]!)); q.rect(-24, 0, 49, 5, IRON[2]!); q.rect(-24, 0, 49, 1, IRON[4]!); });
    l.fill(-13, -32, 13, -2, (x, y) => (y < -18 && (x / 13) ** 2 + ((y + 18) / 13) ** 2 > 1 ? null : hex('#1a0806'))); l.ring(0, -18, 15, 2, BRASS[2]!); l.fill(-15, -17, 15, 0, (x) => (Math.abs(x) > 13 ? BRASS[1]! : null)); for (const x of [-8, 0, 8]) l.ball(x, -4, 5, 3.4, SLAG); if (f < 4) { for (const [x, h] of [[-7, 15], [6, 17], [0, 24]] as const) tongue(l, x, -4, 5, h + Math.sin(f * 1.57 + x) * 3, f * 1.57 + x); } else for (const x of [-6, 4]) l.disc(x, -5, 1.2, HOT[1]!);
    piece(l, (q) => { q.rect(-7, -60, 14, 10, BRICK[2]!); q.rect(-9, -62, 18, 3, IRON[3]!); });
  }),
  /** 0 e 1 cheio, 2 estourado. */
  tonel: strip(48, 60, 24, 48, 3, (l, f) => {
    if (f === 2) { piece(l, (q) => { q.ball(0, -2, 14, 5, STEEL); q.poly([[-14, -2], [-12, -13], [-7, -6], [-1, -15], [4, -6], [10, -11], [14, -2]], STEEL[2]!); }); l.ball(4, 4, 13, 3.4, WATER); return; }
    piece(l, (q) => { q.fill(-13, -38, 13, 2, (x, y) => STEEL[Math.max(0, Math.min(4, Math.round(2.9 - (x + 13) / 9 - (y > 0 ? 1 : 0))))]!); q.ball(0, -38, 13, 4.6, STEEL, 0.16); for (const y of [-32, -4]) { q.rect(-14, y, 28, 4, BRASS[2]!); q.rect(-14, y, 28, 1, BRASS[3]!); } });
    l.fill(-7, -26, 7, -7, (x, y) => (Math.abs(x) > 6 && (y < -25 || y > -8) ? null : y < -23 + Math.sin(x * 0.7 + f * 3) ? WATER[0]! : WATER[x < -3 ? 3 : x < 3 ? 2 : 1]!)); l.ring(0, -16, 0, 0, WATER[4]!); l.disc(-2, -13 - f * 4, 1.3, WATER[4]!); l.disc(3, -18 + f * 3, 1, WATER[4]!); piece(l, (q) => { q.limb(0, -41, 0, -46, 1.6, 1.6, IRON); q.ring(0, -46, 4, 1.6, hex('#c23c2a'), 0.5); });
  }),
  /** Um pedaço de esteira, do tamanho da célula, em quatro quadros. Anda para a direita. */
  esteira: strip(32, 32, 16, 16, 4, (l, f) => { l.fill(-16, -16, 15, 15, (x, y) => { const s = (x - f * 4 + 64) % 16; return s < 2 ? IRON[3]! : s < 3 ? IRON[0]! : Math.abs(y) < 9 && Math.abs(s - 8 - Math.abs(y) * -0.5 - 2) < 1.6 ? BRASS[2]! : SLAG[1]!; }); }, null),
  /** Prensa vista de cima: 0 recolhida, 1 descendo, 2 no chão. */
  prensa: strip(36, 52, 18, 34, 3, (l, f) => {
    const box = (y0: number, y1: number, c: (x: number, y: number) => RGBA): void => l.fill(-15, y0, 15, y1, c);
    box(-15, 15, (x, y) => (Math.abs(x) > 13 || Math.abs(y) > 13 ? ((x + y + 64) % 8 < 4 ? BRASS[f === 1 ? 3 : 1]! : INK) : f === 1 ? mix(SLAG[1]!, HOT[1]!, 0.45) : SLAG[Math.hypot(x, y) < 9 ? 0 : 1]!));
    if (f === 2) { box(-31, 11, (x, y) => (y < -19 ? STEEL[x < -8 ? 4 : 3]! : IRON[Math.max(0, Math.min(4, Math.round(2.6 - x / 12 - (y + 19) / 20)))]!)); box(-3, -1, () => BRASS[2]!); l.disc(0, -25, 5, IRON[1]!); l.disc(0, -26, 4, STEEL[4]!); }
  }, null),
  /** Metal derramado, já de pé: 0 mole, 1 esfriando, 2 frio. */
  muro_fundido: strip(44, 48, 22, 40, 3, (l, f) => { const h = [16, 27, 29][f]!, r = f === 0 ? HOT : SLAG; piece(l, (q) => { for (const [x, k, w] of [[-9, 0.8, 7], [9, 0.72, 7], [0, 1, 9]] as const) q.limb(x, 0, x * 0.8, -h * k, w, w * 0.7, r, f === 0 ? 0.1 : 0.05); }); if (f) for (const [x0, y0, x1, y1] of [[-9, -4, -6, -16], [2, -2, 0, -13], [0, -13, 4, -21], [10, -3, 8, -12]] as const) l.line(x0, y0, x1, y1, HOT[f === 1 ? 3 : 1]!, f === 1 ? 2 : 1); }),
  /** Casa de ferreiro, estreita, com a janela apagada. */
  tall_vila: strip(64, 104, 32, 94, 1, (l) => {
    piece(l, (q) => { q.fill(-19, -54, 19, 2, (x, y) => BRICK[Math.max(0, Math.min(4, Math.round(2.6 - (x + 19) / 24 - ((y + 200) % 9 === 0 || (x + (Math.floor((y + 200) / 9) % 2) * 7 + 38) % 14 === 0 ? 1 : 0))))]!); }); piece(l, (q) => { q.rect(8, -86, 11, 30, BRICK[2]!); q.rect(6, -88, 15, 4, BRICK[4]!); });
    piece(l, (q) => { q.poly([[-26, -50], [0, -80], [26, -50]], (x, y) => TILES[Math.max(0, Math.min(3, Math.round(2.2 - x / 18 - ((y + 200) % 6 === 0 ? 1 : 0))))]!); }); piece(l, (q) => { q.rect(-14, -26, 14, 28, WOOD[1]!); q.rect(-14, -26, 14, 2, WOOD[3]!); }); l.disc(-3, -11, 1.4, BRASS[3]!); l.rect(5, -34, 11, 12, hex('#0c1420')); l.rect(5, -34, 11, 1, WOOD[3]!); l.rect(10, -34, 1, 12, WOOD[2]!); l.set(7, -31, hex('#7fa0c0')); piece(l, (q) => { q.poly([[-17, -40], [-3, -40], [-6, -35], [-14, -35]], IRON[3]!); });
  }),
  /** A avó e a neta junto ao forno: 0 sem fogo, 1 e 2 no meio de uma história, 3 sem fogo, com o gesto pela metade. */
  morador: strip(72, 84, 34, 74, 4, hearthside),
  low_bigorna: strip(48, 40, 24, 32, 1, (l) => { piece(l, (q) => q.limb(0, 0, 0, -9, 10, 9, WOOD)); piece(l, (q) => { q.poly([[-7, -9], [7, -9], [5, -14], [9, -19], [20, -22], [18, -25], [-14, -25], [-15, -20], [-7, -17], [-5, -14]], (x, y) => IRON[Math.max(0, Math.min(4, Math.round(2.4 - x / 14 - (y + 17) / 6)))]!); q.line(-14, -25, 18, -25, IRON[4]!); }); }),
  /** Molde de elmo aberto ao meio. */
  low_molde: strip(48, 40, 24, 30, 1, (l) => { piece(l, (q) => { q.poly([[-20, 2], [20, 2], [17, -14], [-17, -14]], BRICK[2]!); q.rect(-18, -15, 36, 4, BRICK[4]!); }); l.ball(0, -12, 11, 3.6, SLAG); l.ball(0, -12, 8, 2.4, HOT, 0.1); piece(l, (q) => { q.fill(-9, -28, 9, -14, (x, y) => { const u = x / 8; return Math.abs(u) > 1 || y < -20 - Math.sqrt(1 - u * u) * 7 ? null : HOT[Math.max(1, Math.min(4, Math.round(2.4 - u + (y + 20) / 8)))]!; }); }); }),
  /** Um molde só é diferente: o rosto sereno de alguém que dorme. */
  low_rosto: strip(48, 52, 24, 42, 1, (l) => { piece(l, (q) => { q.poly([[-20, 2], [20, 2], [17, -12], [-17, -12]], BRICK[2]!); q.rect(-18, -13, 36, 4, BRICK[4]!); }); l.ball(0, -10, 14, 4, SLAG); deathMask(l, 0, -24, 1); }),
  low_lingotes: strip(52, 40, 26, 30, 1, (l) => { for (const [x, y] of [[-11, 0], [11, 0], [0, -9]] as const) piece(l, (q) => { q.poly([[x - 11, y + 1], [x + 11, y + 1], [x + 8, y - 7], [x - 8, y - 7]], STEEL[2]!); q.rect(x - 8, y - 8, 17, 2, STEEL[4]!); }); }),
  /** A fornalha-mãe. A porta está aberta. Quem está dentro é desenhada entre as duas peças. */
  fornalha_mae: strip(150, 150, 75, 132, 1, (l) => {
    piece(l, (q) => { q.fill(-60, -112, 60, 4, (x, y) => (y < -66 && (x / 60) ** 2 + ((y + 66) / 46) ** 2 > 1 ? null : BRICK[Math.max(0, Math.min(4, Math.round(2.7 - (x + 60) / 60 - ((y + 200) % 11 === 0 || (x + (Math.floor((y + 200) / 11) % 2) * 9 + 180) % 18 === 0 ? 1.1 : 0))))]!)); q.rect(-64, 0, 129, 7, IRON[2]!); q.rect(-64, 0, 129, 2, IRON[4]!); });
    piece(l, (q) => q.fill(-42, -92, 42, 0, (x, y) => (y < -50 && (x / 42) ** 2 + ((y + 50) / 42) ** 2 > 1 ? null : IRON[x < 0 ? 3 : 2]!))); l.fill(-35, -84, 35, -2, (x, y) => (y < -49 && (x / 35) ** 2 + ((y + 49) / 35) ** 2 > 1 ? null : tone(HOT, 0.1 + 0.5 * Math.max(0, 1 - Math.hypot(x / 40, (y + 24) / 62)), x, y, 0.6))); rivets(l, [-1, 1].flatMap((s) => [-12, -30, -48].map((y) => [s * 38.5, y] as const)));
    for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 52, -92, s * 52, -122, 6, 6, IRON); q.rect(s * 52 - 9, -126, 18, 5, BRASS[2]!); });
  }),
  /** A porta escancarada, e o parapeito de brasas na frente. */
  fornalha_porta: strip(150, 150, 75, 132, 2, (l, f) => { piece(l, (q) => { q.poly([[-42, -84], [-68, -92], [-68, 6], [-42, -2]], IRON[2]!); q.line(-42, -84, -68, -92, IRON[4]!, 2); q.rect(-62, -50, 14, 6, BRASS[2]!); }); if (f) return; for (let i = 0; i < 9; i++) l.ball(-30 + i * 7.5, -1 + (i % 2), 6, 4, SLAG); for (let i = 0; i < 5; i++) l.disc(-24 + i * 12, -3, 1.8, HOT[3]!); }),
};
/** Tiros da oficina. */
export const FORGE_SHOTS: Record<string, PropSprite> = { anvil_spark: strip(34, 26, 20, 13, 4, (l, f) => { for (let i = 0; i < 4; i++) l.disc(-4 - i * 3.6, Math.sin(f * 1.7 + i) * 2, 4.6 - i, HOT[Math.max(0, 3 - i)]!); l.poly([[9, 0], [2, -5], [-4, 0], [2, 5]], HOT[4]!); }, null) };

export const FORGE_RELICS: Record<string, (l: Img) => void> = {
  // Duas faíscas que nunca se separam.
  faisca_gemea: (l) => { for (const s of [-1, 1]) piece(l, (q) => { tongue(q, s * 5.4, 8, 5, 19, s, FLAME, s * 3); }, EDGE); piece(l, (q) => { q.limb(-9, 11, 9, 11, 2, 2, BRASS); }); for (const s of [-1, 1]) l.disc(s * 5.4, 4, 1.6, HOT[4]!); },
  // Um meteoro no cordão.
  estrela_cadente: (l) => { for (let i = 0; i < 4; i++) l.lock(-1 + i, -1 - i, 7, -9, 13 - i * 2, -13 + i, 3 - i * 0.4, FLAME, 0.4); piece(l, (q) => { q.ball(-3, 4, 9, 8.4, SLAG, 0.05); }); for (const [x, y, r] of [[-6, 2, 1.8], [0, 6, 2.2], [-2, -1, 1.2]] as const) { l.disc(x, y, r, HOT[1]!); l.disc(x, y, r * 0.5, HOT[3]!); } },
  // Cabeça de dragão em bronze, com o fogo na boca.
  folego_do_dragao: (l) => { piece(l, (q) => { q.poly([[-12, 4], [-10, -6], [-3, -9], [5, -7], [11, -3], [4, 0], [9, 5], [0, 7], [-7, 10]], (_, y) => BRONZE[Math.max(1, Math.min(4, Math.round(2.6 - y / 7)))]!); q.poly([[-6, -8], [-13, -13], [-1, -9]], BRONZE[4]!); }); l.poly([[2, 0], [13, -2], [12, 4], [4, 4]], HOT[3]!); l.disc(1, -4, 1.6, HOT[3]!); for (const x of [4, 7]) l.poly([[x, 0], [x + 2, 0], [x + 1, 2.4]], hex('#fff8e2')); },
  // A pegada que continua acesa.
  pegada_de_brasa: (l) => { piece(l, (q) => { q.ball(0, -3, 6.4, 8, SLAG); q.ball(0, 9, 5, 4.6, SLAG); }); tongue(l, 0, 1, 4.4, 11, 1); l.ball(0, 9, 3, 2.6, HOT, 0.1); for (const [x, y] of [[-9, -4], [9, -8], [8, 6], [-8, 8]] as const) l.disc(x, y, 1.1, HOT[3]!); },
  // Uma forja do tamanho de um coração.
  forja_no_peito: (l) => { piece(l, (q) => { q.poly([[0, 13], [-12, 1], [-12, -6], [-6, -11], [0, -6], [6, -11], [12, -6], [12, 1]], (x, y) => IRON[Math.max(1, Math.min(4, Math.round(2.6 - x / 9 - y / 12)))]!); }); l.fill(-7, -5, 7, 7, (x, y) => (Math.abs(x) < 6.5 - Math.max(0, y) * 0.8 ? hex('#2a0a06') : null)); tongue(l, 0, 5, 4.6, 12, 2); for (const x of [-4, 0, 4]) l.line(x, -5, x, 3, BRASS[2]!); rivets(l, [[-9, -4], [9, -4], [0, 10]]); },
};

// ---- o chão
const COBBLE = ramp('#17131a', '#2a2329', '#403639', '#574a49', '#6f605b'), BASALT = ramp('#120e13', '#221a20', '#352a2f', '#4a3b3e', '#635052'), PLATE = ramp('#15161e', '#262833', '#3a3d4c', '#525668', '#6e7388'), SOOT = hex('#0d090c');
const zone = (x: number, y: number): 'vila' | 'rocha' | 'chapa' => { const c = x / TILE, r = y / TILE; if (r < 15 && c < 23) return 'vila'; if (r < 36 || (c < 18 && r < 61 && r > 34)) return 'rocha'; return r > 61 && c > 47 ? 'rocha' : 'chapa'; };
/** Pedra da vila, basalto junto da lava e chapa de ferro na fábrica. Lava, maré e rio ficam vazados: o fogo aparece por baixo. */
export function bakeForge(id: MapId): { ground: Img; tide: Img } {
  const map = MAPS[id], { grid } = map, g = new Img(map.w, map.h), tide = new Img(map.w, map.h), n = noise(63), fine = noise(8), rnd = seeded(303);
  const at = (x: number, y: number): string => grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#', molten = (ch: string): boolean => ch === 'L' || ch === '=' || ch === '-';
  const veins = (x: number, y: number): number => Math.abs(n(x / 30 + 40, y / 30) - 0.5) + Math.abs(fine(x / 9, y / 9) - 0.5) * 0.02;
  const floor = (x: number, y: number): RGBA => {
    const z = zone(x, y), dust = n(x / 50, y / 50);
    if (z === 'vila') { const row = Math.floor(y / 13), sx = (x + (row % 2) * 9 + Math.floor(n(row * 5.1, 2) * 9)) % 18, sy = y % 13, slab = n(Math.floor((x + (row % 2) * 9) / 18) * 3.1, row * 4.3); let v = 0.46 + (slab - 0.5) * 0.6 + (fine(x / 3, y / 3) - 0.5) * 0.2; if (sx < 1.5 || sy < 1.5) v = 0.05; else if (sx < 3 || sy < 3) v += 0.16; return mix(tone(COBBLE, v, x, y, 0.4), hex('#8a8288'), dust > 0.62 ? 0.22 : 0); }
    if (z === 'rocha') { const v = 0.42 + (n(x / 22, y / 22) - 0.5) * 0.7 + (fine(x / 4, y / 4) - 0.5) * 0.3, k = veins(x, y); return k < 0.008 ? HOT[1]! : k < 0.02 ? BASALT[0]! : tone(BASALT, v, x, y, 0.5); }
    const sx = x % 64, sy = y % 64, slab = n(Math.floor(x / 64) * 3.1, Math.floor(y / 64) * 4.7); let v = 0.42 + (slab - 0.5) * 0.36 + (fine(x / 4, y / 4) - 0.5) * 0.14; if (sx < 2 || sy < 2) v = 0.02; else if (sx === 2 || sy === 2) v += 0.24; else if (slab > 0.55 && (sx + sy) % 10 < 2) v += 0.13; if ((sx === 7 || sx === 58) && (sy === 7 || sy === 58)) v += 0.4; return mix(tone(PLATE, v, x, y, 0.4), SOOT, dust > 0.6 ? 0.34 : 0);
  };
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const ch = at(x, y);
    if (molten(ch)) { // a borda da pedra, em brasa
      const d = [3, 6, 10].find((k) => !molten(at(x - k, y)) || !molten(at(x + k, y)) || !molten(at(x, y - k)) || !molten(at(x, y + k)));
      if (d === 3) g.set(x, y, tone(BASALT, 0.12, x, y, 0.3)); else if (d === 6 && ch !== '-') g.set(x, y, HOT[1]!); else if (d === 10 && ch !== '-' && (x + y) % 2) g.set(x, y, HOT[2]!);
      if (ch === '-') { const k = veins(x * 1.7, y * 1.7); tide.set(x, y, k < 0.02 ? HOT[k < 0.009 ? 3 : 1]! : tone(SLAG, 0.4 + (n(x / 12, y / 12) - 0.5) * 0.8, x, y, 0.5)); }
      continue;
    }
    if (ch === '~') { const d = [3, 6].find((k) => at(x - k, y) !== '~' || at(x + k, y) !== '~' || at(x, y - k) !== '~' || at(x, y + k) !== '~'); if (d) g.set(x, y, d === 3 ? PLATE[0]! : at(x, y - 6) !== '~' ? PLATE[1]! : PLATE[4]!); continue; } // o tanque da têmpera
    if (ch === 'v') { let top = 0; while (top < 60 && at(x, y - top) === 'v') top++; const side = Math.min(...[1, -1].map((s) => { let k = 0; while (k < 14 && at(x + s * k, y) === 'v') k++; return k; })), glow = Math.max(0, 1 - Math.abs(((x / TILE) % 5) - 1.6) * 0.3); g.set(x, y, side < 3 ? BASALT[1]! : top < 30 ? tone(BASALT, 0.7 - top / 46, x, y, 0.4) : tone(HOT, 0.1 + glow * 0.34 + (n(x / 14, y / 8) - 0.5) * 0.7, x, y, 0.6)); continue; }
    if (ch === '#') { g.set(x, y, SOOT); continue; }
    g.set(x, y, floor(x, y));
  }
  // Trilhos dos vagonetes entre a fornalha-mãe, os moldes e a linha.
  const rail = (x0: number, y0: number, x1: number, y1: number): void => { const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, put = (x: number, y: number, c: RGBA): void => { if (!'#v=L-^><'.includes(at(x, y))) g.set(Math.round(x), Math.round(y), c); }; for (let d = 0; d < L; d++) { if (d % 16 < 6) for (let k = -14; k <= 14; k++) put(x0 + ux * d - uy * k, y0 + uy * d + ux * k, WOOD[d % 16 === 0 ? 2 : 1]!); for (const s of [-9, 9]) for (const [o, c] of [[0, IRON[4]!], [1, IRON[1]!]] as const) put(x0 + ux * d - uy * (s + o), y0 + uy * d + ux * (s + o), c); } };
  rail(21 * TILE, 43.5 * TILE, 75 * TILE, 43.5 * TILE); rail(58 * TILE, 8 * TILE, 76 * TILE, 8 * TILE); rail(7 * TILE, 74.5 * TILE, 50 * TILE, 74.5 * TILE); rail(33.5 * TILE, 50 * TILE, 33.5 * TILE, 68 * TILE);
  // Fuligem em volta dos fornos, água seca em volta dos tonéis.
  map.objects.forEach((o) => { const r = o.k === 'hearth' ? 66 : o.k === 'tank' ? 40 : 0; if (r) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y * 1.25) / r + (fine((o.x + x) / 6, (o.y + y) / 6) - 0.5) * 0.35, ch = at(o.x + x, o.y + y); if (d < 1 && !molten(ch) && ch !== '#') g.set(Math.round(o.x + x), Math.round(o.y + y), o.k === 'hearth' ? hex('#ff6a1a', Math.round(46 * (1 - d))) : hex('#2f7fa8', Math.round(60 * (1 - d)))); } });
  for (let i = 0; i < 2200; i++) { const x = Math.round(rnd() * (map.w - 1)), y = Math.round(rnd() * (map.h - 1)); if (at(x, y) !== '.') continue; if (i % 3 === 0) g.disc(x, y, 1 + rnd() * 1.6, SLAG[1 + (i % 3)]!); else if (i % 7 === 0) { g.set(x, y, HOT[2]!); g.set(x + 1, y, HOT[1]!); } }
  return { ground: g, tide };
}
