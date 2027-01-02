import { sfx } from '../audio/sfx.ts';
import { POSTERS, PROPS } from '../render/assets.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { eyes, mageCard } from './mage-card.ts';
import { shade } from './mor-cenas.ts';
import { priced, valley, vigil } from './vale-cenas.ts';

/** Folhas que as cenas da Cripta usam, além das que o jogo já abriu. */
export const NIGHT = ['cena_noite_ceu', 'cena_noite_longe', 'cena_noite_perto', 'cena_noite_frente', 'foes', 'posters_cripta'] as const;
export const DAWN = ['cena_aurora_ceu', 'cena_aurora_longe', 'cena_aurora_mata', 'cena_aurora_penhasco', 'atua_necromante'] as const;

/** Panorama com paralaxe: `k` é o quanto a câmera já andou. */
function night(s: Cine, x: number): void { s.layer('noite_ceu', x * 0.25); s.layer('noite_longe', x * 0.55); s.layer('noite_perto', x); s.layer('noite_frente', x * 1.3); }
function dawn(s: Cine, x: number): void { s.layer('aurora_ceu', x * 0.25); s.layer('aurora_longe', x * 0.6); s.layer('aurora_mata', x); s.layer('aurora_penhasco', x * 1.15); }
/** Aproxima a cena de um ponto da tela. */
export function zoom(s: Cine, x: number, y: number, k: number, draw: () => void): void { s.g.save(); s.g.translate(s.W / 2, s.H / 2); s.g.scale(k, k); s.g.translate(-x, -y); draw(); s.g.restore(); }
export function beam(s: Cine, x: number, w0: number, w1: number, c: string, a: number): void { const { g, H } = s; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = c; for (let i = 1; i <= 4; i++) { g.globalAlpha = a / 4; g.beginPath(); g.moveTo(x - (w0 * i) / 4, 0); g.lineTo(x + (w0 * i) / 4, 0); g.lineTo(x + (w1 * i) / 4, H); g.lineTo(x - (w1 * i) / 4, H); g.fill(); } g.restore(); }
/** Fumaça e brasa de uma explosão, `k` de 0 a 1. */
export function blast(s: Cine, x: number, y: number, k: number, size: number): void {
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < 46; i++) { const a = rnd(i) * 6.28, v = (0.3 + rnd(i + 50) * 0.7) * size * (1 - (1 - k) ** 3), up = k * size * 0.5 * rnd(i + 99); s.dot(x + Math.cos(a) * v, y + Math.sin(a) * v * 0.7 - up, (1 - k * 0.6) * size * 0.16 * (0.5 + rnd(i + 20)), k < 0.25 ? '#fff4c4' : i % 3 ? ['#ff9a3d', '#e8622c', '#6e3a24'][i % 3]! : '#3a2c30', 1 - k); }
  s.glow(x, y, size * 1.4 * (1 - k), '#ff9a3d', 1 - k);
}
/** Parede de tijolos do fundo do túmulo. */
function vault(s: Cine, light: string, k: number, x: number): void {
  const { g, W, H } = s; g.fillStyle = '#0a0813'; g.fillRect(0, 0, W, H);
  for (let r = 0; r < H / 22; r++) for (let c = -1; c < W / 44 + 1; c++) { const bx = c * 44 + (r % 2) * 22, by = r * 22, d = Math.hypot(bx + 22 - x, (by - H * 0.55) * 1.2) / (W * 0.62), v = clamp01(1 - d) * k + rnd(r * 31 + c) * 0.06; g.fillStyle = light; g.globalAlpha = Math.round(v * 9) / 24; g.fillRect(bx + 1, by + 1, 42, 20); g.globalAlpha = Math.round(v * 9) / 30; g.fillRect(bx + 1, by + 1, 42, 3); }
  g.globalAlpha = 1; g.fillStyle = '#05040a'; g.fillRect(0, H - 50, W, 50); g.fillStyle = light; g.globalAlpha = 0.18 * k; g.fillRect(0, H - 50, W, 3); g.globalAlpha = 1;
}

