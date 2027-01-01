import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BOONS, CARRY, DUNGEONS } from '@bm/sim';
import { PLAN, blank, buyBoon, fromCode, packed, sane, shelfThere, toCode, toggleCarry } from '../src/story/progress.ts';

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
  it('a estante do Tales só existe depois do final', () => { expect(shelfThere(blank(), 7)).toBe(true); expect(shelfThere({ ...blank(), done: [1, 2, 3, 4, 5, 6, 7] }, 8)).toBe(false); expect(shelfThere({ ...blank(), done: [8] }, 8)).toBe(true); });
  it('cada estante só vende depois do capítulo dela', () => {
    const rich = { ...blank(), frag: 999 };
    for (const b of Object.values(BOONS)) {
      expect(!!buyBoon(rich, b.id), b.id).toBe(b.shelf === 0);
      expect(buyBoon({ ...rich, done: [b.shelf || 1] }, b.id)?.boons[b.id], b.id).toBe(1);
    }
  });
  it('na viagem cabem três livros, e só os levados valem', () => {
    const own = Object.values(BOONS).filter((b) => b.shelf > 0).slice(0, CARRY + 1).map((b) => b.id); let p = { ...blank(), done: [1, 2, 3, 4, 5], frag: 999, boons: { vida: 2 } as Record<string, number> };
    for (const id of own) p = buyBoon(p, id)!;
    expect(p.carry).toEqual(own.slice(0, CARRY)); expect(toggleCarry(p, own[CARRY]!)).toBeNull(); expect(toggleCarry(p, 'vida')).toBeNull();
    expect(Object.keys(packed(p)).sort()).toEqual(['vida', ...own.slice(0, CARRY)].sort());
    const q = toggleCarry(toggleCarry(p, own[0]!)!, own[CARRY]!)!; expect(q.carry).toEqual(own.slice(1)); expect(fromCode(toCode(q))?.carry).toEqual(q.carry);
    expect(sane({ ...p, carry: [...own, 'vida', 'nada', 7] }).carry).toEqual(own.slice(0, CARRY));
  });
  it('quem já jogava antes das estantes não perde nada', () => {
    const old = { done: [1, 2, 3, 4, 5], frag: 760, boons: { vida: 3, poder: 3, mana: 3, sombra: 3 }, seen: ['x'], run: null };
    expect(sane(old)).toEqual({ ...old, carry: [] });
  });
});
