import { Img, type RGBA, type Ramp, hex, mix, noise, ramp, seeded, tone } from './raster.ts';

/** Camadas das cinemáticas: paisagens largas que o cliente desliza em velocidades diferentes. */
export const SCENE_W = 760, SCENE_H = 400;
const layer = (): Img => { const l = new Img(SCENE_W, SCENE_H); l.dith = 0.5; return l; };
const each = (l: Img, fn: (x: number, y: number) => RGBA | null): Img => { l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, fn); return l; };

function sky(r: Ramp, sun: { x: number; y: number; r: number; c: Ramp; halo: RGBA }, cloud: RGBA, seed: number, stars: boolean): Img {
  const l = layer(), n = noise(seed), rnd = seeded(seed);
  each(l, (x, y) => {
    let c = tone(r, y / SCENE_H, x, y, 0.9);
    const d = Math.hypot(x - sun.x, y - sun.y); if (d < sun.r * 4) c = mix(c, sun.halo, Math.round((1 - d / (sun.r * 4)) ** 2 * 8) / 8 * 0.7);
    return c;
  });
  if (stars) for (let i = 0; i < 190; i++) { const x = rnd() * SCENE_W, y = rnd() * SCENE_H * 0.62; l.set(x, y, hex(rnd() > 0.8 ? '#ffffff' : '#8f93c8')); }
  l.ball(sun.x, sun.y, sun.r, sun.r, sun.c, 0.1);
  if (stars) for (const [dx, dy, q] of [[-14, -8, 8], [12, 10, 11], [8, -18, 5], [-20, 14, 5]] as const) { const k = Math.min(1, sun.r / 34); l.disc(sun.x + dx * k, sun.y + dy * k, q * k, sun.c[1]!); };
  each(l, (x, y) => { const v = n(x / 95 + 7, y / 17 + 2) * 0.65 + n(x / 32, y / 8) * 0.35, edge = Math.abs(y - SCENE_H * 0.36) / (SCENE_H * 0.36); return v > 0.55 + edge * 0.2 && y < SCENE_H * 0.74 ? [cloud[0], cloud[1], cloud[2], v > 0.63 + edge * 0.2 ? 210 : 120] : null; });
  return l;
}
/** Uma fábrica da Companhia: chaminés, janelas acesas e fumaça grossa. */
function factory(l: Img, x: number, base: number, s: number, body: Ramp, lit: RGBA, smoke: RGBA, seed: number): void {
  const n = noise(seed), rnd = seeded(seed), chim: [number, number][] = [];
  for (const [dx, w, h] of [[-46, 34, 38], [-10, 44, 56], [36, 30, 30]] as const) { const X = x + dx * s, W = w * s, H = h * s; l.fill(X, base - H, X + W, base + 40, (px, py) => tone(body, 0.7 - (px - X) / W * 0.5, px, py, 0.3)); l.rect(X, base - H, W, 2, body[body.length - 1]!); for (let yy = base - H + 8 * s; yy < base - 4; yy += 9 * s) for (let xx = X + 5 * s; xx < X + W - 5 * s; xx += 8 * s) if (rnd() > 0.35) l.rect(xx, yy, Math.max(1, 3 * s), Math.max(1, 4 * s), lit); }
  for (const [dx, h] of [[-38, 96], [-22, 82], [6, 118], [24, 104], [46, 74]] as const) { const X = x + dx * s, top = base - h * s; l.limb(X, base, X, top, 5 * s, 3.4 * s, body); l.rect(X - 4.4 * s, top, 9 * s, 3 * s, body[body.length - 1]!); l.disc(X, top - 1, 2 * s, lit); chim.push([X, top]); }
  for (const [cx, cy] of chim) for (let k = 0; k < 46; k++) { const t = k / 46, px = cx + t * t * 150 * s + Math.sin(k * 0.5) * 6 * s, py = cy - 4 - t * 88 * s, r = (3 + t * 17) * s; if (n(k * 0.3, cx) > 0.18) l.disc(px, py, r, [smoke[0], smoke[1], smoke[2], Math.round(95 * (1 - t))]); }
}
const ridge = (l: Img, base: number, amp: number, k: number, seed: number, r: Ramp): void => { const n = noise(seed); l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, (x, y) => { const top = base - (n(x / k, 3) - 0.3) * amp - n(x / 13, 9) * amp * 0.08; return y < top ? null : tone(r, 0.95 - Math.min(0.9, (y - top) / 90) + (n(x / 9, y / 9) - 0.5) * 0.25, x, y, 0.5); }); };
function deadTree(l: Img, x: number, y: number, s: number, r: Ramp, lean: number): void {
  const grow = (x0: number, y0: number, a: number, len: number, w: number, d: number): void => { const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; l.limb(x0, y0, x1, y1, w, w * 0.66, r); if (d <= 0) return; grow(x1, y1, a - 0.5 - d * 0.04, len * 0.72, w * 0.62, d - 1); grow(x1, y1, a + 0.42, len * 0.66, w * 0.58, d - 1); };
  grow(x, y, -Math.PI / 2 + lean, 34 * s, 5 * s, 5);
}
const NIGHT_BODY = ramp('#0d0d20', '#16172f', '#242647', '#3a3d68');

