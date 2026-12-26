import { sfx } from '../audio/sfx.ts';
import { ATLAS, POSTERS } from '../render/assets.ts';
import { type Cine, PAN_H, PAN_W, type Shot, ease, mixn, rnd, span } from '../ui/cine.ts';
import { zoom } from './cripta-cenas.ts';
import { shade } from './mor-cenas.ts';

/** O gancho das Ruínas de Gelo: a fumaça da Companhia vai para o norte, a neve chega cinza e o gelo pinga. A imagem diz a causa; o texto, não. */
const STACKS = ATLAS.stacks as [number, number][];
/** Um rolo de fumaça, redondo e macio. */
export function puff(s: Cine, x: number, y: number, r: number, c: string, a: number): void { if (a <= 0) return; const { g } = s; g.save(); g.fillStyle = c; for (const k of [1, 0.72, 0.42]) { g.globalAlpha = Math.min(1, a) * 0.5; g.beginPath(); g.arc(Math.round(x), Math.round(y), r * k, 0, 7); g.fill(); } g.restore(); }
/** Fumaça que sai de cada chaminé e corre para a direita, até cobrir o céu. */
function smoke(s: Cine, t: number, x: number, thick: number): void {
  const at = Math.round(Math.max(0, Math.min(PAN_W - s.W, x)));
  STACKS.forEach(([cx, cy], i) => { for (let n = 0; n < 7; n++) {
    const q = (t * 0.13 + n / 7 + rnd(i)) % 1, px = cx - at + q * q * 420 + Math.sin(t + n + i) * 4, py = cy + s.H - PAN_H - q * 120 + q * q * 40; if (px < -60 || px > s.W + 60) continue;
    puff(s, px, py, 3 + q * 25, i % 2 ? '#2c2630' : '#40363e', thick * 0.75 * Math.min(1, q * 8) * (1 - q));
  } });
}
/** Neve que cai mansa. `soot` de 0 (branca) a 1 (cinza de fuligem). */
export function snow(s: Cine, t: number, n: number, soot: number): void {
  for (let i = 0; i < n; i++) { const q = (t * (0.07 + rnd(i) * 0.09) + rnd(i + 5)) % 1, dark = rnd(i + 31) < soot; s.dot(rnd(i + 60) * s.W + Math.sin(t * 0.8 + i) * 16, q * s.H, 2 + rnd(i) * 3.4, dark ? (i % 2 ? '#5c5660' : '#7c767e') : '#ffffff', 0.9 * Math.sin(q * 3.14)); }
}
export const ruins = (s: Cine, x: number): void => { s.layer('gelo_ceu', x * 0.4); s.layer('gelo', x); };

