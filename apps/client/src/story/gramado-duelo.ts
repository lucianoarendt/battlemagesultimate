import { sfx } from '../audio/sfx.ts';
import { BAR_PLAIN, BAR_POSES, type BarFace, type BarPose, barIdle, barMix, barWalk } from '../render/barao.ts';
import type { Voice } from '../ui/voices.ts';
import { type Cine, type Shot, mixn, rnd, span } from '../ui/cine.ts';
import { FLOOR, act, camera, hop, person, put, say, scenery, spark, stage, steps, track } from './atuar.ts';
import { bench } from './gramado-afetos.ts';
import { EMBER, LATE, baron, chestOf, gate, lawn, orb, palmOf, part, post, tufts, cut } from './gramado-palco.ts';
import { poly } from './neve.ts';
import { close, write } from './parque-palco.ts';

/** O último duelo e o banco: a máscara que racha, "Mais uma" e o nome. */
const snd = (at: number, id: Parameters<typeof sfx>[0]): readonly [number, () => void] => [at, () => sfx(id)], walk = (at: number, until: number, gap = 0.45): (readonly [number, () => void])[] => { const out: (readonly [number, () => void])[] = []; for (let q = at; q < until; q += gap) out.push(snd(q, 'type')); return out; };
const Y = FLOOR + 6, NX = 240, TX = 500, as = (face: BarFace, more: Partial<BarPose> = {}): BarPose => ({ ...BAR_PLAIN, face, ...more });
const hero = (s: Cine, id: string, f: number, x: number, flip = false, y = Y): void => person(s, id, f, x, y, { k: 0.94, flip });
const field = (s: Cine, draw: () => void, sun = 0.5): void => { lawn(s, LATE, { sun }); draw(); };
/** Um pedaço de bronze que gira enquanto cai. */
const chip = (s: Cine, x: number, y0: number, y1: number, q: number, k = 1): void => { if (q <= 0) return; const f = q * q; put(s, 'caco_perto', 0, x + q * 8, mixn(y0, y1, Math.min(1, f)) - 2, { k: 0.1 * k, rot: q * 5 }); };

