import { sfx } from '../audio/sfx.ts';
import { type Cine, type Shot, ease, mixn, rnd, span } from '../ui/cine.ts';
import { FLOOR, act, camera, hop, person, put, say, scenery, spark, spring, stage, steps, track, wash } from './atuar.ts';
import { beam } from './cripta-cenas.ts';
import { CRONA_SHOTS } from './crona-cenas.ts';
import { CHRONO_SHOTS } from './cronometro-cenas.ts';
import { eyes } from './mage-card.ts';
import { machine } from './maquina.ts';
import { poly } from './neve.ts';
import { HOUR, hands, kitchen, ring, siren, sweep, watch, yard } from './relogio-palco.ts';
import { string } from './tempestade.ts';

/** As cenas do Relógio Partido que são da cidade: o dia que se repete na cozinha da Dalva. As da Crona ficam em crona-cenas.ts. */
const BACK = 334, girl = (age: number, what: string): string => `dalva_${age}_${what}`;
/** Onde fica a mão livre, por quadro: a do Voltaire com a linha e a do Necromante que pega. */
const HOLD = [[-41, -50], [-48, -72], [-52, -92]] as const, GRAB = [[-48, -58], [-51, -84], [-56, -106]] as const;
/** Uma volta da montagem: três pratos na mesa, um pulinho, a sirene, e tudo no armário outra vez. */
const LOOPS = [[0, 2.7], [2.7, 2], [4.7, 1.5]] as const, LAST = 6.2;

