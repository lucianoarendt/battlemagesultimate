import { sfx } from '../audio/sfx.ts';
import { type Cine, type Shot, ease, mixn, rnd, span } from '../ui/cine.ts';
import { FLOOR, act, camera, hop, person, put, say, scenery, spark, spring, stage, steps, track, wash } from './atuar.ts';
import { poly } from './neve.ts';
import { HOLE, MIST, SPOT, TAP, WARM, close, crypt, love, parkGate, seal, street, waft } from './parque-palco.ts';

/** As cenas do Parque Encantado que são da cidade: a mesa das cartas, a rua que sorri e o balcão do portão. As da Amora ficam em amora-cenas.ts. */
const BEHIND = 338, desk = (s: Cine): void => { scenery(s, 'parque_mesa'); };
/** Gente que cruza a rua e se cumprimenta com o mesmo sorriso. */
interface Walker { id: string; from: number; to: number; at: number; secs: number; y: number }
function crowd(s: Cine, t: number, list: readonly Walker[]): void { for (const w of list) { const q = span(t, w.at, w.at + w.secs); if (q > 0 && q < 1) person(s, w.id, act(t, [0, steps(6), 8]), mixn(w.from, w.to, q), w.y, { flip: w.to < w.from }); } }
/** Laranjas que rolam do saco: cada uma para onde o acaso a leva. */
function spill(s: Cine, t: number, x: number, y: number, left: readonly number[]): void { for (const i of left) { const q = ease(span(t, 0, 0.9 + rnd(i) * 0.7)), dx = (rnd(i + 4) - 0.25) * 190, bounce = Math.abs(Math.sin(q * 9)) * 16 * (1 - q); if (t > 0) put(s, 'laranja', 0, x + dx * q, y + (rnd(i + 8) - 0.4) * 26 * q - bounce, { rot: 0 }); } }

