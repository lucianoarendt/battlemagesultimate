import type { ClientMessage } from '@bm/protocol';
import { Btn, type Input, type MatchState, NO_INPUT, createMatch, step } from '@bm/sim';
import { describe, expect, it } from 'vitest';
import { OnlineSession } from '../src/game/online-session.ts';

const MS = 1000 / 30;
type Packet = { at: number; run: () => void };

/** Servidor de mentira com `lag` ms em cada sentido e variação de até `jitter`. */
function world(lag: number, jitter: number, source: (t: number) => Input) {
  const srv: MatchState = createMatch({ map: 'floresta', mages: ['necromante', 'roberson'], seed: 7 });
  while (srv.phase !== 'fight') step(srv, [NO_INPUT, NO_INPUT]);
  let now = 0, sent = 0, late = 0, lead = 0, held: Input = { ...NO_INPUT }, seq = 0;
  const wire: Packet[] = [], inputs = new Map<number, Input>();
  // Entrega em ordem, como o WebSocket.
  const last = { up: 0, down: 0 };
  const post = (dir: 'up' | 'down', run: () => void): void => { const at = Math.max(last[dir], now + lag + ((seq++ * 7919) % 100) / 100 * jitter); last[dir] = at; wire.push({ at, run }); };
  const ses = new OnlineSession(['a', 'b'], 0, () => source(now), (m: ClientMessage) => {
    if (m.t !== 'i') return;
    sent++;
    post('up', () => { lead = m.n - srv.tick - 1; if (lead < 0) late++; inputs.set(Math.max(m.n, srv.tick + 1), { b: m.b, a: m.a, d: m.d }); });
  });
  ses.rtt = lag * 2 + jitter;
  const run = (ms: number, each?: () => void): void => {
    for (const end = now + ms; now < end; now += MS / 2) {
      for (const p of wire.filter((w) => w.at <= now)) { wire.splice(wire.indexOf(p), 1); p.run(); }
      while (srv.tick * MS < now + 90 * MS) {
        held = inputs.get(srv.tick + 1) ?? held;
        const ev = step(srv, [held, NO_INPUT]);
        if (srv.tick % 2 === 0) { const s = structuredClone(srv), l = lead; post('down', () => ses.onSnapshot(s, ev, l, now)); }
      }
      ses.frame(now); each?.();
    }
  };
  return { srv, ses, run, stats: () => ({ sent, late }), me: () => ses.frame(now)!.s.mages[0] };
}
const go = (b: number): Input => ({ b, a: 0, d: 200 });

describe('partida online no cliente', () => {
  it('o próprio mago responde antes de o servidor confirmar', () => {
    let press = false;
    const w = world(100, 0, () => go(press ? Btn.Right : 0));
    w.run(1500);
    const x0 = w.me().x, s0 = w.srv.mages[0].x;
    press = true; w.run(90);
    expect(w.me().x).toBeGreaterThan(x0 + 3);
    expect(w.srv.mages[0].x).toBe(s0);
  });

  it.each([[20, 0], [80, 25], [150, 40]])('com %i ms e variação de %i ms, acaba onde o servidor diz e sem tranco', (lag, jitter) => {
    const w = world(lag, jitter, (t) => go(t > 5000 ? 0 : t % 1400 < 700 ? Btn.Right | Btn.Up : Btn.Down | Btn.Right));
    let prev = null as { x: number; y: number } | null, jump = 0;
    w.run(1200);
    w.run(4200, () => { const m = w.me(); if (prev) jump = Math.max(jump, Math.hypot(m.x - prev.x, m.y - prev.y)); prev = { x: m.x, y: m.y }; });
    w.run(1500);
    expect(Math.hypot(w.me().x - w.srv.mages[0].x, w.me().y - w.srv.mages[0].y)).toBeLessThan(1);
    expect(jump).toBeLessThan(12); // meio tick andando são uns 3 px
  });

  it('parado, quase não fala; e nunca passa do limite do servidor', () => {
    const idle = world(40, 0, () => go(0)); idle.run(6000);
    expect(idle.stats().sent).toBeLessThan(6 * 4);
    const wild = world(40, 0, (t) => ({ b: Math.floor(t / 50) % 2 ? Btn.Left : Btn.Right, a: Math.floor(t) % 256, d: 100 })); wild.run(6000);
    expect(wild.stats().sent).toBeLessThan(6 * 40);
  });
});
