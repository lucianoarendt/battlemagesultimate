import { fist } from './grip.ts';
import type { PropSprite } from './props.ts';
import { Img, type RGBA, type Ramp, hex, mix, ramp } from './raster.ts';

/** Inimigos do modo história. Olham para a direita, com o pé na origem; o cliente espelha. */
export const INK = hex('#0b080d'), TAU = Math.PI * 2;
export type Draw = (q: Img) => void;
export function piece(dst: Img, draw: Draw, ink: RGBA | null = INK): void { const l = new Img(dst.w / dst.s, dst.h / dst.s, dst.s).at(dst.ox, dst.oy); l.dith = 0; draw(l); dst.blit(ink ? l.outline(ink) : l); }
export const set = (w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number) => void, s = 1): PropSprite =>
  ({ ax: ax * s, ay: ay * s, frames: Array.from({ length: n }, (_, f) => { const l = new Img(w, h, s).at(ax, ay); l.dith = 0; draw(l, f); return l; }) });

export const BONE = ramp('#6a5a4a', '#a8977a', '#dfd2ae', '#fff8e2'), RUST = ramp('#3a1c14', '#74371f', '#a85a2c', '#d8935a'), IRON = ramp('#1b1c26', '#373a49', '#5c6072', '#8d92a6', '#c6cbdb');
export const LEATHER = ramp('#2a1810', '#4f3020', '#7a4e30', '#a87446'), COAT = ramp('#33210f', '#6b4316', '#a56a1f', '#d99a34'), BRASS = ramp('#5a3a10', '#9c6a1c', '#d9a23a', '#ffe08a'), WOOD = ramp('#24140b', '#472a16', '#6e4424', '#966236'), SKIN = ramp('#6b3b28', '#a8694a', '#d79a72', '#f3c79c');
export const TOMB = ramp('#1a1a2c', '#33344f', '#575a7c', '#8488ab', '#bcc0da'), RAG = ramp('#1c1224', '#35203e', '#55335c', '#7c4f80');
const EVIL = hex('#ff5a3c'), EVIL2 = hex('#ffd0a0');

/** Pose de um golpe: `walk` 0..5, `wind` 0..1 (armando), `hit` 0..2 (golpe e volta). */
export type Act = 'walk' | 'wind' | 'hit';
export const N: Record<Act, number> = { walk: 6, wind: 2, hit: 3 };
export interface Rig { step: number; bob: number; lean: number; arm: number }
export function rig(a: Act, f: number): Rig {
  if (a === 'walk') { const p = (f / 6) * TAU; return { step: Math.sin(p), bob: -Math.abs(Math.sin(p)) * 1.6, lean: 1, arm: 0.5 + Math.sin(p) * 0.18 }; }
  if (a === 'wind') return { step: 0.35, bob: 1, lean: -3 - f, arm: -1.9 - f * 0.35 };
  return { step: -0.7, bob: 1, lean: [6, 6, 3][f]!, arm: [0.9, 1.25, 1][f]! };
}
export const polar = (x: number, y: number, a: number, d: number): [number, number] => [x + Math.cos(a) * d, y + Math.sin(a) * d];
export function legs(l: Img, r: Rig, hip: number, w: number, leg: Ramp, boot: Ramp, spread = 3): void {
  for (const s of [-1, 1]) piece(l, (q) => { const x = s * spread * 0.6 + s * r.step * 7, up = Math.max(0, s * r.step) * 3; q.limb(s * 1.6, hip, (s * 1.6 + x) / 2 + 1.6, hip * 0.5 - up, w, w * 0.8, leg); q.limb((s * 1.6 + x) / 2 + 1.6, hip * 0.5 - up, x, -2 - up, w * 0.85, w * 0.8, boot); q.limb(x, -1.6 - up, x + w * 1.5, -1.2 - up, w * 0.85, w * 0.6, boot); });
}
/** Caveira de lado, com o olho aceso. */
export function skull(l: Img, x: number, y: number, r: number, eye: RGBA = EVIL): void {
  piece(l, (q) => { q.poly([[x - r * 0.1, y + r * 0.4], [x + r * 0.95, y + r * 0.4], [x + r * 0.8, y + r * 1.25], [x + r * 0.1, y + r * 1.15]], BONE[1]!); q.ball(x, y, r * 1.02, r * 0.95, BONE, 0.12); });
  l.disc(x + r * 0.62, y + r * 0.12, r * 0.34, INK); l.disc(x + r * 0.02, y + r * 0.12, r * 0.28, INK); l.disc(x + r * 0.66, y + r * 0.14, r * 0.17, eye); l.set(x + r * 0.66, y + r * 0.1, EVIL2);
  for (const k of [0.25, 0.5, 0.75]) l.line(x + r * k, y + r * 0.78, x + r * k, y + r * 1.05, BONE[0]!);
}

