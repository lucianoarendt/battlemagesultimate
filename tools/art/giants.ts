import type { MageId } from '@bm/sim';
import { heart } from './chibi.ts';
import { SPIRITS } from './spirits.ts';
import type { PropSprite } from './props.ts';
import { Img, type RGBA, type Ramp, hex, mix, noise, ramp } from './raster.ts';

/** As criaturas das supremas. São grandes: cada mago tem a sua folha, baixada só quando ele luta. */
const INK = hex('#0b080d'), TAU = Math.PI * 2;
type Draw = (l: Img) => void;
/** Uma peça com contorno próprio, para as formas não se fundirem. */
function piece(dst: Img, draw: Draw, ink: RGBA | null = INK): void {
  const l = new Img(dst.w, dst.h).at(dst.ox, dst.oy); l.dith = 0; draw(l);
  dst.blit(ink ? l.outline(ink) : l);
}
function giant(w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number, ph: number) => void): PropSprite {
  return { ax, ay, frames: Array.from({ length: n }, (_, f) => { const l = new Img(w, h).at(ax, ay); l.dith = 0; draw(l, f, (f / n) * TAU); return l; }) };
}
/** Placa com luz de cima para baixo. */
const slab = (l: Img, pts: readonly (readonly [number, number])[], r: Ramp, k: number): void => { const c = r[Math.max(0, Math.min(r.length - 1, Math.round(k * (r.length - 1))))]!; l.poly(pts, c); };