/** Do pedaço no chão até a porta da estufa: toca igual nos dois finais do duelo. */
const FALLEN: readonly Shot[] = [
  { // o polegar cabe
    secs: 8.6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.1, 'block'), snd(1.1, 'leaves'), snd(2.5, 'tick'), snd(3.6, 'block')], lines: [say(5, 'Eu conheço esta máscara, porque fui eu que a fiz.', 'necromante')],
    draw(s, t) { const up = part(t, 1.3, 2.2), turn = span(t, 2.2, 2.8), flip = Math.cos(turn * 3.1416), thumb = part(t, 3.1, 3.6); close(s, [420, 360, 3.4], () => field(s, () => undefined), 0.12, () => { const k = track(t, [0, 0.9], [8.6, 1.06]), y = mixn(92, 10, up), hand = track(t, [0.3, 420], [1.1, 0]); s.g.scale(k, k); if (up < 1) for (let i = 0; i < 16; i++) s.dot(-170 + i * 22, 118 + (i % 3) * 8, 12, i % 2 ? '#3f8630' : '#5aa23c', 0.9 * (1 - up)); put(s, 'pinca', 0, hand, y, {}); s.g.save(); s.g.translate(0, y); s.g.scale(Math.max(0.06, Math.abs(flip)), 1); put(s, 'caco_perto', flip > 0 ? 1 : 0, 0, 0, {}); s.g.restore(); put(s, 'pinca_frente', thumb > 0.6 ? 1 : 0, hand + (1 - thumb) * 26, y - (1 - thumb) * 10, {}); if (thumb >= 1) s.glow(0, y, 60 * spark(t, 3.6, 0.9), '#ffe0a0', 0.6); }, '#1c2a14'); } },
  { // o rosto de baixo
    secs: 7.2, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(1.5, 'block'), snd(2, 'thud')], lines: [say(4.1, 'E quem estava embaixo dela?', 'barao')],
    draw(s, t) { const open = t > 1.4, p = barMix({ ...BAR_POSES.rosto(t, -1, as(open ? 'metade' : 'rachada')), look: 0 }, { ...barIdle(t, -1, as('metade')), look: 0 }, part(t, 0.8, 2)), q = span(t, 1.5, 2.1); stage(s, camera(t, [0, [TX, 208, 3.2]], [2.4, [TX, 208, 3.3]], [7.2, [TX, 206, 3.7]]), () => field(s, () => { baron(s, { ...p, face: open ? (t > 2.6 && t < 2.75 ? 'metade_pisca' : 'metade') : 'rachada' }, TX); if (q > 0 && q < 1) { s.g.save(); s.g.translate(TX + 12, 212 + q * q * 130); s.g.rotate(q * 1.6); s.g.beginPath(); s.g.rect(0, -60, 60, 80); s.g.clip(); put(s, 'mascara_perto', 0, 0, 0, { k: 0.165 }); s.g.restore(); } })); } },
  { // ele procura, de verdade
    secs: 9.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.2, 'timestop')], lines: [say(6.3, 'Eu não lembro.', 'necromante')],
    draw(s, t) { const x = track(t, [0, 320], [2.6, 320], [3.2, 334], [5.2, 334], [5.8, 324]), f = act(t, [0, 0], [1.1, 1], [1.5, 0], [3.9, 2], [4.8, 0], [6, 2]); stage(s, camera(t, [0, [338, 224, 2.7]], [9.4, [336, 222, 2.95]]), () => field(s, () => { hero(s, 'gn_ri', f, x); baron(s, { ...barIdle(t, -1, as('metade')), look: -1 }, TX - 20); })); } },
  { // a cara de quem espera, que se desfaz
    secs: 9, fadeIn: 0.06, fadeOut: 0.06, lines: [say(3.6, 'Eu esqueci o meu nome no gelo, mas achei que você o tivesse guardado.', 'barao')],
    draw(s, t) { const down = part(t, 2.2, 3.4), blink = (t > 1.3 && t < 1.45) || (t > 2.5 && t < 2.8) || (t > 7.6 && t < 7.8), hand = part(t, 6.6, 7.6), base = as(blink ? 'metade_pisca' : 'metade'), p = { ...barMix(barIdle(t, -1, base), { ...BAR_POSES.rosto(t, -1, base), left: [13, -26] as const }, hand) }; stage(s, camera(t, [0, [TX, 208, 3.6]], [9, [TX, 210, 3.1]]), () => field(s, () => baron(s, { ...p, look: 0, nod: mixn(0, 0.1, down), lean: -0.04 * down }, TX))); } },
  { // o bolso, e a cadeira vazia ao lado dela
    secs: 4.6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.4, 'leaves'), snd(1.9, 'ice')],
    draw(s, t) { if (t > 2) { stage(s, camera(t, [2, [500, 244, 1.7]], [4.6, [514, 244, 1.8]]), () => { scenery(s, 'gram_gelo'); gate(s, 1); post(s, 500, 362, 1, 0); put(s, 'cadeira_gelo', 0, 556, FLOOR); person(s, 'gv_lado', act(t, [2, 0], [2.7, 5]), 484, FLOOR); }); return; } stage(s, camera(t, [0, [320, 232, 2]], [2, [316, 232, 2]]), () => field(s, () => { const turn = t > 1; hero(s, turn ? 'gn_ri' : 'gn_envelope', turn ? 1 : 3, 324, turn); if (t < 0.5) put(s, 'caco_perto', 0, 324 + 24, Y - 62 + t * 10, { k: 0.1 }); })); } },
];
export const MASK = cut([
  { // o bronze trinca
    secs: 5.2, fadeIn: 0.05, fadeOut: 0.06, cues: [snd(0.15, 'arrow'), snd(0.5, 'blunder'), snd(0.72, 'ice'), snd(4.5, 'tick')],
    draw(s, t) { const hit = t > 0.5, frozen = t > 0.5 && t < 0.7, crack = span(t, 0.7, 1.4), p = barMix(barIdle(frozen ? 0.5 : t, -1, as(crack > 0 ? 'rachada' : 'inteira')), { ...BAR_POSES.rosto(t, -1, as('rachada')), look: 0 }, part(t, 1.4, 2.1)); stage(s, camera(t, [0, [TX - 30, 212, 2.3]], [0.5, [TX - 6, 210, 2.9]], [5.2, [TX, 210, 3.3]]), () => field(s, () => { baron(s, { ...p, look: 0, nod: hit ? -0.14 * (1 - span(t, 0.9, 1.6)) : 0, lean: p.lean + (hit ? 0.1 * (1 - span(t, 0.8, 1.6)) : 0) }, TX); if (t < 0.5) orb(s, mixn(330, TX - 14, t / 0.5), 210, 9); else s.glow(TX - 6, 212, 110 * spark(t, 0.5, 0.5), '#bfe2ff', 1); if (hit) for (let i = 0; i < 12; i++) { const q = span(t, 0.7, 1.5); if (q > 0 && q < 1) s.dot(TX + (rnd(i) - 0.5) * 120 * q, 210 + (rnd(i + 5) - 0.7) * 90 * q + 90 * q * q, 3, i % 2 ? '#fff0a8' : '#b67e34', 1 - q); } chip(s, TX + 2, 226, 360, span(t, 4.4, 5.3)); })); s.flash(0.5 * spark(t, 0.5, 0.25), '#e0f0ff'); if (frozen) s.shake(0.5); } },
  ...FALLEN,
  { // o tufo de volta ao buraco
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.5, cues: [snd(1.6, 'leaves'), snd(2.6, 'thud'), snd(3.3, 'thud'), ...walk(5.6, 8)], lines: [say(5.2, 'Ainda faltam dois acertos.', 'barao')],
    draw(s, t) {
      const base = as('metade'), low = BAR_POSES.agacha(t > 2.4 && t < 3.8 ? t : 1.9, -1, base), p = t < 1.2 ? barMix(barIdle(t, -1, base), low, part(t, 0.3, 1.1)) : t < 3.8 ? low : barMix(low, { ...barIdle(t, -1, base), right: [-16, -33], rh: 'aberta', ra: Math.PI * 0.9 }, part(t, 3.8, 4.8)), X = 480, hx = X - 46, h = palmOf(p, 'right', X);
      stage(s, t < 4 ? camera(t, [0, [460, 300, 2]], [1.2, [446, 322, 2.8]], [4, [446, 322, 2.9]]) : camera(t, [4, [470, 244, 2]], [5.4, [430, 234, 1.5]], [8.4, [400, 230, 1.3]]), () => field(s, () => { s.g.fillStyle = '#3a2618'; s.g.beginPath(); s.g.ellipse(hx, Y + 2, 17, 6, 0, 0, 7); s.g.fill(); const inn = part(t, 1.5, 2.4); if (t < 1.2) { for (let i = 0; i < 5; i++) s.dot(hx - 34 + i * 5, Y - 2 - (i % 2) * 4, 7, i % 2 ? '#5aa23c' : '#3f8630'); } else { s.g.fillStyle = '#3f8630'; s.g.beginPath(); s.g.ellipse(t < 2.4 ? h[0] : hx, mixn(h[1] + 6, Y + 1, inn), 18, 7 - (t > 2.5 && t < 2.8 ? 2 : 0), 0, 0, 7); s.g.fill(); for (let i = 0; i < 7; i++) s.dot((t < 2.4 ? h[0] : hx) - 14 + i * 5, mixn(h[1], Y - 5, inn) - (i % 2) * 3, 4, '#86c452'); } baron(s, p, X); if (t > 4) for (let i = 0; i < 4; i++) s.dot(h[0] - 6 + i * 4, h[1] - 3 + (i % 2) * 3, 3, '#5a3a20'); const go = t > 5.4; hero(s, go ? 'necro_livre' : 'gn_ri', go ? act(t, [5.4, steps(), 7]) : 0, go ? 320 - (t - 5.4) * 62 : 320, go); }));
    } },
]);

