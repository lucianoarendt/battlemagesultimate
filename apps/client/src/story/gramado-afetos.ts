import { sfx } from '../audio/sfx.ts';
import { type Cine, mixn, span } from '../ui/cine.ts';
import { putBarao, BAR_POSES, BAR } from '../render/barao.ts';
import { FLOOR, act, camera, person, put, say, scenery, stage, steps, track, wash } from './atuar.ts';
import { DAY, gate, hedge, lawn, part, post, cut } from './gramado-palco.ts';
import { poly } from './neve.ts';
import { close, envelope, love, write } from './parque-palco.ts';

/** A despedida da Amora, a estufa e a entrada no gramado. Na sala dela tudo é simétrico, com a roda no centro exato. */
const snd = (at: number, id: Parameters<typeof sfx>[0]): readonly [number, () => void] => [at, () => sfx(id)], walk = (at: number, until: number, gap = 0.45): (readonly [number, () => void])[] => { const out: (readonly [number, () => void])[] = []; for (let q = at; q < until; q += gap) out.push(snd(q, 'type')); return out; };
const CX = 380, WY = 364;
interface Ward { on?: number; lid?: number; open?: number; shake?: number; booth?: () => void; outside?: () => void; behind?: () => void; draw: () => void }
function ward(s: Cine, o: Ward): void {
  scenery(s, 'gram_afetos'); gate(s, o.open ?? 0, o.outside, 338, 422, o.shake ?? 0); o.behind?.(); o.booth?.(); put(s, 'cabine_vidro', 0, 596, 350, { k: 0.86 }); post(s, CX, WY, 4, o.on ?? 0, o.lid ?? 1, 58); o.draw();
}
const hero = (s: Cine, id: string, f: number, x: number, flip = false, y = FLOOR + 6, k = 0.94): void => person(s, id, f, x, y, { k, flip });
/** O peito dele de perto, com o fio solto no lugar do botão. */
function chest(s: Cine, t: number, pull: number, face = -1): void { const { g } = s; put(s, 'gola', 0, 0, 0, {}); if (face >= 0) put(s, 'rosto_necro', face, 0, 0, {}); g.fillStyle = '#1c1926'; g.fillRect(-16, 200, 32, 22); g.strokeStyle = '#e0c08c'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-2, 206); g.quadraticCurveTo(10 + pull * 14, 214 + pull * 6, 4 + pull * 34 + Math.sin(t * 5) * 2, 228 + pull * 10); g.stroke(); }
/** Botões que rolam da bolsa: cada um para no seu lugar. */
const ROLL = [[296, 0], [306, 1], [352, 3], [338, 4], [286, 3], [364, 0], [326, 4], [372, 1]] as const;
function spill(s: Cine, t: number): void { ROLL.forEach(([x, f], i) => { const q = part(t, 0.5 + i * 0.09, 1.5 + i * 0.12); if (q > 0) put(s, 'botoes', f, mixn(318, x + (i % 2 ? 30 : -26), q), 372 - Math.abs(Math.sin(q * 9)) * 8 * (1 - q) + (i % 3) * 5, { k: 0.6, rot: q * 6 }); }); }