// ---------------------------------------------------------------- Ignara: dragão, sempre voltado para a direita
const SCALE = ramp('#3d0c12', '#7a1719', '#b32a1c', '#e2521f', '#ff8a33'), HOT = ramp('#ff7a22', '#ffb13d', '#ffe07a', '#fffbe0'), HORN = ramp('#2a1512', '#5a3a2a', '#a07a54', '#e6cf9c');
const flames = (l: Img, x: number, y: number, len: number, ph: number, w: number): void => { for (let i = 0; i < 4; i++) l.lock(x, y + i * 4 - 6, x - len * 0.5, y - 12 + i * 5 + Math.sin(ph + i * 1.7) * 6, x - len * (0.75 + (i % 2) * 0.25), y - 6 + i * 6 + Math.sin(ph + i) * 8, w - i * 0.6, HOT, 0.25); };
const DRAGON: Record<string, PropSprite> = {
  dragon_head: giant(168, 124, 66, 66, 4, (l, f, ph) => {
    const o = [6, 14, 18, 12][f]!;
    piece(l, (q) => flames(q, -6, -6, 56, ph, 9), hex('#7a1408'));
    piece(l, (q) => { q.lock(6, -18, -16, -46, -50, -46, 8, HORN, 0.4); });
    piece(l, (q) => { q.poly([[4, 8], [30, 12 + o * 0.5], [66, 10 + o], [70, 4 + o], [60, 20 + o], [30, 26 + o * 0.8], [2, 24]], SCALE[1]!); q.poly([[8, 9], [32, 13 + o * 0.5], [64, 11 + o], [30, 18 + o * 0.6]], HOT[1]!); });
    piece(l, (q) => { for (let i = 0; i < 5; i++) { const x = 26 + i * 8; q.poly([[x, 14 + o * (0.35 + i * 0.13)], [x + 5, 14 + o * (0.4 + i * 0.13)], [x + 3, 6 + o * (0.35 + i * 0.12)]], hex('#fff3d6')); } }, null);
    piece(l, (q) => {
      q.limb(-8, 2, 14, -4, 22, 20, SCALE); q.limb(14, -6, 44, -4, 17, 11, SCALE); q.limb(44, -4, 74, 0, 10, 7, SCALE); q.ball(76, -5, 6, 5, SCALE, 0.2);
    });
    piece(l, (q) => { q.limb(10, -19, 38, -14, 5, 2.4, SCALE, 0.35); q.lock(10, -18, -6, -34, -30, -30, 6, HORN, 0.4); q.lock(2, 6, -14, 12, -32, 6, 6, HORN, 0.4); });
    piece(l, (q) => { for (let i = 0; i < 6; i++) { const x = 30 + i * 8; q.poly([[x, 4 - i * 0.2], [x + 5, 4 - i * 0.2], [x + 2, 13 - (i % 2) * 3]], hex('#fff3d6')); } }, hex('#3d0c12'));
    l.poly([[22, -11], [36, -9], [28, -5]], hex('#fffbe0')); l.poly([[27, -10], [31, -9], [29, -6]], hex('#b3261a')); l.disc(78, -6, 1.6, INK);
    for (const [x, y] of [[0, -4], [8, 4], [-8, 6], [18, -1], [44, -7], [52, -5]] as const) { l.line(x, y, x + 4, y + 1, SCALE[4]!); l.line(x, y + 1, x + 3, y + 3, SCALE[1]!); }
  }),
  dragon_body: giant(72, 84, 36, 50, 3, (l, _f, ph) => {
    piece(l, (q) => q.lock(6, -20, -4, -38, -18, -44 + Math.sin(ph) * 2, 7, HOT, 0.3), hex('#7a1408'));
    piece(l, (q) => { q.ball(0, 0, 27, 24, SCALE, -0.04); q.fill(-27, 6, 27, 25, (x, y) => ((x / 27) ** 2 + (y / 24) ** 2 <= 0.97 && y > 9 + Math.abs(x) * 0.1 ? (Math.round(x) % 7 === 0 ? HOT[0]! : HOT[1]!) : null)); });
    for (let j = 0; j < 3; j++) for (let i = -2; i <= 2; i++) { const x = i * 9 + (j % 2) * 4, y = -14 + j * 7; if (Math.hypot(x / 25, y / 22) < 0.85) { l.line(x - 3, y, x, y + 3, SCALE[1]!); l.line(x, y + 3, x + 3, y, SCALE[1]!); l.set(x, y, SCALE[4]!); } }
  }),
  dragon_wing: giant(216, 176, 128, 132, 4, (l, f) => {
    const a = [-0.35, 0.05, 0.5, 0.15][f]!, rot = (x: number, y: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    const tips = [[34, -112], [-24, -114], [-74, -88], [-104, -46]].map(([x, y]) => rot(x!, y!)), elbow = rot(18, -52), root: [number, number] = [0, 0], back = rot(-60, -6);
    piece(l, (q) => { const pts: [number, number][] = [root, elbow]; tips.forEach((t, i) => { pts.push(t); const n = tips[i + 1] ?? back; pts.push([(t[0] + n[0]) / 2 * 0.86, (t[1] + n[1]) / 2 * 0.86]); }); pts.push(back); q.poly(pts, (x, y) => mix(SCALE[1]!, HOT[0]!, Math.max(0, Math.min(0.85, Math.round((Math.hypot(x, y) / 130) * 5) / 5)))); });
    piece(l, (q) => { for (const t of tips) q.limb(elbow[0], elbow[1], t[0], t[1], 3.4, 1, SCALE, 0.2); q.limb(0, 0, elbow[0], elbow[1], 8, 5, SCALE); q.lock(elbow[0], elbow[1], elbow[0] + 8, elbow[1] - 6, elbow[0] + 14, elbow[1] - 14, 4, HORN); });
  }),
  blaze: giant(64, 76, 32, 66, 6, (l, _f, ph) => {
    const C = ['#9c1f16', '#e2481c', '#ff8a2a', '#ffc64a', '#fff3b0'].map((c) => hex(c));
    for (const [x0, h, w, lean, k] of [[-19, 20, 7, -5, 1], [19, 24, 7, 6, 2], [-10, 36, 10, -5, 3], [11, 40, 10, 5, 4], [0, 56, 13, 0, 0]] as const) for (let y = 0; y < h + 6; y++) {
      const hh = h + Math.sin(ph + k * 2) * 5, u = y / hh; if (u >= 1) continue;
      const cx = x0 + lean * u * u + Math.sin(ph + k * 1.9 - u * 4) * 5 * u, half = w * (1 - u) * (0.55 + 1.6 * u) * (y < 4 ? 0.45 + y * 0.14 : 1);
      for (let x = Math.floor(cx - half); x <= cx + half; x++) { const heat = (1 - Math.abs(x - cx) / (half + 0.5)) * 1.15 + (1 - u) * 0.5 - 0.35; l.set(x, -y, C[Math.max(0, Math.min(4, Math.round(heat * 4)))]!); }
    }
  }),
  dragon_tail: giant(96, 60, 84, 30, 2, (l, _f, ph) => { piece(l, (q) => { q.limb(0, 0, -40, 3, 11, 5, SCALE); q.limb(-40, 3, -66, -4, 5, 2, SCALE); }); piece(l, (q) => flames(q, -58, -2, 26, ph, 7), hex('#7a1408')); }),
};

// ---------------------------------------------------------------- Nívea: colosso de gelo
const GLACIER = ramp('#16365c', '#2a6394', '#4f97c4', '#8ccbe6', '#d8f5fd', '#ffffff');
/** Bloco facetado: um polígono partido em planos de luz. */
function crag(l: Img, cx: number, cy: number, rx: number, ry: number, n: number, seed: number): void {
  const at = (i: number): [number, number] => { const a = (i / n) * TAU + seed, r = 0.86 + ((i * 37 + seed * 91) % 10) / 50; return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; };
  const hub: [number, number] = [cx - rx * 0.2, cy - ry * 0.25];
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU + seed; slab(l, [hub, at(i), at(i + 1)], GLACIER, 0.52 - Math.cos(a) * 0.22 - Math.sin(a) * 0.32); }
}
const shard = (l: Img, x: number, y: number, tx: number, ty: number, w: number): void => { const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1, nx = (-dy / d) * w, ny = (dx / d) * w; l.poly([[x + nx, y + ny], [tx, ty], [x, y]], GLACIER[4]!); l.poly([[x - nx, y - ny], [tx, ty], [x, y]], GLACIER[1]!); };
const STORM: Record<string, PropSprite> = {
  colossus: giant(232, 236, 116, 214, 4, (l, f) => {
    // 0 parado, 1 punhos no alto, 2 golpe, 3 se erguendo
    const dip = [0, -8, 20, 8][f]!, fists = [[[-82, -22], [82, -22]], [[-52, -186], [52, -186]], [[-34, 2], [34, 2]], [[-66, -10], [66, -10]]][f] as [number, number][], elbows = [[[-92, -72], [92, -72]], [[-88, -132], [88, -132]], [[-78, -44], [78, -44]], [[-92, -54], [92, -54]]][f] as [number, number][];
    const arm = (i: 0 | 1): void => { const s = i ? 1 : -1, [ex, ey] = elbows[i]!, [hx, hy] = fists[i]!; piece(l, (q) => q.limb(s * 54, -112 + dip, ex, ey, 17, 13, GLACIER)); piece(l, (q) => q.limb(ex, ey, hx, hy, 14, 18, GLACIER)); piece(l, (q) => { shard(q, ex, ey, ex + s * 22, ey - 12, 6); crag(q, hx, hy, 23, 20, 7, 0.4 + i); for (let k = -1; k < 2; k++) shard(q, hx + k * 12, hy - 12, hx + k * 14, hy - 26, 5); }); };
    piece(l, (q) => { for (let i = 0; i < 9; i++) { const x = -72 + i * 18; shard(q, x, 6, x * 1.12, -26 - ((i * 13) % 24), 10); } });
    if (f === 1) { arm(0); arm(1); }
    piece(l, (q) => { crag(q, 0, -58 + dip * 0.6, 46, 52, 9, 0.2); });
    piece(l, (q) => { crag(q, 0, -96 + dip, 62, 38, 10, 0.7); });
    piece(l, (q) => { for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) shard(q, s * (48 + k * 7), -122 + dip + k * 5, s * (60 + k * 16), -166 + dip + k * 17, 8); crag(q, s * 60, -112 + dip, 27, 23, 8, s + 1.3); } });
    piece(l, (q) => { for (const [x, h] of [[-16, 26], [-7, 38], [3, 44], [13, 34], [20, 22]] as const) shard(q, x, -148 + dip, x * 1.5, -148 - h + dip, 5.5); crag(q, 0, -138 + dip, 23, 21, 8, 0.3); });
    piece(l, (q) => { q.poly([[-15, -128 + dip], [15, -128 + dip], [9, -108 + dip], [0, -98 + dip], [-9, -108 + dip]], (x) => (x < -2 ? GLACIER[4]! : GLACIER[3]!)); }); // barba de gelo
    l.rect(-17, -147 + dip, 34, 4, GLACIER[1]!);
    for (const s of [-1, 1]) { l.poly([[s * 4, -141 + dip], [s * 15, -146 + dip], [s * 13, -137 + dip]], hex('#ffffff')); l.poly([[s * 6, -141 + dip], [s * 13, -144 + dip], [s * 11, -139 + dip]], hex('#7dfcff')); }
    l.disc(0, -92 + dip, 9, hex('#7dfcff')); l.disc(0, -92 + dip, 5, hex('#ffffff')); // coração aceso
    for (const [x, y, x2, y2] of [[-8, -86, -26, -70], [-26, -70, -22, -56], [8, -88, 28, -78], [2, -80, 6, -58]] as const) l.line(x, y + dip, x2, y2 + dip, hex('#7dfcff'));
    if (f !== 1) { arm(0); arm(1); }
  }),
  lance: giant(40, 100, 20, 92, 2, (l, f) => { piece(l, (q) => { q.poly([[0, 0], [-9, -56], [0, -70]], GLACIER[3]!); q.poly([[0, 0], [9, -56], [0, -70]], GLACIER[1]!); q.poly([[0, -6], [-3, -52], [0, -64]], GLACIER[5]!); shard(q, -5, -50, -15, -66, 4); shard(q, 5, -50, 14, -72, 4); }, hex('#123a5c')); for (let i = 0; i < 5; i++) l.line(-8 + i * 4, -76 - ((i * 7 + f * 5) % 8), -8 + i * 4, -84 - ((i * 5 + f * 3) % 8), hex('#d8f5fd', 170)); }),
  lance_stuck: giant(64, 60, 32, 48, 1, (l) => piece(l, (q) => { shard(q, 0, 0, -4, -42, 9); shard(q, -9, 2, -24, -22, 6); shard(q, 10, 2, 22, -26, 6); shard(q, 2, 5, 12, -12, 5); }, hex('#123a5c'))),
};

