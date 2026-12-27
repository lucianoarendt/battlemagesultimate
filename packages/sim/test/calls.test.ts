import { describe, expect, it } from 'vitest';
import { type DungeonId, FOES, type MatchState, createDungeon } from '../src/index.ts';
import { run } from './helpers.ts';

const idle = (): [{ b: number; a: number; d: number }, { b: number; a: number; d: number }] => [{ b: 0, a: 0, d: 0 }, { b: 0, a: 0, d: 0 }];
/** Um inimigo sozinho, a ponto de soltar o golpe `act`. */
function alone(kind: string, act: number): MatchState {
  const s = createDungeon({ dungeon: 'cripta' as DungeonId, seed: 3 }), m = s.mages[0];
  s.sums = [{ id: 900, o: 2, s: kind, x: m.x + 60, y: m.y, hp: FOES[kind]!.hp, t: 9999, f: 0, cd: 0, e: { rise: 0, inv: 0, act, wind: 2, after: 0, rest: 0, phase: 1, kx: 0, ky: 0, st: [], hurt: -99, go: false } }];
  return s;
}

describe('reforços', () => {
  const callers = Object.values(FOES).flatMap((f) => f.attacks.flatMap((a, i) => (a.calls ? [{ id: f.id, i, calls: a.calls }] : [])));
  it.each(callers)('$id chama e eles ficam na sala', ({ id, i, calls }) => { const s = alone(id, i); run(s, 6, idle); expect(s.sums.filter((x) => x.s === calls.foe && x.id !== 900)).toHaveLength(calls.count); });
  it('a escória que cai fria se parte em lascas', () => { const s = alone('escoria', -1); s.sums[0]!.hp = 0; run(s, 2, idle); expect(s.sums.map((x) => x.s)).toEqual([FOES['escoria']!.splits, FOES['escoria']!.splits]); });
});