export const AMORA_TALK = cut([
  { // ele larga a tampa e vai para casa
    secs: 7.4, fadeIn: 0.7, fadeOut: 0.06, cues: [snd(0.5, 'love'), snd(3.1, 'gate'), snd(3.8, 'block'), ...walk(4.6, 7)], lines: [say(1.5, 'Hoje tem peça na escola do meu filho, e eu estou aqui segurando uma tampa!', 'guarda')],
    draw(s, t) { const go = t > 4.6, x = go ? mixn(628, 790, span(t, 4.6, 7.2)) : 622; stage(s, camera(t, [0, [470, 232, 1.35]], [3, [470, 236, 1.5]], [4.6, [470, 232, 1.35]], [7.4, [440, 224, 1.1]]), () => ward(s, { lid: part(t, 3, 3.9), booth: () => { put(s, 'gg_tampa', go ? 3 + act(t, [4.6, steps(6), 8]) : act(t, [0, 0], [1.2, 1], [3.2, 1], [3.9, 2]), x, FLOOR - 8, { flip: !go, k: 0.94 }); if (t < 3) { s.g.fillStyle = '#4b5262'; s.g.fillRect(560, 282, 8, 62); s.g.fillRect(550, 276, 28, 8); } }, draw: () => { for (let i = 0; i < 5; i++) { const q = t * 0.5 + i * 0.2; if (q < 1) love(s, 600 + i * 12, 220 - q * 60, 6, '#ff8ab0', 1 - q); } hero(s, 'gn_ri', 0, 210); person(s, 'amora_lado', 0, 292, FLOOR + 6); } })); } },
  { // em volta, sem pisar
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.06, cues: walk(0.2, 3.4, 0.36), lines: [say(2.4, 'Espera, que ainda tem bolo! E a sua gola está torta, e você nem bebeu água!', 'amora')],
    draw(s, t) { const a = mixn(-0.4, 3.0, part(t, 0, 3.4)), x = CX + Math.cos(a) * 104, y = WY + 2 - Math.sin(a) * 20, moving = t < 3.4; stage(s, camera(t, [0, [350, 232, 1.35]], [3.4, [300, 246, 1.5]], [6.6, [262, 246, 1.8]]), () => ward(s, { behind: () => { if (moving && y < WY - 2) person(s, 'amora_anda', act(t, [0, steps(), 9]), x, y, { flip: true, k: 0.94 }); }, draw: () => { hero(s, 'gn_ri', act(t, [0, 0], [3.6, 2]), 180); if (!moving) person(s, 'ga_orbe', act(t, [3.4, 2], [4.4, 1], [5, 2]), CX - 103, WY, { flip: true }); else if (y >= WY - 2) person(s, 'amora_anda', act(t, [0, steps(), 9]), x, y, { flip: true }); } })); } },
  { // a gola, e o fio
    secs: 7, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.6, 'leaves'), snd(1.5, 'leaves'), snd(3.6, 'swing')], lines: [say(3.4, 'Aqui falta um botão, mas eu tenho linha e prego outro rapidinho!', 'amora')],
    draw(s, t) { const down = part(t, 2, 3.3); close(s, [180, 220, 2.4], () => ward(s, { draw: () => undefined }), 0.4, () => { s.g.translate(0, mixn(96, -130, down)); s.g.scale(0.94, 0.94); chest(s, t, part(t, 3.5, 4) * (0.7 + 0.3 * Math.sin(t * 4)), act(t, [0, 0], [0.7, 1], [1.4, 1])); const hx = track(t, [0, 330], [0.6, 92], [1, 84], [1.5, 96], [2, 92], [3.3, 42], [3.6, 40], [4, 66]), hy = track(t, [0, 90], [0.6, 24], [1, 14], [1.5, 26], [2, 24], [3.3, 224]); put(s, 'mao_amora_perto', t > 3.5 ? 1 : 0, hx, hy, {}); if (t > 3.5) put(s, 'mao_amora_frente', 0, hx, hy, {}); }, '#3a1830'); } },
  { // três botões, e nenhum serve
    secs: 9.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.4, 'leaves'), ...[0.6, 0.8, 1, 1.3, 1.6].map((at) => snd(at, 'count')), snd(3, 'type'), snd(4.6, 'type'), snd(6.4, 'type')], lines: [say(4.2, 'Esse botão falta desde que eu acordei.', 'necromante')],
    draw(s, t) { const which = t < 4 ? 0 : t < 5.8 ? 1 : 2, f = act(t, [0, 0], [1.6, 3], [2.4, 0], [2.9, 1], [3.9, 0], [4.5, 1], [5.5, 3], [6.3, 1], [8, 2]); stage(s, camera(t, [0, [270, 290, 2]], [2.4, [262, 280, 1.9]], [9.4, [256, 268, 1.85]]), () => ward(s, { draw: () => { hero(s, 'gn_ri', act(t, [0, 0], [3, 2], [6, 0]), 186); put(s, 'bolsa', 0, 342, 352, { rot: 2, k: 0.8 }); spill(s, t); person(s, 'ga_botoes', f, 280, FLOOR + 14, { flip: true }); if (f === 1 && which) { s.dot(280 - 60, FLOOR + 14 - 68, 18, '#f6d6c8'); put(s, 'botoes', which, 280 - 60, FLOOR + 14 - 66, { k: which === 1 ? 0.8 : 0.9 }); } } })); } },
  { secs: 5.4, fadeIn: 0.06, fadeOut: 0.06, lines: [say(1.5, 'Então dá para faltar mais um pouco, não dá?', 'amora')],
    draw(s, t) { stage(s, camera(t, [0, [258, 268, 1.85]], [5.4, [256, 270, 1.95]]), () => ward(s, { draw: () => { hero(s, 'gn_ri', 0, 186); spill(s, 9); person(s, 'ga_botoes', act(t, [0, 2], [4.4, 0], [4.7, 2]), 280, FLOOR + 14 + Math.sin(t * 1.8) * 0.8, { flip: true }); s.glow(244, 326, 26, '#ff6a8a', 0.25); } })); } },
  { // a roda entre os dois
    secs: 8, fadeIn: 0.06, fadeOut: 0.6, cues: [...walk(3.4, 4.6, 0.34)], lines: [say(0.8, 'Amora.', 'necromante'), say(3, 'Eu sei, eu sei, eu já vou subir na roda! É que eu estou indo devagar.', 'amora')],
    draw(s, t) { const up = t > 2.4, x = track(t, [0, 280], [3.2, 282], [4.6, 318]); stage(s, camera(t, [0, [244, 268, 1.85]], [2.4, [250, 264, 1.75]], [4.6, [310, 242, 1.5]], [8, [320, 242, 1.5]]), () => ward(s, { draw: () => { hero(s, 'gn_ri', act(t, [0, 0], [0.7, 1], [0.9, 0], [5.6, 2]), 186); spill(s, 9); if (!up) person(s, 'ga_botoes', act(t, [0, 2], [1.4, 0]), 280, FLOOR + 14, { flip: true }); else person(s, t > 3.2 && t < 4.6 ? 'amora_anda' : 'amora_frente', t > 3.2 && t < 4.6 ? act(t, [3.2, steps(), 8]) : 0, x, FLOOR + 10); } })); } },
]);

