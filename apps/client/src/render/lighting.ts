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

/** Luz ambiente multiplicada sobre a cena, com focos somados. Metade da resolução. */
export class Lighting {
  private readonly c = document.createElement('canvas');
  private readonly g = this.c.getContext('2d')!;
  private lights: { x: number; y: number; r: number; color: string; k: number }[] = [];

  add(x: number, y: number, r: number, color: string, k = 1): void { this.lights.push({ x, y, r, color, k }); }

  apply(out: CanvasRenderingContext2D, cam: Camera, ambient: string): void {
    const w = Math.ceil(cam.w / 2), h = Math.ceil(cam.h / 2), g = this.g;
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = ambient; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (const l of this.lights) if (cam.sees(l.x, l.y, l.r)) { g.globalAlpha = Math.min(1, l.k); g.drawImage(stamp(l.color), (l.x - l.r - cam.ox) / 2, (l.y - l.r - cam.oy) / 2, l.r, l.r); }
    out.save(); out.globalCompositeOperation = 'multiply'; out.imageSmoothingEnabled = false;
    out.drawImage(this.c, 0, 0, w * 2, h * 2);
    // Halo leve por cima: magia brilha mesmo de dia.
    out.globalCompositeOperation = 'lighter';
    for (const l of this.lights) if (l.k > 0.3 && cam.sees(l.x, l.y, l.r)) { const r = l.r * 0.62; out.globalAlpha = Math.min(1, l.k) * 0.2; out.drawImage(stamp(l.color), l.x - r - cam.ox, l.y - r - cam.oy, r * 2, r * 2); }
    out.restore();
    this.lights = [];
  }
}
