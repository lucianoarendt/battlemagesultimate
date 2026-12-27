import { type Sheet, type V, clamp01, keys, mix, noise } from './mor.ts';

/**
 * O Cronômetro, montado peça por peça a cada quadro. De baixo para cima: o pé, a mola que é a corda dele, a caixa de relógio
 * com o pêndulo da Crona atrás do vidro, o rosto sem números e a sirene. Os braços são os dois ponteiros, e os relógios de
 * bolso que o cobrem são o tempo que ele guardou. O chão fica em y = 0, e ele olha para a direita.
 */
type G = CanvasRenderingContext2D;
export type CroLimb = 'pe' | 'mola' | 'corpo' | 'porta' | 'pendulo' | 'hora' | 'minuto' | 'cabeca' | 'sirene' | 'escamas';
/** Deslocamento e giro de uma peça solta, em volta da própria junta. */
export interface CroLoose { x: number; y: number; a?: number; hide?: boolean }
export interface CroPose {
  /** Segundos. */ t: number; bob: number; lean: number; nod: number;
  /** Altura da mola: 0 sem corda, 1 toda esticada. */ coil: number;
  /** Ângulo de cada braço, em radianos: 0 aponta para a frente, positivo desce. */ hour: number; minute: number;
  /** Porta do peito: 0 fechada, 1 escancarada. */ open: number;
  /** Vidro: 0 inteiro, 1 trincado, 2 quebrado. */ glass: 0 | 1 | 2;
  /** Pêndulo: ângulo, e se está lá, partido ou se já saiu. */ swing: number; pendulum: 'inteiro' | 'partido' | 'fora';
  /** Rosto: brilho de 0 a 1, e os ponteiros miúdos que fazem a cara dele. */ lit: number; face: V;
  /** Fenda do cartão. */ mouth: boolean;
  /** Sirene tocando. */ siren: boolean;
  /** Relógios de bolso que ainda o cobrem, de 0 a `SCALES`. */ scales: number;
  /** Fumaça e molas soltas, 0 a 1. */ ruin: number;
  loose?: Partial<Record<CroLimb, CroLoose>>;
}
/** Onde cada relógio de bolso pende, com a base da caixa em y = 0. */
const HANG: readonly V[] = [[-44, -92], [44, -92], [-39, -70], [39, -70], [-41, -47], [41, -47], [-38, -25], [38, -25], [-30, -101], [30, -101], [-12, -104], [12, -104], [-47, -58], [47, -58]];
export const SCALES = HANG.length;
export const CRO: CroPose = { t: 0, bob: 0, lean: 0, nod: 0, coil: 0.8, hour: 0.85, minute: 2.3, open: 0, glass: 0, swing: 0, pendulum: 'inteiro', lit: 0.75, face: [-0.9, 0.9], mouth: false, siren: false, scales: SCALES, ruin: 0 };
/** Altura da base da caixa, conforme a corda. */
export const baseOf = (coil: number): number => -24 - 42 * clamp01(coil);
/** Juntas, contadas da base da caixa. */
const AT = { ombro: [50, -97], dobradica: [-24, -8], eixo: [0, -82], pescoco: [0, -108], sirene: [0, -92] } as const;
/** Comprimento de cada braço, do ombro à ponta. */
export const HOUR = 98, MINUTE = 148;

