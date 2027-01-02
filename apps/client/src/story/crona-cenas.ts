import { sfx } from '../audio/sfx.ts';
import { type Cine, type Shot, ease, mixn, span } from '../ui/cine.ts';
import { FLOOR, act, camera, hop, impact, person, put, say, scenery, spark, spring, stage, steps, track, wash } from './atuar.ts';
import { mageCard } from './mage-card.ts';
import { sparks } from './mor-cenas.ts';
import { type Pt, poly } from './neve.ts';
import { HOUR, hands, ring, rope, siren, sweep, vapor } from './relogio-palco.ts';
import { bolt, string } from './tempestade.ts';

/** As cenas da Crona: o encontro na sala do pêndulo, a corda que sobe antes do braço, e o laço vazio. */
const HERS = 372, CUPS: readonly Pt[] = [[446, 298], [498, 298], [550, 298]], PEG: Pt = [326, -20];
/** O pulso dela em cada quadro de `crona_corda`, medido a partir do pé. */
const WRIST: readonly Pt[] = [[-38, -44], [-38, -58], [-38, -74], [-52, -100], [-50, -131], [-43, -164]];
interface Room { t: number; hour: number; /** Quantas xícaras estão cheias, de 0 a 3. */ hot?: number; cups?: readonly number[]; dark?: number; behind?: () => void; front?: () => void }
function room(s: Cine, o: Room): void {
  scenery(s, 'relogio_pendulo'); hands(s, 380, 142, 108, o.hour, '#1a1030'); s.glow(380, 142, 170, '#c8a0ff', 0.25); o.behind?.();
  for (const i of o.cups ?? [0, 1, 2]) { const [x, y] = CUPS[i]!; put(s, 'xicarinha', 0, x, y); if (i < (o.hot ?? 3)) vapor(s, o.t + i, x, y - 14, 0.9); }
  wash(s, '#2a1c50', o.dark ?? 0); o.front?.();
}
/** A Crona presa: o quadro do braço, e a corda que vai do teto ao pulso. */
function tied(s: Cine, f: number, x: number, y: number, o: { up?: number; sag?: number; peg?: Pt; tight?: Pt } = {}): void { const w = WRIST[f]!, up = o.up ?? 0, end: Pt = [x + w[0], y + w[1] - up]; rope(s, o.peg ?? [x + PEG[0] - HERS, PEG[1]], end, o.sag ?? 0); person(s, 'crona_corda', f, x, y, { up }); }
/** Um close: o cenário escurecido ao fundo, e o objeto em pontos a partir do centro da tela. */
function close(s: Cine, eye: readonly [number, number, number], hour: number, dark: number, draw: () => void): void { stage(s, eye, () => { scenery(s, 'relogio_pendulo'); hands(s, 380, 142, 108, hour, '#1a1030'); wash(s, '#1c1238', dark); }); const { g } = s, k = Math.min(s.W / 640, s.H / 360); g.save(); g.translate(s.W / 2, s.H / 2); g.scale(k, k); draw(); g.restore(); }
const guests = (s: Cine, t: number, o: { necro?: number; volt?: number; nx?: number; vx?: number; what?: string } = {}): void => { person(s, 'necro_frente', o.necro ?? act(t, [0, [0, 1]]), o.nx ?? 96, FLOOR); person(s, o.what ?? 'volt_frente', o.volt ?? act(t, [0, [1, 0]]), o.vx ?? 212, FLOOR + 6); };
const mirage = (s: Cine, id: string, f: number, x: number, y: number, a: number, flip = false): void => { put(s, id, f, x, y, { tint: '#b9a6ff', tk: 0.72, alpha: a, flip }); };