// ---------------------------------------------------------------- Necromante: portão, mãos e Ceifador
const STONE = ramp('#14101c', '#2a2436', '#463d58', '#6b6180', '#9a90ac'), GHOUL = ramp('#12302e', '#24544c', '#3f8a74', '#7cc8a4', '#d0ffe4'), BONE = ramp('#4a4038', '#8f8268', '#d6c8a4', '#fff6dc'), CLOTH = ramp('#08060c', '#15101e', '#2a2038', '#453858');
/** Caveira de frente, com olhos acesos. */
function skull(l: Img, x: number, y: number, r: number, eye: RGBA, tilt = 0): void {
  piece(l, (q) => { q.ball(x, y, r, r * 0.92, BONE); q.poly([[x - r * 0.62, y + r * 0.45], [x + r * 0.62, y + r * 0.45], [x + r * 0.46, y + r * 1.25], [x - r * 0.46, y + r * 1.25]], BONE[2]!); });
  for (const s of [-1, 1]) { l.fill(x + s * r * 0.42 - r * 0.32, y - r * 0.2, x + s * r * 0.42 + r * 0.32, y + r * 0.42, (px, py) => (((px - x - s * r * 0.42) / (r * 0.3)) ** 2 + ((py - y - r * 0.1 + s * tilt) / (r * 0.27)) ** 2 <= 1 ? INK : null)); l.disc(x + s * r * 0.42, y + r * 0.12, Math.max(1, r * 0.13), eye); }
  l.poly([[x, y + r * 0.36], [x + r * 0.13, y + r * 0.62], [x - r * 0.13, y + r * 0.62]], INK);
  for (let i = -2; i <= 2; i++) l.line(x + i * r * 0.19, y + r * 0.86, x + i * r * 0.19, y + r * 1.18, BONE[0]!); l.line(x - r * 0.46, y + r * 0.84, x + r * 0.46, y + r * 0.84, BONE[0]!);
}
const DEAD: Record<string, PropSprite> = {
  gate: giant(196, 212, 98, 200, 5, (l, f) => {
    const open = f / 4;
    piece(l, (q) => { q.poly([[-88, 6], [-88, -128], [-60, -176], [0, -198], [60, -176], [88, -128], [88, 6]], STONE[1]!); for (let y = -120; y < 0; y += 20) for (const s of [-1, 1]) { q.rect(s > 0 ? 62 : -86, y, 24, 17, STONE[(y / 20) & 1 ? 2 : 3]!); q.rect(s > 0 ? 62 : -86, y, 24, 2, STONE[4]!); } for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI, x = Math.cos(a) * 72, y = -122 + Math.sin(a) * 60; q.ball(x, y, 14, 12, STONE, 0.04); } });
    const hole = (x: number, y: number): boolean => Math.abs(x) < 58 && y < 4 && (y > -122 || (x / 58) ** 2 + ((y + 122) / 48) ** 2 < 1);
    l.fill(-58, -172, 58, 4, (x, y) => (hole(x, y) ? mix(hex('#04100f'), GHOUL[3]!, Math.round(Math.max(0, 1 - Math.hypot(x / 62, (y + 74) / 96)) * open * 6) / 6) : null));
    if (open > 0.4) for (const [x, y, s] of [[-26, -60, 1], [6, -88, 1.2], [30, -48, 0.9]] as const) piece(l, (q) => { q.limb(x, 0, x, y, 6 * s, 4 * s, GHOUL, -0.35); for (let i = -2; i <= 2; i++) q.limb(x + i * 2, y, x + i * 5 * s, y - 16 * s + Math.abs(i) * 2, 1.8 * s, 1, GHOUL, -0.2); }, null);
    const w = 58 * (1 - open * 0.82);
    for (const s of [-1, 1]) piece(l, (q) => { q.fill(-58, -172, 58, 4, (x, y) => (hole(x, y) && (s < 0 ? x < -58 + w : x > 58 - w) ? STONE[Math.floor((Math.abs(x) * (1 + open * 3)) / 11) % 2 ? 1 : 2]! : null)); for (const y of [-120, -70, -20]) q.fill(-58, y, 58, y + 6, (x) => ((s < 0 ? x < -58 + w : x > 58 - w) ? hex('#8a7040') : null)); });
    skull(l, 0, -180, 17, hex('#7dffd0')); for (const s of [-1, 1]) { skull(l, s * 74, -140, 11, hex('#7dffd0')); piece(l, (q) => { q.lock(s * 80, -150, s * 104, -166, s * 90, -194, 7, BONE); }); }
  }),
  giant_hand: giant(148, 200, 74, 188, 5, (l, f) => {
    const g = [0.3, 0.75, 1, 1, 1][f]!, curl = [0, 0, 0.1, 0.8, 1][f]!, y0 = -78 * g;
    piece(l, (q) => { q.limb(4, -12, 0, y0 + 14, 18, 15, GHOUL); q.line(-4, -4, -6, y0 + 22, GHOUL[1]!, 2); q.line(8, -8, 6, y0 + 24, GHOUL[1]!, 2); });
    piece(l, (q) => { for (let i = 0; i < 7; i++) q.poly([[-26 + i * 8, 8], [-20 + i * 8, 8], [-26 + i * 9, -10 - ((i * 7) % 12)]], CLOTH[2]!); });
    const finger = (x: number, len: number, lean: number, w: number): void => { const kx = x * 1.35 + lean * 0.5, ky = y0 - 12 - len * 0.55 * g, tx = kx + (lean * 0.6 - x * 1.5 * curl), ty = ky - len * 0.6 * g * (1 - curl * 1.7); piece(l, (q) => { q.limb(x, y0 - 4, kx, ky, w, w * 0.86, GHOUL); q.limb(kx, ky, tx, ty, w * 0.86, w * 0.55, GHOUL, 0.08); q.ball(kx, ky, w, w, GHOUL, 0.12); }); piece(l, (q) => q.lock(tx, ty, tx + (tx - kx) * 0.3, ty + (ty - ky) * 0.35, tx + (tx - kx) * 0.45 - x * 0.2 * curl, ty + (ty - ky) * 0.55 + curl * 4, w * 0.62, BONE, 0.3)); };
    finger(-18, 50, -7, 8); finger(-6, 62, -2, 8.5); finger(8, 60, 3, 8.5); finger(20, 48, 9, 7.5);
    piece(l, (q) => { q.ball(0, y0, 25, 21, GHOUL); q.ball(2, y0 + 2, 12, 10, GHOUL, -0.25); });
    piece(l, (q) => { q.limb(-22, y0 + 8, -42 + curl * 12, y0 - 14, 8.5, 7, GHOUL); q.limb(-42 + curl * 12, y0 - 14, -40 + curl * 26, y0 - 36 + curl * 10, 7, 4, GHOUL, 0.1); });
  }),
  reaper: giant(196, 184, 88, 160, 7, (l, f, ph) => {
    const swing = f >= 4, k = swing ? f - 4 : 0, bob = swing ? 0 : Math.sin((f / 4) * TAU) * 3 - 12, a = swing ? [-2.5, -0.6, 0.75][k]! : -1.35, hx = 20 + Math.cos(a) * 14, hy = -62 + bob + Math.sin(a) * 12;
    // manto esfarrapado que não toca o chão
    piece(l, (q) => { for (let i = 0; i < 8; i++) { const x = -34 + i * 9; q.lock(x * 0.55, -62 + bob, x * 0.95 - 6, -34 + bob, x - 14 + Math.sin(ph + i) * 5, 2 + bob - ((i * 11) % 16), 10, CLOTH, 0.2); } });
    piece(l, (q) => { q.limb(0, -92 + bob, -2, -44 + bob, 20, 25, CLOTH); q.ball(-18, -92 + bob, 15, 13, CLOTH, 0.1); q.ball(20, -92 + bob, 15, 13, CLOTH, 0.1); for (let i = 0; i < 4; i++) q.line(-14 + i * 9, -76 + bob, -18 + i * 10, -40 + bob, CLOTH[0]!, 2); });
    piece(l, (q) => { q.ball(6, -116 + bob, 22, 24, CLOTH, 0.08); q.lock(-8, -126 + bob, -22, -124 + bob, -24, -102 + bob, 8, CLOTH, 0); });
    l.fill(-6, -130 + bob, 26, -96 + bob, (x, y) => (((x - 11) / 14) ** 2 + ((y + 113 - bob) / 17) ** 2 <= 1 ? hex('#030206') : null));
    skull(l, 12, -115 + bob, 11, hex('#7dffd0'));
    // foice
    const c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): [number, number] => [hx + u * c - v * s, hy + u * s + v * c];
    piece(l, (q) => { const [x0, y0] = at(-44, 0), [x1, y1] = at(62, 0); q.limb(x0, y0, x1, y1, 2.6, 2.6, ramp('#2a1a14', '#5a3c28', '#8a6340')); });
    piece(l, (q) => { const out: [number, number][] = [], inn: [number, number][] = []; for (let i = 0; i <= 14; i++) { const t = i / 14, b = t * 1.9; out.push(at(62 - Math.sin(b) * 6 - t * 34, 4 + Math.sin(b * 0.83) * 62)); inn.push(at(52 - t * 26 - Math.sin(b) * 3, 4 + Math.sin(b * 0.83) * 60 * (0.94 + t * 0.06))); } q.poly([...out, ...inn.reverse()], (x, y) => ((x + y) % 9 < 2 ? hex('#ffffff') : hex('#b8d8d4'))); });
    piece(l, (q) => { q.limb(20, -90 + bob, hx, hy, 8, 6, CLOTH, 0.12); q.limb(-14, -88 + bob, at(-22, 0)[0], at(-22, 0)[1], 8, 6, CLOTH, 0.12); });
    for (const u of [0, -22]) { const [x, y] = at(u, 0); piece(l, (q) => { q.ball(x, y, 5, 4.4, BONE); for (let i = 0; i < 3; i++) q.line(x - 3 + i * 3, y + 1, x - 2 + i * 3, y + 6, BONE[2]!, 2); }); }
  }),
};

