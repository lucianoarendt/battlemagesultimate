// Mede a barra da suprema em lutas entre bots. Uso: npx tsx tools/barra.ts [partidas] [normal|dificil] [pasta do sim] [ajustes de ULT em JSON]
//   Ex.: npx tsx tools/barra.ts 1050 dificil packages/sim/src '{"dealt":0.5,"taken":0.25}'
import { fork } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type * as Sim from '../packages/sim/src/index.ts';

const [, , n = '1050', level = 'dificil', dir = 'packages/sim/src', tweak = '{}', part = ''] = process.argv, PARTS = 4;
interface Tally {
  jogos: number; rodadas: number; ticks: number; supremas: number; duas: number; primeira: number[]; atras: number; frente: number; igual: number;
  perdeuPrimeira: number; atras30: number; resposta: number; rendeu: number[]; venceu: Record<string, [number, number]>; arena: Record<string, [number, number]>;
}
const zero = (): Tally => ({ jogos: 0, rodadas: 0, ticks: 0, supremas: 0, duas: 0, primeira: [], atras: 0, frente: 0, igual: 0, perdeuPrimeira: 0, atras30: 0, resposta: 0, rendeu: [], venceu: {}, arena: {} });

async function play(k: number): Promise<Tally> {
  const sim = await import(pathToFileURL(resolve(dir, 'index.ts')).href) as typeof Sim, T = zero(); Object.assign(sim.ULT, JSON.parse(tweak));
  const { MAGE_IDS, MAP_IDS } = sim, N = MAGE_IDS.length;
  for (let i = k; i < Number(n); i += PARTS) {
    const a = MAGE_IDS[i % N]!, b = MAGE_IDS[(i + 1 + (Math.floor(i / N) % (N - 1))) % N]!, s = sim.createMatch({ map: MAP_IDS[Math.floor(i / 2) % 4]!, mages: [a, b], seed: i * 77 + 5 });
    const bots = [sim.createBot(i, level as Sim.BotLevel), sim.createBot(i + 9, level as Sim.BotLevel)] as const, last = [-1e9, -1e9]; let seen = false, fought = 0, inRound = [0, 0], low = [0, 0], double = false, lost = -1, watch: { by: 0 | 1; uc: number; hp: number; t: number }[] = [];
    while (s.phase !== 'matchEnd') {
      const was = s.phase, ev = sim.step(s, [sim.botInput(bots[0], s, 0), sim.botInput(bots[1], s, 1)]);
      if (s.phase === 'fight') { fought++; T.ticks++; const d = s.mages[0].hp - s.mages[1].hp; low[0] = Math.max(low[0]!, -d); low[1] = Math.max(low[1]!, d); }
      for (const e of ev) if (e.k === 'cast' && e.slot === 4) {
        const me = e.m as 0 | 1, foe = me ? 0 : 1, d = s.mages[me].hp - s.mages[foe].hp; T.supremas++; if (++inRound[me]! === 2) double = true;
        if (!seen) { seen = true; T.primeira.push(fought / 30); if (Math.abs(d) < 5) T.igual++; else if (d < 0) T.atras++; else T.frente++; }
        if (fought - last[foe]! < 300) T.resposta++; last[me] = fought; watch.push({ by: foe, uc: s.mages[foe].uc, hp: s.mages[foe].hp, t: fought });
      }
      watch = watch.filter((w) => { if (fought - w.t < 240 && s.phase === 'fight') return true; if (s.phase === 'fight' && s.mages[w.by].uc >= w.uc) T.rendeu.push(s.mages[w.by].uc - w.uc); return false; });
      if (was === 'fight' && s.phase === 'roundEnd') { T.rodadas++; const w = s.winner; if (w >= 0) { if (lost < 0) lost = 1 - w; if (low[w]! >= 30) T.atras30++; } inRound = [0, 0]; low = [0, 0]; }
    }
    T.jogos++; if (double) T.duas++; if (s.winner === lost) T.perdeuPrimeira++;
    [a, b].forEach((id, w) => { for (const p of [(T.venceu[id] ??= [0, 0]), (T.arena[`${s.map} ${id}`] ??= [0, 0])]) { p[1]++; if (s.winner === w) p[0]++; } });
  }
  return T;
}
if (part) { const t = await play(Number(part)); process.send!(t, () => process.exit(0)); } else {
  const all = await Promise.all(Array.from({ length: PARTS }, (_, k) => new Promise<Tally>((ok, no) => { const p = fork(process.argv[1]!, [n, level, dir, tweak, String(k)], { execArgv: process.execArgv }); p.once('message', (m) => ok(m as Tally)); p.once('error', no); p.once('exit', (c) => { if (c) no(new Error(`parte ${k} saiu com ${c}`)); }); })));
  const T = all.reduce((x, y) => { for (const k of ['jogos', 'rodadas', 'ticks', 'supremas', 'duas', 'atras', 'frente', 'igual', 'perdeuPrimeira', 'atras30', 'resposta'] as const) x[k] += y[k]; x.primeira.push(...y.primeira); x.rendeu.push(...y.rendeu); for (const k of ['venceu', 'arena'] as const) for (const [id, [w, g]] of Object.entries(y[k])) { const p = (x[k][id] ??= [0, 0]); p[0] += w; p[1] += g; } return x; }, zero());
  const pct = (v: number, of: number): string => `${((100 * v) / of).toFixed(1)}%`, mid = (l: number[]): number => Math.round((l.sort((x, y) => x - y)[Math.floor(l.length / 2)] ?? 0) * 10) / 10;
  console.log(JSON.stringify({ nivel: level, partidas: T.jogos, supremasPorPartida: +(T.supremas / T.jogos).toFixed(2), partidasComDuasNaRodada: pct(T.duas, T.jogos), rodadaS: +(T.ticks / T.rodadas / 30).toFixed(1), primeiraSupremaS: mid(T.primeira), primeiraDeQuemEstaAtras: pct(T.atras, T.primeira.length), primeiraDeQuemEstaNaFrente: pct(T.frente, T.primeira.length), venceuTendoPerdidoAPrimeiraRodada: pct(T.perdeuPrimeira, T.jogos), rodadasViradasDe30: pct(T.atras30, T.rodadas), respondidasEm10s: pct(T.resposta, T.supremas), cargaDoRivalEm8s: mid(T.rendeu), vitorias: Object.fromEntries(Object.entries(T.venceu).map(([id, [w, g]]) => [id, pct(w, g)])) }));
  const maps = [...new Set(Object.keys(T.arena).map((k) => k.split(' ')[0]!))];
  console.table(Object.fromEntries(Object.keys(T.venceu).map((id) => [id, Object.fromEntries(maps.map((m) => [m, pct(...T.arena[`${m} ${id}`]!)]))])));
}
