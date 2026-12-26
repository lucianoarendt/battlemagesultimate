import { sfx } from '../audio/sfx.ts';
import { POSTERS, PROPS } from '../render/assets.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { beam, blast, zoom } from './cripta-cenas.ts';
import { eyes, mageCard } from './mage-card.ts';

/** Folhas das cenas da Floresta: as da chegada, e as que podem vir baixando durante o jogo. */
export const DUSK = ['cena_mata_ceu', 'cena_mata_longe', 'cena_mata_perto', 'cena_tocos_ceu', 'cena_tocos', 'foes', 'posters'] as const;
export const MILL = ['cena_fabrica', 'cena_rio_ceu', 'cena_rio'] as const;

const SOULS = ['#ffffff', '#c8ffe2', '#6fe0b0'], SAP = ['#e8ffb0', '#9be878', '#22b14c'];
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
/** Uma vinha que cresce de um ponto a outro, com folhas. */
function vine(s: Cine, x0: number, y0: number, x1: number, y1: number, k: number, seed: number, w = 7): void {
  if (k <= 0) return; const n = 60, bx = (rnd(seed) - 0.5) * 130, by = (rnd(seed + 9) - 0.5) * 110;
  for (const [grow, c] of [[2.4, '#10240f'], [0, '#3f7a2e'], [-3, '#94c858']] as const) for (let i = 0; i <= n * k; i++) { const q = i / n, m = 4 * q * (1 - q), x = mixn(x0, x1, q) + bx * m + Math.sin(q * 11 + seed) * 6, y = mixn(y0, y1, q) + by * m, r = w * (1 - q * 0.6 / Math.max(k, 0.2)) + grow; if (r > 1) s.dot(x + (grow < 0 ? -1 : 0), y + (grow < 0 ? -2 : 0), r, c); if (grow < 0 && i % 9 === 4) { s.dot(x + (i % 2 ? 7 : -7), y - 3, 6, '#51aa4c'); s.dot(x + (i % 2 ? 9 : -9), y - 5, 4, '#b4e68c'); } }
}
/** A última árvore: cai girando pela base. */
function tree(s: Cine, x: number, y: number, a: number): void { s.g.save(); s.g.translate(x, y); s.g.rotate(a); s.sprite('props', PROPS['tall_floresta'], 0, 0, 0, { k: 3, tint: '#141018', tk: 0.35 }); s.g.restore(); }

