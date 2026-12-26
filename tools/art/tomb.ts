import type { PropSprite } from './props.ts';
import { Img, type RGBA, type Ramp, hex, ramp, tone } from './raster.ts';

/** Peças de cenário que só existem na dungeon da Cripta. */
const INK = hex('#0b0d0b'), TAU = Math.PI * 2;
const strip = (w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number) => void, ink: RGBA | null = INK): PropSprite => ({ ax, ay, frames: Array.from({ length: n }, (_, f) => { const l = new Img(w, h).at(ax, ay); draw(l, f); return ink ? l.outline(ink) : l; }) });
const CRYPT = ramp('#221d33', '#453e60', '#6b6389', '#938bb0', '#c6bfdc'), IRON = ramp('#1b1c26', '#373a49', '#5c6072', '#8d92a6', '#c6cbdb'), RUST = ramp('#3a1c14', '#74371f', '#a85a2c', '#d8935a'), WOOD = ramp('#24140b', '#472a16', '#6e4424', '#966236'), SOUL = ramp('#123a6a', '#2f78d8', '#6fb7ff', '#c4e4ff', '#ffffff'), BLOOD = ramp('#3a0c12', '#6e161c', '#9d2a25', '#c94a3c'), GOLD = ramp('#5f420f', '#9a7122', '#d8aa3f', '#ffdd7a');

