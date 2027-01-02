import type { MageId } from '@bm/sim';
import { dedinho, plump } from './clasp.ts';
import { gear } from './company.ts';
import { BRASS, INK, IRON, LEATHER, SKIN, WOOD, piece, polar, set } from './foes.ts';
import { MAGE_ART } from './mages/index.ts';
import { FOOT_X, FOOT_Y, FRAME, layer as frame } from './parts.ts';
import { type Anim, type Dir, type Pose, pose } from './pose.ts';
import type { PropSprite } from './props.ts';
import { Img, type Ramp, hex, noise, ramp, seeded, tone } from './raster.ts';

/** A arte das cenas do Relógio Partido: a família da Dalva em três anos de um dia só, a Crona amarrada, os closes e os lugares. */
const TAU = Math.PI * 2, W = 760, H = 400;
export const CREAM = ramp('#a8946a', '#d8c69a', '#f4ead0', '#ffffff'), HAIR = ramp('#24140e', '#4a2c1a', '#7a4c2a', '#a87444'), FACE = ramp('#d89a7c', '#f0c0a0', '#fbdcc2', '#fff0e2'), DRESS = ramp('#5a1c22', '#94323a', '#cc5a54', '#f08a74');
export const BLUE = ramp('#16203a', '#26385e', '#3c588a', '#6484b4'), PLUM = ramp('#2a1430', '#4a2450', '#743c74', '#a8649c'), SLATE = ramp('#1c1e2a', '#343848', '#525868', '#7c8494'), MOSS = ramp('#1a2a20', '#2e4a38', '#4a6e54', '#7a9a78'), TIN = ramp('#3a3e4a', '#6a7080', '#a4acb8', '#e0e6ee');
export const shaded = (c: Ramp, x: number, y: number, wide: number, tall: number) => (px: number, py: number) => c[Math.max(0, Math.min(3, Math.round(2.4 - (px - x) / wide - (py - y) / tall)))]!;
/** Desenha com a origem deslocada: alguém no colo de alguém. */
export function within(l: Img, dx: number, dy: number, draw: () => void): void { const { ox, oy } = l; l.at(ox + Math.round(dx), oy + Math.round(dy)); draw(); l.at(ox, oy); }
/** Marmita de lata, com a alça. A âncora é a alça. */
function lunch(q: Img, x: number, y: number): void { q.rect(x - 6, y + 4, 13, 9, TIN[2]!); q.rect(x - 6, y + 4, 13, 2, TIN[3]!); q.rect(x - 6, y + 8, 13, 1, TIN[1]!); q.line(x - 4, y + 4, x - 3, y, TIN[1]!); q.line(x + 4, y + 4, x + 3, y, TIN[1]!); q.line(x - 3, y, x + 3, y, TIN[2]!); }

// ---- a Dalva. O vestido é o mesmo do primeiro dia; quem muda é ela.
const LEG = [7, 9.6, 12.4, 15.4], BODY = [11, 11.8, 12.8, 14], HEAD = [8.8, 8.7, 8.5, 8.3];
export type Girl = 'anda' | 'leva' | 'poe' | 'alcanca' | 'cima' | 'entrega' | 'reta' | 'pulso' | 'estende' | 'junta';
/** `age` de 0 (seis anos) a 3 (nove). A altura dela em pontos é `tall(age)`. */
export const tall = (age: number): number => LEG[age]! + BODY[age]! + 15.4;
export function girl(l: Img, age: number, act: Girl, f: number, gown: Ramp = DRESS, hair: Ramp = HAIR, shoe: Ramp = LEATHER): void {
  const walk = act === 'anda' || act === 'leva', p = (f / 6) * TAU, st = walk ? Math.sin(p) : 0, tip = act === 'alcanca' && age === 0 ? -2.4 : 0, b = (walk ? -Math.abs(Math.sin(p)) * 1.5 : 0) + tip, hip = -LEG[age]! + b, sh = hip - BODY[age]!, lean = act === 'poe' ? [3.4, 5, 1.6][f]! : act === 'entrega' || act === 'estende' ? [0, 2][f]! : walk ? 1 : 0, x = lean, r = HEAD[age]!, look = act === 'cima' || act === 'alcanca' ? -1.8 : act === 'reta' ? -0.6 : act === 'poe' || act === 'pulso' ? 1.6 : act === 'junta' ? 1 : 0;
  const far = act === 'leva' ? [x + 9, sh + 7] : act === 'poe' ? [x + [12, 13, 8][f]!, sh + [7, 10, 5][f]!] : act === 'entrega' || act === 'estende' ? [x + [6, 13][f]!, sh + [8, 5][f]!] : act === 'pulso' || act === 'junta' ? [x + 5, sh + 8] : [x + 6 - st * 3, sh + 10];
  const near = act === 'leva' ? [x + 10, sh + 8] : act === 'poe' ? [x + [13, 15, 8][f]!, sh + [8, 11, 7][f]!] : act === 'alcanca' ? [x + 14, sh - (age > 1 ? 9 : 14) - f] : act === 'entrega' || act === 'estende' ? [x + [7, 14][f]!, sh + [9, 6][f]!] : act === 'pulso' || act === 'junta' ? [x + 7, sh + 7] : [x - 6 + st * 3, sh + 10];
  for (const s of [-1, 1]) piece(l, (q) => { const fx = s * 2.6 + s * st * 5, lift = Math.max(0, s * Math.cos(p)) * (walk ? 2 : 0); q.limb(s * 2.4, hip + 1, fx, -3 - lift, 2.1, 1.9, FACE); q.limb(fx, -5 - lift, fx, -2 - lift, 2.2, 2.2, CREAM); q.rect(fx - 2, -2 - lift, 6, 3, shoe[1]!); if (shoe !== LEATHER) q.rect(fx, -2 - lift, 3, 1, shoe[3]!); });
  piece(l, (q) => { q.limb(x + 3, sh + 3, far[0]!, far[1]!, 2, 1.8, gown); q.ball(far[0]!, far[1]!, 1.9, 1.8, FACE); });
  const hem = sh + 15 - (age ? 0 : 0.6); piece(l, (q) => { q.poly([[x - 4.6, sh + 1], [x + 4.6, sh + 1], [x * 0.6 + 8 + st, hem], [x * 0.6 - 8 + st, hem]], shaded(gown, x, sh + 6, 7, 14)); q.line(x * 0.6 - 8 + st, hem - 1, x * 0.6 + 8 + st, hem - 1, CREAM[1]!); });
  if (act === 'leva' || (act === 'poe' && f < 2)) piece(l, (q) => { q.ball(near[0]! + 4, near[1]! - 2, 8, 2.8, CREAM, 0.2); q.ball(near[0]! + 4, near[1]! - 2.6, 4.6, 1.4, CREAM, -0.2); });
  if (act === 'entrega') piece(l, (q) => lunch(q, near[0]! + 1, near[1]!));
  for (const s of [-1, 1]) piece(l, (q) => q.lock(x + s * (r - 2), sh - 9, x + s * (r + 4), sh - 7 + st, x + s * (r + 2), sh + 1 + age * 2.2 + st, 3, hair, 0.3));
  piece(l, (q) => q.ball(x, sh - 7, r, r - 0.4, hair)); piece(l, (q) => q.ball(x + 1.6, sh - 5.6, r - 2.2, r - 2.3, FACE, 0.18));
  l.fill(x - 7, sh - 15, x + 9, sh - 7, (px, py) => (((px - x) / r) ** 2 + ((py - sh + 7) / (r - 0.4)) ** 2 < 1 && py < sh - 10.4 + Math.abs(((px - x + 40) % 5) - 2.5) * 0.7 + look * 0.3 ? hair[px < x ? 3 : 2]! : null));
  for (const e of [-0.6, 5]) { l.fill(x + e - 1, sh - 7.6 + look, x + e + 1, sh - 3.6 + look, (_x, py) => (py > sh - 5 + look ? hex('#5a3420') : INK)); l.rect(x + e - 1, sh - 7.4 + look, 1.4, 1.4, hex('#ffffff')); } for (const e of [-3, 6.4]) l.disc(x + e, sh - 2.6, 1.2, hex('#f49a90', 150));
  const calm = act === 'reta' || act === 'pulso'; l.rect(x + 1.2, sh - 1.4 + look * 0.5, calm ? 2 : 2.6, 1, hex('#a84a44')); if (!calm) l.set(x + 4, sh - 2 + look * 0.5, hex('#a84a44'));
  const from = act === 'alcanca' ? 4 : -3.6; piece(l, (q) => { q.limb(x + from, sh + 3, near[0]!, near[1]!, 2.1, 1.9, gown); q.ball(near[0]!, near[1]!, 2, 1.9, FACE); }); const wx = near[0]! * 0.78 + (x + from) * 0.22, wy = near[1]! * 0.78 + (sh + 3) * 0.22; l.rect(wx - 2, wy - 0.6, 4.4, 1.3, CREAM[3]!); l.line(wx, wy, wx - 2, wy + 5, CREAM[2]!);
}
/** Dormindo com o rosto na mesa. A âncora é a beirada da mesa. 0 e 1: respira. */
function asleep(l: Img, f: number): void {
  const u = f * -0.8; for (const d of [1, 0]) piece(l, (q) => { q.limb(5 + d, 14.6, -9 + d, 14.8, 2.3, 2, FACE); q.limb(-8 + d, 14.8, -12 + d, 14.8, 2.2, 2, CREAM); q.limb(-13 + d, 13.4, -14 + d, 15.4, 2, 1.8, LEATHER); }); // de joelhos, sentada nos calcanhares
  piece(l, (q) => q.poly([[-14, 12.6], [8, 12.6], [6, -5 + u], [0, -12 + u], [-9, -10 + u]], shaded(DRESS, -4, -4, 9, 14))); piece(l, (q) => { q.limb(-3, -5, 8, -3, 2.6, 2.4, DRESS); q.limb(8, -3, 22, -3, 2.4, 2, DRESS); q.ball(23, -3, 2.2, 1.9, FACE); });
  piece(l, (q) => q.lock(6, -11 + u, -2, -8, -4, 0, 3, HAIR, 0.3)); piece(l, (q) => q.ball(11, -10 + u, 8.4, 7.6, HAIR)); piece(l, (q) => q.ball(12.4, -7.4 + u, 6.2, 5, FACE, 0.16)); l.fill(4, -18, 20, -9, (x, y) => (((x - 11) / 8.4) ** 2 + ((y + 10 - u) / 7.6) ** 2 < 1 && y < -10.6 + u + Math.abs(((x + 40) % 5) - 2.5) * 0.7 ? HAIR[x < 10 ? 3 : 2]! : null)); piece(l, (q) => q.lock(18, -13 + u, 26, -11, 25, -4, 3, HAIR, 0.3));
  for (const x of [10, 15]) { l.line(x, -7 + u, x + 1.4, -6.4 + u, INK); l.line(x + 1.4, -6.4 + u, x + 3, -7 + u, INK); } l.rect(12.6, -4 + u, 1.8, 1, hex('#a84a44')); l.disc(8.4, -5 + u, 1.2, hex('#f49a90', 150)); l.line(18, -3, 16, 3, CREAM[3]!);
}

