import { sfx } from '../audio/sfx.ts';
import { ATLAS, FX, PROPS } from '../render/assets.ts';
import { type Cine, PAN_H, PAN_W, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { ANVIL_SHOTS } from './bigorna-cenas.ts';
import { beam, zoom } from './cripta-cenas.ts';
import { eyes, mageCard } from './mage-card.ts';
import { FIRE, embers, shade } from './mor-cenas.ts';

/** Folhas das cenas do Vulcão: as da chegada, e as que podem vir baixando durante o jogo. */
export const ASH = ['cena_vila_ceu', 'cena_vila', 'cena_vila_lava', 'cena_rio_ceu', 'cena_rio', 'foes', 'posters'] as const;
export const FORGE = ['cena_forja'] as const;

const WINDOWS = ATLAS.windows as [number, number, number, number, number][];
/** Chama solta, no ar. `k` é o tamanho. */
export function flameAt(s: Cine, t: number, x: number, y: number, k: number, alpha = 1): void { const m = FX['flame']; if (!m || k <= 0) return; const { g } = s; g.save(); g.globalAlpha *= alpha; g.translate(Math.round(x), Math.round(y)); g.scale(k, k); g.drawImage(s.assets.fx, m.x + (Math.floor(t * 12) % m.n) * m.w, m.y, m.w, m.h, -m.ax, -m.ay, m.w, m.h); g.restore(); s.glow(x, y - 8 * k, 26 * k, '#ff9a3d', 0.7 * alpha); }
/** A vila vista de longe. `lit(i)` diz quanto a casa `i` está acesa. */
function village(s: Cine, x: number, t: number, lit: (i: number) => number, smoke = false, awake = 1): void {
  const at = Math.round(Math.max(0, Math.min(PAN_W - s.W, x))); s.layer('vila_ceu', x * 0.3); s.layer('vila', x); if (awake > 0) { s.g.save(); s.g.globalAlpha = awake * (0.9 + 0.1 * Math.sin(t * 3)); s.layer('vila_lava', x); s.g.restore(); }
  WINDOWS.forEach(([wx, wy, size, cx, cy], i) => {
    const k = clamp01(lit(i)); if (k <= 0) return; const px = wx - at, py = wy + s.H - PAN_H, { g } = s;
    g.save(); g.globalAlpha = k * (0.85 + 0.15 * Math.sin(t * 7 + i * 3)); g.fillStyle = '#ffb04a'; g.fillRect(px, py, size, size); g.fillStyle = '#ffe6a0'; g.fillRect(px + 2, py + Math.round(size / 2), size - 4, Math.round(size / 2) - 2); g.restore(); s.glow(px + size / 2, py + size / 2, size * 2.4, '#ff8a2a', 0.8 * k);
    if (smoke) for (let n = 0; n < 4; n++) { const q = (t * 0.22 + n / 4 + rnd(i)) % 1; s.dot(cx - at + Math.sin(t + n + i) * 3 + q * 12, cy + s.H - PAN_H - q * 46, 3 + q * 9, '#d8cdd6', 0.45 * (1 - q) * k); }
  });
}
function forge(s: Cine, x: number, t: number, dark = 0): void { s.layer('forja', x); s.glow(s.W * 0.5, s.H * 0.45, s.W * 0.4, '#ff7a2a', 0.35 + 0.08 * Math.sin(t * 5)); if (dark) shade(s, dark); }

const arrival: Shot[] = [
  { // o calor cai do céu, e o vulcão morto acorda
    secs: 8.4, fadeIn: 1.2, fadeOut: 0.3, cues: [[0.4, () => sfx('memory')], [2.6, () => sfx('fire')], [4.3, () => { sfx('boom'); sfx('quake'); }], [5.2, () => sfx('fire')]],
    lines: [[0.8, 'A primeira coisa de que ele abriu mão foi o calor.', 3.9], [4.6, 'Caiu num vulcão morto. E o vulcão acordou rindo.', 8.2]],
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
    lines: [[0.6, 'A cada criança que nascia, ela descia com uma chama nova.', 3.8], [4, 'Uma lareira para a vida inteira.', 7.1]],
    draw(s, t) {
      const x = 90, vx = 470 - Math.min(x, PAN_W - s.W), vy = s.H - PAN_H + 128, at = (i: number): number => 0.8 + rnd(i + 3) * 3.6;
      zoom(s, s.W / 2, s.H * 0.6, mixn(1.05, 1.22, ease(t / 7.4)), () => {
        village(s, x, t, (i) => span(t, at(i) + 0.9, at(i) + 1.4), true); s.glow(vx, vy, 110, '#ff8a2a', 0.7);
        WINDOWS.forEach(([wx, wy, size], i) => { const q = span(t, at(i), at(i) + 1); if (q <= 0 || q >= 1) return; const e = ease(q); flameAt(s, t + i, mixn(vx, wx - Math.min(x, PAN_W - s.W) + size / 2, e), mixn(vy, wy + s.H - PAN_H + size, e) - Math.sin(q * 3.14) * 50, 0.5); });
      });
    },
  },
  { // a Companhia leva as chamas dentro de armaduras
    secs: 8.6, fadeIn: 0.4, fadeOut: 0.4, cues: [[0.4, () => sfx('gate')], [1.6, () => sfx('nova')], [2.6, () => sfx('nova')], [3.8, () => sfx('chain')], [5.4, () => sfx('chain')]],
    lines: [[0.5, '— E os moradores?', 2.1], [2.3, '— Respiram. Só não sentem mais frio.', 4.6], [4.9, '— Nem mais nada. Marche.', 6.8]],
    draw(s, t) {
      village(s, 120, t, (i) => 1 - span(t, 0.8 + rnd(i) * 2.8, 1.1 + rnd(i) * 2.8)); shade(s, 0.3 * span(t, 0.5, 4)); const y = s.H - 34;
      for (let i = 0; i < 6; i++) { const x = s.W * 1.05 - i * 118 + ((t * 26) % 118) * -1 + 60; s.glow(x + 6, y - 50, 46, '#ff8a2a', 0.6); s.foe('ferreiro_walk', t * 7 + i * 2, x, y, { k: 2, flip: true, tint: '#0c070c', tk: 0.35 }); flameAt(s, t + i, x - 6, y - 40, 0.55 + 0.1 * Math.sin(t * 9 + i)); }
      s.foe('capataz_walk', t * 6, s.W * 0.12 - t * 6, y + 14, { k: 2.4, flip: true, tint: '#0c070c', tk: 0.4 }); embers(s, t, 16, 0.6);
    },
  },
  { // dentro de uma casa: a lareira fria, e alguém de olhos abertos
    secs: 5.6, fadeIn: 0.6, fadeOut: 0.6, cues: [[0.4, () => sfx('omen')]],
    lines: [[0.7, 'Nas casas, ninguém dorme. Ninguém acorda.', 5.2]],
    draw(s, t) {
      const { g, W, H } = s, y = H - 70; g.fillStyle = '#0a0c16'; g.fillRect(0, 0, W, H);
      zoom(s, W / 2, H / 2, mixn(1, 1.16, t / 5.6), () => {
        for (let r = 0; r < 12; r++) for (let c = -1; c < W / 44; c++) { g.fillStyle = (r + c) % 3 ? '#121524' : '#161a2c'; g.fillRect(c * 44 + (r % 2) * 22, r * 24, 42, 22); } g.fillStyle = '#080913'; g.fillRect(-40, y, W + 80, 140);
        s.sprite('props', PROPS['forno'], 4, W * 0.32, y + 10, { k: 2.6, tint: '#10162a', tk: 0.55 });
        beam(s, W * 0.7, 26, 130, '#3a5a9a', 0.55); // o luar da janela
        s.sprite('props', PROPS['morador'], 0, W * 0.62, y + 12, { k: 2.4 }); // ninguém pisca
        for (let i = 0; i < 18; i++) { const q = (t * 0.06 + rnd(i)) % 1; s.dot(W * 0.62 + (rnd(i + 5) - 0.5) * 200, q * H, 2, '#8fa8d8', 0.4 * Math.sin(q * 3.14)); }
      });
    },
  },
  {
    secs: 4.4, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.35, () => sfx('versus')], [0.5, () => sfx('fire')]],
    title: { at: 0.35, until: 4.4, kicker: 'Capítulo 3', name: 'O Vulcão', sub: 'Uma vila inteira coube num só peito', color: '#ff9a3d' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 4, 110 + t * 26, '#b8401a', 0.6); s.glow(s.W / 2, s.H, s.W * 0.45, '#ff6a1a', 0.7); embers(s, t + 3, 70); },
  },
  { // a barca encosta
    secs: 7.6, fadeIn: 0.5, fadeOut: 0.4, cues: [[0.4, () => sfx('splash')], [3, () => sfx('memory')]],
    lines: [[0.5, '— Eu levei este vulcão, no dia em que ele morreu.', 3], [3.2, '— E ele voltou.', 4.6], [4.8, '— Alguém o acordou, com um calor que eu conhecia.', 7.4]],
    draw(s, t) { zoom(s, s.W / 2, s.H - 120, 1.35, () => { village(s, 90, t, () => 0); shade(s, 0.12); const x = mixn(s.W * 0.2, s.W * 0.44, ease(span(t, 0, 4))), y = s.H - 46 + Math.sin(t * 2) * 1.5; s.mage('roberson', 'idle', t * 5, x, y, { dir: 2, k: 1.6 }); s.mage('necromante', 'idle', t * 4, x - 34, y - 8, { dir: 2, k: 1.6 }); }); embers(s, t, 20, 0.6); },
  },
];

