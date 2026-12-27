import { sfx } from '../audio/sfx.ts';
import { POSTERS } from '../render/assets.ts';
import { CRO, type CroLimb, type CroLoose, type CroPose, SCALES, croRewind, croRoar, croSprung } from '../render/cronometro.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { FLOOR, act, camera, hop, impact, person, put, say, scenery, spark, spring, stage, steps, track, wash } from './atuar.ts';
import { shadow, sparks } from './mor-cenas.ts';
import { poly } from './neve.ts';
import { hands, kitchen, siren, sweep, watch } from './relogio-palco.ts';

/** As cenas do Cronômetro: a montagem com o tempo dos outros, o pêndulo que a Crona quebra, e a queda. Quem atua é a marionete da luta. */
const BX = 500, DIAL = [380, 130] as const, VIOLET = '#b9a6ff', HOURS = [3.2, 9.75, 6.4, 0.6, 7.9, 11.3, 4.5, 1.8, 8.6, 2.2, 10.4, 5.1, 12.5, 7.2];
interface Top { t: number; /** A hora do mostrador de trás; sem ela, os ponteiros já caíram. */ hour?: number; dark?: number; front?: () => void }
/** O alto da torre, com o mostrador atrás e outro no chão. */
function top(s: Cine, o: Top): void { scenery(s, 'relogio_mostrador'); if (o.hour !== undefined) hands(s, DIAL[0], DIAL[1], 104, o.hour, '#1a1030'); s.glow(DIAL[0], DIAL[1], 170, '#ffb070', 0.22); wash(s, '#241a4a', o.dark ?? 0); o.front?.(); }
const boss = (s: Cine, p: CroPose, x = BX, y = FLOOR): void => { shadow(s, x, y + 2, 78); s.chrono(p, x, y, { k: 1, flip: true }); };
/** Uma peça que chega: sai de (dx, dy) girada, encaixa no instante `at` e dá um tranco. */
function dock(t: number, at: number, dx: number, dy: number, a: number, d = 0.7): CroLoose { const k = clamp01((t - at + d) / d) ** 2, kick = t > at ? Math.exp(-(t - at) * 9) * Math.sin((t - at) * 40) * 4 : 0; return { x: dx * (1 - k), y: dy * (1 - k) + kick, a: a * (1 - k), hide: t < at - d }; }
const mirage = (s: Cine, id: string, f: number, x: number, y: number, a: number, flip: boolean): void => { if (a > 0) put(s, id, f, x, y, { tint: VIOLET, tk: 0.72, alpha: a, flip }); };
/** O tubo de voz na parede, por onde o Barão fala. */
function tube(s: Cine, x: number, y: number, on: number): void { const { g } = s; for (const [c, w] of [['#1a1220', 12], ['#7a5528', 8], ['#d8a848', 2]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + 26, -10); g.lineTo(x + 26, y - 12); g.quadraticCurveTo(x + 26, y, x + 10, y); g.stroke(); } poly(s, [[x + 12, y - 7], [x - 10, y - 16], [x - 10, y + 16], [x + 12, y + 7]], '#1a1220'); poly(s, [[x + 11, y - 5], [x - 8, y - 13], [x - 8, y + 13], [x + 11, y + 5]], '#bd8c2c'); s.glow(x - 8, y, 46, '#ff7a3a', on); }

