import { gear } from './company.ts';
import { type Act, BRASS, COAT, INK, IRON, LEATHER, N, SKIN, WOOD, legs, piece, polar, rig, set } from './foes.ts';
import { fist } from './grip.ts';
import type { PropSprite } from './props.ts';
import { type Img, type RGBA, type Ramp, hex, ramp } from './raster.ts';

/** O Relógio Partido: a gente de corda, quem carimba, o Cronômetro em peças, a rua, a fábrica e as relíquias da Crona. */
const TAU = Math.PI * 2;
const TIN = ramp('#2a2430', '#4a4250', '#756a74', '#a59a9c', '#d8cec4'), DIAL = ramp('#a8946a', '#d8c69a', '#f4ead0', '#fffaf0'), PLUM = ramp('#241530', '#40264e', '#6a4078', '#9a68a4'), DUSK = ramp('#1e1622', '#382a38', '#584250', '#7e6268', '#a88a82');
const CLOTH = ramp('#2c3040', '#454c60', '#687088', '#929ab0'), CREAM = ramp('#a8946a', '#d8c69a', '#f4ead0', '#ffffff'), RED = ramp('#4a1018', '#8c1c28', '#c83a3a', '#f08070'), GLASS = ramp('#26303a', '#4a5c66', '#86a0a4', '#cfe0dc', '#ffffff');
const VIOLET = ramp('#2c1850', '#5a3498', '#9a68d8', '#d8b0ff', '#ffffff'), HAIR = ramp('#24140e', '#4a2c1a', '#7a4c2a', '#a87444'), BED = ramp('#3a3448', '#5a5470', '#8a86a0', '#c0bccc'), GOLD = ramp('#5a3a10', '#a8741c', '#e8b84a', '#fff0a8');
const COPPER = hex('#d98548'), AMBER = hex('#ffc04a'), HOT = hex('#fff0a8');
type P = readonly [number, number];
const shade = (r: Ramp, v: number): RGBA => r[Math.max(0, Math.min(r.length - 1, Math.round(v)))]!;
/** Mostrador redondo. `h` e `m` são os ângulos dos ponteiros, a partir do alto; sem eles, o rosto fica vazio. */
function face(q: Img, x: number, y: number, r: number, h?: number, m?: number, rim: Ramp = BRASS): void {
  q.ball(x, y, r, r, rim); q.disc(x, y, r * 0.78, DIAL[2]!); q.fill(x - r, y - r, x + r, y + r, (px, py) => (Math.hypot(px - x, py - y) < r * 0.78 && px - x + (py - y) > r * 0.5 ? DIAL[1]! : null));
  if (r > 5) for (let i = 0; i < 12; i++) { const [a, b] = polar(x, y, (i / 12) * TAU, r * 0.64); q.set(a, b, i % 3 ? DIAL[0]! : INK); }
  if (h !== undefined) { const [a, b] = polar(x, y, h - Math.PI / 2, r * 0.4); q.line(x, y, a, b, INK, r > 9 ? 2 : 1); } if (m !== undefined) { const [a, b] = polar(x, y, m - Math.PI / 2, r * 0.62); q.line(x, y, a, b, INK); }
}
/** Chave de dar corda, com o cabo em borboleta. `turn`: quanto ela já girou, visto de lado. */
function key(q: Img, x: number, y: number, turn: number, s = 1): void {
  const w = Math.cos(turn) * 7 * s; q.limb(x, y, x - 8 * s, y, 1.5 * s, 1.5 * s, IRON);
  for (const k of [-1, 1]) { q.ball(x - 10 * s, y + k * w * 0.72, 3 * s, Math.max(1.6, Math.abs(w) * 0.5), GOLD); if (Math.abs(w) > 4) q.disc(x - 10 * s, y + k * w * 0.72, 1.2 * s, INK); } q.ball(x - 9 * s, y, 2 * s, 2 * s, GOLD);
}

