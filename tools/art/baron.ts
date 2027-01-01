import { BRASS, INK, IRON, piece, polar, set } from './foes.ts';
import type { PropSprite } from './props.ts';
import { type Img, type RGBA, type Ramp, hex, ramp } from './raster.ts';

/**
 * O Barão Caldeira, em peças. Quem monta é apps/client/src/render/barao.ts; o pivô é a junta, e os membros apontam para +x.
 * Nada aqui se espelha: a mão direita dele fica sempre à esquerda de quem olha de frente, e a metade da máscara que cai é a esquerda dele.
 * O mesmo desenho sai em três tamanhos: 1 no duelo, 1,5 na luta e 3 nas cenas.
 */
type P = readonly [number, number];
type Part = [size: readonly [w: number, h: number, ax: number, ay: number], n: number, draw: (l: Img, f: number) => void];
const COAT = ramp('#0b0910', '#191520', '#292331', '#40374a', '#665a70'), LINING = ramp('#2a0a12', '#561722', '#8a2a32', '#bc5448'), PANTS = ramp('#100e16', '#211d29', '#35303e', '#514959'), VEST = ramp('#1c1216', '#3a2426', '#5c3a34', '#87584a');
const COPPER = ramp('#35170f', '#6e311c', '#a8552c', '#d98a4c', '#ffcb90'), BRONZE = ramp('#3c2410', '#7a4c1e', '#b67e34', '#e4b45a', '#fff0a8'), GLOVE = ramp('#57505a', '#9c9298', '#d8cec8', '#fffaf0'), LINEN = ramp('#7c7480', '#b4abb0', '#e4dcd6', '#ffffff');
const SKIN = ramp('#7a6068', '#c0a4a2', '#efdcd0', '#fffaf4'), HAIR = ramp('#2a2430', '#5d5361', '#a3979e', '#ece3de'), BONE = hex('#f2e6c8'), BONE2 = hex('#8c7c62'), STEEL = ramp('#22262f', '#4b5262', '#828b9c', '#bcc5d2', '#f2f6fa');
const HOT = ramp('#3a0d06', '#a62c0c', '#ff7a22', '#ffcf5e', '#fff6d0'), CREASE = hex('#54323a');
const shade = (r: Ramp, v: number): RGBA => r[Math.max(0, Math.min(r.length - 1, Math.round(v)))]!;
const rivet = (l: Img, x: number, y: number): void => { l.disc(x, y, 0.9, BRASS[0]!); l.set(x - 0.2, y - 0.3, BRASS[3]!); };

