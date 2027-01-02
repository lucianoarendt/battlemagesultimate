import { sfx } from '../audio/sfx.ts';
import { type Cine, PAN_H, type Shot, ease, mixn, rnd, span } from '../ui/cine.ts';
import { beam } from './cripta-cenas.ts';
import { ruins } from './degelo-cenas.ts';
import { flameAt } from './forja.ts';
import { eyes, mageCard } from './mage-card.ts';
import { shade, shadow, steam } from './mor-cenas.ts';
import { SHIP_SHOTS } from './navio-cenas.ts';
import { cracks, cut, flakes, hall, look, poly, prop, ripple } from './neve.ts';
import { NIVEA_SHOTS, cased } from './nivea-cenas.ts';

/** Folhas das cenas das Ruínas: as da chegada, e as que podem vir baixando durante o jogo. */
export const SHORE = ['cena_gelo_ceu', 'cena_gelo', 'cena_gelo_obra', 'foes', 'posters_ruinas', 'ice_masmorra_gelo', 'atua_necromante', 'atua_ignara'] as const;
export const FROST = ['cena_gelo_sala', 'cena_gelo_fundo', 'cena_torre_ceu', 'cena_torre', 'posters', 'posters_navio', 'posters_mor', 'atua_nivea', 'atua_nivea_brava'] as const;

/** Notas de assobio: três sobem e a última desafina. */
function whistle(s: Cine, t: number, x: number, y: number): void { for (let i = 0; i < 4; i++) { const q = t - i * 0.34; if (q <= 0 || q > 1.3) continue; const nx = x + 16 + q * 34 + i * 5, ny = y - q * 34 - [0, 10, 18, 4][i]! + Math.sin(q * 7) * 3, a = Math.min(1, (1.3 - q) * 2); s.dot(nx, ny, 5, '#d8f5fd', a); s.dot(nx + 2.5, ny - 6, 2, '#d8f5fd', a); s.dot(nx + 2.5, ny - 10, 2, '#d8f5fd', a); } }
function lantern(s: Cine, t: number, x: number, y: number, f: number, k: number, light = 1, flip = false): void { shadow(s, x, y + 1, 24 * k); prop(s, 'mulher', f, x, y, { k, flip }); s.glow(x + (flip ? -30 : 30) * k, y - 40 * k, (62 + Math.sin(t * 9) * 4) * k * light, '#ffb04a', 0.9 * light); }