// ---- quem anda com minuto tirado de alguém
/** Autômato de corda: lata com roupa de operário pintada, chave nas costas e o rosto num mostrador. `spent`: curvado, com a porta das costas aberta. */
function automato(l: Img, a: Act, f: number, spent = false): void {
  const r = rig(a, f), hip = -14 + r.bob + (spent ? 1 : 0), sh = -31 + r.bob + (spent ? 5 : 0), x = spent ? 5 : r.lean * 0.8, turn = a === 'walk' ? (f / 6) * TAU : f * 1.1;
  legs(l, spent ? { ...r, step: 0.12 } : r, hip, 2.9, TIN, LEATHER, 4);
  if (!spent) piece(l, (q) => key(q, x - 9, sh + 9, turn));
  const back = spent ? 0.5 : r.arm - 0.9, [bx, by] = spent ? [x - 1, sh + 17] : polar(x - 5, sh + 4, back + 1.2, 12); piece(l, (q) => { q.limb(x - 5, sh + 4, bx, by, 3, 2.6, TIN); q.ball(bx, by, 3, 3, BRASS); });
  piece(l, (q) => { // o corpo de lata, com o colete pintado
    q.poly([[-8, hip + 2], [8, hip + 2], [x + 10, sh + 5], [x + 6, sh], [x - 7, sh], [x - 10, sh + 5]], (px, py) => shade(TIN, 2.9 - (px - x) / 7 - (py - sh) / 20)); q.poly([[-7, hip + 1], [8, hip + 1], [x + 8, sh + 8], [x + 1, sh + 3], [x - 7, sh + 9]], (px) => shade(CLOTH, 2.2 - (px - x) / 6)); q.rect(-8, hip - 1, 17, 3, BRASS[2]!); });
  for (const y of [sh + 9, sh + 13]) l.disc(x + 3, y, 1.1, BRASS[3]!);
  if (spent) { // a porta das costas pende aberta, e dá para ver a mola parada
    piece(l, (q) => { q.fill(x - 14, sh + 1, x - 4, sh + 16, (px, py) => (((px - x + 9) / 5.6) ** 2 + ((py - sh - 8) / 7.6) ** 2 <= 1 ? INK : null)); }); for (let i = 0; i < 9; i++) { const [px, py] = polar(x - 9, sh + 8, i * 0.9, 0.8 + i * 0.42); l.disc(px, py, 0.9, f % 2 ? BRASS[3]! : BRASS[2]!); }
    piece(l, (q) => { q.poly([[x - 14, sh + 1], [x - 21, sh + 3], [x - 21, sh + 16], [x - 14, sh + 15]], TIN[2]!); q.limb(x - 19, sh + 9, x - 23, sh + 9, 1.4, 1.4, IRON); }); l.disc(x - 9, sh + 8, 1.6, AMBER);
  }
  // A cabeça é um relógio de parede: os ponteiros são o rosto.
  const hx = x + (spent ? 6 : 1.5), hy = sh - (spent ? 3 : 9), low = Math.PI * 0.72;
  piece(l, (q) => q.limb(x + 1, sh + 1, hx, hy + 5, 2.6, 2.4, IRON)); piece(l, (q) => { face(q, hx, hy, 9, spent ? Math.PI * 0.9 : a === 'walk' ? low : 0.9 * Math.PI, spent ? Math.PI * 1.1 : a === 'walk' ? -low : -0.9 * Math.PI); }); l.disc(hx, hy, 1.4, spent ? BRASS[0]! : RED[2]!);
  piece(l, (q) => { q.fill(hx - 9, hy - 12, hx + 9, hy - 4, (px, py) => (((px - hx) / 9.2) ** 2 + ((py - hy + 4) / 7.4) ** 2 <= 1 ? shade(CLOTH, px < hx ? 2.4 : 1.3) : null)); q.rect(hx + 1, hy - 5, 11, 2, CLOTH[0]!); }); // o boné do operário
  if (spent) { piece(l, (q) => { q.limb(x + 5, sh + 5, x + 10, sh + 15, 3.1, 2.7, TIN); q.ball(x + 10, sh + 17, 3.2, 3.2, BRASS); }); return; }
  const [ex, ey] = polar(x + 4, sh + 3, r.arm + 0.4, 8), [px, py] = polar(ex, ey, r.arm - 0.35, 8), t = r.arm - 0.6; // a mão da frente é uma chave de boca
  piece(l, (q) => { const [tx, ty] = polar(px, py, t, 13); q.limb(px, py, tx, ty, 1.9, 2.1, IRON); for (const k of [-0.55, 0.55]) { const [u, v] = polar(tx, ty, t + k, 6.4); q.limb(tx, ty, u, v, 2.4, 1.7, IRON, 0.12); } });
  piece(l, (q) => { q.limb(x + 4, sh + 3, ex, ey, 3.3, 2.9, TIN); q.ball(ex, ey, 2.7, 2.7, BRASS); q.limb(ex, ey, px, py, 2.8, 2.5, TIN); }); piece(l, (q) => fist(q, px, py, t, [ex, ey], 3.1, BRASS));
}
/** Casinha do cuco, presa à parede. 0 fechada; armando, a porta abre; solta, o pássaro já saiu. `spent`: vazia e torta. */
function cuco(l: Img, a: Act, f: number, spent = false): void {
  const y = -26, open = a === 'walk' ? 0 : a === 'wind' ? 0.5 + f * 0.5 : 1, shake = a === 'wind' ? (f ? 1 : -1) : 0;
  for (const [k, len] of [[-6, 9], [6, 13]] as const) { const d = len + (a === 'walk' ? Math.sin((f / 6) * TAU + k) * 2 : 0); l.line(k + shake, y + 13, k + shake, y + 13 + d, BRASS[1]!); piece(l, (q) => q.ball(k + shake, y + 15 + d, 2.4, 3.8, WOOD)); }
  piece(l, (q) => { q.poly([[-14 + shake, y - 6], [14 + shake, y - 6], [14 + shake, y + 13], [-14 + shake, y + 13]], (px, py) => shade(WOOD, 2.4 - px / 12 - (Math.round(py) % 5 === 0 ? 1 : 0))); q.poly([[-19 + shake, y - 4], [shake, y - 21], [19 + shake, y - 4], [15 + shake, y - 2], [shake, y - 15], [-15 + shake, y - 2]], (px) => shade(WOOD, px < 0 ? 3 : 1.6)); });
  for (const s of [-1, 1]) piece(l, (q) => { q.lock(s * 13 + shake, y + 12, s * 20 + shake, y + 4, s * 16 + shake, y - 4, 2, ramp('#2a3a20', '#4a6230', '#7a9a48'), 0.3); }); piece(l, (q) => face(q, shake, y + 6, 6, 0.4, 3.1)); l.fill(-6 + shake, y - 9, 6 + shake, y - 1, () => INK);
  if (open < 1) for (const s of [-1, 1]) l.rect(shake + (s < 0 ? -6 : 6 - 6 * (1 - open)), y - 9, 6 * (1 - open) + 0.5, 9, RED[s < 0 ? 2 : 1]!); else for (const s of [-1, 1]) piece(l, (q) => q.poly([[s * 7 + shake, y - 9], [s * 12 + shake, y - 7], [s * 12 + shake, y + 1], [s * 7 + shake, y - 1]], RED[2]!));
  if (a === 'wind') { piece(l, (q) => { q.ball(shake + 1, y - 5, 4, 3.6, RED); q.poly([[shake + 4, y - 6], [shake + 9, y - 4], [shake + 4, y - 3]], GOLD[2]!); }); l.disc(shake + 2, y - 6, 0.9, HOT); }
  if (spent) { l.line(-10, y - 12, -3, y - 2, INK, 2); l.line(-3, y - 2, -9, y + 5, INK, 2); l.line(6, y - 10, 11, y + 2, INK, 2); }
}
/** Apontador da Companhia: gente, de colete, viseira verde e manguito. Leva a prancheta, e o carimbo é maior que a mão. */
function apontador(l: Img, a: Act, f: number): void {
  const r = rig(a, f), hip = -16 + r.bob, sh = -34 + r.bob, x = r.lean * 0.6;
  legs(l, r, hip, 2.7, DUSK, LEATHER, 3);
  piece(l, (q) => { q.limb(x - 4, sh + 4, x - 1, sh + 12, 2.7, 2.4, CREAM); q.limb(x - 1, sh + 12, x + 6, sh + 13, 2.4, 2, CREAM); });
  piece(l, (q) => { q.poly([[-7, hip + 6], [7, hip + 6], [x + 7, sh + 4], [x + 4, sh], [x - 5, sh], [x - 8, sh + 4]], (px, py) => shade(PLUM, 2.5 - (px - x) / 6 - (py - sh) / 26)); q.poly([[x + 1, sh], [x + 5, sh], [x + 6, sh + 7], [x + 3, sh + 9]], CREAM[2]!); q.rect(-7, hip + 1, 15, 2, BRASS[1]!); }); l.line(x + 4, sh + 1, x + 4, sh + 7, RED[1]!, 2); l.line(x - 1, sh + 12, x + 4, sh + 14, GOLD[2]!);
  piece(l, (q) => { q.poly([[x + 4, sh + 7], [x + 14, sh + 5], [x + 16, sh + 18], [x + 6, sh + 20]], WOOD[2]!); q.poly([[x + 6, sh + 9], [x + 13, sh + 7.6], [x + 14.6, sh + 17], [x + 7.4, sh + 18.4]], CREAM[3]!); }); for (let i = 0; i < 3; i++) l.line(x + 8, sh + 11 + i * 2.4, x + 13, sh + 10 + i * 2.4, INK); piece(l, (q) => fist(q, x + 6, sh + 15, -1.4, [x - 2, sh + 12], 2.5, SKIN));
  piece(l, (q) => { q.ball(x + 1.5, sh - 7, 6.4, 7, SKIN); q.poly([[x + 7, sh - 8], [x + 10.4, sh - 5], [x + 7, sh - 4]], SKIN[2]!); }); piece(l, (q) => q.fill(x - 6, sh - 15, x + 8, sh - 7, (px, py) => (((px - x - 0.6) / 7.2) ** 2 + ((py - sh + 7) / 7.8) ** 2 <= 1 && (py < sh - 10 || px < x - 2) ? shade(HAIR, px < x ? 2 : 1) : null)));
  l.poly([[x + 1, sh - 11], [x + 13, sh - 9], [x + 12, sh - 7.4], [x + 1, sh - 9]], hex('#4a9a5a', 220)); l.line(x - 6, sh - 10, x + 8, sh - 10, hex('#2a5a34'), 2); l.rect(x + 4, sh - 7, 2, 2, INK); l.disc(x + 5, sh - 6.4, 2.6, hex('#ffffff', 60)); l.line(x + 4, sh - 2, x + 8, sh - 3, hex('#8a4a3c')); l.line(x + 5, sh - 4, x + 9, sh - 3.4, HAIR[1]!, 2);
  const [ex, ey] = polar(x - 1, sh + 3, r.arm + 0.3, 7.5), [px, py] = polar(ex, ey, r.arm - 0.5, 7.5), t = a === 'walk' ? 1.4 : a === 'wind' ? -0.5 : 1.3; // o carimbo, com o cabo na mão
  piece(l, (q) => { const [u, v] = polar(px, py, t, 8), [m, n] = polar(px, py, t + Math.PI, 5); q.limb(m, n, u, v, 2, 2, WOOD); q.ball(m, n, 2.8, 2.8, WOOD); const [w, z] = polar(px, py, t, 11), c = Math.cos(t + Math.PI / 2) * 7, s = Math.sin(t + Math.PI / 2) * 7; q.limb(w - c, z - s, w + c, z + s, 3, 3, BRASS); const [d, e] = polar(px, py, t, 14); q.line(d - c, e - s, d + c, e + s, RED[2]!, 3); });
  piece(l, (q) => { q.limb(x - 1, sh + 3, ex, ey, 2.8, 2.5, CREAM); q.limb(ex, ey, px, py, 2.6, 2.1, CREAM); }); piece(l, (q) => fist(q, px, py, t, [ex, ey], 2.6, SKIN));
}
/** Dá-corda: máquina baixa, de três rodas, com um molho de chaves numa argola e um braço que gira. */
function dacorda(l: Img, _a: Act, f: number): void {
  const p = (f / 6) * TAU, b = Math.abs(Math.sin(p)) * -1.2, y = -9 + b;
  for (const k of [-10, 0, 10]) piece(l, (q) => gear(q, k, -5, 4.6, IRON, p + k, 8));
  piece(l, (q) => { q.fill(-15, y - 15, 15, y, (px, py) => ((px / 15) ** 4 + ((py - y + 5) / 11) ** 2 <= 1 && py < y ? shade(TIN, 2.8 - px / 9 + (y - 8 - py) / 9) : null)); q.rect(-15, y - 3, 31, 4, BRASS[2]!); q.rect(-15, y - 3, 31, 1, BRASS[3]!); });
  piece(l, (q) => face(q, 7, y - 8, 5, p, p * 3)); l.disc(7, y - 8, 1.2, RED[2]!);
  piece(l, (q) => { q.limb(-5, y - 13, -5, y - 25, 2, 1.7, IRON); }); l.ring(-5, y - 31, 8, 2, GOLD[2]!); for (let i = 0; i < 4; i++) { const w = Math.sin(p + i) * 0.25, [kx, ky] = polar(-5, y - 31, Math.PI / 2 + (i - 1.5) * 0.62 + w, 8); piece(l, (q) => { const [u, v] = polar(kx, ky, Math.PI / 2 + (i - 1.5) * 0.3 + w, 8); q.limb(kx, ky, u, v, 1.3, 1.1, i % 2 ? GOLD : IRON); q.ball(kx, ky, 2.3, 2.3, i % 2 ? GOLD : IRON); }); }
  const t = -0.5 + Math.sin(p) * 0.16, [ex, ey] = polar(12, y - 11, t, 10); piece(l, (q) => { q.limb(12, y - 11, ex, ey, 2.1, 1.8, IRON); q.ball(ex, ey, 2.8, 2.8, BRASS); q.limb(ex, ey, ex + 7, ey, 1.5, 1.5, GOLD); for (const s of [-1, 1]) q.ball(ex + 9, ey + s * 3.4 * Math.cos(p), 2.4, 2.4, GOLD); });
}

