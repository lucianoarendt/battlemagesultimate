import { clamp } from '@bm/sim';

const TARGET_H = 400, TARGET_W = 660;

/** Janela do mundo em pixels de arte. A escala é inteira, para o pixel nunca entortar. */
export class Camera {
  x = 0; y = 0; w = 640; h = 360; scale = 2;
  shakeX = 0; shakeY = 0;
  private trauma = 0;
  private ready = false;
  /** Mostra a arena inteira (dois jogadores na mesma tela). */
  fit: { w: number; h: number } | null = null;

  /** Altura mínima da vista, para um chefe que não cabe na comum. Aceita meia escala; 0 é a vista comum. */
  wide = 0;

  /** Pontos pintados por ponto do mundo: metade na vista larga de um aparelho que não dá conta dela (`soft`). */
  grain = 1; soft = false;

  resize(pw: number, ph: number): void {
    this.grain = 1;
    if (this.fit) { this.scale = Math.min(pw / this.fit.w, ph / this.fit.h); this.w = Math.ceil(pw / this.scale); this.h = Math.ceil(ph / this.scale); return; }
    this.scale = Math.max(1, Math.round(Math.min(ph / TARGET_H, pw / TARGET_W)));
    if (this.wide) this.scale = Math.min(this.scale, Math.max(1, Math.floor((ph / this.wide) * 2) / 2));
    if (this.wide && this.soft && this.scale < 2) this.grain = 0.5;
    this.w = Math.ceil(pw / this.scale); this.h = Math.ceil(ph / this.scale);
  }
  shake(v: number): void { this.trauma = Math.min(1, this.trauma + v); }
  reset(): void { this.ready = false; this.trauma = 0; }

  follow(tx: number, ty: number, mapW: number, mapH: number, dt: number, allowShake: boolean, /** Quanto a vista pode passar do alto do mapa. */ sky = 0): void {
    const bound = (t: number, view: number, size: number): number => (view >= size ? (size - view) / 2 : clamp(t - view / 2, 0, size - view));
    const gx = bound(tx, this.w, mapW), gy = sky && ty - 14 < this.h / 2 ? Math.max(-sky, ty - 14 - this.h / 2) : bound(ty - 14, this.h, mapH);
    const k = this.ready ? 1 - Math.exp(-dt * 9) : 1;
    this.ready = true;
    this.x += (gx - this.x) * k; this.y += (gy - this.y) * k;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const s = allowShake ? this.trauma ** 2 * 7 : 0, t = performance.now() / 1000;
    this.shakeX = Math.round(Math.sin(t * 71) * s); this.shakeY = Math.round(Math.cos(t * 83) * s);
  }
  get ox(): number { return Math.round(this.x) + this.shakeX; }
  get oy(): number { return Math.round(this.y) + this.shakeY; }
  sees(x: number, y: number, m = 60): boolean { return x > this.x - m && y > this.y - m && x < this.x + this.w + m && y < this.y + this.h + m; }
}
