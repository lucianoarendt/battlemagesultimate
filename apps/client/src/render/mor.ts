import type { SpriteMeta } from './assets.ts';

/**
 * O Lenhador-Mor, montado peça por peça a cada quadro. A mesma marionete luta na arena e atua nas cinemáticas:
 * `Pose` diz onde estão mãos, pés e portas; cotovelos e joelhos saem sozinhos. Olha para a direita, com o chão em y = 0.
 */
type G = CanvasRenderingContext2D;
export type V = readonly [x: number, y: number];
export interface Pose {
  /** Segundos: gira engrenagens e balança o gancho. */ t: number;
  /** Desce (positivo) ou sobe o corpo; inclina para a frente (radianos). */ bob: number; lean: number;
  feet: readonly [V, V];
  /** Mão da serra e ponta do guincho. */ saw: V; crane: V;
  /** Gancho solto, no fim da corrente. Sem isto, pende da ponta do guincho. */ hook?: V | null;
  /** Voltas da serra, em radianos. */ spin: number; /** 0 sem lâmina, 1 inteira. */ blade: number;
  /** Portas da caldeira, 0 a 1; calor, 0 a 1,5. */ open: number; heat: number;
  jaw: number; nod: number; /** Lampiões: 0 apagado, 1 âmbar, 2 em brasa. */ eyes: V3;
  /** Peito rachado e tomado por vinhas. */ broken: boolean;
  /** Fogo pela barriga: direção, alcance e força. */ jet?: { a: number; len: number; k: number } | null;
  /** Peças fora do lugar, para montar e desmontar. */ loose?: Partial<Record<Limb, Loose>>;
}
/** Onde cada peça solta gira. */
const PIVOT: Record<Limb, V> = { pernas: [0, -30], tronco: [0, -90], cabeca: [18, -166], guincho: [-42, -138], serra: [46, -136] };
type V3 = readonly [number, number, number];
export type Limb = 'pernas' | 'tronco' | 'cabeca' | 'guincho' | 'serra';
export interface Loose { x: number; y: number; a?: number; hide?: boolean }
export interface Sheet { img: CanvasImageSource; meta: Record<string, SpriteMeta>; /** Pixels da folha por ponto do desenho. */ k: number }

export const HIP = -56;
export const FIRE = ['#c2380f', '#ff8a2a', '#ffd76b', '#fff6d0'] as const, WAIST: V = [1, HIP];
export const REST: Pose = { t: 0, bob: 0, lean: 0, feet: [[-32, 0], [32, 0]], saw: [72, -50], crane: [-80, -84], spin: 0, blade: 1, open: 0, heat: 0.75, jaw: 0, nod: 0, eyes: [1, 1, 1], broken: false };
export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v)), smooth = (k: number): number => k * k * (3 - 2 * k);
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const mixv = (a: V, b: V, k: number): V => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
/** Valor no instante `t` de uma lista de marcos, com ida suave de um ao outro. */
export function keys<T extends number | V>(t: number, ...marks: readonly (readonly [at: number, v: T])[]): T {
  let i = 0; while (i < marks.length - 1 && t >= marks[i + 1]![0]) i++;
  const [a, from] = marks[i]!, next = marks[i + 1]; if (!next || t <= a) return from;
  const k = smooth(clamp01((t - a) / (next[0] - a))), to = next[1];
  return (typeof from === 'number' ? mix(from, to as number, k) : mixv(from, to as V, k)) as T;
}
export const noise = (i: number): number => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** Junta do meio de um membro de dois ossos. Se o alvo está longe demais, `reach` diz quanto o segundo precisa esticar. */
export function bend([ax, ay]: V, [tx, ty]: V, l1: number, l2: number, side: number): { mid: V; a1: number; a2: number; reach: number } {
  const dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || 1, dir = Math.atan2(dy, dx), n = Math.max(Math.abs(l1 - l2) + 1, Math.min(d, l1 + l2 - 0.5));
  const a1 = dir + side * Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + n * n - l2 * l2) / (2 * l1 * n)))), mid: V = [ax + Math.cos(a1) * l1, ay + Math.sin(a1) * l1];
  return { mid, a1, a2: Math.atan2(ty - mid[1], tx - mid[0]), reach: Math.hypot(tx - mid[0], ty - mid[1]) };
}

