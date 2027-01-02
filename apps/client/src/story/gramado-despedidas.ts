import { sfx } from '../audio/sfx.ts';
import { type Cine, mixn, span } from '../ui/cine.ts';
import { FLOOR, act, camera, hop, person, put, say, scenery, spark, stage, steps, track, wash } from './atuar.ts';
import { DAWN, GREEN, boat, gate, lanterns, ledger, part, post, quay, steam, cut } from './gramado-palco.ts';
import type { Pt } from './neve.ts';
import { WARM, arc, close } from './parque-palco.ts';

/** Cinco das seis despedidas. Cada uma tem um objeto, um tamanho e um final diferentes. */
const snd = (at: number, id: Parameters<typeof sfx>[0]): readonly [number, () => void] => [at, () => sfx(id)], walk = (at: number, until: number): (readonly [number, () => void])[] => { const out: (readonly [number, () => void])[] = []; for (let q = at; q < until; q += 0.45) out.push(snd(q, 'type')); return out; };

// ---- o cais
const RX = 560, NX = 206;
function pier(s: Cine, t: number, o: { x?: number; rob: readonly [id: string, f: number, flip?: boolean]; n?: readonly [id: string, f: number, flip?: boolean]; nx?: number; bow?: number; rope?: number; front?: () => void }): void {
  const bx = o.x ?? RX; quay(s, t, DAWN, { fog: 0.55, far: () => { scenery(s, 'gram_sede'); wash(s, '#8a86a8', 0.3); lanterns(s, t, 250, 7, 300, 760, 0.5); }, behind: () => { for (const [w, c] of [[40, '#3c2410'], [36, '#d9a23a'], [26, '#5a3a14']] as const) { s.g.fillStyle = c; s.g.beginPath(); s.g.ellipse(bx - 232, 368 - (w < 30 ? 6 : w === 36 ? 5 : 0), w, w * 0.3, 0, 0, 7); s.g.fill(); } }, front: () => {
    boat(s, t, bx, 352, { k: 0.9, riders: [{ id: o.rob[0], f: o.rob[1], at: 0.9, k: 1, ...(o.rob[2] && { flip: true }) }], bow: o.bow ?? 0, cargo: () => put(s, 'remo', 0, 60, -8, { k: 0.5 }) }); const q = o.rope ?? 0;
    if (q > 0) { const { g } = s, a: Pt = q < 1 ? [bx - 126, 262] : [bx - 198, 280], b: Pt = q < 1 ? arc([bx - 130, 262], [284, 306], q, 60) : [284, 306]; for (const [w, c] of [[6, '#2a1c0e'], [3.4, '#c89a5c']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 24, b[0], b[1]); g.stroke(); } if (q >= 1) for (const y of [300, 306]) { g.fillStyle = '#c89a5c'; g.fillRect(274, y, 20, 4); } }
    if (o.n) person(s, o.n[0], o.n[1], o.nx ?? NX, 352, { k: 0.84, ...(o.n[2] && { flip: true }) }); o.front?.(); } });
}
export const ROBERSON = cut([
  { secs: 6.2, fadeIn: 0.7, fadeOut: 0.06, cues: [snd(0.9, 'thud'), snd(1.2, 'chain')], lines: [say(2, 'Eu fico aqui com a barca, para que vocês tenham como voltar.', 'roberson')],
    draw(s, t) { stage(s, camera(t, [0, [400, 236, 1.05]], [6.2, [396, 246, 1.3]]), () => pier(s, t, { x: track(t, [0, 560], [0.9, RX + 4], [1.2, RX]), rob: t < 0.9 ? ['gr_rema', act(t, [0, [0, 1, 2], 3])] : ['gr_caderno', act(t, [0.9, 0], [4.6, 1])], n: ['necro_livre', act(t, [0, steps(), 7], [1.6, 0]), false], nx: track(t, [0, 120], [1.6, NX]) })); } },
  { // a primeira linha
    secs: 7.6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.3, 'leaves'), snd(0.9, 'leaves'), snd(1.5, 'leaves'), snd(2.3, 'leaves'), snd(3.2, 'memory')], lines: [say(3.2, 'A minha conta não fecha há mil anos, porque ainda falta a primeira alma de todas.', 'roberson')],
    draw(s, t) { const n = [0.3, 0.9, 1.5, 2.3].filter((a) => t > a).length, at = [0, 0.3, 0.9, 1.5, 2.3][n]!, turn = n ? span(t, at, at + 0.5) : 0, first = n === 4 && turn > 0.5; close(s, [420, 300, 2.6], () => pier(s, t, { rob: ['gr_caderno', 1] }), 0.45, () => { const k = track(t, [0, 0.96], [2.8, 1], [7.6, 1.16]); s.g.scale(k, k); if (t > 2.8) s.g.translate(track(t, [2.8, 0], [4, 46]), track(t, [2.8, 0], [4, 30])); ledger(s, { left: 'nomes', right: 'nomes', blank: first, turn, back: true, seed: first ? 90 : n * 17 }); if (first) { s.glow(-118, -80, 90 * part(t, 2.8, 4), '#ffe0a0', 0.3); } }, '#101c2c'); } },
  { secs: 3.4, fadeIn: 0.06, fadeOut: 0.06, cues: walk(0, 0.9), lines: [say(1.5, 'Quem é que falta?', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [190, 240, 1.8]], [3.4, [226, 240, 1.9]]), () => pier(s, t, { rob: ['gr_caderno', 1], n: t < 0.9 ? ['necro_livre', act(t, [0, steps(), 7]), true] : ['gn_ri', act(t, [0.9, 1], [1.1, 0]), t < 1.1], nx: track(t, [0, 210], [0.9, 176]) })); } },
  { secs: 6.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.5, 'block')], lines: [say(0.9, 'Eu perguntei isso a você na época, mas você só me pediu para remar mais depressa.', 'roberson')],
    draw(s, t) { stage(s, camera(t, [0, [470, 246, 2]], [5, [460, 246, 2.06]], [6.4, [370, 246, 1.5]]), () => pier(s, t, { rob: ['gr_caderno', act(t, [0, 1], [0.5, 4], [1, 3], [2.6, 4])], n: ['gn_ri', 0] })); } },
  { // a corda, apertada dos dois lados
    secs: 4.8, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.7, 'swing'), snd(1.3, 'thud'), snd(2.4, 'chain'), snd(3.3, 'chain')],
    draw(s, t) { const pull = Math.max(0, Math.sin((t - 2.2) * 3.4)); stage(s, camera(t, [0, [350, 246, 1.35]], [1.3, [316, 254, 1.5]], [4.8, [314, 256, 1.56]]), () => pier(s, t, { rope: t < 0.6 ? 0 : t < 1.3 ? Math.min(0.99, span(t, 0.6, 1.3)) : 1, rob: ['gr_lado', act(t, [0, 3], [0.5, 4], [1.5, 1], [2.3, [1, 4], 1.1]), true], n: ['gn_cuida', t < 1.3 ? 1 : pull > 0.4 ? 1 : 0], nx: NX + 8 - pull * 3 })); } },
  { // um lampião no lugar de alguém
    secs: 5.4, fadeIn: 0.06, fadeOut: 0.8, cues: [snd(0.7, 'block'), snd(1.2, 'fire')], lines: [say(1.9, 'Vou deixar este lampião aceso para ele, caso um dia apareça.', 'roberson')],
    draw(s, t) { stage(s, camera(t, [0, [600, 250, 1.8]], [1.6, [620, 250, 1.8]], [5.4, [430, 236, 1.15]]), () => pier(s, t, { rope: 1, bow: track(t, [1.1, 0], [1.3, 1]), rob: ['gr_lado', act(t, [0, 1], [1.3, 0], [3.6, 2])], n: ['gn_ri', 0], front: () => s.glow(RX + 176, 290, 120, GREEN, 0.35 * part(t, 1.1, 1.6)) })); } },
]);

