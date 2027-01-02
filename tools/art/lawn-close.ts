import { INK, LEATHER, piece, set } from './foes.ts';
import type { PropSprite } from './props.ts';
import { type Img, type RGBA, type Ramp, hex, ramp } from './raster.ts';

/** Os detalhes do Gramado, de perto: a máscara, o pedaço do queixo, a palma, o passo, as mãos e o botão. */
const BRONZE = ramp('#3c2410', '#7a4c1e', '#b67e34', '#e4b45a', '#fff0a8'), GLOVE = ramp('#121118', '#24232e', '#3b3a48', '#5a5a6c'), COAT = ramp('#1c0509', '#3f0c13', '#6b151c', '#96262a'), BONE = ramp('#5f544f', '#a39686', '#dccfb8', '#fff6e2');
const BOOT = ramp('#1a1418', '#43343a', '#6d5653', '#a18776'), SKIN = ramp('#7a6068', '#c0a4a2', '#efdcd0', '#fffaf4'), LINEN = ramp('#7c7480', '#b4abb0', '#e4dcd6', '#ffffff');
type V = readonly [number, number];
const shade = (r: Ramp, v: number): RGBA => r[Math.max(0, Math.min(r.length - 1, Math.round(v)))]!;
/** Por onde o bronze parte: da marca do polegar até a testa. */
const SPLIT: readonly V[] = [[8, 4], [1, -12], [9, -25], [-3, -39], [6, -53], [-3, -70], [5, -87], [1, -126]];
const splitAt = (y: number): number => { for (let i = 1; i < SPLIT.length; i++) { const [ax, ay] = SPLIT[i - 1]!, [bx, by] = SPLIT[i]!; if (y >= by) return ax + ((bx - ax) * (Math.min(ay, y) - ay)) / (by - ay); } return 0; };
const oval = (x: number, y: number): boolean => { const u = x / 48, v = (y + 54) / 62, w = v > 0 ? 1 - v * v * 0.5 : 1; return (u / w) ** 2 + v * v <= 1; };
/** O pedaço que cai: o queixo, de um lado e do outro da marca. */
const chin = (x: number, y: number): boolean => y > -15 - Math.sin(x * 0.4) * 2.4 && x > -14 + (y + 4) * 0.3 && x < 30;
const stroke = (l: Img, a: V, m: V, b: V, r: number, c: RGBA, on: (x: number, y: number) => boolean): void => { for (let i = 0; i <= 60; i++) { const t = i / 60, u = 1 - t, x = u * u * a[0] + 2 * t * u * m[0] + t * t * b[0], y = u * u * a[1] + 2 * t * u * m[1] + t * t * b[1]; if (on(x, y)) l.disc(x, y, r, c); } };
/** A marca do polegar, de 24 por 17, com as linhas do dedo. */
function thumbprint(l: Img, x: number, y: number, on: (a: number, b: number) => boolean): void { l.fill(x - 9, y - 7, x + 9, y + 7, (a, b) => { const v = Math.hypot((a - x) / 8.6, (b - y) / 6.4); return v > 1 || !on(a, b) ? null : v > 0.82 ? BRONZE[b > y ? 4 : 0]! : Math.sin(v * 15) > 0.55 ? BRONZE[2]! : BRONZE[1]!; }); }
/** A máscara mortuária. 0 inteira, 1 rachada, 2 sem o queixo, 3 só a metade direita dele. */
function mask(l: Img, f: number): void {
  const on = (x: number, y: number): boolean => oval(x, y) && !(f >= 2 && chin(x, y)) && !(f === 3 && x > splitAt(y));
  piece(l, (q) => q.fill(-52, -120, 52, 12, (x, y) => (on(x, y) ? shade(BRONZE, 2.7 - (x / 48) * 1.3 - ((y + 54) / 62) * 1.1) : null)));
  for (const s of [-1, 1]) { const x = s * 20; stroke(l, [x - 14, -70 + s * 2], [x, -79], [x + 14, -70 - s * 2], 2.6, BRONZE[4]!, on); stroke(l, [x - 14, -66 + s * 2], [x, -75], [x + 14, -66 - s * 2], 2, BRONZE[1]!, on); stroke(l, [x - 13, -53], [x, -43], [x + 13, -53], 2.6, BRONZE[0]!, on); stroke(l, [x - 11, -58], [x, -52], [x + 11, -58], 1.4, BRONZE[3]!, on); }
  stroke(l, [-3, -64], [-5, -44], [-8, -34], 2.4, BRONZE[4]!, on); stroke(l, [5, -64], [7, -44], [8, -33], 2.2, BRONZE[1]!, on); stroke(l, [-7, -30], [1, -27], [8, -30], 2, BRONZE[0]!, on); stroke(l, [-14, -18], [0, -14], [14, -18], 2.4, BRONZE[0]!, on); stroke(l, [-9, -11], [0, -8.6], [9, -11], 1.6, BRONZE[3]!, on);
  if (f < 2) thumbprint(l, 8, -1.4, on);
  if (f) { for (let i = f > 1 ? 1 : 0; i + 1 < SPLIT.length; i++) { const [ax, ay] = SPLIT[i]!, [bx, by] = SPLIT[i + 1]!; for (let k = 0; k <= 24; k++) { const x = ax + ((bx - ax) * k) / 24, y = ay + ((by - ay) * k) / 24; if (oval(x, y) && (f < 3 || on(x - 3, y))) { l.disc(x, y, 1.5, INK); l.set(x - 2.4, y, BRONZE[4]!); } } } if (f < 3) for (const [a, b] of [[[-3, -39], [-22, -30]], [[6, -53], [25, -60]], [[-3, -70], [-20, -84]]] as const) stroke(l, a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 3], b, 0.9, INK, on); }
}
/** O caco do queixo, solto: 0 o lado de fora, com a marca; 1 o avesso. */
function shard(l: Img, f: number): void {
  const inside = (x: number, y: number): boolean => oval(x * 0.5 + 8, y * 0.5 - 2) && chin(x * 0.5 + 8, y * 0.5 - 2);
  piece(l, (q) => q.fill(-50, -40, 50, 30, (x, y) => (inside(x, y) ? shade(BRONZE, f ? 1.2 + y / 40 : 2.9 - x / 30 - y / 30) : null))); if (!f) l.fill(-20, -13, 18, 16, (x, y) => { const v = Math.hypot((x + 1) / 17, (y - 2) / 12.6); return v > 1 || !inside(x, y) ? null : v > 0.86 ? BRONZE[y > 2 ? 4 : 0]! : Math.sin(v * 21) > 0.5 ? BRONZE[2]! : BRONZE[1]!; });
}
/** Um dedo em segmentos. */
const digit = (l: Img, pts: readonly V[], r: number, c: Ramp): void => piece(l, (q) => { for (let i = 1; i < pts.length; i++) q.limb(...pts[i - 1]!, ...pts[i]!, r * (1 - (i - 1) * 0.1), r * (1 - i * 0.13), c); });
/** A mão que segura o caco por baixo, da direita: 0 o polegar no ar, 1 o polegar na marca. A folha `_frente` é o polegar. */
function pinch(l: Img, f: number, front: boolean): void {
  if (front) { digit(l, f ? [[52, 26], [30, 16], [4, 4]] : [[52, 24], [36, -4], [18, -24]], 12, GLOVE); return; }
  piece(l, (q) => q.limb(128, 62, 84, 42, 24, 20, COAT)); piece(l, (q) => { q.limb(90, 46, 66, 36, 18, 18, GLOVE); q.ball(56, 34, 25, 20, GLOVE); }); for (const [y, x] of [[14, -40], [26, -36], [37, -26]] as const) digit(l, [[50, y + 12], [14, y + 10], [x, y]], 8.4, GLOVE);
}
/** A palma do Necromante, para cima, vinda da esquerda: 0 aberta, 1 dedos no meio do caminho, 2 fechada. A `_frente` são os dedos que se dobram por cima do que ela segura. */
function palm(l: Img, f: number, front: boolean): void {
  const tips = ([[[62, 6], [58, -4], [52, -12]], [[52, -18], [44, -22], [36, -22]], [[20, -24], [16, -22], [12, -18]]] as V[][])[f]!, mid: V = [[48, 12], [56, 2], [46, -12]][f] as unknown as V;
  if (front) { if (f) for (let i = 0; i < 3; i++) digit(l, [[30 - i * 4, 16 + i * 4], [mid[0] - i * 2, mid[1] + i * 6], [tips[i]![0], tips[i]![1] + i * 7]], 8 - i * 0.5, GLOVE); digit(l, f === 2 ? [[-26, -2], [-6, -18], [16, -16]] : [[-28, -2], [-18, -22], [-8 + f * 4, -32 + f * 4]], 8.6, GLOVE); return; }
  piece(l, (q) => q.limb(-140, 38, -66, 16, 27, 22, COAT)); piece(l, (q) => { q.poly([[-76, -8], [-62, -12], [-56, 30], [-70, 36]], LEATHER[1]!); }); piece(l, (q) => { q.limb(-58, 12, -30, 10, 18, 19, GLOVE); q.ball(-4, 10, 36, 19, GLOVE, 0.1); q.ball(-2, 4, 26, 10, GLOVE, 0.34); });
  if (!f) for (let i = 2; i >= 0; i--) digit(l, [[26, 6 + i * 5], [46, 8 + i * 4], [66 - i * 5, 4 + i * 4 - (i === 0 ? 4 : 0)]], 8 - i * 0.4, GLOVE);
}
/** A mão dele, sem luva, que encosta no rosto ou estende o botão: vem da direita. 0 aberta com a palma para cima, 1 com os dedos fechados; 2 e 3, as mesmas de luva e casaco. */
function bareHand(l: Img, k: number): void { const f = k % 2, BARE = k > 1 ? ramp('#57505a', '#9c9298', '#d8cec8', '#fffaf0') : SKIN; piece(l, (q) => q.limb(130, 34, 70, 14, 24, 20, k > 1 ? ramp('#0b0910', '#191520', '#292331', '#40374a') : LINEN)); piece(l, (q) => q.limb(76, 16, 64, 12, 21, 20, ramp('#561722', '#8a2a32', '#bc5448'))); piece(l, (q) => { q.limb(58, 12, 30, 8, 16, 16, BARE); q.ball(8, 8, 30, 15, BARE, 0.14); }); if (!f) for (let i = 2; i >= 0; i--) digit(l, [[-16, 4 + i * 5], [-36, 7 + i * 4], [-54 + i * 5, 2 + i * 5]], 6.4, BARE); else for (let i = 0; i < 3; i++) digit(l, [[-16, 6 + i * 5], [-32, -2 + i * 5], [-14, -12 + i * 6]], 6.4, BARE); digit(l, [[26, -2], [14, -18], [0, f ? -16 : -26]], 7, BARE); }
/** O passo para a barca, de perto: 0 os dois pés no cais, 1 um no ar, por cima da água, 2 ele pisa na barca. */
function strideOver(l: Img, f: number): void {
  const boot = (x: number, y: number, a: number): void => { const at = (u: number, v: number): V => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; piece(l, (q) => { q.poly([at(-28, -52), at(2, -52), at(3, -25), at(18, -16), at(42, -11), at(46, 0), at(-29, 0)], (px, py) => BOOT[py > y - 5 ? 1 : px < x - 10 ? 3 : 2]!); q.poly([at(-30, -3), at(47, -3), at(47, 3), at(-30, 3)], BOOT[0]!); q.poly([at(-29, -44), at(3, -44), at(3, -38), at(-29, -38)], BOOT[1]!); }); for (let i = 0; i < 3; i++) l.line(...at(4 + i * 8, -22 + i * 3.6), ...at(0 + i * 8, -12 + i * 2), LEATHER[3]!, 2); };
  const [x, y, a] = ([[10, 0, 0], [46, -24, -0.2], [87, 10, 0]] as const)[f]!, legs = ramp('#0d0c12', '#1c1a24', '#2c2a38', '#403d50'); piece(l, (q) => { q.limb(-44, -110, -58, -44, 15, 13, legs); q.limb(f ? 10 : -8, -110, x - 12, y - 44, 15, 13, legs); }); boot(-46, 0, f ? 0.06 : 0); boot(x, y, a);
  const end = [30, 50, 74][f]!; piece(l, (q) => { const hem: V[] = [[-74, -198], [end - 26, -198], [end, -84]], n = 9, w = end + 90; for (let i = n - 1; i >= 0; i--) hem.push([-90 + (i * w) / n, -74 - f * 3 + (i % 2) * 9]); q.poly(hem, (px) => COAT[Math.abs((px + 200) % 34) < 7 ? 1 : 2]!); }); l.line(end - 50, -196, end - 28, -80 - f * 3, hex('#c2302f'), 2);
}
/** Mão miúda, vinda da direita, com o polegar do lado de cima. 0 encosta a ponta do dedo, 1 segura por trás (o polegar está na `_frente`), 2 a palma para cima. */
function smallHand(l: Img, f: number, front: boolean, c: { skin: Ramp; sleeve: Ramp; cuff: Ramp; ink: RGBA }): void {
  const finger = (pts: readonly V[], r: number): void => piece(l, (q) => { for (let i = 1; i < pts.length; i++) q.limb(...pts[i - 1]!, ...pts[i]!, r * (1 - (i - 1) * 0.06), r * (1 - i * 0.1), c.skin, 0.08); }, c.ink);
  if (front) { finger([[30, -2], [16, -10], [0, -7]], 5.4); return; }
  piece(l, (q) => { q.limb(60, 6, 42, 5, 8, 8, c.skin); q.ball(28, 4, 14, 12, c.skin); }, c.ink);
  if (f === 0) { for (const [y, x] of [[14, 2], [9, -4], [3, -8]] as const) finger([[22, y * 0.8], [8, y], [x, y + 3]], 4.6); finger([[24, -3], [6, -4], [-18, 1]], 4.6); finger([[34, -6], [22, -14], [8, -15]], 5); }
  else if (f === 1) for (const [y, x] of [[13, -12], [7, -17], [1, -18], [-5, -14]] as const) finger([[22, y * 0.8 + 1], [4, y], [x, y]], 4.6);
  else { for (const [y, x] of [[2, -24], [6, -26], [10, -23], [14, -16]] as const) finger([[20, y * 0.7 + 2], [0, y], [x, y - 3]], 4.6); piece(l, (q) => q.ball(16, 6, 16, 8, c.skin, 0.1), null); finger([[32, -4], [18, -13], [2, -14]], 5); }
  piece(l, (q) => { q.poly([[58, -14], [132, -24], [132, 36], [58, 24]], (_x, y) => c.sleeve[y < -6 ? 3 : y < 14 ? 2 : 1]!); q.line(74, 4, 128, 6, c.sleeve[1]!); }, c.ink); piece(l, (q) => { for (let i = 0; i < 6; i++) q.ball(57 + (i % 2), -13 + i * 7, 6.4, 5.6, c.cuff); }, c.ink);
}
const AMORA = { skin: ramp('#a06a72', '#efb9ae', '#ffe6da', '#ffffff'), sleeve: ramp('#c88fb0', '#f6d6e4', '#fff6f8', '#ffffff'), cuff: ramp('#c01f55', '#ff8ab0', '#ffb0c8', '#ffffff'), ink: hex('#5a1840') }, NIVEA = { skin: ramp('#8d8fb8', '#e0c8d4', '#fdeee9', '#ffffff'), sleeve: ramp('#1f3a78', '#3562b0', '#5b93dc', '#9cc8f6'), cuff: ramp('#8fa6cc', '#cfdcf2', '#f6faff', '#ffffff'), ink: hex('#1c2c5a') };
/** O botão de osso de perto; 1 costurado, com a linha cor-de-rosa. */
function button(l: Img, f: number): void { piece(l, (q) => { q.ball(0, 0, 19, 18, BONE); }); l.ring(0, 0, 14, 1.6, BONE[1]!); for (const s of [-1, 1]) l.disc(s * 5, 0, 2.6, BONE[0]!); l.disc(-7, -9, 2, BONE[3]!); if (f) { for (const d of [-1, 1]) l.line(-5, d, 5, d, hex('#ff8ab0'), 2); } }
/** O caderno do placar de perto: duas folhas, para a cena escrever por cima. */
function score(l: Img): void { const P = ramp('#b89a6c', '#dcc69a', '#f2e6c8', '#fffaf0'); piece(l, (q) => q.poly([[-104, -56], [104, -58], [108, 60], [-108, 62]], hex('#8a1a28'))); piece(l, (q) => { q.poly([[-98, -54], [0, -48], [0, 58], [-102, 54]], (x) => P[x > -12 ? 1 : 2]!); q.poly([[98, -54], [0, -48], [0, 58], [102, 54]], (x) => P[x < 12 ? 1 : 3]!); }); for (let i = 1; i < 7; i++) for (const s of [-1, 1]) l.line(s * 10, -46 + i * 15, s * 92, -50 + i * 15, P[1]!, 1); l.line(0, -48, 0, 58, P[0]!, 2); }