// ---------------------------------------------------------------- Roberson: árvore-caveira
const BARK = ramp('#1c1410', '#3a2a20', '#5e4634', '#84664a', '#a88a66'), LEAF = ramp('#0f3a1c', '#1f6a30', '#3fae4c', '#9be87a');
const tuft = (l: Img, x: number, y: number, n: number, seed: number): void => { for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, r = 4 + (i % 4) * 3; l.lock(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r - 3, x + Math.cos(a) * r * 1.8, y + Math.sin(a) * r * 1.5 + 3, 3.4, LEAF, 0.4); } };
const GROVE: Record<string, PropSprite> = {
  skull_tree: giant(264, 268, 132, 244, 2, (l, f) => {
    const w = f ? 2 : 0, limb = (pts: readonly (readonly [number, number, number])[]): void => piece(l, (q) => { for (let i = 0; i + 1 < pts.length; i++) q.limb(pts[i]![0], pts[i]![1], pts[i + 1]![0], pts[i + 1]![1], pts[i]![2], pts[i + 1]![2], BARK); });
    // galhada
    for (const s of [-1, 1]) {
      limb([[s * 20, -132, 15], [s * 56, -170, 10], [s * 96 + w, -178, 6], [s * 118 + w, -204, 2]]); limb([[s * 58, -170, 7], [s * 66, -204, 4], [s * 54 + w, -228, 1.4]]); limb([[s * 90, -178, 5], [s * 98, -156, 3], [s * 114, -146, 1.2]]); limb([[s * 16, -146, 11], [s * 24, -196, 6], [s * 12 + w, -232, 1.6]]);
      piece(l, (q) => { tuft(q, s * 98, -190, 9, s); tuft(q, s * 58, -214, 8, s + 1); tuft(q, s * 20, -206, 7, s + 2); });
    }
    // raízes que abraçam o chão
    for (const [x, y, k] of [[-92, 6, 9], [-56, 16, 11], [56, 16, 11], [96, 4, 9], [0, 20, 11]] as const) limb([[x * 0.2, -34, 17], [x * 0.7, -8, k], [x, y, 2]]);
    piece(l, (q) => { q.limb(0, -24, -5, -62, 37, 31, BARK); q.limb(-5, -62, 0, -128, 31, 33, BARK); for (let i = -3; i <= 3; i++) { q.line(i * 9, -8, i * 8 - 4, -52, BARK[1]!, 2); q.line(i * 8 + 3, -30, i * 7, -70, BARK[4]!); } });
    // a caveira presa no tronco
    piece(l, (q) => { q.ball(0, -116, 40, 36, BONE); q.poly([[-26, -100], [26, -100], [20, -62], [-20, -62]], BONE[2]!); q.ball(-24, -96, 10, 8, BONE); q.ball(24, -96, 10, 8, BONE); });
    for (const s of [-1, 1]) { l.fill(s * 17 - 13, -124, s * 17 + 13, -96, (x, y) => (((x - s * 17) / 12) ** 2 + ((y + 110 - s * (x - s * 17) * 0.25) / 11) ** 2 <= 1 ? INK : null)); l.disc(s * 16, -109, 5, hex('#2fae4a')); l.disc(s * 16, -109, 3, hex('#b9ffb0')); }
    l.poly([[0, -100], [6, -86], [-6, -86]], INK); l.rect(-20, -80, 40, 3, BONE[0]!); for (let i = -3; i <= 3; i++) l.line(i * 5.6, -84, i * 5.6, -66, BONE[0]!, 2);
    l.line(8, -150, 14, -138, BONE[0]!, 2); l.line(14, -138, 10, -128, BONE[0]!, 2);
    piece(l, (q) => { for (let i = 0; i <= 26; i++) { const t = i / 26; q.disc(-38 + t * 74, -132 + Math.sin(t * 5) * 9 - t * 8, 3, LEAF[1]!); if (i % 4 === 1) tuft(q, -38 + t * 74, -134 + Math.sin(t * 5) * 9 - t * 8, 4, i); } for (let i = 0; i <= 18; i++) { const t = i / 18; q.disc(28 + Math.sin(t * 6) * 5, -98 + t * 60, 2.6, LEAF[1]!); if (i % 5 === 2) tuft(q, 28 + Math.sin(t * 6) * 5, -98 + t * 60, 4, i); } });
  }),
  giant_root: giant(120, 150, 60, 132, 5, (l, f) => {
    const g = [0.25, 0.7, 1.1, 1, 0.5][f]!, r = (x: number, tx: number, h: number, w: number, bend: number): void => piece(l, (q) => { const pts = Array.from({ length: 6 }, (_, i) => { const t = i / 5; return [x + (tx - x) * t + Math.sin(t * 3.1) * bend, -h * g * Math.sin(t * 1.75), w * (1 - t * 0.86)] as const; }); for (let i = 0; i < 5; i++) q.limb(pts[i]![0], pts[i]![1], pts[i + 1]![0], pts[i + 1]![1], pts[i]![2], pts[i + 1]![2], BARK); for (let i = 1; i < 5; i++) { const p = pts[i]!, s = i % 2 ? 1 : -1; q.poly([[p[0], p[1] - 4], [p[0], p[1] + 4], [p[0] + s * (p[2] + 8), p[1] - 3]], BONE[2]!); } });
    r(-30, 6, 62, 10, -16); r(32, -8, 72, 10, 16); r(-6, 26, 108, 13, -20); r(14, -30, 92, 12, 20);
    piece(l, (q) => { for (let i = 0; i < 9; i++) q.ball(-44 + i * 11, 4 + (i % 3) * 3, 7, 5, BARK, -0.15); });
    if (g > 0.6) skull(l, -2, -30 * g, 10, hex('#7dff8a'));
  }),
};