// ---- o Cronômetro, em peças. Quem monta é apps/client/src/render/cronometro.ts; o pivô é a junta, e y = 0 é o chão.
type Part = [size: readonly [w: number, h: number, ax: number, ay: number], n: number, draw: (l: Img, f: number) => void];
const CASEW = ramp('#1c1018', '#38202a', '#5c343a', '#87524a', '#b87e62');
const wood = (x: number, y: number): RGBA => shade(CASEW, 2.7 - x / 34 - y / 90 + (Math.sin(y * 0.5 + Math.sin(x * 0.4) * 2) > 0.82 ? -1 : 0));
const crack = (l: Img, pts: readonly P[]): void => { for (let i = 0; i + 1 < pts.length; i++) { l.line(pts[i]![0], pts[i]![1] + 1, pts[i + 1]![0], pts[i + 1]![1] + 1, GLASS[0]!, 2); l.line(...pts[i]!, ...pts[i + 1]!, hex('#ffffff')); } };
const CHRONO: Record<string, Part> = {
  /** O pé: uma engrenagem deitada, com três garras de latão. */
  pe: [[128, 44, 64, 32], 1, (l) => { for (const k of [-44, 0, 44]) piece(l, (q) => { q.limb(k * 0.6, -12, k, -3, 6, 4.4, BRASS); q.ball(k, -1, 8, 4, BRASS); }); piece(l, (q) => { q.ball(0, -14, 48, 11, IRON); for (let i = 0; i < 11; i++) q.rect(-50 + i * 9.4, -17, 5, 8, IRON[2]!); q.ball(0, -18, 38, 8, BRASS); q.ball(0, -20, 25, 5, IRON, -0.2); }); }],
  /** Uma volta da mola da barriga. O jogo empilha várias, mais juntas ou mais soltas. */
  volta: [[92, 30, 46, 15], 1, (l) => { piece(l, (q) => q.fill(-40, -11, 40, 11, (x, y) => { const d = Math.hypot(x / 38, y / 9); return d > 1.04 || d < 0.72 ? null : shade(IRON, 2.6 - x / 26 - y / 6); })); }],
  /** A caixa de relógio de pé: madeira escura, colunas de latão e o vão do pêndulo. */
  corpo: [[124, 136, 62, 122], 1, (l) => {
    piece(l, (q) => { q.poly([[-42, 0], [42, 0], [38, -12], [38, -88], [50, -96], [50, -106], [-50, -106], [-50, -96], [-38, -88], [-38, -12]], wood); q.rect(-46, -3, 93, 6, BRASS[1]!); q.rect(-46, -3, 93, 2, BRASS[3]!); q.rect(-53, -108, 107, 7, BRASS[2]!); q.rect(-53, -108, 107, 2, BRASS[3]!); });
    for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 33, -12, s * 33, -88, 4, 3.4, BRASS); q.ball(s * 33, -12, 5.4, 4, BRASS); q.ball(s * 33, -89, 5.4, 4, BRASS); }); l.fill(-24, -88, 24, -10, (x, y) => (y < -70 && Math.hypot(x / 24, (y + 70) / 18) > 1 ? null : y < -64 ? hex('#0a0510') : hex('#140a18')));
    for (const [x, y, r] of [[-13, -26, 7], [12, -22, 9], [0, -40, 6]] as const) gear(l, x, y, r, ramp('#1e1420', '#30202c', '#442e38', '#5a4048'), x, 9);
  }],
  /** A porta de vidro, com a dobradiça à esquerda: inteira, trincada, sem vidro. */
  porta: [[64, 96, 7, 88], 3, (l, f) => {
    if (f < 2) l.fill(3, -78, 45, -3, (x, y) => (y < -60 && Math.hypot((x - 24) / 21, (y + 60) / 18) > 1 ? null : hex(x - y * 0.4 > 44 && x - y * 0.4 < 52 ? '#ffffff' : '#a8d0d8', x - y * 0.4 > 44 && x - y * 0.4 < 52 ? 92 : 44)));
    piece(l, (q) => q.fill(-1, -83, 49, 1, (x, y) => { const top = y < -60 ? Math.hypot((x - 24) / 25, (y + 60) / 23) : Math.abs(x - 24) / 25, inn = y < -60 ? Math.hypot((x - 24) / 20, (y + 60) / 18) : Math.abs(x - 24) / 20; return top > 1 || (inn < 1 && y < -4) ? null : shade(BRASS, 2.5 - (x - 24) / 22); })); l.disc(45, -40, 2, IRON[4]!);
    if (f) { crack(l, [[24, -42], [12, -54], [6, -50]]); crack(l, [[24, -42], [34, -60], [30, -72]]); crack(l, [[24, -42], [18, -24], [24, -10]]); crack(l, [[24, -42], [40, -34]]); } if (f > 1) for (const p of [[[4, -4], [16, -4], [6, -20]], [[44, -4], [34, -4], [44, -16]], [[4, -66], [12, -74], [5, -52]]] as P[][]) l.poly(p, hex('#cfe0dc', 170));
  }],
  /** O pêndulo que tomaram da Crona: haste clara, lente violeta com a lua dela. Quebrado, falta a metade de baixo. */
  pendulo: [[40, 82, 20, 6], 2, (l, f) => { if (f) { piece(l, (q) => { q.limb(0, 0, 0, 26, 1.6, 1.6, GOLD); q.poly([[-2, 25], [3, 27], [0, 33]], GOLD[3]!); }); return; } piece(l, (q) => { q.limb(0, 0, 0, 52, 1.7, 1.7, GOLD); q.ball(0, 60, 13, 13, GOLD); q.ball(0, 60, 9.6, 9.6, VIOLET); }); l.fill(-7, 53, 7, 67, (x, y) => (Math.hypot(x, y - 60) < 6 && Math.hypot(x - 3, y - 58) > 5 ? VIOLET[4]! : null)); }],
  /** Ponteiro das horas, curto e largo, com a ponta em folha. */
  hora: [[116, 42, 12, 21], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 58, 0, 6, 4.6, IRON); q.poly([[52, 0], [66, -14], [98, 0], [66, 14]], (_x, y) => shade(IRON, y < 0 ? 3.4 : 1.6)); q.ball(0, 0, 10, 10, BRASS); q.ball(46, 0, 6, 6, BRASS); }); l.disc(0, 0, 4, BRASS[0]!); l.disc(68, 0, 4, INK); l.line(76, -1, 92, 0, IRON[4]!); }],
  /** Ponteiro dos minutos, comprido e fino como uma lança. */
  minuto: [[166, 34, 12, 17], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 112, 0, 4.6, 2.8, IRON); q.poly([[106, -6], [148, 0], [106, 6], [112, 0]], (_x, y) => shade(IRON, y < 0 ? 4 : 2)); q.ball(0, 0, 9, 9, BRASS); q.ball(62, 0, 4.6, 4.6, BRASS); q.lock(84, 0, 94, -11, 104, 0, 2, BRASS, 0.3); q.lock(84, 0, 94, 11, 104, 0, 2, BRASS, 0.3); }); l.disc(0, 0, 3.4, BRASS[0]!); }],
  /** Os relógios de bolso que o cobrem: cada um marca uma hora. */
  escama: [[34, 40, 17, 14], 4, (l, f) => { piece(l, (q) => { q.ring(0, -9, 3.4, 1.6, GOLD[2]!); face(q, 0, 3, 11.4, f * 1.7 + 0.6, f * 2.6 + 2, f % 2 ? BRASS : GOLD); }); l.line(-6, -2, -3, -5, hex('#ffffff')); }],
  /** O rosto: um mostrador sem número nenhum, com a fenda do cartão no lugar da boca. */
  cabeca: [[108, 116, 54, 96], 2, (l, f) => {
    piece(l, (q) => { q.limb(0, 10, 0, -8, 10, 9, IRON); q.rect(-14, -6, 29, 5, BRASS[2]!); q.fill(-46, -92, 46, 0, (x, y) => { const d = Math.hypot(x, y + 46); return d > 45 ? null : d > 37 ? shade(BRASS, 2.5 - x / 34 - (y + 46) / 40) : null; }); }); l.fill(-37, -83, 37, -9, (x, y) => { const d = Math.hypot(x, y + 46); return d > 36.6 ? null : shade(DIAL, 2.3 - x / 60 - (y + 46) / 44 - (d > 33 ? 1 : 0)); });
    for (let i = 0; i < 12; i++) { const [x, y] = polar(0, -46, (i / 12) * TAU, 41); l.disc(x, y, 1.7, BRASS[0]!); l.set(x - 0.6, y - 0.8, BRASS[3]!); } for (let i = 0; i < 12; i++) { const [x, y] = polar(0, -46, (i / 12) * TAU, 30); l.disc(x, y, 1.2, DIAL[0]!); } // onde os números foram raspados
    piece(l, (q) => { q.rect(-17, -30, 35, 9, IRON[1]!); q.rect(-17, -30, 35, 2, BRASS[2]!); }); l.rect(-14, -27, 29, f ? 5 : 2, INK); if (f) l.rect(-13, -26, 27, 1, RED[2]!);
  }],
  /** A sirene, no alto: corneta dupla. */
  sirene: [[84, 48, 42, 42], 2, (l, f) => { piece(l, (q) => { q.limb(0, 2, 0, -10, 4.4, 3.8, IRON); q.ball(0, -15, 8, 8, RED); }); for (const s of [-1, 1]) piece(l, (q) => { q.poly([[s * 5, -18], [s * 28, -29], [s * 28, -3], [s * 5, -12]], (_x, y) => shade(RED, 2.4 - (y + 16) / 7)); q.ball(s * 29, -16, 4, 13.4, BRASS); q.ball(s * 30, -16, 2.6, 10.4, RED, -0.35); }); if (f) for (const s of [-1, 1]) for (const k of [0, 1]) l.line(s * (36 + k * 3), -23 - k * 3, s * (36 + k * 3), -9 + k * 3, HOT, 2); }],
};
const CHRONO_PARTS = (s: number): Record<string, PropSprite> => Object.fromEntries(Object.entries(CHRONO).map(([id, [[w, h, ax, ay], n, draw]]) => [`cro_${id}`, set(w, h, ax, ay, n, draw, s)]));

