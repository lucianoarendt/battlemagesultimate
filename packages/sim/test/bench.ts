// Custo do tick contra o limite de CPU do plano grátis. Uso: npx tsx packages/sim/test/bench.ts
import { MAGE_IDS, MAP_IDS, botInput, createBot, createMatch, step } from '../src/index.ts';
const costs: number[] = []; const wins: Record<string, [number, number]> = {}; let len = 0, games = 0, bytes = 0;
const N = MAGE_IDS.length;
for (let i = 0; i < N * 150; i++) {
  const a = MAGE_IDS[i % N]!, b = MAGE_IDS[(i + 1 + (Math.floor(i / N) % (N - 1))) % N]!;
  const s = createMatch({ map: MAP_IDS[Math.floor(i / 2) % 4]!, mages: [a, b], seed: i * 77 });
  const bots = [createBot(i, 'dificil'), createBot(i + 9, 'dificil')] as const;
  while (s.phase !== 'matchEnd') {
    const inp = [botInput(bots[0], s, 0), botInput(bots[1], s, 1)] as const;
    const t = performance.now(); step(s, inp); costs.push(performance.now() - t);
    len++; if (s.tick % 200 === 0) bytes = Math.max(bytes, JSON.stringify(s).length);
  }
  games++; for (const [k, w] of [[a, 0], [b, 1]] as const) { (wins[k] ??= [0, 0])[1]++; if (s.winner === w) wins[k]![0]++; }
}
costs.sort((x, y) => x - y);
console.log({ mediaMs: costs.reduce((x, y) => x + y, 0) / costs.length, p99Ms: costs[Math.floor(costs.length * 0.99)], maxSnapshot: bytes, duracaoMediaS: len / games / 30 });
console.log(Object.fromEntries(Object.entries(wins).map(([k, [w, n]]) => [k, `${Math.round((100 * w) / n)}% de ${n}`])));
