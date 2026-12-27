import { sfx } from '../audio/sfx.ts';
import { POSTERS } from '../render/assets.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { ruins } from './degelo-cenas.ts';
import { flameAt } from './forja.ts';
import { embers, shade, shadow, steam } from './mor-cenas.ts';
import { SHIP_SHOTS } from './navio-cenas.ts';
import { cloak, cracks, flakes, hall, look, poly, prop, ripple, shards } from './neve.ts';

/** O resgate da Nívea e a hora em que ela fica sozinha. O que ela sente está no que faz: nenhum texto comenta. */
/** A Nívea dentro do gelo, de cartaz. `melt` de 0 a 1. */
export function cased(s: Cine, t: number, x: number, y: number, k: number, melt = 0): void { s.glow(x, y - 150 * k, 190 * k, '#7fdcff', 0.6); s.poster('nivea', 0, x, y, { k, tint: '#5aa0d0', tk: 0.32 * (1 - melt) }); prop(s, 'redoma', 0, x, y + 4, { k: k * 0.74, alpha: 1 - melt * 0.5 }); if (melt > 0) for (let i = 0; i < 26; i++) { const q = (t * (0.4 + rnd(i) * 0.5) + rnd(i + 4)) % 1; s.dot(x + (rnd(i + 8) - 0.5) * 220 * k, y - 290 * k + q * 290 * k, 4 + rnd(i) * 3, '#e8fbff', melt); } }