const arrival: Shot[] = [
  { // seis cartas em fila. Ele as afasta, e sobra um lugar
    secs: 9.4, fadeIn: 1, fadeOut: 0.06, cues: [[0.3, () => sfx('leaves')], [3.2, () => sfx('swing')], [6.6, () => sfx('leaves')]],
    lines: [say(4.2, 'Fazia três semanas que não chegava carta, e ele não comentou isso com ninguém.')],
    draw(s, t) {
      const push = ease(span(t, 2.9, 4.1)), hand = track(t, [1.7, 420], [2.8, 128], [4.1, 40], [4.5, 40], [5.4, 420]);
      close(s, [310, 250, 1.7], () => desk(s), 0.62, () => {
        const { g } = s; poly(s, [[-400, -70], [400, -70], [400, 220], [-400, 220]], '#424a72'); poly(s, [[-400, -70], [400, -70], [400, -62], [-400, -62]], '#6a7298'); for (let i = 0; i < 50; i++) s.dot(rnd(i) * 640 - 320, rnd(i + 60) * 240 - 56, 3 + rnd(i) * 8, '#282e50', 0.4);
        for (let i = 0; i < 6; i++) { const x = -196 + i * 66 - push * 74 - (i === 5 ? 0 : push * (5 - i) * -1.5), y = 40 + (rnd(i) - 0.5) * 8; put(s, 'carta', 0, x + 5, y + 5, { k: 1.45, tint: '#141830', tk: 1, alpha: 0.5 }); put(s, 'carta', 0, x, y, { k: 1.45, rot: (rnd(i + 2) - 0.5) * 0.1 }); } g.strokeStyle = '#b89058'; g.lineWidth = 3; g.beginPath(); g.moveTo(-232 - push * 74, 22); g.quadraticCurveTo(-30 - push * 74, 28, 170 - push * 74, 20); g.stroke();
        s.glow(160, 14, 110 * span(t, 5, 6.4), WARM, 0.5); put(s, 'luva', 0, hand + 40, 30, { flip: true, k: 0.9 }); s.glow(-270, -90, 220 + 8 * Math.sin(t * 7), '#ff9a3c', 0.7);
      });
    },
  },
  { // visita. A menina para na porta, e a Crona fica um degrau atrás
    secs: 6.2, fadeIn: 0.1, fadeOut: 0.06, cues: [[0.5, () => sfx('thud')], [0.9, () => sfx('thud')]], lines: [say(2.2, 'O meu pai está sorrindo, e eu não gosto.', 'dalva')],
    draw(s, t) {
      const inn = span(t, 0.9, 2.1), x = mixn(634, 548, ease(inn)); stage(s, camera(t, [0, [360, 220, 1.2]], [1.4, [400, 226, 1.35]], [2.2, [560, 262, 2.1]], [6.2, [556, 262, 2.25]]), () => crypt(s, t, {
        behind: () => person(s, 'necro_so', act(t, [0, 2], [0.7, 4], [1.4, 0]), 316, BEHIND), front: () => {
          for (let i = 0; i < 6; i++) put(s, 'carta', 0, 226 + i * 17, 289, { k: 0.42 }); if (t > 0.5) person(s, 'crona_lado', act(t, [0, [0, 1]], [3.4, 2], [5, 0]), 650, 346, { flip: true });
          person(s, inn > 0 && inn < 1 ? 'dalva_nova_anda' : 'dalva_nova_junta', inn > 0 && inn < 1 ? act(t, [0, steps(6), 9]) : 0, x, mixn(340, FLOOR + 6, inn), { flip: true });
        },
      }));
    },
  },
  { // ele olha para os pés dela
    secs: 7.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[2, () => sfx('tick')], [3.1, () => sfx('tick')]], lines: [say(0.5, 'Desde quando?', 'necromante'), say(3.2, 'Desde que ele vendeu os meus sapatinhos.', 'dalva')],
    draw(s, t) {
      if (t < 1.9 || t > 5.2) { const late = t > 5.2; stage(s, late ? camera(t, [5.2, [430, 240, 1.6]], [7.4, [430, 240, 1.7]]) : camera(t, [0, [326, 216, 2.5]], [1.9, [326, 220, 2.6]]), () => crypt(s, t, { behind: () => person(s, 'necro_so', act(t, [0, 0], [1.2, 2], [5.8, 3], [6.6, 0]), 316, BEHIND), front: () => { for (let i = 0; i < 6; i++) put(s, 'carta', 0, 226 + i * 17, 289, { k: 0.42 }); person(s, 'crona_lado', 2, 650, 346, { flip: true }); person(s, 'dalva_nova_reta', 0, 548, FLOOR + 6, { flip: true }); } })); return; }
      close(s, [600, 330, 3], () => desk(s), 0.35, () => { poly(s, [[-400, 96], [400, 96], [400, 220], [-400, 220]], '#282e50'); s.dot(0, 104, 170, '#0a0c1c', 0); poly(s, [[-88, 98], [96, 98], [110, 110], [-100, 110]], '#0a0c1c', 0.6); put(s, 'pes_novos', 0, 0, 90 - hop(t, 2.9, 0.2) * 4 - hop(t, 3.9, 0.2) * 4, { k: 1.25, flip: true, rot: 0.03 * Math.sin((t - 1.9) * 5) * spark(t, 1.9, 3) }); }, '#141830');
    },
  },
  { // a rua que sorri. Um velho cai, e passam por cima
    secs: 13, fadeIn: 0.5, fadeOut: 0.06, cues: [[0.2, () => sfx('charm')], [2, () => sfx('love')], [4.9, () => sfx('thud')], [5.1, () => sfx('blunder')], [7.4, () => sfx('love')], [9.4, () => sfx('love')]],
    draw(s, t) {
      const fall = 4.6, x = t < fall ? mixn(180, 356, t / fall) : 372, step = span(t, 7, 9.4); stage(s, camera(t, [0, [380, 206, 1]], [3, [360, 250, 1.3]], [5, [410, 284, 1.7]], [9.6, [420, 284, 1.75]], [13, [410, 306, 2.2]]), () => street(s, t, 0.8, { behind: () => crowd(s, t, [{ id: 'povo_1', from: 700, to: 240, at: -2, secs: 7, y: 338 }, { id: 'povo_0', from: 60, to: 560, at: -1, secs: 8, y: 338 }, { id: 'povo_3', from: 780, to: 60, at: 5, secs: 9, y: 338 }]), front: () => {
        const down = t > fall; if (down) { spill(s, t - fall - 0.3, 420, FLOOR + 2, [0, 1, 2, 3, 4, 5, 6]); if (t > fall + 0.4) put(s, 'saco', 0, 430, FLOOR + 2); }
        person(s, down ? 'velho_cai' : 'velho_anda', down ? act(t, [fall, 0], [fall + 0.3, 1], [fall + 1, 2], [6.6, 4], [9.8, 3], [10.8, 5]) : act(t, [0, steps(6), 7]), x, FLOOR);
        if (step > 0 && step < 1) { const px = mixn(640, 130, step), near = Math.abs(px - 390) < 70; person(s, near ? 'povo_passa' : 'povo_0', near ? act(px < 366 ? 1 : px < 420 ? 0.5 : 0, [0, 0], [0.4, 1], [0.8, 2]) : act(t, [0, steps(6), 8]), px, FLOOR + 8, { flip: true, up: near ? 34 * (1 - ((px - 390) / 70) ** 2) : 0 }); }
        crowd(s, t, [{ id: 'povo_2', from: 780, to: 470, at: 9.2, secs: 4.5, y: FLOOR + 8 }]);
      } }));
    },
  },
  { // só ela se abaixa. Depois, ele
    secs: 8.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[1, () => sfx('tick')], [1.9, () => sfx('tick')], [5, () => sfx('thud')], [6.4, () => sfx('memory')]],
    draw(s, t) {
      const nx = track(t, [2.6, 700], [4.8, 556]), walk = t > 2.6 && t < 4.8, got = t > 5.6; stage(s, camera(t, [0, [410, 310, 2.3]], [2.4, [420, 310, 2.3]], [4.6, [470, 282, 1.75]], [8.6, [480, 276, 1.9]]), () => street(s, t, 0.7, { behind: () => crowd(s, t, [{ id: 'povo_1', from: 60, to: 700, at: -1, secs: 10, y: 338 }]), front: () => {
        spill(s, 9, 420, FLOOR + 2, t < 1 ? [0, 2, 3, 5] : t < 1.9 ? [0, 2, 3] : t < 5.6 ? [2] : []); person(s, 'velho_cai', act(t, [0, 5], [2.2, 3], [6, 4]), 356, FLOOR); if (t < 7) put(s, 'saco', 0, 392, FLOOR + 6);
        person(s, 'dalva_cata', act(t, [0, [0, 1], 2], [2.4, 2]), t < 2.4 ? 434 : 440, FLOOR + 6, { flip: true, up: hop(t, 2.4, 0.3) * 4 }); if (t > 2.4) for (const [dx, dy] of [[-18, -78], [-30, -76], [-24, -88]] as const) put(s, 'laranja', 0, 440 + dx, FLOOR + 6 + dy);
        if (t > 2.6) { const f = act(t, [4.8, 4], [5.2, 5], [6, 4], [6.5, 3]); person(s, walk ? 'necro_passo' : 'necro_livre', walk ? act(t, [0, steps(), 9]) : f, nx, FLOOR + 4, { flip: true }); if (got) { const h = f === 5 ? [84, 30] : f === 4 ? [76, 62] : f === 3 ? [72, 82] : [36, 66]; put(s, 'laranja', 0, nx - h[0]!, FLOOR + 10 - h[1]!); } }
      } }));
    },
  },
  { // ele para, e cheira as cartas uma por uma
    secs: 9, fadeIn: 0.06, fadeOut: 0.06, cues: [[1.8, () => sfx('swing')], [3, () => sfx('leaves')], [4.2, () => sfx('leaves')]], lines: [say(5.1, 'Cheira às cartas, mas não é nenhuma destas.', 'necromante')],
    draw(s, t) {
      const y = FLOOR + 16; stage(s, camera(t, [0, [500, 236, 1.7]], [1.5, [500, 236, 1.9]], [3, [504, 244, 2.7]], [4.9, [504, 244, 2.8]], [5.6, [504, 244, 2.2]], [9, [500, 244, 2.3]]), () => street(s, t, 0.75, { front: () => {
        for (let i = 0; i < 7; i++) { const q = (t * 0.3 + i / 7) % 1; love(s, 330 + q * 180, 200 - Math.sin(q * 5 + i) * 26, 4, MIST, Math.sin(q * 3.14) * 0.7); }
        person(s, t < 1.7 ? 'necro_so' : 'necro_maco', t < 1.7 ? act(t, [0, 0], [0.7, 4]) : act(t, [1.7, 0], [2.5, 3], [2.9, 4], [3.5, 3], [3.9, 4], [4.5, 3], [5, 2], [6.6, 0]), 500, y);
      } }));
    },
  },
  { // ela responde antes da pergunta, e se segura
    secs: 7.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.5, () => sfx('tick')]], lines: [say(1.6, 'Eu sei o que é. Você quer que eu conte?', 'crona'), say(4.8, 'Não.', 'necromante')],
    draw(s, t) {
      const y = FLOOR + 16; stage(s, camera(t, [0, [356, 252, 2.2]], [4.2, [360, 252, 2.3]], [4.8, [440, 244, 1.8]], [7.2, [446, 244, 1.86]]), () => street(s, t, 0.75, { behind: () => crowd(s, t, [{ id: 'povo_3', from: 760, to: 100, at: 0, secs: 9, y: 344 }]), front: () => { person(s, 'crona_mao', act(t, [0, 0], [0.4, 1], [0.8, 2], [1.2, 0]), 352, y); person(s, 'necro_maco', act(t, [0, 0], [4.5, 1], [5.4, 5]), 500, y, { flip: true }); person(s, 'dalva_nova_cima', act(t, [0, 0]), 270, y + 6); } }));
    },
  },
  { // o nome do lugar
    secs: 6.6, fadeIn: 0.4, fadeOut: 0.8, cues: [[0.3, () => sfx('charm')], [1.2, () => sfx('love')], [2.6, () => sfx('love')]], title: { at: 1.2, until: 6.3, place: 'baixo', kicker: 'Capítulo 7', name: 'O Parque Encantado', sub: 'Todos sorriem, e ninguém sabe por quê.', color: '#ff9ec0' },
    draw(s, t) {
      stage(s, camera(t, [0, [392, 176, 2.9]], [0.8, [392, 176, 2.9]], [4.6, [384, 210, 1.1]]), () => street(s, t, 1, { behind: () => crowd(s, t, [{ id: 'povo_1', from: 100, to: 800, at: -1, secs: 11, y: 344 }, { id: 'povo_0', from: 760, to: 0, at: -2, secs: 12, y: 344 }]), front: () => { const x = (k: number): number => k - 30 * ease(span(t, 0, 6)); person(s, 'dalva_nova_anda', act(t, [0, steps(6), 7]), x(300), FLOOR + 20); person(s, 'crona_anda', act(t, [0, steps(), 7]), x(210), FLOOR + 16); person(s, 'necro_passo', act(t, [0, steps(), 7]), x(400), FLOOR + 16); } }));
    },
  },
];