function ossudo(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -14 + r.bob, sh = -28 + r.bob, x = r.lean;
  legs(l, r, hip, 1.5, BONE, BONE);
  piece(l, (q) => { q.poly([[-6, hip + 5], [5, hip + 6], [6, hip - 4], [-5, hip - 4]], RAG[2]!); q.poly([[-6, hip + 5], [-2, hip + 9], [0, hip + 4], [3, hip + 8], [5, hip + 4], [5, hip], [-6, hip]], RAG[1]!); });
  piece(l, (q) => { q.limb(x * 0.3, hip, x * 0.8, sh + 2, 1.3, 1.3, BONE); for (let i = 0; i < 4; i++) q.lock(x * 0.7 - 4, sh + 2 + i * 3, x * 0.7 + 2, sh + 6 + i * 3, x * 0.7 + 5 - i * 0.6, sh + 2 + i * 2.8, 1.1, BONE, 0); });
  piece(l, (q) => { q.limb(x - 3, sh + 1, x - 7, sh + 8, 1.4, 1.2, BONE); q.limb(x - 7, sh + 8, x - 2, sh + 13, 1.2, 1.1, BONE); });
  const [ex, ey] = polar(x + 2, sh + 1, r.arm + 0.35, 6.5), [hx, hy] = polar(ex, ey, r.arm - 0.25, 6.5), [tx, ty] = polar(hx, hy, r.arm - 0.7, 19);
  piece(l, (q) => { q.limb(hx, hy, tx, ty, 1.9, 1.1, RUST, 0.15); const [gx, gy] = polar(hx, hy, r.arm - 0.7, 3.5); q.line(gx + 3 * Math.sin(r.arm - 0.7), gy - 3 * Math.cos(r.arm - 0.7), gx - 3 * Math.sin(r.arm - 0.7), gy + 3 * Math.cos(r.arm - 0.7), IRON[2]!, 2); });
  piece(l, (q) => { q.limb(x + 2, sh + 1, ex, ey, 1.6, 1.3, BONE); q.limb(ex, ey, hx, hy, 1.3, 1.2, BONE); }); piece(l, (q) => fist(q, hx, hy, r.arm - 0.7, [ex, ey], 2.4, BONE));
  skull(l, x + 1.5, sh - 6, 5.6);
  piece(l, (q) => { q.poly([[x - 5, sh - 8], [x + 8, sh - 7.5], [x + 6, sh - 12], [x + 1, sh - 14], [x - 4, sh - 12]], RUST[2]!); q.line(x - 5, sh - 8, x + 9, sh - 7, RUST[3]!); });
}
function arqueiro(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -14 + r.bob, sh = -28 + r.bob, x = a === 'walk' ? 1 : -1, aim = a !== 'walk', pull = a === 'wind' ? 5 + f * 3 : 0;
  legs(l, r, hip, 1.4, BONE, BONE);
  piece(l, (q) => { q.limb(x - 6, sh - 3, x - 9, hip + 4, 2.6, 2, LEATHER); for (const k of [-1, 1, 3]) q.line(x - 6 + k, sh - 3, x - 7 + k * 1.3, sh - 10, BONE[2]!); });
  piece(l, (q) => { q.limb(0, hip + 2, x * 0.7, sh + 2, 4.6, 4.8, RAG); q.poly([[-5, hip + 1], [5, hip + 1], [6, hip + 8], [2, hip + 5], [-1, hip + 9], [-6, hip + 5]], RAG[1]!); });
  const bx = x + (aim ? 13 : 9), by = sh + (aim ? 2 : 7);
  piece(l, (q) => { q.lock(bx - 4, by - 15, bx + 7, by - 8, bx + 3, by, 1.7, BONE, 0.3); q.lock(bx - 4, by + 15, bx + 7, by + 8, bx + 3, by, 1.7, BONE, 0.3); });
  for (const s of [-1, 1]) l.line(bx - 4, by + s * 15, bx - 2 - pull, by, hex('#e8dcc0'));
  if (a === 'wind') { l.line(bx - 2 - pull, by, bx + 9, by, BONE[2]!); l.poly([[bx + 8, by - 2.4], [bx + 13, by], [bx + 8, by + 2.4]], EVIL); }
  piece(l, (q) => { q.limb(x + 2, sh + 1, bx, by, 1.5, 1.3, BONE); });
  piece(l, (q) => { const px = aim ? bx - 3 - pull : x + 4, py = aim ? by : sh + 11; q.limb(x - 3, sh + 1, (x + px) / 2 - 4, (sh + py) / 2 - 1, 1.5, 1.3, BONE); q.limb((x + px) / 2 - 4, (sh + py) / 2 - 1, px, py, 1.3, 1.2, BONE); });
  skull(l, x + 1.5, sh - 6, 5.3);
  piece(l, (q) => { q.poly([[x - 6, sh + 1], [x - 6, sh - 8], [x - 2, sh - 14], [x + 4, sh - 13], [x + 5, sh - 9.5], [x - 1, sh - 8], [x - 2, sh + 2]], RAG[2]!); q.line(x - 2, sh - 13, x + 4, sh - 12, RAG[3]!); });
}
function guardiao(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -17 + r.bob, sh = -38 + r.bob, x = r.lean * 0.8;
  legs(l, r, hip, 4, TOMB, TOMB, 5);
  piece(l, (q) => { q.limb(-1, hip, x * 0.8, sh + 6, 9, 13, TOMB); });
  piece(l, (q) => { q.poly([[-8, hip - 3], [9, hip - 3], [8, hip + 9], [3, hip + 5], [0, hip + 12], [-4, hip + 5], [-8, hip + 8]], RAG[2]!); q.rect(-9, hip - 4, 19, 3, RUST[2]!); });
  for (const [cx, cy] of [[-3, sh + 9], [4, sh + 15], [-1, sh + 19]] as const) l.line(x * 0.7 + cx, cy, x * 0.7 + cx + 4, cy + 3, TOMB[0]!);
  // escudo: uma lápide inteira
  piece(l, (q) => { const sx = x + 9, sy = sh + 20; q.fill(sx - 8, sy - 17, sx + 8, sy + 14, (px, py) => (py < sy - 9 && Math.hypot(px - sx, py - sy + 9) > 8 ? null : TOMB[px < sx - 5 ? 4 : px > sx + 4 ? 2 : 3]!)); q.rect(sx - 1, sy - 12, 2, 13, TOMB[1]!); q.rect(sx - 4, sy - 8, 8, 2, TOMB[1]!); q.line(sx + 2, sy + 4, sx + 6, sy + 10, TOMB[1]!); });
  const [ex, ey] = polar(x + 1, sh + 3, r.arm + 0.3, 11), [hx, hy] = polar(ex, ey, r.arm - 0.2, 9), [tx, ty] = polar(hx, hy, r.arm - 0.6, 20);
  piece(l, (q) => q.limb(hx, hy, tx, ty, 1.8, 1.8, WOOD));
  piece(l, (q) => { q.ball(tx, ty, 7.5, 7, IRON); for (let i = 0; i < 6; i++) { const [px, py] = polar(tx, ty, (i / 6) * TAU + 0.3, 7), [qx, qy] = polar(tx, ty, (i / 6) * TAU + 0.3, 11); q.limb(px, py, qx, qy, 1.8, 0.4, IRON, 0.2); } });
  piece(l, (q) => { q.ball(x - 4, sh + 4, 8, 7, TOMB, 0.05); }); piece(l, (q) => { q.limb(x + 1, sh + 3, ex, ey, 4.4, 3.8, TOMB); q.limb(ex, ey, hx, hy, 4, 3, TOMB, 0.08); }); piece(l, (q) => fist(q, hx, hy, r.arm - 0.6, [ex, ey], 4.6, TOMB));
  piece(l, (q) => { q.ball(x + 2, sh - 5, 8, 8.4, TOMB, 0.1); q.poly([[x - 5, sh - 9], [x + 1, sh - 18], [x + 4, sh - 9]], TOMB[2]!); });
  l.rect(x + 1, sh - 6, 9, 3, INK); l.rect(x + 3, sh - 5, 2, 1, EVIL); l.rect(x + 7, sh - 5, 2, 1, EVIL); l.line(x + 5, sh - 3, x + 5, sh + 1, TOMB[1]!);
}
/** Gente da Companhia: casaco amarelo de operário, máscara de respirar e tubos de latão. */
function saqueador(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -14 + r.bob, sh = -28 + r.bob, x = r.lean;
  legs(l, r, hip, 2.4, LEATHER, IRON);
  piece(l, (q) => { q.ball(x - 7, sh + 6, 5, 7, LEATHER); q.limb(x - 9, sh, x - 9, sh - 6, 1.4, 1.4, BRASS); });
  piece(l, (q) => { q.limb(0, hip + 2, x * 0.8, sh + 3, 5.4, 5.8, COAT); q.poly([[-6, hip], [6, hip], [8, hip + 7], [-8, hip + 8]], COAT[1]!); }); l.rect(-6, hip - 2, 13, 2, LEATHER[1]!); l.rect(1, hip - 2, 3, 2, BRASS[3]!);
  const [ex, ey] = polar(x + 2, sh + 2, r.arm + 0.35, 7), [hx, hy] = polar(ex, ey, r.arm - 0.2, 6.5), pa = r.arm - 0.8, [tx, ty] = polar(hx, hy, pa, 16);
  piece(l, (q) => q.limb(hx - Math.cos(pa) * 4, hy - Math.sin(pa) * 4, tx, ty, 1.3, 1.3, WOOD));
  piece(l, (q) => { const nx = -Math.sin(pa), ny = Math.cos(pa); q.lock(tx, ty, tx + nx * 7 + Math.cos(pa) * 2, ty + ny * 7 + Math.sin(pa) * 2, tx + nx * 12 - Math.cos(pa) * 3, ty + ny * 12 - Math.sin(pa) * 3, 2, IRON, 0.4); q.lock(tx, ty, tx - nx * 5, ty - ny * 5, tx - nx * 8, ty - ny * 8, 1.8, IRON, 0.3); });
  piece(l, (q) => { q.limb(x + 2, sh + 2, ex, ey, 3, 2.6, COAT); q.limb(ex, ey, hx, hy, 2.4, 2, LEATHER); }); piece(l, (q) => fist(q, hx, hy, pa, [ex, ey], 2.9, LEATHER));
  piece(l, (q) => { q.ball(x + 2, sh - 5, 6, 6, SKIN); }); piece(l, (q) => { q.ball(x + 6.5, sh - 2.4, 3.6, 3, BRASS); }); l.rect(x + 5, sh - 3, 4, 1, BRASS[0]!); l.rect(x + 5, sh - 1, 4, 1, BRASS[0]!);
  piece(l, (q) => { q.ball(x + 5, sh - 7, 3, 2.6, ramp('#1f5f5a', '#37a08f', '#8ff0d8', '#e6fff6')); });
  piece(l, (q) => { q.fill(x - 6, sh - 16, x + 8, sh - 8, (px, py) => (((px - x - 1) / 7) ** 2 + ((py - sh + 9) / 7) ** 2 <= 1 ? COAT[px < x - 1 ? 3 : px > x + 4 ? 1 : 2]! : null)); q.rect(x - 6, sh - 9, 17, 2, COAT[3]!); });
  piece(l, (q) => q.ball(x + 6, sh - 12, 2.4, 2.4, BRASS, 0.3), null); l.set(x + 7, sh - 12, hex('#fffbe0'));
}
function bacamarte(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -15 + r.bob, sh = -31 + r.bob, x = a === 'hit' ? [-4, -3, -1][f]! : 0, aim = a !== 'walk';
  legs(l, r, hip, 3.2, IRON, LEATHER, 4);
  piece(l, (q) => { q.limb(x - 11, sh - 4, x - 11, hip + 2, 5.5, 5.5, BRASS); q.ball(x - 11, sh - 6, 5.5, 3, BRASS, 0.25); q.limb(x - 11, sh - 8, x - 11, sh - 15, 1.8, 1.8, IRON); q.rect(x - 16, sh + 4, 11, 2, BRASS[0]!); }); // caldeira nas costas
  l.disc(x - 11, sh + 9, 2.6, hex('#ffb13d')); l.disc(x - 11, sh + 9, 1.3, hex('#fff3b0'));
  piece(l, (q) => { q.limb(0, hip + 2, x * 0.7, sh + 4, 8, 9, COAT); q.poly([[-9, hip], [8, hip], [10, hip + 8], [-10, hip + 8]], COAT[1]!); q.limb(x - 6, sh + 2, 7, hip - 2, 1.4, 1.4, LEATHER); });
  const gy = sh + (aim ? 5 : 10), gx = x + 6, tilt = aim ? 0 : 0.35, end: [number, number] = [gx + 22 * Math.cos(tilt), gy + 22 * Math.sin(tilt)];
  piece(l, (q) => { q.limb(gx - 6, gy + 1, gx + 6, gy + 1, 2.4, 2, WOOD); q.limb(gx + 2, gy, end[0] - 3, end[1], 2.6, 2.8, BRASS); q.limb(end[0] - 4, end[1], end[0] + 2, end[1], 3, 5.6, BRASS, 0.1); }); l.disc(end[0] + 2, end[1], 2.6, INK);
  if (a === 'wind') { l.disc(end[0] + 2, end[1], 2.4 + f, hex('#ff8a2a')); l.disc(end[0] + 2, end[1], 1.2 + f * 0.6, hex('#fff3b0')); }
  if (a === 'hit' && f === 0) { for (let i = -3; i <= 3; i++) l.limb(end[0] + 3, end[1], end[0] + 15 - Math.abs(i) * 2, end[1] + i * 4, 2.2, 0.5, ramp('#e2481c', '#ff8a2a', '#ffc64a', '#fff3b0'), 0.2); }
  piece(l, (q) => { q.limb(x + 3, sh + 4, gx + 6, gy + 2, 3.4, 2.6, COAT); }); piece(l, (q) => fist(q, gx + 8, gy + 1, tilt, [x + 3, sh + 14], 3.1, LEATHER)); piece(l, (q) => { q.limb(x - 5, sh + 4, x - 2, gy + 5, 3.4, 2.8, COAT); q.limb(x - 2, gy + 5, gx - 4, gy + 2, 2.8, 2.2, LEATHER); }); piece(l, (q) => fist(q, gx - 3, gy + 1, tilt, [x - 2, gy + 6], 2.9, LEATHER));
  piece(l, (q) => q.ball(x + 1, sh - 5, 7, 7, SKIN)); piece(l, (q) => { q.poly([[x - 1, sh - 3], [x + 9, sh - 4], [x + 8, sh + 4], [x + 3, sh + 7], [x - 1, sh + 3]], hex('#7a3a1c')); q.line(x + 1, sh, x + 3, sh + 5, hex('#a85a2c')); });
  l.rect(x + 3, sh - 7, 2, 2, INK); l.rect(x + 7, sh - 7, 2, 2, INK); l.line(x + 2, sh - 9, x + 5, sh - 8, hex('#7a3a1c'));
  piece(l, (q) => { q.fill(x - 7, sh - 18, x + 9, sh - 9, (px) => (px < x - 5 || px > x + 7 ? null : IRON[px < x - 1 ? 3 : 2]!)); q.rect(x - 9, sh - 11, 20, 3, IRON[1]!); q.rect(x - 5, sh - 14, 13, 2, RUST[2]!); });
}

