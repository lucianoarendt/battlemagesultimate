import { describe, expect, it } from 'vitest';
import { Btn, DUNGEONS, FOES, type Input, LINK, MAPS, type MatchState, PULSE, type StorySave, StoryBtn, TILE, createDungeon, currentAt, hotLines, liveCells, overloaded, radToAim } from '../src/index.ts';
import { playThrough } from './autopilot.ts';
import { run } from './helpers.ts';

const def = DUNGEONS.torre, map = MAPS.masmorra_torre, room = (id: string): number => def.rooms.findIndex((r) => r.id === id);
const cell = (c: number, r: number): number => map.objects.findIndex((o) => Math.floor(o.x / TILE) === c && Math.floor(o.y / TILE) === r);
const obj = (k: string): number[] => map.objects.flatMap((o, i) => (o.k === k ? [i] : []));
/** Entra direto numa sala, com as anteriores vencidas. */
function at(c: number, r: number, until: string, extra: Partial<StorySave> = {}): MatchState {
  return createDungeon({ dungeon: 'torre', seed: 9, boons: {}, save: { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: def.rooms.map((_, i) => (i < room(until) ? 2 : 0)), lit: [], gone: room(until) > room('pararaios') ? obj('cage') : [], frag: 0, uc: 0, duo: true, ...extra } });
}
const still = (one: Partial<Input> = {}): [Input, Input] => [{ b: 0, a: 0, d: 0, ...one }, { b: StoryBtn.Here, a: 0, d: 0 }];
type Foe = MatchState['sums'][number];
function foe(id: number, s: string, x: number, y: number): Foe {
  return { id, o: 2, s, x, y, hp: FOES[s]!.hp, t: 9999, f: Math.PI, cd: 0, e: { rise: 0, inv: 0, act: -1, wind: 0, after: 0, rest: 9999, phase: 1, kx: 0, ky: 0, st: [{ k: 'root', t: 9999, v: 1 }], hurt: -99, go: false } };
}
const toward = (m: { x: number; y: number }, o: { x: number; y: number }): Partial<Input> => ({ a: radToAim(Math.atan2(o.y - m.y, o.x - m.x)), d: Math.hypot(o.x - m.x, o.y - m.y) });
const beats = (ev: ReturnType<typeof run>): string[] => ev.flatMap((e) => (e.k === 'story' ? [e.e] : []));
const swap = (s: MatchState): void => { run(s, 2, (t) => still({ b: t === 0 ? StoryBtn.Swap : 0 })); };

describe('a Torre dos Raios', () => {
  it('se completa do começo ao fim, e o estado continua sendo JSON', () => {
    const r = playThrough(13, { dungeon: 'torre', lag: 6, miss: 0.1, boons: { vida: 3, poder: 3 }, maxDeaths: 20, minutes: 40 });
    expect(r.stuck, r.s.story!.rooms.join('')).toBe(false); expect(r.s.story!.over).toBe('vitoria'); expect(JSON.parse(JSON.stringify(r.s))).toEqual(r.s);
  }, 90_000);
  it('entra-se com a Nívea, e depois do resgate quem acompanha é o Voltaire', () => {
    expect(createDungeon({ dungeon: 'torre', seed: 1 }).mages.map((m) => m.kind)).toEqual(['necromante', 'nivea']);
    expect(at(38, 60, 'poco').mages[1].kind).toBe('voltaire');
  });
});

describe('a corrente', () => {
  const [c, r] = [35, 88], wire = cell(c, r);
  it('avisa antes de correr, e fere e atordoa quem está no cobre', () => {
    const s = at(c, r, 'escola'), m = s.mages[0]; expect(map.objects[wire]!.k).toBe('wire');
    s.ft = 0; expect(liveCells(s).get(wire)).toBeUndefined(); s.tick++; s.ft = PULSE.warn; expect(currentAt(s, m.x, m.y)).toBe(1); s.tick++; s.ft = PULSE.live; expect(currentAt(s, m.x, m.y)).toBe(2);
    const hp = m.hp; expect(beats(run(s, 4, () => still()))).toContain('shock'); expect(m.hp).toBeLessThan(hp);
    const after = m.hp; run(s, 6, () => still()); expect(m.hp).toBe(after);
  });
  it('para onde a Nívea congelou, e não passa dali', () => {
    const s = at(c, 94, 'escola'); swap(s); const cut = cell(c, 91); const m = s.mages[1]; Object.assign(m, { x: 38 * TILE, y: 91.5 * TILE });
    run(s, 24, (t) => still({ b: t === 0 ? Btn.Basic : 0, ...toward(m, map.objects[cut]!) })); expect(s.obj[cut]!.t).toBeGreaterThan(s.tick);
    s.tick++; s.ft = PULSE.live; const live = liveCells(s); expect(live.get(wire)).toBe(2); expect(live.get(cut)).toBeUndefined(); expect(live.get(cell(38, 94))).toBeUndefined();
  });
  it('cessa quando a sala é vencida', () => { const s = at(c, r, 'cisterna'); s.ft = PULSE.live; expect(liveCells(s).get(wire)).toBeUndefined(); });
  it('liga duas bobinas que se veem; sozinha, a bobina não liga nada', () => {
    const s = at(37, 40, 'bobinas'); s.sums = [foe(900, 'bobina', 34 * TILE, 38.5 * TILE), foe(901, 'bobina', 40 * TILE, 38.5 * TILE)]; s.ft = (LINK.live - ((900 * 11) % LINK.every) + LINK.every) % LINK.every;
    expect(hotLines(s)).toMatchObject([{ lvl: 2 }]); s.sums.pop(); expect(hotLines(s)).toEqual([]);
  });
});

