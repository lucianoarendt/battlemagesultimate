import { type Cine, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { put, scenery, stage, wash } from './atuar.ts';
import { type Pt, poly } from './neve.ts';
import { candle } from './relogio-palco.ts';

/** Os lugares do Parque Encantado, com o que se mexe neles. A névoa cor-de-rosa é o perfume, e só isso; o carinho de verdade tem luz de vela. */
export const MIST = '#ff9ec0', WARM = '#ffc070', RED = '#e2405a';
type Eye = Parameters<typeof stage>[1];
interface Set { behind?: () => void; front?: () => void }

function heartPath(s: Cine, x: number, y: number, r: number): void { const { g } = s; g.beginPath(); g.moveTo(x, y + r * 0.95); g.bezierCurveTo(x - r * 1.5, y, x - r * 0.95, y - r * 1.1, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.95, y - r * 1.1, x + r * 1.5, y, x, y + r * 0.95); g.closePath(); }
/** O lacre em forma de coração, que se enche de vermelho de baixo para cima. `full` de 0 a 1. */
export function seal(s: Cine, x: number, y: number, r: number, full: number): void {
  const { g } = s; g.save(); heartPath(s, x, y, r); g.fillStyle = '#f0d8d4'; g.fill(); g.save(); g.clip(); g.fillStyle = '#c0203c'; g.fillRect(x - r * 1.4, y + r - r * 1.9 * full, r * 2.8, r * 2.4); g.fillStyle = '#ff6a7c'; g.fillRect(x - r * 1.4, y + r - r * 1.9 * full, r * 2.8, Math.max(1.5, r * 0.08)); g.fillStyle = '#ffffff'; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(x - r * 0.5, y - r * 0.32, r * 0.2, r * 0.12, -0.6, 0, 7); g.fill(); g.restore(); g.strokeStyle = '#1a060c'; g.lineWidth = Math.max(1.6, r * 0.1); heartPath(s, x, y, r); g.stroke(); g.restore();
}
/** Um coração pequeno de papel ou de vapor. */
export function love(s: Cine, x: number, y: number, r: number, c: string, a = 1): void { const { g } = s; g.save(); g.globalAlpha *= clamp01(a); g.fillStyle = c; heartPath(s, x, y, r); g.fill(); g.restore(); }
/** A névoa do perfume, baixa e devagar. */
export function haze(s: Cine, t: number, k: number, y = 350): void { if (k <= 0) return; const { g } = s; g.save(); g.fillStyle = MIST; for (let i = 0; i < 16; i++) { const v = 8 + rnd(i) * 14, x = ((rnd(i + 20) * 900 + t * v) % 920) - 80; g.globalAlpha = k * (0.07 + rnd(i + 3) * 0.09); g.beginPath(); g.ellipse(x, y - rnd(i + 9) * 46 + Math.sin(t * 0.6 + i) * 5, 80 + rnd(i + 5) * 70, 16 + rnd(i + 7) * 20, 0, 0, 7); g.fill(); } g.restore(); }
/** Redesenha um pedaço do cenário por cima de quem está atrás dele. */
export function over(s: Cine, name: string, pts: readonly Pt[]): void { const { g } = s; g.save(); g.beginPath(); pts.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.clip(); scenery(s, name); g.restore(); }
/** Um close: o cenário escurecido ao fundo, e o objeto em pontos a partir do centro da tela. */
export function close(s: Cine, eye: Eye, back: () => void, dark: number, draw: () => void, tint = '#1c1238'): void { stage(s, eye, () => { back(); wash(s, tint, dark); }); const { g } = s, k = Math.min(s.W / 640, s.H / 360); g.save(); g.translate(s.W / 2, s.H / 2); g.scale(k, k); draw(); g.restore(); }
/** Alguém de mãos dadas com um objeto que voa em arco: não use para objeto que ninguém jogou. */
export const arc = (a: Pt, b: Pt, k: number, up: number): Pt => [mixn(a[0], b[0], k), mixn(a[1], b[1], k) - Math.sin(k * 3.14) * up];

/** A sala de pedra onde ele guarda as cartas. A mesa fica na frente de quem está atrás dela. */
export function crypt(s: Cine, t: number, o: Set = {}): void { scenery(s, 'parque_mesa'); o.behind?.(); over(s, 'parque_mesa', [[176, 270], [452, 270], [480, 300], [480, 318], [456, 318], [456, 374], [402, 374], [402, 318], [228, 318], [228, 374], [175, 374], [175, 318], [148, 318], [148, 300]]); candle(s, t, 190, 282, 18); candle(s, t + 3, 440, 282, 12); s.glow(634, 220, 130, '#fff0c0', 0.35); o.front?.(); for (const x of [190, 440]) { s.glow(x, 252, 120 + 5 * Math.sin(t * 7 + x), '#ff9a3c', 0.6); } }
/** A rua da cidade. */
export function street(s: Cine, t: number, fog: number, o: Set = {}): void { scenery(s, 'parque_rua'); o.behind?.(); haze(s, t, fog * 0.8, 338); o.front?.(); haze(s, t + 40, fog * 0.7, 392); }

interface Gate extends Set { t: number; /** O lacre, de 0 a 1. */ full: number; shoes?: boolean; cup?: boolean; /** O braço que leva as coisas: até onde a pinça foi, e o que ela segura. */ arm?: Pt; grips?: () => void; dome?: boolean; /** Quem está atrás do balcão. */ clerk?: () => void; empty?: number }
export const HOLE: Pt = [359, 170], SPOT: Pt = [178, 200], TAP: Pt = [276, 214];
/** O portão do Parque, com o balcão das trocas. */
export function parkGate(s: Cine, o: Gate): void {
  const { g } = s, { t } = o; scenery(s, 'parque_portao'); if (o.shoes !== false) put(s, 'sapatinhos', 0, SPOT[0], SPOT[1], { k: 0.62 }); if (o.cup) put(s, 'xicarinha', 0, SPOT[0], SPOT[1] - 5, { k: 0.8 });
  for (const [w, c] of [[11, '#3a1410'], [7, '#b85a38'], [2, '#e8905c']] as const) { g.fillStyle = c; g.fillRect(TAP[0] - w / 2, 206, w, 24); g.fillRect(TAP[0] - w / 2, 224, 22, w); } g.fillStyle = '#b01c34'; g.fillRect(TAP[0] - 11, 208, 22, 5); // a torneira
  if (o.arm) { const [x, y] = o.arm; for (const [w, c] of [[8, '#0b080d'], [5, '#8d92a6'], [1.6, '#e0e6ee']] as const) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(HOLE[0], HOLE[1]); const mx = (HOLE[0] + x) / 2, my = Math.min(HOLE[1], y) - 34 * clamp01((HOLE[0] - x) / 90); g.lineTo(mx, my); g.lineTo(x, y - 16); g.stroke(); g.beginPath(); g.moveTo(x - 9, y - 2); g.lineTo(x - 7, y - 13); g.lineTo(x, y - 16); g.lineTo(x + 7, y - 13); g.lineTo(x + 9, y - 2); g.stroke(); } o.grips?.(); over(s, 'parque_portao', [[384, 130], [400, 130], [400, 206], [384, 206]]); }
  o.behind?.(); o.clerk?.(); over(s, 'parque_portao', [[30, 262], [396, 262], [396, 276], [392, 350], [34, 350], [30, 276]]); if (o.dome !== false) { seal(s, 364, 238, 12, o.full); s.glow(364, 238, 30, RED, 0.2 + 0.08 * Math.sin(t * 3)); put(s, 'redoma', 0, 364, 268, { k: 0.56 }); } o.front?.();
}

