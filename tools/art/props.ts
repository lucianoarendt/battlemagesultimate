import { Img, type RGBA, type Ramp, dither, hex, noise, ramp, seeded, tone } from './raster.ts';

const INK = hex('#0b0d0b');
export type PropSprite = { frames: Img[]; ax: number; ay: number };
/** Tira de quadros de um objeto. (ax, ay) é o ponto que encosta no chão. */
function strip(w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number) => void, ink: RGBA | null = INK): PropSprite {
  return { ax, ay, frames: Array.from({ length: n }, (_, f) => { const l = new Img(w, h).at(ax, ay); draw(l, f); return ink ? l.outline(ink) : l; }) };
}

const GREEN = ramp('#0c2a16', '#143d1f', '#1f5a2b', '#2f7d3a', '#4a9c4a', '#7cc26a');
const BARK = ramp('#1f130c', '#3a2416', '#5a3a22', '#7d5433');
const STONE = ramp('#23252c', '#3a3d47', '#565a66', '#787d8a', '#a0a5b0');
const CRYPT = ramp('#221d33', '#453e60', '#6b6389', '#938bb0', '#c6bfdc');
const BASALT = ramp('#120c0e', '#221719', '#382628', '#54393a', '#775150');
const SNOWY = ramp('#4c6a8c', '#7ea2c0', '#b2d0e2', '#dcecf5', '#ffffff');
const ICE = ramp('#1f5c8c', '#3f8fc0', '#79c8e8', '#b8ecfb', '#ffffff');
const WOOD = ramp('#24140b', '#472a16', '#6e4424', '#966236', '#bd8650');
const GOLD = ramp('#5f420f', '#9a7122', '#d8aa3f', '#ffdd7a');
const FIRE = [hex('#b3261a'), hex('#e8622c'), hex('#ff9a3d'), hex('#ffd76b'), hex('#fff4c4')];

/** O arbusto redondo de fundo.png, em tamanho maior: copa manchada e vasinho de tronco. */
function roundBush(l: Img, r: number, g: Ramp, seed: number, sway = 0, berries?: RGBA): void {
  const n = noise(seed);
  l.rect(-3, -3, 6, 3, BARK[2]!); l.rect(-3, -3, 2, 3, BARK[1]!);
  const cy = -r - 1;
  for (let y = -r; y <= r; y++) for (let x = -r - 1; x <= r + 1; x++) {
    const edge = r + (n((Math.atan2(y, x) + 4) * 3, 1) - 0.5) * 3;
    if (Math.hypot(x, y * 1.05) > edge) continue;
    const leaf = n(x * 0.42 + 9, y * 0.42 + 3), v = 0.5 - x / r * 0.2 - y / r * 0.38 + (leaf - 0.5) * 1.05;
    l.set(x + sway * (1 - (y + r) / (2 * r)), cy + y, g[Math.max(0, Math.min(g.length - 1, Math.floor(v * g.length)))]!);
    if (berries && leaf > 0.8 && (x * 7 + y * 3) % 5 === 0) l.set(x, cy + y, berries);
  }
}
function flame(l: Img, x: number, y: number, w: number, h: number, ph: number): void {
  for (let j = 0; j < h; j++) { const t = j / h, ww = w * Math.pow(1 - t, 0.7) * (0.85 + 0.2 * Math.sin(ph * 2 + j)); for (let i = Math.round(-ww); i <= ww; i++) l.set(x + i + Math.sin(ph + j * 0.6) * 1.4 * t, y - j, FIRE[Math.max(0, Math.min(4, Math.floor((1 - Math.abs(i) / (ww + 1)) * (1.15 - t) * 5)))]!); }
}
function crystal(l: Img, x: number, base: number, h: number, w: number, lean: number, r: Ramp): void {
  const top = base - h;
  l.poly([[x - w, base], [x - w + lean * 0.7, top + w * 1.3], [x + lean, top], [x + lean * 0.3, base]], (px, py) => tone(r, 0.72 - (py - top) / h * 0.35, px, py));
  l.poly([[x + lean * 0.3, base], [x + lean, top], [x + w + lean * 0.7, top + w * 1.3], [x + w, base]], (px, py) => tone(r, 0.3 - (py - top) / h * 0.2, px, py));
  l.line(x - w + lean * 0.7 + 1, top + w * 1.5, x - w + 1, base - 3, r[r.length - 1]!);
}

