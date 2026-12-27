import { sfx } from '../audio/sfx.ts';
import { type Cine, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { put, scenery, spark, wash } from './atuar.ts';
import { type Pt, poly } from './neve.ts';

/** Os lugares do Relógio Partido, com o que se mexe neles. Dourado é a hora voltando, e só isso. */
export const HOUR = '#ffd76b';
export const siren = (): void => { sfx('bell'); sfx('undo'); };

/** Os dois ponteiros. `h` é a hora: 17.5 são cinco e meia. */
export function hands(s: Cine, x: number, y: number, r: number, h: number, c = '#1a1220', numbers = false): void {
  const { g } = s; g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = c; g.lineCap = 'round';
  if (numbers) { g.font = `${Math.round(r * 0.24)}px BattleMages`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) g.fillText(String(i), Math.sin((i / 12) * 6.283) * r * 0.8, -Math.cos((i / 12) * 6.283) * r * 0.8); }
  for (const [turn, len, w] of [[h / 12, 0.5, 0.09], [h, 0.76, 0.055]] as const) { const a = turn * 6.28319 - Math.PI / 2; g.lineWidth = Math.max(1.6, r * w); g.beginPath(); g.moveTo(-Math.cos(a) * r * 0.12, -Math.sin(a) * r * 0.12); g.lineTo(Math.cos(a) * r * len, Math.sin(a) * r * len); g.stroke(); }
  g.beginPath(); g.arc(0, 0, r * 0.07, 0, 7); g.fill(); g.restore();
}
/** A sirene passa pelo lugar: uma linha de luz varre da direita para a esquerda, como quem rebobina. `k` de 0 a 1. */
export function sweep(s: Cine, k: number, w = 760): void {
  if (k <= 0 || k >= 1) return; const { g } = s, x = mixn(w + 80, -120, ease(k)); wash(s, HOUR, 0.26 * Math.sin(k * 3.14), 'lighter'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = HOUR;
  for (const [d, a] of [[90, 0.1], [54, 0.14], [22, 0.24], [6, 0.8]] as const) { g.globalAlpha = a; g.fillRect(x, -40, d, 480); }
  for (let i = 0; i < 34; i++) { g.globalAlpha = 0.5 * rnd(i); g.fillRect(x + 10 + rnd(i + 9) * 150, rnd(i + 40) * 400, 30 + rnd(i + 3) * 70, 2); } g.restore();
}
/** A hora do dia na luz: manhã clara, tarde cor de laranja, noite azul. */
export function daylight(s: Cine, h: number): void { wash(s, '#ffb070', 0.5 * span(h, 14, 18) * (1 - span(h, 18.2, 20.5))); wash(s, '#6f78c4', 0.9 * span(h, 18.2, 20.5)); }

export const SHELF: readonly Pt[] = [[229, 163], [255, 163], [281, 163]], TABLE: readonly Pt[] = [[262, 292], [362, 296], [462, 292]];
/** Um prato entre o armário (0) e a mesa (1), em arco. */
export function plate(s: Cine, i: number, q: number, lift = 60): void { const [a, b] = [SHELF[i]!, TABLE[i]!], k = clamp01(q); put(s, 'prato', 0, mixn(a[0], b[0], k), mixn(a[1], b[1], k) - Math.sin(k * 3.14) * lift, { k: mixn(0.42, 1, k), rot: Math.sin(k * 3.14) * 0.5 }); }
export function candle(s: Cine, t: number, x: number, y: number, len: number, lit = true): void {
  const { g } = s; g.fillStyle = '#7a5528'; g.fillRect(x - 9, y - 3, 18, 5); g.fillStyle = '#efe2c0'; g.fillRect(x - 4, y - 3 - len, 8, len); g.fillStyle = '#c8b48a'; g.fillRect(x + 1, y - 3 - len, 3, len); if (!lit) return;
  const w = Math.sin(t * 9) * 1.2; poly(s, [[x - 4, y - 5 - len], [x + 4, y - 5 - len], [x + w, y - 20 - len]], '#ff9a3c'); poly(s, [[x - 2, y - 5 - len], [x + 2, y - 5 - len], [x + w * 0.6, y - 13 - len]], '#fff3b0');
}
interface Kitchen {
  t: number; hour: number; /** Cada prato, do armário (0) à mesa (1). Negativo: está na mão de alguém. */ plates?: readonly number[]; /** A porta, de 0 a 1. */ door?: number; lunch?: boolean; stool?: number; candle?: number; lit?: boolean;
  /** Quem está na soleira, atrás da mesa e na frente dela. */ outside?: () => void; behind?: () => void; front?: () => void;
}
/** A cozinha da Dalva. */
export function kitchen(s: Cine, o: Kitchen): void {
  const { g } = s, { t, hour, door = 0, plates = [0, 0, 0] } = o; scenery(s, 'relogio_lar');
  const day = 1 - span(hour, 18, 20); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1; g.fillStyle = day > 0.5 ? (hour > 16 ? '#ff9a5c' : '#fff0d0') : '#28306c'; for (const [x, y] of [[66, 76], [118, 76], [66, 124], [118, 124]] as const) g.fillRect(x, y, 48, 44); g.restore();
  hands(s, 396, 98, 29, hour); put(s, 'banquinho', 0, o.stool ?? 706, 348);
  if (door > 0) {
    g.fillStyle = day > 0.5 ? (hour > 16 ? '#e8905a' : '#ffe6b0') : '#141a3c'; g.fillRect(573, 123, 88, 208); g.save(); g.beginPath(); g.rect(573, 123, 88, 236); g.clip(); o.outside?.(); g.restore();
    const e = 661 - 88 * (1 - door * 0.8), d = door * 16; poly(s, [[661, 123], [e, 123 - d], [e, 331 + d], [661, 331]], '#4a2c1c'); poly(s, [[657, 126], [e + 3, 126 - d], [e + 3, 328 + d], [657, 328]], '#6b4428'); for (const y of [160, 288]) poly(s, [[661, y], [e, y - d * 0.4], [e, y + 5 - d * 0.4], [661, y + 5]], '#3a4256'); s.dot(e + 9, 236, 8, '#ffd76b');
  }
  plates.forEach((q, i) => { if (q === 0) plate(s, i, 0); }); o.behind?.();
  g.save(); g.beginPath(); for (const [i, [x, y]] of ([[211, 276], [514, 276], [537, 303], [537, 319], [522, 319], [522, 370], [506, 370], [506, 319], [219, 319], [219, 370], [203, 370], [203, 319], [188, 319], [188, 303]] as const).entries()) if (i) g.lineTo(x, y); else g.moveTo(x, y); g.closePath(); g.clip(); scenery(s, 'relogio_lar'); g.restore();
  if (o.lunch) put(s, 'marmita', 0, 312, 258); plates.forEach((q, i) => { if (q > 0) plate(s, i, q); }); if (o.candle !== undefined) candle(s, t, 412, 288, o.candle, o.lit !== false);
  o.front?.(); daylight(s, hour); if (o.candle !== undefined && o.lit !== false) { const w = 0.9 + 0.1 * Math.sin(t * 7); s.glow(412, 262, 190 * w, '#ff9a3c', 0.9); s.glow(412, 262, 70, '#ffe0a0', 0.6); }
}

/** A praça do relógio: o céu por trás do portão. `open` afasta as folhas dele. */
export function yard(s: Cine, t: number, hour: number, o: { open?: number; behind?: () => void; front?: () => void } = {}): void {
  const { g } = s, night = span(hour, 18.3, 20.5), sky = g.createLinearGradient(0, 0, 0, 330); for (const [at, a, b] of [[0, '#5a4a86', '#0a0d28'], [0.6, '#e8906a', '#1c2454'], [1, '#ffd090', '#3a3f7c']] as const) sky.addColorStop(at, night > 0.5 ? b : a); g.fillStyle = sky; g.fillRect(0, 0, 760, 340);
  if (night > 0) for (let i = 0; i < 80; i++) s.dot(rnd(i + 70) * 760, rnd(i + 31) * 190, 1.5 + rnd(i) * 1.5, '#ffffff', night * (0.5 + 0.5 * Math.sin(t * 2 + i)));
  for (let i = 0; i < 9; i++) { const w = 60 + rnd(i) * 50, x = i * 92 - 20, h = 50 + rnd(i + 4) * 60; g.fillStyle = night > 0.5 ? '#0e1230' : '#6a4668'; g.fillRect(x, 330 - h, w, h); g.fillRect(x + w * 0.3, 312 - h, 12, 24); }
  s.g.fillStyle = night > 0.5 ? '#0c0a18' : '#241826'; g.fillRect(286, 250, 188, 82); o.behind?.(); scenery(s, 'relogio_portao'); s.glow(380, 84, 90, HOUR, 0.25 + night * 0.4); hands(s, 380, 84, 41, hour, '#1a1220', true);
  const q = 1 - (o.open ?? 0) * 0.86; for (const side of [-1, 1]) for (let i = 0; i < 8; i++) { const x = 380 + side * (94 - i * 12.6 * q - 3); g.fillStyle = '#141020'; g.fillRect(x - 2, 176, 5, 156); g.fillStyle = '#4a4458'; g.fillRect(x - 2, 176, 2, 156); poly(s, [[x - 4, 177], [x + 5, 177], [x + 0.5, 166]], '#bd8c2c'); if (!i) for (const y of [196, 306]) { g.fillStyle = '#141020'; g.fillRect(side < 0 ? x : x - 94 * q, y, 94 * q, 6); } }
  o.front?.(); daylight(s, Math.min(hour, 19));
}
/** Uma corda torcida entre dois pontos. `sag` é a barriga: 0 é corda esticada. */
export function rope(s: Cine, a: Pt, b: Pt, sag = 0, w = 5): void {
  const { g } = s, mid: Pt = [(a[0] + b[0]) / 2 + sag, (a[1] + b[1]) / 2 + Math.abs(sag) * 0.4]; g.save(); g.lineCap = 'round';
  for (const [c, d] of [['#2a1a0a', w + 3], ['#b08a4c', w]] as const) { g.strokeStyle = c; g.lineWidth = d; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...mid, ...b); g.stroke(); }
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (w * 1.5))); g.strokeStyle = '#7a5a2c'; g.lineWidth = Math.max(1, w * 0.3); for (let i = 0; i < n; i++) { const q = i / n, u = 1 - q, x = u * u * a[0] + 2 * u * q * mid[0] + q * q * b[0], y = u * u * a[1] + 2 * u * q * mid[1] + q * q * b[1]; g.beginPath(); g.moveTo(x - w * 0.4, y - w * 0.35); g.lineTo(x + w * 0.4, y + w * 0.35); g.stroke(); } g.restore();
}
/** O clarão da sirene, que cobre a troca do que volta. */
export const ring = (s: Cine, t: number, at: number, a = 0.5): void => s.flash(spark(t, at, 0.5) * a, HOUR);
/** Vapor de xícara cheia. */
export function vapor(s: Cine, t: number, x: number, y: number, k = 1, a = 0.5): void { for (let i = 0; i < 5; i++) { const q = (t * 0.45 + rnd(i)) % 1; s.dot(x + (rnd(i + 3) - 0.5) * 14 * k + Math.sin(t * 2 + i * 2 + q * 4) * 4 * k, y - q * 34 * k, (3 + q * 5) * k, '#ffffff', Math.sin(q * 3.14) * a * 0.5); } }
/** Um relógio de bolso aberto, com a hora de cada um. */
export const watch = (s: Cine, x: number, y: number, r: number, h: number): void => { const { g } = s; for (const [c, k] of [['#3a2608', 1.12], ['#d8a848', 1.04], ['#f8efd8', 0.84]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill(); } g.fillStyle = '#d8a848'; g.fillRect(x - r * 0.12, y - r * 1.32, r * 0.24, r * 0.26); hands(s, x, y, r * 0.8, h, '#1a1220', true); };