// ---- "Mais uma"
/** As sombras compridas de dois rapazes na mesma pose, na grama. */
function shades(s: Cine, x: number, y: number, flip: boolean, a: number): void { const { g } = s; g.save(); g.translate(x, y); g.transform(1, 0, flip ? -0.9 : 0.9, -0.46, 0, 0); put(s, 'gn_orbe', 0, 0, 0, { k: 0.8, flip, tint: '#0f2a16', tk: 1, alpha: a }); g.restore(); }
const dusk = (s: Cine, t: number, p: BarPose, x: number, y = Y): void => { const c = chestOf(p, x, y); s.glow(c[0], c[1], 46 + Math.sin(t * 5) * 5, EMBER, 0.55); };
const LOW = as('metade', { heat: 0.3 });
const ASK: Shot = { // a mão que não tem luz
  secs: 5, fadeIn: 0.06, fadeOut: 0.06, lines: [say(2, 'Mais uma.', 'barao')],
  draw(s, t) { const p = { ...BAR_POSES.cansado(t, -1, LOW, part(t, 0.9, 1.8)), look: t > 1.6 ? 0 as const : -1 as const }; stage(s, camera(t, [0, [TX - 16, 240, 2.3]], [5, [TX - 22, 232, 2.5]]), () => field(s, () => { baron(s, p, TX); dusk(s, t, p, TX); }, 0.85)); } };
const LIT: Shot = { // o orbe responde sozinho, e não sai
  secs: 6.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(1.1, 'ready'), snd(2.8, 'crystal'), snd(4.4, 'crystal')],
  draw(s, t) { const p = BAR_POSES.cansado(t, -1, LOW, 1); stage(s, camera(t, [0, [NX + 20, 236, 2.1]], [1.9, [NX + 20, 236, 2.1]], [3, [380, 232, 1.06]], [6.4, [380, 232, 1]]), () => field(s, () => { const a = part(t, 1.9, 3.2) * 0.62; shades(s, 250, 322, false, a); shades(s, 520, 322, true, a); hero(s, 'gn_orbe', act(t, [0, 4], [0.7, 0], [1.1, 1], [1.5, 2], [1.7, 1]), 250, false, 322); baron(s, p, 520, 322); dusk(s, t, p, 520, 322); s.glow(250 + 48, 322 - 104, 44 + Math.sin(t * 24) * 3, '#6fb7ff', span(t, 1.1, 1.5) * 0.9); }, 0.85)); } };
export const ONCE_MORE = cut([
  { // o braço cede uma vez
    secs: 7.2, fadeIn: 0.05, fadeOut: 0.06, cues: [snd(0.1, 'heartfall'), snd(0.7, 'thud'), snd(3.6, 'thud')],
    draw(s, t) { const lie = BAR_POSES.caido(t, -1, LOW), up = BAR_POSES.cotovelo(t, -1, LOW, 1), fall = barMix({ ...barIdle(t, -1, LOW), lean: 0.3 }, lie, part(t, 0, 0.7)), p = t < 0.8 ? fall : t < 3.4 ? barMix(lie, up, part(t, 1.9, 2.8)) : t < 4.6 ? barMix(up, lie, part(t, 3.4, 3.7)) : barMix(lie, up, part(t, 4.8, 5.9)); stage(s, camera(t, [0, [450, 246, 1.5]], [1.2, [480, 290, 2]], [5.8, [480, 290, 2.1]], [7.2, [480, 276, 1.9]]), () => field(s, () => { baron(s, p, 470); dusk(s, t, p, 470); tufts(s, 500, Y, span(t, 0.7, 1.7), 16, 110); }, 0.85)); } },
  ASK, LIT,
]);