function nightFar(): Img { const l = layer(); factory(l, 150, 268, 0.85, NIGHT_BODY, hex('#ffb04a'), hex('#4a4668'), 5); factory(l, 330, 276, 0.6, NIGHT_BODY, hex('#ff8a3a'), hex('#4a4668'), 9); ridge(l, 292, 60, 110, 21, ramp('#0b0b1c', '#12132a', '#1d1f3e', '#2b2e56')); return l; }
/** A colina e o mausoléu, com a porta sangrando luz azul. */
function nightNear(): Img {
  const l = layer(), g = ramp('#07070f', '#0e0f1e', '#191b30', '#2a2d4a', '#424672'), st = ramp('#10101c', '#23233a', '#3d3e5e', '#626488', '#9093b6'), n = noise(31);
  l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, (x, y) => { const top = 330 - Math.exp(-(((x - 450) / 170) ** 2)) * 92 - n(x / 30, 1) * 8; return y < top ? null : tone(g, 0.9 - Math.min(0.85, (y - top) / 70) + (n(x / 7, y / 7) - 0.5) * 0.3, x, y, 0.5); });
  const X = 450, B = 246;
  l.fill(X - 58, B - 78, X + 58, B, (x, y) => tone(st, 0.62 - (x - X) / 190 - ((y + 200) % 13 < 1 || (x + (Math.floor(y / 13) % 2) * 9) % 18 < 1 ? 0.22 : 0) + (n(x / 6, y / 6) - 0.5) * 0.15, x, y, 0.3));
  l.poly([[X - 72, B - 78], [X, B - 122], [X + 72, B - 78]], (x, y) => tone(st, 0.75 - (x - X) / 170 - (y - B + 122) / 160, x, y, 0.3)); l.rect(X - 74, B - 80, 148, 6, st[4]!); l.rect(X - 68, B - 4, 136, 9, st[2]!); l.rect(X - 76, B + 4, 152, 7, st[1]!);
  for (const s of [-1, 1]) for (const k of [34, 50]) { l.fill(X + s * k - 6, B - 74, X + s * k + 6, B - 4, (x, y) => tone(st, 0.85 - (x - X - s * k + 6) / 16, x, y, 0.3)); l.rect(X + s * k - 8, B - 76, 16, 4, st[4]!); }
  l.fill(X - 19, B - 58, X + 19, B - 2, (x, y) => (y > B - 40 || Math.hypot(x - X, y - B + 40) < 19 ? tone(ramp('#04060e', '#0c1c3c', '#1f4a94', '#5aa0ff', '#d8ecff'), 1.05 - Math.abs(x - X) / 11 - (B - y) / 190, x, y, 0.6) : null));
  for (const [cx, cy, r] of [[X, B - 98, 9]] as const) { l.ball(cx, cy, r, r * 0.95, st, 0.25); l.disc(cx - 3, cy, 2.2, st[0]!); l.disc(cx + 3.4, cy, 2.2, st[0]!); l.rect(cx - 4, cy + 6, 9, 4, st[3]!); for (const k of [-2, 1, 4]) l.line(cx + k, cy + 6, cx + k, cy + 9, st[0]!); }
  l.limb(X, B - 122, X, B - 144, 2, 2, st, 0.2); l.limb(X - 8, B - 136, X + 8, B - 136, 2, 2, st, 0.2);
  deadTree(l, 300, 300, 1.15, g, -0.12); deadTree(l, 596, 298, 1.35, g, 0.14); deadTree(l, 690, 330, 0.9, g, -0.2);
  for (let i = 0; i < 26; i++) { const x = 190 + i * 9.5; if (x > 360) break; const y = 330 - Math.exp(-(((x - 450) / 170) ** 2)) * 92; l.rect(x, y - 24, 2, 24, st[1]!); l.set(x, y - 26, st[3]!); l.rect(x, y - 17, 9, 1, st[1]!); }
  return l;
}
function nightFore(): Img {
  const l = layer(), g = ramp('#030308', '#07070f', '#0c0d18', '#14162a'), n = noise(63), rnd = seeded(8);
  l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, (x, y) => (y < 372 - n(x / 60, 1) * 26 ? null : tone(g, 0.7 - (y - 350) / 80, x, y, 0.5)));
  for (const [x, h, k] of [[40, 66, 0], [118, 48, 1], [212, 58, 2], [560, 62, 0], [646, 46, 1], [724, 70, 2]] as const) { const y = 372; if (k === 2) { l.rect(x - 5, y - h, 10, h, g[2]!); l.rect(x - 19, y - h + 14, 38, 9, g[2]!); l.rect(x - 5, y - h, 2, h, g[3]!); } else l.fill(x - 18, y - h, x + 18, y, (px, py) => (py < y - h + 18 && Math.hypot(px - x, py - y + h - 18) > 18 ? null : g[px < x - 13 ? 3 : 2]!)); }
  for (let i = 0; i < 260; i++) { const x = rnd() * SCENE_W, y = 366 - n(x / 60, 1) * 14, h = 6 + rnd() * 15; l.line(x, y, x + (rnd() - 0.5) * 9, y - h, g[1 + Math.floor(rnd() * 2)]!); }
  return l;
}
/** Copas em montes, com a borda acesa pelo amanhecer. */
function canopy(l: Img, base: number, r: Ramp, size: number, seed: number, rows = 3, gap?: (x: number, row: number) => boolean): void {
  const rnd = seeded(seed), n = noise(seed);
  for (let row = 0; row < rows; row++) for (let x = -20; x < SCENE_W + 20; x += size * 0.7) {
    if (gap?.(x, row)) continue;
    const cx = x + rnd() * size * 0.5, cy = base + row * size * 0.55 + rnd() * size * 0.4 - Math.sin(x / 90) * size * 0.5, q = size * (0.7 + rnd() * 0.5);
    l.fill(cx - q - 3, cy - q - 3, cx + q + 3, cy + q, (px, py) => { const d = Math.hypot(px - cx, (py - cy) * 1.1) + (n(px / 5, py / 5) - 0.5) * 6; return d > q ? null : tone(r, 0.55 - (px - cx) / (q * 3.4) - (py - cy) / (q * 1.9) + (n(px / 4, py / 4) - 0.5) * 0.35 - Math.min(0.42, row * 0.09), px, py, 0.4); });
  }
}
function dawnFar(): Img { const l = layer(), b = ramp('#2a1526', '#452036', '#6b3348', '#9c5558'); ridge(l, 214, 74, 130, 17, ramp('#5a3350', '#7a4760', '#a0626c', '#d08a78')); factory(l, 560, 262, 1.05, b, hex('#ffd76b'), hex('#5a3a4a'), 13); factory(l, 380, 258, 0.75, b, hex('#ffb04a'), hex('#5a3a4a'), 23); factory(l, 690, 250, 0.7, b, hex('#ffb04a'), hex('#5a3a4a'), 33); return l; }
function dawnForest(): Img {
  const l = layer(), r = ramp('#0e1f1c', '#17352a', '#275238', '#467a44', '#b89a4a'), n = noise(8), m = ramp('#1a0f18', '#33202c', '#5a3c40', '#a0725a', '#e8b070');
  canopy(l, 268, r, 26, 41, 7);
  // clareira: tocos e uma máquina de derrubar
  l.fill(400, 268, 690, 372, (x, y) => (((x - 545) / 128) ** 2 + ((y - 318) / 42) ** 2 + (n(x / 14, y / 9) - 0.5) * 0.5 > 1 ? null : tone(ramp('#241418', '#3e2624', '#5e3d30', '#8a5f42'), 0.85 - (y - 280) / 110, x, y, 0.7)));
  for (let i = 0; i < 22; i++) { const x = 452 + ((i * 53) % 186), y = 296 + ((i * 29) % 46); if (((x - 545) / 110) ** 2 + ((y - 318) / 34) ** 2 > 1) continue; l.rect(x - 4, y - 5, 8, 6, m[1]!); l.ball(x, y - 5, 4, 2, ramp('#8a5f42', '#c48a5a', '#f0c080')); }
  const X = 540, Y = 318; for (const s of [-1, 1]) { l.limb(X + s * 11, Y - 40, X + s * 19, Y - 20, 5, 4, m); l.limb(X + s * 19, Y - 20, X + s * 15, Y, 4.5, 5, m); l.rect(X + s * 15 - 8, Y - 2, 17, 5, m[2]!); }
  l.ball(X, Y - 62, 27, 25, m); l.rect(X - 25, Y - 54, 51, 3, m[3]!); l.disc(X - 8, Y - 66, 6, hex('#ffd76b')); l.disc(X - 8, Y - 66, 3, hex('#ffffff')); l.disc(X + 9, Y - 66, 4, hex('#ff8a3a')); for (const dx of [-13, 0, 13]) { l.rect(X + dx - 3, Y - 98, 6, 16, m[2]!); l.rect(X + dx - 4, Y - 99, 8, 2, m[4]!); }
  l.limb(X - 25, Y - 60, X - 50, Y - 48, 5, 4, m); l.disc(X - 62, Y - 44, 15, m[3]!); l.disc(X - 62, Y - 44, 11, m[2]!); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; l.line(X - 62 + Math.cos(a) * 14, Y - 44 + Math.sin(a) * 14, X - 62 + Math.cos(a + 0.2) * 19, Y - 44 + Math.sin(a + 0.2) * 19, m[4]!); } l.limb(X + 25, Y - 60, X + 44, Y - 36, 5, 5, m); l.ball(X + 46, Y - 32, 8, 7, m);
  canopy(l, 366, r, 22, 57, 3);
  return l;
}
/** O penhasco na frente da cripta, de onde se vê tudo. */
function dawnCliff(): Img {
  const l = layer(), r = ramp('#0c0812', '#1a1220', '#2e2030', '#523848', '#c07a5a'), n = noise(77);
  l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, (x, y) => { const lip = 318 - (n(x / 40, 2) - 0.5) * 12, side = 285 + (y - 318) * -0.35 + (n(3, y / 12) - 0.5) * 20; return y < lip || x > side ? null : tone(r, (y < lip + 3 ? 1 : 0.55 - (y - lip) / 150) + (n(x / 10, y / 8) - 0.5) * 0.3, x, y, 0.4); });
  for (let i = 0; i < 70; i++) { const x = (i * 37) % 270; l.line(x, 318, x + ((i * 7) % 7) - 3, 310 - ((i * 11) % 8), r[i % 5 === 0 ? 4 : 2]!); }
  return l;
}

