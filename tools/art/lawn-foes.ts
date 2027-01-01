import { type Do, type Look, type V, adult, stroll } from './clock-scenes.ts';
import { type Act, BRASS, INK, IRON, LEATHER, N, SKIN, TAU, WOOD, piece, polar, rig, set } from './foes.ts';
import type { PropSprite } from './props.ts';
import { type Img, type RGBA, type Ramp, hex, ramp } from './raster.ts';

/** Quem trabalha na sede da empresa: o vigia e o cobrador são gente; o manequim e o jardineiro são máquinas. Nenhum deles usa verde. */
const shade = (r: Ramp, v: number): RGBA => r[Math.max(0, Math.min(r.length - 1, Math.round(v)))]!;
const NAVY = ramp('#141a2c', '#26304c', '#3e4c70', '#6878a0'), WINE = ramp('#2a0e16', '#4c1a24', '#782c34', '#a85048'), SLATE = ramp('#16161e', '#2a2a36', '#44444f', '#686878'), PAPER = ramp('#a08c6c', '#d0bc94', '#f2e6c8', '#ffffff');
const OLD = ramp('#3a2414', '#7a4e20', '#b8843a', '#ecc470', '#fff4c8'), RUST = ramp('#2c1812', '#5c3020', '#8c5030', '#bc7c48'), SEC = ramp('#2e1e14', '#5a3a20', '#8c6030', '#c0904c'), STEEL = ramp('#2a303c', '#586274', '#929eb0', '#d4dce6', '#ffffff');
const HOT = hex('#ffe6a0'), EMBER = hex('#ff8a3a'), SOUL = hex('#9fd0ff');
const strip = (l: Img, a: V, b: V, c: RGBA, w = 1): void => l.line(a[0], a[1], b[0], b[1], c, w);

// ---- o vigia: pequeno, com o quepe alto demais, lampião na cintura
const GUARD: Look = { coat: NAVY, legs: SLATE, hat: 'nada', beard: 1 };
/** O quepe alto, com a chapa de latão. `a` inclina. */
function tall(l: Img, x: number, y: number, h = 15, band: Ramp = WINE): void {
  piece(l, (q) => { q.poly([[x - 7, y], [x + 7, y - 0.6], [x + 9.4, y - h + 1], [x + 1, y - h - 2.4], [x - 9, y - h + 2]], (px, py) => shade(NAVY, 2.5 - (px - x) / 8 - (py - y + h) / (h * 1.1))); q.rect(x - 7, y - 3, 15, 3, band[2]!); q.poly([[x + 3, y - 0.6], [x + 12.6, y + 1.2], [x + 11, y + 2.6], [x + 3, y + 1.4]], INK); });
  l.line(x - 8.4, y - h + 3, x + 8.8, y - h + 2, BRASS[2]!); piece(l, (q) => q.poly([[x + 1, y - h + 4], [x + 6.6, y - h + 3.6], [x + 6.2, y - 5], [x + 3.8, y - 3.4], [x + 1.4, y - 5]], BRASS[2]!)); l.line(x + 2.4, y - h + 5.4, x + 5, y - h + 5, BRASS[3]!, 2);
}
function lantern(l: Img, x: number, y: number, k = 1): void { l.disc(x, y, 8, hex('#ffb04a', 50 * k)); piece(l, (q) => { q.rect(x - 3, y - 4, 7, 9, BRASS[1]!); q.rect(x - 2, y - 2.6, 5, 6, k ? HOT : SLATE[2]!); q.line(x - 2, y - 5, x + 2, y - 5, BRASS[2]!, 2); }); if (k) l.rect(x - 1, y - 1, 2, 3, hex('#ffffff')); }
type Man = Do & { club?: number; cap?: 'cabeca' | 'mao' };
function watchman(l: Img, d: Man): void {
  adult(l, GUARD, d, ([x, y], [hx, hy]) => {
    for (const k of [5, 9, 13]) { l.disc(x + 3.4, y + k, 1, BRASS[3]!); l.disc(x - 0.6, y + k, 1, BRASS[2]!); } l.line(x - 6, y + 2, x + 7, y + 16, LEATHER[3]!, 2);
    if (d.cap !== 'mao') tall(l, hx, hy - 2.6);
    const near = d.near ?? [-2 + (d.step ?? 0) * 5, 15], px = x - 2 + near[0], py = y + 3 + near[1];
    if (d.cap === 'mao') tall(l, px + 5, py - 2, 13);
    if (d.club !== undefined) piece(l, (q) => { const [tx, ty] = polar(px, py, d.club!, 21), [bx, by] = polar(px, py, d.club!, -4); q.limb(bx, by, tx, ty, 1.7, 2.3, WOOD); q.line(...polar(px, py, d.club!, 4), ...polar(px, py, d.club!, 6), BRASS[2]!, 4); });
    if (d.down !== 'senta') lantern(l, x - 8 - (d.step ?? 0) * 1.4, y + 21);
  });
  if (d.down === 'senta') lantern(l, -17, -4, 0.8);
}
const VIGIA: Record<Act, (f: number) => Man> = {
  walk: (f) => ({ ...stroll(f, 1.25), lean: 5, club: -0.5 + Math.sin((f / 6) * TAU) * 0.3, near: [-2 - Math.sin((f / 6) * TAU) * 7, 11] }),
  wind: (f) => ({ lean: -3, step: 0.5, near: [-9, -6 - f * 3], far: [10, 8], club: -2.2 - f * 0.25 }),
  hit: (f) => [{ lean: 7, step: 0.9, near: [15, 2] as V, far: [-5, 12] as V, club: -0.15 }, { lean: 8, step: 0.9, near: [15, 9] as V, far: [-5, 12] as V, club: 0.55 }, { lean: 3, step: 0.5, near: [7, 13] as V, club: 0.3 }][f]!,
};