// ---------------------------------------------------------------- Voltaire: avatar da tempestade
const CLOUD = ramp('#141a30', '#232e50', '#3a4a78', '#5e74a8', '#9ab0d8'), GOLD = hex('#ffe95e');
const puff = (l: Img, x: number, y: number, r: number, n: number, seed: number, light = 0): void => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + seed; l.ball(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.42, r * (0.5 + ((i * 7) % 5) / 14), r * (0.42 + ((i * 5) % 4) / 14), CLOUD, light); } l.ball(x, y, r * 0.7, r * 0.6, CLOUD, light); };
const TEMPEST: Record<string, PropSprite> = {
  avatar: giant(330, 268, 165, 130, 3, (l, f, ph) => {
    const up = f === 2;
    piece(l, (q) => { for (let i = 0; i < 9; i++) puff(q, -132 + i * 33, 62 + Math.abs(i - 4) * -3 + Math.sin(ph + i) * 3, 34, 6, i, -0.12); }, hex('#0a0e1e'));
    piece(l, (q) => { puff(q, 0, 44, 66, 9, 0.3); puff(q, -82, 34, 42, 7, 1); puff(q, 82, 34, 42, 7, 2); }, hex('#0a0e1e'));
    for (const s of [-1, 1]) { const hx = s * (up ? 104 : 126), hy = up ? -86 : 22; piece(l, (q) => { q.limb(s * 86, 24, s * (up ? 128 : 134), up ? -28 : 44, 24, 17, CLOUD); q.limb(s * (up ? 128 : 134), up ? -28 : 44, hx, hy, 17, 14, CLOUD); q.ball(hx, hy, 19, 17, CLOUD, 0.1); for (let i = -2; i <= 2; i++) q.limb(hx + i * 6, hy, hx + i * 8, hy + (up ? -20 : 20) + Math.abs(i) * 2, 4.4, 3, CLOUD, 0.12); }, hex('#0a0e1e')); }
    // barba de chuva
    piece(l, (q) => { for (let i = 0; i < 9; i++) { const x = -36 + i * 9; q.lock(x * 0.8, -12, x * 1.2, 26, x * 1.1 + Math.sin(ph + i) * 5, 76 - Math.abs(i - 4) * 9, 10, ramp('#3a4a78', '#7a90c0', '#c4d4f0', '#ffffff'), 0.3); } }, hex('#0a0e1e'));
    piece(l, (q) => { q.ball(0, -34, 40, 38, CLOUD, 0.06); puff(q, -30, -62, 24, 6, 1, 0.05); puff(q, 28, -64, 25, 6, 2, 0.05); puff(q, 0, -74, 27, 6, 3, 0.08); }, hex('#0a0e1e'));
    piece(l, (q) => { for (const s of [-1, 1]) q.lock(s * 4, -14, s * 22, -20, s * 44, -2 + Math.sin(ph) * 3, 8, ramp('#7a90c0', '#c4d4f0', '#ffffff', '#ffffff'), 0.3); }, hex('#0a0e1e'));
    for (const s of [-1, 1]) { l.poly([[s * 6, -36], [s * 30, -48], [s * 26, -32]], GOLD); l.poly([[s * 11, -37], [s * 25, -43], [s * 22, -34]], hex('#ffffff')); l.line(s * 4, -44, s * 34, -57, CLOUD[0]!, 4); }
    l.poly([[-12, -8], [12, -8], [7, 0], [-7, 0]], GOLD);
    for (const [x, y, d] of [[-92, 20, 1], [84, 36, -1], [-20, 60, 1], [54, 4, 1]] as const) { let px = x as number, py = y as number; for (let i = 0; i < 4; i++) { const nx = px + d * (5 + ((i * 7 + f * 3) % 9)), ny = py + (i % 2 ? -5 : 10); l.line(px, py, nx, ny, GOLD, 2); px = nx; py = ny; } }
  }),
};