// ---- capítulo 2
const OAK = ramp('#0c1510', '#18281c', '#2a3f28', '#4a5e38', '#8a9858'), MOSS = ramp('#0a1a14', '#12301f', '#1f4d2b', '#35733a', '#6fa84e', '#c8d878');
function woodsFar(): Img { const l = layer(); ridge(l, 250, 80, 120, 44, ramp('#2a5048', '#3a6a58', '#5a8a68', '#8ab080')); factory(l, 612, 262, 0.7, ramp('#20302e', '#30443e', '#466052', '#6a8468'), hex('#ffb04a'), hex('#56605a'), 14); canopy(l, 262, ramp('#1a4038', '#275a48', '#3a7a54', '#5c9a5c', '#a8c878'), 24, 61, 6); return l; }
/** Troncos antigos, com raízes, musgo e luz entre eles. */
function woodsNear(): Img {
  const l = layer(), n = noise(19), rnd = seeded(72);
  l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, (x, y) => { const top = 330 - n(x / 70, 2) * 26; return y < top ? null : tone(MOSS, 0.6 - (y - top) / 130 + (n(x / 8, y / 5) - 0.5) * 0.4, x, y, 0.5); });
  for (const [x, w, lean] of [[46, 34, 6], [178, 22, -5], [290, 40, 9], [452, 26, -7], [560, 36, 4], [690, 28, -8]] as const) {
    l.fill(x - w * 2, 0, x + w * 2, 352, (px, py) => { const flare = Math.max(0, (py - 270) / 82) ** 2 * w * 0.9, cx = x + lean * (1 - py / 340), q = w * 0.5 + flare + (n(px / 9, py / 26) - 0.5) * 5, d = Math.abs(px - cx) / q; return d > 1 ? null : tone(OAK, 0.72 - ((px - cx) / q) * 0.42 + (n(px / 3, py / 34) - 0.5) * 0.7 - (d > 0.9 ? 0.2 : 0), px, py, 0.4); });
    for (let i = 0; i < 16; i++) { const y = 200 + rnd() * 140, dx = (rnd() - 0.5) * w * 0.9; l.ball(x + dx, y, 4 + rnd() * 6, 2.5 + rnd() * 3, MOSS); }
    for (const s of [-1, 1]) l.lock(x + s * w * 0.4, 326, x + s * w, 340, x + s * w * 1.6, 356 + rnd() * 8, 6, OAK, 0.3);
  }
  canopy(l, 6, MOSS, 30, 15, 3);
  for (let i = 0; i < 34; i++) { const x = rnd() * SCENE_W, y = 344 + rnd() * 40, s = 10 + rnd() * 14; for (let k = 0; k < 7; k++) { const a = -1.57 + (k - 3) * 0.36; l.lock(x, y, x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s, x + Math.cos(a) * s * 1.3, y + Math.sin(a) * s * 0.5, 1.8, MOSS, 0.5); } }
  return l;
}
/** Onde a mata acabou: tocos até o horizonte, e uma última árvore de pé, à direita, que a cena derruba. */
function stumps(): Img {
  const l = layer(), n = noise(28), rnd = seeded(5), e = ramp('#1a100e', '#33211a', '#543826', '#7a5638', '#a88050'), cut = ramp('#8a5f42', '#c48a5a', '#f0c080');
  l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, (x, y) => { const top = 270 - n(x / 90, 4) * 20; return y < top ? null : tone(e, 0.85 - (y - top) / 190 + (n(x / 12, y / 6) - 0.5) * 0.4, x, y, 0.6); });
  for (let row = 0; row < 6; row++) for (let i = 0; i < 26 - row * 3; i++) { const s = 0.45 + row * 0.3, x = rnd() * SCENE_W, y = 276 + row * 20 + rnd() * 10; for (const d of [-1, 1]) l.limb(x, y - 2 * s, x + d * 11 * s, y + 3 * s, 3 * s, s, e); l.limb(x, y, x, y - 9 * s, 7 * s, 6.4 * s, e); l.ball(x, y - 9 * s, 6.6 * s, 3 * s, cut); }
  return l;
}
/** Pátio da fábrica por dentro: fornos, canos e uma claraboia vermelha. */
function yard(): Img {
  const l = layer(), n = noise(39), b = ramp('#120b10', '#22141a', '#3a2226', '#5a3630', '#8a5540'), ir = ramp('#14131c', '#262733', '#434656', '#6c7086', '#a4a9bc'), hot = ramp('#c2380f', '#ff8a2a', '#ffd76b', '#fff6d0');
  each(l, (x, y) => tone(b, 0.34 + 0.4 * Math.max(0, 1 - Math.hypot(x - 380, (y - 240) * 1.2) / 380) - ((y % 16 < 1 || (x + (Math.floor(y / 16) % 2) * 16) % 32 < 1) ? 0.18 : 0) + (n(x / 20, y / 20) - 0.5) * 0.2, x, y, 0.4));
  for (const x of [96, 232, 528, 664]) { l.limb(x, 344, x, 0, 13, 13, ir); for (const y of [60, 150, 240, 330]) { l.rect(x - 17, y, 34, 8, ir[3]!); l.rect(x - 17, y, 34, 2, ir[4]!); } }
  for (const y of [38, 108]) { l.limb(0, y, SCENE_W, y, 9, 9, ir); for (let x = 30; x < SCENE_W; x += 92) l.rect(x, y - 12, 8, 24, ir[3]!); }
  for (const x of [164, 596]) { l.fill(x - 46, 176, x + 46, 344, (px, py) => (py < 222 && Math.hypot(px - x, py - 222) > 46 ? null : tone(ir, 0.75 - (px - x) / 120, px, py, 0.3))); l.fill(x - 30, 214, x + 30, 330, (px, py) => (py < 244 && Math.hypot(px - x, py - 244) > 30 ? null : tone(hot, 0.2 + (py - 214) / 150 + (n(px / 7, py / 12) - 0.5) * 0.7, px, py, 0.7))); for (let k = -2; k <= 2; k++) l.rect(x + k * 12 - 1, 216, 3, 114, ir[0]!); }
  l.fill(0, 340, SCENE_W - 1, SCENE_H - 1, (x, y) => tone(ir, 0.55 - (y - 340) / 130 - (y % 20 < 1 || (x + y) % 64 < 1 ? 0.25 : 0) + (n(x / 9, y / 5) - 0.5) * 0.2, x, y, 0.5));
  return l;
}
/** O rio no fim do dia, com a outra margem na névoa. A barca é da cena. */
function river(): Img {
  const l = layer(), n = noise(52), w = ramp('#0e2a3a', '#164454', '#226a70', '#4fa090', '#a8d8a8', '#ffe6a0');
  ridge(l, 214, 50, 100, 71, ramp('#1f4a50', '#2f6660', '#4f8a74', '#8ab890')); canopy(l, 220, ramp('#12363a', '#1c4f4a', '#2c6a54', '#4a8a5c', '#a8c878'), 18, 23, 4);
  l.fill(0, 262, SCENE_W - 1, SCENE_H - 1, (x, y) => { const d = (y - 262) / 138, sun = Math.max(0, 1 - Math.abs(x - 470) / (24 + d * 90)); return tone(w, 0.3 - d * 0.16 + sun * 0.6 * (n(x / 16, y / 2) > 0.45 ? 1 : 0.25) + (n(x / (20 + d * 40), y / (2 + d * 4)) - 0.5) * 0.5, x, y, 0.6); });
  l.fill(0, 300, 210, SCENE_H - 1, (x, y) => { const lip = 340 + ((x - 60) / 150) ** 3 * 34 + (n(x / 14, 1) - 0.5) * 8; return y < lip ? null : tone(MOSS, 0.75 - (y - lip) / 70 + (n(x / 6, y / 5) - 0.5) * 0.4, x, y, 0.5); });
  return l;
}