// ---- o cobrador: largo, com a caixa registradora no peito
/** O banquinho dobrado nas costas (`open` 0) ou de pé no chão. */
function stool(l: Img, x: number, y: number, open: number): void { piece(l, (q) => { const w = 4 + open * 8, h = 15; for (const s of [-1, 1]) q.limb(x + s * w, y, x - s * w * 0.7, y - h, 1.8, 1.8, WOOD); q.rect(x - w - 2, y - h - 2.4, w * 2 + 5, 4, WOOD[3]!); q.rect(x - w - 2, y - h - 2.4, w * 2 + 5, 1, LEATHER[3]!); }); }
interface Bill { bob?: number; lean?: number; step?: number; ph?: number; ring?: number; near?: V; far?: V; up?: number; stool?: 'costas' | 'chao' | 'perto'; down?: boolean; cap?: 'mao'; flag?: boolean; ding?: boolean }
function biller(l: Img, d: Bill): void {
  const { step = 0, ph = 0, lean = 0, up = 0 } = d, by = (d.bob ?? 0) - up, hip = (d.down ? -6 : -15) + by, sh = hip - 20, x = lean;
  if (d.stool === 'costas') { l.line(x - 14, sh + 2, x - 12, hip, LEATHER[3]!, 2); piece(l, (q) => { for (const k of [-3, 3]) q.limb(x - 15 + k, sh - 4, x - 17 - k, hip + 3, 1.7, 1.7, WOOD); q.limb(x - 20, sh - 4, x - 9, sh - 6, 2.2, 2.2, WOOD); }); }
  if (d.stool === 'chao') stool(l, 0, 0, 1); if (d.stool === 'perto') stool(l, 16, 0, d.ring ?? 1);
  for (const s of [-1, 1]) piece(l, (q) => {
    if (d.down) { const kx = 15 + s * 2, ky = -9; q.limb(2, hip + 1, kx, ky, 4.4, 3.8, SLATE); q.limb(kx, ky, 22 + s * 2, -2.4, 3.6, 3, SLATE); q.limb(21 + s * 2, -1.4, 27 + s * 2, -2, 2.8, 2.2, LEATHER); return; }
    const fx = s * 5 + s * step * 7, lift = Math.max(0, s * Math.cos(ph)) * Math.abs(step) * 3, ky = by + (-15) * 0.5 - lift; q.limb(s * 4, hip, (s * 4 + fx) / 2 + 1.6, ky, 4.4, 3.8, SLATE); q.limb((s * 4 + fx) / 2 + 1.6, ky, fx, by - 2.6 - lift, 3.8, 3.2, SLATE); q.limb(fx - 1, by - 1.6 - lift, fx + 5, by - 1.4 - lift, 2.8, 2.2, LEATHER);
  });
  const near = d.near ?? [-2 + step * 5, 17], far = d.far ?? [5 - step * 4, 15];
  piece(l, (q) => { q.limb(x + 9, sh + 5, x + 10 + far[0] * 0.5, sh + 5 + far[1] * 0.5, 3.8, 3.4, WINE); q.limb(x + 10 + far[0] * 0.5, sh + 5 + far[1] * 0.5, x + 9 + far[0], sh + 4 + far[1], 3.4, 2.8, WINE); q.ball(x + 9 + far[0], sh + 4 + far[1], 2.9, 2.8, SKIN); });
  // O sobretudo, barrigudo, com gola de pele e o forro aberto nas abas.
  piece(l, (q) => q.poly([[-15 - step, hip + (d.down ? 5 : 10)], [14 - step, hip + (d.down ? 5 : 10)], [x + 15.4, hip - 6], [x + 13, sh + 5], [x + 7, sh], [x - 8, sh], [x - 13.6, sh + 5], [x - 15.6, hip - 6]], (px, py) => shade(WINE, 2.6 - (px - x) / 13 - (py - sh - 4) / 26)));
  l.line(x - 1, hip - 1, -2, hip + 9, WINE[0]!); piece(l, (q) => { q.rect(-15 + x * 0.5, hip - 1.6, 30, 3, LEATHER[1]!); q.rect(x * 0.5 - 3, hip - 2.2, 5, 4.4, BRASS[2]!); });
  // A registradora, presa por duas correias: teclas, a janela do preço, a manivela e a gaveta.
  const bx = x + 5, byy = sh + 7; for (const s of [-1, 1]) l.line(x + s * 8, sh + 1, bx + s * 8, byy, LEATHER[3]!, 2);
  piece(l, (q) => { q.rect(bx - 11, byy - 1, 22, 14, BRASS[1]!); q.rect(bx - 11, byy - 1, 22, 2, BRASS[3]!); q.poly([[bx - 9, byy - 1], [bx - 7, byy - 8], [bx + 7, byy - 8], [bx + 9, byy - 1]], BRASS[2]!); q.rect(bx - 13, byy + 9, 26, 4.6, BRASS[2]!); });
  l.rect(bx - 5.4, byy - 7, 11, 5, INK); if (d.flag) { l.rect(bx - 4, byy - 6, 8, 3, hex('#ff5a3c')); } else l.rect(bx - 4, byy - 5, 5, 1, PAPER[2]!); for (let i = 0; i < 8; i++) l.rect(bx - 8 + (i % 4) * 4.6, byy + 2.4 + Math.floor(i / 4) * 3.2, 2.4, 2, i === 5 ? hex('#e05040') : PAPER[2]!); l.line(bx - 11, byy + 9, bx + 11, byy + 9, INK); l.disc(bx, byy + 11.6, 1.3, INK);
  if (d.flag) piece(l, (q) => { q.rect(bx + 9, byy + 9, 9, 4, BRASS[3]!); q.ball(bx + 15, byy + 8.4, 2, 1.4, BRASS); }); piece(l, (q) => { q.line(bx + 11, byy + 4, bx + 15, byy + (d.flag ? 6 : 1), IRON[3]!, 2); q.disc(bx + 15.4, byy + (d.flag ? 6 : 0), 2, WINE[3]!); });
  // A cabeça enterrada na gola: suíças, óculos de tostão e um chapéu-coco.
  const hx = x + 2 + (d.down ? 3 : 0), hy = sh - 5 + (d.down ? 2 : 0); piece(l, (q) => q.ball(x, sh + 1, 11, 4.4, SLATE)); piece(l, (q) => q.ball(hx, hy, 7, 7, SKIN)); piece(l, (q) => q.poly([[hx - 6.6, hy - 2], [hx - 2.6, hy - 2], [hx - 0.6, hy + 4], [hx + 2, hy + 8], [hx - 5, hy + 6]], SLATE[2]!)); l.rect(hx + 2, hy + 2.6, 6, 2, SLATE[1]!); piece(l, (q) => q.ball(hx + 7.4, hy + 0.6, 2, 1.8, SKIN));
  l.disc(hx + 3.6, hy - 1, 2.4, INK); l.disc(hx + 3.6, hy - 1, 1.6, d.flag ? HOT : hex('#dff0ff')); l.line(hx - 4, hy - 1, hx + 1.4, hy - 1, INK);
  const hat = (cx: number, cy: number): void => { piece(l, (q) => { q.fill(cx - 8, cy - 9, cx + 8, cy, (px, py) => (((px - cx) / 7.6) ** 2 + ((py - cy) / 8.4) ** 2 < 1 ? shade(SLATE, 2.4 - (px - cx) / 8 - (py - cy + 8) / 9) : null)); q.ball(cx + 0.6, cy, 11, 2, SLATE); }); l.rect(cx - 7, cy - 3, 15, 2, WINE[2]!); };
  if (d.cap !== 'mao') hat(hx, hy - 4); else { l.fill(hx - 7, hy - 8, hx + 5, hy - 3, (px, py) => (((px - hx) / 7) ** 2 + ((py - hy) / 7) ** 2 < 1 && px < hx ? SLATE[2]! : null)); }
  const nx = x - 11 + near[0], ny = sh + 5 + near[1]; if (d.cap === 'mao') hat(nx + 5, ny - 1);
  if (d.ring !== undefined && d.stool === 'chao') { const t = Math.sin(d.ring) * 0.5; piece(l, (q) => { q.line(nx, ny, ...polar(nx, ny, -Math.PI / 2 + t, 7), WOOD[3]!, 2); const [cx, cy] = polar(nx, ny, -Math.PI / 2 + t, 10); q.poly([[cx - 3, cy - 2], [cx + 3, cy - 2], [cx + 6, cy + 5], [cx - 6, cy + 5]], BRASS[2]!); q.line(cx - 2, cy - 1, cx - 4, cy + 4, BRASS[3]!, 2); q.disc(cx + t * 7, cy + 6, 1.6, INK); }); for (const s of [-1, 1]) for (const r of [13, 17]) { const [cx, cy] = polar(nx, ny, -Math.PI / 2 + t, 10); if (s * t > 0.1) l.line(...polar(cx, cy, s > 0 ? -0.35 : Math.PI + 0.35, r), ...polar(cx, cy, s > 0 ? 0.25 : Math.PI - 0.25, r), HOT); } }
  piece(l, (q) => { const ex = x - 11 + near[0] * 0.5 - 2, ey = sh + 5 + near[1] * 0.5; q.limb(x - 9, sh + 5, ex, ey, 4.2, 3.6, WINE); q.limb(ex, ey, nx, ny, 3.6, 2.9, WINE); }); piece(l, (q) => q.ball(nx, ny, 3, 2.9, SKIN));
}