// ---- o banco
const BX = 400, BY = 360, TY = 362;
/** O banco do gramado com os dois. Ele à esquerda, no lado novo; o outro na madeira gasta. */
interface Sit { his?: number | null; p?: BarPose | null; hat?: boolean; ground?: boolean; mask?: boolean; book?: number | null; coat?: boolean; front?: () => void; behind?: () => void }
function seats(s: Cine, t: number, o: Sit): void { o.behind?.(); const { g } = s; g.save(); g.translate(BX, BY); g.scale(0.86, 0.86); bench(s, 0, 0, { hat: o.hat ?? false, book: o.hat ? 0 : o.book ?? null, shears: true, coat: o.coat !== false }); g.restore(); if (o.ground) put(s, 'cartola', o.mask ? 1 : 0, BX - 176, BY + 16, { k: 0.8 }); if (o.p) { baron(s, o.p, BX + 62, TY, 0.88, false); if (o.p.heat < 0.5) dusk(s, t, o.p, BX + 62, TY); } if (typeof o.his === 'number') put(s, 'necro_banco', o.his, BX - 66, TY + 2, { k: 0.94 }); o.front?.(); }
const sunset = (s: Cine, draw: () => void, sun = 0.9): void => { lawn(s, LATE, { sun }); draw(); };
const breathe = (t: number): number => Math.floor(t * 0.9) % 2;
const SIT = (t: number, face: BarFace, more: Partial<BarPose> = {}): BarPose => ({ ...BAR_POSES.senta(t, -1, LOW), face, look: 0, feet: [[-9, 0], [0, 0]], right: [-6, -18], left: [5, -18], ...more });
/** O caderno: duas colunas, na letra bonita, e uma vitória riscada. */
function scores(s: Cine, o: { one?: number } = {}): void { put(s, 'placar_perto', 0, 0, 4, {}); write(s, 'Eu', -164, -126, 34, '#2a2030', 0); write(s, 'Ele', 164, -126, 34, '#2a2030', 0); s.g.fillStyle = '#3a2c44'; for (let c = 0; c < 9; c++) for (let r = 0; r < 4; r++) { const x = 46 + c * 27, y = -96 + r * 44; for (let i = 0; i < 4; i++) s.g.fillRect(x + i * 5, y, 2.4, 26); s.g.save(); s.g.translate(x + 8, y + 13); s.g.rotate(-0.9); s.g.fillRect(-1.2, -15, 2.4, 30); s.g.restore(); } for (let i = 0; i < 2; i++) s.g.fillRect(-214 + i * 14, -92, 3, 32); write(s, '3', -126, -62, 88, '#3a2c44', 0); s.g.save(); s.g.strokeStyle = '#b8404a'; s.g.lineWidth = 4; s.g.beginPath(); s.g.moveTo(-168, -42); s.g.lineTo(-84, -88); s.g.moveTo(-166, -74); s.g.lineTo(-86, -58); s.g.stroke(); s.g.restore(); if (o.one) { const { g } = s; g.save(); g.strokeStyle = '#1c1620'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-180, 26); g.lineTo(mixn(-180, -156, Math.min(1, o.one * 3)), mixn(26, 2, Math.min(1, o.one * 3))); if (o.one > 0.33) g.lineTo(mixn(-156, -168, (o.one - 0.33) / 0.67), mixn(2, 92, (o.one - 0.33) / 0.67)); g.stroke(); g.restore(); } }
/** O lápis na mão dele, com o barbante que o prende ao caderno. */
function pencil(s: Cine, x: number, y: number): void { const { g } = s; g.save(); g.strokeStyle = '#d8b878'; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -140); g.quadraticCurveTo(-110, -40, x - 32, y - 52); g.stroke(); g.restore(); g.save(); g.translate(x, y); g.rotate(-2.2); g.fillStyle = '#1a1014'; g.fillRect(-2, -7, 96, 14); g.fillStyle = '#c04a30'; g.fillRect(14, -5, 80, 10); g.fillStyle = '#e8c890'; g.fillRect(2, -4, 12, 8); g.fillStyle = '#1a1014'; g.fillRect(-2, -2, 6, 4); g.restore(); put(s, 'luva', 3, x - 52, y - 30, { k: 0.8 }); put(s, 'luva_dedos', 0, x - 52, y - 30, { k: 0.8 }); }
const bankOf = (ask: string, answer: string): readonly Shot[] => [
  { // a mão que ia lançar é a que segura
    secs: 7, fadeIn: 0.4, fadeOut: 0.06, cues: [snd(0.9, 'undo'), snd(2.4, 'leaves')], lines: [say(2.3, 'Eu pedi mais uma.', 'barao'), say(4.6, 'Eu ouvi, mas primeiro senta aqui comigo.', 'necromante')],
    draw(s, t) {
      if (t < 1.9) { close(s, [330, 300, 3], () => sunset(s, () => undefined), 0.25, () => { const f = act(t, [0, 0], [0.5, 1], [1, 2]), r = 30 * (1 - part(t, 0.3, 1.2)); s.g.translate(40, 20); put(s, 'palma', f, 0, 0, {}); if (r > 2) { orb(s, 20, -44 + (30 - r), r); } put(s, 'palma_frente', f, 0, 0, {}); if (r > 2 && f) s.glow(20, -30, 80, '#6fb7ff', 0.6); }, '#1c2a14'); return; }
      const sag = spark(t, 2.1, 0.8), p: BarPose = { ...barIdle(t, 1, LOW), hip: [-1, 2 + sag * 5], lean: -0.16, left: [13, -25], right: [-16, -34], feet: [[-7, 0], [5 - sag * 3, 0]], look: t < 4.4 ? -1 : 0 }; stage(s, camera(t, [1.9, [396, 244, 2.1]], [7, [404, 242, 2.3]]), () => sunset(s, () => { baron(s, p, 436); hero(s, 'gn_cuida', act(t, [1.9, 0], [3, 1], [4.5, 0]), 362); dusk(s, t, p, 436); }));
    } },
  { // a madeira que quase não foi usada
    secs: 9.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(1.1, 'leaves'), snd(2.3, 'thud'), snd(3.6, 'block'), snd(4.8, 'gate')], lines: [say(5.6, 'Cuidado, que esse lado quase não foi usado.', 'barao')],
    draw(s, t) { const held = t > 1.1 && t < 2.3, sat = t > 4.7, x = track(t, [0, BX - 150], [1, BX - 128], [1.3, BX - 128], [2.2, BX - 150], [3, BX - 126], [4.1, BX - 110], [4.7, BX - 66]), low = t > 1.9 && t < 2.6; stage(s, camera(t, [0, [BX, 238, 1.4]], [4.6, [BX - 20, 248, 1.6]], [9.4, [BX, 250, 1.8]]), () => sunset(s, () => { seats(s, t, { hat: t < 1.1, ground: t > 2.3, book: 0, his: sat ? act(t, [4.7, 3], [5.6, 2], [7.4, 0]) : null, p: SIT(t, t > 5.4 && t < 5.6 ? 'metade_pisca' : 'metade', { nod: t > 5.3 ? -0.05 : 0.04 }) }); if (!sat) hero(s, low ? 'gn_joelho' : t > 2.8 && t < 3.4 ? 'necro_livre' : 'gn_cuida', low ? 3 : act(t, [0, 1], [0.7, 0], [1.2, 1], [2.8, steps(), 7], [3.4, 0], [4.1, 1]), x, false, TY + 4); if (held) put(s, 'cartola', 0, x + 62, t < 1.9 ? BY - 62 : mixn(BY - 62, BY + 14, span(t, 1.9, 2.3)), { k: 0.8 }); })); } },
  { secs: 6.4, fadeIn: 0.06, fadeOut: 0.06, lines: [say(1.5, ask, 'barao')],
    draw(s, t) { stage(s, camera(t, [0, [BX + 62, 244, 3.1]], [6.4, [BX + 58, 242, 3.3]]), () => sunset(s, () => seats(s, t, { his: breathe(t), book: 0, ground: true, p: SIT(t, (t > 0.9 && t < 1.05) || (t > 4.9 && t < 5.1) ? 'metade_pisca' : 'metade', { nod: track(t, [0, 0.1], [3.4, 0.1], [4.1, -0.02]), look: t > 4 ? -1 : 0 }) }))); } },
  { // a coluna enorme, e o número riscado
    secs: 7, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.3, 'leaves')], lines: [say(4, 'Eu não lembro.', 'necromante')],
    draw(s, t) { close(s, [BX, 300, 3], () => sunset(s, () => seats(s, t, { his: 2, book: null, p: SIT(t, 'metade') })), 0.35, () => { const k = track(t, [0, 0.9], [2, 1], [7, 1.2]); s.g.scale(k, k); s.g.translate(track(t, [1.4, 0], [3, 64]), track(t, [1.4, 10], [3, 34])); scores(s); const x = track(t, [0.4, -420], [1.4, -250], [2.4, -196]); put(s, 'luva', 1, x - 70, -60, { k: 0.8 }); }, '#3a2418'); } },
  { // fumaça, e ele percebe que é uma risada
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.5, 'drain'), snd(1.5, 'drain')], lines: [say(3, answer, 'barao')],
    draw(s, t) { const laugh = (t > 0.4 && t < 0.8) || t > 1.7, puff = (at: number): void => { const q = span(t, at, at + 1.5); if (q > 0 && q < 1) for (let i = 0; i < 9; i++) s.dot(BX + 66 - q * (14 + rnd(i) * 34), 256 - q * (14 + rnd(i + 4) * 46), 5 + q * 11, i % 2 ? '#d8d0d8' : '#f4eef0', 0.6 * (1 - q)); }; stage(s, camera(t, [0, [BX + 56, 246, 3]], [6.6, [BX + 50, 246, 2.7]]), () => sunset(s, () => { const p = SIT(t, laugh ? 'metade_ri' : 'metade', { hip: [0, 15.6 - (laugh ? Math.abs(Math.sin(t * 9)) * 0.9 * (1 - span(t, 2.6, 4)) : 0)], look: t > 2.4 ? -1 : 0, nod: t > 0.8 && t < 1.7 ? -0.1 : 0.03 }); seats(s, t, { his: act(t, [0, 0], [1.9, 2]), book: 0, ground: true, p }); puff(0.5); puff(1.5); frost(s, 1); })); } },
  { // um "1" torto, e a mão que não corrige
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.5, cues: [snd(1, 'type'), snd(1.7, 'type'), snd(2.2, 'type'), ...walk(6.6, 8.2, 0.3)],
    draw(s, t) { close(s, [BX, 300, 3], () => sunset(s, () => seats(s, t, { his: 2, book: null, p: SIT(t, 'metade') })), 0.35, () => { const one = part(t, 1, 2.6), k = track(t, [0, 1.2], [8.4, 1.26]); s.g.scale(k, k); s.g.translate(84, -4); scores(s, { one }); if (t < 3.4) pencil(s, one < 0.33 ? mixn(-180, -156, one * 3) : mixn(-156, -168, (one - 0.33) / 0.67), (one < 0.33 ? mixn(26, 2, one * 3) : mixn(2, 92, (one - 0.33) / 0.67)) + (t > 2.8 ? (t - 2.8) * 200 : 0)); const h = track(t, [3.4, 360], [4.4, -34], [5.6, -34], [6.6, 300]); if (t > 3.4) put(s, 'mao_tales', 0, h, 56 + Math.sin(t * 2) * 1.5, { k: 0.7 }); }, '#3a2418'); } },
];
/** Geada no ombro dele. */
function frost(s: Cine, a: number): void { for (let i = 0; i < 7; i++) s.dot(BX + 84 + (i % 4) * 4, 276 + Math.floor(i / 4) * 4 + (i % 2) * 2, 3, i % 3 ? '#e8fbff' : '#a8def2', a); }
export const BENCH = bankOf('Eu ganhei três vezes de você. Em quantas você me deixou ganhar?', 'Então escreve aí que eu ganhei de você uma vez só.');