// ---- a cabeça
/** Como está o rosto: inteira, rachada, metade e sem máscara. Nas duas últimas, o rosto de baixo também pisca, sorri e baixa os olhos. */
export const FACES = ['inteira', 'rachada', 'metade', 'metade_pisca', 'metade_ri', 'nua', 'nua_pisca', 'nua_ri', 'nua_baixa'] as const;
type Mood = 'olha' | 'pisca' | 'ri' | 'baixa';
/** Por onde o bronze parte: sobe da marca do polegar até a testa. `c` é o meio do rosto. */
const SPLIT: readonly P[] = [[1.2, 0.4], [0.2, -1.8], [1.4, -3.6], [-0.3, -5.6], [0.9, -7.6], [-0.4, -10], [0.8, -12.4], [0.2, -18]];
const splitAt = (y: number): number => { for (let i = 1; i < SPLIT.length; i++) { const [ax, ay] = SPLIT[i - 1]!, [bx, by] = SPLIT[i]!; if (y >= by) return ax + ((bx - ax) * Math.min(ay, y) - (bx - ax) * ay) / (by - ay); } return 0; };
/** Uma mecha dura: larga na raiz, em ponta no fim, com um fio de luz. */
function tuft(q: Img, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number): void { q.lock(x0, y0, cx, cy, x1, y1, w, [HAIR[1]!, HAIR[2]!, HAIR[3]!], 0.32); }
/** O rosto do Tales: o mesmo desenho anguloso do Necromante, sem nenhuma ruga, de olho grande e sobrancelha alta. */
function young(l: Img, c: number, d: number, mood: Mood): void {
  piece(l, (q) => q.poly([[-6.6 + c * 0.3, -14], [6.6 + c * 0.3, -14], [6.9 + c * 0.2, -7], [5.4 + c * 0.4, -3], [c * 0.8 + 1.5, 0.3], [c * 0.8 - 1.5, 0.3], [-5.4 + c * 0.4, -3], [-6.9 + c * 0.2, -7]], (x, y) => shade(SKIN, y < -9.8 ? 1 : x * (d || 1) < -5 || (d === 0 && x > 4.6) || y > -0.6 ? 1 : 2)), CREASE);
  for (const s of [-1, 1]) {
    const k = d && s === -d ? 1 : d ? 0.86 : 0.94, x = c + s * 3.1 * k, y = -7.1; if (Math.abs(x) > 6.6) continue;
    if (mood === 'pisca' || mood === 'ri') { for (let i = 0; i <= 12; i++) { const u = i / 6 - 1; l.disc(x + u * 2 * k, y + (mood === 'ri' ? -1.1 + u * u * 1.5 : 1 - u * u * 1.1), 0.42, INK); } }
    else { // olho grande, de íris cor de brasa
      const low = mood === 'baixa', lid = low ? y - 0.2 : y - 2; l.fill(x - 2 * k, y - 2.1, x + 2 * k, y + 1.7, (a, b) => (Math.hypot((a - x) / (2 * k), (b - y + 0.1) / 1.95) <= 1 && b > lid ? SKIN[3]! : null));
      l.fill(x - 1.6, y - 2.2, x + 1.8, y + 1.8, (a, b) => { const v = Math.hypot((a - x - d * 0.4) / 1.3, (b - y - (low ? 0.5 : -0.1)) / 1.8); return v > 1 || b <= lid ? null : v < 0.4 ? hex('#3a1206') : hex(b > y + 0.3 ? '#ffbe55' : '#d0641c'); });
      if (!low) l.disc(x - 0.5 + d * 0.3, y - 0.8, 0.45, hex('#ffffff')); for (let i = 0; i <= 12; i++) { const u = i / 6 - 1; l.disc(x + u * 2.1 * k, lid + u * u * 0.8, 0.34, INK); }
    }
    for (let i = 0; i <= 8; i++) { const u = i / 4 - 1, sad = mood === 'baixa' ? -0.5 : 0.12; l.disc(x + u * 1.8 * k, y - 3.5 + u * s * -sad + u * u * 0.35 - (mood === 'ri' ? 0.5 : 0), 0.28, HAIR[1]!); }
  }
  l.line(c + d * 1.1 + 0.2, -6.2, c + d * 1.5 + 0.5, -4.4, SKIN[1]!, 0.7); l.line(c + d * 1.5 - 0.5, -4, c + d * 1.5 + 0.6, -4.1, SKIN[0]!, 0.6);
  if (mood === 'ri') { l.poly([[c * 0.9 - 2, -2.7], [c * 0.9 + 2.2, -2.9], [c * 0.9 + 0.3, -1]], hex('#7a2c30')); l.line(c * 0.9 - 1.5, -2.6, c * 0.9 + 1.7, -2.7, SKIN[3]!, 0.5); } else l.line(c * 0.9 - 1.3, -2.1 + (mood === 'baixa' ? 0.2 : 0), c * 0.9 + 1.3, -2.1, CREASE, 0.6);
}
/** A máscara mortuária: os olhos fechados, a boca em paz e a marca do polegar no queixo. `half` tira a metade esquerda dele. */
function deathMask(l: Img, c: number, d: number, half: boolean, crack: boolean): void {
  const inside = (x: number, y: number): boolean => { const u = (x - c * 0.35) / 7.2, v = (y + 7.6) / 8.9, w = v > 0 ? 1 - v * v * 0.5 : 1; return (u / w) ** 2 + v * v <= 1; }, cut = (x: number, y: number): boolean => half && (x > c + splitAt(y) || (y > -1.9 && x > c - 2.4)), on = (x: number, y: number): boolean => inside(x, y) && !cut(x, y);
  piece(l, (q) => q.fill(-9, -18, 9, 2, (x, y) => (on(x, y) ? shade(BRONZE, 2.7 - ((x - c * 0.35) / 7.2) * 1.35 - ((y + 7.6) / 8.9) * 1.1) : null)));
  const ink = (x: number, y: number, r: number, col: RGBA): void => { if (on(x, y)) l.disc(x, y, r, col); }, curve = (x0: number, y0: number, mx: number, my: number, x1: number, y1: number, r: number, col: RGBA): void => { for (let i = 0; i <= 24; i++) { const t = i / 24; ink((1 - t) ** 2 * x0 + 2 * t * (1 - t) * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * my + t * t * y1, r, col); } };
  for (const s of [-1, 1]) { const x = c + s * 3.1; curve(x - 2, -10.2 + s * 0.3, x, -11.3, x + 2, -10.2 - s * 0.3, 0.45, BRONZE[4]!); curve(x - 2, -9.5 + s * 0.3, x, -10.6, x + 2, -9.5 - s * 0.3, 0.4, BRONZE[1]!); curve(x - 2, -7.5, x, -5.9, x + 2, -7.5, 0.55, BRONZE[0]!); curve(x - 1.5, -7.9, x, -8.5, x + 1.5, -7.9, 0.35, BRONZE[3]!); }
  curve(c + d * 0.5 - 0.5, -9, c + d - 0.5, -6, c + d * 1.4 - 0.6, -4.8, 0.45, BRONZE[4]!); curve(c + d * 0.5 + 0.5, -9, c + d + 0.5, -6, c + d * 1.4 + 0.9, -4.6, 0.4, BRONZE[1]!); curve(c - 1, -4.1, c + 0.4, -3.8, c + 1.4, -4.2, 0.35, BRONZE[0]!);
  curve(c - 2, -2.6, c, -2.1, c + 2, -2.6, 0.45, BRONZE[0]!); curve(c - 1.2, -1.6, c, -1.3, c + 1.2, -1.6, 0.35, BRONZE[3]!);
  if (!half) { l.fill(c - 0.4, -1.1, c + 2.6, 1.2, (x, y) => { const v = Math.hypot((x - c - 1) / 1.35, (y + 0.1) / 0.95); return v > 1 || !on(x, y) ? null : v > 0.62 ? (y > 0 ? BRONZE[4]! : BRONZE[0]!) : BRONZE[1]!; }); } // o polegar escorregou aqui
  if (crack || half) for (let i = 0; i + 1 < SPLIT.length; i++) { const [ax, ay] = SPLIT[i]!, [bx, by] = SPLIT[i + 1]!, n = 8; for (let k = 0; k <= n; k++) { const x = c + ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n; if (inside(x, y)) { l.disc(x, y, half ? 0.45 : 0.36, half ? BRONZE[0]! : INK); if (!half) l.disc(x - 0.7, y, 0.2, BRONZE[4]!); } } }
  if (crack) for (const [x0, y0, x1, y1] of [[-0.3, -5.6, -3.2, -4.2], [0.9, -7.6, 3.6, -8.6], [-0.4, -10, -2.8, -12]] as const) curve(c + x0, y0, c + (x0 + x1) / 2, (y0 + y1) / 2 + 0.5, c + x1, y1, 0.22, INK);
}
/** `d`: -1 olha para a esquerda da tela, 1 para a direita, 0 de frente. */
function head(l: Img, d: -1 | 0 | 1, f: number): void {
  const face = FACES[f]!, c = d * 2.1, half = face.startsWith('metade'), nude = face.startsWith('nua'), mood: Mood = face.endsWith('pisca') ? 'pisca' : face.endsWith('ri') ? 'ri' : face.endsWith('baixa') ? 'baixa' : 'olha';
  piece(l, (q) => { q.ball(-d * 1.2, -9.6, 8, 7.6, HAIR, -0.22); for (const s of [-1, 1]) { tuft(q, s * 5.6 - d, -9, s * 8.8 - d * 1.6, -4, s * 6.6 - d * 2.2, 2.4, 2.5); tuft(q, s * 3.4 - d, -7, s * 5 - d * 2, -1, s * 3 - d * 3, 3.6, 2.3); } }); // o cabelo da nuca
  piece(l, (q) => q.poly([[-2.8, -3], [2.8, -3], [3.2, 3], [-3.2, 3]], SKIN[0]!)); // pescoço
  if (half || nude) young(l, c, d, mood); if (!nude) deathMask(l, c, d, half, face === 'rachada');
  piece(l, (q) => { // a franja, que abre fora do meio e cai pelos lados
    q.fill(-8.4, -18.6, 8.4, -10, (x, y) => { const u = (x + d * 0.6) / 7.8, v = (y + 9) / 8.8, part = c * 0.9 - 1.6; return u * u + v * v > 1 || y > -13.4 + Math.abs(x - part) ** 1.5 * 0.34 ? null : shade(HAIR, v < -0.6 && Math.abs(x - part + 2.4) < 2.4 ? 3 : Math.abs(x - part) < 0.5 ? 1 : 2); });
  });
  for (const [x0, y0, mx, my, x1, y1, w] of [[4, -15, 8.6, -12, 7.2, -3, 1.9], [-4, -15, -8.8, -12, -7.4, -2, 2], [-1.2, -16, -5.4, -13.4, -5.4, -8.4, 1.8], [0.6, -16.2, 4.6, -14, 5, -9.4, 1.7], [-0.6, -15.6, -1.4, -12.8, 0.6, -9.6, 1.2]] as const) blade(l, x0, y0, mx + c * 0.3, my, x1 + c * 0.35, y1, w);
}
/** Uma mecha em lâmina: larga na raiz, reta até a ponta, escura de um lado e com luz do outro. */
function blade(dst: Img, x0: number, y0: number, mx: number, my: number, x1: number, y1: number, w: number): void {
  const at = (t: number, off: number): P => { const u = 1 - t, x = u * u * x0 + 2 * t * u * mx + t * t * x1, y = u * u * y0 + 2 * t * u * my + t * t * y1, dx = 2 * u * (mx - x0) + 2 * t * (x1 - mx), dy = 2 * u * (my - y0) + 2 * t * (y1 - my), n = Math.hypot(dx, dy) || 1, half = w * (1 - t ** 1.6) * off; return [x - (dy / n) * half, y + (dx / n) * half]; };
  const T = Array.from({ length: 9 }, (_, i) => i / 8), strip = (a: number, b: number): P[] => [...T.map((t) => at(t, a)), ...T.map((t) => at(t, b)).reverse()], up = x1 + y1 * 0.4 < x0 + y0 * 0.4 ? 1 : -1;
  piece(dst, (q) => { q.poly(strip(-1, 1), HAIR[1]!); q.poly(strip(up * 1, up * -0.25), HAIR[2]!); q.poly(strip(up * 0.8, up * 0.4), HAIR[3]!); }, HAIR[0]!);
}
/** O alto do cabelo, que a cartola esconde: lâminas jogadas para trás, umas compridas e outras não. Vai por baixo da franja. */
function crown(l: Img, d: number): void {
  const t = (q: Img, x0: number, y0: number, mx: number, my: number, x1: number, y1: number, w: number): void => blade(q, x0 - d * 0.6, y0, mx - d * 2.6, my, x1 - d * 5, y1, w);
  piece(l, (q) => { q.ball(-d, -10.4, 7.6, 7.4, HAIR, -0.1); for (const a of [[-5.4, -9, -9.6, -9.4, -12.8, -5.6, 2.2], [5.4, -9, 9.2, -9, 12, -5, 2.1], [-5, -12.6, -9, -15.4, -14, -15, 2.5], [5, -12.6, 9, -14.6, 12.4, -13.4, 2.4], [3.4, -14.4, 6.6, -18.6, 10, -19, 2.4], [-3.2, -14.6, -5.6, -19.8, -10.4, -21.4, 2.6], [0.4, -15, 0.8, -21, -2.4, -24.6, 2.8]] as const) t(q, a[0], a[1], a[2], a[3], a[4], a[5], a[6]); });
}