const BREAK = 5.2;
const rescue: Shot[] = [
  { // as duas metades do mesmo homem se veem
    secs: 7, fadeIn: 0.3, fadeOut: 0.1, cues: [[0.4, () => sfx('memory')], [4, () => sfx('fire')]],
    lines: [[0.6, '— Então foi com você que ficou o calor.', 3.7, 'nivea'], [4, '— Foi! Dá para dividir!', 6.7, 'ignara']],
    draw(s, t) {
      const hot = ease(span(t, 3.8, 4.6)), hop = t > 4 ? Math.abs(Math.sin(t * 8)) * 8 : 0; look(s, mixn(s.W * 0.56, s.W * 0.46, hot), s.H * 0.5, mixn(1, 1.1, t / 7), () => {
        hall(s, 120, 0.25); s.glow(s.W * 0.22, s.H * 0.6, 200, '#ff8a2a', 0.6 + hot * 0.3); cased(s, t, s.W * 0.7, s.H - 16, 1.25);
        s.poster('ignara', t * (t > 4 ? 9 : 4), s.W * 0.27, s.H - 16 - hop, { k: 1.25 }); }); flakes(s, t, 24, { size: 0.7 }); embers(s, t, 18);
    },
  },
  { // o abraço atravessa o gelo
    secs: 7.6, fadeIn: 0.03, fadeOut: 0.06, cues: [[0.1, () => sfx('fire')], [0.75, () => { sfx('thud'); sfx('ice'); }], [1.8, () => sfx('nova')], [3, () => sfx('ice')], [4.2, () => sfx('ice')], [BREAK, () => { sfx('crystal'); sfx('boom'); }]],
    draw(s, t) {
      const run = span(t, 0, 0.75), x = s.W * 0.6, ix = mixn(-140, x - 112, 1 - (1 - run) ** 1.6), y = s.H - 16, k = 1.25, melt = ease(span(t, 1.2, BREAK)), open = t - BREAK, buzz = open < 0 && t > 2.4 ? Math.sin(t * 46) * 1.6 * melt : 0;
      look(s, mixn(s.W / 2, x - 50, ease(span(t, 0.8, 4.6))), s.H * 0.48, mixn(1, 1.28, ease(span(t, 0.8, 5))) - (open > 0 ? 0.12 * ease(span(open, 0, 0.6)) : 0), () => {
        hall(s, 130, 0.25); s.glow(x - 40, s.H * 0.5, 260 * melt, '#ff9a3d', melt * 0.9);
        if (open < 0) { cased(s, t, x + buzz, y, k, melt); cracks(s, x - 34, s.H * 0.52, span(t, 2.4, BREAK), 150, 12, 1); } else s.glow(x, s.H * 0.5, 210, '#ffd7a0', 0.8 * Math.exp(-open));
        if (run < 1) for (let i = 0; i < 30; i++) flameAt(s, t + i, ix - 40 - rnd(i) * 160, y - rnd(i + 3) * 190, 0.9 * (1 - rnd(i)));
        s.poster('ignara', run < 1 ? t * 15 : 3, ix + (t > 0.75 ? Math.sin(t * 5) * 1.5 : 0), y - (run < 1 ? Math.abs(Math.sin(t * 16)) * 10 : 0), { anim: 'enter', k }); if (open >= 0) { s.poster('nivea', t * 3, x - 14, y, { k }); prop(s, 'abraco', 0, x - 14, y, { k }); }
        for (let i = 0; i < 4; i++) steam(s, x - 60 + i * 40, s.H * 0.6, (t * 0.7 + i * 0.33) % 1.3 + (t < 1.2 || open > 1 ? 9 : 0), 12);
        shards(s, x, s.H * 0.45, open, 90, 460, 17);
      });
      if (t > 0.75 && t < 0.82) s.shake(0.7); if (open > 0 && open < 0.07) s.shake(1); s.flash(open > 0 ? 0.8 * (1 - span(open, 0, 0.4)) : 0, '#d8f5fd'); embers(s, t, Math.round(20 + melt * 40)); flakes(s, t, 20, { size: 0.7 });
    },
  },
  { // ela não se afasta
    secs: 5.4, fadeIn: 0.1, fadeOut: 0.4, cues: [[0.5, () => sfx('memory')]],
    lines: [[1.5, '— Você está quente.', 4.4, 'nivea']],
    draw(s, t) {
      const x = s.W * 0.56, y = s.H - 4, k = 1.4, lean = ease(span(t, 3, 4.6)); look(s, x - 30, s.H * 0.48, mixn(1.02, 1.12, ease(t / 5.4)), () => {
        hall(s, 130, 0.35); s.glow(x - 40, s.H * 0.5, 250, '#ffb060', 0.65 + 0.1 * Math.sin(t * 2)); s.poster('ignara', 3, x - 112 + Math.sin(t * 2) * 1.5, y, { anim: 'enter', k }); s.poster('nivea', t * 2.4, x - 4 - lean * 12, y, { k }); prop(s, 'abraco', 0, x - 6 - lean * 5 + Math.sin(t * 2) * 1.5, y, { k }); });
      for (let i = 0; i < 26; i++) { const q = (t * 0.12 + rnd(i)) % 1, near = clamp01(1.3 - q * 1.5); s.dot(rnd(i + 5) * s.W + Math.sin(t + i) * 10, q * s.H * 0.9, 5 * near, '#ffffff', near * 0.9); } // a neve derrete antes de chegar às duas
    },
  },
  { // a primeira coisa que ela faz com as mãos livres
    secs: 6.6, fadeIn: 0.4, fadeOut: 0.4, cues: [[1, () => sfx('splash')], [2.2, () => sfx('splash')], [3.62, () => sfx('tick')], [4.1, () => sfx('ice')], [4.5, () => sfx('crystal')]],
    draw(s, t) {
      const x = s.W * 0.5, tip = 62, by = s.H - 34, hand = ease(span(t, 2.5, 3.3)), py = s.H * 0.55, frost = span(t, 4.1, 5.2);
      look(s, x, s.H * 0.55, mixn(1, 1.1, ease(t / 6.6)), () => {
        hall(s, 190, 0.35); prop(s, 'sincelo', 0, x, -40, { k: 0.62 }); s.glow(x, by - 60, 110, '#7fdcff', 0.6); prop(s, 'bloco_gelo', 0, x, by, { k: 1.15 });
        for (const [i, at] of [0.6, 1.8, 3.2].entries()) { const low = i === 2 ? py - 14 : by - 172, dur = i === 2 ? 0.42 : 0.5, q = span(t, at, at + dur), grow = span(t, at - 0.6, at); if (grow > 0 && q <= 0) s.dot(x, tip + 4, 3 + grow * 6, '#d8f5ff'); if (q > 0 && q < 1) { const y = mixn(tip, low, q * q); s.dot(x, y, 10, '#e8fbff'); s.dot(x, y - 9, 5, '#a8e4ff', 0.8); } if (i < 2) { const d = (t - at - dur) / 0.8; ripple(s, x, by - 172, d, 70); if (d > 0 && d < 0.5) for (let n = 0; n < 8; n++) s.dot(x + (rnd(n) - 0.5) * 90 * d * 2, by - 172 - Math.sin(d * 6.28) * 22, 4, '#d8f5ff', 1 - d * 2); if (t > at + dur) poly(s, [[x - 16 - i * 8, by - 174], [x + 16 + i * 8, by - 174], [x + 9, by - 168 + i * 4], [x - 9, by - 168 + i * 4]], '#1f4a74'); } }
        s.glow(x + 10, py, 90 * frost, '#d8f5fd', frost); prop(s, 'palma', t > 4.5 ? 2 : t > 3.62 ? 1 : 0, x + 14 - (1 - hand) * 460, py + Math.sin(t * 1.5) * 1.5, { k: 1 });
      });
      if (frost > 0) for (let i = 0; i < 22; i++) { const a = rnd(i) * 6.28, v = frost * (30 + rnd(i + 4) * 80); s.dot(x + Math.cos(a) * v, py - 20 + Math.sin(a) * v, 4 * (1 - frost), '#ffffff', 1 - frost); }
      flakes(s, t, 18, { size: 0.7 });
    },
  },
  { // a Ignara vai embora correndo. O manto já está nos ombros dela
    secs: 8.4, fadeIn: 0.5, fadeOut: 0.12, cues: [[0.4, () => sfx('fire')], [3.4, () => sfx('charm')], [5.6, () => sfx('go')]],
    lines: [[0.5, '— Tem caldeira acesa na margem inteira! Vou lá apagar uma por uma!', 3.8, 'ignara'], [4.1, '— A de vocês dois eu deixo acesa. A de dentro!', 7, 'ignara']],
    draw(s, t) {
      const y = s.H - 44, go = span(t, 5.5, 7.6), ix = mixn(s.W * 0.5, s.W * 1.2, go ** 1.3), hop = t < 5.5 ? Math.abs(Math.sin(t * 7)) * 7 : Math.abs(Math.sin(t * 13)) * 6, k = 2.1; look(s, s.W * 0.5, s.H * 0.62, mixn(1.02, 1.14, ease(t / 8.4)), () => {
        hall(s, 90, 0.2); for (let i = 0; i < 2; i++) prop(s, 'cadeira', i, s.W * (0.09 + i * 0.09), y - 14, { k: 0.75 });
        for (const [id, x] of [['necromante', 0.29], ['nivea', 0.72]] as const) { shadow(s, s.W * x, y + 2, 28); s.mage(id, 'idle', t * 4, s.W * x, y, { dir: 2, k, flip: id === 'nivea' && go < 0.55 }); }
        s.glow(ix, y - 50, 90, '#ff9a3d', 0.7); shadow(s, ix, y + 6, 26); const back = go > 0; if (!back) cloak(s, ix, y + 4 - hop, k, Math.sin(t * 6) * 0.8); s.mage('ignara', back ? 'walk' : 'idle', t * (back ? 14 : 8), ix, y + 4 - hop, { dir: back ? 2 : 0, k }); if (back) cloak(s, ix - 7, y + 4 - hop, k * 0.92, -3 + Math.sin(t * 16));
        if (back) for (let i = 0; i < 22; i++) { const q = (t * 1.8 + rnd(i)) % 1; s.dot(ix - 20 - q * 120, y - rnd(i + 2) * 60, 8 * (1 - q), ['#ffd76b', '#ff8a2a', '#c2380f'][i % 3]!, 1 - q); }
      }); flakes(s, t, 22, { size: 0.7 });
    },
  },
  { // alguém vem por trás dele, e o gelo chega antes
    secs: 6.8, fadeIn: 0.05, fadeOut: 0.3, cues: [[0.3, () => sfx('swing')], [1.25, () => sfx('slash')], [1.5, () => { sfx('ice'); sfx('crystal'); }], [1.6, () => sfx('block')]],
    lines: [[2.7, '— Ainda tem mais dois.', 5, 'nivea']],
    title: { at: 3.2, until: 6.8, place: 'lado', kicker: 'Agora são dois', name: 'Nívea', sub: 'Ela faz chão onde há água, e prende o que toca.', color: '#8ccbe6' },
    draw(s, t) {
      const y = s.H - 40, wall = ease(span(t, 1.35, 1.6)), hit = t - 1.5, sx = mixn(-100, s.W * 0.3, ease(span(t, 0.1, 1.4))) - (hit > 0 ? 26 * ease(span(hit, 0, 0.3)) : 0), nk = ease(span(t, 2.2, 3)); look(s, mixn(s.W * 0.42, s.W * 0.5, nk), s.H * 0.6, mixn(1.4, 1, ease(span(t, 1.8, 3))), () => {
        hall(s, 60, 0.3); prop(s, 'serrador', hit > 0 ? 2 : t * 12, sx, y, { k: 1, tint: '#8fd4f0', tk: hit > 0 ? 0.62 * span(hit, 0.1, 0.5) + 0.01 : 0.01 });
        for (let i = 0; i < 7; i++) { const px = s.W * 0.39 + (i - 3) * 13, h = (70 + rnd(i) * 70) * wall; poly(s, [[px - 12, y + 6], [px + (rnd(i + 3) - 0.5) * 16, y + 6 - h], [px + 12, y + 6]], i % 2 ? '#7cc0e0' : '#4f97c4'); poly(s, [[px - 12, y + 6], [px + (rnd(i + 3) - 0.5) * 16, y + 6 - h], [px - 2, y + 6]], '#ecfbff'); }
        shadow(s, s.W * 0.52, y + 4, 30); s.mage('necromante', 'idle', t * 4, s.W * 0.52, y, { dir: 2, k: 2.1, flip: t > 1.9 }); shards(s, s.W * 0.38, y - 50, hit, 40, 260, 9);
      });
      shade(s, 0.5 * nk); if (nk > 0) s.poster('nivea', t * 4, mixn(s.W + 170, s.W * 0.78, nk), s.H - 12, { k: 1.25, flip: true });
      if (hit > 0 && hit < 0.06) s.shake(0.8); flakes(s, t, 50, { wind: hit > 0 ? 90 : 0 });
    },
  },
];