const arrival: Shot[] = [
  { // o caminho de todo inverno
    secs: 8.8, fadeIn: 1.2, fadeOut: 0.4, cues: [[0.6, () => sfx('memory')], [2, () => sfx('thud')], [3.4, () => sfx('thud')], [4.8, () => sfx('thud')]],
    lines: [[0.9, 'Todo inverno, ela atravessa o lago', 3.9], [4.4, 'para ouvir um assobio que deixou guardado no gelo.', 8.4]],
    draw(s, t) {
      const x = mixn(-40, s.W * 0.52, span(t, 0, 8.8)), y = s.H - 46; look(s, mixn(s.W * 0.42, x + 50, ease(span(t, 2, 8.8))), s.H * 0.56, mixn(1.12, 1.4, ease(t / 8.8)), () => {
        ruins(s, 80 + t * 5); shade(s, 0.28); for (let px = -30; px < x - 14; px += 26) { s.dot(px, y + 1 + ((px / 26) & 1) * 5, 5, '#2a5478', 0.55); } // as pegadas
        lantern(s, t, x, y, t * 6.5 % 6, 0.62);
      }); flakes(s, t, 110, { soot: 0.45, wind: -18 });
    },
  },
  { // no lugar dele, um corte reto. O assobio se desmancha antes que ela entenda
    secs: 11.4, fadeIn: 0.4, fadeOut: 0.6, cues: [[0.5, () => sfx('thud')], [2.2, () => sfx('omen')], [4.6, () => sfx('crystal')], [6.4, () => sfx('nova')]],
    lines: [[0.7, '— Era aqui.', 2.6, 'mulher'], [6.5, 'Esperou até o óleo acabar, com saudade de alguma coisa que já não tinha nome.', 11.2]],
    draw(s, t) {
      const hx = s.W * 0.6, y = s.H - 74, wx = mixn(s.W * 0.26, hx - 84, ease(span(t, 0, 1.4))), low = t > 2 && t < 6.6, dim = 1 - 0.75 * ease(span(t, 6.2, 9.8)), gone = ease(span(t, 4.6, 6.4));
      look(s, mixn(s.W / 2, hx - 26, ease(span(t, 0.6, 3))), s.H * 0.66, mixn(1.1, 1.62, ease(span(t, 0.4, 3.4))) - 0.3 * ease(span(t, 7, 10.4)), () => {
        ruins(s, 120); shade(s, 0.3 + (1 - dim) * 0.35); cut(s, hx, y, 74, 24); for (let i = 0; i < 7; i++) s.dot(hx - 28 + i * 9, y + 17 + Math.sin(t * 2 + i) * 1.5, 3, '#1f4a74', 0.9);
        poly(s, [[hx + 52, y + 10], [hx + 55, y + 10], [hx + 55, y - 40], [hx + 52, y - 40]], '#5a4a3a'); poly(s, [[hx + 55, y - 40], [hx + 76 + Math.sin(t * 5) * 2, y - 34], [hx + 55, y - 27]], '#b84630'); // a bandeirinha de quem cortou
        lantern(s, t, wx, y + 8, t < 1.4 ? t * 6.5 % 6 : low ? 7 : 6, 0.62, dim);
        const a = span(t, 3, 4) * (1 - gone); if (t > 3) { s.glow(hx, y - 34, 70, '#7fdcff', a); if (a > 0) prop(s, 'guardado', 0, hx, y + 6, { k: 0.62, alpha: a * 0.9 }); whistle(s, t - 3.6, hx + 8, y - 64); for (let i = 0; i < 34; i++) { const q = gone * (0.5 + rnd(i)); if (gone > 0 && q < 1) s.dot(hx + (rnd(i + 3) - 0.5) * 30 + q * 80, y - rnd(i + 6) * 76 + q * 26, 4, i % 2 ? '#7c767e' : '#d8f5fd', 1 - q); } }
      }); flakes(s, t + 9, 100, { soot: 0.6, wind: -18 });
    },
  },
  { // quem cortou
    secs: 11, fadeIn: 0.5, fadeOut: 0.4, cues: [[0.3, () => sfx('gate')], ...[1.2, 2.4, 3.6, 5, 6.4].map((at) => [at, () => sfx('slash')] as const), [5.6, () => sfx('chain')], [8.3, () => sfx('thud')]],
    lines: [[0.5, '— Duzentos e doze blocos. As máquinas esquentam cada vez mais.', 3.8, 'operario'], [4, '— Então corte mais.', 5.6, 'chefe'], [6, '— E o nível do lago?', 7.7, 'operario'], [8.7, '— Normal.', 10.6, 'chefe']],
    draw(s, t) {
      const near = ease(span(t, 5.6, 7.4)), rx = s.W * 0.72, y = s.H - 30, tap = span(t, 7.9, 8.3); look(s, mixn(s.W * 0.46, rx - 24, near), mixn(s.H * 0.52, s.H * 0.68, near), mixn(1, 1.75, near), () => {
        s.layer('gelo_ceu', 40); s.layer('gelo_obra', 60 + t * 6); shade(s, 0.1);
        const lift = ease(span(t, 0.6, 5)); s.g.fillStyle = '#1a2230'; s.g.fillRect(s.W * 0.46, -60, 2, 60 + mixn(s.H * 0.72, s.H * 0.3, lift) - 66); s.glow(s.W * 0.46, mixn(s.H * 0.72, s.H * 0.3, lift) - 30, 50, '#7fdcff', 0.6); prop(s, 'bloco_gelo', 0, s.W * 0.46 + Math.sin(t * 1.4) * 4, mixn(s.H * 0.72, s.H * 0.3, lift), { k: 0.5 }); if (lift < 1) for (let i = 0; i < 6; i++) { const q = (t * 0.9 + rnd(i)) % 1; s.dot(s.W * 0.46 + (rnd(i + 2) - 0.5) * 60, mixn(s.H * 0.72, s.H * 0.3, lift) + q * q * 130, 4, '#a8def2', 1 - q); }
        for (const [i, x] of [0.14, 0.32].entries()) { prop(s, 'serrador', t * 11 + i * 2, s.W * x + t * 5, y - i * 22, { k: 0.8 - i * 0.12 }); for (let n = 0; n < 12; n++) { const q = (t * 2.2 + rnd(n + i * 20)) % 1; s.dot(s.W * x + t * 5 + 70 + q * 34, y - i * 22 - 14 - Math.sin(q * 3.14) * (14 + rnd(n) * 30), 4 * (1 - q), n % 2 ? '#ffffff' : '#a8def2', 1 - q); } }
        prop(s, 'fiscal', 0, rx - 58, y - 6, { k: 0.8, flip: false }); for (let i = 0; i < 4; i++) { const q = (t * 0.8 + i / 4) % 1; s.dot(rx - 92 + i * 22, y - 176 + q * 34, 4, '#d8f5ff', q < 0.9 ? 1 : 0); } // pinga no guarda-chuva
        prop(s, 'regua', tap >= 1 ? 4 : 2, rx + 14, y - 4 + (tap > 0 && tap < 1 ? Math.sin(tap * 30) * 2 : 0), { k: 1.15 }); if (t > 8.3) { const q = span(t, 8.3, 8.8); for (let i = 0; i < 10; i++) s.dot(rx + 24 + (rnd(i) - 0.5) * 70 * q, y - 60 + (rnd(i + 3) - 0.5) * 50 * q, 4 * (1 - q), '#d86a48', 1 - q); }
      }); if (t > 8.3 && t < 8.35) s.shake(0.4); flakes(s, t, 80, { soot: 1 });
    },
  },
  { // um prato a menos
    secs: 9.8, fadeIn: 0.7, fadeOut: 0.6, cues: [[0.6, () => sfx('memory')], [2.4, () => sfx('splash')], [3.8, () => sfx('nova')]],
    lines: [[2.9, 'Naquela noite, em alguma casa, a mesa foi posta com um prato a menos, e a saudade não soube a quem chamar.', 9.5]],
    draw(s, t) {
      const { g, W, H } = s, y = H - 104, melt = ease(span(t, 2, 3.8)), cx = W / 2; g.fillStyle = '#171017'; g.fillRect(0, 0, W, H);
      look(s, cx + 60 * ease(span(t, 1.4, 3.8)), H * 0.55, mixn(1, 1.3, ease(t / 9.8)), () => {
        for (let r = 0; r < 14; r++) { g.fillStyle = r % 2 ? '#241820' : '#2a1c24'; g.fillRect(-60 + r * 64, -40, 62, H); } g.fillStyle = '#1c1218'; g.fillRect(-80, y + 32, W + 160, 200); poly(s, [[cx - 64, 40], [cx + 64, 40], [cx + 64, 130], [cx - 64, 130]], '#0d2036'); for (let i = 0; i < 22; i++) { const q = (t * 0.12 + rnd(i)) % 1; s.dot(cx - 60 + rnd(i + 3) * 120, 44 + q * 82, 3, i % 2 ? '#8c8690' : '#d8e6f2', 0.9); } g.fillStyle = '#4a3024'; g.fillRect(cx - 3, 40, 6, 90); g.fillRect(cx - 64, 82, 128, 5); for (const [a, b, c, d] of [[-70, 34, 140, 8], [-70, 128, 140, 8], [-70, 34, 8, 100], [62, 34, 8, 100]] as const) g.fillRect(cx + a, b, c, d);
        for (let i = 0; i < 4; i++) { const px = cx - 168 + i * 112, off = i === 2 ? melt : 0; prop(s, 'cadeira', 0, px, y + 22, { k: 0.85, tint: '#100a10', tk: 0.35 + off * 0.45 }); }
        poly(s, [[cx - 230, y], [cx + 230, y], [cx + 262, y + 46], [cx - 262, y + 46]], '#6a4430'); poly(s, [[cx - 262, y + 46], [cx + 262, y + 46], [cx + 262, y + 58], [cx - 262, y + 58]], '#3a2318'); for (const d of [-236, 224]) { g.fillStyle = '#3a2318'; g.fillRect(cx + d, y + 58, 14, 70); }
        for (let i = 0; i < 4; i++) { const px = cx - 168 + i * 112, a = i === 2 ? 1 - melt : 1, py = y + 24; g.save(); g.globalAlpha = a; for (const [r, c] of [[34, '#2a1a14'], [32, '#d8cfc4'], [23, '#f4ece0']] as const) { g.fillStyle = c; g.beginPath(); g.ellipse(px, py + (r === 34 ? 3 : 0), r, r * 0.34, 0, 0, 7); g.fill(); } g.restore(); if (i === 2 && melt > 0 && melt < 1) for (let n = 0; n < 16; n++) s.dot(px + (rnd(n) - 0.5) * 60, py + melt * 40 * rnd(n + 3), 4, '#a8def2', 1 - melt); if (i !== 2) for (let n = 0; n < 4; n++) { const q = (t * 0.35 + n / 4 + i * 0.2) % 1; s.dot(px + Math.sin(t * 2 + n) * 5, py - 6 - q * 34, 4 + q * 7, '#d8c8c0', 0.3 * (1 - q)); } }
        s.glow(cx - 30, y - 60, 230, '#ff9a4a', 0.5 + 0.05 * Math.sin(t * 7)); flameAt(s, t, cx, y + 14, 0.7);
      });
    },
  },
  {
    secs: 4.6, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.35, () => sfx('versus')], [0.5, () => sfx('ice')]],
    title: { at: 0.35, until: 4.6, kicker: 'Capítulo 4', name: 'As Ruínas de Gelo', sub: 'O gelo guardava tudo. Até agora.', color: '#8ccbe6' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 6, 130 + t * 30, '#2f6a94', 0.7); flakes(s, t * 1.5, 120, { soot: 0.5 }); },
  },
  { // o fogo pisa no gelo
    secs: 9, fadeIn: 0.5, fadeOut: 0.4, cues: [[0.4, () => sfx('thud')], [2.6, () => sfx('ice')], [3.1, () => sfx('boing')], [6, () => sfx('memory')]],
    lines: [[0.5, '— Que lugar quietinho! Dá até vontade de...', 2.6, 'ignara'], [3, '— ...não fazer nada! Não estou fazendo nada!', 5.4, 'ignara'], [5.9, '— Eu conheço este frio. Fui eu que o deixei aqui.', 8.7, 'necromante']],
    draw(s, t) {
      const y = s.H - 42, jump = span(t, 2.7, 3.3), ix = mixn(mixn(s.W * 0.06, s.W * 0.6, span(t, 0, 2.6)), s.W * 0.47, ease(jump)), near = ease(span(t, 5.4, 7)), nx = mixn(-30, s.W * 0.36, span(t, 0, 3)); look(s, mixn(s.W / 2, s.W * 0.38, near), s.H * 0.64, mixn(1.12, 1.5, near), () => {
        ruins(s, 126); shade(s, 0.12); const hole = ease(span(t, 2.2, 3)); if (hole > 0) { poly(s, [[s.W * 0.6 - 40 * hole, y], [s.W * 0.6 + 34 * hole, y - 5], [s.W * 0.6 + 44 * hole, y + 8], [s.W * 0.6 - 30 * hole, y + 13]], '#0f3558'); steam(s, s.W * 0.6, y, (t - 2.4) % 1.3, 10); } cracks(s, s.W * 0.6, y + 4, span(t, 2.1, 2.8), 70, 9, 0.28);
        for (let i = 0; i < 7; i++) { const px = s.W * (0.1 + i * 0.07); if (px < ix - 10 || t > 2.6) s.dot(px + 6, y + 5, 7, '#4f97c4'); } // pegadas derretidas
        s.glow(ix, y - 36, 100, '#ff9a3d', 0.7); shadow(s, ix, y + 2, 22); shadow(s, nx, y + 2, 26); s.mage('necromante', t < 3 ? 'walk' : 'idle', t * (t < 3 ? 9 : 4), nx, y, { dir: 2, k: 1.9 }); s.mage('ignara', t < 2.6 ? 'walk' : 'idle', t * (t < 2.6 ? 12 : 6), ix, y - Math.sin(jump * 3.14) * 46 - (t < 2.6 ? Math.abs(Math.sin(t * 9)) * 5 : 0), { dir: t < 2.6 ? 2 : 0, k: 1.9 });
      }); flakes(s, t, 90, { soot: 0.7 });
    },
  },
];

