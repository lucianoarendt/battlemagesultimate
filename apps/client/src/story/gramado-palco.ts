import { type BarPose, barAt, barHand, putBarao } from '../render/barao.ts';
import { type Cine, type Shot, clamp01, mixn, rnd, span } from '../ui/cine.ts';
import { FLOOR, put, scenery, wash } from './atuar.ts';
import { shadow } from './mor-cenas.ts';
import { type Pt, poly, ripple } from './neve.ts';
import { write } from './parque-palco.ts';

/** Os lugares do Gramado, com o que se mexe neles. Verde é de quem ficou, cinza é do que foi tomado, e o azul do orbe só acende quando é para jogar. */
export const GREEN = '#7dff8a', ORB = '#6fb7ff', EMBER = '#ff8a3a';
/** As cinco luzes, na ordem dos encaixes. */
export const FIVE = ['#ff8a2a', '#e4f6ff', '#ffe95e', '#e8b46a', '#ff4a6a'] as const;
const NIGHT = '#101a38';

/** Uma cena: a lista dos seus planos. */
export const cut = (shots: readonly Shot[]): readonly Shot[] => shots;

/** Um céu em faixas, do alto até o horizonte. */
export function sky(s: Cine, colors: readonly string[], to = 262): void { const { g } = s, n = 18; const c = g.createLinearGradient(0, 0, 0, to); colors.forEach((v, i) => c.addColorStop(i / (colors.length - 1), v)); g.fillStyle = c; g.fillRect(-60, -60, 880, to + 62); void n; }
export const DAWN = ['#0c1230', '#2a2f5c', '#6a6a94', '#a08ea4'], DUSK = ['#3a2c5c', '#8a4a6c', '#e08a5c', '#ffd08a'], DAY = ['#5a9ad0', '#9cc8e0', '#dcecdc'], LATE = ['#2a2a58', '#74507c', '#d0806c', '#f0b47c'];
/** Neblina baixa, em mantas que passam devagar. */
export function mist(s: Cine, t: number, k: number, y = 268, c = '#a8b0cc'): void { if (k <= 0) return; const { g } = s; g.save(); g.fillStyle = c; for (let i = 0; i < 18; i++) { const x = ((rnd(i + 20) * 980 + t * (5 + rnd(i) * 9)) % 980) - 110; g.globalAlpha = k * (0.08 + rnd(i + 3) * 0.1); g.beginPath(); g.ellipse(x, y - rnd(i + 9) * 70 + Math.sin(t * 0.5 + i) * 4, 100 + rnd(i + 5) * 90, 14 + rnd(i + 7) * 26, 0, 0, 7); g.fill(); } g.restore(); }
/** Lanternas de quem espera, na outra margem. */
export function lanterns(s: Cine, t: number, y: number, n: number, x0: number, x1: number, a = 1): void { for (let i = 0; i < n; i++) { const q = i / Math.max(1, n - 1), x = mixn(x0, x1, q) + (rnd(i) - 0.5) * 16, d = mixn(1, 0.4, q), yy = y + rnd(i + 5) * 8 - q * 6; s.dot(x, yy - 9 * d, 9 * d, '#1c2a3c', a * 0.7); s.dot(x, yy + 2 * d, 12 * d, '#1c2a3c', a * 0.7); s.dot(x + 8 * d, yy - 2, 4 * d, '#d8ffd8', a); s.glow(x + 8 * d, yy - 2, 16 * d + Math.sin(t * 3 + i) * 2, GREEN, 0.7 * a); } }