const arrival: Shot[] = [
  {
    secs: 7.8, fadeIn: 1.4, cues: [[0.3, () => sfx('leaves')], [2.4, () => sfx('leaves')], [5, () => sfx('memory')]],
    lines: [[1.1, 'Esta mata já era velha quando a cripta foi cavada.', 4.1], [4.4, 'Tudo o que morre aqui atravessa o rio. Sempre com o mesmo barqueiro.', 7.6]],
    draw(s, t) { const k = ease(span(t, 0, 7.8)); zoom(s, s.W / 2, s.H / 2, mixn(1.02, 1.16, k), () => { woods(s, 20 + k * 100); rays(s, t, '#fff6c0', 1); }); for (let i = 0; i < 26; i++) { const q = (t * 0.05 + rnd(i)) % 1; s.dot(rnd(i + 30) * s.W + Math.sin(t + i) * 20, q * s.H, 2, '#fff6c0', Math.sin(q * 3.14) * 0.8); } },
  },
  {
    secs: 7.4, fadeOut: 0.12, cues: [[0.5, () => sfx('slash')], [1.7, () => sfx('slash')], [2.9, () => sfx('slash')], [4.1, () => sfx('roots')], [5.6, () => { sfx('quake'); sfx('thud'); }]],
    lines: [[0.4, '— Quantas hoje?', 2], [2.1, '— Quatrocentas. A caldeira quer seiscentas.', 4.6], [5.9, 'E ninguém pergunta para onde vão as almas delas.', 7.4]],
    draw(s, t) {
      const x = s.W * 0.62, y = s.H - 62, fall = ease(span(t, 4.1, 5.6)) ** 1.6; felled(s, 40 + t * 6);
      tree(s, x, y, fall * 1.52); const chop = t < 4.1 ? (t + 0.7) % 1.2 : 1;
      s.foe(chop < 0.35 ? 'lenhador_hit' : 'lenhador_wind', chop < 0.35 ? chop * 8 : t * 3, x - 62, y + 4, { k: 2, tint: '#1a0f12', tk: 0.35 });
      s.foe('mercante_walk', 0, s.W * 0.2, y + 18, { k: 2, tint: '#1a0f12', tk: 0.35 }); s.foe('cavaleiro_walk', 0, s.W * 0.09, y + 14, { k: 2, tint: '#1a0f12', tk: 0.35 });
      if (chop < 0.35 && t < 4.1) for (let i = 0; i < 9; i++) s.dot(x - 16 - rnd(i) * 60 * chop * 3, y - 26 - rnd(i + 9) * 70 * chop * 2, 4, '#f0c080', 1 - chop * 2.5);
      if (t > 5.6) { if (t < 5.7) s.shake(1); const q = span(t, 5.6, 6.8); for (let i = 0; i < 40; i++) s.dot(x + 30 + rnd(i) * 230, y - q * 70 * rnd(i + 40), 9 * (1 - q), i % 2 ? '#7a5638' : '#a88050', 1 - q); s.souls(t, Math.round(50 * span(t, 5.8, 7)), x, s.W, y, 210, SOULS); }
    },
  },
  {
    secs: 4.4, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.35, () => sfx('versus')]],
    title: { at: 0.35, until: 4.4, kicker: 'Capítulo 2', name: 'A Floresta', sub: 'Onde um só barqueiro não dá conta', color: '#7dff8a' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 4, 110 + t * 26, '#2f8f4a', 0.55); s.souls(t + 2, 44, s.W * 0.25, s.W * 0.75, s.H, s.H, SOULS); },
  },
  {
    secs: 5, fadeIn: 0.5, fadeOut: 0.4, cues: [[0.6, () => sfx('leaves')], [2.2, () => sfx('leaves')]],
    lines: [[0.9, '— Eu conheço este cheiro de rio.', 2.9], [3, '— Ele ainda está trabalhando.', 4.9]],
    draw(s, t) { zoom(s, s.W / 2, s.H - 110, 1.7, () => { woods(s, 60 + t * 5); rays(s, t, '#fff6c0', 1); const k = span(t, 0, 3); s.mage('necromante', k < 1 ? 'walk' : 'idle', t * 8, mixn(s.W * 0.18, s.W * 0.44, k), s.H - 40, { dir: 2, tint: '#122018', tk: 0.25 }); if (t > 2.6) s.glow(s.W * 0.78, s.H - 78, 60, '#7dff8a', 0.5 * span(t, 2.6, 3.4)); }); },
  },
];