// ---- os adultos
export interface Look { coat: Ramp; legs: Ramp; hat: 'bone' | 'lenco' | 'viseira' | 'quepe' | 'nada'; /** O cabelo de quem não cobre a cabeça. */ hair?: Ramp; /** 0 sem barba, 1 bigode, 2 três anos de barba. */ beard: 0 | 1 | 2; skirt?: boolean }
export type V = readonly [number, number];
export interface Do { step?: number; ph?: number; bob?: number; lean?: number; bow?: number; near?: V; far?: V; /** Joelhos dobrados, de 0 a 1. */ squat?: number; shut?: boolean; /** O sorriso do perfume: largo, e igual em todo mundo. */ grin?: boolean; /** Sentado no chão, com os joelhos dobrados, ou ajoelhado. */ down?: 'senta' | 'ajoelha' }
export const NONATO: Look = { coat: BLUE, legs: SLATE, hat: 'bone', beard: 1 }, WORN: Look = { ...NONATO, beard: 2 }, IVONE: Look = { coat: PLUM, legs: SLATE, hat: 'lenco', beard: 0, skirt: true }, CLERK: Look = { coat: MOSS, legs: SLATE, hat: 'viseira', beard: 1 };
/** Adulto de lado, para a direita. As mãos são pontos a partir do ombro; `held` entra entre o corpo e o braço da frente. */
export function adult(l: Img, k: Look, d: Do, held?: (shoulder: V, head: V) => void): void {
  const { step = 0, ph = 0, lean = 0, bow = 0, squat = 0 } = d, hip = (d.down === 'senta' ? -5 : d.down ? -12 : -17) + (d.bob ?? 0) + squat * 7, sh = hip - 18 + squat * 2, x = lean, near = d.near ?? [-2 + step * 5, 15], far = d.far ?? [3 - step * 5, 15], hx = x + 1 + bow * 7, hy = sh - 7 + bow * 5;
  if (d.down === 'senta') for (const s of [-1, 1]) piece(l, (q) => { const kx = 10 + s, ky = -10 - s * 0.6, fx = 17 + s * 2.4; q.limb(1, hip + 1, kx, ky, 3.2, 2.7, k.legs); q.limb(kx, ky, fx - 1, -2.4, 2.7, 2.2, k.legs); q.limb(fx - 1, -1.4, fx + 3.6, -2, 2.1, 1.7, LEATHER); });
  else if (d.down) for (const s of [-1, 1]) piece(l, (q) => { const kx = 4 + s * 2; q.limb(s, hip, kx, -2.6, 3.1, 2.7, k.legs); q.limb(kx, -2.4, -8 + s, -2.2, 2.6, 2.2, k.legs); q.limb(-8 + s, -2.6, -10 + s, -0.6, 2, 1.7, LEATHER); });
  else for (const s of [-1, 1]) piece(l, (q) => { const fx = s * 2.6 + s * step * 8, lift = Math.max(0, s * Math.cos(ph)) * Math.abs(step) * 3, kx = (s * 1.6 + fx) / 2 + 1.4 + squat * 6; q.limb(s * 1.6, hip, kx, hip * 0.48 - lift, 3, 2.6, k.legs); q.limb(kx, hip * 0.48 - lift, fx, -2.4 - lift, 2.6, 2.3, k.legs); q.limb(fx - 0.6, -1.4 - lift, fx + 4, -1.2 - lift, 2.2, 1.7, LEATHER); });
  piece(l, (q) => { q.limb(x + 4, sh + 4, x + 4 + (far[0] - 1) * 0.55, sh + 4 + far[1] * 0.5, 2.8, 2.5, k.coat); q.limb(x + 4 + (far[0] - 1) * 0.55, sh + 4 + far[1] * 0.5, x + 4 + far[0], sh + 3 + far[1], 2.5, 2.2, k.coat); q.ball(x + 4 + far[0], sh + 3 + far[1], 2.4, 2.3, SKIN); });
  const skirt = d.down === 'senta' ? 3 : k.skirt ? 13 : 7; piece(l, (q) => { q.poly([[-9 - (k.skirt ? 1.5 : 0) + step, hip + skirt], [8 + (k.skirt ? 1.5 : 0) + step, hip + skirt], [x + 7.6, sh + 4], [x + 4, sh], [x - 5, sh], [x - 8, sh + 4]], shaded(k.coat, x, sh + 6, 7.4, 26)); if (k.skirt && !d.down) q.poly([[1 + step, hip + skirt - 2], [8.4 + step, hip + skirt - 2], [x + 7, sh + 9], [x + 1, sh + 9]], CREAM[1]!); else { q.rect(-8 + x * 0.3, hip - 1, 16, 2.4, LEATHER[1]!); q.rect(1 + x * 0.3, hip - 1.4, 3, 3, BRASS[2]!); } });
  if (k.skirt && d.down === 'senta') piece(l, (q) => { q.poly([[-7, 0], [-8, hip - 3], [2, hip - 6], [11, -13], [15, -10], [19, 0]], shaded(k.coat, 3, -6, 10, 14)); q.line(11, -12, 14, -1, k.coat[0]!); });
  if (k.hat === 'lenco') piece(l, (q) => q.ball(hx - 1, hy - 1, 7.6, 7.6, CREAM)); piece(l, (q) => q.ball(hx, hy, 6.2, 6.6, SKIN));
  if (k.beard === 2) piece(l, (q) => { q.poly([[hx - 4, hy + 1], [hx + 6.4, hy + 1.6], [hx + 6, hy + 7], [hx + 2, hy + 11], [hx - 3, hy + 7]], shaded(ramp('#2a1c18', '#4a3228', '#6e5244', '#a08a78'), hx, hy + 5, 6, 9)); }); if (k.beard) l.rect(hx + 1.4, hy + 2.6, 5.4, 1.8, ramp('#2a1c18', '#4a3228')[k.beard === 2 ? 1 : 0]!);
  if (d.shut) l.line(hx + 2, hy - 0.4, hx + 4.4, hy - 0.4, INK); else l.rect(hx + 2.4, hy - 1.4, 2, 2.4, INK); if (d.grin) { l.poly([[hx + 0.4, hy + 2.6], [hx + 6.4, hy + 2], [hx + 5.4, hy + 5.4], [hx + 2, hy + 5.6]], hex('#ffffff')); l.line(hx + 0.4, hy + 2.6, hx + 6.2, hy + 2, INK); l.disc(hx - 0.4, hy + 2, 1.7, hex('#ff7aa8', 200)); } else if (!k.beard) l.line(hx + 3, hy + 3.4, hx + 5, hy + 3.4, hex('#7a4030'));
  if (k.hat === 'bone') piece(l, (q) => { q.fill(hx - 8, hy - 11, hx + 8, hy - 1, (px, py) => (((px - hx + 0.5) / 7.4) ** 2 + ((py - hy + 2) / 7.6) ** 2 < 1 ? SLATE[px < hx ? 3 : 2]! : null)); q.rect(hx, hy - 3, 10, 2, SLATE[1]!); });
  if (k.hat === 'lenco') piece(l, (q) => { q.fill(hx - 8, hy - 9, hx + 7, hy + 5, (px, py) => (((px - hx + 1) / 7.8) ** 2 + ((py - hy + 1) / 8) ** 2 < 1 && (px < hx - 1.6 || py < hy - 3.2) ? CREAM[px < hx - 3 ? 2 : 1]! : null)); q.lock(hx - 7, hy + 3, hx - 11, hy + 5, hx - 11, hy + 9, 2.2, CREAM); });
  if (k.hat === 'nada') { const r = k.hair ?? HAIR; piece(l, (q) => { q.fill(hx - 8, hy - 9, hx + 7, hy + 3, (px, py) => (((px - hx + 0.8) / 7.2) ** 2 + ((py - hy + 1) / 7.8) ** 2 < 1 && (px < hx - 2.4 || py < hy - 3.6) ? r[px < hx - 2 ? 2 : 1]! : null)); }); }
  if (k.hat === 'quepe') piece(l, (q) => { q.fill(hx - 7, hy - 5, hx - 2, hy + 2, () => HAIR[1]!); q.poly([[hx - 7.4, hy - 3], [hx - 8.4, hy - 9], [hx + 8, hy - 11], [hx + 7, hy - 3.4]], shaded(k.coat, hx, hy - 7, 7, 8)); q.rect(hx - 7.4, hy - 4.6, 15, 1.8, k.legs[0]!); q.poly([[hx + 3, hy - 3], [hx + 11.4, hy - 1.6], [hx + 10.6, hy - 0.4], [hx + 3, hy - 1.6]], INK); q.disc(hx + 4.6, hy - 7, 1.7, BRASS[3]!); });
  if (k.hat === 'viseira') { l.fill(hx - 7, hy - 8, hx + 6, hy - 2, (px, py) => (((px - hx) / 6.6) ** 2 + ((py - hy) / 7) ** 2 < 1 ? HAIR[1]! : null)); piece(l, (q) => { q.rect(hx - 6.6, hy - 4, 13, 2, INK); q.poly([[hx + 3, hy - 4], [hx + 12, hy - 2], [hx + 11, hy - 0.4], [hx + 3, hy - 2]], hex('#4ad08a')); }); }
  held?.([x, sh], [hx, hy]);
  piece(l, (q) => { const ex = x - 4 + (near[0] + 2) * 0.5 - 1, ey = sh + 4 + near[1] * 0.5; q.limb(x - 4, sh + 4, ex, ey, 3, 2.7, k.coat); q.limb(ex, ey, x - 2 + near[0], sh + 3 + near[1], 2.7, 2.3, k.coat); }); piece(l, (q) => q.ball(x - 2 + near[0], sh + 3 + near[1], 2.6, 2.5, SKIN));
}
export const stroll = (f: number, amp = 1): Do => { const ph = (f / 6) * TAU; return { ph, step: Math.sin(ph) * amp, bob: -Math.abs(Math.sin(ph)) * 1.7 * amp, lean: 1 }; };
/** Manhã do primeiro dia: abaixa, sobe com ela, passa do ponto e assenta num braço só. */
function lift(l: Img, f: number): void {
  const d: Do = [{ squat: 1, lean: 5, near: [15, 10] as V, bow: 0.3 }, { squat: 0.6, lean: 3, near: [15, 6] as V, bow: 0.2 }, { lean: -2, near: [15, -4] as V, bob: -1 }, { lean: -3, near: [14, -10] as V, bob: -2 }, { lean: -2, near: [12, 4] as V }, { lean: -2, near: [12, 5] as V, bob: 1 }][f]!, at = [[17, 0], [16, -9], [14, -26], [13, -33], [12, -20], [12, -19]][f]!;
  adult(l, NONATO, { ...d, far: [-4, 14] }, () => within(l, at[0]!, at[1]!, () => girl(l, 0, f > 1 ? 'cima' : 'reta', 0)));
}
/** A Dalva de nove anos, dormindo no colo, peito com peito: a cabeça no ombro dele, o braço por cima, e as pernas compridas soltas. (x, y) é o ombro dele; `sway` balança o que pende. */
export function limp(l: Img, x: number, y: number, sway: number, fold = 0): void {
  for (const s of [1, 0]) piece(l, (q) => { const hx = x + 12 - s, kx = x + 16.4 + s * 2.6 + sway * 0.25 - fold * 2, ky = y + 23.5 - s - fold * 2, fx = kx - 3.4 + sway + fold * 9, fy = y + 30.5 - s - fold * 6; q.limb(hx, y + 18, kx, ky, 3, 2.6, FACE); q.limb(kx, ky, fx, fy, 2.4, 2, FACE); q.limb(kx + (fx - kx) * 0.55, ky + (fy - ky) * 0.55, fx, fy, 2.3, 2.2, CREAM); q.limb(fx - 0.6, fy + 0.8, fx + 1.6 + fold, fy + 3.4 - fold * 2, 2.1, 1.5, LEATHER); });
  piece(l, (q) => q.poly([[x + 4, y + 3], [x + 11, y + 1], [x + 17, y + 6], [x + 19, y + 16], [x + 17, y + 23], [x + 6, y + 23], [x + 4, y + 14]], shaded(DRESS, x + 11, y + 10, 8, 15)));
  x += 3.4; y += 2.6; // a cabeça escorrega do ombro, e o rosto dele fica à vista
  piece(l, (q) => q.lock(x + 15, y - 7, x + 21, y - 4, x + 20 + sway * 0.5, y + 7, 3, HAIR, 0.3));
  piece(l, (q) => q.ball(x + 9.5, y - 5.5, 8.2, 7.8, HAIR)); piece(l, (q) => q.ball(x + 7.6, y - 3, 5.6, 5, FACE, 0.16));
  l.fill(x, y - 14, x + 18, y - 3, (px, py) => (((px - x - 9.5) / 8.2) ** 2 + ((py - y + 5.5) / 7.8) ** 2 < 1 && py < y - 6.6 + (px - x - 7) * 0.22 + Math.abs(((px + 40) % 5) - 2.5) * 0.6 ? HAIR[px < x + 9 ? 3 : 2]! : null));
  for (const [ex, ey] of [[4, -3.4], [8.8, -2.4]] as const) { l.line(x + ex, y + ey, x + ex + 1.4, y + ey + 0.9, INK); l.line(x + ex + 1.4, y + ey + 0.9, x + ex + 3, y + ey + 0.5, INK); } l.rect(x + 6.6, y + 0.4, 1.8, 1, hex('#a84a44')); for (const [ex, ey] of [[3.6, -0.8], [11.4, 0.4]] as const) l.disc(x + ex, y + ey, 1.2, hex('#f49a90', 170));
}
/** A mão dele nas costas dela, e o braço dela por cima do ombro dele. */
function clasped(l: Img, x: number, y: number, sway: number): void {
  piece(l, (q) => { q.limb(x + 17, y + 9, x + 13, y + 10, 2.4, 2, SKIN); });
  piece(l, (q) => { q.limb(x + 5, y + 4, x - 5, y + 2, 2.4, 2.2, DRESS); q.limb(x - 5, y + 2, x - 8.4 + sway * 0.3, y + 10, 2.2, 1.9, DRESS); q.ball(x - 8.6 + sway * 0.4, y + 12, 2, 2, FACE); });
}
/** 0 e 1: passa um braço só por baixo dela e puxa. 2: se endireita e olha. 3: abaixa e pega com os dois. 4: fica de pé. 5: para e encosta o rosto. */
function heft(l: Img, f: number): void {
  const d: Do[] = [{ squat: 0.5, lean: 6, near: [21, 17], far: [-5, 13], bow: 0.5 }, { squat: 0.3, lean: 3, near: [21, 13], far: [-8, 9], bow: 0.4, bob: -1 }, { lean: 1, near: [10, 9], far: [6, 13], bow: 0.7 }, { squat: 0.9, lean: 5, near: [17, 17], far: [13, 8] }, { lean: -4, near: [18, 18], far: [13, 8], bob: 1, bow: -0.3 }, { lean: -3, near: [18, 18], far: [13, 8], bow: 0.12, shut: true }]; let at: V = [0, 0];
  adult(l, WORN, d[f]!, f > 2 ? (sh) => { at = sh; limp(l, sh[0], sh[1], 0, f === 3 ? 1 : 0); } : undefined); if (f > 2) clasped(l, at[0], at[1], 0);
}
const carry = (l: Img, f: number): void => { const sway = -Math.sin((f / 6) * TAU - 0.7) * 2; let at: V = [0, 0]; adult(l, WORN, { ...stroll(f, 0.62), lean: -3, near: [18, 18], far: [13, 8], bow: -0.2 }, (sh) => { at = sh; limp(l, sh[0], sh[1], sway); }); clasped(l, at[0], at[1], sway); };
export const shoes = (q: Img, x: number, y: number): void => { for (const k of [0, 6]) { q.limb(x + k - 2, y, x + k + 3, y + 0.4, 2, 1.7, LEATHER); q.ball(x + k - 2, y - 1.4, 2, 2, LEATHER); q.set(x + k + 0.6, y - 1.6, DRESS[3]!); } };
/** Fila de gente da fábrica, cada um com o seu casaco e os mesmos três anos na barba. */
export const CREW: readonly Look[] = [{ coat: LEATHER, legs: SLATE, hat: 'bone', beard: 2 }, { coat: MOSS, legs: BLUE, hat: 'lenco', beard: 0, skirt: true }, { coat: SLATE, legs: BLUE, hat: 'bone', beard: 0 }];

