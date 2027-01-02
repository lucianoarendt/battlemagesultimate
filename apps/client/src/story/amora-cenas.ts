import { sfx } from '../audio/sfx.ts';
import { type Cine, type Shot, ease, mixn, rnd, span } from '../ui/cine.ts';
import { FLOOR, act, camera, hop, person, put, say, scenery, spark, spring, stage, steps, track } from './atuar.ts';
import { mageCard } from './mage-card.ts';
import { poly } from './neve.ts';
import { scrap } from './parque-cenas.ts';
import { MIST, WARM, boiler, carousel, close, cottage, envelope, love, sheet, write } from './parque-palco.ts';

/** As cenas da Amora: a casinha do carrossel, as cartas que voltaram para a mesa e a que ela não mostra. */
const HERS = 330, HIS = 560, Y = FLOOR + 4;
const room = (s: Cine): void => { scenery(s, 'parque_casinha'); };
/** Os dois frente a frente na casinha: ele à direita, perto da porta. */
interface Pair { a?: readonly [string, number]; n?: readonly [string, number]; ax?: number; nx?: number; aflip?: boolean; up?: number; bag?: number }
function pair(s: Cine, t: number, o: Pair = {}): void {
  const [a, af] = o.a ?? ['amora_lado', act(t, [0, [0, 1]])], [n, nf] = o.n ?? ['necro_livre', act(t, [0, [1, 0]])], ax = o.ax ?? HERS, up = o.up ?? 0; person(s, n, nf, o.nx ?? HIS, Y, { flip: !n.startsWith('necro_costas') }); person(s, a, af, ax, Y + 6, { flip: o.aflip ?? false, up }); if (o.bag !== undefined) put(s, 'bolsa', o.bag, ax - 12, Y - 56 - up);
}
/** Papel que voa e assenta. */
function papers(s: Cine, t: number, x: number, y: number, n: number, force = 120): void { if (t < 0) return; for (let i = 0; i < n; i++) { const q = Math.min(1, t / (0.9 + rnd(i) * 0.8)), dx = (rnd(i + 5) - 0.5) * 2 * force; put(s, 'papel', (Math.floor(t * 7) + i) % 2, x + dx * ease(q) + Math.sin(q * 9 + i) * 10 * (1 - q), y - Math.sin(q * 3.14) * force * (0.5 + rnd(i + 2) * 0.5) + (y - y) + 60 * q * q, { k: 0.9 }); } }
const tabletop = (s: Cine): void => { poly(s, [[-400, -60], [400, -60], [400, 220], [-400, 220]], '#f6d6e4'); poly(s, [[-400, -60], [400, -60], [400, -54], [-400, -54]], '#ffffff'); for (let i = -6; i < 7; i++) poly(s, [[i * 64, -54], [i * 64 + 3, -54], [i * 92 + 4, 220], [i * 92, 220]], '#e8bcd0', 0.5); };