/** A Ignara dentro da fornalha-mãe, com a porta escancarada. */
function hearth(s: Cine, x: number, y: number, t: number, k: number, hop = 0, inside = true): void {
  s.glow(x, y - 60 * k, 130 * k, '#ff8a2a', 0.8 + 0.12 * Math.sin(t * 8)); s.sprite('props', PROPS['fornalha_mae'], 0, x, y, { k });
  if (inside) s.mage('ignara', 'idle', t * 8, x, y - 5 * k - hop, { dir: 0, k: k * 0.95 }); s.sprite('props', PROPS['fornalha_porta'], inside ? 0 : 1, x, y, { k });
}
const meeting: Shot[] = [
  {
    secs: 10.4, fadeOut: 0.12, cues: [[0.4, () => sfx('fire')], [1.4, () => sfx('charm')], [5, () => sfx('gate')], [7.2, () => sfx('fire')]],
    lines: [[1.2, '— É VOCÊ! Eu ensaiei um discurso para este dia! Esqueci o discurso!', 4.8], [5, '— A porta está aberta.', 6.6], [6.8, '— Ah, sempre esteve! É que, se eu sair, eles esfriam.', 10.2]],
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
const rescue: Shot[] = [
  { // a barca leva as chamas para casa
    secs: 8.4, fadeIn: 0.3, fadeOut: 0.3, cues: [[0.3, () => sfx('fire')], [2.4, () => sfx('splash')], [4.6, () => sfx('charm')]],
    lines: [[0.5, '— As chamas vêm comigo. Hoje ninguém fica na margem.', 3.6], [3.9, '— Leva devagar, que elas enjoam!', 6], [6.2, '— E você vai pela porta, menina.', 8.2]],
    draw(s, t) {
      const y = s.H - 40, go = ease(span(t, 3, 8.4)), bx = mixn(s.W * 0.34, -60, go), by = y + 4 + Math.sin(t * 2.4) * 2; forge(s, 40 + t * 3, t, 0.25); hearth(s, s.W * 0.74, y, t, 1.5, t > 3.9 && t < 5.6 ? Math.abs(Math.sin(t * 9)) * 8 : 0);
      s.mage('roberson', 'idle', t * 5, bx, by, { dir: 2, flip: true, k: 2 });
      for (let i = 0; i < 6; i++) { const k = ease(span(t, 0.4 + i * 0.3, 1.8 + i * 0.3)); flameAt(s, t + i, mixn(s.W * 0.74 + (i - 3) * 26, bx + 12 + i * 11, k), mixn(y - 150, by - 26 - (i % 2) * 9, k) - Math.sin(k * 3.14) * 40, 0.75); }
      embers(s, t, 26);
    },
  },
  {
    secs: 11, fadeIn: 0.12, fadeOut: 0.4, cues: [[0.2, () => { sfx('fire'); sfx('ready'); }], [3.2, () => sfx('love')], [8.4, () => sfx('love')]],
    title: { at: 0.2, until: 2.9, kicker: 'Agora são dois', name: 'Ignara', sub: 'O fogo dela põe o ferro em brasa. E ferro em brasa, na água, racha.', color: '#ff9a3d' },
    lines: [[3.1, '— Nossa, que mão gelada! Posso segurar? Já estou segurando.', 6], [6.2, '— Você faz isso com todo mundo?', 8.2], [8.4, '— Faço! Mas com os outros eu não fico vermelha.', 10.8]],
    draw(s, t) {
      forge(s, 90, t, 0.2); const k = ease(span(t, 0, 0.7)), near = ease(span(t, 2.9, 3.4)), hop = Math.abs(Math.sin(t * 6)) * (t > 3 ? 5 : 0);
      s.poster('necromante', t * 4, mixn(-120, s.W * (0.2 + near * 0.12), k), s.H + 26, { k: 1.1 }); s.poster('ignara', t * 5, mixn(s.W + 120, s.W * (0.8 - near * 0.18), k), s.H + 26 - hop, { k: 1.1, flip: true });
      s.glow(s.W * 0.47, s.H * 0.7, 70 * near, '#ffb04a', near); embers(s, t, 60); if (t > 8.4) for (let i = 0; i < 5; i++) { const q = span(t, 8.4 + i * 0.16, 9.8 + i * 0.16); if (q > 0 && q < 1) flameAt(s, t + i, s.W * 0.62 + (i - 2) * 20, s.H * 0.3 - q * 60, 0.6 * (1 - q)); }
    },
  },
];

/** Ela dá o próprio fogo às chamas presas no peito da Bigorna, rindo, e o cabelo se apaga. */
const COUNT = 6.2, LEAP = 7.4;
const giving: Shot[] = [
  ANVIL_SHOTS.dying,
  {
    secs: 9.6, fadeIn: 0.1, fadeOut: 0.06, cues: [[0.3, () => sfx('fire')], [COUNT, () => sfx('count')], [COUNT + 0.5, () => sfx('count')], [LEAP, () => { sfx('go'); sfx('boom'); }], [LEAP + 0.5, () => sfx('fire')]],
    lines: [[0.4, '— São as chamas da vila! Estão apagando aí dentro!', 2.7], [2.9, '— Se você der o seu fogo, sobra o quê?', 4.8], [4.9, '— Calor é para isso, ué! Três... dois...', LEAP]],
    draw(s, t) {
      const out = t - LEAP, swell = ease(span(t, COUNT - 1, LEAP)), x = s.W * 0.6; forge(s, 60, t, 0.35);
      s.poster('necromante', t * 4, s.W * 0.2, s.H + 40, { k: 1.05, tint: '#1a0906', tk: 0.25 }); s.glow(x, s.H * 0.5, 150 + swell * 130, '#ffb04a', 0.6 + swell * 0.7);
      const gone = clamp01(out / 0.5); s.poster('ignara', t * 6, x, s.H + 26 - Math.abs(Math.sin(t * 7)) * 6 * (out < 0 ? 1 : 0) + (out > 0 ? 6 : 0), { k: 1.2 + swell * 0.05, ...(gone > 0 ? { gray: gone, tint: '#39415c', tk: 0.35 * gone } : {}) });
      if (out > 0) for (let i = 0; i < 150; i++) { const q = out * (0.6 + rnd(i) * 0.6) - rnd(i + 9) * 0.5; if (q <= 0 || q >= 1) continue; const e = ease(q); s.dot(mixn(x + (rnd(i + 3) - 0.5) * 90, s.W * 1.05, e), mixn(s.H * (0.2 + rnd(i + 5) * 0.5), s.H * 0.4, e) - Math.sin(q * 3.14) * 90 * rnd(i + 8), 13 * (1 - q * 0.5), FIRE[i % 3]!, 1.3 - q); }
      if (out > 0 && out < 0.06) s.shake(1); s.flash(out > 0 ? 1 - span(out, 0, 0.6) : 0, '#ffb04a'); embers(s, t, out > 0.8 ? 8 : 40);
    },
  },
  { // sem fogo, e ainda sorrindo
    secs: 9.4, fadeIn: 0.4, fadeOut: 0.4, cues: [[0.3, () => sfx('nova')], [5.2, () => sfx('memory')]],
    lines: [[0.7, '— Viu? Deu certinho! ...Olha só. Que frio engraçado.', 4.2], [4.6, '— Fique acordada.', 5.9], [6.1, '— Desta vez, quem traz o calor sou eu.', 9.1]],
    draw(s, t) {
      const { g } = s, x = s.W * 0.56, y = s.H - 56, near = ease(span(t, 4, 5.6)); zoom(s, x - 20, y - 50, mixn(1.6, 2.1, ease(t / 9.4)), () => {
        forge(s, 90, t, 0.62); s.glow(x, y - 30, 70, '#8fb4e0', 0.6); g.save(); g.globalAlpha = 0.5; g.fillStyle = '#05030a'; g.beginPath(); g.ellipse(x, y + 2, 24, 6, 0, 0, 7); g.fill(); g.restore();
        s.mage('ignara', 'idle', t * 3, x + (t < 4 ? Math.sin(t * 30) * 0.5 : 0), y, { dir: 0, gray: 1, tint: '#39415c', tk: 0.35 }); s.mage('necromante', t > 4 && t < 5.6 ? 'walk' : 'idle', t * 7, mixn(x - 130, x - 64, near), y, { dir: 2 });
        for (let i = 0; i < 9; i++) { const q = (t * 0.25 + rnd(i)) % 1; s.dot(x + (rnd(i + 4) - 0.5) * 30 + q * 8, y - 40 - q * 40, 3 + q * 5, '#8f8898', 0.4 * (1 - q)); }
      });
    },
  },
];

const ending: Shot[] = [
  ANVIL_SHOTS.collapse,
  { // as chamas descem, e a vila volta casa por casa
    secs: 10.4, fadeIn: 0.7, fadeOut: 0.5, cues: [[0.5, () => sfx('fire')], [2.4, () => sfx('bell')], [4.4, () => sfx('bell')], [6.6, () => sfx('bell')]],
    lines: [[0.7, 'Naquela noite, o sino voltou a tocar numa hora qualquer.', 4], [4.3, '— Escuta! Hora do pão!', 6.2], [6.4, 'Uma por uma, as chaminés acreditaram.', 10]],
    draw(s, t) {
      const x = 90, off = Math.min(x, PAN_W - s.W), vx = 470 - off, vy = s.H - PAN_H + 128, at = (i: number): number => 0.6 + (i / WINDOWS.length) * 6;
      zoom(s, s.W / 2, s.H * 0.62, mixn(1.02, 1.2, ease(t / 10.4)), () => {
        village(s, x, t, (i) => span(t, at(i) + 1.1, at(i) + 1.6), true); s.glow(vx, vy, 120, '#ff8a2a', 0.8);
        WINDOWS.forEach(([wx, wy, size], i) => { const q = span(t, at(i), at(i) + 1.2); if (q > 0 && q < 1) { const e = ease(q); flameAt(s, t + i, mixn(vx, wx - off + size / 2, e) + Math.sin(q * 9 + i) * 8, mixn(vy, wy + s.H - PAN_H + size, e) - Math.sin(q * 3.14) * 46, 0.55); } });
        for (let i = 0; i < 3; i++) { const q = (t - 2.4 - i * 2.1) / 2; if (q > 0 && q < 1) { s.g.save(); s.g.globalAlpha = 0.5 * (1 - q); s.g.strokeStyle = '#ffe08a'; s.g.lineWidth = 2; s.g.beginPath(); s.g.arc(s.W * 0.5, s.H * 0.62, 20 + q * 330, 0, 7); s.g.stroke(); s.g.restore(); } }
      });
    },
  },
  { // a pergunta da carta
    secs: 14.6, fadeIn: 0.6, fadeOut: 0.6, cues: [[0.4, () => sfx('fire')], [5.8, () => sfx('memory')], [11.4, () => sfx('love')]],
    lines: [[0.6, '— Continua gelada! Tudo bem, eu tenho de sobra.', 3.4], [4, '— E você? Está com frio?', 6], [7, '— ...Olha só. Ninguém nunca pergunta.', 9.8], [10.4, '— Um pouquinho. Mas já está passando!', 14.2]],
    draw(s, t) {
      const y = s.H - 48, warm = ease(span(t, 9.8, 12.4)), still = span(t, 6, 6.4) * (1 - span(t, 9.8, 10.2)); zoom(s, s.W / 2, y - 60, mixn(1.5, 1.95, ease(t / 14.6)), () => {
        village(s, 60, t, () => 1, true); const nx = s.W / 2 - 17, ix = s.W / 2 + 17 - warm * 6; s.glow(s.W / 2, y - 26, 80 + warm * 50, '#ffb04a', 0.5 + warm * 0.5);
        s.mage('necromante', 'idle', t * 4, nx, y, { dir: 2 }); s.mage('ignara', 'idle', t * mixn(8, 2.5, still), ix, y - (still ? 0 : Math.abs(Math.sin(t * 5)) * 2.5), { dir: 2, flip: true }); s.dot(s.W / 2, y - 17, 5, '#ffd76b', 0.8);
      });
      embers(s, t, 26, 0.7);
    },
  },
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.4, until: 5, place: 'lado', kicker: 'Livre · agora também no x1', name: 'Ignara', sub: '“Esfriou, me chama! Não esfriou, me chama também!”', color: '#ff9a3d' },
    draw(s, t) { forge(s, 60 + t * 4, t, 0.25); beam(s, s.W * 0.3, 80, 160, '#b8401a', 0.7); s.poster('ignara', t * 6, mixn(-120, s.W * 0.28, ease(span(t, 0, 0.7))), s.H + 26 - Math.abs(Math.sin(t * 6)) * 5, { k: 1.2 }); embers(s, t, 60); },
  },
  { // a última brasa cai num lago, e alguém abre os olhos embaixo do gelo
    secs: 4.4, fadeIn: 0.5, fadeOut: 0.1, cues: [[1.8, () => sfx('ice')], [2.4, () => sfx('crystal')]],
    lines: [[0.4, 'Uma brasa caiu longe, num lago que nunca derretia.', 4.2]],
    draw(s, t) { const { g, W, H } = s; g.fillStyle = '#07101f'; g.fillRect(0, 0, W, H); const y = H * 0.68, q = span(t, 0, 1.8); g.fillStyle = '#16304c'; g.fillRect(0, y, W, H - y); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#24486a' : '#3a6a90'; g.globalAlpha = 0.5; g.fillRect(rnd(i) * W, y + rnd(i + 9) * (H - y), 30 + rnd(i + 3) * 90, 2); } g.globalAlpha = 1; if (q < 1) flameAt(s, t, W * 0.5 + Math.sin(t * 4) * 16, mixn(-10, y, q), 0.6); else { const k = span(t, 1.8, 3.4); for (let i = 0; i < 9; i++) { let x = W / 2, yy = y + 8; const a = i * 0.7; for (let n = 0; n < 16 * k; n++) { x += Math.cos(a) * 11 + (rnd(i * 20 + n) - 0.5) * 9; yy += Math.sin(a) * 4; s.dot(x, Math.max(y, yy), 2, '#d8f5fd'); } } s.glow(W / 2, y + 20, 130 * k, '#7fdcff', 0.7); } for (let i = 0; i < 40; i++) { const f = (t * 0.12 + rnd(i)) % 1; s.dot(rnd(i + 4) * W + Math.sin(t + i) * 10, f * y, 2, '#ffffff', 0.6); } },
  },
  eyes('nivea', 2.1),
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.7, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.4, until: 5, kicker: 'Em breve · Capítulo 4', name: 'As Ruínas de Gelo', sub: 'O que ele não quis chorar ficou lá.', color: '#8ccbe6' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 6, 130 + t * 30, '#2f6a94', 0.7); for (let i = 0; i < 90; i++) { const q = (t * (0.12 + rnd(i) * 0.16) + rnd(i + 5)) % 1; s.dot(rnd(i + 60) * s.W + Math.sin(t + i) * 14, q * s.H, 2 + rnd(i) * 3, i % 3 ? '#d8f5fd' : '#ffffff', Math.sin(q * 3.14)); } },
  },
];
export const CENAS = { abertura: arrival, encontro: meeting, resgate: rescue, chefe: ANVIL_SHOTS.awakening, metade: giving, fim: ending } as const satisfies Record<string, readonly Shot[]>;