// ---- o balcão
/** O canto de carta molhado, em pontos a partir do meio. */
export function scrap(s: Cine, k = 1, drip = 0): void { const { g } = s; g.save(); g.scale(k, k); poly(s, [[-44, -26], [38, -34], [46, -8], [30, 8], [38, 26], [6, 22], [-14, 34], [-46, 24]], '#2a1624'); poly(s, [[-41, -23], [36, -31], [42, -8], [26, 7], [34, 23], [5, 19], [-14, 30], [-43, 21]], '#e8c4c8'); poly(s, [[-41, -23], [36, -31], [38, -20], [-42, -10]], '#f8e4e0'); g.strokeStyle = '#a06a88'; g.lineWidth = 2; for (const y of [-12, -2]) { g.beginPath(); for (let x = -34; x < 4; x += 4) g.lineTo(x, y + Math.sin(x) * 1.8); g.stroke(); } love(s, 16, -6, 10, '#c0203c'); if (drip) s.dot(-14, 36 + ((drip * 30) % 40), 4, '#ff9ec0', 0.9); g.restore(); }
const CLERK = 250, NEC = 500, trio = (s: Cine, t: number, o: { necro?: readonly [string, number]; crona?: readonly [string, number]; girl?: readonly [string, number]; gx?: number; cx?: number; nx?: number } = {}): void => {
  const [n, nf] = o.necro ?? ['necro_so', act(t, [0, [0, 1]])], [c, cf] = o.crona ?? ['crona_vazia', act(t, [0, [1, 0]])], [g, gf] = o.girl ?? ['dalva_nova_reta', 0]; person(s, n, nf, o.nx ?? NEC, FLOOR + 14, { flip: true }); person(s, c, cf, o.cx ?? 596, FLOOR + 14, { flip: true }); person(s, g, gf, o.gx ?? 430, FLOOR + 20, { flip: true });
};
const clerk = (s: Cine, f: number, x = CLERK, id = 'guarda_cena', y = 330): void => { put(s, id, f, x, y); };

