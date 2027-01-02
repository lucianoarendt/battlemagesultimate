import { sfx } from '../audio/sfx.ts';
import { CHEST, DYN, type DynLimb, type DynLoose, type DynPose, dynIdle, dynRoar, dynStuck } from '../render/dinamo.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { act, camera, person, put, scenery, stage, steps, wash } from './atuar.ts';
import { blast } from './cripta-cenas.ts';
import { shade, shadow, sparks, steam } from './mor-cenas.ts';
import { held, look, prop, shards } from './neve.ts';
import { BLUE, bolt, clap, fade, lights, rain, skyline, stars, summit } from './tempestade.ts';
import { PALM, roof, starry } from './torre-palco.ts';

/** As cenas do Dínamo: a montagem, o apagão, o oitavo raio e a queda. Quem atua é a marionete da luta. */
const away = (x: number, y: number, a = 0): DynLoose => ({ x, y, a });
/** Uma peça que chega ao lugar: vem de (dx, dy), encaixa no instante `at` e dá um tranco. */
function dock(t: number, at: number, dx: number, dy: number, spin: number, d = 0.7): DynLoose { const k = clamp01((t - at + d) / d) ** 2; return t < at - d ? { x: dx, y: dy, a: spin, hide: Math.abs(dy) > 260 } : { x: dx * (1 - k), y: dy * (1 - k) + (t > at ? Math.exp(-(t - at) * 9) * Math.sin((t - at) * 40) * 4 : 0), a: spin * (1 - k) }; }
const JOIN: Readonly<Record<DynLimb, number>> = { carro: 1.2, gerador: 2.1, bobina_e: 2.9, bobina_d: 3.3, escovas: 3.8, cabeca: 4.7, coroa: 5.5 };
const assembly = (t: number): Partial<Record<DynLimb, DynLoose>> => ({ carro: dock(t, JOIN.carro, 520, 0, 0, 1.1), gerador: dock(t, JOIN.gerador, 0, -420, 0.8), bobina_e: dock(t, JOIN.bobina_e, -90, 250, -0.6), bobina_d: dock(t, JOIN.bobina_d, 90, 250, 0.6), escovas: dock(t, JOIN.escovas, 0, 170, 0), cabeca: dock(t, JOIN.cabeca, 0, -380, 0), coroa: dock(t, JOIN.coroa, 0, -300, 0, 0.5) });