// ---- as divisões
interface Room { set: string; kind: number; /** Roda acesa e porta aberta, de 0 a 1. */ on?: number; open?: number; wx?: number; noWheel?: boolean; outside?: () => void; draw: () => void; dark?: number }
function room(s: Cine, o: Room): void { scenery(s, o.set); gate(s, o.open ?? 0, o.outside); if (!o.noWheel) post(s, o.wx ?? 470, 362, o.kind, o.on ?? 0); o.draw(); if (o.dark) wash(s, '#141028', o.dark); }
const hero = (s: Cine, id: string, f: number, x: number, flip = false, k = 0.94): void => person(s, id, f, x, FLOOR + 6, { k, flip });
const IW = 470;
/** O cano que ele virou para as costas dela. */
function pipe(s: Cine, t: number): void { s.g.fillStyle = '#c99232'; s.g.fillRect(536, 312, 12, 46); s.g.fillRect(520, 308, 24, 12); steam(s, t, 518, 314, 1, -1, 50); }
/** As notas de quem canta. */
function notes(s: Cine, t: number, x: number, y: number, a = 1): void { for (let i = 0; i < 5; i++) { const q = (t * 0.5 + i / 5) % 1, nx = x + q * 90 + Math.sin(t * 3 + i) * 8, ny = y - q * 50 + (i % 2) * 22; s.dot(nx, ny, 8, '#ffb040', a * (1 - q)); s.dot(nx + 4, ny - 9, 3, '#ffb040', a * (1 - q)); s.dot(nx + 4, ny - 15, 3, '#ffb040', a * (1 - q)); } }
export const IGNARA = cut([
  { secs: 5.6, fadeIn: 0.7, fadeOut: 0.06, cues: [snd(0.9, 'boing'), snd(1.5, 'thud'), snd(1.9, 'gate')], lines: [say(2, 'Deixa a porta comigo! Eu passei anos cuidando de uma porta aberta!', 'ignara')],
    draw(s, t) { const x = track(t, [0, 300], [0.8, 392], [1.5, IW]), on = t > 1.5 ? 1 : 0; stage(s, camera(t, [0, [400, 232, 1.2]], [5.6, [520, 240, 1.4]]), () => room(s, { set: 'gram_calor', kind: 0, on, open: part(t, 1.9, 3.1), draw: () => { steam(s, t, 300, 300, 0.6, 1, 60); person(s, t < 0.7 ? 'gi_corre' : t < 1.5 ? 'gi_pula' : 'gi_frente', t < 0.7 ? act(t, [0, steps(), 11]) : t < 1.5 ? act(t, [0.7, 0], [0.9, 1]) : act(t, [1.5, 1], [1.8, 2], [2.6, 3], [3.2, 2], [3.8, 0]), x, FLOOR, { up: hop(t, 0.85, 0.65) * 46 }); s.glow(IW, 340, 120 * spark(t, 1.5, 0.6), '#ff8a2a', 0.8); hero(s, 'gn_ri', 0, 250); } })); } },
  { // os outros passam
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.06, cues: walk(0.2, 5), lines: [say(0.7, 'Podem ir! Vão, vão, vão! Eu vou cantando para vocês saberem que eu estou aqui!', 'ignara')],
    draw(s, t) { const go = (at: number): number => mixn(250, 680, span(t, at, at + 2.9)); stage(s, camera(t, [0, [500, 244, 1.4]], [6.6, [540, 244, 1.5]]), () => room(s, { set: 'gram_calor', kind: 0, on: 1, open: 1, outside: () => { for (const [at, id, n] of [[-1, 'gv_anda', 8], [0, 'volt_anda', 8], [1, 'crona_anda', 8], [2, 'amora_anda', 8]] as const) if (go(at) >= 640) put(s, id, act(t, [-2, steps(n), 9]), go(at), FLOOR - 16, { k: 0.86, alpha: 1 - span(t, at + 2.5, at + 2.9) }); }, draw: () => { for (const [at, id, n] of [[-1, 'gv_anda', 8], [0, 'volt_anda', 8], [1, 'crona_anda', 8], [2, 'amora_anda', 8]] as const) if (go(at) < 640 && go(at) > 250) person(s, id, act(t, [-2, steps(n), 9]), go(at), FLOOR - 12, { k: 0.86 }); person(s, 'gi_frente', act(t, [0, [2, 3], 3.2], [5.4, 3]), IW, FLOOR); } })); } },
  { secs: 4.6, fadeIn: 0.06, fadeOut: 0.06, cues: walk(0, 1.8), lines: [say(2.3, 'Você está com frio?', 'necromante')],
    draw(s, t) { const back = t > 1; stage(s, camera(t, [0, [540, 240, 1.6]], [4.6, [520, 244, 1.9]]), () => room(s, { set: 'gram_calor', kind: 0, on: 1, open: 1, draw: () => { person(s, 'gi_frente', act(t, [0, 3], [1.4, 0]), IW, FLOOR); steam(s, t, 400, 320, 0.7, -1); if (t < 1.9) hero(s, 'necro_livre', act(t, [0, steps(), 7]), back ? track(t, [1, 650], [1.9, 592]) : track(t, [0, 540], [1, 650]), back); else hero(s, 'gn_ri', act(t, [1.9, 1], [2.2, 0]), 592, true); } })); } },
  { // a resposta rápida que não vem
    secs: 7.8, fadeIn: 0.06, fadeOut: 0.06, lines: [say(3.4, '...Estou! Olha só, eu estou mesmo com frio, bem aqui nas costas!', 'ignara')],
    draw(s, t) { stage(s, camera(t, [0, [480, 282, 2.5]], [3.2, [478, 280, 2.7]], [7.8, [480, 276, 2.4]]), () => room(s, { set: 'gram_calor', kind: 0, on: 1, open: 1, draw: () => { steam(s, t, 400, 320, 1 - span(t, 0, 0.6), -1); person(s, 'gi_frente', act(t, [0, 3], [0.5, 4], [1.6, 5], [3.3, 3], [4.2, 5], [5.2, 2], [5.8, 3]), IW, FLOOR); hero(s, 'gn_ri', 0, 592, true); } })); } },
  { // o manto de volta ao ombro, e o cano virado com o pé
    secs: 6.2, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(1.3, 'leaves'), snd(3.5, 'block'), snd(3.8, 'drain')],
    draw(s, t) { stage(s, camera(t, [0, [520, 262, 2.1]], [2.4, [520, 264, 2.1]], [3.2, [532, 284, 1.9]], [6.2, [500, 276, 2.1]]), () => room(s, { set: 'gram_calor', kind: 0, on: 1, open: 1, draw: () => { const turned = t > 3.6; s.g.fillStyle = '#c99232'; s.g.fillRect(536, 312, 12, 46); s.g.fillRect(turned ? 520 : 542, 308, 24, 12); steam(s, t, turned ? 518 : 568, 314, turned ? span(t, 3.7, 4.2) : 0.5 * (1 - span(t, 3, 3.5)), turned ? -1 : 1, 50); person(s, 'gi_frente', act(t, [0, 5], [0.9, 3], [1.5, 0], [4.6, 6]), IW, FLOOR); hero(s, 'gn_cuida', act(t, [0, 1], [0.7, 0], [1.3, 1], [3.3, 2], [4.2, 1]), track(t, [0, 588], [2.4, 590], [3, 606]), true); if (turned) s.glow(500, 316, 70, WARM, 0.35 * span(t, 3.7, 4.6)); } })); } },
  { secs: 5.2, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(3, 'swing'), snd(3.2, 'thud')], lines: [say(1.6, 'Ai, que bom! Agora vai, que eu já escolhi a música!', 'ignara')],
    draw(s, t) { const shove = t > 3; stage(s, camera(t, [0, [480, 272, 2.3]], [1.6, [486, 268, 2.2]], [3, [530, 246, 1.6]], [5.2, [550, 246, 1.6]]), () => room(s, { set: 'gram_calor', kind: 0, on: 1, open: 1, draw: () => { pipe(s, t); s.glow(500, 316, 70, WARM, 0.35); hero(s, shove ? 'necro_livre' : 'gn_ri', shove ? act(t, [3, steps(), 9], [4, 0]) : 0, track(t, [0, 566], [3, 566], [3.5, 622], [5.2, 634]), !shove); person(s, t > 2.7 && t < 3.9 ? 'gi_lado' : 'gi_frente', t > 2.7 && t < 3.9 ? 2 : act(t, [0, 6], [1.6, 0], [3.9, 3]), IW + (shove ? 12 * Math.sin(span(t, 3, 3.9) * 3.14) : 0), FLOOR); } })); } },
  { secs: 4.4, fadeIn: 0.06, fadeOut: 0.9, cues: [...walk(0, 2.6), snd(1.4, 'lose'), snd(2.2, 'win'), snd(3, 'lose')],
    draw(s, t) { const x = mixn(640, 720, part(t, 0, 2.4)); stage(s, camera(t, [0, [560, 240, 1.5]], [4.4, [500, 240, 1.35]]), () => room(s, { set: 'gram_calor', kind: 0, on: 1, open: 1, outside: () => put(s, 'necro_livre', act(t, [0, steps(), 7]), x, FLOOR - 6, { k: 0.94, alpha: 1 - span(t, 1.4, 2.4) }), draw: () => { pipe(s, t); person(s, 'gi_frente', t < 1 ? 0 : act(t, [1, 7], [1.9, 2], [2.3, 7], [3.2, 3], [3.6, 7]), IW, FLOOR); if (t > 1) notes(s, t, IW + 30, 250); } })); } },
]);

