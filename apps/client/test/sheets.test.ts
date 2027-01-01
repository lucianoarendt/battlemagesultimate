import { describe, expect, it } from 'vitest';
import { Sheets } from '../src/render/sheets.ts';

const tick = (ms = 0): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
describe('folhas que entram e saem da memória', () => {
  it('baixa no primeiro uso, e uma vez só', async () => {
    const asked: string[] = [], s = new Sheets(async (n) => { asked.push(n); return n; });
    expect(s.get('a')).toBeNull(); expect(s.get('a')).toBeNull(); await tick(); expect(s.get('a')).toBe('a'); expect(asked).toEqual(['a']);
  });
  it('fica só com as pedidas; a que saiu volta se alguém precisar', async () => {
    const asked: string[] = [], s = new Sheets(async (n) => { asked.push(n); return n; }); await s.ready(['a', 'b']);
    s.keep(['b']); expect(s.has(['b'])).toBe(true); expect(s.has(['a'])).toBe(false); await s.ready(['a']); expect(asked).toEqual(['a', 'b', 'a']);
  });
  it('a que foi solta antes de chegar não volta sozinha', async () => {
    const s = new Sheets(async (n) => { await tick(5); return n; }); s.get('a'); s.keep([]); await tick(15); expect(s.some('a')).toEqual([]);
  });
  it('quem esperava desiste quando a pessoa vai para outro lugar', async () => {
    const s = new Sheets<string>(() => new Promise(() => undefined)), wait = s.ready(['a']); s.keep([]); expect(await wait).toBe(false);
  });
  it('tenta de novo quando falha', async () => {
    let n = 0; const s = new Sheets(async (x) => { if (!n++) throw new Error('rede'); return x; }); expect(await s.ready(['a'])).toBe(true); expect(n).toBe(2);
  });
});