/** A casinha do carrossel. A mesa fica na frente de quem está atrás dela, e as cadeiras são da cena. */
export function cottage(s: Cine, t: number, o: Set & { cups?: boolean; ink?: boolean; dark?: number; door?: number; outside?: () => void } = {}): void {
  const { g } = s, { door = 0 } = o; scenery(s, 'parque_casinha');
  if (door > 0) { g.fillStyle = '#1a1238'; g.fillRect(573, 111, 95, 221); g.save(); g.beginPath(); g.rect(573, 111, 95, 246); g.clip(); s.glow(620, 210, 90, '#6a4aa8', 0.7); o.outside?.(); g.restore(); const e = 668 - 95 * (1 - door * 0.8), d = door * 16; poly(s, [[668, 111], [e, 111 - d], [e, 332 + d], [668, 332]], '#2a1218'); poly(s, [[665, 114], [e + 3, 114 - d], [e + 3, 329 + d], [665, 329]], '#84483e'); s.dot(e + 8, 236, 7, '#eab840'); }
  o.behind?.(); over(s, 'parque_casinha', [[246, 276], [506, 276], [530, 302], [530, 322], [512, 324], [512, 368], [502, 368], [502, 324], [250, 324], [250, 368], [240, 368], [240, 324], [222, 322], [222, 302]]);
  put(s, 'bolo', o.ink ? 1 : 0, 376, 296); if (o.cups !== false) { put(s, 'xicarinha', 0, 296, 292); put(s, 'xicarinha', 0, 456, 292); } candle(s, t, 420, 288, 16); if (o.dark) wash(s, '#1a1030', o.dark); s.glow(420, 262, 170 + 5 * Math.sin(t * 7), WARM, 0.32); s.glow(420, 262, 46, '#ffe0a0', 0.4); o.front?.(); s.glow(420, 262, 170, WARM, 0.08);
}
/** O carrossel parado. `lit` acende a janela da casinha. */
export function carousel(s: Cine, t: number, lit: number, o: Set & { morning?: number } = {}): void {
  scenery(s, 'parque_carrossel'); o.behind?.(); if (lit > 0) { s.glow(341, 241, 100, WARM, 0.9 * lit); s.glow(341, 300, 60, WARM, 0.4 * lit); } const m = o.morning ?? 0; if (m) { wash(s, '#ffb890', 0.42 * m, 'lighter'); wash(s, '#ffd8b0', 0.5 * m); } o.front?.(); if (m) wash(s, '#ffe0c0', 0.35 * m); else for (let i = 0; i < 14; i++) s.dot(rnd(i) * 760, 300 + Math.sin(t * 0.5 + i) * 30 - rnd(i + 5) * 120, 2, '#ffe6a0', 0.3 + 0.3 * Math.sin(t * 2 + i * 3));
}
/** Os pontos do perfume saindo de um frasco, em aros que se abrem. */
export function waft(s: Cine, x: number, y: number, q: number, r = 260): void { if (q <= 0) return; const { g } = s; g.save(); g.fillStyle = MIST; for (let i = 0; i < 40; i++) { const a = rnd(i) * 6.28, d = ease(clamp01(q * (0.6 + rnd(i + 7) * 0.7))) * r, k = clamp01(1.2 - q); g.globalAlpha = 0.24 * k; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55 - q * 26, 8 + q * 26 * rnd(i + 2), 0, 7); g.fill(); } g.restore(); for (let i = 0; i < 9; i++) love(s, x + Math.cos(rnd(i) * 6.28) * r * 0.6 * ease(q), y - q * 60 * (0.4 + rnd(i + 3)) + Math.sin(rnd(i + 8) * 6) * 40 * q, 5 + rnd(i + 5) * 4, '#ffd0de', 1.1 - q); }