const meeting: Shot[] = [
  { // de costas, servindo três xícaras. Uma miragem já entrega a primeira
    secs: 9.6, fadeIn: 0.8, fadeOut: 0.06, cues: [[0.4, () => sfx('clock')], [1.4, () => sfx('clock')], [2.4, () => sfx('clock')], [3.4, () => sfx('thud')], [6.9, () => sfx('blink')]],
    lines: [say(3.6, 'Você costuma chegar pela outra porta.', 'crona'), say(6.9, 'Só existe uma porta.', 'necromante')],
    draw(s, t) {
      const pour = act(t, [0, 2], [1.1, 3], [1.8, 2], [2.6, 1], [3.4, 0]), walk = span(t, 2, 3.7), nx = mixn(-60, 96, ease(walk)); stage(s, camera(t, [0, [452, 268, 2.7]], [1.4, [452, 268, 2.7]], [3.8, [300, 230, 1.14]], [6.8, [290, 230, 1.18]], [7.6, [250, 226, 1.36]]), () => {
        room(s, { t, hour: 17.78 + t / 900, hot: t < 1.2 ? 1 : t < 2 ? 2 : 3, cups: t > 6.6 ? [1, 2] : [0, 1, 2], front: () => {
          rope(s, PEG, [HERS - 38, FLOOR - 46], 14); if (pour) { put(s, 'bule', pour > 1 ? 1 : 0, HERS + 50, FLOOR - 82); if (pour === 3) { s.g.fillStyle = '#b8682e'; s.g.fillRect(HERS + 76, FLOOR - 80, 3, 18); } }
          person(s, 'crona_costas', pour, HERS, FLOOR, { up: hop(t, 8.6, 0.3) * 0 }); const m = span(t, 5.2, 6.6); if (t > 5.2) { const x = mixn(HERS + 10, 292, ease(m)); mirage(s, m < 1 ? 'crona_anda' : 'crona_mao', m < 1 ? act(t, [0, steps(), 10]) : 2, x, FLOOR, 0.6 * Math.min(1, m * 5), true); if (m > 0.2) put(s, 'xicarinha', 0, x - (m < 1 ? 44 : 65), FLOOR - 64); }
          person(s, walk < 1 ? 'necro_anda' : 'necro_frente', walk < 1 ? act(t, [0, steps(), 9]) : act(t, [3.7, 0], [6.7, 2], [8.4, 0]), nx, FLOOR); person(s, walk < 1 ? 'volt_anda' : 'volt_frente', walk < 1 ? act(t, [0, steps(), 9]) : act(t, [3.7, 0], [5.6, 5], [7.4, 2]), nx + 106, FLOOR + 6);
        } });
      });
    },
  },
  { // ela se vira, com a xícara na mão, e responde como quem lê uma lista
    secs: 5.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.3, () => sfx('block')]], lines: [say(0.8, 'Nesta tarde, sim. Nas outras, você derruba a parede.', 'crona')],
    draw(s, t) {
      const [turned, x] = [t > 0.45, HERS]; stage(s, camera(t, [0, [388, 238, 2.1]], [2.4, [384, 246, 2.2]], [2.7, [384, 252, 2.75]], [5.6, [384, 252, 2.9]]), () => {
        room(s, { t, hour: 17.8, behind: () => { for (const [i, at] of [2.5, 3, 3.5].entries()) if (t > at) mirage(s, 'crona_lado', 3 - i, x + [-96, 92, -160][i]!, FLOOR - 8, 0.42 * ease(span(t, at, at + 0.3)) * (1 - 0.5 * span(t, 4.6, 5.4)), i !== 0); }, front: () => { rope(s, PEG, [x - 38, FLOOR - 44], 12); person(s, turned ? 'crona_cha' : 'crona_costas', turned ? act(t, [0.45, 0], [1.3, 1], [2.6, 0], [4.6, 1]) : 0, x, FLOOR, { sq: turned ? 1 - 0.05 * Math.sin(spring(t, 0.45, 0.4) * 3.14) : 1 }); } });
      });
    },
  },
  { // o Voltaire não veio para o chá
    secs: 3.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.5, () => sfx('zap')]], lines: [say(0.7, 'É você quem faz o dia voltar?', 'voltaire')],
    draw(s, t) { stage(s, camera(t, [0, [176, 220, 1.9]], [0.6, [176, 220, 1.9]], [0.9, [206, 208, 2.5]], [3.6, [208, 208, 2.6]]), () => { room(s, { t, hour: 17.82, front: () => guests(s, t, { volt: act(t, [0, 2], [0.5, 5], [0.7, 4]), vx: 212 + 10 * spring(t, 0.7, 0.4), necro: act(t, [0, 0], [1.6, 2]) }) }); }); },
  },
  { // e ela abre caminho para a corda
    secs: 7.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[3.1, () => sfx('swing')], [5, () => sfx('thud')], [5.3, () => sfx('chain')]],
    lines: [say(0.5, 'Todo dia, às seis. Chegue um pouco para o lado, por favor, que a corda passa aí.', 'crona')],
    draw(s, t) {
      const go = ease(span(t, 4.4, 5)); stage(s, camera(t, [0, [350, 236, 2]], [2.6, [350, 236, 2]], [3.8, [286, 214, 1.4]], [7.4, [280, 206, 1.42]]), () => {
        room(s, { t, hour: 17.85, front: () => { person(s, 'necro_frente', act(t, [0, 0], [3.2, 3], [5.4, 0]), 88, FLOOR); rope(s, [PEG[0] - 30, -20], [HERS - 34, FLOOR - 48], 20 - 34 * go + Math.sin(t * 5) * 6 * spark(t, 4.9, 1.4)); person(s, 'volt_frente', act(t, [0, 4], [3.3, 3], [4.4, 5], [5.2, 2]), mixn(262, 206, go), FLOOR + 6, { up: hop(t, 4.4, 0.6) * 12 }); const f = act(t, [0, 0], [1.6, 1], [2.9, 2], [5.6, 0]); person(s, f < 2 ? 'crona_cha' : 'crona_mao', f < 2 ? f : 1, HERS, FLOOR, { flip: f === 2 }); } });
      });
    },
  },
  { // ele perde a paciência
    secs: 4.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.3, () => sfx('zap')], [0.35, () => sfx('thud')]], lines: [say(0.4, 'Então pare! Tem uma menina esperando o pai lá embaixo.', 'voltaire')],
    draw(s, t) { stage(s, camera(t, [0, [226, 200, 2.9]], [0.3, [226, 200, 2.9]], [0.5, [232, 204, 2.3]], [4.6, [244, 206, 2.15]]), () => { room(s, { t, hour: 17.9, front: () => { guests(s, t, { vx: mixn(206, 238, spring(t, 0.3, 0.4)), volt: act(t, [0, 5], [0.3, 4], [2.3, 3], [3, 4]), necro: act(t, [0, 0], [0.5, 1], [2.4, 2]) }); for (let i = 0; i < 3; i++) if (Math.floor(t * 9 + i) % 4 === 0 && t < 1.2) bolt(s, [310, 160], [330 + i * 18, 120 + i * 40], 0.8, Math.floor(t * 12) + i, 2); } }); }); if (t > 0.3 && t < 0.4) s.shake(0.5); },
  },
  { // faltam dez segundos, e ela põe a xícara na mão dele
    secs: 6.2, fadeIn: 0.06, fadeOut: 0.05, cues: [[0.6, () => sfx('clock')], [1.6, () => sfx('clock')], [2.6, () => sfx('clock')], [2.8, () => sfx('block')], [3.6, () => sfx('clock')], [4.6, () => sfx('clock')], [5.6, () => sfx('clock')]],
    lines: [say(0.5, 'Eu sei, é a Dalva. Segure bem a xícara, porque faltam dez segundos.', 'crona')],
    draw(s, t) {
      const give = ease(span(t, 2, 2.8)), hx = 208 + 49, hand = act(t, [0, 0], [1.2, 1], [1.8, 2]), at = [[-50, -56], [-56, -66], [-67, -71]][hand]!, cx = mixn(HERS + at[0]!, hx + 6, give), cy = mixn(FLOOR + at[1]!, FLOOR - 92, give); stage(s, camera(t, [0, [330, 232, 1.9]], [2, [318, 232, 1.9]], [3, [262, 238, 2.3]], [4.2, [262, 238, 2.3]], [5, [330, 180, 1.25]]), () => {
        room(s, { t, hour: 17.9972 + Math.floor(t + 0.4) * 0.00045, cups: [1, 2], front: () => { rope(s, PEG, [HERS - 36, FLOOR - 46], 12 * (1 - span(t, 4.4, 6))); person(s, 'necro_frente', act(t, [0, 0], [3.4, 2]), 92, FLOOR); person(s, t < 1.8 ? 'volt_frente' : 'volt_linha', act(t, [0, 4], [1.2, 0], [1.8, 1], [2.5, 2], [4.2, 3], [5.2, 2]), 208, FLOOR + 6, { flip: true }); person(s, t < 3.2 ? 'crona_mao' : 'crona_corda', t < 3.2 ? hand : 0, HERS - 40 * give * (t < 3.2 ? 1 : 1 - span(t, 3.2, 3.6)), FLOOR, { flip: t < 3.2 }); put(s, 'xicarinha', 0, cx, cy); vapor(s, t, cx, cy - 12, 0.9); } });
      });
    },
  },
  { // seis horas. De longe, parece que ela puxa
    secs: 2.6, fadeIn: 0.05, fadeOut: 0.03, cues: [[0.7, () => sfx('gate')], [1.1, () => sfx('grab')], [1.3, siren]],
    draw(s, t) { const f = act(t, [0, 0], [0.8, 1], [0.95, 2], [1.08, 3], [1.18, 4], [1.28, 5]); stage(s, camera(t, [0, [330, 190, 1.16]], [2.6, [336, 190, 1.24]]), () => { room(s, { t, hour: 18, dark: 0.5, front: () => { person(s, 'necro_frente', 0, 92, FLOOR, { tint: '#0c0818', tk: 0.7 }); person(s, 'volt_frente', act(t, [0, 3], [1.3, 5]), 208, FLOOR + 6, { flip: true, tint: '#0c0818', tk: 0.7 }); tied(s, f, HERS, FLOOR, { sag: 10 * (1 - span(t, 0.2, 0.7)) }); } }); s.glow(380, 142, 260 * spark(t, 1.28, 1), HOUR, 0.6); }); if (t > 1.28 && t < 1.36) s.shake(0.5); },
  },
  { // a câmera dá a volta: a manga escorrega, e o nó aparece
    secs: 3.8, fadeIn: 0.03, fadeOut: 0.03, cues: [[0.7, () => sfx('grab')], [1.5, () => sfx('chain')], [2.2, () => sfx('omen')]],
    draw(s, t) {
      const q = impact(t, 1.5, 0.12), f = act(q, [0, 0], [0.75, 1], [1.45, 2]), pull = 26 * spring(q, 1.45, 0.5) + 8 * spring(q, 0.7, 0.4), { g } = s; close(s, [380 - t * 6, 142, 2.4], 18, 0.62, () => {
        g.translate(-14, -8 - pull); g.rotate(Math.PI / 2 - 0.12 + 0.05 * Math.sin(t * 5) * spark(q, 1.45, 1.6)); g.scale(1.06, 1.06); if (f) rope(s, [-320, -26], [96, -26], 0, 12); put(s, 'pulso_crona', f, 0, 0); if (f) rope(s, [-320, -30], [72, -30], 0, 11);
      }); ring(s, t, 0, 0.3); if (t > 1.5 && t < 1.6) s.shake(0.4);
    },
  },
  { // e os pés dela saem do chão
    secs: 4.4, fadeIn: 0.03, fadeOut: 0.06, cues: [[0.3, () => sfx('grab')], [2.5, () => sfx('undo')], [2.9, () => sfx('thud')]],
    draw(s, t) {
      const up = 46 * spring(t, 0.3, 0.6) * (t < 2.5 ? 1 : 1 - span(t, 2.5, 2.9) ** 2), landed = t > 2.9, f = landed ? act(t, [2.9, 2], [3.05, 1], [3.3, 0]) : 5; stage(s, camera(t, [0, [HERS, 340, 3.1]], [1.5, [HERS, 322, 2.9]], [2.4, [350, 222, 1.5]], [4.4, [350, 222, 1.56]]), () => {
        room(s, { t, hour: mixn(18, 6, ease(span(t, 2.5, 3.6))), cups: [0, 1, 2], hot: t > 3.3 ? 3 : 0, front: () => { person(s, 'necro_frente', act(t, [0, 0], [2, 2], [3.2, 0]), 92, FLOOR); person(s, 'volt_frente', act(t, [0, 5], [2.9, 1]), 208, FLOOR + 6); tied(s, f, HERS + Math.sin(t * 3.4) * (landed ? 0 : 4), FLOOR, { up, sag: landed ? 12 * spring(t, 2.9, 0.7) : 0 }); if (landed) s.dot(HERS, FLOOR, 60 * spark(t, 2.9, 0.4), '#ffffff', 0.12); } }); sweep(s, span(t, 2.4, 3.4));
      }); ring(s, t, 2.5, 0.4);
    },
  },
  { // a xícara se enche sozinha
    secs: 5.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.3, () => sfx('undo')], [1.5, () => sfx('block')]], lines: [say(2, 'Pronto, está quente de novo. Podem beber.', 'crona')],
    draw(s, t) { if (t < 1.8) close(s, [495, 280, 3.4], 6, 0.55, () => { put(s, 'xicara', act(t, [0, 3], [0.45, 2], [0.7, 1], [0.95, 0]), 0, 22, { k: 1.5 + t * 0.05 }); vapor(s, t, 0, -26, 3 * span(t, 0.9, 1.4), 0.8); }); else stage(s, camera(t, [1.8, [384, 246, 2.3]], [5.4, [384, 246, 2.42]]), () => { room(s, { t, hour: 6.02, cups: [1, 2], front: () => { rope(s, PEG, [HERS - 38, FLOOR - 44], 12); person(s, 'crona_cha', act(t, [1.8, 0], [2.6, 1], [3.6, 0]), HERS, FLOOR); vapor(s, t, HERS + 34, FLOOR - 80, 1); } }); }); },
  },
  { // a pergunta que ninguém tinha feito
    secs: 7.6, fadeIn: 0.06, fadeOut: 0.3, cues: [[3.4, () => sfx('tick')], [5.6, () => sfx('grab')]],
    lines: [say(0.6, 'Desde quando você está amarrada aí?', 'necromante'), say(3.5, 'Desde hoje de manhã.', 'crona')],
    draw(s, t) {
      if (t < 3) stage(s, camera(t, [0, [112, 200, 2.6]], [3, [116, 200, 2.75]]), () => { room(s, { t, hour: 6.05, front: () => guests(s, t, { necro: act(t, [0, 2], [0.5, 0], [2.4, 1]), volt: 2 }) }); });
      else if (t < 5.3) stage(s, camera(t, [3, [HERS - 4, 244, 2.7]], [5.3, [HERS - 10, 250, 2.85]]), () => { room(s, { t, hour: 6.05, front: () => { rope(s, PEG, [HERS - 38, FLOOR - 50], 10); person(s, 'crona_pulso', act(t, [3, 0], [4.9, 1]), HERS, FLOOR); } }); });
      else { const { g } = s, f = act(t, [5.3, 2], [6, 1], [6.35, 0]); close(s, [330, 200, 2.6], 6.05, 0.6, () => { g.translate(-70, 20); g.rotate(-0.12); rope(s, [60, -260], [94, f ? -26 : 0], 14, 12); put(s, 'pulso_crona', f, -40, 0, { k: 1.15 }); }); }
    },
  },
  ...mageCard('cronos', { kicker: 'A Relojoeira do Vazio', epithet: 'Ela já sabe o que você vai dizer', says: '— Você ia perguntar o meu nome. É Crona, e o chá é de cranberry.', calm: true }),
];