/** `inside` desenha quem está preso na caldeira, nas medidas do chefe: na frente do fogo, atrás das portas e sem passar do arco. */
export function drawMor(g: G, sheet: Sheet, p: Pose, inside?: () => void): void {
  const { img, meta, k } = sheet, off = (l: Limb): Loose => p.loose?.[l] ?? { x: 0, y: 0 };
  const part = (id: string, [x, y]: V, a = 0, sx = 1, sy = sx, f = 0): void => {
    const m = meta[`mor_${id}`]; if (!m) return;
    g.save(); g.translate(Math.round(x * k) / k, Math.round(y * k) / k); if (a) g.rotate(a); g.scale(sx / k, sy / k); g.drawImage(img, m.x + f * m.w, m.y, m.w, m.h, -m.ax, -m.ay, m.w, m.h); g.restore();
  };
  const block = (x: number, y: number, s: number, c: string): void => { g.fillStyle = c; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.ceil(s), Math.ceil(s)); };
  /** Ponto do tronco depois da inclinação. */
  const c = Math.cos(p.lean), s = Math.sin(p.lean), up = (x: number, y: number): V => [WAIST[0] + (x - WAIST[0]) * c - (y - WAIST[1]) * s, WAIST[1] + p.bob + (x - WAIST[0]) * s + (y - WAIST[1]) * c];
  const loose = (l: Limb, draw: () => void): void => { const o = off(l); if (o.hide) return; g.save(); g.translate(o.x, o.y); if (o.a) { const [x, y] = up(...PIVOT[l]); g.translate(x, y); g.rotate(o.a); g.translate(-x, -y); } draw(); g.restore(); };
  const chain = (a: V, b: V, sag: number): void => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(d / 7)), dir = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let i = 0; i <= n; i++) { const q = i / n; part('elo', [mix(a[0], b[0], q), mix(a[1], b[1], q) + Math.sin(q * Math.PI) * sag], dir + (sag ? Math.cos(q * Math.PI) * sag * 0.02 : 0), 1, 1, i % 2); } };

  loose('guincho', () => {
    const at = up(-42, -138), arm = bend(at, p.crane, 50, 48, -1), long = Math.max(1, arm.reach / 50);
    part('lanca', at, arm.a1); part('lanca', arm.mid, arm.a2, long, 1); part('polia', arm.mid, p.spin * 0.2);
    const hang: V = p.hook ?? [p.crane[0] + Math.sin(p.t * 2.3) * 5, p.crane[1] + 20], far = Math.hypot(hang[0] - p.crane[0], hang[1] - p.crane[1]);
    chain(p.crane, hang, p.hook ? Math.max(0, 26 - far * 0.05) : 0); part('polia', p.crane, -p.t * 2, 0.8);
    part('gancho', hang, p.hook && far > 30 ? Math.atan2(hang[1] - p.crane[1], hang[0] - p.crane[0]) - Math.PI / 2 : Math.sin(p.t * 2.3 - 0.6) * 0.25);
  });
  loose('pernas', () => {
    const hips = HIP + p.bob;
    for (const i of [0, 1] as const) { const [fx, fy] = p.feet[i], hip: V = [i ? 19 : -18, hips + 6], leg = bend(hip, [fx, fy - 8], 27, 35, i ? -1 : 1); part('coxa', hip, leg.a1); part('canela', leg.mid, leg.a2, leg.reach / 35, 1); part('pe', [fx, fy - 1]); }
    part('quadril', [1, hips]); part('engrenagem', [2, hips + 5], p.t * 1.6);
  });
  loose('tronco', () => {
    for (const [i, x, y] of [[0, -34, -128], [1, -16, -136]] as const) {
      const top = up(x, y - 40); part('chamine', up(x, y), p.lean);
      for (let n = 0; n < 5; n++) { const q = (p.t * (0.5 + p.heat * 0.5) + n / 5 + i * 0.37) % 1; g.globalAlpha = 0.5 * (1 - q); block(top[0] - q * 26 + Math.sin(p.t * 3 + n) * 3, top[1] - 4 - q * 46, 6 + q * 14, p.heat > 1.1 && q < 0.3 ? '#ff9a3d' : '#aaa3b0'); g.globalAlpha = 1; }
    }
    const o = up(0, HIP); part('tronco', o, p.lean, 1, 1, p.broken ? 1 : 0);
    // o fogo dentro da caldeira
    g.save(); g.translate(...o); g.rotate(p.lean); const step = 3;
    for (let x = -19; x <= 29; x += step) for (let y = -60; y <= -20; y += step) {
      if (((x - 5) / 25) ** 2 + (Math.min(0, y + 39) / 22) ** 2 > 0.98) continue;
      const h = (y + 60) / 40, v = p.heat * (0.35 + h * 0.75 - Math.abs(x - 5) / 60) + 0.22 * Math.sin(x * 0.35 + p.t * 7) * Math.sin(y * 0.24 + p.t * 11) - 0.12 + noise(Math.floor(p.t * 14) * 7 + x * 3 + y) * 0.12;
      if (v > 0.18) { g.fillStyle = FIRE[Math.min(3, Math.floor(v * 3.1))]!; g.fillRect(x - 1, y - 1, step + 0.6, step + 0.6); }
    }
    if (inside) { g.beginPath(); g.ellipse(5, -39, 25, 22, 0, Math.PI, 0); g.lineTo(30, -18); g.lineTo(-20, -18); g.clip(); g.rotate(-p.lean); g.translate(-o[0], -o[1]); inside(); }
    g.restore();
    // cada porta gira na dobradiça: encolhe até ficar de perfil e reaparece do lado de fora
    const w = Math.cos(p.open * 2.3); if (Math.abs(w) > 0.06) { part('porta', up(-21, HIP - 40), p.lean, w, 1); part('porta', up(31, HIP - 40), p.lean, -w, 1); }
    if (p.broken) part('vinha', o, p.lean);
  });
  loose('cabeca', () => {
    const at = up(18, -158), a = p.lean * 0.6 + p.nod, ca = Math.cos(a), sa = Math.sin(a), on = (x: number, y: number): V => [at[0] + x * ca - y * sa, at[1] + x * sa + y * ca];
    part('queixo', on(1, 2 + p.jaw * 3), a + p.jaw * 0.5); if (p.jaw > 0.25) { const [x, y] = on(16, 5); block(x, y, 5 + p.jaw * 6, '#ff8a2a'); }
    part('cabeca', at, a); part('olho1', on(-3, -9), a, 1, 1, p.eyes[1]); part('olho0', on(13, -10), a, 1, 1, p.eyes[0]); part('olho2', on(24, -9), a, 1, 1, p.eyes[2]); part('polia', on(6, -31), p.t * 1.2, 0.7);
  });
  loose('serra', () => {
    const at = up(46, -136), arm = bend(at, p.saw, 48, 44, 1), rod = arm.reach - 44;
    part('braco', at, arm.a1);
    if (rod > 1) part('haste', [arm.mid[0] + Math.cos(arm.a2) * 40, arm.mid[1] + Math.sin(arm.a2) * 40], arm.a2, (rod + 6) / 24, 1);
    part('punho', arm.mid, arm.a2); if (p.blade > 0) part('serra', p.saw, p.spin, p.blade); else part('polia', p.saw, p.spin);
    part('ombro', at, p.lean);
  });
  loose('guincho', () => part('ombro', up(-42, -138), p.lean));
  if (p.jet && p.jet.k > 0) flame(g, up(6, HIP - 36), p.jet, p.t);
}