/** Escreve com a letra de alguém. `mess` entorta cada letra: 0 é a letra bonita do Barão. */
export function write(s: Cine, text: string, x: number, y: number, size: number, c: string, mess: number, shown = 1): void {
  const { g } = s; g.save(); g.fillStyle = c; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `${size}px BattleMages`; let at = x - g.measureText(text).width / 2; const n = Math.round(text.length * clamp01(shown)); [...text].slice(0, n).forEach((ch, i) => { const w = g.measureText(ch).width, k = 1 + (rnd(i + 11) - 0.5) * 0.5 * mess; g.save(); g.translate(at + w / 2, y + (rnd(i + 3) - 0.5) * size * 0.34 * mess); g.rotate((rnd(i + 29) - 0.5) * 0.5 * mess); g.scale(k, k); g.fillText(ch, -w / 2, 0); g.restore(); at += w; }); g.restore();
}
/** Uma folha aberta, em pontos a partir do meio, com as dobras. */
export function sheet(s: Cine, w: number, h: number, worn = 0): void { poly(s, [[-w - 4, -h - 4], [w + 4, -h - 2], [w + 5, h + 4], [-w - 3, h + 5]], '#2a1624', 0.6); poly(s, [[-w, -h], [w, -h + 2], [w + 1, h], [-w + 1, h + 1]], worn ? '#e8d8b4' : '#f8eed6'); const { g } = s; g.save(); g.strokeStyle = worn ? '#b89a6c' : '#dcc9a0'; g.lineWidth = 1.5 + worn; for (const q of [-0.33, 0.33]) { g.beginPath(); g.moveTo(-w, h * q); g.lineTo(w, h * q + 1); g.stroke(); } g.beginPath(); g.moveTo(0, -h); g.lineTo(1, h); if (worn) g.stroke(); g.restore(); }
/** Um envelope de perto, a partir do meio. `back` mostra o lacre; sem ele, a frente, onde vai o nome. */
export function envelope(s: Cine, w: number, h: number, back = true): void { poly(s, [[-w - 4, -h - 4], [w + 4, -h - 4], [w + 4, h + 4], [-w - 4, h + 4]], '#1a0c18'); poly(s, [[-w, -h], [w, -h], [w, h], [-w, h]], '#f4e8cc'); poly(s, [[-w, h - 7], [w, h - 7], [w, h], [-w, h]], '#d8c49a'); if (!back) return; const { g } = s; g.save(); g.strokeStyle = '#c4ac80'; g.lineWidth = 3; g.beginPath(); g.moveTo(-w, -h); g.lineTo(0, h * 0.16); g.lineTo(w, -h); g.stroke(); g.restore(); seal(s, 0, h * 0.1, h * 0.26, 1); }
/** Entra e sai de cena: 0 fora, 1 dentro. */
export const during = (t: number, a: number, b: number, d = 0.4): number => span(t, a, a + d) * (1 - span(t, b - d, b));

