import type { ClientMessage } from '@bm/protocol';
import { Btn, type Input, MAPS, type MatchState, NO_INPUT, TILE, canSwap, createMatch, doublesOf, liquidAt, step } from '@bm/sim';
import { describe, expect, it } from 'vitest';
import { OnlineSession } from '../src/game/online-session.ts';

const MS = 1000 / 30;
type Packet = { at: number; run: () => void };

/** Servidor de mentira com `lag` ms em cada sentido e variação de até `jitter`. */
function world(lag: number, jitter: number, source: (t: number) => Input, own?: { srv: MatchState; me: 0 | 1; his?: (tick: number) => Input }) {
  const me = own?.me ?? 0, srv: MatchState = own?.srv ?? createMatch({ map: 'floresta', mages: ['necromante', 'roberson'], seed: 7 });
  while (srv.phase !== 'fight') step(srv, [NO_INPUT, NO_INPUT]);
  let now = 0, sent = 0, late = 0, lead = 0, held: Input = { ...NO_INPUT }, seq = 0;
  const wire: Packet[] = [], inputs = new Map<number, Input>();
  // Entrega em ordem, como o WebSocket.
  const last = { up: 0, down: 0 };
  const post = (dir: 'up' | 'down', run: () => void): void => { const at = Math.max(last[dir], now + lag + ((seq++ * 7919) % 100) / 100 * jitter); last[dir] = at; wire.push({ at, run }); };
  const ses = new OnlineSession(['a', 'b'], me, () => source(now), (m: ClientMessage) => {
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
        const ev = step(srv, own?.his ? (me === 0 ? [held, own.his(srv.tick)] : [own.his(srv.tick), held]) : me === 0 ? [held, NO_INPUT] : [srv.mages[0].uc >= 100 ? { b: Btn.Ult, a: 0, d: 130 } : NO_INPUT, held]);
        if (srv.tick % 2 === 0) { const s = structuredClone(srv), l = lead; post('down', () => ses.onSnapshot(s, ev, l, now)); }
      }
      ses.frame(now); each?.();
    }
  };
  return { srv, ses, run, stats: () => ({ sent, late }), me: () => ses.frame(now)!.s.mages[me], frame: () => ses.frame(now)! };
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

  it.each([[20, 0], [90, 25], [150, 40]])('com %i ms e variação de %i ms, a barca entra e sai da lava sem tranco e sem se ferir', (lag, jitter) => {
    const map = MAPS.vulcao, at = map.terrain.indexOf('lava', map.cols * 10), srv = createMatch({ map: 'vulcao', mages: ['roberson', 'nivea'], seed: 7 }); while (srv.phase !== 'fight') step(srv, [NO_INPUT, NO_INPUT]);
    Object.assign(srv.mages[0], { x: (at % map.cols) * TILE - 60, y: Math.floor(at / map.cols) * TILE + 16 }); Object.assign(srv.mages[1], { x: 80, y: 720 });
    const w = world(lag, jitter, (t) => go(t > 4600 ? 0 : t % 2000 < 1000 ? Btn.Right : Btn.Left), { srv, me: 0 }); let prev = null as { x: number; y: number } | null, jump = 0, wet = 0;
    w.run(600); w.run(4000, () => { const m = w.me(); if (prev) jump = Math.max(jump, Math.hypot(m.x - prev.x, m.y - prev.y)); prev = { x: m.x, y: m.y }; if (liquidAt(srv, map, m.x, m.y)) wet++; }); w.run(1500);
    expect(wet).toBeGreaterThan(40); expect(jump).toBeLessThan(12); expect(srv.mages[0].hp).toBe(100); expect(Math.hypot(w.me().x - srv.mages[0].x, w.me().y - srv.mages[0].y)).toBeLessThan(1);
  });

  it('parado, quase não fala; e nunca passa do limite do servidor', () => {
    const idle = world(40, 0, () => go(0)); idle.run(6000);
    expect(idle.stats().sent).toBeLessThan(6 * 4);
    const wild = world(40, 0, (t) => ({ b: Math.floor(t / 50) % 2 ? Btn.Left : Btn.Right, a: Math.floor(t) % 256, d: 100 })); wild.run(6000);
    expect(wild.stats().sent).toBeLessThan(6 * 40);
  });
});

