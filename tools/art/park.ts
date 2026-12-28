import { type Act, BRASS, INK, IRON, N, SKIN, WOOD, piece, polar, rig, set } from './foes.ts';
import { fist } from './grip.ts';
import type { PropSprite } from './props.ts';
import { type Img, type RGBA, type Ramp, hex, ramp } from './raster.ts';

/** O Parque Encantado: os brinquedos do balcão, os frascos, os móveis de cada sala e as relíquias da Amora. */
type P = readonly [number, number];
const TAU = Math.PI * 2;
const PINK = ramp('#6a1f48', '#a83c70', '#e0709c', '#ffb0c8', '#ffe4ee'), RED = ramp('#4a1018', '#8c1c28', '#c83a3a', '#f08070'), CREAM = ramp('#a8806a', '#dcb89a', '#f8e6cc', '#ffffff'), PLUM = ramp('#241530', '#40264e', '#6a4078', '#9a68a4'), BLUE = ramp('#1c2c50', '#30508a', '#5484bc', '#94c0e4');
const GOLD = ramp('#5a3a10', '#a8741c', '#e8b84a', '#fff0a8'), GLASS = ramp('#4a2a48', '#8a5078', '#d890b4', '#ffd8e8', '#ffffff'), PAPER = ramp('#b09878', '#dcc8a4', '#f8ecd4', '#ffffff'), GREEN = ramp('#183828', '#2c6040', '#50946a', '#90c89a'), BERRY = ramp('#2a0c34', '#54205c', '#86408c', '#c080c0');
const HOT = hex('#fff0a8'), WARM = hex('#ffc890');
const shade = (r: Ramp, v: number): RGBA => r[Math.max(0, Math.min(r.length - 1, Math.round(v)))]!;
const heartIn = (x: number, y: number, r: number): boolean => { const u = Math.abs(x) / r, v = -y / r + 0.1; return u * u + (v - Math.sqrt(u) * 0.72) ** 2 < 0.86; };
const heart = (l: Img, x: number, y: number, r: number, c: Ramp): void => l.fill(x - r * 1.2, y - r * 1.4, x + r * 1.2, y + r * 1.2, (px, py) => (heartIn(px - x, py - y, r) ? shade(c, 2.3 - (px - x + py - y) / r) : null));
const cheek = (l: Img, x: number, y: number, r = 1.6): void => l.disc(x, y, r, PINK[2]!);

