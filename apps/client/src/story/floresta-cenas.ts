import { sfx } from '../audio/sfx.ts';
import { POSTERS, PROPS } from '../render/assets.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { beam, zoom } from './cripta-cenas.ts';
import { MOR } from './mor-cenas.ts';
import { eyes, mageCard } from './mage-card.ts';
import { SOULS, vine } from './vinhas.ts';

/** Folhas das cenas da Floresta: as da chegada, e as que podem vir baixando durante o jogo. */
export const DUSK = ['cena_mata_ceu', 'cena_mata_longe', 'cena_mata_perto', 'cena_tocos_ceu', 'cena_tocos', 'cena_rio_ceu', 'cena_rio', 'foes', 'posters_mor', 'atua_necromante'] as const;
export const MILL = ['cena_fabrica', 'atua_roberson'] as const;

const SAP = ['#e8ffb0', '#9be878', '#22b14c'];
function woods(s: Cine, x: number): void { s.layer('mata_ceu', x * 0.2); s.layer('mata_longe', x * 0.55); s.layer('mata_perto', x); }
function felled(s: Cine, x: number): void { s.layer('tocos_ceu', x * 0.25); s.layer('tocos', x); }
function river(s: Cine, x: number): void { s.layer('rio_ceu', x * 0.3); s.layer('rio', x); }
/** Raios de sol entre as copas, que respiram devagar. */
function rays(s: Cine, t: number, c: string, k: number): void { const { g } = s; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = c; for (let i = 0; i < 6; i++) { const x = s.W * (0.08 + i * 0.17); g.globalAlpha = k * (0.07 + 0.05 * Math.sin(t * 0.8 + i * 2)); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26, 0); g.lineTo(x - 90, s.H); g.lineTo(x - 156, s.H); g.fill(); } g.restore(); }
/** Tábuas da serraria, com a luz vindo de um ponto. */
function mill(s: Cine, x: number, light: string, k: number): void {
  const { g, W, H } = s; g.fillStyle = '#0c0806'; g.fillRect(0, 0, W, H); g.fillStyle = light;
  for (let i = 0; i < W / 26; i++) { const d = Math.abs(i * 26 + 13 - x) / (W * 0.6), v = clamp01(1 - d) * k + rnd(i) * 0.08; g.globalAlpha = Math.round(v * 10) / 26; g.fillRect(i * 26 + 1, 0, 23, H - 48); g.globalAlpha = Math.round(v * 10) / 34; g.fillRect(i * 26 + 1, 0, 3, H - 48); for (let q = 0; q < 3; q++) if (rnd(i * 7 + q) > 0.55) g.fillRect(i * 26 + 9, rnd(i * 5 + q) * (H - 90), 5, 12); }
  g.globalAlpha = 1; g.fillStyle = '#070504'; g.fillRect(0, H - 48, W, 48); for (const y of [H * 0.2, H * 0.62]) g.fillRect(0, y, W, 9); g.fillStyle = light; g.globalAlpha = 0.2 * k; g.fillRect(0, H - 48, W, 3); g.globalAlpha = 1;
}
/** A última árvore: cai girando pela base. */
function tree(s: Cine, x: number, y: number, a: number): void { s.g.save(); s.g.translate(x, y); s.g.rotate(a); s.sprite('props', PROPS['tall_floresta'], 0, 0, 0, { k: 3, tint: '#141018', tk: 0.35 }); s.g.restore(); }