/** Jato de fogo que sai da boca da caldeira, cai no chão e abre na ponta. */
export function flame(g: G, [x, y]: V, j: { a: number; len: number; k: number }, t: number): void {
  const n = Math.round(110 * j.k), ex = Math.cos(j.a) * j.len, ey = -14 + Math.sin(j.a) * j.len, dx = ex, dy = ey - y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  for (const pass of [0, 1, 2] as const) for (let i = 0; i < n; i++) {
    const q = (noise(i + pass * 200) + t * (2 + noise(i + 50) * 1.2)) % 1, wide = (pass === 2 ? 4 : pass ? 9 : 15) * (0.45 + q * 1.5), side = (noise(i + 80 + pass * 90) - 0.5) * 2 * wide + Math.sin(t * 19 + q * 7) * q * 7;
    const s = (pass === 2 ? 7 : pass ? 10 : 13) * (0.55 + q * 0.9) * (0.7 + noise(i + 9) * 0.6), px = x + dx * q + nx * side, py = y + dy * q + ny * side - Math.sin(q * Math.PI) * 6;
    g.globalAlpha = Math.min(1, (1.1 - q) * 2.4) * (pass ? 0.95 : 0.75); g.fillStyle = FIRE[Math.max(0, pass + (q > 0.6 ? 0 : 1) - (pass && q > 0.85 ? 1 : 0))]!; g.fillRect(Math.round(px - s / 2), Math.round(py - s / 2), Math.ceil(s), Math.ceil(s));
  }
  g.globalAlpha = 1;
}

