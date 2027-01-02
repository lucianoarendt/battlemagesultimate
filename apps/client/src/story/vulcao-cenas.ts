import { sfx } from '../audio/sfx.ts';
import { ATLAS, PROPS } from '../render/assets.ts';
import { type Cine, PAN_H, PAN_W, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { ANVIL_SHOTS } from './bigorna-cenas.ts';
import { beam, zoom } from './cripta-cenas.ts';
import { DEGELO } from './degelo-cenas.ts';
import { flameAt, forge, hearth } from './forja.ts';
import { IGNARA_SHOTS, parting } from './ignara-cenas.ts';
import { eyes, mageCard } from './mage-card.ts';
import { FIRE, embers, shade } from './mor-cenas.ts';

/** Folhas das cenas do Vulcão: as da chegada, e as que podem vir baixando durante o jogo. */
export const ASH = ['cena_vila_ceu', 'cena_vila', 'cena_vila_lava', 'foes', 'atua_necromante', 'atua_roberson'] as const;
export const FORGE = ['cena_forja', 'cena_fuligem_ceu', 'cena_chamines', 'cena_gelo_ceu', 'cena_gelo', 'posters', 'posters_vulcao', 'posters_bigorna', 'atua_ignara'] as const;

const WINDOWS = ATLAS.windows as [number, number, number, number, number][];
/** A vila vista de longe. `lit(i)` diz quanto a casa `i` está acesa. */
function village(s: Cine, x: number, t: number, lit: (i: number) => number, smoke = false, awake = 1): void {
  const at = Math.round(Math.max(0, Math.min(PAN_W - s.W, x))); s.layer('vila_ceu', x * 0.3); s.layer('vila', x); if (awake > 0) { s.g.save(); s.g.globalAlpha = awake * (0.9 + 0.1 * Math.sin(t * 3)); s.layer('vila_lava', x); s.g.restore(); }
  WINDOWS.forEach(([wx, wy, size, cx, cy], i) => {
    const k = clamp01(lit(i)); if (k <= 0) return; const px = wx - at, py = wy + s.H - PAN_H, { g } = s;
    g.save(); g.globalAlpha = k * (0.85 + 0.15 * Math.sin(t * 7 + i * 3)); g.fillStyle = '#ffb04a'; g.fillRect(px, py, size, size); g.fillStyle = '#ffe6a0'; g.fillRect(px + 2, py + Math.round(size / 2), size - 4, Math.round(size / 2) - 2); g.restore(); s.glow(px + size / 2, py + size / 2, size * 2.4, '#ff8a2a', 0.8 * k);
    if (smoke) for (let n = 0; n < 4; n++) { const q = (t * 0.22 + n / 4 + rnd(i)) % 1; s.dot(cx - at + Math.sin(t + n + i) * 3 + q * 12, cy + s.H - PAN_H - q * 46, 3 + q * 9, '#d8cdd6', 0.45 * (1 - q) * k); }
  });
}

const arrival: Shot[] = [
  { // o calor cai do céu, e o vulcão morto acorda
    secs: 8.4, fadeIn: 1.2, fadeOut: 0.3, cues: [[0.4, () => sfx('memory')], [2.6, () => sfx('fire')], [4.3, () => { sfx('boom'); sfx('quake'); }], [5.2, () => sfx('fire')]],
    lines: [[0.8, 'A primeira coisa de que ele abriu mão foi o calor.', 3.9], [4.6, 'Ele caiu num vulcão morto. E o vulcão acordou rindo.', 8.2]],
    draw(s, t) {
      const x = 150, vx = 470 - Math.min(x, PAN_W - s.W), vy = s.H - PAN_H + 128, k = ease(span(t, 1, 4.3)) ** 1.4, up = t - 4.3;
      zoom(s, mixn(s.W / 2, vx, 0.5 * k), mixn(s.H / 2, vy + 70, 0.6 * k), mixn(1, 1.3, k), () => {
        village(s, x, t, () => 0, false, span(up, 0, 1.6)); if (up < 0) shade(s, 0.35); else shade(s, 0.35 * (1 - span(up, 0, 0.8)));
        const fx = mixn(-40, vx, k), fy = mixn(-30, vy, k ** 1.5); if (up < 0) { for (let i = 1; i < 16; i++) { const q = Math.max(0, k - i * 0.014); s.dot(mixn(-40, vx, q), mixn(-30, vy, q ** 1.5), 11 - i * 0.6, FIRE[Math.min(3, Math.floor(i / 4))]!, 1 - i / 17); } s.glow(fx, fy, 70, '#ffb04a', 1); }
        else { for (let i = 0; i < 120; i++) { const q = up * (0.45 + rnd(i) * 0.4) - rnd(i + 7) * 0.8; if (q < 0 || q > 1) continue; const a = -Math.PI / 2 + (rnd(i + 20) - 0.5) * 1.5, v = 170 + rnd(i + 40) * 120; s.dot(vx + Math.cos(a) * v * q, vy + Math.sin(a) * v * q + 230 * q * q, 7 * (1 - q * 0.6), FIRE[i % 3]!, 1 - q); } s.glow(vx, vy, 150 + Math.sin(t * 9) * 12, '#ff8a2a', 1.1); }
      });
      if (up > 0 && up < 0.06) s.shake(1); s.flash(up > 0 ? 1 - span(up, 0, 0.5) : 0, '#ffb04a');
    },
  },
  { // uma chama para cada criança
    secs: 7.4, fadeIn: 0.4, fadeOut: 0.3, cues: [[0.6, () => sfx('charm')], [2, () => sfx('fire')], [3.4, () => sfx('fire')]],
    lines: [[0.6, 'A cada criança que nascia, ela descia com uma chama nova,', 3.8], [4, 'para que ninguém ali soubesse o que é ter frio.', 7.1]],
    draw(s, t) {
      const x = 90, vx = 470 - Math.min(x, PAN_W - s.W), vy = s.H - PAN_H + 128, at = (i: number): number => 0.8 + rnd(i + 3) * 3.6;
      zoom(s, s.W / 2, s.H * 0.6, mixn(1.05, 1.22, ease(t / 7.4)), () => {
        village(s, x, t, (i) => span(t, at(i) + 0.9, at(i) + 1.4), true); s.glow(vx, vy, 110, '#ff8a2a', 0.7);
        WINDOWS.forEach(([wx, wy, size], i) => { const q = span(t, at(i), at(i) + 1); if (q <= 0 || q >= 1) return; const e = ease(q); flameAt(s, t + i, mixn(vx, wx - Math.min(x, PAN_W - s.W) + size / 2, e), mixn(vy, wy + s.H - PAN_H + size, e) - Math.sin(q * 3.14) * 50, 0.5); });
      });
    },
  },
  { // Mensagem: levaram o calor de casa, e com ele o que as pessoas eram umas para as outras. A avó para no meio da história.
    secs: 10.4, fadeIn: 0.5, fadeOut: 0.6, cues: [[0.4, () => sfx('fire')], [2.3, () => sfx('gate')], [3, () => sfx('thud')], [3.7, () => sfx('thud')], [4.4, () => sfx('chain')], [5.2, () => sfx('nova')]],
    lines: [[5.9, 'Sem o fogo, as casas já não dormem nem acordam, e ninguém estranha.', 10.1]],
    draw(s, t) {
      const { g, W, H } = s, y = H - 66, fx = W * 0.4, gx = W * 0.62, cold = ease(span(t, 4.9, 5.7)), warm = 1 - cold, ax = t < 4.6 ? mixn(-150, fx - 74, ease(span(t, 2.5, 3.9))) : mixn(fx - 74, -150, ease(span(t, 5.6, 7.6))), lift = ease(span(t, 4.2, 5));
      zoom(s, mixn(W / 2, gx + 14, ease(span(t, 6.2, 10))), mixn(H / 2, H * 0.56, ease(span(t, 6.2, 10))), mixn(1.02, 1.5, ease(span(t, 5.8, 10.4))), () => {
        for (let r = -2; r < 14; r++) for (let c = -2; c < W / 44 + 1; c++) { const d = clamp01(1 - Math.hypot(c * 44 - fx, r * 24 - y + 60) / (W * 0.6)); g.fillStyle = (r + c) % 3 ? '#121524' : '#161a2c'; g.fillRect(c * 44 + (r % 2) * 22, r * 24, 42, 22); g.globalAlpha = Math.round(d * warm * 8) / 13; g.fillStyle = (r + c) % 3 ? '#8a4a2a' : '#a05a30'; g.fillRect(c * 44 + (r % 2) * 22, r * 24, 42, 22); g.globalAlpha = 1; } g.fillStyle = cold > 0.5 ? '#080913' : '#1c0f0c'; g.fillRect(-60, y, W + 120, 160);
        beam(s, W * 0.76, 26, 130, '#3a5a9a', 0.55 * cold); s.sprite('props', PROPS['forno'], cold > 0.2 ? 4 : Math.floor(t * 6) % 4, fx, y + 10, { k: 2.6, tint: '#10162a', tk: 0.55 * cold }); s.glow(fx, y - 40, 200, '#ff9a3d', warm * (0.7 + 0.08 * Math.sin(t * 8)));
        const story = Math.floor(t * 1.1) % 2 ? 1 : 2; s.sprite('props', PROPS['morador'], cold > 0.35 ? 3 : t > 4.2 ? 2 : story, gx, y + 12, { k: 2.4, tint: '#e8f0ff', tk: 0.25 * Math.sin(cold * 3.14) });
        if (warm > 0) for (let i = 0; i < 9; i++) { const q = (t * 0.22 + i / 9) % 1, a = q * 5 + i; s.dot(gx + 60 + Math.cos(a) * (16 + q * 26), y - 110 - q * 90 + Math.sin(a) * 8, 4, i % 2 ? '#ffd76b' : '#ff9a3d', Math.sin(q * 3.14) * warm * 0.8); } // a história sobe em fagulhas
        if (ax > -149) { const away = t > 5.6; s.foe('ferreiro_walk', (t > 2.5 && t < 3.9) || away ? t * 7 : 0, ax, y + 20, { k: 2.6, flip: away, tint: '#0c070c', tk: 0.35 }); if (t > 4.2) flameAt(s, t, mixn(fx - 4, ax + (away ? -8 : 8), lift), mixn(y - 26, y - 62, lift) - Math.sin(lift * 3.14) * 34, 1.1); }
      });
      if (t > 5 && t < 5.05) s.shake(0.4); embers(s, t, Math.round(14 * warm), 0.5);
    },
  },
  { // casa por casa, a vila se apaga atrás da fila
    secs: 5.6, fadeIn: 0.5, fadeOut: 0.6, cues: [[0.4, () => sfx('nova')], [1.6, () => sfx('chain')], [2.6, () => sfx('nova')], [3.8, () => sfx('chain')]],
    draw(s, t) {
      village(s, 120, t, (i) => 1 - span(t, 0.5 + rnd(i) * 3.4, 0.8 + rnd(i) * 3.4)); shade(s, 0.35 * span(t, 0.5, 4)); const y = s.H - 34;
      for (let i = 0; i < 7; i++) { const x = s.W * 1.05 - i * 118 + ((t * 26) % 118) * -1 + 60; s.glow(x + 6, y - 50, 46, '#ff8a2a', 0.6); s.foe('ferreiro_walk', t * 7 + i * 2, x, y, { k: 2, flip: true, tint: '#0c070c', tk: 0.35 }); flameAt(s, t + i, x - 6, y - 40, 0.55 + 0.1 * Math.sin(t * 9 + i)); }
      s.foe('capataz_walk', t * 6, s.W * 0.12 - t * 6, y + 14, { k: 2.4, flip: true, tint: '#0c070c', tk: 0.4 }); embers(s, t, 16, 0.6);
    },
  },
  {
    secs: 4.4, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.35, () => sfx('versus')], [0.5, () => sfx('fire')]],
    title: { at: 0.35, until: 4.4, kicker: 'Capítulo 3', name: 'O Vulcão', sub: 'Uma vila inteira coube num só peito', color: '#ff9a3d' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 4, 110 + t * 26, '#b8401a', 0.6); s.glow(s.W / 2, s.H, s.W * 0.45, '#ff6a1a', 0.7); embers(s, t + 3, 70); },
  },
  { // a barca encosta
    secs: 8.7, fadeIn: 0.5, fadeOut: 0.4, cues: [[0.4, () => sfx('splash')], [4, () => sfx('memory')]],
    lines: [[0.5, '— Fui eu que levei este vulcão, no dia em que ele morreu.', 3.9, 'roberson'], [4.1, '— E ele voltou.', 5.4, 'necromante'], [5.5, '— Alguém o acordou, com um calor que eu conhecia.', 8.5, 'roberson']],
    draw(s, t) { zoom(s, s.W / 2, s.H - 120, 1.35, () => { village(s, 90, t, () => 0); shade(s, 0.12); const x = mixn(s.W * 0.2, s.W * 0.44, ease(span(t, 0, 4))), y = s.H - 46 + Math.sin(t * 2) * 1.5; s.mage('roberson', 'idle', t * 5, x, y, { dir: 2, k: 1.6 }); s.mage('necromante', 'idle', t * 4, x - 34, y - 8, { dir: 2, k: 1.6 }); }); embers(s, t, 20, 0.6); },
  },
];

