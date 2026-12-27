import { fist } from './grip.ts';
import { type Act, BRASS, COAT, INK, IRON, LEATHER, N, RUST, SKIN, WOOD, legs, piece, polar, rig, set } from './foes.ts';
import type { PropSprite } from './props.ts';
import { type Img, type RGBA, type Ramp, hex, mix, ramp } from './raster.ts';

/** A Companhia Caldeira na Floresta: gente, máquinas e o robozord. Mesma régua dos outros inimigos: olham para a direita. */
const TAU = Math.PI * 2;
const PLAID = ramp('#4a1412', '#8a241c', '#c23c2a', '#ea6a48'), STEEL = ramp('#23262f', '#474c5a', '#767d8f', '#aab2c2', '#e2e8f2'), COPPER = ramp('#33150e', '#6b2e1a', '#a8522a', '#d98548', '#ffc488'), HOT = ramp('#5a1408', '#c2380f', '#ff8a2a', '#ffd76b', '#fff6d0');
const NAVY = ramp('#141a30', '#26315a', '#3f5088', '#6a80b8'), VINE = ramp('#123a1c', '#22762f', '#4fc05a', '#b4f08c'), BEARD = ramp('#4a2412', '#7a3e1c', '#a85c2a');

// ---- peças de máquina
export function gear(q: Img, x: number, y: number, r: number, c: Ramp, turn = 0, teeth = 9): void {
  for (let i = 0; i < teeth; i++) { const [ax, ay] = polar(x, y, turn + (i / teeth) * TAU, r * 0.8), [bx, by] = polar(x, y, turn + (i / teeth) * TAU, r * 1.16); q.limb(ax, ay, bx, by, r * 0.18, r * 0.13, c); }
  q.ball(x, y, r * 0.9, r * 0.9, c); q.disc(x, y, r * 0.4, c[0]!); q.disc(x, y, r * 0.2, c[c.length - 1]!);
}
/** Disco de serra, com os dentes virados para o corte. */
export function saw(q: Img, x: number, y: number, r: number, turn: number, sy = 1): void {
  const at = (a: number, d: number): [number, number] => [x + Math.cos(a) * d, y + Math.sin(a) * d * sy], n = 14;
  for (let i = 0; i < n; i++) { const a = turn + (i / n) * TAU; q.poly([at(a, r * 0.86), at(a + 0.34, r * 0.86), at(a + 0.36, r * 1.16)], STEEL[4]!); }
  q.ball(x, y, r * 0.92, r * 0.92 * sy, STEEL); for (const d of [0.66, 0.4]) q.ring(x, y, r * d, 1, STEEL[1]!, sy);
  for (let i = 0; i < 3; i++) { const [ax, ay] = at(turn + (i / 3) * TAU, r * 0.5); q.disc(ax, ay, r * 0.1, STEEL[0]!); }
  q.ball(x, y, r * 0.24, r * 0.24 * sy, BRASS, 0.15);
}
function lamp(l: Img, x: number, y: number, r: number, c: Ramp): void { piece(l, (q) => q.ball(x, y, r + 2, r + 2, BRASS)); l.disc(x, y, r, c[1]!); l.disc(x + 0.5, y, r * 0.7, c[3]!); l.disc(x + 1, y - 0.5, r * 0.34, hex('#ffffff')); }
function pipe(l: Img, x: number, y: number, h: number, w: number, puff: number): void {
  piece(l, (q) => { q.limb(x, y, x, y - h, w, w, IRON); q.rect(x - w - 1.5, y - h - 2, w * 2 + 3, 4, BRASS[2]!); q.rect(x - w - 1.5, y - h - 2, w * 2 + 3, 1, BRASS[3]!); });
  for (let i = 0; i < 3; i++) { const t = (puff + i / 3) % 1; l.disc(x - t * 7, y - h - 5 - t * 13, 2 + t * 4, hex('#c9c3cc', Math.round(150 * (1 - t)))); }
}
const rivets = (l: Img, pts: readonly (readonly [number, number])[], c: Ramp = BRASS): void => { for (const [x, y] of pts) { l.disc(x, y, 1.3, c[0]!); l.set(x, y - 0.5, c[3]!); } };
/** Perna de máquina: coxa, joelho com engrenagem, canela e sapata. */
function strut(l: Img, hx: number, hy: number, kx: number, ky: number, fx: number, fy: number, w: number, c: Ramp): void {
  piece(l, (q) => { q.limb(hx, hy, kx, ky, w, w * 0.8, c); q.limb(kx, ky, fx, fy - 4, w * 0.8, w * 0.7, STEEL); });
  piece(l, (q) => q.ball(kx, ky, w * 1.05, w * 1.05, BRASS)); piece(l, (q) => { q.poly([[fx - w * 1.7, fy + 1], [fx + w * 2.1, fy + 1], [fx + w * 1.5, fy - w], [fx - w * 1.1, fy - w * 1.2]], IRON[2]!); q.line(fx - w * 1.1, fy - w * 1.1, fx + w * 1.5, fy - w * 0.9, IRON[4]!); });
}
/** Boca de caldeira, com grade e fogo dentro. `heat` de 0 a 1,4. */
function mouth(l: Img, x: number, y: number, w: number, h: number, heat: number, f: number, bars = 3): void {
  l.fill(x - w, y - h, x + w, y + h, (px, py) => { const u = (px - x) / w, v = (py - y) / h; if (Math.abs(u) > 1 || Math.abs(v) > 1 || (v < 0 && u * u + v * v > 1.05)) return null; const k = heat * (0.9 - Math.abs(u) * 0.45 + v * 0.35 + 0.16 * Math.sin(px * 0.9 + f * 2 + py * 0.4)); return k < 0.16 ? hex('#140806') : HOT[Math.max(0, Math.min(4, Math.floor(k * 4.2)))]!; });
  for (let i = 1; i <= bars; i++) { const bx = x - w + (i / (bars + 1)) * w * 2; l.rect(bx - 1, y - h * 0.9, 3, h * 1.9, IRON[1]!); l.rect(bx - 1, y - h * 0.9, 1, h * 1.9, IRON[3]!); }
}