const caged = (s: Cine, x: number, y: number, t: number, o: { k: number; open?: boolean }): void => { s.glow(x, y - 100, 170, '#7dff8a', 0.55 + 0.15 * Math.sin(t * 3)); s.sprite('props', PROPS['jaula'], 0, x, y, { k: o.k }); s.mage('roberson', 'idle', t * 5, x, y - 6 * o.k, { dir: 0, k: o.k * 0.9 }); s.sprite('props', PROPS['jaula_grade'], o.open ? 1 : 0, x, y, { k: o.k }); };
const meeting: Shot[] = [
  {
    secs: 7.6, fadeOut: 0.12, cues: [[0.4, () => sfx('chain')], [2.2, () => sfx('fuse')], [4.6, () => sfx('chain')]],
    lines: [[0.5, 'Prenderam o barqueiro porque ele não parava de pedir licença às árvores.', 3.9], [4.1, '— Mil anos. Eu já estava achando que você ia perder a barca.', 7.4]],
    draw(s, t) { const x = s.W * 0.56, k = ease(span(t, 0, 7.6)); zoom(s, x, s.H * 0.58, mixn(1, 1.25, k), () => { mill(s, x, '#6a9a4a', 0.75); beam(s, x, 40, 120, '#2f8f4a', 0.5); caged(s, x + Math.sin(t * 1.3) * 3, s.H - 44, t, { k: 2 }); s.mage('necromante', 'idle', t * 5, s.W * 0.2, s.H - 38, { dir: 2, k: 2, tint: '#0a120a', tk: 0.3 }); }); s.souls(t, 24, x - 90, x + 90, s.H - 60, 230, SOULS); },
  },
  ...mageCard('roberson', { kicker: 'Ainda não perdeu uma viagem', epithet: 'O Barqueiro', says: 'No fundo, eu só levo as pessoas para o outro lado. Elas é que são gentis comigo.' }),
];
const rescue: Shot[] = [
  {
    secs: 4.6, fadeOut: 0.08, cues: [[0.3, () => sfx('roots')], [1.4, () => sfx('roots')], [2.6, () => { sfx('quake'); sfx('crystal'); }]],
    lines: [[0.3, '— Com licença.', 2.3]],
    draw(s, t) {
      const x = s.W * 0.5, y = s.H - 40, open = t >= 2.6; mill(s, x, open ? '#9be878' : '#6a9a4a', open ? 1 : 0.75); caged(s, x + (t > 1.6 && !open ? Math.sin(t * 70) * 3 : 0), y, t, { k: 2, open });
      for (let i = 0; i < 8; i++) vine(s, i % 2 ? s.W + 10 : -10, s.H * (0.1 + rnd(i) * 0.85), x + (i % 2 ? 60 : -60) * (0.6 + rnd(i + 4) * 0.7), y - 30 - rnd(i + 20) * 190, ease(span(t, 0.3 + i * 0.12, 2.3)), i, 10);
      if (open) { if (t < 2.65) s.shake(1); const q = span(t, 2.6, 4); for (let i = 0; i < 26; i++) { const a = rnd(i) * 6.28; s.dot(x + Math.cos(a) * q * 330, y - 110 + Math.sin(a) * q * 230 + q * q * 90, 11 * (1 - q * 0.5), i % 3 ? '#8d92a6' : '#d9a23a', 1 - q); } s.flash(1 - span(t, 2.6, 3.1), '#c8ff9a'); }
    },
  },
  {
    secs: 6, fadeIn: 0.1, cues: [[0.2, () => sfx('memory')]],
    lines: [[3.1, '— Tem fila na margem. Você rema?', 4.6], [4.7, '— Eu nunca aprendi.', 5.9]],
    title: { at: 0.2, until: 2.9, kicker: 'Agora são dois', name: 'Roberson', sub: 'Troque de mago quando quiser. Quem você solta continua lutando.', color: '#7dff8a' },
    draw(s, t) { mill(s, s.W / 2, '#9be878', 0.9); beam(s, s.W / 2, 90, 200, '#2f8f4a', 0.6); const k = ease(span(t, 0, 0.7)); s.poster('necromante', t * 4, mixn(-120, s.W * 0.2, k), s.H + 26, { k: 1.1 }); s.poster('roberson', t * 4, mixn(s.W + 120, s.W * 0.8, k), s.H + 26, { k: 1.1, flip: true }); s.souls(t, 40, 0, s.W, s.H, s.H, SOULS); },
  },
];