/** Janela e chaminé de cada casa da vila, para a cena acender: [janela x, y, tamanho, chaminé x, y]. */
export const WINDOWS: [number, number, number, number, number][] = [];
/** A vila de ferreiros ao pé do vulcão, com as janelas apagadas. As luzes, quando voltam, são da cena. */
function village(): Img {
  const l = layer(), n = noise(47), rnd = seeded(21), v = ramp('#1a1018', '#2e1a20', '#4a2a2a', '#6a4038', '#8a5a48'), b = ramp('#120c12', '#241a22', '#3a2c34', '#544248', '#74605e'), roof = ramp('#0f0d16', '#1f1c2a', '#343042', '#4e4a60');
  l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, (x, y) => { const d = Math.abs(x - 470), top = 122 + Math.max(0, d - 46) * 0.62 + (n(x / 26, 3) - 0.5) * 22 + (d < 46 ? 10 - d * 0.1 : 0); return y < top ? null : tone(v, 0.62 - (x - 470) / 900 - (y - top) / 520 + (n(x / 16, y / 26) - 0.5) * 0.5, x, y, 0.6); });
  l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, (x, y) => (y < 292 - n(x / 70, 8) * 16 ? null : tone(b, 0.42 - (y - 280) / 260 + (n(x / 14, y / 5) - 0.5) * 0.4, x, y, 0.6)));
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row; i++) {
    const s = 0.7 + row * 0.34, x = Math.round(30 + i * (90 + row * 14) + rnd() * 26 + row * 22), y = 298 + row * 30, w = Math.round(28 * s), hh = Math.round(34 * s);
    l.fill(x - w, y - hh, x + w, y, (px, py) => tone(b, 0.66 - (px - x) / (w * 4) - row * 0.05 - ((py - y + 400) % 8 === 0 ? 0.16 : 0), px, py, 0.3)); l.poly([[x - w - 7, y - hh + 3], [x, y - hh - 26 * s], [x + w + 7, y - hh + 3]], (px, py) => tone(roof, 0.7 - (px - x) / (w * 3) - ((py + 400) % 6 === 0 ? 0.2 : 0), px, py, 0.2));
    WINDOWS.push([x - Math.round(w * 0.55), Math.round(y - hh * 0.72), Math.round(12 * s), x + Math.round(w * 0.4 + 4 * s), Math.round(y - hh - 34 * s)]);
    l.rect(x + Math.round(w * 0.4), Math.round(y - hh - 34 * s), Math.round(9 * s), Math.round(26 * s), b[2]!); l.rect(x - Math.round(w * 0.55), Math.round(y - hh * 0.72), Math.round(12 * s), Math.round(12 * s), hex('#0a1018')); l.rect(x + Math.round(w * 0.2), Math.round(y - hh * 0.66), Math.round(11 * s), Math.round(23 * s), roof[1]!);
  }
  return l;
}
/** Só os rios de lava do vulcão: a cena os põe por cima quando ele acorda. */
function lava(): Img {
  const l = layer(), n = noise(47), hot = ramp('#c2380f', '#ff8a2a', '#ffd76b');
  for (const [x0, k, end] of [[462, 1, 262], [500, -0.6, 246], [440, 0.4, 226], [480, 0.1, 214]] as const) { let x: number = x0; for (let y = 128; y < end; y++) { x += (n(y / 9, x0) - 0.5) * 3 - k * 0.5; const w = 3 - ((y - 128) / (end - 128)) * 2; for (let q = -3; q <= 3; q++) if (Math.abs(q) < w) l.set(Math.round(x + q), y, hot[Math.abs(q) < 1 ? 2 : Math.abs(q) < 2 ? 1 : 0]!); } }
  l.ball(470, 130, 40, 5, hot, 0.2); return l;
}
/** Dentro do vulcão: pilares de basalto, correntes e uma cachoeira de lava ao fundo. */
function forge(): Img {
  const l = layer(), n = noise(58), r = ramp('#0f090d', '#201318', '#372226', '#543632', '#7a5040'), hot = ramp('#8a1f0c', '#e0561c', '#ff9a34', '#ffd76b', '#fff6d0'), ir = ramp('#14131c', '#262733', '#434656', '#6c7086');
  each(l, (x, y) => tone(r, 0.22 + 0.55 * Math.max(0, 1 - Math.hypot(x - 380, (y - 250) * 1.1) / 400) + (n(x / 24, y / 40) - 0.5) * 0.4, x, y, 0.6));
  for (const [x, w] of [[380, 34], [120, 11], [650, 15]] as const) l.fill(x - w * 1.6, 0, x + w * 1.6, 344, (px, py) => { const q = w * (0.8 + py / 700) + (n(px / 5, py / 30) - 0.5) * 9, d = Math.abs(px - x) / q; return d > 1 ? null : tone(hot, 0.86 - d * 0.6 + (n(px / 4, py / 22) - 0.5) * 0.5, px, py, 0.6); });
  for (const [x, w] of [[40, 40], [226, 26], [548, 30], [724, 44]] as const) l.fill(x - w, 0, x + w, 352, (px, py) => { const col = Math.floor((px - x + w) / 11), lit = px < x === x < 380 ? -0.12 : 0.24; return tone(r, 0.34 + lit + ((px - x + w) % 11 < 1 ? -0.24 : 0) + (n(col * 3, Math.floor(py / (34 + col * 5))) - 0.5) * 0.3, px, py, 0.4); });
  for (const x of [178, 300, 470, 606]) for (let y = 0; y < 90 + (x % 70); y += 9) l.ring(x, y, y % 18 ? 4 : 5, 2, ir[y % 18 ? 2 : 3]!);
  l.fill(0, 340, SCENE_W - 1, SCENE_H - 1, (x, y) => tone(ir, 0.5 - (y - 340) / 130 + 0.4 * Math.max(0, 1 - Math.abs(x - 380) / 150) - (y % 20 < 1 || (x + y) % 64 < 1 ? 0.25 : 0) + (n(x / 9, y / 5) - 0.5) * 0.2, x, y, 0.5));
  return l;
}

