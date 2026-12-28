import { sfx } from '../audio/sfx.ts';
import { type Cine, type Shot, ease, mixn, rnd, span } from '../ui/cine.ts';
import { FLOOR, act, camera, hop, person, put, say, scenery, spring, stage, steps, track, wash } from './atuar.ts';
import { AMORA_SHOTS } from './amora-cenas.ts';
import { eyes } from './mage-card.ts';
import { machine } from './maquina.ts';
import { poly } from './neve.ts';
import { PARK_SHOTS } from './parque-cenas.ts';
import { WARM, carousel, close, envelope, parkGate, sheet, write } from './parque-palco.ts';
import { URSAO_SHOTS } from './ursao-cenas.ts';

/** O fim do Parque: o que voltou, as duas perguntas no banco do carrossel, e quem escreve desta vez. */
const PX = 380, BY = 366, NX = 325, AX = 420;
const plaza = (s: Cine): void => { scenery(s, 'parque_praca'); wash(s, '#1c1238', 0.1); put(s, 'monte', 0, PX, FLOOR - 8, { k: 1.15 }); };
/** O banco do carrossel, de noite ou de manhã, com quem estiver nele. */
interface Seat { n?: number | null; a?: number; morning?: number; /** Quanto a fita dela está torta. */ bow?: number; sit?: () => void }
function ribbon(s: Cine, a: number): void { const { g } = s; g.save(); g.translate(AX - 38, BY - 62); g.rotate(a); for (const h of [-1, 1]) { poly(s, [[0, 0], [h * 11, -7], [h * 11, 7]], '#5a0c1c'); poly(s, [[0, 0], [h * 9.5, -5], [h * 9.5, 5]], h > 0 ? '#ff7a90' : '#e2405a'); } s.dot(0, 0, 5, '#b01c34'); g.restore(); }
function bench(s: Cine, t: number, o: Seat): void { carousel(s, t, 0, { morning: o.morning ?? 0, front: () => { put(s, 'banco', 0, PX, BY); const his = (): void => { if (typeof o.n === 'number') put(s, 'necro_banco', o.n, NX, BY); }, over = o.n === 4 || o.n === 5; if (!over) his(); if (o.a !== undefined) { put(s, 'amora_banco', o.a, AX, BY, { flip: o.a === 6 }); } if (over) his(); if (o.a !== undefined) ribbon(s, o.bow ?? (o.morning ? 0.95 : 0.3)); o.sit?.(); put(s, 'banco', 1, PX, BY); } }); if (!o.morning) s.glow(PX, 150, 220, '#8a7ac8', 0.18); }
const swing = (t: number): number => Math.floor(t * 2.6) % 4;