const awakening: Shot[] = [
  { // a torre se fecha: os andares giram e encaixam uns nos outros
    secs: 6.4, fadeIn: 0.5, fadeOut: 0.06, cues: [[0.4, () => sfx('quake')], ...[1.2, 2, 2.8, 3.6, 4.4].map((at) => [at, () => { sfx('gate'); sfx('thud'); }] as const), [5.2, () => sfx('fuse')]],
    lines: [[0.6, '— Senhor, eles estão perguntando.', 2.9, 'operario'], [3.2, '— Então mostrem a resposta.', 5.6, 'barao']],
    draw(s, t) {
      const x = s.W / 2; look(s, x, mixn(s.H * 0.62, s.H * 0.42, ease(t / 6.4)), mixn(1.15, 1.02, ease(t / 6.4)), () => {
        skyline(s, 120); rain(s, t, 70);
        for (let i = 0; i < 6; i++) { const at = 1.2 + (4 - i) * 0.8, side = i % 2 ? 1 : -1, k = i === 5 ? 1 : ease(span(t, at - 0.7, at)), y = 20 + i * 62, w = 0.72 + i * 0.07, jolt = t > at && i < 5 ? Math.exp(-(t - at) * 8) * Math.sin((t - at) * 46) * 5 : 0; s.g.save(); s.g.translate(x + side * (1 - k) * 420 + jolt, y); s.g.scale(w, 1); prop(s, 'andar', 0, 0, 50, {}); s.g.restore(); if (i < 5) { sparks(s, x - 90, y + 58, t - at, 16, 130); sparks(s, x + 90, y + 58, t - at, 16, 130); } }
        const up = ease(span(t, 4.4, 6)); for (const q of [-1, 1]) s.glow(x + q * 60, 20 - up * 30, 60 * up, '#6fd0ff', up);
      });
      for (const at of [1.2, 2, 2.8, 3.6, 4.4]) if (t > at && t < at + 0.06) s.shake(0.6);
    },
  },
  { // no topo, a máquina se monta em cima do trilho
    secs: 7.2, fadeIn: 0.05, fadeOut: 0.06, cues: [[0.3, () => sfx('chain')], ...Object.values(JOIN).map((at) => [at, () => { sfx('thud'); sfx('block'); }] as const), [3, () => sfx('zap')], [6, clap]],
    draw(s, t) {
      const x = 470, y = 362, on = span(t, 5.6, 6.6), loose = assembly(t); stage(s, camera(t, [0, [390, 212, 1]], [1.99, [390, 212, 1.04]], [2, [214, 238, 1.7]], [3.4, [240, 236, 1.6]], [4.6, [390, 206, 0.98]], [7.2, [392, 206, 1.04]]), () => {
        roof(s, 0.12); s.glow(x, y - 80, 220, '#6fd0ff', 0.15 + on * 0.4); shadow(s, x, y + 4, 90 * span(t, 0.4, 1.2));
        s.dynamo({ ...DYN, t, spin: on * t * 6, coil: [t > 3.05 ? 0.7 + on * 0.6 : 0, t > 3.45 ? 0.7 + on * 0.6 : 0], core: on, crown: ease(span(t, 5.6, 6.1)), glass: t > 5 ? (rnd(Math.floor(t * 16)) > 0.5 ? 0.9 : 0.15) * span(t, 5, 6) + on * 0.4 : 0, word: '', brush: 0, loose, bob: on * Math.sin(t * 60) }, x, y, { k: 1 });
        for (const [id, at] of Object.entries(JOIN)) { const [dx, dy] = ({ carro: [0, -10], gerador: [0, -40], bobina_e: [-52, -80], bobina_d: [52, -80], escovas: [0, -20], cabeca: [0, -124], coroa: [0, -190] } as const)[id as DynLimb]; sparks(s, x + dx, y + dy, t - at, 22, 150); steam(s, x + dx, y + dy, t - at, 8); }
        const step = span(t, 5.1, 5.6), flinch = t > 2.1 && t < 2.7; person(s, flinch || t > 6 ? 'necro_gesto' : 'necro_lado', flinch ? 2 : t > 6 ? 1 : act(t, [0, [0, 1]], [1.2, 5], [2.7, 3], [4.7, [0, 1]]), 150 - (flinch ? 10 : 0), 362); person(s, t > 5.1 && t < 5.6 ? 'volt_anda' : t > 6 ? 'volt_ponta' : 'volt_lado', t > 5.1 && t < 5.6 ? act(t, [5.1, steps(), 12]) : t > 6 ? 0 : act(t, [0, [0, 1]], [1.2, 3], [2.1, 5], [3, 0], [3.8, 2], [4.7, 0]), mixn(236, 284, step), 374);
      });
      for (const at of Object.values(JOIN)) if (t > at && t < at + 0.05) s.shake(0.45); rain(s, t, 80); s.flash(0.5 * fade(t, 6, 0.4), '#d8c8ff');
    },
  },
  { // o Voltaire escolhe o lugar
    secs: 5.2, fadeIn: 0.1, fadeOut: 0.08, cues: [[1.2, () => sfx('omen')], [3.9, clap]], lines: [[0.4, '— Sete vezes o céu escolheu onde cair,', 2.8, 'voltaire'], [3, 'e hoje quem escolhe sou eu.', 5, 'voltaire']],
    draw(s, t) {
      const x = mixn(300, 380, span(t, 0, 1.5)), y = 366, k = fade(t, 3.9, 0.7); stage(s, camera(t, [0, [320, 238, 1.7]], [1.5, [386, 238, 1.8]], [2.7, [386, 230, 2.1]], [3.3, [392, 212, 1.2]], [5.2, [392, 210, 1.25]]), () => {
        roof(s, 0.3); s.glow(x, y - 40, 110, '#ffe95e', 0.3 + k * 0.6); if (k > 0) { bolt(s, [x + 60, -40], [x + 30, y - 62], k, Math.floor(t * 12), 5); for (let i = 0; i < 6; i++) bolt(s, [x + 28, y - 2], [x + 28 + Math.cos(i * 1.05) * 130, y + Math.sin(i * 1.05) * 20], k, Math.floor(t * 14) + i * 7, 1.6, BLUE); }
        person(s, t < 1.5 ? 'volt_anda' : t < 2.7 ? 'volt_frente' : t < 3.2 ? 'volt_costas' : 'volt_gesto', t < 1.5 ? act(t, [0, steps(), 8]) : t < 2.7 ? act(t, [1.5, 0], [1.8, 3], [2.4, 2]) : t < 3.2 ? 2 : act(t, [3.2, 0], [3.85, 1]), x, y);
      }); rain(s, t, 100); if (k > 0.9) s.shake(0.9); s.flash(k * 0.5, '#fff3a0');
    },
  },
  { // o vidro se acende na cara de quem assiste
    secs: 6.6, fadeIn: 0.05, fadeOut: 0.3, cues: [[0.3, () => sfx('fuse')], [2.7, () => { sfx('judgment'); sfx('growl'); sfx('thunder'); }]],
    title: { at: 3.6, until: 6.4, place: 'baixo', kicker: 'Companhia Caldeira · Divisão das Respostas', name: 'O Dínamo', color: '#ffe95e' },
    draw(s, t) {
      const x = s.W / 2, y = s.H + mixn(150, 96, ease(span(t, 0, 2.6))), ring = t - 2.7, p: DynPose = t < 2.6 ? { ...dynIdle(t, 0), word: t < 1.4 ? 'E VOCÊS?' : '...', typed: t < 1.4 ? t * 1.4 : (t - 1.4) * 2, nod: Math.sin(t) * 0.04 } : dynRoar(t, clamp01(0.3 + ring / 5), 'VOCÊS\nPERDEM.');
      look(s, x, s.H * 0.5, 1 + t * 0.02, () => { summit(s, 60, 0.4); s.glow(x, s.H * 0.3, 260, '#6fd0ff', 0.4 + (ring > 0 ? 0.4 : 0)); s.dynamo(p, x, y, { k: 2 }); if (ring > 0) for (let i = 0; i < 6; i++) bolt(s, [x + (i - 2.5) * 80, -20], [x + (i - 2.5) * 40, s.H * 0.1], fade(ring % 0.7, 0, 0.3), Math.floor(t * 14) + i * 7, 2, BLUE); });
      if (ring > 0 && ring < 1.6) s.shake(0.8 * (1 - ring / 1.6)); rain(s, t, 110); s.flash(ring > 0 ? 0.7 - ring * 1.6 : 0, '#c8f4ff');
    },
  },
];

