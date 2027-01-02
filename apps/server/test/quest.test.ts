import { describe, expect, it } from 'vitest';
import type { ServerMessage } from '@bm/protocol';
import { Btn, DUNGEONS, type DungeonId, LAWN, MAPS, type ObjState, StoryBtn, type StorySave, TILE, dungeonMap } from '@bm/sim';
import { PATIENCE } from '../src/quest.ts';
import { Room, newRoom } from '../src/room.ts';

/** Fogueira numa sala vencida, com o mago do capítulo já salvo. */
function camp(d: DungeonId, col: number, row: number, till: string): StorySave {
  const { rooms } = DUNGEONS[d], map = MAPS[dungeonMap(d)], n = rooms.findIndex((r) => r.id === till), pick = (...k: string[]): number[] => map.objects.flatMap((o, i) => (k.includes(o.k) ? [i] : []));
  return { x: (col + 0.5) * TILE, y: (row + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: rooms.map((_, i) => (i < n ? 2 : 0)), lit: pick('fire'), gone: pick('cage', 'letter', 'sprout'), frag: 0, uc: 0, duo: true };
}
const SHORE = camp('floresta', 26, 35, 'margem');

function setup(dungeon: DungeonId = 'floresta', save: StorySave | null = SHORE) {
  const online = [false, false], out: ServerMessage[][] = [[], []], st = { ticking: false, n: 0 }, objs: ObjState[][] = [[], []];
  const room = new Room(newRoom('ABC23'), {
    send: (i, t) => { if (!online[i]) return; const m = JSON.parse(t) as ServerMessage; out[i]!.push(m); if (m.t === 'quest') objs[i] = []; if (m.t === 'q') for (const [k, hp, t2, v] of m.obj) objs[i]![k] = { hp, t: t2, v }; },
    close: (i) => { online[i] = false; }, isOnline: (i) => online[i]!, save: () => undefined, setTicking: (on) => { st.ticking = on; }, newToken: () => `tok${st.n++}`, randomInt: () => ++st.n,
  });
  const enter = (name: string, token?: string) => { const slot = room.join({ t: 'hello', v: 1, name, ...(token ? { token } : {}) }); if (slot !== null) { online[slot] = true; room.connected(slot); } return slot; };
  const drop = (i: 0 | 1) => { online[i] = false; room.disconnected(i); };
  const ticks = (n: number) => { for (let k = 0; k < n && st.ticking; k++) room.tick(); };
  /** Joga `n` ticks de dungeon: a cada parada para cena, quem está na sala responde na hora. */
  const play = (n: number) => { const end = game().tick + n; for (let k = 0; k < n * 4 && st.ticking && game().tick < end; k++) { if (last(online[0] ? 0 : 1, 'hold')?.ask) ready(...([0, 1] as const).filter((i) => online[i])); room.tick(); } };
  const last = <T extends ServerMessage['t']>(i: 0 | 1, t: T) => out[i]!.filter((m): m is Extract<ServerMessage, { t: T }> => m.t === t).at(-1);
  const ready = (...who: (0 | 1)[]) => { for (const i of who) room.handle(i, { t: 'busy', on: false }); };
  const press = (i: 0 | 1, b: number) => room.handle(i, { t: 'i', n: game().tick + 1, b, a: 0, d: 100 });
  const game = () => room['quest']!.s;
  enter('Ana'); room.handle(0, { t: 'plan', dungeon, boons: {}, save });
  return { room, enter, drop, ticks, play, last, ready, press, game, st, out, objs };
}
/** Os dois na sala, carregados e jogando. */
function pair(...a: Parameters<typeof setup>) { const r = setup(...a); r.enter('Beto'); r.room.handle(0, { t: 'begin' }); r.ready(0, 1); r.play(4); return r; }

describe('história em dupla', () => {
  it('só o anfitrião escolhe o capítulo e começa; sala de história não vira luta', () => {
    const r = setup(); r.enter('Beto'); expect(r.last(1, 'lobby')?.plan).toEqual({ dungeon: 'floresta', fire: true });
    r.room.handle(1, { t: 'plan', dungeon: 'parque', boons: {}, save: null }); r.room.handle(1, { t: 'begin' }); expect(r.st.ticking).toBe(false); expect(r.last(0, 'lobby')?.plan?.dungeon).toBe('floresta');
    for (const i of [0, 1] as const) r.room.handle(i, { t: 'pick', mage: 'necromante', ready: true }); expect(r.last(0, 'start')).toBeUndefined();
    r.room.handle(0, { t: 'begin' }); expect(r.last(1, 'quest')?.dungeon).toBe('floresta'); expect(r.st.ticking).toBe(true);
  });
  it('espera os dois carregarem, e cada um move um mago', () => {
    const r = setup(); r.enter('Beto'); r.room.handle(0, { t: 'begin' }); r.ticks(30); expect(r.game().tick).toBe(0);
    r.ready(0); r.ticks(30); expect(r.game().tick).toBe(0); r.ready(1); r.play(4); expect(r.game().tick).toBe(4); expect(r.game().story!.coop).toBe(true);
    const [a, b] = r.game().mages.map((m) => m.y) as [number, number]; r.press(0, Btn.Down); r.press(1, Btn.Up); r.play(12);
    expect(r.game().mages[0].y).toBeGreaterThan(a + 10); expect(r.game().mages[1].y).toBeLessThan(b - 10);
    expect([r.last(0, 'q')!.seat, r.last(1, 'q')!.seat]).toEqual([0, 1]);
  });
  it('o mapa vai inteiro uma vez, depois só o que muda, e os dois terminam com o mesmo', () => {
    const r = pair('ruinas', null); const first = r.out[1]!.find((m) => m.t === 'q')!, all = MAPS[dungeonMap('ruinas')].objects.length;
    expect(first.t === 'q' && first.obj.length).toBe(all); expect(r.last(1, 'q')!.obj.length).toBeLessThan(40); expect(JSON.stringify(r.last(1, 'q')).length).toBeLessThan(6000);
    const cage = MAPS[dungeonMap('ruinas')].objects.findIndex((o) => o.k === 'cage'); r.game().obj[cage]!.v = 7; r.play(2); expect(r.last(1, 'q')!.obj.some(([i, , , v]) => i === cage && v === 7)).toBe(true); for (const i of [0, 1] as const) expect(r.objs[i]).toEqual(r.game().obj);
  });
  it('quem cai deixa o mago com a IA, e o outro segue sem trocar; na volta, o mago é dele de novo', () => {
    const r = pair(), token = r.last(0, 'welcome')!.token; expect(r.game().story!.lead).toBe(0);
    r.drop(0); r.play(6); expect(r.game().story).toMatchObject({ coop: false, lead: 1 }); expect(r.last(1, 'q')!.seat).toBe(0); // o Beto continua com o mago 1
    const y = r.game().mages[1].y; r.press(1, Btn.Up); r.ticks(10); expect(r.game().mages[1].y).toBeLessThan(y - 10);
    expect(r.enter('Ana', token)).toBe(0); r.ticks(2); expect(r.game().story!.coop).toBe(false); // ainda carregando
    r.ready(0); r.ticks(2); expect(r.game().story).toMatchObject({ coop: true, lead: 1 }); expect(r.last(0, 'q')!.seat).toBe(1); expect(r.objs[0]).toEqual(r.game().obj);
  });
  it('dá para começar sozinho, e o amigo entra no meio sem parar o jogo', () => {
    const r = setup(); r.room.handle(0, { t: 'begin' }); r.ready(0); r.play(20); expect(r.game().tick).toBe(20); expect(r.game().story!.coop).toBe(false);
    expect(r.enter('Beto')).toBe(1); expect(r.last(1, 'quest')).toBeTruthy(); r.ticks(10); expect(r.game().tick).toBe(30); r.ready(1); r.ticks(2); expect(r.game().story!.coop).toBe(true);
  });
  it('antes do resgate o herói é do anfitrião, mesmo que ele caia e volte', () => {
    const r = pair('floresta', null), token = r.last(0, 'welcome')!.token; expect(r.game().story!.duo).toBe(false);
    const x = r.game().mages[0].x; r.press(1, Btn.Right); r.ticks(8); expect(r.game().mages[0].x).toBe(x);
    r.drop(0); r.ticks(2); r.press(1, Btn.Right); r.ticks(8); expect(r.game().mages[0].x).toBeGreaterThan(x); r.press(1, 0);
    r.enter('Ana', token); r.ready(0); r.ticks(2); expect(r.last(0, 'q')!.seat).toBe(0);
  });
  it('a cena para o jogo até os dois terminarem, mas ninguém espera para sempre', () => {
    const r = setup('floresta', null); r.enter('Beto'); r.room.handle(0, { t: 'begin' }); r.ready(0, 1); r.ticks(4); // já nasce dentro da primeira sala
    expect(r.last(0, 'hold')).toEqual({ t: 'hold', on: true, ask: true }); const t = r.game().tick; r.ticks(60); expect(r.game().tick).toBe(t);
    r.ready(0); r.ticks(60); expect(r.game().tick).toBe(t); r.ready(1); r.ticks(3); expect(r.game().tick).toBe(t + 3); expect(r.last(1, 'hold')?.on).toBe(false);
    r.room.handle(1, { t: 'busy', on: true }); r.ticks(30); expect(r.game().tick).toBe(t + 3); r.ticks(PATIENCE); expect(r.game().tick).toBeGreaterThan(t + 3);
  });
  it('caíram os dois: qualquer um tenta de novo, da última fogueira', () => {
    const r = pair(), { run } = r.last(1, 'quest')!; for (const m of r.game().mages) m.hp = 0.01; for (const m of r.game().mages) m.dead = true;
    r.play(3); expect(r.last(0, 'q')!.s.story!.over).toBe('morte'); expect(r.last(0, 'lobby')?.phase).toBe('over'); expect(r.st.ticking).toBe(false);
    r.room.handle(1, { t: 'again', want: 'revanche' }); expect(r.last(0, 'quest')!.run).not.toBe(run); expect(r.last(0, 'quest')!.fresh).toBe(false); expect(r.game().story!.duo).toBe(true); expect(r.game().story!.over).toBe('');
  });
  it('sem ninguém o relógio para; quem fechou a aba volta pelo link; reinício guarda a fogueira', () => {
    const r = pair(); r.drop(1); expect(r.enter('Beto de novo')).toBe(1); r.drop(0); r.drop(1); expect(r.st.ticking).toBe(false);
    const back = new Room(structuredClone(r.room.rec), r.room['io']); expect(back.rec.phase).toBe('lobby'); expect(back.rec.plan?.save).toEqual(SHORE);
  });
  it('quem cai antes do golpe final volta para o fim do capítulo, antes de a sala aparecer', () => {
    const r = pair(), token = r.last(1, 'welcome')!.token, { run } = r.last(1, 'quest')!; expect(r.last(1, 'quest')!.over).toBe(false); r.drop(1); r.play(2);
    r.game().story!.over = 'vitoria'; r.ticks(1); expect(r.st.ticking).toBe(false); r.out[1]!.length = 0; r.enter('Beto', token);
    expect(r.out[1]!.map((m) => m.t)).toEqual(['welcome', 'quest', 'q', 'hold', 'lobby']); expect(r.last(1, 'quest')).toMatchObject({ run, over: true }); expect(r.last(1, 'q')!.s.story!.over).toBe('vitoria'); expect(r.last(1, 'hold')!.on).toBe(false); expect(r.st.ticking).toBe(false);
  });
  it('no Relógio, as gravações dos ecos só vão quando mudam', () => {
    const r = pair('relogio', null), turn = r.game().story!.turn!; expect(turn).toBeTruthy(); turn.play = [{ m: 0, kind: 'necromante', p: [0, 1, 2, 5, 3, 4], k: [] }]; r.play(4);
    const got = r.out[1]!.flatMap((m) => (m.t === 'q' && m.play?.length ? [m.play] : [])); expect(got).toEqual([turn.play]); expect(r.last(1, 'q')!.s.story!.turn!.play).toEqual([]); expect(r.last(1, 'q')!.s.story!.turn!.rec[0].p).toEqual([]);
  });
  it('trocar de mago vale para os dois lados', () => { const r = pair(); r.press(1, StoryBtn.Swap); r.play(3); expect(r.game().story!.lead).toBe(1); expect([r.last(0, 'q')!.seat, r.last(1, 'q')!.seat]).toEqual([0, 1]); });
  it('no Gramado, a segunda pessoa vira o Barão pela rede, e quem volta cai direto no duelo', () => {
    const d = DUNGEONS.gramado, duel: StorySave = { ...LAWN.corners[0]!, known: [0, 1, 2, 3, 4], relics: [], rooms: d.rooms.map((_, i) => (i < d.rooms.length - 1 ? 2 : 0)), lit: [], gone: [], frag: 0, uc: 0, duel: true };
    const r = pair('gramado', duel), lawn = () => r.game().story!.lawn!; expect(lawn().duel!.ask).toBeGreaterThan(0); r.press(0, StoryBtn.Play); r.play(4); expect(lawn().duel!.ask).toBeGreaterThan(0); r.press(1, StoryBtn.Play); r.play(4); expect(lawn().duel).toMatchObject({ human: true, ask: 0 });
    const x = r.game().mages[1].x; r.press(1, Btn.Left); r.play(8); expect(r.game().mages[1].x).toBeLessThan(x - 20); r.drop(1); r.play(4); expect(lawn().duel).toMatchObject({ human: false, ask: 0 });
  });
  it('no Gramado, a partida para nas cenas novas', () => {
    const r = pair('gramado', null), st = r.game().story!; r.game().sums = []; st.wave = 9; r.ready(0, 1); const o = MAPS[dungeonMap('gramado')].objects.filter((q) => q.k === 'post').sort((a, b) => b.y - a.y)[0]!; for (let k = 0; k < 200 && st.rooms[0] !== 2; k++) { r.game().sums = []; r.play(1); if (st.lawn!.up) Object.assign(r.game().mages[1], { x: o.x, y: o.y }); }
    expect(st.rooms[0]).toBe(2); expect(r.last(0, 'hold')).toMatchObject({ on: true, ask: true });
  });
});