/** Quando cada árvore toca o chão. */
const FALLS = [1.1, 2, 2.8, 3.5, 4.3] as const;
const arrival: Shot[] = [
  {
    secs: 7.8, fadeIn: 1.4, cues: [[0.3, () => sfx('leaves')], [2.4, () => sfx('leaves')], [5, () => sfx('memory')]],
    lines: [[0.9, 'Esta mata já era velha quando a cripta foi cavada.', 3.8], [4, 'Tudo o que morre aqui atravessa o rio. Sempre com o mesmo barqueiro.', 7.6]],
    draw(s, t) { const k = ease(span(t, 0, 7.8)); zoom(s, s.W / 2, s.H / 2, mixn(1.02, 1.16, k), () => { woods(s, 20 + k * 100); rays(s, t, '#fff6c0', 1); }); for (let i = 0; i < 26; i++) { const q = (t * 0.05 + rnd(i)) % 1; s.dot(rnd(i + 30) * s.W + Math.sin(t + i) * 20, q * s.H, 2, '#fff6c0', Math.sin(q * 3.14) * 0.8); } },
  },
  {
    secs: 9.1, fadeOut: 0.12, cues: [[0.5, () => sfx('slash')], [1.7, () => sfx('slash')], [2.9, () => sfx('slash')], [4.1, () => sfx('roots')], [5.6, () => { sfx('quake'); sfx('thud'); }]],
    lines: [[0.4, '— Quantas hoje?', 2, 'operario'], [2.1, '— Quatrocentas. A caldeira quer seiscentas.', 4.6, 'chefe'], [5.9, 'E ninguém pergunta para onde vão as almas delas.', 9]],
    draw(s, t) {
      const x = s.W * 0.62, y = s.H - 62, fall = ease(span(t, 4.1, 5.6)) ** 1.6; felled(s, 40 + t * 6);
      tree(s, x, y, fall * 1.52); const chop = t < 4.1 ? (t + 0.7) % 1.2 : 1;
      s.foe(chop < 0.35 ? 'lenhador_hit' : 'lenhador_wind', chop < 0.35 ? chop * 8 : t * 3, x - 62, y + 4, { k: 2, tint: '#1a0f12', tk: 0.35 });
      s.foe('mercante_walk', 0, s.W * 0.2, y + 18, { k: 2, tint: '#1a0f12', tk: 0.35 }); s.foe('cavaleiro_walk', 0, s.W * 0.09, y + 14, { k: 2, tint: '#1a0f12', tk: 0.35 });
      if (chop < 0.35 && t < 4.1) for (let i = 0; i < 9; i++) s.dot(x - 16 - rnd(i) * 60 * chop * 3, y - 26 - rnd(i + 9) * 70 * chop * 2, 4, '#f0c080', 1 - chop * 2.5);
      if (t > 5.6) { if (t < 5.7) s.shake(1); const q = span(t, 5.6, 6.8); for (let i = 0; i < 40; i++) s.dot(x + 30 + rnd(i) * 230, y - q * 70 * rnd(i + 40), 9 * (1 - q), i % 2 ? '#7a5638' : '#a88050', 1 - q); s.souls(t, Math.round(50 * span(t, 5.8, 7)), x, s.W, y, 210, SOULS); }
    },
  },
  { // cada queda faz menos barulho que a anterior; a última é muda
    secs: 5.8, fadeIn: 0.25, fadeOut: 0.5, cues: [[FALLS[0], () => { sfx('quake'); sfx('thud'); sfx('leaves'); }], [FALLS[1], () => { sfx('thud'); sfx('leaves'); }], [FALLS[2], () => sfx('thud')], [FALLS[3], () => sfx('leaves')]],
    lines: [[1.5, 'Cada queda é um silêncio a mais.', 5.5]],
    draw(s, t) {
      const gone = FALLS.filter((at) => t >= at).length, hush = clamp01(FALLS.reduce((a, at) => a + span(t, at, at + 0.7), 0) / FALLS.length);
      zoom(s, s.W / 2, s.H * 0.56, mixn(1.02, 1.12, t / 5.8), () => {
        felled(s, 120 + t * 5);
        FALLS.forEach((at, i) => {
          const x = s.W * [0.72, 0.3, 0.9, 0.12, 0.52][i]!, y = s.H - [66, 74, 78, 58, 50][i]!, a = ease(span(t, at - 0.9, at)) ** 1.8, side = i % 2 ? -1 : 1; tree(s, x, y, a * 1.52 * side);
          const q = span(t, at, at + 1); if (q > 0 && q < 1) for (let n = 0; n < 24; n++) s.dot(x + side * (30 + rnd(n) * 200), y - q * 60 * rnd(n + 40), 9 * (1 - q), n % 2 ? '#7a5638' : '#a88050', 1 - q);
          if (t > at) { const up = t - at, k = ease(span(up, 0.1, 1.3)); s.glow(x + side * 90, y - 20 - k * 60, 60, '#6fe0b0', 0.7 * k); s.sprite('props', PROPS['alma_carvalho'], t * 4 % 4, x + side * 90 + Math.sin(t * 2 + i) * 4, y - k * 40, { k: 1.7, alpha: 0.85 * k }); }
        });
      });
      s.g.save(); s.g.globalAlpha = hush * 0.55; s.g.fillStyle = '#0a1420'; s.g.fillRect(-40, -40, s.W + 80, s.H + 80); s.g.restore(); // a cor vai embora junto com o som
      const last = FALLS[gone - 1]; if (last !== undefined && gone < 5 && t - last < 0.05) s.shake(1.1 - gone * 0.25);
    },
  },
  { // todos descem o rio, e na margem não há barca
    secs: 6.6, fadeIn: 0.6, fadeOut: 0.6, cues: [[0.3, () => sfx('splash')], [2.4, () => sfx('memory')]],
    lines: [[0.8, 'E todos eles descem o rio.', 5]],
    draw(s, t) {
      river(s, 20 + ease(t / 6.6) * 90); const who = ['alma_cervo', 'alma_carvalho', 'alma_raposa'] as const;
      for (let i = 0; i < 21; i++) { // três fileiras: as do fundo, menores, saem primeiro
        const row = Math.floor(i / 7), n = i % 7, k = 0.75 + row * 0.42, stop = s.W * (0.97 - n * 0.085) - row * 22, go = ease(clamp01((t + 1.4 - n * 0.35 - row * 0.25) / 4.6)), x = mixn(-60 - n * 46, stop, go), y = s.H * 0.67 + row * 30 + Math.sin(t * 2.2 + i) * 2.5 + rnd(i) * 8, drift = 1 - go;
        s.glow(x, y - 16 * k, 34 * k, '#6fe0b0', 0.55);
        for (let e = 1; e < 5; e++) s.dot(x - e * 11 * k * (0.4 + drift), y + 2, 9 * k - e, '#6fe0b0', 0.3 - e * 0.06); // rastro na água
        s.g.save(); s.g.globalAlpha = 0.16; s.g.translate(x, y); s.g.scale(1, -0.5); s.sprite('props', PROPS[who[(i + row) % 3]!], (t * 4 + i) % 4, 0, 0, { k, alpha: 0.16 }); s.g.restore(); // reflexo
        s.sprite('props', PROPS[who[(i + row) % 3]!], (t * 4 + i) % 4, x, y, { k, alpha: 0.9 });
      }
      s.souls(t, 36, 0, s.W, s.H, s.H * 0.7, SOULS);
    },
  },
  {
    secs: 4.4, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.35, () => sfx('versus')]],
    title: { at: 0.35, until: 4.4, kicker: 'Capítulo 2', name: 'A Floresta', sub: 'Há mais almas na margem do que água no rio', color: '#7dff8a' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 4, 110 + t * 26, '#2f8f4a', 0.55); s.souls(t + 2, 44, s.W * 0.25, s.W * 0.75, s.H, s.H, SOULS); },
  },
  {
    secs: 5, fadeIn: 0.5, fadeOut: 0.4, cues: [[0.6, () => sfx('leaves')], [2.2, () => sfx('leaves')]],
    lines: [[0.6, '— Há almas demais esperando.', 2.5, 'necromante'], [2.7, '— Ele nunca deixou ninguém esperando.', 4.9, 'necromante']],
    draw(s, t) { zoom(s, s.W / 2, s.H - 110, 1.7, () => { woods(s, 60 + t * 5); rays(s, t, '#fff6c0', 1); const k = span(t, 0, 3); s.mage('necromante', k < 1 ? 'walk' : 'idle', t * 8, mixn(s.W * 0.18, s.W * 0.44, k), s.H - 40, { dir: 2, tint: '#122018', tk: 0.25 }); if (t > 2.6) s.glow(s.W * 0.78, s.H - 78, 60, '#7dff8a', 0.5 * span(t, 2.6, 3.4)); }); },
  },
];