/** Ele de perto, do peito para cima: `f` é a gola (0 caída, 1 reta) e `look`, para onde olha. A mão dela vem por cima, com `pinch`. */
function his(s: Cine, t: number, f: number, look: number, tug = 0): void { s.g.translate(0, 72); put(s, 'gola', f, 0, 0, { k: 0.9 }); put(s, 'rosto_necro', look, tug, Math.sin(t * 1.8) * 1.4 - 1 + tug * 0.5, { k: 0.9 }); }
function pinch(s: Cine, x: number, y: number): void { put(s, 'mao_amora', 0, x, y, { k: 0.72 }); put(s, 'mao_amora_dedos', 0, x, y, { k: 0.72 }); }
const meeting: Shot[] = [
  { // o carrossel parou. Há uma luz acesa no meio dele
    secs: 7, fadeIn: 0.8, fadeOut: 0.06, cues: [[0.4, () => sfx('love')], [1.6, () => sfx('gate')], [4.8, () => sfx('thud')]],
    draw(s, t) { const go = ease(span(t, 1.2, 5.4)); stage(s, camera(t, [0, [341, 236, 3.2]], [1, [341, 236, 3.2]], [3.6, [400, 230, 1.25]], [7, [412, 262, 1.7]]), () => carousel(s, t, 1, { front: () => { for (let i = 0; i < 9; i++) { const q = (t * 0.2 + i / 9) % 1; love(s, 420 + Math.sin(q * 7 + i) * 30 + q * 80, 300 - q * 130, 4, MIST, Math.sin(q * 3.14) * 0.8); } person(s, go < 1 && go > 0 ? 'necro_vai' : 'necro_costas', go < 1 && go > 0 ? act(t, [0, steps(), 7]) : 0, mixn(560, 416, go), mixn(392, 356, go), { k: mixn(1, 0.82, go) }); } })); },
  },
  { // a mão na maçaneta. Ela para
    secs: 6, fadeIn: 0.06, fadeOut: 0.9, cues: [[1.1, () => sfx('tick')], [4.2, () => sfx('memory')]], lines: [say(2.2, 'Esse cheiro... é de...', 'necromante')],
    draw(s, t) { close(s, [415, 288, 3.4], () => carousel(s, 0, 0.4), 0.66, () => { poly(s, [[-400, -260], [400, -260], [400, 260], [-400, 260]], '#6e4424'); for (let i = -4; i < 5; i++) poly(s, [[i * 84, -260], [i * 84 + 6, -260], [i * 84 + 6, 260], [i * 84, 260]], '#472a16'); poly(s, [[84, -260], [100, -260], [100, 260], [84, 260]], WARM, 0.5 + 0.2 * Math.sin(t * 6)); const { g } = s, turn = 0.16 * spring(t, 1.1, 0.4); s.glow(40, 0, 60, '#ffd66a', 0.3); g.fillStyle = '#2a1230'; g.beginPath(); g.arc(34, 6, 31, 0, 7); g.fill(); g.fillStyle = '#b07820'; g.beginPath(); g.arc(34, 6, 28, 0, 7); g.fill(); g.fillStyle = '#eab840'; g.beginPath(); g.arc(28, 0, 18, 0, 7); g.fill(); put(s, 'luva', 2, mixn(-300, -22, ease(span(t, 0.2, 1))), 14, { k: 1.25, rot: turn }); for (let i = 0; i < 12; i++) { const q = (t * 0.28 + rnd(i)) % 1; love(s, 92 + (rnd(i + 5) - 0.3) * 90 * q, 170 - q * 330, 6 + rnd(i) * 7, MIST, Math.sin(q * 3.14)); } }, '#1a0c14'); },
  },
  { // a palavra
    secs: 3.6, fadeIn: 0.01, fadeOut: 0.5, cues: [[0.5, () => sfx('love')]], title: { at: 0.5, until: 3.3, name: 'Amora', color: '#ff9ec0' },
    draw(s, t) { s.g.fillStyle = '#040309'; s.g.fillRect(0, 0, s.W, s.H); s.glow(s.W / 2, s.H / 2, 150, '#d32f74', 0.35 * ease(span(t, 0.4, 1.6))); },
  },
  { // ela escreve de costas. A cadeira cai
    secs: 9.4, fadeIn: 0.5, fadeOut: 0.06, cues: [[0.6, () => sfx('type')], [1.2, () => sfx('type')], [1.8, () => sfx('type')], [2.6, () => sfx('gate')], [4, () => sfx('boing')], [4.3, () => sfx('thud')]], lines: [say(4.5, 'Você veio! Não olha ainda, que a mesa está uma bagunça!', 'amora')],
    draw(s, t) {
      const upAt = 3.9, up = t > upAt, tidy = track(t, [upAt, HERS], [5.4, HERS], [5.9, 270], [6.9, 270], [7.6, 430], [8.4, 430], [9, 380]), moving = up && ((t > 5.4 && t < 5.9) || (t > 6.9 && t < 7.6) || (t > 8.4 && t < 9)), left = t > 5.4 && t < 6.6 || t > 8.4; stage(s, camera(t, [0, [336, 276, 2.4]], [2.4, [340, 272, 2.3]], [3.8, [430, 240, 1.35]], [9.4, [420, 240, 1.45]]), () => cottage(s, t, {
        door: ease(span(t, 2.6, 3.4)), outside: () => { if (t > 2.6) put(s, 'necro_so', 0, 616, 350, { flip: true }); }, front: () => {
          put(s, 'carta', 0, 420, 303, { k: 0.8 }); if (t > 3.4) person(s, 'necro_so', act(t, [3.4, 0], [6, 4]), 612, Y - 2, { flip: true });
          if (!up) { person(s, 'amora_escreve', act(t, [0, [0, 1, 2, 1], 5], [3, 3]), HERS, FLOOR + 8); put(s, 'pena', 0, HERS + 36, 312 + Math.sin(t * 16) * (t < 3 ? 2 : 0)); put(s, 'cadeira', 0, HERS, FLOOR + 14); }
          else { const fall = span(t, upAt + 0.05, upAt + 0.4); put(s, 'cadeira', fall < 1 ? 0 : 1, HERS - 34 - fall * 26, FLOOR + 14, { rot: fall < 1 ? -fall * 1.4 : 0 }); person(s, moving ? 'amora_anda' : t < 5.4 ? 'amora_corre' : 'amora_lado', moving ? act(t, [0, steps(), 14]) : t < 5.4 ? 0 : act(t, [0, [4, 2], 5]), tidy, FLOOR + 8, { flip: left, up: hop(t, upAt, 0.4) * 30 + hop(t, upAt + 0.5, 0.3) * 14 }); papers(s, t - upAt, HERS, 290, 7, 110); papers(s, t - 6.2, 270, 300, 5, 70); papers(s, t - 7.8, 440, 300, 5, 70); }
        },
      }));
    },
  },
  { // ele não sabe quem ela é
    secs: 3.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.3, () => sfx('tick')]], lines: [say(0.7, 'Quem é você?', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [596, 226, 2.6]], [3.4, [596, 226, 2.75]]), () => cottage(s, t, { door: 1, front: () => person(s, 'necro_so', act(t, [0, 0], [0.6, 4], [2.4, 0]), 600, Y, { flip: true }) })); },
  },
  { // a pena ainda na mão. Uma gota cai no bolo
    secs: 6.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[2.9, () => sfx('splash')], [3, () => sfx('omen')]],
    draw(s, t) {
      if (t < 2.2 || t > 4.4) { stage(s, t < 2.2 ? camera(t, [0, [424, 272, 2.7]], [2.2, [418, 272, 2.8]]) : camera(t, [4.4, [424, 270, 3]], [6.4, [424, 268, 2.8]]), () => cottage(s, t, { ink: t > 3, front: () => { put(s, 'amora_lado', 6, 452, 350, { flip: true }); put(s, 'pena', 0, 452 - 62, 350 - 72 , { rot: -0.3 }); } })); return; }
      close(s, [376, 280, 3], () => room(s), 0.5, () => { const { g } = s, q = span(t, 2.4, 2.9) ** 2, hit = t > 2.9; g.translate(0, 26); put(s, 'bolo', hit ? 1 : 0, 0, 50, { k: 2.2, sq: 1 - 0.05 * spark(t, 2.9, 0.4) }); put(s, 'pena', 0, 52, -96, { k: 2.6, rot: 0.6 }); if (!hit) { g.fillStyle = '#0b080d'; g.beginPath(); g.arc(36, mixn(-92, -46, q), 6, 0, 7); g.fill(); } else for (let i = 0; i < 6; i++) { const k = span(t, 2.9, 3.3); if (k < 1) s.dot(36 + (i - 2.5) * 9 * k, -48 - Math.sin(k * 3.14) * 16, 4, '#0b080d'); } });
    },
  },
  { // e ela sorri
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.3, () => sfx('love')], [3.6, () => sfx('thud')]], lines: [say(0.4, 'Ah, ninguém importante! A sua gola está torta, posso?', 'amora')],
    draw(s, t) { const go = ease(span(t, 3.2, 4.6)), x = mixn(HERS + 50, HIS - 84, go); stage(s, camera(t, [0, [430, 250, 1.9]], [3, [440, 250, 1.95]], [5, [520, 236, 2.2]], [6.6, [520, 234, 2.3]]), () => cottage(s, t, { ink: true, front: () => { put(s, 'carta', 0, 420, 303, { k: 0.8 }); pair(s, t, { ax: x, a: go > 0 && go < 1 ? ['amora_anda', act(t, [0, steps(), 11])] : t < 3.2 ? ['amora_frente', act(t, [0, 6], [0.9, 0], [2, 3])] : ['amora_lado', act(t, [4.6, 3], [5.2, 5])], n: ['necro_livre', act(t, [0, 0], [4.8, 2])] }); } })); },
  },
  { // uma mão na gola; a outra esconde a carta
    secs: 8, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.8, () => sfx('grab')], [1.6, () => sfx('swing')], [4.6, () => sfx('swing')]],
    draw(s, t) {
      if (t < 3.4) { close(s, [560, 230, 2.6], () => room(s), 0.45, () => { // ela pega a ponta caída, levanta, e ele acompanha a mão com o olho
        const fix = t > 1.5, k = spring(t, 1.5, 0.4), come = spring(t, 0.3, 0.6); his(s, t, fix ? 1 : 0, act(t, [0, 0], [0.6, 1], [2.2, 2], [2.32, 1], [2.9, 0]), fix ? 3 * Math.exp(-(t - 1.5) * 5) : 0);
        pinch(s, fix ? mixn(250, 222, k) : mixn(520, 250, come), fix ? mixn(40, -92, k) : 40);
      }); return; }
      close(s, [376, 280, 3], () => room(s), 0.5, () => { tabletop(s); const q = ease(span(t, 4.2, 5.4)), x = mixn(190, 40, q), hand = t > 5.8 ? mixn(0, 260, ease(span(t, 5.8, 6.8))) : 0; s.g.save(); s.g.translate(x, 74); s.g.rotate(0.05); s.g.scale(0.62, 0.62); envelope(s, 78, 50, false); write(s, 'Amora', 0, 4, 34, '#7a2048', 0.12); s.g.restore(); put(s, 'bolo', 1, -20, 60, { k: 2.3 }); if (t > 3.6) for (const part of ['mao_amora', 'mao_amora_dedos']) put(s, part, 0, mixn(400, x + 78, ease(span(t, 3.6, 4.2))) + hand, 78, { k: 0.9 }); s.glow(-230, -60, 170, WARM, 0.5); });
    },
  },
  { // duas xícaras
    secs: 9.8, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.4, () => sfx('block')], [5, () => sfx('love')]], lines: [say(1, 'Você estava esperando alguém.', 'necromante'), say(4, 'Estava. Mas senta, que você andou muito e está com cara de quem não comeu.', 'amora')],
    draw(s, t) { stage(s, camera(t, [0, [300, 282, 3.6]], [0.5, [300, 282, 3.6]], [2.2, [452, 282, 3.6]], [3.4, [452, 282, 3.6]], [3.4, [470, 246, 2]], [9.8, [470, 246, 2.2]]), () => cottage(s, t, { ink: true, front: () => { if (t > 3.4) pair(s, t, { ax: track(t, [0, HIS - 84], [6, HIS - 84], [6.8, HIS - 120]), a: ['amora_lado', act(t, [3.4, 2], [4.4, 0], [5.2, 4], [6, 1], [7.4, 3])], n: ['necro_livre', act(t, [0, 2], [4.6, 0], [7.4, 2])] }); } })); },
  },
  ...mageCard('amora', { kicker: 'A Maga do Amor', epithet: 'Ela pôs a mesa para dois', says: '— Você comeu? Dormiu? Está faltando um botão no seu casaco.', calm: true }),
  { // o correio
    secs: 8.4, fadeIn: 0.3, fadeOut: 0.12, cues: [[0.4, () => sfx('block')], [0.8, () => sfx('block')], [1.6, () => sfx('gate')], [6.9, () => sfx('alarm')]], lines: [say(1.8, 'Correio! Tem carta hoje?', 'guarda')],
    draw(s, t) {
      const blow = t > 6.6, saw = t > 4; stage(s, camera(t, [0, [540, 236, 1.6]], [3.6, [560, 236, 1.75]], [4.2, [616, 212, 2.7]], [6.4, [616, 208, 3.4]], [8.4, [616, 208, 3.7]]), () => cottage(s, t, { ink: true, door: ease(span(t, 1.4, 2)), outside: () => { if (t > 1.4) { s.glow(612, 200, 60, MIST, 0.4); put(s, 'guarda_cena', act(t, [0, 0], [2.4, 6], [4.6, 0], [6, 5]), 618, 346, { flip: true }); } }, front: () => { if (!saw) pair(s, t, { ax: 400, nx: 500, a: ['amora_lado', act(t, [0, 3], [2, 4])], n: ['necro_livre', act(t, [0, 0], [1, 6])] }); else if (blow) for (let i = 0; i < 3; i++) { const q = (t * 2.4 + i / 3) % 1; s.g.save(); s.g.strokeStyle = '#ffffff'; s.g.globalAlpha = 1 - q; s.g.lineWidth = 2; s.g.beginPath(); s.g.arc(588, 206, 6 + q * 34, 2.2, 4.1); s.g.stroke(); s.g.restore(); } } })); if (blow && t < 7.2) s.shake(0.25);
    },
  },
];