const AX = 352, KX = 462;
export const AMORA = cut([
  { // um pé, e a porta treme; os dois, e ela se abre
    secs: 6.6, fadeIn: 0.5, fadeOut: 0.06, cues: [snd(1, 'thud'), snd(1.1, 'quake'), snd(2.8, 'thud'), snd(3, 'seal'), snd(3.4, 'gate')],
    draw(s, t) { const two = t > 2.8, x = track(t, [0, 306], [0.9, 334], [2.3, 334], [2.8, CX]); stage(s, camera(t, [0, [392, 296, 2.2]], [2.6, [394, 292, 2.15]], [3.6, [380, 232, 1.2]], [6.6, [380, 228, 1.15]]), () => ward(s, { on: two ? 1 : t > 1 ? 0.4 * (1 - span(t, 1.2, 2)) : 0, open: part(t, 3.4, 5), shake: t > 1 && t < 1.8 ? t : 0, draw: () => { const step = (t > 0.3 && t < 0.9) || (t > 2.3 && t < 2.8); person(s, step ? 'amora_anda' : two ? 'amora_frente' : 'amora_lado', step ? act(t, [0, steps(), 8]) : 0, x, FLOOR + 8); hero(s, 'gn_ri', 0, 210); } })); if (two) s.flash(0.16 * (1 - span(t, 2.8, 3.2)), '#ff8a9a'); } },
  { secs: 5.2, fadeIn: 0.06, fadeOut: 0.06, cues: walk(0, 1.4), lines: [say(2, 'E quanto tempo eu espero por você?', 'amora')],
    draw(s, t) { const go = t < 1.5; stage(s, camera(t, [0, [400, 232, 1.5]], [5.2, [400, 240, 1.7]]), () => ward(s, { on: 1, open: 1, draw: () => { person(s, go ? 'gn_anda' : 'gn_adeus', go ? act(t, [0, steps(), 7]) : 0, track(t, [0, 300], [1.5, KX]), FLOOR - 14, { k: 0.86 }); person(s, 'amora_lado', 0, AX, FLOOR + 8, { up: t > 1.8 && t < 2 ? 1 : 0 }); put(s, 'bolsa', 0, AX + 12, FLOOR - 42, { k: 0.66 }); } })); } },
  { // o maço: na mão dele, nas dos dois, nas dela
    secs: 9.4, fadeIn: 0.06, fadeOut: 0.06, cues: [...walk(1.9, 2.7), snd(3.3, 'leaves'), snd(4.5, 'leaves'), snd(5.4, 'leaves')], lines: [say(6.2, 'Guarde estas cartas para mim, que eu venho buscar.', 'necromante')],
    draw(s, t) { const turn = t > 1.8, hx = track(t, [0, KX], [1.9, KX], [2.7, AX + 122]); stage(s, camera(t, [0, [410, 240, 1.7]], [2.7, [410, 262, 2]], [4.2, [408, 290, 2.6]], [5.8, [404, 288, 2.6]], [7, [412, 262, 2.1]], [9.4, [412, 260, 2.1]]), () => ward(s, { on: 1, open: 1, draw: () => { const her = (): void => person(s, t > 4.2 ? 'ga_recebe' : 'amora_lado', t > 4.2 ? act(t, [4.2, 0], [5.4, 1], [6.2, 2]) : 0, AX, FLOOR + 8), his = (): void => { if (!turn) person(s, 'gn_adeus', 0, KX, FLOOR - 14, { k: 0.86 }); else if (t < 2.7) hero(s, 'gn_anda', act(t, [1.8, steps(), 8]), hx, true); else hero(s, 'gn_maco', act(t, [2.7, 0], [3.3, 1], [4, 2], [5.4, 3], [6, 4]), hx, true); }; if (t > 4.4 && t < 5.4) { his(); her(); } else { her(); his(); } } })); } },
  { // o polegar na queimadura
    secs: 6.8, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(1, 'leaves')], lines: [say(1, 'Mas você disse que estas cartas eram suas.', 'amora'), say(4.8, 'E são minhas.', 'necromante')],
    draw(s, t) { if (t < 4) { close(s, [360, 330, 2.8], () => ward(s, { on: 1, draw: () => undefined }), 0.35, () => { const k = track(t, [0, 0.92], [4, 1]), th = track(t, [0, 190], [0.8, 112]), rub = track(t, [0.8, 0], [1.8, -16], [3, 6], [4, -10]), y = 26 + Math.sin(t * 2) * 2; s.g.scale(k, k); put(s, 'mao_amora_perto', 1, th, y, {}); put(s, 'maco_perto', 0, -20, 74, {}); put(s, 'mao_amora_frente', 0, th + 6 + rub, y - Math.abs(rub) * 0.2, {}); }, '#3a1830'); return; } stage(s, camera(t, [4, [446, 232, 2.3]], [6.8, [440, 232, 2.4]]), () => ward(s, { on: 1, open: 1, draw: () => { person(s, 'ga_recebe', 2, AX, FLOOR + 8); hero(s, 'gn_ri', act(t, [4, 2], [4.5, 0]), AX + 122, true); } })); } },
  { secs: 5.6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.5, 'leaves')], lines: [say(1.9, 'Então vai logo, que esta porta é pesada!', 'amora')],
    draw(s, t) { stage(s, camera(t, [0, [AX, 288, 2.7]], [5.6, [AX + 4, 286, 2.9]]), () => ward(s, { on: 1, open: 1, draw: () => person(s, 'ga_maco', act(t, [0, 0], [0.5, 2], [1.2, 4], [1.9, 2], [3, [4, 2], 2.4], [4.4, 4]), AX, FLOOR + 8 + (t > 1.2 ? Math.sin(t * 22) * 0.5 : 0)) })); } },
  { // a roda que nem desceu
    secs: 5.2, fadeIn: 0.06, fadeOut: 0.3, cues: walk(2.9, 5),
    draw(s, t) { const go = t > 2.8; stage(s, camera(t, [0, [400, 250, 1.6]], [5.2, [390, 232, 1.25]]), () => ward(s, { on: 1, open: 1, outside: () => { if (go && t > 3.9) put(s, 'gn_adeus', 0, CX + 10, FLOOR - 24 - (t - 3.9) * 6, { k: 0.8 - (t - 3.9) * 0.06, alpha: 1 - span(t, 4.3, 5.2) }); }, draw: () => { if (!go) hero(s, 'gn_ri', act(t, [0, 2], [1.4, 0], [2.5, 1]), AX + 122, true); else if (t <= 3.9) person(s, 'gn_adeus', 0, mixn(AX + 110, CX + 24, span(t, 2.8, 3.9)), mixn(FLOOR + 2, FLOOR - 22, span(t, 2.8, 3.9)) - Math.abs(Math.sin(t * 7)) * 2, { k: mixn(0.92, 0.8, span(t, 2.8, 3.9)) }); person(s, 'ga_maco', act(t, [0, 4], [1.6, 0], [3, 1]), AX - 10, FLOOR + 10); } })); } },
  { // o quadrado de luz, na proporção da tela de 2017
    secs: 10, fadeIn: 0.5, fadeOut: 1,
    draw(s, t) { stage(s, camera(t, [0, [380, 206, 1.16]], [10, [380, 206, 1.06]]), () => tunnel(s, t, act(t, [0, 0], [2.2, 5], [6.6, [5, 6], 0.8]), act(t, [0, 0], [3.4, 1], [3.8, 2], [6, [2, 3], 0.7]))); } },
]);
/** Do fundo do corredor: a porta é um quadrado de luz de 16 por 15, com ela no meio, e as costas dele na frente. */
export function tunnel(s: Cine, t: number, her: number, his: number | null): void {
  const { g } = s, w = 192, h = 180, x = 292, y = 92; g.fillStyle = '#08070d'; g.fillRect(-80, -80, 920, 560); for (let i = 5; i > 0; i--) { const q = i * 0.34; g.strokeStyle = '#1a1620'; g.lineWidth = 3; g.strokeRect(x - w * q, y - h * q * 0.6, w * (1 + q * 2), h * (1 + q * 1.3)); }
  poly(s, [[x, y + h], [x + w, y + h], [x + w + 190, 420], [x - 190, 420]], '#2c2030'); poly(s, [[x + 10, y + h], [x + w - 10, y + h], [x + w + 70, 420], [x - 70, 420]], '#4a3444');
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h); g.scale(0.66, 0.66); g.translate(-CX, -372); scenery(s, 'gram_afetos'); wash(s, '#ffe0c0', 0.24, 'lighter'); post(s, CX, WY - 6, 4, 1, 1, 58); person(s, 'ga_maco', her, CX, FLOOR + 2); g.restore(); g.strokeStyle = '#6a5260'; g.lineWidth = 4; g.strokeRect(x, y, w, h); s.glow(x + w / 2, y + h / 2, 190, '#ffd8c0', 0.22);
  if (his !== null) { put(s, 'gn_adeus', his, 524, 424 + Math.sin(t * 1.4) * 0.8, { k: 1.14, tint: '#08060e', tk: 0.34 }); }
}