// ---- gente
/** Lenhador: camisa xadrez, suspensório de latão e machado de duas mãos. */
function lenhador(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -15 + r.bob, sh = -31 + r.bob, x = r.lean;
  legs(l, r, hip, 3, NAVY, LEATHER, 4);
  const plaid = (px: number, py: number): RGBA => PLAID[Math.max(0, Math.min(3, Math.round(2.1 - (px - x) / 7) - (Math.floor(px + 100) % 5 === 0 ? 1 : 0) - (Math.floor(py + 100) % 5 === 0 ? 1 : 0)))]!;
  piece(l, (q) => q.poly([[-7, hip + 3], [8, hip + 3], [x + 9.5, sh + 5], [x + 6, sh], [x - 6, sh], [x - 9, sh + 5]], plaid));
  l.rect(-7, hip + 1, 15, 2, LEATHER[1]!); l.rect(0, hip, 4, 4, BRASS[3]!); for (const s of [-4, 5]) l.line(x + s, sh + 1, s * 0.8, hip, LEATHER[3]!, 2);
  const arm = a === 'hit' ? r.arm - 0.25 : r.arm - 0.1, [ex, ey] = polar(x + 3, sh + 3, arm + 0.3, 8), [hx, hy] = polar(ex, ey, arm - 0.2, 7), pa = arm - (a === 'walk' ? 1.15 : 0.55), [bx, by] = polar(hx, hy, pa + Math.PI, 8), [tx, ty] = polar(hx, hy, pa, 19), nx = -Math.sin(pa), ny = Math.cos(pa);
  piece(l, (q) => q.limb(bx, by, tx, ty, 1.6, 1.5, WOOD));
  piece(l, (q) => { const c = Math.cos(pa), s = Math.sin(pa); for (const d of [1, -0.62]) q.poly([[tx - c * 3, ty - s * 3], [tx + c * 3, ty + s * 3], [tx + c * 7 + nx * 11 * d, ty + s * 7 + ny * 11 * d], [tx + nx * 13 * d, ty + ny * 13 * d], [tx - c * 7 + nx * 11 * d, ty - s * 7 + ny * 11 * d]], d > 0 ? STEEL[3]! : STEEL[1]!); q.line(tx + c * 7 + nx * 11, ty + s * 7 + ny * 11, tx - c * 7 + nx * 11, ty - s * 7 + ny * 11, STEEL[4]!, 2); q.ball(tx, ty, 2.6, 2.6, BRASS); });
  piece(l, (q) => { q.limb(x + 3, sh + 3, ex, ey, 3.8, 3.2, PLAID); q.limb(ex, ey, hx, hy, 2.8, 2, SKIN); }); piece(l, (q) => fist(q, hx, hy, pa, [ex, ey], 3.3, LEATHER));
  piece(l, (q) => q.ball(x + 2, sh - 6, 6.6, 6.6, SKIN)); piece(l, (q) => { q.poly([[x - 3, sh - 5], [x + 3, sh - 3], [x + 9.5, sh - 4.5], [x + 9, sh + 2], [x + 5, sh + 7], [x, sh + 4]], (px, py) => BEARD[Math.max(0, Math.min(2, Math.round(1.4 - (px - x - 4) / 6 - (py - sh) / 9)))]!); });
  l.rect(x + 4, sh - 8, 2, 2, INK); l.rect(x + 8, sh - 8, 1, 2, INK); l.line(x + 3, sh - 10, x + 6, sh - 9, BEARD[0]!);
  piece(l, (q) => { q.fill(x - 6, sh - 17, x + 10, sh - 9, (px, py) => (((px - x - 1.5) / 7.4) ** 2 + ((py - sh + 9) / 7) ** 2 <= 1 ? COAT[px < x - 1 ? 3 : px > x + 5 ? 1 : 2]! : null)); q.rect(x - 7, sh - 10, 19, 2, COAT[3]!); }); piece(l, (q) => q.ball(x + 7, sh - 13, 2.3, 2.3, BRASS, 0.3), null);
}
/** Cavaleiro a vapor: armadura com caldeira nas costas, pernas de pistão, broca no lugar da lança e uma escotilha por escudo. */
function cavaleiro(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -21 + r.bob, sh = -43 + r.bob, x = r.lean * 0.8, puff = a === 'walk' ? f / 6 : f / 3, hot = a !== 'walk';
  // caldeira nas costas, com fornalha acesa e dois escapes
  pipe(l, x - 17, sh - 1, hot ? 15 : 13, 2.6, puff); pipe(l, x - 10, sh - 4, hot ? 13 : 11, 2.2, (puff + 0.4) % 1);
  piece(l, (q) => { q.limb(x - 14, sh + 3, x - 13, hip + 2, 8, 7.5, COPPER); for (const y of [sh + 3, hip - 1]) { q.rect(x - 22, y, 16, 2, BRASS[2]!); } }); l.disc(x - 16, sh + 11, 3.6, INK); l.disc(x - 16, sh + 11, 2.7, HOT[hot ? 3 : 2]!); l.disc(x - 16, sh + 11.5, 1.3, HOT[4]!);
  // pernas: haste de latão, joelho de engrenagem, bota de ferro
  for (const s of [-1, 1]) { const fx = s * 4 + s * r.step * 7, up = Math.max(0, s * r.step) * 3, kx = (s * 2 + fx) / 2 + 3, ky = hip * 0.52 - up; piece(l, (q) => { q.limb(s * 2, hip, kx, ky, 4.2, 3.4, IRON); q.limb(kx, ky, fx, -4 - up, 2.2, 2.2, STEEL); q.limb(kx - 3, ky + 1, fx - 3.4, -4 - up, 1.2, 1.2, BRASS); }); piece(l, (q) => q.poly([[fx - 5, 1 - up], [fx + 8, 1 - up], [fx + 5, -6 - up], [fx - 4, -7 - up]], IRON[3]!)); piece(l, (q) => gear(q, kx, ky, 3.6, BRASS, r.step, 7)); }
  // tronco: couraça rebitada, com manômetro
  piece(l, (q) => { q.limb(-0.5, hip + 1, x * 0.8, sh + 6, 7.5, 9.5, IRON); q.poly([[-8, hip - 1], [9, hip - 1], [8, hip + 6], [1, hip + 4], [-7, hip + 6]], COPPER[1]!); q.rect(-8, hip - 2, 17, 3, BRASS[2]!); q.line(x - 5, sh + 1, x + 1, hip - 3, BRASS[2]!, 2); });
  // broca: gira a cada quadro, e avança no golpe
  const low = a !== 'walk', ga = low ? (a === 'wind' ? -0.12 : 0.04) : -0.95, push = a === 'hit' ? [14, 12, 4][f]! : a === 'wind' ? -7 : 0, gx = x + 6 + push, gy = sh + 13, C = Math.cos(ga), S = Math.sin(ga), at = (u: number, v: number): [number, number] => [gx + C * u - S * v, gy + S * u + C * v], turn = (a === 'walk' ? f : f * 2 + 1) % 3;
  piece(l, (q) => { q.limb(...at(-13, 0), ...at(12, 0), 2.6, 2.6, IRON); q.limb(...at(-6, 3), ...at(9, 3), 1.2, 1.2, BRASS); q.limb(...at(9, 0), ...at(17, 0), 6, 6, BRASS); });
  piece(l, (q) => { q.poly([at(17, -7), at(17, 7), at(44, 0)], (px, py) => { const v = -S * (px - gx) + C * (py - gy); return STEEL[v < -2 ? 4 : v < 1.5 ? 3 : 2]!; }); }); for (let i = 0; i < 4; i++) { const u = 19 + ((i * 3 + turn) * 25) / 12, w = 7 * (1 - (u - 17) / 27); if (w > 1) l.line(...at(u - 2, -w), ...at(u + 2, w), STEEL[0]!); }
  if (a === 'hit' && f < 2) for (let i = 0; i < 4; i++) l.disc(...at(-16 - i * 5, Math.sin(i * 2 + f) * 3), 2 + i, hex('#e8e2e8', 190 - i * 40));
  piece(l, (q) => { q.limb(x + 2, sh + 4, gx, gy, 3.6, 3, COPPER); q.ball(gx, gy, 3.6, 3.4, IRON, 0.1); });
  // escudo: escotilha de caldeira, com rebites, volante e o fogo aparecendo na fresta
  const sx = x + (a === 'hit' ? 3 : 12), sy = sh + (a === 'hit' ? 16 : 17);
  piece(l, (q) => { q.ball(sx, sy, 10.5, 13, BRASS); q.ball(sx, sy, 8.2, 10.6, IRON, 0.05); }); for (let i = 0; i < 8; i++) { const [px, py] = polar(sx, sy, (i / 8) * TAU + 0.2, 9.6); l.set(px, py, BRASS[0]!); l.set(px, py - 1, BRASS[3]!); }
  for (let i = 0; i < 3; i++) l.rect(sx - 4, sy + 4 + i * 2, 9, 1, HOT[3 - i]!);
  piece(l, (q) => { q.ring(sx, sy - 3, 5.6, 2, IRON[4]!); for (let i = 0; i < 3; i++) { const [px, py] = polar(sx, sy - 3, (i / 3) * TAU + 0.5, 5); q.line(sx, sy - 3, px, py, IRON[4]!); } q.disc(sx, sy - 3, 1.6, PLAID[2]!); }, null);
  piece(l, (q) => gear(q, x - 3, sh + 3, 6.4, BRASS, puff * 0.7, 8)); piece(l, (q) => q.ball(x - 3, sh + 2.5, 4, 3.6, COPPER, 0.15));
  // elmo de ferro escuro: bico de aríete, fresta em brasa e uma crista de engrenagem
  piece(l, (q) => q.lock(x - 2, sh, x - 9, sh - 9, x - 13, sh + 3, 2.2, LEATHER, 0.3)); piece(l, (q) => gear(q, x - 1, sh - 15, 5.4, BRASS, puff * 0.7, 9));
  piece(l, (q) => { q.poly([[x - 6, sh - 3], [x - 5, sh - 13], [x + 1, sh - 17], [x + 7, sh - 14], [x + 9, sh - 8], [x + 14, sh - 3], [x + 7, sh + 4], [x - 3, sh + 3]], (px, py) => IRON[Math.max(1, Math.min(4, Math.round(3.2 - (px - x) / 6 - (py - sh + 8) / 14)))]!); q.line(x + 1, sh - 17, x + 9, sh - 8, BRASS[3]!, 2); q.rect(x - 6, sh - 1, 14, 2, BRASS[2]!); });
  l.poly([[x + 1, sh - 9], [x + 10, sh - 7], [x + 9, sh - 4], [x + 2, sh - 5]], INK); l.line(x + 3, sh - 7, x + 9, sh - 5.5, hot ? HOT[4]! : HOT[3]!); l.line(x + 3, sh - 6, x + 8, sh - 4.8, HOT[2]!); for (const k of [6, 8, 10]) l.set(x + k, sh - 1.5, INK);
}
/** Mercante de carvão: cartola, monóculo, sobretudo e um saco nas costas. */
function mercante(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -14 + r.bob, sh = -28 + r.bob, x = a === 'walk' ? 1 : a === 'wind' ? -3 : 3;
  legs(l, r, hip, 2.4, IRON, LEATHER);
  piece(l, (q) => { q.ball(x - 10, sh + 8, 9, 11, LEATHER); q.limb(x - 7, sh - 3, x - 5, sh - 6, 3.4, 2, LEATHER); }); for (const [dx, dy] of [[-13, 3], [-8, 5], [-11, 11]] as const) l.disc(x + dx, sh + dy, 1.4, LEATHER[0]!);
  piece(l, (q) => { q.poly([[-7, hip + 9], [-7, hip - 1], [x - 6, sh + 2], [x + 5, sh + 1], [9, hip], [10, hip + 9], [4, hip + 6], [0, hip + 10]], (px, py) => RUST_COAT[Math.max(0, Math.min(3, Math.round(2.3 - (px - x) / 7 - (py - sh) / 30)))]!); q.ball(x + 1, hip - 3, 7.5, 7, ramp('#2f4a2c', '#4f7a40', '#7fae58', '#c0dc86')); }); for (const k of [-6, -2, 2]) l.set(x + 5, hip + k - 1, BRASS[3]!); l.line(x + 1, hip - 2, x + 7, hip + 1, BRASS[3]!);
  const arm = a === 'walk' ? 0.9 : a === 'wind' ? -0.75 - f * 0.2 : [0.1, 0.6, 0.9][f]!, [ex, ey] = polar(x + 2, sh + 3, arm + 0.3, 7), [hx, hy] = polar(ex, ey, arm - 0.3, 7);
  if (a === 'wind') { const [cx, cy] = [hx + 1, hy - 5]; piece(l, (q) => q.ball(cx, cy, 5.4, 5, IRON, -0.2)); l.disc(cx, cy, 2.2, HOT[1 + f]!); l.disc(cx, cy, 1, HOT[4]!); l.line(cx + 2, cy - 4, cx + 5, cy - 8, WOOD[3]!); l.disc(cx + 5, cy - 9, 1.6, HOT[3]!); }
  piece(l, (q) => { q.limb(x + 2, sh + 3, ex, ey, 3.3, 2.7, RUST_COAT); q.limb(ex, ey, hx, hy, 2.5, 2.3, RUST_COAT); q.ball(hx, hy, 2.5, 2.4, hex2('#f0e6d0')); });
  piece(l, (q) => q.ball(x + 2, sh - 5, 6.2, 6.2, SKIN)); piece(l, (q) => { q.lock(x + 4, sh - 2, x + 11, sh - 2, x + 12, sh - 6, 2, WOOD, 0.2); q.lock(x + 4, sh - 2, x + 1, sh, x - 2, sh - 3, 1.8, WOOD, 0.2); }); l.ring(x + 6, sh - 6, 2.6, 1, BRASS[3]!); l.set(x + 6, sh - 6, INK); l.rect(x + 1, sh - 7, 1, 2, INK);
  piece(l, (q) => { q.rect(x - 6, sh - 11, 18, 3, IRON[1]!); q.poly([[x - 3, sh - 11], [x - 4, sh - 23], [x + 9, sh - 23], [x + 8, sh - 11]], (px) => IRON[px < x ? 3 : px < x + 5 ? 2 : 1]!); q.rect(x - 3, sh - 14, 12, 3, BRASS[2]!); });
}
const RUST_COAT = ramp('#2c1230', '#55205a', '#823a80', '#b466a4');
const hex2 = (h: string): Ramp => { const c = hex(h); return [mix(c, INK, 0.5), mix(c, INK, 0.25), c, mix(c, hex('#ffffff'), 0.5)]; };
/** Serrote: uma caldeirinha de duas rodas empurrando um disco. */
function serrote(l: Img, a: Act, f: number): void {
  const turn = a === 'walk' ? f * 0.35 : a === 'wind' ? f * 0.5 : 0.8 + f * 0.5, back = a === 'wind' ? -5 - f * 2 : a === 'hit' ? [7, 6, 2][f]! : 0, b = a === 'walk' ? -Math.abs(Math.sin((f / 6) * TAU)) * 2 : 0;
  piece(l, (q) => { q.limb(back - 2, -14 + b, back + 18, -12 + b, 2.4, 2, STEEL); }); piece(l, (q) => saw(q, back + 21, -11 + b, 9.5, turn * 2));
  pipe(l, back - 9, -22 + b, 9, 2.2, (f * 0.23) % 1);
  piece(l, (q) => { q.ball(back - 2, -18 + b, 12, 10.5, COPPER); q.rect(back - 13, -19 + b, 23, 3, BRASS[2]!); q.rect(back - 13, -19 + b, 23, 1, BRASS[3]!); }); rivets(l, [[back - 9, -24 + b], [back - 3, -26 + b], [back + 3, -25 + b]]);
  lamp(l, back + 6, -23 + b, 3, a === 'walk' ? hex2('#ffd76b') : HOT);
  for (const s of [-9, 6]) piece(l, (q) => gear(q, back + s, -6, 6, IRON, turn, 7));
  if (a === 'wind') { l.disc(back - 15, -14 + b, 3 + f, hex('#e8e2e8', 170)); l.disc(back - 20, -13 + b, 2 + f, hex('#e8e2e8', 110)); }
}

