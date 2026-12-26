import { describe, expect, it } from 'vitest';
import { type Limiter, allowed } from '../src/guard.ts';

const upTo = (max: number): Limiter => {
  const used = new Map<string, number>();
  return { limit: ({ key }) => { const n = (used.get(key) ?? 0) + 1; used.set(key, n); return Promise.resolve({ success: n <= max }); } };
};
const from = (ip: string): Request => new Request('http://jogo.test', { headers: { 'cf-connecting-ip': ip } });

describe('limite por endereço', () => {
  it('criar sala e entrar na fila dividem a mesma conta', async () => {
    const env = { CREATE_LIMIT: upTo(2), CONNECT_LIMIT: upTo(9) };
    expect(await allowed(env, from('1'), '/api/rooms')).toBe(true);
    expect(await allowed(env, from('1'), '/api/quick')).toBe(true);
    expect(await allowed(env, from('1'), '/api/rooms')).toBe(false);
  });
  it('um endereço no limite não atrapalha outro, nem quem só entra numa sala', async () => {
    const env = { CREATE_LIMIT: upTo(0), CONNECT_LIMIT: upTo(1) };
    expect(await allowed(env, from('1'), '/api/room/ABC23')).toBe(true);
    expect(await allowed(env, from('1'), '/api/room/ABC23')).toBe(false);
    expect(await allowed(env, from('2'), '/api/room/ABC23')).toBe(true);
    expect(await allowed(env, from('1'), '/api/health')).toBe(true);
  });
});
