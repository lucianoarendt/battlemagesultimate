import { set } from './foes.ts';
import { barge } from './mages/barge.ts';
import { FOOT_X, FOOT_Y, FRAME } from './parts.ts';
import { pose } from './pose.ts';
import { MAPS, type MapId, TILE } from '@bm/sim';
import { gear, saw } from './company.ts';
import { INK, piece } from './foes.ts';
import { type PropSprite, decor } from './props.ts';
import { Img, type RGBA, hex, mix, noise, ramp, seeded, tone } from './raster.ts';

/** A dungeon da Floresta: objetos, tiros da Companhia, almas de bicho e de árvore, e o chão que vai da mata à fábrica. */
const TAU = Math.PI * 2;
const strip = (w: number, h: number, ax: number, ay: number, n: number, draw: (l: Img, f: number) => void, ink: RGBA | null = hex('#0b0d0b')): PropSprite => ({ ax, ay, frames: Array.from({ length: n }, (_, f) => { const l = new Img(w, h).at(ax, ay); draw(l, f); return ink ? l.outline(ink) : l; }) });
const WOOD = ramp('#24140b', '#472a16', '#6e4424', '#966236', '#c08a52'), CUT = ramp('#8a5f42', '#c48a5a', '#f0c080'), LEAF = ramp('#17461f', '#22622c', '#34863a', '#51aa4c', '#86cf6c', '#b4e68c'), ROOT = ramp('#24301a', '#3f5a28', '#648a3a', '#94b858', '#c8e488');
const IRON = ramp('#1b1c26', '#373a49', '#5c6072', '#8d92a6', '#c6cbdb'), BRASS = ramp('#5a3a10', '#9c6a1c', '#d9a23a', '#ffe08a'), BRICK = ramp('#1e1116', '#38201f', '#573228', '#784634', '#9c6244'), COAL = ramp('#0e0d14', '#1e1d28', '#353442', '#565566'), HOT = ramp('#5a1408', '#c2380f', '#ff8a2a', '#ffd76b', '#fff6d0');