// ---- as três máquinas
type Big = 'idle' | 'investe' | 'gira' | 'lanca' | 'ergue' | 'fisga' | 'sopra' | 'cospe';
const step4 = (f: number, a: Big): number => (a === 'idle' ? Math.sin((f / 4) * TAU) : 0);
function serra(l: Img, a: Big, f: number): void {
  const s = step4(f, a), b = a === 'idle' ? -Math.abs(s) * 3 : [4, 0, 1][f]!, L = a === 'investe' ? [-10, 16, 14][f]! : a === 'gira' ? [-7, 5, 2][f]! : a === 'lanca' ? [-7, 7, 4][f]! : 0, y = -52 + b, turn = f * 0.7 + (a === 'investe' && f ? 0.3 : 0);
  strut(l, -10 + L * 0.4, y + 18, -24 - s * 4, -20, -19 + s * 9, 0, 6, COPPER);
  pipe(l, -18 + L, y - 14, 20, 4, f / 4); pipe(l, -5 + L, y - 20, 24, 4, f / 4 + 0.4);
  strut(l, 12 + L * 0.4, y + 18, 25 + s * 4, -21, 18 - s * 9, 0, 6.5, COPPER);
  piece(l, (q) => { q.ball(L, y, 28, 25, COPPER); q.rect(-27 + L, y + 2, 54, 5, BRASS[2]!); q.rect(-27 + L, y + 2, 54, 1, BRASS[3]!); q.rect(-24 + L, y + 12, 47, 3, COPPER[0]!); }); rivets(l, [-22, -14, -6, 2, 10, 18].map((x) => [x + L, y + 5] as const));
  mouth(l, -5 + L, y + 15, 9, 5, 0.8, f, 2); lamp(l, 9 + L, y - 8, 6, a === 'idle' ? hex2('#ffd76b') : HOT); lamp(l, 21 + L, y - 5, 3.4, a === 'idle' ? hex2('#ffd76b') : HOT);
  const [sx, sy]: [number, number] = a === 'investe' ? [[30, -48], [58, -30], [58, -28]][f] as [number, number] : a === 'gira' ? [[-34, -76], [54, -36], [20, -22]][f] as [number, number] : a === 'lanca' ? [[10, -98], [54, -58], [50, -44]][f] as [number, number] : [44, -34 + s * 2];
  piece(l, (q) => { q.limb(18 + L, y + 2, (18 + L + sx) / 2 + 2, (y + sy) / 2 + 9, 6, 5, STEEL); q.limb((18 + L + sx) / 2 + 2, (y + sy) / 2 + 9, sx, sy, 5, 4, STEEL); }); piece(l, (q) => q.ball((18 + L + sx) / 2 + 2, (y + sy) / 2 + 9, 6, 6, BRASS));
  if (a === 'gira' && f === 1) for (let i = 0; i < 26; i++) { const t = i / 26, [x, yy] = polar(L, y + 18, -2.6 + t * 2.5, 62); l.disc(x, yy * 0.8 - 8, 1 + t * 2.4, hex('#e2e8f2', Math.round(200 * t))); }
  piece(l, (q) => saw(q, sx, sy, 21, turn));
}
function guindaste(l: Img, a: Big, f: number): void {
  const s = step4(f, a), b = a === 'idle' ? Math.abs(s) * -2 : [3, 1, 1][f]!, y = -72 + b, L = a === 'fisga' ? [-6, 8, 5][f]! : 0;
  strut(l, -6, y + 24, -26 - s * 3, -32, -30 + s * 6, 0, 5.5, NAVY); strut(l, 4, y + 26, 2 + s * 5, -30, 2 - s * 7, 3, 5.5, NAVY); strut(l, 10, y + 24, 28 + s * 3, -32, 31 + s * 6, 0, 5.5, NAVY);
  piece(l, (q) => { q.poly([[-21 + L, y + 27], [23 + L, y + 27], [19 + L, y - 10], [-17 + L, y - 10]], (px) => NAVY[px < -9 + L ? 3 : px < 11 + L ? 2 : 1]!); q.rect(-21 + L, y + 21, 44, 6, BRASS[2]!); q.rect(-21 + L, y + 21, 44, 1, BRASS[3]!); }); for (let i = 0; i < 5; i++) l.poly([[-19 + i * 9 + L, y + 21], [-14 + i * 9 + L, y + 21], [-10 + i * 9 + L, y + 27], [-15 + i * 9 + L, y + 27]], INK);
  piece(l, (q) => gear(q, -8 + L, y + 8, 9, BRASS, f * 0.4)); lamp(l, 11 + L, y + 3, 6.5, a === 'idle' ? hex2('#ffd76b') : HOT); pipe(l, -17 + L, y - 8, 16, 3.6, f / 4);
  // a lança do guindaste, em treliça, e o gancho
  const up = a === 'ergue' ? [-1.25, -0.42, -0.55][f]! : a === 'fisga' ? [-0.95, -0.1, -0.2][f]! : -0.72 + s * 0.03, bx = L, by = y - 12, [tx, ty] = polar(bx, by, up, 72), nx = Math.sin(up) * 6, ny = -Math.cos(up) * 6;
  piece(l, (q) => { for (const d of [-1, 1]) q.limb(bx + nx * d * 1.3, by + ny * d * 1.3, tx + nx * d * 0.5, ty + ny * d * 0.5, 2, 1.8, COAT); for (let i = 0; i < 8; i++) { const t = i / 8, u = (i + 1) / 8, d = i % 2 ? 1 : -1; q.limb(bx + (tx - bx) * t + nx * d * (1.3 - t * 0.8), by + (ty - by) * t + ny * d * (1.3 - t * 0.8), bx + (tx - bx) * u - nx * d * (1.3 - u * 0.8), by + (ty - by) * u - ny * d * (1.3 - u * 0.8), 1.2, 1.2, COAT); } });
  piece(l, (q) => { q.ball(bx, by, 9, 9, IRON); q.ball(bx, by, 4, 4, BRASS, 0.2); }); piece(l, (q) => gear(q, tx, ty, 5, BRASS, f * 0.6, 7));
  const drop = a === 'ergue' ? [14, 40, 26][f]! : a === 'fisga' ? [10, 8, 14][f]! : 28 + s * 3, hx = tx + (a === 'fisga' && f ? 14 : 0), hy = ty + drop; l.line(tx, ty, hx, hy, INK, 2); hook(l, hx, hy, 1);
  if (a === 'ergue' && f === 0) { piece(l, (q) => { q.limb(hx - 22, hy + 14, hx + 22, hy + 11, 6, 6, WOOD); q.ball(hx + 22, hy + 11, 4, 6, ramp('#8a5f42', '#c48a5a', '#f0c080')); }); }
}
export function hook(l: Img, x: number, y: number, k: number): void { piece(l, (q) => { q.ball(x, y, 4 * k, 4 * k, IRON); q.limb(x, y + 3 * k, x, y + 8 * k, 2 * k, 2 * k, STEEL); q.lock(x, y + 8 * k, x + 12 * k, y + 14 * k, x + 2 * k, y + 21 * k, 3 * k, STEEL, 0.3); q.lock(x + 2 * k, y + 21 * k, x - 7 * k, y + 21 * k, x - 7 * k, y + 13 * k, 2.6 * k, STEEL, 0.3); }); }
function fornalha(l: Img, a: Big, f: number): void {
  const s = step4(f, a), blow = a !== 'idle', b = blow ? [5, -2, 0][f]! : Math.abs(s) * -2, y = -46 + b, L = blow ? [-6, 5, 2][f]! : 0, heat = blow ? [1, 1.4, 1.2][f]! : 0.75 + s * 0.12;
  for (const d of [-1, 1]) strut(l, d * 19 + L * 0.3, y + 26, d * 27, -14, d * 25 + s * d * 5, 0, 7, IRON);
  pipe(l, -22 + L, y - 22, 26, 5, f / 4); pipe(l, -6 + L, y - 28, 30, 5.5, f / 4 + 0.35); pipe(l, 12 + L, y - 25, 20, 5, f / 4 + 0.7);
  piece(l, (q) => { q.fill(-34 + L, y - 34, 36 + L, y + 30, (px, py) => { const u = (px - 1 - L) / 34; return Math.abs(u) > 1 || py < y - 16 - Math.sqrt(Math.max(0, 1 - u * u)) * 16 ? null : RUST[Math.max(0, Math.min(3, Math.round(2.4 - u * 1.7 - (py - y) / 60 - (Math.floor(py + 200) % 12 === 0 ? 1 : 0))))]!; }); q.rect(-35 + L, y + 22, 72, 7, IRON[2]!); q.rect(-35 + L, y + 22, 72, 2, IRON[4]!); });
  piece(l, (q) => { q.fill(-19 + L, y - 18, 29 + L, y + 19, (px, py) => (((px - 5 - L) / 24) ** 2 + (Math.min(0, py - y) / 18) ** 2 > 1.02 ? null : IRON[py < y - 12 ? 3 : 1]!)); }); mouth(l, 5 + L, y + 1, 19, 14, heat, f, 4);
  for (const [dx, dy] of [[-9, -22], [17, -22]] as const) { piece(l, (q) => q.ball(dx + L, y + dy, 6.6, 5.4, IRON)); l.poly([[dx - 5 + L, y + dy - 2], [dx + 5 + L, y + dy + (dx < 0 ? 2 : -3)], [dx + 3 + L, y + dy + 3], [dx - 4 + L, y + dy + 3]], HOT[3]!); l.rect(dx - 1 + L, y + dy, 3, 2, HOT[4]!); }
  rivets(l, [[-29, -6], [-29, 6], [-29, 17], [32, -6], [32, 6], [32, 17]].map(([x, yy]) => [x! + L, y + yy!] as const));
  if (blow && f) for (let i = 0; i < 9; i++) l.disc(12 + L + i * 3.4, y + 10 - Math.sin(i * 1.7) * 5, 5 - i * 0.4, HOT[Math.max(1, 4 - Math.floor(i / 3))]!);
}