function flame(l: Img, w: number, h: number, ph: number, r: Ramp, y0: number): void {
  for (let j = 0; j < h; j++) { const t = j / h, ww = w * (1 - t) ** 0.8 * (0.86 + 0.2 * Math.sin(ph * 2 + j * 0.5)); for (let i = Math.round(-ww); i <= ww; i++) l.set(i + Math.sin(ph + j * 0.35) * 3 * t, y0 - j, r[Math.max(0, Math.min(4, Math.floor((1 - Math.abs(i) / (ww + 1)) * (1.2 - t) * 5)))]!); }
}
/** A tampa, com o mesmo corte de caixão da abertura. `a` gira e `flat` achata, para quando está caída no chão. */
function lid(l: Img, cx: number, cy: number, a = 0, flat = 1): void {
  const at = (dy: number) => ([x, y]: readonly [number, number]): [number, number] => [cx + Math.cos(a) * x - Math.sin(a) * y, cy + (Math.sin(a) * x + Math.cos(a) * y) * flat + dy], shape = (k: number): [number, number][] => [[-13 * k, -28 * k], [13 * k, -28 * k], [20 * k, -12 * k], [13 * k, 28 * k], [-13 * k, 28 * k], [-20 * k, -12 * k]];
  l.poly(shape(1).map(at(3)), CRYPT[0]!); l.poly(shape(1).map(at(0)), (x, y) => tone(CRYPT, 0.5 - (x - cx) / 60 - (y - cy) / 160, x, y, 0.2)); l.poly(shape(0.8).map(at(0)), (x, y) => tone(CRYPT, 0.74 - (x - cx) / 60 - (y - cy) / 200, x, y, 0.2));
  const bar = (x0: number, y0: number, x1: number, y1: number): void => { l.poly(([[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as [number, number][]).map(at(0)), BLOOD[2]!); }; bar(-1.6, -20, 1.6, 12); bar(-7.5, -12, 7.5, -8.6); l.disc(...at(0)([0, -10.4]), 2.8 * Math.max(0.7, flat), GOLD[2]!);
}
export const TOMB_PROPS: Record<string, PropSprite> = {
  /** 0..4: erguida; a porta desce no chão. */
  gate_bars: strip(40, 60, 20, 50, 5, (l, f) => { const h = Math.round(44 * (1 - f / 4)); l.rect(-16, -3, 32, 5, IRON[1]!); if (h < 4) return; for (let k = -2; k <= 2; k++) { l.rect(k * 7 - 1, -h, 3, h, IRON[2]!); l.rect(k * 7 - 1, -h, 1, h, IRON[4]!); l.poly([[k * 7 - 2, -h], [k * 7 + 0.5, -h - 6], [k * 7 + 3, -h]], IRON[3]!); } if (h > 14) l.rect(-16, -Math.round(h * 0.75), 32, 3, RUST[2]!); if (h > 30) { l.rect(-16, -Math.round(h * 0.3), 32, 3, RUST[2]!); l.rect(-4, -Math.round(h * 0.55), 8, 9, GOLD[1]!); l.rect(-1, -Math.round(h * 0.55) + 3, 2, 4, INK); } }),
  /** 0 apagada, 1..6 acesa. */
  soul_fire: strip(56, 76, 28, 62, 7, (l, f) => {
    for (const [x, y] of [[-15, -2], [-9, 3], [0, 5], [9, 3], [15, -2]] as const) l.ball(x, y - 2, 5.5, 4.5, CRYPT); l.limb(-10, 1, 8, -8, 2.6, 2.2, WOOD); l.limb(10, 1, -8, -8, 2.6, 2.2, WOOD);
    if (f > 0) { const ph = (f / 6) * TAU; flame(l, 11, 46, ph, SOUL, -4); for (const s of [-1, 1]) { const y = -22 - ((f * 5 + (s > 0 ? 14 : 0)) % 28); l.disc(s * 13 + Math.sin(ph) * 2, y, 1.6, SOUL[3]!); } }
  }),
  /** Pilar com corrente: 0 inteiro, 1 toco. */
  boss_pillar: strip(56, 104, 28, 94, 2, (l, f) => {
    const top = f ? -22 : -78; l.rect(-19, -8, 38, 9, CRYPT[1]!); l.rect(-19, -8, 38, 3, CRYPT[3]!);
    for (let y = top; y < -8; y++) for (let x = -14; x <= 14; x++) { if (f && y < top + 7 + Math.sin(x * 0.8) * 5) continue; l.set(x, y, tone(CRYPT, 0.62 - (x + 14) / 36 + ((x + 14) % 7 === 0 ? -0.24 : 0) + ((y + 100) % 18 === 0 ? -0.2 : 0), x, y, 0.3)); }
    if (f) { for (const [x, y, r] of [[-20, 3, 5], [18, 4, 6], [8, 6, 3.5]] as const) l.ball(x, y, r, r * 0.75, CRYPT); return; }
    l.rect(-18, top - 9, 36, 9, CRYPT[2]!); l.rect(-18, top - 9, 36, 3, CRYPT[4]!); for (let i = 0; i < 9; i++) l.ball(-14 + i * 3.5, -52 + i * 3 + (i % 2), 3, 2.2, RUST); for (let i = 0; i < 9; i++) l.ball(-14 + i * 3.5, -24 - i * 3 + (i % 2), 3, 2.2, RUST);
  }),
  /** 0 fechado, 1 aberto, com luz dentro, 2 aberto e com a tampa caída ao lado. */
  coffin: strip(128, 80, 64, 60, 3, (l, f) => {
    const body = (dx: number, dy: number, r: Ramp, k: number): void => { l.poly([[-13 + dx, -50 + dy], [13 + dx, -50 + dy], [20 + dx, -34 + dy], [13 + dx, 6 + dy], [-13 + dx, 6 + dy], [-20 + dx, -34 + dy]], (x, y) => tone(r, k - (x - dx) / 60 - (y - dy) / 160, x, y, 0.2)); };
    if (f === 2) lid(l, -35, 6, -1.25, 0.5);
    body(0, 4, CRYPT, 0.1); body(0, 0, CRYPT, 0.42);
    if (f) { l.poly([[-9, -46], [9, -46], [15, -33], [9, 1], [-9, 1], [-15, -33]], (x, y) => tone(ramp('#05060c', '#0f1c3a', '#1d3f7c', '#3f7fe0'), 0.2 + Math.max(0, 1 - Math.hypot(x / 14, (y + 24) / 24)) * 0.8, x, y, 0.5)); return; }
    l.poly([[-9, -46], [9, -46], [15, -33], [9, 1], [-9, 1], [-15, -33]], (x, y) => tone(CRYPT, 0.72 - x / 60 - y / 200, x, y, 0.2)); l.rect(-1, -42, 3, 28, BLOOD[2]!); l.rect(-7, -34, 15, 3, BLOOD[2]!); l.disc(0.5, -32.5, 3, GOLD[2]!);
  }),
  coffin_lid: strip(52, 68, 26, 32, 1, (l) => { lid(l, 0, 0); }),
  letter: strip(28, 26, 14, 18, 4, (l, f) => { const y = Math.sin((f / 4) * TAU) * 1.4 - 2; l.poly([[-9, y - 9], [8, y - 11], [10, y], [-7, y + 2]], hex('#fff1e4')); l.line(-9, y - 9, 1, y - 4, hex('#d9a8b0')); l.line(8, y - 11, 1, y - 4, hex('#d9a8b0')); l.ball(-0.5, y - 5, 1.8, 1.8, ramp('#c01f55', '#ff4f82', '#ffb0c8')); l.ball(2, y - 5, 1.8, 1.8, ramp('#c01f55', '#ff4f82', '#ffb0c8')); l.poly([[-2, y - 4], [4, y - 4], [1, y]], hex('#ff4f82')); }),
};
/** Tiros dos inimigos, apontando para a direita. */
export const FOE_SHOTS: Record<string, PropSprite> = {
  /** Corrente do Carcereiro, deitada para a direita: elo de lado, elo de frente e o peso da ponta. Os três últimos, em brasa. */
  chain_link: strip(34, 26, 14, 13, 6, (l, f) => { const r = f > 2 ? ramp('#5a1a10', '#a83a1a', '#ff7a2a', '#ffd76b') : RUST; if (f % 3 === 0) { l.ball(0, 0, 7, 4.4, r); l.rect(-3, -1, 7, 2, r[0]!); } else if (f % 3 === 1) l.ball(0, 0, 5.4, 2.4, r, 0.1); else { l.ball(0, 0, 9, 8.5, IRON, 0.08); l.poly([[6, -5], [17, 0], [6, 5]], IRON[3]!); for (const s of [-1, 1]) l.poly([[-3, s * 7], [2, s * 12], [4, s * 6]], IRON[3]!); } }),
  bone_arrow: strip(40, 14, 26, 7, 1, (l) => { l.line(-20, 0, 6, 0, hex('#dfd2ae')); l.line(-20, 1, 6, 1, hex('#8f7c5c')); l.poly([[5, -4], [12, 0], [5, 4]], hex('#ff5a3c')); l.poly([[-22, -4], [-15, 0], [-22, 4]], hex('#55335c')); }),
  steam_shot: strip(28, 16, 18, 8, 3, (l, f) => { l.disc(-9, Math.sin(f * 2) * 2, 3, hex('#8d92a6', 170)); l.disc(-4, 0, 3.6, hex('#c6cbdb', 210)); l.ball(3, 0, 4.2, 4.2, GOLD); }),
  cell_key: strip(56, 28, 30, 14, 1, (l) => { l.limb(-10, 0, 20, 0, 3, 3, GOLD); l.ring(-16, 0, 9, 4, GOLD[2]!); for (const x of [12, 20]) l.limb(x, 0, x, 9, 2.6, 2.4, GOLD); }),
};
