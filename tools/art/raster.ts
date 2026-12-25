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
  /** Origem: as primitivas somam isto às coordenadas. */
  ox = 0; oy = 0;
  readonly w: number;
  readonly h: number;
  constructor(w: number, h: number) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); }

  at(ox: number, oy: number): this { this.ox = ox; this.oy = oy; return this; }

  set(x: number, y: number, c: RGBA): void {
    const px = Math.round(x) + this.ox, py = Math.round(y) + this.oy;
    if (px < 0 || py < 0 || px >= this.w || py >= this.h) return;
    const i = (py * this.w + px) * 4;
    if (c[3] === 255) { this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = 255; return; }
    const a = c[3] / 255, ba = this.d[i + 3]! / 255, oa = a + ba * (1 - a);
    if (oa === 0) return;
    for (let k = 0; k < 3; k++) this.d[i + k] = Math.round((c[k]! * a + this.d[i + k]! * ba * (1 - a)) / oa);
    this.d[i + 3] = Math.round(oa * 255);
  }
  alpha(x: number, y: number): number {
    const px = Math.round(x) + this.ox, py = Math.round(y) + this.oy;
    return px < 0 || py < 0 || px >= this.w || py >= this.h ? 0 : this.d[(py * this.w + px) * 4 + 3]!;
  }
  clearPx(x: number, y: number): void {
    const px = Math.round(x) + this.ox, py = Math.round(y) + this.oy;
    if (px >= 0 && py >= 0 && px < this.w && py < this.h) this.d.fill(0, (py * this.w + px) * 4, (py * this.w + px) * 4 + 4);
  }
  rect(x: number, y: number, w: number, h: number, c: RGBA): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGBA, w = 1): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
      for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) this.set(x + a - Math.floor((w - 1) / 2), y + b - Math.floor((w - 1) / 2), c);
    }
  }
  /** Elipse iluminada de cima e da esquerda. */
  ball(cx: number, cy: number, rx: number, ry: number, r: Ramp, light = 0): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const u = (x - cx) / (rx + 0.3), v = (y - cy) / (ry + 0.3);
      const k = u * u + v * v;
      if (k > 1) continue;
      const l = 0.52 - u * 0.33 - v * 0.42 + Math.sqrt(1 - k) * 0.18 + light;
      this.set(x, y, tone(r, l, x, y));
    }
  }
  disc(cx: number, cy: number, r: number, c: RGBA): void {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.2) this.set(x, y, c);
  }
  ring(cx: number, cy: number, r: number, w: number, c: RGBA, sy = 1): void {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, (y - cy) / sy);
      if (d <= r + 0.3 && d > r - w + 0.3) this.set(x, y, c);
    }
  }
  /** Membro cônico iluminado: mangas, pernas, chifres. */
  limb(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, r: Ramp, light = 0): void {
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1) + 1;
    for (let y = Math.floor(Math.min(y0, y1) - m); y <= Math.max(y0, y1) + m; y++) for (let x = Math.floor(Math.min(x0, x1) - m); x <= Math.max(x0, x1) + m; x++) {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      const px = x - (x0 + dx * t), py = y - (y0 + dy * t), w = w0 + (w1 - w0) * t;
      if (px * px + py * py > w * w + 0.2) continue;
      this.set(x, y, tone(r, 0.52 - (px * 0.35 + py * 0.45) / Math.max(1, w) + light, x, y));
    }
  }
  poly(pts: readonly (readonly [number, number])[], c: RGBA | ((x: number, y: number) => RGBA)): void {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const xs: number[] = [];
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length]!;
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      });
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]!); x <= Math.round(xs[i + 1]!); x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c);
    }
  }
  /** Desenho em texto: cada letra é uma cor da paleta; '.' e espaço são transparentes. */
  stamp(x: number, y: number, rows: readonly string[], pal: Record<string, RGBA>, flip = false): void {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { const c = pal[ch]; if (c) this.set(x + (flip ? row.length - 1 - i : i), y + j, c); }));
  }
  /** Contorno por fora da silhueta. */
  outline(c: RGBA): this {
    const src = this.d.slice(), op = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[(y * this.w + x) * 4 + 3]! > 100;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (op(x, y) || !(op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1))) continue;
      const i = (y * this.w + x) * 4;
      this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = c[3];
    }
    return this;
  }
  blit(src: Img, dx = 0, dy = 0, flip = false): void {
    const [ox, oy] = [this.ox, this.oy];
    this.at(0, 0);
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const i = (y * src.w + x) * 4;
      if (src.d[i + 3]! > 0) this.set((flip ? src.w - 1 - x : x) + dx, y + dy, [src.d[i]!, src.d[i + 1]!, src.d[i + 2]!, src.d[i + 3]!]);
    }
    this.at(ox, oy);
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
