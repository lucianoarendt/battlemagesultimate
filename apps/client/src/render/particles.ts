import type { Camera } from './camera.ts';

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; drag: number; life: number; max: number; size: number; c: readonly string[]; glow: boolean; /** Suspensa no ar enquanto o tempo está parado. */ held?: boolean }
interface Ring { x: number; y: number; r0: number; r1: number; life: number; max: number; c: string; w: number; flat: boolean }
interface Line { pts: number[]; life: number; max: number; c: string; w: number }
interface Label { x: number; y: number; text: string; life: number; max: number; c: string; big: boolean; vx: number }
interface Decal { x: number; y: number; r: number; life: number; max: number; c: string }

const MAX = 900;
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

export interface Burst { n: number; c: readonly string[]; speed?: number; up?: number; g?: number; life?: number; size?: number; spread?: number; angle?: number; arc?: number; drag?: number; glow?: boolean; z?: number; flat?: boolean }

/** Tudo que é efêmero: faíscas, anéis, raios, números e manchas. Só visual, fora da simulação. */
export class Particles {
  private ps: P[] = []; private rings: Ring[] = []; private lines: Line[] = []; private labels: Label[] = []; private decals: Decal[] = [];

  clear(): void { this.ps = []; this.rings = []; this.lines = []; this.labels = []; this.decals = []; }

  private holding = false;
  /** O que já estava no ar fica suspenso; o que nascer depois segue a vida. */
  hold(on: boolean): void {
    if (on === this.holding) return;
    this.holding = on; for (const p of this.ps) p.held = on;
  }

  burst(x: number, y: number, b: Burst): void {
    const sp = b.speed ?? 60, spread = b.spread ?? 2;
    for (let i = 0; i < b.n && this.ps.length < MAX; i++) {
      const a = b.arc === undefined ? rnd(0, Math.PI * 2) : (b.angle ?? 0) + rnd(-b.arc / 2, b.arc / 2), v = rnd(sp * 0.3, sp), life = (b.life ?? 0.5) * rnd(0.6, 1.2);
      this.ps.push({ x: x + rnd(-spread, spread), y: y + rnd(-spread, spread) * 0.6, z: b.z ?? 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (b.flat === false ? 1 : 0.7), vz: rnd(0.3, 1) * (b.up ?? 0), g: b.g ?? 0, drag: b.drag ?? 2.5, life, max: life, size: b.size ?? 2, c: b.c, glow: b.glow ?? false });
    }
  }
  ring(x: number, y: number, r0: number, r1: number, c: string, life = 0.35, w = 2, flat = true): void { this.rings.push({ x, y, r0, r1, life, max: life, c, w, flat }); }
  /** Raio quebrado entre dois pontos. */
  bolt(x0: number, y0: number, x1: number, y1: number, c: string, life = 0.18, w = 2, jag = 9): void {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 18)), pts = [x0, y0];
    for (let i = 1; i < n; i++) pts.push(x0 + ((x1 - x0) * i) / n + rnd(-jag, jag), y0 + ((y1 - y0) * i) / n + rnd(-jag, jag));
    pts.push(x1, y1);
    this.lines.push({ pts, life, max: life, c, w });
  }
  label(x: number, y: number, text: string, c: string, big = false): void { this.labels.push({ x: x + rnd(-6, 6), y: y - 48, text, life: big ? 1.1 : 0.8, max: big ? 1.1 : 0.8, c, big, vx: rnd(-10, 10) }); }
  scorch(x: number, y: number, r: number, c: string, life = 6): void { if (this.decals.length > 40) this.decals.shift(); this.decals.push({ x, y, r, life, max: life, c }); }

  update(dt: number): void {
    for (const p of this.ps) {
      if (p.held) continue;
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.g * dt;
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k;
      if (p.z < 0) { p.z = 0; p.vz *= -0.35; }
    }
    this.ps = this.ps.filter((p) => p.life > 0);
    for (const l of [this.rings, this.lines, this.labels, this.decals]) for (const e of l) e.life -= dt;
    this.rings = this.rings.filter((e) => e.life > 0); this.lines = this.lines.filter((e) => e.life > 0); this.labels = this.labels.filter((e) => e.life > 0); this.decals = this.decals.filter((e) => e.life > 0);
    for (const l of this.labels) { l.y -= dt * 34 * (l.life / l.max); l.x += l.vx * dt; }
  }

  drawGround(g: CanvasRenderingContext2D): void {
    for (const d of this.decals) {
      g.globalAlpha = Math.min(0.5, (d.life / d.max) * 0.8); g.fillStyle = d.c;
      for (let y = -Math.round(d.r * 0.55); y <= d.r * 0.55; y += 2) { const w = Math.sqrt(1 - (y / (d.r * 0.56)) ** 2) * d.r; g.fillRect(Math.round(d.x - w + ((y * 7) & 3)), Math.round(d.y + y), Math.round(w * 2), 2); }
    }
    g.globalAlpha = 1;
  }
  draw(g: CanvasRenderingContext2D, cam: Camera, glow: boolean): void {
    if (glow) g.globalCompositeOperation = 'lighter';
    for (const p of this.ps) {
      if (p.glow !== glow || !cam.sees(p.x, p.y, 10)) continue;
      const t = 1 - p.life / p.max, s = t > 0.7 ? Math.max(1, p.size - 1) : p.size;
      g.fillStyle = p.c[Math.min(p.c.length - 1, Math.floor(t * p.c.length))]!;
      g.fillRect(Math.round(p.x), Math.round(p.y - p.z), s, s);
    }
    if (glow) {
      for (const r of this.rings) {
        const t = 1 - r.life / r.max, rad = r.r0 + (r.r1 - r.r0) * (1 - (1 - t) ** 3);
        g.globalAlpha = 1 - t; g.strokeStyle = r.c; g.lineWidth = Math.max(1, r.w * (1 - t * 0.6));
        g.beginPath(); g.ellipse(r.x, r.y, Math.max(0, rad), Math.max(0, r.flat ? rad * 0.86 : rad), 0, 0, Math.PI * 2); g.stroke();
      }
      for (const l of this.lines) {
        g.globalAlpha = l.life / l.max;
        for (const [w, c] of [[l.w + 3, l.c], [l.w, '#ffffff']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < l.pts.length; i += 2) g.lineTo(Math.round(l.pts[i]!), Math.round(l.pts[i + 1]!)); g.stroke(); }
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  drawLabels(g: CanvasRenderingContext2D): void {
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (const l of this.labels) {
      g.font = `${l.big ? 20 : 10}px BattleMages`; g.globalAlpha = Math.min(1, (l.life / l.max) * 2.5);
      const x = Math.round(l.x), y = Math.round(l.y);
      g.fillStyle = '#140b12'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]] as const) g.fillText(l.text, x + dx, y + dy);
      g.fillStyle = l.c; g.fillText(l.text, x, y);
    }
    g.globalAlpha = 1;
  }
}