/** Uma folha do caderno dela, em pontos a partir do meio. `turn` de 0 a 1 vira a página. */
function notebook(s: Cine, title: string, line: string, turn: number): void {
  const { g } = s; poly(s, [[-226, -118], [226, -118], [232, 124], [-232, 124]], '#1c1038'); for (const k of [8, 4, 0]) { poly(s, [[-214, -112 + k], [0, -104 + k], [214, -112 + k], [214, 110 + k], [0, 118 + k], [-214, 110 + k]], k ? '#cdbb94' : '#f6ecd2'); } poly(s, [[-14, -105], [0, -104], [14, -105], [14, 117], [0, 118], [-14, 117]], '#d8c69a');
  g.save(); g.strokeStyle = '#cdbb94'; g.lineWidth = 1; for (let i = 0; i < 8; i++) for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 22, -66 + i * 21); g.lineTo(d * 200, -72 + i * 21); g.stroke(); }
  g.strokeStyle = '#6a5a90'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); for (let x = 0; x < 120 + ((i * 37) % 50); x += 5) g.lineTo(-196 + x, -72 + i * 21 + Math.sin(x * 0.7 + i) * 2.4); g.stroke(); }
  g.fillStyle = '#2e1c5a'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '30px BattleMages'; g.fillText(title, 26, -80); g.font = '20px BattleMages'; line.split('\n').forEach((l, i) => g.fillText(l, 26, -40 + i * 26)); g.restore();
  if (turn > 0 && turn < 1) { const a = Math.cos(turn * Math.PI), h = Math.sin(turn * Math.PI) * 26; poly(s, [[0, -104], [214 * a, -112 - h], [214 * a, 110 - h], [0, 118]], turn < 0.5 ? '#fff6e0' : '#e4d6b2'); poly(s, [[0, -104], [30 * a, -106], [30 * a, 116], [0, 118]], '#cdbb94'); }
}
/** O laço sem ninguém, na ponta da corda. */
function noose(s: Cine, top: Pt, x: number, y: number, k = 1): void { const { g } = s; rope(s, top, [x, y], 0, 5 * k); g.save(); for (const [c, w] of [['#2a1a0a', 8], ['#b08a4c', 5]] as const) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.ellipse(x, y + 13 * k, 9 * k, 13 * k, 0, 0, 7); g.stroke(); } g.fillStyle = '#7a5a2c'; g.fillRect(x - 6 * k, y - 5 * k, 12 * k, 8 * k); g.restore(); }
const VOLT = 226, trio = (s: Cine, t: number, o: { necro?: number; volt?: number; f?: number; id?: string } = {}): void => { person(s, 'necro_frente', o.necro ?? act(t, [0, [0, 1]]), 100, FLOOR); person(s, 'volt_frente', o.volt ?? act(t, [0, [1, 0]]), VOLT, FLOOR + 6); person(s, o.id ?? 'crona_pulso', o.f ?? 0, HERS, FLOOR); };
/** A linha pendurada da mão dele: do ombro da menina até o chão. */
const lineOf = (s: Cine, t: number, x: number): void => string(s, [x - 52, FLOOR + 4 - 92], [x - 56 + Math.sin(t * 1.8) * 5, FLOOR + 2], 3);

