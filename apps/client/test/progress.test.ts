import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BOONS, DUNGEONS } from '@bm/sim';
import { PLAN, blank, buyBoon, fromCode, sane, toCode } from '../src/story/progress.ts';

const save = { x: 900, y: 700, known: [0, 1], relics: ['alma_gemea'], rooms: DUNGEONS.cripta.rooms.map((_, i) => (i < 3 ? 2 : 0)), lit: [], frag: 9 };
const some = { ...blank(), done: [1], frag: 12, boons: { [Object.keys(BOONS)[0]!]: 1 } };

describe('progresso da história', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });
  it('o código leva capítulos, fragmentos e melhorias para outro navegador', () => {
    expect(fromCode(` ${toCode(some)}\n`)).toEqual(some);
  });
  it('código cortado, trocado ou de outro jogo é recusado', () => {
    const c = toCode(some);
    for (const bad of [c.slice(0, -2), c.replace('BM1-', 'BM2-'), `${c.slice(0, 12)}${c[12] === 'a' ? 'b' : 'a'}${c.slice(13)}`, '', 'oi']) expect(fromCode(bad), bad).toBeNull();
  });
  it('dados estranhos viram um progresso que o jogo entende', () => {
    for (const junk of [null, 3, 'x', [], { done: 'tudo', frag: -5, boons: { nada: 9 }, seen: 4, run: { dungeon: 'lua' } }]) expect(sane(junk)).toEqual(blank());
    const p = sane({ done: [1, 1, 99, 2.5], frag: 1e12, boons: Object.fromEntries(Object.keys(BOONS).map((k) => [k, 50])) });
    expect(p.done).toEqual([1]); expect(p.frag).toBe(9999);
    for (const b of Object.values(BOONS)) expect(p.boons[b.id]).toBe(b.costs.length);
  });
  it('a tentativa guardada só volta se couber na dungeon', () => {
    expect(sane({ run: { plan: PLAN, dungeon: 'cripta', save } }).run?.save.x).toBe(900);
    expect(sane({ run: { plan: PLAN, dungeon: 'cripta', save: { ...save, rooms: [2] } } }).run).toBeNull();
  });
  it('melhoria cobra o preço do nível e para no último', () => {
    const b = Object.values(BOONS)[0]!; let p = { ...blank(), frag: b.costs.reduce((x, y) => x + y, 0) };
    expect(buyBoon({ ...blank(), frag: b.costs[0]! - 1 }, b.id)).toBeNull();
    for (let i = 0; i < b.costs.length; i++) p = buyBoon(p, b.id)!;
    expect(p.frag).toBe(0); expect(buyBoon({ ...p, frag: 999 }, b.id)).toBeNull();
  });
});
