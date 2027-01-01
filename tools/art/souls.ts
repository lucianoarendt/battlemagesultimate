import { FORGE_RELICS } from './forge.ts';
import { ICE_RELICS } from './frost.ts';
import { CLOCK_RELICS } from './clock.ts';
import { PARK_RELICS } from './park.ts';
import { TOWER_RELICS } from './tower.ts';
import type { PropSprite } from './props.ts';
import { Img, type RGBA, type Ramp, hex, ramp } from './raster.ts';

/** As almas da Cripta, que reconhecem o rei, e as relíquias que elas oferecem. */
const TAU = Math.PI * 2, INK = hex('#0b0d14');
const SOUL = ramp('#1b3f78', '#2f78d8', '#6fb7ff', '#c4e4ff', '#ffffff'), DIM = ramp('#152c56', '#24599f', '#4a8fdc', '#93c8f8'), EDGE = hex('#0e2550');
const piece = (dst: Img, draw: (q: Img) => void, ink: RGBA | null = INK): void => { const l = new Img(dst.w / dst.s, dst.h / dst.s, dst.s).at(dst.ox, dst.oy); l.dith = 0; draw(l); dst.blit(ink ? l.outline(ink) : l); };

/** Quem elas foram: muda o que levam na cabeça e nos ombros. */
type Who = 'dama' | 'cavaleiro' | 'monge';
/** De pé, curvada, ajoelhada com as mãos erguidas, prostrada com a testa no chão. */
const POSES = 4, BREATH = 4;
function prostrate(l: Img, who: Who, f: number): void {
  const ph = (f / BREATH) * TAU, b = Math.sin(ph) * 0.6;
  piece(l, (q) => {
    q.poly([[-15, -1], [-15, -8], [-10, -15 + b], [-3, -15 + b], [5, -10], [8, -5], [6, -1]], (x, y) => SOUL[Math.max(0, Math.min(3, Math.round(1.4 - x / 14 - (y + 8) / 7)))]!);
    for (let i = 0; i < 4; i++) q.lock(-14 + i * 4, -3, -16 + i * 4, 1, -18 + i * 4 + Math.sin(ph + i) * 2, 3, 2.2, DIM, 0);
  }, EDGE);
  if (who === 'cavaleiro') piece(l, (q) => { q.ball(1, -11 + b, 4, 3.4, SOUL, 0.1); q.poly([[-3, -14 + b], [-13, -13 + b], [-18, -3], [-13, -3], [-6, -9]], DIM[1]!); }, EDGE);
  for (const s of [-2, 1]) piece(l, (q) => { q.limb(3, -7 + s, 12, -2 + s, 2.2, 1.8, SOUL); q.limb(12, -2 + s, 18, -1 + s, 1.7, 1.4, SOUL); }, EDGE);
  piece(l, (q) => { q.ball(9.5, -6 + b * 0.4, 4.9, 4.9, SOUL, 0.18); }, EDGE);
  if (who === 'dama') piece(l, (q) => { q.lock(7, -10, 0, -9, -1, -3, 3, SOUL, 0.3); for (const k of [-3, 0, 3]) q.poly([[11 + k * 0.5, -9 + k], [16.5 + k * 0.2, -8 + k], [12 + k * 0.4, -6.4 + k]], SOUL[4]!); }, EDGE);
  if (who === 'cavaleiro') piece(l, (q) => { q.poly([[5, -6], [6, -11], [11, -11.5], [15, -7], [14, -4], [10, -7]], SOUL[2]!); q.lock(9, -11, 4, -16, 0, -12, 2, SOUL, 0.4); }, EDGE);
  if (who === 'monge') piece(l, (q) => { q.poly([[3, -4], [4, -11], [10, -12], [15, -8], [13.5, -5], [8, -6], [6, -2]], SOUL[1]!); }, EDGE);
}
function soul(l: Img, who: Who, pose: number, f: number): void {
  if (pose === 3) { prostrate(l, who, f); return; }
  const ph = (f / BREATH) * TAU, bob = Math.sin(ph) * 1.2, low = [0, 3, 13][pose]!, bow = [0, 4, 3][pose]!, hem = 0, sh = -30 + low + bob, hx = bow, hy = sh - 8 + (pose === 1 ? 3 : 0);
  // O corpo é um manto que se desfaz antes de tocar o chão.
  piece(l, (q) => {
    const w = pose === 2 ? 12 : 8.5;
    q.poly([[-5.5, sh], [5.5 + bow * 0.4, sh], [w, hem - 6], [w - 2, hem - 2], [-w + 1, hem - 2], [-w, hem - 6]], (x, y) => SOUL[Math.max(0, Math.min(3, Math.round(2.2 - x / 9 - (y - sh) / 22)))]!);
    for (let i = 0; i < 5; i++) q.lock(-w + 2 + i * (w / 2.1), hem - 4, -w + 1 + i * (w / 2.1) + Math.sin(ph + i) * 2, hem + 2, -w + 2 + i * (w / 2.1) + Math.sin(ph + i * 1.7) * 3, hem + 6, 2.4, DIM, 0);
    if (pose === 2) q.limb(2, hem - 10, 10, hem - 7, 4, 3, SOUL);
  }, EDGE);
  if (who === 'cavaleiro') piece(l, (q) => { for (const s of [-1, 1]) q.ball(s * 6.5 + bow * 0.4, sh + 1, 4, 3.4, SOUL, 0.1); q.poly([[-5, sh + 3], [-11, sh + 10], [-9, hem - 5], [-5, hem - 7]], DIM[1]!); }, EDGE);
  if (who === 'dama') piece(l, (q) => { q.lock(hx - 3, hy - 3, hx - 11, hy + 8, hx - 7, sh + 17, 3.4, SOUL, 0.3); }, EDGE);
  // Cabeça: caveira serena, sem maldade nos olhos.
  piece(l, (q) => { q.ball(hx, hy, 5.4, 5.6, SOUL, 0.18); q.poly([[hx - 2.6, hy + 4], [hx + 4, hy + 4], [hx + 3, hy + 7.4], [hx - 1.4, hy + 7.4]], SOUL[3]!); }, EDGE);
  for (const dx of [-0.6, 3.2]) l.disc(hx + dx, hy + 1, 1.3, EDGE);
  if (who === 'dama') piece(l, (q) => { for (const k of [-4, 0, 4]) q.poly([[hx + k - 1.6, hy - 4], [hx + k, hy - 9 + Math.abs(k) * 0.4], [hx + k + 1.6, hy - 4]], SOUL[4]!); }, EDGE);
  if (who === 'cavaleiro') piece(l, (q) => { q.poly([[hx - 6, hy + 1], [hx - 6, hy - 5], [hx, hy - 8], [hx + 6, hy - 4], [hx + 6, hy - 1], [hx - 1, hy - 1.6]], SOUL[2]!); q.lock(hx - 1, hy - 7, hx - 7, hy - 13, hx - 11, hy - 6, 2.2, SOUL, 0.4); }, EDGE);
  if (who === 'monge') piece(l, (q) => { q.poly([[hx - 6, hy + 8], [hx - 7, hy - 3], [hx - 2, hy - 9], [hx + 4, hy - 7], [hx + 5, hy - 3], [hx - 1.5, hy - 3], [hx - 2.5, hy + 8]], SOUL[1]!); }, EDGE);
  // As duas mãos, no peito enquanto chega, depois erguidas, com a palma para cima.
  if (pose === 0) { for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 5.5, sh + 2, s * 7.5, sh + 8, 2.4, 1.9, SOUL); q.limb(s * 7.5, sh + 8, 1 + s * 1.5, sh + 7, 1.9, 1.5, SOUL); }, EDGE); return; } // vem de mãos postas
  const py = sh - 15 + (pose === 2 ? -2 : 0);
  for (const s of [-1, 1]) piece(l, (q) => { const ex = s * 11 + bow * 0.5, tx = s * 6.5 + bow * 0.3; q.limb(s * 5.5, sh + 2, ex, sh - 4, 2.4, 1.9, SOUL); q.limb(ex, sh - 4, tx, py, 1.9, 1.4, SOUL); q.ball(tx, py, 1.9, 1.7, SOUL, 0.3); }, EDGE);
}
const souls = (who: Who): PropSprite => ({ ax: 22, ay: 60, frames: Array.from({ length: POSES * BREATH }, (_, i) => { const l = new Img(44, 72).at(22, 60); l.dith = 0; soul(l, who, Math.floor(i / BREATH), i % BREATH); return l; }) });
/** A Vela, que velou o rei: uma caveirinha com o toco de vela ainda aceso na cabeça. Quatro quadros flutuando e dois soprando. */
const WAX = ramp('#5f6f9c', '#93a6cf', '#c9d6ee', '#eef4ff', '#ffffff');
function vela(l: Img, f: number): void {
  const blow = f >= 4, ph = ((f % 4) / 4) * TAU, y = -17 + Math.sin(ph) * 1.2, flick = Math.sin(ph * 2 + 1) * 1.3, top = y - 8;
  // A fumaça em que ela termina.
  piece(l, (q) => { for (const [i, w] of [[-1, 2.2], [1, 2.2], [0, 3.4]] as const) q.lock(i * 3.4, y + 7, i * 4 - 1 + Math.sin(ph + i) * 2, y + 12, i * 2 - 2 + Math.sin(ph + i * 1.6) * 3, y + 18 - Math.abs(i) * 3, w, DIM, 0); }, EDGE);
  piece(l, (q) => { q.ball(0, y, 9.4, 8.6, SOUL, 0.16); q.poly([[-3.8, y + 6], [5.4, y + 6], [4.6, y + (blow ? 12.4 : 10.6)], [-2.8, y + (blow ? 12.4 : 10.6)]], SOUL[3]!); }, EDGE);
  for (const dx of [-3, 4.6]) { l.disc(dx, y + 1.4, 2.7, EDGE); l.disc(dx + 0.6, y + 1.2, 1, SOUL[4]!); }
  if (blow) l.disc(1, y + 9, 1.9, EDGE); else for (const dx of [-1, 1, 3]) for (const k of [8, 9]) l.disc(dx, y + k, 0.5, EDGE);
  // O toco, com a cera escorrida só até o alto da testa.
  piece(l, (q) => { q.poly([[-4.4, top + 2], [-3, top - 7], [3, top - 7], [4.4, top + 2]], (x) => WAX[Math.max(0, Math.min(4, Math.round(2.6 - x / 1.8)))]!); q.limb(-4, top + 1, -5, top + 2.6, 1.6, 1.2, WAX); q.limb(3.6, top + 1, 4.4, top + 3, 1.5, 1.1, WAX); }, EDGE);
  piece(l, (q) => { q.lock(0, top - 7, blow ? 4 : flick * 0.6, top - 12, blow ? 9 : flick, top - (blow ? 14 : 18), blow ? 2.8 : 3.4, SOUL, 0.4); }, EDGE);
  l.disc(0, top - 9, 1.5, SOUL[4]!);
}
const VELA: PropSprite = { ax: 18, ay: 48, frames: Array.from({ length: 6 }, (_, i) => { const l = new Img(36, 54).at(18, 48); l.dith = 0; vela(l, i); return l; }) };
export const SOUL_PROPS: Record<string, PropSprite> = { vela: VELA,  alma_dama: souls('dama'), alma_cavaleiro: souls('cavaleiro'), alma_monge: souls('monge') };