export const LAWN_CLOSE: Record<string, PropSprite> = {
  mascara_perto: set(112, 140, 56, 124, 4, mask, 3), caco_perto: set(104, 68, 52, 36, 2, shard, 3),
  pinca: set(190, 110, 50, 34, 2, (l, f) => pinch(l, f, false), 3), pinca_frente: set(100, 90, 20, 44, 2, (l, f) => pinch(l, f, true), 3),
  palma: set(220, 90, 142, 36, 3, (l, f) => palm(l, f, false), 3), palma_frente: set(124, 90, 46, 46, 3, (l, f) => palm(l, f, true), 3), mao_tales: set(210, 90, 66, 42, 2, bareHand, 3), mao_tales_luva: set(210, 90, 66, 42, 2, (l, f) => bareHand(l, f + 2), 3),
  passo_perto: set(250, 222, 106, 202, 3, strideOver, 3), mao_amora_perto: set(190, 84, 48, 38, 3, (l, f) => smallHand(l, f, false, AMORA), 3), mao_amora_frente: set(64, 40, 16, 24, 1, (l) => smallHand(l, 0, true, AMORA), 3), mao_nivea_perto: set(190, 84, 48, 38, 3, (l, f) => smallHand(l, f, false, NIVEA), 3), mao_nivea_frente: set(64, 40, 16, 24, 1, (l) => smallHand(l, 0, true, NIVEA), 3), botao_perto: set(44, 44, 22, 22, 2, button, 3), placar_perto: set(228, 128, 114, 64, 1, score, 3),
};