const meeting: Shot[] = [
  { // duas cadeiras, uma sem neve
    secs: 9.8, fadeIn: 0.5, fadeOut: 0.12, cues: [[0.5, () => sfx('memory')], [3, () => sfx('splash')], [5.4, () => sfx('splash')]],
    lines: [[0.8, '— ...trezentos e oito, o assobio. Trezentos e nove, a janela aberta...', 4.6, 'nivea'], [4.9, '— Com quem ela está falando?', 6.6, 'ignara'], [6.9, '— Com todos.', 9.4, 'necromante']],
    draw(s, t) {
      const y = s.H - 46, pan = ease(span(t, 0.6, 4.4)), x = s.W * 0.76; look(s, mixn(s.W * 0.3, s.W * 0.52, pan), mixn(s.H * 0.66, s.H * 0.56, pan), mixn(1.7, 1, pan), () => {
        hall(s, 100, 0.22); for (let i = 0; i < 2; i++) prop(s, 'cadeira', i, s.W * (0.25 + i * 0.12), y - 8, { k: 0.95, flip: i > 0 }); // só uma está sem neve
        s.glow(x, y - 90, 140, '#7fdcff', 0.7); shadow(s, x, y + 4, 60); s.mage('nivea', 'idle', 0, x, y - 6, { dir: 0, k: 2.1, tint: '#5aa0d0', tk: 0.25 }); prop(s, 'redoma', 0, x, y + 6, { k: 0.62 }); for (let i = 0; i < 5; i++) { const q = (t * 0.3 + i / 5) % 1; s.dot(x + 8 + q * 12, y - 88 - q * 34, 3 + q * 7, '#d8f5fd', 0.5 * (1 - q)); }
        const go = ease(span(t, 4.2, 6)); for (const [id, d] of [['ignara', 0], ['necromante', 58]] as const) { const px = mixn(-90, s.W * 0.42, go) + d; shadow(s, px, y + 16, 26); if (id === 'ignara') s.glow(px, y - 40, 80, '#ff9a3d', 0.6); s.mage(id, go > 0 && go < 1 ? 'walk' : 'idle', t * (go < 1 ? 10 : 4), px, y + 14, { dir: 2, k: 2 }); }
        for (const [i, dx] of [0.16, 0.5, 0.63].entries()) { const q = (t * 0.55 + i * 0.37) % 1; s.dot(s.W * dx, 70 + q * q * (y - 70), 6, '#d8f5ff'); ripple(s, s.W * dx, y + 2, q < 0.4 ? q / 0.4 : 1, 40); }
      }); flakes(s, t, 26, { size: 0.7 });
    },
  },
  { // ela para de contar
    secs: 6.8, fadeIn: 0.12, fadeOut: 0.12, cues: [[0.5, () => sfx('crystal')], [3.7, () => sfx('ice')]],
    lines: [[0.9, '— Você veio.', 2.7, 'nivea'], [3, '— O gelo está fino desse lado, pise aqui.', 6.4, 'nivea']],
    draw(s, t) {
      const x = s.W * 0.66, fy = s.H - 34, path = ease(span(t, 3.5, 4.6)), step = span(t, 4.9, 6); look(s, s.W * 0.52, s.H * 0.5, mixn(1, 1.08, t / 6.8), () => {
        hall(s, 130, 0.3); cased(s, t, x, s.H - 14, 1.3); poly(s, [[s.W * 0.06, fy], [s.W * 0.36, fy - 6], [s.W * 0.4, fy + 24], [s.W * 0.02, fy + 30]], '#1f4a74'); cracks(s, s.W * 0.2, fy + 10, 1, 60, 8, 0.25);
        for (let i = 0; i < 4; i++) { const k = ease(span(t, 3.5 + i * 0.25, 4 + i * 0.25)), px = s.W * 0.13 + i * 34; if (k > 0) { poly(s, [[px - 17 * k, fy + 14], [px - 9 * k, fy + 7], [px + 15 * k, fy + 8], [px + 18 * k, fy + 16], [px, fy + 21]], '#ecfbff'); s.glow(px, fy + 12, 26 * (1 - span(t, 4 + i * 0.25, 5 + i * 0.25)), '#bff2ff', k); } }
        s.mage('necromante', step > 0 && step < 1 ? 'walk' : 'idle', t * (step > 0 && step < 1 ? 8 : 4), mixn(s.W * 0.06, s.W * 0.2, ease(step)), fy + 14, { dir: 2, k: 2.3 }); if (path <= 0) s.glow(s.W * 0.2, fy, 40, '#0a2440', 0.3);
      }); flakes(s, t, 24, { size: 0.7 });
    },
  },
  ...mageCard('nivea', { kicker: 'O luto que ele não chorou', epithet: 'A Última Geada', says: 'Está tudo aqui, do jeito que você deixou.', calm: true }),
];