const ending: Shot[] = [
  { // a cidade procura no monte, e os sorrisos caem
    secs: 9.6, fadeIn: 0.9, fadeOut: 0.06, cues: [[1, () => sfx('leaves')], [4.6, () => sfx('memory')]],
    draw(s, t) { stage(s, camera(t, [0, [380, 226, 1.15]], [3.4, [420, 240, 1.3]], [4.4, [560, 280, 2.5]], [9.6, [560, 290, 2.8]]), () => { plaza(s); person(s, 'procura_0', act(t, [0, [0, 1], 1.4]), 262, FLOOR); person(s, 'procura_1', act(t, [0, [1, 0], 1.1]), 480, FLOOR + 4, { flip: true }); const x = track(t, [0, 40], [3.4, 190]); person(s, 'povo_0', act(t, [0, steps(6), 8], [3.4, 0]), x, FLOOR + 6); person(s, 'velho_anda', act(t, [0, steps(6), 6]), mixn(130, 30, span(t, 0, 5)), FLOOR + 2, { flip: true }); person(s, 'viuva', act(t, [0, 0], [5.2, 1], [6.7, 2], [8, 3]), 556, FLOOR + (t > 6.7 ? 6 : 2)); }); },
  },
  { // os dois cabem numa mão só
    secs: 10, fadeIn: 0.06, fadeOut: 0.06, cues: [[1.2, () => sfx('leaves')], [3.1, () => sfx('memory')], [8.4, () => sfx('thud')], [8.8, () => sfx('thud')], [9.2, () => sfx('thud')]],
    draw(s, t) {
      if (t > 2.6 && t < 5) { close(s, [300, 280, 2.8], () => plaza(s), 0.6, () => { const k = track(t, [2.6, 1.2], [5, 1.32]); s.g.scale(k, k); s.glow(0, 0, 150, WARM, 0.25); put(s, 'sapatinhos_mao', 0, 0, 10, {}); }); return; }
      const run = span(t, 8.2, 10); stage(s, camera(t, [0, [250, 288, 2.4]], [2.6, [250, 286, 2.5]], [5, [252, 270, 3]], [7.8, [252, 270, 3.2]], [8.4, [230, 258, 1.8]], [10, [200, 256, 1.8]]), () => { plaza(s); if (run > 0) person(s, 'nonato_corre', act(t, [0, steps(6), 13]), mixn(240, -40, run ** 1.3), FLOOR + 4, { flip: true }); else person(s, 'nonato_acha', act(t, [0, [0, 1], 1.8], [1.4, 2], [2, 3], [5, 3], [6, 4], [7.4, 5]), 240, FLOOR + 4); });
    },
  },
  { // ela examina o rosto dele de perto
    secs: 13.4, fadeIn: 0.06, fadeOut: 0.8, cues: [[0.3, () => sfx('thud')], [0.7, () => sfx('thud')], [1.5, () => sfx('thud')], [10.6, () => sfx('love')]], lines: [say(3.6, 'Pai, você está chorando.', 'dalva'), say(6.2, 'Estou, filha.', 'nonato'), say(8.4, 'Que bom.', 'dalva')],
    draw(s, t) { const x = mixn(700, 494, ease(span(t, 0, 1.5))), near = ease(span(t, 2.2, 3.2)), hug = t > 10.4, dx = mixn(418, 432, near) + (hug ? 24 : 0); stage(s, camera(t, [0, [500, 246, 1.5]], [1.5, [480, 262, 1.8]], [3.4, [470, 276, 2.7]], [10.2, [470, 276, 2.9]], [13.4, [470, 270, 2.2]]), () => parkGate(s, { t, full: 1, dome: false, shoes: false, front: () => { const touch = t > 3.4 && t < 9.6; person(s, touch ? 'dalva_nova_alcanca' : 'dalva_nova_reta', touch ? act(t, [3.4, 0], [5, 1], [6.4, 0], [8, 1]) : 0, dx, FLOOR + 4, { up: t > 2.2 && t < 3.2 ? hop((t * 3) % 1, 0, 1) * 3 : 0 }); if (t < 1.5) person(s, 'nonato_corre', act(t, [0, steps(6), 13]), x, FLOOR + 4, { flip: true }); else person(s, 'nonato_joelho', act(t, [1.5, 0], [2.8, 1], [10.4, 2]), x, FLOOR + 4, { flip: true }); if (hug) s.glow(470, 290, 90 * ease(span(t, 10.4, 11.6)), WARM, 0.4); } })); },
  },
  { // lascada
    secs: 8, fadeIn: 0.5, fadeOut: 0.9, cues: [[0.4, () => sfx('block')]], lines: [say(2, 'Está lascada, e ainda bem, porque assim eu sei que é a minha.', 'crona')],
    draw(s, t) { stage(s, camera(t, [0, [560, 298, 3.5]], [1.2, [560, 298, 3.5]], [2.6, [560, 288, 2.8]], [8, [556, 284, 2.5]]), () => { plaza(s); person(s, 'crona_xicara', act(t, [0, 0], [4.6, 1], [6.6, 0]), 560, FLOOR); s.glow(560, 306, 44, WARM, 0.25); }); },
  },
  { // noite, no banco
    secs: 8.8, fadeIn: 0.9, fadeOut: 0.06, cues: [[0.6, () => sfx('gate')]], lines: [say(2.6, 'Você quer saber o que a carta dizia?', 'amora'), say(6.4, 'Quero.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [PX, 216, 1.2]], [2.4, [PX, 262, 1.8]], [8.8, [PX, 280, 2.2]]), () => bench(s, t, { n: act(t, [0, [0, 1], 0.8], [6, 2]), a: t < 5.6 ? swing(t) : 0 })); },
  },
  { // ela fala olhando para o chão
    secs: 7.6, fadeIn: 0.06, fadeOut: 0.06, lines: [say(3.4, 'Você se arrependeu de ter me mandado embora?', 'amora')],
    draw(s, t) { stage(s, camera(t, [0, [AX - 6, 296, 2.9]], [7.6, [AX - 10, 292, 2.7]]), () => bench(s, t, { n: 0, a: act(t, [0, 0], [0.8, 4], [2.4, 0], [3, 4]) })); },
  },
  { // ele procura, de verdade
    secs: 8.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[1, () => sfx('gate')], [4.2, () => sfx('gate')]], lines: [say(5.4, 'Eu não lembro.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [NX, 266, 2.6]], [5, [NX - 2, 264, 2.8]], [8.6, [NX + 24, 274, 2.3]]), () => bench(s, t, { n: act(t, [0, 0], [1.2, 3], [4.6, 2], [7.4, 0]), a: 4 })); },
  },
  { // a mão que para no meio, e a fita que fica pior
    secs: 13.6, fadeIn: 0.06, fadeOut: 1, cues: [[2.6, () => sfx('swing')], [7.4, () => sfx('leaves')], [8.6, () => sfx('leaves')], [9.8, () => sfx('leaves')]],
    draw(s, t) { const bow = track(t, [7.4, 0.3], [8.2, -0.3], [9, 0.6], [9.8, 0.95]); stage(s, camera(t, [0, [AX - 4, 332, 3]], [1.6, [AX - 4, 326, 2.9]], [2.6, [PX + 2, 284, 2.4]], [6, [PX + 2, 284, 2.4]], [7, [PX + 4, 292, 3]], [10.4, [PX + 4, 292, 3.1]], [13.6, [PX, 278, 2.1]]), () => bench(s, t, { n: act(t, [0, 0], [6, 2], [7, 4], [7.6, [5, 4], 2.6], [10, 6], [11.4, 0]), a: act(t, [0, swing(t)], [1.8, 4], [2.4, 6], [4.6, 4], [6.4, 0], [10.6, 5], [12, [0, 1, 2, 3], 2.6]), bow })); },
  },
  { // de manhã, o lugar dele tem um envelope
    secs: 11.4, fadeIn: 1.2, fadeOut: 0.06, cues: [[1, () => sfx('leaves')], [5, () => sfx('memory')]],
    draw(s, t) {
      if (t > 5.2 && t < 8.4) { close(s, [340, 330, 3], () => carousel(s, 0, 0, { morning: 1 }), 0.45, () => { const k = track(t, [5.2, 1], [8.4, 1.12]); s.g.scale(k, k); s.g.rotate(-0.05); envelope(s, 150, 92, false); write(s, 'Amora', 0, 0, 74, '#2a2030', 1.1); }, '#7a3a5c'); return; }
      const up = t > 8.4; stage(s, camera(t, [0, [PX, 230, 1.25]], [2.6, [PX + 10, 306, 2.4]], [4, [PX - 10, 312, 2.8]], [5.2, [NX - 14, 322, 3.4]], [8.4, [PX, 290, 2.6]], [11.4, [PX + 4, 288, 2.8]]), () => bench(s, t, { morning: 1, ...(up && { a: act(t, [8.4, 5], [9, 4]) }), sit: () => { if (!up) put(s, 'amora_dorme', act(t, [0, [0, 1], 0.7], [3.2, 2]), PX + 24, BY - 18); put(s, 'carta', 0, up ? mixn(NX - 8, AX - 4, ease(span(t, 9.4, 10.4))) : NX - 24, up ? mixn(BY - 20, BY - 30, span(t, 9.4, 10.4)) : BY - 20, { k: 0.8 }); } }));
    },
  },
  { // a carta ocupa a tela inteira
    secs: 6, fadeIn: 0.3, fadeOut: 0.3, cues: [[0.2, () => sfx('leaves')]],
    draw(s, t) { const { g, W, H } = s, k = track(t, [0, 1], [6, 1.06]); g.fillStyle = '#f0e2c4'; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.scale(k, k); sheet(s, W, H, 0); for (let i = 0; i < 16; i++) s.dot((rnd(i) - 0.5) * W, (rnd(i + 5) - 0.5) * H, 2 + rnd(i + 2) * 5, '#7a5a34', 0.35); const u = Math.min(W / 640, H / 360); g.scale(u, u); write(s, 'Eu guardei o lugar.', 0, 0, 58, '#2a2030', 1); g.restore(); },
  },
  { // cheira a terra
    secs: 9.4, fadeIn: 0.3, fadeOut: 1.4, cues: [[4.4, () => sfx('love')]], lines: [say(5.2, 'Cheira a terra.', 'amora')],
    draw(s, t) { const laugh = t > 4, j = laugh ? Math.abs(Math.sin(t * 7)) * 3 : 0; stage(s, camera(t, [0, [AX, 300, 3.2]], [4, [AX, 298, 3.4]], [6.6, [AX, 296, 3]], [9.4, [PX, 220, 1.3]]), () => { carousel(s, t, 0, { morning: 1 }); put(s, 'banco', 0, PX, BY); person(s, laugh ? 'amora_frente' : 'amora_folha', laugh ? act(t, [4, [6, 7], 4], [7.6, 4]) : act(t, [0, 0], [1.2, 4], [3.2, 3]), AX, BY + 4, { up: j }); for (const e of [-1, 1]) { const q = (t * 0.5 + (e > 0 ? 0.45 : 0)) % 1; if (t > 2.8) { s.dot(AX - 1 + e * 14, BY - 88 - j + q * 18, 4, '#bfe6ff', 1 - q); s.dot(AX - 2 + e * 14, BY - 89 - j + q * 18, 1.6, '#ffffff', 1 - q); } } }); },
  },
  { // os cinco encaixes
    secs: 12.6, fadeIn: 0.9, fadeOut: 0.7, cues: [[0.5, () => sfx('gate')], [6.8, () => sfx('chain')], [8.6, () => sfx('seal')], [9.4, () => sfx('omen')], [9.5, () => sfx('fire')]], lines: [say(0.8, 'Eles levaram tudo de volta, senhor. O balcão está vazio.', 'guarda'), say(4.8, 'O lacre encheu antes disso. Ponha.', 'barao')],
    draw(s, t) { machine(s, t, 12.6, 1, span(t, 6.8, 9.6)); if (t > 9.4 && t < 9.8) s.shake(0.5); s.glow(s.W / 2, s.H * 0.46, 260 * span(t, 9.4, 10.6), '#ffb070', 0.3); },
  },
  { // a mesma letra bonita
    secs: 10.4, fadeIn: 0.6, fadeOut: 0.06, cues: [[0.6, () => sfx('leaves')], [2.8, () => sfx('leaves')], [7.8, () => sfx('leaves')]],
    draw(s, t) {
      const { g } = s, open = spring(t, 2.8, 0.7), turn = span(t, 7.8, 9.6); close(s, [380, 200, 1.6], () => scenery(s, 'parque_mesa'), 0.72, () => { const k = track(t, [0, 0.98], [10.4, 1.08]); g.scale(k, k); put(s, 'luva', 3, -170, 70, { k: 1 }); if (t < 2.8 || t > 7) { const y = 140 * (1 - ease(span(t, 7, 7.8))) * (t > 7 ? 1 : 0); g.save(); g.translate(-146, y - 6); g.scale(Math.max(0.04, 1 - turn), 1); g.translate(142, 0); envelope(s, 142, 86); g.restore(); } else { g.save(); g.translate(20, -10); g.scale(1, Math.max(0.3, open)); sheet(s, 220, 98); if (open > 0.8) { write(s, 'No gramado,', 0, -26, 44, '#1c1230', 0); write(s, 'como da primeira vez.', 0, 28, 44, '#1c1230', 0); } g.restore(); } put(s, 'luva_dedos', 0, -170, 70, { k: 1 }); });
    },
  },
  { ...eyes('necromante', 7.4), draw(s, t) { // os olhos dele, com o ombro no lugar: o mesmo corte da apresentação, com o corpo das cenas
    const { g } = s, open = ease(span(t, 0.3, 0.75)) * (1 - span(t, 7.05, 7.28)), hh = s.H * 0.66 * open, y = s.H / 2, k = (s.W / 66) * (1 + t * 0.03); if (hh < 1) return;
    g.save(); g.beginPath(); g.rect(0, y - hh / 2, s.W, hh); g.clip(); g.fillStyle = '#0a0612'; g.fillRect(0, 0, s.W, s.H); s.glow(s.W / 2, y, s.W * 0.5, '#6db6ff', 0.8); g.translate(s.W / 2, y); g.scale(k, k); put(s, 'necro_frente', act(t, [0, 0], [2.4, 2], [5.4, 0]), -5, 45, { k: 1 / 3 }); g.restore(); g.fillStyle = '#6db6ff'; g.globalAlpha = open; g.fillRect(0, y - hh / 2 - 2, s.W, 2); g.fillRect(0, y + hh / 2, s.W, 2); g.globalAlpha = 1;
  }, lines: [say(1.2, 'No envelope estava o nome dele, e ele o leu como se fosse de um estranho.')] },
  { // o gramado
    secs: 7.4, fadeIn: 0.4, fadeOut: 0.8, cues: [[0.3, () => sfx('versus')]], title: { at: 0.6, until: 7.4, kicker: 'Em breve · Capítulo 8', name: 'O Gramado', sub: 'Onde tudo começou.', color: '#a8e07a' },
    draw(s, t) { const { g, W, H } = s, sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#070b1c'); sky.addColorStop(0.75, '#1c3a44'); sky.addColorStop(1, '#4a7a4c'); g.fillStyle = sky; g.fillRect(0, 0, W, H); s.glow(W / 2, H, W * 0.4, '#a8e07a', 0.35); for (const [n, c, h] of [[90, '#12301f', 70], [70, '#0a1c14', 46]] as const) for (let i = 0; i < n; i++) { const x = (i / n) * W + rnd(i) * 9, tall = h * (0.5 + rnd(i + 3)), lean = Math.sin(t * 1.3 + x * 0.012) * 9 + 5; poly(s, [[x - 3, H], [x + lean, H - tall], [x + 4, H]], c); } for (let i = 0; i < 18; i++) { const q = (t * 0.08 + rnd(i)) % 1; s.dot(rnd(i + 6) * W + Math.sin(t + i) * 14, H - q * H * 0.7, 3, '#d8ffa0', Math.sin(q * 3.14) * 0.8); } },
  },
];

/** Folhas das cenas do Parque: as que a chegada e o portão pedem, e as que podem vir baixando durante o jogo. */
export const TOWN = ['parque', 'relogio', 'cena_parque_mesa', 'cena_parque_rua', 'cena_parque_portao'] as const, FAIR = ['cena_parque_casinha', 'cena_parque_carrossel', 'cena_parque_caldeira', 'cena_parque_praca', 'ursao', 'foes', 'posters'] as const;
/** `assinada` é a conversa na saída da sala do caldeirão. */
export const PARQUE = { abertura: PARK_SHOTS.arrival, portao: PARK_SHOTS.gate, encontro: AMORA_SHOTS.meeting, resgate: AMORA_SHOTS.rescue, fervura: AMORA_SHOTS.caldron, assinada: AMORA_SHOTS.signed, chefe: URSAO_SHOTS.awakening, metade: URSAO_SHOTS.half, abraco: URSAO_SHOTS.hug, fim: ending } as const satisfies Record<string, readonly Shot[]>;