const meeting: Shot[] = [
  {
    secs: 10.4, fadeOut: 0.12, cues: [[0.4, () => sfx('fire')], [1.4, () => sfx('charm')], [5, () => sfx('gate')], [7.2, () => sfx('fire')]],
    lines: [[1.2, '— É VOCÊ! Eu ensaiei um discurso para este dia! Esqueci o discurso!', 4.8, 'ignara'], [5, '— A porta está aberta.', 6.6, 'necromante'], [6.8, '— Ah, sempre esteve! É que, se eu sair, eles esfriam.', 10.2, 'ignara']],
    draw(s, t) {
      const x = s.W * 0.62, y = s.H - 40, glee = t > 1.2 && t < 4.6 ? Math.abs(Math.sin(t * 9)) * 9 : 0, quiet = ease(span(t, 8, 9.6));
      zoom(s, mixn(s.W / 2, x, quiet * 0.8), s.H * 0.55, mixn(1, 1.3, ease(t / 10.4)), () => {
        forge(s, 60, t, 0.35); hearth(s, x, y, t, 1.6, glee);
        for (let i = 0; i < 7; i++) { const a = t * 0.6 + i * 0.9; flameAt(s, t + i, x + Math.cos(a) * 128, y - 130 + Math.sin(a) * 36, 0.7 - quiet * 0.15); } // as chamas da vila rondam a dela
        s.mage('necromante', t < 1 ? 'walk' : 'idle', t * 7, mixn(s.W * 0.02, s.W * 0.24, ease(span(t, 0, 1.2))), y + 6, { dir: 2, k: 2 }); s.mage('roberson', 'idle', t * 5, s.W * 0.07, y + 10, { dir: 2, k: 2, tint: '#1a0906', tk: 0.3 });
      });
      embers(s, t, 34);
    },
  },
  ...mageCard('ignara', { kicker: 'O calor de que ele abriu mão', epithet: 'A Chama que Ri', says: 'Você me deu o calor inteiro! Achou mesmo que eu ia guardar só para mim?' }),
];
const ending: Shot[] = [
  ANVIL_SHOTS.collapse,
  { // as chamas descem, e a vila volta casa por casa
    secs: 10.4, fadeIn: 0.7, fadeOut: 0.5, cues: [[0.5, () => sfx('fire')], [2.4, () => sfx('bell')], [4.4, () => sfx('bell')], [6.6, () => sfx('bell')]],
    lines: [[0.7, 'Naquela noite, o sino voltou a tocar numa hora qualquer.', 4], [4.3, '— Escuta! Hora do pão!', 6.2, 'ignara'], [6.4, 'Uma por uma, as chaminés acreditaram.', 10]],
    draw(s, t) {
      const x = 90, off = Math.min(x, PAN_W - s.W), vx = 470 - off, vy = s.H - PAN_H + 128, at = (i: number): number => 0.6 + (i / WINDOWS.length) * 6;
      zoom(s, s.W / 2, s.H * 0.62, mixn(1.02, 1.2, ease(t / 10.4)), () => {
        village(s, x, t, (i) => span(t, at(i) + 1.1, at(i) + 1.6), true); s.glow(vx, vy, 120, '#ff8a2a', 0.8);
        WINDOWS.forEach(([wx, wy, size], i) => { const q = span(t, at(i), at(i) + 1.2); if (q > 0 && q < 1) { const e = ease(q); flameAt(s, t + i, mixn(vx, wx - off + size / 2, e) + Math.sin(q * 9 + i) * 8, mixn(vy, wy + s.H - PAN_H + size, e) - Math.sin(q * 3.14) * 46, 0.55); } });
        for (let i = 0; i < 3; i++) { const q = (t - 2.4 - i * 2.1) / 2; if (q > 0 && q < 1) { s.g.save(); s.g.globalAlpha = 0.5 * (1 - q); s.g.strokeStyle = '#ffe08a'; s.g.lineWidth = 2; s.g.beginPath(); s.g.arc(s.W * 0.5, s.H * 0.62, 20 + q * 330, 0, 7); s.g.stroke(); s.g.restore(); } }
      });
    },
  },
  ...parting(village),
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.4, until: 5, place: 'lado', kicker: 'Livre · agora também no x1', name: 'Ignara', sub: '“Esfriou, me chama! Não esfriou, me chama também!”', color: '#ff9a3d' },
    draw(s, t) { forge(s, 60 + t * 4, t, 0.25); beam(s, s.W * 0.3, 80, 160, '#b8401a', 0.7); s.poster('ignara', t * 6, mixn(-120, s.W * 0.28, ease(span(t, 0, 0.7))), s.H + 26 - Math.abs(Math.sin(t * 6)) * 5, { k: 1.2 }); embers(s, t, 60); },
  },
  ...DEGELO.thaw,
  eyes('nivea', 2.1),
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.7, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.4, until: 5, kicker: 'Em breve · Capítulo 4', name: 'As Ruínas de Gelo', sub: 'O gelo guardava tudo. Até agora.', color: '#8ccbe6' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 6, 130 + t * 30, '#2f6a94', 0.7); for (let i = 0; i < 90; i++) { const q = (t * (0.12 + rnd(i) * 0.16) + rnd(i + 5)) % 1; s.dot(rnd(i + 60) * s.W + Math.sin(t + i) * 14, q * s.H, 2 + rnd(i) * 3, i % 3 ? '#d8f5fd' : '#ffffff', Math.sin(q * 3.14)); } },
  },
];
export const CENAS = { abertura: arrival, encontro: meeting, resgate: IGNARA_SHOTS.rescue, chefe: ANVIL_SHOTS.awakening, metade: IGNARA_SHOTS.giving, fim: ending } as const satisfies Record<string, readonly Shot[]>;