export interface Rider { id: string; f: number; /** Lugar na barca, de 0 a 5, ou fora dele em pontos. */ at: number; flip?: boolean; k?: number; /** Quanto está no escuro, de 0 a 1. */ dark?: number; up?: number; gray?: number; /** Desvio do lugar, em pontos. */ dx?: number }
/** Os seis lugares, a partir do meio da barca. O do barqueiro é -1. */
export const seat = (i: number): number => (i < 0 ? -186 : -126 + i * 57);
/** Quanto o fundo da barca fica acima da água: é o que deixa o colo de quem está sentado por cima da borda. */
export const DECK = 27;
const mixTone = (c: string, dark: number): string => (dark > 0.5 ? '#1c2034' : c);
interface Boat { riders?: readonly Rider[]; /** O que vai no fundo, antes da borda. */ cargo?: (x: number, y: number) => void; /** Um lampião na proa. */ bow?: number; dark?: number; rot?: number; flip?: boolean; k?: number; /** Sem o banco, quando todos estão de pé. */ bench?: boolean; wake?: number; oars?: readonly { at: number; a: number }[] }
/** A barca de seis lugares: o fundo, quem está nela e a borda, que esconde as pernas. O `y` é a linha da água. */
export function boat(s: Cine, t: number, x: number, y: number, o: Boat = {}): void {
  const { g } = s, { riders = [], dark = 0, k = 1 } = o, ink = (d: number): object => (d > 0 ? { tint: NIGHT, tk: 0.82 * d } : {}), b = Math.sin(t * 1.3) * 1.6;
  g.save(); g.translate(x, y + b); g.rotate((o.rot ?? 0) + Math.sin(t * 0.9) * 0.006); g.scale(o.flip ? -k : k, k);
  put(s, 'barca_dentro', 0, 0, 0, ink(dark)); if (o.bench !== false) for (const [v, y0, h] of [['#1a1412', -58, 18], ['#8d7d70', -62, 9], ['#c4b5a2', -62, 3]] as const) { g.fillStyle = mixTone(v, dark); g.fillRect(-158, y0, 348, h); } o.cargo?.(0, -4);
  for (const r of riders) put(s, r.id, r.f, seat(r.at) + (r.dx ?? 0), -DECK - (r.up ?? 0), { k: r.k ?? 0.68, ...(r.flip && { flip: true }), ...(r.gray ? { tint: '#8a8a90', tk: 0.1, gray: r.gray } : ink(r.dark ?? dark)) });
  put(s, 'barca_borda', 0, 0, 0, ink(dark)); for (const q of o.oars ?? []) { const a = Math.sin(q.a); g.save(); g.beginPath(); g.rect(-400, -300, 800, 316); g.clip(); put(s, 'remo', 0, seat(q.at) + (q.at < 0 ? 16 : 33) + a * 6, -88, { k: 0.5, rot: 1.16 + a * 0.14 }); g.restore(); }
  if (o.bow !== undefined) { const lx = 196, ly = -84; g.fillStyle = '#2b2523'; g.fillRect(lx - 2, ly - 2, 4, 42); put(s, 'lampiao', 0, lx, ly, { k: 0.8 }); s.glow(lx, ly + 14, 60 + Math.sin(t * 4) * 3, GREEN, o.bow); }
  g.restore();
  g.save(); g.globalAlpha = 0.5; g.fillStyle = '#17324a'; g.beginPath(); g.ellipse(x, y + 20, 210 * k, 8, 0, 0, 7); g.fill(); g.restore(); for (const [dx, w] of [[-150, 0.3], [40, 0], [170, 0.6]] as const) ripple(s, x + dx * k, y + 16, (t * 0.35 + w) % 1, 70); if (o.wake) for (let i = 0; i < 12; i++) s.dot(x - 230 * k - ((t * 60 + i * 17) % 150) * o.wake, y + 10 + rnd(i) * 14, 3, '#cfe8f0', 0.5 * o.wake);
}
/** O cais, com o céu que a hora pede. */
export function quay(s: Cine, t: number, colors: readonly string[], o: { fog?: number; far?: () => void; behind?: () => void; front?: () => void; smoke?: number } = {}): void { sky(s, colors); o.far?.(); scenery(s, 'gram_cais'); for (let i = 0; i < 9; i++) s.dot(320 + rnd(i) * 420, 262 + rnd(i + 4) * 120, 2 + 8 * Math.abs(Math.sin(t * 0.7 + i)), '#9cc4d4', 0.25); mist(s, t, (o.fog ?? 0) * 0.9, 262); o.behind?.(); o.front?.(); mist(s, t + 30, (o.fog ?? 0) * 0.55, 392); }