// ---- quem trabalha no Parque
/** Soldadinho de corda: farda vermelha pintada, chave nas costas e uma espingarda de rolha. */
function soldadinho(l: Img, a: Act, f: number): void {
  const r = rig(a, f), stiff = a === 'walk' ? r.step : 0.3, bob = a === 'walk' ? -Math.abs(r.step) * 1.4 : 0, hip = -13 + bob, sh = -27 + bob, x = a === 'hit' ? [-4, -3, -1][f]! : a === 'wind' ? 0.5 : 0;
  for (const s of [-1, 1]) { const u = s * stiff * 0.7; piece(l, (q) => { const [fx, fy] = polar(s * 2.4, hip, Math.PI / 2 - u, 11); q.limb(s * 2.4, hip, fx, fy, 2.6, 2.3, CREAM); q.rect(fx - 2.4, fy - 1, 7, 4, INK); q.rect(fx - 1.4, fy - 1, 4, 1, PLUM[2]!); }); }
  piece(l, (q) => { const w = Math.cos(f * 1.05) * 5; q.limb(x - 7, sh + 8, x - 12, sh + 8, 1.3, 1.3, IRON); for (const k of [-1, 1]) q.ball(x - 13.5, sh + 8 + k * w * 0.8, 2.4, Math.max(1.4, Math.abs(w) * 0.5), GOLD); });
  piece(l, (q) => { q.poly([[-6.5, hip + 3], [6.5, hip + 3], [x + 7.5, sh + 3], [x + 5, sh], [x - 5, sh], [x - 7.5, sh + 3]], (px, py) => shade(RED, 2.7 - (px - x) / 6 - (py - sh) / 18)); q.rect(-6, hip - 1, 13, 2, CREAM[3]!); }); l.line(x - 5, sh + 1, 5, hip, CREAM[3]!, 2); for (const y of [sh + 4, sh + 8]) l.disc(x + 2.5, y, 1.1, GOLD[3]!);
  // A cabeça de madeira, com a boca de quebra-nozes e o quepe alto.
  const hx = x + 1, hy = sh - 6; piece(l, (q) => { q.ball(hx, hy, 6, 6, SKIN); q.rect(hx + 1, hy + 2.4, 5, 5, SKIN[2]!); }); l.rect(hx + 1.5, hy + 2, 5, 1.4, INK); l.rect(hx + 2, hy + 3.4, 4, 1.4, CREAM[3]!); l.disc(hx + 3.4, hy - 1, 1.3, INK); l.line(hx + 1, hy - 3.6, hx + 5, hy - 3, INK); cheek(l, hx - 0.6, hy + 2.2);
  piece(l, (q) => { q.poly([[hx - 5.6, hy - 3], [hx + 6, hy - 3], [hx + 5.4, hy - 17], [hx - 5, hy - 17]], (px, py) => shade(PLUM, 2.2 - (px - hx) / 6 - (py - hy + 17) / 14)); q.rect(hx - 1, hy - 5, 10, 2, INK); }); l.disc(hx + 2, hy - 9.5, 2.2, GOLD[2]!); piece(l, (q) => q.ball(hx + 2, hy - 19, 2.8, 3.4, RED)); 
  // A espingarda: no ombro quando marcha, na mira quando arma.
  const gx = x + 4, gy = sh + (a === 'walk' ? 8 : 4), t = a === 'walk' ? -1.25 : a === 'wind' ? -0.05 : -0.12, [mx, my] = polar(gx, gy, t, 21), [sx, sy] = polar(gx, gy, t, -7);
  piece(l, (q) => { q.limb(sx, sy + 1, gx + 2, gy, 3, 2.2, WOOD); q.limb(gx, gy, mx, my, 2, 2.3, IRON); if (a !== 'hit') q.ball(mx, my, 2.8, 2.6, ramp('#6a4426', '#a87848', '#dcb07c')); }); if (a === 'hit' && f === 0) { l.disc(mx + 4, my, 5, hex('#ffffff', 190)); l.disc(mx + 8, my - 2, 3.4, hex('#ffd8e8', 170)); }
  piece(l, (q) => q.limb(x + 4, sh + 3, ...polar(gx, gy, t, 7), 2.2, 2, RED)); piece(l, (q) => fist(q, ...polar(gx, gy, t, 8), t, [x + 4, sh + 3], 2.4, CREAM));
}
/** Caixa-surpresa. Andando ela é só um presente; quando abre, salta uma luva de boxe na mola. `shut`: a tampa fica no lugar. */
function caixa(l: Img, a: Act, f: number): void {
  const wob = a === 'wind' ? (f ? 1.4 : -1.4) : a === 'walk' && f === 5 ? 0.6 : 0, open = a === 'hit', reach = open ? [34, 28, 17][f]! : 0;
  if (open) { piece(l, (q) => { q.limb(0, -18, 0, -24, 5, 4, IRON); }); for (let i = 0; i < 8; i++) { const u = i / 8, v = (i + 0.5) / 8; l.line(-4 + u * reach, -23 - Math.sin(u * 3) * 4, 3 + v * reach, -17 - Math.sin(v * 3) * 4, IRON[3]!, 2); l.line(3 + v * reach, -17 - Math.sin(v * 3) * 4, u * reach - 1, -23 - Math.sin(u * 3) * 4, IRON[1]!, 1); }
    piece(l, (q) => { q.rect(reach - 1, -26, 6, 11, CREAM[3]!); q.ball(reach + 11, -21, 9.5, 8.5, RED); q.ball(reach + 7, -27, 4, 3.6, RED); }); l.line(reach + 5, -24, reach + 11, -25, RED[0]!); }
  piece(l, (q) => { q.poly([[-14 + wob, -17], [14 + wob, -17], [13, 1], [-13, 1]], (x, y) => shade(BLUE, 2.4 - x / 14 - (y + 10) / 16 + ((Math.round(x) + 40) % 8 < 2 ? 0.8 : 0))); q.rect(-3 + wob * 0.5, -17, 6, 18, PINK[2]!); q.rect(-3 + wob * 0.5, -17, 2, 18, PINK[3]!); });
  const lid = (): void => { piece(l, (q) => { q.rect(-16 + wob, -22, 32, 6, BLUE[2]!); q.rect(-16 + wob, -22, 32, 2, BLUE[3]!); q.rect(-3 + wob, -22, 6, 6, PINK[3]!); }); for (const s of [-1, 1]) piece(l, (q) => q.lock(wob, -23, s * 9 + wob, -33, s * 11 + wob, -23, 3, PINK, 0.4)); piece(l, (q) => q.ball(wob, -23.5, 3, 2.8, PINK)); };
  if (!open) lid(); else piece(l, (q) => { q.poly([[-14, -18], [-25, -31], [-20, -35], [-9, -22]], BLUE[2]!); q.line(-20, -25, -15, -29, PINK[3]!, 4); });
  piece(l, (q) => q.poly([[4, -12], [12, -11], [11.5, -5], [3.6, -6]], PAPER[3]!)); l.line(5, -9.4, 10, -8.8, PLUM[1]!); if (a === 'wind') for (const s of [-1, 1]) l.line(s * 18, -24, s * 22, -28, HOT, 2);
}
/** Cavalinho de carrossel, preso ao poste. Galopa em balanço e escoiceia para os lados. */
function cavalinho(l: Img, a: Act, f: number): void {
  const p = (f / 6) * TAU, up = a === 'walk' ? Math.sin(p) * 3 : a === 'wind' ? 3 : -3, tip = a === 'hit' ? [0.34, 0.2, 0][f]! : a === 'wind' ? -0.24 : Math.cos(p) * 0.07, by = -20 - up, at = (x: number, y: number): P => [x * Math.cos(tip) - y * Math.sin(tip), by + x * Math.sin(tip) + y * Math.cos(tip)];
  piece(l, (q) => { q.limb(0, 1, 0, -70, 1.8, 1.8, GOLD); q.ball(0, 0, 6, 2.6, GOLD); }); for (let i = 0; i < 9; i++) l.line(-1.6, -4 - i * 7, 1.8, -8 - i * 7, PINK[2]!);
  const leg = (x: number, d: number, back: boolean): void => piece(l, (q) => { const g = a === 'walk' ? Math.sin(p + d) * 7 : back && a === 'hit' ? -15 : a === 'wind' ? 4 : 3, [hx, hy] = at(x, 4), k: P = [hx + g * 0.6, hy + 7], e: P = [hx + g * 1.2, hy + (back && a === 'hit' ? 4 : 13)]; q.limb(hx, hy, ...k, 2.8, 2.2, CREAM); q.limb(...k, ...e, 2.2, 1.9, CREAM); q.ball(e[0], e[1] + 1, 2.8, 2.2, BERRY); });
  leg(-8, 0, true); leg(9, 1.4, false); piece(l, (q) => q.lock(...at(-13, -2), at(-24, 2)[0], at(-22, -6)[1], ...at(-20, 11), 3.6, PINK, 0.4));
  piece(l, (q) => { q.ball(...at(-6, 0), 10, 7.6, CREAM); q.ball(...at(6, 0), 9, 7, CREAM); q.limb(...at(10, -2), ...at(17, -16), 5, 4, CREAM); q.limb(...at(17, -17), ...at(25, -12), 4.2, 3, CREAM); q.poly([at(15, -20), at(17, -26), at(19, -20)], CREAM[2]!); });
  piece(l, (q) => { q.lock(...at(16, -22), at(8, -18)[0], at(8, -18)[1], ...at(7, -5), 3.6, PINK, 0.4); }); piece(l, (q) => { q.poly([at(-6, -8), at(5, -8), at(6, 1), at(-7, 1)], RED[2]!); q.line(...at(-7, 1), ...at(6, 1), GOLD[2]!, 2); q.ball(...at(0, -8), 7, 2.6, GOLD); });
  l.line(...at(17, -14), ...at(26, -11), PINK[1]!, 1); l.disc(...at(19, -18), 1.4, INK); cheek(l, ...at(20.5, -13.6)); leg(-4, Math.PI, true); leg(13, Math.PI + 1.4, false);
}
/** Câmera de tripé: fole, lente grande no lugar do rosto e o pano preto nas costas. */
function camera(l: Img, a: Act, f: number): void {
  const p = (f / 6) * TAU, y = -34 + (a === 'walk' ? Math.sin(p * 2) * 1 : a === 'hit' ? 2 : 0), x = a === 'hit' ? [-3, -2, 0][f]! : a === 'wind' ? 2 : 0;
  for (const [k, d] of [[-1, 0], [0.1, 2], [1.1, 4]] as const) piece(l, (q) => { const g = a === 'walk' ? Math.sin(p + d) * 3 : 0, up = a === 'walk' ? Math.max(0, Math.cos(p + d)) * 3 : 0; q.limb(x, y + 9, k * 6 + g * 0.5, -15, 1.9, 1.7, WOOD); q.limb(k * 6 + g * 0.5, -15, k * 10 + g, -up, 1.7, 1.4, WOOD); q.ball(k * 10 + g, -up, 2, 1.7, BRASS); });
  piece(l, (q) => { q.lock(x - 6, y - 9, x - 20, y - 6, x - 15, y + 12, 7, PLUM, 0.2); q.poly([[x - 12, y - 11], [x - 2, y - 12], [x - 2, y + 6], [x - 13, y + 8]], PLUM[1]!); });
  piece(l, (q) => { q.rect(x - 5, y - 11, 12, 20, RED[1]!); q.rect(x - 5, y - 11, 12, 2, GOLD[2]!); q.rect(x - 5, y + 7, 12, 2, GOLD[2]!); for (let i = 0; i < 3; i++) q.rect(x + 7 + i * 2.6, y - 8 + i, 2.6, 15 - i * 2, i % 2 ? INK : PLUM[1]!); q.ball(x + 16, y - 0.5, 4, 8, GOLD); q.ball(x + 17, y - 0.5, 2.6, 6, BLUE); }); l.disc(x + 16.6, y - 3, 1.5, hex('#ffffff'));
  const bang = a === 'hit' && f === 0; piece(l, (q) => { q.limb(x + 1, y - 11, x + 1, y - 18, 1.3, 1.3, IRON); q.ball(x + 1, y - 20, 7, 3, IRON); }); if (a === 'wind') l.disc(x + 1, y - 22, 2 + f * 2, HOT); if (bang) { l.disc(x + 3, y - 23, 15, hex('#ffffff', 110)); l.disc(x + 3, y - 23, 9, hex('#ffffff')); } else if (a === 'hit') l.disc(x + 1, y - 28 - f * 3, 5, hex('#c8bcc8', 130));
  cheek(l, x + 1, y + 3, 1.8);
}
const SMALL = { soldadinho, caixa, cavalinho, camera };
export const PARK_SPRITES: Record<string, PropSprite> = {};
for (const [id, draw] of Object.entries(SMALL)) for (const a of ['walk', 'wind', 'hit'] as const) PARK_SPRITES[`${id}_${a}`] = set(112, 90, 46, 80, N[a], (l, f) => draw(l, a, f));

