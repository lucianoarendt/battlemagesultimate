import { type Sheet, type V, clamp01, keys, mix, noise } from './mor.ts';

/**
 * O Ursão, montado peça por peça a cada quadro, sentado e de frente. O chão fica em y = 0. Os braços são curvas de retalho:
 * `arms` diz por onde cada um passa, do ombro à pata, e a mesma marionete serve de parede na luta e de abraço nas cinemáticas.
 */
type G = CanvasRenderingContext2D;
export interface UrsArm { /** Cotovelo, antebraço e pata, contados do chão no meio dele. */ via: readonly V[]; hand: V; /** Pata: deitada, com garras ou de palma aberta. */ paw?: 'pata' | 'garras' | 'palma'; /** Pata erguida, em px. */ lift?: number; /** Passa pela frente da barriga. */ front?: boolean }
export interface UrsPose {
  /** Segundos. */ t: number; bob: number; lean: number; nod: number; tilt: number;
  arms: readonly [UrsArm, UrsArm];
  /** Olhos de botão: 0 acesos, 1 apagados, 2 um deles pendurado. */ eyes: 0 | 1 | 2;
  /** Bordado da boca: 0 sorriso, 1 meio solto, 2 descosturado, 3 soprando. */ smile: 0 | 1 | 2 | 3;
  /** Porta do peito: 0 fechada, 1 escancarada. */ open: number; /** Brilho do motor, 0 a 1,5. */ heat: number;
  /** Cartas gastas: a porta perde a cor. */ spent: boolean;
  /** Pés: 0 sentado, 1 de pé, andando com `step`. */ stand: number; step: number;
  /** Partes que ainda não chegaram ou já se soltaram. */ hide?: readonly UrsPart[];
}
export type UrsPart = 'bracos' | 'corpo' | 'pes' | 'cabeca' | 'olhos' | 'sorriso' | 'brilho' | 'porta';
export const SHOULDER: V = [104, -176];
const NECK: V = [0, -204], CHEST: V = [0, -138];
const rest = (s: 1 | -1): UrsArm => ({ via: [[s * 158, -138], [s * 156, -92]], hand: [s * 104, -58], front: true });
export const URS: UrsPose = { t: 0, bob: 0, lean: 0, nod: 0, tilt: 0, arms: [rest(-1), rest(1)], eyes: 0, smile: 0, open: 0, heat: 0.6, spent: false, stand: 0, step: 0 };