/** A porta de ferro de uma divisão, aberta de 0 a 1. */
export function gate(s: Cine, q: number, outside?: () => void, x0 = 606, x1 = 712, shake = 0): void {
  const { g } = s, w = x1 - x0; g.save(); g.beginPath(); g.rect(x0, 124, w, 208); g.clip(); g.fillStyle = '#07060c'; g.fillRect(x0, 124, w, 208); if (q > 0) outside?.(); const y = 124 - 208 * clamp01(q) - Math.abs(Math.sin(shake * 40)) * 5;
  g.fillStyle = '#343848'; g.fillRect(x0, y, w, 208); g.fillStyle = '#4b5262'; for (const d of [8, 60, 112, 164]) g.fillRect(x0 + 6, y + d, w - 12, 36); g.fillStyle = '#22262f'; for (let i = 0; i < 4; i++) g.fillRect(x0 + 6, y + 44 + i * 52, w - 12, 5); g.fillStyle = '#c99232'; for (const d of [18, 70, 122, 174]) for (const e of [14, w - 20]) g.fillRect(x0 + e, y + d, 6, 6); g.restore();
}
/** O sinal de cada roda, em volta do ponto (0, 0). */
function rune(s: Cine, kind: number, r: number, c: string): void {
  const { g } = s; g.save(); g.fillStyle = g.strokeStyle = c; g.lineWidth = r * 0.28; g.lineCap = 'round'; g.beginPath();
  if (kind === 0) { g.moveTo(0, r); g.quadraticCurveTo(-r, r * 0.6, -r * 0.6, -r * 0.1); g.lineTo(-r * 0.2, r * 0.1); g.lineTo(0.1 * r, -r); g.quadraticCurveTo(r * 1.1, r * 0.1, 0, r); g.fill(); } else if (kind === 1) { g.moveTo(0, -r); g.quadraticCurveTo(r, r * 0.3, r * 0.5, r * 0.8); g.quadraticCurveTo(0, r * 1.2, -r * 0.5, r * 0.8); g.quadraticCurveTo(-r, r * 0.3, 0, -r); g.fill(); }
  else if (kind === 2) { g.arc(0, -r * 0.4, r * 0.5, 2.9, 7.4); g.quadraticCurveTo(0, r * 0.1, 0, r * 0.35); g.stroke(); g.beginPath(); g.arc(0, r * 0.85, r * 0.17, 0, 7); g.fill(); } else if (kind === 3) { g.moveTo(-r * 0.7, -r); g.lineTo(r * 0.7, -r); g.lineTo(-r * 0.7, r); g.lineTo(r * 0.7, r); g.closePath(); g.fill(); }
  else if (kind === 4) { g.moveTo(0, r); g.bezierCurveTo(-r * 1.5, 0, -r, -r * 1.1, 0, -r * 0.4); g.bezierCurveTo(r, -r * 1.1, r * 1.5, 0, 0, r); g.fill(); } else { g.moveTo(-r, r * 0.3); g.quadraticCurveTo(0, r * 1.3, r, r * 0.3); g.closePath(); g.fill(); g.fillRect(-r * 0.1, -r, r * 0.2, r * 1.2); }
  g.restore();
}
/** A roda com desenho, no chão. `on` acende; `lid` é onde está a tampa, de 0 (em cima) a 1 (fora). */
export function post(s: Cine, x: number, y: number, kind: number, on: number, lid = 1, r = 54): void {
  const { g } = s, c = kind < 5 ? FIVE[kind]! : GREEN; g.save(); g.translate(x, y + on * 2); g.scale(1, 0.3); for (const [q, v, d] of [[1, '#3c2410', 12], [1, '#7a4c1e', 0], [0.9, '#d9a23a', 0], [0.78, '#4a3218', 0], [0.72, on > 0.5 ? '#6a5a30' : '#2e2618', 0]] as const) { g.fillStyle = v; g.beginPath(); g.arc(0, d, r * q, 0, 7); g.fill(); } rune(s, kind, r * 0.42, on > 0.1 ? c : '#9a7a3a'); g.restore();
  if (on > 0) s.glow(x, y - 4, r * 1.5, c, 0.7 * on); if (lid < 1) { g.save(); g.translate(x + lid * r * 2, y - 9 + lid * 10); g.scale(1, 0.3); g.fillStyle = '#22262f'; g.beginPath(); g.arc(0, 10, r * 0.96, 0, 7); g.fill(); g.fillStyle = '#6a7282'; g.beginPath(); g.arc(0, 0, r * 0.96, 0, 7); g.fill(); g.fillStyle = '#8d95a4'; g.beginPath(); g.arc(-4, -6, r * 0.66, 0, 7); g.fill(); g.restore(); }
}
/** Vapor que sai de um bico. `dir` 1 sopra para a direita. */
export function steam(s: Cine, t: number, x: number, y: number, k: number, dir = 1, len = 90): void { if (k <= 0) return; for (let i = 0; i < 16; i++) { const q = (t * 0.9 + i / 16) % 1; s.dot(x + dir * q * len, y - q * q * 26 + Math.sin(t * 5 + i) * 4 * q, 5 + q * 15, i % 3 ? '#e8e0dc' : '#ffffff', 0.34 * k * (1 - q)); } }
/** O gramado: a sebe reta ou a que ele cortou. `sun` é o quanto a luz já está rente. */
export function lawn(s: Cine, colors: readonly string[], o: { torn?: boolean; sun?: number; pipes?: number; behind?: () => void } = {}): void { sky(s, colors, 250); scenery(s, o.torn ? 'gram_torta' : 'gram_sebe'); if (o.sun) { wash(s, '#ffb070', 0.5 * o.sun); wash(s, '#ffcf8a', 0.1 * o.sun, 'lighter'); } o.behind?.(); }
/** O orbe de 2017, solto no ar. */
export function orb(s: Cine, x: number, y: number, r: number, c = ORB): void { s.glow(x, y, r * 4, c, 0.8); const { g } = s; for (const [q, v] of [[1, c], [0.72, '#bfe2ff'], [0.4, '#ffffff']] as const) { g.fillStyle = v; g.beginPath(); g.arc(x, y, r * q, 0, 7); g.fill(); } }
/** Folhas de grama que voam de um ponto. */
export function tufts(s: Cine, x: number, y: number, k: number, n = 18, force = 120): void { if (k <= 0 || k > 1.1) return; for (let i = 0; i < n; i++) { const a = -Math.PI * (0.15 + rnd(i) * 0.7), v = force * (0.4 + rnd(i + 9) * 0.8), px = x + Math.cos(a) * v * k, py = Math.min(y + 4, y + Math.sin(a) * v * k + 260 * k * k); poly(s, [[px, py], [px + 2, py - 7], [px + 4, py]] as readonly Pt[], i % 2 ? '#5aa23c' : '#86c452', clamp01(1.4 - k)); } }
/** O dedo que treme na hora em que o corredor escuro ganha luz. */
export const shaft = (s: Cine, pts: readonly Pt[], c: string, a: number): void => { if (a <= 0) return; const { g } = s; g.save(); g.globalCompositeOperation = 'lighter'; poly(s, pts, c, a); g.restore(); };
/** Quanto de um gesto já passou, de 0 a 1, em marcha suave. */
export const part = (t: number, a: number, b: number): number => { const k = span(t, a, b); return k * k * (3 - 2 * k); };
/** O caderno do Roberson de perto: nomes de um lado, e do outro o que a página pedir. `turn` vira uma folha, de 0 a 1. */
export function ledger(s: Cine, o: { left: 'nomes' | 'numeros'; right: 'nomes' | 'numeros'; blank?: boolean; turn?: number; back?: boolean; wrote?: number; seed?: number }): void {
  const { g } = s, { turn = 0, seed = 0 } = o, W = 190, H = 108; poly(s, [[-W - 10, -H - 6], [W + 10, -H - 6], [W + 12, H + 12], [-W - 12, H + 12]], '#0c1512'); poly(s, [[-W - 6, -H - 2], [W + 6, -H - 2], [W + 8, H + 8], [-W - 8, H + 8]], '#24463a'); poly(s, [[-W, -H + 4], [0, -H + 12], [0, H], [-W, H]], '#d8ccae'); poly(s, [[W, -H + 4], [0, -H + 12], [0, H], [W, H]], '#e8dec2'); poly(s, [[-16, -H + 11], [0, -H + 12], [0, H], [-16, H]], '#b4a684'); poly(s, [[16, -H + 11], [0, -H + 12], [0, H], [16, H]], '#c6b896');
  const page = (kind: 'nomes' | 'numeros', x: number, base: number, first: boolean): void => { for (let i = 0; i < 7; i++) { const y = -H + 30 + i * 25; g.fillStyle = '#a89a78'; g.fillRect(x, y + 11, W - 36, 1); if (first && i === 0) { if (o.wrote) write(s, 'Tales', x + 46, y, 24, '#1a2a24', 0.35, o.wrote); continue; } if (kind === 'numeros') write(s, String(4100 + base * 7 + i * 13 + Math.floor(rnd(base + i) * 9)), x + 46, y, 19, '#3a4a42', 0.25); else { g.fillStyle = '#3a4a42'; let at = x + 4; for (let w = 0; w < 2 + Math.floor(rnd(base + i) * 2); w++) { const n = 20 + rnd(base + i * 3 + w) * 34; for (let c = 0; c < n; c += 5) g.fillRect(at + c, y - 3 + Math.sin(c * 1.3 + i) * 3, 3.4, 5); at += n + 9; } } } };
  page(o.left, -W + 14, seed, !!o.blank); page(o.right, 22, seed + 40, false); for (const [x, y, r] of [[-150, 84, 16], [120, -70, 22], [60, 90, 12]] as const) { g.save(); g.globalAlpha = 0.16; g.fillStyle = '#4a6a5c'; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0.3, 0, 7); g.fill(); g.restore(); }
  if (turn > 0 && turn < 1) { const q = o.back ? turn : 1 - turn, e = -Math.cos(q * 3.1416) * W, up = Math.sin(q * 3.1416) * 40; poly(s, [[0, -H + 12], [e, -H + 4 - up], [e, H - up], [0, H]], e > 0 ? '#f4ecd4' : '#cabd9c'); poly(s, [[e, -H + 4 - up], [e - 2, -H + 4 - up], [e - 2, H - up], [e, H - up]], '#8a7c5c'); }
}