/** Pele de pedra úmida do Carcereiro. */
const HIDE = ramp('#14141f', '#282b3c', '#41465c', '#5f667f', '#8a93ab');
const GLOW: Record<1 | 2, { soul: Ramp; eye: RGBA; core: RGBA }> = {
  1: { soul: ramp('#123a4a', '#1f7a86', '#4fd6c8', '#d6fff6'), eye: hex('#7dffe4'), core: hex('#ffffff') },
  2: { soul: ramp('#4a1210', '#a8281a', '#ff6a3a', '#ffe0a8'), eye: hex('#ff5a2a'), core: hex('#fff3b0') },
};
export type BossAct = 'idle' | 'varre' | 'pisa' | 'lanca' | 'urra' | 'gira' | 'golpe';
/** O Carcereiro: um corcunda de ferro com uma cela no peito. Cada pose dá os pontos do corpo. */
interface BossPose { bob: number; lean: number; head: [number, number]; near: [number, number, number, number]; far: [number, number, number, number]; chain: number; foot: number; cage: number }
function bossPose(a: BossAct, f: number): BossPose {
  const p = (f / 4) * TAU, base: BossPose = { bob: Math.sin(p) * 2, lean: 0, head: [30, -132], near: [44, -70, 50, -26 + Math.sin(p) * 2], far: [-52, -78, -56, -38 - Math.sin(p) * 2], chain: 0, foot: 0, cage: 0.5 + Math.sin(p) * 0.3 };
  // quadro 0 arma, 1 solta, 2 termina
  if (a === 'varre') return { ...base, bob: [2, 5, 6][f]!, lean: [-10, 12, 16][f]!, head: [[18, -138], [44, -124], [48, -118]][f] as [number, number], near: [[-6, -112, -44, -142], [66, -88, 96, -62], [58, -58, 74, -20]][f] as BossPose['near'], chain: [0.3, 1, 0.7][f]!, cage: 1 };
  if (a === 'pisa') return { ...base, bob: [-10, 8, 5][f]!, lean: [-4, 4, 2][f]!, head: [[26, -148], [34, -118], [32, -124]][f] as [number, number], near: [[46, -124, 36, -168], [52, -56, 46, -8], [50, -60, 48, -14]][f] as BossPose['near'], far: [[-46, -126, -26, -168], [-50, -56, -34, -6], [-52, -62, -40, -12]][f] as BossPose['far'], foot: [16, 0, 0][f]!, cage: 1 };
  if (a === 'lanca') return { ...base, lean: [-12, 14, 8][f]!, head: [[16, -136], [42, -128], [36, -130]][f] as [number, number], near: [[8, -104, -28, -120], [72, -102, 108, -104], [62, -84, 84, -66]][f] as BossPose['near'], cage: 1 };
  // A corrente da mão direita roda por cima da cabeça: 0 puxa, 1 a 4 uma volta.
  if (a === 'gira') { const w = ((f - 1) / 4) * TAU; return { ...base, bob: f ? -3 + Math.sin(w) * 2 : 5, lean: f ? Math.cos(w) * 7 : -9, head: f ? [28 + Math.cos(w) * 4, -140] : [18, -128], far: f ? [-44, -138, -16 + Math.cos(w) * 12, -190 + Math.sin(w) * 7] : [-66, -88, -86, -52], near: [44, -74, 58, -40], cage: 1.1 }; }
  if (a === 'urra') return { ...base, bob: [4, -8, -6][f]!, lean: [6, -8, -6][f]!, head: [[36, -120], [18, -150], [20, -148]][f] as [number, number], near: [[44, -62, 40, -24], [70, -104, 94, -140], [70, -102, 96, -132]][f] as BossPose['near'], far: [[-50, -62, -44, -26], [-68, -106, -90, -138], [-68, -104, -92, -130]][f] as BossPose['far'], cage: 1.3 };
  return base;
}
export function links(q: Img, pts: readonly (readonly [number, number])[], r: Ramp, size = 4): void {
  for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i]!, [bx, by] = pts[i + 1]!, n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / (size * 1.7))); for (let k = 0; k < n; k++) { const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n; if ((i + k) % 2) q.ball(x, y, size, size * 0.72, r); else q.ball(x, y, size * 0.6, size, r, -0.1); q.disc(x, y, size * 0.28, r[0]!); } }
}
export function key(q: Img, x: number, y: number, a: number, s: number, r: Ramp): void {
  const at = (u: number, v: number): [number, number] => [x + (Math.cos(a) * u - Math.sin(a) * v) * s, y + (Math.sin(a) * u + Math.cos(a) * v) * s];
  const [x1, y1] = at(24, 0); q.limb(x, y, x1, y1, 2.4 * s, 2.4 * s, r); q.ring(...at(-7, 0), 7.5 * s, 3.4 * s, r[2]!);
  for (const [u, v] of [[17, 8], [23, 10]] as const) { const [a0, b0] = at(u, 0), [a1, b1] = at(u, v); q.limb(a0, b0, a1, b1, 2.2 * s, 2.2 * s, r, 0.1); }
}
function carcereiro(l: Img, a: BossAct, f: number, phase: 1 | 2): void {
  const p = bossPose(a, f), g = GLOW[phase], b = p.bob, L = p.lean, hot = phase === 2;
  // corrente que ele arrasta
  if (a !== 'gira') piece(l, (q) => links(q, a === 'idle' ? [[p.far[2], p.far[3]], [-66, -8], [-84, 2], [-102, 0]] : [[p.far[2], p.far[3]], [p.far[2] - 8, -10], [-88, 4]], RUST, 4.5));
  // braço de trás
  piece(l, (q) => { q.limb(-38 + L, -112 + b, p.far[0], p.far[1], 14, 12, HIDE); }); piece(l, (q) => { q.limb(p.far[0], p.far[1], p.far[2], p.far[3], 12, 14, IRON); q.ball(p.far[2], p.far[3], 14, 12, IRON, 0.05); });
  for (const k of [0.35, 0.7]) { const x = p.far[0] + (p.far[2] - p.far[0]) * k, y = p.far[1] + (p.far[3] - p.far[1]) * k; l.rect(x - 11, y - 2, 22, 4, RUST[2]!); }
  // pernas curtas de coluna
  for (const s of [-1, 1]) { const up = s > 0 ? p.foot : 0; piece(l, (q) => { q.limb(s * 17 + L * 0.3, -46 + b, s * 23, -16 - up, 15, 13, HIDE); }); piece(l, (q) => { q.poly([[s * 23 - 17, 2 - up], [s * 23 + 20, 2 - up], [s * 23 + 15, -16 - up], [s * 23 - 13, -18 - up]], IRON[2]!); q.rect(s * 23 - 14, -16 - up, 27, 4, IRON[4]!); q.rect(s * 23 - 16, -3 - up, 35, 4, IRON[1]!); }); }
  // corpo
  piece(l, (q) => { q.limb(L * 0.3, -54 + b, L - 2, -100 + b, 34, 42, HIDE); q.ball(-20 + L, -118 + b, 32, 26, HIDE, 0.05); });
  // a cela no peito, com as almas presas
  const cx = 6 + L * 0.8, cy = -84 + b;
  piece(l, (q) => { q.fill(cx - 25, cy - 30, cx + 25, cy + 26, (x, y) => (Math.abs(x - cx) < 24 && y < cy + 25 && (y > cy - 10 || Math.hypot((x - cx) / 24, (y - cy + 10) / 20) < 1) ? mix(hex('#05080f'), g.soul[1]!, Math.max(0, Math.round((1 - Math.hypot((x - cx) / 26, (y - cy) / 30)) * 5 * p.cage) / 5)) : null)); });
  for (const [sx, sy, sz, ph] of [[-11, 6, 6.5, 0], [10, -4, 6, 2], [0, 14, 5.5, 4], [-3, -12, 5, 1]] as const) { const x = cx + sx, y = cy + sy + Math.sin((f / 4) * TAU + ph) * 3; l.lock(x, y, x - 3, y + 8, x + 3, y + 15, sz * 0.7, g.soul, 0); l.ball(x, y, sz, sz * 0.95, g.soul, 0.25); l.disc(x - 2, y, 1.3, INK); l.disc(x + 2.4, y, 1.3, INK); l.disc(x, y + 3, 1.1, INK); }
  piece(l, (q) => { for (let k = -2; k <= 2; k++) { if (hot && k === 1) { q.limb(cx + 9, cy - 28, cx + 13, cy - 8, 2, 2, IRON); q.limb(cx + 9, cy + 25, cx + 5, cy + 8, 2, 2, IRON); continue; } q.limb(cx + k * 9.5, cy - 29 + Math.abs(k) * 3.4, cx + k * 9.5, cy + 25, 2, 2, IRON, 0.12); } });
  piece(l, (q) => { for (let i = 0; i <= 14; i++) { const t = Math.PI + (i / 14) * Math.PI; q.ball(cx + Math.cos(t) * 26, cy - 9 + Math.sin(t) * 22, 4, 4, RUST); } q.limb(cx - 26, cy - 9, cx - 26, cy + 26, 3.6, 3.6, RUST); q.limb(cx + 26, cy - 9, cx + 26, cy + 26, 3.6, 3.6, RUST); q.limb(cx - 26, cy + 26, cx + 26, cy + 26, 4, 4, RUST); q.rect(cx - 6, cy + 20, 12, 12, BRASS[2]!); q.rect(cx - 6, cy + 20, 12, 2, BRASS[3]!); }); l.disc(cx, cy + 25, 2, INK); l.rect(cx - 0.5, cy + 25, 2, 5, INK);
  // saiote e chaves
  piece(l, (q) => { for (let i = 0; i < 6; i++) q.poly([[-32 + i * 11 + L * 0.3, -50 + b], [-20 + i * 11 + L * 0.3, -50 + b], [-23 + i * 12, -26 + (i % 2) * 6], [-32 + i * 12, -22 + ((i * 5) % 7)]], RAG[1 + (i % 2)]!); q.rect(-36 + L * 0.3, -56 + b, 70, 7, RUST[1]!); q.rect(-36 + L * 0.3, -56 + b, 70, 2, RUST[3]!); });
  piece(l, (q) => { for (const [i, t] of [1.35, 1.75, 1.05].entries()) key(q, 28 + L * 0.3 - i * 5, -44 + b, t, 0.85, BRASS); q.ring(26 + L * 0.3, -50 + b, 7, 2, BRASS[3]!); });
  // cabeça: elmo de balde com fenda, coroa de grades
  const [hx, hy] = [p.head[0] - 5 + L * 0.2, p.head[1] - 13 + b];
  piece(l, (q) => q.limb(hx - 14, hy + 12, hx - 4, hy + 8, 13, 13, HIDE, -0.1));
  piece(l, (q) => { for (const k of [-13, -5, 4, 12]) q.limb(hx + k, hy - 16, hx + k * 1.2 - 1, hy - 28 - (k === -5 || k === 4 ? 6 : 0), 2.2, 0.6, IRON, 0.1); });
  piece(l, (q) => { q.fill(hx - 18, hy - 20, hx + 19, hy + 21, (x, y) => { const u = (x - hx) / (17 - Math.max(0, y - hy - 6) * 0.35); return Math.abs(u) > 1 || y < hy - 18 - Math.sqrt(Math.max(0, 1 - u * u)) * 2 ? null : IRON[u < -0.55 ? 4 : u < 0.1 ? 3 : u < 0.65 ? 2 : 1]!; }); q.rect(hx - 18, hy - 17, 36, 4, RUST[2]!); q.rect(hx - 2, hy - 13, 4, 32, IRON[4]!); });
  l.rect(hx - 13, hy - 6, 29, 7, INK); for (const x of [-7, 8]) { l.poly([[hx + x - 5, hy - 5], [hx + x + 5, hy - 3], [hx + x + 3, hy], [hx + x - 4, hy - 1]], g.eye); l.rect(hx + x - 1, hy - 4, 3, 2, g.core); }
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) l.rect(hx + s * 8 - 2 + (s > 0 ? 1 : 0), hy + 5 + i * 4, 5, 2, INK);
  if (hot) for (const s of [-6, 10]) l.lock(hx + s, hy - 4, hx + s - 10, hy - 12, hx + s - 16, hy - 24, 2.4, g.soul, 0.2);
  if (a === 'gira') piece(l, (q) => { const [x, y] = [p.far[2], p.far[3]], w = ((f - 1) / 4) * TAU, hotLinks = hot ? ramp('#5a1a10', '#a83a1a', '#ff7a2a', '#ffd76b') : RUST; if (f) links(q, [[x, y], [x + Math.cos(w) * 34, y - 6 + Math.sin(w) * 12], [x + Math.cos(w + 0.5) * 66, y - 8 + Math.sin(w + 0.5) * 20]], hotLinks, 5); else links(q, [[x, y], [x - 12, y + 24], [x + 10, y + 40], [x + 34, y + 48]], hotLinks, 5); });
  // ombreira e braço da frente
  piece(l, (q) => { q.limb(36 + L, -110 + b, p.near[0], p.near[1], 15, 12, HIDE, 0.05); });
  piece(l, (q) => { for (const [x, y] of [[38, -140], [52, -132]] as const) q.limb(x - 4 + L, y + 18 + b, x + L + 3, y + b - 4, 5, 0.8, IRON, 0.15); q.ball(38 + L, -114 + b, 20, 16, IRON, 0.08); q.rect(20 + L, -108 + b, 36, 4, RUST[2]!); });
  const na = Math.atan2(p.near[3] - p.near[1], p.near[2] - p.near[0]);
  if (a === 'varre') piece(l, (q) => { const len = 60 * p.chain, x1 = p.near[2] + Math.cos(na + 0.5) * len, y1 = p.near[3] + Math.sin(na + 0.2) * len; links(q, [[p.near[2], p.near[3]], [(p.near[2] + x1) / 2, (p.near[3] + y1) / 2 - 6], [x1, y1]], hot ? ramp('#5a1a10', '#a83a1a', '#ff7a2a', '#ffd76b') : RUST, 5); q.lock(x1, y1, x1 + 16, y1 + 4, x1 + 6, y1 - 14, 4.5, IRON, 0.3); });
  if (a === 'lanca' && f === 0) piece(l, (q) => key(q, p.near[2] - 4, p.near[3] - 8, -0.5, 1.9, BRASS));
  piece(l, (q) => { q.limb(p.near[0], p.near[1], p.near[2], p.near[3], 12, 14, IRON); q.ball(p.near[2], p.near[3], 15, 13, IRON, 0.08); for (let i = -1; i <= 1; i++) q.ball(p.near[2] + Math.cos(na) * 9 + i * Math.sin(na) * 8, p.near[3] + Math.sin(na) * 9 - i * Math.cos(na) * 8, 5, 5, IRON, 0.14); });
  for (const k of [0.25, 0.6]) { const x = p.near[0] + (p.near[2] - p.near[0]) * k, y = p.near[1] + (p.near[3] - p.near[1]) * k; l.line(x - Math.sin(na) * 12, y + Math.cos(na) * 12, x + Math.sin(na) * 12, y - Math.cos(na) * 12, RUST[2]!, 3); }
}