const rescue: Shot[] = [
  { // ela recolhe os papéis depressa, para não pensar
    secs: 8.8, fadeIn: 0.6, fadeOut: 0.06, cues: [[0.6, () => sfx('leaves')], [2.4, () => sfx('leaves')], [4.2, () => sfx('leaves')]], lines: [say(0.6, 'Eles nunca foram assim! São eles que levam as minhas cartas todo dia.', 'amora'), say(5.8, 'Levam para quem?', 'necromante')],
    draw(s, t) { const x = track(t, [0, 250], [1.4, 250], [2.1, 330], [3.4, 330], [4.1, 400]), moving = (t > 1.4 && t < 2.1) || (t > 3.4 && t < 4.1), reads = t < 1.4 || (t > 2.7 && t < 3.4) ? 4 : 6; stage(s, camera(t, [0, [360, 262, 1.7]], [5, [400, 258, 1.75]], [5.8, [480, 246, 1.8]], [8.8, [480, 246, 1.9]]), () => cottage(s, t, { ink: true, front: () => { put(s, 'cadeira', 1, 208, FLOOR + 14); pair(s, t, { ax: x, a: moving ? ['amora_anda', act(t, [0, steps(), 13])] : ['amora_lado', t < 5.6 ? reads : act(t, [5.6, 2], [7, 0])], n: ['necro_livre', act(t, [0, 0], [3, 2], [5.6, 0])] }); if (t < 5.6) put(s, 'papel', Math.floor(t * 4) % 2, x + (moving ? 40 : reads === 4 ? 66 : 58), Y - (moving ? 36 : reads === 4 ? 56 : 64)); } })); },
  },
  { // ele repete a frase que o frasco falou
    secs: 11.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[5.2, () => sfx('memory')], [9.8, () => sfx('leaves')]], lines: [say(0.4, 'Para um amigo. Ele não responde, mas é porque é ocupado.', 'amora'), say(4.9, '“Hoje eu pus duas xícaras na mesa, porque achei que era hoje.”', 'necromante')],
    draw(s, t) { const drop = t > 9.6; stage(s, camera(t, [0, [400, 262, 2.6]], [4.6, [402, 262, 2.7]], [4.9, [560, 226, 2.4]], [8.8, [560, 226, 2.6]], [9.2, [404, 264, 2.8]], [11.4, [404, 264, 3]]), () => cottage(s, t, { ink: true, front: () => { pair(s, t, { ax: 404, a: t < 9 ? ['amora_folha', act(t, [0, [0, 1]], [2.8, 3], [4.2, 0])] : ['amora_frente', act(t, [9, 2], [9.8, 5])], n: ['necro_livre', act(t, [0, 0], [4.6, 2], [7.6, 0])] }); if (drop) papers(s, t - 9.6, 414, 308, 6, 44); } })); },
  },
  { // o frasco, a carta, a conta
    secs: 9.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.3, () => sfx('omen')], [7.2, () => sfx('block')]], lines: [say(0.4, 'Onde você leu isso?', 'amora'), say(2.7, 'Saiu de um frasco. Eles fervem as suas cartas e vendem o cheiro na cidade.', 'necromante')],
    draw(s, t) {
      if (t < 6.8) { stage(s, camera(t, [0, [404, 262, 2.4]], [2.4, [410, 258, 2.3]], [2.8, [490, 242, 1.9]], [6.8, [486, 242, 2.05]]), () => cottage(s, t, { ink: true, front: () => pair(s, t, { ax: 404, a: ['amora_lado', act(t, [0, 3], [4.6, 7])], n: ['necro_livre', act(t, [0, 0], [3.4, 2], [5.4, 3])] }) })); return; }
      close(s, [376, 280, 3], () => room(s), 0.5, () => { tabletop(s); const q = ease(span(t, 6.9, 7.4)), out = ease(span(t, 7.9, 8.7)) * 330; put(s, 'luva', 3, -40 - out, mixn(-110, 62, q), { k: 0.95 }); s.g.save(); s.g.translate(20, mixn(-120, 50, q)); s.g.rotate(-0.1); scrap(s, 1.3); s.g.restore(); put(s, 'luva_dedos', 0, -40 - out, mixn(-110, 62, q), { k: 0.95 }); put(s, 'xicarinha', 0, 220, 60, { k: 2.2 }); });
    },
  },
  { // uma hora
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[5.6, () => sfx('tick')]], lines: [say(0.4, 'E as pessoas ficam melhores?', 'amora'), say(3.2, 'Por uma hora, e depois ficam piores.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [410, 264, 2.7]], [2.9, [412, 264, 2.8]], [3.2, [500, 240, 1.9]], [5.8, [500, 240, 1.95]], [6.2, [430, 280, 3.4]], [8.4, [430, 282, 3.6]]), () => cottage(s, t, { ink: true, front: () => { const pen = t > 5.8; pair(s, t, { ax: 404, a: ['amora_lado', act(t, [0, 3], [3.8, 2], [5.8, 6])], n: ['necro_livre', act(t, [0, 0], [3, 2], [5, 0])] }); if (pen) put(s, 'pena', 0, 404 + 62, Y - 68, { rot: 0.3 + 0.06 * Math.sin(t * 9) }); } })); },
  },
  { // o maço, entre as duas xícaras
    secs: 8, fadeIn: 0.06, fadeOut: 0.06, cues: [[1.6, () => sfx('block')]], lines: [say(2.4, 'Estas você deixou para mim. Depois delas, não chegou mais nenhuma.', 'necromante')],
    draw(s, t) { close(s, [376, 280, 3], () => room(s), 0.5, () => { const k = track(t, [0, 0.9], [2, 0.92], [8, 1.1]); s.g.scale(k, k); tabletop(s); const q = ease(span(t, 0.4, 1.6)), out = ease(span(t, 2.2, 3.2)) * 380, y = mixn(-190, 36, q); put(s, 'xicarinha', 0, -210, 76, { k: 2.4 }); put(s, 'xicarinha', 0, 210, 76, { k: 2.4 }); put(s, 'luva', 3, -76 - out, y + 20, { k: 1 }); put(s, 'maco_perto', 0, 10, y + 14, { k: 0.72 }); put(s, 'luva_dedos', 0, -76 - out, y + 20, { k: 1 }); s.glow(0, 20, 220 * span(t, 1.6, 3), WARM, 0.35); }); },
  },
  { // você guardou
    secs: 9, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.5, () => sfx('love')]], lines: [say(1.4, 'Você guardou.', 'amora'), say(4.6, 'Eu não sei quem é você, mas conheço esta letra.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [404, 262, 3]], [4.2, [404, 260, 3.3]], [4.6, [520, 232, 2.2]], [9, [510, 232, 2.35]]), () => cottage(s, t, { ink: true, front: () => { put(s, 'maco', 0, 446, 302, { k: 0.7 }); pair(s, t, { ax: 396, a: t < 4.2 ? ['amora_frente', act(t, [0, 2], [1.2, 4], [3.2, 5])] : ['amora_lado', act(t, [4.2, 0], [7.4, 2])], n: ['necro_livre', act(t, [0, 0], [4.8, 2], [6.8, 0])] }); } })); },
  },
  { // a outra carta, gasta de tanto ser aberta
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.4, () => sfx('leaves')], [1, () => sfx('leaves')], [5.2, () => sfx('omen')]], lines: [say(5, 'Então esta aqui não é sua.', 'amora')],
    draw(s, t) {
      const open = spring(t, 0.7, 0.6); close(s, [404, 240, 2.8], () => room(s), 0.6, () => { const { g } = s, k = track(t, [0, 0.94], [8.4, 1.1]); g.scale(k, k); g.translate(0, 60 * (1 - spring(t, 0, 0.5)) - 14); g.rotate(-0.03 + 0.012 * Math.sin(t * 7) * span(t, 5, 6)); put(s, 'mao_amora', 0, 196, 66, { k: 0.95 }); g.save(); g.scale(1, Math.max(0.33, open)); sheet(s, 206, 96, 2); if (open > 0.8) { write(s, 'Espere por mim', 0, -28, 46, '#1c1230', 0); write(s, 'no Parque.', 0, 26, 46, '#1c1230', 0); g.strokeStyle = '#1c1230'; g.lineWidth = 2; g.beginPath(); g.moveTo(-112, 56); g.bezierCurveTo(-40, 74, 40, 40, 116, 58); g.stroke(); } g.restore(); put(s, 'mao_amora_dedos', 0, 196, 66, { k: 0.95 }); });
    },
  },
  { // a letra dele
    secs: 11, fadeIn: 0.06, fadeOut: 0.06, cues: [[3, () => sfx('love')], [6.6, () => sfx('tick')]], lines: [say(0.4, 'A minha letra é horrível.', 'necromante'), say(3, 'Eu sei! Eu achei bonita demais.', 'amora'), say(7, 'E veio assim mesmo?', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [556, 226, 2.5]], [2.7, [556, 226, 2.6]], [3, [420, 258, 2.5]], [6.4, [420, 258, 2.6]], [6.8, [486, 242, 1.8]], [11, [486, 242, 2]]), () => cottage(s, t, { ink: true, front: () => pair(s, t, { ax: 404, a: t < 6.6 ? ['amora_folha', act(t, [0, 0], [3, 2], [4.8, 5])] : ['amora_lado', act(t, [6.6, 0], [8.6, 2])], n: ['necro_livre', act(t, [0, 0], [0.8, 2], [6.8, 0])] }) })); },
  },
  { // a gola já estava reta
    secs: 8.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[1, () => sfx('grab')], [5.4, () => sfx('swing')]],
    draw(s, t) {
      if (t > 1.6 && t < 5) { close(s, [560, 230, 2.6], () => room(s), 0.45, () => {
        const pat = Math.abs(Math.sin((t - 1.6) * 3.4)) * 8 * (1 - span(t, 3.4, 4)), slip = 34 * ease(span(t, 4.2, 5)); his(s, t, 1, act(t, [0, 1], [2.6, 2], [2.72, 1], [3.9, 0], [4.5, 1]), pat * 0.12); pinch(s, 222, -92 + pat + slip);
      }); return; }
      stage(s, camera(t, [0, [510, 240, 2]], [5, [510, 240, 2.1]], [8.2, [510, 240, 2.3]]), () => cottage(s, t, { ink: true, front: () => pair(s, t, { ax: track(t, [0, 420], [0.8, HIS - 84]), a: t < 0.8 ? ['amora_anda', act(t, [0, steps(), 11])] : ['amora_lado', act(t, [0.8, 5], [5.8, 6], [6.8, 2])], n: ['necro_livre', act(t, [0, 0], [5, 2])] }) }));
    },
  },
  { // a porta sem tranca
    secs: 13, fadeIn: 0.06, fadeOut: 0.06, cues: [[2.6, () => sfx('gate')], [9, () => sfx('love')]], lines: [say(3.8, 'Esta porta não tem tranca. Por que você não foi embora?', 'necromante'), say(9, 'É que, se eu saísse, você podia chegar.', 'amora')],
    draw(s, t) {
      if (t > 1.5 && t < 3.6) { close(s, [600, 220, 2.8], () => room(s), 0.5, () => { const q = ease(span(t, 2.5, 3.5)), e = mixn(190, 60, q); s.g.fillStyle = '#1a1238'; s.g.fillRect(-400, -260, 800, 520); s.glow(300, 0, 200, '#6a4aa8', 0.5); poly(s, [[-400, -260], [e, -260 + q * 30], [e, 260 - q * 30], [-400, 260]], '#84483e'); for (let i = 0; i < 6; i++) poly(s, [[-400 + i * 104, -260], [-394 + i * 104, -260], [-394 + i * 104, 260], [-400 + i * 104, 260]], '#52282c', i * 104 - 394 < e ? 1 : 0); poly(s, [[e - 12, -260], [e, -256], [e, 256], [e - 12, 260]], '#b47456'); put(s, 'luva', 1, mixn(-220, e - 110, ease(span(t, 1.5, 2.3))), 20, { k: 1.15 }); }); return; }
      const nx = track(t, [0, HIS], [1.2, 540]); stage(s, camera(t, [0, [520, 236, 1.8]], [1.5, [560, 236, 1.9]], [3.6, [560, 232, 2]], [8.4, [540, 234, 2]], [8.9, [420, 262, 2.8]], [13, [420, 262, 3.1]]), () => cottage(s, t, { ink: true, door: 0.7 * ease(span(t, 2.4, 3.4)), front: () => { person(s, 'necro_livre', act(t, [0, 0], [1.2, 3], [4.6, 0]), nx, Y, { flip: t > 5.6 }); person(s, 'amora_frente', act(t, [0, 0], [6, 2], [9, 5], [11.4, 4]), 420, Y + 6); } }));
    },
  },
  { // a carta sai de baixo do prato, e ela passa por ele
    secs: 12.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.7, () => sfx('leaves')], [1.6, () => sfx('grab')], [5.2, () => sfx('memory')]], lines: [say(5.2, 'Amora.', 'necromante'), say(7.4, 'O quê?', 'amora'), say(9.8, 'O cheiro. É de amora.', 'necromante')],
    draw(s, t) {
      const x = track(t, [0, 414], [2.2, 414], [4.4, 640]), walk = t > 2.2 && t < 4.4, hand = act(t, [0, 4], [0.9, 7]); stage(s, camera(t, [0, [410, 268, 2.8]], [2, [420, 262, 2.6]], [4.2, [580, 240, 1.9]], [4.9, [540, 226, 2.6]], [7.2, [540, 226, 2.7]], [7.4, [600, 240, 2]], [12.4, [596, 236, 2.2]]), () => cottage(s, t, { ink: true, door: 0.8, front: () => {
        person(s, 'necro_livre', act(t, [0, 0], [4.8, 6], [6.4, 0], [9.6, 2], [11, 0]), 540, Y); if (t < 1.5) put(s, 'carta', 0, mixn(396, 424, ease(span(t, 0.4, 1))), mixn(302, 312, span(t, 0.8, 1.5)), { k: 0.8 }); person(s, walk ? 'amora_anda' : 'amora_lado', walk ? act(t, [0, steps(), 8]) : t < 2.2 ? hand : act(t, [4.4, 0], [7.4, 3], [11.2, 0]), x, Y + 8, { flip: t > 7.2 }); put(s, 'bolsa', t < 1.8 ? 1 : 0, x - (t > 7.2 ? -12 : 12), Y - 54);
        if (t > 5) for (let i = 0; i < 6; i++) { const q = (t * 0.3 + i / 6) % 1; love(s, mixn(x, 550, q), 270 - Math.sin(q * 3 + i) * 36, 4, '#c88ae0', Math.sin(q * 3.14)); }
      } }));
    },
  },
  { // ela ri, e desta vez o riso demora
    secs: 7.4, fadeIn: 0.06, fadeOut: 0.8, cues: [[0.3, () => sfx('love')], [1.2, () => sfx('love')], [3, () => sfx('charm')]], lines: [say(1, 'É o meu nome!', 'amora')],
    draw(s, t) { stage(s, camera(t, [0, [630, 256, 3]], [3.4, [628, 256, 3.1]], [5.4, [590, 236, 1.8]], [7.4, [590, 236, 1.8]]), () => cottage(s, t, { ink: true, door: 0.8, front: () => { const j = Math.abs(Math.sin(t * 8)) * 6 * (1 - span(t, 4.8, 5.8)); person(s, 'necro_livre', act(t, [0, 0], [3.6, 6], [5.6, 0]), 540, Y); person(s, 'amora_frente', act(t, [0, [6, 7], 5], [4.8, 6], [5.8, 0]), 640, Y + 8, { flip: true, up: j }); put(s, 'bolsa', 0, 654, Y - 54 - j); s.glow(640, 280, 110 * ease(span(t, 0.4, 2)), WARM, 0.35); } })); },
  },
];

