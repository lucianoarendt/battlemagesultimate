import { sfx } from '../audio/sfx.ts';
import { BAR, BAR_POSES, type BarPose, barIdle, barMix, barRoar, barWalk } from '../render/barao.ts';
import { type Cine, mixn, rnd, span } from '../ui/cine.ts';
import { FLOOR, act, camera, person, put, say, scenery, spark, stage, steps, track, wash } from './atuar.ts';
import { bench } from './gramado-afetos.ts';
import { BZ, CAUGHT, DAY, FIVE, LATE, RING, baron, chestOf, drained, hedge, lawn, orb, palmOf, part, paving, piece, pipeline, post, socket, steam, tufts, cut } from './gramado-palco.ts';
import { type Pt, poly } from './neve.ts';
import { arc, close, envelope } from './parque-palco.ts';

/** O Barão: a apresentação, a metade da luta e o que ele devolve quando a roda é recusada. */
const snd = (at: number, id: Parameters<typeof sfx>[0]): readonly [number, () => void] => [at, () => sfx(id)], walk = (at: number, until: number, gap = 0.45): (readonly [number, () => void])[] => { const out: (readonly [number, () => void])[] = []; for (let q = at; q < until; q += gap) out.push(snd(q, 'type')); return out; };
const Y = FLOOR + 6, NX = 238, TX = 500, DIM = [0.34, 0.34, 0.34, 0.34, 0.34] as const, OFF = [0, 0, 0, 0, 0] as const;
/** De casaco fechado, sem cartola: o jardineiro. */
const GARDENER: BarPose = { ...BAR, wear: 0, hat: 0, lights: DIM, heat: 0.4 }, OPEN: BarPose = { ...GARDENER, wear: 1, shears: null }, FIGHT: BarPose = { ...BAR, shears: { ...BAR.shears!, belt: true } };
const hero = (s: Cine, id: string, f: number, x: number, flip = false, y = Y): void => person(s, id, f, x, y, { k: 0.94, flip });
const yard = (s: Cine, draw: () => void, o: { hedge?: boolean; bench?: boolean; hat?: boolean } = {}): void => { lawn(s, DAY); if (o.bench) bench(s, 640, 316, { hat: o.hat !== false }); paving(s); if (o.hedge !== false) hedge(s, 590, 344, 200, 190); draw(); };
/** O galho que sobra da sebe. */
const twig = (s: Cine, x: number, y: number, r = 0): void => { const { g } = s; g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = '#5a3a1e'; g.fillRect(-16, -2, 30, 4); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#3f8630' : '#5aa23c'; g.fillRect(-20 + i * 4, -10 + (i % 3) * 6, 8, 7); } g.restore(); };
/** Os cinco canos que vêm das aberturas da sebe até o peito dele. */
const MOUTHS = [92, 236, 380, 524, 668] as const;
function pipes(s: Cine, x: number, p: BarPose, q: (i: number) => number): void { const c = chestOf(p, x); MOUTHS.forEach((m, i) => { const e = socket(c, i), side = m < x ? -1 : 1, yy = 300 + i * 7; pipeline(s, [[m, 262], [m, yy], [x + side * (52 - Math.abs(i - 2) * 6), yy], [x + side * (34 - Math.abs(i - 2) * 5), e[1] + 22], e], FIVE[i]!, q(i), 7); }); }

export const BOSS = cut([
  { // um galho só
    secs: 5.2, fadeIn: 0.7, fadeOut: 0.06, cues: [snd(0.5, 'slash'), snd(1.2, 'slash')], lines: [say(2.1, 'Um instante, que só falta este galho.', 'barao')],
    draw(s, t) { const snip = [0.5, 1.2].reduce((n, at) => n + (t > at - 0.35 && t < at ? span(t, at - 0.35, at - 0.05) : 0), 0) + (t > 2 && t < 4.8 ? 0.5 : 0); stage(s, camera(t, [0, [430, 240, 1.35]], [5.2, [480, 236, 1.7]]), () => yard(s, () => { twig(s, 594, 196); hero(s, 'gn_anda', act(t, [0, steps(), 7], [1.3, 8]), track(t, [0, 120], [1.3, NX])); baron(s, BAR_POSES.apara(t, 1, GARDENER, snip), TX + 20); })); } },
  { // a virada
    secs: 7, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.3, 'slash'), snd(0.9, 'leaves'), snd(1.9, 'judgment'), snd(2.6, 'swing')], lines: [say(4.9, 'Foi você que escreveu a carta.', 'necromante')],
    draw(s, t) { const turned = t > 2.6, fall = span(t, 0.3, 0.9); stage(s, camera(t, [0, [540, 232, 1.9]], [2.4, [520, 236, 1.9]], [3, [TX, 226, 2]], [4.7, [TX, 226, 2.05]], [4.7, [370, 232, 1.45]], [7, [370, 232, 1.5]]), () => yard(s, () => { twig(s, 594 - fall * 14, 196 + fall * fall * 154, fall * 2.4); hero(s, 'gn_ri', act(t, [0, 0], [4.8, 1], [5.1, 0]), NX); if (t < 0.9) baron(s, BAR_POSES.apara(t, 1, GARDENER, 1 - span(t, 0.2, 0.3)), TX + 20); else if (!turned) baron(s, { ...BAR_POSES.limpa(t, 1, GARDENER) }, TX + 20 - part(t, 0.9, 2.6) * 20); else baron(s, { ...barIdle(t, -1, GARDENER), look: t < 4 ? 0 : -1 }, TX); })); } },
  { // a máscara
    secs: 5.2, fadeIn: 0.06, fadeOut: 0.06, lines: [say(1.2, 'A sua letra é horrível, então quem escreve sou eu.', 'barao')],
    draw(s, t) { stage(s, camera(t, [0, [TX, 212, 3.2]], [5.2, [TX, 212, 3.5]]), () => yard(s, () => baron(s, { ...barIdle(t, -1, GARDENER), look: 0, nod: track(t, [0, 0], [1, 0], [1.8, -0.16], [4.2, -0.16], [5, 0.04]) }, TX))); } },
  { // só o verso e o lacre
    secs: 4.2, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.2, 'leaves')], lines: [say(0.9, 'E de quem é o nome que está no envelope?', 'necromante')],
    draw(s, t) { const a = part(t, 0, 0.6); close(s, [TX, 226, 2.1], () => yard(s, () => baron(s, barIdle(t, -1, GARDENER), TX)), 0.15, () => { s.g.translate(mixn(-430, -84, a), 86 + Math.sin(t * 2) * 2); s.g.rotate(-0.05); put(s, 'pinca', 0, -78, 14, { k: 0.56, flip: true }); envelope(s, 90, 55); put(s, 'pinca_frente', 1, -78, 14, { k: 0.56, flip: true }); }); } },
  { // o dedo para na lâmina
    secs: 5, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.3, 'judgment')], lines: [[1.4, '— O nome é seu, {nome}. Você esqueceu até isso?', 4.8, 'barao', '— O nome é seu. Você esqueceu até isso?']],
    draw(s, t) { stage(s, camera(t, [0, [TX - 20, 228, 2]], [5, [TX - 20, 226, 2.15]]), () => yard(s, () => baron(s, { ...BAR_POSES.limpa(t < 1.2 ? t : 1.2, -1, GARDENER), t, nod: t < 1.2 ? 0.1 : -0.06 }, TX))); } },
  { // dobra em dois
    secs: 7.2, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.9, 'leaves'), snd(1.9, 'leaves')], lines: [say(1.9, 'Eu só lembro que um dia enterrei alguém.', 'necromante'), say(5, 'E você enterrou mal.', 'barao')],
    draw(s, t) { stage(s, camera(t, [0, [250, 236, 2]], [4.4, [256, 236, 2.05]], [4.4, [420, 232, 1.5]], [7.2, [430, 232, 1.6]]), () => yard(s, () => { hero(s, t < 2.6 ? 'gn_envelope' : 'gn_ri', t < 2.6 ? act(t, [0, 1], [0.9, 2], [1.9, 3]) : 0, NX); baron(s, { ...barIdle(t, -1, GARDENER), nod: track(t, [4.6, 0], [5, 0.12], [6, 0.02]) }, TX); })); } },
  { // a luz chega de quem ficou nas portas
    secs: 11.6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.7, 'leaves'), snd(1.4, 'fire'), ...[2.4, 3.3, 4.2, 5.1, 6].map((at) => snd(at, 'seal'))], lines: [say(5.7, 'Eu só tinha a medida de cada magia. Mas a magia mesmo vem pelos canos, de quem você deixou nas portas.', 'barao')],
    draw(s, t) {
      const AT = [2.4, 3.3, 4.2, 5.1, 6], k = part(t, 0.5, 1.3), lights = AT.map((at, i) => (t < at ? 0.34 * k : 1.2 + 0.5 * Math.sin(t * 5 + i))), p: BarPose = { ...barMix(barIdle(t, -1, { ...GARDENER, shears: null }), BAR_POSES.abre(t, -1, { ...OPEN, lights }), k), lights, heat: 0.5 };
      stage(s, camera(t, [0, [TX, 232, 2]], [1.5, [TX, 250, 3]], [2, [TX, 250, 3]], [2.9, [400, 226, 1.2]], [6.4, [420, 232, 1.35]], [7.4, [470, 232, 1.8]], [11.6, [480, 232, 1.9]]), () => yard(s, () => { if (t > 1.8) { const c = part(t, 1.8, 2.2); s.g.save(); s.g.globalAlpha = c; pipes(s, TX, p, (i) => (t < AT[i]! ? span(t, AT[i]! - 0.8, AT[i]!) : (t * 0.7 + i * 0.2) % 1)); s.g.restore(); } hero(s, 'gn_ri', 0, NX); baron(s, p, TX); if (t > 2) AT.forEach((at, i) => { const e = socket(chestOf(p, TX), i); s.glow(e[0], e[1], 34 * spark(t, at, 0.6), FIVE[i]!, 1); }); }));
    } },
  { // o olhar segue um cano
    secs: 5.4, fadeIn: 0.06, fadeOut: 0.06, lines: [say(1.3, 'O Voltaire me avisou dos canos, mas para que você quer tanta magia?', 'necromante')],
    draw(s, t) { const p = BAR_POSES.abre(t, -1, { ...OPEN, lights: [1, 1, 1, 1, 1] }); stage(s, camera(t, [0, [260, 262, 1.9]], [1.2, [262, 236, 2]], [5.4, [290, 234, 1.8]]), () => yard(s, () => { pipes(s, TX, p, (i) => (t * 0.6 + i * 0.2) % 1); hero(s, 'gn_ri', act(t, [0, 2], [1, 0], [2.2, 1], [2.5, 0]), NX); baron(s, p, TX); })); } },
  { // o encaixe torto
    secs: 7, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.9, 'tick'), snd(1.9, 'tock')], lines: [say(2, 'Para ficar do seu tamanho, porque com o meu eu já perdi duzentas e oito vezes para você.', 'barao')],
    draw(s, t) { const p: BarPose = { ...BAR_POSES.acerta(Math.min(t, 2), -1, { ...OPEN, lights: [1, 1, 1, 1, 1] }), t, look: 0, nod: 0.1 + 0.02 * Math.sin(t * 2) }, off = t < 1.9 ? 1 - part(t, 0.9, 1.9) : 0; stage(s, camera(t, [0, [TX - 8, 256, 4]], [2, [TX - 6, 252, 3.8]], [3.4, [TX, 232, 2.9]], [7, [TX, 230, 2.9]]), () => yard(s, () => { baron(s, p, TX); if (off > 0) { const e = socket(chestOf(p, TX), 1); s.g.save(); s.g.translate(e[0], e[1]); s.g.rotate(off * 0.8); for (const [c, w] of [['#3a2210', 5], ['#e0a24a', 2.6]] as const) { s.g.strokeStyle = c; s.g.lineWidth = w; s.g.beginPath(); s.g.arc(0, 0, 9, 0.5, 5.8); s.g.stroke(); } s.g.restore(); } s.glow(...chestOf(p, TX), 40, '#ff8a3a', 0.3); })); } },
  { secs: 3.8, fadeIn: 0.06, fadeOut: 0.06, lines: [say(1, 'Essa magia é deles.', 'necromante')],
    draw(s, t) { const p = barIdle(t, -1, { ...OPEN, lights: [1, 1, 1, 1, 1] }); stage(s, camera(t, [0, [300, 244, 1.6]], [3.8, [270, 246, 1.75]]), () => yard(s, () => { pipes(s, TX, p, (i) => 1 - ((t * 0.6 + i * 0.2) % 1)); hero(s, 'gn_ri', act(t, [0, 0], [0.5, 1], [0.8, 0]), NX, t > 0.5); baron(s, p, TX); })); } },
  { // a cartola acende
    secs: 7.6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.4, 'leaves'), snd(1.7, 'block'), snd(2, 'fire'), snd(2.6, 'drain'), snd(6.6, 'judgment')], lines: [say(3, 'Você jogou tudo fora e eu achei, e achado não é roubado.', 'barao')],
    draw(s, t) {
      const on = t > 1.7, lit = part(t, 1.9, 2.7), base: BarPose = { ...OPEN, lights: [1, 1, 1, 1, 1], hat: on ? (lit > 0.3 ? 2 : 1) : 0, heat: 0.5 + lit * 0.7, lid: lit * (0.4 + 0.3 * Math.sin(t * 6)) }, armed: BarPose = { ...base, shears: { a: 2.62, open: 0 } };
      const p = t < 0.9 ? barMix(barIdle(t, 1, base), BAR_POSES.estende(t, 1, base, 'punho'), span(t, 0.1, 0.6)) : t < 2.2 ? barMix(BAR_POSES.estende(t, 1, base, 'punho'), BAR_POSES.cartola(t, -1, base), part(t, 0.9, 1.6)) : t < 5.9 ? barIdle(t, -1, t < 2.8 ? base : armed) : barMix(barIdle(t, -1, armed), { ...barRoar(t, 0.5, -1), hat: 2 }, part(t, 6.2, 6.8)), q = part(t, 0.9, 1.6);
      stage(s, camera(t, [0, [590, 246, 1.9]], [0.9, [590, 240, 1.9]], [1.7, [566, 196, 2.3]], [5.8, [566, 200, 2.5]], [6.4, [556, 214, 1.5]], [7.6, [556, 214, 1.55]]), () => yard(s, () => { if (t < 2.8) { s.g.save(); s.g.translate(500, 300); s.g.rotate(1.57); put(s, 'tesoura', 0, 0, 0); s.g.restore(); } baron(s, p, 566); if (!on) put(s, 'cartola', 0, mixn(640, 566, q), mixn(262, 178, q) - 24 * Math.sin(Math.PI * q), { k: 0.9 }); }, { hedge: false, bench: true, hat: false })); if (t > 6.6) s.shake(0.3 * (1 - span(t, 6.6, 7.2)));
    } },
  { // o cartaz
    secs: 6.4, fadeIn: 0.05, fadeOut: 0.3, cues: [snd(0.1, 'versus'), snd(2.6, 'fire')], title: { at: 0.5, until: 6.2, place: 'lado', kicker: 'A revanche', name: 'O Barão Caldeira', sub: 'Dono de tudo o que alguém largou', color: '#ffb060' }, lines: [say(2.7, 'Você demorou, mas a grama está aparada.', 'barao')],
    draw(s, t) { const k = part(t, 0, 0.4), p = t < 2 ? barRoar(t, mixn(0.3, 0.8, span(t, 0, 2)), 1) : { ...barMix(barRoar(t, 0.8, 1), barIdle(t, 1, { ...BAR, heat: 1 }), part(t, 2, 2.5)), look: 0 as const }; stage(s, [380, 212, 1.12], () => { lawn(s, LATE, { sun: 0.6 }); wash(s, '#1a0a18', 0.62); s.glow(540, 210, 260, '#ff7a22', 0.5 + 0.15 * Math.sin(t * 8)); for (let i = 0; i < 26; i++) { const q = (t * 0.35 + rnd(i)) % 1; s.dot(60 + rnd(i + 9) * 560, 400 - q * 380, 3 + rnd(i) * 3, i % 3 ? '#ff9a3a' : '#ffe08a', 1 - q); } baron(s, { ...p, lights: [1.4, 1.4, 1.4, 1.4, 1.4] }, mixn(660, 548, k), 388, 1.34); }); s.flash(0.5 * (1 - span(t, 0, 0.35)), '#ffe0b0'); } },
]);