const rescue: Shot[] = [
  { // a pergunta que importa
    secs: 3.4, fadeIn: 0.6, fadeOut: 0.06, cues: [[0.3, () => sfx('clock')], [1.3, () => sfx('clock')], [2.3, () => sfx('clock')]], lines: [say(0.8, 'Quem fez isso com você?', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [240, 226, 1.25]], [1, [240, 226, 1.3]], [3.4, [230, 226, 1.42]]), () => { room(s, { t, hour: 17.3, cups: [0, 1, 2], front: () => { rope(s, PEG, [HERS - 38, FLOOR - 48], 12); trio(s, t, { f: act(t, [0, 0], [1.4, 1], [2.6, 2]), necro: act(t, [0, 0], [0.7, 4], [2.4, 2]) }); } }); }); },
  },
  { // a lembrança: dois ganchos na entrada, um casaco e um pêndulo
    secs: 8.4, fadeIn: 0.25, fadeOut: 0.06, cues: [[0.2, () => sfx('memory')], [5.7, () => sfx('grab')], [6.1, () => sfx('tick')]],
    lines: [say(0.4, 'O relógio da torre parou, e a Companhia me chamou para consertar. Eu deixei o casaco e o meu pêndulo na entrada.', 'crona')],
    draw(s, t) { hooks(s, t, { reach: track(t, [4.6, 0], [5.6, 1], [5.95, 1], [7.4, 0]), gone: t > 5.8, eye: camera(t, [0, [420, 190, 1.3]], [3, [440, 200, 1.6]], [5.4, [470, 206, 2.1]], [8.4, [470, 206, 2.2]]) }); },
  },
  { // o casaco voltou. O outro gancho ficou balançando
    secs: 5.6, fadeIn: 0.06, fadeOut: 0.25, cues: [[2.4, () => sfx('omen')]], lines: [say(0.4, 'E eles?', 'necromante'), say(2.4, 'Eles me devolveram o casaco.', 'crona')],
    draw(s, t) { hooks(s, t, { reach: 0, gone: true, eye: camera(t, [0, [376, 200, 2.4]], [2.2, [376, 200, 2.4]], [3.4, [476, 176, 2.9]], [5.6, [478, 176, 3.1]]), sway: spark(t, 0, 5) }); },
  },
  { // a linha que ainda está na mão do Voltaire
    secs: 6.6, fadeIn: 0.25, fadeOut: 0.06, cues: [[0.4, () => sfx('swing')]], lines: [say(0.6, 'Eu dei esta linha à Dalva ontem, cortada da altura dela. Por que hoje ela só chega ao ombro?', 'voltaire')],
    draw(s, t) { const x = VOLT + 14; stage(s, camera(t, [0, [190, 320, 2.7]], [2.4, [190, 246, 2.7]], [4.2, [214, 214, 2.1]], [6.6, [218, 214, 2.15]]), () => { room(s, { t, hour: 17.4, front: () => { person(s, 'necro_frente', act(t, [0, 0], [3.4, 2]), 88, FLOOR); lineOf(s, t, x); person(s, 'volt_linha', act(t, [0, 1], [0.4, 2], [3.6, 3], [5.4, 2]), x, FLOOR + 4); person(s, 'crona_corda', 0, HERS + 10, FLOOR); } }); }); },
  },
  { // ela responde com o número, porque é pelos números que ela se apega
    secs: 5.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[2.2, () => sfx('clock')]], lines: [say(0.4, 'Para você foi ontem. Para ela, já são mil e noventa e seis voltas.', 'crona')],
    draw(s, t) { stage(s, camera(t, [0, [384, 250, 2.2]], [2, [384, 250, 2.2]], [2.5, [388, 254, 3]], [5.2, [388, 254, 3.1]]), () => { room(s, { t, hour: 17.45, front: () => { rope(s, PEG, [HERS - 38, FLOOR - 50], 12); person(s, 'crona_pulso', act(t, [0, 0], [1.1, 1], [2.3, 2], [4.2, 1]), HERS, FLOOR); } }); }); },
  },
  { // ele discute, e perde
    secs: 8.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.4, () => sfx('zap')], [6.6, () => sfx('omen')]],
    lines: [say(0.4, 'Mas tudo volta. A sopa volta, o prato volta.', 'voltaire'), say(3.6, 'A sopa, sim. A Dalva estava com os dois dentes da frente moles.', 'crona')],
    draw(s, t) { stage(s, camera(t, [0, [270, 218, 1.7]], [3.2, [276, 218, 1.75]], [3.9, [310, 226, 2]], [6.2, [312, 226, 2]], [7, [232, 206, 2.8]], [8.2, [232, 206, 2.9]]), () => { room(s, { t, hour: 17.5, front: () => { rope(s, PEG, [HERS - 38, FLOOR - 48], 12); person(s, 'necro_frente', act(t, [0, 0], [4.4, 2]), 92, FLOOR); if (t > 6.5) lineOf(s, t, VOLT); person(s, t < 6.5 ? 'volt_frente' : 'volt_linha', t < 6.5 ? act(t, [0, 4], [1.4, 3], [2.4, 4], [3.6, 0]) : act(t, [6.5, 2]), VOLT, FLOOR + 6, { sq: 1 - 0.05 * spark(t, 6.5, 0.4) }); person(s, t > 5.4 ? 'crona_lado' : 'crona_corda', t > 5.4 ? 4 : act(t, [0, 0], [3.8, 1], [4.6, 0]), HERS, FLOOR, { flip: t > 5.4 }); } }); }); },
  },
  { // o caderno. As páginas passam cada vez mais devagar
    secs: 9.6, fadeIn: 0.1, fadeOut: 0.06, cues: [[3.1, () => sfx('swing')], [3.7, () => sfx('swing')], [4.5, () => sfx('swing')], [5.6, () => sfx('swing')], [6.6, () => sfx('omen')]], lines: [say(7.2, 'São três anos.', 'voltaire')],
    draw(s, t) {
      const turns = [3.1, 3.7, 4.5, 5.6], len = [0.35, 0.45, 0.65, 0.95], n = turns.filter((a, i) => t >= a + len[i]! / 2).length, i = turns.findIndex((a, q) => t >= a && t < a + len[q]!), page = [['Volta 312', 'Nasceram os\ndois dentes\nda frente.'], ['Volta 540', ''], ['Volta 731', ''], ['Volta 980', ''], ['Volta 1.096', '']][n]!;
      close(s, [380, 230, 2.4], 17.6, 0.7, () => { const { g } = s, k = track(t, [0, 0.94], [3, 1.04], [6.4, 1.04], [9.6, 1.24]); g.scale(k, k); g.translate(-10 * span(t, 6.4, 9.6), 18 * span(t, 6.4, 9.6)); g.rotate(-0.03); put(s, 'mao_crona', 0, 214, 60); notebook(s, page[0]!, page[1]!, i < 0 ? 0 : (t - turns[i]!) / len[i]!); put(s, 'mao_crona_dedos', 0, 206, 62); });
    },
  },
  { // a conta que ela pôs na própria mão
    secs: 6, fadeIn: 0.06, fadeOut: 0.06, cues: [[3, () => sfx('chain')]], lines: [say(0.5, 'Eu anotei tudo. Alguém tem que saber o que esta mão já tirou deles.', 'crona')],
    draw(s, t) { stage(s, camera(t, [0, [386, 246, 2.6]], [2.4, [386, 246, 2.6]], [3.6, [356, 290, 3.3]], [6, [354, 292, 3.4]]), () => { room(s, { t, hour: 17.9, front: () => { rope(s, PEG, [HERS - 38, FLOOR - 56], 12); person(s, 'crona_corda', act(t, [0, 0], [2.6, 1]), HERS, FLOOR); } }); }); },
  },
  { // a corda se estica antes. O braço ainda está caído
    secs: 7, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.4, () => sfx('clock')], [1.4, () => sfx('clock')], [1.9, () => sfx('gate')], [4.9, () => sfx('grab')]], lines: [say(2.7, 'A corda sobe antes do seu braço.', 'necromante')],
    draw(s, t) {
      const tight = ease(span(t, 1.7, 2.5)), f = act(t, [0, 0], [4.9, 1], [5.5, 2], [6.1, 3]); stage(s, camera(t, [0, [112, 206, 2.7]], [1.5, [112, 206, 2.7]], [1.5, [330, 120, 2.7]], [2.4, [330, 130, 2.7]], [3.9, [336, 290, 2.7]], [4.8, [336, 290, 2.7]], [6.4, [312, 224, 1.7]]), () => {
        room(s, { t, hour: 17.99, front: () => { person(s, 'necro_frente', act(t, [0, 2], [0.6, 0], [4.6, 3]), 100, FLOOR); person(s, 'volt_frente', act(t, [0, 0], [5, 2]), VOLT, FLOOR + 6); tied(s, f, HERS, FLOOR, { sag: 22 * (1 - tight) + Math.sin(t * 40) * tight * 0.8, peg: [HERS - 40, -20] }); } });
      });
    },
  },
  { // o que disseram a ela
    secs: 4.4, fadeIn: 0.06, fadeOut: 0.04, cues: [[0.3, () => sfx('omen')]], lines: [say(0.7, 'Eles me disseram que era eu que puxava.', 'crona')],
    draw(s, t) { stage(s, camera(t, [0, [372, 236, 2.5]], [4.4, [368, 226, 2.9]]), () => { room(s, { t, hour: 17.993, front: () => { tied(s, act(t, [0, 3], [1.6, 4], [3.6, 5]), HERS, FLOOR, { peg: [HERS - 40, -20], up: 5 * span(t, 3.6, 4) }); } }); }); },
  },
  { // dois dedos, uma faísca, e a corda se parte
    secs: 4.6, fadeIn: 0.03, fadeOut: 0.06, cues: [[0.85, () => { sfx('zap'); sfx('thunder'); }], [1.5, () => sfx('thud')], [3, () => sfx('memory')]],
    draw(s, t) {
      const q = impact(t, 0.9, 0.22), cut = q - 0.9, fall = span(q, 1, 1.3) ** 2, f = q < 0.9 ? 5 : act(q, [0.9, 5], [1.1, 4], [1.2, 2]), down = q > 1.3; stage(s, camera(t, [0, [306, 190, 2.5]], [1, [306, 190, 2.5]], [1.7, [350, 236, 2.1]], [2.6, [374, 254, 2.7]], [4.6, [374, 254, 2.8]]), () => {
        room(s, { t, hour: 17.997, front: () => {
          person(s, 'volt_linha', act(t, [0, 1], [0.4, 2], [1.7, 0]), 270, FLOOR + 6, { flip: true }); const at: Pt = [HERS - 41, FLOOR - 176];
          if (cut < 0) { tied(s, 5, HERS, FLOOR, { up: 6, peg: [HERS - 40, -20] }); if (t > 0.45) bolt(s, [322, FLOOR - 90], at, 0.9, Math.floor(t * 20), 2); }
          else { const up = ease(span(cut, 0, 0.5)); rope(s, [HERS - 40, -20], [HERS - 40 + Math.sin(cut * 9) * 16 * (1 - span(cut, 0, 3)), mixn(at[1], 90, up)], Math.sin(cut * 11) * 14); person(s, down ? 'crona_pulso' : 'crona_corda', down ? act(q, [1.3, 0], [1.9, 1], [2.3, 2]) : f, HERS, FLOOR, { up: down ? 0 : 6 * (1 - fall), sq: 1 - 0.1 * spark(q, 1.3, 0.3) }); if (!down) rope(s, [HERS - 43, FLOOR - 170 + fall * 120], [HERS - 60, FLOOR - 130 + fall * 126], 8); sparks(s, at[0], at[1], cut, 30, 150); s.glow(at[0], at[1], 90 * spark(q, 0.9, 0.5), '#ffe95e', 1); }
        } });
      }); s.flash(spark(t, 0.9, 0.2) * 0.35, '#fff3a0'); if (t > 0.9 && t < 1) s.shake(0.7);
    },
  },
  { // seis horas. Ninguém puxa, e o dia volta do mesmo jeito
    secs: 6.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.5, () => sfx('tick')], [1, siren], [2, () => sfx('gate')], [3.2, () => sfx('gate')], [4.4, () => sfx('gate')]],
    draw(s, t) {
      const back = ease(span(t, 1, 2)), y = t < 1 ? 70 : 236 + (t > 2 ? Math.sin((t - 2) * 5.2) * 42 * (1 - 0.3 * span(t, 2, 6)) : 0); stage(s, camera(t, [0, [350, 200, 1.5]], [2.2, [350, 200, 1.5]], [3.4, [340, 214, 2.4]], [6.4, [344, 216, 2.6]]), () => {
        room(s, { t, hour: t < 1 ? 18 : mixn(18, 6, back), hot: t > 1.8 ? 3 : 0, front: () => { person(s, 'volt_frente', act(t, [0, 0], [1.2, 5], [3, 2]), 206, FLOOR + 6); person(s, t < 2.6 ? 'crona_pulso' : 'crona_lado', t < 2.6 ? 2 : act(t, [2.6, 0], [2.9, 3]), HERS + 24, FLOOR, { flip: t >= 2.6 }); if (t < 1.1) rope(s, [HERS - 40, -20], [HERS - 40, y], 3); else noose(s, [HERS - 62, -20], HERS - 62, t < 2 ? mixn(70, 236, back) : y, 1.5); } }); sweep(s, span(t, 1, 2.1));
      }); ring(s, t, 1, 0.6);
    },
  },
  { // três palavras
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[3.3, () => sfx('gate')]], lines: [say(0.9, 'Não fui eu.', 'crona'), say(3.8, 'Nunca foi.', 'necromante')],
    draw(s, t) { const y = 226 + Math.sin(t * 5.2) * 26 * (1 - 0.6 * span(t, 0, 6)); if (t < 3.1) stage(s, camera(t, [0, [HERS + 8, 246, 2.9]], [3.1, [HERS + 8, 246, 3.05]]), () => room(s, { t, hour: 6.02, front: () => { person(s, 'crona_pulso', act(t, [0, 2], [2.3, 1]), HERS + 24, FLOOR); noose(s, [HERS - 62, -20], HERS - 62, y, 1.5); } })); else stage(s, camera(t, [3.1, [246, 224, 1.6]], [6.6, [256, 226, 1.72]]), () => room(s, { t, hour: 6.02, front: () => { person(s, 'necro_frente', act(t, [3.1, 2], [3.6, 0], [5.6, 1]), mixn(130, 214, ease(span(t, 3.1, 3.7))), FLOOR); person(s, 'crona_lado', act(t, [3.1, 3], [4.6, 2], [5.6, 0]), HERS + 24, FLOOR, { flip: true }); noose(s, [HERS - 62, -20], HERS - 62, y, 1.5); } })); },
  },
  { // ele enrola a linha no pulso e desce
    secs: 8, fadeIn: 0.06, fadeOut: 0.6, cues: [[0.4, () => sfx('grab')], [6, () => sfx('thud')], [6.6, () => sfx('thud')]], lines: [say(1, 'Desculpe pelo que eu disse. Vão atrás de quem foi, e eu fico com a menina.', 'voltaire')],
    draw(s, t) {
      const go = t > 5.8, x = go ? mixn(204, -60, ease(span(t, 5.8, 8.4))) : 204, wind = span(t, 0.2, 1.4); stage(s, camera(t, [0, [176, 236, 2.6]], [1.4, [190, 222, 2.2]], [5.6, [204, 220, 2.05]], [7, [250, 226, 1.3]]), () => {
        room(s, { t, hour: 6.05, front: () => { person(s, 'necro_frente', act(t, [0, 0], [2, 2], [5.8, 0]), 76, FLOOR); if (!go && wind < 1) string(s, [x - 52, FLOOR - 88], [x - 56 + Math.sin(t * 9) * 12, mixn(FLOOR, FLOOR - 84, wind)], 4); person(s, go ? 'volt_anda' : t < 1.8 ? 'volt_linha' : 'volt_frente', go ? act(t, [0, steps(), 9]) : t < 1.8 ? act(t, [0, 2], [1.4, 1]) : act(t, [1.8, 2], [3.4, 0], [4.8, 1]), x, FLOOR + 6, { flip: go }); person(s, t > 5.2 ? 'crona_lado' : 'crona_pulso', t > 5.2 ? act(t, [5.2, 0], [7, 2]) : 1, HERS + 24, FLOOR, { flip: t > 5.2 }); noose(s, [HERS - 62, -20], HERS - 62, 214, 1.5); } });
      });
    },
  },
];
/** A luva escura de quem leva o pêndulo, vinda da direita, com o polegar em cima. `shut`: os dedos fechados na haste. */
function gloved(s: Cine, x: number, y: number, shut: boolean): void {
  const { g } = s, line = (pts: readonly Pt[], w: number, c: string): void => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]!); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke(); }, finger = (pts: readonly Pt[], w: number): void => { line(pts, w + 3, '#0c0a14'); line(pts, w, '#3a3448'); line(pts.map(([a, b]): Pt => [a, b - w * 0.22]), w * 0.3, '#6a6080'); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; finger([[x + 2, y + 1], [x - 9, y + 1]], 23);
  for (let i = 0; i < 4; i++) { const v = y - 7 + i * 6.4, far = [-30, -34, -33, -27][i]!; finger(shut ? [[x - 12, v], [x - 20, v], [x - 15, v + 1.6]] : [[x - 12, v], [x + far * 0.7, v - 1], [x + far, v + 1]], 5.4); }
  finger(shut ? [[x - 3, y - 11], [x - 12, y - 14], [x - 19, y - 9]] : [[x - 3, y - 11], [x - 12, y - 19], [x - 22, y - 21]], 6.2); g.restore();
}
/** A entrada da torre no primeiro dia. `reach`: a mão que vem buscar o pêndulo. `gone`: ele já foi levado. */
function hooks(s: Cine, t: number, o: { reach: number; gone: boolean; eye: readonly [number, number, number]; sway?: number }): void {
  stage(s, o.eye, () => {
    const { g } = s; scenery(s, 'relogio_escritorio'); hands(s, 396, 106, 53, 11.2); wash(s, '#8a6ad0', 0.6); g.fillStyle = '#33221a'; g.fillRect(300, 128, 236, 14); g.fillStyle = '#5e3e2a'; g.fillRect(300, 128, 236, 4);
    for (const x of [350, 476]) { g.strokeStyle = '#1a1220'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, 138); g.quadraticCurveTo(x, 160, x + 9, 156); g.stroke(); g.strokeStyle = '#d8a848'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, 138); g.quadraticCurveTo(x, 160, x + 9, 156); g.stroke(); }
    for (const d of [-1, 1]) { poly(s, [[350 + d * 14, 154], [350 + d * 32, 168], [350 + d * 58, 238], [350 + d * 36, 244]], '#120a26'); poly(s, [[350 + d * 16, 158], [350 + d * 31, 172], [350 + d * 54, 234], [350 + d * 38, 240]], d < 0 ? '#5a3e94' : '#3c2668'); poly(s, [[350 + d * 55, 230], [350 + d * 57, 238], [350 + d * 36, 244], [350 + d * 35, 236]], '#f0c552'); }
    poly(s, [[336, 152], [364, 152], [384, 172], [392, 262], [308, 262], [316, 172]], '#120a26'); poly(s, [[338, 155], [362, 155], [380, 174], [388, 258], [312, 258], [320, 174]], '#4a3080'); poly(s, [[338, 155], [350, 158], [348, 258], [312, 258], [320, 174]], '#6a4aa8'); poly(s, [[310, 252], [390, 252], [391, 260], [309, 260]], '#f0c552'); s.dot(350, 180, 6, '#f0c552'); s.dot(349, 204, 6, '#f0c552');
    const k = o.reach, out = mixn(330, 0, k), held = o.gone && k > 0, a = Math.sin(t * 2.6) * (o.gone ? 0 : 0.14), px = held ? 480 + out : 480, py = 158; if (!o.gone || held) { g.save(); g.translate(px, py); g.rotate(a); for (const [c, w] of [['#3a2608', 6], ['#ffe08a', 3]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 62); g.stroke(); } for (const [c, r] of [['#3a2608', 24], ['#f0c552', 21], ['#bd8c2c', 15], ['#ffe08a', 13]] as const) { g.fillStyle = c; g.beginPath(); g.arc(0, 78, r, 0, 7); g.fill(); } poly(s, [[-7, 69], [7, 69], [-7, 87], [7, 87]], '#4a3080'); g.fillStyle = '#3a2608'; g.fillRect(-9, 20, 18, 5); g.fillStyle = '#ffe08a'; g.fillRect(-8, 21, 16, 2); g.restore(); s.glow(px, py + 78, 44, HOUR, 0.22); } else if (o.sway) s.dot(484, 160, 3, '#fff3b0', o.sway);
    if (k > 0) { const x = 486 + out, y = 176; poly(s, [[x + 8, y - 15], [x + 340, y - 40], [x + 340, y + 34], [x + 8, y + 17]], '#0c1410'); poly(s, [[x + 10, y - 12], [x + 340, y - 36], [x + 340, y + 4], [x + 10, y + 4]], '#2e4a38'); poly(s, [[x - 2, y - 14], [x + 14, y - 15], [x + 14, y + 17], [x - 2, y + 16]], '#d8c69a'); gloved(s, x, y, held); }
  });
}
export const CRONA_SHOTS = { meeting, rescue } as const satisfies Record<string, readonly Shot[]>;