const blackout: Shot[] = [
  { // a mão no cabo
    secs: 6.6, fadeIn: 0.15, fadeOut: 0.04, cues: [[0.3, () => sfx('fuse')], [1.6, () => sfx('zap')], [3.4, () => { sfx('grab'); sfx('zap'); }], [4.4, () => sfx('thunder')], [6, () => sfx('nova')]],
    lines: [[0.5, '— Esta luz toda era pergunta de alguém.', 3.2, 'voltaire']],
    draw(s, t) {
      const f = t < 3.4 ? 0 : t < 3.8 ? 1 : 2, x = s.W * 0.5, y = s.H * 0.54, reach = ease(span(t, 0.8, 3.4)), grip = span(t, 3.4, 5.6), hx = mixn(-60, x + 20, reach), buzz = grip > 0 && t < 6 ? Math.sin(t * 90) * 2.4 : 0, dying = 1 - span(t, 5.4, 6);
      look(s, x, y, mixn(1, 1.3, ease(t / 6.6)), () => {
        summit(s, 120, 0.62); const cx = x + 44, cable = (): void => { for (const [w, c] of [[36, '#0c0a18'], [28, '#6b2e1a'], [18, '#d98548'], [6, '#ffc488']] as const) { s.g.fillStyle = c; s.g.fillRect(Math.round(cx - w / 2), -60, w, s.H + 120); } for (let i = 0; i < 16; i++) { s.g.fillStyle = '#33150e'; s.g.fillRect(cx - 18, ((i * 30 + t * 14) % (s.H + 60)) - 40, 36, 3); }
          // a luz sai por trás dos dedos, para o punho continuar à vista
          s.glow(cx, y, 120 + grip * 120, '#6fd0ff', (0.5 + grip * 0.6) * dying); if (t < 6) for (let i = 0; i < 4 + grip * 12; i++) { const n = Math.floor(t * 14) + i * 7, yy = grip > 0 ? y + (rnd(n) - 0.5) * 60 : rnd(n) * s.H; bolt(s, [cx, yy], [cx + (rnd(n + 2) - 0.5) * (90 + grip * 260), yy + (rnd(n + 5) - 0.5) * (70 + grip * 160)], 0.9 * dying, n, 1.2 + grip, i % 3 ? BLUE : undefined); }
        };
        held(s, 'mao_voltaire', f, hx + buzz, y + buzz * 0.6, { k: 1 }, cable);
      });
      if (grip > 0 && t < 6) s.shake(0.2 + grip * 0.5); s.flash(0.8 * fade(t, 5.7, 0.4), '#c8f4ff'); if (t > 6) shade(s, 0.9);
    },
  },
  { // a cidade se apaga, da mais longe à mais perto. E então se vê o céu
    secs: 10.4, fadeIn: 0.1, fadeOut: 0.4, cues: [...[1.2, 1.8, 2.4, 3, 3.6].map((at) => [at, () => { sfx('thud'); }] as const), [4.4, () => sfx('nova')], [6, () => sfx('memory')]], lines: [[6.8, '— Mãe... o que são aquelas luzes?', 9.9, 'crianca']],
    draw(s, t) {
      const off = span(t, 1, 3.8) * 1.25, sky = ease(span(t, 4.2, 7)), y = mixn(0, 46, ease(span(t, 4, 9))); skyline(s, 130, 0); if (sky > 0) { s.g.save(); s.g.globalAlpha = sky * 0.75; s.g.fillStyle = '#070a24'; s.g.fillRect(0, 0, s.W, s.H); s.g.restore(); }
      if (sky > 0) { for (let i = 0; i < 90; i++) { const q = i / 90, px = s.W * (0.1 + q * 0.9), py = s.H * (0.52 - q * 0.44) + (rnd(i) - 0.5) * 46; s.glow(px, py, 16 + rnd(i + 3) * 22, i % 3 ? '#4a4a9a' : '#7a5aa8', sky * 0.35); } stars(s, t, sky, s.H * 0.72); }
      s.layer('torre_alto', 60, y); lights(s, 60, y, t, (row) => (row > off - 0.12 ? 1 : 0)); if (sky < 1) rain(s, t, 60, 1 - sky); for (const at of [1.2, 1.8, 2.4, 3, 3.6]) if (t > at && t < at + 0.04) s.shake(0.2);
    },
  },
  { // no escuro, ele começa a procurar
    secs: 5, fadeIn: 0.3, fadeOut: 0.1, cues: [[1, () => sfx('zap')], [2, () => sfx('growl')], [3.4, () => sfx('fuse')]],
    draw(s, t) {
      const x = 490, y = 362, on = t > 1 ? (t < 2 ? (rnd(Math.floor(t * 18)) > 0.55 ? 0.8 : 0) : 0.9) : 0, sweep = Math.sin((t - 2) * 1.5) * 0.7, sneak = span(t, 2.5, 3.9), move = t > 2.5 && t < 3.9; stage(s, camera(t, [0, [370, 210, 1]], [2.2, [360, 214, 1.05]], [4, [290, 232, 1.4]], [5, [284, 234, 1.5]]), () => {
        scenery(s, 'torre_ceu'); starry(s, t); scenery(s, 'torre_topo'); wash(s, '#06041a', 0.6, 'source-over'); s.dynamo({ ...dynIdle(t, 0), glass: on, word: t > 2 ? '?' : '', typed: 1, coil: [0, 0], core: 0.1, broke: 1, nod: sweep * 0.12 }, x, y, { tint: '#070612', tk: 0.5 - on * 0.1 });
        const seen = { tint: '#0a0818', tk: mixn(0.6, 0.2, span(t, 4.3, 4.7) * on) }; person(s, move ? 'necro_anda' : t < 1.1 ? 'necro_lado' : 'necro_gesto', move ? act(t, [2.5, steps(), 7]) : t < 1.1 ? act(t, [0, [0, 1]]) : act(t, [1.1, 2], [3.9, 4]), mixn(120, 176, sneak), 360, seen); person(s, move ? 'volt_anda' : 'volt_lado', move ? act(t, [2.5, steps(), 7]) : act(t, [0, 0], [0.5, 2], [1.1, 5], [1.7, 6], [3.9, 6]), mixn(226, 290, sneak), 370, seen);
        if (on > 0) { const fx = x, fy = y - 162, px = 300 + sweep * 256, { g } = s; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ffe95e'; for (const [w, a] of [[62, 0.1], [40, 0.12]] as const) { g.globalAlpha = a * on; g.beginPath(); g.moveTo(fx - 28, fy); g.lineTo(fx + 28, fy); g.lineTo(px + w, 406); g.lineTo(px - w, 406); g.fill(); } g.restore(); s.glow(fx, fy, 70, '#ffe95e', on); }
      });
    },
  },
];

/** O raio fechado na mão dele, e o Necromante, que acabou de voltar a se mexer. */
function refused(s: Cine, t: number): void {
  const vx = 450, y = 366, f = act(t, [4.4, 2], [5.9, 3], [6.9, 2]), [px, py] = PALM[f as 0], hx = vx + px, hy = y + py; stage(s, camera(t, [4.4, [366, 238, 1.7]], [5.8, [368, 238, 1.75]], [6.2, [424, 240, 2.1]], [7.6, [426, 238, 2.25]]), () => {
    scenery(s, 'torre_ceu'); starry(s, 1); scenery(s, 'torre_topo'); wash(s, '#141030', 0.4); s.glow(hx, hy, 130, '#ffe95e', 0.55); person(s, 'necro_lado', act(t, [4.4, 5], [5.4, 0], [6.6, 2]), mixn(270, 292, span(t, 4.4, 4.8)), 362); person(s, 'volt_linha', f, vx, y); s.dot(hx, hy, 12, '#fff6b0', 1); s.glow(hx, hy, 40, '#fff6b0', 1);
    for (let i = 0; i < 3; i++) { const n = Math.floor(t * 13) + i * 7; bolt(s, [hx, hy], [hx + (rnd(n) - 0.5) * 60, hy + (rnd(n + 3) - 0.5) * 50], 0.8, n, 1); }
  });
}
const eighth: Shot[] = [
  { // o tempo para, e o raio espera no ar
    secs: 10.6, fadeIn: 0.2, fadeOut: 0.12, cues: [[0.5, () => { sfx('judgment'); clap(); }], [1.1, () => sfx('clock')], [2, () => sfx('omen')]], lines: [[2.1, '— Então é você.', 3.8, 'voltaire'], [4, '— Pergunte. Eu já sei qual é.', 6.2, 'raio'], [6.5, '— Aquele que ele enterrou no primeiro duelo... ele morreu mesmo?', 10.4, 'voltaire']],
    draw(s, t) {
      const slow = t < 1.1 ? t : 1.1 + (t - 1.1) * 0.012, x = 340, vx = 450, y = 366, on = span(t, 0.5, 0.6), f = act(t, [0, 0], [8.2, 1], [8.8, 2], [9.7, 3]), palm = PALM[f as 0], end = [t > 8.8 ? vx + palm[0] : x, t > 8.8 ? y + palm[1] : 300] as const; stage(s, camera(t, [0, [340, 208, 0.98]], [1.4, [340, 208, 1]], [2.4, [424, 230, 1.9]], [3.9, [426, 230, 1.95]], [4.6, [348, 226, 1.4]], [6.4, [348, 224, 1.45]], [7.2, [340, 236, 1.5]], [8, [342, 236, 1.5]], [8.9, [420, 242, 1.9]], [10.6, [424, 240, 2.05]]), () => {
        scenery(s, 'torre_ceu'); starry(s, 1); scenery(s, 'torre_topo'); wash(s, '#141030', 0.35); if (on > 0) { s.glow(x, 350, 170, '#fff3a0', on * 0.4); s.glow(end[0], end[1], 90 + Math.sin(t * 3) * 8 + (t > 4 && t < 6.2 ? Math.abs(Math.sin(t * 9)) * 40 : 0), '#ffe95e', on); }
        person(s, 'necro_gesto', t < 0.55 ? 3 : 1, 212, 362); // o tempo parou para ele no meio do passo
        const own = t < 6.7 ? 'volt_frente' : t < 8.1 ? 'volt_lado' : 'volt_linha'; person(s, own, own === 'volt_frente' ? act(t, [0, 0], [0.5, 5], [1.8, 0], [2.2, 2], [3.9, 0], [5, 2], [6, 0]) : own === 'volt_lado' ? act(t, [6.7, 0], [7.4, 2]) : f, vx, y, { flip: own === 'volt_lado' });
        if (on > 0) bolt(s, [x - 30, -60], end, on, 77, 5 + Math.sin(t * 5) * 0.8);
      }); rain(s, slow, 130, 1.4, t > 1.1 ? 0.35 : 1); if (t > 0.5 && t < 0.6) s.shake(1); s.flash(0.9 * fade(t, 0.5, 0.6), '#fff3a0');
    },
  },
  { // a resposta está dentro. Ele fecha os dedos
    secs: 7.6, fadeIn: 0.12, fadeOut: 0.05, cues: [[0.3, () => sfx('memory')], [3.4, () => sfx('grab')], [4.1, () => { sfx('zap'); sfx('thunder'); }]], lines: [[0.8, '— Ele está --', 3.4, 'raio'], [4.5, '— Você não quer saber?', 5.8, 'necromante'], [6, '— Eu quis. E ainda quero.', 7.5, 'voltaire']],
    draw(s, t) {
      if (t > 4.4) { refused(s, t); return; }
      const x = s.W * 0.5, y = s.H * 0.55, f = t < 3.3 ? 0 : t < 3.7 ? 1 : 2, closed = f === 2; look(s, x, y, mixn(1.02, 1.24, ease(t / 7.6)), () => {
        s.g.fillStyle = '#0a0818'; s.g.fillRect(-60, -60, s.W + 120, s.H + 120); stars(s, t * 0.2, 0.7, s.H); const bx = x + (closed ? 4 : -14), by = y + 4; held(s, 'mao_voltaire', f, x - 20, y + Math.sin(t * 1.2) * 2, { k: 1.1 }, () => { s.glow(bx, by, closed ? 90 : 190, '#ffe95e', closed ? 0.8 : 1); if (!closed) bolt(s, [x + 150, -70], [bx, by], 1, 77 + Math.floor(t * 4), 6); else s.dot(bx, by, 34, '#fff6b0', 1); }); if (closed) for (let i = 0; i < 5; i++) { const n = Math.floor(t * 13) + i * 7; bolt(s, [bx, by], [bx + (rnd(n) - 0.5) * 230, by + (rnd(n + 3) - 0.5) * 170], 0.9, n, 1.5); } else for (let i = 0; i < 26; i++) { const q = (t * 0.35 + rnd(i)) % 1, a = rnd(i + 5) * 6.28; s.dot(bx + Math.cos(a) * (1 - q) * 130, by + Math.sin(a) * (1 - q) * 100, 3, '#fff6b0', q); }
      }); if (closed && t < 3.8) s.shake(0.9); s.flash(0.8 * fade(t, 3.7, 0.5), '#fff3a0');
    },
  },
  { // e crava
    secs: 4.6, fadeIn: 0.03, fadeOut: 0.2, cues: [[0.2, () => sfx('blink')], [1, () => { sfx('judgment'); sfx('boom'); sfx('thunder'); sfx('quake'); }], [2.4, () => sfx('crystal')]],
    draw(s, t) {
      const x = 470, y = 366, leap = ease(span(t, 0.3, 1)), hit = t - 1, back = hit > 0 ? ease(span(hit, 0.1, 0.9)) : 0, vx = mixn(mixn(230, x - 40, leap), 256, back), vy = hit > 0 ? mixn(y - 96, y, back) - Math.sin(back * 3.14) * 46 : mixn(y, y - 96, leap) - Math.sin(leap * 3.14) * 70; stage(s, camera(t, [0, [262, 240, 1.7]], [0.3, [262, 240, 1.7]], [1, [440, 182, 1.35]], [1.15, [440, 182, 1.35]], [2, [380, 204, 1]], [4.6, [378, 206, 0.97]]), () => {
        roof(s, 0.3); s.dynamo(hit > 0 ? { ...dynStuck(t), broke: 2, rent: true, spear: span(hit, 0, 0.12), word: '', glass: hit < 1 ? 1.2 : 0.2, ruin: 1 } : { ...dynIdle(t, 0), word: '?', typed: 1, broke: 1, glass: 0.8 }, x, y);
        if (hit < 0) bolt(s, [vx - 40, vy - 100], [vx + 40, vy - 34], 1, Math.floor(t * 20), 4); if (back < 1) put(s, 'volt_gesto', act(t, [0, 2], [0.3, 3]), vx, vy); else person(s, t < 2.7 ? 'volt_gesto' : 'volt_lado', t < 2.7 ? 4 : act(t, [2.7, 5], [3.4, [0, 1]]), vx, vy);
        if (hit > 0) { for (let i = 0; i < 10; i++) { const n = Math.floor(t * 15) + i * 9, a = i * 0.63; bolt(s, [x + CHEST[0], y + CHEST[1]], [x + Math.cos(a) * 240, y - 70 + Math.sin(a) * 170], clamp01(1.2 - hit * 0.7), n, 3); } blast(s, x, y - 72, span(hit, 0, 1), 110); shards(s, x, y - 162, hit - 0.05, 40, 280, 6); }
      }); if (hit > 0 && hit < 0.12) s.shake(1); s.flash(hit > 0 ? 0.95 * (1 - span(hit, 0, 0.7)) : 0, '#fff3a0'); rain(s, t, 80);
    },
  },
];

const FALL: Readonly<Partial<Record<DynLimb, number>>> = { coroa: 1.2, bobina_d: 1.9, bobina_e: 2.4, escovas: 2.9, gerador: 6.6, carro: 7 };
/** A queda. O vidro ainda tenta responder. */
const collapse: Shot = {
  secs: 10.4, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.2, () => sfx('fuse')], ...Object.values(FALL).map((at) => [at, () => { sfx('thud'); sfx('block'); }] as const), [3.6, () => sfx('zap')], [4.6, () => sfx('type')], [5.8, () => { sfx('crystal'); sfx('boom'); }], [7, () => { sfx('boom'); sfx('quake'); }]],
  draw(s, t) {
    const x = s.W * 0.52, y = s.H - 30, near = ease(span(t, 3.1, 4.4)) * (1 - ease(span(t, 7, 7.6))), burst = t - 5.8, L = (id: DynLimb, dx: number, spin: number): DynLoose => { const k = t - (FALL[id] ?? 99); return k <= 0 ? away(0, 0) : { x: dx * Math.min(1.4, k), y: Math.min(id === 'coroa' ? 170 : 60, 330 * k * k), a: spin * Math.min(1, k * 1.4), hide: k > 1.6 && id !== 'carro' }; };
    look(s, x, mixn(s.H * 0.52, y - 162, near), mixn(1.06, 2.5, near), () => {
      summit(s, 80, 0.25 + near * 0.3); if (t < 8.4) s.dynamo({ ...(t < 3 ? dynStuck(t) : DYN), t, bob: t > 6.6 ? (t - 6.6) ** 2 * 60 : Math.sin(t * 40) * (1 - near), nod: 0.12 + (t > 6.4 ? 0.4 : 0), broke: burst > 0 ? 2 : 1, rent: true, spear: 1, core: 0.8 * (1 - span(t, 5, 7)), coil: [0, 0], crown: 0.2, ruin: 1, glass: burst > 0 ? 0 : t < 3.6 ? 0.2 : 1, word: t < 3.6 ? '' : 'ELE\nESTÁ V', typed: (t - 3.9) / 1.4, loose: { coroa: L('coroa', 110, 2.2), bobina_d: L('bobina_d', 80, 1.4), bobina_e: L('bobina_e', -80, -1.4), escovas: L('escovas', 0, 0.3), gerador: L('gerador', -10, 0.5), cabeca: { x: 0, y: t > 6.4 ? Math.min(90, (t - 6.4) ** 2 * 260) : 0, a: t > 6.4 ? Math.min(0.5, (t - 6.4) * 0.8) : 0, hide: t > 7.4 } } }, x, y);
      if (burst > 0 && burst < 1.4) { const k = Math.min(1, burst * 8, (1.4 - burst) * 3); s.glow(x, y - 160, 60, '#ffb060', 0.5 * k); prop(s, 'barao', 0, x, y - 162, { k: 0.4, alpha: k * 0.95 }); } // por um instante, nos cacos, quem estava do outro lado do vidro
      shards(s, x, y - 162, burst, 46, 170, 6); for (const [i, at] of Object.values(FALL).entries()) { sparks(s, x + (i % 2 ? 1 : -1) * 40, y - 70, t - at, 18, 150); steam(s, x + (i % 2 ? 1 : -1) * 30, y - 40, t - at, 10); } blast(s, x, y - 50, span(t, 7, 8.4), 150);
    });
    for (const at of Object.values(FALL)) if (t > at && t < at + 0.05) s.shake(0.5); if (t > 7 && t < 7.1) s.shake(1); s.flash(0.6 * fade(t, 7, 0.4), '#ffe95e'); rain(s, t, 60, 1 - span(t, 7, 9)); if (t > 7) s.souls(t, 20, 0, s.W, s.H, s.H, ['#ffffff', '#ffe95e', '#fff6b0']);
  },
};
export const DYNAMO_SHOTS = { awakening, blackout, eighth, collapse } as const satisfies Record<string, Shot | readonly Shot[]>;