// ---- os magos da cena
const NIGHT = ramp('#0c1230', '#1a2657', '#2b3f86', '#4f6fc4'), BOOT = ramp('#0e0d18', '#1f1c2e', '#36314c', '#5a5478');
/** Um mago em tamanho de cartaz, na pose que a cena pede. Cada item é o gesto de base com o que muda nele. */
export type Act = Partial<Pose> & { from?: Anim };
export function mage(id: MageId, dir: Dir, list: readonly Act[], over?: (l: Img, f: number) => void, /** Pontos a mais na frente, para o cajado esticado. */ room = 0): PropSprite {
  return { ax: 34 * 3, ay: 80 * 3, frames: list.map(({ from = 'idle', f = 0, ...a }, i) => { const l = room ? new Img(FRAME + room, FRAME, 3).at(FOOT_X, FOOT_Y) : frame(3); l.dith = 0; MAGE_ART[id](l, dir, { ...pose(from, f), ...(from === 'idle' && { bob: 0, up: 0, nod: 0 }), acting: true, ...((id === 'necromante' || id === 'voltaire') && { fingers: ['solta', 'solta'] as const }), ...a }); over?.(l, i); const cut = new Img(76 + room, 88, 3); cut.blit(l, (34 - FOOT_X) * 3, (80 - FOOT_Y) * 3); return cut; }) };
}
export const crona = (dir: Dir, list: readonly Act[], over?: (l: Img, f: number) => void): PropSprite => mage('cronos', dir, list.map((a) => ({ bare: true, ...a })), over);
export const steps = (o: Act = {}): Act[] => Array.from({ length: 8 }, (_, f) => ({ from: 'walk', f, ...o }));
/** O braço que a corda levanta: passa pela frente do cabelo, com o nó no pulso. */
function hoisted(l: Img, [x, y]: V): void {
  piece(l, (q) => q.limb(-6, -21, x + 1, y + 6, 3, 3.6, ROBE)); piece(l, (q) => q.ball(x, y, 2.3, 2.3, FACE)); l.rect(x - 2, y + 3, 6, 1.4, GOLD[2]!); piece(l, (q) => q.rect(x - 2.4, y + 0.8, 5, 2, ROPE[2]!));
}
/** De joelhos, de lado, sentado sobre os calcanhares, à japonesa: a túnica cobre as pernas, a sola aparece atrás e o cajado descansa no chão, na frente dele. */
function seiza(l: Img): void {
  l.d.fill(0, Math.round((l.oy - 9) * l.s) * l.w * 4); // as pernas de pé, que a túnica substitui
  piece(l, (q) => q.poly([[-15, -9.4], [-5, -13], [-5, 1], [-20, 1], [-18, -3]], shaded(ramp('#070a1c', '#0f1536', '#1b2454', '#2f3e80'), -10, -4, 8, 12)));
  piece(l, (q) => { q.limb(-9, -2, -14, -1.8, 2.4, 2.1, BOOT); q.limb(-14, -2.4, -15.4, -0.6, 1.8, 1.6, SLATE); });
  piece(l, (q) => { q.limb(-7, -2.6, 16, -2.2, 3.8, 3.4, NIGHT, -0.25); q.rect(-9, 0.4, 26, 0.8, GOLD[1]!); }); // as canelas, por baixo
  piece(l, (q) => { q.limb(-4.6, -9.4, 14.6, -6.6, 6, 5, NIGHT, 0.1); q.limb(-4, -14, 0, -10, 5.4, 6, NIGHT); }); l.line(-7, -4.6, 12, -2.8, NIGHT[0]!); l.line(2, -7.4, 10, -6, NIGHT[1]!); l.line(-6.6, -14, 3.6, -14, BRASS[1]!, 2); l.disc(2.6, -14, 1.7, GOLD[2]!);
  piece(l, (q) => { q.limb(1.6, -22.6, -0.4, -17.6, 3, 2.7, NIGHT); q.limb(-0.4, -17.6, 6, -13.6, 2.7, 2.3, NIGHT); }); piece(l, (q) => { q.ball(8.4, -12.8, 2.7, 2.1, SLATE); for (const d of [0, 1.7]) q.limb(9, -12.6 + d, 12, -11.4 + d, 1.1, 0.8, SLATE); });
  piece(l, (q) => q.limb(-20, 5, 24, 5, 1.2, 1.2, LEATHER, 0.3)); piece(l, (q) => { q.limb(23, 5, 29, 2, 1.2, 1, BRASS); q.limb(23, 5, 29, 7, 1.2, 1, BRASS); q.limb(29, 2, 34, 3.6, 1, 0.6, BRASS); q.limb(29, 7, 34, 6, 1, 0.6, BRASS); }); l.disc(29.6, 4.6, 2.2, hex('#ffe95e')); l.disc(29.6, 4.6, 1.2, hex('#fffde0'));
}
const pot = (l: Img, x: number, y: number, tilt: number): void => piece(l, (q) => { q.ball(x, y, 5, 4.2, CREAM); q.limb(x + 4, y, x + 9, y - 3 + tilt * 5, 1.6, 1.1, CREAM); q.ball(x, y - 4, 2.6, 1.4, CREAM); q.set(x, y - 6, BRASS[2]!); q.rect(x - 4, y - 0.6, 8, 1, hex('#7437c4')); });
export const mug = (l: Img, x: number, y: number): void => piece(l, (q) => { q.poly([[x - 3, y - 3], [x + 4, y - 3], [x + 3, y + 2], [x - 2, y + 2]], CREAM[2]!); q.rect(x + 4, y - 2, 2, 2, CREAM[1]!); q.rect(x - 5, y + 2, 11, 1.4, CREAM[1]!); });