/** As chaminés da Companhia até perder de vista, e uma serra branca no fim delas. A fumaça que corre é da cena. */
export const STACKS: [number, number][] = [];
function stacks(): Img {
  const l = layer(), far = ramp('#241c2c', '#33283a', '#4a3a4a'), mid = ramp('#17121c', '#261d2a', '#3c2e3c', '#5a4650'), near = ramp('#0b080f', '#15101a', '#251c28', '#3a2c38'), lit = hex('#ff9a3d'), none: RGBA = [0, 0, 0, 0];
  ridge(l, 262, 120, 90, 33, ramp('#6a7890', '#9aaac0', '#ccd8e6', '#f2f8ff')); l.fill(0, 0, 470, SCENE_H - 1, (x, y) => (y > 288 + Math.max(0, x - 330) * 0.62 + Math.sin(x / 7) * 1.5 ? tone(far, 0.4, x, y, 0.5) : null));
  for (const [x, s] of [[60, 0.55], [180, 0.5], [300, 0.46], [400, 0.36]] as const) factory(l, x, 300, s, far, lit, none, 3 + x);
  for (const [x, s] of [[20, 1], [190, 0.9], [350, 0.74]] as const) factory(l, x, 336, s, mid, lit, none, 5 + x);
  factory(l, 105, 384, 1.45, near, lit, none, 9); factory(l, 330, 392, 1.1, near, lit, none, 13);
  const n = noise(14); l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, (x, y) => (y < 352 + (n(x / 40, 2) - 0.5) * 12 ? null : tone(near, 0.5 - (y - 350) / 90, x, y, 0.5)));
  for (const [x, b, s] of [[20, 336, 1], [190, 336, 0.9], [350, 336, 0.74], [105, 384, 1.45], [330, 392, 1.1], [60, 300, 0.55], [300, 300, 0.46], [400, 300, 0.36]] as const) for (const [dx, h] of [[-38, 96], [-22, 82], [6, 118], [24, 104], [46, 74]] as const) STACKS.push([Math.round(x + dx * s), Math.round(b - h * s)]);
  return l;
}
/** As Ruínas de Gelo: um templo quebrado diante de um lago que nunca derreteu. */
function ruins(): Img {
  const l = layer(), n = noise(66), snow = ramp('#5a7aa0', '#8aaac8', '#bcd4e8', '#e6f2fc', '#ffffff'), st = ramp('#1c2c48', '#304a6c', '#547698', '#86a8c4', '#c4dcec'), ice = ramp('#0c2440', '#1c4468', '#3a7498', '#7cb8d0', '#d4f2fc');
  ridge(l, 236, 130, 100, 41, snow); ridge(l, 262, 60, 60, 12, ramp('#46688e', '#7090b2', '#a6c0d8', '#dcecf8'));
  l.poly([[250, 150], [380, 100], [510, 150]], (x, y) => tone(st, 0.8 - (x - 250) / 420 - (y - 100) / 160, x, y, 0.4)); l.rect(244, 150, 272, 11, st[3]!); l.rect(244, 150, 272, 3, snow[4]!);
  for (const [x, h, w] of [[264, 108, 9], [310, 108, 9], [356, 108, 9], [404, 108, 9], [450, 72, 9], [496, 108, 9], [150, 60, 11], [196, 34, 11], [566, 84, 11], [628, 46, 12]] as const) {
    l.fill(x - w, 268 - h, x + w, 268, (px, py) => (py < 268 - h + (h < 100 ? n(px / 3, x) * 14 : 0) ? null : tone(st, 0.85 - (px - x + w) / (w * 2.6) - ((px + 400) % 5 === 0 ? 0.14 : 0), px, py, 0.3))); l.rect(x - w - 3, 262, w * 2 + 6, 7, st[3]!); if (h > 100) l.rect(x - w - 3, 268 - h, w * 2 + 6, 6, st[4]!); else l.ball(x, 268 - h + 6, w, 4, snow);
  }
  l.fill(330, 176, 430, 262, (x, y) => (Math.hypot(x - 380, Math.min(0, y - 214)) > 26 ? null : tone(ramp('#081428', '#10284a', '#1c4470'), 0.8 - (y - 176) / 120, x, y, 0.4)));
  l.fill(0, 0, SCENE_W - 1, SCENE_H - 1, (x, y) => (y < 264 + (n(x / 34, 4) - 0.5) * 8 || y > 292 ? null : tone(snow, 0.9 - (y - 262) / 50 + (n(x / 9, y / 4) - 0.5) * 0.2, x, y, 0.4)));
  l.fill(0, 284, SCENE_W - 1, SCENE_H - 1, (x, y) => (y < 286 + (n(x / 26, 7) - 0.5) * 8 ? null : tone(ice, 0.8 - (y - 286) / 210 + 0.12 * Math.max(0, 1 - Math.abs(x - 380) / 200) + (n(x / 70 + y / 40, y / 22) - 0.5) * 0.35, x, y, 0.35)));
  // gelo, não água: reflexos retos das colunas, riscos de vento e montes de neve parados em cima
  for (const x of [264, 310, 356, 404, 496, 150, 566]) for (let y = 292; y < 344; y++) for (let q = -8; q <= 8; q++) if ((x + q + y) % 2 === 0) l.set(x + q, y, ice[1]!);
  const rnd = seeded(19); for (let i = 0; i < 70; i++) { const x = rnd() * SCENE_W, y = 298 + rnd() * 98, w = 12 + rnd() * 46; l.line(x, y, x + w, y - w * 0.22, ice[i % 3 ? 3 : 4]!); }
  for (let i = 0; i < 16; i++) { const k = 0.6 + rnd() * 1.6; l.ball(rnd() * SCENE_W, 300 + i * 6, 22 * k, 3 * k, snow); }
  return l;
}