// ---- o Parque
const strip = (w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number) => void): PropSprite => set(w, h, ax, ay, n, draw);
/** Um frasco de vidro com perfume. `v`: manhã, tarde ou noite; muda a cor, a rolha e o rótulo. */
const SCENT: readonly Ramp[] = [ramp('#a85a30', '#f0a060', '#ffd8a0', '#fff4d8'), PINK, BERRY];
function flask(l: Img, x: number, y: number, r: number, c: Ramp, full = 0.68, open = false): void {
  piece(l, (q) => { q.ball(x, y, r, r, GLASS, 0.1); q.rect(x - r * 0.32, y - r * 1.6, r * 0.64, r * 0.8, GLASS[2]!); if (!open) q.ball(x, y - r * 1.75, r * 0.44, r * 0.36, WOOD); });
  l.fill(x - r, y - r, x + r, y + r, (px, py) => (Math.hypot(px - x, py - y) < r * 0.82 && py > y + r - full * 2 * r ? shade(c, 2.3 - (px - x) / r - (py - y) / r) : null)); l.line(x - r * 0.55, y - r * 0.35, x - r * 0.3, y - r * 0.7, hex('#ffffff'), Math.max(1, r / 6)); heart(l, x + r * 0.1, y + r * 0.18, r * 0.36, PAPER);
}
function lamp(l: Img, f: number): void {
  piece(l, (q) => { q.ball(0, 0, 13, 6, PLUM); q.fill(-4, -72, 4, -2, (x, y) => ((Math.floor(x + y + 200) % 14) < 7 ? shade(CREAM, 2.6 - x / 3) : shade(PINK, 2.2 - x / 3))); q.ball(0, -72, 7, 4, GOLD); }); l.disc(0, -84, 17, hex('#ffb0c8', 40 + f * 12)); piece(l, (q) => q.fill(-13, -100, 13, -72, (x, y) => (heartIn(x, y + 86, 11.5) ? shade(PINK, 3.6 - Math.hypot(x, y + 84) / 5) : null)));
}
/** Guloseimas e tranqueiras em cima de um balcão com toldo listrado. */
function stall(l: Img, f: number): void {
  for (const s of [-1, 1]) piece(l, (q) => q.rect(s * 27 - 2, -54, 4, 54, WOOD[2]!)); piece(l, (q) => { q.rect(-30, -22, 61, 22, WOOD[1]!); q.rect(-32, -25, 65, 5, WOOD[3]!); for (let i = 0; i < 6; i++) q.rect(-28 + i * 10, -18, 8, 16, i % 2 ? PINK[1]! : CREAM[1]!); });
  if (f === 0) for (const [i, x] of [-20, -7, 7, 20].entries()) flask(l, x, -31, 5.4, SCENT[i % 3]!); else { for (const [x, c] of [[-20, CREAM], [-6, BLUE], [8, PINK], [21, GREEN]] as const) piece(l, (q) => { q.ball(x, -31, 5, 6, c); q.ball(x - 3, -37, 2, 2, c); q.ball(x + 3, -37, 2, 2, c); }); }
  piece(l, (q) => q.fill(-36, -72, 36, -50, (x, y) => { const k = Math.floor((x + 36) / 9), low = -53 + Math.sqrt(Math.max(0, 1 - (((x + 36) % 9) / 4.5 - 1) ** 2)) * 4; return y < -72 + Math.abs(x) * 0.18 || y > low ? null : shade(k % 2 ? PINK : CREAM, 2.6 - (y + 72) / 16); }));
}
/** Presentes empilhados, com as etiquetas viradas para fora. */
function gifts(l: Img, f: number): void { const box = (x: number, y: number, w: number, h: number, c: Ramp, r: Ramp): void => { piece(l, (q) => { q.rect(x - w / 2, y - h, w, h, c[1]!); q.rect(x - w / 2, y - h, w * 0.6, h, c[2]!); q.rect(x - w / 2 - 1, y - h - 1, w + 2, 4, c[3]!); q.rect(x - 2, y - h, 4, h, r[2]!); q.ball(x - 3, y - h - 3, 3, 2.4, r); q.ball(x + 3, y - h - 3, 3, 2.4, r); }); piece(l, (q) => q.rect(x + w * 0.14, y - h * 0.6, 8, 5, PAPER[3]!)); };
  if (f === 0) { box(-3, 1, 26, 18, BLUE, PINK); box(2, -17, 18, 13, PINK, CREAM); } else if (f === 1) { box(0, 1, 28, 25, GREEN, RED); } else { box(-6, 0, 18, 22, PLUM, GOLD); box(8, 2, 16, 13, RED, CREAM); } }