const caged = (s: Cine, x: number, y: number, t: number, o: { k: number; open?: boolean }): void => { s.glow(x, y - 100, 170, '#7dff8a', 0.55 + 0.15 * Math.sin(t * 3)); s.sprite('props', PROPS['jaula'], 0, x, y, { k: o.k }); s.mage('roberson', 'idle', t * 5, x, y - 6 * o.k, { dir: 0, k: o.k * 0.9 }); s.sprite('props', PROPS['jaula_grade'], o.open ? 1 : 0, x, y, { k: o.k }); };
const meeting: Shot[] = [
  { // Mensagem: a morte continua chegando ao rio, e quem a levava não está lá. A barca puxa a corrente, e o lampião dela se apaga.
    secs: 8, fadeIn: 0.5, fadeOut: 0.5, cues: [[0.4, () => sfx('splash')], [2.2, () => sfx('chain')], [4.4, () => sfx('chain')], [6.2, () => sfx('omen')]],
    lines: [[1.6, 'Desde que acorrentaram o barqueiro, a margem se enche de almas que não têm como atravessar.', 7.7]],
    draw(s, t) {
      const { g, W, H } = s, who = ['alma_cervo', 'alma_raposa', 'alma_carvalho'] as const, dim = 1 - ease(span(t, 4.6, 6.6)), tug = Math.sin(t * 1.4), bx = W * 0.74 + tug * 9, by = H * 0.72 + Math.sin(t * 2) * 2, px = W * 0.94, py = H * 0.6;
      zoom(s, mixn(W * 0.5, W * 0.54, ease(t / 8)), H * 0.56, mixn(1.02, 1.14, ease(t / 8)), () => {
        river(s, 90 - ease(t / 8) * 30); g.save(); g.globalAlpha = 0.45; g.fillStyle = '#081018'; g.fillRect(-60, -60, W + 120, H + 120); g.restore();
        s.glow(bx, by - 30, 110, '#7dff8a', 0.6 * dim); s.sprite('posters', POSTERS['barca'], 0, bx, by, { k: 0.86, tint: '#0a1418', tk: 0.55 - dim * 0.35 }); // vazia
        for (let i = 0; i <= 12; i++) { const q = i / 12, cx = mixn(bx + 40, px, q), cy = mixn(by - 12, py, q) + Math.sin(q * 3.14) * (15 - tug * 11); s.dot(cx, cy, i % 2 ? 5 : 8, i % 2 ? '#8d92a6' : '#5c6072'); } g.fillStyle = '#2a2018'; g.fillRect(px - 6, py - 26, 13, 60); g.fillStyle = '#c8a040'; g.fillRect(px - 9, py - 6, 19, 6);
        g.fillStyle = '#0b120e'; g.beginPath(); g.moveTo(-60, H * 0.64); g.quadraticCurveTo(W * 0.3, H * 0.64, W * 0.5, H * 0.8); g.lineTo(W * 0.62, H + 60); g.lineTo(-60, H + 60); g.fill();
        for (let i = 0; i < 26; i++) { // chegam sem parar, e ninguém sai
          const row = i % 3, n = Math.floor(i / 3), k = 0.9 + row * 0.35, stop = W * (0.46 - n * 0.055) + row * 16, x = mixn(-70 - n * 30, stop, ease(clamp01((t + 3.4 - n * 0.75 - row * 0.2) / 3))), y = H * 0.7 + row * 20 + Math.max(0, x - W * 0.3) * 0.16 + Math.sin(t * 2 + i) * 1.5; s.glow(x, y - 18 * k, 26 * k, '#6fe0b0', 0.4); s.sprite('props', PROPS[who[(i + row) % 3]!], (t * 4 + i) % 4, x, y, { k, alpha: 0.88 });
        }
      });
      const low = g.createLinearGradient(0, H * 0.7, 0, H * 0.86); low.addColorStop(0, 'rgba(4,10,12,0)'); low.addColorStop(1, 'rgba(4,10,12,0.85)'); g.fillStyle = low; g.fillRect(0, H * 0.7, W, H * 0.3); // a fila some no escuro, e a frase se lê
    },
  },
  {
    secs: 5.4, fadeIn: 0.4, fadeOut: 0.12, cues: [[0.4, () => sfx('chain')], [2.2, () => sfx('fuse')]],
    lines: [[0.8, '— Você veio andando, velho amigo. Então ainda não é a sua travessia.', 5.1, 'roberson']],
    draw(s, t) { const x = s.W * 0.56, k = ease(span(t, 0, 5.4)); zoom(s, x, s.H * 0.58, mixn(1, 1.25, k), () => { mill(s, x, '#6a9a4a', 0.75); beam(s, x, 40, 120, '#2f8f4a', 0.5); caged(s, x + Math.sin(t * 1.3) * 3, s.H - 44, t, { k: 2 }); s.mage('necromante', 'idle', t * 5, s.W * 0.2, s.H - 38, { dir: 2, k: 2, tint: '#0a120a', tk: 0.3 }); }); s.souls(t, 24, x - 90, x + 90, s.H - 60, 230, SOULS); },
  },
  ...mageCard('roberson', { kicker: 'Nunca deixou uma alma na margem', epithet: 'O Barqueiro', says: 'Nunca mandei na mata, mas ouvi as súplicas de tudo que nela perece, e agora que a súplica é minha, é ela quem me ouve.' }),
];
const rescue: Shot[] = [
  {
    secs: 6, fadeOut: 0.08, cues: [[0.3, () => sfx('roots')], [1.6, () => sfx('roots')], [2.9, () => sfx('roots')], [4.2, () => { sfx('quake'); sfx('crystal'); }]],
    lines: [[0.2, 'Ele não chamou ninguém, mas a raiz conhece a voz de quem a escutou.', 4.2]],
    draw(s, t) {
      const x = s.W * 0.5, y = s.H - 40, open = t >= 4.2; mill(s, x, open ? '#9be878' : '#6a9a4a', open ? 1 : 0.75); caged(s, x + (t > 2.8 && !open ? Math.sin(t * 70) * 3 : 0), y, t, { k: 2, open });
      for (let i = 0; i < 8; i++) vine(s, i % 2 ? s.W + 10 : -10, s.H * (0.1 + rnd(i) * 0.85), x + (i % 2 ? 60 : -60) * (0.6 + rnd(i + 4) * 0.7), y - 30 - rnd(i + 20) * 190, ease(span(t, 0.3 + i * 0.12, 3.8)), i, 10);
      if (open) { if (t < 4.25) s.shake(1); const q = span(t, 4.2, 5.6); for (let i = 0; i < 26; i++) { const a = rnd(i) * 6.28; s.dot(x + Math.cos(a) * q * 330, y - 110 + Math.sin(a) * q * 230 + q * q * 90, 11 * (1 - q * 0.5), i % 3 ? '#8d92a6' : '#d9a23a', 1 - q); } s.flash(1 - span(t, 4.2, 4.7), '#c8ff9a'); }
    },
  },
  {
    secs: 12.4, fadeIn: 0.1, cues: [[0.2, () => sfx('memory')]],
    lines: [[3.1, '— Há quem me espere na margem desde o primeiro machado, mas eu só tenho duas mãos.', 7.9, 'roberson'], [8.1, '— As minhas só sabem chamar os mortos de volta.', 11, 'necromante'], [11.1, '— Hoje elas servem.', 12.3, 'roberson']],
    title: { at: 0.2, until: 2.9, kicker: 'Agora são dois', name: 'Roberson', sub: 'Troque de mago quando quiser. Quem você solta continua lutando.', color: '#7dff8a' },
    draw(s, t) { mill(s, s.W / 2, '#9be878', 0.9); beam(s, s.W / 2, 90, 200, '#2f8f4a', 0.6); const k = ease(span(t, 0, 0.7)); s.poster('necromante', t * 4, mixn(-120, s.W * 0.2, k), s.H + 26, { k: 1.1 }); s.poster('roberson', t * 4, mixn(s.W + 120, s.W * 0.8, k), s.H + 26, { k: 1.1, flip: true }); s.souls(t, 40, 0, s.W, s.H, s.H, SOULS); },
  },
];