const boss: Shot[] = [
  {
    secs: 6.8, fadeOut: 0.06, cues: [[0.4, () => sfx('thud')], [1.2, () => sfx('thud')], [2, () => sfx('thud')], [3.2, () => sfx('chain')], [4.2, () => { sfx('chain'); sfx('grab'); }], [5.7, () => { sfx('fire'); sfx('gate'); }]],
    lines: [[0.4, '— Falta combustível na caldeira.', 2.6], [2.9, '— Tem um aqui que nunca apagou.', 5]],
    draw(s, t) {
      const y = s.H - 44; s.layer('fabrica', 60); const jolt = [0.4, 1.2, 2].some((a) => t > a && t < a + 0.1); if (jolt) s.shake(0.6);
      const x = s.W * 0.6, up = ease(span(t, 4.2, 5)), into = ease(span(t, 5.1, 5.8));
      s.glow(x, y - 90, 200, '#ff8a2a', 0.4 + into * 0.6); const run = t * 9;
      s.foe('fornalha_idle', run, mixn(s.W + 90, x, ease(span(t, 1.6, 2.4))), y - 6, { k: 2.2, flip: true }); s.foe('guindaste_idle', run, mixn(s.W + 200, s.W * 0.82, ease(span(t, 0.8, 1.6))), y, { k: 2.2, flip: true }); s.foe('serra_idle', run, mixn(s.W + 260, s.W * 0.42, ease(span(t, 0, 1.2))), y + 8, { k: 2, flip: true });
      s.mage('necromante', 'idle', t * 5, s.W * 0.1, y + 10, { dir: 2, k: 2 });
      const rx = mixn(mixn(s.W * 0.22, s.W * 0.5, up), x - 6, into), ry = mixn(mixn(y + 8, y - 170, up), y - 80, into); // o gancho pega o Roberson
      if (t > 3.6 && into < 1) { s.g.strokeStyle = '#8d92a6'; s.g.lineWidth = 4; s.g.setLineDash([7, 3]); s.g.beginPath(); s.g.moveTo(s.W * 0.63, y - 190); s.g.lineTo(mixn(s.W * 0.63, rx, span(t, 3.6, 4.2)), mixn(y - 190, ry - 50, span(t, 3.6, 4.2))); s.g.stroke(); s.g.setLineDash([]); }
      if (into < 0.95) s.mage('roberson', 'idle', t * 5, rx, ry, { dir: 2, k: mixn(2, 1, into) }); else { blast(s, x, y - 80, span(t, 5.7, 6.8), 90); s.glow(x, y - 80, 130, '#7dff8a', 0.8); }
    },
  },
  {
    secs: 4.4, fadeIn: 0.02, fadeOut: 0.08, cues: [[0.1, () => { sfx('chain'); sfx('nova'); }], [1.2, () => sfx('thud')], [2, () => sfx('thud')], [2.8, () => { sfx('quake'); sfx('thud'); }]],
    draw(s, t) { // as três se encaixam: silhueta, uma peça por batida
      const x = s.W / 2, y = s.H + 20; s.layer('fabrica', 60); s.glow(x, y - 170, 260, '#ff8a2a', 0.5 + 0.1 * Math.sin(t * 9));
      const n = [1.2, 2, 2.8].filter((a) => t > a).length; if ([1.2, 2, 2.8].some((a) => t > a && t < a + 0.06)) s.shake(0.9);
      const parts = [['fornalha_idle', 0, -40, 1.2], ['guindaste_idle', 190, -150, 2], ['serra_idle', -200, -130, 2.8]] as const;
      for (const [id, dx, dy, at] of parts) { const k = ease(span(t, at - 0.8, at)), side = dx || 0; if (n < 3) s.foe(id, 0, x + mixn(side * 2.4 || 0, side * 0.5, k), y + mixn(dx ? dy - 60 : 160, dy, k), { k: 2.2, flip: dx > 0, tint: '#120a0c', tk: mixn(0.55, 0.9, k) }); }
      if (n === 3) { s.sprite('posters', POSTERS['lenhador_mor'], 0, x, y + 60, { tint: '#0d0709', tk: mixn(0.97, 0.7, span(t, 2.8, 4.2)) }); s.flash(1 - span(t, 2.8, 3.3), '#ffb04a'); }
      for (let i = 0; i < 50; i++) { const q = (t * 0.6 + rnd(i)) % 1; s.dot(rnd(i + 9) * s.W, s.H - q * s.H, 3, i % 2 ? '#ff9a3d' : '#ffd76b', 1 - q); }
    },
  },
  {
    secs: 4.2, fadeIn: 0.02, fadeOut: 0.35, cues: [[0.1, () => { sfx('growl'); sfx('quake'); }]],
    title: { at: 0.5, until: 4.2, place: 'baixo', kicker: 'Três máquinas, uma caldeira, nenhuma árvore de pé', name: 'O Lenhador-Mor', color: '#ffb04a' },
    draw(s, t) { const x = s.W / 2, y = s.H + 80 + t * 5; s.layer('fabrica', 60); s.glow(x, y - 230, 300, '#ff8a2a', 0.8); if (t < 1.7) s.shake(0.55); s.sprite('posters', POSTERS['lenhador_mor'], t < 0.12 ? 1 : 2, x + (t < 1.7 ? Math.sin(t * 70) * 2 : 0), y); s.glow(x, y - 210, 60, '#7dff8a', 0.5 + 0.4 * Math.sin(t * 6)); for (let i = 0; i < 40; i++) { const q = (t * 0.7 + rnd(i)) % 1; s.dot(rnd(i + 9) * s.W, s.H - q * s.H, 3, i % 2 ? '#ff9a3d' : '#ffd76b', 1 - q); } },
  },
];