export const WOOD_PROPS: Record<string, PropSprite> = {
  toco: strip(44, 36, 22, 28, 1, (l) => { for (const [x, y] of [[-15, 2], [-9, 5], [12, 4], [16, 1]] as const) l.limb(0, -4, x, y, 4, 1.4, WOOD); l.limb(0, 0, 0, -11, 11, 10, WOOD); l.ball(0, -12, 10.5, 5.6, CUT); l.ring(0, -12, 7, 1, CUT[0]!, 0.52); l.ring(0, -12, 3.6, 1, CUT[0]!, 0.52); l.line(4, -13, 10, -11, WOOD[1]!); for (const x of [-12, 13]) l.line(x, 3, x - 1, -2, LEAF[3]!); }),
  toras: strip(60, 46, 30, 36, 1, (l) => { for (const [x, y] of [[-14, -7], [3, -7], [20, -7], [-6, -19], [11, -19]] as const) { l.limb(x - 6, y - 3, x, y, 8, 8, WOOD); l.ball(x + 1, y + 1, 7.6, 7.6, CUT); l.ring(x + 1, y + 1, 4.6, 1, CUT[0]!); l.disc(x + 1, y + 1, 1.2, CUT[0]!); } }),
  carvao: strip(48, 40, 24, 30, 1, (l) => { for (const [x, y, r] of [[-11, -3, 8], [10, -2, 8.5], [0, 1, 7], [-3, -11, 8], [6, -10, 6.5], [1, -17, 5.5]] as const) l.ball(x, y, r, r * 0.82, COAL); for (const [x, y] of [[-6, -5], [7, -6], [1, -13]] as const) { l.disc(x, y, 1.8, HOT[1]!); l.set(x, y, HOT[3]!); } }),
  tall_fabrica: strip(48, 98, 24, 88, 1, (l) => { l.rect(-15, -6, 30, 8, IRON[2]!); l.rect(-15, -6, 30, 2, IRON[4]!); for (let y = -80; y < -6; y++) for (let x = -11; x <= 11; x++) l.set(x, y, tone(BRICK, 0.8 - (x + 11) / 30 - ((y + 200) % 8 === 0 || (x + (Math.floor((y + 200) / 8) % 2) * 5 + 20) % 10 === 0 ? 0.28 : 0), x, y, 0.3)); for (const y of [-80, -46, -14]) { l.rect(-13, y, 26, 5, BRASS[1]!); l.rect(-13, y, 26, 1, BRASS[3]!); } l.disc(0, -30, 5, IRON[1]!); l.disc(0, -30, 3, HOT[2]!); l.disc(0, -30, 1.4, HOT[4]!); }),
  /** Paliçada de toras: 0 erguida a 4 no chão, como a grade da Cripta. */
  gate_lenha: strip(40, 64, 20, 54, 5, (l, f) => { const h = Math.round(44 * (1 - f / 4)); l.rect(-17, -3, 34, 5, WOOD[1]!); if (h < 4) return; for (let k = -1; k <= 1; k++) { l.limb(k * 11, 0, k * 11, -h, 5.4, 5.4, WOOD); l.poly([[k * 11 - 5, -h], [k * 11, -h - 9], [k * 11 + 5, -h]], CUT[1]!); } if (h > 18) { l.rect(-17, -h + 9, 34, 5, IRON[2]!); l.rect(-17, -h + 9, 34, 1, IRON[4]!); for (const x of [-11, 0, 11]) l.disc(x, -h + 11, 1.5, BRASS[3]!); } }),
  /** 0 a 3 dormindo, 4 a 7 acordado. */
  broto: strip(56, 60, 28, 48, 8, (l, f) => {
    const p = ((f % 4) / 4) * TAU, awake = f > 3; for (const [x, y] of [[-16, 3], [-9, 7], [11, 6], [18, 2]] as const) l.lock(0, -4, x * 0.6, -8, x, y, 3, ROOT, 0.2);
    if (!awake) { l.lock(0, 0, -4, -14, 5, -21 + Math.sin(p) * 0.8, 3.4, ROOT, 0.2); l.ball(8, -21 + Math.sin(p), 7, 9, ROOT); l.lock(3, -16, 8, -34 + Math.sin(p), 12, -16, 2.6, LEAF, 0.3); l.disc(8, -20 + Math.sin(p), 2 + Math.sin(p) * 0.8, hex('#c8ff9a')); return; }
    l.lock(0, 0, -5, -14, 0, -28, 4, ROOT, 0.3); for (let i = 0; i < 6; i++) { const a = -1.57 + (i - 2.5) * 0.62 + Math.sin(p) * 0.04; l.lock(0, -28, Math.cos(a) * 12, -28 + Math.sin(a) * 15, Math.cos(a) * 18, -26 + Math.sin(a) * 11, 4, LEAF, 0.5); } l.ball(0, -28, 5, 5, ramp('#3f8a2a', '#8fe05a', '#e8ffb0', '#ffffff'));
  }),
  /** Um pedaço da ponte de raízes, do tamanho da célula. Cresce em quatro quadros. */
  ponte: strip(40, 40, 20, 20, 4, (l, f) => { const n = [3, 5, 8, 8][f]!, w = [1.6, 2.4, 3.4, 4][f]!; for (let i = 0; i < n; i++) { const t = -18 + (i / 7) * 36, s = i % 2 ? 1 : -1; l.lock(-19, t, -4, t + s * 5, 19, t + s * 2, w, ROOT, 0.25); } for (let i = 0; i < Math.max(0, n - 3); i++) { const t = -16 + (i / 4) * 32; l.lock(t, -19, t + 4, 0, t - 1, 19, w * 0.7, ROOT, 0.35); } if (f === 3) for (const [x, y] of [[-12, -9], [8, -14], [13, 7], [-6, 11]] as const) l.poly([[x, y], [x + 4, y - 4], [x + 7, y], [x + 3, y + 2]], LEAF[4]!); }),
  /** 0 solta, 1 pisada. */
  placa: strip(68, 48, 34, 26, 2, (l, f) => { const d = f ? 3 : 0; l.ball(0, 3, 31, 16, IRON, -0.2); l.ball(0, d - 1, 27, 13.5, IRON, f ? -0.05 : 0.1); l.ring(0, d - 1, 22, 2, f ? HOT[3]! : BRASS[1]!, 0.5); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; l.disc(Math.cos(a) * 24, d - 1 + Math.sin(a) * 12, 1.4, BRASS[3]!); } l.poly([[-7, d - 5], [7, d - 5], [0, d + 4]], f ? hex('#c8ff9a') : BRASS[2]!); }),
  /** O fundo e o piso da jaula. O preso é o próprio mago, desenhado entre ela e `jaula_grade`. */
  jaula: strip(108, 132, 54, 114, 1, (l) => { l.ball(0, 0, 47, 15, IRON); l.ball(0, -3, 42, 12, COAL); for (const x of [-32, -16, 0, 16, 32]) { const dy = 11 * Math.sqrt(1 - (x / 47) ** 2); l.limb(x, -dy, x, -88 - dy * 0.5, 1.5, 1.5, ramp('#14151d', '#262833', '#3a3d4c'), 0.1); } }),
  /** 0 trancada, 1 arrombada. */
  jaula_grade: strip(108, 132, 54, 114, 2, (l, f) => {
    for (const x of f ? [-42, -33, 33, 42] : [-42, -30, -17, 0, 17, 30, 42]) { const dy = 14 * Math.sqrt(1 - (x / 47) ** 2); l.limb(x, dy - 2, x, -88 + dy * 0.5, 1.7, 1.7, IRON, 0.15); }
    if (f) for (const [x, y, q] of [[-20, -34, -9], [-6, -20, -5], [9, -24, 6], [22, -38, 10]] as const) l.lock(x, 11, x, y * 0.5, x + q, y, 2, IRON, 0.4);
    l.ball(0, -88, 46, 13, IRON); l.ball(0, -92, 38, 9, BRASS); l.limb(0, -94, 0, -104, 2.6, 2.6, IRON); l.ring(0, -107, 5.4, 2.4, IRON[3]!); if (!f) { l.rect(-7, -20, 15, 14, BRASS[2]!); l.rect(-7, -20, 15, 2, BRASS[3]!); l.disc(0.5, -13, 2.2, INK); }
  }),
  /** Coluna do pátio: 0 inteira, 1 toco. */
  pilar_ferro: strip(56, 104, 28, 94, 2, (l, f) => {
    const top = f ? -20 : -80; l.rect(-20, -8, 40, 10, IRON[1]!); l.rect(-20, -8, 40, 2, IRON[4]!);
    for (const x of [-12, 12]) l.limb(x, -6, x, top + (f && x > 0 ? 8 : 0), 4, 4, IRON); if (!f) for (let i = 0; i < 5; i++) { l.line(-12, -10 - i * 14, 12, -24 - i * 14, IRON[3]!, 2); l.line(12, -10 - i * 14, -12, -24 - i * 14, IRON[2]!, 2); }
    if (f) { for (const [x, y] of [[-18, 4], [15, 5]] as const) l.limb(x, y, x + 9, y - 4, 2.6, 2, IRON); return; } l.ball(0, top - 2, 21, 12, BRASS); l.rect(-21, top - 2, 42, 7, BRASS[1]!); l.rect(-21, top - 2, 42, 1, BRASS[3]!); gear(l, 0, top - 2, 7, IRON, 0.2, 8);
  }),
};

