import { FIRE, type Sheet, type V, bend, clamp01, keys, mixv, noise, stride } from './mor.ts';

/**
 * A Bigorna, montada peça por peça a cada quadro, como o Lenhador-Mor. O tronco é uma bigorna de verdade, a cintura é um fole
 * que enche e esvazia, a cabeça é o sino da vila, o braço direito é um martelo a vapor, o esquerdo uma tenaz, e nas costas vai o
 * cadinho. Olha para a direita, com o chão em y = 0.
 */
type G = CanvasRenderingContext2D;
export type AnvilLimb = 'pernas' | 'tronco' | 'sino' | 'martelo' | 'tenaz' | 'cadinho';
export interface AnvilLoose { x: number; y: number; a?: number; hide?: boolean }
export interface AnvilPose {
  /** Segundos. */ t: number; bob: number; lean: number; feet: readonly [V, V];
  /** Centro do martelo e a inclinação dele. */ hammer: V; tilt: number; /** Cabeça do martelo em brasa. */ glow: boolean;
  /** Junta da tenaz, para onde aponta e quanto está aberta (0 a 1). */ tongs: V; aim: number; grip: number;
  /** Haste do cadinho: ângulo, quanto se estica, e quanto o cadinho vira. */ crane: number; lift: number; tip: number;
  /** Metal caindo do cadinho até uma linha no chão. */ pour?: { a: number; len: number; k: number } | null;
  /** Fole da cintura: -1 vazio, 0 em repouso, 1 cheio. */ air: number;
  /** Balanço do sino e do badalo, em radianos. */ toll: number; clap: number;
  heat: number; /** 0 apagados, 1 âmbar, 2 em brasa. */ eyes: 0 | 1 | 2; /** Placas rachadas, 0 a 3. */ cracks: number;
  /** O sino como a vila o fez, ainda sem rosto. */ plain?: boolean;
  loose?: Partial<Record<AnvilLimb, AnvilLoose>>;
}
const HIP = -54, WAIST = 26, CROWN = -142;
/** Onde cada peça solta gira. */
const PIVOT: Record<AnvilLimb, V> = { pernas: [0, -28], tronco: [0, -40], sino: [0, -110], martelo: [50, -58], tenaz: [-60, -58], cadinho: [-36, -90] };
export const ANVIL: AnvilPose = { t: 0, bob: 0, lean: 0, feet: [[-32, 0], [32, 0]], hammer: [100, -66], tilt: 0, glow: false, tongs: [-98, -76], aim: 1.75, grip: 0.35, crane: -0.2, lift: 0, tip: 0, air: 0, toll: 0, clap: 0, heat: 0.8, eyes: 1, cracks: 0 };