/** A casa das cartas: a esteira despeja, o caldo dissolve, e o coração de cada carta sobe em vapor. `run` de 0 a 1 é a força da fornalha. */
export function boiler(s: Cine, t: number, o: Set & { run?: number } = {}): void {
  const { g } = s, run = o.run ?? 1; scenery(s, 'parque_caldeira'); const A: Pt = [790, 52], B: Pt = [470, 112];
  for (let i = 0; i < 9; i++) { const q = (t * 0.4 * run + i / 9) % 1, x = 160 + rnd(i) * 280, y = 158 + (rnd(i + 4) - 0.5) * 26; g.save(); g.fillStyle = '#ffd0de'; g.globalAlpha = Math.sin(q * 3.14) * 0.8; g.beginPath(); g.ellipse(x, y, 4 + q * 12, 2 + q * 4, 0, 0, 7); g.fill(); g.restore(); }
  for (let i = 0; i < 7; i++) { const q = ((t * 0.55 * run + i * 0.9) % 6.3) / 1.1; if (q < 1) { const x = B[0] - 14 - q * 34 - (i % 3) * 8, y = mixn(B[1], 156, q * q); put(s, 'carta', 0, x, y + 8, { k: 0.62, rot: q * 3 + i }); } else if (q < 2.6) put(s, 'carta', 0, B[0] - 50 - (i % 3) * 8 - q * 6, 162 + q * 2, { k: 0.62, rot: 3 + i, alpha: clamp01(2.6 - q), tint: MIST, tk: 0.5 }); }
  for (let i = 0; i < 16; i++) { const q = (t * 0.17 * run + rnd(i)) % 1, x = 170 + rnd(i + 3) * 260 + Math.sin(t + i) * 12; love(s, x, 150 - q * 150, 6 + rnd(i) * 7 + q * 5, i % 3 ? MIST : '#ffd0de', Math.sin(q * 3.14) * 0.8); }
  g.save(); g.strokeStyle = '#0b080d'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); g.strokeStyle = '#4a3450'; g.lineWidth = 11; g.stroke(); g.restore(); for (let i = 0; i < 12; i++) { const q = (t * 0.09 * run + i / 12) % 1, x = mixn(A[0], B[0], q), y = mixn(A[1], B[1], q); s.dot(x, y + 2, 5, '#8c6a90'); if (i % 2) put(s, 'carta', 0, x, y - 2, { k: 0.62, rot: -0.18 }); } for (const q of [0.2, 0.5, 0.8]) { g.strokeStyle = '#d9a23a'; g.lineWidth = 3; g.beginPath(); g.moveTo(mixn(A[0], B[0], q), mixn(A[1], B[1], q) + 8); g.lineTo(mixn(A[0], B[0], q), 330); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; }
  s.glow(300, 330, 120, '#ff7a1c', 0.7 * run + 0.1 * Math.sin(t * 9)); s.glow(300, 140, 220, MIST, 0.5 * run); o.behind?.(); o.front?.();
}