// ---- o Lenhador-Mor, em peças. Quem monta e move é apps/client/src/render/mor.ts; o pivô de cada peça é a junta.
type Part = [size: readonly [w: number, h: number, ax: number, ay: number], n: number, draw: (l: Img, f: number) => void];
/** Meio-arco da boca da caldeira, medido do centro dela. */
const arch = (x: number, y: number, w: number, h: number): boolean => Math.abs(x) <= w && y <= h - 4 && (x / w) ** 2 + (Math.min(0, y) / h) ** 2 <= 1.02;
const EYES: [number, readonly Ramp[]] = [3, [hex2('#3a3a46'), hex2('#ffd76b'), HOT]];
const eye = (r: number): Part => [[24, 24, 12, 12], EYES[0], (l, f) => lamp(l, 0, 0, r, EYES[1][f]!)];
const MOR: Record<string, Part> = {
  // membros apontam para a direita
  coxa: [[62, 40, 18, 20], 1, (l) => { piece(l, (q) => q.limb(0, 0, 30, 0, 13, 11, NAVY)); piece(l, (q) => { q.rect(4, -13, 5, 26, BRASS[2]!); q.rect(4, -13, 5, 3, BRASS[3]!); }); }],
  canela: [[72, 40, 18, 20], 1, (l) => { piece(l, (q) => { q.limb(6, -6, 38, -5, 3, 3, BRASS); q.limb(0, 1, 38, 1, 9, 8, STEEL); }); for (const x of [14, 22, 30]) l.line(x, -5, x, 8, STEEL[1]!); piece(l, (q) => q.ball(0, 0, 12, 12, BRASS)); l.disc(0, 0, 4, BRASS[0]!); l.disc(0, 0, 2, BRASS[3]!); }],
  pe: [[60, 34, 28, 26], 1, (l) => { piece(l, (q) => { q.poly([[-22, 4], [27, 4], [20, -12], [-14, -14]], IRON[2]!); q.line(-14, -13, 20, -11, IRON[4]!, 2); q.rect(-21, 0, 46, 3, IRON[1]!); }); rivets(l, [[-10, -5], [3, -5], [15, -5]]); }],
  quadril: [[92, 40, 44, 16], 1, (l) => { piece(l, (q) => { q.poly([[-37, -12], [38, -12], [28, 13], [-26, 13]], IRON[2]!); q.rect(-37, -12, 75, 4, IRON[4]!); }); }],
  chamine: [[26, 56, 13, 50], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 0, -38, 7, 7, IRON); q.rect(-9, -42, 18, 5, BRASS[2]!); q.rect(-9, -42, 18, 1, BRASS[3]!); q.rect(-8, -20, 16, 3, BRASS[1]!); }); }],
  tronco: [[128, 116, 60, 96], 2, (l, f) => {
    piece(l, (q) => { q.fill(-50, -92, 54, 0, (px, py) => { const u = (px - 2) / (50 - Math.max(0, py + 40) * 0.35); return Math.abs(u) > 1 || py < -62 - Math.sqrt(Math.max(0, 1 - u * u)) * 28 ? null : RUST[Math.max(0, Math.min(3, Math.round(2.5 - u * 1.7 - (py + 40) / 70 - (Math.floor(py + 300) % 17 === 0 ? 1.4 : 0))))]!; }); q.rect(-47, -12, 96, 9, BRASS[1]!); q.rect(-47, -12, 96, 2, BRASS[3]!); });
    rivets(l, [-38, 42].flatMap((x) => [[x, -62], [x, -46], [x, -30]] as const));
    piece(l, (q) => { for (const [x0, y0, x1, y1] of [[-44, -52, -34, -74], [48, -52, 40, -74]] as const) q.limb(x0, y0, x1, y1, 2.4, 2.4, BRASS); });
    piece(l, (q) => q.fill(-26, -68, 36, -11, (px, py) => (arch(px - 5, py + 40, 31, 28) ? IRON[py < -58 ? 4 : 2]! : null))); l.fill(-20, -62, 30, -18, (px, py) => (arch(px - 5, py + 39, 25, 22) ? hex('#140806') : null));
    if (f) for (const pts of [[[-24, -66], [-34, -56], [-30, -44], [-44, -34]], [[34, -66], [44, -54], [39, -42], [50, -30]], [[2, -70], [8, -78], [0, -84]]] as const) for (let i = 0; i + 1 < pts.length; i++) l.line(pts[i]![0], pts[i]![1], pts[i + 1]![0], pts[i + 1]![1], HOT[3]!, 2);
  }],
  /** Meia porta de grade, com a dobradiça no pivô. A outra é a mesma, espelhada. */
  porta: [[40, 60, 6, 30], 1, (l) => { const at = (x: number, y: number): boolean => arch(x - 26, y, 26, 24) && x <= 26; piece(l, (q) => q.fill(0, -25, 26, 21, (x, y) => (at(x, y) && (!at(x - 3, y) || !at(x, y - 3) || x > 24 || y > 16 || (Math.round(x) + 2) % 9 < 2) ? IRON[(Math.round(x) + 2) % 9 === 0 ? 4 : 2]! : null))); piece(l, (q) => { q.rect(-3, -9, 7, 5, BRASS[2]!); q.rect(-3, 7, 7, 5, BRASS[2]!); }); }],
  cabeca: [[90, 76, 40, 56], 1, (l) => {
    piece(l, (q) => q.limb(-6, 14, -3, 2, 12, 12, IRON)); piece(l, (q) => q.fill(-23, -26, 25, 7, (px, py) => { const u = px / 23; return Math.abs(u) > 1 || py > 6 - u * u * 4 ? null : COPPER[Math.max(0, Math.min(4, Math.round(2.6 - u * 1.8)))]!; }));
    piece(l, (q) => { q.fill(-28, -44, 28, -20, (px, py) => ((px / 25) ** 2 + ((py + 22) / 22) ** 2 <= 1 && py < -21 ? COAT[px < -9 ? 3 : px < 9 ? 2 : 1]! : null)); q.rect(-28, -24, 62, 5, COAT[3]!); q.rect(-28, -20, 62, 2, COAT[0]!); }); rivets(l, [[-18, -28], [22, -28]]);
  }],
  queixo: [[40, 28, 6, 8], 1, (l) => { piece(l, (q) => { q.poly([[-2, -3], [25, -3], [22, 11], [4, 11]], IRON[2]!); q.line(-2, -3, 25, -3, IRON[4]!); }); for (let i = 0; i < 4; i++) { l.poly([[3 + i * 5.5, -2], [7 + i * 5.5, -2], [5 + i * 5.5, 5]], STEEL[4]!); } }],
  olho0: eye(6.5), olho1: eye(5), olho2: eye(3.4),
  ombro: [[44, 36, 22, 18], 1, (l) => { piece(l, (q) => { q.ball(0, 0, 18, 15, COPPER, 0.06); q.rect(-17, 3, 34, 4, BRASS[2]!); }); rivets(l, [[-9, -5], [0, -8], [9, -5]]); }],
  braco: [[78, 36, 16, 18], 1, (l) => { piece(l, (q) => q.limb(0, 0, 50, 0, 12, 10, COPPER)); piece(l, (q) => { q.rect(18, -12, 5, 24, BRASS[2]!); q.rect(34, -11, 5, 22, BRASS[2]!); }); }],
  punho: [[76, 36, 16, 18], 1, (l) => { piece(l, (q) => q.limb(0, 0, 44, 0, 9, 9, STEEL)); for (const x of [16, 26, 36]) l.rect(x, -8, 2, 16, STEEL[1]!); piece(l, (q) => q.ball(0, 0, 11.5, 11.5, BRASS)); l.disc(0, 0, 4, BRASS[0]!); l.disc(0, 0, 2, BRASS[3]!); }],
  /** Haste do pistão: o cliente estica na largura. */
  haste: [[24, 20, 0, 10], 1, (l) => { l.fill(0, -7, 23, 7, (_, y) => (Math.abs(y) > 5.4 ? INK : STEEL[y < -2 ? 4 : y < 2 ? 3 : 1]!)); }],
  serra: [[76, 76, 38, 38], 1, (l) => piece(l, (q) => saw(q, 0, 0, 29, 0))],
  lanca: [[78, 40, 14, 20], 1, (l) => { piece(l, (q) => { for (const y of [-7, 7]) q.limb(0, y, 50, y * 0.7, 2.4, 2.2, COAT); for (let i = 0; i < 5; i++) { const x = i * 10, d = i % 2 ? 1 : -1; q.limb(x, d * 7, x + 10, -d * 6.4, 1.6, 1.6, COAT); } }); }],
  polia: [[30, 30, 15, 15], 1, (l) => piece(l, (q) => gear(q, 0, 0, 10, BRASS, 0))], engrenagem: [[34, 34, 17, 17], 1, (l) => piece(l, (q) => gear(q, 0, 0, 12, BRASS, 0, 10))],
  gancho: [[60, 66, 28, 10], 1, (l) => hook(l, 0, 0, 2.2)],
  elo: [[16, 16, 8, 8], 2, (l, f) => piece(l, (q) => { q.ball(0, 0, f ? 3 : 5.4, f ? 2.4 : 3.8, RUST, f ? 0 : 0.15); if (!f) q.disc(0, 0, 1.6, INK); })],
  vinha: [[128, 116, 60, 96], 1, (l) => { piece(l, (q) => { q.lock(-32, -8, -50, -40, -24, -62, 4, VINE, 0.3); q.lock(-24, -62, 0, -86, 24, -70, 3.6, VINE, 0.3); q.lock(40, -8, 56, -36, 34, -56, 4, VINE, 0.3); }); for (const [x, y] of [[-42, -30], [-32, -54], [-8, -76], [14, -76], [46, -28], [40, -48]] as const) l.poly([[x, y], [x + 5, y - 6], [x + 9, y - 1], [x + 4, y + 3]], VINE[3]!); }],
};
const MOR_PARTS = (s: number): Record<string, PropSprite> => Object.fromEntries(Object.entries(MOR).map(([id, [[w, h, ax, ay], n, draw]]) => [`mor_${id}`, set(w, h, ax, ay, n, draw, s)]));