/** A casinha no meio do carrossel: cinco células de frente, com a janela acesa. */
function cottage(l: Img): void {
  piece(l, (q) => { q.poly([[-76, 4], [76, 4], [74, -62], [-74, -62]], (x, y) => shade(CREAM, 2.5 - x / 90 - (y % 9 === 0 ? 0.8 : 0))); q.rect(-78, -4, 157, 8, WOOD[2]!); for (const x of [-72, -26, 26, 72]) q.rect(x - 3, -62, 6, 66, WOOD[1]!); });
  piece(l, (q) => { q.poly([[-90, -56], [90, -56], [58, -104], [-58, -104]], (x, y) => { const row = Math.floor((y + 110) / 9), k = Math.abs(((x + row * 7 + 400) % 14) - 7); return shade(PINK, 2.6 - x / 100 - k / 7 - ((y + 110) % 9 < 2 ? 1 : 0)); }); q.rect(-90, -59, 181, 5, WOOD[3]!); }); piece(l, (q) => { q.rect(38, -122, 14, 26, RED[1]!); q.rect(35, -125, 20, 5, RED[2]!); });
  for (const s of [-1, 1]) { piece(l, (q) => { q.rect(s * 49 - 16, -46, 33, 29, WOOD[1]!); q.rect(s * 49 - 13, -43, 27, 23, WARM); }); l.rect(s * 49, -43, 1, 23, WOOD[1]!); l.rect(s * 49 - 13, -32, 27, 1, WOOD[1]!); for (const k of [-1, 1]) l.poly([[s * 49 + k * 13, -43], [s * 49 + k * 4, -43], [s * 49 + k * 13, -27]], CREAM[3]!); piece(l, (q) => q.rect(s * 49 - 17, -18, 35, 6, WOOD[2]!)); for (let i = 0; i < 5; i++) l.disc(s * 49 - 13 + i * 6.5, -20, 2.6, [PINK, BERRY, RED][i % 3]![2]!); }
  piece(l, (q) => q.fill(-15, -52, 15, 4, (x, y) => (y < -36 && Math.hypot(x / 15, (y + 36) / 16) > 1 ? null : shade(WOOD, 2.6 - x / 14 - (Math.round(x + 40) % 8 === 0 ? 1 : 0))))); heart(l, 0, -36, 6, PINK); l.disc(9, -20, 1.8, GOLD[3]!); piece(l, (q) => { q.rect(-24, -112, 49, 6, WOOD[2]!); }); piece(l, (q) => q.fill(-14, -136, 14, -108, (x, y) => (heartIn(x, y + 121, 12) ? shade(PINK, 3 - (x + y + 121) / 16) : null)));
}
/** A mesa que ela pôs para dois. 0 com ela escrevendo; 1 com a cadeira caída. */
function table(l: Img, f: number): void {
  piece(l, (q) => { q.rect(-20, -14, 5, 15, WOOD[1]!); q.rect(16, -14, 5, 15, WOOD[1]!); q.ball(0, -17, 28, 9, WOOD); q.ball(0, -19, 26, 7.6, CREAM); }); piece(l, (q) => { q.ball(0, -22, 9, 4, CREAM); q.rect(-8, -31, 17, 9, PINK[3]!); q.ball(0, -31, 8.4, 3.4, CREAM); q.ball(-3, -34, 2, 2, BERRY); q.ball(3, -34, 2, 2, BERRY); q.ball(0, -35.6, 2, 2, BERRY); });
  for (const s of [-1, 1]) piece(l, (q) => { q.ball(s * 18, -20, 5, 2, CREAM); q.rect(s * 18 - 3, -25, 6, 5, CREAM[3]!); }); for (const [x, y, k] of [[-13, -15, 0.2], [9, -13.6, -0.3], [-30, -1, 0.5], [31, 0, -0.2]] as const) l.poly([[x - 5, y - 2 + k * 3], [x + 4, y - 3 - k * 3], [x + 5, y + 2 - k * 3], [x - 4, y + 3 + k * 3]], PAPER[3]!); 
  if (f) piece(l, (q) => { q.rect(-46, -5, 18, 4, WOOD[2]!); q.rect(-32, -9, 4, 10, WOOD[3]!); q.rect(-46, -2, 3, 4, WOOD[1]!); });
}
/** O caldeirão que ferve o que ela escreveu. Quatro quadros fervendo, dois engasgado. */
function cauldron(l: Img, f: number): void {
  const off = f > 3, u = (f / 4) * TAU; piece(l, (q) => { q.rect(-60, -14, 121, 18, IRON[1]!); for (let i = 0; i < 7; i++) q.rect(-54 + i * 17, -11, 9, 11, off ? hex('#2a1a20') : hex(i % 2 === f % 2 ? '#ff8a3a' : '#ffc04a')); });
  piece(l, (q) => { q.fill(-60, -72, 60, -10, (x, y) => (Math.hypot(x / 60, (y + 60) / 50) <= 1 && y > -62 ? shade(IRON, 2.4 - x / 40 - (y + 50) / 30) : null)); q.ball(0, -62, 62, 13, BRASS); q.ball(0, -64, 54, 10, off ? PLUM : PINK); }); for (const s of [-1, 1]) piece(l, (q) => { q.ring(s * 60, -46, 7, 2.6, BRASS[2]!); });
  if (off) { for (let i = 0; i < 12; i++) { const x = -40 + ((i * 29) % 80), y = -66 + ((i * 7) % 9); piece(l, (q) => q.poly([[x - 7, y - 3], [x + 6, y - 5 + (i % 3)], [x + 7, y + 3], [x - 6, y + 4]], PAPER[2 + (i % 2)]!)); } } else { for (let i = 0; i < 7; i++) { const x = -42 + i * 14, k = (Math.sin(u + i * 2) + 1) / 2; l.disc(x, -64 - k * 3, 2 + k * 3, PINK[3]!); } for (let i = 0; i < 4; i++) { const k = ((f / 4 + i / 4) % 1); heart(l, -30 + i * 20 + Math.sin(k * 6) * 4, -72 - k * 34, 4 + k * 3, [hex('#ffb0c8', 220 - k * 190), hex('#ffb0c8', 220 - k * 190), hex('#ffd8e8', 220 - k * 190)] as Ramp); } }
  piece(l, (q) => { q.poly([[-88, -108], [-34, -86], [-34, -80], [-88, -100]], IRON[2]!); q.ball(-34, -83, 5, 5, BRASS); }); for (let i = 0; i < 3; i++) piece(l, (q) => q.poly([[-80 + i * 17, -109 + i * 7], [-70 + i * 17, -105 + i * 7], [-72 + i * 17, -99 + i * 7], [-82 + i * 17, -103 + i * 7]], PAPER[3]!));
}
export const PARK_PROPS: Record<string, PropSprite> = {
  tall_parque: strip(56, 116, 28, 104, 2, lamp),
  low_banca: strip(80, 84, 40, 76, 2, stall), low_presentes: strip(40, 48, 20, 40, 3, gifts),
  casinha_parque: strip(196, 152, 98, 142, 1, cottage), mesa_bolo: strip(108, 52, 54, 42, 2, table), caldeirao: strip(192, 132, 96, 122, 6, cauldron),
  /** Canteiro do portão, com flores de papel. */
  low_canteiro: strip(68, 44, 34, 32, 1, (l) => { piece(l, (q) => { q.rect(-30, -10, 61, 12, CREAM[1]!); q.rect(-31, -12, 63, 4, CREAM[3]!); }); for (let i = 0; i < 9; i++) { const x = -26 + i * 6.5, y = -16 - ((i * 5) % 9); l.line(x, -11, x, y, GREEN[2]!, 2); piece(l, (q) => { for (let k = 0; k < 5; k++) q.disc(...polar(x, y, (k / 5) * TAU, 3), 2.2, [PINK, CREAM, RED][i % 3]![2]!); q.disc(x, y, 1.6, GOLD[3]!); }); } }),
  /** Barquinho de cisne do túnel, tirado da água. */
  low_cisne: strip(76, 62, 38, 50, 1, (l) => { piece(l, (q) => { q.poly([[-32, -16], [28, -16], [22, 1], [-24, 1]], (x, y) => shade(CREAM, 2.6 - x / 40 - (y + 16) / 14)); q.lock(-30, -14, -42, -34, -26, -28, 6, CREAM, 0.3); q.ball(-6, -17, 18, 8, CREAM); }); piece(l, (q) => { q.lock(24, -12, 40, -30, 23, -38, 5, CREAM, 0.3); q.ball(23, -40, 6, 5, CREAM); q.poly([[28, -42], [35, -39], [28, -37]], GOLD[2]!); }); l.disc(25, -41, 1.2, INK); heart(l, -4, -7, 5, PINK); }),
  /** Prateleira de frascos vazios, cada um com o nome de alguém. */
  low_vazios: strip(72, 78, 36, 68, 1, (l) => { piece(l, (q) => { q.rect(-31, -60, 63, 62, WOOD[1]!); q.rect(-28, -57, 57, 56, INK); for (const y of [-41, -23, -4]) q.rect(-29, y, 59, 4, WOOD[3]!); }); for (const [j, y] of [-47, -29, -10].entries()) for (let i = 0; i < 5; i++) { const x = -23 + i * 11.4; piece(l, (q) => { q.ball(x, y, 4, 4.4, GLASS); q.rect(x - 1.4, y - 7.5, 3, 4, GLASS[2]!); }); if ((i + j) % 3) l.rect(x - 3, y, 6, 3, PAPER[3]!); } }),
  /** Frasco grande no pedestal: cheio (com o perfume girando) e quebrado. */
  frasco: strip(52, 64, 26, 54, 5, (l, f) => { piece(l, (q) => { q.rect(-10, -9, 21, 10, CREAM[1]!); q.rect(-12, -12, 25, 4, CREAM[3]!); }); if (f === 4) { piece(l, (q) => { q.poly([[-9, -12], [-11, -22], [-6, -16], [-3, -24], [1, -15], [6, -21], [8, -12]], GLASS[2]!); }); for (const [x, y] of [[-16, 0], [15, -2], [11, 3]] as const) l.poly([[x, y - 4], [x + 4, y], [x - 2, y + 2]], GLASS[3]!); l.ball(0, -11, 9, 2.4, PINK); return; } flask(l, 0, -25, 13, PINK, 0.7); for (let i = 0; i < 3; i++) { const k = ((f / 4) + i / 3) % 1; l.disc(Math.sin(k * 6 + i) * 6, -17 - k * 13, 1.6, PINK[4]!); } }),
  /** Torneira vermelha, aberta e fechada. */
  torneira: strip(56, 64, 28, 52, 2, (l, f) => { piece(l, (q) => { q.limb(0, 0, 0, -22, 6, 6, BRASS); q.limb(-20, -14, 20, -14, 5, 5, BRASS); q.ball(-20, -14, 6, 7, BRASS); q.ball(20, -14, 6, 7, BRASS); }); const t = f ? Math.PI / 4 : 0; piece(l, (q) => { q.ring(0, -32, 13, 4, RED[2]!); for (let i = 0; i < 4; i++) q.line(0, -32, ...polar(0, -32, t + (i * TAU) / 4, 13), RED[1]!, 3); q.ball(0, -32, 4, 4, GOLD); }); if (!f) { l.disc(14, -23, 4, hex('#ffb0c8', 170)); l.disc(19, -29, 3, hex('#ffb0c8', 120)); } }),
  /** Guarita do guarda da porta: a cabine, com a janela fechada e aberta. Quem fica dentro é desenhado pelo jogo. */
  guarita: strip(76, 112, 38, 98, 2, (l, f) => { piece(l, (q) => { q.fill(-25, -70, 25, 2, (x, y) => (f && Math.abs(x) < 17 && y > -58 && y < -24 ? hex('#3a1830') : shade((Math.floor((x + 80) / 10) % 2 ? PINK : CREAM), 2.5 - x / 24 - (y + 70) / 90))); q.poly([[-31, -68], [31, -68], [0, -92]], (x, y) => shade(RED, 2.6 - (x + y + 80) / 24)); q.rect(-28, -23, 57, 5, WOOD[3]!); }); piece(l, (q) => q.ball(0, -94, 4, 4, GOLD)); if (!f) { piece(l, (q) => q.rect(-18, -59, 37, 36, PLUM[1]!)); for (let i = 0; i < 7; i++) l.rect(-17, -57 + i * 5, 35, 1, PLUM[2]!); heart(l, 0, -41, 6, PINK); } }),
  /** Grade de bala do Parque, que afunda ao abrir. */
  grade_parque: strip(48, 76, 24, 60, 5, (l, f) => { const h = [48, 34, 20, 9, 3][f]!; piece(l, (q) => { for (let i = 0; i < 5; i++) q.fill(-16 + i * 7, -h, -12 + i * 7, 1, (x, y) => ((Math.floor(x + y + 200) % 9) < 5 ? CREAM[3]! : PINK[2]!)); if (h > 12) { q.rect(-17, -h + 5, 35, 4, GOLD[2]!); q.rect(-17, -8, 35, 4, GOLD[1]!); } }); if (!f) piece(l, (q) => heart(q, 0, -26, 9, RED)); }),
  /** A chama cor-de-rosa: apagada e seis quadros acesos. */
  fogo_rosa: strip(56, 76, 28, 62, 7, (l, f) => { piece(l, (q) => { q.limb(-13, 0, 11, -5, 3, 3, WOOD); q.limb(13, 0, -11, -5, 3, 3, WOOD); q.ball(0, 1, 17, 4, PLUM); }); if (!f) return; for (const [w, h, c] of [[13, 44, PINK[1]!], [9.5, 34, PINK[2]!], [6, 23, PINK[3]!], [3, 12, PINK[4]!]] as const) l.fill(-16, -56, 16, -2, (x, y) => { const v = (-y - 4) / h; return v >= 0 && v < 1 && Math.abs(x - Math.sin(v * 4 + f * 1.05) * 4 * v) < w * Math.sin(Math.PI * Math.min(1, 0.32 + v * 0.68)) ? c : null; }); for (let i = 0; i < 3; i++) heart(l, Math.sin(f * 1.05 + i * 2) * 12, -30 - ((f * 6 + i * 13) % 28), 2.6, PINK); }),
  poste_parque: strip(28, 90, 14, 82, 1, (l) => piece(l, (q) => { q.fill(-3, -78, 3, 0, (x, y) => ((Math.floor(x + y + 200) % 12) < 6 ? GOLD[2]! : CREAM[3]!)); q.ball(0, -78, 5, 5, GOLD); q.ball(0, 0, 7, 3, GOLD); })),
  frasco_manha: strip(48, 60, 24, 44, 2, (l, f) => { l.disc(0, -16, 20, hex('#ffd8a0', 34 + f * 34)); flask(l, 0, -16, 12, SCENT[0]!, 0.72, !!f); }), frasco_tarde: strip(48, 60, 24, 44, 2, (l, f) => { l.disc(0, -16, 20, hex('#ffb0c8', 34 + f * 34)); flask(l, 0, -16, 12, SCENT[1]!, 0.6, !!f); }), frasco_noite: strip(48, 60, 24, 44, 2, (l, f) => { l.disc(0, -16, 20, hex('#c080c0', 34 + f * 34)); flask(l, 0, -16, 12, SCENT[2]!, 0.5, !!f); }),
};
export const PARK_SHOTS: Record<string, PropSprite> = {
  rolha: set(30, 24, 15, 12, 2, (l, f) => { piece(l, (q) => { q.poly([[-6, -4.6], [6, -3.4], [6, 3.4], [-6, 4.6]], ramp('#6a4426', '#a87848', '#dcb07c')[f ? 1 : 2]!); q.rect(-6, -4, 2, 8, WOOD[3]!); }); for (const y of [-3, 3]) l.line(-13, y, -8, y, hex('#ffffff', 150)); }),
};
export const PARK_RELICS: Record<string, (l: Img) => void> = {
  // Um coração de papel, com a dobra no meio.
  coracao_dobrado: (l) => { for (const [x, y, r] of [[4, 3, 8], [-3, -1, 10]] as const) piece(l, (q) => q.fill(x - 12, y - 14, x + 12, y + 12, (px, py) => (heartIn(px - x, py - y, r) ? (px < x ? PINK[3]! : PINK[2]!) : null))); l.line(-3, -8, -3, 8, PINK[1]!); },
  // A marca de um beijo num selo redondo.
  beijo_na_testa: (l) => { piece(l, (q) => { q.ball(0, 0, 13, 13, CREAM); }); l.ring(0, 0, 10.4, 1, PINK[2]!); for (const s of [-1, 1]) { l.lock(-8, 0, -3, -6, 0, -2, 2.6, RED, 0.2); l.lock(0, -2, 3, -6, 8, 0, 2.6, RED, 0.2); l.lock(-8, 1, s * 1, 8, 8, 1, 2.8, RED, 0.2); } l.line(-6, 0.6, 6, 0.6, CREAM[3]!); },
  // Uma almofada remendada, com o fundo de quem já se deitou nela.
  colo: (l) => { piece(l, (q) => q.fill(-14, -10, 14, 11, (x, y) => (Math.abs(x / 14) ** 3.4 + Math.abs((y - 0.5) / 10.5) ** 3.4 <= 1 ? shade(PINK, 2.7 - x / 12 - y / 9 - (Math.hypot(x / 7, y / 4) < 1 ? 1 : 0)) : null))); for (const [x, y] of [[-14, -9], [14, -9], [-14, 10], [14, 10]] as const) piece(l, (q) => q.ball(x, y, 2.4, 2.4, GOLD)); l.rect(4, 3, 6, 5, BLUE[2]!); l.line(3, 2, 10, 2, CREAM[3]!); },
  // Um laço apertado, com as pontas compridas.
  no_de_fita: (l) => { for (const s of [-1, 1]) { piece(l, (q) => q.lock(0, 1, s * 6, 8, s * 9, 14, 3, RED, 0.3)); piece(l, (q) => q.poly([[0, -2], [s * 12, -10], [s * 14, 0], [s * 11, 5]], (x, y) => shade(RED, 2.6 - y / 6 - Math.abs(x) / 14))); l.poly([[s * 5, -2], [s * 10, -5], [s * 10, 1]], RED[0]!); } piece(l, (q) => q.ball(0, 0, 4.4, 4.8, RED)); },
  // A carta fechada, com um nome no verso.
  remetente: (l) => { l.disc(0, 0, 15, hex('#ffb0c8', 60)); piece(l, (q) => { q.rect(-14, -9, 28, 19, PAPER[2]!); }); l.line(-13, -8, 0, 3, PAPER[0]!); l.line(13, -8, 0, 3, PAPER[0]!); for (const [x, w] of [[-10, 8], [2, 7]] as const) l.rect(x, 6, w, 1, PLUM[1]!); piece(l, (q) => q.fill(-6, -6, 6, 6, (x, y) => (heartIn(x, y, 5) ? shade(RED, 2.6 - (x + y) / 6) : null))); },
};
export const PARK_POSTERS: Record<string, PropSprite> = Object.fromEntries([
  ...Object.entries(SMALL).map(([id, draw]) => [id, set(112, 90, 46, 80, 6, (l, f) => draw(l, 'walk', f), 3)] as const),
  ['mesa_bolo', set(108, 52, 54, 42, 2, table, 3)], ['frasco_perfume', set(40, 48, 20, 34, 1, (l) => flask(l, 0, -14, 12, PINK), 4)],
]);

