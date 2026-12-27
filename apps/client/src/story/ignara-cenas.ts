import { sfx } from '../audio/sfx.ts';
import { POSTERS, PROPS } from '../render/assets.ts';
import { stagger } from '../render/bigorna.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { ANVIL_SHOTS } from './bigorna-cenas.ts';
import { blast, zoom } from './cripta-cenas.ts';
import { FIRE, embers, shade, shadow, sparks, steam } from './mor-cenas.ts';
import { flameAt, forge, hearth } from './forja.ts';

/** O resgate da Ignara e a hora em que ela dá o próprio fogo. */
const KIDS = ['chama_vela', 'chama_lareira', 'chama_brasa'] as const, COLD = '#39415c';
/** Espreme ou estica o que `draw` desenhar, com o pé preso em (x, y). */
function squash(s: Cine, x: number, y: number, sx: number, sy: number, draw: () => void): void { const { g } = s; g.save(); g.translate(x, y); g.scale(sx, sy); g.translate(-x, -y); draw(); g.restore(); }
/** Rastro de fogo atrás de quem corre. `dir` aponta para trás. */
function trail(s: Cine, t: number, x: number, y: number, dir: number, n: number, k = 1): void { for (let i = 0; i < n; i++) { const q = (t * (1.6 + rnd(i)) + rnd(i + 7)) % 1; s.dot(x + dir * q * 190 * k, y - rnd(i + 3) * 120 * k - q * 20, (12 - q * 9) * k, FIRE[Math.min(3, Math.floor(q * 4))]!, 1 - q); } }
/** Fogo em espiral para dentro de (x, y): `k` de 0 a 1 aperta a volta. */
function gather(s: Cine, t: number, x: number, y: number, k: number): void { if (k <= 0) return; for (let i = 0; i < 90; i++) { const q = (t * (0.5 + rnd(i) * 0.5) + rnd(i + 11)) % 1, a = i * 2.4 + q * 7, r = (1 - q) * 260; s.dot(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55, 3 + q * 7, FIRE[i % 3]!, k * Math.min(1, q * 2)); } }
/** Traço de fogo no ar, desenhado até `q` do comprimento. */
function stroke(s: Cine, t: number, pts: readonly (readonly [number, number])[], x: number, y: number, k: number, q: number, burst: number): void {
  const legs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1])), all = legs.reduce((a, b) => a + b, 0); let gone = 0;
  for (const [i, len] of legs.entries()) { const a = pts[i]!, b = pts[i + 1]!; for (let d = 0; d < len; d += 1.7) {
    const at = (gone + d) / all; if (q <= 0 || at > q) return; const n = i * 31 + Math.floor(d * 5), px = x + mixn(a[0], b[0], d / len) * k, py = y + mixn(a[1], b[1], d / len) * k, head = q < 1 && q - at < 0.05;
    s.dot(px + (rnd(n) - 0.5) * 2 + (rnd(n + 1) - 0.5) * burst * 240, py - Math.abs(Math.sin(t * 7 + n)) * 3 - burst * (40 + rnd(n + 2) * 130), (head ? 8 : 4 + Math.sin(t * 9 + n) * 1.2) * (1 - burst * 0.6), FIRE[head ? 0 : n % 3]!, 1 - burst);
  } gone += len; }
  if (q > 0 && q < 1) s.glow(x, y, 40, '#ffb04a', 0.3);
}
const HOUSE = [[-20, 24], [-20, -4], [-27, -4], [0, -28], [27, -4], [20, -4], [20, 24], [-20, 24]] as const, WINDOW = [[-6, 12], [-6, 0], [6, 0], [6, 12], [-6, 12]] as const;
const BELL = [[-22, 16], [-14, 8], [-11, -12], [0, -20], [11, -12], [14, 8], [22, 16], [-22, 16]] as const, CHILD = [[-7, 20], [0, 4], [7, 20], [0, 4], [0, -6], [-9, -1], [0, -6], [9, -10], [0, -6], [5, -12], [0, -17], [-5, -12], [0, -6]] as const;
/** O que ela desenha: as casas, as crianças e o sino. Forma, lugar, tamanho e quando começa. */
const DRAWING = [[HOUSE, -118, 24, 1.5, 0], [WINDOW, -118, 24, 1.5, 0.35], [HOUSE, 0, 8, 2.1, 0.25], [WINDOW, 0, 8, 2.1, 0.65], [HOUSE, 118, 24, 1.5, 0.5], [WINDOW, 118, 24, 1.5, 0.85], [CHILD, -62, 44, 1.2, 0.8], [CHILD, 60, 44, 1.2, 1], [BELL, 0, -84, 1.2, 1.1]] as const;