const arrival: Shot[] = [
  { // a manhã do primeiro dia: ele a levanta com um braço só
    secs: 10, fadeIn: 0.9, fadeOut: 0.06, cues: [[0.5, () => sfx('tick')], [1.35, () => sfx('swing')], [6.1, () => sfx('thud')], [7.4, () => sfx('gate')], [8.2, () => sfx('tick')]],
    lines: [say(2.5, 'Às seis. Pode pôr a mesa.', 'nonato')],
    draw(s, t) {
      const down = t > 5.2, f = down ? act(t, [5.2, 2], [5.36, 1], [5.6, 0]) : act(t, [0, 0], [1.2, 1], [1.36, 2], [1.46, 3], [1.86, 4], [2.1, [4, 5], 1.4]), walk = span(t, 6.3, 8.6), away = t > 6.3;
      stage(s, camera(t, [0, [470, 300, 1.75]], [1.2, [470, 300, 1.75]], [1.9, [474, 236, 1.55]], [5.2, [474, 240, 1.62]], [7, [500, 258, 1.36]], [8.3, [470, 258, 1.5]], [9.4, [346, 262, 2.1]]), () => {
        kitchen(s, { t, hour: 6 + t / 60, lunch: true, door: ease(span(t, 7.1, 7.7)), front: () => {
          if (!away) { if (down && t > 5.9) { person(s, 'nonato_anda', 0, 420, FLOOR + 10); person(s, girl(0, 'cima'), Math.floor(t * 2) % 2, 474, FLOOR + 12); } else person(s, 'nonato_ergue', f, 420, FLOOR + 10); }
          else { if (walk < 1) person(s, 'nonato_anda', act(t, [6.3, steps(6), 9]), mixn(420, 646, ease(walk)), FLOOR + 4); person(s, girl(0, 'cima'), act(t, [0, [0, 1], 5]), 474, FLOOR + 12, { flip: t > 9.1, up: hop(t, 7.3, 0.34) * 10 + hop(t, 7.7, 0.34) * 10 }); }
        } });
      });
    },
  },
  { // a tarde: três pratos, e um beijo na testa
    secs: 7.4, fadeIn: 0.2, fadeOut: 0.05, cues: [[1, () => sfx('block')], [2, () => sfx('block')], [3, () => sfx('block')], [5.4, () => sfx('kiss')]],
    draw(s, t) {
      const x = track(t, [0, 170], [0.7, 206], [1.2, 206], [1.7, 304], [2.2, 304], [2.7, 404]), go = (t > 0 && t < 0.7) || (t > 1.2 && t < 1.7) || (t > 2.2 && t < 2.7), mom = track(t, [2.6, 60], [4.5, 352], [6.2, 352], [7.4, 560]), kiss = t > 4.5 && t < 6.1;
      stage(s, camera(t, [0, [330, 230, 1.5]], [3.2, [362, 226, 1.5]], [4.4, [392, 222, 1.7]], [5.2, [396, 222, 2]]), () => {
        kitchen(s, { t, hour: 15.6 + t / 60, lunch: true, plates: [1, 2, 3].map((at, i) => (t >= at ? 1 : t >= [0, 1.2, 2.2][i]! ? -1 : 0)), behind: () => {
          const id = go ? 'leva' : t < 3.4 ? 'poe' : t > 5 && t < 6.2 ? 'reta' : 'cima', f = go ? act(t, [0, steps(6), 12]) : id === 'poe' ? act(t, [0.7, 1], [1, 2], [1.7, 1], [2, 2], [2.7, 1], [3, 2]) : t > 6 ? Math.floor(t * 5) % 2 : 0;
          person(s, girl(0, id), f, x, BACK, { up: hop(t, 6.3, 0.32) * 9, flip: t > 3.4 && t < 4.9 });
          person(s, kiss ? 'ivone_beija' : 'ivone_anda', kiss ? act(t, [4.5, 0], [4.8, 1], [5.1, 2], [5.8, 1]) : act(t, [0, steps(6), 9]), mom, BACK);
        } });
      });
    },
  },
  { // seis horas. Os pratos voltam sozinhos
    secs: 5.2, fadeIn: 0.05, fadeOut: 0.05, cues: [[0.3, () => sfx('tick')], [0.8, () => sfx('tick')], [1.3, () => sfx('tick')], [1.8, siren], [2.8, () => sfx('block')], [3.1, () => sfx('block')], [3.4, () => sfx('block')]],
    draw(s, t) {
      const tick = Math.min(3, Math.floor((t + 0.2) / 0.5)), hour = t < 1.8 ? 17.95 + tick * 0.0167 : mixn(18, 6, ease(span(t, 2.1, 3.6)));
      stage(s, camera(t, [0, [396, 98, 4.2]], [1.8, [396, 98, 4.5]], [1.8, [330, 206, 1.55]], [5, [330, 212, 1.62]]), () => {
        kitchen(s, { t, hour, plates: [2.9, 3.2, 3.5].map((at) => 1 - ease(span(t, at - 0.55, at))), behind: () => person(s, girl(0, 'reta'), 0, 362, BACK, { sq: 1 - 0.04 * spark(t, 1.85, 0.3) }) }); sweep(s, span(t, 1.8, 3));
      }); ring(s, t, 1.8, 0.8);
    },
  },
  { // de novo, e de novo. A mesma mesa e a mesma alegria; quem muda é ela
    secs: 13.6, fadeIn: 0.05, fadeOut: 0.05,
    cues: [...LOOPS.flatMap(([a, d]) => [...[0.16, 0.34, 0.52].map((q) => [a + d * q, () => sfx('block')] as const), [a + d * 0.86, siren] as const]), ...[0.5, 1.1, 1.7].map((q) => [LAST + q, () => sfx('block')] as const), [LAST + 6.6, () => sfx('gate')]],
    lines: [say(LAST + 1.5, 'Ela está pondo a mesa desde então.')],
    draw(s, t) {
      const n = LOOPS.findIndex(([a, d]) => t < a + d), loop = n >= 0, [a, d] = loop ? LOOPS[n]! : [LAST, 3.4], q = (t - a) / d, age = loop ? n : 3, slots = [0.16, 0.34, 0.52], at = slots.findIndex((v) => q < v), i = at < 0 ? 2 : at, from = [150, 206, 304][i]!, to = [206, 304, 404][i]!, start = [0, 0.16, 0.34][i]!, k = at < 0 ? 1 : ease(span(q, start, slots[i]! - 0.05)), back = loop ? ease(span(q, 0.84, 0.99)) : 0, joy = q > 0.56 && q < 0.86;
      const leave = !loop && t > LAST + 3.6, x = leave ? track(t, [LAST + 3.6, 404], [LAST + 6, 548]) : mixn(from, to, k), y = leave ? mixn(BACK, FLOOR + 2, ease(span(t, LAST + 4.6, LAST + 5.8))) : BACK, there = t > LAST + 6;
      stage(s, camera(t, [0, [340, 214, 1.6]], [LAST + 2.4, [340, 214, 1.6]], [LAST + 5.6, [520, 250, 1.6]]), () => {
        const girlNow = (): void => person(s, girl(age, there ? 'alcanca' : leave ? 'anda' : joy ? 'cima' : k < 1 ? 'leva' : 'poe'), there ? act(t, [0, 0], [LAST + 6.3, 1]) : leave ? act(t, [0, steps(6), 9]) : joy ? 0 : k < 1 ? act(t, [0, steps(6), 14]) : 1, x, y, { up: joy ? hop(q, 0.6, 0.12) * 11 + hop(q, 0.73, 0.1) * 7 : 0 });
        kitchen(s, { t, hour: loop ? mixn(15.6, 18, q) - back * 12 : 17.6 + (t - LAST) * 0.05, door: ease(span(t, LAST + 6.5, LAST + 7.4)) * 0.5, plates: slots.map((v, j) => (back > 0 ? 1 - back : q >= v ? 1 : q >= [0, 0.16, 0.34][j]! ? -1 : 0)), behind: leave && y > 345 ? undefined : girlNow, front: leave && y > 345 ? girlNow : undefined }); if (loop) sweep(s, span(q, 0.8, 1));
      }); if (loop) ring(s, q, 0.86, 0.35);
    },
  },
  { // a porta se abre para quem só esteve fora um dia
    secs: 6, fadeIn: 0.05, fadeOut: 0.1, cues: [[0.1, () => sfx('gate')], [0.9, () => sfx('love')], [3.6, () => sfx('thud')]],
    lines: [say(1.1, 'Moço da pipa! Você voltou rápido.', 'dalva')],
    draw(s, t) {
      const inn = span(t, 3.2, 4.2); stage(s, camera(t, [0, [560, 250, 1.9]], [3, [560, 250, 1.9]], [4.6, [548, 236, 1.6]]), () => {
        kitchen(s, { t, hour: 17.9, door: ease(span(t, 0, 0.5)), plates: [1, 1, 1], outside: () => { put(s, 'necro_frente', act(t, [0, [0, 1]]), 652, 346, { flip: true, tint: '#1a1020', tk: 0.35 }); if (t < 3.2) put(s, 'volt_frente', act(t, [0, 0], [1, 2], [2.4, 0]), 622, 350, { flip: true }); }, front: () => {
          if (t >= 3.2) person(s, inn < 1 ? 'volt_anda' : 'volt_frente', inn < 1 ? act(t, [0, steps(), 9]) : act(t, [4.2, 0], [4.9, 2]), mixn(622, 596, ease(inn)), FLOOR, { flip: true });
          person(s, girl(3, t < 0.9 ? 'reta' : 'cima'), act(t, [0, 0], [0.9, [0, 1], 4], [3, 0]), track(t, [0, 520], [3.2, 520], [3.9, 474]), FLOOR + 4, { up: hop(t, 0.95, 0.34) * 16 + hop(t, 1.32, 0.3) * 10 });
        } });
      });
    },
  },
  { // a linha sobe do sapato dela, e acaba no ombro
    secs: 7.8, fadeIn: 0.1, fadeOut: 0.06, cues: [[0.7, () => sfx('swing')], [1.7, () => sfx('swing')], [2.9, () => sfx('tock')]],
    lines: [say(4.3, 'Esta é a mesma linha de ontem?', 'voltaire')],
    draw(s, t) {
      const y = FLOOR + 4, vx = 586, f = act(t, [0, 0], [1.7, 1], [2.9, 2], [5.6, 3], [6.8, 2]), [hx, hy] = HOLD[Math.min(2, f)]!, end = y - 4; stage(s, camera(t, [0, [510, 338, 3]], [0.7, [510, 332, 3]], [2.9, [514, 268, 3]], [3.7, [522, 252, 2.7]], [4.4, [548, 226, 1.7]]), () => {
        kitchen(s, { t, hour: 17.9, door: 1, plates: [1, 1, 1], front: () => {
          string(s, [vx + hx, y + hy], [vx + hx + Math.sin(t * 2) * 1.2 - 6, t < 0.7 ? end : y], 2); person(s, 'volt_linha', f, vx, y); person(s, girl(3, 'reta'), 0, 484, y); s.glow(vx + hx, y + hy, 30 * spark(t, 2.9, 0.8), '#ffffff', 1);
        } });
      });
    },
  },
  { // ela mede, séria
    secs: 5, fadeIn: 0.06, fadeOut: 0.06, cues: [[2, () => sfx('memory')]], lines: [say(1.8, 'É, mas ela encolheu.', 'dalva')],
    draw(s, t) {
      const y = FLOOR + 4; stage(s, camera(t, [0, [504, 240, 3.4]], [1.4, [504, 240, 3.4]], [5, [504, 238, 3.7]]), () => { kitchen(s, { t, hour: 17.9, door: 1, front: () => { person(s, girl(3, act(t, [0, 0], [0.5, 1], [1.7, 0], [3.8, 1]) ? 'pulso' : 'reta'), 0, 484, y); string(s, [586 + HOLD[2][0], y + HOLD[2][1]], [530, y], 2); person(s, 'volt_linha', 2, 586, y); } }); });
    },
  },
  { // o que o pai deixou na mesa
    secs: 7.6, fadeIn: 0.06, fadeOut: 0.3, cues: [[0.9, () => sfx('tick')], [5.4, () => sfx('grab')]],
    lines: [say(1.1, 'Vocês vão para a fábrica? O meu pai esqueceu a marmita.', 'dalva')],
    draw(s, t) {
      const took = t > 5.5, push = act(t, [0, 0], [2.6, 1]); stage(s, camera(t, [0, [356, 262, 2.3]], [0.8, [366, 262, 2.3]], [2.4, [556, 236, 1.6]], [5, [566, 236, 1.7]], [7.6, [578, 232, 1.95]]), () => {
        kitchen(s, { t, hour: 17.92, door: 1, lunch: t < 0.6, front: () => {
          const f = act(t, [0, 0], [3.4, 1], [5.2, 2], [6.6, 3]), [hx, hy] = GRAB[Math.min(2, f)]!; person(s, 'volt_frente', act(t, [0, 2], [2.8, 0], [3.4, 2], [6.4, 0]), 716, FLOOR - 6, { flip: true });
          if (took) put(s, 'marmita', 0, 642 + hx, FLOOR + hy, { rot: 0.2 * (1 - spring(t, 5.5, 0.8)) }); person(s, 'necro_pega', f, 642, FLOOR);
          person(s, girl(3, took ? 'cima' : t < 0.6 ? 'poe' : 'entrega'), took ? 0 : t < 0.6 ? 2 : push, track(t, [0, 290], [0.8, 290], [2.7, 540], [6.1, 540], [6.8, 494]), FLOOR + 6, { up: hop(t, 6, 0.3) * 8 });
        } });
      });
    },
  },
  { // a torre, e o nome do lugar
    secs: 6.4, fadeIn: 0.5, fadeOut: 0.7, cues: [[0.4, () => sfx('omen')], [1.2, () => sfx('clock')], [2.2, () => sfx('clock')], [3.2, () => sfx('clock')], [4.2, () => sfx('clock')]],
    title: { at: 1.2, until: 6.2, place: 'baixo', kicker: 'Capítulo 6', name: 'O Relógio Partido', sub: 'Você já esteve aqui.', color: '#e8c874' },
    draw(s, t) {
      const beat = Math.floor(t + 0.8), hour = 18.02 - beat * 0.0167 * 1.0; stage(s, camera(t, [0, [380, 96, 3]], [1, [380, 96, 3]], [4.6, [380, 190, 1.12]]), () => yard(s, t, hour, { front: () => { person(s, 'necro_tras', act(t, [0, [0, 1]]), 330, FLOOR + 6); person(s, 'volt_tras', act(t, [0, [0, 1]]), 420, FLOOR + 6); } }));
    },
  },
];