// ---- o manequim: o Necromante em latão, sobre uma base redonda
function dummy(l: Img, a: Act, f: number): void {
  const p = (f / 6) * TAU, tip = a === 'walk' ? Math.sin(p) * 0.06 + 0.05 : a === 'wind' ? -0.1 - f * 0.05 : [0.16, 0.1, 0.03][f]!, at = (x: number, y: number): [number, number] => [x * Math.cos(tip) - (y + 6) * Math.sin(tip), -6 + x * Math.sin(tip) + (y + 6) * Math.cos(tip)], pts = (...v: V[]): V[] => v.map(([x, y]) => at(x, y));
  piece(l, (q) => { q.ball(0, -1, 15, 5, RUST); q.ball(0, -4, 15, 4.6, OLD); q.ball(0, -4.6, 9, 2.6, IRON); }); for (let i = 0; i < 3; i++) { const u = Math.cos(p + i * 2.1); l.disc(u * 12, -3 + Math.abs(Math.sin(p + i * 2.1)) * 2.4, 1.2, INK); } // os rebites giram com a base
  // Capa de chapa, atrás, em tiras.
  for (const [i, w] of [-15, -11, -6].entries()) piece(l, (q) => q.poly(pts([-5, -46], [1, -46], [w + 7, -9 + (i % 2)], [w, -11 - (i % 2) * 2]), (px) => shade(RUST, 1.4 + i * 0.5 - px / 40)));
  // O outro braço fica colado no corpo, com o bastão.
  const [sx, sy] = at(8, -42), [hx2, hy2] = at(19, -29); piece(l, (q) => { q.limb(...at(19, -9), ...at(21, -44), 1.2, 1.2, IRON); }); { const [ox, oy] = at(21.4, -49); piece(l, (q) => q.ring(ox, oy, 5, 1.8, OLD[2]!)); l.disc(ox, oy, 2, a === 'walk' ? RUST[2]! : SOUL); for (let i = 0; i < 6; i++) l.line(...polar(ox, oy, i * 1.05 + 0.2, 5), ...polar(ox, oy, i * 1.05 + 0.2, 8), OLD[3]!); }
  piece(l, (q) => { q.limb(sx, sy, hx2 - 1, hy2 - 4, 2.4, 2, OLD); q.ball(hx2, hy2, 2.6, 2.6, OLD); });
  // O manto em placas, com os rebites e a costura em brasa.
  piece(l, (q) => q.poly(pts([-10, -7], [11, -7], [8, -26], [9, -45], [-7, -45], [-8, -26]), (px, py) => shade(OLD, 2.4 - (px + 1) / 9 - (Math.abs(((py + 100) % 10) - 5) < 0.8 ? 1.3 : 0)))); strip(l, at(2, -44), at(3, -8), INK); strip(l, at(3, -44), at(4, -8), a === 'walk' ? RUST[1]! : EMBER); for (const [x, y] of [[-6, -12], [7, -12], [-5, -22], [6, -22], [-5, -33], [7, -33]] as const) l.disc(...at(x, y), 0.9, OLD[4]!);
  piece(l, (q) => { q.poly(pts([-9, -29], [9, -29], [9, -25.6], [-9, -25.6]), IRON[1]!); }); { const [x, y] = at(4, -27); piece(l, (q) => q.ball(x, y, 2.8, 2.8, OLD)); l.disc(x - 0.6, y, 0.7, INK); l.disc(x + 1.4, y, 0.7, INK); }
  // Ombreira de espinho.
  for (const [x, k] of [[8, 1], [-7, -1]] as const) piece(l, (q) => { q.ball(...at(x, -44), 5, 4, OLD); for (const d of [0, 1]) q.poly([at(x + k * (1 + d * 3), -46), at(x + k * (6 + d * 2.4), -51 + d * 4), at(x + k * (4.4 + d * 2), -44)], OLD[3]!); });
  // O cabelo de lâminas e a cara lisa, com uma fresta no lugar do olho.
  const [hx, hy] = at(3, -54); piece(l, (q) => q.limb(...at(1, -46), hx - 1, hy + 3, 2.2, 2.2, IRON)); for (const [an, r, c] of [[-2.9, 15, 1], [-2.45, 17, 2], [-2.0, 17, 1], [-1.55, 16, 3], [-1.1, 14.5, 2], [2.9, 13, 1], [2.45, 12, 2]] as const) piece(l, (q) => q.poly([polar(hx - 1, hy, an - 0.42, 7), polar(hx - 1, hy, an + tip, r), polar(hx - 1, hy, an + 0.42, 7)], RUST[c]!));
  piece(l, (q) => { q.ball(hx - 1, hy - 0.6, 7.6, 7.6, RUST); q.poly([[hx - 0.4, hy - 5.4], [hx + 7.4, hy - 4], [hx + 7.6, hy + 2.6], [hx + 4, hy + 8], [hx - 0.4, hy + 5]], OLD[3]!); }); l.line(hx + 1, hy - 4, hx + 1.4, hy + 3.6, OLD[4]!); l.rect(hx + 2.4, hy - 1, 4, 2, INK); l.rect(hx + 4, hy - 1, 2, 1.4, a === 'walk' ? EMBER : hex('#ffffff'));
  piece(l, (q) => { q.poly([[hx - 4, hy - 8], [hx + 5, hy - 7], [hx + 6.4, hy - 3.4], [hx + 2.6, hy - 4.6], [hx - 0.4, hy + 3]], RUST[2]!); });
  // O braço que lança: pendurado, recuado com o orbe, esticado.
  const s: V = at(-4, -42), reach = a === 'walk' ? at(-7 - Math.sin(p) * 2, -24) : a === 'wind' ? at(-14, -44 - f * 3) : [at(21, -41), at(20, -38), at(9, -30)][f]!, e: V = a === 'walk' ? at(-9, -33) : a === 'wind' ? at(-13, -36) : at(6, -39 + f * 2);
  piece(l, (q) => { q.limb(...s, ...e, 2.7, 2.3, OLD); q.limb(...e, ...reach, 2.3, 2, OLD); q.ball(...e, 2.6, 2.6, IRON); }); piece(l, (q) => q.ball(...reach, 2.8, 2.6, OLD));
  if (a === 'wind') { const [x, y] = [reach[0], reach[1] - 7]; l.disc(x, y, 9 + f * 2, hex('#6fb7ff', 90)); l.ball(x, y, 4 + f, 4 + f, ramp('#3f7fe0', '#6fb7ff', '#c4e4ff', '#ffffff')); } if (a === 'hit' && !f) { l.disc(reach[0] + 5, reach[1], 6, hex('#9fd0ff', 150)); l.disc(reach[0] + 6, reach[1], 3, hex('#ffffff')); }
}