export function drawAnvil(g: G, sheet: Sheet, p: AnvilPose): void {
  const { img, meta, k } = sheet;
  const part = (id: string, [x, y]: V, a = 0, sx = 1, sy = sx, f = 0): void => {
    const m = meta[`big_${id}`]; if (!m) return;
    g.save(); g.translate(Math.round(x * k) / k, Math.round(y * k) / k); if (a) g.rotate(a); g.scale(sx / k, sy / k); g.drawImage(img, m.x + f * m.w, m.y, m.w, m.h, -m.ax, -m.ay, m.w, m.h); g.restore();
  };
  const block = (x: number, y: number, s: number, c: string): void => { g.fillStyle = c; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.ceil(s), Math.ceil(s)); };
  const c = Math.cos(p.lean), s = Math.sin(p.lean), hips = HIP + p.bob, tall = WAIST * (1 + p.air * 0.6);
  /** Ponto do tronco, medido da base da bigorna. */
  const up = (x: number, y: number): V => { const v = y - 12 - tall; return [x * c - v * s, hips + x * s + v * c]; };
  const loose = (l: AnvilLimb, draw: () => void): void => { const o = p.loose?.[l]; if (o?.hide) return; g.save(); if (o) { g.translate(o.x, o.y); if (o.a) { const [x, y] = l === 'pernas' ? PIVOT.pernas : up(...PIVOT[l]); g.translate(x, y); g.rotate(o.a); g.translate(-x, -y); } } draw(); g.restore(); };
  /** Braço de dois ossos; se o alvo está longe, um pistão sai do punho. */
  const arm = (at: V, to: V, side: number): void => {
    const q = bend(at, to, 48, 42, side), rod = q.reach - 42; part('braco', at, q.a1);
    if (rod > 1) part('haste', [q.mid[0] + Math.cos(q.a2) * 38, q.mid[1] + Math.sin(q.a2) * 38], q.a2, (rod + 6) / 24, 1);
    part('punho', q.mid, q.a2);
  };

  loose('tenaz', () => {
    const at = up(-60, -58); arm(at, p.tongs, -1); const open = 0.12 + p.grip * 0.75;
    part('garra', p.tongs, p.aim - open + 0.2, 1, 1); part('garra', p.tongs, p.aim + open - 0.2, 1, -1); part('polia', p.tongs, p.t * 0.6, 0.7); part('ombro', at, p.lean);
  });
  let lip: V = [0, 0];
  loose('cadinho', () => {
    const at = up(-36, -66), a = p.lean + p.crane, long = 1 + p.lift * 0.7, tipAt: V = [at[0] + Math.sin(a) * 54 * long, at[1] - Math.cos(a) * 54 * long], r = p.tip + Math.sin(p.t * 1.7) * 0.03;
    part('haste_cadinho', at, a, 1, long); part('cadinho', tipAt, r); lip = [tipAt[0] + Math.cos(r) * 31 + Math.sin(r) * 13, tipAt[1] + Math.sin(r) * 31 - Math.cos(r) * 13];
    for (let n = 0; n < 5; n++) { const q = (p.t * 0.7 + n / 5) % 1; g.globalAlpha = 0.45 * (1 - q); block(tipAt[0] - 6 + Math.sin(p.t * 3 + n * 2) * 9 - q * 10, tipAt[1] - 18 - q * 34, 5 + q * 9, q < 0.3 ? '#ff9a3d' : '#8f8494'); } g.globalAlpha = 1;
  });
  loose('pernas', () => {
    for (const i of [0, 1] as const) { const [fx, fy] = p.feet[i], hip: V = [i ? 20 : -20, hips + 6], leg = bend(hip, [fx, fy - 10], 26, 32, i ? -1 : 1); part('coxa', hip, leg.a1); part('canela', leg.mid, leg.a2, leg.reach / 32, 1); part('pe', [fx, fy - 1]); }
    part('quadril', [0, hips]);
  });
  loose('tronco', () => {
    for (let i = 0; i < 3; i++) { const v = -10 - (tall + 4) * ((i + 0.5) / 3); part('dobra', [-v * s, hips + v * c], p.lean, 1 - p.air * 0.06 * (i === 1 ? -1.6 : 1), 0.7 + p.air * 0.45); }
    const o = up(0, 0); part('corpo', o, p.lean, 1, 1, p.cracks);
    // a forja acesa no meio do corpo
    g.save(); g.translate(...o); g.rotate(p.lean); const step = 3;
    for (let x = -21; x <= 21; x += step) for (let y = -50; y <= -13; y += step) {
      if ((x / 22) ** 2 + (Math.min(0, y + 30) / 19) ** 2 > 0.98) continue;
      const h = (y + 50) / 36, v = p.heat * (0.4 + h * 0.7 - Math.abs(x) / 60) + 0.22 * Math.sin(x * 0.35 + p.t * 7) * Math.sin(y * 0.24 + p.t * 11) - 0.1 + noise(Math.floor(p.t * 14) * 7 + x * 3 + y) * 0.12;
      g.fillStyle = v > 0.18 ? FIRE[Math.min(3, Math.floor(v * 3.1))]! : '#1c0a08'; g.fillRect(x - 1, y - 1, step + 0.6, step + 0.6);
    }
    g.restore(); part('grade', up(0, -30), p.lean);
  });
  loose('sino', () => {
    const at = up(-2, CROWN), a = p.lean * 0.5 + p.toll; part('pescoco', up(-2, -70), p.lean, 1, 2.2);
    part('badalo', [at[0] - Math.sin(a) * 20, at[1] + Math.cos(a) * 20], a + p.clap); part('sino', at, a, 1, 1, p.plain ? 1 : 0);
    if (p.eyes && !p.plain) part('olhos', [at[0] - 9 * Math.cos(a) - 24 * Math.sin(a), at[1] - 9 * Math.sin(a) + 24 * Math.cos(a)], a, 1, 1, p.eyes - 1);
  });
  loose('martelo', () => { const at = up(50, -58); arm(at, p.hammer, 1); part('martelo', p.hammer, p.tilt, 1, 1, p.glow ? 1 : 0); part('ombro', at, p.lean); });
  if (p.pour && p.pour.k > 0) stream(g, lip, p.pour, p.t);
}

