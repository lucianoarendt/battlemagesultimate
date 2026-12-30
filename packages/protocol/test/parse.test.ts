import { describe, expect, it } from 'vitest';
import { BOONS, DUNGEONS } from '@bm/sim';
import { cleanCode, cleanName, isCode, parseClientMessage } from '../src/index.ts';

const p = (o: unknown) => parseClientMessage(JSON.stringify(o));
describe('protocolo', () => {
  it('aceita mensagens válidas', () => {
    expect(p({ t: 'hello', v: 1, name: ' Lu  ciano ' })).toEqual({ t: 'hello', v: 1, name: 'Lu ciano' });
    expect(p({ t: 'hello', v: 1, name: 'a', mage: 'amora' })).toMatchObject({ mage: 'amora' }); expect(p({ t: 'hello', v: 1, name: 'a', mage: 'constructor' })).toBeNull();
    expect(p({ t: 'pick', mage: 'roberson', ready: true })).toBeTruthy();
    expect(p({ t: 'map', map: 'sorteio' })).toBeTruthy();
    expect(p({ t: 'i', n: 10, b: 511, a: 1023, d: 640 })).toEqual({ t: 'i', n: 10, b: 511, a: 1023, d: 640 });
    expect(p({ t: 'again', want: 'revanche' })).toBeTruthy();
  });
  it('recusa lixo, tipos errados e valores fora da faixa', () => {
    for (const bad of [
      null, [], 5, {}, { t: 'x' }, { t: 'hello' }, { t: 'hello', v: 1, name: 'a', token: 'x'.repeat(65) },
      { t: 'pick', mage: 'constructor', ready: true }, { t: 'pick', mage: '__proto__', ready: true }, { t: 'pick', mage: 'roberson', ready: 1 },
      { t: 'map', map: 'toString' }, { t: 'i', n: 1, b: 1024, a: 0, d: 0 }, { t: 'i', n: 1, b: 0, a: 1024, d: 0 }, { t: 'i', n: 1.5, b: 0, a: 0, d: 0 },
      { t: 'i', n: -1, b: 0, a: 0, d: 0 }, { t: 'i', n: 1, b: 0, a: 0, d: 9999 }, { t: 'i', n: 1, b: null, a: 0, d: 0 }, { t: 'ping', c: 'x' }, { t: 'again', want: 'tudo' },
    ]) expect(p(bad), JSON.stringify(bad)).toBeNull();
    expect(parseClientMessage('{')).toBeNull();
    expect(parseClientMessage(new ArrayBuffer(4))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: 'hello', v: 1, name: 'x'.repeat(500) }))).toBeNull();
  });
  it('plano da história: limpa a fogueira e as melhorias, e recusa o que não cabe', () => {
    const rooms = DUNGEONS.floresta.rooms.map(() => 0), save = { x: 400, y: 400, known: [0], relics: ['alma_gemea', 'nada'], rooms, lit: [2, 9999], gone: [], frag: 3, uc: 500 };
    expect(p({ t: 'plan', dungeon: 'floresta', boons: { vida: 99, nada: 1 }, save })).toMatchObject({ boons: { vida: BOONS['vida']!.costs.length }, save: { relics: ['alma_gemea'], lit: [2], uc: 100 } });
    expect(p({ t: 'plan', dungeon: 'vulcao', boons: null, save: null })).toEqual({ t: 'plan', dungeon: 'vulcao', boons: {}, save: null });
    for (const bad of [{ dungeon: 'cripta', save: null }, { dungeon: 'toString', save: null }, { dungeon: 'floresta' }, { dungeon: 'floresta', save: { ...save, rooms: [2] } }, { dungeon: 'floresta', save: { ...save, x: 9e5 } }]) expect(p({ t: 'plan', boons: {}, ...bad }), JSON.stringify(bad)).toBeNull();
    expect(p({ t: 'busy', on: 1 })).toBeNull(); expect(p({ t: 'busy', on: true })).toBeTruthy();
  });
  it('não repassa campos extras', () => expect(p({ t: 'leave', hp: 999 })).toEqual({ t: 'leave' }));
  it('limpa nome e código', () => {
    expect(cleanName('\u202e\u0000  ')).toBe('Mago');
    expect([...cleanName('abcdefghijklmnopqrst')]).toHaveLength(14);
    expect(cleanCode(' ab-c23 ')).toBe('ABC23');
    expect(isCode('ABC23')).toBe(true); expect(isCode('ABCI0')).toBe(false); expect(isCode('ABC')).toBe(false);
  });
});
