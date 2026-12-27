import { type Do, type Look, PLUM, type V, adult, stroll } from './clock-scenes.ts';
import { BRASS, INK, SKIN, piece, set } from './foes.ts';
import type { PropSprite } from './props.ts';
import { type Img, type Ramp, hex, ramp } from './raster.ts';

/** O guarda perfumado, na luta e nas cenas, e o lacre e o envelope que ele carrega. */
export const ROSE = ramp('#5a1838', '#9a2c5c', '#d45a88', '#ffa0bc'), PINK = ramp('#a02c62', '#dd5a90', '#ff94b8', '#ffd0de'), WAX = ramp('#6a0c1c', '#b01c34', '#e2405a', '#ff96a0'), PAPER = ramp('#b8a07c', '#dccaa4', '#f6ecd4', '#ffffff');
/** O coração de lacre. */
export function heart(l: Img, x: number, y: number, r: number, c: Ramp): void { l.fill(x - r * 1.4, y - r * 1.3, x + r * 1.4, y + r * 1.5, (px, py) => { const u = (px - x) / r / 1.15, v = -(py - y - r * 0.12) / r / 1.1; return (u * u + v * v - 1) ** 3 - u * u * v ** 3 > 0 ? null : c[u + v * -1 < -0.75 ? 3 : u - v > 0.7 ? 1 : 2]!; }); }
/** Um envelope em pé, visto pelo verso, com o lacre. `burnt` queima a beirada. */
export function envelope(q: Img, x: number, y: number, w: number, h: number, o: { burnt?: boolean; front?: boolean } = {}): void {
  q.fill(x - w / 2, y - h / 2, x + w / 2, y + h / 2, (px, py) => { const u = (px - x) / w + 0.5, v = (py - y) / h + 0.5, edge = 0.1 + Math.abs(Math.sin(px * 1.7) + Math.sin(px * 0.63 + 1)) * 0.05; if (o.burnt && 1 - u + v * 0.3 < edge) return null; if (o.burnt && 1 - u + v * 0.3 < edge + 0.09) return hex('#4a2412'); return PAPER[v < 0.12 ? 3 : v > 0.88 ? 1 : 2]!; });
  if (o.front) return; for (const s of [-1, 1]) { q.line(x + s * w * 0.47, y - h * 0.44, x, y + h * 0.08, PAPER[0]!); } heart(q, x, y + h * 0.04, h * 0.17, WAX);
}
export const letter = (q: Img, x: number, y: number): void => envelope(q, x, y, 15, 10);

