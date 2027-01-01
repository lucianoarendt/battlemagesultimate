import { writeFileSync } from 'node:fs';
import { encodePng } from './png.ts';

export type RGBA = readonly [number, number, number, number];
/** Rampa de tons, do mais escuro ao mais claro. */
export type Ramp = readonly RGBA[];

export function hex(h: string, a = 255): RGBA {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}
export const ramp = (...hs: string[]): Ramp => hs.map((h) => hex(h));
export const mix = (a: RGBA, b: RGBA, t: number): RGBA =>
  [0, 1, 2, 3].map((i) => Math.round(a[i]! + (b[i]! - a[i]!) * t)) as unknown as RGBA;

/** Matriz de Bayer 4x4: transição entre tons com cara de pixel art. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const dither = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16 - 0.5;

/** Escolhe um tom da rampa para luz 0..1, com pontilhado suave. */
export function tone(r: Ramp, v: number, x: number, y: number, amount = 0.5): RGBA {
  const i = v * (r.length - 1) + dither(x, y) * amount;
  return r[Math.max(0, Math.min(r.length - 1, Math.round(i)))]!;
}

export class Img {
  readonly d: Uint8Array;
  /** Origem, em unidades de desenho: as primitivas somam isto às coordenadas. */
  ox = 0; oy = 0;
  readonly w: number;
  readonly h: number;
  /** Pixels por unidade de desenho. A arena usa 1; os retratos grandes, 3, com as mesmas funções. */
  readonly s: number;
  /** Quanto pontilhado entre tons. 0 = sombra chapada, como em anime. */
  dith = 0.5;
  /** Área já tocada, para contornar e colar só o necessário. */
  private x0 = Infinity; private y0 = Infinity; private x1 = -1; private y1 = -1;
  constructor(w: number, h: number, s = 1) { this.s = s; this.w = w * s; this.h = h * s; this.d = new Uint8Array(this.w * this.h * 4); }

  at(ox: number, oy: number): this { this.ox = ox; this.oy = oy; return this; }