// ---- a fervura
const caldron: Shot[] = [
  { // as cartas caem, e os corações sobem
    secs: 8, fadeIn: 0.6, fadeOut: 0.06, cues: [[0.5, () => sfx('drain')], [1.6, () => sfx('splash')], [3, () => sfx('splash')], [5.6, () => sfx('thud')]],
    draw(s, t) { const x = track(t, [4.2, 800], [6.6, 640]); stage(s, camera(t, [0, [448, 128, 3]], [1.6, [440, 140, 3]], [3.6, [300, 170, 1.9]], [6, [380, 210, 1.08]], [8, [390, 214, 1.12]]), () => boiler(s, t, { front: () => { person(s, t < 6.6 ? 'necro_passo' : 'necro_livre', t < 6.6 ? act(t, [0, steps(), 8]) : 6, x + 60, 376, { flip: true }); person(s, t < 6.6 ? 'amora_anda' : 'amora_lado', t < 6.6 ? act(t, [0, steps(), 9]) : 3, x - 40, 380, { flip: true }); put(s, 'bolsa', 0, x - 28, 320); } })); },
  },
  { // ela lê o que ainda está seco
    secs: 9.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.6, () => sfx('leaves')], [3.2, () => sfx('leaves')]], lines: [say(0.8, 'Esta fala da Ignara. Esta é só sobre um pato que eu vi.', 'amora'), say(5.6, 'Eu queria ter lido a do pato.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [606, 290, 2.5]], [5.2, [610, 288, 2.6]], [5.6, [668, 262, 2.3]], [9.2, [664, 264, 2.45]]), () => boiler(s, t, { front: () => { person(s, 'necro_livre', act(t, [0, 0], [2, 2], [6, 0], [7.6, 2]), 706, 376, { flip: true }); person(s, 'amora_folha', act(t, [0, 0], [1.6, 2], [2.8, 0], [3.4, 1], [4.6, 2], [6.4, 3]), 602, 380); put(s, 'bolsa', 1, 588, 322); } })); },
  },
  { // e enche a bolsa, pulando para alcançar
    secs: 6, fadeIn: 0.06, fadeOut: 0.5, cues: [[0.5, () => sfx('boing')], [1.7, () => sfx('boing')], [2.9, () => sfx('boing')], [4.2, () => sfx('leaves')]],
    draw(s, t) { const j = Math.floor(t / 1.2), q = t % 1.2, up = j < 3 ? hop(q, 0.3, 0.6) * 64 : 0, x = 560 + j * 14; stage(s, camera(t, [0, [570, 230, 1.7]], [3.4, [580, 236, 1.8]], [6, [610, 256, 2]]), () => boiler(s, t, { front: () => { person(s, 'necro_livre', act(t, [0, 6], [3.8, 2]), 706, 376, { flip: true }); person(s, j < 3 ? 'amora_joga' : 'amora_lado', j < 3 ? (up > 10 ? 1 : 0) : act(t, [3.6, 0], [4.2, 7], [5, 3]), x, 380, { up }); if (j < 3 && q > 0.6) put(s, 'carta', 0, x + (q < 0.9 ? 76 : mixn(50, 4, span(q, 0.9, 1.15))), (q < 0.9 ? 292 : mixn(318, 332, span(q, 0.9, 1.15))) - up, { k: 0.62 }); put(s, 'bolsa', 1, x - 12, 322 - up); } })); },
  },
];
/** Na saída da sala: a que tem nome no verso. */
const signed: Shot[] = [{
  secs: 13.4, fadeIn: 0.4, fadeOut: 0.6, cues: [[0.6, () => sfx('leaves')], [2.6, () => sfx('memory')], [10.4, () => sfx('love')]],
  lines: [say(3.2, 'Esta é diferente das outras.', 'necromante'), say(5.8, 'É que esta eu assinei.', 'amora'), say(8.2, 'O que ela diz?', 'necromante'), say(10.2, 'Depois eu leio para você. Prometo!', 'amora')],
  draw(s, t) {
    if (t > 1.8 && t < 5.4) { close(s, [600, 260, 2.6], () => scenery(s, 'parque_caldeira'), 0.66, () => { const { g } = s, k = track(t, [1.8, 0.96], [5.4, 1.1]); g.scale(k, k); for (let i = 0; i < 4; i++) { g.save(); g.translate(-90 + i * 56, 40 - i * 12); g.rotate(-0.24 + i * 0.13); envelope(s, 96, 60); g.restore(); } g.save(); g.translate(26, -26 - 16 * spring(t, 1.9, 0.5)); g.rotate(0.05); envelope(s, 104, 64, false); write(s, 'Amora', 0, 4, 48, '#a02c62', 0.12); love(s, 74, 40, 7, '#e2405a'); g.restore(); poly(s, [[-230, 60], [230, 60], [250, 240], [-250, 240]], '#6a0c1c'); poly(s, [[-226, 64], [226, 64], [244, 240], [-244, 240]], '#b01c34'); s.glow(20, -20, 150, WARM, 0.3); }); return; }
    stage(s, camera(t, [0, [620, 276, 2]], [1.8, [612, 296, 2.6]], [5.4, [636, 272, 2.1]], [9.8, [636, 270, 2.2]], [10.2, [606, 284, 2.7]], [13.4, [606, 284, 2.8]]), () => boiler(s, t, { run: 0.6, front: () => { person(s, 'necro_livre', act(t, [0, 0], [1, 2], [6, 0], [8, 2], [9.6, 0]), 700, 376, { flip: true }); person(s, t < 9.8 ? 'amora_lado' : 'amora_frente', t < 9.8 ? act(t, [0, 2], [5.4, 7], [8.4, 0]) : act(t, [9.8, 6], [10.6, 3], [12.2, 2]), 596, 380); put(s, 'bolsa', t < 7 ? 1 : 0, 584, 324); } }));
  },
}];
export const AMORA_SHOTS = { meeting, rescue, caldron, signed } as const;