describe('máquinas', () => {
  it('só o Voltaire acende o relé, e os dois relés levantam as plataformas do poço', () => {
    const s = at(39, 56, 'poco'); s.story!.at = room('poco'); s.story!.rooms[room('poco')] = 1; s.story!.wave = 9; const [a, b] = obj('relay').filter((i) => Math.floor(map.objects[i]!.y / TILE) === 52), gap = obj('gap').filter((i) => map.objects[i]!.y > 46 * TILE && map.objects[i]!.y < 63 * TILE);
    const fire = (who: 0 | 1, i: number): string[] => { const m = s.mages[who], o = map.objects[i]!; Object.assign(m, { x: o.x, y: o.y + 130, mana: 200 }); return beats(run(s, 30, (t) => still({ b: t % 14 === 0 ? Btn.Basic : 0, ...toward(m, o) }))); };
    expect(fire(0, a!)).not.toContain('relay'); expect(s.obj[a!]!.v).toBe(0); swap(s);
    expect(fire(1, a!)).toContain('relay'); expect(s.obj[gap[0]!]!.hp).toBe(1); expect(fire(1, b!)).toContain('lift'); expect(gap.every((i) => s.obj[i]!.hp === 0)).toBe(true);
  });
  it('o condensador engole tiros até estourar', () => {
    const s = at(37, 40, 'bobinas'), m = s.mages[0], f = foe(900, 'condensador', m.x + 130, m.y); s.sums = [f]; s.story!.at = room('bobinas'); s.story!.rooms[room('bobinas')] = 1;
    const seen = beats(run(s, 110, (t) => still({ b: t % 14 === 0 ? Btn.Basic : 0, ...toward(m, f) }))); expect(seen).toContain('swallow'); expect(seen).toContain('overfill'); expect(s.sums).not.toContain(f);
  });
});

describe('o Dínamo', () => {
  const fight = (): [MatchState, Foe] => { const s = at(34, 20, 'topo'); run(s, 60, () => still()); for (const m of s.mages) m.hp = 100; const f = s.sums.find((x) => x.s === 'dinamo')!; Object.assign(f.e!, { inv: 0, rise: 0, rest: 9999, act: -1, after: 0 }); s.zones = []; s.proj = []; return [s, f]; };
  const hit = (s: MatchState, who: 0 | 1, i: number): string[] => { const m = s.mages[who], o = map.objects[i]!; Object.assign(m, { x: o.x + (o.x < 35 * TILE ? 110 : -110), y: o.y, mana: 200, hp: 100, cd: m.cd.map(() => 0) }); return beats(run(s, 26, (t) => still({ b: t % 14 === 0 ? Btn.Basic : 0, ...toward(m, o) }))); };
  it('sobrecarrega com o relé e a urna acesos ao mesmo tempo', () => {
    const [s, f] = fight(), relay = obj('relay').find((i) => map.objects[i]!.y < 26 * TILE)!, urn = obj('urn')[0]!, hp = f.hp;
    expect(hit(s, 0, urn)).toContain('urn'); expect(overloaded(f)).toBe(false); swap(s); expect(hit(s, 1, relay)).toContain('overload'); expect(overloaded(f)).toBe(true); expect(f.hp).toBeLessThan(hp);
  });
  it('na metade a luz se apaga, e ele só enxerga de onde saiu a última magia', () => {
    const [s, f] = fight(); f.e!.stuck = 90; f.hp = FOES.dinamo!.hp / 2 + 0.5; Object.assign(s.mages[0], { x: f.x, y: f.y + 110 });
    expect(beats(run(s, 40, (t) => still({ b: t % 14 === 0 ? Btn.Basic : 0, ...toward(s.mages[0], f) })))).toContain('blackout'); expect(s.story!.dark).toBe(true);
    const spot = { ...s.story!.spot! }; Object.assign(s.mages[0], { x: spot.x + 60, mana: 200 }); s.mages[0].cd.fill(0); run(s, 10, () => still()); expect(s.story!.spot!.x).toBe(spot.x);
    run(s, 12, (t) => still({ b: t === 0 ? Btn.Basic : 0 })); expect(s.story!.spot!.x).toBeGreaterThan(spot.x + 30);
    f.e!.inv = 0; f.hp = FOES.dinamo!.hp * 0.25; expect(beats(run(s, 3, () => still()))).toContain('eighth'); expect(s.story!.dark).toBe(false); expect(s.mages[1].uc).toBe(100); expect(f.e!.phase).toBe(3);
  });
});