// ---- o jardineiro: comprido, com lâminas no lugar dos braços e folhas secas na chaminé
function gardener(l: Img, a: Act, f: number): void {
  const p = (f / 6) * TAU, walk = a === 'walk', bob = walk ? -Math.abs(Math.sin(p)) * 2.4 : 0, bend = walk ? 0.14 + Math.sin(p) * 0.03 : a === 'wind' ? -0.1 - f * 0.06 : [0.42, 0.36, 0.2][f]!, hip = -30 + bob + (a === 'hit' ? 3 : 0), at = (x: number, y: number): [number, number] => [x * Math.cos(bend) - y * Math.sin(bend), hip + x * Math.sin(bend) + y * Math.cos(bend)];
  // Pernas de garça, com o joelho para trás.
  for (const s of [-1, 1]) piece(l, (q) => { const g = walk ? Math.sin(p) * s : s * 0.7, up = walk ? Math.max(0, Math.cos(p) * s) * 5 : 0, fx = s * 2 + g * 10, kx = fx * 0.4 - 6, ky = hip * 0.5 - up; q.limb(s * 3, hip, kx, ky, 3, 2.4, RUST); q.limb(kx, ky, fx, -3 - up, 2.2, 1.8, IRON); q.ball(kx, ky, 3.2, 3.2, BRASS); q.poly([[fx - 5, -up], [fx + 9, -up], [fx + 4, -4 - up], [fx - 3, -4 - up]], IRON[2]!); });
  /** Uma lâmina de tesoura de sebe, do ombro à ponta. */
  const blade = (sx: number, sy: number, t: number, flip: number, dark: boolean): void => { const e = polar(sx, sy, t + flip * 0.5, 12), h = polar(...e, t - flip * 0.1, 7), dir = t - flip * 0.06, n = (d: number, w: number): [number, number] => { const [x, y] = polar(...h, dir, d); return [x - Math.sin(dir) * w, y + Math.cos(dir) * w]; };
    piece(l, (q) => { q.limb(sx, sy, ...e, 3, 2.4, RUST); q.limb(...e, ...h, 2.4, 3, IRON); q.ball(...e, 3, 3, BRASS); });
    piece(l, (q) => q.poly([n(-2, -3.4), n(6, -5), n(24, -3.6), n(36, flip * 2.6), n(22, 3.6), n(4, 4)], (px, py) => { const u = -(px - h[0]) * Math.sin(dir) + (py - h[1]) * Math.cos(dir); return dark ? STEEL[u * flip > 0 ? 2 : 1]! : STEEL[u * flip > 1.4 ? 4 : u * flip > -1 ? 2 : 1]!; })); l.line(...n(4, flip * 0.4), ...n(30, flip * 1.4), STEEL[0]!); piece(l, (q) => q.ball(...h, 3.4, 3.4, BRASS)); };
  const [sx, sy] = at(3, -33), open = walk ? 0.16 + Math.sin(p * 2) * 0.05 : a === 'wind' ? 0.62 + f * 0.12 : [0.02, 0.05, 0.14][f]!, mid = walk ? 0.55 : a === 'wind' ? -0.1 : 0.06; blade(sx + 5, sy + 5, mid - open + (walk ? 0.16 : 0), -1, true);
  // O tronco: um tonel estreito de cobre com avental de couro, e a chaminé cheia de folhas.
  piece(l, (q) => { const [cx, cy] = at(-6, -38), [tx, ty] = at(-9, -58); q.limb(cx, cy, tx, ty, 3.2, 3.6, IRON); q.ball(tx, ty, 5, 2.4, RUST); });
  { const [tx, ty] = at(-9, -60); for (let i = 0; i < 7; i++) { const u = -2.7 + i * 0.36, d = 5 + ((i * 5) % 4); piece(l, (q) => q.lock(tx, ty + 1, ...polar(tx, ty, u, d), ...polar(tx, ty, u + 0.2, d + 5), 2.4, SEC, 0.4)); } for (let i = 0; i < 3; i++) { const k = ((walk ? f / 6 : f / 3) + i / 3) % 1; l.poly([[tx - 4 - k * 16 + i * 2, ty - 8 - k * 9], [tx - k * 16 + i * 2, ty - 10 - k * 9], [tx + 1 - k * 16 + i * 2, ty - 7 - k * 9]], SEC[i % 2 ? 2 : 3]!); } }
  piece(l, (q) => q.poly([at(-7, 3), at(7, 3), at(9, -20), at(8, -34), at(-8, -36), at(-10, -18)], (px, py) => { const v = (py - hip) / -36; return shade(RUST, 2.7 - (px - at(0, -18)[0]) / 8 - (Math.abs(v - 0.34) < 0.03 || Math.abs(v - 0.72) < 0.03 ? 1.4 : 0)); })); piece(l, (q) => { q.poly([at(-3, -24), at(8, -24), at(9, 8), at(-5, 8)], LEATHER[2]!); q.rect(...at(0, -14), 7, 6, LEATHER[1]!); }); strip(l, at(-3, -24), at(-6, -35), LEATHER[3]!, 2); { const [x, y] = at(5, -28); l.disc(x, y, 3, INK); l.disc(x, y, 2, a === 'walk' ? EMBER : HOT); }
  // A cabeça: um chapéu de palha de lata sobre uma lanterna comprida, com um olho só.
  const [hx, hy] = at(6, -42); piece(l, (q) => { q.limb(...at(3, -34), hx - 1, hy, 2.4, 2.4, IRON); q.poly([[hx - 4, hy - 7], [hx + 6, hy - 6], [hx + 8, hy + 3], [hx + 2, hy + 6], [hx - 3, hy + 3]], (px) => shade(RUST, 2.6 - (px - hx) / 7)); }); l.disc(hx + 4, hy - 1, 3, INK); l.disc(hx + 4.4, hy - 1, 1.9, a === 'walk' ? EMBER : HOT); piece(l, (q) => { q.poly([[hx - 12, hy - 4], [hx + 15, hy - 5], [hx + 5, hy - 9], [hx + 3, hy - 14], [hx - 4, hy - 13], [hx - 5, hy - 8]], (px, py) => shade(SEC, 2.7 - (px - hx) / 14 - (Math.round(py) % 3 === 0 ? 0.8 : 0))); }); l.line(hx - 5, hy - 8, hx + 5, hy - 9, WINE[2]!, 2);
  blade(sx - 5, sy + 6, mid + open, 1, false);
}

