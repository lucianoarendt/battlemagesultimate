import { PROJECTILES, type Projectile, RELEASE_LOCK, ZONES, type Zone, secs, spec } from '@bm/sim';
import { GIANTS, blit } from './assets.ts';

/** Os espíritos da Floresta Amaldiçoada: à espera na árvore, em corrida e se desfazendo. Tudo sai do estado, então quem reconecta vê o quadro certo. */
type G = CanvasRenderingContext2D;
interface Beast { sprite: string; /** Poleiro na árvore, em relação ao pé dela; `x` acompanha o lado para onde vai. */ perch: readonly [number, number]; /** Altura em que corre. */ fly: number; /** Quadros por segundo e altura do salto de saída. */ pace: number; leap: number; scale: number; /** Recuo do desenho: a cabeça é que acerta. */ back: number; tilt: number; shade: number }
export const SPIRITS: Record<string, Beast> = {
  spirit_crow: { sprite: 'crow', perch: [62, 172], fly: 20, pace: 15, leap: 14, scale: 0.9, back: 6, tilt: 1.1, shade: 9 },
  spirit_wolf: { sprite: 'wolf', perch: [34, 0], fly: -7, pace: 14, leap: 26, scale: 0.8, back: 24, tilt: 0.75, shade: 22 },
  spirit_stag: { sprite: 'stag', perch: [30, 0], fly: -9, pace: 12, leap: 34, scale: 0.85, back: 26, tilt: 0.6, shade: 30 },
};
const RUN = 6, GONE = 8, SEEN = 0.82;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/** Desenha de perfil para o lado `a`. Quando sobe ou desce, o corpo inclina e encurta, como visto de três quartos. */
function put(g: G, img: HTMLImageElement, b: Beast, frame: number, x: number, y: number, a: number, alpha: number): void {
  const left = Math.cos(a) < 0, pitch = Math.max(-b.tilt, Math.min(b.tilt, Math.asin(Math.sin(a)) * 0.6));
  g.save(); g.globalAlpha *= alpha; g.translate(Math.round(x), Math.round(y)); g.scale((left ? -1 : 1), 1); g.rotate(pitch); g.scale(0.58 + 0.42 * Math.abs(Math.cos(a)), 1);
  blit(g, img, GIANTS.roberson[b.sprite]!, frame, -b.back, 0, 0, b.scale); g.restore();
}

/** Antes de partir: surge na árvore, encara a presa, agacha e trava o rumo. */
export function drawWaiting(g: G, img: HTMLImageElement, z: Zone, t: number, clock: number): void {
  const sp = spec(ZONES, z.s), d = secs(sp.delay), b = SPIRITS[sp.releases!.id]; if (!b || t <= 0 || t >= d) return;
  const k = t / d, side = z.s === 'crow_call' ? (z.id % 2 ? 1 : -1) : Math.cos(z.a) < 0 ? -1 : 1, set = t > d - secs(RELEASE_LOCK);
  const x = z.x + side * b.perch[0], y = z.y - b.perch[1] - b.fly * (b.perch[1] ? 0 : 1) + (set ? 0 : Math.sin(clock * 5) * 1.5);
  put(g, img, b, k < 0.18 ? GONE + 2 : k < 0.32 ? GONE + 1 : k < 0.45 ? GONE : set && t < d - secs(RELEASE_LOCK) * 0.45 ? RUN : set ? RUN + 1 : RUN, x, y, z.a, SEEN * clamp01(k * 4));
}

/** No chão, o caminho que a criatura vai tomar: cresce no aviso e acende quando o rumo trava. */
export function drawTrail(g: G, z: Zone, t: number): void {
  const sp = spec(ZONES, z.s), d = secs(sp.delay), beast = sp.releases!; if (t <= 0 || t >= d) return;
  const k = clamp01(t / (d - secs(RELEASE_LOCK))), set = t > d - secs(RELEASE_LOCK), len = Math.min(330, beast.speed * beast.life) * (beast.homing ? 0.45 : 1) * k, c = Math.cos(z.a), s = Math.sin(z.a);
  for (let q = 40; q < len; q += 26) {
    const x = z.x + c * q, y = z.y + s * q, w = beast.radius * 0.8;
    g.globalAlpha = (set ? 0.85 : 0.4) * (1 - q / 420); g.strokeStyle = set ? '#e8fff0' : '#7dff8a'; g.lineWidth = set ? 4 : 2;
    g.beginPath(); g.moveTo(x - c * 8 - s * w, y - s * 8 + c * w); g.lineTo(x + c * 4, y + s * 4); g.lineTo(x - c * 8 + s * w, y - s * 8 - c * w); g.stroke();
  }
  g.globalAlpha = 1;
}

/** Em corrida. No começo ainda vem do poleiro, num salto. */
export function drawSpirit(g: G, img: HTMLImageElement, p: Projectile, t: number): void {
  const b = SPIRITS[p.s]!, sp = spec(PROJECTILES, p.s), a = Math.atan2(p.vy, p.vx), u = clamp01(t / secs(sp.over ?? 0.3)), left = secs(sp.life) - t;
  const side = p.s === 'spirit_crow' ? 0 : Math.cos(a) < 0 ? -1 : 1, up = b.perch[1] * (1 - u) ** 2 + b.leap * Math.sin(u * Math.PI);
  put(g, img, b, Math.floor((t / 30) * b.pace + p.id) % RUN, p.x + side * b.perch[0] * (1 - u), p.y - b.fly - up, a, SEEN * clamp01(0.35 + left / 8));
}

/** O que sobra quando some: o corpo se rasga em névoa, ainda andando um pouco. */
export interface Fading { s: string; x: number; y: number; vx: number; vy: number; age: number }
export function drawFading(g: G, img: HTMLImageElement, f: Fading): void {
  const b = SPIRITS[f.s]!, k = f.age / 0.45, go = 0.16 * (1 - (1 - k) ** 2);
  put(g, img, b, GONE + Math.min(2, Math.floor(k * 3)), f.x + f.vx * go, f.y - b.fly + f.vy * go - k * 10, Math.atan2(f.vy, f.vx), SEEN * (1 - k * 0.6));
}