// ---- a estufa
function glass(s: Cine, t: number, draw: () => void, door = 0, out?: () => void): void {
  const { g } = s; scenery(s, 'gram_estufa'); if (door > 0) { g.save(); g.beginPath(); g.rect(608, 104, 92, 224); g.clip(); lawn(s, DAY); g.restore(); out?.(); const e = 700 - 92 * (1 - door * 0.82), d = door * 14; poly(s, [[700, 104], [e, 104 - d], [e, 328 + d], [700, 328]], '#3a6a58'); poly(s, [[694, 112], [e + 5, 112 - d], [e + 5, 320 + d], [694, 320]], '#6a9a84'); poly(s, [[690, 122], [e + 9, 122 - d], [e + 9, 200], [690, 196]], '#e8f2dc'); }
  order(s, 475, 156, 62, 80); put(s, 'regador', 0, 356, 346, { k: 0.9 }); const q = (t * 0.6) % 1; if (q < 0.5) s.dot(412, 300 + q * q * 180, 3, '#bfe2ff'); draw(); s.glow(380, 120, 300, '#fff2c8', 0.14);
}
/** A Ordem de serviço nº 1, na moldura, com a letra bonita. */
function order(s: Cine, x: number, y: number, w: number, h: number): void {
  const { g } = s, k = w / 62; poly(s, [[x - w - 7 * k, y - h - 7 * k], [x + w + 7 * k, y - h - 7 * k], [x + w + 7 * k, y + h + 7 * k], [x - w - 7 * k, y + h + 7 * k]], '#4a2c1c'); poly(s, [[x - w - 3 * k, y - h - 3 * k], [x + w + 3 * k, y - h - 3 * k], [x + w + 3 * k, y + h + 3 * k], [x - w - 3 * k, y + h + 3 * k]], '#c99232'); poly(s, [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]], '#f2e6c8');
  write(s, 'COMPANHIA CALDEIRA', x, y - h + 16 * k, 9 * k, '#2a2030', 0); write(s, 'Ordem de serviço nº 1', x, y - h + 30 * k, 10 * k, '#2a2030', 0); g.fillStyle = '#4a3c4c';
  for (let i = 0; i < 7; i++) script(s, x - w + 9 * k, y - h + (48 + i * 11) * k, w * 2 - (18 + (i * 17) % 30) * k, k, i); g.fillStyle = '#b8404a'; g.globalAlpha = 0.75; g.fillRect(x - w + 14 * k, y + h - 25 * k, 78 * k, 1.5 * k); g.fillRect(x - w + 14 * k, y + h - 12 * k, 78 * k, 1.5 * k); for (let i = 0; i < 9; i++) g.fillRect(x - w + (20 + i * 8) * k, y + h - 20 * k, 4 * k, 4 * k); g.globalAlpha = 1;
}
/** Uma linha na letra dele, sem dizer o que está escrito: laços inclinados, sempre do mesmo jeito. */
function script(s: Cine, x: number, y: number, w: number, k: number, seed: number): void { const { g } = s; g.save(); g.strokeStyle = '#3a2c44'; g.lineWidth = 1.1 * k; g.beginPath(); let at = x, up = true; while (at < x + w) { const n = (3 + ((seed * 7 + Math.round((at - x) / k)) % 3)) * k, tall = (seed * 5 + Math.round((at - x) / k)) % 7 === 0 ? 5 : 2.6; if (up) g.moveTo(at, y); g.quadraticCurveTo(at + n * 0.9, y - tall * 1.6 * k, at + n * 0.5, y); g.quadraticCurveTo(at + n * 0.6, y + 1.4 * k, at + n, y - 0.6 * k); at += n; up = (seed + Math.round((at - x) / k)) % 9 === 0; if (up) at += 4 * k; } g.stroke(); g.restore(); }
export const GREENHOUSE = cut([
  { secs: 7.4, fadeIn: 0.8, fadeOut: 0.5, cues: [...walk(0.3, 2.6), snd(3.2, 'splash'), snd(5, 'splash')], lines: [[1, 'No meio da fábrica havia um cômodo sem máquina nenhuma.', 5.2]],
    draw(s, t) { stage(s, camera(t, [0, [300, 214, 1.05]], [3, [330, 236, 1.35]], [5.4, [344, 262, 1.8]], [7.4, [410, 232, 1.5]]), () => glass(s, t, () => { const go = t < 2.8; hero(s, go ? 'gn_anda' : 'gn_ri', go ? act(t, [0, steps(), 7]) : act(t, [2.8, 2], [6, 0]), track(t, [0, 60], [2.8, 262])); })); } },
]);
export const ORDER = cut([
  { // a mesma mão
    secs: 5.6, fadeIn: 0.3, fadeOut: 0.06, cues: [snd(0.7, 'leaves')], lines: [say(3, 'É a mesma letra do envelope.', 'necromante')],
    draw(s, t) { const a = part(t, 0.5, 1.5); close(s, [170, 130, 2.6], () => glass(s, t, () => undefined), 0.3, () => { const k = track(t, [0, 1], [5.6, 1.08]); s.g.scale(k, k); order(s, 104, 4, 104, 134); const x = mixn(-420, -152, a), y = 26 + Math.sin(t * 1.5) * 2; put(s, 'pinca', 0, x - 78, y + 22, { k: 0.5, flip: true }); s.g.save(); s.g.translate(x, y); s.g.rotate(-0.06); envelope(s, 92, 58, false); for (let i = 0; i < 3; i++) script(s, -60, -14 + i * 20, [112, 84, 60][i]!, 1.8, i + 2); s.g.restore(); put(s, 'pinca_frente', 1, x - 78, y + 22, { k: 0.5, flip: true }); }, '#4a5a40'); } },
  { // o capacho, e o trinco de jardim
    secs: 4.6, fadeIn: 0.06, fadeOut: 0.5, cues: [snd(0.6, 'leaves'), snd(1.1, 'leaves'), snd(2.6, 'block'), snd(3, 'gate')],
    draw(s, t) { stage(s, camera(t, [0, [590, 300, 2.2]], [1.8, [590, 290, 2.1]], [2.6, [610, 226, 1.7]], [4.6, [620, 222, 1.7]]), () => glass(s, t, () => { poly(s, [[566, 352], [646, 352], [656, 366], [556, 366]], '#7a5a3a'); poly(s, [[570, 354], [642, 354], [650, 363], [562, 363]], '#a88050'); hero(s, 'gn_cuida', act(t, [0, [2, 1], 3.4], [1.7, 1], [2.4, 0]), 586); }, part(t, 2.9, 4.4))); } },
]);
/** O banco com a cartola em cima do caderno, na ponta nova. */
export function bench(s: Cine, x: number, y: number, o: { hat?: boolean; book?: number | null; shears?: boolean; coat?: boolean } = {}): void {
  put(s, 'banco_jardim', 0, x, y); if (o.coat) { const { g } = s; for (const [a, b, c] of [[28, 72, '#0b0910'], [31, 69, '#292331'], [31, 48, '#40374a']] as const) { g.fillStyle = c; g.fillRect(x + a + 40, y - 138 + (a > 28 ? 3 : 0), b - a, a > 28 ? 34 : 40); } g.fillStyle = '#8a2a32'; g.fillRect(x + 71, y - 109, 38, 4); put(s, 'botao_osso', 0, x + 94, y - 122, { k: 0.56 }); }
  if (o.book !== null) put(s, 'placar', o.book ?? 0, x + (o.hat === false ? 0 : -72), y - 47, { k: 0.7 }); if (o.hat !== false) put(s, 'cartola', 0, x - 72, y - 54, { k: 0.8 }); if (o.shears) { const { g } = s; g.save(); g.translate(x + 160, y - 76); g.rotate(1.57); put(s, 'tesoura', 0, 0, 0); g.restore(); }
}
export const ENTER = cut([
  { // o zumbido acaba de uma vez
    secs: 6.4, fadeIn: 0.9, fadeOut: 0.06, cues: [snd(0.5, 'gate'), snd(1.2, 'leaves'), snd(3.6, 'crystal')], lines: [[1.4, 'A grama tinha sido cortada naquela manhã, como em todas as outras.', 5.8]],
    draw(s, t) { stage(s, camera(t, [0, [380, 250, 1.3]], [6.4, [380, 214, 1]]), () => { lawn(s, DAY); bench(s, 196, 320); putBarao(s.g, s.assets, BAR_POSES.apara(t, 1, { ...BAR, hat: 0, wear: 0 }, 0), 590, 296, 3, 0.62); hedge(s, 634, 300, 126, 110); }); s.flash(1.4 * (1 - span(t, 0, 1.3)), '#fff8dc'); } },
  { // a madeira gasta de um lado só
    secs: 5.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.6, 'leaves')],
    draw(s, t) { stage(s, camera(t, [0, [460, 280, 2.1]], [2.2, [430, 280, 2.1]], [5.4, [330, 276, 2.3]]), () => { lawn(s, DAY); bench(s, 400, 340); for (let i = 0; i < 4; i++) { const q = (t * 0.16 + i * 0.27) % 1; s.dot(200 + q * 420, 180 + q * 130 + Math.sin(t * 2 + i) * 9, 4, '#86c452', 0.9); } }); } },
  { // corta, corta, para
    secs: 4.6, fadeIn: 0.06, fadeOut: 0.5, cues: [snd(0.6, 'slash'), snd(1.3, 'slash'), snd(2.4, 'slash')],
    draw(s, t) { const snip = [0.6, 1.3, 2.4].reduce((n, at) => n + (t > at - 0.35 && t < at + 0.1 ? (t < at ? span(t, at - 0.35, at - 0.05) : 1 - span(t, at, at + 0.1)) : 0), 0); stage(s, camera(t, [0, [470, 226, 1.4]], [4.6, [500, 222, 1.7]]), () => { lawn(s, DAY); hedge(s, 604, 304, 156, 150); putBarao(s.g, s.assets, BAR_POSES.apara(t, 1, { ...BAR, hat: 0, wear: 0 }, snip), 548, 306, 3, 0.8); for (const at of [0.62, 1.32, 2.42]) if (t > at && t < at + 0.8) for (let i = 0; i < 4; i++) s.dot(604 + i * 6, 196 + (t - at) * 110 + i * 5, 4, i % 2 ? '#5aa23c' : '#86c452'); }); } },
]);