// ---- a metade
const SETS = ['gram_calor', 'gram_gelo', 'gram_gavetas', 'gram_horas', 'gram_afetos'] as const;
const AT5 = [0, 1.3, 2.5, 3.7, 4.9] as const;
/** Os encaixes do peito, com um mago pequeno e cinza dentro de cada um. */
function tiny(s: Cine, c: Pt, z: number, n = 5): void { CAUGHT.slice(0, n).forEach(([id, f], i) => { const [x, y] = socket(c, i, z); s.g.save(); s.g.beginPath(); s.g.arc(x, y, 6.6 * z, 0, 7); s.g.clip(); s.g.fillStyle = '#5a5a64'; s.g.fillRect(x - 9, y - 9, 18, 18); drained(s, id, f, x, y + 7 * z, 0.088 * z, 1); s.g.restore(); }); }
/** O cajado dele caído na grama. */
const staff = (s: Cine, x: number, y: number, rot = -0.06): void => { const { g } = s; g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#0a080d'; g.fillRect(-60, -3, 120, 6); g.fillStyle = '#2a2633'; g.fillRect(-60, -2, 120, 2.4); g.strokeStyle = '#1a0608'; g.lineWidth = 9; g.beginPath(); g.arc(70, 0, 12, 0, 7); g.stroke(); g.strokeStyle = '#c2302f'; g.lineWidth = 5; g.stroke(); g.restore(); };
const field = (s: Cine, draw: () => void, sun = 0.25): void => { lawn(s, DAY, { sun }); draw(); };
/** Ele com as cinco cores: peito cheio, tesoura no cinto e cartola acesa. */
const FULL: BarPose = { ...FIGHT, heat: 1.3, lights: [1.5, 1.5, 1.5, 1.5, 1.5] }, KX = 250, FX = 520;
export const HALF = cut([
  { // cinco gestos que param
    secs: 6.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.1, 'undo'), ...AT5.map((at) => snd(at + 0.45, 'drain')), snd(0.95, 'fork')],
    draw(s, t) { const i = AT5.reduce<number>((n, at, j) => (t >= at ? j : n), 0), at = AT5[i]!, u = t - at, q = part(u, 0.3, 1), [id, f] = CAUGHT[i]!, live = u < 0.35, pose = [live ? act(t, [0, [7, 2], 3]) : f, live ? 2 : f, f, f, live ? 0 : f][i]!; stage(s, [i === 4 ? 380 : 480, i === 2 ? 236 : 262, 2.2 + u * 0.08], () => { scenery(s, SETS[i]!); post(s, i === 4 ? 380 : 480, 362, i, 1 - q); if (i === 1) { put(s, 'cadeira_gelo', 0, 476, FLOOR); put(s, 'cadeira_gelo', 0, 552 + (live ? Math.sin(u * 9) * 3 : 0), FLOOR); } if (i === 0 && live) steam(s, t, 540, 314, 1, -1, 50); drained(s, id, pose, i === 4 ? 380 : 480, FLOOR, 1, q); wash(s, '#8a8a94', 0.4 * q); }); } },
  { // de joelhos, e o que há dentro dos encaixes
    secs: 5.6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.1, 'nova')],
    draw(s, t) { const p = barIdle(t, -1, FULL); if (t < 0.5) s.shake(0.9 * (1 - t * 2)); stage(s, camera(t, [0, [390, 228, 1.15]], [2.6, [390, 236, 1.25]], [2.6, [FX - 2, 254, 4.6]], [5.6, [FX - 2, 254, 5]]), () => field(s, () => { const r = span(t, 0, 0.9); if (r < 1) { s.g.save(); s.g.globalAlpha = 1 - r; s.g.strokeStyle = '#ffd0a0'; s.g.lineWidth = 14; s.g.beginPath(); s.g.ellipse(FX, 330, r * 560, r * 120, 0, 0, 7); s.g.stroke(); s.g.restore(); tufts(s, 330, 356, r, 26, 190); } staff(s, KX - 76, Y + 8); hero(s, 'gn_joelho', act(t, [0, 3], [1.5, 0], [2.2, 1]), KX); baron(s, p, FX); tiny(s, chestOf(p, FX), BZ); })); s.flash(0.5 * (1 - span(t, 0, 0.5)), '#ffe0c0'); } },
  { // a mão desce sem lançar
    secs: 6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.3, 'ready'), snd(2.9, 'undo')], lines: [say(4, 'Levanta.', 'barao')],
    draw(s, t) { const down = part(t, 2.5, 3.7), up = { ...BAR_POSES.mira(t, -1, FULL), orb: { k: 1.3, c: 'cinco' } }, low: BarPose = { ...barIdle(t, -1, FULL), rh: 'aberta', orb: { k: 0.9, c: 'cinco' } }; stage(s, camera(t, [0, [FX - 30, 216, 1.7]], [2.4, [FX - 30, 206, 1.9]], [6, [FX - 20, 228, 1.8]]), () => field(s, () => { const p = { ...barMix(up, low, down), orb: { k: mixn(1.3 + 0.15 * Math.sin(t * 9), 0.9, down), c: 'cinco' } }; baron(s, p, FX); tiny(s, chestOf(p, FX), BZ); })); } },
  { // num joelho só
    secs: 6.8, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.6, 'block'), snd(2.2, 'thud')], lines: [say(1.1, 'Você está me deixando ganhar de novo.', 'barao'), say(4.6, 'Não estou.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [370, 238, 1.35]], [3.6, [350, 244, 1.45]], [4.4, [270, 272, 2]], [6.8, [270, 272, 2.1]]), () => field(s, () => { const slip = act(t, [0, 3], [0.8, 5], [1.6, 4], [2.2, 0], [3, 5], [4.2, 4]); if (slip === 3) staff(s, KX - 20, Y + 8); hero(s, slip === 3 ? 'gn_joelho' : 'gn_apoia', slip === 3 ? 3 : slip === 0 ? 2 : slip - 4, KX); const p: BarPose = { ...barIdle(t, -1, FULL), rh: 'aberta', orb: { k: 0.9, c: 'cinco' } }; baron(s, p, FX); tiny(s, chestOf(p, FX), BZ); })); } },
  { // o pé na beirada da grama
    secs: 8.6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.5, 'block'), snd(2.1, 'leaves'), snd(4.5, 'swing')], lines: [say(5.4, 'Da outra vez você também jurou que não.', 'barao')],
    draw(s, t) {
      if (t < 3.2) { stage(s, [430, 322, 3.4], () => { lawn(s, DAY, { sun: 0.25 }); s.g.save(); s.g.beginPath(); s.g.moveTo(426, 250); s.g.lineTo(800, 250); s.g.lineTo(800, 420); s.g.lineTo(408, 420); s.g.closePath(); s.g.clip(); paving(s, 268); s.g.restore(); for (let i = 0; i < 14; i++) s.dot(424 - i * 1.3, 272 + i * 11, 6, i % 2 ? '#3f8630' : '#5aa23c'); const step = part(t, 2, 2.3), lift = Math.sin(span(t, 1.9, 2.3) * 3.14) * 5, p: BarPose = { ...barIdle(t, -1, FULL), feet: [[-5.5 - step * 13, -lift], [6, 0]], lean: -0.03 - step * 0.05 }; baron(s, p, 470 - span(t, 0, 0.5) * 14, 344, 1.1); if (step === 1) for (let i = 0; i < 6; i++) s.dot(394 + i * 7, 344 - (i % 2) * 4, 4, '#2e6826'); }); return; }
      const p: BarPose = { ...barMix(barWalk(t, t * 1.6, -1, FULL), { ...BAR_POSES.estende(t, -1, FULL, 'solta'), shears: FULL.shears, right: [-22, -24], lean: -0.34, hip: [3, 3], left: [13, -30] }, part(t, 4, 4.7)) }; stage(s, camera(t, [3.2, [350, 246, 1.6]], [4.6, [318, 262, 2.1]], [8.6, [316, 266, 2.3]]), () => field(s, () => { hero(s, 'gn_joelho', act(t, [3.2, 1], [4.6, 2]), KX); baron(s, p, track(t, [3.2, 440], [4.3, 376])); if (t > 4.7) orb(s, KX + 66, Y - 70, 5 + Math.sin(t * 5)); }));
    } },
  { secs: 5, fadeIn: 0.06, fadeOut: 0.06, lines: [say(1.3, 'Mas desta vez é só isto que eu tenho.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [KX + 20, 264, 2.8]], [5, [KX + 18, 262, 3]]), () => field(s, () => { hero(s, 'gn_joelho', 2, KX, false, Y + Math.sin(t * 1.9) * 0.8); orb(s, KX + 66, Y - 70, 5.4 + Math.sin(t * 5)); })); } },
  { // cinco cores de um lado, uma do outro
    secs: 6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(2.1, 'drain')], lines: [say(2.8, 'Então é por isso que está fácil.', 'barao')],
    draw(s, t) { const q = part(t, 1.9, 4); close(s, [330, 320, 3], () => field(s, () => undefined), 0.3, () => { put(s, 'palma', 0, -214, 52, { k: 0.8 }); put(s, 'palma_frente', 0, -214, 52, { k: 0.8 }); orb(s, -216, 6 + Math.sin(t * 3) * 2, 15); put(s, 'mao_tales_luva', 0, 208, 46, { k: 0.8 }); for (let i = 0; i < 5; i++) { const a = t * 1.6 + i * 1.257, out = Math.max(0, 1 - q * 1.5 - i * 0.02); if (out > 0) { s.g.save(); s.g.globalAlpha = out; orb(s, 202 + Math.cos(a) * 24, 2 + Math.sin(a) * 15, 13, FIVE[i]!); s.g.restore(); } } }, '#20301c'); } },
  { // ele joga a vitória fora
    secs: 10.6, fadeIn: 0.06, fadeOut: 0.06, cues: [...[1.4, 2.4, 3.4, 6.6, 7.4].map((at) => snd(at, 'swing')), ...[1.9, 2.9, 3.9, 7.1, 7.9].map((at) => snd(at, 'thud')), snd(8.6, 'win')], lines: [say(3.5, 'Pega de volta, porque eu não esperei mil anos para ganhar de meio homem.', 'barao')],
    draw(s, t) {
      const AT = [1.4, 2.4, 3.4, 6.6, 7.4], gone = AT.filter((a) => t > a).length, next = AT.find((a) => t < a + 0.3) ?? 99, u = t - next, throwing = u > -0.9, base: BarPose = { ...FIGHT, heat: 0.8 - gone * 0.06, lights: [0, 1, 2, 3, 4].map((i) => (i < gone ? 0 : 1)), reel: t < 0.9 };
      const p = !throwing ? barIdle(t, -1, base) : u < -0.25 ? barMix(barIdle(t, -1, base), { ...BAR_POSES.acerta(t, -1, base), shears: base.shears }, span(u, -0.9, -0.5)) : barMix({ ...BAR_POSES.acerta(t, -1, base), shears: base.shears }, { ...BAR_POSES.estende(t, -1, base, 'aberta'), shears: base.shears }, span(u, -0.25, 0)), BXX = 430, from = palmOf(p, 'right', BXX, 330, 0.7);
      stage(s, camera(t, [0, [430, 226, 2]], [3.4, [420, 230, 1.7]], [6, [380, 226, 1.15]], [10.6, [380, 222, 1.02]]), () => field(s, () => { RING.slice(0, 1).forEach(([x, y], i) => { if (t > AT[i]! + 0.5) piece(s, t, i, x, y, { gray: 1 - part(t, AT[i]! + 0.7, AT[i]! + 1.9) }); }); hero(s, 'gn_joelho', act(t, [0, 0], [1.9, 1]), 318, false, 348); baron(s, p, BXX, 330, 0.7); RING.forEach(([x, y], i) => { const q = span(t, AT[i]!, AT[i]! + 0.5); if (q >= 1 && i) piece(s, t, i, x, y, { gray: 1 - part(t, AT[i]! + 0.7, AT[i]! + 1.9) }); else if (q > 0 && q < 1) { const [ax, ay] = arc(from, [x, y], q, 70); piece(s, t, i, ax, ay, { k: 0.3 + q * 0.7, gray: 1 }); } if (t > AT[i]! + 0.5) tufts(s, x, y, t - AT[i]! - 0.5, 10, 90); }); }, 0.35));
    } },
]);