// ---- closes
const ROBE = ramp('#1c1038', '#2e1c5a', '#4a3080', '#6a4aa8'), GOLD = ramp('#7a5716', '#bd8c2c', '#f0c552', '#fff3b0'), ROPE = ramp('#4a3418', '#7a5a2c', '#b08a4c', '#dcc088');
/** Manga dela, entre dois pontos: `x` cresce do punho para o cotovelo. */
function cuff(l: Img, mouth: number, half: number): void { piece(l, (q) => { q.poly([[mouth, -half * 0.72], [mouth + 130, -half * 1.2], [mouth + 130, half * 1.5], [mouth - 3, half]], (px, py) => { const v = (py + (px - mouth) * 0.03) / half, fold = Math.abs(v - 0.2 - Math.sin(px / 24) * 0.12) < 0.05 || Math.abs(v + 0.32) < 0.035; return ROBE[fold ? 0 : v < -0.4 ? 3 : v < 0.4 ? 2 : 1]!; }); q.poly([[mouth - 3, -half * 0.76], [mouth + 4, -half * 0.74], [mouth + 2, half], [mouth - 6, half * 1.04]], (_x, y) => GOLD[y < -4 ? 3 : y < 7 ? 2 : 1]!); }, hex('#0e0a20')); }
/** O braço dela, vindo da direita, com a mão mole de quem não está puxando nada. 0: a manga cobre o pulso. 1: escorrega. 2: o nó aparece. */
function wrist(l: Img, f: number): void {
  const m = [24, 40, 58][f]!; plump(l, [[92, 4, 10], [40, 1, 7.6], [24, 0, 7]]); plump(l, [[26, 0, 6.8], [14, 1, 10.6], [3, 3, 10.4]]);
  for (const [a, b, c, d, r] of [[-3, -3, -15, -1, 3.8], [-4, 2, -18, 7, 4], [-3, 7, -15, 14, 3.8], [0, 11, -8, 19, 3.4]] as const) dedinho(l, [[a, b], [(a + c) / 2 - 2, (b + d) / 2 - 1.4], [c, d], [c + 3, d + 5]], r); dedinho(l, [[12, -6], [2, -11], [-6, -8]], 3.8);
  if (f) { l.fill(23, -8, 42, 9, (x, y) => (Math.abs(y) < 7.6 && (Math.round(x + y * 0.4) % 7 === 0) ? hex('#e08a86', 110) : null)); for (const x of [27, 32, 37]) piece(l, (q) => { for (let t = -1; t <= 1; t += 0.06) q.disc(x + (1 - t * t) * 2, t * 8.4, 2.5, ROPE[(Math.round(t * 16) + 40) % 4 < 2 ? 2 : 3]!); }, hex('#2a1a0a')); piece(l, (q) => { q.ball(33, -8.6, 6.6, 5, ROPE); q.lock(36, -6, 44, 2, 41, 14, 2.2, ROPE); }, hex('#2a1a0a')); }
  cuff(l, m, 17);
}
/** Mão dela que segura algo pela beirada, vinda da direita: os dedos atrás e, na folha `_dedos`, o polegar na frente. */
function pinch(l: Img, front: boolean): void {
  if (front) { plump(l, [[24, -2, 8], [13, -8, 6], [2, -9.6, 4.6], [-6, -8, 4]], true); return; }
  plump(l, [[92, 8, 10], [52, 6, 7.4], [40, 5, 7]]); for (const [y, x] of [[-9, -16], [-2, -20], [5, -19], [12, -13]] as const) dedinho(l, [[20, y * 0.7 + 4], [2, y], [x, y + 1]], 4); plump(l, [[42, 5, 6.8], [30, 5, 11], [20, 4, 12]]); cuff(l, 52, 17);
}
/** Mão dela fechada numa haste em pé, vinda da direita: a palma atrás e, na folha `_dedos`, os quatro dedos que dão a volta por cima. A haste passa em x = 0. */
function fisted(l: Img, front: boolean): void {
  if (front) { for (const [i, y] of [-15, -5.6, 3.8, 12.6].entries()) dedinho(l, [[17, y + 1], [4, y - 0.6], [[-9, -11, -10.4, -7.6][i]!, y + 1.6]], [5, 5.2, 5, 4.4][i]!); return; }
  plump(l, [[96, 6, 10], [58, 4, 7.6], [44, 3, 7.4]]); dedinho(l, [[24, -14], [8, -22], [-6, -23]], 4.6); plump(l, [[44, 3, 7.4], [30, 1, 13], [16, 0, 15.6]]); cuff(l, 56, 17);
}
/** Xícara vista de cima e de lado. O chá baixa de 0 (cheia) a 3 (vazia, com a borra no fundo). */
function cup(l: Img, f: number): void {
  piece(l, (q) => { q.ball(0, 20, 44, 9, CREAM, 0.05); q.ball(0, 18, 26, 5, CREAM, -0.25); }); piece(l, (q) => { q.ring(31, 0, 11, 4, CREAM[1]!); }); piece(l, (q) => q.fill(-28, -14, 28, 20, (x, y) => { const w = y < -8 ? 28 : 28 * Math.sqrt(Math.max(0, 1 - ((y + 8) / 29) ** 2)); return Math.abs(x) > w ? null : tone(CREAM, 0.86 - (x + 28) / 90 - (y + 14) / 90 + (y > -3 && y < 0 ? -0.4 : 0), x, y, 0); }));
  piece(l, (q) => q.fill(-28, -22, 28, -6, (x, y) => ((x / 28) ** 2 + ((y + 14) / 7.6) ** 2 <= 1 ? CREAM[y < -15 ? 1 : 2]! : null))); const r = [25, 21, 15, 7][f]!, dy = [0, 1.6, 3.2, 4][f]!; l.fill(-28, -22, 28, -6, (x, y) => ((x / 26) ** 2 + ((y + 14) / 6.8) ** 2 <= 1 && (x / r) ** 2 + ((y + 14 - dy) / (r * 0.25)) ** 2 <= 1 ? (f === 3 ? hex('#6a3a20') : hex(y < -14 ? '#8a4a24' : '#b8682e')) : null)); if (f < 3) l.line(-r * 0.6, -15 + dy, -r * 0.1, -16 + dy, hex('#ffd8a0'));
}
function stool(l: Img): void { piece(l, (q) => { for (const s of [-1, 1]) q.limb(s * 7, -9, s * 9, -1, 1.6, 1.5, WOOD); q.rect(-10, -12, 21, 3, WOOD[2]!); q.rect(-10, -12, 21, 1, WOOD[3]!); }); }
/** Um pé de criança que já não cabe: a ponta do sapato aberta, com os dedos para fora. */
function toes(l: Img): void { plump(l, [[-8, -70, 10], [-8, -44, 9], [-9, -16, 8], [-6, -10, 9]]); piece(l, (q) => q.poly([[-20, -36], [4, -36], [3, -20], [-19, -20]], CREAM[2]!)); for (let i = 0; i < 4; i++) plump(l, [[22, -6 + i * 0.6, 4.4], [28 + [3, 3, 2, 0][i]!, -8 + i * 2.8, [4.4, 3.8, 3.4, 3][i]!]], true); piece(l, (q) => { q.poly([[-22, 2], [-22, -16], [-8, -19], [6, -13], [24, -10], [25, -5], [22, 2]], shaded(LEATHER, 0, -8, 24, 12)); q.rect(-23, 1, 50, 4, LEATHER[0]!); q.line(-8, -12, 6, -8, LEATHER[3]!); }); }

