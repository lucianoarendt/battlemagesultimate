// Custo do tick contra o limite de CPU do plano grátis, e equilíbrio entre os magos. Uso: npx tsx packages/sim/test/bench.ts [partidas por mago] [nível]
import { MAGE_IDS, MAP_IDS, type BotLevel, botInput, createBot, createMatch, step } from '../src/index.ts';
interface Tally { n: number; w: number; ults: number; none: number; hit: number; casts: number }
const costs: number[] = [], first: number[] = [], per: Record<string, Tally> = {}; let len = 0, games = 0, bytes = 0, rounds = 0, roundUlts = 0;
const N = MAGE_IDS.length, EACH = Number(process.argv[2] ?? 150), level = (process.argv[3] ?? 'dificil') as BotLevel;
for (let i = 0; i < N * EACH; i++) {
  const a = MAGE_IDS[i % N]!, b = MAGE_IDS[(i + 1 + (Math.floor(i / N) % (N - 1))) % N]!, kinds = [a, b] as const;
  const s = createMatch({ map: MAP_IDS[Math.floor(i / 2) % 4]!, mages: [a, b], seed: i * 77 });
  const bots = [createBot(i, level), createBot(i + 9, level)] as const, ults = [0, 0], dealt = [0, 0];
  let fought = 0, seen = false;
  while (s.phase !== 'matchEnd') {
    const inp = [botInput(bots[0], s, 0), botInput(bots[1], s, 1)] as const;
    const before = s.mages, t = performance.now(), ev = step(s, inp); costs.push(performance.now() - t);
    if (s.phase === 'fight') fought++;
    for (const e of ev) {
      if (e.k === 'cast' && e.slot === 4) { ults[e.m]!++; roundUlts++; if (!seen) { seen = true; first.push(fought / 30); } }
    }
    if (s.mages !== before || ev.some((e) => e.k === 'phase' && e.p === 'matchEnd')) before.forEach((m, w) => { dealt[w]! += m.ud; });
    len++; if (s.tick % 200 === 0) bytes = Math.max(bytes, JSON.stringify(s).length);
  }
  games++; rounds += s.round;
  kinds.forEach((k, w) => { const p = (per[k] ??= { n: 0, w: 0, ults: 0, none: 0, hit: 0, casts: 0 }); p.n++; if (s.winner === w) p.w++; p.ults += ults[w]!; p.casts += ults[w]!; p.hit += dealt[w]!; if (!ults[w]) p.none++; });
}
costs.sort((x, y) => x - y); first.sort((x, y) => x - y);
const r1 = (v: number): number => Math.round(v * 10) / 10;
console.log({ partidas: games, mediaMs: costs.reduce((x, y) => x + y, 0) / costs.length, p99Ms: costs[Math.floor(costs.length * 0.99)], maxSnapshot: bytes, duracaoMediaS: r1(len / games / 30), rodadas: r1(rounds / games), supremasPorPartida: r1(roundUlts / games), primeiraSupremaS: r1(first[Math.floor(first.length / 2)] ?? 0), partidasSemSuprema: games - first.length });
console.table(Object.fromEntries(Object.entries(per).map(([k, p]) => [k, { vitorias: `${Math.round((100 * p.w) / p.n)}%`, partidas: p.n, supremasPorPartida: r1(p.ults / p.n), semSuprema: `${Math.round((100 * p.none) / p.n)}%`, danoPorSuprema: r1(p.hit / Math.max(1, p.casts)) }])));