// ---- em dupla, quando quem joga com o Barão faz o quinto acerto
const THEIRS = (face: BarFace): readonly Shot[] => [
  { secs: 6, fadeIn: 0.05, fadeOut: 0.06, cues: [snd(0.1, 'heartfall'), snd(0.3, 'thud')], lines: [say(0.9, 'Eu ganhei! Ou você me deixou ganhar?', 'barao'), say(4, 'Eu não deixei.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [370, 240, 1.35]], [3.4, [360, 240, 1.45]], [4.2, [290, 234, 2]], [6, [290, 234, 2.1]]), () => field(s, () => { hero(s, t < 1.6 ? 'gn_chao' : t < 3.4 ? 'gn_levanta' : 'gn_ri', t < 1.6 ? act(t, [0, 0], [0.5, 1]) : t < 3.4 ? act(t, [1.6, 0], [2.5, 2]) : 0, 270); tufts(s, 250, Y, span(t, 0.2, 1.2), 18, 120); baron(s, { ...barIdle(t, -1, as(face)), nod: t > 0.8 && t < 2.4 ? -0.08 : 0 }, TX); }, 0.8)); } },
  { // a alegria que não chega
    secs: 4.2, fadeIn: 0.06, fadeOut: 0.06,
    draw(s, t) { const shut = Math.floor(t * 1.3) % 2, p: BarPose = { ...barIdle(t, -1, as(face)), right: [-9, -41], rh: shut ? 'punho' : 'aberta', ra: -1.9, look: -1, nod: 0.1 }; stage(s, camera(t, [0, [TX - 8, 224, 3]], [4.2, [TX - 8, 222, 3.2]]), () => field(s, () => baron(s, p, TX), 0.8)); } },
];
const SPENT: Shot = { // o fogo vira brasa
  secs: 7.2, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.7, 'drain')], lines: [say(4.1, 'Mais uma.', 'barao')],
  draw(s, t) { const fire = 1 - part(t, 0.5, 2), base = as('metade', { heat: 0.3 + 0.4 * fire }), p = barMix(barIdle(t, -1, base), BAR_POSES.cansado(t, -1, base, part(t, 3, 4)), part(t, 1.4, 2.8)); stage(s, camera(t, [0, [TX - 10, 238, 2]], [7.2, [TX - 20, 234, 2.3]]), () => field(s, () => { baron(s, p, TX); dusk(s, t, p, TX); }, 0.85)); } };
/** O Barão ganhou, e a máscara já tinha rachado. */
export const THEIRS_CRACKED = cut([...THEIRS('metade'), SPENT, LIT]);
/** O Barão ganhou com a máscara inteira: ela racha sozinha, e toca a cena dela. */
export const THEIRS_WHOLE = cut([...THEIRS('inteira'),
  { secs: 3.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.8, 'ice'), snd(1.2, 'blunder'), snd(2.7, 'tick')],
    draw(s, t) { const cracked = t > 0.9, p = barMix(barIdle(t, -1, as(cracked ? 'rachada' : 'inteira')), BAR_POSES.rosto(t, -1, as('rachada')), part(t, 1.3, 2)); stage(s, camera(t, [0, [TX, 210, 3.1]], [3.4, [TX, 210, 3.4]]), () => field(s, () => { baron(s, { ...p, look: 0, nod: 0.12 * part(t, 0, 0.8) }, TX); chip(s, TX + 2, 226, 360, span(t, 2.6, 3.5)); }, 0.8)); } },
  ...FALLEN, SPENT, LIT]);