export const CLOCK_POSTERS: Record<string, PropSprite> = {
  dalva_dorme: set(56, 44, 22, 24, 2, asleep, 3), nonato_ergue: set(64, 84, 22, 76, 6, lift, 3), nonato_tenta: set(64, 76, 22, 68, 6, heft, 3), nonato_colo: set(64, 76, 22, 68, 6, carry, 3),
  nonato_anda: set(56, 64, 24, 56, 6, (l, f) => adult(l, NONATO, stroll(f)), 3), nonato_volta: set(56, 64, 24, 56, 6, (l, f) => adult(l, WORN, stroll(f)), 3), ivone_anda: set(56, 64, 24, 56, 6, (l, f) => adult(l, IVONE, stroll(f)), 3),
  /** 0 em pé, 1 e 2 se curva até a testa da menina. */
  ivone_beija: set(56, 64, 24, 56, 3, (l, f) => adult(l, IVONE, [{}, { bow: 0.7, lean: 4, near: [11, 11] as V }, { bow: 1.1, lean: 7, squat: 0.3, near: [12, 11] as V }][f]!), 3),
  /** 0 abaixa, 1 pega, 2 de pé com os sapatos na mão, 3 os aperta no peito. */
  ivone_sapatos: set(56, 64, 24, 56, 4, (l, f) => adult(l, IVONE, [{ squat: 0.9, lean: 5, bow: 0.6, near: [13, 19] as V, far: [12, 18] as V }, { squat: 0.7, lean: 4, bow: 0.5, near: [13, 15] as V, far: [12, 14] as V }, { bow: 0.5, near: [12, 9] as V, far: [10, 8] as V }, { bow: 0.7, near: [9, 5] as V, far: [8, 4] as V, shut: true }][f]!, ([x, y]) => { if (f) piece(l, (q) => shoes(q, x + [0, 10, 9, 5][f]!, y + [0, 15, 9, 5][f]!)); }), 3),
  /** Os dois lendo o caderno, sentados à mesma mesa: 0 e 1 leem, 2 ele ri, 3 ela enxuga o rosto. */
  casal_le: set(104, 60, 52, 52, 4, (l, f) => {
    within(l, -18, 0, () => adult(l, WORN, { squat: 0.9, bow: f === 2 ? -0.2 : 0.4, near: [13, 8], far: [12, 7], shut: f === 2, bob: f === 2 ? -1 : 0 }));
    const { ox, oy } = l, m = new Img(104, 60, 3).at(34, oy); m.dith = 0; adult(m, IVONE, { squat: 0.9, bow: 0.4, near: f === 3 ? [7, -7] : [13, 8], far: [12, 7], shut: f === 3 }); l.at(0, 0); l.blit(m, 0, 0, true); l.at(ox, oy);
    piece(l, (q) => { q.poly([[-11, -21], [0, -19], [11, -21], [11, -13], [0, -11], [-11, -13]], CREAM[3]!); q.line(0, -19, 0, -11, CREAM[0]!); for (const y of [-18, -15.6]) { q.line(-9, y - 1, -2, y + 0.4, CREAM[1]!); q.line(2, y + 0.4, 9, y - 1, CREAM[1]!); } });
  }, 3),
  /** 0 e 1 empurra o ponteiro com um dedo, 2 anota, 3 vira o rosto, assustado. */
  apontador: set(64, 72, 26, 60, 4, (l, f) => adult(l, CLERK, [{ near: [15, -12] as V, lean: 1 }, { near: [18, -11] as V, lean: 3 }, { near: [9, 6] as V, far: [10, 8] as V, bow: 0.3 }, { near: [4, 2] as V, far: [8, -4] as V, lean: -4 }][f]!, ([x, y]) => { if (f === 2) piece(l, (q) => q.poly([[x + 5, y + 6], [x + 14, y + 4], [x + 15, y + 12], [x + 6, y + 14]], CREAM[2]!)); }), 3),
  /** Andando com os sapatinhos no peito. */ ivone_leva: set(56, 64, 24, 56, 6, (l, f) => adult(l, IVONE, { ...stroll(f, 0.7), near: [9, 6], far: [8, 5], bow: 0.4 }, ([x, y]) => piece(l, (q) => shoes(q, x + 6, y + 6))), 3),
  /** O pai da loja: entra com os sapatinhos apertados no peito e sai de mãos vazias, sorrindo. */
  pai_loja: set(56, 64, 24, 56, 6, (l, f) => adult(l, CREW[0]!, { ...stroll(f, 0.7), near: [9, 6], far: [8, 5], bow: 0.35 }, ([x, y]) => piece(l, (q) => shoes(q, x + 6, y + 6))), 3),
  pai_sai: set(56, 64, 24, 56, 6, (l, f) => { const d = stroll(f, 1.1); adult(l, CREW[0]!, d, (_, [x, y]) => { l.poly([[x, y + 3.4], [x + 6, y + 3], [x + 5, y + 6], [x + 1.6, y + 6]], hex('#ffffff')); l.disc(x - 0.6, y + 2, 1.6, hex('#ff7aa8', 190)); }); }, 3),
  ...Object.fromEntries(([[1, BLUE, ramp('#6a4a1c', '#a87c34', '#dcb45c', '#f8e0a0')], [2, MOSS, ramp('#0c0a12', '#1e1a28', '#342e42', '#544c66')], [0, PLUM, ramp('#4a1c0e', '#8a3a1c', '#c4602c', '#f0945a')]] as const).map(([age, gown, hair], i) => [`fila_${i}`, set(56, 64, 26, 58, 2, (l, f) => { girl(l, age, f ? 'cima' : 'reta', 0, gown, hair); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) l.disc(s * 2.6 + 3.6 - q * 0.2, -2.2 + q * 0.9, 0.9, FACE[q ? 1 : 2]!); }, 3)])),
  apontador_anda: set(56, 64, 24, 56, 6, (l, f) => adult(l, CLERK, { ...stroll(f, 1.3), lean: 5, near: [10, 4], far: [8, 6] }), 3),
  ...Object.fromEntries(CREW.map((k, i) => [`turno_${i}`, set(56, 64, 24, 56, 6, (l, f) => adult(l, k, stroll(f)), 3)])),
  /** De costas, servindo o chá: 0 parada, 1 a 3 inclina o bule. */
  crona_costas: crona('rear', [{}, { up: 6 }, { up: 13, nod: 1 }, { up: 13, reach: 1, nod: 2 }]),
  /** Braço da corda, de 0 (caído) a 5 (esticado acima da cabeça, com o corpo pendurado). */
  crona_corda: crona('front', [0, 5, 11, 4, 2, 0].map((free, i) => ({ free, bob: i > 3 ? -1 : 0, nod: i > 3 ? 2 : 0, f: i > 3 ? 1 : 0, sad: i > 2, ...(i > 2 && { bare: 'uma' as const }) })), (l, f) => { if (f > 2) hoisted(l, [[-18, -36], [-17, -47], [-14, -57]][f - 3] as unknown as V); }),
  /** De frente, com a xícara: 0 e 1 segura, 2 leva à boca, 3 bebe, 4 olha para dentro, 5 faz careta. */
  crona_cha: crona('front', [{ up: 6, reach: -6 }, { up: 6.6, reach: -6, f: 2 }, { up: 12, reach: -12, nod: 1 }, { up: 14, reach: -15, nod: -1, f: 4 }, { up: 9, reach: -9, nod: 2 }, { up: 8, reach: -8, nod: -1, sad: true, lean: -1 }], (l, f) => mug(l, [11, 11, 8, 6, 10, 10][f]!, [-21, -21, -26, -28, -24, -23][f]!)),
  /** Segura o próprio pulso contra o peito: 0 a 2. */
  crona_pulso: crona('front', [{ free: 6 }, { free: 9, up: 5, reach: -14, nod: 1 }, { free: 9, up: 8, reach: -18, nod: 2, sad: true }]),
  /** Estende a mão: 0 junto do corpo, 1 no meio, 2 esticada, 3 as duas para baixo, com força. */
  crona_mao: crona('side', [{ up: 2 }, { up: 6, reach: 2 }, { up: 8, reach: 5, lean: 1 }, { up: 0, reach: 6, lean: 4, nod: 2, bob: 2 }]),
  /** De lado, sem o cajado: 0 e 1 respira, 2 olha para baixo, 3 olha para cima, 4 mostra algo que tem na mão, 5 se encolhe. */
  crona_lado: crona('side', [{}, { bob: 1, f: 2 }, { nod: 2.6, sad: true }, { nod: -2.4 }, { up: 7, reach: 1, nod: 1 }, { lean: -3, nod: 1, free: 6, up: 5, reach: -6, sad: true }]),
  crona_anda: crona('side', steps()),
  /** De costas para quem vê: 0 e 1. */ crona_tras: crona('up', [{}, { bob: 1, f: 2 }]),
  /** 0 e 1 respira, 2 olha para baixo, 3 olha para cima, 4 estende a mão livre, 5 inclina a cabeça para ouvir. */
  necro_lado: mage('necromante', 'side', [{}, { bob: 1, f: 2 }, { nod: 3 }, { nod: -2.4 }, { free: 9, lean: 2 }, { nod: 1.4, lean: 2 }].map((a) => ({ reach: 6, ...a }))),
  necro_anda: mage('necromante', 'side', steps()), necro_tras: mage('necromante', 'up', [{}, { bob: 1, f: 2 }]), /** 0 e 1 respira, 2 olha para baixo, 3 levanta a mão livre, 4 olha para a mão. */ necro_frente: mage('necromante', 'front', [{}, { bob: 1, f: 2 }, { nod: 3 }, { free: 14 }, { free: 13, nod: 2.6 }]),
  /** 0 e 1 respira, 2 olha para baixo, 3 avança para acusar, 4 estende a mão, 5 recua, 6 se abaixa. */
  volt_lado: mage('voltaire', 'side', [{}, { bob: 1, f: 2 }, { nod: 3 }, { lean: 5, reach: 9, up: 3, free: 6, nod: -1 }, { free: 10, lean: 3 }, { lean: -4, nod: 1, free: 3 }, { bob: 5, lean: 4, nod: 2, free: 6 }].map((a) => ({ reach: 6, ...a }))),
  volt_anda: mage('voltaire', 'side', steps()), /** 0 e 1 respira, 2 olha para baixo, 3 mostra a mão, 4 avança para acusar, 5 recua. */ volt_frente: mage('voltaire', 'front', [{}, { bob: 1, f: 2 }, { nod: 3 }, { free: 14, nod: 1.6 }, { lean: 5, up: 5, free: 9, nod: -1 }, { lean: -3, nod: 2, bob: 1 }]),
  /** Um dedo na frente da boca. */
  volt_psiu: mage('voltaire', 'down', [{ still: true, nod: 1 }], (l) => { piece(l, (q) => { q.limb(-7, -30, -12, -22, 2.6, 2.6, BLUE); q.limb(-12, -22, -3, -34, 2.6, 2.4, BLUE); }); piece(l, (q) => { q.ball(-2, -36, 2.6, 2.4, SLATE); q.limb(-1.4, -37, -0.6, -42, 1.2, 1.1, SLATE); }); }),
  volt_tras: mage('voltaire', 'up', [{}, { bob: 1, f: 2 }]),
  /** Sentado à japonesa, de lado: 0 e 1 respira, 2 ergue o rosto para quem está em pé. */
