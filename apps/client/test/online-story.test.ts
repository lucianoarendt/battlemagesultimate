import type { ClientMessage, ObjPatch } from '@bm/protocol';
import { Btn, DUNGEONS, type DungeonId, type Input, MAPS, type MatchState, NO_INPUT, StoryBtn, type StorySave, TILE, createDungeon, dungeonMap, step } from '@bm/sim';
import { describe, expect, it } from 'vitest';
import { OnlineStorySession } from '../src/game/online-story.ts';

const MS = 1000 / 30;
const save = (d: DungeonId, col: number, row: number, till: string): StorySave => {
  const { rooms } = DUNGEONS[d], n = rooms.findIndex((r) => r.id === till), pick = (...k: string[]): number[] => MAPS[dungeonMap(d)].objects.flatMap((o, i) => (k.includes(o.k) ? [i] : []));
  return { x: (col + 0.5) * TILE, y: (row + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: rooms.map((_, i) => (i < n ? 2 : 0)), lit: pick('fire'), gone: pick('cage', 'letter', 'sprout'), frag: 0, uc: 0, duo: true };
};
/** Servidor de mentira, com `lag` ms em cada sentido. `other` são os comandos da outra pessoa; sem ela, a IA conduz. */
function world(lag: number, seat: 0 | 1, source: (t: number) => Input, o: { srv: MatchState; other?: Input }) {
  const { srv } = o, wire: { at: number; run: () => void }[] = [], inputs = new Map<number, Input>(); let now = 0, held: Input = { ...NO_INPUT }, lead = 0; const sent: ClientMessage[] = [], known: string[] = [];
  const ses = new OnlineStorySession('Eu', seat, { run: 1, fresh: false, over: false }, () => source(now), (m) => { sent.push(m); if (m.t === 'i') wire.push({ at: now + lag, run: () => { lead = m.n - srv.tick - 1; inputs.set(Math.max(m.n, srv.tick + 1), { b: m.b, a: m.a, d: m.d }); } }); });
  ses.rtt = lag * 2; let stop = false;
  const run = (ms: number, each?: () => void): void => {
    for (const end = now + ms; now < end; now += MS / 2) {
      for (const p of wire.filter((w) => w.at <= now)) { wire.splice(wire.indexOf(p), 1); p.run(); }
      while (!stop && srv.tick * MS < now && !srv.story!.over) {
        held = inputs.get(srv.tick + 1) ?? held; const mate = o.other && { ...o.other, b: o.other.b | StoryBtn.Here };
        const ev = step(srv, seat === 0 ? [held, mate ?? NO_INPUT] : [o.other ?? NO_INPUT, { ...held, b: held.b | StoryBtn.Here }]);
        if (srv.tick % 2 === 0 || srv.story!.over) { const obj: ObjPatch[] = srv.obj.flatMap(({ hp, t, v }, i) => { const k = `${hp},${t},${v}`; if (known[i] === k) return []; known[i] = k; return [[i, hp, t, v] as ObjPatch]; }), s = { ...structuredClone(srv), obj: [] }, l = lead; wire.push({ at: now + lag, run: () => ses.onQuest({ s, obj, ev, lead: l, seat }, now) }); }
      }
      ses.frame(now); each?.();
    }
  };
  return { srv, ses, run, sent, halt: () => { stop = true; }, seen: () => ses.frame(now)!.s, time: () => now };
}
const shore = (): MatchState => createDungeon({ dungeon: 'floresta', seed: 3, save: save('floresta', 26, 35, 'margem') });

describe('história em dupla pela rede, no navegador', () => {
  it('quem entra conduz o outro mago, na hora, e a tela é dele', () => {
    const w = world(80, 1, (t) => ({ b: t > 1000 ? Btn.Up : 0, a: 768, d: 100 }), { srv: shore(), other: NO_INPUT }); w.run(990);
    expect(w.ses.viewer).toBe(1); expect(w.seen().story!.lead).toBe(1); const y = w.seen().mages[1].y; w.run(90); expect(w.seen().mages[1].y).toBeLessThan(y); // antes de a resposta do servidor chegar
    w.run(300); expect(Math.abs(w.seen().mages[1].y - w.srv.mages[1].y)).toBeLessThan(45);
  });
  it('o mapa montado aos pedaços é igual ao do servidor', () => {
    const w = world(40, 0, () => NO_INPUT, { srv: createDungeon({ dungeon: 'ruinas', seed: 1 }), other: NO_INPUT }); w.run(3000); w.halt(); w.run(300); expect(w.ses.authoritative!.obj).toEqual(w.srv.obj);
  });
  it('a troca vale na hora para quem aperta, e a vista passa para o outro mago', () => {
    const w = world(80, 0, (t) => ({ b: t > 1000 && t < 1100 ? StoryBtn.Swap : 0, a: 0, d: 100 }), { srv: shore(), other: NO_INPUT }); w.run(990); expect(w.ses.viewer).toBe(0); w.run(90); expect(w.ses.viewer).toBe(1); w.run(600); expect(w.srv.story!.lead).toBe(1); expect(w.ses.viewer).toBe(1);
  });
  it('antes do resgate, quem entra é a Vela, que responde na hora, e vê o herói como o servidor o vê', () => {
    const w = world(80, 1, (t) => ({ b: t > 1500 ? Btn.Left : 0, a: 0, d: 100 }), { srv: createDungeon({ dungeon: 'cripta', seed: 3 }), other: { b: Btn.Down, a: 256, d: 100 } }); w.run(1490);
    expect(w.ses.helper).toBe(true); expect(w.ses.watching).toBe(false); expect(w.ses.viewer).toBe(0); const m = w.seen().mages[0], s = w.srv.mages[0]; expect(Math.hypot(m.x - s.x, m.y - s.y)).toBeLessThan(80);
    const x = w.seen().story!.wisp!.x; w.run(120); expect(w.seen().story!.wisp!.x).toBeLessThan(x); // antes de a resposta do servidor chegar
    w.run(1500); expect(Math.abs(w.seen().story!.wisp!.x - w.srv.story!.wisp!.x)).toBeLessThan(30);
  });
  it('sem a outra pessoa, a IA conduz o parceiro e a previsão não se perde', () => {
    const w = world(80, 0, (t) => ({ b: t % 2000 < 1000 ? Btn.Up : Btn.Down, a: 0, d: 100 }), { srv: shore() }); let worst = 0; w.run(4000, () => { const s = w.ses.frame(w.time())?.s; if (s && w.time() > 800) worst = Math.max(worst, Math.hypot(s.mages[0].x - w.srv.mages[0].x, s.mages[0].y - w.srv.mages[0].y)); }); expect(worst).toBeLessThan(60);
  });
  it('os dois caíram: a tela para no fim, sem travar', () => {
    const srv = shore(), w = world(60, 1, () => ({ b: Btn.Right, a: 0, d: 100 }), { srv, other: NO_INPUT }); w.run(800); for (const m of srv.mages) Object.assign(m, { hp: 0, dead: true }); w.run(800); expect(srv.story!.over).toBe('morte'); expect(w.seen().story!.over).toBe('morte');
  });
  it('avisa a sala quando abre e fecha uma cena', () => { const w = world(20, 0, () => NO_INPUT, { srv: shore() }); w.run(300); w.ses.asked = true; w.ses.hold(true); expect(w.ses.paused).toBe(true); expect(w.ses.asked).toBe(false); w.ses.hold(false); expect(w.sent.filter((m) => m.t === 'busy')).toEqual([{ t: 'busy', on: true }, { t: 'busy', on: false }]); });
});