/** A primeira sirene com o jogador dentro: a mão que segurava a marmita fica vazia. */
const firstSiren: Shot[] = [{
  secs: 5.8, fadeIn: 0.15, fadeOut: 0.3, cues: [[0.9, siren], [1.75, () => sfx('blink')], [3, () => sfx('tick')]],
  draw(s, t) {
    const gone = span(t, 1.55, 1.95), hx = 640 + GRAB[2][0], hy = FLOOR + GRAB[2][1]; stage(s, camera(t, [0, [630, 246, 1.9]], [0.9, [630, 246, 1.9]], [1.6, [606, 246, 2.9]], [2.8, [606, 246, 2.9]], [4, [632, 214, 2.6]]), () => {
      yard(s, t, mixn(18, 17.2, ease(span(t, 0.9, 1.9))), { front: () => {
        const f = act(t, [0, 3], [1.05, 2], [3.2, 1], [4.4, 0]); if (gone < 1) for (let i = 0; i < 5; i++) put(s, 'marmita', 0, hx - gone * i * 26, hy - gone * i * 16, { alpha: (1 - gone) * (i ? 0.7 * gone : 1) });
        person(s, 'necro_pega', f, 640, FLOOR); s.glow(hx, hy + 14, 60 * spark(t, 1.55, 0.7), HOUR, 1);
      } }); sweep(s, span(t, 0.9, 2));
    }); ring(s, t, 0.9, 0.6);
  },
}];

