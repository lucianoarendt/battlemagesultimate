import { type MageId } from '@bm/sim';
import { ATLAS, FOES, PROPS, type SpriteMeta } from '../render/assets.ts';
import { LIGHTS, barIdle, barRoar, putBarao } from '../render/barao.ts';
import { anvilIdle, toll } from '../render/bigorna.ts';
import { croIdle, croRoar } from '../render/cronometro.ts';
import { dynIdle, dynRoar } from '../render/dinamo.ts';
import { idle, roar } from '../render/mor.ts';
import { shipIdle, shipRoar } from '../render/quebra-gelo.ts';
import { ursIdle, ursOpen } from '../render/ursao.ts';
import { type Cine, mixn, rnd } from '../ui/cine.ts';
import { flameAt, hearth } from './forja.ts';
import { sparks, steam } from './mor-cenas.ts';
import { cased } from './nivea-cenas.ts';
import { BLUE, bolt } from './tempestade.ts';
import { perch } from './torre-palco.ts';

/**
 * O que o mapa mostra de um capítulo aberto e não vencido: o chefe, e na frente dele o mago no lugar em que a história o deixa.
 * O chão é y = 0 e o quadro vai de -150 a 150 na largura, com uns 225 de altura. `k` é o berro, de 0 a 1, ou -1 quando o chefe só respira.
 */
export interface Captive { mage: MageId; color: string; sheets: readonly string[]; boss(s: Cine, t: number, k: number): void; /** O lugar em que o mago está, com ele dentro. */ held(s: Cine, t: number, k: number): void }

const LAWN = ATLAS.gramado_jogo as Record<string, SpriteMeta>;
/** Corrente esticada entre dois pontos, com um pouco de barriga. */
function chain(s: Cine, x0: number, y0: number, x1: number, y1: number, sag = 0): void { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 7); for (let i = 0; i <= n; i++) { const q = i / n; s.sprite('foes', FOES['mor_elo'], i, mixn(x0, x1, q), mixn(y0, y1, q) + Math.sin(q * 3.14) * sag); } }
/** O tranco de quem força a prisão por dentro, de tempos em tempos. */
const tug = (t: number, every: number): number => { const q = t % every; return q < 0.4 ? Math.sin(q * 48) * 2 * (1 - q / 0.4) : 0; };