/** Chegada à dungeon: a noite, os saqueadores e o nome do capítulo. */
const arrival: Shot[] = [
  ...valley(),
  {
    secs: 6.6, fadeIn: 0.6, cues: [[0.2, () => sfx('bell')], [3.4, () => sfx('omen')]],
    lines: [[0.7, 'Faz mil anos que ninguém sobe esta colina, onde dorme a alma mais velha de todas.', 6.2]],
    draw(s, t) { const k = ease(span(t, 0, 6.6)); zoom(s, s.W / 2, s.H / 2, mixn(1.14, 1, k), () => night(s, k * 110)); },
  },
  {
    secs: 6.4, fadeOut: 0.15, cues: [[3.1, () => sfx('fuse')], [4.4, () => { sfx('boom'); sfx('thud'); }]],
    lines: [[0.4, 'E quanto mais velha a alma, melhor ela queima.', 3.6]],
    draw(s, t) {
      const x0 = 450 - 60, by = s.H - 400 + 245, near = mixn(1.5, 2.1, ease(span(t, 0, 4.4)));
      zoom(s, mixn(s.W * 0.52, 450 - Math.min(60, 760 - s.W), ease(span(t, 0, 3))), by - 26, near, () => {
        const pan = Math.min(60, 760 - s.W); night(s, pan);
        // Três saqueadores sobem a colina; a tocha do primeiro abre caminho.
        for (let i = 2; i >= 0; i--) { const k = clamp01(t / 3.2 - i * 0.13), x = mixn(x0 - 190, x0 + 22 - i * 24, k) - pan + 60, y = by + 3 + Math.max(0, (450 - 85 - (x + pan)) * 0.36), go = k < 1; s.foe('saqueador_walk', go ? t * 9 + i * 2 : 0, x, y, { k: 0.62, tint: '#0b0a18', tk: 0.55 }); if (i !== 1) { s.glow(x + 9, y - 24, 34, '#ff9a4a', 0.8); s.dot(x + 9, y - 25 + Math.sin(t * 20 + i), 3, '#ffd76b'); } }
        blast(s, 450 - pan, by - 22, span(t, 4.4, 6.4), 78);
      });
      if (t > 4.4 && t < 4.45) s.shake(1);
      s.flash(t >= 4.4 ? 1 - span(t, 4.4, 4.9) : 0, '#ffcf90');
    },
  },
  {
    secs: 4.4, fadeIn: 0.3, fadeOut: 0.6, cues: [[0.35, () => sfx('versus')]],
    title: { at: 0.35, until: 4.4, kicker: 'Capítulo 1', name: 'A Cripta', sub: 'O túmulo do Primeiro Mago' },
    draw(s, t) { beam(s, s.W / 2, 26 + t * 4, 90 + t * 26, '#2f6fd8', 0.5); s.souls(t + 3, 34, s.W * 0.3, s.W * 0.7, s.H, s.H); },
  },
];

/** O despertar: o caixão, os saqueadores e a tampa. Depois, a apresentação do Necromante. */
const awakening: Shot[] = [
  {
    secs: 8.4, fadeOut: 0.06, cues: [[0.9, () => sfx('chain')], [3.9, () => sfx('thud')], [4.7, () => sfx('thud')], [6.6, () => { sfx('quake'); sfx('summon'); }]],
    lines: [[0.8, '— Este aqui ainda está quente. Traz o gancho.', 3.5, 'chefe'], [4.2, '— Chefe… ele está empurrando de volta.', 6.5, 'operario']],
    draw(s, t) {
      const x = s.W * 0.62, y = s.H - 62, burst = t >= 6.6, k = burst ? 1 : 0.25 + 0.12 * Math.sin(t * 3) + span(t, 3.9, 6.6) * 0.4;
      vault(s, burst ? '#4f8fff' : '#6a4a3a', burst ? 1 : 0.75, burst ? x : s.W * 0.3);
      if (burst) beam(s, x, 60, 34, '#3f7fe0', 0.9);
      s.glow(x, y - 70, 150, '#3f7fe0', k);
      const knock = [3.9, 4.7, 5.5, 5.9, 6.2].some((a) => t > a && t < a + 0.16) ? 3 : 0; if (knock) s.shake(0.6);
      s.sprite('props', PROPS['coffin'], burst ? 1 : 0, x + (Math.floor(t * 40) % 2 ? knock : -knock), y, { k: 3 });
      // O saqueador larga a lanterna e corre assim que a tampa voa.
      const flee = span(t, 6.7, 7.7), lx = burst ? mixn(s.W * 0.27, -130, flee ** 1.4) : mixn(-90, s.W * 0.27, ease(span(t, 0, 1.6)));
      if (!burst) { s.glow(lx + 40, y - 60, 130, '#ff9a4a', 0.8); }
      s.sprite('posters', POSTERS['saqueador'], 0, lx, y + 26 - Math.abs(Math.sin(t * (burst ? 22 : 7))) * (burst || t < 1.6 ? 7 : 0), { flip: burst && t > 6.85, k: 1, tint: burst ? '#0a1c4a' : '#1a0d08', tk: burst ? 0.55 : 0.2 });
      if (burst) { const q = span(t, 6.6, 7.9); s.g.save(); s.g.translate(x - q * 190, y - 90 - Math.sin(q * 2.6) * 130); s.g.rotate(-q * 7); s.sprite('props', PROPS['coffin_lid'], 0, 0, 0, { k: 3 }); s.g.restore(); }
      if (burst && t < 6.65) s.shake(1);
      s.souls(t, burst ? 60 : 12, x - 60, x + 60, y - 20, burst ? 330 : 130); s.flash(burst ? 1 - span(t, 6.6, 7.1) : 0, '#8fc0ff');
    },
  },
  ...mageCard('necromante', { kicker: 'Desperta', epithet: 'O Primeiro Mago', says: 'Não lembro meu nome. Mas lembro que esta porta abria para fora.' }),
];