const SMALL = { automato, cuco, apontador, dacorda };
export const CLOCK_SPRITES: Record<string, PropSprite> = {};
for (const [id, draw] of Object.entries(SMALL)) for (const a of ['walk', 'wind', 'hit'] as const) CLOCK_SPRITES[`${id}_${a}`] = set(104, 84, 42, 74, N[a], (l, f) => draw(l, a, f));
CLOCK_SPRITES['automato_parado'] = set(104, 84, 42, 74, 2, (l, f) => automato(l, 'walk', f, true)); CLOCK_SPRITES['cuco_vazio'] = set(104, 84, 42, 74, 1, (l) => cuco(l, 'hit', 2, true));
Object.assign(CLOCK_SPRITES, CHRONO_PARTS(1));

// ---- a cidade e a fábrica
const strip = (w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number) => void): PropSprite => set(w, h, ax, ay, n, draw);
const plate = (l: Img, x: number, y: number): void => { l.fill(x - 5, y - 2, x + 5, y + 2, (px, py) => (((px - x) / 5) ** 2 + ((py - y) / 2.4) ** 2 <= 1 ? CREAM[py < y ? 3 : 2]! : null)); l.fill(x - 3, y - 1, x + 3, y + 1, (px, py) => (((px - x) / 3) ** 2 + ((py - y) / 1.2) ** 2 <= 1 ? CREAM[1]! : null)); };
const wheel = (l: Img, x: number, y: number, r: number, c: Ramp, turn: number, teeth: number): void => piece(l, (q) => gear(q, x, y, r, c, turn, teeth));
/** Operário da fila, de cabeça baixa. A barba e a roupa mudam; ninguém olha para quem passa. */
function worker(l: Img, f: number): void {
  const coat = [CLOTH, COAT, DUSK][f]!, hair = [HAIR, ramp('#3a3638', '#605a5c', '#8c8684', '#bab4ae'), ramp('#6a4418', '#a87428', '#d8a848')][f]!, sh = -32, x = 0;
  for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 3, -13, s * 3.4, -2, 2.8, 2.4, DUSK); q.rect(s * 3.4 - 3, -2, 7, 3, LEATHER[1]!); }); piece(l, (q) => q.poly([[-8, -9], [8, -9], [7, sh + 4], [4, sh], [-4, sh], [-7, sh + 4]], (px, py) => shade(coat, 2.5 - px / 6 - (py - sh) / 24)));
  piece(l, (q) => { q.limb(-6, sh + 4, -7, sh + 13, 2.6, 2.3, coat); q.limb(6, sh + 4, 5, sh + 13, 2.6, 2.3, coat); q.ball(5, sh + 15, 2.2, 2.2, SKIN); q.ball(-7, sh + 15, 2.2, 2.2, SKIN); });
  piece(l, (q) => q.ball(x, sh - 5, 6, 6.4, SKIN)); if (f === 1) piece(l, (q) => q.poly([[-5, sh - 4], [5, sh - 4], [4, sh + 5], [0, sh + 9], [-4, sh + 5]], (_px, py) => hair[py < sh ? 2 : 1]!)); if (f === 0) l.rect(-4, sh - 2, 9, 3, hair[1]!);
  piece(l, (q) => { q.fill(-7, sh - 14, 7, sh - 6, (px, py) => ((px / 7.4) ** 2 + ((py - sh + 6) / 8) ** 2 <= 1 ? (f === 2 ? hair : coat)[px < 0 ? 2 : 1]! : null)); if (f !== 2) q.rect(-8, sh - 8, 17, 2, coat[0]!); }); for (const s of [-1, 1]) l.line(s * 2.6 - 1, sh - 3.6, s * 2.6 + 1, sh - 3.6, INK);
}
/** Relógio de bolso que sai da gaveta e se abre: do pai, da noiva, do aprendiz. */
function watch(l: Img, k: number, f: number): void {
  const y = -26, rim = [BRASS, ramp('#7a7488', '#aaa4b8', '#dcd8e8', '#ffffff'), IRON][k]!, open = [0, 0.5, 1, 1][f]!; l.disc(0, y, 19, hex('#ffc04a', 26 + open * 26));
  piece(l, (q) => { q.ring(0, y - 14, 4, 1.8, rim[2]!); face(q, 0, y, 12.6, 0, 0, rim); }); if (open < 0.4) { piece(l, (q) => { q.ball(0, y, 12.6, 12.6, rim); q.ring(0, y, 8, 1, rim[1]!); }); mark(l, k, 0, y); } else piece(l, (q) => { const w = 12.6 * (open > 0.8 ? 0.42 : 0.75); q.fill(-14 - w * 2, y - 13, -13, y + 13, (px, py) => ((((px + 13 + w) / w) ** 2 + ((py - y) / 12.6) ** 2 <= 1 ? shade(rim, 1.6 - (py - y) / 14) : null))); });
  if (open >= 1) { l.line(0, y, 0, y - 7, INK, 2); l.line(0, y, 0, y + 9, INK); if (f === 3) l.disc(0, y, 1.6, RED[2]!); } l.lock(2, y - 17, 10, y - 24, 4, y - 31, 1, rim, 0);
}
function mark(l: Img, k: number, x: number, y: number): void { if (k === 0) { l.rect(x - 4, y - 2, 9, 6, BRASS[0]!); l.poly([[x - 6, y - 2], [x + 0.5, y - 7], [x + 7, y - 2]], BRASS[0]!); l.rect(x - 1, y + 1, 3, 3, BRASS[3]!); } else if (k === 1) { for (let i = 0; i < 5; i++) { const [a, b] = polar(x, y - 1, i * 1.257, 3); l.disc(a, b, 2, hex('#e890a8')); } l.disc(x, y - 1, 1.6, HOT); } else { l.ring(x - 2, y - 2, 4, 2, IRON[4]!); l.line(x + 1, y + 1, x + 6, y + 6, IRON[4]!, 2); } }

