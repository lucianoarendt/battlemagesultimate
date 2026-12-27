import { describe, expect, it } from 'vitest';
import type { ServerMessage } from '@bm/protocol';
import { Btn, TICK_RATE, canSwap } from '@bm/sim';
import { InputQueue } from '../src/input-queue.ts';
import { RateLimit } from '../src/rate-limit.ts';
import { GRACE_TICKS, Room, newRoom } from '../src/room.ts';

function setup() {
  const online = [false, false], out: ServerMessage[][] = [[], []];
  const st = { ticking: false, n: 0 };
  const room = new Room(newRoom('ABC23'), {
    send: (i, t) => { if (online[i]) out[i]!.push(JSON.parse(t) as ServerMessage); },
    close: (i) => { online[i] = false; },
    isOnline: (i) => online[i]!, save: () => undefined, setTicking: (on) => { st.ticking = on; },
    newToken: () => `tok${st.n++}`, randomInt: () => 0,
  });
  const enter = (name: string, token?: string) => {
    const slot = room.join({ t: 'hello', v: 1, name, ...(token ? { token } : {}) });
    if (slot !== null) { online[slot] = true; room.connected(slot); }
    return slot;
  };
  const drop = (i: 0 | 1) => { online[i] = false; room.disconnected(i); };
  const ticks = (n: number) => { for (let k = 0; k < n && st.ticking; k++) room.tick(); };
  const last = <T extends ServerMessage['t']>(i: 0 | 1, t: T) => out[i]!.filter((m): m is Extract<ServerMessage, { t: T }> => m.t === t).at(-1);
  const begin = () => {
    enter('A'); enter('B');
    room.handle(0, { t: 'pick', mage: 'necromante', ready: true });
    room.handle(1, { t: 'pick', mage: 'roberson', ready: true });
  };
  return { room, enter, drop, ticks, last, begin, st, out };
}