export function drawChrono(g: G, sheet: Sheet, p: CroPose): void {
  const { img, meta, k } = sheet;
  const part = (id: string, [x, y]: V, a = 0, sx = 1, sy = sx, f = 0): void => {
    const m = meta[`cro_${id}`]; if (!m) return;
    g.save(); g.translate(Math.round(x * k) / k, Math.round(y * k) / k); if (a) g.rotate(a); g.scale(sx / k, sy / k); g.drawImage(img, m.x + f * m.w, m.y, m.w, m.h, -m.ax, -m.ay, m.w, m.h); g.restore();
  };
  const loose = (l: CroLimb, [px, py]: V, draw: () => void): void => { const o = p.loose?.[l]; if (o?.hide) return; g.save(); if (o) { g.translate(o.x + px, o.y + py); if (o.a) g.rotate(o.a); g.translate(-px, -py); } draw(); g.restore(); };
  const glow = (x: number, y: number, r: number, c: string, a: number): void => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = c; for (const q of [1, 0.66, 0.36]) { g.globalAlpha = Math.min(1, a) * 0.16; g.beginPath(); g.arc(x, y, r * q, 0, 7); g.fill(); } g.restore(); };
  const base = baseOf(p.coil), turns = 6;

  loose('pe', [0, 0], () => part('pe', [0, 0]));
  loose('mola', [0, -20], () => { for (let i = 0; i < turns; i++) { const q = i / (turns - 1); part('volta', [Math.sin(p.lean) * -base * q * 0.6, mix(-21, base + p.bob - 1, q)], (i % 2 ? 0.06 : -0.06) * (0.4 + p.coil), 0.86 - q * 0.12); } });

  g.save(); g.translate(0, base + p.bob); g.rotate(p.lean);
  loose('minuto', [-AT.ombro[0], AT.ombro[1]], () => part('minuto', [-AT.ombro[0], AT.ombro[1]], p.minute));
  loose('corpo', [0, -54], () => part('corpo', [0, 0]));
  if (p.pendulum !== 'fora') loose('pendulo', AT.eixo, () => { part('pendulo', AT.eixo, p.swing, 0.92, 0.92, p.pendulum === 'partido' ? 1 : 0); if (p.pendulum === 'inteiro') { const a = Math.PI / 2 + p.swing; glow(AT.eixo[0] + Math.cos(a) * 55, AT.eixo[1] + Math.sin(a) * 55, 26 + p.open * 16, '#b07aff', 0.5 + p.open * 0.5); } });
  loose('porta', AT.dobradica, () => part('porta', AT.dobradica, 0, mix(1, -0.42, clamp01(p.open)), 1, p.glass));
  loose('escamas', [0, -60], () => { for (let i = 0; i < Math.min(SCALES, Math.round(p.scales)); i++) { const [x, y] = HANG[i]!; part('escama', [x, y], Math.sin(p.t * 3.1 + i * 1.9) * 0.12 - p.lean, 0.82, 0.82, i % 4); } });
  g.save(); g.translate(...AT.pescoco); g.rotate(p.nod); g.translate(-AT.pescoco[0], -AT.pescoco[1]);
  loose('cabeca', AT.pescoco, () => {
    const cy = AT.pescoco[1] - 46; part('cabeca', AT.pescoco, 0, 1, 1, p.mouth ? 1 : 0);
    if (p.lit < 0.99) { g.globalAlpha = 0.62 * (1 - clamp01(p.lit)); g.fillStyle = '#1c1018'; g.beginPath(); g.arc(0, cy, 36.5, 0, 7); g.fill(); g.globalAlpha = 1; } else glow(0, cy, 66, '#ffdd7a', p.lit - 0.6);
    // A cara: dois ponteiros miúdos presos no eixo.
    g.lineCap = 'butt'; for (const [i, a] of p.face.entries()) { const x = Math.sin(a), y = -Math.cos(a), n = i ? 25 : 17; g.strokeStyle = '#1a0f18'; g.lineWidth = i ? 3 : 5; g.beginPath(); g.moveTo(-x * 5, cy - y * 5); g.lineTo(x * n, cy + y * n); g.stroke(); } g.fillStyle = '#c83a3a'; g.beginPath(); g.arc(0, cy, 4, 0, 7); g.fill();
    if (p.siren) glow(0, cy - 62, 54, '#ff5a4a', 0.7 + 0.3 * Math.sin(p.t * 22));
    if (!p.loose?.sirene) part('sirene', [0, AT.pescoco[1] + AT.sirene[1]], 0, 0.86, 0.86, p.siren && Math.floor(p.t * 12) % 2 ? 1 : 0);
  });
  if (p.loose?.sirene) loose('sirene', [0, AT.pescoco[1] + AT.sirene[1]], () => part('sirene', [0, AT.pescoco[1] + AT.sirene[1]], 0, 0.86, 0.86, p.siren ? 1 : 0));
  g.restore();
  loose('hora', AT.ombro, () => part('hora', AT.ombro, p.hour));
  g.restore();

  if (p.ruin > 0) for (let n = 0; n < 9; n++) { const q = (p.t * 0.6 + n / 9) % 1, x = (noise(n * 5) - 0.5) * 110, s = 6 + q * 14; g.globalAlpha = p.ruin * 0.5 * (1 - q); g.fillStyle = n % 3 ? '#4a3844' : '#8a7078'; g.fillRect(Math.round(x + Math.sin(p.t * 2 + n) * 8 - s / 2), Math.round(base - 40 - noise(n) * 60 - q * 80), s, s); } g.globalAlpha = 1;
}