const VW = 500;
export const NIVEA_TALK = cut([
  { secs: 7.6, fadeIn: 0.7, fadeOut: 0.06, cues: [snd(0.8, 'ice'), snd(4.4, 'ice')], lines: [say(0.9, 'Você está quieta hoje.', 'necromante'), say(3, 'Eu sou sempre quieta.', 'nivea'), say(5.2, 'Mas hoje você está mais.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [300, 236, 1.2]], [7.6, [344, 246, 1.4]]), () => room(s, { set: 'gram_gelo', kind: 1, noWheel: true, draw: () => { hero(s, 'gn_ri', 0, track(t, [0, 250]), false); const step = t > 3.9 && t < 4.5; person(s, step ? 'gv_anda' : 'gv_lado', step ? act(t, [3.9, steps(), 9]) : act(t, [0, 5], [0.8, 3], [1.8, 2], [3, 0], [4.5, 3], [5.6, 2]), track(t, [0, 356], [3.9, 356], [4.5, 398]), FLOOR + 2); } })); } },
  { // a prateleira do tamanho de um homem
    secs: 7.4, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.5, 'leaves'), snd(1.3, 'leaves'), snd(2.1, 'leaves')], lines: [say(2.6, 'Um homem saiu do meu lago e deixou o nome dele lá, e ninguém nunca foi buscar.', 'nivea')],
    draw(s, t) { const x = track(t, [0, 330], [2.4, 190]), wipe = t < 2.5; stage(s, camera(t, [0, [262, 236, 2]], [7.4, [262, 240, 1.7]]), () => room(s, { set: 'gram_gelo', kind: 1, noWheel: true, draw: () => { s.g.save(); s.g.fillStyle = '#eaf8ff'; for (let i = 0; i < 40; i++) { const px = 166 + i * 4.8; if (px < x - 46) s.g.fillRect(px, 232 - (i % 3), 5, 5); } s.g.restore(); person(s, 'gv_lado', wipe ? 3 : act(t, [2.5, 0], [4, 2], [6, 0]), x, FLOOR, { flip: wipe || t < 4 }); if (wipe) for (let i = 0; i < 6; i++) s.dot(x - 60 + i * 7, 240 + ((t * 50 + i * 23) % 50), 3, '#ffffff', 0.8); } })); } },
  { secs: 4.4, fadeIn: 0.06, fadeOut: 0.06, lines: [say(2.2, 'Quantos blocos tem aqui?', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [320, 224, 1.9]], [1.3, [320, 224, 1.9]], [2, [380, 214, 1.7]], [4.4, [386, 214, 1.7]]), () => room(s, { set: 'gram_gelo', kind: 1, noWheel: true, draw: () => { person(s, 'gv_lado', 0, 190, FLOOR); hero(s, 'gn_ri', act(t, [0, 0], [1.1, 1], [1.3, 1], [1.6, 0]), 380, t < 1.2); } })); } },
  { secs: 4.8, fadeIn: 0.06, fadeOut: 0.5, lines: [say(2.4, 'São duzentos e doze.', 'nivea')],
    draw(s, t) { stage(s, camera(t, [0, [212, 268, 2.6]], [4.8, [212, 268, 2.8]]), () => room(s, { set: 'gram_gelo', kind: 1, noWheel: true, draw: () => person(s, 'gv_lado', act(t, [0, 0], [0.7, 2], [1.9, 0], [4, 1]), 196, FLOOR) })); } },
]);
export const NIVEA = cut([
  { secs: 7.4, fadeIn: 0.5, fadeOut: 0.06, cues: [snd(0.7, 'thud'), snd(1, 'gate'), ...walk(5.4, 7)], lines: [say(1.8, 'É um nome curto, e eu digo quando você quiser ouvir.', 'nivea'), say(4.9, 'Você me diz na volta.', 'necromante')],
    draw(s, t) { const on = t > 0.7 ? 1 : 0, go = t > 5.3; stage(s, camera(t, [0, [480, 240, 1.4]], [4.6, [540, 244, 1.6]], [7.4, [560, 244, 1.6]]), () => room(s, { set: 'gram_gelo', kind: 1, wx: VW, on, open: part(t, 1, 2), draw: () => { person(s, t < 0.7 ? 'gv_anda' : 'gv_lado', t < 0.7 ? act(t, [0, steps(), 9]) : act(t, [0.7, 0], [1.7, 5], [3.6, 0], [5.6, 2]), track(t, [0, 450], [0.7, VW]), FLOOR); hero(s, go ? 'necro_livre' : 'gn_ri', go ? act(t, [5.3, steps(), 7]) : act(t, [0, 0], [4.4, 1], [4.7, 0]), track(t, [0, 606], [5.3, 606], [7.4, 680]), t < 4.5); } })); } },
  { // duas cadeiras, e ela se senta numa só
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.9, cues: [snd(0.4, 'chain'), snd(1.9, 'block'), snd(3, 'chain'), snd(4.4, 'block'), snd(5.6, 'thud')],
    draw(s, t) { const c1 = track(t, [0, 400], [1.9, VW - 4]), two = t < 2.9 ? null : track(t, [2.9, 400], [4.5, VW + 72]), sat = t > 5.5; stage(s, camera(t, [0, [480, 246, 1.5]], [8.4, [520, 262, 1.8]]), () => room(s, { set: 'gram_gelo', kind: 1, wx: VW, on: 1, open: 1, draw: () => { put(s, 'cadeira_gelo', 0, c1, FLOOR, {}); if (two !== null) put(s, 'cadeira_gelo', 0, two, FLOOR, {}); if (sat) person(s, 'gv_senta', act(t, [5.5, 0], [6.6, 2], [7.6, 1]), c1, FLOOR - 2); else { const x = t < 2 ? c1 + 58 : t < 2.9 ? mixn(c1 + 58, 458, span(t, 2, 2.9)) : t < 4.6 ? two! + 58 : mixn(two! + 58, c1, span(t, 4.6, 5.5)); person(s, 'gv_anda', act(t, [0, steps(), 8]), x, FLOOR + 2, { flip: (t > 2 && t < 2.9) || t > 4.6 }); } } })); } },
]);