const SMALL = { ossudo, arqueiro, guardiao, saqueador, bacamarte };
export const FOE_SPRITES: Record<string, PropSprite> = {};
for (const [id, draw] of Object.entries(SMALL)) for (const a of ['walk', 'wind', 'hit'] as const) { const big = id === 'guardiao'; FOE_SPRITES[`${id}_${a}`] = set(big ? 96 : 80, big ? 88 : 68, big ? 42 : 36, big ? 78 : 60, N[a], (l, f) => draw(l, a, f)); }
const BOSS_ACTS: [BossAct, number][] = [['idle', 4], ['varre', 3], ['pisa', 3], ['lanca', 3], ['urra', 3], ['gira', 5]];
for (const phase of [1, 2] as const) for (const [a, n] of BOSS_ACTS) FOE_SPRITES[`carcereiro${phase === 2 ? '2' : ''}_${a}`] = set(250, 226, 116, 212, n, (l, f) => carcereiro(l, a, f, phase));
/** Os mesmos desenhos em resolução dupla ou tripla, para os cartazes das cinemáticas. */
export const POSTERS: Record<string, PropSprite> = {
  carcereiro: set(250, 226, 116, 212, 3, (l, f) => carcereiro(l, f === 0 ? 'idle' : 'urra', f === 0 ? 0 : f - 1, 1), 2),
  carcereiro2: set(250, 226, 116, 212, 1, (l) => carcereiro(l, 'urra', 1, 2), 2),
  saqueador: set(80, 68, 36, 60, 1, (l) => saqueador(l, 'walk', 1), 3),
};