/** O lago na mão da Companhia: canais retos, blocos empilhados, guindastes e trenós. */
function icework(): Img {
  const l = layer(), n = noise(67), snow = ramp('#5a7aa0', '#8aaac8', '#bcd4e8', '#e6f2fc', '#ffffff'), ice = ramp('#0c2440', '#1c4468', '#3a7498', '#7cb8d0', '#d4f2fc'), dark = ramp('#15161f', '#262936', '#414656', '#666c80'), brass = hex('#d9a23a');
  ridge(l, 246, 110, 100, 41, ramp('#6a7888', '#8a98a8', '#b0bcc8', '#d8e0e8'));
  for (const [x, h] of [[90, 150], [330, 178], [610, 140]] as const) { for (const s of [-1, 1]) l.limb(x + s * 20, 290, x + s * 5, 290 - h, 3, 2.4, dark); for (let y = 0; y < h - 10; y += 18) l.line(x - 19 + y * 0.09, 290 - y, x + 19 - y * 0.09, 278 - y, dark[2]!); l.limb(x - 34, 290 - h + 8, x + 96, 290 - h - 16, 3.4, 2.4, dark); l.line(x + 86, 290 - h - 14, x + 86, 236, dark[3]!); l.rect(x + 72, 236, 28, 24, ice[3]!); l.rect(x + 72, 236, 28, 5, ice[4]!); l.disc(x, 290 - h, 5, brass); }
  l.fill(0, 270, SCENE_W - 1, SCENE_H - 1, (x, y) => (y < 276 + (n(x / 30, 7) - 0.5) * 8 ? null : tone(snow, 0.66 - (y - 276) / 260 + (n(x / 50, y / 14) - 0.5) * 0.4, x, y, 0.5)));
  const cut = (x0: number, y0: number, x1: number, y1: number, w: number): void => l.poly([[x0, y0], [x1, y1], [x1 + w * 2, y1], [x0 + w, y0]], (x, y) => (y < y0 + 4 ? ice[0]! : tone(ice, 0.28 + (n(x / 20, y / 5) - 0.5) * 0.3, x, y, 0.4)));
  cut(210, 296, 120, 400, 60); cut(500, 296, 560, 400, 70); l.fill(0, 318, SCENE_W - 1, 336, (x, y) => (y < 320 ? ice[0]! : tone(ice, 0.24 + (n(x / 18, y / 4) - 0.5) * 0.3, x, y, 0.4)));
  for (const [x, y, k] of [[20, 312, 1], [52, 312, 1], [36, 290, 1], [388, 312, 1.1], [424, 312, 1.1], [406, 287, 1.1], [690, 314, 1.2], [728, 314, 1.2], [320, 388, 1.6], [372, 388, 1.6], [346, 352, 1.6], [660, 392, 1.7]] as const) { const w = 30 * k, h = 23 * k; l.rect(x, y - h, w, h, ice[2]!); l.rect(x, y - h, w, 5 * k, ice[4]!); l.rect(x + w - 4 * k, y - h, 4 * k, h, ice[1]!); l.line(x + 4, y - h + 9, x + 4, y - 4, ice[3]!, 2); }
  return l;
}
/** Dentro das ruínas: colunas, um teto que falta, e a claridade que entra por ele. */
function icehall(): Img {
  const l = layer(), n = noise(68), st = ramp('#0f1c34', '#1c3050', '#304c70', '#4e7294', '#7a9cb8', '#b0cce0'), ice = ramp('#2f7aa8', '#7cc0e0', '#c4ecfa', '#ffffff'), snow = ramp('#5a7aa0', '#8aaac8', '#bcd4e8', '#e6f2fc', '#ffffff');
  each(l, (x, y) => tone(st, 0.2 + 0.62 * Math.max(0, 1 - Math.hypot((x - 380) * 0.75, y - 60) / 330) + (n(x / 40, y / 60) - 0.5) * 0.2 - ((y % 34 < 1 || (x + (Math.floor(y / 34) % 2) * 30) % 60 < 1) ? 0.1 : 0), x, y, 0.5));
  for (const [x, w] of [[60, 26], [190, 20], [286, 15], [474, 15], [570, 20], [700, 26]] as const) { l.fill(x - w, 0, x + w, 330, (px, py) => tone(st, 0.86 - Math.abs(px - 380 + (x < 380 ? -60 : 60)) / 700 - (px - x + w) / (w * 3) - ((px + 400) % 7 < 1 ? 0.12 : 0) + (n(px / 5, py / 30) - 0.5) * 0.1, px, py, 0.3)); l.rect(x - w - 5, 318, w * 2 + 10, 14, st[4]!); l.rect(x - w - 5, 318, w * 2 + 10, 3, st[5]!); }
  const rnd = seeded(8); for (let i = 0; i < 34; i++) { const x = rnd() * SCENE_W, h = 14 + rnd() * 66, w = 3 + h * 0.07; l.fill(x - w, 0, x + w, h, (px, py) => (Math.abs(px - x) > w * (1 - py / h) ? null : ice[px < x ? 2 : 1]!)); }
  l.fill(0, 322, SCENE_W - 1, SCENE_H - 1, (x, y) => (y < 326 + (n(x / 26, 7) - 0.5) * 12 ? null : tone(snow, 0.5 + 0.4 * Math.max(0, 1 - Math.abs(x - 380) / 240) - (y - 326) / 190 + (n(x / 40, y / 10) - 0.5) * 0.3, x, y, 0.5)));
  return l;
}
/** O fundo do lago: blocos com gente dentro, até onde a luz alcança. */
function lakebed(): Img {
  const l = layer(), n = noise(69), sea = ramp('#020a18', '#06182e', '#0e2f50', '#1c5478', '#4a94b4'), rnd = seeded(77);
  each(l, (x, y) => tone(sea, 0.66 - y / 480 + (n(x / 60 + y / 90, y / 200) - 0.5) * 0.3 - Math.abs(x - 380) / 1500, x, y, 0.6));
  for (let i = 0; i < 26; i++) { const deep = i / 26, x = rnd() * SCENE_W, y = 250 + deep * 140, k = 0.5 + deep * 0.9, w = 17 * k, h = 32 * k; l.fill(x - w, y - h, x + w, y, (px, py) => (py < y - h + 3 ? sea[4]! : mix(sea[2]!, sea[3]!, 0.3 + 0.4 * Math.sin(px * 0.2)))); l.ball(x, y - h * 0.68, 3.4 * k, 3.8 * k, [sea[4]!, sea[4]!]); l.limb(x, y - h * 0.5, x, y - h * 0.16, 3.4 * k, 3 * k, [sea[4]!, sea[4]!]); }
  l.fill(0, 372, SCENE_W - 1, SCENE_H - 1, (x, y) => (y < 382 + (n(x / 40, 7) - 0.5) * 18 ? null : tone(sea, 0.12 + (n(x / 20, y / 6) - 0.5) * 0.2, x, y, 0.5)));
  return l;
}
/** A Torre dos Raios, ao longe. O raio é da cena. */
function tower(): Img {
  const l = layer(), r = ramp('#0b0a16', '#191830', '#2e2c50', '#4c4a78', '#7a78a8'), brass = ramp('#3a2a10', '#8c6a30', '#f2d68c'); ridge(l, 330, 90, 80, 21, r.slice(0, 4)); ridge(l, 372, 60, 40, 5, r.slice(0, 3));
  for (let i = 0; i < 8; i++) { const y = 356 - i * 36, w = 46 - i * 4.2; l.fill(380 - w, y - 36, 380 + w, y, (x, py) => tone(r, 0.62 - (x - 380 + w) / (w * 3) - (py % 12 < 1 ? 0.14 : 0), x, py, 0.4)); l.rect(380 - w - 5, y - 38, w * 2 + 10, 5, brass[1]!); l.rect(380 - w - 5, y - 38, w * 2 + 10, 1, brass[2]!); for (let k = -1; k <= 1; k++) l.rect(380 + k * w * 0.55 - 2, y - 24, 5, 9, hex('#ffe95e', 200)); }
  l.limb(380, 70, 380, 16, 3.4, 1.6, brass); l.ball(380, 15, 7, 7, brass, 0.2); for (const s of [-1, 1]) l.limb(380 + s * 14, 72, 380 + s * 18, 44, 2, 1.4, brass);
  return l;
}