const LEAP = 1.75, LAND = 2.45;
const rescue: Shot[] = [
  { // as chamas pulam para a barca, e a barca as leva para casa
    secs: 8.6, fadeIn: 0.3, fadeOut: 0.15, cues: [[0.4, () => sfx('fire')], [1, () => sfx('fire')], [1.6, () => sfx('charm')], [3, () => sfx('splash')], [4.2, () => sfx('charm')], [6.4, () => sfx('memory')]],
    lines: [[0.5, '— As chamas vêm comigo. Hoje ninguém fica na margem.', 3.6, 'roberson'], [3.9, '— Leva devagar, que elas enjoam!', 6, 'ignara'], [6.2, '— E você vai pela porta, menina.', 8.4, 'necromante']],
    draw(s, t) {
      const y = s.H - 42, go = ease(span(t, 2.9, 8.6)), hx = s.W * 0.74, bx = mixn(s.W * 0.36, s.W * 0.02, go), rock = Math.sin(t * 2.4) * 2, by = y + 8 + rock, wave = t > 3.8 && t < 6, near = ease(span(t, 6.1, 8.2));
      zoom(s, mixn(mixn(s.W / 2, s.W * 0.44, span(t, 0, 4)), hx, near), mixn(s.H * 0.52, s.H * 0.6, near), mixn(1.04, 1.5, near), () => {
        forge(s, 40 + t * 3, t, 0.25); hearth(s, hx, y, t, 1.5, 0, false);
        const hop = wave ? Math.abs(Math.sin(t * 8)) * 12 : 0; s.mage('ignara', wave ? 'victory' : 'idle', wave ? 2 + (t * 7) % 5 : t * (t > 6.1 ? 3 : 7), hx, y - 8 - hop, { dir: 0, k: 1.45 });
        if (go > 0) for (let i = 0; i < 22; i++) { const q = (t * 0.7 + rnd(i)) % 1; s.dot(bx + 40 + q * 150, by + (rnd(i + 5) - 0.5) * 16, 3 + (1 - q) * 5, i % 2 ? '#8fe0d0' : '#dffcf4', (1 - q) * 0.7 * Math.min(1, go * 6)); }
        s.mage('roberson', go > 0 && go < 0.98 ? 'walk' : 'idle', t * 5, bx, by, { dir: 2, flip: true, k: 2 });
        for (let i = 0; i < 6; i++) { // cada uma toma impulso, voa em arco e vira passageira
          const at = 0.5 + i * 0.32, q = span(t, at, at + 0.8), fx = hx + (i - 2.5) * 30, fy = y - 172, tx = bx + 6 + i * 11, ty = by - 13 - (i % 2) * 5;
          if (q < 1) { const e = ease(q), sway = q ? 0 : Math.sin(t * 9 + i) * 4; flameAt(s, t + i, mixn(fx, tx, e), mixn(fy, ty, e) - Math.sin(e * 3.14) * 80 + sway, 0.9); for (let n = 1; n < 8 && q > 0; n++) { const b = ease(Math.max(0, q - n * 0.035)); s.dot(mixn(fx, tx, b), mixn(fy, ty, b) - Math.sin(b * 3.14) * 80 - 6, 7 - n * 0.7, FIRE[Math.min(3, n >> 1)]!, 1 - n / 9); } }
          else { const wink = wave ? Math.abs(Math.sin(t * 8 + i)) * 7 : 0; s.glow(tx, ty - 8, 20, '#ff9a3d', 0.6); s.sprite('props', PROPS[KIDS[i % 3]!], Math.floor(t * 5 + i) % 4, tx, ty - wink - Math.abs(Math.sin((t - at - 0.8) * 9)) * 8 * Math.exp((at + 0.8 - t) * 3), { k: 0.62, flip: i % 2 > 0 }); }
        }
        s.mage('necromante', 'idle', t * 5, s.W * 0.53, y + 14, { dir: 2, k: 2, flip: t > 1.5 && t < 6.2 });
      });
      embers(s, t, 26);
    },
  },
  { // o primeiro passo para fora: hesita, toma impulso e salta em chamas para a câmera
    secs: 6.4, fadeIn: 0.12, fadeOut: 0.12, cues: [[0.3, () => sfx('nova')], [1.3, () => sfx('fuse')], [LEAP, () => { sfx('go'); sfx('fire'); }], [LAND, () => { sfx('boom'); sfx('ready'); }], [LAND + 0.5, () => sfx('fire')]],
    title: { at: LAND + 0.15, until: 6.4, place: 'lado', kicker: 'Agora são dois', name: 'Ignara', sub: 'O fogo dela põe o ferro em brasa. E ferro em brasa, na água, racha.', color: '#ff9a3d' },
    draw(s, t) {
      const hx = s.W * 0.52, y = s.H - 26, fly = span(t, LEAP, LAND), down = t - LAND, x1 = s.W * 0.76, back = ease(span(t, LEAP, LAND + 0.3)), roar = span(t, 1.2, LEAP) + (t > LEAP ? Math.exp(LEAP - t) : 0);
      zoom(s, mixn(hx, s.W / 2, back), mixn(s.H * 0.62, s.H / 2, back), mixn(1.5 + t * 0.06, 1, back), () => {
        forge(s, 70, t, 0.35); hearth(s, hx, y, t, 2.1, 0, false); s.glow(hx, y - 90, 190 * roar, '#ffb04a', roar);
        for (let i = 0; i < 60 * roar; i++) { const q = (t * (0.9 + rnd(i)) + rnd(i + 5)) % 1; s.dot(hx + (rnd(i + 2) - 0.5) * 110 * (1 + q), y - 20 - rnd(i + 8) * 90 - q * 90, 12 * (1 - q), FIRE[i % 3]!, 1 - q); }
        if (fly <= 0) { const peek = ease(span(t, 0.4, 0.75)) - ease(span(t, 0.95, 1.2)), crouch = ease(span(t, 1.3, LEAP - 0.08)); squash(s, hx, y - 10, 1 + crouch * 0.16, 1 - crouch * 0.24, () => { s.mage('ignara', 'idle', t * 4, hx + (crouch ? Math.sin(t * 60) * crouch : 0), y - 10 + peek * 9, { dir: 0, k: 2 }); }); }
      });
      if (fly > 0 && fly < 1) { const x = mixn(hx, x1, fly), py = mixn(y - 40, y, fly) - Math.sin(fly * 3.14) * 130; trail(s, t, x, py - 40, -1, 60, 1.2); for (let i = 1; i < 5; i++) { const b = Math.max(0, fly - i * 0.07); s.poster('ignara', 2, mixn(hx, x1, b), mixn(y - 40, y, b) - Math.sin(b * 3.14) * 130, { anim: 'enter', k: mixn(0.7, 1.35, b), tint: '#ff8a2a', tk: 1, alpha: 0.35 - i * 0.07 }); } s.poster('ignara', 1 + t * 12, x, py, { anim: 'enter', k: mixn(0.7, 1.35, fly) }); }
      if (down >= 0) {
        const hit = Math.exp(-down * 7) * Math.cos(down * 16); shadow(s, x1, y, 90); s.glow(x1, y - 110, 200, '#ff8a2a', 0.9);
        squash(s, x1, y, 1 + hit * 0.16, 1 - hit * 0.2, () => { s.poster('ignara', Math.min(8 + (t * 9) % 6, 4 + down * 12), x1, y, { anim: 'select', k: 1.35 }); });
        const q = down / 0.7; if (q < 1) for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.28; flameAt(s, t + i, x1 + Math.cos(a) * 330 * ease(q), y + Math.sin(a) * 64 * ease(q), 1.2 * (1 - q)); } sparks(s, x1, y - 6, down, 60, 420);
      }
      if (down > 0 && down < 0.06) s.shake(1); s.flash(down > 0 ? 0.9 * (1 - span(down, 0, 0.35)) : 0, '#ffb04a'); embers(s, t, down > 0 ? 70 : 26);
    },
  },
  { // corre até ele e freia no último instante
    secs: 2.1, fadeIn: 0.05, fadeOut: 0.03, cues: [[0.1, () => sfx('fire')], [0.85, () => sfx('block')]],
    draw(s, t) {
      const run = span(t, 0.1, 0.85), x = mixn(s.W + 170, s.W * 0.58, 1 - (1 - run) ** 1.7), stop = t - 0.85, y = s.H - 14; zoom(s, s.W / 2, s.H / 2, mixn(1, 1.12, ease(t / 2.1)), () => {
        forge(s, 90 + run * 12, t, 0.25); s.poster('necromante', t * 4, s.W * 0.27 - (stop > 0 ? Math.sin(Math.min(1, stop * 3) * 3.14) * 9 : 0), s.H + 26, { k: 1.15 }); // o vento da chegada o empurra
        s.glow(x, s.H * 0.6, 170, '#ff9a3d', 0.9); if (stop < 0.25) trail(s, t, x + 20, y - 40, 1, 60, 1.2);
        if (stop < 0) s.poster('ignara', t * 16, x, y - Math.abs(Math.sin(t * 17)) * 10, { anim: 'enter', k: 1.2, flip: true });
        else { const lean = Math.exp(-stop * 5) * 0.2; s.g.save(); s.g.translate(x, y); s.g.rotate(-lean); s.g.translate(-x, -y); s.poster('ignara', stop < 0.2 ? 4 : t * 8, x - Math.min(18, stop * 60), y - (stop > 0.45 ? Math.abs(Math.sin(t * 9)) * 7 : 0), stop < 0.2 ? { anim: 'enter', k: 1.2, flip: true } : { k: 1.2, flip: true }); s.g.restore(); sparks(s, x - 30, s.H - 34, stop, 40, 260); }
      });
      if (stop > 0 && stop < 0.05) s.shake(0.5); embers(s, t, 50);
    },
  },
  { // ela pega a mão dele e aperta; o frio pula, ela treme, e em vez de soltar, esquenta
    secs: 3.9, fadeIn: 0.03, fadeOut: 0.1, cues: [[0.5, () => sfx('block')], [0.62, () => sfx('crystal')], [2.2, () => sfx('fire')]],
    lines: [[0.8, '— Nossa, que mão gelada!', 3.7, 'ignara']],
    draw(s, t) {
      const x = s.W * 0.5, y = s.H * 0.5, come = ease(span(t, 0, 0.45)), shut = t > 0.45, chill = clamp01((t - 0.6) * 5) * (1 - span(t, 1.7, 2.2)), warm = ease(span(t, 2.1, 3)), hit = t - 0.6;
      const pump = t < 1.5 ? 0 : Math.sin((t - 1.5) * 9) * 7 * Math.exp(-(t - 1.5) * 1.1), hy = y + 4 + pump, shake = Math.sin(t * 52) * 2.2 * chill;
      zoom(s, x, y, mixn(1, 1.14, ease(t / 3.9)), () => {
        forge(s, 110, t, 0.66); s.glow(x - 150, y, 190, '#5a8ad0', 0.55 * (1 - warm)); s.glow(x + 170, y, 190, '#ff8a2a', 0.6); s.glow(x, y, 210 * warm, '#ffb04a', warm);
        for (let i = 0; i < 40; i++) { const q = (t * 0.16 + rnd(i)) % 1; s.dot(x - 290 + rnd(i + 4) * 280 + Math.sin(t + i) * 8, y - 90 + q * 190, 2 + rnd(i + 2) * 3, i % 3 ? '#cfeaff' : '#ffffff', Math.sin(q * 3.14) * 0.8 * (1 - warm)); }
        clasp(s, x - (1 - come) * 40, x + (1 - come) * 250 + shake, hy, shut ? 1 : 0, warm > 0.02 ? { tint: '#ff9a3d', tk: warm * 0.18 } : { tint: '#5a8ad0', tk: 0.16 }, {});
        if (hit > 0 && hit < 0.7) for (let i = 0; i < 40; i++) { const a = rnd(i) * 6.28, v = hit * (110 + rnd(i + 9) * 240); s.dot(x + Math.cos(a) * v, y + Math.sin(a) * v * 0.7, 8 * (1 - hit / 0.7), i % 2 ? '#ffffff' : '#a8e4ff', 1 - hit / 0.7); }
        if (warm > 0) { for (let i = 0; i < 30; i++) { const q = (t * 0.9 + rnd(i)) % 1; s.dot(x + (rnd(i + 5) - 0.5) * 130, hy - 44 - q * 80, 11 * (1 - q), FIRE[i % 3]!, warm * (1 - q)); } s.glow(x, hy - 10, 80, '#ffd76b', warm * 0.5); steam(s, x - 70, hy - 30, (t - 2.2) % 1.3, 9); }
      });
      if (hit0(t)) s.shake(0.4);
    },
  },
  { // o que ele deu, indo embora outra vez
    secs: 4, fadeIn: 0.1, fadeOut: 0.12, cues: [[0.5, () => sfx('memory')], [1.2, () => sfx('nova')]],
    lines: [[0.4, '— Dei o meu calor embora faz muito tempo.', 3.8, 'necromante']],
    draw(s, t) {
      const cold = ease(span(t, 0.8, 2.6)), x = s.W * 0.4, y = s.H + 62, q = span(t, 0.9, 3.8), e = ease(q), fx = mixn(x + 6, s.W * 0.94, e), fy = mixn(s.H * 0.74, s.H * 0.13, e ** 0.8) + Math.sin(q * 9) * 12;
      zoom(s, s.W * 0.46, s.H * 0.5, mixn(1, 1.12, t / 4), () => {
        forge(s, 90, t, mixn(0.3, 0.72, cold)); s.glow(x, s.H * 0.5, 210, cold > 0.5 ? '#5a7ac0' : '#ff9a3d', 0.35);
        s.poster('necromante', t * 3, x, y, { k: 1.55, tint: '#2a3c68', tk: cold * 0.34 });
        for (let i = 1; i < 26; i++) { const b = ease(Math.max(0, q - i * 0.012)); if (q > 0) s.dot(mixn(x + 6, s.W * 0.94, b), mixn(s.H * 0.74, s.H * 0.13, b ** 0.8) + Math.sin(Math.max(0, q - i * 0.012) * 9) * 12, 8 - i * 0.28, FIRE[Math.min(3, Math.floor(i / 7))]!, 1 - i / 27); }
        flameAt(s, t, fx, fy, q > 0 ? 1.5 - e * 0.7 : 0.6 + span(t, 0.2, 0.9)); s.glow(fx, fy - 8, 90, '#ffb04a', 0.8);
      });
      for (let i = 0; i < 24; i++) { const f = (t * 0.12 + rnd(i)) % 1; s.dot(rnd(i + 3) * s.W + Math.sin(t + i) * 12, f * s.H, 3, '#9fb4e0', 0.5 * cold * Math.sin(f * 3.14)); }
    },
  },
  { // ela mostra o que fez com ele: a vila inteira, desenhada em fogo
    secs: 5.8, fadeIn: 0.08, fadeOut: 0.5, cues: [[0.1, () => sfx('charm')], [1, () => sfx('fire')], [1.6, () => sfx('fire')], [2.3, () => sfx('bell')], [4.7, () => { sfx('fire'); sfx('go'); }]],
    lines: [[0.2, '— Eu sei! Cuidei bem dele, olha só!', 4.4, 'ignara']],
    draw(s, t) {
      const x = s.W * 0.22, cx = s.W * 0.6, cy = s.H * 0.42, at = 0.95, burst = ease(span(t, 4.7, 5.7)), lit = ease(span(t, 1, 3)), hop = t < 0.9 || t > 3.2 ? Math.abs(Math.sin(t * 8)) * 13 : 0;
      zoom(s, mixn(s.W * 0.46, s.W / 2, lit), s.H / 2, mixn(1.14, 1, ease(span(t, 0.6, 2.2))), () => {
        forge(s, 90, t, 0.5 - lit * 0.12); s.glow(cx, cy, 250, '#ff9a3d', lit * 0.8); s.glow(x, s.H * 0.6, 170, '#ff9a3d', 0.8);
        s.poster('necromante', t * 4, s.W * 0.9, s.H + 44, { k: 1.1, flip: true, tint: '#ff9a3d', tk: lit * 0.14 }); // a luz do desenho chega até ele
        for (const [pts, dx, dy, k, wait] of DRAWING) { const beat = 1 + Math.sin(t * 5 + dx) * 0.012; stroke(s, t, pts, cx + dx, cy + dy, k * beat, clamp01((t - at - wait) / 0.8), burst); }
        if (burst === 0) for (const [dx, dy, k, wait] of [[-118, 33, 16, 1.1], [0, 20, 22, 1.4], [118, 33, 16, 1.6]] as const) { const on = span(t, at + wait, at + wait + 0.3); s.glow(cx + dx, cy + dy, 34 * on + Math.sin(t * 6 + dx) * 3, '#ffd76b', on); flameAt(s, t + dx, cx + dx, cy + dy + 6, (k / 26) * on, on); }
        const ring = t - 3.25; if (ring > 0 && ring < 1.2) { s.g.save(); s.g.globalAlpha = 0.6 * (1 - ring / 1.2); s.g.strokeStyle = '#ffe08a'; s.g.lineWidth = 2; s.g.beginPath(); s.g.arc(cx, cy - 84, 24 + ring * 130, 0, 7); s.g.stroke(); s.g.restore(); }
        const wand = t > 0.8 && t < 2.9; if (wand) for (let i = 0; i < 26; i++) { const q = (t * 1.3 + i / 26) % 1; s.dot(mixn(x + 60, cx - 40, q), mixn(s.H * 0.36, cy, q) - Math.sin(q * 3.14) * 40, 8 * (1 - q * 0.6), FIRE[i % 3]!, 0.9 - q * 0.6); }
        s.poster('ignara', t < 0.8 ? t * 10 : 2 + (t * 8) % 6, x, s.H + 22 - hop, { anim: 'victory', k: 1.25 });
      });
      s.flash(0.4 * (span(t, 4.7, 4.78) - span(t, 4.78, 5.3)), '#ffb04a'); embers(s, t, 60);
    },
  },
];
/** As duas mãos em close, em camadas: a palma dela atrás, a mão dele no meio, os dedos dela na frente. `f`: 0 abertas, 1 apertadas, 2 a dela sem força. */
function clasp(s: Cine, hisX: number, herX: number, y: number, f: 0 | 1 | 2, his: Parameters<Cine['sprite']>[5], her: Parameters<Cine['sprite']>[5], hisY = y): void {
  const shut = f ? 1 : 0; s.sprite('posters', POSTERS['aperto_dela'], shut, herX, y, her); s.sprite('posters', POSTERS['aperto_dele'], shut, hisX, hisY, his); s.sprite('posters', POSTERS['aperto_dela_dedos'], f, herX, y, her);
}
function hit0(t: number): boolean { return t > 0.6 && t < 0.65; }