const SMALL = { lenhador, cavaleiro, mercante, serrote };
const MACHINES: Record<string, { draw: (l: Img, a: Big, f: number) => void; acts: Big[]; size: [number, number, number, number] }> = {
  serra: { draw: serra, acts: ['investe', 'gira', 'lanca'], size: [170, 136, 78, 124] },
  guindaste: { draw: guindaste, acts: ['ergue', 'fisga'], size: [170, 172, 66, 160] },
  fornalha: { draw: fornalha, acts: ['sopra', 'cospe'], size: [120, 134, 56, 124] },
};
export const COMPANY_SPRITES: Record<string, PropSprite> = {};
for (const [id, draw] of Object.entries(SMALL)) for (const a of ['walk', 'wind', 'hit'] as const) COMPANY_SPRITES[`${id}_${a}`] = set(110, 88, 42, 80, N[a], (l, f) => draw(l, a, f));
for (const [id, m] of Object.entries(MACHINES)) for (const a of ['idle', ...m.acts] as Big[]) COMPANY_SPRITES[`${id}_${a}`] = set(...m.size, a === 'idle' ? 4 : 3, (l, f) => m.draw(l, a, f));
Object.assign(COMPANY_SPRITES, MOR_PARTS(1));
export const COMPANY_POSTERS: Record<string, PropSprite> = {
  ...MOR_PARTS(2),
  lenhador: set(104, 76, 42, 68, 1, (l) => lenhador(l, 'walk', 1), 3), cavaleiro: set(104, 88, 42, 80, 1, (l) => cavaleiro(l, 'walk', 1), 3), mercante: set(104, 76, 42, 68, 1, (l) => mercante(l, 'walk', 1), 3),
};