/** O guarda do Parque. O frasquinho em forma de coração brilha enquanto ele sorri; quebrado, fica o vidro vazio. */
const UNIFORM = ramp('#360c24', '#641c42', '#983464', '#cc6690'), GUARD: Look = { coat: UNIFORM, legs: PLUM, hat: 'quepe', beard: 0 };
export type GuardPose = Do & { /** O frasquinho quebrou, e o sorriso acabou. */ sour?: boolean; /** O que ele tem nas mãos. */ /** Tirou o quepe, que fica na mão. */ bare?: boolean; holds?: 'chave' | 'frasco' | 'carta' | 'apito' };
export function guard(l: Img, d: GuardPose): void {
  let top: V = [0, 0]; adult(l, d.bare ? { ...GUARD, hat: 'nada' } : GUARD, { ...d, grin: !d.sour }, ([x, y], head) => {
    top = head; for (const k of [5, 10, 15]) l.disc(x + 1, y + k, 1, BRASS[3]!); l.line(x - 5, y + 1, x + 7, y + 15, BRASS[1]!); // os botões e a bandoleira
    if (d.sour) { l.rect(x + 2.6, y + 5, 3, 1.4, BRASS[2]!); l.poly([[x + 1.6, y + 7], [x + 3, y + 9], [x + 4, y + 7.4], [x + 6.6, y + 9.6], [x + 4, y + 12.4]], hex('#e8f4ff', 190)); } else { l.disc(x + 4, y + 9, 5, hex('#ff9ec0', 90)); piece(l, (q) => { heart(q, x + 4, y + 9, 3.4, PINK); q.rect(x + 2.8, y + 4.4, 2.6, 1.6, BRASS[2]!); }); }
    const near = d.near ?? [0, 15], hx = x - 2 + near[0], hy = y + 3 + near[1];
    if (d.bare) piece(l, (q) => { q.poly([[hx - 4, hy], [hx - 5, hy - 6], [hx + 10, hy - 7], [hx + 9, hy]], UNIFORM[2]!); q.rect(hx - 4, hy - 1, 14, 1.6, PLUM[0]!); q.disc(hx + 5, hy - 3.6, 1.6, BRASS[3]!); });
    if (d.holds === 'chave') piece(l, (q) => { q.ring(hx + 3, hy + 3, 3, 1.3, BRASS[2]!); q.rect(hx + 5.6, hy + 2.4, 8, 1.6, BRASS[2]!); q.rect(hx + 10.6, hy + 4, 1.4, 2.4, BRASS[2]!); q.rect(hx + 12.6, hy + 4, 1.2, 1.8, BRASS[3]!); });
    if (d.holds === 'frasco') { l.disc(hx + 2, hy - 5, 8, hex('#ff9ec0', 70)); piece(l, (q) => { heart(q, hx + 2, hy - 5, 4.6, PINK); q.rect(hx + 0.4, hy - 12, 3.4, 2.4, BRASS[2]!); }); }
    if (d.holds === 'carta') piece(l, (q) => letter(q, hx + 5, hy - 3)); if (d.holds === 'apito') piece(l, (q) => { q.ball(hx + 2.4, hy - 0.4, 2.2, 1.8, BRASS); q.rect(hx - 1, hy - 2, 3, 1.6, BRASS[3]!); });
  });
  if (d.sour) { l.line(top[0] + 1.4, top[1] - 3.4, top[0] + 5, top[1] - 2, INK); l.line(top[0] + 2.6, top[1] + 4, top[0] + 5.4, top[1] + 3.2, hex('#7a4030')); l.rect(top[0] + 2, top[1] + 2.8, 4, 1, SKIN[1]!); }
}


type Draw = (l: Img, f: number) => void;
const WIND: readonly GuardPose[] = [{ bow: 0.5, lean: 2, near: [-7, 8], far: [6, 12] }, { bow: 0.9, lean: 3, near: [-11, 2], far: [7, 12], bob: 1 }], HIT: readonly GuardPose[] = [{ lean: 7, step: 0.8, near: [21, 2], far: [-4, 12] }, { lean: 8, step: 0.9, near: [22, 6], far: [-5, 11] }, { lean: 3, step: 0.4, near: [12, 11] }];
/** As poses da luta, olhando para a direita e com o pé na origem. `sour`: o frasquinho quebrou. */
const fight = (sour: boolean): Record<string, readonly [number, Draw]> => ({ parado: [2, (l, f) => guard(l, { near: [2, 15 - f * 0.6], bob: f * 0.6, sour, ...(sour && { bow: 0.35, lean: 2 }) })], walk: [6, (l, f) => guard(l, { ...stroll(f, sour ? 1.35 : 0.8), sour, ...(sour && { lean: 5, bow: 0.2 }) })], wind: [2, (l, f) => guard(l, { ...WIND[f]!, sour, ...(sour && { bow: 0.2, lean: -3 }) })], hit: [3, (l, f) => guard(l, { ...HIT[f]!, sour })] });
/** Vencido: 0 senta, 1 tira o quepe e olha para ele, 2 levanta a cabeça. */
const beaten: Draw = (l, f) => guard(l, { down: 'senta', sour: true, bare: f > 0, near: f ? [12, 6] : [-6, 13], far: [8, 9], bow: [0.6, 0.9, 0][f]! });
/** O guarda em qualquer escala: 1 para a luta e 3 para os cartazes. */
export function guardSheet(s: number): Record<string, PropSprite> {
  const at = (n: number, draw: Draw): PropSprite => set(72, 68, 32, 60, n, draw, s), out: Record<string, PropSprite> = { guarda_vencido: at(3, beaten), guarda_porta: at(2, (l, f) => guard(l, { near: [9, 8 - f * 0.6], holds: 'chave' })), guarda_porta_amargo: at(2, (l, f) => guard(l, { near: [9, 8 - f * 0.6], holds: 'chave', sour: true, bow: 0.3 })) };
  for (const [name, sour] of [['guarda', false], ['amargo', true]] as const) for (const [a, [n, draw]] of Object.entries(fight(sour))) out[`${name}_${a}`] = at(n, draw);
  return out;
}