/** Dois pés que pisam de verdade: um fica no chão enquanto o outro passa. `q` conta passos. */
export function stride(q: number, long: number, high: number): readonly [V, V] {
  const foot = (o: number, x: number): V => { const k = (((q + o) % 1) + 1) % 1; return k < 0.5 ? [x + mix(long, -long, k * 2), 0] : [x + mix(-long, long, smooth(k * 2 - 1)), -Math.sin((k * 2 - 1) * Math.PI) * high]; };
  return [foot(0, -30), foot(0.5, 30)];
}
/** Parado, a máquina respira; andando, cada passo pesa. */
export function idle(t: number, walk: number): Pose {
  const q = t * 0.95, b = Math.sin(t * 2.6), hop = Math.abs(Math.sin(q * Math.PI * 2));
  return { ...REST, t, spin: t * 3, bob: walk ? 3 - hop * 6 : b * 2, lean: walk ? 0.06 + Math.sin(q * Math.PI * 2) * 0.05 : b * 0.015, nod: walk ? -Math.sin(q * Math.PI * 2) * 0.05 : Math.sin(t * 1.1) * 0.05, feet: walk ? stride(q, 17, 15) : REST.feet, heat: 0.75 + 0.12 * Math.sin(t * 5), saw: [72 + (walk ? Math.sin(q * Math.PI * 2) * 9 : b), -50 + b * 3], crane: [-80 - (walk ? Math.sin(q * Math.PI * 2) * 10 : b), -84 - b * 3] };
}
/** Urro: encolhe, abre os braços, escancara a boca e a barriga. `k` de 0 a 1. */
export function roar(t: number, k: number): Pose {
  const p = idle(t, 0), open = keys(k, [0, 0], [0.22, 0], [0.34, 1], [0.85, 1], [1, 0]), shake = open * Math.sin(t * 60) * 2;
  return { ...p, bob: keys(k, [0, 0], [0.2, 13], [0.34, -7], [0.85, -5], [1, 0]) + shake, lean: keys(k, [0, 0], [0.2, 0.24], [0.34, -0.2], [0.85, -0.16], [1, 0]), nod: -open * 0.3, jaw: open, open, heat: mix(0.8, 1.45, open), eyes: [2, 2, 2], spin: t * mix(4, 26, open), saw: keys<V>(k, [0, p.saw], [0.2, [58, -40]], [0.34, [122, -196]], [0.85, [120, -190]], [1, p.saw]), crane: keys<V>(k, [0, p.crane], [0.2, [-60, -66]], [0.34, [-122, -200]], [0.85, [-120, -194]], [1, p.crane]) };
}
/** De joelhos, preso pelas raízes, com as portas arrebentadas e o fogo à mostra. */
export function kneel(t: number): Pose {
  const s = Math.sin(t * 9) * 1.5, jerk = Math.max(0, Math.sin(t * 3.1)) ** 6;
  return { ...REST, t, broken: true, bob: 17 + s * 0.4 - jerk * 5, lean: 0.17 + s * 0.008 - jerk * 0.1, feet: [[-42, 0], [40, 0]], saw: [94, -30 - jerk * 24], crane: [-84, -44 - jerk * 26], spin: t * 1.2, open: 1, heat: 1.35 + Math.sin(t * 8) * 0.12, jaw: 0.5 + jerk * 0.5, nod: 0.24 - jerk * 0.4, eyes: Math.floor(t * 8) % 3 ? [1, 0, 1] : [0, 0, 0] };
}