// ---- o cartão, no escritório
const DIAL = [396, 106, 53] as const;
function ladder(s: Cine, x: number, top: number, foot: number): void { const { g } = s; for (const d of [-13, 11]) { g.fillStyle = '#1a100a'; g.fillRect(x + d - 1, top, 6, foot - top); g.fillStyle = '#8a5a34'; g.fillRect(x + d, top, 3, foot - top); } for (let y = top + 10; y < foot; y += 17) { g.fillStyle = '#1a100a'; g.fillRect(x - 10, y - 1, 22, 6); g.fillStyle = '#a8764a'; g.fillRect(x - 10, y, 22, 3); } }
function folder(s: Cine, x: number, y: number): void { poly(s, [[x - 22, y - 2], [x + 20, y - 6], [x + 24, y + 6], [x - 18, y + 10]], '#5a3a20'); poly(s, [[x - 18, y - 3], [x + 19, y - 7], [x + 21, y + 3], [x - 15, y + 7]], '#f4ead0'); }
function office(s: Cine, hour: number, draw: () => void): void { scenery(s, 'relogio_escritorio'); hands(s, DIAL[0], DIAL[1], DIAL[2], hour, '#1a1220', true); s.glow(DIAL[0], DIAL[1], 120, HOUR, 0.3); draw(); }
/** O cartão de ponto dela, em pontos a partir do meio. `stamp` de 0 a 1 bate o carimbo. */
function timecard(s: Cine, stamp: number, k = 1): void {
  const { g } = s; g.save(); g.scale(k, k); poly(s, [[-154, -96], [158, -96], [158, 102], [-154, 102]], '#1a1220', 0.5); poly(s, [[-158, -100], [140, -100], [158, -82], [158, 98], [-158, 98]], '#1a1220'); poly(s, [[-155, -97], [139, -97], [155, -81], [155, 95], [-155, 95]], '#f0e2bc'); poly(s, [[-155, -97], [139, -97], [155, -81], [155, -66], [-155, -66]], '#2e4a38');
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '22px BattleMages'; g.fillStyle = '#f0e2bc'; g.fillText('Cartão de ponto', -142, -82); g.fillStyle = '#1a1220'; for (const [i, l] of ['Nome: Crona', 'Função: corda', 'Entradas: 1.097', 'Saídas: 0'].entries()) { g.font = '24px BattleMages'; g.fillText(l, -142, -44 + i * 32); g.fillStyle = '#c8b48a'; g.fillRect(-142, -30 + i * 32, 284, 1); g.fillStyle = '#1a1220'; }
  if (stamp > 0) { g.save(); g.translate(58, 62); g.rotate(-0.1); const q = mixn(2.6, 1, Math.min(1, stamp)); g.scale(q, q); g.globalAlpha = Math.min(1, stamp * 1.4) * 0.92; g.strokeStyle = g.fillStyle = '#b5241c'; g.lineWidth = 4; g.strokeRect(-88, -19, 176, 38); g.font = '26px BattleMages'; g.textAlign = 'center'; g.fillText('COMPARECEU', 0, 1); g.restore(); } g.restore();
}
const card: Shot[] = [
  { // um minuto, com um dedo só
    secs: 11.2, fadeIn: 0.4, fadeOut: 0.06, cues: [[1, () => sfx('tick')], [1.4, () => sfx('tock')], [9, () => sfx('thud')]],
    lines: [say(1.6, 'Mais um minuto. Quanto dá com este?', 'apontador'), say(4.6, 'Passou de dezoito horas. Ontem ainda dava...', 'apontador'), say(7.8, 'Não diga “ontem” aqui. O encarregado não gosta.', 'apontador')],
    draw(s, t) {
      const back = spring(t, 1.35, 0.5), push = act(t, [0, 0], [1.2, 1], [2.2, 0], [7.6, 3], [9.8, 0]); stage(s, camera(t, [0, [396, 106, 3.2]], [1.8, [396, 106, 3.2]], [3.6, [396, 128, 1.75]], [7.6, [402, 122, 1.85]], [8.2, [410, 110, 2.4]], [11.2, [410, 110, 2.5]]), () => office(s, 17.2 - back * 0.0167 * 2, () => {
        ladder(s, 330, 150, 350); ladder(s, 470, 158, 350); put(s, 'apontador', push, 476, 216, { flip: true }); put(s, 'apontador', act(t, [0, 2], [4.2, 3], [4.9, 2], [7.7, 3]), 322, 222, { sq: 1 - 0.05 * spark(t, 7.8, 0.4) });
      }));
    },
  },
  { // alguém na porta. Os dois fogem, e a pasta fica
    secs: 4.8, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.2, () => sfx('omen')], [1.1, () => sfx('thud')], [1.4, () => sfx('blunder')], [1.8, () => sfx('leaves')]],
    draw(s, t) {
      const drop = span(t, 0.8, 1.15), run = span(t, 1.15, 3.2), y = (h: number): number => mixn(h, FLOOR - 4, drop ** 2), id = (a: boolean): string => (a ? 'apontador_anda' : 'apontador'); stage(s, camera(t, [0, [400, 200, 1.12]], [1.2, [390, 206, 1.2]], [3, [420, 206, 1.4]], [4.8, [430, 206, 1.5]]), () => office(s, 17.167, () => {
        ladder(s, 330, 150, 350); ladder(s, 470, 158, 350); if (t > 1) folder(s, 470, 176); for (const [i, x, h] of [[0, 330, 214], [1, 470, 222]] as const) if (run < 1) put(s, id(run > 0), run > 0 ? act(t, [0, steps(6), 15]) : 3, run > 0 ? mixn(x - 40, -90 - i * 40, run) : x - drop * 40, y(h) - Math.sin(drop * 3.14) * 16, { flip: run > 0 || i === 1 });
        for (let i = 0; i < 9; i++) { const q = span(t, 1.1 + i * 0.12, 3.4 + i * 0.15); if (q > 0 && q < 1) { const px = 456 + (i % 5) * 14 + Math.sin(t * 3 + i * 2) * 22, py = mixn(170, 350, q), w = 8 * Math.cos(t * 4 + i); poly(s, [[px - w, py - 5], [px + w, py - 8], [px + w, py + 5], [px - w, py + 8]], '#f4ead0'); } }
        person(s, t < 3 ? 'crona_anda' : 'crona_lado', t < 3 ? act(t, [0, steps(), 9]) : act(t, [3, 3], [4, 0]), mixn(790, 566, ease(span(t, 0, 3))), FLOOR, { flip: true }); person(s, t < 3 ? 'necro_anda' : 'necro_lado', t < 3 ? act(t, [0, steps(), 9]) : 0, mixn(880, 668, ease(span(t, 0.2, 3))), FLOOR + 4, { flip: true });
      }));
    },
  },
  { // a conta dela estava certa
    secs: 6.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.6, () => sfx('block')]], lines: [say(1.2, 'Todo dia sumia um minuto, e eu achava que tinha contado errado.', 'crona')],
    draw(s, t) { const lay = ease(span(t, 0.2, 0.8)); stage(s, camera(t, [0, [476, 282, 2.5]], [2.6, [480, 276, 2.4]], [3.4, [506, 252, 2.8]], [6.2, [508, 252, 2.9]]), () => office(s, 17.167, () => { ladder(s, 440, 300, 352); folder(s, 432, 294); person(s, 'crona_lado', act(t, [0, 4], [1, 2], [2.4, 0], [3.8, 2]), 514, FLOOR, { flip: true }); const x = mixn(458, 440, lay), y = mixn(286, 289, lay); poly(s, [[x - 14, y - 6], [x + 14, y - 8], [x + 17, y + 3], [x - 12, y + 6]], '#1c1038'); poly(s, [[x - 11, y - 6], [x + 13, y - 8], [x + 15, y], [x - 10, y + 3]], '#f6ecd2'); })); },
  },
  { // embaixo dos papéis, o nome dela
    secs: 9.4, fadeIn: 0.08, fadeOut: 0.06, cues: [[0.5, () => sfx('swing')], [0.9, () => sfx('swing')], [3.6, () => sfx('tick')], [6.2, () => { sfx('thud'); sfx('block'); }]],
    draw(s, t) {
      const { g } = s, k = Math.min(s.W / 640, s.H / 360); stage(s, [200, 330, 3], () => office(s, 17.167, () => wash(s, '#1a1a28', 0.66))); g.save(); g.translate(s.W / 2, s.H / 2); g.scale(k, k); const z = track(t, [0, 1.06], [3.2, 1.06], [4, 1.36], [5.8, 1.36], [6.6, 1.12], [9.4, 1.2]); g.scale(z, z); g.translate(0, track(t, [3.2, 0], [4, -32], [5.8, -32], [6.6, 0]));
      timecard(s, span(t, 6.05, 6.22)); for (const [i, at] of [0.4, 0.8].entries()) { const q = ease(span(t, at, at + 0.4)); g.save(); g.translate((i ? 1 : -1) * q * 520, -q * 60); g.rotate((i ? 0.5 : -0.6) * q + (i ? 0.04 : -0.05)); poly(s, [[-170, -108], [170, -108], [170, 108], [-170, 108]], i ? '#e4d6b2' : '#f6ecd2'); g.fillStyle = '#a89a78'; for (let l = 0; l < 7; l++) g.fillRect(-140, -78 + l * 24, 200 + ((l * 47) % 80), 5); g.restore(); } g.restore(); if (t > 6.2 && t < 6.3) s.shake(0.5);
    },
  },
  { // a alavanca de sair não se mexe
    secs: 7.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.9, () => sfx('block')], [2.1, () => sfx('thud')], [4.1, () => sfx('thud')], [4.5, () => sfx('chain')], [5.1, () => sfx('thud')]],
    draw(s, t) {
      const { g } = s, strain = t > 4.1 && t < 5.6 ? Math.sin(t * 34) * 1.6 : 0, tug = 5 * spark(t, 2.1, 0.4) + 7 * spark(t, 4.1, 0.4) + (t > 4.1 && t < 5.6 ? 4 : 0), inn = ease(span(t, 0.4, 0.9)); stage(s, camera(t, [0, [606, 240, 2.4]], [1.6, [606, 236, 2.4]], [2.1, [580, 262, 2.8]], [3.4, [580, 262, 2.8]], [4.1, [590, 244, 2.1]], [7.6, [586, 250, 2.3]]), () => office(s, 17.18, () => {
        if (inn < 1) poly(s, [[628, 180 - 26 * (1 - inn)], [654, 180 - 26 * (1 - inn)], [654, 190], [628, 190]], '#f0e2bc'); g.fillStyle = '#1a1220'; g.font = '14px BattleMages'; g.textAlign = 'center'; g.fillStyle = '#f0e2bc'; g.fillText('SAIR', 641, 236); g.save(); g.fillStyle = '#1a1220'; g.beginPath(); g.arc(606, 268, 14, 0, 7); g.fill(); g.fillStyle = '#a4acb8'; g.beginPath(); g.arc(606, 268, 11, 0, 7); g.fill(); g.translate(604, 268); g.rotate(-0.5 + tug * 0.012); g.fillStyle = '#1a1220'; g.fillRect(-42, -5, 44, 9); g.fillStyle = '#a4acb8'; g.fillRect(-41, -3, 42, 4); g.fillStyle = '#b5241c'; g.beginPath(); g.arc(-42, 0, 8, 0, 7); g.fill(); g.restore();
        person(s, 'crona_mao', act(t, [0, 0], [0.4, 2], [1.1, 1], [1.9, 2], [3, 0], [3.9, 2], [5.8, 0]), 500 + strain, FLOOR, { sq: 1 - tug * 0.008, rot: -tug * 0.008 }); person(s, 'necro_frente', act(t, [0, [0, 1]], [4.4, 2]), 420, FLOOR);
      }));
    },
  },
  { // ele devolve o cartão a ela
    secs: 5.4, fadeIn: 0.06, fadeOut: 0.5, cues: [[0.6, () => sfx('block')], [2.2, () => sfx('grab')]], lines: [say(1.6, 'Guarde. Ainda pode servir.', 'necromante')],
    draw(s, t) { const x = 604, [hx, hy] = GRAB[2]; stage(s, camera(t, [0, [566, 226, 2]], [2.2, [560, 236, 2.3]], [5.4, [540, 244, 2.7]]), () => office(s, 17.2, () => { const low = t > 2.6, cx = low ? track(t, [2.6, x - 68], [2.9, x - 68], [3.3, 530], [3.8, 532]) : x + hx - 8, cy = low ? track(t, [2.6, FLOOR - 82], [2.9, FLOOR - 82], [3.3, FLOOR - 68], [3.6, FLOOR - 68], [3.8, FLOOR - 50]) : FLOOR + hy - 10; poly(s, [[cx - 11, cy - 7], [cx + 11, cy - 7], [cx + 11, cy + 8], [cx - 11, cy + 8]], '#1a1220'); poly(s, [[cx - 9, cy - 5], [cx + 9, cy - 5], [cx + 9, cy + 6], [cx - 9, cy + 6]], '#f0e2bc'); person(s, 'necro_pega', act(t, [0, 2], [1, 3], [2.6, 1], [4.4, 0]), x, FLOOR); person(s, 'crona_lado', act(t, [0, 2], [1.4, 0], [2.5, 4], [3.8, 2]), 468, FLOOR); })); },
  },
];