const gate: Shot[] = [
  { // os sapatinhos estão ali, e um braço os leva
    secs: 9.6, fadeIn: 0.7, fadeOut: 0.06, cues: [[0.4, () => sfx('charm')], [3.4, () => sfx('gate')], [4.6, () => sfx('grab')], [5.2, () => sfx('chain')], [6.5, () => sfx('gate')]],
    draw(s, t) {
      const out = ease(span(t, 3.4, 4.5)), back = ease(span(t, 5, 6.4)), px = mixn(mixn(HOLE[0], SPOT[0] + 4, out), HOLE[0] + 6, back), py = mixn(mixn(HOLE[1], SPOT[1] - 4, out), HOLE[1] + 4, back), took = t > 4.7; stage(s, camera(t, [0, [186, 184, 3.6]], [1.4, [186, 184, 3.6]], [3, [330, 240, 1.45]], [6.6, [336, 240, 1.5]], [9.6, [400, 260, 2]]), () => parkGate(s, {
        t, full: 0.66, shoes: !took, ...(t > 3.4 && t < 6.5 && { arm: [px, py] as const, grips: () => { if (took) put(s, 'sapatinhos', 0, px, py + 8, { k: 0.62 }); } }), clerk: () => clerk(s, act(t, [0, [0, 1]], [6.8, 7]), 296),
        front: () => trio(s, t, { girl: t < 2.2 ? ['dalva_nova_anda', act(t, [0, steps(6), 8])] : ['dalva_nova_alcanca', act(t, [2.2, 0], [3, 1], [6.6, 0])], gx: track(t, [0, 520], [2.2, 424]), necro: ['necro_so', act(t, [0, 0], [4.8, 4], [7.4, 2])] }),
      }));
    },
  },
  { // a redoma. Alguma coisa pinga lá dentro
    secs: 4.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.9, () => sfx('drain')], [2.3, () => sfx('drain')]],
    draw(s, t) { close(s, [330, 200, 2.6], () => parkGate(s, { t, full: 0.66, shoes: false }), 0.6, () => { const { g } = s, full = 0.62 + 0.03 * spring(t, 1.3, 0.5) + 0.03 * spring(t, 2.7, 0.5); for (const at of [0.7, 2.1]) { const q = span(t, at, at + 0.6); if (q > 0 && q < 1) { s.dot(0, mixn(-128, -14, q * q), 7, '#c0203c'); } } seal(s, 0, 22, 66 * (1 + 0.03 * Math.sin(t * 3.4)), full); s.glow(0, 22, 150, '#c0203c', 0.5); g.lineWidth = 5; g.strokeStyle = '#eaf6ff'; g.fillStyle = '#cfe6ff'; g.beginPath(); g.moveTo(-104, 120); g.lineTo(-104, -30); g.arc(0, -30, 104, Math.PI, 0); g.lineTo(104, 120); g.closePath(); g.globalAlpha = 0.14; g.fill(); g.globalAlpha = 0.85; g.stroke(); g.lineWidth = 7; g.globalAlpha = 0.6; g.beginPath(); g.arc(0, -30, 86, Math.PI * 1.08, Math.PI * 1.32); g.stroke(); g.globalAlpha = 1; poly(s, [[-130, 118], [130, 118], [130, 146], [-130, 146]], '#5a3a18'); poly(s, [[-122, 112], [122, 112], [122, 122], [-122, 122]], '#d9a23a'); }, '#200c20'); },
  },
  { // a torneira engasga e cospe um pedaço de papel
    secs: 7.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.5, () => sfx('drain')], [2, () => sfx('blunder')], [2.6, () => sfx('splash')], [4.9, () => sfx('grab')]],
    draw(s, t) {
      const cough = t > 1.9 && t < 2.6 ? Math.sin(t * 60) * 1.6 : 0, fly = span(t, 2.6, 3.1), px = mixn(TAP[0] + 16, 318, fly), py = mixn(230, 262, fly * fly) - Math.sin(fly * 3.14) * 16; if (t < 4.7) stage(s, camera(t, [0, [272, 224, 2.7]], [1.9, [272, 224, 2.7]], [3.2, [300, 240, 3.1]], [4.7, [306, 244, 3.2]]), () => { s.g.translate(cough, 0); parkGate(s, { t, full: 0.7, shoes: false, clerk: () => clerk(s, act(t, [0, 3], [2, 1], [3, 0]), 226), front: () => { if (t < 1.9 || (t > 3.3 && t < 4)) { s.g.fillStyle = MIST; s.g.fillRect(TAP[0] + 12, 232, 4, 18); } if (t > 2.55) { s.g.save(); s.g.translate(px, py); s.g.rotate(fly * 5.6); scrap(s, 0.17); s.g.restore(); } } }); });
      else close(s, [330, 250, 2.8], () => parkGate(s, { t, full: 0.7, shoes: false }), 0.6, () => { const up = 60 * (1 - spring(t, 4.7, 0.5)); s.g.translate(0, up); put(s, 'luva', 3, -12, 12, { k: 1.1 }); s.g.save(); s.g.translate(40, 2); s.g.rotate(-0.08); scrap(s, 1.7, t); s.g.restore(); put(s, 'luva_dedos', 0, -12, 12, { k: 1.1 }); }, '#200c20');
    },
  },
  { // uma amostra. Só ele ouve
    secs: 9.8, fadeIn: 0.06, fadeOut: 0.1, cues: [[1.9, () => sfx('charm')], [2.8, () => sfx('love')], [3.4, () => sfx('memory')]], lines: [say(0.4, 'Uma amostra, por conta da casa!', 'guarda'), say(4, '“Hoje eu pus duas xícaras na mesa, porque achei que era hoje.”', 'frasco')],
    draw(s, t) {
      const open = span(t, 2.6, 4.4), alone = span(t, 3.4, 4.4) * (1 - span(t, 9, 9.8)); stage(s, camera(t, [0, [350, 226, 1.7]], [2.4, [350, 226, 1.8]], [4.2, [500, 230, 2.5]], [9.8, [498, 230, 2.8]]), () => parkGate(s, {
        t, full: 0.7, shoes: false, clerk: () => clerk(s, act(t, [0, 1], [0.3, 2], [1.2, 3]), 292), front: () => { trio(s, t, { necro: ['necro_so', act(t, [0, 0], [3, 2], [4.4, 4], [7, 0])], crona: ['crona_lado', act(t, [0, 0], [3.4, 2])], gx: 424 }); waft(s, 344, 236, open, 300); wash(s, '#2a1040', 0.75 * alone); if (alone > 0) { s.glow(NEC, 214, 120, MIST, alone * 0.7); s.g.save(); s.g.globalAlpha = alone; put(s, 'necro_so', act(t, [0, 2], [4.4, 4], [7, 0]), NEC, FLOOR + 14, { flip: true }); s.g.restore(); } },
      })); if (alone > 0) for (let i = 0; i < 12; i++) { const q = (t * 0.16 + rnd(i)) % 1; love(s, s.W * (0.1 + rnd(i + 5) * 0.8), s.H * (1 - q), 4 + rnd(i) * 6, '#ffd0de', Math.sin(q * 3.14) * alone * 0.8); }
    },
  },
  { // ele se inclina sobre o balcão
    secs: 8.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.3, () => sfx('thud')]], lines: [say(0.4, 'Onde ela está?', 'necromante'), say(2.8, 'Lá dentro, mas a entrada custa uma coisa de que vocês gostem muito.', 'guarda')],
    draw(s, t) { stage(s, camera(t, [0, [430, 216, 2.1]], [2.4, [430, 216, 2.15]], [2.9, [320, 220, 2]], [8.2, [330, 224, 2.1]]), () => parkGate(s, { t, full: 0.7, shoes: false, clerk: () => clerk(s, act(t, [0, 0], [2.7, 4], [4.6, 1], [6, 6]), 292), front: () => trio(s, t, { necro: ['necro_livre', act(t, [0, 3], [2.6, 0], [6.6, 2])], nx: mixn(NEC, 462, spring(t, 0.2, 0.4)), gx: 548, girl: ['dalva_nova_cima', 0] }) })); },
  },
  { // os bolsos. As seis cartas, e elas voltam para o casaco
    secs: 9, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.5, () => sfx('swing')], [1.5, () => sfx('swing')], [2.6, () => sfx('leaves')], [5.4, () => sfx('grab')]], lines: [say(6.3, 'Eu não tenho nada.', 'necromante')],
    draw(s, t) { const maco = t > 2.5 && t < 5.9; stage(s, camera(t, [0, [462, 228, 2.1]], [2.2, [462, 228, 2.1]], [3.2, [462, 252, 2.8]], [5.3, [462, 252, 2.9]], [6.4, [440, 224, 1.9]], [9, [430, 224, 1.95]]), () => parkGate(s, { t, full: 0.7, shoes: false, clerk: () => clerk(s, act(t, [0, [0, 1]], [6.8, 6]), 292), front: () => trio(s, t, { necro: maco ? ['necro_maco', act(t, [2.5, 0], [3.2, 2], [5.3, 5])] : ['necro_bolso', act(t, [0, 0], [1.3, 1], [5.9, 3], [6.4, 2], [7.8, 1])], nx: 462, gx: 548, girl: ['dalva_nova_reta', 0], crona: ['crona_vazia', act(t, [0, 0], [3, 3], [5.6, 2])] }) })); },
  },
  { // a Crona põe a xícara no balcão, e o lacre sobe
    secs: 9.8, fadeIn: 0.06, fadeOut: 0.06, cues: [[2.6, () => sfx('block')], [5.2, () => sfx('block')], [6.4, () => sfx('drain')], [6.9, () => sfx('love')]], lines: [say(0.4, 'Eu tenho.', 'crona')],
    draw(s, t) {
      const x = track(t, [0, 596], [1.8, 486]), walk = t > 0.2 && t < 1.8, put1 = ease(span(t, 2.2, 2.8)), turn = t > 4.3, high = t > 4.9, done = t > 5.3, gx = mixn(330, SPOT[0] + 54, ease(span(t, 4.3, 4.9)));
      // no balcão, depois na mão do guarda, depois na prateleira
      const at: readonly [number, number] = high ? [SPOT[0], SPOT[1] - 5] : turn ? [gx - 59, 236] : t > 4 ? [390, mixn(262, 236, ease(span(t, 4, 4.3)))] : [mixn(x - 32, 392, put1), mixn(FLOOR - 60, 262, put1)];
      stage(s, camera(t, [0, [540, 226, 1.9]], [2, [440, 236, 2]], [3, [400, 244, 2.6]], [4, [390, 240, 2.4]], [5.4, [270, 214, 2]], [6.2, [364, 240, 4.6]], [9.8, [364, 240, 5]]), () => parkGate(s, {
        t, full: mixn(0.7, 0.82, spring(t, 6.6, 0.8)), shoes: false, cup: done, clerk: () => { if (t > 4 && !done) put(s, 'xicarinha', 0, ...at, { k: turn ? 0.8 : 1 }); put(s, 'guarda_cena', high && !done ? 8 : act(t, [0, 1], [3.2, 6], [5.3, 7], [6, 0]), gx, 330, { flip: turn && !done }); },
        front: () => { trio(s, t, { nx: 560, gx: 620, girl: ['dalva_nova_junta', 0], necro: ['necro_so', act(t, [0, 0], [1.4, 4], [4.4, 2])], cx: x, crona: walk ? ['crona_anda', act(t, [0, steps(), 9])] : t < 2.2 ? ['crona_cha', act(t, [0, 0], [1.8, 4])] : ['crona_vazia', act(t, [2.2, 2], [4.2, 0])] }); if (walk) put(s, 'xicarinha', 0, x - 34, FLOOR - 54); else if (t >= 2.2 && t <= 4) put(s, 'xicarinha', 0, ...at); },
      }));
    },
  },
  { // o rosto dela fica leve, e vazio
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[1, () => sfx('omen')]], lines: [say(1.4, 'Você gostava dessa xícara.', 'necromante'), say(4.6, 'Gostava? Era só uma xícara.', 'crona')],
    draw(s, t) { stage(s, camera(t, [0, [486, 250, 2.9]], [3.8, [488, 250, 3]], [8.4, [490, 246, 3.3]]), () => parkGate(s, { t, full: 0.82, shoes: false, cup: true, front: () => { trio(s, t, { nx: 580, gx: 650, cx: 486, necro: ['necro_so', act(t, [0, 0], [1.2, 4], [5.4, 2])], crona: ['crona_vazia', act(t, [0, 2], [0.8, 0], [2.6, 1], [4.4, 3], [6.4, 0])] }); if (t < 1.4) s.glow(486, 240, 70 * (1 - t / 1.4), WARM, 0.8); wash(s, '#8088a8', 0.4 * span(t, 0.4, 1.6)); } })); },
  },
  { // a menina segura a mão dela, que não segura de volta
    secs: 7.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[1, () => sfx('grab')]], lines: [say(2.6, 'Pode ir. Eu fico com ela.', 'dalva')],
    draw(s, t) { const gx = track(t, [0, 410], [0.9, 420]); stage(s, camera(t, [0, [440, 300, 3.2]], [2.2, [440, 300, 3.3]], [3, [470, 246, 1.9]], [7.2, [480, 244, 2]]), () => parkGate(s, { t, full: 0.82, shoes: false, cup: true, clerk: () => clerk(s, act(t, [0, [0, 1]]), 260), front: () => { person(s, 'necro_so', act(t, [0, 0], [3, 2], [5.2, 0]), 580, FLOOR + 14, { flip: true }); person(s, 'crona_vazia', act(t, [0, 0], [3.6, 1]), 486, FLOOR + 14); person(s, 'dalva_nova_estende', act(t, [0, 0], [0.9, 1]), gx - 8, FLOOR + 20); } })); },
  },
  { // ele entra sozinho
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.9, cues: [[0.4, () => sfx('gate')], [1.4, () => sfx('thud')], [2.6, () => sfx('thud')], [3.8, () => sfx('charm')]],
    draw(s, t) { const go = ease(span(t, 0.6, 5.6)); stage(s, camera(t, [0, [560, 220, 1.6]], [6.6, [586, 190, 1.3]]), () => parkGate(s, { t, full: 0.82, shoes: false, cup: true, behind: () => { s.glow(586, 270, 150, MIST, 0.6); if (go > 0.5) put(s, 'necro_vai', act(t, [0, steps(), 7]), 586, mixn(FLOOR + 14, 326, go), { k: mixn(1, 0.62, go) }); }, front: () => { if (go <= 0.5) person(s, 'necro_vai', act(t, [0, steps(), 7]), 586, mixn(FLOOR + 14, 326, go), { k: mixn(1, 0.62, go) }); person(s, 'crona_vazia', act(t, [0, [0, 1]]), 454, FLOOR + 18); person(s, 'dalva_nova_estende', 1, 380, FLOOR + 24); } })); },
  },
];
export const PARK_SHOTS = { arrival, gate } as const;