volt_senta: mage('voltaire', 'side', [{}, { bob: 5.6, nod: 1.4 }, { nod: -2.4 }].map((a) => ({ bare: true, still: true, bob: 5, up: -2, reach: -4, free: -2, ...a })), seiza),
  /** De frente, com a mão livre para a esquerda: 0 caída, 1 no meio, 2 levantada, olhando para ela, 3 levantada, olhando para a frente. */
  necro_pega: mage('necromante', 'down', [{ nod: 2 }, { free: 7, nod: 3 }, { free: 14, nod: 3 }, { free: 14 }]), volt_linha: mage('voltaire', 'down', [{ nod: 3 }, { free: 7, nod: 3 }, { free: 14, nod: 3 }, { free: 14 }].map((a) => ({ still: true, ...a }))),
  bule: set(32, 24, 14, 16, 2, (l, f) => pot(l, 0, 0, f), 3), xicarinha: set(20, 14, 10, 9, 1, (l) => mug(l, 0, 0), 3), banquinho: set(28, 18, 14, 15, 1, stool, 3), sapatinhos: set(40, 24, 18, 20, 1, (l) => { for (const [x, y] of [[-6, -2], [3, 0]] as const) piece(l, (q) => { q.poly([[x - 5, y], [x - 5, y - 9], [x + 1, y - 9], [x + 2, y - 5], [x + 9, y - 3], [x + 9, y]], shaded(LEATHER, x, y - 5, 8, 8)); q.rect(x - 6, y, 16, 1.6, LEATHER[0]!); q.line(x + 1, y - 6, x + 4, y - 4.6, DRESS[3]!); q.ball(x - 2, y - 9, 3, 1, LEATHER, -0.6); }); }, 3), marmita: set(24, 20, 12, 5, 1, (l) => piece(l, (q) => lunch(q, 0, 0)), 3),
  prato: set(28, 12, 14, 7, 1, (l) => piece(l, (q) => { q.ball(0, 0, 11, 3.8, CREAM, 0.2); q.ball(0, -0.6, 6.6, 2, CREAM, -0.2); }), 3),
  punho_crona: set(160, 64, 30, 32, 1, (l) => fisted(l, false), 3), punho_crona_dedos: set(60, 64, 30, 32, 1, (l) => fisted(l, true), 3), pulso_crona: set(180, 64, 30, 30, 3, wrist, 3), mao_crona: set(160, 60, 30, 26, 1, (l) => pinch(l, false), 3), mao_crona_dedos: set(60, 40, 20, 20, 1, (l) => pinch(l, true), 3), xicara: set(108, 64, 50, 30, 4, cup, 3), pe_apertado: set(80, 72, 34, 62, 1, toes, 3),
};
for (const age of [0, 1, 2, 3]) for (const [act, n] of [['anda', 6], ['leva', 6], ['poe', 3], ['alcanca', 2], ['cima', 1], ['entrega', 2], ['reta', 1], ['pulso', 1]] as const) if (age === 0 || age === 3 || act === 'leva' || act === 'poe') CLOCK_POSTERS[`dalva_${age}_${act}`] = set(68, 64, 26, 58, n, (l, f) => girl(l, age, act, f), 3);

