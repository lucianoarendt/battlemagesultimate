import type { Camera } from './camera.ts';

const STAMP = 64;
const stamps = new Map<string, HTMLCanvasElement>();
function stamp(color: string): HTMLCanvasElement {
  let c = stamps.get(color);
  if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = STAMP;
  const g = c.getContext('2d')!, r = g.createRadialGradient(STAMP / 2, STAMP / 2, 0, STAMP / 2, STAMP / 2, STAMP / 2);
  // Degraus em vez de degradê liso: luz com cara de pixel art.
  for (let i = 0; i < 6; i++) { const a = Math.round(((1 - i / 6) ** 1.6) * 255).toString(16).padStart(2, '0'); r.addColorStop(i / 6, color + a); r.addColorStop(Math.min(1, (i + 0.7) / 6), color + a); }
  r.addColorStop(1, `${color}00`);
  g.fillStyle = r; g.fillRect(0, 0, STAMP, STAMP);
  stamps.set(color, c);
  return c;
}

/** O foco já no tamanho de uso: no lugar certo e sem esticar, pintá-lo custa um terço. Os menos usados saem primeiro. */
const KEEP = 160, BIG = 130, sized = new Map<string, HTMLCanvasElement>();
function stampOf(color: string, size: number): HTMLCanvasElement {
  const id = `${color}${size}`, had = sized.get(id);
  if (had) { sized.delete(id); sized.set(id, had); return had; }
  const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')!.drawImage(stamp(color), 0, 0, size, size);
  sized.set(id, c); if (sized.size > KEEP) sized.delete(sized.keys().next().value!);
  return c;
}

/** Luz ambiente multiplicada sobre a cena, com focos somados. Metade da resolução. */
export class Lighting {
  private readonly c = document.createElement('canvas');
  private readonly g = this.c.getContext('2d')!;
  private lights: { x: number; y: number; r: number; color: string; k: number }[] = [];

  add(x: number, y: number, r: number, color: string, k = 1): void { this.lights.push({ x, y, r, color, k }); }

  apply(out: CanvasRenderingContext2D, cam: Camera, ambient: string): void {
    // A malha da luz anda com o mundo, de dois em dois pontos: um foco parado não treme quando a vista anda.
    const ox = cam.ox & 1, oy = cam.oy & 1, X = cam.ox - ox, Y = cam.oy - oy, w = Math.ceil(cam.w / 2) + 1, h = Math.ceil(cam.h / 2) + 1, g = this.g;
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = ambient; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (const l of this.lights) if (cam.sees(l.x, l.y, l.r)) {
      g.globalAlpha = Math.min(1, l.k); const r = Math.round(l.r);
      if (r > BIG) g.drawImage(stamp(l.color), (l.x - l.r - X) / 2, (l.y - l.r - Y) / 2, l.r, l.r); else if (r > 0) g.drawImage(stampOf(l.color, r), Math.round((l.x - r - X) / 2), Math.round((l.y - r - Y) / 2));
    }
    out.save(); out.globalCompositeOperation = 'multiply'; out.imageSmoothingEnabled = false;
    out.drawImage(this.c, -ox, -oy, w * 2, h * 2);
    // Halo leve por cima: magia brilha mesmo de dia.
    out.globalCompositeOperation = 'lighter';
    for (const l of this.lights) if (l.k > 0.3 && cam.sees(l.x, l.y, l.r)) { const r = l.r * 0.62; out.globalAlpha = Math.min(1, l.k) * 0.2; out.drawImage(stamp(l.color), l.x - r - cam.ox, l.y - r - cam.oy, r * 2, r * 2); }
    out.restore();
    this.lights = [];
  }
}