/** O Carcereiro: mil anos parado, e o passo que o acorda. */
const jailer: Shot[] = [
  vigil((s, k, x) => vault(s, '#2f8f94', k, x)),
  {
    secs: 4.2, fadeIn: 0.02, fadeOut: 0.35, cues: [[0.1, () => { sfx('growl'); sfx('quake'); }]],
    title: { at: 0.55, until: 4.2, place: 'baixo', kicker: 'Guarda o que nunca deveria sair', name: 'O Carcereiro', color: '#4fd6c8' },
    draw(s, t) {
      const x = s.W * 0.5, y = s.H + 74 + t * 5;
      vault(s, '#4fd6c8', 0.9, x); s.glow(x, y - 190, 260, '#4fd6c8', 0.7);
      for (let i = 0; i < 3; i++) { const q = (t * 0.9 + i / 3) % 1; if (t < 2.4) { s.g.strokeStyle = '#d6fff6'; s.g.globalAlpha = (1 - q) * 0.5; s.g.lineWidth = 4; s.g.beginPath(); s.g.ellipse(x + 26, y - 350, 40 + q * 420, 30 + q * 260, 0, 0, 7); s.g.stroke(); s.g.globalAlpha = 1; } }
      if (t < 1.8) s.shake(0.55);
      s.sprite('posters', POSTERS['carcereiro'], t < 0.12 ? 1 : 2, x + (t < 1.8 ? Math.sin(t * 70) * 2 : 0), y);
    },
  },
];

/** Na metade da luta, a memória que faltava. */
const memory: Shot[] = [
  {
    secs: 2.3, fadeIn: 0.02, fadeOut: 0.08, cues: [[0.05, () => { sfx('growl'); sfx('chain'); }]],
    draw(s, t) { const x = s.W * 0.5, y = s.H + 60; vault(s, '#c8452a', 0.9, x); s.glow(x, y - 190, 280, '#ff6a3a', 0.8); s.sprite('posters', POSTERS['carcereiro2'], 0, x + Math.sin(t * 80) * 3, y); for (let i = 0; i < 40; i++) { const q = (t * 0.7 + rnd(i)) % 1; s.dot(rnd(i + 9) * s.W, s.H - q * s.H, 3, i % 2 ? '#ff9a3d' : '#ffd76b', 1 - q); } if (t < 1.4) s.shake(0.55); },
  },
  eyes('necromante', 1.7),
  {
    secs: 3.4, fadeIn: 0.05, cues: [[0.1, () => sfx('memory')]],
    title: { at: 0.15, until: 3.4, kicker: 'Você se lembrou', name: 'Portão dos Mortos', sub: 'Quem morreu aqui responde a você, não a ele.', color: '#6fe0b0' },
    draw(s, t) { beam(s, s.W / 2, 80, 130, '#2f9a74', 0.7); s.souls(t + 5, 60, s.W * 0.2, s.W * 0.8, s.H, s.H, ['#ffffff', '#d0ffe4', '#5fe0b0']); s.poster('necromante', 0, s.W / 2, s.H + 30, { tint: '#04140f', tk: 0.95, k: 1.3, alpha: 0.9 }); s.glow(s.W / 2, s.H * 0.4, 130, '#5fe0b0', 0.4); },
  },
];