export const CLOCK_PROPS: Record<string, PropSprite> = {
  /** A corneta na parede: 0 calada, 1 e 2 tocando, 3 no chão. */
  corneta: strip(68, 92, 34, 80, 4, (l, f) => {
    if (f < 3) { piece(l, (q) => { q.ball(0, 0, 13, 5, IRON); q.limb(0, 0, 0, -44, 3.6, 3, IRON); q.rect(-6, -36, 13, 4, BRASS[2]!); q.ball(0, -52, 7, 7, RED); }); for (const s of [-1, 1]) piece(l, (q) => { q.poly([[s * 4, -55], [s * 20, -63], [s * 20, -41], [s * 4, -49]], (_x, y) => shade(RED, 2.5 - (y + 52) / 6)); q.ball(s * 20.6, -52, 3.4, 11.4, BRASS); }); if (f) for (const s of [-1, 1]) for (const k of [0, 1]) l.line(s * (25 + k * 3 + f), -59 - k * 2, s * (25 + k * 3 + f), -45 + k * 2, HOT, 2); return; }
    piece(l, (q) => { q.ball(0, 0, 13, 5, IRON); q.limb(0, 0, 1, -13, 3.6, 3, IRON); }); piece(l, (q) => { q.poly([[8, -10], [24, -16], [26, 0], [10, -4]], RED[1]!); q.ball(25, -8, 3.4, 9, BRASS); q.ball(6, -5, 6, 5.4, RED); }); l.line(1, -14, -3, -20, COPPER, 1); l.line(1, -14, 5, -19, COPPER, 1);
  }),
  /** Alavanca de piso: em pé, puxada. */
  alavanca: strip(72, 60, 32, 48, 2, (l, f) => { piece(l, (q) => { q.ball(0, 0, 15, 6, IRON); q.rect(-9, -9, 19, 9, BRASS[1]!); q.rect(-9, -9, 19, 2, BRASS[3]!); }); piece(l, (q) => { const [x, y] = polar(0, -7, f ? -0.35 : -2.1, 28); q.limb(0, -7, x, y, 2.4, 2, IRON); q.ball(x, y, 4.8, 4.8, RED); }); l.disc(0, -4, 2, f ? hex('#9be878') : RED[1]!); }),
  /** A alavanca de SAIR, do relógio do portão: três anos sem ninguém baixar. */
  alavanca_sair: strip(72, 100, 36, 86, 2, (l, f) => {
    piece(l, (q) => { q.ball(0, 0, 21, 7, IRON); q.rect(-14, -52, 29, 52, WOOD[1]!); q.rect(-14, -52, 4, 52, WOOD[2]!); q.rect(-17, -56, 35, 5, BRASS[2]!); q.rect(-17, -56, 35, 2, BRASS[3]!); face(q, 0, -36, 11, 0, Math.PI, BRASS); }); piece(l, (q) => q.rect(-13, -20, 27, 11, f ? hex('#2a5a34') : RED[0]!));
    l.stamp(-10, -17, ['.##..#..#.##.', '#...#.#.#.#.#', '.#..###.#.##.', '..#.#.#.#.#.#', '##..#.#.#.#.#'], { '#': f ? hex('#c8ff9a') : HOT }); piece(l, (q) => { const [x, y] = polar(16, -32, f ? 0.95 : -1.05, 25); q.limb(16, -32, x, y, 2.8, 2.3, IRON); q.ball(x, y, 5.4, 5.4, RED); q.ball(16, -32, 4, 4, BRASS); });
  }),
  /** Grade de correr da linha de montagem: 0 fechada a 4 dentro do chão. */
  grade_relogio: strip(48, 76, 24, 60, 5, (l, f) => { const h = [48, 34, 20, 9, 3][f]!; piece(l, (q) => { for (let i = 0; i < 5; i++) { q.limb(-14 + i * 7, 0, -14 + i * 7, -h, 1.9, 1.6, IRON); if (f < 3) q.poly([[-16 + i * 7, -h], [-11.6 + i * 7, -h], [-13.8 + i * 7, -h - 6]], IRON[4]!); } if (h > 12) { q.rect(-17, -h + 5, 35, 4, BRASS[2]!); q.rect(-17, -8, 35, 4, BRASS[1]!); } }); if (f === 0) piece(l, (q) => face(q, 0, -27, 7, 0, Math.PI)); }),
  /** O toco da ponte, com a manivela do Retrocesso: ponte caída, ponte de pé. */
  toco_ponte: strip(60, 64, 30, 50, 2, (l, f) => { for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 20, 0, s * 20, f ? -30 : -17, 4, 3.4, WOOD); if (!f) q.poly([[s * 20 - 4, -16], [s * 20 + 4, -18], [s * 20 + 1, -25], [s * 20 - 1, -20]], WOOD[3]!); q.rect(s * 20 - 5, -8, 10, 3, BRASS[2]!); }); if (f) piece(l, (q) => { q.lock(-20, -27, 0, -19, 20, -27, 1.4, WOOD, 0); }); else for (let i = 0; i < 4; i++) l.poly([[-11 + i * 6, -2 - (i % 2) * 3], [-7 + i * 6, -4], [-8 + i * 6, 1]], WOOD[2 + (i % 2)]!); l.ring(0, -6, 8, 2, f ? GOLD[3]! : VIOLET[2]!, 0.6); l.line(0, -6, 0, -10, f ? GOLD[3]! : VIOLET[3]!); l.line(0, -6, 4, -5, f ? GOLD[3]! : VIOLET[3]!); }),
  /** A roldana da ponte da saída: 0 a 3 girando, 4 parada para sempre. */
  roldana: strip(64, 84, 32, 70, 5, (l, f) => { for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 18, 0, s * 5, -52, 3.6, 3, WOOD); }); piece(l, (q) => gear(q, 0, -44, 15, f > 3 ? GOLD : BRASS, f * 0.22, 10)); piece(l, (q) => { q.ball(0, -44, 5, 5, IRON); q.limb(13, -40, 15, -4, 1.3, 1.3, LEATHER); }); l.rect(-12, -10, 25, 4, WOOD[1]!); if (f > 3) { l.ring(0, -44, 19, 1.4, VIOLET[3]!); } }),
  /** A base da engrenagem mestra, que fecha a passagem inteira: girando, e parada pela Bolha, com a fresta acesa. */
  mestra: strip(180, 80, 90, 68, 2, (l, f) => {
    piece(l, (q) => { q.rect(-84, -12, 168, 12, IRON[1]!); q.rect(-84, -12, 168, 2, IRON[3]!); for (const x of [-82, 77]) q.rect(x, -64, 5, 54, IRON[2]!); });
    l.poly([[-20, 0], [-13, -20], [0, -34], [13, -20], [20, 0]], hex('#120c14'));
    if (f) { l.poly([[-14, 0], [-9, -17], [0, -26], [9, -17], [14, 0]], hex('#5a3a90')); l.poly([[-8, -8], [0, -18], [8, -8]], VIOLET[3]!); l.rect(-2, -8, 5, 7, VIOLET[3]!); }
  }),
  /** Uma das duas rodas em pé: 0 a 7 girando; 8 e 9 paradas, a da esquerda e a da direita, com os dentes encaixados. */
  roda_mestra: strip(96, 100, 48, 94, 10, (l, f) => {
    const still = f > 7, a = (still ? (f - 8) * 2 : f) * (Math.PI / 24), skin = still ? ramp('#2c2440', '#54457c', '#8a78bc', '#c0b0e8', '#efe6ff') : BRASS, dark = hex('#120c14');
    piece(l, (q) => gear(q, 0, -46, 37, skin, a, 12));
    for (let k = 0; k < 6; k++) { const [x, y] = polar(0, -46, a + (k / 6) * Math.PI * 2, 22); l.disc(x, y, 6, skin[0]!); l.disc(x, y + 1, 4.6, dark); }
    l.ring(0, -46, 32, 1, skin[skin.length - 1]!); l.disc(0, -46, 9, skin[1]!); l.disc(0, -46, 6, IRON[3]!); l.disc(-1, -47, 2.5, IRON[4]!);
  }),
  /** Uma tábua da escada, com o minuto riscado nela. */
  degrau: strip(36, 40, 18, 18, 1, (l) => { l.rect(-16, -16, 32, 32, WOOD[2]!); for (let i = 0; i < 4; i++) { l.rect(-16, -16 + i * 8, 32, 1, WOOD[3]!); l.rect(-16, -9 + i * 8, 32, 1, WOOD[0]!); } for (const x of [-15, 12]) l.rect(x, -16, 3, 32, BRASS[1]!); for (const y of [-11, 5]) for (const x of [-14, 13]) l.set(x, y, BRASS[3]!); l.rect(-16, 16, 32, 4, WOOD[0]!); }),
  /** A Crona amarrada: o lugar onde ela serve o chá, com o laço que desce do teto. A corda é do jogo. */
  mesa_cha: strip(72, 60, 36, 44, 2, (l, f) => { piece(l, (q) => { q.ball(0, -16, 25, 8, WOOD); q.limb(0, -12, 0, -1, 3.4, 4, WOOD); q.ball(0, 0, 11, 4, WOOD); q.fill(-25, -24, 25, -9, (x, y) => ((x / 24) ** 2 + ((y + 17) / 7) ** 2 <= 1 ? shade(CREAM, 2.6 - (y + 17) / 7) : null)); }); for (const x of [-14, 0, 14]) piece(l, (q) => { q.ball(x, -18, 5, 2, CREAM); q.rect(x - 3, -24, 7, 5, CREAM[3]!); q.ring(x + 5, -22, 2, 1, CREAM[2]!); }); for (const x of [-14, 0, 14]) { l.rect(x - 2, -24, 5, 1, COAT[2]!); if (!f) { l.line(x, -27, x + 1, -30, hex('#ffffff', 130)); l.line(x + 1, -30, x, -34, hex('#ffffff', 80)); } } }),
  tall_relogio: strip(56, 112, 28, 100, 1, (l) => { piece(l, (q) => { q.ball(0, 0, 15, 6, IRON); q.limb(0, -2, 0, -70, 3.8, 3, IRON); for (const y of [-12, -44]) q.rect(-6, y, 13, 4, BRASS[1]!); q.limb(-10, -66, 10, -66, 1.8, 1.8, IRON); q.poly([[-8, -70], [9, -70], [11, -88], [-10, -88]], hex('#ffe08a')); q.poly([[-12, -88], [13, -88], [4, -98], [-3, -98]], IRON[2]!); }); l.rect(-5, -85, 11, 12, HOT); l.line(0, -87, 0, -71, IRON[1]!); }),
  tall_fabrica_relogio: strip(56, 112, 28, 100, 1, (l) => { piece(l, (q) => { q.rect(-15, -4, 31, 6, BRASS[1]!); q.rect(-11, -84, 23, 82, CASEW[2]!); q.rect(-11, -84, 5, 82, CASEW[3]!); q.rect(8, -84, 4, 82, CASEW[1]!); q.rect(-15, -90, 31, 7, BRASS[2]!); q.rect(-15, -90, 31, 2, BRASS[3]!); }); wheel(l, 0, -28, 8, IRON, 0.3, 9); wheel(l, 2, -46, 6, BRASS, 0, 8); piece(l, (q) => face(q, 0, -68, 9, 0, Math.PI)); }),
  /** A mesa posta: três pratos, e ninguém sentado. */
  low_mesa: strip(60, 60, 30, 44, 2, (l, f) => { for (const s of [-1, 1]) piece(l, (q) => { q.rect(s * 21 - 3, -27, 6, 27, WOOD[1]!); q.rect(s * 21 - 3, -27, 6, 2, WOOD[3]!); }); piece(l, (q) => { q.rect(-15, -10, 4, 11, WOOD[1]!); q.rect(12, -10, 4, 11, WOOD[1]!); q.poly([[-18, -21], [18, -21], [20, -8], [-20, -8]], (_x, y) => (y < -10 ? RED : CREAM)[2]!); q.poly([[-17, -20], [17, -20], [19, -11], [-19, -11]], (x, y) => ((Math.floor((x + 40) / 5) + Math.floor((y + 40) / 4)) % 2 ? CREAM[3]! : RED[3]!)); }); plate(l, -10, -16); plate(l, 9, -16); plate(l, 0, -12.6); if (f) { piece(l, (q) => { q.rect(-1, -24, 3, 6, CREAM[3]!); }); l.disc(0, -26, 2, HOT); } }),
  /** Relógio de ponto, com o quadro de cartões. */
  low_ponto: strip(56, 84, 28, 68, 2, (l, f) => { piece(l, (q) => { q.rect(-16, -46, 33, 47, WOOD[1]!); q.rect(-16, -46, 5, 47, WOOD[2]!); q.rect(-19, -50, 39, 5, BRASS[2]!); q.rect(-19, -50, 39, 2, BRASS[3]!); }); if (f) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { l.rect(-13 + i * 7, -42 + j * 10, 6, 8, INK); l.rect(-12 + i * 7, -41 + j * 10, 4, 6, CREAM[(i + j) % 3 ? 2 : 3]!); l.rect(-12 + i * 7, -37 + j * 10, 4, 1, RED[2]!); } else { piece(l, (q) => face(q, 0, -32, 11, 0, Math.PI)); l.rect(-9, -16, 19, 3, INK); l.rect(-5, -20, 11, 6, CREAM[3]!); l.rect(-3, -18, 7, 1, RED[2]!); } }),
  /** Bancada da linha: peças iguais, e um par de luvas que guarda a forma das mãos. */
  low_bancada: strip(60, 56, 30, 40, 2, (l, f) => { piece(l, (q) => { q.rect(-20, -14, 6, 15, IRON[1]!); q.rect(15, -14, 6, 15, IRON[1]!); q.rect(-24, -21, 49, 8, WOOD[2]!); q.rect(-24, -21, 49, 2, WOOD[3]!); }); if (f) { for (let i = 0; i < 4; i++) wheel(l, -16 + i * 10, -24, 4.4, i % 2 ? BRASS : IRON, i, 8); } else { for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 9, -22, s * 4, -26, 3, 3, LEATHER); for (const k of [-1, 0, 1]) q.limb(s * 4, -26, -s * 1.4, -27 + k * 2, 1.3, 1, LEATHER); }); wheel(l, 0, -30, 4, BRASS, 0, 8); } }),
  /** Beliche do dormitório, ao lado da máquina. */
  low_cama: strip(64, 72, 32, 52, 3, (l, f) => { piece(l, (q) => { for (const x of [-25, 23]) q.rect(x, -46, 4, 47, IRON[2]!); for (const y of [-15, -38]) { q.rect(-23, y, 47, 5, WOOD[1]!); q.rect(-22, y - 5, 45, 6, BED[2]!); q.rect(-22, y - 5, 45, 2, BED[3]!); } }); for (const [y, on] of [[-20, f !== 1], [-43, f !== 0]] as const) { piece(l, (q) => q.ball(-15, y - 1, 6, 3.4, CREAM)); if (on) piece(l, (q) => { q.fill(-10, y - 6, 22, y + 3, (px, py) => (((px - 6) / 17) ** 2 + ((py - y - 3) / 8) ** 2 <= 1 && py < y + 3 ? shade([CLOTH, DUSK, PLUM][f]!, 2.4 - px / 16) : null)); q.ball(-13, y - 3, 4, 3.6, HAIR); }); } if (f === 1) { l.rect(6, 0, 12, 1, HAIR[0]!); for (let i = 0; i < 9; i++) l.line(4 + i * 2, 1, 6 + i * 2, 3, HAIR[i % 3]!); } }),
  /** O quarto da Crona pela metade: livros com o marcador na penúltima página, um cachecol sem arremate. */
  low_cha: strip(56, 60, 28, 44, 2, (l, f) => { if (f) { piece(l, (q) => { q.poly([[-14, 0], [14, 0], [11, -12], [-11, -12]], (x, y) => ((Math.round(x + y) + 60) % 4 < 2 ? WOOD[2]! : WOOD[3]!)); }); for (const [x, c] of [[-5, VIOLET], [5, GOLD]] as const) piece(l, (q) => q.ball(x, -14, 6.4, 5.8, c)); piece(l, (q) => { q.lock(6, -12, 20, -10, 17, 1, 4, VIOLET, 0); q.lock(17, 0, 22, 2, 25, -2, 3, VIOLET, 0); }); l.line(-9, -27, 1, -12, WOOD[3]!, 2); l.line(9, -28, 0, -12, WOOD[3]!, 2); return; }
    const c = [VIOLET, RED, CLOTH, GOLD]; for (let i = 0; i < 6; i++) piece(l, (q) => { const w = 13 - (i % 3), x = Math.sin(i * 2.3) * 3, y = -i * 6; q.rect(x - w, y - 5, w * 2, 6, c[i % 4]![1]!); q.rect(x - w + 2, y - 4, w * 2 - 2, 3, CREAM[2]!); q.rect(x - w, y - 5, w * 2, 1, c[i % 4]![2]!); }); for (let i = 0; i < 6; i++) l.rect(10 - (i % 3) + Math.sin(i * 2.3) * 3, -i * 6 - 4, 2, 6, RED[2]!); }),
  low_engrenagens: strip(60, 60, 30, 44, 2, (l, f) => { if (f) { wheel(l, 0, -18, 17, BRASS, 0.2, 13); wheel(l, 17, -7, 8, IRON, 0, 9); } else { piece(l, (q) => { q.rect(-18, -20, 37, 21, WOOD[1]!); q.rect(-18, -20, 37, 3, WOOD[3]!); for (let i = 0; i < 3; i++) q.rect(-18 + i * 17, -20, 3, 21, IRON[2]!); }); wheel(l, -7, -24, 6.4, IRON, 0, 9); wheel(l, 7, -25, 7, BRASS, 0.3, 9); } }),
  /** O tear do turno da noite, em que a Ivone trabalha. */
  low_tear: strip(56, 84, 28, 68, 1, (l) => { piece(l, (q) => { for (const x of [-20, 17]) q.rect(x, -52, 4, 53, WOOD[1]!); q.rect(-22, -54, 45, 5, WOOD[3]!); q.rect(-20, -14, 41, 5, WOOD[2]!); }); for (let i = 0; i < 16; i++) l.line(-15 + i * 2, -49, -15 + i * 2, -15, i % 2 ? CREAM[2]! : CREAM[1]!); l.rect(-15, -28, 31, 13, PLUM[2]!); for (let i = 0; i < 4; i++) l.rect(-15, -27 + i * 3, 31, 1, PLUM[3]!); piece(l, (q) => q.limb(-8, -31, 7, -31, 2.2, 2.2, BRASS)); }),
  /** Escrivaninha do escritório, coberta de cartões. */
  low_escritorio: strip(60, 64, 30, 46, 2, (l, f) => { piece(l, (q) => { q.rect(-22, -22, 13, 23, WOOD[1]!); q.rect(10, -22, 13, 23, WOOD[1]!); q.rect(-25, -26, 51, 6, WOOD[3]!); for (const x of [-19, 13]) for (const y of [-16, -7]) q.rect(x, y, 7, 2, BRASS[2]!); }); for (let i = 0; i < 5; i++) piece(l, (q) => q.poly([[-18 + i * 7, -27 - (i % 2) * 3], [-10 + i * 7, -29 - (i % 2) * 3], [-9 + i * 7, -25], [-17 + i * 7, -24]], CREAM[3 - (i % 2)]!)); if (f) piece(l, (q) => { q.limb(14, -26, 14, -38, 1.4, 1.4, BRASS); q.poly([[6, -36], [22, -36], [18, -43], [10, -43]], hex('#3a7a4a')); }); else for (let i = 0; i < 4; i++) l.rect(-14, -31 - i * 2, 11, 1, CREAM[i % 2 ? 1 : 3]!); }),
  fila: strip(36, 60, 18, 52, 3, worker),
  /** Banquinho sem uso e a marca de altura, na porta da casa da Dalva. */
  banquinho: strip(44, 64, 22, 52, 1, (l) => { piece(l, (q) => { q.rect(-19, -48, 5, 49, WOOD[2]!); }); for (const [i, y] of [-20, -23, -26, -30, -33, -36].entries()) l.rect(-19, y, 5, 1, i === 0 ? RED[3]! : CREAM[3]!); piece(l, (q) => { q.rect(-4, -11, 17, 4, WOOD[3]!); q.limb(-2, -7, -4, 0, 1.6, 1.6, WOOD); q.limb(11, -7, 13, 0, 1.6, 1.6, WOOD); }); }),
  vazio_automato: strip(56, 36, 28, 26, 1, (l) => { piece(l, (q) => { q.limb(-12, -5, 6, -6, 7, 7, TIN); q.limb(6, -3, 17, -1, 2.8, 2.6, TIN); q.limb(-10, -1, -20, 1, 2.6, 2.4, TIN); }); l.disc(-4, -7, 4.4, INK); piece(l, (q) => face(q, 15, -8, 7, 1, 4)); l.line(11, -12, 19, -4, INK); }),
  bolso_pai: strip(56, 64, 32, 56, 4, (l, f) => watch(l, 0, f)), bolso_noiva: strip(56, 64, 32, 56, 4, (l, f) => watch(l, 1, f)), bolso_aprendiz: strip(56, 64, 32, 56, 4, (l, f) => watch(l, 2, f)),
};
export const CLOCK_SHOTS: Record<string, PropSprite> = {
  passaro: set(40, 34, 20, 17, 4, (l, f) => { const w = [-9, -3, 6, -1][f]!; l.disc(-12, 0, 3, hex('#ffc04a', 90)); piece(l, (q) => { q.poly([[-8, 0], [-17, -4], [-15, 3]], RED[1]!); q.ball(0, 0, 8, 6, RED); q.ball(7, -2.4, 4.6, 4.4, RED, 0.1); q.poly([[10, -4], [17, -1.6], [10, 0]], GOLD[3]!); }); piece(l, (q) => q.poly([[-4, -1], [4, -1], [-3, w]], RED[3]!)); l.disc(8.4, -3.4, 1.2, INK); l.disc(-1, 2, 2, f % 2 ? HOT : AMBER); }),
  cartao: set(34, 30, 17, 15, 4, (l, f) => { const s = [1, 0.55, 0.16, 0.55][f]!; piece(l, (q) => q.poly([[-11, -7 * s], [11, -7 * s], [11, 7 * s], [-11, 7 * s]], CREAM[f === 2 ? 1 : 3]!)); if (f !== 2) { l.rect(-8, -4 * s, 16, 1, INK); l.rect(-8, 0, 11, 1, INK); l.rect(-1, 2 * s, 9, 2, RED[2]!); } }),
  /** Marca de tinta no chão, para onde o carimbo desce. */
  carimbo: set(60, 72, 30, 60, 1, (l) => { piece(l, (q) => { q.rect(-19, -9, 39, 9, BRASS[2]!); q.rect(-19, -9, 39, 2, BRASS[3]!); q.rect(-19, -2, 39, 4, RED[2]!); q.limb(0, -10, 0, -30, 5, 4, WOOD); q.ball(0, -35, 8, 7, WOOD); }); }),
  /** O pêndulo grande da sala, visto por quem está embaixo dele. */
  pendulo_disco: set(104, 104, 52, 52, 1, (l) => { piece(l, (q) => { q.ball(0, 0, 42, 42, GOLD); q.ball(0, 0, 33, 33, VIOLET, -0.1); }); l.fill(-22, -22, 22, 22, (x, y) => (Math.hypot(x, y) < 20 && Math.hypot(x - 9, y - 6) > 17 ? VIOLET[3]! : null)); for (let i = 0; i < 12; i++) { const [x, y] = polar(0, 0, (i / 12) * TAU, 37.6); l.disc(x, y, 1.6, GOLD[0]!); } l.line(-26, -20, -14, -30, hex('#ffffff'), 2); }),
  relogio_bolso: set(52, 60, 26, 34, 4, (l, f) => { piece(l, (q) => { q.ring(0, -20, 5, 2, GOLD[2]!); face(q, 0, 0, 17, 0, (f / 4) * TAU); }); l.disc(0, 0, 2, f % 2 ? HOT : RED[2]!); }),
};
export const CLOCK_RELICS: Record<string, (l: Img) => void> = {
  // Um ponteiro fino, com a volta que ele dá.
  ponteiro_dos_segundos: (l) => { l.ring(0, 0, 13, 1.4, VIOLET[2]!); piece(l, (q) => { q.limb(-8, 8, 8, -8, 1.8, 1.3, GOLD); q.poly([[6, -11], [13, -13], [11, -6]], RED[2]!); q.ball(-8, 8, 3.4, 3.4, GOLD); }); l.disc(-8, 8, 1.2, INK); l.poly([[-13, -3], [-10, -8], [-15, -8]], VIOLET[3]!); },
  // O sol de outro dia, atrás da janela dela.
  outra_manha: (l) => { piece(l, (q) => q.fill(-11, -14, 11, 13, (x, y) => (y < -3 && Math.hypot(x, y + 3) > 11 ? null : x * x > 81 || y > 10 || (y < -3 ? Math.hypot(x, y + 3) > 9 : false) ? WOOD[3]! : y > 3 ? VIOLET[1]! : y > -3 ? hex('#f0906a') : hex('#ffc890')))); l.fill(-7, -4, 7, 3, (x, y) => (Math.hypot(x, y - 3) < 6.4 ? HOT : null)); l.rect(0, -12, 1, 24, WOOD[3]!); l.rect(-9, 3, 19, 1, WOOD[3]!); },
  // Marmita aberta ao lado de um relógio parado.
  hora_de_almoco: (l) => { piece(l, (q) => { q.fill(-13, -3, 7, 11, (x, y) => (Math.abs((x + 3) / 10) ** 4 + Math.abs((y - 4) / 7) ** 4 <= 1 ? shade(TIN, 3 - x / 10 - y / 9) : null)); q.ring(-3, -5, 8, 1.6, TIN[3]!, 0.8); }); l.rect(-11, 2, 17, 1, TIN[1]!); piece(l, (q) => face(q, 7, -4, 7.4, 0, 0)); },
  // Duas pegadas, e a seta que volta por elas.
  caminho_de_volta: (l) => { for (const [x, y] of [[7, 9], [-1, 4]] as const) piece(l, (q) => { q.ball(x, y, 3, 4, VIOLET); q.ball(x, y - 5, 2.2, 2, VIOLET); }); piece(l, (q) => { q.lock(11, -3, 6, -14, -7, -10, 2.4, GOLD, 0.3); q.poly([[-4, -15], [-13, -8], [-3, -4]], GOLD[3]!); }); },
  // O relógio que passou das seis.
  seis_e_dez: (l) => { l.disc(0, 0, 15, hex('#d8b0ff', 60)); piece(l, (q) => { face(q, 0, 0, 13, Math.PI * 1.03, Math.PI / 3, GOLD); }); l.line(0, 0, 0, 6, INK, 2); l.line(0, 0, 7, -4, RED[2]!, 2); l.disc(0, 0, 1.6, GOLD[3]!); },
};
export const CLOCK_POSTERS: Record<string, PropSprite> = { ...CHRONO_PARTS(2), automato: set(104, 84, 42, 74, 6, (l, f) => automato(l, 'walk', f), 3), automato_parado: set(104, 84, 42, 74, 2, (l, f) => automato(l, 'walk', f, true), 3), apontador: set(104, 84, 42, 74, 6, (l, f) => apontador(l, 'walk', f), 3), operario: set(36, 60, 18, 52, 3, worker, 3), pendulo_disco: set(104, 104, 52, 52, 1, (l) => l.blit(CLOCK_SHOTS['pendulo_disco']!.frames[0]!), 1) };