/** Ela dá o próprio fogo às chamas presas no peito da Bigorna, rindo, e o cabelo se apaga. As falas são de Luciano: não mudar. */
const THROW = 0.95, REACH = 1.9;
/** A Ignara perdendo a cor de baixo para cima. `k` vai de 0 (acesa) a 1 (cinza). */
function fading(s: Cine, f: number, x: number, y: number, k: number, size: number): void {
  const top = y - 250 * size, line = mixn(y, top, k), { g } = s, gray = { k: size, gray: 1, tint: COLD, tk: 0.35 };
  if (k < 1) s.poster('ignara', f, x, y, { k: size }); if (k <= 0) return;
  g.save(); g.beginPath(); g.rect(x - 220 * size, line, 440 * size, y - line + 60); g.clip(); s.poster('ignara', f, x, y, gray); g.restore();
  if (k < 1) for (let i = 0; i < 34; i++) { const q = (k * 9 + rnd(i)) % 1; s.dot(x + (rnd(i + 6) - 0.5) * 130 * size, line - q * 40, 6 * (1 - q), FIRE[i % 3]!, 1 - q); }
}
/** No aperto: quando cada pulso de calor sai do braço dele, e quando chega nela. */
const PULSES = [1.3, 1.75, 2.2] as const, HOME = 2.85;
const giving: Shot[] = [
  ANVIL_SHOTS.dying,
  { // ela vê e corre
    secs: 3.5, fadeIn: 0.08, fadeOut: 0.04, cues: [[0.1, () => sfx('fire')], [0.75, () => sfx('block')], [1.6, () => sfx('nova')]],
    lines: [[0.3, '— São as chamas da vila! Elas estão apagando aí dentro!', 3.4, 'ignara']],
    draw(s, t) {
      const run = 1 - (1 - span(t, 0, 0.75)) ** 1.7, x = mixn(-170, s.W * 0.36, run), y = s.H - 16, stop = t - 0.75, ax = s.W * 0.8, ay = s.H - 24, sick = 0.5 + 0.5 * Math.sin(t * 13) * Math.sin(t * 5);
      zoom(s, mixn(s.W * 0.42, s.W * 0.56, ease(span(t, 0.6, 1.8))), s.H * 0.5, mixn(1, 1.16, ease(span(t, 0, 3.5))), () => {
        forge(s, 60 + run * 16, t, 0.42); s.glow(ax, ay - 100, 130, '#ff7a2a', 0.25 + sick * 0.4); s.anvil({ ...stagger(t * 0.5, 3), heat: 0.1 + sick * 0.4, eyes: sick > 0.6 ? 1 : 0 }, ax, ay, { flip: true });
        for (let i = 0; i < 12; i++) { const q = (t * 0.6 + rnd(i)) % 1; s.dot(ax + (rnd(i + 3) - 0.5) * 40, ay - 110 - q * 90, 5 + q * 9, '#6a5a62', 0.5 * (1 - q)); }
        s.glow(x, s.H * 0.6, 160, '#ff9a3d', 0.8); if (stop < 0.2) trail(s, t, x - 20, y - 40, -1, 60, 1.2);
        if (stop < 0.15) s.poster('ignara', stop < 0 ? t * 16 : 4, x, y - (stop < 0 ? Math.abs(Math.sin(t * 17)) * 10 : 0), { anim: 'enter', k: 1.2 }); else s.poster('ignara', t * 9, x + Math.sin(t * 22) * 1.5, y - Math.abs(Math.sin(t * 10)) * 9, { k: 1.2 }); sparks(s, x + 30, s.H - 34, stop, 40, 260);
      });
      if (stop > 0 && stop < 0.05) s.shake(0.5); embers(s, t, 34);
    },
  },
  { // a pergunta, com a luz dela tremendo no rosto dele
    secs: 2.3, fadeIn: 0.04, fadeOut: 0.04, cues: [[0.1, () => sfx('omen')]],
    lines: [[0.1, '— Se você der o seu fogo, sobra o quê?', 2.25, 'necromante']],
    draw(s, t) { const k = 0.75 + 0.25 * Math.sin(t * 11) * Math.sin(t * 4); zoom(s, s.W * 0.46, s.H * 0.48, mixn(1.02, 1.2, ease(t / 2.3)), () => { forge(s, 130, t, 0.6); s.glow(s.W * 0.92, s.H * 0.6, 260, '#ff9a3d', 0.9 * k); s.poster('necromante', t * 3, s.W * 0.42, s.H + 104, { k: 1.6, tint: '#ff8a3a', tk: 0.1 * k }); }); embers(s, t, 22); },
  },
  { // a contagem: o fogo da sala inteira vem para ela
    secs: 3.5, fadeIn: 0.04, fadeOut: 0.03, cues: [[0.2, () => sfx('charm')], [1.45, () => sfx('count')], [2.35, () => sfx('count')], [2.5, () => sfx('fuse')]],
    lines: [[0.1, '— Calor é para isso, ué! Três... dois...', 3.45, 'ignara']],
    draw(s, t) {
      const x = s.W / 2, y = s.H - 4, up = ease(span(t, 1.2, 3.3)), beat = Math.max(Math.exp(-Math.abs(t - 1.5) * 9), Math.exp(-Math.abs(t - 2.4) * 9)), f = t < 1.3 ? (t * 7) % 2 : t < 2.35 ? 5 : 3;
      zoom(s, x, s.H * 0.5, 1.02 + up * 0.2 + beat * 0.05, () => {
        forge(s, 90, t, 0.35 + up * 0.35); s.glow(x, s.H * 0.5, 160 + up * 170, '#ffb04a', 0.6 + up * 0.9); gather(s, t, x, s.H * 0.5, up);
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28 + t * (1 + up * 3), r = 190 - up * 60; if (Math.sin(a) < 0) flameAt(s, t + i, x + Math.cos(a) * r, s.H - 60 + Math.sin(a) * 34, up * 1.7); }
        squash(s, x, y, 1 - up * 0.03 + beat * 0.03, 1 + up * 0.05 - beat * 0.05, () => { s.poster('ignara', f, x + Math.sin(t * 55) * up * 2, y - (t < 1.3 ? Math.abs(Math.sin(t * 9)) * 10 : 0), { anim: 'victory', k: 1.4 }); });
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28 + t * (1 + up * 3), r = 190 - up * 60; if (Math.sin(a) >= 0) flameAt(s, t + i, x + Math.cos(a) * r, s.H - 60 + Math.sin(a) * 34, up * 1.7); }
        flameAt(s, t * 1.4, x, y - 214, up * 3.4);
      });
      if (beat > 0.8) s.shake(0.3); embers(s, t, 60);
    },
  },
  { // "um" não precisa ser dito
    secs: 4.2, fadeIn: 0.02, fadeOut: 0.25, cues: [[0.1, () => sfx('fire')], [THROW, () => { sfx('go'); sfx('boom'); }], [REACH, () => { sfx('boom'); sfx('quake'); }], [REACH + 0.6, () => sfx('fire')], [REACH + 1.1, () => sfx('charm')]],
    draw(s, t) {
      const y = s.H - 46, ax = s.W * 0.78, ay = y + 10, chest = ay - 108, run = ease(span(t, 0, 0.7)), jump = span(t, 0.6, 1.25), x = mixn(-40, s.W * 0.3, run), iy = y - Math.sin(jump * 3.14) * 62, q = span(t, THROW, REACH), fed = t - REACH, look = ease(span(t, REACH + 0.2, REACH + 1.2)), given = span(t, THROW + 0.2, REACH + 0.3);
      const path = (k: number): [number, number] => [mixn(x + 40, ax, k), mixn(iy - 60, chest, k) - Math.sin(k * 3.14) * 88 + Math.sin(k * 11 + t * 6) * 16 * (1 - k)];
      zoom(s, mixn(s.W / 2, ax, look), mixn(s.H / 2, chest + 6, look), mixn(1.03, 2.1, look), () => {
        forge(s, 60, t, 0.42); const wake = fed > 0 ? 1 - Math.exp(-fed * 3) : 0; s.glow(ax, chest, 90 + wake * 170, '#ffb04a', 0.3 + wake);
        s.anvil({ ...stagger(fed > 0 ? 0.6 + fed * 0.4 : 0.4, 3), heat: 0.12 + wake * 1.3, lean: fed > 0 ? -0.18 * Math.exp(-fed * 2) : 0.02, eyes: fed > 0 ? (Math.floor(t * 12) % 2 ? 1 : 0) : 1 }, ax, ay, { flip: true });
        s.mage('ignara', t < 0.6 ? 'dash' : jump < 1 ? 'cast' : 'idle', t < 0.6 ? t * 14 : jump < 1 ? jump * 4.9 : t * 5, x, iy, { dir: 2, k: 2, ...(given > 0 ? { gray: given, tint: COLD, tk: 0.35 * given } : {}) }); if (t < THROW) trail(s, t, x, iy - 10, -1, 34, 0.8);
        if (q > 0 && fed < 0.7) for (let i = 0; i < 110; i++) { const b = q * 1.0 - i * 0.0075 + Math.max(0, fed) * 1.2; if (b <= 0 || b > 1) continue; const [px, py] = path(b), w = (1 - i / 120) * 26; s.dot(px + (rnd(i) - 0.5) * w, py + (rnd(i + 5) - 0.5) * w, 17 * (1 - i / 130), FIRE[Math.min(3, Math.floor(i / 32))]!, 1); if (i % 14 === 0) flameAt(s, t + i, px, py, 1.7 * (1 - i / 140)); }
        if (fed > 0) { blast(s, ax, chest, span(fed, 0, 0.9), 110); sparks(s, ax, chest, fed, 70, 420); for (const [i, id] of KIDS.entries()) { const on = span(fed, 0.5 + i * 0.16, 0.8 + i * 0.16); s.sprite('props', PROPS[id], Math.floor(t * 6 + i) % 4, ax - 15 + i * 15, chest + 19 - Math.abs(Math.sin(t * 9 + i)) * 7 * on, { k: 0.55, alpha: on }); } }
      });
      if (fed > 0 && fed < 0.06) s.shake(1); s.flash(fed > 0 ? 0.9 * (1 - span(fed, 0, 0.45)) : t > THROW ? 0.35 * (1 - span(t, THROW, THROW + 0.2)) : 0, '#ffb04a'); embers(s, t, 40);
    },
  },
  { // a cor vai embora dos pés à cabeça, a chama do cabelo vira fumaça, e o sorriso fica
    secs: 6.6, fadeIn: 0.25, fadeOut: 0.15, cues: [[0.4, () => sfx('nova')], [1.9, () => sfx('fuse')], [3.7, () => sfx('crystal')]],
    lines: [[1.9, '— Viu? Deu certinho! ...Olha só. Que frio engraçado.', 6.4, 'ignara']],
    draw(s, t) {
      const x = s.W / 2, y = s.H + 4, k = ease(span(t, 0.3, 1.9)), cold = ease(span(t, 1, 2.8)), shiver = t > 3.9 ? Math.sin(t * 46) * 1.6 * (0.4 + 0.6 * Math.abs(Math.sin(t * 2.2))) : 0;
      zoom(s, x, s.H * 0.5, mixn(1.1, 1.32, ease(t / 6.6)), () => {
        forge(s, 90, t, mixn(0.25, 0.7, cold)); s.glow(x, s.H * 0.5, 230, '#ff9a3d', 0.9 * (1 - k)); s.glow(x, s.H * 0.5, 200, '#8fb4e0', 0.5 * cold);
        const joy = t > 1.9 && t < 3.4; if (joy) s.poster('ignara', 2 + (t * 6) % 3, x, y - Math.abs(Math.sin(t * 7)) * 5, { anim: 'victory', k: 1.45, gray: 1, tint: COLD, tk: 0.35 }); else fading(s, t > 5.4 && t < 6 ? 4 : t < 3.4 ? t * 5 : 0, x + shiver, y, k, 1.45);
        if (t > 1.7) for (let i = 0; i < 16; i++) { const q = ((t - 1.7) * 0.3 + rnd(i)) % 1; if ((t - 1.7) * 0.3 + rnd(i) < 1) continue; s.dot(x + (rnd(i + 4) - 0.5) * 20 + Math.sin(q * 6 + i) * 12, y - 292 - q * 90, 5 + q * 13, '#9a94a4', 0.5 * (1 - q)); }
        for (const at of [4.1, 5.1, 6]) { const q = (t - at) / 0.9; if (q > 0 && q < 1) for (let i = 0; i < 9; i++) s.dot(x + 6 + q * 60 + rnd(i) * 24 * q, y - 172 - q * 16 + (rnd(i + 3) - 0.5) * 26 * q, 4 + q * 9, '#dfeaff', 0.55 * (1 - q)); } // o bafo no frio
      });
      for (let i = 0; i < 44; i++) { const q = (t * 0.13 + rnd(i)) % 1; s.dot(rnd(i + 3) * s.W + Math.sin(t * 0.8 + i) * 16, q * s.H, 2 + rnd(i + 1) * 3, i % 2 ? '#c8d4ec' : '#8a86a0', cold * 0.7 * Math.sin(q * 3.14)); } embers(s, t, Math.round(40 * (1 - k)));
    },
  },
  { // agora a mão fria é a dela, e o pouco calor que ela pôs na dele volta: pulso a pulso, a cor retorna e os dedos se fecham
    secs: 5.4, fadeIn: 0.12, fadeOut: 0.12, cues: [[0.75, () => sfx('thud')], ...PULSES.map((at) => [at, () => sfx('memory')] as const), [HOME, () => { sfx('fire'); sfx('ready'); }]],
    lines: [[0.5, '— Fique acordada.', 3, 'necromante']],
    draw(s, t) {
      const x = s.W * 0.48, y = s.H * 0.5, fall = ease(span(t, 0, 0.7)), got = ease(span(t, 0.3, 0.75)), hit = t > 0.75 ? Math.exp((0.75 - t) * 6) * Math.sin((t - 0.75) * 22) * 6 : 0, squeeze = t > HOME + 0.35;
      const herY = mixn(y - 90, y + 14, fall) + hit, hisX = mixn(x - 300, x, got), hisY = mixn(y + 4, y + 14, got) + hit, f = got > 0.95 ? (squeeze ? 1 : 2) : 0, mine = ease(span(t, 1, 1.5)) * (1 - 0.6 * span(t, HOME, HOME + 1)), warm = ease(span(t, HOME, HOME + 1.5)), beat = 1 + Math.sin((t - HOME) * 8) * 0.08 * warm;
      zoom(s, x, y, mixn(1.02, 1.22, ease(t / 5.4)), () => {
        forge(s, 110, t, 0.74 - warm * 0.16); s.glow(x + 120, y, 200, '#5a8ad0', 0.5 * (1 - warm)); s.glow(x - 60, y + 14, 150, '#ff8a2a', mine * 0.7); s.glow(x + 40, y + 14, 230 * beat, '#ffb04a', warm);
        const heat = mine > 0.02 ? { tint: '#ff8a2a', tk: mine * 0.22 } : {}; clasp(s, hisX, x, herY, f, heat, { gray: 1, tint: COLD, tk: 0.35 }, hisY);
        if (warm > 0) { // a cor sai do aperto e sobe pelo braço dela, com uma linha de fogo na frente
          const line = x - 40 + warm * 420; s.g.save(); s.g.beginPath(); s.g.rect(x - 160, y - 140, line - x + 160, 300); s.g.clip(); clasp(s, hisX, x, herY, f, heat, { tint: '#ffb04a', tk: 0.12 * beat }, hisY); s.g.restore();
          if (warm < 1) for (let i = 0; i < 30; i++) { const q = (t * 1.7 + rnd(i)) % 1; s.dot(line + (rnd(i + 4) - 0.5) * 16, y + 14 + (rnd(i + 8) - 0.5) * 78 - q * 22, 8 * (1 - q), FIRE[i % 3]!, 1 - q); }
        }
        for (const at of PULSES) { const q = (t - at) / 0.75; if (q <= 0 || q >= 1) continue; const px = mixn(x - 250, x + 10, ease(q)); s.glow(px, y + 16, 62, '#ffd76b', 1.5 * Math.sin(q * 3.14)); for (let i = 0; i < 20; i++) s.dot(px - rnd(i) * 78, y + 16 + Math.sin(t * 9 + i * 2) * (4 + rnd(i + 3) * 15), 9 * (1 - rnd(i) * 0.7), FIRE[Math.floor(rnd(i) * 3)]!, Math.sin(q * 3.14)); }
        for (const [n, at] of [...PULSES, HOME + 0.1, HOME + 0.9].entries()) { const q = (t - at - (n < 3 ? 0.6 : 0)) / 0.8; if (q > 0 && q < 1) { s.g.save(); s.g.globalAlpha = 0.7 * (1 - q); s.g.strokeStyle = '#ffe08a'; s.g.lineWidth = 3 * (1 - q) + 1; s.g.beginPath(); s.g.arc(x, y + 14, 26 + q * (n < 3 ? 60 : 170), 0, 7); s.g.stroke(); s.g.restore(); } }
        sparks(s, x, y + 6, t - HOME, 44, 260);
        if (warm > 0) for (let i = 0; i < 40; i++) { const q = (t * 0.8 + rnd(i)) % 1; s.dot(x + (rnd(i + 5) - 0.4) * 230 * warm + Math.sin(t * 4 + i) * 5, y - 14 - q * 96, 10 * (1 - q), FIRE[i % 3]!, warm * (1 - q)); }
        for (let i = 0; i < 36; i++) { const q = (t * 0.17 + rnd(i)) % 1; s.dot(x - 300 + rnd(i + 4) * 600, y - 130 + q * 270, 2 + rnd(i + 2) * 3, i % 2 ? '#c8d4ec' : '#8a86a0', 0.7 * Math.sin(q * 3.14) * (1 - warm)); }
      });
      if (t > HOME && t < HOME + 0.05) s.shake(0.4); s.flash(t > HOME ? 0.35 * (1 - span(t, HOME, HOME + 0.4)) : 0, '#ffb04a');
    },
  },
  { // ele se vira para os três fornos, e o manto corta o frio
    secs: 5.2, fadeIn: 0.12, fadeOut: 0.3, cues: [[0.9, () => sfx('go')], [1.5, () => sfx('fire')], [2.2, () => sfx('fire')], [2.9, () => sfx('fire')], [3.4, () => sfx('ready')]],
    lines: [[0.3, '— Desta vez, quem traz o calor sou eu.', 4.4, 'necromante']],
    draw(s, t) {
      const y = s.H - 54, x0 = s.W * 0.2, rise = t > 0.8, go = ease(span(t, 1.1, 5.2)), nx = mixn(x0 + 58, s.W * 0.72, go), cam = ease(span(t, 1, 3.4));
      zoom(s, mixn(x0 + 60, s.W * 0.52, cam), mixn(y - 40, s.H * 0.55, cam), mixn(1.75, 1.04, cam), () => {
        forge(s, 60 + go * 24, t, 0.58); shadow(s, x0, y + 2, 34); s.glow(x0, y - 40, 80, '#8fb4e0', 0.5); s.glow(x0, y - 34, 34 + Math.sin(t * 5) * 5, '#ff9a3d', 0.9);
        for (const [i, fx] of [0.52, 0.7, 0.88].entries()) { const on = span(t, 1.5 + i * 0.7, 1.8 + i * 0.7), px = s.W * fx, py = y - 16 - (i % 2) * 14; s.sprite('props', PROPS['forno'], on > 0 ? Math.floor(t * 8 + i) % 4 : 4, px, py, { k: 1.7, tint: '#10101c', tk: 0.4 * (1 - on) + 0.01 }); s.glow(px, py - 24, 90, '#ff9a3d', on * 1.1); sparks(s, px, py - 24, t - 1.5 - i * 0.7, 22, 150); }
        s.mage('ignara', t > 3 && t < 3.4 ? 'hurt' : 'idle', t * 3, x0 + (Math.sin(t * 40) * 0.6), y, { dir: 0, k: 2, gray: 1, tint: COLD, tk: 0.35 });
        s.mage('necromante', !rise ? 'idle' : t < 2.2 ? 'walk' : 'dash', t * (t < 2.2 ? 8 : 11), nx, y + 10, { dir: rise ? 2 : 0, k: 2 }); s.glow(nx, y - 50, 70, '#ff4a4a', 0.25);
        if (t > 2.2) for (let i = 0; i < 16; i++) { const q = (t * 1.8 + rnd(i)) % 1; s.g.save(); s.g.globalAlpha = 0.3 * (1 - q); s.g.fillStyle = i % 2 ? '#ffffff' : '#ff9a3d'; s.g.fillRect(nx - 40 - q * 190, y - 90 + rnd(i + 4) * 100, 30 + rnd(i + 8) * 50, 2); s.g.restore(); }
      });
      for (let i = 0; i < 26; i++) { const q = (t * 0.15 + rnd(i)) % 1; s.dot(rnd(i + 3) * s.W, q * s.H, 3, '#c8d4ec', 0.5 * (1 - cam * 0.7) * Math.sin(q * 3.14)); } shade(s, 0.06); embers(s, t, Math.round(cam * 34));
    },
  },
];