const NAMES = [[0.8, '— Anselmo. Ele fazia pão de madrugada.', 3.4, 'nivea'], [3.8, '— Teresa. Ela ria antes de contar a piada.', 6.6, 'nivea'], [7, '— Um menino. Ele não teve tempo de ganhar um nome.', 10, 'nivea']] as const;
const ending: Shot[] = [
  SHIP_SHOTS.collapse,
  { // a neve sai da segunda cadeira
    secs: 9.6, fadeIn: 0.7, fadeOut: 0.5, cues: [[0.5, () => sfx('memory')], [6.2, () => sfx('swing')], [6.7, () => sfx('swing')]],
    lines: [[0.8, '— Perdemos trinta e uma.', 3, 'nivea'], [3.6, '— Diga os nomes delas.', 5.6, 'necromante']],
    draw(s, t) {
      const y = s.H - 50, cx = s.W * 0.5, wipe = span(t, 6.1, 7.1), walk = ease(span(t, 5.2, 6)), sit = ease(span(t, 7.6, 8.8)); look(s, cx, s.H * 0.64, mixn(1.15, 1.55, ease(t / 9.6)), () => {
        hall(s, 100, 0.16); prop(s, 'cadeira', 0, cx - 44, y, { k: 0.95 }); prop(s, 'cadeira', wipe > 0.6 ? 0 : 1, cx + 44, y, { k: 0.95, flip: true });
        const nx = mixn(cx + 118, cx + 86, walk), hx = mixn(cx - 130, cx - 96, sit); shadow(s, nx, y + 10, 24); shadow(s, hx, y + 10, 28); s.mage('necromante', sit > 0 && sit < 1 ? 'walk' : 'idle', t * (sit > 0 && sit < 1 ? 8 : 4), hx, y + 8, { dir: 2, k: 2 }); s.mage('nivea', wipe > 0 && wipe < 1 ? 'cast' : walk > 0 && walk < 1 ? 'walk' : 'idle', wipe > 0 ? wipe * 8 : t * 6, nx, y + 8, { dir: 2, flip: true, k: 2 });
        if (wipe > 0) for (let i = 0; i < 36; i++) { const q = span(t, 6.2 + rnd(i) * 0.7, 7.2 + rnd(i) * 0.9); if (q > 0 && q < 1) s.dot(cx + 44 + (rnd(i + 2) - 0.6) * 60 - q * 50 * rnd(i + 7), y - 60 - rnd(i + 5) * 70 + q * q * 90, 7 * (1 - q * 0.6), i % 3 ? '#ffffff' : '#b0c6dc', 1 - q * 0.6); }
      }); flakes(s, t, 26, { size: 0.7 });
    },
  },
  { // de costas para nós, a noite inteira, até amanhecer
    secs: 12.4, fadeIn: 0.6, fadeOut: 0.6, cues: [[0.4, () => sfx('memory')], [10.2, () => sfx('crystal')]],
    lines: [...NAMES, [10.4, 'Ela disse os trinta e um nomes.', 12.2]],
    draw(s, t) {
      const y = s.H - 30, dawn = ease(span(t, 5, 12)), cx = s.W * 0.45; look(s, s.W * 0.5, s.H * 0.62, mixn(1.4, 1.14, ease(t / 12.4)), () => {
        ruins(s, 126); shade(s, 0.5 * (1 - dawn)); s.glow(s.W * 0.52, s.H * 0.62, 260 * dawn, '#ffb890', dawn * 0.42);
        for (let i = 0; i < 31; i++) { const at = 1 + i * 0.3, k = span(t, at, at + 0.5), x = s.W * 0.06 + (i % 16) * s.W * 0.058 + (i > 15 ? 14 : 0), ly = s.H - (i > 15 ? 74 : 92); if (k > 0) { s.glow(x, ly, 15, '#ffd7a0', k); s.dot(x, ly, 4, '#fff6d0', k); } } // um lume no lago por nome
        for (const [id, dx] of [['necromante', -42], ['nivea', 42]] as const) { shadow(s, cx + dx, y + 2, 36); s.mage(id, 'idle', t * 3, cx + dx, y - 14, { dir: 4, k: 2 }); prop(s, 'cadeira', 0, cx + dx, y + 4, { k: 0.66 }); }
        prop(s, 'regua', 6, s.W * 0.83, y - 8, { k: 0.9 });
      }); flakes(s, t, 60, { soot: 0 });
    },
  },
  { // ela volta, e desta vez lembra
    secs: 10.2, fadeIn: 0.6, fadeOut: 0.5, cues: [[0.5, () => sfx('thud')], [3, () => sfx('crystal')], [3.6, () => sfx('memory')], [6.4, () => sfx('charm')]],
    lines: [[5.6, '— Ele errava a última nota.', 8, 'mulher'], [8.2, '— Sempre.', 9.9, 'nivea']],
    draw(s, t) {
      const hx = s.W * 0.58, y = s.H - 72, wx = mixn(s.W * 0.2, hx - 74, ease(span(t, 0, 2.4))), a = ease(span(t, 2.8, 3.8)); look(s, mixn(s.W / 2, hx - 30, ease(span(t, 1, 4))), s.H * 0.66, mixn(1.1, 1.65, ease(span(t, 0.6, 4))), () => {
        ruins(s, 120); shade(s, 0.34); s.glow(s.W * 0.5, s.H * 0.4, 280, '#ffb890', 0.4); prop(s, 'regua', 6, hx + 92, y + 8, { k: 0.7 }); s.glow(hx, y - 50, 80, '#5aa0d0', a); prop(s, 'bloco_gelo', 0, hx, y + 10, { k: 0.46 }); if (a > 0) { s.g.save(); s.g.globalAlpha = a * 0.5; s.g.fillStyle = '#143250'; s.g.beginPath(); s.g.ellipse(hx, y - 86, 26, 40, 0, 0, 7); s.g.fill(); s.g.restore(); prop(s, 'guardado', 0, hx, y - 54 - Math.sin(t * 1.5) * 1.5, { k: 0.6, alpha: a }); } whistle(s, t - 3.7, hx + 8, y - 122); whistle(s, t - 6.4, hx + 8, y - 122);
        lantern(s, t, wx, y + 8, t < 2.4 ? t * 6.5 % 6 : t > 4 && t < 7.8 ? 7 : 6, 0.62);
      }); flakes(s, t, 60);
    },
  },
  { // a gota
    secs: 7, fadeIn: 0.5, fadeOut: 0.8, cues: [[1.7, () => sfx('tick')], [2.9, () => sfx('crystal')], [5, () => sfx('seal')]],
    draw(s, t) {
      const x = s.W * 0.52, y = s.H * 0.56, fall = span(t, 1.1, 1.7), f = t > 5 ? 3 : t > 2.9 ? 2 : t > 1.7 ? 1 : 0, frost = span(t, 2.9, 3.8); look(s, x, y - 10, mixn(1.05, 1.3, ease(t / 7)), () => {
        hall(s, 190, 0.35); s.glow(x + 20, y - 20, 170, '#ffc8a0', 0.35); if (fall > 0 && fall < 1) { s.dot(x + 10, mixn(-20, y - 14, fall * fall), 10, '#e8fbff'); s.dot(x + 10, mixn(-30, y - 24, fall * fall), 5, '#a8e4ff', 0.8); }
        s.glow(x + 10, y - 24, 100 * Math.sin(frost * 3.14), '#d8f5fd', 1); prop(s, 'palma', f, x + 14, y + Math.sin(t * 1.4) * 1.5 + (f === 3 ? 6 * ease(span(t, 5, 5.6)) : 0)); if (frost > 0 && frost < 1) for (let i = 0; i < 22; i++) { const a = rnd(i) * 6.28, v = frost * (24 + rnd(i + 4) * 70); s.dot(x + 10 + Math.cos(a) * v, y - 20 + Math.sin(a) * v, 4 * (1 - frost), '#ffffff', 1 - frost); }
      }); flakes(s, t * 0.8, 24, { size: 0.7 });
    },
  },
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.4, until: 5, place: 'lado', kicker: 'Livre · agora também no x1', name: 'Nívea', sub: '“Cuidado onde pisa.”', color: '#8ccbe6' },
    draw(s, t) { hall(s, 60 + t * 4, 0.2); beam(s, s.W * 0.3, 80, 160, '#2f6a94', 0.7); s.poster('nivea', t * 5, mixn(-120, s.W * 0.28, ease(span(t, 0, 0.8))), s.H + 14, { k: 1.2 }); flakes(s, t, 70); },
  },
  { // a máquina que espera
    secs: 7.4, fadeIn: 0.8, fadeOut: 0.6, cues: [[0.5, () => sfx('gate')], [2, () => sfx('omen')], [5, () => sfx('seal')]],
    lines: [[0.9, '— O segundo encaixe também ficou vazio, senhor.', 3.9, 'operario'], [4.4, '— Vazio, não. Medido.', 6.9, 'barao']],
    draw(s, t) {
      const { g, W, H } = s, x = W / 2, y = H * 0.46; g.fillStyle = '#0a0709'; g.fillRect(0, 0, W, H); look(s, x, y, mixn(1, 1.22, ease(t / 7.4)), () => {
        s.glow(x, y, 200, '#b8401a', 0.4 + 0.08 * Math.sin(t * 3)); for (const [r, c, n, v] of [[150, '#1c1418', 24, 0.1], [128, '#2a1e20', 0, 0], [84, '#171013', 16, -0.18]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + t * v; g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); g.rotate(a); g.fillRect(-7, -7, 14, 14); g.restore(); } }
        g.strokeStyle = '#7a5528'; g.lineWidth = 3; for (const r of [128, 84]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
        for (let i = 0; i < 5; i++) { // chama, gota, e três formas que ainda não se vê bem
          const a = -Math.PI / 2 + (i / 5) * 6.28, px = x + Math.cos(a) * 106, py = y + Math.sin(a) * 106, on = i === 1 ? 0.5 + 0.5 * Math.sin(t * 4) : 0; g.fillStyle = '#7a5528'; g.beginPath(); g.arc(px, py, 21, 0, 7); g.fill(); g.fillStyle = '#050304'; g.beginPath(); g.arc(px, py, 17, 0, 7); g.fill(); s.glow(px, py, 34 * on, '#7fdcff', on); g.save(); g.translate(px, py); g.strokeStyle = i === 1 ? '#8ccbe6' : i ? '#3a2a20' : '#b8602a'; g.lineWidth = 2.5; g.beginPath();
          if (i === 0) { g.moveTo(0, -11); g.quadraticCurveTo(12, 2, 5, 9); g.quadraticCurveTo(0, 12, -5, 9); g.quadraticCurveTo(-11, 2, -3, -3); g.closePath(); } else if (i === 1) { g.moveTo(0, -12); g.quadraticCurveTo(10, 3, 6, 7); g.arc(0, 4, 7, 0.4, 2.74); g.quadraticCurveTo(-10, 3, 0, -12); } else g.arc(0, 0, 8, 0, 7); g.stroke(); g.restore();
        }
        s.glow(x, H - 96, 120, '#b8602a', 0.55); g.fillStyle = '#040203'; g.beginPath(); g.ellipse(x, H + 40, 74, 120, 0, 0, 7); g.fill(); g.fillRect(x - 24, H - 172, 48, 74); g.fillRect(x - 42, H - 112, 84, 9); // alguém de cartola, de costas
      });
    },
  },
  { // ao longe, um raio
    secs: 5.4, fadeIn: 0.6, fadeOut: 0.05, cues: [[1.8, () => { sfx('thunder'); sfx('zap'); }], [3.2, () => { sfx('thunder'); sfx('quake'); }]],
    draw(s, t) {
      const bolt = (at: number, n: number): void => { const k = 1 - span(t, at, at + 0.45); if (t < at || k <= 0) return; let x = s.W / 2 + n * 60, y = -20; const end = s.H - PAN_FOOT + DROP, steps = 13; for (let i = 1; i <= steps; i++) { const nx = i === steps ? s.W / 2 : mixn(s.W / 2 + n * 60, s.W / 2, i / steps) + (rnd(i + n * 20) - 0.5) * 44, ny = mixn(-20, end, i / steps); for (const [w, c] of [[9, '#8a5cff'], [4, '#fff6d0']] as const) { s.g.save(); s.g.globalAlpha = k; s.g.strokeStyle = c; s.g.lineWidth = w; s.g.beginPath(); s.g.moveTo(x, y); s.g.lineTo(nx, ny); s.g.stroke(); s.g.restore(); } x = nx; y = ny; } s.glow(s.W / 2, end, 120, '#ffe06a', k); };
      look(s, s.W / 2, s.H * 0.5, mixn(1, 1.16, ease(t / 5.4)), () => { const mid = 380 - s.W / 2; s.layer('torre_ceu', mid, PAN_H - s.H); s.layer('torre', mid, DROP); bolt(1.8, -1); bolt(3.2, 1); }); if ((t > 1.8 && t < 1.86) || (t > 3.2 && t < 3.27)) s.shake(0.8); s.flash(t > 3.2 ? 0.7 - (t - 3.2) * 2 : t > 1.8 ? 0.5 - (t - 1.8) * 2 : 0, '#d8c8ff');
    },
  },
  eyes('voltaire', 2.1),
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.7, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.4, until: 5, kicker: 'Em breve · Capítulo 5', name: 'A Torre dos Raios', sub: 'Prometeram a ele o oitavo raio.', color: '#ffe06a' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 6, 130 + t * 30, '#5a3aa0', 0.7); for (let i = 0; i < 60; i++) { const q = (t * (0.3 + rnd(i) * 0.4) + rnd(i + 5)) % 1; s.dot(rnd(i + 60) * s.W, s.H - q * s.H, 2 + rnd(i) * 3, i % 2 ? '#ffe06a' : '#b89aff', Math.sin(q * 3.14)); } },
  },
];
/** Do pé da tela até a ponta do para-raios da torre. */
const PAN_FOOT = 385, /** Quanto a torre desce, para o alto caber na tela. */ DROP = 110;
export const CENAS = { abertura: arrival, encontro: meeting, resgate: NIVEA_SHOTS.rescue, chefe: SHIP_SHOTS.awakening, metade: NIVEA_SHOTS.alone, fim: ending } as const satisfies Record<string, readonly Shot[]>;