// ---------------------------------------------------------------- Crona: relógio no chão
const BRASS = ramp('#3a2608', '#8a6420', '#d8aa3f', '#ffdd7a', '#fff7cf'), ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const DIAL: Record<string, PropSprite> = {
  dial: giant(484, 430, 242, 215, 2, (l, f) => {
    const K = 0.88, n = noise(5);
    l.fill(-236, -210, 236, 210, (x, y) => {
      const d = Math.hypot(x, y / K), a = Math.atan2(y / K, x);
      if (d > 232) return null;
      if (d > 220 || (d > 176 && d < 181) || (d > 74 && d < 78)) return BRASS[d > 229 || (d > 179 && d < 181) ? 0 : 1 + (Math.floor((a + 7) * 3) % 3)]!;
      if (d > 214 && d <= 220) return BRASS[0]!;
      const star = n(Math.round(x) * 0.9, Math.round(y) * 0.9) > 0.93;
      if (star) return [213, 155, 255, 220];
      const swirl = Math.sin(a * 3 + d * 0.045) > 0.2;
      return d > 181 ? [43, 24, 74, 205] : swirl ? [64, 36, 110, 165] : [40, 22, 72, 165];
    });
    for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, r = i % 5 ? 209 : 203; l.line(Math.cos(a) * r, Math.sin(a) * r * K, Math.cos(a) * 213, Math.sin(a) * 213 * K, BRASS[i % 5 ? 2 : 4]!, i % 5 ? 1 : 3); }
    piece(l, (q) => ROMAN.forEach((t, i) => { const a = (i / 12) * TAU - Math.PI / 2, cx = Math.cos(a) * 194, cy = Math.sin(a) * 194 * K; let x = cx - [...t].reduce((s, ch) => s + (ch === 'I' ? 5 : 11), 0) / 2 + 2; for (const ch of t) { if (ch === 'I') { q.line(x, cy - 8, x, cy + 8, BRASS[4]!, 2); x += 5; } else { const [x0, x1] = [x, x + 8]; if (ch === 'V') { q.line(x0, cy - 8, x0 + 4, cy + 8, BRASS[4]!, 2); q.line(x1, cy - 8, x0 + 4, cy + 8, BRASS[3]!, 2); } else { q.line(x0, cy - 8, x1, cy + 8, BRASS[4]!, 2); q.line(x1, cy - 8, x0, cy + 8, BRASS[3]!, 2); } x += 11; } } }), BRASS[0]!);
    // engrenagens no miolo
    piece(l, (q) => { for (const [gx, gy, r, t] of [[-26, -14, 30, 10], [24, 10, 24, 8]] as const) { for (let i = 0; i < t; i++) { const a = (i / t) * TAU; q.limb(gx + Math.cos(a) * r * 0.8, gy + Math.sin(a) * r * 0.8 * K, gx + Math.cos(a) * r * 1.15, gy + Math.sin(a) * r * 1.15 * K, 3.4, 2.6, BRASS); } q.ring(gx, gy, r, 6, BRASS[2]!, K); q.ring(gx, gy, r * 0.4, 4, BRASS[3]!, K); } }, BRASS[0]!);
    if (f) for (let i = 0; i < 9; i++) { // o tempo se parte
      let a = i * 0.7 + 0.2, x = Math.cos(a) * 14, y = Math.sin(a) * 12;
      for (let k = 0; k < 9; k++) { a += Math.sin(i * 5 + k * 2.3) * 0.55; const nx = x + Math.cos(a) * 24, ny = y + Math.sin(a) * 21; if (Math.hypot(nx, ny / K) > 222) break; l.line(x, y, nx, ny, hex('#2a1040'), 5); l.line(x, y, nx, ny, hex('#ffffff'), 2); x = nx; y = ny; }
    }
  }),
  big_hand: giant(232, 60, 20, 30, 1, (l) => piece(l, (q) => { q.poly([[-14, 0], [6, -9], [120, -7], [206, 0], [120, 7], [6, 9]], (_x, y) => (y < 0 ? BRASS[4]! : BRASS[2]!)); q.poly([[128, -7], [148, -20], [170, -4], [206, 0], [170, 4], [148, 20], [128, 7]], (_x, y) => (y < 0 ? BRASS[3]! : BRASS[1]!)); q.ball(0, 0, 13, 12, BRASS); q.disc(0, 0, 5, hex('#d59bff')); })),
};