/** O metal cai do bico em arco e corre pela linha avisada. */
function stream(g: G, [x, y]: V, j: { a: number; len: number; k: number }, t: number): void {
  const block = (bx: number, by: number, s: number, c: string): void => { g.fillStyle = c; g.fillRect(Math.round(bx - s / 2), Math.round(by - s / 2), Math.ceil(s), Math.ceil(s)); };
  const far = j.len * j.k, ex = Math.cos(j.a) * far, ey = Math.sin(j.a) * far;
  for (const [w, c] of [[13, 0], [9, 1], [5, 2], [2, 3]] as const) for (let i = 0; i <= 26; i++) { const q = i / 26, px = x + (ex - x) * q, py = y + (ey - y) * q * q; block(px + Math.sin(t * 20 + i) * 1.5, py, w * (0.8 + 0.3 * Math.sin(t * 24 + i * 1.3)), FIRE[c]!); }
  for (let i = 0; i < 16; i++) { const q = (t * 2.4 + noise(i)) % 1, a = noise(i + 9) * 6.28; g.globalAlpha = 1 - q; block(ex + Math.cos(a) * q * 34, ey - Math.sin(q * 3.14) * 26 + Math.sin(a) * q * 12, 4 - q * 2, FIRE[1 + (i % 3)]!); } g.globalAlpha = 1;
}

/** Parada, ela respira pelo fole; andando, cada passo bate como marreta. */
export function anvilIdle(t: number, walk: number): AnvilPose {
  const q = t * 0.85, b = Math.sin(t * 2.2), w = Math.sin(q * Math.PI * 2), hop = Math.abs(w);
  return { ...ANVIL, t, air: walk ? w * 0.3 : b * 0.45, bob: walk ? 4 - hop * 7 : 0, lean: walk ? 0.05 + w * 0.05 : b * 0.012, feet: walk ? stride(q, 18, 16) : ANVIL.feet, toll: walk ? -w * 0.14 : Math.sin(t * 1.3) * 0.05, clap: walk ? -w * 0.3 : Math.sin(t * 1.3 - 0.7) * 0.1, heat: 0.8 + 0.12 * Math.sin(t * 5) + b * 0.1, hammer: [100 + (walk ? w * 10 : 0), -66 + b * 3], tongs: [-98 - (walk ? w * 10 : 0), -76 - b * 3], grip: 0.35 + 0.12 * Math.sin(t * 1.9), tip: walk ? w * 0.1 : 0 };
}
/** Badalada: o corpo todo joga o sino para trás e o solta. `k` de 0 a 1. */
export function toll(t: number, k: number): AnvilPose {
  const p = anvilIdle(t, 0), swing = keys(k, [0, 0], [0.4, 0.75], [0.52, -0.62], [0.66, 0.4], [0.8, -0.2], [1, 0]);
  return { ...p, toll: swing, clap: -swing * 0.8, air: keys(k, [0, 0], [0.4, 1], [0.55, -0.7], [1, 0]), lean: keys(k, [0, 0], [0.4, -0.16], [0.52, 0.14], [1, 0]), bob: keys(k, [0, 0], [0.4, -4], [0.52, 9], [1, 0]), hammer: keys<V>(k, [0, p.hammer], [0.4, [112, -150]], [0.52, [116, -128]], [1, p.hammer]), tongs: keys<V>(k, [0, p.tongs], [0.4, [-124, -164]], [0.52, [-126, -140]], [1, p.tongs]), aim: keys(k, [0, p.aim], [0.4, 3.9], [1, p.aim]), grip: 0.9, heat: 0.9 + keys(k, [0, 0], [0.5, 0.6], [1, 0]), eyes: 2 };
}
/** Rachada pela água: tomba para o lado e solta vapor. */
export function stagger(t: number, cracks: number): AnvilPose { const w = Math.sin(t * 7); return { ...anvilIdle(t, 0), cracks, bob: 12, lean: 0.14 + w * 0.05, toll: Math.sin(t * 6) * 0.3, clap: Math.sin(t * 6 + 1) * 0.4, air: -0.6 + w * 0.2, hammer: [92, -36], tilt: 0.25, tongs: [-98, -40], heat: 0.35, eyes: Math.floor(t * 9) % 2 ? 1 : 0, tip: 0.16 * w }; }
export { clamp01, keys, mixv };
