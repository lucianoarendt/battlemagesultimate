/**
 * Mede se a ajuda de mira do controle dá vantagem: o mesmo bot joga dos dois lados, um com erro de mão de mouse e outro com erro de analógico.
 * Uso: npx tsx tools/assist.ts [partidas por linha]. Os erros são suposições, por isso a tabela varre vários.
 */
import { AIM_STEPS, type Input, MAGE_IDS, MAP_IDS, type MatchState, aimToRad, botInput, createBot, createMatch, isHidden, radToAim, step } from '@bm/sim';
import { NEAR, OCTANT_BITS, RANGE, octant, padAim } from '../apps/client/src/input/pad-aim.ts';

const N = Number(process.argv[2] ?? 600);
type Player = { kind: 'mouse' | 'pad' | 'so-direcional'; err: number; assist: boolean };
function rng(seed: number): () => number { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** O erro de mão muda devagar: quem erra para um lado continua errando um pouco para ele. */
function hand(p: Player, seed: number, me: 0 | 1): (s: MatchState) => Input {
  const r = rng(seed), bot = createBot(seed, 'dificil'), aim = padAim(me ? Math.PI : 0), gauss = (): number => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), sd = (p.err * Math.PI) / 180;
  let e = 0, ed = 0;
  return (s) => {
    const want = botInput(bot, s, me); e = e * 0.85 + gauss() * sd * 0.527; ed = ed * 0.85 + gauss() * 0.527;
    const angle = aimToRad(want.a) + e, d = want.d * (1 + ed * p.err * 0.015);
    if (p.kind === 'mouse') return { b: want.b, a: radToAim(angle), d: Math.round(Math.max(0, Math.min(640, d))) };
    const at = OCTANT_BITS.indexOf((want.b & 15) as 1), move = at < 0 ? null : { angle: octant(at * Math.PI / 4, null) * Math.PI / 4, mag: 1 }, stick = p.kind === 'pad';
    const foe = me ? 0 : 1;
    return aim({ b: want.b, move, aim: stick ? { angle, mag: Math.min(1, Math.max(0.02, ((d - NEAR) / (RANGE - NEAR)) * 0.92)) } : null, lock: false, hasAim: stick }, { me: s.mages[me], foe: s.mages[foe], hidden: isHidden(s, foe) }, p.assist);
  };
}
/** Vitórias do primeiro. Magos espelhados e lados trocados: só a mão muda. */
function versus(a: Player, b: Player): { win: number; hit: number } {
  let win = 0, games = 0, dealt = 0, taken = 0;
  for (let i = 0; i < N; i++) {
    const flip = i % 2 === 1, kind = MAGE_IDS[(i >> 1) % MAGE_IDS.length]!, s = createMatch({ map: MAP_IDS[(i >> 1) % MAP_IDS.length]!, mages: [kind, kind], seed: 900 + (i >> 1) });
    const p = [hand(flip ? b : a, i * 2 + 1, 0), hand(flip ? a : b, i * 2 + 2, 1)] as const, mine = flip ? 1 : 0;
    for (let t = 0; t < 30 * 400 && s.phase !== 'matchEnd'; t++) for (const e of step(s, [p[0](s), p[1](s)])) if (e.k === 'hit') { if (e.m === mine) taken += e.dmg; else dealt += e.dmg; }
    if (s.phase === 'matchEnd') { games++; if (s.score[mine]! > s.score[mine ? 0 : 1]!) win++; }
  }
  return { win: win / games, hit: dealt / taken };
}
const pct = (v: number): string => `${(v * 100).toFixed(1)}%`;
console.log(`${N} partidas por linha, margem de ${pct(1.96 * Math.sqrt(0.25 / N))}. ${AIM_STEPS} passos de mira.`);
for (const [name, a, b] of [
  ['controle: mouse x mouse, ambos com 4 graus', { kind: 'mouse', err: 4, assist: false }, { kind: 'mouse', err: 4, assist: false }],
  ...[4, 6, 8, 12].flatMap((err) => [false, true].map((assist) => [`analógico ${err} graus ${assist ? 'COM' : 'sem'} ajuda x mouse 4 graus`, { kind: 'pad', err, assist }, { kind: 'mouse', err: 4, assist: false }] as const)),
  ['analógico 8 COM ajuda x analógico 8 sem', { kind: 'pad', err: 8, assist: true }, { kind: 'pad', err: 8, assist: false }],
  ['sem analógico direito COM ajuda x mouse 4 graus', { kind: 'so-direcional', err: 4, assist: true }, { kind: 'mouse', err: 4, assist: false }],
  ['sem analógico direito sem ajuda x mouse 4 graus', { kind: 'so-direcional', err: 4, assist: false }, { kind: 'mouse', err: 4, assist: false }],
] as [string, Player, Player][]) { const r = versus(a, b); console.log(`${name.padEnd(52)} vence ${pct(r.win).padStart(6)}   dano ${r.hit.toFixed(2)}x`); }