/** Torre: a rua ao pé dela. Casas estreitas, e um vidro aceso em cada parede. */
function towerStreet(dark = false): Img {
  const l = layer(), n = noise(81), rnd = seeded(81), wall = ramp('#100e20', '#1e1a34', '#322c50', '#4c4470', '#6e6494'), roof = ramp('#0c0a18', '#1a1630', '#2c2648', '#443c66'), cob = ramp('#14122a', '#242044', '#3a3462', '#565086', '#7e78ae'), lit = hex(dark ? '#ffb04a' : '#ffe95e'), dim = hex(dark ? '#2a2444' : '#6a5a9a'), some = dark ? 0.93 : 0.42;
  l.fill(0, 292, SCENE_W - 1, 326, (x, y) => tone(cob, 0.24 + (y - 292) / 200 + (n(x / 14, y / 3) - 0.5) * 0.3, x, y, 0.4));
  for (const [row, base, k] of [[0, 300, 0.72], [1, 326, 1]] as const) for (let x = -20; x < SCENE_W + 20;) {
    const w = Math.round((54 + rnd() * 40) * k), h = Math.round((92 + rnd() * 66) * k), X = Math.round(x), top = base - h, gable = 20 * k; if (row === 1 && X + w > 300 && X < 460) { x += w; continue; } // a rua abre para a torre
    l.fill(X, top, X + w, base, (px, py) => tone(wall, 0.62 - row * 0.12 - (px - X) / w * 0.3 + ((py - top) % 11 < 1 ? -0.14 : 0) + (n(px / 6, py / 6) - 0.5) * 0.2, px, py, 0.4));
    l.poly([[X - 4, top + 2], [X + w / 2, top - gable * 1.5], [X + w + 4, top + 2]], (px, py) => tone(roof, 0.75 - (px - X) / w * 0.5 + (py % 5 < 1 ? -0.2 : 0), px, py, 0.4)); l.rect(X + w * 0.7, top - gable * 1.6, 7 * k, 18 * k, roof[2]!);
    for (let y = top + 14 * k; y < base - 24 * k; y += 25 * k) for (let q = X + 9 * k; q < X + w - 12 * k; q += 19 * k) { const on = rnd(); l.rect(q - 1, y - 1, 11 * k + 2, 14 * k + 2, roof[0]!); l.rect(q, y, 11 * k, 14 * k, on > some ? lit : dim); if (on > some) l.rect(q, y, 11 * k, 3 * k, hex('#fff6b0')); l.rect(q + 5 * k, y, 1, 14 * k, roof[1]!); }
    if (row === 1) { const gx = X + w * 0.5; l.rect(gx - 13, base - 40, 26, 40, roof[0]!); l.rect(gx - 11, base - 38, 22, 38, wall[1]!); l.rect(gx + 6, base - 20, 2, 3, BRASS_DOT); }
    x += w + 2;
  }
  l.fill(0, 326, SCENE_W - 1, SCENE_H - 1, (x, y) => { const d = (y - 326) / 74, rowH = 5 + d * 7, r = Math.floor((y - 326) / rowH), sx = (x + (r % 2) * 9 + n(r * 3.1, 4) * 12) % (16 + d * 10); const slab = n(Math.floor((x + (r % 2) * 9) / (16 + d * 10)) * 3.3, r * 5.1); return tone(cob, sx < 1.4 || (y - 326) % rowH < 1.2 ? 0.06 : 0.36 + d * 0.2 + (slab - 0.5) * 0.5 - Math.abs(x - 380) / 1500, x, y, 0.4); });
  for (const x of [150, 292, 468, 620]) { l.limb(x, 344, x, 258, 2.4, 1.8, COPPERY); l.rect(x - 7, 244, 14, 16, roof[0]!); l.rect(x - 5, 246, 10, 12, dark ? dim : lit); l.rect(x - 9, 241, 18, 3, COPPERY[2]!); l.ball(x, 344, 6, 3, COPPERY); }
  for (const x of [150, 292, 468]) { const to = x === 292 ? 468 : x + 142; for (let q = 0; q <= 1; q += 0.004) l.set(x + (to - x) * q, 247 + Math.sin(q * 3.14) * 15, roof[0]!); } // os fios
  return l;
}
const BRASS_DOT = hex('#f2d68c'), COPPERY = ramp('#33150e', '#6b2e1a', '#a8522a', '#d98548', '#ffc488');
/** A sala do para-raios: um arco aberto para a tempestade, bobinas nas paredes e o piso de pedra. */
function rodRoom(): Img {
  const l = layer(), n = noise(82), st = ramp('#0c0b1c', '#1a1834', '#2c2a50', '#444276', '#6462a0', '#9a98cc'), fl = ramp('#100e22', '#201d3c', '#36325c', '#524e82', '#7a76ac');
  each(l, (x, y) => { const dx = (x - 380) / 176, inside = Math.abs(dx) < 1 && y > 210 - Math.sqrt(1 - dx * dx) * 178; if (inside && y < 322) return null; const rim = Math.hypot((x - 380) / 176, Math.min(0, y - 210) / 178), off = Math.floor(y / 22) % 2 ? 21 : 0, joint = y % 22 < 1 || (x + off) % 42 < 1; return tone(st, 0.42 + (rim < 1.12 && Math.abs(x - 380) < 200 ? 0.28 : 0) - Math.abs(x - 380) / 1100 + (n(x / 40, y / 40) - 0.5) * 0.24 - (joint ? 0.16 : 0), x, y, 0.5); });
  for (const x of [66, 144, 616, 694]) { l.fill(x - 13, 60, x + 13, 322, (px, py) => tone(st, 0.7 - Math.abs(px - x + 4) / 22 + (py % 40 < 2 ? -0.3 : 0), px, py, 0.3)); for (let y = 96; y < 300; y += 7) l.limb(x - 17, y, x + 17, y + 2, 2.4, 2.4, COPPERY); l.ball(x, 78, 20, 11, COPPERY, 0.2); l.rect(x - 22, 312, 44, 12, st[4]!); }
  for (const s of [-1, 1]) { l.limb(380 + s * 236, 0, 380 + s * 236, 60, 2.6, 2.6, COPPERY); l.limb(380 + s * 236, 60, 380 + s * 330, 70, 2.6, 2.6, COPPERY); }
  l.fill(0, 322, SCENE_W - 1, SCENE_H - 1, (x, y) => { const d = (y - 322) / 78, px = (x - 380) / (0.55 + d * 0.8); return tone(fl, (y - 322 < 2 ? 0.95 : 0.42 + d * 0.2) - Math.abs(x - 380) / 900 - (Math.abs(((px % 60) + 60) % 60) < 1.6 || [14, 34, 60].some((q) => Math.abs(y - 322 - q) < 1) ? 0.26 : 0) + (n(x / 30, y / 9) - 0.5) * 0.24, x, y, 0.5); });
  return l;
}
/** O topo: o parapeito baixo, os mastros e o trilho de cobre correndo no chão. */
function towerTop(): Img {
  const l = layer(), n = noise(83), st = ramp('#0e0d20', '#1e1c3c', '#322f5a', '#4e4a80', '#726ea8', '#a8a4d6');
  l.fill(0, 262, SCENE_W - 1, 300, (x, y) => (y < 270 && x % 46 > 27 ? null : tone(st, (y < 272 ? 0.86 : 0.5) - (y % 12 < 1 || (x + (Math.floor(y / 12) % 2) * 17) % 34 < 1 ? 0.2 : 0) + (n(x / 20, y / 12) - 0.5) * 0.2, x, y, 0.4)));
  l.fill(0, 300, SCENE_W - 1, SCENE_H - 1, (x, y) => { const d = (y - 300) / 100, px = (x - 380) / (0.5 + d * 0.9); return tone(st, (y < 302 ? 0.1 : 0.38 + d * 0.24) - Math.abs(x - 380) / 1100 - (Math.abs(((px % 70) + 70) % 70) < 1.5 || [16, 40, 72].some((q) => Math.abs(y - 300 - q) < 1) ? 0.22 : 0) + (n(x / 26, y / 8) - 0.5) * 0.24, x, y, 0.5); });
  for (const [ry, c, w] of [[42, 1, 3], [40, 3, 2], [39, 4, 1]] as const) for (let a = 0; a < 6.284; a += 0.0016) for (let q = 0; q < w; q++) l.set(380 + Math.cos(a) * 330, 344 + Math.sin(a) * ry + q, COPPERY[c]!);
  for (const x of [40, 176, 584, 720]) { l.limb(x, 300, x, 118, 5, 2.6, st); for (let y = 160; y < 290; y += 26) l.rect(x - 7, y, 14, 4, COPPERY[2]!); l.ball(x, 114, 8, 8, COPPERY, 0.2); l.limb(x, 108, x, 84, 1.8, 1, COPPERY); l.rect(x - 12, 292, 24, 10, st[4]!); }
  return l;
}
/** A cidade vista de cima, só telhados. As luzes são da cena, para poderem se apagar. */
function roofs(): Img {
  const l = layer(), rnd = seeded(84), r = ramp('#08070f', '#12101f', '#201c36', '#322c50', '#4a4270'); ridge(l, 214, 50, 90, 22, r.slice(0, 3));
  for (let row = 0; row < 9; row++) { const base = 236 + row * row * 2.3 + row * 4, k = 0.32 + row * 0.13; for (let x = -30 + rnd() * 20; x < SCENE_W + 20;) { const w = (22 + rnd() * 26) * k, h = (20 + rnd() * 26) * k, X = x; l.fill(X, base - h, X + w, SCENE_H - 1, (px, py) => tone(r, 0.34 + row * 0.035 - (px - X) / w * 0.2 - (py - base + h) / 260, px, py, 0.3)); l.poly([[X - 2, base - h + 1], [X + w / 2, base - h - w * 0.42], [X + w + 2, base - h + 1]], (px, py) => tone(r, 0.62 + row * 0.03 - (px - X) / w * 0.4, px, py, 0.3)); x += w + rnd() * 5 * k; } }
  return l;
}
/** Uma cozinha à noite: a mesa posta para três e um relógio que só marca o turno. */
function supper(): Img {
  const l = layer(), n = noise(85), wall = ramp('#1a1018', '#2e1c26', '#4a2e36', '#6a4444', '#8e6452'), wood = ramp('#1a0f12', '#33201c', '#54362a', '#7a5238', '#a87a50'), lin = ramp('#6a6478', '#9a94a0', '#ccc6c4', '#f0ead8');
  each(l, (x, y) => tone(wall, 0.24 + 0.5 * Math.max(0, 1 - Math.hypot((x - 380) * 0.8, y - 130) / 300) + (n(x / 30, y / 30) - 0.5) * 0.14 - (x % 38 < 1 ? 0.06 : 0) + (y > 250 && y < 254 ? 0.2 : 0) - (y > 254 ? 0.08 : 0), x, y, 0.5));
  l.rect(86, 60, 132, 124, wood[1]!); l.rect(92, 66, 120, 112, hex('#141030')); for (let i = 0; i < 26; i++) l.rect(94 + ((i * 37) % 112), 118 + ((i * 23) % 56), 2, 3, hex('#ffe95e', 170)); l.rect(150, 66, 4, 112, wood[2]!); l.rect(92, 120, 120, 4, wood[2]!); l.rect(80, 184, 144, 7, wood[3]!);
  l.disc(566, 104, 44, wood[0]!); l.disc(566, 104, 41, COPPERY[2]!); l.disc(566, 104, 36, lin[3]!); l.disc(566, 104, 33, lin[2]!); // os ponteiros são da cena
  l.rect(380 - 1, 0, 2, 62, wood[0]!); l.poly([[356, 78], [368, 60], [392, 60], [404, 78]], COPPERY[2]!); l.rect(368, 78, 24, 5, hex('#ffe6a0'));
  l.fill(0, 330, SCENE_W - 1, SCENE_H - 1, (x, y) => tone(wood, 0.24 + (y - 330) / 300 - (Math.abs(((x - 380) / (0.6 + (y - 330) / 90)) % 44) < 1.4 ? 0.2 : 0) + (n(x / 40, y / 3) - 0.5) * 0.2, x, y, 0.4));
  l.poly([[190, 272], [570, 272], [604, 304], [156, 304]], (x, y) => tone(lin, 0.62 + (y - 272) / 140 - Math.abs(x - 380) / 520, x, y, 0.4)); l.poly([[156, 304], [604, 304], [604, 322], [156, 322]], (x, y) => tone(lin, 0.28 - Math.abs(x - 380) / 900 + (x % 23 < 2 ? -0.1 : 0), x, y, 0.4)); for (const x of [180, 572]) l.rect(x, 322, 12, 56, wood[2]!);
  for (const x of [250, 380, 512]) { l.ball(x, 286, 27, 8, lin, 0.3); l.ball(x, 285, 18, 5, ramp('#7a5a3a', '#a87a48', '#c89a5a'), 0.2); l.rect(x + 34, 279, 2, 13, lin[1]!); l.rect(x - 37, 279, 2, 13, lin[1]!); }
  return l;
}