const HERO_X = 150, CLIFF_Y = 318;
/** O portão se abre, o mundo mudou, e alguém percebeu. */
const escape: Shot[] = [
  {
    secs: 7, fadeOut: 0.7, cues: [[0.4, () => sfx('gate')], [1.1, () => sfx('quake')], [2.6, () => sfx('altar')]],
    lines: [[1.1, 'As almas que ele guardava passaram primeiro, e uma noite inteira não bastou para contá-las.', 6.6]],
    draw(s, t) {
      const x = s.W / 2, w = ease(span(t, 0.8, 4.4)) * s.W * 0.24, top = s.H * 0.16, { g } = s;
      g.fillStyle = '#07060d'; g.fillRect(0, 0, s.W, s.H);
      const bands = ['#ffe6a0', '#ffc46a', '#e8804e', '#a04c62']; bands.forEach((c, i) => { g.fillStyle = c; const q = 1 - i * 0.0; g.fillRect(x - w * q, top + ((s.H - 46 - top) * i) / 4, w * 2 * q, (s.H - 46 - top) / 4 + 1); });
      beam(s, x, w * 0.8, w * 2.2, '#ffb060', 0.45 * span(t, 0.8, 3));
      for (const d of [-1, 1]) { const dx = x + d * w; g.fillStyle = '#1b1829'; g.fillRect(d < 0 ? dx - s.W * 0.25 : dx, top, s.W * 0.25, s.H - 46 - top); g.fillStyle = '#453e60'; for (let i = 0; i < 6; i++) g.fillRect(d < 0 ? dx - 12 - i * 26 : dx + 6 + i * 26, top, 6, s.H - 46 - top); g.fillStyle = '#74371f'; for (const r of [0.25, 0.7]) g.fillRect(d < 0 ? dx - s.W * 0.25 : dx, top + (s.H - 46 - top) * r, s.W * 0.25, 9); }
      g.fillStyle = '#0a0813'; g.fillRect(0, 0, s.W, top); g.fillRect(0, 0, s.W * 0.25, s.H); g.fillRect(s.W * 0.75, 0, s.W * 0.25, s.H); g.fillRect(0, s.H - 46, s.W, 46); g.fillStyle = '#ffb060'; g.globalAlpha = 0.35 * span(t, 1, 4); g.beginPath(); g.moveTo(x - w, s.H - 46); g.lineTo(x + w, s.H - 46); g.lineTo(x + w * 1.9, s.H); g.lineTo(x - w * 1.9, s.H); g.fill(); g.globalAlpha = 1;
      s.souls(t, Math.round(90 * span(t, 1, 3)), x - w, x + w, s.H - 30, s.H * 0.8);
      const go = span(t, 2.6, 6); s.mage('necromante', go > 0 ? 'walk' : 'idle', t * 7, x, s.H - 22 - go * 16, { dir: 4, k: mixn(3, 2.5, go), tint: '#140a14', tk: 0.55 });
      if (t > 1.1 && t < 1.7) s.shake(0.5);
    },
  },
  {
    secs: 4.6, fadeIn: 0.9, fadeOut: 0.3, cues: [[0.3, () => sfx('bell')]],
    lines: [[1.2, 'Mil anos depois, o mundo ainda estava lá.', 4.5]],
    draw(s, t) { const k = ease(span(t, 0.6, 4.6)), x = k * 70; dawn(s, x); const pan = Math.max(0, Math.min(760 - s.W, x * 1.15)); s.mage('necromante', 'idle', t * 5, HERO_X - pan, s.H - 400 + CLIFF_Y + 1, { dir: 2, tint: '#2a1230', tk: 0.25 }); },
  },
  priced((s, x) => { s.layer('aurora_ceu', x * 0.4); s.layer('aurora_longe', x); }),
  { // duas metades: primeiro só a máquina; depois a mata escurece e a luz acende, quase apaga e volta mais forte
    secs: 8.6, fadeOut: 0.5, cues: [[0.3, () => sfx('fuse')], [1.2, () => sfx('thud')], [2.2, () => sfx('thud')], [4.3, () => sfx('roots')], [6.5, () => sfx('altar')]],
    lines: [[0.5, 'As máquinas comem a floresta pela beirada.', 3.6], [4.3, 'Mas no meio das árvores uma luz verde se recusa a apagar.', 8.3]],
    draw(s, t) {
      const pan = Math.min(120, 760 - s.W), y = s.H - 400, go = ease(span(t, 3.5, 5)), gx = 652 - pan, gy = y + 262 + Math.sin(t * 3) * 1.5;
      const lit = ease(span(t, 4.2, 4.9)) * (1 - 0.72 * ease(span(t, 5.5, 6.1))) + 0.95 * ease(span(t, 6.4, 7)), flick = t > 5.4 && t < 6.4 ? 0.75 + 0.25 * Math.sin(t * 45) : 1, k = lit * flick;
      zoom(s, mixn(545, 612, go) - pan, y + mixn(276, 264, go), mixn(2.05, 2.3, go), () => {
        dawn(s, pan); s.glow(532 - pan, y + 253, 30, '#ffd76b', (0.5 + 0.4 * Math.sin(t * 8)) * (1 - go * 0.6)); shade(s, 0.45 * go);
        if (k > 0) { s.glow(gx, gy, 62 * k, '#7dff8a', Math.min(1, 0.8 * k)); s.glow(gx, gy, 24 * k, '#eaffd8', Math.min(1, k)); s.dot(gx, gy, 5, '#ffffff', Math.min(1, k)); for (let i = 0; i < 22; i++) { const q = (t * 0.35 + rnd(i)) % 1; s.dot(gx + (rnd(i + 4) - 0.5) * 60 + Math.sin(t * 2 + i) * 3, gy + 8 - q * 46, 2, i % 2 ? '#eaffd8' : '#7dff8a', Math.min(1, k) * Math.sin(q * 3.14)); } }
      });
    },
  },
  {
    secs: 6.4, fadeIn: 0.25, fadeOut: 0.3, cues: [[0.2, () => sfx('clock')], [0.8, () => sfx('clock')], [1.4, () => sfx('clock')], [2, () => sfx('bell')]],
    lines: [[2.1, '— Três minutos mais cedo do que da última vez.', 4.3, 'crona'], [4.5, '— Interessante.', 6.1, 'crona']],
    draw(s, t) {
      const x = s.W * 0.5, y = s.H * 0.46, r = Math.min(150, s.H * 0.4), { g } = s; s.glow(x, y, r * 1.5, '#6440a0', 0.8);
      // Uma pessoa no relógio, de costas para nós: só a silhueta.
      for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283; s.dot(x + Math.cos(a) * r, y + Math.sin(a) * r, i % 5 ? 3 : 7, i % 5 ? '#c79a3a' : '#ffe9a0'); }
      const hand = (a: number, len: number, w: number): void => { g.strokeStyle = '#ffe9a0'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); };
      const tick = Math.min(3, Math.floor(t / 0.6)); hand(-1.57 - tick * 0.105, r * 0.82, 3); hand(-2.4, r * 0.5, 5);
      s.poster('cronos', t * 4, x, y + 158, { tint: '#0a0516', tk: t > 4.5 ? 0.86 : 0.97, k: 1 });
      if (t > 4.6) { const b = span(t, 4.6, 4.8); s.glow(x, y - 10, 70, '#b07aff', 0.4 * b); }
    },
  },
  {
    secs: 4.6, fadeIn: 0.3, fadeOut: 0.7, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.3, until: 4.6, kicker: 'Capítulo 2', name: 'A Floresta', sub: 'O protetor da mata não vai cair sozinho.', color: '#7dff8a' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 4, 110 + t * 26, '#2f8f4a', 0.55); s.souls(t + 2, 40, s.W * 0.25, s.W * 0.75, s.H, s.H, ['#eaffd8', '#7dff8a', '#22b14c']); },
  },
];
export const CENAS = { abertura: [...arrival, ...awakening], chefe: jailer, metade: memory, fim: escape } as const satisfies Record<string, readonly Shot[]>;