// ---- a recusa
const CORE: BarPose = { ...FIGHT, lights: OFF, heat: 0.6, reel: false }, CROSS: Partial<BarPose> = { right: [5, -37], left: [-5, -36], rh: 'solta', lh: 'solta' };
const ring = (s: Cine, t: number, a = 1, drop = 0): void => RING.forEach(([x, y], i) => { if (i < 2 || i === 4) piece(s, t, i, x, y + drop * 50, { a }); });
const ringFront = (s: Cine, t: number, a = 1, drop = 0): void => RING.forEach(([x, y], i) => { if (i === 2 || i === 3) piece(s, t, i, x, y + drop * 50, { a }); });
const EMPTY: BarPose = { ...CORE, hat: 2 };
export const REFUSAL = cut([
  { // de mãos vazias
    secs: 5.6, fadeIn: 0.5, fadeOut: 0.06, cues: walk(0.1, 2.6), lines: [say(3.2, 'Pega! É tudo seu!', 'barao')],
    draw(s, t) { const go = t < 2.8; stage(s, camera(t, [0, [430, 226, 1.15]], [2.8, [520, 234, 1.5]], [5.6, [540, 234, 1.6]]), () => field(s, () => { ring(s, t); baron(s, t > 3.1 && t < 5 ? { ...BAR_POSES.estende(t, -1, CORE, 'aberta'), shears: CORE.shears } : { ...barIdle(t, -1, CORE), ...CROSS }, 652, 350); hero(s, go ? 'gn_anda' : 'gn_ri', go ? act(t, [0, steps(), 7]) : act(t, [2.8, 1], [3, 0]), track(t, [0, 264], [2.8, 480]), false, 350); ringFront(s, t); }, 0.4)); } },
  { // uma por uma
    secs: 7, fadeIn: 0.06, fadeOut: 0.06, cues: [0.6, 1.5, 2.6, 3.6, 4.6].map((at) => snd(at, 'rune')), lines: [say(0.6, 'Esta é da Ignara, aquela é da Nívea, e as outras são do Voltaire, da Crona e da Amora.', 'necromante')],
    draw(s, t) { const on = act(t, [0, 9], [0.6, 0], [1.5, 1], [2.6, 2], [3.6, 3], [4.6, 4], [5.8, 9]), [tx, ty] = RING[on] ?? [400, 300]; stage(s, camera(t, [0, [470, 232, 1.4]], [0.6, [420, 228, 1.35]], [1.5, [540, 232, 1.35]], [2.6, [500, 240, 1.35]], [3.6, [340, 240, 1.35]], [4.6, [310, 232, 1.3]], [7, [420, 232, 1.3]]), () => field(s, () => { ring(s, t); const N = 410, left = on === 3 || on === 4 || on === 0; if (on < 2 || on === 4) s.glow(tx, ty - 30, 70, FIVE[on]!, 0.6); baron(s, { ...barIdle(t, -1, CORE), ...CROSS }, 652, 350); hero(s, on === 9 ? 'gn_ri' : 'gn_orbe', on === 9 ? 0 : 6, N, left, 346); ringFront(s, t); if (on === 2 || on === 3) s.glow(tx, ty - 30, 70, FIVE[on]!, 0.6); }, 0.4)); } },
  { secs: 5.2, fadeIn: 0.06, fadeOut: 0.06, lines: [say(0.4, 'Mas quem jogou fora foi você.', 'barao'), say(2.9, 'Fui eu.', 'necromante')],
    draw(s, t) { stage(s, t < 2.5 ? [632, 222, 2.1] : camera(t, [2.5, [500, 228, 2.1]], [5.2, [500, 228, 2.2]]), () => field(s, () => { ring(s, t); baron(s, { ...barIdle(t, -1, CORE), nod: -0.08 * Math.sin(span(t, 0.3, 1) * 3) }, 652, 350); hero(s, 'gn_ri', act(t, [0, 0], [3.9, 2]), 480, false, 350); ringFront(s, t); }, 0.4)); } },
  { // de volta pelos canos
    secs: 6.4, fadeIn: 0.06, fadeOut: 0.06, cues: [...[0.3, 0.7, 1.1, 1.5, 1.9].map((at) => snd(at, 'count')), ...[3, 3.4, 3.8, 4.2, 4.6].map((at) => snd(at, 'heal')), snd(5, 'win')],
    draw(s, t) { stage(s, camera(t, [0, [380, 250, 1.15]], [2.4, [380, 220, 1.05]], [6.4, [380, 200, 1]]), () => { lawn(s, DAY, { sun: 0.4 }); MOUTHS.forEach((m, i) => { const a = spark(t, 3 + i * 0.4, 1.1), on = t > 3 + i * 0.4; if (on) { const bx = [60, 220, 380, 540, 690][i]!; s.glow(bx, 150, 90 * (0.5 + a), FIVE[i]!, 0.35 + a * 0.6); for (let q = 0; q < 4; q++) s.dot(bx - 30 + q * 20, 172, 8, FIVE[i]!, 0.9); } const [x, y] = RING[i]!, sink = part(t, 0.3 + i * 0.4, 1 + i * 0.4), run = span(t, 1 + i * 0.4, 2.8 + i * 0.4); if (sink < 1) { s.g.save(); s.g.beginPath(); s.g.rect(x - 80, y - 160, 160, 164); s.g.clip(); piece(s, t, i, x, y + sink * 66); s.g.restore(); } else if (run < 1) { const px = mixn(x, m, run), py = mixn(y, 262, run); for (let q = 0; q < 6; q++) s.glow(px + (x - px) * q * 0.04, py + (y - py) * q * 0.04, 22 - q * 3, FIVE[i]!, 0.8); } }); hero(s, 'gn_ri', 0, 480, false, 350); baron(s, barIdle(t, -1, CORE), 652, 350); if (t > 5) for (let i = 0; i < 6; i++) { const q = (t * 0.5 + i / 6) % 1; s.dot(70 + q * 110, 130 - q * 50 + Math.sin(i * 2 + t * 4) * 10, 7, '#ffb040', 1 - q); } }); } },
  { // cinco buracos
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.6, 'drain')], lines: [say(1.3, 'Sem essa magia, você vai perder de mim.', 'barao'), say(4, 'Pode ser.', 'necromante')],
    draw(s, t) { const p: BarPose = { ...barMix(barIdle(t, -1, EMPTY), { ...BAR_POSES.acerta(0, -1, EMPTY), shears: EMPTY.shears, rh: 'aberta', right: [-1, -36] }, part(t, 0.4, 1.1)), t, look: t < 1.1 ? 0 : -1 }; stage(s, t < 3.7 ? camera(t, [0, [650, 244, 3.4]], [1.2, [648, 236, 2.9]], [3.7, [646, 232, 2.7]]) : [566, 230, 2], () => field(s, () => { baron(s, p, 652, 350); hero(s, 'gn_ri', act(t, [0, 0], [4.1, 1], [4.4, 0]), 480, false, 350); }, 0.4)); } },
  { // três coisas devolvidas, e cada um para o seu canto
    secs: 10.8, fadeIn: 0.06, fadeOut: 0.6, cues: [snd(1, 'block'), snd(2.9, 'chain'), snd(4.9, 'leaves'), ...walk(8.2, 10.4)], lines: [say(5.6, 'Só vale o orbe, e quem levar cinco acertos cai. Brisou, morre.', 'barao')],
    draw(s, t) {
      const X = 400, hat = t < 0.9, belt = t < 2.8, coat = t < 4.3, plain: BarPose = { ...CORE, wear: coat ? 1 : 2, hat: hat ? 1 : 0, shears: belt ? CORE.shears : null, heat: 0.55 }, left: BarPose = { ...BAR_POSES.estende(t, -1, plain, 'punho'), shears: plain.shears, right: [-22, -30] }, head = { ...BAR_POSES.cartola(t, -1, plain), shears: plain.shears }, fold: BarPose = { ...barIdle(t, 1, plain), right: [-3, -34], left: [7, -34], lean: 0.05, look: 0, nod: 0.08 }, put2: BarPose = { ...barIdle(t, 1, plain), left: [22, -36], lh: 'aberta', lean: 0.1 };
      const p = t < 0.5 ? barMix(barIdle(t, -1, plain), head, span(t, 0, 0.4)) : t < 1.3 ? barMix(head, left, span(t, 0.5, 0.9)) : t < 2 ? barMix(left, barIdle(t, 1, plain), span(t, 1.3, 1.7)) : t < 3.2 ? barMix(barIdle(t, 1, plain), put2, part(t, 2, 2.6)) : t < 4.6 ? barMix(barIdle(t, 1, plain), fold, part(t, 3.2, 3.7)) : t < 5.3 ? barMix(fold, put2, part(t, 4.6, 5)) : t < 8.2 ? { ...barIdle(t, -1, plain), look: t < 6 ? 0 as const : -1 as const } : barWalk(t, (t - 8.2) * 1.5, 1, plain), px = t < 8.2 ? X + track(t, [0, 0], [1.4, 0], [2.2, 64], [5.4, 64], [6, 40]) : X + 40 + (t - 8.2) * 90, h = palmOf(p, 'right', px, 352);
      stage(s, camera(t, [0, [390, 244, 1.7]], [5, [400, 244, 1.75]], [5.6, [420, 232, 1.7]], [8, [420, 232, 1.5]], [10.8, [380, 222, 1]]), () => field(s, () => { bench(s, X, 322, { hat: false, book: null, shears: !belt, coat: t > 5 }); put(s, 'placar', 0, X - 72, 322 - 47, { k: 0.7 }); if (!hat) put(s, 'cartola', 0, t < 1.15 ? h[0] : X - 72, t < 1.15 ? h[1] + 4 : 322 - 54, { k: 0.8 }); baron(s, p, px, 352); if (!coat && t < 5) { const c: Pt = [px + 8, 352 - 96]; poly(s, [[c[0] - 24, c[1] - 14], [c[0] + 24, c[1] - 14], [c[0] + 22, c[1] + 16], [c[0] - 22, c[1] + 16]], '#0b0910'); poly(s, [[c[0] - 21, c[1] - 11], [c[0] + 21, c[1] - 11], [c[0] + 19, c[1] + 13], [c[0] - 19, c[1] + 13]], '#292331'); put(s, 'botao_osso', 0, c[0] + 8, c[1], { k: 0.56 }); } const go = t > 8.2; hero(s, go ? 'gn_anda' : 'gn_ri', go ? act(t, [8.2, steps(), 7]) : 0, go ? 250 - (t - 8.2) * 80 : 250, go, 354); }, 0.5));
    } },
]);
