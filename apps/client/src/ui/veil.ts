import { calm } from '../settings.ts';

const SCALE = 5, TILE = 256;
interface Mote { x: number; y: number; v: number; s: number; a: number }

/** Nuvem que se repete sem emenda, em tons de transparência. */
function cloud(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = TILE;
  const g = c.getContext('2d')!, img = g.createImageData(TILE, TILE), layers = [4, 8, 16, 32].map((n) => ({ n, v: Float32Array.from({ length: n * n }, Math.random) }));
  const ease = (t: number): number => t * t * (3 - 2 * t);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    let sum = 0, amp = 0.5;
    for (const { n, v } of layers) {
      const fx = (x / TILE) * n, fy = (y / TILE) * n, ix = Math.floor(fx), iy = Math.floor(fy), tx = ease(fx - ix), ty = ease(fy - iy), at = (a: number, b: number): number => v[(b % n) * n + (a % n)]!;
      sum += amp * ((at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty); amp /= 2;
    }
    img.data[(y * TILE + x) * 4 + 3] = Math.max(0, Math.min(1, (sum - 0.42) * 2.6)) * 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Noite e névoa atrás das telas. Fica entre a arena e a interface. */
export class Veil {
  readonly el = document.createElement('canvas');
  private readonly g = this.el.getContext('2d')!;
  private readonly fog = cloud();
  private readonly tinted = [document.createElement('canvas'), document.createElement('canvas')] as const;
  private readonly half = document.createElement('canvas');
  private readonly motes: Mote[] = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: 0.012 + Math.random() * 0.03, s: Math.random() * 6, a: 0.2 + Math.random() * 0.8 }));
  private shade = 0; private colors: [string, string] = ['', '']; private t = Math.random() * 100; private stale = true; private wait = 0;

  constructor() { this.el.id = 'veil'; this.el.setAttribute('aria-hidden', 'true'); for (const c of this.tinted) c.width = c.height = TILE; addEventListener('resize', () => { this.stale = true; }); }

  /** `shade` 0 some; 1 tapa a arena. As duas cores tingem a névoa da esquerda e da direita. */
  set(shade: number, left = '#6a5acd', right = left): void {
    if (shade !== this.shade) this.stale = true;
    this.shade = shade; this.el.style.display = shade ? '' : 'none';
    [left, right].forEach((color, i) => {
      if (this.colors[i] === color) return;
      this.colors[i] = color; this.stale = true;
      const g = this.tinted[i as 0 | 1].getContext('2d')!;
      g.globalCompositeOperation = 'copy'; g.drawImage(this.fog, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, TILE, TILE);
    });
  }

  tick(dt: number): void {
    if (!this.shade || (calm() && !this.stale)) return;
    // A névoa é lenta: 24 quadros por segundo bastam e poupam quem não tem placa de vídeo.
    this.t += dt; this.wait -= dt;
    if (this.wait > 0 && !this.stale) return;
    this.wait = 1 / 24; this.stale = false;
    const { el, g, t } = this, w = Math.ceil(innerWidth / SCALE), h = Math.ceil(innerHeight / SCALE);
    if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    g.globalCompositeOperation = 'copy'; g.globalAlpha = this.shade; g.fillStyle = '#07060d'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    this.tinted.forEach((fog, side) => {
      const half = this.half.getContext('2d')!;
      if (this.half.width !== w || this.half.height !== h) { this.half.width = w; this.half.height = h; }
      half.globalCompositeOperation = 'source-over'; half.clearRect(0, 0, w, h);
      for (const [k, speed, alpha] of [[1.6, 2.2, 0.42], [0.9, -3.7, 0.24]] as const) {
        const size = TILE * k, ox = (((t * speed) % size) + size) % size;
        half.globalAlpha = alpha * (0.85 + 0.15 * Math.sin(t * 0.4 + side));
        for (let x = -ox; x < w; x += size) half.drawImage(fog, x, h - size * 0.92 + Math.sin(t * 0.17) * 5, size, size);
      }
      // As duas cores se dissolvem uma na outra no meio da tela.
      const fade = half.createLinearGradient(w * 0.3, 0, w * 0.7, 0);
      fade.addColorStop(side, '#000'); fade.addColorStop(1 - side, '#0000');
      half.globalAlpha = 1; half.globalCompositeOperation = 'destination-in'; half.fillStyle = fade; half.fillRect(0, 0, w, h);
      g.globalAlpha = 1; g.drawImage(this.half, 0, 0);
    });
    g.fillStyle = '#e4dcff';
    for (const m of this.motes) {
      const y = 1 - ((m.y + t * m.v) % 1), x = m.x + Math.sin(t * 0.5 + m.s) * 0.012;
      g.globalAlpha = m.a * Math.sin(y * Math.PI) * (0.5 + 0.5 * Math.sin(t * 1.7 + m.s)); g.fillRect(x * w, y * h, 1, 1);
    }
  }
}