// ---- o fim
const lever = (s: Cine, x: number, q: number, side: number): void => { const { g } = s; g.fillStyle = '#141020'; g.fillRect(x - 15, 232, 30, 46); g.fillStyle = '#4a4458'; g.fillRect(x - 13, 234, 26, 42); g.fillStyle = '#f0e2bc'; g.font = '12px BattleMages'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SAIR', x, 269); g.save(); g.translate(x, 250); g.rotate(side * mixn(0.7, 2.3, q)); g.fillStyle = '#141020'; g.fillRect(-4, -36, 8, 38); g.fillStyle = '#a4acb8'; g.fillRect(-2, -35, 4, 36); g.fillStyle = '#b5241c'; g.beginPath(); g.arc(0, -37, 7, 0, 7); g.fill(); g.restore(); };
/** A casa vista da rua, à noite: a janela grande, e os dois lendo do lado de dentro. */
function house(s: Cine, t: number, o: { lit: number; read?: number; dawn?: number; front?: () => void }): void {
  const { g } = s, dawn = o.dawn ?? 0; yard(s, t, 21); g.fillStyle = '#e8c874'; g.fillRect(556, 172, 148, 108); g.fillStyle = '#e8b060'; g.fillRect(560, 176, 140, 100); wash(s, '#e0a0a0', 0); g.save(); g.beginPath(); g.rect(560, 176, 140, 100); g.clip(); g.fillStyle = '#c88a50'; g.fillRect(560, 250, 140, 30); put(s, 'casal_le', o.read ?? 0, 630, 284, { k: 0.62 }); g.globalAlpha = 1 - o.lit; g.fillStyle = '#0c1030'; g.fillRect(556, 172, 148, 108); g.restore();
  g.fillStyle = '#1a0e10'; for (const [x, y, w, h] of [[552, 168, 156, 6], [552, 274, 156, 8], [552, 168, 6, 112], [702, 168, 6, 112], [628, 172, 4, 104]] as const) g.fillRect(x, y, w, h); s.glow(630, 226, 150, '#ffb050', o.lit * 0.25); o.front?.(); wash(s, '#ffb0a0', dawn * 0.35, 'lighter');
}
const RED = '#f7a8c4', shop = (s: Cine, t: number): void => {
  const { g } = s; for (const [y, h, c] of [[0, 400, '#e8b0a0'], [0, 120, '#f4c8b0'], [330, 70, '#8a6a74']] as const) { g.fillStyle = c; g.fillRect(0, y, 760, h); } g.fillStyle = '#7a4a58'; for (let i = 0; i < 20; i++) g.fillRect(i * 44 - 20, 344 + (i % 3) * 16, 40, 2); g.fillStyle = '#c86a8a'; g.fillRect(300, 90, 420, 246); g.fillStyle = '#9a4468'; g.fillRect(300, 318, 420, 18); g.fillStyle = '#fbe0ea'; g.fillRect(330, 170, 210, 120); g.fillStyle = '#5a2440'; g.fillRect(590, 160, 96, 176);
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#fff0f4' : RED; g.beginPath(); g.moveTo(290 + i * 37, 104); g.lineTo(327 + i * 37, 104); g.lineTo(327 + i * 37, 138); g.arc(308.5 + i * 37, 138, 18.5, 0, 3.15); g.fill(); }
  for (let r = 0; r < 2; r++) { g.fillStyle = '#9a4468'; g.fillRect(334, 224 + r * 56, 202, 5); for (let i = 0; i < 7; i++) { const x = 352 + i * 28, y = 224 + r * 56; g.fillStyle = '#ffffff'; g.fillRect(x - 9, y - 30, 18, 30); g.fillStyle = i % 2 ? '#ff7aa8' : '#ff9ec0'; g.fillRect(x - 7, y - 20 - ((i * 5) % 7), 14, 20 + ((i * 5) % 7)); g.fillStyle = '#c86a8a'; g.fillRect(x - 6, y - 34, 12, 4); s.glow(x, y - 12, 14, '#ff7aa8', 0.4 + 0.2 * Math.sin(t * 3 + i)); } }
};
const ending: Shot[] = [
  { // sair, desta vez
    secs: 6.6, fadeIn: 0.8, fadeOut: 0.05, cues: [[1.6, () => { sfx('thud'); sfx('block'); }], [2, () => sfx('gate')], [2.8, () => sfx('gate')]],
    draw(s, t) {
      const q = spring(t, 1.5, 0.5), open = ease(span(t, 2, 3.8)); stage(s, camera(t, [0, [482, 236, 2.5]], [1.3, [478, 240, 2.6]], [2.4, [380, 216, 1.3]], [6.6, [380, 210, 1.14]]), () => yard(s, t, 18, { open, front: () => {
        for (const [i, id] of ['turno_0', 'turno_1', 'turno_2', 'turno_0'].entries()) { const k = span(t, 3.2 + i * 0.7, 6.4 + i * 0.7); if (k > 0) person(s, id, act(t + i * 0.2, [0, steps(6), 9]), 380 + (i % 2 ? 1 : -1) * k * 330, mixn(338, 372, Math.min(1, k * 3)), { flip: i % 2 === 0, k: mixn(0.86, 1, Math.min(1, k * 3)) }); }
        lever(s, 278, q, -1); lever(s, 482, q, 1); person(s, 'necro_frente', act(t, [0, 3], [1.4, 0], [3, 1]), 222, FLOOR, { flip: true }); person(s, 'crona_mao', act(t, [0, 2], [1.4, 3], [2.4, 0]), 548, FLOOR, { flip: true, sq: 1 - 0.06 * spark(t, 1.6, 0.4) });
      } }));
    },
  },
  { // cada um pega o seu relógio, e nenhum marca a mesma hora
    secs: 4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.4, () => sfx('clock')], [1.2, () => sfx('tock')], [2, () => sfx('clock')], [2.8, () => sfx('tock')]],
    draw(s, t) { stage(s, [380, 260, 2.6], () => yard(s, t, 18, { open: 1, front: () => wash(s, '#1a1430', 0.6) })); const { g } = s, k = Math.min(s.W / 640, s.H / 360); g.save(); g.translate(s.W / 2, s.H / 2); g.scale(k, k); for (const [i, h] of [3.2, 9.75, 6.4, 0.6, 7.9].entries()) { const y = mixn(260, [-10, 26, -22, 30, -4][i]!, spring(t, 0.15 + i * 0.35, 0.6)), x = (i - 2) * 116; g.strokeStyle = '#d8a848'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 60); g.quadraticCurveTo(x + 12, y - 120, x + 4, -240); g.stroke(); watch(s, x, y, 48, h + Math.floor(t * 1.25) * 0.0167); } g.restore(); },
  },
  { // eles sempre se cruzam no portão. Hoje, vão para o mesmo lado
    secs: 9.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[2, () => sfx('thud')], [5.2, () => sfx('clock')], [5.4, () => sfx('bell')]], lines: [say(6, 'Eu nunca tinha visto as seis e um deste dia.', 'crona')],
    draw(s, t) {
      const meet = t > 1.7 && t < 3.8, off = span(t, 3.8, 8.8), nx = off > 0 ? mixn(338, 640, off) : mixn(210, 338, span(t, 0, 1.7)), ix = off > 0 ? mixn(420, 706, off) : mixn(560, 420, span(t, 0, 1.7)), late = t > 5.2; stage(s, camera(t, [0, [380, 262, 1.9]], [3.4, [380, 258, 2]], [5, [390, 150, 1.6]], [5.8, [380, 104, 2.5]], [9.4, [380, 104, 2.6]]), () => yard(s, t, late ? 18.0167 : 18, { open: 1, front: () => {
        person(s, 'nonato_volta', meet ? 0 : act(t, [0, steps(6), 9]), nx, FLOOR + 6, { sq: 1 - 0.04 * hop(t, 2, 0.5) }); person(s, meet ? 'ivone_beija' : 'ivone_anda', meet ? act(t, [1.7, 0], [2, 1], [2.5, 0]) : act(t, [0, steps(6), 9]), ix, FLOOR + 2, { flip: off <= 0 && t < 3.3 }); s.glow(380, 84, 80 * spark(t, 5.2, 1.4), HOUR, 1);
      } }));
    },
  },
  { // a cozinha, tarde
    secs: 5.6, fadeIn: 0.5, fadeOut: 0.06, cues: [[0.8, () => sfx('tick')], [1.8, () => sfx('tick')], [2.6, () => sfx('gate')]],
    draw(s, t) { stage(s, camera(t, [0, [470, 272, 2.6]], [1.8, [466, 270, 2.5]], [3.2, [460, 290, 1.32]], [5.6, [464, 290, 1.36]]), () => kitchen(s, { t, hour: 22.2, plates: [1, 1, 1], candle: 3, lit: false, door: ease(span(t, 2.6, 3.2)), outside: () => put(s, 'nonato_volta', 0, 634, 346, { flip: true }), front: () => { put(s, 'dalva_dorme', Math.floor(t * 0.9) % 2, 500, 306, { flip: true }); s.glow(500, 270, 90, '#5a6ad0', 0.5); person(s, t > 3.6 ? 'volt_psiu' : 'volt_senta', t > 3.6 ? 0 : Math.floor(t * 0.7) % 2, 296, FLOOR + 1); } })); },
  },
  { // como no primeiro dia, com um braço só. E não dá
    secs: 12.4, fadeIn: 0.06, fadeOut: 0.3, cues: [[1.6, () => sfx('grab')], [2.7, () => sfx('grab')], [4.6, () => sfx('grab')], [6.1, () => sfx('heartfall')], [8.4, () => sfx('tick')]],
    draw(s, t) {
      const f = act(t, [0, 0], [1.5, 0], [1.8, 1], [2.1, 0], [2.7, 1], [3.05, 0], [3.4, 2], [4.5, 3], [5.1, 4], [6, 5]), go = t > 8.4, held = t > 4.5, x = go ? mixn(520, 330, span(t, 8.4, 12.6)) : held ? 520 : 542, pull = t < 3.05 ? Math.max(spark(t, 1.8, 0.3), spark(t, 2.7, 0.35)) : 0, shake = pull > 0 ? Math.sin(t * 40) * 0.9 : 0;
      stage(s, camera(t, [0, [540, 250, 1.8]], [1.4, [516, 262, 2.1]], [4.6, [512, 262, 2.2]], [5.8, [512, 296, 1.9]], [7, [502, 342, 2.7]], [8.2, [502, 342, 2.7]], [9.4, [450, 262, 1.6]], [12.4, [390, 262, 1.5]]), () => kitchen(s, { t, hour: 22.2, plates: [1, 1, 1], candle: 3, lit: false, door: 1, front: () => {
        if (t < 1.4) person(s, 'nonato_volta', act(t, [0, steps(6), 8], [1.3, 0]), mixn(640, 542, ease(span(t, 0, 1.3))), FLOOR + 10, { flip: true }); else person(s, go ? 'nonato_colo' : 'nonato_tenta', go ? act(t, [8.4, steps(6), 6]) : f, x, FLOOR + 10, { flip: true, sq: 1 + 0.03 * spark(t, 5.1, 0.4) }); if (!held) put(s, 'dalva_dorme', Math.floor(t * 0.9) % 2, 500 + shake, 306 - pull * 5, { flip: true }); s.glow(x - 30, 260, 130, '#6a7ae0', 0.5);
      } }));
    },
  },
  { // os sapatos que ela usava ontem, e um caderno que não é da casa
    secs: 9, fadeIn: 0.3, fadeOut: 0.1, cues: [[1.4, () => sfx('grab')], [2.8, () => sfx('heartfall')], [7, () => sfx('block')], [7.4, () => sfx('memory')]],
    draw(s, t) {
      const found = t > 6.6, x = track(t, [4, 176], [6.4, 560]), move = t > 4 && t < 6.4; stage(s, camera(t, [0, [196, 296, 2.8]], [1.6, [190, 272, 2.6]], [3.6, [192, 256, 2.8]], [6.2, [560, 270, 1.9]], [7.2, [600, 300, 2.8]], [9, [600, 304, 3]]), () => kitchen(s, { t, hour: 22.4, door: 1, plates: [1, 1, 1], candle: 3, lit: false, front: () => {
        poly(s, [[40, 288], [52, 288], [52, 366], [40, 366]], '#3a241c'); poly(s, [[50, 318], [160, 318], [164, 356], [50, 356]], '#743c74'); poly(s, [[50, 314], [92, 314], [92, 326], [50, 326]], '#f4ead0'); poly(s, [[158, 308], [168, 308], [168, 368], [158, 368]], '#3a241c');
        poly(s, [[606, 350], [634, 348], [638, 358], [608, 360]], '#1c1038'); poly(s, [[608, 348], [632, 346], [635, 354], [610, 356]], '#4a3080'); s.glow(620, 350, 40 * span(t, 5, 7), '#b9a6ff', 0.8); if (t < 1.4) put(s, 'sapatinhos', 0, 218, 366);
        person(s, move ? 'ivone_leva' : 'ivone_sapatos', move ? act(t, [0, steps(6), 8]) : found ? act(t, [6.6, 2], [7.4, 1]) : act(t, [0, 0], [1.4, 1], [2, 2], [2.8, 3]), x, FLOOR + 8); s.glow(x, 260, 120, '#6a7ae0', 0.4);
      } })); },
  },
  { // do lado de fora, os que não entraram
    secs: 6, fadeIn: 0.3, fadeOut: 0.06, lines: [say(1.6, 'No primeiro dia ele usava um braço só.', 'crona')], cues: [[0.4, () => sfx('memory')]],
    draw(s, t) { stage(s, camera(t, [0, [600, 220, 2]], [1.4, [590, 226, 1.9]], [6, [556, 244, 2.2]]), () => house(s, t, { lit: 1, read: act(t, [0, [0, 1], 0.8]), front: () => { person(s, 'necro_frente', act(t, [0, 0], [3.8, 2]), 418, FLOOR); person(s, 'crona_cha', act(t, [0, 0], [1.2, 1], [3.6, 4], [5, 0]), 528, FLOOR + 4); } })); },
  },
  { // pela janela: ele ri, e ela enxuga o rosto
    secs: 5.8, fadeIn: 0.1, fadeOut: 0.1, cues: [[0.3, () => sfx('memory')]],
    draw(s, t) { stage(s, camera(t, [0, [630, 226, 3.4]], [5.8, [630, 230, 4]]), () => house(s, t, { lit: 1, read: act(t, [0, 0], [1.2, 1], [2, 2], [3.6, 3]) })); },
  },
  { // ela quer ficar até o fim do dia
    secs: 9.6, fadeIn: 0.1, fadeOut: 0.06, cues: [[0.5, () => sfx('thud')], [1.1, () => sfx('thud')], [6.6, () => sfx('tock')]], lines: [say(1.5, 'Espere. Eles ainda não apagaram a luz.', 'crona')],
    draw(s, t) { const lit = t < 6.6 ? 1 : 0, off = track(t, [0.2, 418], [1.4, 362], [2.6, 362], [3.8, 418]), walking = (t > 0.2 && t < 1.4) || (t > 2.6 && t < 3.8); stage(s, camera(t, [0, [500, 236, 1.9]], [4, [520, 236, 1.9]], [6, [570, 226, 1.75]], [9.6, [572, 226, 1.82]]), () => house(s, t, { lit, front: () => { person(s, walking ? 'necro_anda' : 'necro_frente', walking ? act(t, [0, steps(), 8]) : act(t, [0, 0], [4, 0], [7.6, 2]), off, FLOOR, { flip: t > 0.2 && t < 2.4 }); person(s, 'crona_cha', act(t, [0, 0], [1.4, 1], [4, 0], [7.2, 1], [8.4, 4]), 528, FLOOR + 4); } })); },
  },
  { // a primeira vez que um chá esfria
    secs: 4.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[1.7, () => sfx('blink')]], lines: [say(2.3, 'Esfriou.', 'crona')],
    draw(s, t) { stage(s, camera(t, [0, [532, 256, 3.1]], [4.4, [532, 254, 3.3]]), () => house(s, t, { lit: 0, front: () => person(s, 'crona_cha', act(t, [0, 0], [0.5, 2], [0.9, 3], [1.7, 5], [3.6, 4]), 528, FLOOR + 4, { sq: 1 - 0.05 * spark(t, 1.7, 0.3) }) })); },
  },
  { // e ela o toma até o fundo
    secs: 7.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[3.1, () => sfx('block')]], lines: [say(4, 'O que acontece amanhã?', 'necromante')],
    draw(s, t) {
      if (t < 3.2) { stage(s, [532, 256, 3], () => house(s, t, { lit: 0, front: () => wash(s, '#10122c', 0.5) })); const { g } = s, k = Math.min(s.W / 640, s.H / 360); g.save(); g.translate(s.W / 2, s.H / 2); g.scale(k, k); const leave = 420 * ease(span(t, 2.5, 3.1)); g.translate(0, 26 - 10 * spring(t, 0.3, 0.6)); g.rotate(-0.16 * Math.sin(span(t, 0.3, 2.4) * 3.14)); put(s, 'mao_crona', 0, 176 + leave, -24); put(s, 'xicara', act(t, [0, 0], [0.7, 1], [1.4, 2], [2.1, 3]), 0, 0, { k: 1.7 }); put(s, 'mao_crona_dedos', 0, 176 + leave, -24); g.restore(); }
      else stage(s, camera(t, [3.2, [486, 226, 1.9]], [7.4, [480, 222, 2.05]]), () => house(s, t, { lit: 0, dawn: span(t, 3.2, 9), front: () => { person(s, 'necro_frente', act(t, [3.2, 2], [3.8, 0], [6, 1]), 418, FLOOR); person(s, 'crona_cha', act(t, [3.2, 4], [5.4, 1]), 528, FLOOR + 4); } }));
    },
  },
  { // o céu clareia, e ela não sabe o que vem
    secs: 8.4, fadeIn: 0.2, fadeOut: 1, cues: [[5, () => sfx('memory')]], lines: [say(1.6, 'Eu não sei.', 'crona'), say(5.2, 'Interessante.', 'crona')],
    draw(s, t) {
      const up = ease(span(t, 0.4, 7)); stage(s, camera(t, [0, [520, 246, 2.8]], [3.4, [520, 240, 2.7]], [6, [430, 176, 1.4]], [8.4, [420, 168, 1.3]]), () => { yard(s, t, 17.4); const { g } = s; g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#2a2c64'; g.globalAlpha = 0.85 * (1 - up); g.fillRect(-20, -20, 800, 440); g.restore(); person(s, 'necro_tras', act(t, [0, [0, 1]]), 396, FLOOR); person(s, 'crona_lado', act(t, [0, 0], [0.8, 3], [3.6, 0], [4.8, 3]), 516, FLOOR + 4, { flip: true }); s.glow(620, 190, 300 * up, '#ffc080', 0.5); });
    },
  },
  { // a máquina que espera
    secs: 11, fadeIn: 0.8, fadeOut: 0.6, cues: [[0.5, () => sfx('gate')], [2, () => sfx('omen')], [8.6, () => sfx('chain')], [10, () => sfx('seal')]],
    lines: [say(0.7, 'Quebraram o relógio, senhor.', 'apontador'), say(3.1, 'Quanto ele juntou?', 'barao'), say(5.2, 'Três anos, de uma cidade inteira.', 'apontador'), say(8, 'Tragam a ampulheta.', 'barao')],
    draw(s, t) { machine(s, t, 11, span(t, 8.4, 10.2)); },
  },
  { // na manhã seguinte
    secs: 8.6, fadeIn: 0.7, fadeOut: 0.06, cues: [[0.4, () => sfx('leaves')]], lines: [say(2, 'Na manhã seguinte, a cidade inteira saiu para comprar sapatos.')],
    draw(s, t) {
      if (t < 1.8) { stage(s, [160, 344, 3], () => shop(s, t)); const { g } = s, k = Math.min(s.W / 640, s.H / 360); g.save(); g.translate(s.W / 2, s.H / 2); g.scale(k, k); put(s, 'pe_apertado', 0, -20, 112, { k: 1.42, rot: 0.02 * Math.sin(t * 9) }); g.restore(); return; }
      stage(s, camera(t, [1.8, [150, 262, 2]], [4.8, [220, 256, 1.6]], [8.6, [330, 240, 1.24]]), () => { shop(s, t); for (const [i, [id, x]] of ([['fila_0', 274], [girl(3, 'reta'), 214], ['fila_1', 152], ['fila_2', 96], ['fila_0', 38]] as const).entries()) { if (i === 1) person(s, 'ivone_anda', 0, x - 44, 352); person(s, id, i === 1 ? 0 : act(t + i * 0.9, [0, [0, 1], 0.6]), x, 362, { up: i === 1 ? 0 : hop((t + i * 0.8) % 3.4, 0.4, 0.3) * 5, flip: i === 4 }); } });
    },
  },
  { // do outro lado da rua. Ele entra com os sapatinhos dela e sai de mãos vazias, sorrindo
    secs: 9.2, fadeIn: 0.1, fadeOut: 0.6, cues: [[2.6, () => sfx('love')], [3.4, () => sfx('charm')], [5, () => sfx('love')], [7.2, () => sfx('charm')]],
    draw(s, t) {
      const inn = span(t, 0.2, 2.6), out = span(t, 4.8, 7.4), inside = t > 2.6 && t < 4.8; stage(s, camera(t, [0, [500, 250, 1.4]], [2.6, [560, 246, 1.6]], [4.8, [560, 246, 1.6]], [6.8, [470, 262, 2]], [7.4, [430, 262, 2.6]], [9.2, [430, 262, 2.8]]), () => {
        shop(s, t); if (inside) s.glow(638, 250, 140 * spark(t, 3.3, 1.2), '#ff7aa8', 1); if (!inside && t < 2.6) { const x = mixn(330, 634, inn); person(s, 'pai_loja', act(t, [0, steps(6), 7]), x, 360); } else if (t >= 4.8) { const x = mixn(634, 150, out); person(s, 'pai_sai', act(t, [0, steps(6), 9]), x, 360, { flip: true, up: hop((t * 1.6) % 1, 0, 0.6) * 6 }); }
        const lay = ease(span(t, 2.9, 3.5)), back = ease(span(t, 3.8, 4.4)); // de dentro, o braço dele põe os sapatos na vitrine
        if (t > 3.5) { s.glow(430, 266, 40, '#ffffff', 0.4); poly(s, [[396, 283], [470, 283], [474, 292], [392, 292]], '#9a4468'); put(s, 'sapatinhos', 0, 432, 284); }
        if (t > 2.9 && t < 4.4) {
          const { g } = s, x = mixn(mixn(570, 448, lay), 580, back), y = 262; g.save(); g.beginPath(); g.rect(300, 180, 239, 103); g.clip(); if (t <= 3.5) put(s, 'sapatinhos', 0, x - 16, y + 22);
          poly(s, [[x + 6, y - 9], [x + 150, y - 20], [x + 150, y + 18], [x + 6, y + 9]], '#1a1220'); poly(s, [[x + 7, y - 6], [x + 150, y - 17], [x + 150, y + 15], [x + 7, y + 6]], '#7a4e30'); poly(s, [[x + 7, y + 1], [x + 150, y + 2], [x + 150, y + 15], [x + 7, y + 6]], '#4f3020');
          for (const [r, c] of [[9.5, '#1a1220'], [7, '#c98a64']] as const) s.dot(x, y, r, c); g.restore();
        }
      });
    },
  },
  eyes('amora', 2.1),
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.7, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.4, until: 5, kicker: 'Em breve · Capítulo 7', name: 'O Parque Encantado', sub: 'Todos sorriem, e ninguém sabe por quê.', color: '#ff9ec0' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 6, 130 + t * 30, '#c86a8a', 0.7); for (let i = 0; i < 40; i++) { const q = (t * (0.12 + rnd(i) * 0.2) + rnd(i + 5)) % 1, x = rnd(i + 60) * s.W + Math.sin(t + i) * 12, y = s.H - q * s.H, r = 3 + rnd(i) * 5; s.dot(x - r * 0.4, y, r, '#ff9ec0', Math.sin(q * 3.14)); s.dot(x + r * 0.4, y, r, '#ff9ec0', Math.sin(q * 3.14)); s.dot(x, y + r * 0.5, r, '#ff7aa8', Math.sin(q * 3.14)); } },
  },
];

/** Folhas das cenas do Relógio: as da chegada, e as que podem vir baixando durante o jogo. */
export const KITCHEN = ['relogio', 'relogio_gente', 'relogio_torre', 'relogio_parque', 'cena_relogio_lar', 'cena_relogio_portao'] as const, TOWER = ['cena_relogio_pendulo', 'cena_relogio_escritorio', 'cena_relogio_mostrador', 'foes', 'posters_cronometro'] as const;
export const RELOGIO = { abertura: arrival, sirene: firstSiren, encontro: CRONA_SHOTS.meeting, resgate: CRONA_SHOTS.rescue, cartao: card, chefe: CHRONO_SHOTS.awakening, metade: CHRONO_SHOTS.breaking, fim: [...CHRONO_SHOTS.fall, ...ending] } as const satisfies Record<string, readonly Shot[]>;