/** Pelo número do capítulo. Capítulo novo sem entrada aqui mostra só o mago, como os vencidos. */
export const CAPTIVES: Readonly<Record<number, Captive>> = {
  1: { // o caixão acorrentado, e o Carcereiro que não deixa ninguém sair
    mage: 'necromante', color: '#4fd6c8', sheets: ['foes', 'atua_necromante'],
    boss(s, t, k) { s.glow(50, -120, 130, '#4fd6c8', 0.5 + Math.max(0, k) * 0.5); s.foe(k >= 0 ? 'carcereiro_urra' : 'carcereiro_idle', k >= 0 ? Math.min(2, k * 5) : t * 4, 48, 0, { flip: true }); },
    held(s, t) {
      const x = -88 + tug(t, 3.1), b = 0.5 + 0.2 * Math.sin(t * 2.4); s.glow(x, -44, 80, '#3f7fe0', b + 0.3); s.sprite('props', PROPS['coffin'], 1, x, -12, { k: 2 });
      s.mage('necromante', 'idle', t * 3, x, -20, { dir: 0, k: 1.35 }); s.souls(t, 12, x - 34, x + 34, -6, 110);
      chain(s, x - 46, -90, x + 46, -38, 4); chain(s, x + 46, -90, x - 46, -38, 4);
    },
  },
  2: { // a jaula da serraria, pendurada na corrente do guincho
    mage: 'roberson', color: '#ff8a2a', sheets: ['foes', 'atua_roberson'],
    boss(s, t, k) { s.glow(45, -90, 140, '#ff6a1a', 0.5 + Math.max(0, k) * 0.6); s.mor(k >= 0 ? roar(t, k) : idle(t, 0), 48, 0); if (k > 0.3) steam(s, 48, -150, (k - 0.3) * 1.8, 14); },
    held(s, t) {
      const x = -92, sway = Math.sin(t * 1.5) * 0.035 + tug(t, 3.7) * 0.02, { g } = s; g.save(); g.translate(x, -230); g.rotate(sway); g.translate(-x, 230);
      chain(s, x, -260, x, -112); s.sprite('props', PROPS['jaula'], 0, x, -8, { k: 0.95 }); s.glow(x, -46, 60, '#5fe07a', 0.7); s.mage('roberson', 'idle', t * 5, x, -14, { dir: 1, k: 1.2 }); s.sprite('props', PROPS['jaula_grade'], 0, x, -8, { k: 0.95 }); g.restore();
    },
  },
  3: { // a porta está aberta, mas ela não sai: as chamas da vila dependem dela
    mage: 'ignara', color: '#ff7a2a', sheets: ['foes', 'atua_ignara'],
    boss(s, t, k) { s.glow(50, -100, 140, '#ff7a2a', 0.5 + Math.max(0, k) * 0.5); s.anvil(k >= 0 ? toll(t, k) : anvilIdle(t, 0), 50, 0); },
    held(s, t) { const x = -86; hearth(s, x, 4, t, 0.92, Math.abs(Math.sin(t * 4)) * 2); for (let i = 0; i < 5; i++) { const a = t * 0.7 + i * 1.257; flameAt(s, t + i, x + Math.cos(a) * 68, -88 + Math.sin(a) * 16, 0.42); } },
  },
  4: { // ela se congelou para segurar o que restava do lago
    mage: 'nivea', color: '#7fdcff', sheets: ['foes', 'posters', 'atua_nivea'],
    boss(s, t, k) { s.glow(40, -60, 150, '#ff8a2a', 0.4 + Math.max(0, k) * 0.5); s.ship(k >= 0 ? shipRoar(t, k) : shipIdle(t, 0), 66, -4, { flip: true }); },
    held(s, t) { cased(s, t, -88, 2, 0.6, 0.3 + 0.08 * Math.sin(t * 2)); },
  },
  5: { // ninguém o prendeu: ele espera na ponta do ferro o raio que lhe prometeram
    mage: 'voltaire', color: '#8fb8ff', sheets: ['foes', 'posters'],
    boss(s, t, k) { s.glow(48, -110, 140, '#6fd0ff', 0.45 + Math.max(0, k) * 0.6); s.dynamo(k >= 0 ? dynRoar(t, k, 'JÁ SEI.') : dynIdle(t, 0), 48, 0); },
    held(s, t, k) {
      const x = -92, n = Math.floor(t * 11), hit = k > 0.35 && k < 0.6 ? 1 : 0; s.glow(x, -104, 80, '#ffe95e', 0.35 + hit); perch(s, t, x, 2, 0.95, t % 7 > 4.6 ? 1 : 0, 0.45 + hit * 0.55);
      if (rnd(n) > 0.6) bolt(s, [x - 14 + rnd(n) * 28, -70 * rnd(n + 1)], [x - 14 + rnd(n + 2) * 28, -70 * rnd(n + 3)], 0.8, n, 1, BLUE); if (hit) { bolt(s, [x + 40, -300], [x + 20, -2], 1, n, 3); sparks(s, x + 20, -4, (k - 0.35) * 2, 18, 90); }
    },
  },
  6: { // a corda da sirene desce da torre e termina no pulso dela, na hora em que ela serve o chá
    mage: 'cronos', color: '#d59bff', sheets: ['foes'],
    boss(s, t, k) { s.glow(48, -130, 150, '#ffdd7a', 0.45 + Math.max(0, k) * 0.5); s.chrono(k >= 0 ? croRoar(t, k) : croIdle(t, 0), 50, 5); },
    held(s, t, k) {
      const x = -92, pull = k > 0.1 ? Math.sin(Math.min(1, (k - 0.1) / 0.6) * Math.PI) : 0, y = -2 - pull * 26, { g } = s, hx = x + 9, hy = y - 21 - pull * 12;
      s.glow(x, -50, 90, '#d59bff', 0.45 + pull * 0.4); s.mage('cronos', 'idle', t * 4, x, y, { dir: 0, k: 1.35 });
      g.lineCap = 'round'; for (const [w, c] of [[4, '#2a1a18'], [2, '#b98a52']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(hx + 6, -300); g.quadraticCurveTo(hx + 6 + Math.sin(t * 1.3) * 5 * (1 - pull), -150, hx, hy); g.stroke(); g.beginPath(); g.ellipse(hx, hy + 1, 5, 3, 0, 0, 7); g.stroke(); }
      s.sprite('props', PROPS['mesa_cha'], 1, x - 34, 10, { k: 1.1 });
    },
  },
  7: { // ela pôs a mesa para dois e escreve de costas; o Ursão, atrás, só quer um abraço
    mage: 'amora', color: '#ff8ab4', sheets: ['ursao'],
    boss(s, t, k) { s.glow(44, -100, 150, '#ff9cc4', 0.45 + Math.max(0, k) * 0.5); s.bear(k >= 0 ? ursOpen(t, Math.min(1, k * 2)) : ursIdle(t), 50, 0, { k: 0.68 }); },
    held(s, t, k) {
      const x = -92, turn = k > 0.45; s.glow(x, -40, 90, '#ffc890', 0.7); s.sprite('props', PROPS['mesa_bolo'], 0, x, -8, { k: 1.25 }); s.mage('amora', 'idle', t * 4, x, 4 - (turn ? Math.abs(Math.sin(t * 9)) * 4 : 0), { dir: turn ? 0 : 4, k: 1.35 });
      for (let i = 0; i < 4; i++) { const q = (t * 0.22 + i / 4) % 1; s.sprite('props', PROPS['letter'], Math.floor(t * 4 + i), x - 40 + i * 24 + Math.sin(q * 7 + i) * 8, -30 - q * 110, { alpha: 1 - q }); }
    },
  },
  8: { // os cinco símbolos já estão com ele; na frente, sozinho na roda em que ninguém pensou
    mage: 'necromante', color: '#98d064', sheets: ['barao_perto', 'gramado_jogo', 'atua_necromante'],
    boss(s, t, k) {
      const { g } = s, x = 48, cry = Math.max(0, k); s.glow(x, -92, 150, '#ff9a3a', 0.45 + cry * 0.5); putBarao(g, s.assets, k >= 0 ? barRoar(t, Math.min(1, k * 2), -1) : barIdle(t, -1), x, 0, 3, 0.66);
      for (let i = 0; i < 5; i++) { const a = t * 0.5 + i * 1.257, r = 92 + cry * 12, px = x + Math.cos(a) * r, py = -112 + Math.sin(a) * r * 0.5; if (Math.sin(a) < -0.3) g.globalAlpha = 0.55; s.glow(px, py, 26, LIGHTS[i]!, 0.7); s.sprite('gramado_jogo', LAWN['gr_sinal'], i, px, py, { k: 1.2 }); g.globalAlpha = 1; }
    },
    held(s, t, k) { const x = -92; s.glow(x, -30, 90, '#c0e48c', 0.5); s.sprite('gramado_jogo', LAWN['gr_posto'], 11, x, -2, { k: 1.3 }); s.mage('necromante', 'idle', t * 4, x, 2, { dir: k > 0.3 ? 1 : 0, k: 1.35 }); },
  },
};