/** O gaveteiro ao pé da parede, onde a Companhia guarda o relógio de quem entra. */
function cabinet(s: Cine, x: number, shake: number): void { const y = FLOOR - 4, d = x + shake; poly(s, [[d - 40, y - 62], [d + 40, y - 62], [d + 40, y], [d - 40, y]], '#1c1018'); poly(s, [[d - 38, y - 60], [d + 38, y - 60], [d + 38, y - 2], [d - 38, y - 2]], '#5c343a'); poly(s, [[d - 42, y - 66], [d + 42, y - 66], [d + 42, y - 60], [d - 42, y - 60]], '#b87e62'); for (const [i, v] of [52, 26].entries()) { poly(s, [[d - 33, y - v - 2], [d + 33, y - v - 2], [d + 33, y - v + 19], [d - 33, y - v + 19]], '#1c1018'); poly(s, [[d - 31 , y - v], [d + 31, y - v], [d + 31, y - v + 17], [d - 31, y - v + 17]], i ? '#6e4038' : '#87524a'); poly(s, [[d - 8, y - v + 7], [d + 8, y - v + 7], [d + 8, y - v + 11], [d - 8, y - v + 11]], '#d8a848'); } }
const JOIN = { pe: 0.7, corpo: 1.5, hora: 2.9, minuto: 3.6, cabeca: 4.6, sirene: 5.3 } as const satisfies Partial<Record<CroLimb, number>>;
const awakening: Shot[] = [
  { // ele conta pelo tubo, e o tubo responde
    secs: 6.4, fadeIn: 0.5, fadeOut: 0.06, cues: [[0.3, () => sfx('clock')], [3.2, () => sfx('swing')], [5.5, () => sfx('block')]], lines: [say(0.7, 'Senhor, soltaram a relojoeira.', 'apontador'), say(3.4, 'E o turno dela?', 'barao')],
    draw(s, t) {
      stage(s, camera(t, [0, [196, 250, 2.5]], [2.9, [200, 250, 2.5]], [3.5, [226, 244, 3.1]], [5.1, [226, 244, 3.1]], [5.9, [150, 300, 2.5]], [6.4, [140, 306, 2.7]]), () => top(s, { t, hour: 17.99, dark: 0.35, front: () => {
        cabinet(s, 128, t > 5.2 ? Math.sin(t * 54) * 1.6 : 0); tube(s, 246, 240, span(t, 3.1, 3.5) * (1 - span(t, 5, 5.5)) * (0.7 + 0.3 * Math.sin(t * 16))); person(s, 'apontador', act(t, [0, 2], [0.6, 3], [2.8, 2], [3.4, 3], [5.3, 3]), 204 - 8 * spring(t, 3.4, 0.4), FLOOR, { flip: t > 5.3, sq: 1 - 0.05 * spark(t, 3.4, 0.4) });
      } }));
    },
  },
  { // a gaveta se abre sozinha
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.4, () => sfx('tick')], [0.9, () => sfx('tock')], [1.6, () => sfx('gate')], ...[2.6, 3, 3.3, 3.6, 3.8].map((at) => [at, () => sfx('block')] as const), [4.3, () => sfx('swing')]], lines: [say(0.3, 'Continua correndo, senhor.', 'apontador')],
    draw(s, t) {
      const open = ease(span(t, 1.5, 2.3)), shut = 1 - span(t, 1.4, 1.5), rattle = shut * (t > 0.4 ? Math.sin(t * 52) * 1.4 : 0); stage(s, [380, 300, 2.2], () => top(s, { t, dark: 0.7 }));
      const { g } = s, k = Math.min(s.W / 640, s.H / 360) * mixn(1, 1.12, ease(t / 6.6)), y = 24 + open * 26; g.save(); g.translate(s.W / 2 + rattle, s.H / 2); g.scale(k, k);
      poly(s, [[-236, -30], [236, -30], [250, 190], [-250, 190]], '#1c1018'); poly(s, [[-230, -24], [230, -24], [244, 190], [-244, 190]], '#5c343a'); poly(s, [[-230, -24], [230, -24], [232, -14], [-232, -14]], '#b87e62'); poly(s, [[-206, 2], [206, 2], [206, 60], [-206, 60]], '#0a0510');
      for (const [i, h] of HOURS.entries()) { // cada tampa salta, e o relógio sai marcando a hora do dono
        const at = 2.6 + i * 0.13, up = span(t, at + 0.5, at + 1.6), x = -174 + (i % 7) * 58, rise = spring(t, at, 0.4) * 34, fy = 26 + Math.floor(i / 7) * 14 - rise - up * up * 330 + (t > 2.3 ? Math.sin(t * 22 + i * 2) * 1.6 : 0); if (open < 0.2 || up >= 1) continue;
        g.save(); g.translate(x + Math.sin(i * 2.3) * up * 90, fy); g.rotate(Math.sin(t * 3 + i) * 0.1 + up * (i % 2 ? 2 : -2)); const lid = clamp01(spring(t, at, 0.3)); g.fillStyle = '#3a2608'; g.beginPath(); g.ellipse(0, -24 * lid, 25, Math.max(2, 25 * Math.abs(1 - lid * 1.5)), 0, 0, 7); g.fill(); g.fillStyle = '#d8a848'; g.beginPath(); g.ellipse(0, -24 * lid, 22, Math.max(1, 22 * Math.abs(1 - lid * 1.5)), 0, 0, 7); g.fill(); if (lid > 0.2) watch(s, 0, 0, 22, h + Math.floor(t * 2) / 60); g.restore();
      }
      poly(s, [[-216, y], [216, y], [226, y + 96], [-226, y + 96]], '#1c1018'); poly(s, [[-211, y + 4], [211, y + 4], [220, y + 91], [-220, y + 91]], '#87524a'); poly(s, [[-211, y + 4], [211, y + 4], [212, y + 11], [-212, y + 11]], '#b87e62'); poly(s, [[-46, y + 36], [46, y + 36], [46, y + 50], [-46, y + 50]], '#1c1018'); poly(s, [[-43, y + 38], [43, y + 38], [43, y + 47], [-43, y + 47]], '#d8a848'); g.restore();
    },
  },
  { // os ponteiros da torre viram braços, e os relógios viram escamas
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.2, () => sfx('quake')], [2.2, () => sfx('block')], ...Object.values(JOIN).map((at) => [at, () => { sfx('thud'); sfx('block'); }] as const), [6, () => sfx('chain')], [6.6, () => sfx('chain')]],
    draw(s, t) {
      const gone = 2.2, coil = track(t, [0.7, 0], [1.4, 0.15], [1.7, 0.02], [2.3, 0.5], [5.4, 0.5], [6, 0.8]), kept = span(t, 6, 7.4) * SCALES, face = span(t, 6.2, 7);
      const p: CroPose = { ...CRO, t, coil, hour: 0.85 + 0.5 * (1 - face), minute: 2.3 - 0.4 * (1 - face), lit: 0, pendulum: 'fora', open: 1, scales: kept, nod: 0.24 * (1 - face), face: [-2.2, 2.2], loose: { pe: dock(t, JOIN.pe, 0, 90, 0, 0.6), mola: { x: 0, y: 0, hide: t < JOIN.pe }, corpo: dock(t, JOIN.corpo, 0, -330, 0.5), porta: dock(t, JOIN.corpo, 0, -330, 0.5), hora: { ...dock(t, JOIN.hora, BX - 50 - DIAL[0], -84, 4.6), hide: t < gone }, minuto: { ...dock(t, JOIN.minuto, BX + 50 - DIAL[0], -84, -3.4, 1.2), hide: t < gone }, cabeca: dock(t, JOIN.cabeca, 0, -260, -0.4), sirene: dock(t, JOIN.sirene, 0, -200, 0, 0.5) } };
      stage(s, camera(t, [0, [480, 262, 1.7]], [1.5, [470, 240, 1.4]], [2.1, [390, 150, 1.7]], [2.7, [410, 160, 1.6]], [3.7, [470, 210, 1.3]], [6, [420, 200, 1.1]], [8.4, [426, 196, 1.16]]), () => top(s, { t, ...(t < gone && { hour: 17.99 + (t > 1.8 ? Math.sin(t * 60) * 0.02 : 0) }), dark: 0.3, front: () => {
        boss(s, p); for (const [i, h] of HOURS.entries()) { const at = 6 + i * 0.1, q = span(t, at - 2.4, at); if (q > 0 && q < 1) { const a = i * 0.9 + t * 2.4, r = 190 * (1 - q * q) + 34; watch(s, BX + Math.cos(a) * r, 220 + Math.sin(a) * r * 0.5, 9, h); } }
        for (const [id, at] of Object.entries(JOIN)) { const [x, y] = ({ pe: [0, -8], corpo: [0, -60], hora: [-50, -130], minuto: [50, -130], cabeca: [0, -150], sirene: [0, -230] } as const)[id as keyof typeof JOIN]; sparks(s, BX + x, FLOOR + y, t - at, 18, 130); }
        person(s, 'necro_lado', act(t, [0, 0], [2.3, 3], [4.8, 0], [6, 5]), 176, FLOOR); person(s, 'crona_lado', act(t, [0, 0], [2.2, 3], [3.7, 5], [4.6, 0], [6.2, 3]), 270 - 12 * spring(t, 3.6, 0.5), FLOOR + 4);
      } })); for (const at of [...Object.values(JOIN), gone]) if (t > at && t < at + 0.05) s.shake(0.4);
    },
  },
  { // o pêndulo dela passa na frente dela
    secs: 7.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.3, () => sfx('memory')], [1.5, () => sfx('swing')], [4.9, () => sfx('grab')], [5.7, () => { sfx('gate'); sfx('thud'); }]], lines: [say(2, 'Esse pêndulo é meu.', 'crona')],
    draw(s, t) {
      const y = track(t, [0.3, 470], [1.6, 300], [2.6, 282], [4, 170], [4.1, 90]), sway = Math.sin(t * 2.6) * 0.16; if (t < 4.2) stage(s, camera(t, [0, [214, 262, 2.6]], [1.4, [220, 258, 2.6]], [4.2, [222, 236, 2.9]]), () => top(s, { t, dark: 0.45, front: () => {
        person(s, 'necro_lado', act(t, [0, 0], [1.8, 2], [3, 3]), 82, FLOOR); s.glow(292, y - 4, 90, VIOLET, 0.9); person(s, t < 1.9 || t > 3.5 ? 'crona_lado' : 'crona_mao', t < 1.9 ? act(t, [0, 0], [1.1, 5]) : t > 3.5 ? 3 : act(t, [1.9, 1], [2.5, 2]), t < 1.9 ? 186 - 14 * spring(t, 1.1, 0.4) : mixn(172, 184, ease(span(t, 1.9, 2.3))), FLOOR + 4, { sq: 1 + 0.03 * spark(t, 1.9, 0.4) }); chain(s, 292, -10, y - 52); lens(s, 292, y - 50, sway, 1);
      } })); else {
        const q = t - 4.2, rise = ease(span(q, 0, 0.8)), shut = ease(span(q, 1.1, 1.5)); stage(s, camera(q, [0, [BX, 246, 2]], [3, [BX, 238, 2.3]]), () => top(s, { t, dark: 0.4, front: () => boss(s, { ...CRO, t, pendulum: 'inteiro', swing: Math.sin(q * 5) * 0.3 * (1 - span(q, 1, 3) * 0.3), open: 1 - shut, lit: 0, nod: 0.24, face: [-2.2, 2.2], hour: 1.35 - shut * 0.5, minute: 1.9 + shut * 0.4, bob: spark(q, 1.5, 0.3) * 3, loose: { pendulo: { x: 0, y: 160 * (1 - rise) } } }) })); if (q > 1.5 && q < 1.55) s.shake(0.5);
      }
    },
  },
  { // o rosto acende por último, e não tem número nenhum
    secs: 6.8, fadeIn: 0.05, fadeOut: 0.3, cues: [[0.9, () => sfx('tick')], [1.5, () => sfx('tock')], [2.1, () => sfx('fuse')], [2.9, () => { siren(); sfx('growl'); }]],
    title: { at: 3.8, until: 6.5, place: 'baixo', kicker: 'Companhia Caldeira · Divisão das Horas', name: 'O Cronômetro', sub: 'Um minuto por vez.', color: '#ffd76b' },
    draw(s, t) {
      const roar = t - 2.9, on = span(t, 2.1, 2.3), base = croRoar(t, clamp01(0.36 + roar / 7)), wake = ease(span(t, 0.8, 1.9)), p: CroPose = roar > 0 ? base : { ...CRO, t, lit: on * 0.9, nod: 0.26 * (1 - wake), face: [mixn(-2.3, -0.9, wake), mixn(2.3, 0.9, wake)], swing: Math.sin(t * 4) * 0.2, coil: 0.7 };
      stage(s, camera(t, [0, [380, 204, 1.9]], [2.8, [380, 198, 2.1]], [3.1, [380, 220, 1]], [6.8, [380, 220, 1.03]]), () => { top(s, { t, dark: 0.55 }); s.glow(380, 200, 260, '#ffb040', on * 0.4); s.chrono(p, 380, 572, { k: 2, flip: true }); }); if (roar > 0 && roar < 1.5) s.shake(0.7 * (1 - roar / 1.5)); s.flash(spark(t, 2.9, 0.4) * 0.5, '#ffd0a0');
    },
  },
];