const SMALL: Record<string, (l: Img, a: Act, f: number) => void> = { vigia: (l, a, f) => watchman(l, VIGIA[a](f)), manequim: dummy, jardineiro: gardener };
const ring = (f: number): number => (f / 4) * TAU;
const BILLER: Record<string, readonly [number, (f: number) => Bill]> = {
  walk: [6, (f) => { const ph = (f / 6) * TAU; return { ph, step: Math.sin(ph), bob: -Math.abs(Math.sin(ph)) * 1.4, lean: 1, stool: 'costas' }; }],
  /** Montando: abre o banquinho na frente, e sobe. */ monta: [3, (f) => [{ lean: 5, near: [18, 14] as V, far: [6, 15] as V, stool: 'perto' as const, ring: 0.2 }, { lean: 3, near: [14, 13] as V, stool: 'perto' as const, ring: 1 }, { up: 17, stool: 'chao' as const, near: [2, -4] as V }][f]!],
  /** Em cima do banquinho, tocando a sineta. */ toca: [4, (f) => ({ up: 17, stool: 'chao', ring: ring(f), near: [-1, -12], far: [3, 12], flag: true })],
  vencido: [3, (f) => ({ down: true, near: f ? [15, 12] : [0, 16], far: [9, 14], ...(f > 0 && { cap: 'mao' as const }), lean: f === 1 ? 2 : 0 })],
};
export function lawnFoes(s = 1): Record<string, PropSprite> {
  const out: Record<string, PropSprite> = {};
  for (const [id, draw] of Object.entries(SMALL)) { const [w, h, ax, ay] = id === 'jardineiro' ? [150, 112, 62, 102] : id === 'vigia' ? [92, 80, 38, 70] : [84, 92, 40, 82]; for (const a of ['walk', 'wind', 'hit'] as const) out[`${id}_${a}`] = set(w, h, ax, ay, N[a], (l, f) => draw(l, a, f), s); }
  for (const [a, [n, pose]] of Object.entries(BILLER)) out[`cobrador_${a}`] = set(88, 92, 42, 82, n, (l, f) => biller(l, pose(f)), s);
  out['vigia_vencido'] = set(92, 80, 38, 70, 3, (l, f) => watchman(l, { down: 'senta', cap: f ? 'mao' : 'cabeca', near: f ? [10, 7] : [-6, 13], far: [8, 9], bow: [0.5, 0.8, 0][f]! }), s);
  return out;
}