describe('sala', () => {
  it('dois entram, o terceiro não, e só começa com os dois prontos', () => {
    const r = setup();
    expect(r.enter('A')).toBe(0); expect(r.enter('B')).toBe(1); expect(r.enter('C')).toBeNull();
    r.room.handle(0, { t: 'pick', mage: 'ignara', ready: true }); expect(r.st.ticking).toBe(false);
    r.room.handle(1, { t: 'pick', mage: 'nivea', ready: true }); expect(r.st.ticking).toBe(true);
    expect(r.last(0, 'start')?.mages).toEqual(['ignara', 'nivea']);
  });
  it('quem para de mandar sinal para de andar, e volta a andar quando volta a falar', () => {
    const r = setup(); r.begin(); r.ticks(TICK_RATE * 4);
    const x = () => r.last(1, 's')!.s.mages[0].x, tick = () => r.last(1, 's')!.s.tick, say = () => r.room.handle(0, { t: 'i', n: tick() + 2, b: Btn.Right, a: 0, d: 100 });
    const x0 = x(); say(); r.ticks(TICK_RATE); expect(x()).toBeGreaterThan(x0 + 30);
    r.ticks(TICK_RATE * 2); const stopped = x(); r.ticks(TICK_RATE); expect(x()).toBe(stopped); // aba escondida: o navegador não desenha nem envia
    say(); r.ticks(TICK_RATE / 2); expect(x()).toBeGreaterThan(stopped);
  });
  it('só o anfitrião escolhe o mapa', () => {
    const r = setup(); r.enter('A'); r.enter('B');
    r.room.handle(1, { t: 'map', map: 'gelo' }); expect(r.room.rec.map).toBe('floresta');
    r.room.handle(0, { t: 'map', map: 'gelo' }); expect(r.room.rec.map).toBe('gelo');
  });
  it('queda com o tempo parado: a parada espera junto e termina depois da volta', () => {
    const r = setup(); r.enter('A'); r.enter('B'); r.room.handle(0, { t: 'pick', mage: 'cronos', ready: true }); r.room.handle(1, { t: 'pick', mage: 'roberson', ready: true });
    r.ticks(TICK_RATE * 4); const m = r.room['match']!; m.zones.push({ id: ++m.nid, s: 'midnight', o: 0, x: m.mages[1].x, y: m.mages[1].y, a: 0, t: 35 }); r.ticks(12);
    const left = m.halt!.t, token = r.last(1, 'welcome')!.token; expect(r.last(1, 's')!.s.halt).toBeDefined();
    r.drop(1); r.ticks(90); expect(m.halt!.t).toBe(left); expect(r.enter('B', token)).toBe(1); r.ticks(4); expect(r.last(1, 's')!.s.halt).toBeDefined();
    r.ticks(left); expect(m.halt).toBeUndefined(); expect(r.last(1, 's')!.s.mages[1].hp).toBeLessThan(100);
  });
  it('quem ainda não tem o Roberson já chega de Necromante, sem o outro ver uma troca', () => {
    const r = setup(); r.enter('A'); expect(r.room.join({ t: 'hello', v: 1, name: 'B', mage: 'necromante' })).toBe(1); expect(r.room['rec'].players[1]!.mage).toBe('necromante');
  });
  it('queda com a Miragem aberta: as cópias esperam, e a troca continua valendo na volta', () => {
    const r = setup(); r.enter('A'); r.enter('B'); r.room.handle(0, { t: 'pick', mage: 'cronos', ready: true }); r.room.handle(1, { t: 'pick', mage: 'roberson', ready: true });
    r.ticks(TICK_RATE * 4); const m = r.room['match']!, token = r.last(0, 'welcome')!.token; r.room.handle(0, { t: 'i', n: m.tick + 1, b: Btn.Skill1, a: 0, d: 200 }); r.ticks(6); r.room.handle(0, { t: 'i', n: m.tick + 1, b: 0, a: 0, d: 200 }); r.ticks(8);
    expect(canSwap(m, 0)).toBe(true); const was = JSON.stringify(m.sums); r.drop(0); r.ticks(90); expect(JSON.stringify(m.sums)).toBe(was); expect(r.enter('A', token)).toBe(0); r.ticks(3);
    const { x, y } = m.mages[0]; r.room.handle(0, { t: 'i', n: m.tick + 1, b: Btn.Skill1, a: 0, d: 200 }); r.ticks(3); expect(m.mages[0].sw).toBeUndefined(); expect(Math.hypot(m.mages[0].x - x, m.mages[0].y - y)).toBeGreaterThan(20);
  });
  it('queda pausa, volta com o token retoma', () => {
    const r = setup(); r.begin(); r.ticks(120);
    const token = r.last(1, 'welcome')!.token;
    r.drop(1); expect(r.last(0, 'pause')?.slot).toBe(1);
    const t = r.last(0, 's')!.s.tick; r.ticks(60);
    expect(r.last(0, 's')!.s.tick).toBe(t);
    expect(r.enter('intruso')).toBeNull();
    expect(r.enter('B', token)).toBe(1); expect(r.last(0, 'resume')).toBeTruthy();
    r.ticks(10); expect(r.last(1, 's')!.s.tick).toBeGreaterThan(t);
  });
  it('quem não volta perde; quem saiu também', () => {
    const r = setup(); r.begin(); r.ticks(100); r.drop(0); r.ticks(GRACE_TICKS + 1);
    expect(r.last(1, 'over')).toEqual({ t: 'over', winner: 1, reason: 'abandono' }); expect(r.st.ticking).toBe(false);
    const q = setup(); q.begin(); q.ticks(100); q.room.handle(1, { t: 'leave' });
    expect(q.last(0, 'over')?.winner).toBe(0);
  });
  it('sem ninguém, o relógio para', () => { const r = setup(); r.begin(); r.ticks(50); r.drop(0); r.drop(1); expect(r.st.ticking).toBe(false); });
  it('revanche recomeça sem recriar a sala; "sala" volta à escolha', () => {
    const r = setup(); r.begin(); r.ticks(100); r.drop(0); r.ticks(GRACE_TICKS + 1);
    r.enter('A', r.last(0, 'welcome')!.token);
    r.room.handle(0, { t: 'again', want: 'revanche' }); expect(r.st.ticking).toBe(false);
    r.room.handle(1, { t: 'again', want: 'revanche' }); expect(r.st.ticking).toBe(true);
    expect(r.last(0, 's')!.s.score).toEqual([0, 0]);
    r.drop(0); r.ticks(GRACE_TICKS + 1); r.room.handle(1, { t: 'again', want: 'sala' }); expect(r.last(1, 'lobby')?.phase).toBe('lobby');
  });
  it('entradas movem o mago; a posição de quem está escondido não é enviada', () => {
    const r = setup(); r.begin(); r.ticks(95);
    const x = r.last(0, 's')!.s.mages[0].x;
    r.room.handle(0, { t: 'i', n: 97, b: Btn.Right, a: 0, d: 10 }); r.ticks(TICK_RATE);
    expect(r.last(0, 's')!.s.mages[0].x).toBeGreaterThan(x + 100);
  });
});

describe('proteções', () => {
  it('toque rápido não se perde quando duas entradas caem no mesmo tick', () => {
    const q = new InputQueue(); q.push(5, { b: 16, a: 1, d: 1 }, 9); q.push(6, { b: 0, a: 2, d: 1 }, 9);
    expect(q.take(10)).toEqual({ b: 16, a: 2, d: 1 }); expect(q.take(11)).toEqual({ b: 0, a: 2, d: 1 }); expect(q.lead).toBe(-3);
  });
  it('entrada do futuro distante é limitada', () => { const q = new InputQueue(); q.push(99999, { b: 1, a: 0, d: 0 }, 0); expect(q.take(20).b).toBe(1); });
  it('limite de taxa descarta e depois expulsa', () => {
    const l = new RateLimit(0); const r = Array.from({ length: 500 }, () => l.take(1));
    expect(r.slice(0, 90).every((v) => v === 'ok')).toBe(true); expect(r[95]).toBe('drop'); expect(r.at(-1)).toBe('kick');
  });
});