export const SCENES: Record<string, () => Img> = {
  noite_ceu: () => sky(ramp('#070718', '#0f1030', '#1c1d4c', '#33306a', '#5a4680'), { x: 560, y: 92, r: 40, c: ramp('#8f93b8', '#c0c4e0', '#e6e8f8', '#ffffff'), halo: hex('#8a90e0') }, hex('#23224a'), 3, true),
  noite_longe: nightFar, noite_perto: nightNear, noite_frente: nightFore,
  aurora_ceu: () => sky(ramp('#2a2250', '#5a3468', '#a04c62', '#e8804e', '#ffc46a', '#ffe6a0'), { x: 470, y: 232, r: 34, c: ramp('#ffd76b', '#fff0b0', '#ffffff'), halo: hex('#fff0b0') }, hex('#8a4a64'), 12, false),
  aurora_longe: dawnFar, aurora_mata: dawnForest, aurora_penhasco: dawnCliff,
  mata_ceu: () => sky(ramp('#3a7a80', '#6aa890', '#b0cc90', '#f0e0a0', '#fff0c0'), { x: 420, y: 150, r: 26, c: ramp('#fff0b0', '#ffffff'), halo: hex('#fff6d0') }, hex('#a8c8a0'), 18, false),
  tocos_ceu: () => sky(ramp('#3a2a3a', '#6a3c40', '#a8603e', '#e09a50', '#ffd080'), { x: 520, y: 214, r: 30, c: ramp('#ffc46a', '#fff0b0'), halo: hex('#ffd080') }, hex('#5a4040'), 26, false),
  rio_ceu: () => sky(ramp('#1c3054', '#3a5a78', '#7a8a8a', '#d8a878', '#ffe0a0'), { x: 470, y: 196, r: 26, c: ramp('#ffe6a0', '#ffffff'), halo: hex('#ffe6a0') }, hex('#5a6a80'), 34, false),
  mata_longe: woodsFar, mata_perto: woodsNear, tocos: stumps, fabrica: yard, chamines: stacks, gelo: ruins, gelo_obra: icework, gelo_sala: icehall, gelo_fundo: lakebed, torre: tower, torre_rua: () => towerStreet(), torre_rua_noite: () => towerStreet(true), torre_sala: rodRoom, torre_topo: towerTop, torre_alto: roofs, torre_lar: supper, vila: village, vila_lava: lava, forja: forge,
  fuligem_ceu: () => sky(ramp('#3a3440', '#5a4a50', '#8a6a5c', '#c08a60', '#e8b880'), { x: 640, y: 170, r: 22, c: ramp('#e8b880', '#ffe0b0'), halo: hex('#ffd0a0') }, hex('#4a4048'), 51, false),
  gelo_ceu: () => sky(ramp('#1c3460', '#3a6494', '#78a8c8', '#b8dcec', '#e8f8ff'), { x: 380, y: 120, r: 24, c: ramp('#e8f8ff', '#ffffff'), halo: hex('#ffffff') }, hex('#a8c8dc'), 57, false),
  torre_ceu: () => sky(ramp('#0a0818', '#171430', '#2a2450', '#443a70', '#6a5a90'), { x: 150, y: 90, r: 8, c: ramp('#6a5a90', '#8a7ab0'), halo: hex('#4a4078') }, hex('#0f0c20'), 63, false),
  vila_ceu: () => sky(ramp('#0c0a1a', '#221632', '#4a2440', '#8a3a3a', '#d8683a'), { x: 652, y: 118, r: 15, c: ramp('#ff9a3d', '#ffd76b'), halo: hex('#ff8a3a') }, hex('#3a2434'), 44, true), rio: river,
};