/** A corrente que iça alguma coisa. */
function chain(s: Cine, x: number, a: number, b: number): void { const { g } = s; for (let y = b - ((b - a) % 9), i = 0; y > a; y -= 9, i++) { g.fillStyle = '#1a1220'; g.fillRect(x - (i % 2 ? 2 : 4), y - 9, i % 2 ? 4 : 8, 10); g.fillStyle = '#8a8698'; g.fillRect(x - (i % 2 ? 1 : 3), y - 8, i % 2 ? 2 : 6, 8); if (i % 2 === 0) { g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 6, 2, 4); } } g.strokeStyle = '#8a8698'; g.lineWidth = 3; g.beginPath(); g.arc(x, b + 1, 5, -1.6, 2.4); g.stroke(); }
/** O pêndulo da Crona, em pontos: `k` 1 no tamanho da luta. `part`: 0 inteiro, 1 só o toco de cima. */
function lens(s: Cine, x: number, y: number, a: number, k: number, part = 0): void { const { g } = s, m = POSTERS['cro_pendulo']; g.save(); g.translate(x, y); g.rotate(a); s.sprite('posters', m, part, 0, 0, { k: k / 2 }); g.restore(); }
/** A metade que fica na mão dela: a haste partida e a lente, que ainda brilha. */
function shard(s: Cine, x: number, y: number, a: number, k: number, lit: number): void { const { g } = s; g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.beginPath(); g.rect(-20, 27, 40, 60); g.clip(); s.sprite('posters', POSTERS['cro_pendulo'], 0, 0, 0, { k: 0.5 }); g.restore(); s.glow(x - Math.sin(a) * 60 * k, y + Math.cos(a) * 60 * k, 40 * k, VIOLET, lit); }
const CX = 380, CY = 470; // o boneco em close, com o peito no meio da tela
const breaking: Shot[] = [
  { // ele puxa os ponteiros de novo
    secs: 3.4, fadeIn: 0.1, fadeOut: 0.04, cues: [[0.2, siren], [0.8, () => sfx('chain')], [1.6, () => sfx('undo')], [2.4, () => sfx('chain')]],
    draw(s, t) { stage(s, camera(t, [0, [430, 214, 1.3]], [3.4, [BX, 190, 1.9]]), () => { top(s, { t, dark: 0.3, front: () => { boss(s, croRewind(t, 0.1 + t * 0.16)); person(s, 'necro_lado', act(t, [0, 5], [1.2, 0]), 176, FLOOR); person(s, 'crona_lado', act(t, [0, 5], [0.9, 3]), 272, FLOOR + 6); } }); sweep(s, span(t, 0.8, 2.4)); }); s.shake(0.25); },
  },
  { // a cozinha, à mesma hora, com quem espera
    secs: 12.6, fadeIn: 0.4, fadeOut: 0.3, cues: [[0.6, () => sfx('tick')], [1.6, () => sfx('tick')], [6.5, () => sfx('grab')], [8.6, () => sfx('block')], [10.8, () => sfx('tick')]],
    lines: [say(1.2, 'Moço, que horas ele volta?', 'dalva'), say(3.8, 'Eu não sei. Posso esperar com você?', 'voltaire'), say(7.2, 'Pode, mas esse prato é dele.', 'dalva')],
    draw(s, t) {
      const move = span(t, 6.9, 8.6), x = track(t, [6.9, 262], [8.5, 440]), f = act(t, [6.4, 1], [6.8, 0], [8.4, 1], [8.7, 2]);
      stage(s, camera(t, [0, [412, 262, 2.8]], [0.9, [412, 262, 2.8]], [2.4, [250, 290, 1.42]], [6.4, [250, 290, 1.46]], [8.6, [290, 290, 1.42]], [10, [290, 290, 1.42]], [12.6, [396, 262, 2.3]]), () => kitchen(s, { t, hour: 21.1, plates: [t < 6.5 ? 1 : -1, 1, t < 8.6 ? 0 : 1], candle: 9, front: () => {
        person(s, 'volt_senta', act(t, [0, [0, 1], 0.8], [2.2, 2], [6.4, 0], [7.2, 2], [9.6, [0, 1], 0.8]), 152, FLOOR + 1); if (t >= 6.4 && t < 9.4) { if (move > 0 && move < 1) person(s, 'dalva_3_leva', act(t, [6.9, steps(6), 8]), x, FLOOR + 12); else person(s, 'dalva_3_poe', f, x, FLOOR + 12); } else person(s, 'dalva_3_reta', 0, t < 6.4 ? 262 : 440, FLOOR + 12, { flip: t < 6.4 ? t > 0.9 : t > 9.9 && t < 11.2 });
      } }));
    },
  },
  { // todas as miragens olham para o mesmo lado
    secs: 6.6, fadeIn: 0.2, fadeOut: 0.06, cues: [[0.3, () => sfx('blink')], [0.7, () => sfx('blink')], [1.1, () => sfx('blink')], [4.6, () => sfx('memory')]], lines: [say(1.5, 'Se eu quebrar o pêndulo, não vejo mais nada daqui para a frente.', 'crona')],
    draw(s, t) {
      stage(s, camera(t, [0, [250, 250, 1.7]], [1.4, [250, 250, 1.75]], [6.6, [270, 246, 2.5]]), () => top(s, { t, dark: 0.4, front: () => {
        boss(s, { ...croRewind(t, 0.3 + Math.sin(t * 2) * 0.02), siren: false }, 560); for (const [i, x] of [130, 202, 352].entries()) { const q = ease(span(t, 0.2 + i * 0.4, 0.7 + i * 0.4)); mirage(s, 'crona_lado', act(t, [0, i % 2], [4.4, 3]), x, FLOOR - 12 + i * 4, q * (0.5 + 0.08 * Math.sin(t * 5 + i)), false); }
        person(s, 'crona_lado', act(t, [0, 0], [1.4, 2], [3.4, 0], [4.4, 3]), 272, FLOOR + 6);
      } }));
    },
  },
  { // mil anos sem ver o que vinha
    secs: 3.6, fadeIn: 0.05, fadeOut: 0.05, lines: [say(0.8, 'Eu nunca vi.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [186, 206, 3.3]], [3.6, [188, 206, 3.4]]), () => top(s, { t, dark: 0.5, front: () => { mirage(s, 'crona_lado', 0, 92, FLOOR - 8, 0.36, false); person(s, 'necro_lado', act(t, [0, 0], [0.7, 5], [2.6, 3]), 180, FLOOR); } })); },
  },
  { // o cartão entra na fresta, e o vidro cede
    secs: 6, fadeIn: 0.05, fadeOut: 0.04, cues: [[0.9, () => sfx('grab')], [1.7, () => sfx('block')], [2.6, () => sfx('block')], [3.6, () => sfx('block')], [4.2, () => { sfx('ice'); sfx('gate'); }]],
    draw(s, t) {
      const q = impact(t, 4.2, 0.14), into = track(t, [0, 170], [1.5, 34], [1.7, 14], [2.4, 14], [2.6, 4], [4.2, -4]), pry = track(q, [2.4, 0], [2.7, 0.1], [3.3, 0.06], [4.1, 0.24], [4.4, 0.1]), open = q < 4.2 ? 0.05 * span(q, 2.6, 4.1) : clamp01(spring(q, 4.2, 0.6)), away = ease(span(q, 4.4, 5)) * 150, shake = t > 2.4 && t < 4.2 ? Math.sin(t * 44) * 1.6 : 0;
      stage(s, camera(t, [0, [340, 250, 1.9]], [2.4, [346, 250, 2.1]], [4.2, [348, 250, 2.3]], [5, [386, 256, 1.8]], [6, [384, 262, 1.95]]), () => {
        top(s, { t, dark: 0.6 }); s.chrono({ ...CRO, t, coil: 0.8, glass: q < 4.2 ? 1 : 2, open, swing: Math.sin(t * 7) * 0.24, bob: shake * 0.5, lit: 0.9 }, CX, CY, { k: 2, flip: true }); const hx = CX + 52 + into + away, hy = 254 + shake; s.g.save(); s.g.translate(2 * CX - hx, hy); s.g.scale(-1, 1); s.g.rotate(-pry);
        put(s, 'mao_crona', 0, 62, 4, { k: 0.8 }); poly(s, [[-8, -20], [62, -20], [62, 20], [-8, 20]], '#1a1220'); poly(s, [[-6, -18], [60, -18], [60, 18], [-6, 18]], '#f0e2bc'); poly(s, [[-6, -18], [60, -18], [60, -10], [-6, -10]], '#2e4a38'); for (const y of [-3, 5]) poly(s, [[0, y], [32, y], [32, y + 2], [0, y + 2]], '#8a7a5a'); s.g.strokeStyle = '#b5241c'; s.g.lineWidth = 2; s.g.strokeRect(12, 6, 30, 9); put(s, 'mao_crona_dedos', 0, 54, 6, { k: 0.8 }); s.g.restore();
        sparks(s, CX - 50, 254, q - 2.6, 14, 90); sparks(s, CX - 30, 250, q - 4.2, 40, 210);
      }); if (t > 4.2 && t < 4.26) s.shake(0.9); s.flash(spark(t, 4.2, 0.3) * 0.4, '#e6dcff');
    },
  },
  { // com as duas mãos
    secs: 6.4, fadeIn: 0.04, fadeOut: 0.06, cues: [[0.7, () => sfx('grab')], [1.2, () => sfx('grab')], [2.2, () => sfx('chain')], [3.6, () => { sfx('ice'); sfx('nova'); }], [4.6, () => sfx('heartfall')]],
    draw(s, t) {
      const at = 3.6, q = impact(t, at, 0.22), broke = q > at, near = [ease(span(t, 0.2, 0.8)), ease(span(t, 0.7, 1.3))], pull = track(q, [1.4, 0], [2.2, 5], [2.5, 3], [3.5, 12], [3.7, 0]), shake = t > 1.6 && !broke ? Math.sin(t * 50) * (0.6 + span(t, 2.4, 3.5) * 1.6) : 0, drop = broke ? ease(span(q, at, at + 1.2)) : 0, ax = CX, ay = 184;
      stage(s, camera(t, [0, [380, 262, 1.8]], [1.4, [380, 258, 2]], [3.5, [380, 256, 2.5]], [3.7, [380, 270, 1.9]], [6.4, [384, 304, 2.2]]), () => {
        top(s, { t, dark: 0.6 }); s.chrono({ ...CRO, t, coil: 0.8, glass: 2, open: 1, pendulum: 'fora', bob: broke ? spark(q, at, 0.6) * 5 : 0, lit: broke ? 0.3 : 0.9 }, CX, CY, { k: 2, flip: true });
        const y1 = 212 + pull * 0.2 - drop * 8, y2 = 252 + pull * 0.4 + drop * 12, x1 = ax + shake - drop * 60, x2 = ax - shake + drop * 42; s.glow(ax, 306, 90, VIOLET, broke ? 0 : 0.9);
        put(s, 'punho_crona', 0, x1 - 170 * (1 - near[0]!), y1 + 2, { k: 0.62, flip: true }); put(s, 'punho_crona', 0, x2 + 170 * (1 - near[1]!), y2 + 2, { k: 0.62 });
        if (broke) { lens(s, ax, ay, Math.sin(q * 6) * 0.2, 2, 1); shard(s, x2, ay + 24 + drop * 12, drop * 0.16, 2, 0.9 * (1 - span(q, 4.6, 6))); } else { const { g } = s; g.save(); g.translate(shake, 0); lens(s, ax, ay, pull * 0.012, 2); g.restore(); }
        put(s, 'punho_crona_dedos', 0, x1 - 170 * (1 - near[0]!), y1 + 2, { k: 0.62, flip: true }); put(s, 'punho_crona_dedos', 0, x2 + 170 * (1 - near[1]!), y2 + 2, { k: 0.62 }); sparks(s, ax, 246, q - at, 60, 240); s.glow(ax, 246, 240 * spark(t, at, 0.7), VIOLET, 1);
      }); if (t > at && t < at + 0.08) s.shake(1); s.flash(spark(t, at + 0.2, 0.5) * 0.7, '#e6dcff');
    },
  },
  { // as miragens olham para ela, e se apagam uma por uma
    secs: 6.2, fadeIn: 0.1, fadeOut: 0.1, cues: [[1, () => sfx('memory')], [2.4, () => sfx('blink')], [3.2, () => sfx('blink')], [4, () => sfx('blink')]],
    draw(s, t) {
      stage(s, camera(t, [0, [270, 246, 1.8]], [2.2, [270, 246, 1.9]], [4.2, [272, 252, 2.4]], [6.2, [272, 252, 2.9]]), () => top(s, { t, dark: 0.4 + 0.2 * span(t, 2.4, 4.2), front: () => {
        boss(s, { ...croSprung(t, 1), glass: 2, pendulum: 'partido', ruin: 0.6 }, 560); for (const [i, x] of [140, 206, 344].entries()) { const out = span(t, 2.4 + i * 0.8, 3.1 + i * 0.8); mirage(s, t < 1 + i * 0.12 ? 'crona_lado' : 'crona_mao', t < 1 + i * 0.12 ? 0 : t < 2.2 + i * 0.8 ? 0 : 1, x, FLOOR - 12 + i * 4 - out * 16, 0.55 * (1 - out), t > 1 + i * 0.12 ? x > 272 : false); if (out > 0 && out < 1) for (let n = 0; n < 12; n++) s.dot(x - 20 + rnd(n + i * 9) * 40, FLOOR - 20 - rnd(n + 30) * 60 - out * 40, 3, VIOLET, 1 - out); }
        const near = act(t, [0, 2], [1.2, 0], [2.4, 5], [4.8, 2]); person(s, 'crona_lado', near, 272, FLOOR + 6, { flip: t > 1.4 && t < 3.9 });
      } }));
    },
  },
  { // e agora ninguém sabe o que vem
    secs: 7, fadeIn: 0.06, fadeOut: 0.12, cues: [[0.5, () => sfx('chain')], [3.6, () => sfx('growl')], [4.4, () => sfx('swing')], [5.8, () => sfx('swing')], [6.4, () => { sfx('thud'); sfx('quake'); }]],
    lines: [say(0.6, 'Eu não sei o que ele vai fazer agora.', 'crona'), say(4, 'Desvie.', 'necromante')],
    draw(s, t) {
      const lift = ease(span(t, 3.2, 4.4)), fall = span(t, 6.1, 6.4) ** 2, dodge = ease(span(t, 5.5, 6.1)), p: CroPose = { ...croRoar(t, clamp01(0.36 + (t - 3) * 0.1)), siren: false, mouth: false, glass: 2, pendulum: 'partido', open: 0.6, ruin: 0.6, coil: mixn(0.1, 0.95, spring(t, 3, 0.8)) * (1 - fall), lit: 0.3 + lift * 0.6, minute: 2.4, lean: mixn(0.13, -0.08, lift) + fall * 0.26 };
      p.hour = mixn(mixn(1.3, -2.1, lift), 0.92, fall); stage(s, camera(t, [0, [234, 244, 2.4]], [3, [240, 240, 2.5]], [3.8, [330, 200, 1.2]], [7, [330, 200, 1.25]]), () => top(s, { t, dark: 0.35, front: () => {
        boss(s, p, 430); person(s, 'necro_lado', act(t, [0, 0], [3.8, 5], [5.4, 0]), 172 - dodge * 86, FLOOR, { up: hop(t, 5.5, 0.6) * 20 }); person(s, dodge > 0 && dodge < 1 ? 'crona_anda' : 'crona_lado', dodge > 0 && dodge < 1 ? act(t, [5.5, steps(), 14]) : act(t, [0, 2], [1, 0], [2.4, 2], [3.4, 3]), 262 - dodge * 84, FLOOR + 6, { up: hop(t, 5.5, 0.6) * 26 }); sparks(s, 312, FLOOR - 14, t - 6.4, 50, 220);
      } })); if (t > 6.4) s.shake(1 - span(t, 6.4, 7)); s.flash(spark(t, 6.4, 0.3) * 0.4, '#ffd0a0');
    },
  },
];

const HEAP = Array.from({ length: 26 }, (_, i) => [BX - 150 + rnd(i + 3) * 300, FLOOR - 4 + rnd(i + 60) * 30, HOURS[i % HOURS.length]!] as const);
const fall: Shot[] = [
  { // sem corda, sem ninguém que a dê
    secs: 8.6, fadeIn: 0.5, fadeOut: 0.6, cues: [[0.6, () => sfx('tick')], [1.6, () => sfx('tock')], [3, () => sfx('tick')], [4.4, () => { sfx('thud'); sfx('quake'); }], [5.2, () => sfx('chain')], [6.8, () => sfx('tick')]],
    draw(s, t) {
      const down = spring(t, 4.2, 0.7), nod = track(t, [0, 0.2], [2.8, 0.26], [3.4, 0.1], [4.2, 0.5]), p: CroPose = { ...croSprung(t, 1), scales: t < 4.4 ? 9 : 0, glass: 2, pendulum: 'partido', open: 1, ruin: 0.7 * (1 - span(t, 5, 8)), coil: 0.3 * (1 - clamp01(down)), nod, lit: 0.34 * (1 - span(t, 3.2, 4.2)) * (rnd(Math.floor(t * 9)) > 0.3 ? 1 : 0.4), hour: mixn(1.2, 1.5, down), minute: mixn(1.9, 1.62, down), lean: 0.1 + 0.05 * down };
      const drop = (i: number): number => t < 4.4 ? 999 : 110 * (1 - span(t, 4.4, 4.75 + (i % 5) * 0.06) ** 2) + hop(t, 4.75 + (i % 5) * 0.06, 0.26) * 9;
      if (t > 4.4) p.loose = { sirene: { x: ease(span(t, 4.4, 5.1)) * -84, y: span(t, 4.4, 5.1) ** 2 * 232 - hop(t, 5.1, 0.3) * 14, a: span(t, 4.4, 5.1) * 2.6 } };
      stage(s, camera(t, [0, [BX, 170, 2]], [2.8, [BX - 6, 178, 2.7]], [4.2, [BX - 90, 224, 1.4]], [6, [BX - 100, 240, 1.34]], [8.6, [BX - 60, 326, 2.2]]), () => top(s, { t, dark: 0.35, front: () => {
        for (const [i, [x, y, h]] of HEAP.entries()) if (y < FLOOR + 8) watch(s, x, y - drop(i), 8, h); boss(s, p); for (const [i, [x, y, h]] of HEAP.entries()) if (y >= FLOOR + 8) watch(s, x, y - drop(i), 9, h + Math.floor(t) / 60);
        person(s, 'necro_lado', act(t, [0, 0], [4.4, 3], [6, 0]), 210, FLOOR); person(s, 'crona_lado', act(t, [0, 0], [4.4, 5], [5.2, 0], [6, 2]), 300, FLOOR + 6); sparks(s, BX, FLOOR - 20, t - 4.4, 30, 160);
      } })); if (t > 4.4 && t < 4.46) s.shake(0.8);
    },
  },
];
export const CHRONO_SHOTS = { awakening, breaking, fall } as const satisfies Record<string, readonly Shot[]>;