describe('tempo parado pela rede', () => {
  /** Suprema da Crona de verdade: um lado conjura no primeiro tick, e o outro é pego pela badalada. */
  const duel = (me: 0 | 1, lag: number, jitter: number, walk: number) => {
    const srv = createMatch({ map: 'floresta', mages: ['cronos', 'roberson'], seed: 7 }); while (srv.phase !== 'fight') step(srv, [NO_INPUT, NO_INPUT]);
    Object.assign(srv.mages[0], { x: 430, y: 400, uc: 100 }); Object.assign(srv.mages[1], { x: 560, y: 400 });
    const w = world(lag, jitter, (t) => (me === 0 ? go(t < 900 ? Btn.Ult : t % 600 < 300 ? Btn.Left : Btn.Right) : go(t > 7600 ? 0 : t % 500 < 250 ? walk : walk === Btn.Up ? Btn.Down : 0)), { srv, me }); return w;
  };
  it.each([[20, 0], [90, 25], [160, 50]])('com %i ms e variação de %i ms, quem parou não treme e volta sem salto', (lag, jitter) => {
    const w = duel(1, lag, jitter, Btn.Up); let still = 0, drift = 0, jump = 0, seen = false, prev = null as { x: number; y: number } | null;
    w.run(400); w.run(8000, () => {
      const m = w.me(), frozen = !!w.frame().s.halt, d = prev ? Math.hypot(m.x - prev.x, m.y - prev.y) : 0; prev = { x: m.x, y: m.y };
      if (frozen && !w.frame().s.mages[1].dead) { still++; if (still > 24) drift = Math.max(drift, d); } if (frozen) seen = true; if (seen) jump = Math.max(jump, d);
    });
    expect(seen).toBe(true); expect(still).toBeGreaterThan(100); expect(drift).toBeLessThan(0.3); expect(jump).toBeLessThan(12);
    expect(Math.hypot(w.me().x - w.srv.mages[1].x, w.me().y - w.srv.mages[1].y)).toBeLessThan(6);
  });
  it('para a Crona, o tempo só para na tela quando o servidor confirma, e ela não dá tranco', () => {
    const w = duel(0, 90, 25, 0); let jump = 0, seen = false, prev = null as { x: number; y: number } | null;
    w.run(400); w.run(8000, () => { const m = w.me(); if (prev) jump = Math.max(jump, Math.hypot(m.x - prev.x, m.y - prev.y)); prev = { x: m.x, y: m.y }; if (w.frame().s.halt) { seen = true; expect(w.ses.authoritative!.halt).toBeDefined(); } });
    expect(seen).toBe(true); expect(jump).toBeLessThan(12);
  });
});

describe('Miragem pela rede', () => {
  const field = (): MatchState => { const s = createMatch({ map: 'floresta', mages: ['cronos', 'roberson'], seed: 7 }); while (s.phase !== 'fight') step(s, [NO_INPUT, NO_INPUT]); Object.assign(s.mages[0], { x: 430, y: 400 }); Object.assign(s.mages[1], { x: 700, y: 400 }); return s; };
  type P = { x: number; y: number };
  const gap = (a: P[], b: P[]): number => Math.max(...a.map((p) => Math.min(...b.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))));
  it.each([[20, 0], [90, 25], [160, 50]])('com %i ms e variação de %i ms, o rival vê três iguais andando, sem ninguém sumir na troca', (lag, jitter) => {
    const srv = field(), t0 = srv.tick, w = world(lag, jitter, () => go(0), { srv, me: 1, his: (k) => ({ b: k - t0 === 20 || k - t0 === 75 ? Btn.Skill1 : k - t0 > 45 && k % 40 < 20 ? Btn.Up : Btn.Down, a: 0, d: 270 }) });
    let prev: P[] | null = null, worst = 0, swaps = 0, seen = 0, foe: P | null = null; w.run(500);
    w.run(4300, () => {
      const { s } = w.frame(), m = s.mages[0], all = doublesOf(s, 0), now = all.length === 2 && !m.ghost ? [m, ...all].map(({ x, y }) => ({ x, y })) : null;
      if (now && prev) { seen++; worst = Math.max(worst, gap(now, prev), gap(prev, now)); if (foe && Math.hypot(m.x - foe.x, m.y - foe.y) > 25) swaps++; }
      prev = now; foe = now && { x: m.x, y: m.y };
    });
    expect(seen).toBeGreaterThan(60); expect(swaps).toBe(1); expect(worst).toBeLessThan(16);
  });
  it.each([[20, 0], [160, 50]])('com %i ms e variação de %i ms, ela troca na hora e não volta atrás', (lag, jitter) => {
    let press = 0; const srv = field(), w = world(lag, jitter, () => ({ b: press, a: 0, d: 270 }), { srv, me: 0, his: () => NO_INPUT });
    w.run(500); press = Btn.Skill1; w.run(120); press = 0; w.run(1500); expect(canSwap(w.frame().s, 0)).toBe(true);
    const was = w.me(); press = Btn.Skill1; w.run(70); const now = w.me(); expect(Math.hypot(now.x - was.x, now.y - was.y)).toBeGreaterThan(25); press = 0;
    let far = 0; w.run(900, () => { const m = w.me(); far = Math.max(far, Math.hypot(m.x - now.x, m.y - now.y)); }); expect(far).toBeLessThan(14); expect(Math.hypot(w.me().x - srv.mages[0].x, w.me().y - srv.mages[0].y)).toBeLessThan(2);
  });
});
