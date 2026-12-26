import { Img, type RGBA, type Ramp, hex, tone } from './raster.ts';

export const FRAME = 96;
export const FOOT_X = 48;
export const FOOT_Y = 82;
export const INK = hex('#0b080d');

/** Uma camada do tamanho do quadro com a origem nos pés, sem pontilhado: personagem tem sombra chapada. */
export function layer(s = 1): Img { const l = new Img(FRAME, FRAME, s).at(FOOT_X, FOOT_Y); l.dith = 0; return l; }

/** Desenha partes numa camada, contorna e cola: é o contorno entre partes que dá leitura ao boneco. */
export function part(dst: Img, draw: (l: Img) => void, ink: RGBA | null = INK): void {
  const l = layer(dst.s);
  draw(l);
  if (ink) l.outline(ink);
  dst.blit(l);
}

export interface Bell {
  x: number; top: number; bottom: number;
  /** Meia largura em cima e embaixo; `curve` > 1 abre só perto do chão. */
  w0: number; w1: number; curve?: number;
  lean?: number; sway?: number;
  ramp: Ramp; folds?: number; phase?: number;
  /** Pontas da barra em px. */ ragged?: number;
  light?: number;
}
/** Manto em sino, com dobras que correm com o balanço. */
export function bell(l: Img, b: Bell): void {
  const h = Math.max(1, b.bottom - b.top), rag = b.ragged ?? 0, reach = Math.max(b.w0, b.w1) + Math.abs(b.lean ?? 0) + Math.abs(b.sway ?? 0) + 1;
  l.fill(b.x - reach, b.top, b.x + reach, b.bottom + rag, (x, y) => {
    const t = Math.min(1, Math.max(0, (y - b.top) / h)), cx = b.x + (b.lean ?? 0) * (1 - t) + (b.sway ?? 0) * t * t;
    const w = b.w0 + (b.w1 - b.w0) * Math.pow(t, b.curve ?? 1.5), u = (x - cx) / Math.max(1, w);
    if (Math.abs(x - cx) > w + 0.4) return null;
    if (y > b.bottom + rag * (0.5 + 0.5 * Math.sin(u * 9 + (b.phase ?? 0))) - Math.abs(u) ** 3 * 2.5) return null;
    const fold = Math.sin(u * (b.folds ?? 4) * 2.2 + (b.phase ?? 0) * 0.5 + t) * 0.22 * (0.3 + t);
    return tone(b.ramp, 0.55 - u * 0.32 + fold - t * 0.12 + (b.light ?? 0), x * l.s, y * l.s, l.dith);
  });
}

/** A última ponta desenhada: o gerador anota de onde sai a magia. */
export let lastTip: StaffTip = { x: 0, y: 0, ang: 0 };
export interface StaffTip { x: number; y: number; ang: number }
/** Cajado que passa pela mão (hx,hy). Devolve a ponta de cima. */
export function shaft(l: Img, hx: number, hy: number, ang: number, up: number, down: number, r: Ramp, w = 2): StaffTip {
  const sx = Math.sin(ang), cy = Math.cos(ang);
  const tip = { x: hx + sx * up, y: hy - cy * up, ang };
  lastTip = tip;
  l.line(tip.x, tip.y, hx - sx * down, hy + cy * down, r[1]!, w);
  l.line(tip.x, tip.y, hx - sx * down * 0.3, hy + cy * down * 0.3, r[Math.min(2, r.length - 1)]!, 1);
  return tip;
}
/** Leva um ponto do espaço da ponta (y para cima do cajado) para o quadro. */
export const along = (t: StaffTip, x: number, y: number): [number, number] =>
  [t.x + x * Math.cos(t.ang) + y * Math.sin(t.ang), t.y + x * Math.sin(t.ang) - y * Math.cos(t.ang)];

/** Halo da magia: anéis transparentes, sem contorno. */
export function aura(dst: Img, x: number, y: number, r: number, c: RGBA, power: number): void {
  if (power <= 0.05) return;
  const l = layer(dst.s);
  for (let k = 3; k >= 1; k--) l.disc(x, y, r * power * (k / 3), [c[0], c[1], c[2], Math.round(38 + 26 * (3 - k))]);
  dst.blit(l);
}