/** Dentro da caldeira, o barqueiro faz o que nunca tinha feito: um pedido. */
const plea: Shot[] = [
  {
    secs: 6, fadeIn: 0.1, fadeOut: 0.1, cues: [[0.2, () => sfx('fire')], [3.2, () => sfx('memory')]],
    lines: [[0.6, '— Eu sempre ouvi o último pedido de todo mundo.', 3], [3.3, '— Desta vez… posso fazer um?', 5.8]],
    draw(s, t) { const { g } = s; g.fillStyle = '#160604'; g.fillRect(0, 0, s.W, s.H); for (let i = 0; i < 90; i++) { const q = (t * (0.4 + rnd(i) * 0.5) + rnd(i + 3)) % 1; s.dot(rnd(i + 50) * s.W, s.H - q * s.H * 0.8, 26 * (1 - q), ['#ff8a2a', '#c2380f', '#ffd76b'][i % 3]!, 0.75 * (1 - q)); } s.glow(s.W / 2, s.H, s.W * 0.6, '#ff6a1a', 0.7); s.poster('roberson', 0, s.W / 2, s.H + 56 - t * 3, { k: 1.5, tint: '#120604', tk: mixn(0.85, 0.35, span(t, 3, 5)) }); s.glow(s.W / 2, s.H * 0.4, 120, '#7dff8a', span(t, 3, 5)); g.fillStyle = '#0b0a10'; for (let i = 0; i < 7; i++) g.fillRect(s.W * (i / 6) - 7, 0, 14, s.H); },
  },
  eyes('roberson', 1.5),
  {
    secs: 5, fadeIn: 0.02, fadeOut: 0.08, cues: [[0.1, () => sfx('roots')], [0.9, () => sfx('quake')], [2.5, () => { sfx('boom'); sfx('quake'); }], [2.8, () => sfx('splash')]],
    title: { at: 2.9, until: 5, place: 'baixo', kicker: 'A mata inteira respondeu', name: 'A Última Súplica', color: '#9be878' },
    draw(s, t) {
      const x = s.W / 2, y = s.H + 84, out = t > 2.5, hx = x, hy = s.H * 0.5; s.layer('fabrica', 60); s.glow(x, hy, 260, out ? '#7dff8a' : '#ff8a2a', 0.8); if (t < 2.5) s.shake(0.4);
      s.sprite('posters', POSTERS['lenhador_mor2'], 0, x + Math.sin(t * 80) * 3, y); for (let i = 0; i < 12; i++) vine(s, rnd(i) * s.W, s.H + 20, hx + (rnd(i + 5) - 0.5) * 150, hy + (rnd(i + 15) - 0.5) * 130, ease(span(t, 0.1 + i * 0.1, 2.3)), i + 30, 12);
      if (out) { const q = ease(span(t, 2.5, 4.1)), bx = mixn(hx, s.W * 0.16, q), by = mixn(hy, s.H - 74, q) - Math.sin(q * 3.14) * 80; if (t < 2.55) s.shake(1); blast(s, hx, hy, span(t, 2.5, 4), 120); s.souls(t * 2, 60, bx - 10, bx + 130, by + 20, 90, SOULS); s.mage('roberson', 'idle', t * 6, bx, by, { dir: 2, flip: true, k: mixn(1.4, 3, q) }); s.flash(1 - span(t, 2.5, 3), '#c8ff9a'); }
    },
  },
];