/** Pontos da folha por ponto do desenho. */
const UNIT = (POSTERS['sincelo']?.h ?? 0) / 92;
const DROPS = [0.9, 2.1, 2.9, 3.4, 3.75] as const, CRACK = 4;
const thaw: Shot[] = [
  { // chaminés a perder de vista, e a fumaça toda indo para o mesmo lado
    secs: 5.4, fadeIn: 0.8, fadeOut: 0.5, cues: [[0.3, () => sfx('gate')], [1.4, () => sfx('quake')], [3, () => sfx('nova')]],
    draw(s, t) {
      const x = ease(t / 5.4) * (PAN_W - s.W); zoom(s, s.W / 2, s.H / 2, mixn(1.12, 1.02, ease(t / 5.4)), () => { s.layer('fuligem_ceu', x * 0.4); s.layer('chamines', x); smoke(s, t + 8, x, 1); });
      const { g } = s, k = span(t, 0.5, 5), sky = g.createLinearGradient(0, 0, 0, s.H * 0.8); sky.addColorStop(0, `rgba(30,24,32,${String(0.85 * k)})`); sky.addColorStop(1, 'rgba(30,24,32,0)'); g.fillStyle = sky; g.fillRect(0, 0, s.W, s.H);
    },
  },
  { // a mesma fumaça chega às ruínas
    secs: 6.2, fadeIn: 0.7, fadeOut: 0.4, cues: [[0.4, () => sfx('memory')]],
    lines: [[1.4, 'Naquele ano, a neve chegou cinza.', 5.7]],
    draw(s, t) {
      const soot = ease(span(t, 0.8, 4.6)), x = 100 + t * 8, { g } = s;
      zoom(s, s.W / 2, s.H * 0.5, mixn(1.02, 1.12, ease(t / 6.2)), () => { ruins(s, x); g.save(); g.globalAlpha = 0.34 * soot; g.fillStyle = '#4a444c'; g.fillRect(-60, -60, s.W + 120, s.H + 120); g.restore(); });
      for (let i = 0; i < 70; i++) { const lead = soot * 1.5 - rnd(i) * 0.6, px = mixn(-140, s.W * 1.05, Math.min(1, Math.max(0, lead)) * (0.35 + rnd(i + 8) * 0.65)); if (lead > 0) puff(s, px + Math.sin(t * 0.6 + i) * 10, rnd(i + 4) * 62, 20 + rnd(i + 2) * 24, i % 2 ? '#38353e' : '#4a474f', 0.42 * Math.min(1, lead * 2)); }
      snow(s, t, 130, soot);
    },
  },
  { // uma gota. Depois outra. Depois a rachadura
    secs: 7, fadeIn: 0.4, fadeOut: 0.15, cues: [...DROPS.map((at): [number, () => void] => [at + 0.42, () => sfx('splash')]), [CRACK, () => { sfx('ice'); sfx('crystal'); }], [CRACK + 0.9, () => { sfx('quake'); sfx('ice'); }]],
    lines: [[1, 'E o gelo que nunca derretia começou a pingar.', 5]],
    draw(s, t) {
      const lake = s.H * 0.8, x = s.W / 2, ice = 0.62, tip = 74 * UNIT * ice, crack = t - CRACK, down = ease(span(t, CRACK, CRACK + 1.4));
      zoom(s, x, mixn(s.H * 0.46, lake, down), mixn(1.04, 1.7, down), () => {
        ruins(s, 126); shade(s, 0.1); s.sprite('posters', POSTERS['sincelo'], 0, x, 0, { k: ice }); s.sprite('posters', POSTERS['sincelo'], 0, x - 168, -14, { k: 0.5 }); s.sprite('posters', POSTERS['sincelo'], 0, x + 172, -8, { k: 0.54, flip: true });
        for (const at of DROPS) {
          const grow = span(t, at - 0.7, at), fall = span(t, at, at + 0.42); if (grow > 0 && fall <= 0) s.dot(x, tip + grow * 3, 3 + grow * 6, '#d8f5ff', 1); if (fall > 0 && fall < 1) { const y = mixn(tip, lake, fall * fall); s.dot(x, y, 9, '#e8fbff', 1); s.dot(x, y - 8, 5, '#a8e4ff', 0.8); }
          const q = (t - at - 0.42) / 1.1; if (q > 0 && q < 1) { const { g } = s; g.save(); g.strokeStyle = '#e8fbff'; g.lineWidth = 2; for (const lag of [0, 0.2]) if (q > lag) { g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(x, lake, (q - lag) * 120, (q - lag) * 22, 0, 0, 7); g.stroke(); } g.restore(); for (let i = 0; i < 10 && q < 0.4; i++) { const v = q / 0.4; s.dot(x + (rnd(i) - 0.5) * 80 * v, lake - Math.sin(v * 3.14) * (14 + rnd(i + 3) * 30), 4, '#d8f5ff', 1 - v); } }
        }
        if (crack > 0) { s.glow(x, lake + 14, 150 * Math.min(1, crack), '#7fdcff', 0.8); for (let i = 0; i < 11; i++) { let px = x, py = lake; const a = (i / 11) * 6.28 + 0.2, len = 46 * Math.min(1, crack / 1.3); for (let n = 0; n < len * 2.4; n++) { const turn = (rnd(i * 60 + Math.floor(n / 5)) - 0.5) * 2.4; px += Math.cos(a) * 2.4; py += Math.sin(a) * 0.7 + turn * 0.42; if (py > s.H * 0.73) { s.dot(px, py + 1.5, 3, '#0a2440', 0.9); s.dot(px, py, 2, '#ecfcff', 1); } } } }
      });
      if (crack > 0 && crack < 0.05) s.shake(0.5); if (crack > 0.9 && crack < 0.95) s.shake(0.8); snow(s, t + 20, 70, 1);
    },
  },
];
export const DEGELO = { thaw } as const satisfies Record<string, readonly Shot[]>;