const STOP = 2.6;
/** A beira do buraco por onde ele sumiu. `rage` conta desde que ela responde; antes disso é negativo. */
function brink(s: Cine, t: number, close: number, rage: number): void {
  const x = s.W * 0.52, y = s.H - 70, blow = rage > 0 ? ease(span(rage, 0, 1.2)) : 0, up = rage > 0.5;
  look(s, x + 20, mixn(s.H * 0.62, y - 40, close), mixn(1.1, 1.9, close) - blow * 0.6, () => {
    ruins(s, 126); shade(s, 0.35 + blow * 0.15); poly(s, [[x - 62, y + 4], [x + 40, y - 2], [x + 62, y + 12], [x + 22, y + 24], [x - 70, y + 20]], '#061226'); for (let i = 0; i < 3; i++) ripple(s, x - 6, y + 12, (t - i * 0.9) / 1.6, 46);
    for (let i = 0; i < 9; i++) { const q = span(t, i * 0.24, 1 + i * 0.24); if (q > 0 && q < 1) s.dot(x - 10 + (rnd(i) - 0.5) * 34, y + 14 - q * 5, 6 * (1 - q) + 2, '#a8e4ff', 0.9); } // as últimas bolhas
    cracks(s, x + 66, y + 8, blow, 190, 13, 0.3); shadow(s, x + 72, y + 10, 24); s.glow(x + 72, y - 30, 160 * blow, '#bff2ff', blow); s.mage('nivea', up ? 'ult' : 'idle', up ? Math.min(7, (rage - 0.5) * 9) : t < STOP ? t * 3 : 0, x + 72, y + 8, { dir: 2, flip: true, k: 1.8, mad: rage > -1 });
  });
}
/** Quando cada quadro do rosto entra: sorri, pisca, perde o sorriso, a pálpebra desce, a testa franze. */
const FACE = [[0, 0], [0.9, 1], [1.05, 2], [2.3, 3], [3.1, 4]] as const;
const alone: Shot[] = [
  SHIP_SHOTS.taken,
  { // a neve para no ar
    secs: 3.4, fadeIn: 0.05, fadeOut: 0.05, cues: [[0.2, () => sfx('splash')]],
    draw(s, t) { brink(s, t, ease(span(t, 1.6, 3.4)) * 0.6, -9); flakes(s, Math.min(t, STOP), 150, { soot: 0.5, size: 1.1 }); },
  },
  { // o rosto dela
    secs: 4.7, fadeIn: 0.05, fadeOut: 0.05, cues: [[1.05, () => sfx('tick')], [2.3, () => sfx('ice')], [3.1, () => { sfx('ice'); sfx('crystal'); }]],
    draw(s, t) {
      const f = FACE.findLast(([at]) => t >= at)![1], cold = ease(span(t, 2.3, 4)), k = mixn(2.5, 3.5, ease(t / 4.7)), x = s.W * 0.5 + 8 * k, y = s.H * 0.5 + 92 * k;
      ruins(s, 126); shade(s, 0.5 + cold * 0.2); s.glow(x - 20, s.H * 0.5, 230, '#7fdcff', 0.3 + cold * 0.7); flakes(s, STOP, 60, { soot: 0.5, size: 1.6 }); // parada no ar
      s.sprite('posters', POSTERS['nivea_rosto'], f, x + (t > 3.1 && t < 3.25 ? Math.sin(t * 90) * 2 : 0), y, { k, flip: true, ...(cold > 0.02 ? { tint: '#8fd4f0', tk: cold * 0.16 } : {}) });
      for (let i = 0; i < 3; i++) steam(s, x - 42 * k, s.H * 0.62, span(t, 3.3 + i * 0.12, 4.6 + i * 0.12) * 1.3 + (t < 3.3 + i * 0.12 ? 9 : 0), 4); // o fôlego, que sai gelado
    },
  },
  { // e a nevasca
    secs: 3.7, fadeIn: 0.05, fadeOut: 0.12, cues: [[0.5, () => { sfx('ice'); sfx('nova'); }], [1.2, () => { sfx('judgment'); sfx('quake'); }]],
    draw(s, t) {
      const rage = t - 0.5, blow = rage > 0 ? ease(span(rage, 0, 1.2)) : 0; brink(s, 9, 1, Math.max(-0.9, rage));
      if (rage < 0) flakes(s, STOP, 150, { soot: 0.5, size: 1.1 }); else { flakes(s, STOP + rage ** 2 * 5, 260, { wind: 420, size: 1 + blow * 0.5 }); for (let i = 0; i < 40; i++) { const q = (rage * (1.2 + rnd(i)) + rnd(i + 3)) % 1; s.g.save(); s.g.globalAlpha = 0.35 * blow; s.g.fillStyle = '#ffffff'; s.g.fillRect(q * (s.W + 260) - 200, rnd(i + 8) * s.H, 70 + rnd(i) * 130, 2); s.g.restore(); } s.shake(0.45 * blow); }
      s.flash(rage > 0.7 ? 0.7 * (1 - span(rage, 0.7, 1.2)) : 0, '#d8f5fd');
    },
  },
  { // o fundo
    secs: 12, fadeIn: 0.8, fadeOut: 0.7, cues: [[0.4, () => sfx('omen')], [4.6, () => sfx('memory')], [8, () => sfx('crystal')]],
    lines: [[1.2, 'No fundo do lago, onde ele deixou o que não quis chorar...', 4.8], [5.4, '...havia um lugar com a forma de um homem.', 8.2], [8.8, 'O gelo tinha se partido de dentro para fora.', 11.6]],
    draw(s, t) {
      const x = s.W * 0.5, down = ease(span(t, 0, 5)), near = ease(span(t, 4.6, 7.6)), hy = mixn(-60, s.H * 0.36, down) + Math.sin(t * 1.1) * 5, by = s.H - 66 + (1 - down) * 260;
      look(s, x, mixn(s.H / 2, s.H * 0.68, near), mixn(1, 1.2, near), () => {
        s.layer('gelo_fundo', 100 + t * 3); s.g.save(); s.g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const lx = s.W * (0.2 + i * 0.2) + Math.sin(t * 0.4 + i) * 20; poly(s, [[lx - 12, -80], [lx + 12, -80], [lx + 70, s.H], [lx - 30, s.H]], '#2f6a94', 0.12); } s.g.restore();
        s.glow(x, by - 20, 150, '#3f86b8', 0.5 + near * 0.3); prop(s, 'vazio', 0, x, by, { k: 0.84 });
        s.g.save(); s.g.translate(x + 10, hy); s.g.rotate(-0.5 + down * 0.4 + Math.sin(t * 0.7) * 0.05); s.mage('necromante', 'idle', t * 2, 0, 40, { dir: near > 0.3 ? 4 : 0, k: 1.7, tint: '#0a2a4c', tk: 0.45 }); s.g.restore();
        for (let i = 0; i < 5; i++) s.sprite('posters', POSTERS['mor_elo'], i, x + 34 + i * 9, hy - 40 - i * 22, { k: 0.6, tint: '#0a2a4c', tk: 0.5 }); // a corrente solta
        for (let i = 0; i < 24; i++) { const q = (t * (0.14 + rnd(i) * 0.15) + rnd(i + 3)) % 1; s.dot(x + 10 + (rnd(i + 6) - 0.5) * 110 + Math.sin(t * 2 + i) * 7, hy - q * 240, 3 + rnd(i) * 5, '#a8def2', 0.6 * (1 - q) * (1 - near * 0.6)); }
        if (near > 0) for (let i = 0; i < 12; i++) s.dot(x + (rnd(i) - 0.5) * 210 + Math.sin(t * 0.5 + i) * 5, by - 90 - rnd(i + 5) * 60 + Math.sin(t * 0.7 + i) * 4, 3 + rnd(i + 2) * 5, '#d8f5fd', near * 0.8); // cacos que nunca assentaram
      });
    },
  },
];
export const NIVEA_SHOTS = { rescue, alone } as const satisfies Record<string, readonly Shot[]>;