/** Depois da vila acesa. Ela pergunta, ele não corresponde, e o sorriso dela falha por um instante. `village` pinta a vila acesa ao fundo. */
export const parting = (village: (s: Cine, x: number, t: number, lit: () => number, smoke: boolean) => void): Shot[] => [
  { // ela oferece calor, e ele já está de saída
    secs: 7.4, fadeIn: 0.6, fadeOut: 0.12, cues: [[0.4, () => sfx('fire')], [3.9, () => sfx('thud')]],
    lines: [[0.6, '— A sua mão continua gelada! Tudo bem, eu tenho calor de sobra.', 3.7, 'ignara'], [4.1, '— Guarde. Não me faz falta.', 6.9, 'necromante']],
    draw(s, t) {
      const y = s.H - 48, off = ease(span(t, 3.7, 4)), go = span(t, 5.1, 7.4), nx = s.W / 2 - 34 - go * 110, hop = t < 3.8 ? Math.abs(Math.sin(t * 6)) * 7 : 0, ix = mixn(s.W * 0.72, s.W / 2 + 24, ease(span(t, 0, 0.8)));
      zoom(s, s.W / 2 - go * 22, y - 56, mixn(1.35, 1.75, ease(t / 7.4)), () => {
        village(s, 60, t, () => 1, true); s.glow(ix, y - 40, 90, '#ffb04a', 0.8 - off * 0.3); shadow(s, nx, y + 2, 34); shadow(s, ix, y + 2, 28);
        s.mage('necromante', go > 0 ? 'walk' : 'idle', t * (go > 0 ? 7 : 4), nx, y, { dir: 2, k: 2, flip: true }); s.mage('ignara', t < 0.8 ? 'walk' : 'idle', t * (t < 3.8 ? 9 : 4), ix, y - hop, { dir: t < 0.8 ? 2 : 0, k: 2, flip: t < 0.8 });
        if (t > 0.9) { const hx = mixn(ix - 30, ix - 20, off), give = span(t, 0.9, 1.5); flameAt(s, t, hx, y - 34, give * (1.1 - off * 0.45)); s.glow(hx, y - 36, 50 * give, '#ffd76b', 0.7 * (1 - off * 0.6)); }
      });
      embers(s, t, 26, 0.7);
    },
  },
  { // ele não se vira. O fogo dela baixa, e sobe de novo
    secs: 10.8, fadeIn: 0.12, fadeOut: 0.5, cues: [[4, () => sfx('thud')], [5, () => sfx('nova')], [8.7, () => { sfx('fire'); sfx('charm'); }]],
    lines: [[0.5, '— ...Você não vai perguntar se eu estou com frio?', 3.6, 'ignara'], [4, '— Você é o fogo.', 6, 'necromante'], [6.9, '— É... sou, né? Bora!', 10.4, 'ignara']],
    draw(s, t) {
      const y = s.H + 8, low = ease(span(t, 4.6, 5.6)) * (1 - span(t, 8.6, 8.8)), up = t - 8.7, x = s.W * 0.62 - (up > 0.9 ? ease(span(t, 9.6, 10.8)) * s.W * 0.95 : 0), far = span(t, 0, 9.6), nk = mixn(1.9, 0.8, far), nx = mixn(s.W * 0.3, s.W * 0.2, far), ny = s.H - mixn(30, 78, far);
      zoom(s, s.W / 2, s.H * 0.55, mixn(1, 1.12, ease(span(t, 0, 6))) - 0.1 * ease(span(t, 8.6, 9.2)), () => {
        village(s, 60, t, () => 1, true); shade(s, 0.12 + low * 0.3); shadow(s, nx, ny + 2, 18 * nk); s.mage('necromante', 'walk', t * 6, nx, ny, { dir: 4, k: nk, tint: '#1a1020', tk: 0.25 });
        s.glow(x, s.H * 0.6, 210, '#ff9a3d', 0.85 - low * 0.65);
        const sad = t > 4.7 && t < 8.6, o = { k: 1.45 };
        if (up > 0.9) s.poster('ignara', t * 14, x, y - 10 - Math.abs(Math.sin(t * 15)) * 12, { anim: 'enter', flip: true, ...o }); // corre atrás dele
        else if (up > 0) s.poster('ignara', 2 + (t * 8) % 4, x, y - Math.abs(Math.sin(up * 7)) * 22, { anim: 'victory', ...o });
        else if (sad) s.sprite('posters', POSTERS['ignara_so'], (t > 5.6 && t < 6.6) || (t > 7.4 && t < 7.55) ? 1 : 0, x, y + low * 7, { ...o, tint: COLD, tk: low * 0.14 });
        else s.poster('ignara', t * 3, x, y, o);
        if (low > 0.3) for (let i = 0; i < 9; i++) { const q = ((t - 4.7) * 0.28 + rnd(i)) % 1; s.dot(x + (rnd(i + 3) - 0.5) * 190, s.H * 0.3 + q * s.H * 0.8, 4 * (1 - q), i % 2 ? '#ff9a3d' : '#8a7a80', low * (1 - q)); }
        if (up > 0) { sparks(s, x, y - 160, up, 50, 340); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.28; flameAt(s, t + i, x + Math.cos(a) * 240 * ease(up), s.H * 0.62 + Math.sin(a) * 110 * ease(up), 1.4 * Math.max(0, 1 - up)); } if (up > 0.9) trail(s, t, x + 20, y - 60, 1, 60, 1.3); }
      });
      s.flash(up > 0 ? 0.5 * (1 - span(up, 0, 0.35)) : 0, '#ffb04a'); embers(s, t, up > 0 ? 70 : Math.round(24 * (1 - low)));
    },
  },
];

export const IGNARA_SHOTS = { rescue, giving } as const satisfies Record<string, readonly Shot[]>;