  /** Um pixel de verdade, já com a origem somada. */
  private put(px: number, py: number, c: RGBA): void {
    if (px < 0 || py < 0 || px >= this.w || py >= this.h) return;
    if (px < this.x0) this.x0 = px; if (px > this.x1) this.x1 = px; if (py < this.y0) this.y0 = py; if (py > this.y1) this.y1 = py;
    const i = (py * this.w + px) * 4;
    if (c[3] === 255) { this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = 255; return; }
    const a = c[3] / 255, ba = this.d[i + 3]! / 255, oa = a + ba * (1 - a);
    if (oa === 0) return;
    for (let k = 0; k < 3; k++) this.d[i + k] = Math.round((c[k]! * a + this.d[i + k]! * ba * (1 - a)) / oa);
    this.d[i + 3] = Math.round(oa * 255);
  }
  /** Percorre os pixels de uma caixa em unidades; `fn` recebe coordenadas em unidades e devolve a cor ou null. */
  fill(x0: number, y0: number, x1: number, y1: number, fn: (x: number, y: number) => RGBA | null): void {
    const s = this.s, ox = this.ox * s, oy = this.oy * s;
    for (let Y = Math.round(y0 * s); Y <= Math.round(y1 * s); Y++) for (let X = Math.round(x0 * s); X <= Math.round(x1 * s); X++) {
      const c = fn(X / s, Y / s);
      if (c) this.put(X + ox, Y + oy, c);
    }
  }
  set(x: number, y: number, c: RGBA): void {
    const s = this.s;
    if (s === 1) { this.put(Math.round(x) + this.ox, Math.round(y) + this.oy, c); return; }
    const h = (s - 1) >> 1, X = Math.round(x * s) + this.ox * s, Y = Math.round(y * s) + this.oy * s;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.put(X + i - h, Y + j - h, c);
  }
  alpha(x: number, y: number): number {
    const px = Math.round((x + this.ox) * this.s), py = Math.round((y + this.oy) * this.s);
    return px < 0 || py < 0 || px >= this.w || py >= this.h ? 0 : this.d[(py * this.w + px) * 4 + 3]!;
  }
  rect(x: number, y: number, w: number, h: number, c: RGBA): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGBA, w = 1): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * this.s)), q = this.s === 1 ? Math.round : (v: number): number => v;
    for (let i = 0; i <= n; i++) {
      const x = q(x0 + ((x1 - x0) * i) / n), y = q(y0 + ((y1 - y0) * i) / n);
      for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) this.set(x + a - Math.max(0, Math.floor((w - 1) / 2)), y + b - Math.max(0, Math.floor((w - 1) / 2)), c);
    }
  }
  /** Traço fino: um pixel de verdade na arena, dois no retrato. */
  hair(x0: number, y0: number, x1: number, y1: number, c: RGBA): void {
    const s = this.s, n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * s)), w = s === 1 ? 1 : 2;
    for (let i = 0; i <= n; i++) for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) this.put(Math.round((x0 + ((x1 - x0) * i) / n + this.ox) * s) + a, Math.round((y0 + ((y1 - y0) * i) / n + this.oy) * s) + b, c);
  }
  /** Elipse iluminada de cima e da esquerda. */
  ball(cx: number, cy: number, rx: number, ry: number, r: Ramp, light = 0): void {
    const e = 0.3 / this.s;
    this.fill(Math.floor(cx - rx), Math.floor(cy - ry), Math.ceil(cx + rx), Math.ceil(cy + ry), (x, y) => {
      const u = (x - cx) / (rx + e), v = (y - cy) / (ry + e), k = u * u + v * v;
      return k > 1 ? null : tone(r, 0.52 - u * 0.33 - v * 0.42 + Math.sqrt(1 - k) * 0.18 + light, x * this.s, y * this.s, this.dith);
    });
  }
  disc(cx: number, cy: number, r: number, c: RGBA): void {
    this.fill(Math.floor(cx - r), Math.floor(cy - r), cx + r, cy + r, (x, y) => ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.2 / this.s ? c : null));
  }
  ring(cx: number, cy: number, r: number, w: number, c: RGBA, sy = 1): void {
    this.fill(Math.floor(cx - r), Math.floor(cy - r), cx + r, cy + r, (x, y) => { const d = Math.hypot(x - cx, (y - cy) / sy); return d <= r + 0.3 && d > r - w + 0.3 ? c : null; });
  }
  /** Membro cônico iluminado: mangas, pernas, chifres. */
  limb(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, r: Ramp, light = 0): void {
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1) + 1;
    this.fill(Math.floor(Math.min(x0, x1) - m), Math.floor(Math.min(y0, y1) - m), Math.max(x0, x1) + m, Math.max(y0, y1) + m, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      const px = x - (x0 + dx * t), py = y - (y0 + dy * t), w = w0 + (w1 - w0) * t;
      return px * px + py * py > w * w + 0.2 / this.s ? null : tone(r, 0.52 - (px * 0.35 + py * 0.45) / Math.max(1, w) + light, x * this.s, y * this.s, this.dith);
    });
  }
  /** Mecha ou pétala: curva que engorda no começo e afina até a ponta, com brilho anelado. */
  lock(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number, r: Ramp, shine = 0.3): void {
    const n = Math.ceil((Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy)) * 1.6 * this.s) + 2;
    const at = (t: number): [number, number] => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1];
    const wide = (t: number): number => w * Math.min(1, 0.72 + t * 1.4) * Math.sqrt(Math.max(0, 1 - t ** 2.2));
    const top = r.length - 1, mid = Math.max(1, top - 1);
    for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = at(t); this.disc(x, y, Math.max(0.35, wide(t)), r[mid - 1]!); }
    for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = at(t), k = wide(t); if (k > 0.9) this.disc(x - k * 0.28, y - k * 0.1, k * 0.62, r[mid]!); }
    if (shine > 0 && w > 1.2) for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = at(t); if (Math.abs(t - shine) < 0.09) this.disc(x - w * 0.3, y, w * 0.38, r[top]!); }
  }
  poly(pts: readonly (readonly [number, number])[], c: RGBA | ((x: number, y: number) => RGBA)): void {
    const ys = pts.map((p) => p[1]), s = this.s;
    for (let Y = Math.floor(Math.min(...ys) * s); Y <= Math.ceil(Math.max(...ys) * s); Y++) {
      const y = Y / s, xs: number[] = [];
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length]!;
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      });
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let X = Math.round(xs[i]! * s); X <= Math.round(xs[i + 1]! * s); X++) this.put(X + this.ox * s, Y + this.oy * s, typeof c === 'function' ? c(X / s, y) : c);
    }
  }
  /** Desenho em texto: cada letra é uma cor da paleta; '.' e espaço são transparentes. */
  stamp(x: number, y: number, rows: readonly string[], pal: Record<string, RGBA>, flip = false): void {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { const c = pal[ch]; if (c) this.set(x + (flip ? row.length - 1 - i : i), y + j, c); }));
  }
  /** Contorno por fora da silhueta. */
  outline(c: RGBA): this {
    for (let pass = 0; pass < (this.s < 2 ? 1 : 2); pass++) {
      if (this.x1 < 0) return this;
      const W = this.w, src = this.d.slice(), op = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < this.h && src[(y * W + x) * 4 + 3]! > 100;
      const ax = Math.max(0, this.x0 - 1), ay = Math.max(0, this.y0 - 1), bx = Math.min(W - 1, this.x1 + 1), by = Math.min(this.h - 1, this.y1 + 1);
      for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) if (!op(x, y) && (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1))) this.put(x, y, c);
    }
    return this;
  }
  /** Cola outra imagem; `dx`, `dy` em pixels de verdade. */
  blit(src: Img, dx = 0, dy = 0, flip = false): void {
    if (src.x1 < 0) return;
    for (let y = src.y0; y <= src.y1; y++) for (let x = src.x0; x <= src.x1; x++) {
      const i = (y * src.w + x) * 4;
      if (src.d[i + 3]! > 0) this.put((flip ? src.w - 1 - x : x) + dx, y + dy, [src.d[i]!, src.d[i + 1]!, src.d[i + 2]!, src.d[i + 3]!]);
    }
  }
  save(file: string): void { writeFileSync(file, encodePng(this.w, this.h, this.d)); }
}

/** Ruído suave determinístico, para gramado, margens de rio e rochas. */
export function noise(seed: number): (x: number, y: number) => number {
  const h = (x: number, y: number): number => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = h(x0, y0), b = h(x0 + 1, y0), c = h(x0, y0 + 1), d = h(x0 + 1, y0 + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
export function seeded(seed: number): () => number {
  let s = seed | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