const TW = 500;
export const VOLTAIRE_TALK = cut([
  { secs: 6, fadeIn: 0.7, fadeOut: 0.06, cues: [snd(0.3, 'drain')], lines: [say(1.4, 'Há uma resposta em cada gaveta, e eu não abri nenhuma. Acho que mereço um elogio.', 'voltaire')],
    draw(s, t) { stage(s, camera(t, [0, [320, 190, 1.05]], [3, [330, 236, 1.5]], [6, [330, 240, 1.7]]), () => room(s, { set: 'gram_gavetas', kind: 2, noWheel: true, draw: () => { person(s, 'gl_bolso', act(t, [0, [0, 1], 0.9], [3.6, 2], [4.6, 0]), 310, FLOOR + 4); hero(s, 'gn_ri', 0, track(t, [0, 470], [1, 430]), true); } })); } },
  { secs: 5.2, fadeIn: 0.06, fadeOut: 0.06, lines: [say(1.4, 'Na Torre, o que o raio disse sobre quem eu enterrei? Agora eu quero ouvir.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [410, 234, 2]], [5.2, [402, 232, 2.1]]), () => room(s, { set: 'gram_gavetas', kind: 2, noWheel: true, draw: () => { person(s, 'gl_bolso', 0, 310, FLOOR + 4); hero(s, 'gn_orbe', act(t, [0, 4], [1.2, 3], [1.2, 4], [3.4, 0], [4.6, 4]), 424, true); } })); } },
  { // as mãos saem do bolso
    secs: 6, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.6, 'leaves')], lines: [say(1.6, 'O raio começou a dizer “ele está --”, e eu o calei, porque você não queria ouvir.', 'voltaire')],
    draw(s, t) { stage(s, camera(t, [0, [322, 236, 2]], [6, [326, 234, 2.2]]), () => room(s, { set: 'gram_gavetas', kind: 2, noWheel: true, draw: () => { if (t < 0.7) person(s, 'gl_bolso', 2, 310, FLOOR + 4); else person(s, 'gl_lado', act(t, [0.7, 0], [1.6, 3], [2.8, 1], [4, 0], [4.4, 3]), 310, FLOOR + 4); hero(s, 'gn_ri', 0, 424, true); } })); } },
  { secs: 7, fadeIn: 0.06, fadeOut: 0.06, lines: [say(0.4, 'Se o homem estivesse morto, o raio diria “morreu”.', 'voltaire'), say(3.9, '“Ele está morto” também começa assim.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [368, 238, 1.7]], [3.6, [368, 238, 1.7]], [4.2, [398, 236, 1.9]], [7, [398, 236, 1.95]]), () => room(s, { set: 'gram_gavetas', kind: 2, noWheel: true, draw: () => { person(s, 'gl_lado', act(t, [0, 0], [0.5, 2], [2.4, 0]), 310, FLOOR + 4); hero(s, 'gn_ri', act(t, [0, 0], [3.7, 1], [4, 2], [4.3, 0]), 424, true); } })); } },
  { // ri pelo nariz, e logo para
    secs: 5.2, fadeIn: 0.06, fadeOut: 0.5, lines: [say(1.9, 'Também. Só que um morto não manda convite, e alguém mandou o seu.', 'voltaire')],
    draw(s, t) { stage(s, camera(t, [0, [326, 234, 2.3]], [5.2, [322, 234, 2.2]]), () => room(s, { set: 'gram_gavetas', kind: 2, noWheel: true, draw: () => { person(s, 'gl_bolso', act(t, [0, 0], [0.3, 3], [0.55, 0], [0.75, 3], [1.1, 0], [1.7, 2], [3.4, 0]), 310, FLOOR + 4); hero(s, 'gn_ri', 0, 424, true); } })); } },
]);
export const VOLTAIRE = cut([
  { secs: 6.2, fadeIn: 0.5, fadeOut: 0.06, cues: [snd(0.8, 'thud'), snd(1.1, 'gate')], lines: [say(2.8, 'Então eu pergunto a você: o homem que você enterrou morreu mesmo?', 'voltaire')],
    draw(s, t) { stage(s, camera(t, [0, [480, 232, 1.35]], [2.4, [500, 236, 1.6]], [6.2, [512, 232, 1.9]]), () => room(s, { set: 'gram_gavetas', kind: 2, wx: TW, on: t > 0.8 ? 1 : 0, open: part(t, 1.1, 2), draw: () => { if (t < 0.8) person(s, 'volt_anda', act(t, [0, steps(), 8]), mixn(440, TW, span(t, 0, 0.8)), FLOOR + 2); else if (t < 1.9) person(s, 'gl_bolso', 0, TW, FLOOR + 2); else person(s, 'gl_chapeu', act(t, [1.9, 1], [2.6, 0], [4.4, [0, 2], 0.9]), TW, FLOOR + 2); hero(s, 'gn_ri', 0, 622, true); } })); } },
  { // as mãos que ele não esconde
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.06, lines: [say(4.6, 'Eu o enterrei com tanta pressa que não conferi.', 'necromante')],
    draw(s, t) {
      if (t > 1.3 && t < 4.4) { close(s, [600, 260, 3], () => room(s, { set: 'gram_gavetas', kind: 2, wx: TW, on: 1, open: 1, draw: () => undefined }), 0.5, () => { const k = track(t, [1.3, 0.72], [4.4, 0.78]), up = track(t, [1.3, 90], [2, 44]); s.g.scale(k, k); for (const d of [-1, 1]) { s.g.save(); s.g.scale(d, 1); put(s, 'palma', 0, -214, up, {}); put(s, 'palma_frente', 0, -214, up, {}); s.g.restore(); } }, '#14101c'); return; }
      stage(s, camera(t, [0, [606, 226, 2.1]], [1.3, [610, 226, 2.2]], [4.4, [570, 232, 1.7]], [8.4, [566, 232, 1.8]]), () => room(s, { set: 'gram_gavetas', kind: 2, wx: TW, on: 1, open: 1, draw: () => { person(s, 'gl_chapeu', act(t, [0, 0], [4.4, 1], [7, 0]), TW, FLOOR + 2); hero(s, 'gn_maos', t < 0.6 ? 0 : 1, 628); } }));
    } },
  { secs: 5.8, fadeIn: 0.06, fadeOut: 0.9, cues: [snd(0.5, 'leaves'), snd(1.2, 'thunder'), ...walk(3.6, 5.4)], lines: [say(1.4, 'Então vá conferir, e depois volte para me contar.', 'voltaire')],
    draw(s, t) { const go = t > 3.5; stage(s, camera(t, [0, [550, 232, 1.7]], [5.8, [566, 236, 1.6]]), () => room(s, { set: 'gram_gavetas', kind: 2, wx: TW, on: 1, open: 1, outside: () => { if (go) put(s, 'necro_livre', act(t, [3.5, steps(), 7]), track(t, [3.5, 630], [5.8, 700]), FLOOR - 4, { k: 0.94, alpha: 1 - span(t, 4.9, 5.7) }); }, draw: () => { if (t < 0.6) person(s, 'gl_chapeu', 0, TW, FLOOR + 2); else person(s, 'gl_lado', act(t, [0.6, 0], [1.3, 2], [3.8, 0]), TW, FLOOR + 2); if (t > 1.3 && t < 3.8) { const { g } = s; g.strokeStyle = '#ffe95e'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(TW + 62, 242); g.quadraticCurveTo(TW + 84, 262 + Math.sin(t * 5) * 6, TW + 104, 236 + Math.sin(t * 4) * 5); g.stroke(); } if (!go) hero(s, 'gn_ri', act(t, [0, 0], [2.6, 2]), 628, t < 2.8); } })); s.flash(0.16 * spark(t, 1.2, 0.3), '#cfd8ff'); } },
]);

const CW = 500;
const cup = (s: Cine, x: number, y: number): void => { const { g } = s; g.fillStyle = '#2a2030'; g.fillRect(x - 11, y - 14, 22, 16); g.fillStyle = '#f6eef4'; g.fillRect(x - 9, y - 12, 18, 11); g.fillStyle = '#7437c4'; g.fillRect(x - 9, y - 8, 18, 2); g.fillStyle = '#f6eef4'; g.fillRect(x - 14, y, 28, 3); };
const ticks = (from: number, to: number): (readonly [number, () => void])[] => Array.from({ length: Math.floor((to - from) / 0.7) }, (_, i) => snd(from + i * 0.7, i % 2 ? 'tock' : 'tick'));
export const CRONA_TALK = cut([
  { secs: 5.4, fadeIn: 0.7, fadeOut: 0.06, cues: ticks(0.2, 5), lines: [say(1.8, 'Nos mil anos em que olhou a cripta, você viu alguém por lá?', 'necromante')],
    draw(s, t) { const w = t < 1.5; stage(s, camera(t, [0, [320, 226, 1.1]], [5.4, [350, 244, 1.5]]), () => room(s, { set: 'gram_horas', kind: 3, noWheel: true, draw: () => { person(s, w ? 'crona_anda' : 'gc_cha', w ? act(t, [0, steps(), 7]) : act(t, [1.5, 0], [3.8, 4]), track(t, [0, 220], [1.5, 320]), FLOOR + 2); hero(s, 'gn_ri', act(t, [0, 0], [1.5, 1], [1.8, 0]), 440, true); } })); } },
  { secs: 7, fadeIn: 0.06, fadeOut: 0.06, cues: [snd(0.5, 'drain')], lines: [say(0.9, 'Uma vez por ano, um homem de máscara parava no pé da colina e olhava para a sua porta.', 'crona')],
    draw(s, t) { stage(s, camera(t, [0, [328, 276, 2.4]], [7, [332, 272, 2.2]]), () => room(s, { set: 'gram_horas', kind: 3, noWheel: true, draw: () => { person(s, 'gc_cha', act(t, [0, 0], [0.4, 2], [4.4, 0], [5.6, 1]), 320, FLOOR + 2); if (t > 0.5 && t < 4.3) { s.g.fillStyle = '#b87838'; s.g.fillRect(290, 290, 3, 18); } steam(s, t, 288, 298, 0.5, 1, 14); hero(s, 'gn_ri', 0, 440, true); } })); } },
  { secs: 7.4, fadeIn: 0.06, fadeOut: 0.06, cues: ticks(0.2, 7), lines: [say(0.4, 'E ele subia?', 'necromante'), say(2.4, 'Ele nunca subia: ficava dez minutos e ia embora, então eu achei que estivesse perdido.', 'crona')],
    draw(s, t) { stage(s, t < 2.1 ? [424, 234, 2] : [380 - (t - 2.1), 250, 1.8], () => room(s, { set: 'gram_horas', kind: 3, noWheel: true, draw: () => { person(s, 'gc_cha', act(t, [0, 1], [2.3, 4], [3.6, 0], [5.2, 4]), 320, FLOOR + 2); hero(s, 'gn_ri', act(t, [0, 0], [0.3, 1], [0.5, 0]), 440, true); } })); } },
  { secs: 3.2, fadeIn: 0.06, fadeOut: 0.06, lines: [say(0.5, 'Por que você não me contou?', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [430, 232, 2.1]], [3.2, [426, 232, 2.2]]), () => room(s, { set: 'gram_horas', kind: 3, noWheel: true, draw: () => { person(s, 'gc_cha', 4, 320, FLOOR + 2); hero(s, 'gn_orbe', act(t, [0, 4], [0.5, 0], [2.2, 4]), 440, true); } })); } },
  { // o bule para no ar
    secs: 7.6, fadeIn: 0.06, fadeOut: 0.5, cues: [snd(0.4, 'block'), ...ticks(0.6, 4), snd(4.4, 'timestop')], lines: [say(0.6, 'Achei que seria falta de educação contar que ele se perdia todo ano, no mesmo dia.', 'crona')],
    draw(s, t) { stage(s, camera(t, [0, [330, 274, 2.3]], [4.2, [330, 272, 2.3]], [5.4, [390, 250, 1.8]], [7.6, [396, 248, 1.8]]), () => room(s, { set: 'gram_horas', kind: 3, noWheel: true, draw: () => { person(s, 'gc_cha', act(t, [0, 0], [0.5, 1], [1.6, 2], [3, 3], [6.6, 4]), 320, FLOOR + 2); hero(s, 'gn_ri', act(t, [0, 0], [5.6, 2]), 440, true); } })); } },
]);
export const CRONA = cut([
  { // ninguém do lado de lá
    secs: 6.8, fadeIn: 0.5, fadeOut: 0.06, cues: [snd(0.7, 'thud'), snd(1, 'gate'), snd(2.4, 'timego')], lines: [say(4.4, 'Que horas você volta?', 'crona')],
    draw(s, t) { const look = t > 1.9 && t < 3.9; stage(s, camera(t, [0, [480, 240, 1.4]], [1.9, [480, 250, 1.7]], [4.2, [500, 250, 1.8]], [6.8, [530, 248, 1.7]]), () => room(s, { set: 'gram_horas', kind: 3, wx: CW, on: t > 0.7 ? 1 : 0, open: part(t, 1, 1.9), draw: () => { if (t < 0.7) person(s, 'crona_anda', act(t, [0, steps(), 9]), mixn(450, CW, span(t, 0, 0.7)), FLOOR); else person(s, look ? 'gc_poe' : 'gc_cha', look ? 2 : act(t, [0.7, 0], [3.9, 1], [4.3, 4]), CW, FLOOR, { flip: look }); hero(s, 'gn_ri', 0, 618, true); } })); } },
  { secs: 3.4, fadeIn: 0.06, fadeOut: 0.06, lines: [say(1.5, 'Eu não sei.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [606, 230, 2.1]], [3.4, [602, 230, 2.2]]), () => room(s, { set: 'gram_horas', kind: 3, wx: CW, on: 1, open: 1, draw: () => { person(s, 'gc_cha', 4, CW, FLOOR); hero(s, 'gn_ri', act(t, [0, 0], [1.1, 1], [1.4, 0], [2.6, 2]), 618, true); } })); } },
  { // a segunda xícara
    secs: 7, fadeIn: 0.06, fadeOut: 0.9, cues: [snd(0.9, 'block'), snd(2, 'drain'), ...walk(4, 6)], lines: [say(1.7, 'Nem eu, então vou deixar a água no fogo.', 'crona')],
    draw(s, t) { const go = t > 3.9; stage(s, camera(t, [0, [510, 286, 2]], [3.6, [514, 282, 2]], [7, [540, 246, 1.5]]), () => room(s, { set: 'gram_horas', kind: 3, wx: CW, on: 1, open: 1, outside: () => { if (go) put(s, 'necro_livre', act(t, [3.9, steps(), 7]), track(t, [3.9, 624], [6.2, 700]), FLOOR - 4, { k: 0.94, alpha: 1 - span(t, 5.3, 6.1) }); }, draw: () => { if (t > 0.9) { cup(s, CW + 62, FLOOR + 4); steam(s, t, CW + 62, FLOOR - 12, 0.5, 1, 12); } person(s, t < 1.6 ? 'gc_poe' : 'gc_cha', t < 1.6 ? act(t, [0, 0], [0.9, 1]) : act(t, [1.6, 0], [3.6, 4]), CW + (t < 1.6 ? 8 : 0), FLOOR); if (!go) hero(s, 'gn_ri', act(t, [0, 2], [3, 0]), 626, true); } })); } },
]);