export const BENCH_THEIRS = bankOf('Antes de hoje, eu ganhei três vezes de você. Em quantas você me deixou ganhar?', 'Então escreve só a de hoje, porque essa eu sei que ganhei.');

// ---- o nome
const friends = (s: Cine, t: number, o: { ign?: readonly [string, number]; x?: number } = {}): void => { person(s, 'crona_lado', 0, 62, 338, { k: 0.8 }); person(s, 'gl_chapeu', act(t, [0, [0, 2], 0.9]), 120, 342, { k: 0.8 }); person(s, o.ign?.[0] ?? 'gi_frente', o.ign?.[1] ?? 0, o.x ?? 190, 350, { k: 0.84 }); };
const TALES: Voice = 'tales';
/** As calças dele de perto: o colo onde a máscara fica. */
function lap(s: Cine): void { for (const k of [-1, 1]) { poly(s, [[k * 4, -300], [k * 400, -300], [k * 330, 60], [k * 250, 110], [k * 60, 110], [k * 6, 40]], '#100d18'); poly(s, [[k * 10, -300], [k * 392, -300], [k * 322, 54], [k * 246, 100], [k * 66, 100], [k * 14, 36]], '#34303f'); poly(s, [[k * 30, -300], [k * 120, -300], [k * 140, 80], [k * 80, 92], [k * 30, 30]], '#45404f'); } }
/** O último quadro é o primeiro da caminhada. */
export const NAME = cut([
  { // ninguém pisa
    secs: 7.2, fadeIn: 0.4, fadeOut: 0.06, cues: [...walk(0, 1.4, 0.2), snd(1.4, 'swing')], lines: [say(2.2, 'A gente ganhou? ...Ah.', 'ignara')],
    draw(s, t) { const x = track(t, [0, 10], [1.3, 176], [1.7, 190]); stage(s, camera(t, [0, [240, 238, 1.2]], [1.6, [300, 238, 1.2]], [4, [300, 238, 1.2]], [7.2, [190, 246, 1.7]]), () => sunset(s, () => { seats(s, t, { his: breathe(t), book: 1, ground: true, p: SIT(t, 'metade') }); person(s, t < 2 ? 'crona_anda' : 'crona_lado', t < 2 ? act(t, [0, steps(), 8]) : 0, track(t, [0, -60], [2, 62]), 338, { k: 0.8 }); person(s, t < 1.9 ? 'volt_anda' : 'gl_chapeu', t < 1.9 ? act(t, [0, steps(), 8]) : act(t, [1.9, 0], [4, 1]), track(t, [0, -10], [1.9, 120]), 342, { k: 0.8 }); person(s, t < 1.3 ? 'gi_corre' : t < 2 ? 'gi_lado' : t < 5.2 ? 'gi_frente' : 'gi_lado', t < 1.3 ? act(t, [0, steps(), 13]) : t < 2 ? 3 : t < 5.2 ? act(t, [2, 2], [3.3, 4]) : 4, x, 350, { k: 0.84, flip: t > 5.2 }); })); } },
  { // ela atravessa o gramado inteiro
    secs: 7.4, fadeIn: 0.06, fadeOut: 0.06, cues: walk(0.2, 6.6, 0.6), lines: [say(2.6, 'Nívea, agora eu quero ouvir aquele nome.', 'necromante')],
    draw(s, t) { const x = track(t, [0, 120], [7, 300]); stage(s, camera(t, [0, [260, 236, 1.3]], [7.4, [360, 246, 1.6]]), () => sunset(s, () => { friends(s, t); seats(s, t, { his: act(t, [0, [0, 1], 0.9], [2.2, 3], [2.5, 2], [5.4, 0]), book: 1, ground: true, p: SIT(t, 'metade', { look: t > 3 ? -1 : 0 }) }); person(s, 'gv_anda', act(t, [0, steps(), 4.4], [7, 0]), x, 378, { k: 0.94 }); })); } },
  { // o floco, como quem reconhece uma coisa sua
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(1.3, 'ice'), snd(2.4, 'crystal')], lines: [say(3, 'Tales. Ele perdia, mas sempre pedia mais uma.', 'nivea')],
    draw(s, t) { const took = t > 2; stage(s, camera(t, [0, [BX + 20, 264, 2.1]], [8.4, [BX + 26, 258, 2.5]]), () => sunset(s, () => { const up = part(t, 6.4, 7.6); seats(s, t, { his: act(t, [0, 2], [5, 0]), book: null, ground: true, p: SIT(t, t > 5 && t < 5.2 ? 'metade_pisca' : 'metade', { look: t < 5.4 ? -1 : 0, nod: t > 3.4 ? 0.05 : 0, right: [mixn(-6, -5, up), mixn(-18, -37, up)] }) }); if (!took) frost(s, 1); person(s, 'gv_joelho', act(t, [0, 0], [1, 2], [2.4, 3], [5, 0]), BX - 4, 380, { k: 0.9 }); })); } },
  { // a máscara inteira, e sem ninguém
    secs: 8, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.9, 'block'), snd(2.7, 'block'), snd(5.2, 'block')],
    draw(s, t) { close(s, [BX + 62, 326, 3.4], () => sunset(s, () => seats(s, t, { his: 2, book: null, p: SIT(t, 'nua_baixa') })), 0.3, () => { const k = track(t, [0, 0.82], [8, 0.92]); s.g.scale(k, k); s.g.translate(0, 150); lap(s); const lay = part(t, 0, 0.9), half = part(t, 1.7, 2.7), fit = part(t, 3.8, 5.2), y = mixn(-320, 0, lay); if (t < 2.7) { put(s, 'mascara_perto', 3, 0, y, {}); if (t < 1.4) put(s, 'mao_tales', 1, 150 + part(t, 0.9, 1.4) * 360, y - 60, { k: 0.8 }); if (half > 0) { s.g.save(); s.g.translate(mixn(430, 0, half), 0); s.g.beginPath(); s.g.rect(10, -400, 200, 420); s.g.clip(); put(s, 'mascara_perto', 2, 0, 0, {}); s.g.restore(); put(s, 'mao_tales', 1, 170 + mixn(430, 0, half), -130, { k: 0.8 }); } } else { const on = fit >= 1; put(s, 'mascara_perto', on ? 1 : 2, 0, 0, {}); if (t < 3.3) put(s, 'mao_tales', 0, 170 + part(t, 2.7, 3.3) * 420, -130, { k: 0.8 }); if (t > 3.6) { const back = part(t, 5.6, 6.6), q = -1 * (mixn(560, 0, fit) + back * 560); s.g.save(); s.g.scale(-1, 1); put(s, 'pinca', 0, -q - 20, 2, { k: 0.5 }); s.g.restore(); if (!on) put(s, 'caco_perto', 0, 26 + q, -5, { k: 0.5 }); s.g.save(); s.g.scale(-1, 1); put(s, 'pinca_frente', back > 0 ? 0 : 1, -q - 20, 2, { k: 0.5 }); s.g.restore(); } } if (t > 5.2) s.glow(20, -40, 130 * spark(t, 5.2, 1), '#ffe0a0', 0.5); }, '#2c2018'); } },
  { secs: 5.4, fadeIn: 0.06, fadeOut: 0.06, lines: [say(2.6, 'Tales.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [BX - 56, 246, 2.9]], [5.4, [BX - 46, 244, 3.1]]), () => sunset(s, () => seats(s, t, { his: act(t, [0, 3], [1.1, 0], [1.9, 2]), book: 1, ground: true, p: SIT(t, 'nua', { look: -1 }) }))); } },
  { // o olho, a testa, o ombro, a boca
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(3, 'crystal')], lines: [[5.2, '— Oi, {nome}.', 7.8, TALES, '— Oi.']],
    draw(s, t) { const f: BarFace = t < 1 ? 'nua' : t < 1.25 ? 'nua_pisca' : t < 2.4 ? 'nua' : t < 2.7 ? 'nua_pisca' : t < 4.4 ? 'nua_baixa' : t < 4.7 ? 'nua_pisca' : t > 7 ? 'nua_ri' : t < 5.9 ? 'nua' : 'nua_ri', drop = part(t, 2.8, 4); stage(s, camera(t, [0, [BX + 62, 242, 3.3]], [8.4, [BX + 60, 242, 3.8]]), () => sunset(s, () => seats(s, t, { his: 2, book: 1, ground: true, p: SIT(t, f, { hip: [0, 15.2 + drop * 0.9], nod: track(t, [0, 0], [2.6, 0.06], [4.2, 0.08], [4.9, -0.04]), look: t > 4.6 ? -1 : 0, lean: -0.07 - drop * 0.02 }) }))); } },
  { // o maço que vai e volta
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.06, cues: [...walk(0, 1.3, 0.2), snd(1.5, 'leaves'), snd(4.4, 'leaves')], lines: [say(1.5, 'Você não voltou, então eu vim!', 'amora')],
    draw(s, t) { const x = track(t, [0, 120], [1.3, 268]), run = t < 1.3; stage(s, camera(t, [0, [270, 244, 1.5]], [1.5, [330, 254, 1.9]], [6.6, [336, 256, 2.1]]), () => sunset(s, () => { friends(s, t); seats(s, t, { his: act(t, [0, 0], [1.7, 3], [2.2, 2]), book: 1, ground: false, p: SIT(t, t > 3.2 ? 'nua_baixa' : 'nua', { look: -1 }) }); const reach = span(t, 2.3, 2.8) * (1 - span(t, 4.4, 4.9)); if (reach > 0) { const { g } = s, a = BX - 92, b = mixn(a, a - 26, reach); g.lineCap = 'round'; for (const [w, c] of [[17, '#08070b'], [13, '#6b151c']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a, 284); g.lineTo(b - 4, 300); g.stroke(); } s.dot(b - 12, 302, 13, '#08070b'); s.dot(b - 12, 302, 10, '#3b3a48'); } person(s, run ? 'amora_corre' : 'ga_recebe', run ? act(t, [0, steps(), 13]) : act(t, [1.3, 3], [4.4, 4]), x, 378, { k: 0.94, up: run ? 0 : hop(t, 1.4, 0.25) * 4 }); })); } },
  { // a letra, e o dono dela
    secs: 8.2, fadeIn: 0.06, fadeOut: 0.06, lines: [say(2.4, 'Foi você que me escreveu aquela carta.', 'amora'), say(6.2, 'Fui eu.', TALES)],
    draw(s, t) { if (t < 2) { close(s, [BX, 300, 3], () => sunset(s, () => undefined), 0.35, () => { const k = track(t, [0, 1], [2, 1.1]); s.g.scale(k, k); scores(s, { one: 1 }); }, '#3a2418'); return; } stage(s, t < 5.6 ? camera(t, [2, [280, 296, 2.8]], [5.6, [284, 294, 2.9]]) : camera(t, [5.6, [BX + 60, 244, 3]], [8.2, [BX + 58, 244, 3.1]]), () => sunset(s, () => { seats(s, t, { his: 3, book: 1, ground: false, p: SIT(t, t > 7.6 ? 'nua_pisca' : 'nua', { look: -1 }) }); person(s, 'ga_recebe', act(t, [2, 2], [2.6, 4]), 268, 378, { k: 0.94 }); })); } },
  { // a mão que para a um dedo do pano
    secs: 7.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(4.5, 'leaves')], lines: [say(4, 'Eu acreditei nela, e fiz bolo todos os dias.', 'amora')],
    draw(s, t) { stage(s, camera(t, [0, [BX + 44, 250, 3]], [7.4, [BX + 40, 254, 2.8]]), () => sunset(s, () => { seats(s, t, { his: 0, book: null, ground: false, p: SIT(t, t > 3.4 ? 'nua_baixa' : 'nua', { look: -1, nod: t > 4.4 ? 0.06 : 0 }) }); s.g.fillStyle = '#fffaf0'; s.g.strokeStyle = '#3a2a33'; s.g.lineWidth = 1.5; s.g.beginPath(); s.g.moveTo(BX + 54, 270); s.g.lineTo(BX + 47, 282); s.g.lineTo(BX + 63, 278); s.g.closePath(); s.g.fill(); s.g.stroke(); const q = track(t, [0, 0], [1.6, 1], [3, 1], [3.9, 0]); s.g.save(); s.g.scale(-1, 1); put(s, 'mao_amora', 0, -mixn(BX - 90, BX + 32, q), mixn(320, 278, q), { k: 0.3 }); s.g.restore(); })); } },
  { // o casaco nos ombros, e a máscara na cartola
    secs: 8.6, fadeIn: 0.06, fadeOut: 0.7, cues: [snd(2.1, 'fuse'), snd(3.4, 'leaves'), snd(5.4, 'block'), ...walk(7, 8.4)],
    draw(s, t) {
      const coat = t > 4, stand = t > 6, blink = t > 1.9 && t < 2.5 ? Math.abs(Math.sin(t * 16)) * 0.4 : 0.3, base = SIT(t, t < 0.9 ? 'nua' : 'nua_baixa', { heat: blink, look: t < 2 ? 0 : -1, wear: coat ? 1 : 2, ...(t > 4.6 && t < 5.6 && { lean: -0.5, right: [-20, -6], nod: -0.1 }) }), { g } = s;
      stage(s, camera(t, [0, [BX + 40, 256, 2.3]], [2.8, [BX + 10, 250, 1.8]], [5.6, [BX - 20, 252, 1.6]], [8.6, [BX - 10, 238, 1.25]]), () => sunset(s, () => { friends(s, t); seats(s, t, { his: t < 2.8 ? act(t, [0, 0], [2.2, 2]) : null, book: stand ? 0 : 1, coat: t < 3.3, ground: true, mask: t > 5.4, p: stand ? null : base }); if (t > 2.8 && !stand) { hero(s, 'gn_cuida', act(t, [2.8, 0], [3.4, 1], [3.7, 0], [4.3, 1]), BX - 8, false, 356); if (t > 3.3 && !coat) { g.fillStyle = '#0b0910'; g.fillRect(BX + 44, 268, 44, 40); g.fillStyle = '#292331'; g.fillRect(BX + 47, 271, 38, 34); put(s, 'botao_osso', 0, BX + 74, 290, { k: 0.56 }); } } if (t > 4.6 && t < 5.4) put(s, 'mascara_perto', 1, mixn(BX + 20, BX - 60, span(t, 4.6, 5.4)), mixn(330, 372, span(t, 4.6, 5.4)), { k: 0.17, rot: 0.3 }); if (stand) { const p: BarPose = { ...barWalk(t, t * 0.9, -1, as('nua', { wear: 1, heat: 0.3 })), hip: [0, 2], lean: -0.12 }, x = BX + 40 - (t - 6) * 26; baron(s, t < 6.8 ? { ...barIdle(t, -1, as('nua', { wear: 1, heat: 0.3 })), hip: [0, 2] } : p, x, 372); hero(s, t < 6.8 ? 'gn_cuida' : 'necro_livre', t < 6.8 ? 1 : act(t, [6.8, steps(), 5]), x - 74, t >= 6.8, 374); } person(s, 'ga_recebe', 4, 250, 378, { k: 0.94 }); }));
    } },
]);