// ---- o corpo
/** O tronco, do cinto (y = 0) aos ombros. `wear`: 0 casaco fechado, 1 aberto, 2 sem casaco. */
function torso(l: Img, d: -1 | 1, wear: number): void {
  const m = d * 1.7;
  if (wear === 2) { // em mangas de camisa: o colete e as correias que prendem a caldeira
    piece(l, (q) => q.poly([[-6.4, 1], [6.4, 1], [9.4, -14], [6, -18.4], [-6, -18.4], [-9.4, -14]], (x, y) => shade(LINEN, 2.4 - (x * 0.6 + y * 0.1 + 1) / 6))); piece(l, (q) => q.poly([[-6.4, 1.6], [6.4, 1.6], [7.6, -12], [4.6 + m * 0.3, -17.6], [m, -9], [-4.6 + m * 0.3, -17.6], [-7.6, -12]], (x, y) => shade(VEST, 2.3 - x / 6 + (Math.round(y * 1.4 + 90) % 5 === 0 ? -1 : 0))));
    for (const s of [-1, 1]) { l.line(s * 5.6, -17.6, m + s * 3, -9, BRASS[0]!, 1.6); l.line(s * 5.6, -17.8, m + s * 3, -9.2, COPPER[2]!, 1); }
  } else {
    piece(l, (q) => q.poly([[-7, 1.4], [7, 1.4], [10.6, -14], [7, -19], [-7, -19], [-10.6, -14]], (x, y) => shade(COAT, 2.5 - x / 6 - (y + 9) / 22)));
    if (wear === 1) { piece(l, (q) => q.poly([[m - 4.4, 1.4], [m + 4.4, 1.4], [m + 6.6, -11], [m + 3.4, -18], [m - 3.4, -18], [m - 6.6, -11]], VEST[1]!)); for (const s of [-1, 1]) piece(l, (q) => q.poly([[m + s * 4.4, 1.6], [m + s * 6.8, -11], [m + s * 3.2, -18.4], [s * 9.6, -14], [s * 8.4, -7], [s * 7, 1.6]], (x) => (Math.abs(x - m) < 6.4 ? shade(LINING, 2.4 - x / 9) : shade(COAT, 2.6 - x / 6)))); }
    else { // jaquetão fechado: duas filas de botões pretos, e um de osso
      piece(l, (q) => q.poly([[m - 3.4, -18], [m + 3.4, -18], [m + 0.4, -10.6]], LINEN[2]!)); for (const s of [-1, 1]) piece(l, (q) => q.poly([[m + s * 2, -19], [m + s * 7.4, -17.4], [m + s * 5.4, -11], [m + s * 0.3, -8.6]], (x) => shade(COAT, 3.4 - x / 7))); l.line(m, -8.6, m - d * 1.4, 1, COAT[0]!);
      for (const [i, y] of [-6.4, -3.4, -0.4].entries()) for (const s of [-1, 1]) { const bone = i === 1 && s === 1; l.disc(m + s * 2.8, y, bone ? 1.25 : 1, bone ? BONE2 : INK); l.disc(m + s * 2.8 - 0.15, y - 0.2, bone ? 0.9 : 0.5, bone ? BONE : COAT[4]!); }
    }
  }
  if (wear) piece(l, (q) => { q.poly([[m - 3.2, -18], [m + 3.2, -18], [m + 1.4, -15], [m - 1.4, -15]], LINEN[3]!); }); piece(l, (q) => { q.ball(m, -17.4, 1.9, 1.4, LINING, 0.1); q.poly([[m - 1, -16.8], [m + 1, -16.8], [m + 2, -12.6], [m, -11.4], [m - 2, -12.6]], (x) => shade(LINING, 2.4 - (x - m) / 2)); }); l.disc(m, -15.2, 0.7, BRASS[3]!);
  piece(l, (q) => { q.rect(-7, -0.6, 14, 2.4, LEATHER[1]!); q.rect(m - 1.8, -1, 3.6, 3.2, BRASS[2]!); q.rect(m - 0.8, 0, 1.6, 1.2, INK); });
  if (wear === 1) { l.disc(m + 5.1, -3, 1.2, BONE2); l.disc(m + 5, -3.2, 0.85, BONE); for (const y of [-6.4, -0.4]) l.disc(m + 5.2 + (y < -5 ? 0.6 : -0.3), y, 0.8, COAT[4]!); }
  if (wear < 2) { // a corrente do relógio de bolso, que trabalha para a ampulheta
    for (let i = 0; i <= 8; i++) { const t = i / 8; l.disc(-7 + t * 6, -2.2 + Math.sin(t * Math.PI) * 2.2, 0.5, i % 2 ? BRASS[3]! : BRASS[1]!); } }
}
const LEATHER = ramp('#1a1014', '#38242a', '#5c3e3e', '#86605a');
/** A gola alta, de forro vinho. Vai por trás da cabeça. */
function collar(l: Img, d: -1 | 1): void { for (const s of [-1, 1]) piece(l, (q) => { q.poly([[s * 2, 4], [s * 4.6, -4.6 - (s === d ? 0 : 1.2)], [s * 9.4, -7.4 - (s === d ? 0 : 1.6)], [s * 9.2, 1], [s * 7, 5]], (x) => shade(LINING, 2.2 - (x * s) / 9)); q.poly([[s * 7.6, -6.4 - (s === d ? 0 : 1.4)], [s * 9.4, -7.4 - (s === d ? 0 : 1.6)], [s * 9.2, 1], [s * 7, 5]], shade(COAT, s < 0 ? 4 : 2)); }); }
/** De costas: o casaco, a costura do meio e o carretel de latão em que a mangueira dorme. 1 é sem casaco. */
function back(l: Img, f: number): void {
  const c: Ramp = f ? LINEN : COAT; piece(l, (q) => q.poly([[-7, 1.4], [7, 1.4], [10.6, -14], [7, -19], [-7, -19], [-10.6, -14]], (x, y) => shade(c, 2.5 - x / 6 - (y + 9) / 22)));
  if (f) { piece(l, (q) => q.poly([[-6.4, 1.6], [6.4, 1.6], [7.6, -12], [5, -18], [-5, -18], [-7.6, -12]], (x) => shade(VEST, 2.3 - x / 6))); for (const s of [-1, 1]) l.line(s * 5.6, -18, -s * 5, 0, COPPER[2]!, 1.2); } else l.line(0, -17, 0, 1, COAT[0]!);
  piece(l, (q) => q.rect(-7, -0.6, 14, 2.4, LEATHER[1]!));
  piece(l, (q) => q.ball(0, -9, 7.4, 7.4, COPPER)); for (const r of [6, 4.6, 3.2]) { l.ring(0, -9, r, 0.8, COPPER[r === 4.6 ? 3 : 1]!); } piece(l, (q) => q.ball(0, -9, 2, 2, BRASS)); for (let i = 0; i < 6; i++) rivet(l, ...polar(0, -9, (i / 6) * 6.283 + 0.3, 6.9));
}
/** A cabeça da caldeira: cinco encaixes em volta da fornalha. 0 grelha fechada, 1 escancarada. As luzes são do jogo. */
function boiler(l: Img, f: number): void {
  piece(l, (q) => { q.ball(0, 0, 8.6, 8.6, BRASS); q.ball(0, 0, 7.9, 7.9, COPPER, -0.06); });
  for (let i = 0; i < 5; i++) { const [x, y] = polar(0, 0, -Math.PI / 2 + (i / 5) * 6.283, 5.7); l.disc(x, y, 2.5, BRASS[3]!); l.disc(x, y, 1.95, INK); const [rx, ry] = polar(0, 0, -Math.PI / 2 + ((i + 0.5) / 5) * 6.283, 7.3); rivet(l, rx, ry); }
  l.disc(0, 0, 3.5, IRON[0]!); l.fill(-3, -3, 3, 3, (x, y) => { const r = Math.hypot(x, y); return r > 3 ? null : shade(HOT, f ? 4.2 - r * 0.7 : 2.6 - r * 0.6 + y * 0.12); });
  if (!f) { for (const x of [-1.7, 0, 1.7]) l.line(x, -2.6, x, 2.6, IRON[1]!, 0.8); } else for (const s of [-1, 1]) piece(l, (q) => q.poly([[s * 3.4, -3.4], [s * 6.4, -4.2], [s * 6.4, 4.2], [s * 3.4, 3.4]], (x) => shade(IRON, 2.6 - x / 6)));
}
/** O que acende em cada encaixe: chama, lágrima, interrogação, ampulheta e lacre. */
function light(l: Img, i: number): void {
  const c = [ramp('#c2380f', '#ff8a2a', '#ffe08a'), ramp('#8ac4e0', '#e4f6ff', '#ffffff'), ramp('#c89a1a', '#ffe95e', '#fffde0'), ramp('#a0682a', '#f0c078', '#fff0cc'), ramp('#a01838', '#ff4a6a', '#ffb4c0')][i]!;
  if (i === 0) { l.lock(0, 1.7, -2.2, -0.2, 0.3, -2.3, 1.2, c, 0); l.disc(0.1, 0.7, 1, c[1]!); l.disc(0.1, 0.9, 0.5, c[2]!); } else if (i === 1) { l.disc(0, 0.5, 1.25, c[1]!); l.poly([[-1, 0], [1, 0], [0, -2.2]], c[1]!); l.disc(-0.4, 0.5, 0.45, c[2]!); }
  else if (i === 2) { l.ring(0, -0.7, 1.35, 0.75, c[1]!); l.rect(-1.5, -0.6, 1.2, 1.2, INK); l.line(0.1, 0.4, 0.1, 0.8, c[1]!, 0.8); l.disc(0.1, 1.8, 0.45, c[1]!); } else if (i === 3) { l.poly([[-1.3, -1.8], [1.3, -1.8], [0, 0]], c[1]!); l.poly([[-1.3, 1.8], [1.3, 1.8], [0, 0]], c[1]!); l.line(-1.3, 1.6, 1.3, 1.6, c[2]!, 0.6); }
  else l.fill(-1.8, -1.8, 1.8, 2, (x, y) => { const u = x / 1.55, v = -(y - 0.1) / 1.5; return (u * u + v * v - 1) ** 3 - u * u * v ** 3 > 0 ? null : c[x + y < -1.2 ? 2 : 1]!; });
}
/** As abas do casaco, presas na cintura. Cinco quadros de vento, de trás para a frente. `layer`: atrás das pernas, na frente delas, ou de costas. */
function tails(l: Img, f: number, layer: 'tras' | 'frente' | 'costas'): void {
  const w = (f - 2) * 3.2, back = layer === 'costas', H = 25;
  const hem = (x0: number, x1: number, n: number, y: number, deep: number): P[] => Array.from({ length: n * 2 + 1 }, (_, i) => { const t = i / (n * 2); return [x0 + (x1 - x0) * t + w * (1 + (i % 2) * 0.16), y + (i % 2 ? deep : 0) + Math.sin(t * 7 + f) * 0.5] as P; });
  if (layer === 'frente') { for (const s of [-1, 1]) piece(l, (q) => { q.poly([[s * 1.8, -0.4], [s * 7, -0.4], [s * 9.4 + w * 0.4, 8], ...(s > 0 ? hem(12, 5.4, 1, H - 3, 1) : hem(-12, -5.4, 1, H - 3, 1)), [s * 4 + w * 0.5, 9]], (x, y) => (Math.abs(x - s * 4 - w * (y / H) * 0.9) < 1.5 + y * 0.03 ? shade(LINING, 2 - y / 18 + (s < 0 ? 0.6 : 0)) : shade(COAT, 2.7 - x / 9 - y / 20))); }); return; }
  piece(l, (q) => q.poly([[-7, -0.4], [7, -0.4], [10 + w * 0.4, 9], ...hem(13.4, -13.4, 4, H, 2), [-10 + w * 0.4, 9]], (x, y) => { const u = x - w * (y / H), fold = Math.abs(((u + 40) % 7) - 3.5) < 0.7; return back ? shade(COAT, 2.6 - u / 9 - y / 26 - (fold && y > 5 ? 1 : 0)) : shade(LINING, 1.3 - y / 30 - (fold ? 1 : 0)); })); if (back) l.line(0, 3, w, H, COAT[0]!, 1);
}
const limb = (l: Img, len: number, w0: number, w1: number, r: Ramp, light = 0): void => piece(l, (q) => q.limb(0, 0, len, 0, w0, w1, r, light));
/** Ombreira em duas chapas de ferro, de beirada de cobre, com a ponta para fora e um respiro. 0 é a da esquerda da tela. */
function pad(l: Img, f: number): void {
  const s = f ? 1 : -1, pts = (...q: P[]): P[] => q.map(([x, y]) => [x * s, y]);
  piece(l, (q) => { q.poly(pts([-3.6, 0.4], [4.6, 1.2], [5.6, 5], [1, 6.4], [-2.4, 4.6]), (x, y) => shade(IRON, 2.2 - x / 7 - y / 8)); q.line(...pts([4.6, 5.2], [1, 6.2]).flat() as [number, number, number, number], COPPER[3]!, 0.9); });
  piece(l, (q) => { q.poly(pts([-4.4, 1], [-3, -3], [2.6, -3.4], [7.6, -4.8], [6, 1.6], [0.6, 2.8]), (x, y) => shade(IRON, 2.9 - x / 6 - (y + 1) / 4)); }); l.line(...pts([7, -4.2], [5.7, 1.3]).flat() as [number, number, number, number], COPPER[3]!, 0.9); l.line(...pts([5.6, 1.5], [0.6, 2.6]).flat() as [number, number, number, number], COPPER[3]!, 0.9); rivet(l, s * 1.2, -1); rivet(l, s * 3.8, -1.4);
}
/** As mãos, com a palma no pivô e os dedos para +x. Quadros 0 a 4 de luva; 5 a 9 as mesmas, nuas. `behind`: só a palma, que fica atrás do que ela segura. */
function hand(l: Img, f: number, behind = false): void {
  const r = f > 4 ? SKIN : GLOVE, k = f % 5, dark = r[0]!, digit = (x0: number, y0: number, x1: number, y1: number, w: number): void => { l.limb(x0, y0, x1, y1, w + 0.35, w + 0.3, [dark, dark]); l.limb(x0, y0, x1, y1, w, w * 0.85, r, 0.1); };
  if (behind) { piece(l, (q) => q.limb(-1.6, 0, 1, 0, 2.1, 2.4, r, -0.12)); return; }
  if (f < 5) l.line(-3.4, -1.6, -3.4, 1.8, LEATHER[1]!, 1);
  if (k === 0) { piece(l, (q) => q.limb(-1.4, 0, 0.6, 0, 2.3, 2.6, r)); for (let i = 0; i < 4; i++) digit(0.8, -1.9 + i * 1.25, 2.3 - Math.abs(i - 1.4) * 0.3, -1.8 + i * 1.2, 0.62); digit(-0.6, -1.6, 1.4, -2.4, 0.66); } // punho
  else if (k === 1) { piece(l, (q) => { q.limb(-1.4, 0, 1, 0, 2.2, 2.5, r); for (const [a, n] of [[-0.55, 4.4], [-0.18, 5.4], [0.16, 5.2], [0.5, 4.2]] as const) q.limb(1, a * 3, 1 + Math.cos(a) * n, a * 3 + Math.sin(a) * n, 0.85, 0.55, r, 0.08); q.limb(-0.4, -1.8, 1.6, -4.4, 0.95, 0.6, r); }); } // aberta
  else if (k === 2) { piece(l, (q) => { q.limb(-1.4, 0, 0.8, 0, 2.2, 2.4, r); q.limb(1, -1.2, 6.2, -1.5, 0.85, 0.5, r, 0.1); }); for (let i = 1; i < 4; i++) digit(0.9, -1.7 + i * 1.2, 2, -1.6 + i * 1.15, 0.6); } // aponta
  else if (k === 3) { piece(l, (q) => { q.limb(-1.4, 0, 1, 0.2, 2, 2.1, r); for (let i = 0; i < 4; i++) q.limb(1, -1.2 + i * 0.9, 3.9 - Math.abs(i - 1) * 0.4, 0.2 + i * 0.85, 0.75, 0.5, r, 0.05); q.limb(-0.2, -1.4, 2, -2, 0.8, 0.5, r); }); } // solta
  else { for (let i = 0; i < 4; i++) digit(-1, -2 + i * 1.25, 1.7 - Math.abs(i - 1.4) * 0.25, -1.9 + i * 1.2, 0.68); digit(-1.5, -1.9, 0.4, -3, 0.7); } // dedos por cima do cabo
}
/** Meia tesoura de poda, com o parafuso no pivô: a lâmina para +x e o cabo, do outro lado, para trás. `f` 1 é a outra metade. */
function shear(l: Img, f: number): void {
  const s = f ? 1 : -1; piece(l, (q) => { q.limb(-2, -s * 0.6, -9, -s * 2.4, 1.3, 1.2, IRON); q.limb(-8, -s * 2.2, -19, -s * 2.2, 1.7, 1.5, COPPER); q.ball(-19.4, -s * 2.2, 2.1, 2.1, BRASS); });
  piece(l, (q) => { q.poly([[-3, -s * 1.6], [3, s * 2.9], [16, s * 3.7], [25, s * 2.3], [31, 0], [3, -s * 0.9]], (_x, y) => shade(STEEL, y * s > 1.3 ? (f ? 1.4 : 2.4) : y * s < 0.5 ? 4 : f ? 2.3 : 3)); }); l.line(4, s * 1.8, 22, s * 1.7, STEEL[1]!, 0.7); l.line(5, -s * 0.5, 30, 0, STEEL[4]!, 0.7);
  if (!f) { piece(l, (q) => q.ball(0, 0, 2.3, 2.3, BRASS)); l.line(-1.1, -0.8, 1.1, 0.8, BRASS[0]!, 0.7); }
}
/** A cartola: um cano de chaminé rebitado, com a fita de cobre e a grelha por onde se vê a brasa. 1 é acesa. O pivô é a aba. */
function hat(l: Img, f: number): void {
  piece(l, (q) => q.poly([[-6.2, 0], [-6.4, -11], [-7.2, -21], [7.2, -21], [6.4, -11], [6.2, 0]], (x) => shade(COAT, x < -3.4 ? 4 : x < -1 ? 3 : x > 4 ? 1 : 2))); l.line(-4.4, -2, -5.2, -19, COAT[4]!, 0.8);
  piece(l, (q) => { q.poly([[-6.5, -1.4], [-6.7, -5.8], [6.7, -5.8], [6.5, -1.4]], (x) => shade(COPPER, 2.6 - x / 5)); }); for (const x of [-4.6, 4.6]) rivet(l, x, -3.6); piece(l, (q) => { q.rect(-2.8, -5.4, 5.6, 3.8, IRON[1]!); }); for (const x of [-1.7, 0, 1.7]) l.line(x, -4.8, x, -2.4, f ? HOT[3]! : HOT[1]!, 0.9);
  for (const y of [-9.4, -15]) { l.line(-6.8, y, 6.8, y, COAT[0]!, 0.7); for (const x of [-5.4, -2.7, 0, 2.7, 5.4]) l.disc(x, y - 1, 0.5, BRASS[1]!); } piece(l, (q) => q.poly([[-7.8, -19.6], [-7.8, -22], [7.8, -22], [7.8, -19.6]], (x) => shade(COPPER, 3 - x / 5)));
  piece(l, (q) => { q.ball(0, 0.4, 12.4, 2.7, COAT, 0.12); }); l.lock(-10.6, 0.4, 0, 2.4, 10.6, 0.4, 0.5, [COPPER[2]!, COPPER[3]!, COPPER[4]!], 0.3);
}
const BARON: Record<string, Part> = {
  cabeca_d: [[32, 40, 16, 32], FACES.length, (l, f) => head(l, 1, f)], cabeca_e: [[32, 40, 16, 32], FACES.length, (l, f) => head(l, -1, f)], cabeca_f: [[32, 40, 16, 32], FACES.length, (l, f) => head(l, 0, f)],
  cabeca_costas: [[32, 40, 16, 32], 1, (l) => { piece(l, (q) => q.poly([[-2.8, -3], [2.8, -3], [3.2, 3], [-3.2, 3]], SKIN[0]!)); piece(l, (q) => { q.ball(0, -9, 8, 8.4, HAIR); for (const [x, y] of [[-6, 1], [6, 1], [-3, 3.4], [3, 3.4], [0, 4.4]] as const) tuft(q, x * 0.7, -12, x * 1.5, -5, x, y, 2.6); }); }],
  /** À direita, à esquerda, de frente. */
  topete: [[40, 32, 20, 28], 3, (l, f) => crown(l, [1, -1, 0][f]!)],
  /** Casaco fechado, aberto e sem casaco; primeiro virado para a direita, depois para a esquerda. */
  tronco: [[32, 32, 16, 24], 6, (l, f) => torso(l, f < 3 ? 1 : -1, f % 3)], costas: [[32, 32, 16, 24], 2, back], gola: [[32, 24, 16, 14], 2, (l, f) => collar(l, f ? -1 : 1)],
  caldeira: [[24, 24, 12, 12], 2, boiler], luz: [[8, 8, 4, 4], 5, light], aba_tras: [[52, 36, 26, 4], 5, (l, f) => tails(l, f, 'tras')], aba: [[52, 36, 26, 4], 5, (l, f) => tails(l, f, 'frente')], aba_costas: [[52, 36, 26, 4], 5, (l, f) => tails(l, f, 'costas')],
  coxa: [[26, 14, 6, 6], 1, (l) => { limb(l, 13, 3.4, 2.7, PANTS); l.line(1, -1.4, 12, -1, PANTS[3]!, 0.6); }], canela: [[26, 14, 6, 6], 1, (l) => { limb(l, 12.2, 2.7, 2, PANTS); l.line(0, -1.2, 11, -0.8, PANTS[3]!, 0.6); }],
  /** O sapato, com a polaina clara. 0 para a direita, 1 para a esquerda, 2 de frente ou de costas. */
  sapato: [[24, 14, 12, 10], 3, (l, f) => { const s = f === 1 ? -1 : 1; if (f === 2) { piece(l, (q) => q.poly([[-2.6, -5], [2.6, -5], [3.4, 0.4], [-3.4, 0.4]], COAT[1]!)); piece(l, (q) => q.poly([[-2.6, -6], [2.6, -6], [2.4, -2.6], [-2.4, -2.6]], GLOVE[1]!)); l.line(-1.6, -1.4, 1, -1.4, COAT[4]!, 0.7); return; } piece(l, (q) => q.poly([[-s * 3, -4], [s * 2, -4], [s * 5, -2.8], [s * 7.4, -1.6], [s * 7.4, 0.4], [-s * 3, 0.4]], COAT[1]!)); piece(l, (q) => q.poly([[-s * 2.8, -6], [s * 2.2, -6], [s * 3.4, -2.6], [-s * 2.8, -2.4]], (x) => GLOVE[x * s < -0.6 ? 1 : 2]!)); l.line(s * 4, -2.4, s * 6.4, -1.4, COAT[4]!, 0.7); l.line(-s * 3, 0.4, s * 7.4, 0.4, INK, 0.8); }],
  /** Manga e antebraço: 0 do casaco, com o punho de cobre; 1 da camisa, com a liga. */
  manga: [[22, 14, 6, 6], 2, (l, f) => { limb(l, 10.5, f ? 2.9 : 3.3, f ? 2.5 : 2.8, f ? LINEN : COAT, f ? -0.1 : 0.08); if (f) l.line(6.4, -2.6, 6.4, 2.6, LINING[2]!, 1.2); }], punho: [[22, 14, 6, 6], 2, (l, f) => { limb(l, 9.4, f ? 2.5 : 2.7, f ? 1.9 : 2.8, f ? LINEN : COAT, f ? -0.1 : 0.08); if (!f) { piece(l, (q) => q.poly([[6, -3.3], [9.4, -3.6], [9.4, 3.6], [6, 3.3]], (_x, y) => shade(COPPER, 2.6 - y / 2))); l.line(10.2, -2, 10.2, 2, LINEN[3]!, 1); } }],
  ombro: [[20, 20, 10, 10], 2, pad], mao: [[18, 14, 8, 8], 10, (l, f) => hand(l, f)], palma: [[18, 14, 8, 8], 6, (l, f) => hand(l, f, true)],
  tesoura: [[56, 16, 24, 8], 2, shear], cartola: [[28, 32, 14, 26], 2, hat],
  /** O respiro da cartola, com a dobradiça atrás. */
  tampa: [[22, 10, 2, 6], 1, (l) => piece(l, (q) => q.ball(8, 0, 8.4, 2, COPPER, 0.1))],
  /** O carretel que aparece por cima do ombro, o gomo da mangueira e o bico. */
  carretel: [[24, 24, 12, 12], 1, (l) => { piece(l, (q) => q.ball(0, 0, 8.4, 8.4, COPPER)); for (const r of [6.8, 5, 3.4]) l.ring(0, 0, r, 0.9, COPPER[r === 5 ? 3 : 1]!); piece(l, (q) => q.ball(0, 0, 2.2, 2.2, BRASS)); }],
  gomo: [[8, 8, 4, 4], 2, (l, f) => { l.disc(0, 0, 2.3, INK); l.disc(0, 0, 1.6, f ? BRASS[2]! : LEATHER[2]!); l.disc(-0.4, -0.6, 0.7, f ? BRASS[3]! : LEATHER[3]!); }], bico: [[16, 12, 4, 6], 1, (l) => { piece(l, (q) => { q.limb(0, 0, 5, 0, 2, 2.6, BRASS); q.rect(5, -3.2, 2.4, 6.4, COPPER[3]!); }); l.disc(7.4, 0, 1.3, INK); }],
  /** Coisas que ele larga: a máscara inteira de pé na grama, o pedaço do queixo e a metade que caiu. */
  mascara: [[20, 24, 10, 20], 1, (l) => deathMask(l, 0, 0, false, false)], caco: [[12, 10, 6, 6], 1, (l) => { piece(l, (q) => q.poly([[-3.4, -1], [-1, -2.2], [1.4, -1.2], [3, -2], [2.2, 1.2], [-0.4, 2.2], [-2.6, 1.4]], (x) => shade(BRONZE, 2.6 - x / 3))); l.ring(0.2, 0.2, 1.3, 0.5, BRONZE[0]!); }],
};
/** `s`: pixels por ponto. */
export const baronParts = (s: number): Record<string, PropSprite> => Object.fromEntries(Object.entries(BARON).map(([id, [[w, h, ax, ay], n, draw]]) => [`bar_${id}`, set(w, h, ax, ay, n, draw, s)]));