export const WOOD_SHOTS: Record<string, PropSprite> = {
  thrown_axe: strip(38, 38, 19, 19, 8, (l, f) => { const a = (f / 8) * TAU, c = Math.cos(a), s = Math.sin(a); l.limb(-c * 11, -s * 11, c * 10, s * 10, 1.6, 1.5, WOOD); const tx = c * 9, ty = s * 9; l.poly([[tx + c * 3, ty + s * 3], [tx + c * 6 - s * 10, ty + s * 6 + c * 10], [tx - c * 6 - s * 10, ty - s * 6 + c * 10], [tx - c * 3, ty - s * 3]], IRON[4]!); l.poly([[tx + c * 3, ty + s * 3], [tx + c * 4 + s * 6, ty + s * 4 - c * 6], [tx - c * 4 + s * 6, ty - s * 4 - c * 6], [tx - c * 3, ty - s * 3]], IRON[2]!); }),
  saw_disc: strip(40, 40, 20, 20, 4, (l, f) => saw(l, 0, 0, 14, (f / 4) * (TAU / 14))),
  mor_disc: strip(76, 76, 38, 38, 4, (l, f) => saw(l, 0, 0, 29, (f / 4) * (TAU / 14))),
  hot_coal: strip(36, 28, 20, 14, 4, (l, f) => { for (let i = 0; i < 4; i++) l.disc(-5 - i * 3.6, Math.sin(f * 1.6 + i) * 2, 5 - i, HOT[Math.max(0, 3 - i)]!); l.ball(3, 0, 6.6, 6, COAL); l.disc(2, 1, 3.2, HOT[1]!); l.disc(2, 1, 1.8, HOT[3]!); }),
  tora: strip(80, 36, 40, 18, 1, (l) => { l.limb(-28, 0, 28, 0, 11, 11, WOOD); for (const x of [-16, 2, 14]) l.line(x, -5, x + 9, -4, WOOD[1]!); l.ball(29, 0, 5, 11, CUT); l.ring(29, 0, 6, 1, CUT[0]!); }),
  gancho: strip(44, 36, 12, 18, 1, (l) => { l.ball(0, 0, 6, 6, IRON); l.limb(4, 0, 12, 0, 3, 3, IRON); l.lock(12, 0, 24, -14, 26, 4, 4, IRON, 0.4); l.lock(26, 4, 20, 14, 12, 9, 3, IRON, 0.3); }),
};