/** Pontos igualmente espaçados numa curva que passa por todos os de `list`. */
function path(list: readonly V[], step: number): { x: number; y: number; a: number }[] {
  const at = (i: number): V => list[Math.max(0, Math.min(list.length - 1, i))]!, fine: V[] = [];
  for (let i = 0; i + 1 < list.length; i++) for (let k = 0; k < 16; k++) { const q = k / 16, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (j: 0 | 1): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * q + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * q * q + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * q ** 3); fine.push([f(0), f(1)]); }
  fine.push(at(list.length - 1)); const out: { x: number; y: number; a: number }[] = []; let left = 0;
  for (let i = 0; i + 1 < fine.length; i++) { const [ax, ay] = fine[i]!, [bx, by] = fine[i + 1]!, d = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax); while (left <= d && d > 0) { out.push({ x: ax + ((bx - ax) * left) / d, y: ay + ((by - ay) * left) / d, a }); left += step; } left -= d; }
  return out;
}
export function drawUrsArm(g: G, sheet: Sheet, arm: UrsArm, side: 1 | -1, from: V = [SHOULDER[0] * side, SHOULDER[1]]): void {
  const { img, meta, k } = sheet, m = meta['urs_manga'], paw = meta[`urs_${arm.paw === 'palma' ? 'palma' : 'pata'}`]; if (!m || !paw) return;
  const pts = path([from, ...arm.via, arm.hand], 29), end = pts.at(-1)!;
  // Do ombro para a pata: cada manga cobre a costura da anterior, e a primeira some atrás do corpo.
  pts.forEach((p, i) => { g.save(); g.translate(Math.round(p.x), Math.round(p.y - (arm.lift ?? 0) * (i / pts.length) ** 2)); g.rotate(p.a); g.drawImage(img, m.x + ((i * 3 + (side > 0 ? 1 : 0)) % m.n) * m.w, m.y, m.w, m.h, -m.ax / k, -m.ay / k, m.w / k, m.h / k); g.restore(); });
  g.save(); g.translate(Math.round(arm.hand[0]), Math.round(arm.hand[1] - (arm.lift ?? 0))); if (arm.paw !== 'palma') { g.rotate(end.a); if (side < 0) g.scale(1, -1); } else g.rotate(side * 0.18);
  g.drawImage(img, paw.x + (arm.paw === 'garras' ? paw.w : 0), paw.y, paw.w, paw.h, -paw.ax / k, -paw.ay / k, paw.w / k, paw.h / k); g.restore();
}
/** `arms`: onde desenhar os braços. Na luta, eles são a parede e vão numa camada à parte. */
export function drawUrsao(g: G, sheet: Sheet, p: UrsPose, arms: 'todos' | 'nenhum' = 'todos'): void {
  const { img, meta, k } = sheet, has = (q: UrsPart): boolean => !p.hide?.includes(q);
  const part = (id: string, [x, y]: V, f = 0, a = 0, sx = 1, sy = 1): void => { const m = meta[`urs_${id}`]; if (!m) return; g.save(); g.translate(Math.round(x * k) / k, Math.round(y * k) / k); if (a) g.rotate(a); g.scale(sx / k, sy / k); g.drawImage(img, m.x + f * m.w, m.y, m.w, m.h, -m.ax, -m.ay, m.w, m.h); g.restore(); };
  const up = p.stand * 46, breath = 1 + Math.sin(p.t * 1.9) * 0.012;
  if (has('pes') && p.stand > 0.3) for (const s of [-1, 1]) part('pe', [s * 62, -Math.max(0, Math.sin(p.step + (s > 0 ? Math.PI : 0))) * 14], 0, s * 0.08, 0.95, 0.95);
  g.save(); g.translate(0, p.bob - up); g.rotate(p.lean);
  if (arms === 'todos' && has('bracos')) for (const [i, s] of [[0, -1], [1, 1]] as const) if (!p.arms[i].front) drawUrsArm(g, sheet, p.arms[i], s);
  if (has('corpo')) {
    g.save(); g.scale(breath, 2 - breath); part('corpo', [0, 0]); g.restore();
    part('vao', CHEST);
  }
  if (has('brilho') && p.heat > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp01(p.heat * (0.35 + 0.65 * p.open) * (0.85 + 0.15 * Math.sin(p.t * 9))); part('brilho', CHEST, Math.floor(p.t * 8) % 3); g.restore(); }
  if (has('porta')) part('porta', [CHEST[0] - 45, CHEST[1]], p.spent ? 1 : 0, 0, mix(1, -0.34, clamp01(p.open)));
  if (has('brilho') && p.heat > 0.8) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp01((p.heat - 0.8) * 0.8); part('brilho', CHEST, 2, 0, 1.7, 1.7); g.restore(); }
  if (has('pes') && p.stand <= 0.3) for (const s of [-1, 1]) part('pe', [s * 88, 14], 0, s * 0.16);
  if (arms === 'todos' && has('bracos')) for (const [i, s] of [[0, -1], [1, 1]] as const) if (p.arms[i].front) drawUrsArm(g, sheet, p.arms[i], s, [s * 116, -168]);
  if (has('cabeca')) {
    g.save(); g.translate(NECK[0], NECK[1] + p.nod); g.rotate(p.tilt); part('cabeca', [0, 0]);
    if (has('olhos')) for (const s of [-1, 1]) part('olho', [s * 48, -98], p.eyes === 2 ? (s > 0 ? 2 : 1) : p.eyes);
    if (has('sorriso')) part('sorriso', [0, -34], p.smile);
    g.restore();
  }
  g.restore();
}

/** Sentado, respirando, com as patas na barriga. */
export const ursIdle = (t: number): UrsPose => ({ ...URS, t, bob: 0, tilt: Math.sin(t * 0.9) * 0.05, nod: Math.sin(t * 1.9) * 2, heat: 0.55 + Math.sin(t * 2.6) * 0.12 });
/** Braços escancarados, à espera de um abraço. `k` de 0 a 1 é o gesto de abrir. */
export function ursOpen(t: number, k = 1): UrsPose {
  const q = keys(k, [0, 0], [0.55, 1.08], [0.8, 0.97], [1, 1]), arm = (s: 1 | -1): UrsArm => ({ via: [[s * mix(158, 164, q), mix(-138, -170, q)], [s * mix(156, 222, q), mix(-92, -186, q)]], hand: [s * mix(104, 278, q), mix(-58, -236, q) + Math.sin(t * 2.2 + s) * 4], paw: q > 0.4 ? 'palma' : 'pata', front: q < 0.4 });
  return { ...ursIdle(t), arms: [arm(-1), arm(1)], tilt: Math.sin(t * 1.1) * 0.07, nod: -5 * q };
}
/** Um abraço que se fecha em volta de alguém à frente da barriga. */
export function ursHug(t: number, k: number): UrsPose {
  const q = clamp01(k), arm = (s: 1 | -1): UrsArm => ({ via: [[s * mix(164, 166, q), mix(-170, -130, q)], [s * mix(222, 146, q), mix(-186, -66, q)]], hand: [s * mix(278, 46, q), mix(-236, -44, q)], paw: q < 0.35 ? 'palma' : 'pata', front: q > 0.3 });
  return { ...ursIdle(t), arms: [arm(-1), arm(1)], nod: 16 * q, tilt: 0.08 * q };
}
/** Pano solto que cai de uma costura desfeita: posição e giro do pedaço `i`, com `k` de 0 a 1. */
export const scrap = (i: number, k: number): { x: number; y: number; a: number } => ({ x: (noise(i * 7) - 0.5) * 240 + Math.sin(k * 5 + i) * 18, y: mix(-60 - noise(i * 3) * 220, 0, k * k), a: (noise(i) - 0.5) * 5 * k });