const ending: Shot[] = [
  {
    secs: 5.4, fadeIn: 0.3, fadeOut: 0.6, cues: [[0.3, () => sfx('growl')], [1.2, () => sfx('boom')], [2, () => sfx('boom')], [2.9, () => { sfx('boom'); sfx('quake'); }], [3.6, () => sfx('leaves')]],
    lines: [[3.2, 'Onde a caldeira caiu, já tinha uma folha.', 5.3]],
    draw(s, t) {
      const x = s.W / 2, y = s.H + 80 + ease(span(t, 1, 3)) * 360; s.layer('fabrica', 60); s.glow(x, s.H * 0.5, 260, '#ff8a2a', 0.8 * (1 - span(t, 2.6, 3.4))); s.sprite('posters', POSTERS['lenhador_mor2'], 0, x + Math.sin(t * 60) * 3 * (1 - span(t, 2.6, 3)), y, { tint: '#120a0a', tk: 0.7 * span(t, 1, 3) });
      for (const [at, dx, dy] of [[1.2, -90, 0.4], [2, 80, 0.55], [2.9, 0, 0.6]] as const) { blast(s, x + dx, s.H * dy, span(t, at, at + 1.3), 110); if (t > at && t < at + 0.05) s.shake(0.9); }
      if (t > 3.2) { const q = ease(span(t, 3.2, 4.6)), by = s.H - 66; s.glow(x, by - 20, 90, '#9be878', q); vine(s, x, by + 20, x + 4, by - 46 * q, q, 3, 6); s.souls(t, Math.round(60 * q), 0, s.W, s.H, s.H, SOULS); }
    },
  },
  {
    secs: 9, fadeIn: 0.9, fadeOut: 0.6, cues: [[0.4, () => sfx('splash')], [2.8, () => sfx('memory')], [6.4, () => sfx('splash')]],
    lines: [[0.9, 'Antes de seguir viagem, ele levou quem estava esperando.', 3.7], [4, '— Um por vez. Tem lugar para todo mundo.', 6.2], [6.6, 'Raposas, carvalhos, um cervo que tinha medo de água.', 8.8]],
    draw(s, t) {
      const go = ease(span(t, 2.6, 9)), x = mixn(s.W * 0.36, s.W * 0.7, go), y = s.H - 76 - go * 22 + Math.sin(t * 2) * 2; river(s, 40);
      const who = ['alma_raposa', 'alma_carvalho', 'alma_cervo'] as const; who.forEach((id, i) => { const b = ease(span(t, 0.8 + i * 0.6, 1.8 + i * 0.6)), k = mixn(1.5, 1.2, go); s.sprite('props', PROPS[id], t * 4 % 4, mixn(s.W * (0.04 + i * 0.07), x - 46 + i * 24, b), mixn(s.H - 50 + i * 5, y - 10, b) - Math.sin(b * 3.14) * 40, { k, alpha: 0.85 }); });
      s.mage('roberson', 'idle', t * 5, x + 26, y, { dir: 2, k: mixn(2, 1.5, go) }); s.mage('necromante', 'idle', t * 4, s.W * 0.08, s.H - 30, { dir: 3, k: 2, tint: '#12202a', tk: 0.25 });
      s.souls(t, 30, x - 60, x + 40, y + 8, 120, SOULS); s.glow(x, y - 30, 90, '#7dff8a', 0.5);
    },
  },
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.4, until: 5, place: 'lado', kicker: 'Livre · agora também no x1', name: 'Roberson', sub: '“A barca volta. Ela sempre volta.”', color: '#7dff8a' },
    draw(s, t) { river(s, 60 + t * 4); beam(s, s.W * 0.3, 80, 160, '#2f8f4a', 0.7); s.poster('roberson', t * 4, mixn(-120, s.W * 0.28, ease(span(t, 0, 0.7))), s.H + 26, { k: 1.2 }); s.souls(t, 40, 0, s.W * 0.6, s.H, s.H, SAP); },
  },
  {
    secs: 5.6, fadeIn: 0.4, fadeOut: 0.7, cues: [[0.2, () => sfx('fire')], [2.2, () => sfx('versus')]],
    title: { at: 2.2, until: 5.6, kicker: 'Em breve · Capítulo 3', name: 'O Vulcão', sub: 'Alguém lá em cima se recusa a esfriar.', color: '#ff9a3d' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 6, 130 + t * 30, '#b8401a', 0.7); s.glow(s.W / 2, s.H, s.W * 0.5, '#ff6a1a', 0.7); for (let i = 0; i < 80; i++) { const q = (t * (0.2 + rnd(i) * 0.3) + rnd(i + 5)) % 1; s.dot(rnd(i + 60) * s.W + Math.sin(t + i) * 14, s.H - q * s.H, 2 + rnd(i) * 4, ['#ffd76b', '#ff9a3d', '#e8622c'][i % 3]!, Math.sin(q * 3.14)); } },
  },
];
export const CENAS = { abertura: arrival, encontro: meeting, resgate: rescue, chefe: boss, metade: plea, fim: ending } as const satisfies Record<string, readonly Shot[]>;