/** Dentro da caldeira, o barqueiro faz o que nunca tinha feito: um pedido. */
const plea: Shot[] = [
  {
    secs: 6, fadeIn: 0.1, fadeOut: 0.1, cues: [[0.2, () => sfx('fire')], [3.2, () => sfx('memory')]],
    lines: [[0.5, '— Ouvi a última súplica de tudo o que já viveu,', 2.9, 'roberson'], [3.2, 'e nunca ninguém quis saber qual seria a minha.', 5.8, 'roberson']],
    draw(s, t) { const { g } = s; g.fillStyle = '#160604'; g.fillRect(0, 0, s.W, s.H); for (let i = 0; i < 90; i++) { const q = (t * (0.4 + rnd(i) * 0.5) + rnd(i + 3)) % 1; s.dot(rnd(i + 50) * s.W, s.H - q * s.H * 0.8, 26 * (1 - q), ['#ff8a2a', '#c2380f', '#ffd76b'][i % 3]!, 0.75 * (1 - q)); } s.glow(s.W / 2, s.H, s.W * 0.6, '#ff6a1a', 0.7); s.poster('roberson', 0, s.W / 2, s.H + 56 - t * 3, { k: 1.5, tint: '#120604', tk: mixn(0.85, 0.35, span(t, 3, 5)) }); s.glow(s.W / 2, s.H * 0.4, 120, '#7dff8a', span(t, 3, 5)); g.fillStyle = '#0b0a10'; for (let i = 0; i < 7; i++) g.fillRect(s.W * (i / 6) - 7, 0, 14, s.H); },
  },
  eyes('roberson', 1.5), MOR.breakout,
];