// ---- os lugares
const layer = (): Img => new Img(W, H);
const each = (l: Img, fn: Parameters<Img['fill']>[4]): void => l.fill(0, 0, W - 1, H - 1, fn);
const COPPER = ramp('#33150e', '#6b2e1a', '#a8522a', '#d98548', '#ffc488');
/** A cozinha da Dalva: a janela, a mesa vazia, o armário dos pratos, a porta com as marcas de altura. Pratos, vela e ponteiros são da cena. */
function kitchen(): Img {
  const l = layer(), n = noise(91), wall = ramp('#2a1a1c', '#4a302e', '#6e4c42', '#92705a', '#b89478'), wood = ramp('#1e1210', '#3a241c', '#5e3e2a', '#86603e', '#b48a5c'), lin = ramp('#7a6a68', '#a89a90', '#d8ccb8', '#f4ead0');
  each(l, (x, y) => tone(wall, 0.34 + 0.4 * Math.max(0, 1 - Math.hypot((x - 330) * 0.7, y - 130) / 300) + (n(x / 30, y / 30) - 0.5) * 0.12 - (x % 38 < 1 ? 0.06 : 0) + (y > 236 && y < 240 ? 0.2 : 0) - (y > 240 ? 0.1 : 0), x, y, 0.5));
  l.rect(60, 70, 112, 104, wood[1]!); l.rect(66, 76, 100, 92, hex('#e8c890')); l.rect(113, 76, 5, 92, wood[2]!); l.rect(66, 120, 100, 4, wood[2]!); l.rect(54, 174, 124, 6, wood[4]!); // a luz da janela a cena tinge
  l.rect(206, 118, 96, 7, wood[4]!); l.rect(206, 125, 96, 3, wood[1]!); l.rect(206, 164, 96, 7, wood[4]!); l.rect(206, 171, 96, 3, wood[1]!); for (const x of [208, 298]) l.rect(x, 112, 4, 66, wood[2]!); // o armário dos pratos
  l.disc(396, 98, 40, wood[0]!); l.disc(396, 98, 37, COPPER[2]!); l.disc(396, 98, 32, lin[3]!); l.disc(396, 98, 29, lin[2]!);
  l.fill(0, 330, W - 1, H - 1, (x, y) => tone(wood, 0.3 + (y - 330) / 280 - (Math.abs(((x - 380) / (0.6 + (y - 330) / 90)) % 44) < 1.4 ? 0.2 : 0) + (n(x / 40, y / 3) - 0.5) * 0.2, x, y, 0.4));
  l.rect(566, 116, 102, 216, wood[0]!); l.fill(573, 123, 661, 331, (x, y) => tone(wood, 0.62 - ((x - 573) % 22 < 1.4 ? 0.26 : 0) - Math.abs(x - 617) / 300 + (n(x / 5, y / 40) - 0.5) * 0.2, x, y, 0.4)); l.rect(573, 160, 88, 5, IRON[1]!); l.rect(573, 288, 88, 5, IRON[1]!); l.disc(583, 236, 4.6, BRASS[2]!); l.disc(582, 235, 1.8, BRASS[3]!); // a tranca, alta para quem tem seis anos
  for (const [y, w] of [[269, 12], [264, 9]] as const) l.rect(551, y, w, 2, lin[3]!); // as marcas de altura, no batente
  l.poly([[214, 276], [510, 276], [536, 304], [188, 304]], (x, y) => tone(lin, 0.66 + (y - 276) / 140 - Math.abs(x - 360) / 560, x, y, 0.4)); l.poly([[188, 304], [536, 304], [536, 318], [188, 318]], (x, y) => tone(lin, 0.32 - Math.abs(x - 360) / 900 + (x % 23 < 2 ? -0.1 : 0), x, y, 0.4)); for (const x of [206, 508]) l.rect(x, 318, 11, 52, wood[2]!);
  return l;
}
/** Por dentro da torre: o mostrador de vidro, aceso por fora e lido ao contrário, e as coisas dela, todas pela metade. O pêndulo, a corda e os ponteiros são da cena. */
function pendulum(): Img {
  const l = layer(), n = noise(92), rnd = seeded(92), st = ramp('#0e0a1c', '#1c1634', '#30264e', '#4a3c70', '#6e5e98'), pane = ramp('#5a4a86', '#8a74b0', '#c4a8cc', '#f0d8c8', '#fff4dc'), wood = ramp('#160e14', '#2c1c22', '#4a3030', '#6e4a3e', '#9a6e52');
  each(l, (x, y) => { const off = Math.floor(y / 20) % 2 ? 19 : 0, joint = y % 20 < 1 || (x + off) % 38 < 1; return tone(st, 0.36 + 0.44 * Math.max(0, 1 - Math.hypot(x - 380, y - 150) / 330) + (n(x / 40, y / 40) - 0.5) * 0.22 - (joint ? 0.14 : 0), x, y, 0.5); });
  l.disc(380, 142, 134, wood[0]!); l.disc(380, 142, 129, BRASS[1]!); l.disc(380, 142, 124, BRASS[0]!); l.fill(258, 20, 502, 264, (x, y) => { const d = Math.hypot(x - 380, y - 142); return d > 120 ? null : tone(pane, 0.9 - d / 210 + (n(x / 26, y / 26) - 0.5) * 0.14, x, y, 0.5); });
  for (let i = 0; i < 12; i++) { const [x0, y0] = polar(380, 142, (i / 12) * TAU, 119), [x1, y1] = polar(380, 142, (i / 12) * TAU, i % 3 ? 108 : 98); l.line(x0, y0, x1, y1, wood[1]!, i % 3 ? 2 : 4); } for (let i = 0; i < 6; i++) { const [x, y] = polar(380, 142, (i / 6) * Math.PI, 121); l.line(x, y, 760 - x, 284 - y, wood[0]!, 1); }
  for (const [x, y, r, k] of [[92, 74, 46, 14], [150, 142, 30, 10], [664, 70, 52, 16], [604, 150, 28, 9], [712, 160, 34, 11]] as const) { l.disc(x, y + 3, r, st[0]!); gear(l, x, y, r, BRASS, 0.3, k); l.disc(x, y, r * 0.3, st[0]!); }
  l.fill(0, 326, W - 1, H - 1, (x, y) => tone(wood, 0.42 + (y - 326) / 260 + 0.3 * Math.max(0, 1 - Math.abs(x - 380) / 300) - (Math.abs(((x - 380) / (0.6 + (y - 326) / 90)) % 40) < 1.4 ? 0.2 : 0) + (n(x / 40, y / 3) - 0.5) * 0.2, x, y, 0.4));
  for (const [x0, base, many] of [[34, 330, 9], [84, 332, 5], [128, 334, 3], [650, 330, 8], [704, 332, 11]] as const) for (let i = 0; i < many; i++) { const w = 34 + rnd() * 12, x = x0 + (rnd() - 0.5) * 8 - w / 2, y = base - i * 8, c = [PLUM, MOSS, DRESS, BLUE, LEATHER][Math.floor(rnd() * 5)]!; l.rect(x, y - 8, w, 8, c[1]!); l.rect(x, y - 8, w, 2, c[2]!); l.rect(x + w - 3, y - 7, 3, 6, CREAM[1]!); l.line(x + w * 0.86, y - 1, x + w * 0.86, y + 3, GOLD[2]!, 2); } // cada um com o marcador quase no fim
  l.poly([[430, 296], [560, 296], [576, 306], [414, 306]], wood[4]!); l.rect(414, 306, 162, 6, wood[2]!); for (const x of [424, 560]) l.rect(x, 312, 6, 44, wood[2]!); // a mesa do chá
  l.poly([[170, 356], [170, 296], [180, 276], [222, 276], [230, 298], [230, 356]], (x, y) => tone(PLUM, 0.7 - (x - 170) / 120 - (y - 276) / 260, x, y, 0.4)); l.rect(164, 316, 74, 12, PLUM[2]!); for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) l.set(196 + i, 310 + j + Math.sin(i / 4) * 2 + (i > 18 ? i - 18 : 0), (i + j) % 4 ? GOLD[2]! : GOLD[1]!); l.disc(236, 350, 7, GOLD[2]!); l.line(222, 322, 236, 346, GOLD[1]!); // a poltrona e o cachecol sem arremate
  return l;
}
/** O portão da fábrica, com a torre do relógio atrás. O mostrador e as folhas do portão são da cena. */
function gate(): Img {
  const l = layer(), n = noise(93), wall = ramp('#141220', '#262234', '#3e384c', '#5a5268', '#7e7488'), brick = ramp('#1c1016', '#341c20', '#54302c', '#78483a', '#a06a50'), cob = ramp('#16121e', '#2a2434', '#443c4e', '#645a6c', '#8a8090');
  l.fill(320, 8, 440, 300, (x, y) => tone(brick, 0.66 - (x - 320) / 190 - (y % 9 < 1 || (x + (Math.floor(y / 9) % 2) * 9) % 18 < 1 ? 0.18 : 0) + (n(x / 9, y / 9) - 0.5) * 0.2, x, y, 0.4)); l.poly([[308, 12], [380, -34], [452, 12]], brick[0]!); l.rect(308, 10, 144, 6, BRASS[1]!); l.disc(380, 84, 52, brick[0]!); l.disc(380, 84, 49, BRASS[1]!); l.disc(380, 84, 44, CREAM[2]!); l.disc(380, 84, 41, CREAM[3]!);
  for (const [x0, x1, top] of [[0, 268, 168], [492, 760, 168]] as const) { l.fill(x0, top, x1, 330, (x, y) => tone(brick, 0.5 - (y % 9 < 1 || (x + (Math.floor(y / 9) % 2) * 9) % 18 < 1 ? 0.18 : 0) + (n(x / 9, y / 9) - 0.5) * 0.22, x, y, 0.4)); l.rect(x0, top - 6, x1 - x0, 8, wall[4]!); for (let x = x0 + 22; x < x1 - 30; x += 54) { l.rect(x, top + 26, 30, 44, brick[0]!); l.rect(x + 3, top + 29, 24, 38, hex('#c88a3a')); for (const k of [8, 16]) l.rect(x + 3 + k, top + 29, 2, 38, brick[0]!); l.rect(x + 3, top + 46, 24, 2, brick[0]!); } }
  for (const x of [268, 474]) { l.fill(x, 130, x + 18, 334, (px, py) => tone(wall, 0.8 - (px - x) / 26 - (py % 18 < 1 ? 0.3 : 0), px, py, 0.3)); l.ball(x + 9, 126, 11, 9, BRASS); }
  l.fill(0, 330, W - 1, H - 1, (x, y) => { const d = (y - 330) / 70, rowH = 5 + d * 7, r = Math.floor((y - 330) / rowH), sx = (x + (r % 2) * 9 + n(r * 3.1, 4) * 12) % (16 + d * 10); return tone(cob, sx < 1.4 || (y - 330) % rowH < 1.2 ? 0.08 : 0.42 + d * 0.2 + (n(Math.floor((x + (r % 2) * 9) / (16 + d * 10)) * 3.3, r * 5.1) - 0.5) * 0.4, x, y, 0.4); });
  return l;
}
/** O escritório: a parede de cartões, o relógio do portão e a mesa. Ponteiro, escada e alavanca são da cena. */
function office(): Img {
  const l = layer(), n = noise(94), rnd = seeded(94), wall = ramp('#121a18', '#1e2c28', '#30443c', '#486054', '#6a8472'), wood = ramp('#1a120e', '#33221a', '#543a2a', '#7a583c', '#a88058');
  each(l, (x, y) => tone(wall, 0.4 + 0.34 * Math.max(0, 1 - Math.hypot((x - 420) * 0.8, y - 120) / 300) + (n(x / 30, y / 30) - 0.5) * 0.12 + (y > 214 && y < 218 ? 0.24 : 0) - (y > 218 ? 0.1 : 0), x, y, 0.5));
  l.rect(28, 54, 236, 150, wood[1]!); for (let r = 0; r < 5; r++) for (let c = 0; c < 11; c++) { const x = 36 + c * 20.6, y = 62 + r * 28, up = Math.round(rnd() * 3); l.rect(x, y + 16, 17, 9, wood[2]!); l.rect(x + 2, y + 3 - up, 13, 15, CREAM[rnd() > 0.5 ? 2 : 1]!); l.rect(x + 4, y + 6 - up, 8, 1, SLATE[1]!); l.rect(x + 4, y + 9 - up, 6, 1, SLATE[2]!); } // um cartão por pessoa
  l.disc(396, 106, 66, wood[0]!); l.disc(396, 106, 62, BRASS[1]!); l.disc(396, 106, 56, CREAM[2]!); l.disc(396, 106, 53, CREAM[3]!);
  l.fill(0, 330, W - 1, H - 1, (x, y) => tone(wood, 0.34 + (y - 330) / 260 - (Math.abs(((x - 380) / (0.6 + (y - 330) / 90)) % 44) < 1.4 ? 0.2 : 0) + (n(x / 40, y / 3) - 0.5) * 0.2, x, y, 0.4));
  l.rect(604, 196, 74, 136, wood[1]!); l.rect(608, 200, 66, 128, wood[2]!); l.rect(598, 176, 86, 24, BRASS[1]!); l.rect(598, 176, 86, 4, BRASS[3]!); l.rect(616, 186, 40, 5, INK); l.rect(614, 214, 54, 44, wood[0]!); // o relógio de ponto, com a fenda do cartão
  for (const [x, w] of [[92, 150]] as const) { l.poly([[x, 282], [x + w, 282], [x + w + 12, 294], [x - 12, 294]], wood[4]!); l.rect(x - 12, 294, w + 24, 40, wood[2]!); for (const k of [0, 1, 2]) { l.rect(x - 4 + k * 54, 300, 46, 26, wood[1]!); l.disc(x + 19 + k * 54, 313, 2.4, BRASS[2]!); } }
  return l;
}
/** O alto da torre, por dentro: o mostrador em pé atrás, as engrenagens que o movem, e outro mostrador deitado no chão, onde se luta. Os ponteiros são da cena. */
function dial(): Img {
  const l = layer(), n = noise(96), wall = ramp('#0c0a18', '#18142c', '#2a2146', '#443562', '#6a5488'), floor = ramp('#1a1024', '#38223a', '#6a4a48', '#a88458', '#e0c078');
  each(l, (x, y) => tone(wall, 0.24 + 0.5 * Math.max(0, 1 - Math.hypot((x - 380) * 0.75, y - 130) / 260) + (n(x / 26, y / 26) - 0.5) * 0.14 - ((y % 26 < 1 || (x + (Math.floor(y / 26) % 2) * 26) % 52 < 1) ? 0.07 : 0), x, y, 0.5));
  for (const [x, y, r, k] of [[92, 104, 78, 16], [196, 214, 44, 11], [672, 96, 84, 17], [566, 226, 40, 10], [20, 262, 50, 12], [742, 262, 48, 12]] as const) { piece(l, (q) => gear(q, x, y, r, ramp('#140e18', '#241a26', '#3a2a34', '#5a4248'), r, k)); l.ring(x, y, r * 0.7, 3, hex('#7a5528', 150)); }
  l.disc(380, 130, 122, hex('#120c1a')); l.disc(380, 130, 118, BRASS[1]!); l.disc(380, 130, 111, BRASS[0]!); l.fill(270, 20, 490, 240, (x, y) => { const d = Math.hypot(x - 380, y - 130); return d > 108 ? null : tone(ramp('#6a3a6a', '#c0688a', '#f0a070', '#ffd090', '#fff0c8'), 0.34 + (y - 40) / 300 - d / 420, x, y, 0.5); });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = Math.cos(a), v = Math.sin(a); l.line(380 + c * 94, 130 + v * 94, 380 + c * 107, 130 + v * 107, INK, i % 3 ? 2 : 5); if (i % 2) l.line(380, 130, 380 + c * 92, 130 + v * 92, hex('#4a2a4a', 90)); }
  l.fill(0, 292, W - 1, H - 1, (x, y) => { const u = (x - 380) / 372, v = (y - 350) / 62, d = Math.hypot(u, v), a = ((Math.atan2(v, u) / TAU) * 12 + 12.5) % 1; return d > 1.06 ? tone(wall, 0.2 + (y - 292) / 420, x, y, 0.4) : d > 0.98 ? BRASS[y < 350 ? 1 : 2]! : d > 0.76 && d < 0.92 && a > 0.42 && a < 0.58 ? INK : tone(floor, 0.5 + (y - 292) / 320 - Math.abs(u) * 0.2 + (n(x / 34, y / 8) - 0.5) * 0.16 - (a < 0.03 ? 0.14 : 0), x, y, 0.4); });
  return l;
}
export const CLOCK_SCENES: Record<string, () => Img> = { relogio_lar: kitchen, relogio_pendulo: pendulum, relogio_portao: gate, relogio_escritorio: office, relogio_mostrador: dial };
