import { type Sheet, type V, clamp01, keys, mix, noise } from './mor.ts';

/**
 * O Dínamo, montado peça por peça a cada quadro. O carro corre no trilho; em cima dele vai o gerador, com duas bobinas nos
 * ombros, escovas de cobre nos braços, um vidro aceso no lugar do rosto e uma coroa de para-raios. É simétrico e olha sempre
 * para a frente, porque o vidro tem texto. O trilho fica em y = 0.
 */
type G = CanvasRenderingContext2D;
export type DynLimb = 'carro' | 'gerador' | 'bobina_e' | 'bobina_d' | 'cabeca' | 'coroa' | 'escovas';
export interface DynLoose { x: number; y: number; a?: number; hide?: boolean }
export interface DynPose {
  /** Segundos. */ t: number; bob: number; lean: number; nod: number;
  /** Voltas do rotor, em radianos. */ spin: number;
  /** Carga de cada bobina e do gerador, 0 a 1,5. */ coil: V; core: number;
  /** Coroa: 0 fechada para trás, 1 em leque. `gone` são as hastes já lançadas. */ crown: number; gone: number;
  /** Escovas: 0 recolhidas, 1 no trilho. */ brush: number;
  /** Vidro: brilho de 0 a 1,5 e o que está escrito nele. */ glass: number; word: string; /** Quanto da palavra já apareceu. */ typed: number;
  /** O que ele engoliu e ainda não devolveu, 0 a 1. */ fill: number;
  /** Vidro: 0 inteiro, 1 trincado, 2 quebrado. */ broke: 0 | 1 | 2; /** Gerador rachado. */ rent: boolean;
  /** Fumaça e faíscas, 0 a 1. */ ruin: number;
  /** O oitavo raio, cravado no peito: 0 a 1. */ spear: number;
  loose?: Partial<Record<DynLimb, DynLoose>>;
}
export const DYN: DynPose = { t: 0, bob: 0, lean: 0, nod: 0, spin: 0, coil: [0.4, 0.4], core: 0.4, crown: 0.45, gone: 0, brush: 0, glass: 0.8, word: '', typed: 1, fill: 0, broke: 0, rent: false, ruin: 0, spear: 0 };
/** Onde cada peça se prende, com o trilho em y = 0. */
const AT = { gerador: [0, -72], bobina: [52, -78], pescoco: [0, -122], coroa: [0, -192], braco: [40, -26] } as const;
/** Centro do peito, para quem mira nele ou sai dele. */
export const CHEST: V = [0, -72];
export const FACE: V = [0, -162];
const BLUE = ['#ffffff', '#c8f4ff', '#6fd0ff', '#3a6ad8'] as const, YELLOW = ['#ffffff', '#fffde0', '#ffe95e', '#d1a52a'] as const;

/** Um raio em degraus, de ponto a ponto. O desenho muda a cada `beat`. */
export function arcOf(g: G, a: V, b: V, seed: number, jag: number, w: number, c: readonly string[] = BLUE): void {
  const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 13)), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
  const pts = Array.from({ length: n + 1 }, (_, i): V => { const q = i / n, o = i === 0 || i === n ? 0 : (noise(seed * 7.3 + i * 3.1) - 0.5) * 2 * jag; return [mix(a[0], b[0], q) + nx * o, mix(a[1], b[1], q) + ny * o]; });
  g.lineJoin = 'miter'; for (const [k, col] of [[3, c[3]!], [1.9, c[2]!], [0.8, c[0]!]] as const) { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.stroke(); }
}