const tree = (g: Ramp, seed: number): PropSprite => strip(76, 92, 38, 86, 4, (l, f) => {
  const s = Math.sin((f / 4) * Math.PI * 2);
  l.limb(0, -2, 0, -34, 6, 4, BARK); for (const x of [-8, 7]) l.limb(x * 0.4, -5, x, 0, 3, 1.5, BARK); l.limb(1, -26, 12 + s, -40, 2.5, 1.5, BARK);
  const n = noise(seed);
  for (const [x, y, r, d] of [[-15, -44, 15, -0.14], [15, -42, 15, -0.18], [0, -50, 19, 0], [-8, -62, 14, 0.08], [9, -61, 14, 0.04], [0, -68, 12, 0.14]] as const)
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.hypot(i, j) > r + (n(i * 0.5 + x + 60, j * 0.5 + y + 90) - 0.5) * 5) continue; const v = 0.46 + d - i / r * 0.2 - j / r * 0.34 + (n((x + i) * 0.35 + 50, (y + j) * 0.35 + 90) - 0.5) * 0.8; l.set(x + i + s * (1 - (y + 80) / 80), y + j, g[Math.max(0, Math.min(g.length - 1, Math.floor(v * g.length)))]!); }
});
const boulder = (r: Ramp, seed: number, moss?: RGBA): PropSprite => strip(40, 36, 20, 28, 1, (l) => {
  const n = noise(seed);
  for (let y = -22; y <= 0; y++) for (let x = -15; x <= 15; x++) {
    const e = 1 + (n(Math.atan2(y + 9, x) * 2 + 8, 2) - 0.5) * 0.35;
    if ((x / 15) ** 2 + ((y + 10) / 11.5) ** 2 > e) continue;
    const facet = Math.floor(n(x * 0.16 + 5, y * 0.2 + 9) * 4) / 4;
    l.set(x, y, moss && y < -14 + n(x * 0.4 + 40, 3) * 6 ? (dither(x, y) > 0 ? moss : hex('#2f7d3a')) : tone(r, 0.5 - x / 40 - (y + 10) / 30 + (facet - 0.4) * 0.5, x, y, 0.3));
  }
});

function pillar(r: Ramp, broken: boolean, snow = false): PropSprite {
  return strip(44, 84, 22, 76, 1, (l) => {
    const top = broken ? -40 : -62;
    l.rect(-14, -6, 28, 6, r[1]!); l.rect(-14, -6, 28, 2, r[3]!); l.rect(-12, -10, 24, 4, r[2]!);
    for (let y = top; y < -9; y++) for (let x = -10; x <= 10; x++) { if (broken && y < top + 6 + Math.sin(x * 0.9) * 4 + x * 0.3) continue; const flute = (x + 10) % 5 === 0 ? -0.25 : 0; l.set(x, y, tone(r, 0.68 - (x + 10) / 26 + flute, x, y, 0.3)); }
    if (!broken) { l.rect(-13, top - 6, 26, 6, r[2]!); l.rect(-13, top - 6, 26, 2, r[4]!); l.rect(-15, top - 9, 30, 4, r[3]!); }
    if (snow) for (let x = -14; x <= 14; x++) l.rect(x, (broken ? top + 2 + x * 0.3 : top - 11) + Math.abs(Math.sin(x)) * 1, 1, 4, SNOWY[4]!);
    l.line(-3, top + 14, 1, top + 22, r[0]!); l.line(1, top + 22, -1, top + 27, r[0]!);
  });
}
const wall = (r: Ramp, kind: 'tijolo' | 'rocha' | 'neve', seed: number): PropSprite => strip(32, 56, 0, 56, 1, (l) => {
  const n = noise(seed);
  for (let y = -56; y < 0; y++) for (let x = 0; x < 32; x++) {
    const face = y >= -24;
    let v: number;
    if (kind === 'tijolo') {
      const row = Math.floor((y + 56) / 8), off = (x + (row % 2) * 8) % 16;
      v = face ? 0.42 + (n(row * 3 + Math.floor((x + (row % 2) * 8) / 16) * 7, 4) - 0.5) * 0.3 - (off === 0 || (y + 56) % 8 === 7 ? 0.35 : 0) + ((y + 56) % 8 === 0 ? 0.14 : 0) : 0.18 + n(x * 0.3, y * 0.3) * 0.12;
    } else v = (face ? 0.36 : 0.16) + (Math.floor(n(x * 0.14 + 3, y * 0.12 + 20) * 5) / 5 - 0.4) * (face ? 0.6 : 0.2);
    if (y < -22 && y >= -26) v += 0.35; // quina iluminada
    l.set(x, y, kind === 'neve' && (y < -24 + n(x * 0.25, 7) * 8) ? tone(SNOWY, face ? 0.9 : 0.72 + n(x * 0.1, y * 0.1) * 0.25, x, y, 0.3) : tone(r, v, x, y, 0.25));
  }
}, null);