const ending: Shot[] = [
  MOR.collapse,
  {
    secs: 12.2, fadeIn: 0.9, fadeOut: 0.6, cues: [[0.4, () => sfx('splash')], [3.6, () => sfx('memory')], [7.4, () => sfx('splash')]],
    lines: [[0.8, 'Naquela noite, a barca fez todas as viagens que devia.', 4], [4.2, '— O que ficou por fazer?', 6, 'roberson'], [6.2, 'O cervo pediu que alguém lembrasse o caminho da nascente, e agora o rio inteiro o sabe de cor.', 11.9]],
    draw(s, t) {
      const go = ease(span(t, 2.6, 12)), x = mixn(s.W * 0.36, s.W * 0.7, go), y = s.H - 76 - go * 22 + Math.sin(t * 2) * 2; river(s, 40);
      const who = ['alma_raposa', 'alma_carvalho', 'alma_cervo'] as const; who.forEach((id, i) => { const b = ease(span(t, 0.8 + i * 0.6, 1.8 + i * 0.6)), k = mixn(1.5, 1.2, go); s.sprite('props', PROPS[id], t * 4 % 4, mixn(s.W * (0.04 + i * 0.07), x - 46 + i * 24, b), mixn(s.H - 50 + i * 5, y - 10, b) - Math.sin(b * 3.14) * 40, { k, alpha: 0.85 }); });
      s.mage('roberson', 'idle', t * 5, x + 26, y, { dir: 2, k: mixn(2, 1.5, go) }); s.mage('necromante', 'idle', t * 4, s.W * 0.08, s.H - 30, { dir: 3, k: 2, tint: '#12202a', tk: 0.25 });
      s.souls(t, 30, x - 60, x + 40, y + 8, 120, SOULS); s.glow(x, y - 30, 90, '#7dff8a', 0.5);
    },
  },
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.4, until: 5, place: 'lado', kicker: 'Livre · agora também no x1', name: 'Roberson', sub: '“Quando for a sua vez, eu também vou perguntar.”', color: '#7dff8a' },
    draw(s, t) { river(s, 60 + t * 4); beam(s, s.W * 0.3, 80, 160, '#2f8f4a', 0.7); s.poster('roberson', t * 4, mixn(-120, s.W * 0.28, ease(span(t, 0, 0.7))), s.H + 26, { k: 1.2 }); s.souls(t, 40, 0, s.W * 0.6, s.H, s.H, SAP); },
  },
  {
    secs: 5.6, fadeIn: 0.4, fadeOut: 0.7, cues: [[0.2, () => sfx('fire')], [2.2, () => sfx('versus')]],
    title: { at: 2.2, until: 5.6, kicker: 'Em breve · Capítulo 3', name: 'O Vulcão', sub: 'O fogo também sabe o que é ser usado.', color: '#ff9a3d' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 6, 130 + t * 30, '#b8401a', 0.7); s.glow(s.W / 2, s.H, s.W * 0.5, '#ff6a1a', 0.7); for (let i = 0; i < 80; i++) { const q = (t * (0.2 + rnd(i) * 0.3) + rnd(i + 5)) % 1; s.dot(rnd(i + 60) * s.W + Math.sin(t + i) * 14, s.H - q * s.H, 2 + rnd(i) * 4, ['#ffd76b', '#ff9a3d', '#e8622c'][i % 3]!, Math.sin(q * 3.14)); } },
  },
];
export const CENAS = { abertura: arrival, encontro: meeting, resgate: rescue, chefe: MOR.awakening, metade: plea, fim: ending } as const satisfies Record<string, readonly Shot[]>;
