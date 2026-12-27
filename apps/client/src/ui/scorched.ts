import { h } from './dom.ts';

const W = 176, H = 136, PAPER = [[255, 244, 236], [255, 224, 230]] as const;
/** Ruído suave e fixo, para a borda sair igual toda vez. */
const hash = (x: number, y: number): number => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
function noise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
/** Quanto papel sobra entre o ponto e o fogo, em pontos: negativo já queimou. O canto de baixo, à direita, foi onde ela segurou. */
function left(x: number, y: number): number {
  const edge = Math.min(x, y, W - 1 - x, H - 1 - y), hug = Math.hypot(W + 4 - x, H + 4 - y) - 27, rough = noise(x / 9, y / 9) * 5 + noise(x / 3, y / 3) * 2.4;
  return Math.min(edge, hug) - rough;
}
/** Papel de borda queimada e, por cima, as brasas que ainda pulsam nela. Os dois esticam com a carta. */
export function scorched(): HTMLCanvasElement[] {
  const make = (cls: string, at: (d: number, x: number, y: number) => readonly [number, number, number] | null): HTMLCanvasElement => {
    const c = h('canvas', { class: cls, width: String(W), height: String(H), 'aria-hidden': 'true' }), g = c.getContext('2d')!, img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = at(left(x, y), x, y); if (p) img.data.set([...p, 255], (y * W + x) * 4); }
    g.putImageData(img, 0, 0); return c;
  };
  return [
    make('papel', (d, x, y) => {
      if (d < 0) return null; if (d < 1.4) return [22, 12, 14]; if (d < 2.6) return [66, 32, 24];
      const k = y / H, toast = Math.max(0, 1 - (d - 2.6) / (5 + noise(x / 6, y / 6) * 5)), step = Math.round(toast * 4 + hash(x, y) * 0.5) / 4;
      return [0, 1, 2].map((i) => { const p = PAPER[0][i]! + (PAPER[1][i]! - PAPER[0][i]!) * k; return p + ([170, 104, 58][i]! - p) * Math.min(1, step) * 0.8; }) as [number, number, number];
    }),
    make('brasa', (d, x, y) => (d < 0 || d >= 1.4 || noise(x / 5 + 40, y / 5) < 0.56 ? null : hash(x, y) > 0.6 ? [255, 215, 107] : [255, 122, 42])),
  ];
}