// ---- o Barão
/** O tamanho dele ao lado dos outros. */
export const BZ = 0.9;
/** Ele nunca é espelhado: `dir`, na pose, é que o vira. */
export function baron(s: Cine, p: BarPose, x: number, y: number = FLOOR + 6, z = BZ, shade = true): void { if (shade) shadow(s, x, y + 1, 34 * z / BZ); putBarao(s.g, s.assets, p, x, y, 3, z); }
/** Onde a mão dele está, nas medidas do panorama. */
export const palmOf = (p: BarPose, which: 'right' | 'left', x: number, y: number = FLOOR + 6, z = BZ): Pt => { const [a, b] = barHand(p, which).at; return [x + a * 3 * z, y + b * 3 * z]; };
/** O meio da caldeira, e cada um dos cinco encaixes. */
export const chestOf = (p: BarPose, x: number, y: number = FLOOR + 6, z = BZ): Pt => { const [a, b] = barAt(p).chest; return [x + a * 3 * z, y + b * 3 * z]; };
export const socket = ([x, y]: Pt, i: number, z = BZ): Pt => { const a = -Math.PI / 2 + (i / 5) * 6.2832; return [x + Math.cos(a) * 17.1 * z, y + Math.sin(a) * 17.1 * z]; };
/** Um pedaço de sebe alto e de perto, para quem apara. */
export function hedge(s: Cine, x: number, y: number, w: number, h: number): void { const img = s.assets.extra('cena_gram_sebe'); if (!img) return; const { g } = s; for (let q = 0; q < w; q += 108) g.drawImage(img, 112, 208, Math.min(108, w - q), 60, x + q, y - h, Math.min(108, w - q), h); g.fillStyle = '#0e2412'; g.fillRect(x - 2, y - h, 2, h); g.globalAlpha = 0.35; g.fillRect(x, y - 8, w, 8); g.globalAlpha = 1; }
/** A calçada de pedra que dá a volta no gramado. */
export function paving(s: Cine, y = 318): void { const { g } = s; g.fillStyle = '#5a5458'; g.fillRect(0, y - 3, 760, 90); g.fillStyle = '#9a9294'; g.fillRect(0, y, 760, 90); for (let r = 0; r < 4; r++) { const yy = y + r * (14 + r * 4), h = 12 + r * 7, w = 62 + r * 16; for (let i = -1; i < 13; i++) { const x = i * w + (r % 2) * w * 0.5; g.fillStyle = ['#a8a0a2', '#b4acac', '#9c9496'][Math.floor(rnd(r * 20 + i + 3) * 3)]!; g.fillRect(x + 1.5, yy + 1.5, w - 3, h - 2); g.fillStyle = '#c4bcba'; g.fillRect(x + 1.5, yy + 1.5, w - 3, 1.5); } } for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? '#3f8630' : '#5aa23c'; g.fillRect(rnd(i) * 760, y - 7 + rnd(i + 9) * 4, 3, 6); } }
/** Os cinco, cada um no gesto em que estava. */
export const CAUGHT = [['gi_frente', 7], ['gv_senta', 0], ['gl_chapeu', 0], ['gc_cha', 2], ['ga_maco', 0]] as const;
/** Um mago que perde a cor de baixo para cima. `q` é quanto já perdeu; `top` faz a cor sair por cima. */
export function drained(s: Cine, id: string, f: number, x: number, y: number, k: number, q: number): void { const { g } = s, H = 220 * k; put(s, id, f, x, y, { k }); if (q <= 0) return; g.save(); g.beginPath(); g.rect(x - 130 * k, y + 14 * k - (H + 14 * k) * clamp01(q), 260 * k, (H + 14 * k) * clamp01(q)); g.clip(); put(s, id, f, x, y, { k, tint: '#8c8c94', tk: 0.12, gray: 1 }); g.restore(); }
/** As cinco partes na grama: de frente, um aro de luz com o mago dentro. */
export const RING: readonly Pt[] = [[262, 284], [566, 300], [530, 362], [214, 364], [120, 312]];
export function piece(s: Cine, t: number, i: number, x: number, y: number, o: { k?: number; gray?: number; a?: number } = {}): void { const { g } = s, { k = 1, gray = 0, a = 1 } = o, r = 30 * k, [id, f] = CAUGHT[i]!; s.glow(x, y - r, r * 2.1 + Math.sin(t * 3 + i) * 3, FIVE[i]!, 0.6 * a * (1 - gray * 0.6)); g.save(); g.globalAlpha = a; g.fillStyle = '#14121c'; g.beginPath(); g.arc(x, y - r, r, 0, 7); g.fill(); g.globalAlpha = a * 0.3 * (1 - gray * 0.7); g.fillStyle = FIVE[i]!; g.fill(); g.globalAlpha = a; g.clip(); drained(s, id, f, x, y - 2 * k, 0.34 * k, gray); g.restore(); g.save(); g.globalAlpha = a; g.strokeStyle = gray > 0.7 ? '#9a9aa4' : FIVE[i]!; g.lineWidth = 3 * k; g.beginPath(); g.arc(x, y - r, r, 0, 7); g.stroke(); g.restore(); }
/** Um cano que corre por pontos, com uma luz dentro em `q` (negativo: apagado). */
export function pipeline(s: Cine, pts: readonly Pt[], c: string, q: number, w = 9): void { const { g } = s; g.save(); g.lineJoin = g.lineCap = 'round'; for (const [d, v] of [[w + 4, '#120c0a'], [w, '#8a5420'], [w * 0.4, '#d9a23a']] as const) { g.strokeStyle = v; g.lineWidth = d; g.beginPath(); pts.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); } g.restore(); if (q < 0) return; const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1])), all = len.reduce((a, b) => a + b, 0); for (let n = 0; n < 7; n++) { let d = (q - n * 0.035) * all; if (d < 0 || d > all) continue; let i = 0; while (d > len[i]! && i < len.length - 1) d -= len[i++]!; const k = d / len[i]!; s.glow(mixn(pts[i]![0], pts[i + 1]![0], k), mixn(pts[i]![1], pts[i + 1]![1], k), (18 - n * 2) * (w / 9), c, 0.9); } }