export function drawDynamo(g: G, sheet: Sheet, p: DynPose): void {
  const { img, meta, k } = sheet, beat = Math.floor(p.t * 15);
  const part = (id: string, [x, y]: V, a = 0, sx = 1, sy = sx, f = 0): void => {
    const m = meta[`din_${id}`]; if (!m) return;
    g.save(); g.translate(Math.round(x * k) / k, Math.round(y * k) / k); if (a) g.rotate(a); g.scale(sx / k, sy / k); g.drawImage(img, m.x + f * m.w, m.y, m.w, m.h, -m.ax, -m.ay, m.w, m.h); g.restore();
  };
  const loose = (l: DynLimb, [px, py]: V, draw: () => void): void => { const o = p.loose?.[l]; if (o?.hide) return; g.save(); if (o) { g.translate(o.x + px, o.y + py); if (o.a) g.rotate(o.a); g.translate(-px, -py); } draw(); g.restore(); };
  const glow = (x: number, y: number, r: number, c: string, a: number): void => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = c; for (const q of [1, 0.66, 0.36]) { g.globalAlpha = Math.min(1, a) * 0.2; g.beginPath(); g.arc(x, y, r * q, 0, 7); g.fill(); } g.restore(); };

  // Braços das escovas: saem do carro e descem até o trilho.
  loose('escovas', AT.braco, () => { for (const s of [-1, 1]) {
    const a = mix(-1.05, 0.3, p.brush), x = AT.braco[0] * s, tip: V = [x + Math.cos(a) * 46 * s, AT.braco[1] + Math.sin(a) * 46];
    part('escova', tip, (mix(0.5, 0, p.brush) + Math.sin(p.t * 40) * 0.05 * p.brush) * s, 1); part('braco', [x, AT.braco[1]], a * s, s, 1);
    if (p.brush > 0.8) for (let i = 0; i < 3; i++) arcOf(g, [tip[0], tip[1] + 24], [tip[0] + (noise(beat + i * 9) - 0.5) * 60, 4 + noise(beat * 3 + i) * 8], beat + i, 6, 1.1);
  } });
  loose('carro', [0, 0], () => part('carro', [0, 0]));

  g.save(); g.translate(0, p.bob); g.rotate(p.lean);
  for (const [i, s] of [[0, -1], [1, 1]] as const) loose(i ? 'bobina_d' : 'bobina_e', [AT.bobina[0] * s, AT.bobina[1]], () => {
    const c = p.coil[i], x = AT.bobina[0] * s, top = AT.bobina[1] - 62; part('coluna', [x, AT.bobina[1]], 0.1 * s); const tx = x + 7 * s; part('rosca', [tx, top], 0.1 * s, 1, 1, c > 0.5 ? 1 : 0); if (c > 0.25) glow(tx, top, 34 + c * 22, '#6fd0ff', c);
    for (let n = 0; n < Math.round(c * 3); n++) { const a = noise(beat * 1.7 + n * 5 + i * 11) * 6.28; arcOf(g, [tx + Math.cos(a) * 24, top + Math.sin(a) * 9], [tx + Math.cos(a) * (34 + c * 22), top + Math.sin(a) * (22 + c * 16)], beat + n * 3 + i, 5, 0.9); }
  });
  loose('gerador', AT.gerador, () => {
    const [x, y] = AT.gerador; g.fillStyle = '#0a0a18'; g.beginPath(); g.arc(x, y, 39, 0, 7); g.fill(); part('rotor', [x, y], p.spin);
    if (p.core > 0.2) { glow(x, y, 46 + p.core * 14, p.rent ? '#ffe95e' : '#6fd0ff', p.core * 0.9); for (let n = 0; n < Math.round(p.core * 4); n++) { const a = noise(beat + n * 7) * 6.28, b = a + 1 + noise(beat * 2 + n) * 2; arcOf(g, [x + Math.cos(a) * 36, y + Math.sin(a) * 36], [x + Math.cos(b) * 34, y + Math.sin(b) * 34], beat + n, 7, 1, p.rent ? YELLOW : BLUE); } }
    part('estator', [x, y], 0, 1, 1, p.rent ? 1 : 0);
  });
  g.save(); g.translate(AT.pescoco[0], AT.pescoco[1]); g.rotate(p.nod); g.translate(-AT.pescoco[0], -AT.pescoco[1]);
  loose('coroa', AT.coroa, () => { for (let i = 0; i < 5; i++) { if (i < p.gone) continue; const a = (i - 2) * mix(0.1, 0.42, p.crown), x = (i - 2) * 11, y = AT.coroa[1] + Math.abs(i - 2) * 4 + (1 - Math.min(1, p.crown)) * 12; part('haste', [x, y], a); if (p.crown > 0.8) { const tx = x + Math.sin(a) * 55, ty = y - Math.cos(a) * 55; glow(tx, ty, 13, '#ffe95e', 0.8); if (i < 4 && noise(beat + i) > 0.45) { const b = (i - 1) * mix(0.1, 0.42, p.crown); arcOf(g, [tx, ty], [x + 11 + Math.sin(b) * 55, AT.coroa[1] + Math.abs(i - 1) * 4 - Math.cos(b) * 55], beat + i, 5, 0.9, YELLOW); } } } });
  loose('cabeca', AT.pescoco, () => {
    const cy = AT.pescoco[1] - 40, on = p.glass; part('cabeca', AT.pescoco); // o vidro acende por cima, dentro da moldura
    if (on > 0.02) {
      g.save(); g.beginPath(); g.roundRect(-41, cy - 25, 82, 50, 9); g.clip(); g.globalAlpha = Math.min(1, on); g.fillStyle = p.broke > 1 ? '#6a5a1a' : '#c8b04a'; g.fillRect(-43, cy - 27, 86, 54); g.fillStyle = '#fff0a0'; g.fillRect(-38, cy - 22, 76, 44); g.globalAlpha = Math.min(1, on) * 0.25; g.fillStyle = '#ffffff'; g.fillRect(-43, cy - 27 + ((p.t * 26) % 54), 86, 3); for (let y = 0; y < 54; y += 4) { g.globalAlpha = 0.1; g.fillStyle = '#5a4410'; g.fillRect(-43, cy - 27 + y, 86, 1); } g.globalAlpha = 1;
      if (p.fill > 0) { g.globalAlpha = 0.8; g.fillStyle = '#6fb7ff'; const h = 50 * clamp01(p.fill); for (let x = -40; x < 40; x += 4) g.fillRect(x, cy + 25 - h + Math.sin(x * 0.2 + p.t * 6) * 2, 4, h); g.globalAlpha = 1; }
      const shown = p.word.slice(0, Math.ceil(p.word.length * clamp01(p.typed))), lines = shown.split('\n'); g.fillStyle = '#2a1c08'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${p.word.replace(/\n.*/s, '').length > 6 ? 11 : 18}px BattleMages`; lines.forEach((l, i) => g.fillText(l, 0, cy + 1 + (i - (lines.length - 1) / 2) * 15)); g.restore();
      glow(0, cy, 70, '#ffe95e', on * 0.35);
    }
    if (p.broke) part('trincado', [0, cy], 0, 1, 1, p.broke - 1);
  });
  g.restore();
  if (p.spear > 0) { // cravado de cima para baixo, com a ponta dentro do rotor
    const far = mix(1, 0.15, p.spear), a: V = [CHEST[0] - 6, CHEST[1] + 6], b: V = [a[0] + 86 + far * 160, a[1] - 128 - far * 230]; glow(a[0], a[1], 60, '#ffe95e', 1); arcOf(g, b, a, Math.floor(p.t * 9), 13, 3.4, YELLOW); arcOf(g, b, a, Math.floor(p.t * 13) + 40, 20, 1.2, YELLOW);
  }
  g.restore();
  if (p.ruin > 0) for (let n = 0; n < 9; n++) { const q = (p.t * 0.7 + n / 9) % 1, x = (noise(n * 5) - 0.5) * 120; g.globalAlpha = p.ruin * 0.55 * (1 - q); g.fillStyle = n % 3 ? '#3a3650' : '#6a6488'; const s = 6 + q * 15; g.fillRect(Math.round(x + Math.sin(p.t * 2 + n) * 8 - s / 2), Math.round(-70 - noise(n) * 60 - q * 90), s, s); } g.globalAlpha = 1;
}

/** O que o vidro responde a quem não perguntou nada. */
const SAYS = ['SIM.', 'NÃO.', 'É ASSIM.', 'SEMPRE\nFOI.', 'JÁ SEI.', 'TANTO FAZ.', 'PRÓXIMA.', 'DESISTA.'] as const;
export function dynIdle(t: number, go: number, seed = 0): DynPose {
  const n = Math.floor(t / 2.6), q = (t / 2.6) % 1; return { ...DYN, t, bob: Math.sin(t * 2.2) * 1.5 + (go ? Math.sin(t * 26) * 1.2 : Math.sin(t * 40) * 0.4), lean: go * Math.sin(t * 5) * 0.012, nod: Math.sin(t * 1.4) * 0.03, spin: t * 3.2, coil: [0.35 + 0.2 * Math.sin(t * 3), 0.35 + 0.2 * Math.sin(t * 3 + 2)], word: SAYS[(n * 5 + seed) % SAYS.length]!, typed: q * 5, glass: q > 0.94 ? 0.3 : 0.85 };
}
/** Sobrecarregado: carga demais em todo lugar, e nenhuma resposta. */
export function dynStuck(t: number): DynPose { return { ...dynIdle(t, 0), bob: 5 + Math.sin(t * 60) * 1.6, lean: Math.sin(t * 3) * 0.03, nod: 0.14 + Math.sin(t * 47) * 0.02, spin: Math.sin(t * 22) * 0.2, coil: [1.4, 1.4], core: 1.4, crown: 0.1, glass: noise(Math.floor(t * 14)) > 0.4 ? 1.1 : 0.2, word: '?', typed: 1, ruin: 0.8 }; }
/** O berro: a coroa abre, as bobinas estouram de luz. `k` de 0 a 1. */
export function dynRoar(t: number, k: number, word: string): DynPose { const on = keys(k, [0, 0], [0.3, 0], [0.42, 1], [0.85, 1], [1, 0.3]); return { ...dynIdle(t, 0), bob: keys(k, [0, 0], [0.3, 9], [0.42, -7], [0.85, -4], [1, 0]) + Math.sin(t * 70) * 1.8 * on, nod: keys(k, [0, 0], [0.3, 0.12], [0.42, -0.06], [1, 0]), spin: t * (3 + on * 20), coil: [0.3 + on, 0.3 + on], core: 0.4 + on, crown: 0.3 + on * 0.8, glass: 0.6 + on * 0.9, word, typed: (k - 0.3) * 4 }; }