/** Um passo de ponteiro: para, e de repente anda. De 0 a 1 em cada segundo, com um tremor na chegada. */
export const tick = (t: number): number => { const n = Math.floor(t), q = t - n; return n + (q < 0.1 ? q * 10 : 1 + Math.sin((q - 0.1) * 38) * 0.16 * Math.exp(-(q - 0.1) * 11)); };
/** Parado no eixo. Os braços andam aos trancos, um vaivém por segundo. */
export function croIdle(t: number, go = 0): CroPose {
  const n = tick(t * 1.2), sway = Math.abs((n % 2) - 1);
  return { ...CRO, t, bob: Math.sin(t * 2.4) * 1.4 - go * Math.abs(Math.sin(t * 6)) * 6, lean: go * 0.05 + Math.sin(t * 1.2) * 0.008, nod: (sway - 0.5) * 0.07, hour: 0.72 + sway * 0.16, minute: 2.36 - sway * 0.2, swing: Math.sin(t * 3.8) * 0.24, face: [-0.95 + sway * 0.1, 0.95 - sway * 0.1] };
}
/** Sem corda: curvado para a frente, os braços pendem e o peito se abre. `k` de 0 a 1 é a queda. */
export function croSprung(t: number, k = 1): CroPose {
  const q = keys(k, [0, 0], [0.45, 1.12], [0.7, 0.96], [1, 1]);
  return { ...CRO, t, coil: 0.8 - 0.74 * q, bob: Math.sin(t * 1.6) * 0.8, lean: 0.13 * q, nod: 0.26 * q + Math.sin(t * 1.6) * 0.02, hour: mix(0.85, 1.36, q) + Math.sin(t * 2.1) * 0.04, minute: mix(2.3, 1.72, q) + Math.sin(t * 1.8) * 0.04, open: clamp01(q), swing: Math.sin(t * 1.4) * 0.1, lit: 0.8 - 0.6 * clamp01(q), face: [-2.3, 2.3] };
}
/** O berro: a mola estica, os braços se abrem e a sirene toca. `k` de 0 a 1. */
export function croRoar(t: number, k: number): CroPose {
  const on = keys(k, [0, 0], [0.24, 0], [0.38, 1], [0.86, 1], [1, 0.2]);
  return { ...croIdle(t), coil: keys(k, [0, 0.7], [0.24, 0.2], [0.38, 1], [1, 0.85]), bob: Math.sin(t * 66) * 1.6 * on, nod: keys(k, [0, 0], [0.24, 0.2], [0.38, -0.12], [1, 0]), hour: mix(0.85, -0.62, on), minute: mix(2.3, 3.78, on), lit: 0.6 + on * 0.6, siren: on > 0.5, mouth: on > 0.5, face: [-0.7 - on * 0.2, 0.7 + on * 0.2], swing: Math.sin(t * 9) * 0.3 };
}
/** Ele puxa os próprios ponteiros para trás, e tudo o que perdeu volta. */
export function croRewind(t: number, k: number): CroPose {
  const on = keys(k, [0, 0], [0.2, 1], [0.85, 1], [1, 0]), back = keys(k, [0, 0], [0.2, 0.4], [0.85, 11], [1, 4 * Math.PI]);
  return { ...croIdle(t), glass: 1, coil: mix(0.3, 1, clamp01(k * 1.3)), bob: Math.sin(t * 60) * 1.8 * on, hour: 0.8 - back, minute: 2.36 - back * 1.5, face: [-0.9 - back * 2, 0.9 - back * 3], lit: 0.7 + on * 0.5, siren: on > 0.5, swing: Math.sin(t * 14) * 0.34 * on, scales: SCALES * clamp01(0.3 + k) };
}