const BONE = ramp('#6a5a4a', '#a8977a', '#dfd2ae', '#fff8e2'), GOLD = ramp('#5a3a10', '#9c6a1c', '#d9a23a', '#ffe08a', '#fff6cf'), BLOOD = ramp('#3d0714', '#7d1023', '#c5203a', '#ff5a6a', '#ffc0c0'), CLOTH = ramp('#170e24', '#2e1c47', '#51327a', '#7d57ad', '#b493dc');
const ORB = ramp('#123a7a', '#2f78d8', '#6fb7ff', '#c4e4ff', '#ffffff'), GREEN = ramp('#0d3b33', '#1f7a66', '#45c9a0', '#a8ffe0', '#ffffff'), IRON = ramp('#1b1c26', '#373a49', '#5c6072', '#8d92a6', '#c6cbdb'), WOOD = ramp('#24140b', '#472a16', '#6e4526', '#99683a'), FIRE = ramp('#7a2417', '#e8622c', '#ffb04a', '#fff0b0');
const LEAF = ramp('#123a1c', '#22762f', '#4fc05a', '#9be878', '#e0ffb8');
const skull = (q: Img, x: number, y: number, r: number, eye: RGBA, pal: Ramp = BONE): void => {
  q.poly([[x - r * 0.55, y + r * 0.5], [x + r * 0.55, y + r * 0.5], [x + r * 0.45, y + r * 1.3], [x - r * 0.45, y + r * 1.3]], pal[1]!); q.ball(x, y, r, r * 0.94, pal, 0.14);
  for (const s of [-1, 1]) { q.disc(x + s * r * 0.4, y + r * 0.18, r * 0.28, INK); q.disc(x + s * r * 0.4, y + r * 0.2, r * 0.13, eye); }
  q.disc(x, y + r * 0.62, r * 0.11, INK); for (const k of [-0.2, 0.05, 0.3]) q.line(x + r * k, y + r * 0.95, x + r * k, y + r * 1.25, INK);
};
/** Uma função por relíquia, numa caixa de 28 com o centro na origem. A ordem não importa: o nome é a chave. */
const RELIC_ART: Record<string, (l: Img) => void> = {
  // Duas almas presas num mesmo anel.
  alma_gemea: (l) => { piece(l, (q) => { q.ring(0, 0, 11.5, 2.4, GOLD[2]!); q.ring(0, 0, 11.5, 1, GOLD[3]!); }); for (const s of [-1, 1]) piece(l, (q) => { q.lock(s * 4, s * 2, s * 9, -s * 5, s * 1, -s * 8, 3, ORB, 0.4); q.ball(s * 4, s * 2, 4, 4, s < 0 ? ORB : CLOTH, 0.25); }); },
  // Estandarte rasgado com uma caveira.
  legiao: (l) => { piece(l, (q) => { q.limb(-8, -12, -8, 13, 1.4, 1.4, WOOD); q.ball(-8, -12.5, 2.2, 2.2, GOLD); }); piece(l, (q) => { q.poly([[-7, -10], [11, -9], [11, 6], [7, 3], [4, 9], [1, 4], [-3, 9], [-7, 5]], (x, y) => CLOTH[Math.max(1, Math.min(3, Math.round(2 - x / 14 - y / 14)))]!); q.line(-7, -10, 11, -9, GOLD[2]!, 2); }); skull(l, 2, -3.5, 4.2, ORB[3]!); },
  // Fêmur rachado, com o estouro saindo pela fenda.
  ossos_instaveis: (l) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; l.line(Math.cos(a) * 5, Math.sin(a) * 5, Math.cos(a) * (i % 2 ? 9 : 13), Math.sin(a) * (i % 2 ? 9 : 13), FIRE[i % 2 ? 2 : 1]!, 2); } for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 2, s * 2, s * 7, s * 7, 2.2, 2.4, BONE); q.ball(s * 9.5, s * 6.5, 2.7, 2.7, BONE); q.ball(s * 6.5, s * 9.5, 2.7, 2.7, BONE); }); l.disc(0, 0, 3, FIRE[2]!); l.disc(0, 0, 1.6, FIRE[3]!); },
  // Cálice que nunca esvazia.
  sede_carmesim: (l) => { piece(l, (q) => { q.poly([[-9, -7], [9, -7], [6.5, 1], [2, 4], [-2, 4], [-6.5, 1]], (x) => GOLD[Math.max(0, Math.min(4, Math.round(2.4 - x / 5)))]!); q.limb(0, 3, 0, 9, 1.6, 1.6, GOLD); q.poly([[-6, 12], [6, 12], [3, 8.5], [-3, 8.5]], GOLD[2]!); }); l.fill(-8, -10, 8, -5, (x, y) => ((x / 8) ** 2 + ((y + 7) / 2.4) ** 2 <= 1 ? BLOOD[y < -7 ? 1 : 2]! : null)); piece(l, (q) => { q.lock(7, -7, 11, -3, 9.5, 4, 1.7, BLOOD, 0.4); q.ball(9.5, 4.6, 1.8, 2.2, BLOOD, 0.2); }); l.ball(0, 0, 2.2, 2.2, BLOOD, 0.2); },
  // Bota de sombra com dentes na sola.
  passo_faminto: (l) => { piece(l, (q) => { q.poly([[-7, -11], [3, -11], [3, 0], [11, 3], [12, 8], [-8, 8], [-6, 0]], (x, y) => CLOTH[Math.max(1, Math.min(4, Math.round(2.6 - x / 9 - y / 14)))]!); q.line(-7, -9, 3, -9, GOLD[2]!, 2); }); for (let i = 0; i < 6; i++) l.poly([[-7 + i * 3.2, 8], [-4.2 + i * 3.2, 8], [-5.6 + i * 3.2, 12]], BONE[3]!); l.disc(5, 4, 1.6, BLOOD[3]!); for (const y of [-6, -3, 0]) l.line(-12, y + 2, -8 - y * 0.3, y + 2, CLOTH[3]!); },
  // Capa no próprio corpo ausente, presa por um broche.
  manto_antigo: (l) => { piece(l, (q) => { q.poly([[-5, -10], [5, -10], [9, -4], [12, 11], [7, 9], [4, 12], [0, 9], [-4, 12], [-7, 9], [-12, 11], [-9, -4]], (x, y) => BLOOD[Math.max(0, Math.min(3, Math.round(1.7 + Math.sin(x * 0.9) * 0.9 - y / 22)))]!); }); piece(l, (q) => { q.poly([[-6, -9], [-9, -13], [0, -10], [9, -13], [6, -9], [0, -4]], BLOOD[1]!); }); l.poly([[-3.4, -8.5], [3.4, -8.5], [0, -1]], INK); piece(l, (q) => { q.ball(0, -5, 2.8, 2.8, GOLD, 0.2); }); l.disc(0, -5, 1.1, ORB[3]!); },
  // Ampulheta com pó de osso correndo.
  pressa: (l) => { for (const k of [0, 1, 2]) piece(l, (q) => { q.lock(2 - k, -3 + k * 5, 8, -9 + k * 6, 14 - k * 2, -8 + k * 7, 2.6, CLOTH, 0.3); }); for (const [y, a, b] of [[-7, 4, 13], [0, 6, 14], [7, 3, 11]] as const) l.line(a, y, b, y, BONE[2]!); piece(l, (q) => { skull(q, -4, 0, 7.6, BLOOD[3]!); }); },
  // Foice curta, com almas no fio.
  colheita: (l) => { piece(l, (q) => { q.limb(-7, 13, 3, -9, 1.6, 1.4, WOOD); }); piece(l, (q) => { q.lock(2, -9, 14, -11, 12, 5, 3.4, IRON, 0.3); }); piece(l, (q) => { q.ball(2.4, -9, 2.2, 2.2, GOLD); }); for (const [x, y, r] of [[-7, -5, 2.6], [-11, 1, 1.8], [6, 6, 2.2]] as const) { l.disc(x, y, r, ORB[2]!); l.disc(x - 0.4, y - 0.4, r * 0.5, ORB[4]!); } },
  // O orbe com boca.
  orbe_faminto: (l) => { piece(l, (q) => { q.ball(0, 0, 11.5, 11.5, ORB, 0.08); }); l.fill(-9, -1, 9, 9, (x, y) => ((x / 8.6) ** 2 + ((y - 3) / 5) ** 2 <= 1 ? INK : null)); for (let i = 0; i < 5; i++) { const x = -5.6 + i * 2.8; l.poly([[x - 1.4, -1.2 + Math.abs(i - 2) * 0.7], [x + 1.4, -1.2 + Math.abs(i - 2) * 0.7], [x, 3]], BONE[3]!); l.poly([[x - 1.4, 7.6 - Math.abs(i - 2) * 0.6], [x + 1.4, 7.6 - Math.abs(i - 2) * 0.6], [x, 4]], BONE[3]!); } for (const s of [-1, 1]) l.poly([[s * 7, -7], [s * 1.8, -4], [s * 6, -3.4]], ORB[4]!); },
  // A coroa do Primeiro Mago, partida ao meio.
  coroa_rachada: (l) => { piece(l, (q) => { q.poly([[-12, -4], [-7, 1], [-5, -9], [-1.6, 0], [-3, 9], [-10, 9]], (x) => GOLD[Math.max(1, Math.min(4, Math.round(2.2 - x / 7)))]!); }); piece(l, (q) => { q.poly([[2.5, 1], [6, -10], [8, 0], [13, -5], [11.5, 8], [1, 10]], (x) => GOLD[Math.max(0, Math.min(3, Math.round(2.6 - x / 8)))]!); }); for (const [x, y] of [[-7, 5], [7, 5]] as const) { l.disc(x, y, 2, BLOOD[2]!); l.disc(x - 0.5, y - 0.5, 0.9, BLOOD[4]!); } for (const [x, y] of [[-12, -4], [-5, -9], [6, -10], [13, -5]] as const) l.disc(x, y, 1.5, GOLD[4]!); l.line(0, -7, -1, -3, FIRE[3]!); },
  // Caveira com chama verde: levanta de novo.
  segunda_morte: (l) => { piece(l, (q) => { for (const s of [-1, 0, 1]) q.lock(s * 6, 2, s * 10, -6, s * 4, -13, 4, GREEN, 0.3); q.ball(0, 0, 9.5, 9, GREEN, -0.2); }); piece(l, (q) => { skull(q, 0, 1, 7.4, GREEN[3]!); }); l.line(-3, -5, -1, -2, BONE[0]!); l.line(-1, -2, -2, 0, BONE[0]!); },
  // Duas flechas de galho, uma para cada lado.
  flecha_gemea: (l) => { for (const s of [-1, 1]) piece(l, (q) => { q.limb(-s * 6, 12, s * 8, -8, 1.4, 1.4, WOOD); q.poly([[s * 11, -13], [s * 4, -8], [s * 11, -4]], LEAF[3]!); q.poly([[-s * 9, 13], [-s * 7, 7], [-s * 3, 9]], LEAF[2]!); }); l.disc(0, 3, 2.2, GOLD[2]!); },
  // Raiz que desce em garra, com a seiva acesa.
  raiz_profunda: (l) => { piece(l, (q) => { q.limb(0, -12, 0, -2, 4.6, 4, WOOD); for (const [x, y] of [[-11, 8], [-5, 13], [4, 13], [11, 7]] as const) q.lock(0, -3, x * 0.9, 0, x, y, 3, WOOD, 0.2); q.lock(0, -12, -7, -16, -9, -9, 2.2, LEAF, 0.4); q.lock(0, -12, 7, -16, 9, -9, 2.2, LEAF, 0.4); }); for (const y of [-8, -3, 2]) l.disc(Math.sin(y) * 1.4, y, 1.4, LEAF[4]!); },
  // Espinho com dentes.
  espinho_voraz: (l) => { piece(l, (q) => { q.poly([[-7, 12], [8, 12], [5, -1], [1, -14], [-3, -2]], (x, y) => LEAF[Math.max(0, Math.min(3, Math.round(2.2 - x / 5 - y / 16)))]!); q.poly([[-5, 4], [-14, -1], [-4, -2]], LEAF[1]!); q.poly([[5, 2], [13, -5], [3, -4]], LEAF[1]!); }); for (let i = 0; i < 4; i++) l.poly([[-5 + i * 3, 4], [-2.4 + i * 3, 4], [-3.7 + i * 3, 8]], BONE[3]!); l.disc(-1, 0, 1.5, BLOOD[3]!); l.disc(3, 0, 1.5, BLOOD[3]!); },
  // A proa da barca, em costela e osso.
  quilha_de_osso: (l) => { piece(l, (q) => { q.poly([[-14, 0], [9, 0], [14, -9], [12, 5], [5, 11], [-9, 11]], (_, y) => WOOD[Math.max(0, Math.min(3, Math.round(2 - y / 8)))]!); q.lock(9, 1, 15, -4, 11, -13, 2.4, BONE, 0.3); }); for (let i = 0; i < 4; i++) l.lock(-10 + i * 5, 0, -12 + i * 5, 6, -8 + i * 4.6, 10, 1.3, BONE, 0.2); skull(l, 11, -10, 4, GREEN[2]!); },
  // Lanterna de almas do barqueiro.
  lanterna: (l) => { l.disc(0, 2, 13, hex('#6fe0b0', 60)); piece(l, (q) => { q.ring(0, -11, 4, 1.8, IRON[3]!); q.poly([[-8, -5], [0, -10], [8, -5]], IRON[2]!); q.rect(-8, 9, 17, 3, IRON[3]!); }); l.poly([[-6, -5], [6, -5], [7, 9], [-7, 9]], GREEN[0]!); l.lock(0, 8, -6, 1, 1, -4, 4.4, GREEN, 0.6); l.disc(0, 4, 2.4, GREEN[4]!); for (const x of [-7, 0, 7]) l.line(x, -5, x, 9, IRON[1]!); },
  // Dois dedos de osso, entrelaçados, com um nó de vinha.
  amizade_antiga: (l) => { for (const s of [-1, 1]) piece(l, (q) => { q.limb(s * 13, 9, s * 4, 2, 2.4, 2.4, BONE); q.lock(s * 4, 2, -s * 4, -3, -s * 5, 5, 2.4, BONE, 0.3); q.ball(s * 13, 9, 3.2, 3, BONE); }); piece(l, (q) => { q.lock(-6, 0, 0, -12, 6, 0, 2.4, LEAF, 0.4); q.poly([[0, -6], [4, -13], [8, -9]], LEAF[3]!); q.poly([[0, -6], [-4, -13], [-8, -9]], LEAF[4]!); }); l.disc(0, -5, 2, GOLD[3]!); },
  // Coração de gelo, com uma veia ainda acesa.
  coracao_frio: (l) => { for (const [x, y, w] of [[-7, -9, 3], [0, -8, 4], [7, -9, 3]] as const) piece(l, (q) => { q.poly([[x - w, y + 2], [x + w, y + 2], [x + w * 0.2, y - 6]], BLOOD[3]!); }); piece(l, (q) => { q.poly([[0, 13], [-11, 1], [-11, -6], [-6, -9], [0, -5], [6, -9], [11, -6], [11, 1]], (x, y) => CLOTH[Math.max(0, Math.min(3, Math.round(2 - x / 9 - y / 9)))]!); }); for (const [a, b, c, d] of [[0, -4, -3, 1], [-3, 1, 2, 4], [2, 4, 0, 10], [-3, 1, -8, -2], [2, 4, 7, 0]] as const) l.line(a, b, c, d, BLOOD[3]!); l.ball(-0.5, 2, 2, 2, BLOOD, 0.4); },
};
Object.assign(RELIC_ART, FORGE_RELICS, ICE_RELICS, TOWER_RELICS, CLOCK_RELICS, PARK_RELICS);
export const RELIC_IDS = Object.keys(RELIC_ART);
const relics = (s: number): PropSprite[] => RELIC_IDS.map((id) => { const l = new Img(32, 32, s).at(16, 16); l.dith = 0; RELIC_ART[id]!(l); return { ax: 16 * s, ay: 16 * s, frames: [l] }; });
/** Pequenas, para a mão das almas; grandes, para as telas. */
export const RELIC_PROPS: Record<string, PropSprite> = Object.fromEntries(relics(1).map((r, i) => [`reliquia_${RELIC_IDS[i]!}`, r]));
/** Folha das telas, uma ao lado da outra. */
export function relicSheet(): Img { const all = relics(3), out = new Img(96 * all.length, 96); all.forEach((r, i) => { out.blit(r.frames[0]!, i * 96, 0); }); return out; }