const tomb = strip(36, 42, 18, 36, 1, (l) => {
  for (let y = -30; y <= 0; y++) for (let x = -11; x <= 11; x++) { if (y < -20 && Math.hypot(x, y + 20) > 11) continue; l.set(x, y, tone(CRYPT, 0.72 - (x + 11) / 34 + y / 120, x, y, 0.35)); }
  l.rect(-1, -25, 2, 11, CRYPT[1]!); l.rect(-4, -22, 8, 2, CRYPT[1]!); l.rect(-14, -4, 28, 5, CRYPT[2]!); l.rect(-14, -4, 28, 1, CRYPT[4]!); l.line(4, -12, 8, -6, CRYPT[0]!);
});

export const PROPS: Record<string, PropSprite> = {
  border_floresta: strip(44, 44, 22, 38, 1, (l) => roundBush(l, 16, GREEN, 5)),
  border_cripta: wall(CRYPT, 'tijolo', 3), border_vulcao: wall(BASALT, 'rocha', 9), border_gelo: wall(ramp('#23415f', '#3a6487', '#5b8cb0', '#8fbbd6', '#cfe6f2'), 'neve', 4),
  border_parque: wall(ramp('#5a2446', '#8c4068', '#c46c90', '#e8a0b4', '#ffe0e4'), 'tijolo', 23),
  border_relogio: wall(ramp('#241420', '#432634', '#68404a', '#905e5c', '#c08a74'), 'tijolo', 17),
  border_torre: wall(ramp('#1a1834', '#2c2a50', '#444276', '#6462a0', '#9a98cc'), 'tijolo', 11),
  border_fabrica: wall(ramp('#1e1116', '#38201f', '#573228', '#784634', '#9c6244'), 'tijolo', 7),
  tall_floresta: tree(GREEN, 11), tall_cripta: pillar(CRYPT, false), tall_gelo: pillar(ramp('#33506e', '#54789a', '#7fa6c4', '#b0d0e4', '#e2f2fa'), true, true),
  tall_vulcao: strip(48, 72, 24, 64, 1, (l) => { crystal(l, 0, 0, 56, 9, 3, BASALT); crystal(l, -9, 1, 34, 6, -3, BASALT); crystal(l, 10, 1, 26, 6, 4, BASALT); l.line(-2, -8, 1, -26, FIRE[1]!); l.line(1, -26, -1, -36, FIRE[2]!); l.line(8, -4, 11, -14, FIRE[1]!); }),
  low_floresta: boulder(STONE, 3, hex('#4a9c4a')), low_cripta: tomb, low_vulcao: boulder(BASALT, 8), low_gelo: boulder(SNOWY, 6),
  bush_floresta: strip(48, 44, 24, 38, 4, (l, f) => roundBush(l, 17, ramp('#17461f', '#22622c', '#34863a', '#51aa4c', '#86cf6c', '#b4e68c'), 21, Math.sin((f / 4) * 6.28) * 1.5, hex('#e2465a'))),
  bush_cripta: strip(48, 44, 24, 38, 4, (l, f) => { for (let i = 0; i < 11; i++) { const x = -16 + i * 3.2, s = Math.sin((f / 4) * 6.28 + i) * 2; l.limb(x, 0, x + s + (i % 3) - 1, -20 - ((i * 7) % 11), 2.4, 0.8, ramp('#17261f', '#28443a', '#3f6655', '#5f8f78')); } for (let i = 0; i < 5; i++) l.disc(-13 + i * 6, -12 - ((i * 5) % 9), 1.6, hex(i % 2 ? '#b07be0' : '#7be0c8')); }),
  bush_vulcao: strip(48, 44, 24, 38, 4, (l, f) => { for (let i = 0; i < 12; i++) { const x = -17 + i * 3.1, s = Math.sin((f / 4) * 6.28 + i * 0.8) * 1.5; l.limb(x, 0, x * 1.15 + s, -18 - ((i * 5) % 12), 2.2, 0.7, ramp('#2a1210', '#5a2016', '#8f3a1c', '#d2702c')); if (i % 3 === 0) l.disc(x * 1.15 + s, -19 - ((i * 5) % 12), 1.4, FIRE[3]!); } }),
  bush_gelo: strip(48, 44, 24, 38, 4, (l, f) => roundBush(l, 17, ramp('#2d5672', '#44799a', '#74a8c4', '#b2d6e6', '#e4f4fa', '#ffffff'), 33, Math.sin((f / 4) * 6.28) * 1.2, hex('#5aa7ff'))),
  stump: strip(32, 16, 16, 12, 1, (l) => { l.ball(0, -3, 8, 4, BARK); for (const x of [-9, -5, 6, 10]) l.line(x, 0, x + (x > 0 ? 1 : -1), -4, GREEN[2]!); }),
  barrel: strip(32, 40, 16, 34, 6, (l, f) => {
    for (let y = -26; y <= 0; y++) { const w = 9 + Math.sin(((y + 26) / 26) * Math.PI) * 3; for (let x = Math.round(-w); x <= w; x++) { const hoop = y === -20 || y === -19 || y === -6 || y === -5; l.set(x, y, hoop ? tone(STONE, 0.75 - (x + w) / (3 * w), x, y, 0.3) : tone(WOOD, 0.8 - (x + w) / (2.6 * w) - ((x + 20) % 5 === 0 ? 0.25 : 0), x, y, 0.3)); } }
    l.ball(0, -26, 9, 3, WOOD); const g = Math.sin((f / 6) * 6.28) * 0.5 + 0.5, c = FIRE[1 + Math.round(g * 2)]!;
    l.disc(0, -12, 3.4, hex('#3a120c')); l.line(-2, -11, 0, -15, c); l.line(0, -15, 2, -11, c); l.line(-2, -11, 2, -11, c); l.set(0, -13, FIRE[4]!);
  }),
  crystal: strip(44, 48, 22, 40, 6, (l, f) => { const r = ramp('#1b2f7a', '#2c55bd', '#4a8bea', '#8cc6ff', '#eaf7ff'); crystal(l, -8, 0, 18, 4, -3, r); crystal(l, 9, 1, 15, 4, 3, r); crystal(l, 0, 1, 31, 6, 0, r); const y = -30 + f * 5; l.set(-3, y, r[4]!); l.set(-2, y - 1, r[4]!); l.set(-3, y - 2, r[4]!); }),
  mirror: strip(44, 60, 22, 52, 6, (l, f) => { crystal(l, 0, 0, 46, 13, 0, ICE); l.poly([[-8, -6], [-8, -30], [0, -40], [8, -30], [8, -6]], (x, y) => ((x + y * 0.5 + f * 8 + 200) % 48 < 5 ? hex('#ffffff') : tone(ramp('#a9dcf2', '#cdeefa', '#eefaff'), 0.6 + y / 90, x, y))); l.rect(-15, -3, 30, 4, SNOWY[3]!); l.rect(-15, 0, 30, 1, SNOWY[1]!); }),
  mushroom: strip(44, 40, 22, 34, 6, (l, f) => { // quadro 0 parado; 1..5 mola
    const q = [0, 0.45, -0.3, 0.15, -0.08, 0][f]!, h = 1 - q; l.limb(0, 0, 0, -12 * h, 5, 4, ramp('#8a7a63', '#c9b893', '#efe3c0', '#fff8e0'));
    const cy = -13 * h; for (let y = -13 * h; y <= 3; y++) for (let x = -17; x <= 17; x++) { const rx = 16 + q * 5, ry = y < 0 ? 12 * h : 3; if ((x / rx) ** 2 + (y / ry) ** 2 > 1) continue; l.set(x, cy + y, tone(ramp('#5a1230', '#8f1f42', '#c93556', '#ee6474', '#ffa79c'), 0.62 - x / 50 - y / 26, x, y)); }
    for (const [x, y, r] of [[-7, -5, 2.4], [4, -8, 2.8], [10, -2, 1.8], [-1, -1, 1.6]] as const) l.disc(x * (1 + q * 0.3), cy + y * h, r, hex('#fff1d6'));
  }),
  rune: strip(32, 20, 16, 12, 1, (l) => { for (let y = -8; y <= 5; y++) for (let x = -13; x <= 13; x++) if ((x / 13) ** 2 + ((y + 1) / 7) ** 2 <= 1) l.set(x, y, tone(STONE, 0.6 - x / 40 - y / 24, x, y, 0.3)); l.ring(0, -1, 9, 1, STONE[0]!, 0.5); }),
  runeicon: strip(20, 24, 10, 18, 3, (l, f) => { // cura, mana, poder
    if (f === 0) { const c = ramp('#7a1024', '#c92a44', '#ff6a78', '#ffc4c4'); l.ball(-3, -10, 3.6, 3.6, c); l.ball(3, -10, 3.6, 3.6, c); l.poly([[-6, -9], [7, -9], [0, -2]], c[1]!); l.set(-4, -12, c[3]!); }
    else if (f === 1) { const c = ramp('#16327d', '#2f6ae0', '#69b0ff', '#e0f2ff'); l.poly([[0, -16], [5, -7], [-5, -7]], c[2]!); l.ball(0, -6, 5, 4.6, c); }
    else { const c = ramp('#7a3a08', '#d97e1c', '#ffc04a', '#fff2c0'); l.poly([[2, -17], [-5, -7], [0, -7], [-2, 0], [6, -10], [1, -10]], c[2]!); l.line(1, -15, -3, -8, c[3]!); }
  }),
  altar: strip(76, 56, 38, 36, 1, (l) => {
    for (const [w, y, v] of [[34, 6, 0.3], [30, 1, 0.45], [25, -4, 0.62]] as const) for (let j = -w * 0.5; j <= w * 0.5; j++) for (let i = -w; i <= w; i++) if ((i / w) ** 2 + (j / (w * 0.5)) ** 2 <= 1) l.set(i, y + j, tone(CRYPT, v - i / 200 + (j < -w * 0.44 ? 0.2 : 0), i, j, 0.3));
    l.ring(0, -4, 20, 1.4, CRYPT[0]!, 0.5); l.ring(0, -4, 13, 1.2, CRYPT[1]!, 0.5);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28, b = a + 2.09; l.line(Math.cos(a) * 19, -4 + Math.sin(a) * 9.5, Math.cos(b) * 19, -4 + Math.sin(b) * 9.5, CRYPT[1]!); }
  }),
  portal: strip(56, 60, 28, 50, 8, (l, f) => {
    for (let y = -46; y <= 0; y++) for (let x = -18; x <= 18; x++) { const d = Math.hypot(x / 15, (y + 22) / 21); if (d > 1) continue; const a = Math.atan2(y + 22, x), v = Math.sin(a * 2 + d * 9 - (f / 8) * 6.28) * 0.5 + 0.5; l.set(x, y, tone(ramp('#1a0b3a', '#3d1a86', '#6a3fd6', '#a98bff', '#f0e6ff'), v * (0.35 + d * 0.65) + (d < 0.25 ? 0.4 : 0), x, y)); }
    for (let a = 0; a < 6.28; a += 0.04) { const x = Math.cos(a) * 17, y = -22 + Math.sin(a) * 23; if (y < 1) l.disc(x, y, 1.8, STONE[(Math.floor(a * 5) % 2 ? 2 : 3) - (x > 0 ? 1 : 0)]!); }
    l.rect(-20, -2, 40, 4, STONE[2]!); l.rect(-20, -2, 40, 1, STONE[4]!); for (const x of [-17, 0, 16]) l.set(x, x ? -22 : -45, GOLD[3]!);
  }),
  torch: strip(20, 40, 10, 34, 6, (l, f) => { l.limb(0, 0, 0, -18, 1.8, 1.8, WOOD); l.ball(0, -18, 4, 2.4, STONE); flame(l, 0, -19, 3.2, 11, (f / 6) * 6.28); }),
  spikes: strip(34, 34, 17, 26, 3, (l, f) => { for (const [x, y] of [[-10, -9], [0, -11], [10, -9], [-5, -2], [5, -2], [-11, 5], [0, 6], [11, 5]] as const) { l.disc(x, y, 1.8, hex('#0c0a14')); if (f > 0) { const h = f === 1 ? 4 : 13; l.poly([[x - 2.4, y], [x, y - h], [x + 2.4, y]], CRYPT[4]!); l.line(x + 1, y, x + 0.6, y - h * 0.7, CRYPT[2]!); if (f === 2) l.set(x, y - h, hex('#ffffff')); } } }, null),
  thorn: strip(40, 48, 20, 40, 5, (l, f) => { const h = [0.35, 0.75, 1.1, 1, 1][f]!, r = ramp('#1d2a14', '#3b5220', '#5f7d2e', '#8fae48'); for (const [x, t, w] of [[-7, -11, 3], [6, 10, 3], [0, 1, 4]] as const) { l.limb(x, 0, t, -30 * h, w, 1, f === 4 ? ramp('#2b1d12', '#4a3a26', '#6e5a3a', '#94805a') : r); for (let k = 1; k < 4; k++) { const px = x + (t - x) * k / 4, py = -30 * h * k / 4; l.line(px, py, px + (k % 2 ? 6 : -6), py - 4, hex('#d9cfae')); } } }),
};