// ---------------------------------------------------------------- Amora: Cupido e o coração gigante
const PINK = ramp('#a01848', '#e0356e', '#ff6a9c', '#ffa8c6', '#ffe4ee'), SKIN = ramp('#d98a78', '#ffc9b0', '#ffe6d6'), HAIR = ramp('#c9782a', '#f2b04a', '#ffdf8a', '#fff6cc'), FEATHER = ramp('#c890b4', '#f4d4e4', '#ffffff', '#ffffff');
const LOVE: Record<string, PropSprite> = {
  cupid: giant(196, 206, 98, 118, 4, (l, _f, ph) => {
    const b = Math.sin(ph) * 3, w = Math.sin(ph) * 10;
    for (const s of [-1, 1]) piece(l, (q) => { for (let i = 0; i < 6; i++) q.lock(s * 14, -4 + i * 2, s * (44 + i * 3), -44 + i * 11 - w, s * (86 - i * 9), -34 + i * 14 - w * (1 - i * 0.1), 10, FEATHER, 0.35); }, hex('#8a3a68'));
    piece(l, (q) => { for (const s of [-1, 1]) { q.limb(s * 9, 26 + b, s * 13, 40 + b, 7, 5, SKIN); q.ball(s * 14, 44 + b, 6, 4.4, SKIN); } });
    piece(l, (q) => { q.limb(0, 4 + b, 0, 22 + b, 14, 19, PINK, 0.15); for (let i = -2; i <= 2; i++) q.ball(i * 8, 30 + b, 5.4, 4.4, PINK, 0.3); }); // túnica
    heart(l, 0, 14 + b, 6, ramp('#e0356e', '#ff6a9c', '#ffe4ee', '#ffffff'));
    piece(l, (q) => { q.ball(0, -30 + b, 31, 28, SKIN, 0.12); q.ball(-29, -26 + b, 5, 6, SKIN); q.ball(29, -26 + b, 5, 6, SKIN); });
    piece(l, (q) => { for (const [x, y, r] of [[-27, -44, 10], [-18, -56, 11], [-4, -62, 12], [12, -60, 11], [24, -50, 11], [30, -38, 8], [-31, -34, 8], [2, -50, 9]] as const) { q.ball(x, y + b, r, r * 0.92, HAIR); q.ring(x, y + b, r * 0.55, 1.6, HAIR[0]!); } }, hex('#6a3410'));
    for (const s of [-1, 1]) { const x = s * 12; l.fill(x - 6, -34 + b, x + 6, -18 + b, (px, py) => (((px - x) / 5.4) ** 2 + ((py + 26 - b) / 7.4) ** 2 <= 1 ? (py < -28 + b ? hex('#7a1848') : hex('#e0356e')) : null)); l.disc(x - 2, -30 + b, 2.2, hex('#ffffff')); l.disc(x + 2, -22 + b, 1.2, hex('#ffd0e2')); l.line(x - 7, -31 + b, x - 2, -36 + b, hex('#5a1840'), 2); l.line(x - 2, -36 + b, x + 3, -36 + b, hex('#5a1840'), 2); l.line(x + 3, -36 + b, x + 7, -31 + b, hex('#5a1840'), 2); l.fill(s * 21 - 5, -18 + b, s * 21 + 5, -14 + b, (px, py) => (((px - s * 21) / 5) ** 2 + ((py + 16 - b) / 2.2) ** 2 <= 1 ? hex('#ff8ab0') : null)); }
    l.line(-4, -14 + b, -1, -12 + b, hex('#a01848'), 2); l.line(1, -12 + b, 4, -14 + b, hex('#a01848'), 2);
    piece(l, (q) => { q.ring(0, -76 + b, 17, 4, hex('#ffe07a'), 0.34); }, hex('#a06a18'));
    // arco apontado para baixo
    piece(l, (q) => { for (let i = 0; i <= 40; i++) { const t = i / 40 - 0.5; q.disc(t * 104, 60 + b - Math.cos(t * Math.PI) * 4 + (1 - (Math.abs(t) * 2) ** 2) * 14, 3, hex('#ffd76b')); } }, hex('#7a4a10'));
    l.line(-52, 58 + b, 0, 38 + b, hex('#ffffff')); l.line(52, 58 + b, 0, 38 + b, hex('#ffffff'));
    piece(l, (q) => { q.limb(-16, 6 + b, -26, 28 + b, 6, 5, SKIN); q.limb(-26, 28 + b, -8, 42 + b, 5, 5, SKIN); q.limb(16, 6 + b, 26, 28 + b, 6, 5, SKIN); q.limb(26, 28 + b, 8, 42 + b, 5, 5, SKIN); });
  }),
  giant_heart: giant(176, 168, 88, 150, 2, (l, f) => {
    piece(l, (q) => heart(q, 0, -72, 66 + f * 2, PINK), hex('#5a1840'));
    piece(l, (q) => { q.ball(-34, -104, 15, 9, ramp('#ffffff', '#ffffff')); q.ball(-52, -84, 5, 7, ramp('#ffffff', '#ffffff')); }, null);
    // carinha brava e fofa
    for (const s of [-1, 1]) { const x = s * 22; l.fill(x - 9, -86, x + 9, -60, (px, py) => (((px - x) / 7.4) ** 2 + ((py + 72) / 10) ** 2 <= 1 ? hex('#5a1033') : null)); l.disc(x - 2.5, -77, 3, hex('#ffffff')); l.disc(x + 2.5, -67, 1.6, hex('#ffd0e2')); l.line(x - s * 8, -84, x + s * 9, -91, hex('#5a1033'), 3); l.ball(s * 38, -58, 7, 4, ramp('#ff9cc4', '#ffc4da')); }
    l.poly([[-9, -58], [9, -58], [5, -49], [-5, -49]], hex('#5a1033')); l.poly([[-5, -51], [5, -51], [3, -49], [-3, -49]], hex('#ff8ab0'));
  }),
};

export const GIANTS: Record<MageId, Record<string, PropSprite>> = { necromante: DEAD, roberson: { ...GROVE, ...SPIRITS }, ignara: DRAGON, nivea: STORM, voltaire: TEMPEST, cronos: DIAL, amora: LOVE };