// ---- almas da mata
const SOUL = ramp('#1b5a4a', '#2f9a74', '#6fe0b0', '#c8ffe2', '#ffffff'), DIM = ramp('#124038', '#24755c', '#4ab890', '#93f0c8'), EDGE = hex('#0c3a30');
type Beast = 'raposa' | 'cervo' | 'carvalho';
const soulPiece = (l: Img, d: (q: Img) => void): void => piece(l, d, EDGE);
/** De pé, curvada, sentada com a cabeça erguida, prostrada. */
function beast(l: Img, who: Beast, pose: number, f: number): void {
  const p = (f / 4) * TAU, b = Math.sin(p) * 1.1, wisp = (x: number, w: number): void => soulPiece(l, (q) => { for (let i = 0; i < 4; i++) q.lock(x + i * w, -3, x - 3 + i * w, 2, x - 6 + i * w + Math.sin(p + i) * 2, 5, 2.4, DIM, 0); });
  if (who === 'carvalho') { // um espírito de tronco, com copa rala
    const bend = [0, 7, 3, 15][pose]!, low = [0, 5, 8, 18][pose]!, top = -34 + low + b; wisp(-6, 4);
    soulPiece(l, (q) => { q.limb(0, -2, bend * 0.6, top + 6, 6.5, 5, SOUL); for (const s of [-1, 1]) { const y = top + 12, up = pose === 2 ? -9 : pose === 3 ? 9 : 3; q.lock(bend * 0.4 + s * 4, y, s * 12 + bend * 0.5, y + 2, s * 14 + bend, y + up, 2.6, SOUL, 0.2); } });
    soulPiece(l, (q) => { for (const [x, y, r] of [[-9, 1, 6.5], [9, 0, 6.5], [0, -6, 8], [-4, 4, 5], [6, 4, 5]] as const) q.ball(bend + x, top + y, r, r * 0.86, DIM, 0.15); });
    for (const x of [-2.4, 2.6]) l.disc(bend * 0.7 + x, top + 13, 1.3, EDGE); l.line(bend * 0.7 - 2, top + 17, bend * 0.7 + 2, top + 17, EDGE); return;
  }
  const deer = who === 'cervo', H = deer ? 20 : 12, low = pose === 3 ? H * 0.62 : pose === 1 ? 2 : 0, sit = pose === 2, y = -H + low + b; wisp(-10, 5);
  if (!deer) soulPiece(l, (q) => q.lock(-9, sit ? -4 : y, -22, y - 2, -18, y - 14 + Math.sin(p) * 2, 5.5, SOUL, 0.5)); // cauda
  soulPiece(l, (q) => { if (pose < 3) for (const x of sit ? [6, 9] : [-8, -5, 6, 9]) q.limb(x, y + 2, x + (pose === 1 && x > 0 ? 3 : 0), -2, 1.9, 1.4, SOUL); else for (const x of [7, 10]) q.limb(x, y + 2, x + 9, -2, 1.9, 1.4, SOUL); });
  soulPiece(l, (q) => { if (sit) q.limb(-6, -6, 6, y - 2, 6, 5, SOUL); else q.limb(-8, pose === 3 ? y - 4 : y, 7, y, 5.4, 5.2, SOUL); });
  const [hx, hy] = [[13, y - (deer ? 15 : 8)], [18, y - 1], [11, y - (deer ? 18 : 12)], [20, -5]][pose] as [number, number];
  soulPiece(l, (q) => { q.limb(7, y - 1, hx, hy, 3.6, 3, SOUL); q.ball(hx + 1, hy - 1, 4.8, 4.4, SOUL, 0.15); q.poly([[hx + 3, hy - 3], [hx + 11, hy + 1], [hx + 3, hy + 3]], SOUL[3]!); for (const s of deer ? [-3, 1] : [-3, 2]) q.poly([[hx + s - 1.6, hy - 4], [hx + s - 1, hy - (deer ? 8 : 11)], [hx + s + 2, hy - 4]], SOUL[4]!); });
  if (deer) soulPiece(l, (q) => { for (const s of [-1, 1]) { q.lock(hx, hy - 4, hx + s * 7, hy - 9, hx + s * 6, hy - 17, 1.6, SOUL, 0.5); q.lock(hx + s * 5, hy - 10, hx + s * 9, hy - 11, hx + s * 11, hy - 15, 1.2, SOUL, 0.5); } });
  l.disc(hx + 3, hy - 1, 1.2, EDGE);
}
const beasts = (who: Beast): PropSprite => strip(68, 72, 32, 62, 16, (l, i) => { l.dith = 0; beast(l, who, Math.floor(i / 4), i % 4); }, null);
/** A barca do Roberson, sem o Roberson. */
export const WOOD_POSTERS: Record<string, PropSprite> = { barca: set(FRAME, FRAME, FOOT_X, FOOT_Y, 1, (l) => { const p = pose('idle', 0); barge(l, 'side', p, false); barge(l, 'side', p, true); }, 3) };
export const BEAST_PROPS: Record<string, PropSprite> = { alma_raposa: beasts('raposa'), alma_cervo: beasts('cervo'), alma_carvalho: beasts('carvalho') };