/** Enfeites achatados do chão, por mapa. */
export function decor(map: string, rnd: () => number, l: Img, x: number, y: number): void {
  const at = (dx: number, dy: number, c: string): void => l.set(x + dx, y + dy, hex(c));
  const k = rnd();
  if (map === 'floresta') {
    if (k < 0.6) { const c = k < 0.3 ? '#56a544' : '#2f7a2b'; at(0, 0, c); at(0, -1, c); at(-2, -1, c); at(2, -2, c); at(1, 0, c); at(-1, 0, c); if (k < 0.15) at(2, -3, '#8fd06a'); }
    else { const c = ['#ffd95a', '#ff8fa8', '#ffffff', '#a88bff'][Math.floor(rnd() * 4)]!; at(-1, 0, c); at(1, 0, c); at(0, -1, c); at(0, 1, c); at(0, 0, '#d98c1c'); at(0, 2, '#2f7a2b'); }
  } else if (map === 'cripta') {
    if (k < 0.5) { l.line(x, y, x + 4 - rnd() * 8, y + 5, hex('#1b1829')); l.line(x, y, x + 5, y - 3, hex('#1b1829')); }
    else if (k < 0.75) { l.line(x - 3, y, x + 3, y + 1, hex('#b9b3a4')); at(-4, -1, '#d9d3c4'); at(-4, 1, '#d9d3c4'); at(4, 0, '#d9d3c4'); at(4, 2, '#d9d3c4'); }
    else { l.disc(x, y, 2, hex('#cfc8b6')); at(-1, 0, '#1b1829'); at(1, 0, '#1b1829'); }
  } else if (map === 'vulcao') {
    if (k < 0.7) { l.line(x, y, x + 6, y + 3 - rnd() * 6, hex('#1c1214')); at(6, 1, '#1c1214'); if (k < 0.25) { at(1, 0, '#e8622c'); at(2, 1, '#ff9a3d'); at(3, 1, '#b3261a'); } } else { l.disc(x, y, 1.6, hex('#6d4c4a')); at(1, 1, '#2a1c1d'); }
  } else if (k < 0.6) { at(0, 0, '#ffffff'); at(1, 0, '#ffffff'); at(-1, 1, '#b9d2e4'); at(0, 1, '#b9d2e4'); at(1, 1, '#b9d2e4'); } else { at(0, 0, '#7a9ab8'); at(0, -1, '#7a9ab8'); at(1, -2, '#7a9ab8'); at(-1, -2, '#7a9ab8'); at(2, 0, '#5b7d9e'); }
}
export { seeded };