// ---- o chão
const GRASS = ramp('#1d4a22', '#26602a', '#317432', '#3f8a3a', '#55a048'), EARTH = ramp('#2a1c16', '#443020', '#5f452c', '#7a5c3a', '#98784c'), DUST = ramp('#3a281a', '#5c4024', '#805c34', '#a67c48', '#c8a066'), SLAB = ramp('#1d1a20', '#2e2a31', '#413b42', '#575055', '#736a6a'), PIT = ramp('#0a0710', '#1a1018', '#33201e', '#543828', '#7a5638'), SOOT = hex('#120d10');
/** Mata viva no norte, terra pisada onde derrubaram, serragem na serraria, tijolo e ferro na fábrica do sul. */
export function bakeForest(id: MapId): Img {
  const map = MAPS[id], { grid } = map, g = new Img(map.w, map.h), n = noise(91), fine = noise(15), rnd = seeded(777);
  const at = (x: number, y: number): string => grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#';
  const hurt = (x: number, y: number): number => { const c = x / TILE, r = y / TILE; if (r > 50) return 2; if (c > 47) return r > 17 ? 1.6 : 0.95; if (c > 21 && r < 14) return 0.52; if (r > 18) return 0.34; return 0.1; };
  const floor = (x: number, y: number): RGBA => {
    const h = hurt(x, y), w = n(x / 46, y / 46) * 0.7 + n(x / 13 + 9, y / 13) * 0.3;
    if (h >= 2) { // placas de ferro e lajes sujas de fuligem
      const sx = x % 64, sy = y % 64, slab = n(Math.floor(x / 64) * 3.1, Math.floor(y / 64) * 4.7), plate = slab > 0.62; let v = 0.46 + (slab - 0.5) * 0.4 + (fine(x / 4, y / 4) - 0.5) * 0.16; if (sx < 2 || sy < 2) v = 0.05; else if (sx === 2 || sy === 2) v += 0.2;
      if (plate && ((sx + sy) % 12 < 2)) v += 0.16; if (!plate && (x % 32 === 0 || y % 32 === 0)) v -= 0.2; const c = tone(plate ? IRON : SLAB, plate ? v * 0.7 : v, x, y, 0.4); return mix(c, SOOT, w > 0.62 ? 0.4 : 0);
    }
    if (h > 1.5) { const plank = Math.floor(y / 14), v = 0.55 + (n(plank * 7.7, Math.floor((x + plank * 37) / 96)) - 0.5) * 0.5 + (fine(x / 14, y / 2) - 0.5) * 0.25 - (y % 14 === 0 || (x + plank * 37) % 96 === 0 ? 0.45 : 0); return w > 0.5 ? tone(DUST, 0.5 + (fine(x / 3, y / 3) - 0.5) * 0.6, x, y, 0.5) : tone(EARTH, v, x, y, 0.4); }
    if (w < h) return tone(EARTH, 0.5 + (n(x / 20, y / 20) - 0.5) * 0.6 + (fine(x / 3, y / 3) - 0.5) * 0.35, x, y, 0.5);
    return tone(GRASS, 0.5 + (n(x / 60 + 3, y / 60) - 0.5) * 0.7 + (fine(x / 3, y / 3) - 0.5) * 0.3 - (w < h + 0.03 ? 0.35 : 0), x, y, 0.5);
  };
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const ch = at(x, y);
    if (ch === '=') { const d = [3, 7, 12].find((k) => at(x - k, y) !== '=' || at(x + k, y) !== '=' || at(x, y - k) !== '=' || at(x, y + k) !== '='); if (d) g.set(x, y, d === 3 ? tone(EARTH, 0.25, x, y, 0.4) : (x + y * 3 + Math.floor(n(x / 9, y / 9) * 9)) % (d === 7 ? 3 : 7) === 0 ? hex('#d8f0ea', 150) : [0, 0, 0, 0]); continue; }
    if (ch === 'v') { let top = 0; while (top < 60 && at(x, y - top) === 'v') top++; let left = 0; while (left < 12 && at(x - left, y) === 'v') left++; let right = 0; while (right < 12 && at(x + right, y) === 'v') right++; const lip = Math.min(left, right); g.set(x, y, top < 44 ? mix(tone(PIT, 0.9 - top / 60 + (n(x / 7, y / 11) - 0.5) * 0.6, x, y, 0.4), PIT[0]!, Math.min(1, top / 46)) : lip < 8 ? tone(PIT, 0.45 - lip / 24, x, y, 0.5) : PIT[0]!); continue; }
    if (ch === '#') { g.set(x, y, y / TILE > 50 ? SLAB[0]! : mix(floor(x, y), GRASS[0]!, 0.72)); continue; }
    g.set(x, y, floor(x, y));
  }
  // Trilhos da serraria ao pátio, e marcas de pneu na terra.
  const rail = (x0: number, y0: number, x1: number, y1: number): void => { const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, put = (x: number, y: number, c: RGBA): void => { const ch = at(x, y); if (ch !== '#' && ch !== 'v' && ch !== '=') g.set(Math.round(x), Math.round(y), c); };
    for (let d = 0; d < L; d++) { if (d % 16 < 6) for (let k = -15; k <= 15; k++) put(x0 + ux * d - uy * k, y0 + uy * d + ux * k, WOOD[d % 16 === 0 ? 2 : 1]!); for (const s of [-9, 9]) for (const [o, c] of [[0, IRON[4]!], [1, IRON[2]!]] as const) put(x0 + ux * d - uy * (s + o), y0 + uy * d + ux * (s + o), c); } };
  rail(46 * TILE, 62 * TILE, 71 * TILE, 62 * TILE); rail(57.5 * TILE, 73 * TILE, 57.5 * TILE, 90 * TILE); rail(49 * TILE, 29.5 * TILE, 73 * TILE, 29.5 * TILE);
  for (let i = 0; i < 4200; i++) {
    const x = Math.round(rnd() * (map.w - 1)), y = Math.round(rnd() * (map.h - 1)), h = hurt(x, y); if (at(x, y) !== '.' || at(x - 8, y) !== '.' || at(x + 8, y) !== '.' || at(x, y - 8) !== '.' || at(x, y + 8) !== '.') continue;
    if (h < 0.6) decor('floresta', rnd, g, x, y); else if (h < 1) { if (i % 3) for (let k = 0; k < 5; k++) g.set(x + k * 2, y + ((k * 7) % 3), CUT[k % 3]!); else decor('floresta', rnd, g, x, y); } else if (h < 2) for (let k = 0; k < 7; k++) g.set(x + ((k * 5) % 9), y + ((k * 3) % 5), CUT[1 + (k % 2)]!); else if (i % 4 === 0) { g.disc(x, y, 1 + rnd() * 2, COAL[0]!); g.set(x, y - 1, COAL[3]!); }
  }
  // Raízes secas perto do barranco: dizem onde a ponte vai nascer.
  map.objects.forEach((o) => { if (o.k !== 'sprout') return; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3; let x = o.x, y = o.y; for (let d = 0; d < 46; d++) { x += Math.cos(a + Math.sin(d / 7 + i) * 0.5); y += Math.sin(a + Math.sin(d / 7 + i) * 0.5) * 0.7; if (at(x, y) !== '#' && at(x, y) !== 'v') g.disc(x, y, 1.8 - d / 34, ROOT[d % 9 < 4 ? 1 : 2]!); } } });
  return g;
}
