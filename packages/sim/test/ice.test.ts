import { describe, expect, it } from 'vitest';
import { Btn, CRACK_FULL, DUNGEONS, FOES, GALE, type Input, MAPS, type MatchState, type StorySave, StoryBtn, TILE, createDungeon, galeLevel, radToAim, secs } from '../src/index.ts';
import { playThrough } from './autopilot.ts';
import { run } from './helpers.ts';

const def = DUNGEONS.ruinas, map = MAPS.masmorra_gelo, room = (id: string): number => def.rooms.findIndex((r) => r.id === id);
const cell = (c: number, r: number): number => map.objects.findIndex((o) => Math.floor(o.x / TILE) === c && Math.floor(o.y / TILE) === r);
const obj = (k: string): number[] => map.objects.flatMap((o, i) => (o.k === k ? [i] : []));
/** Entra direto numa sala, com as anteriores vencidas. */
function at(c: number, r: number, until: string, extra: Partial<StorySave> = {}): MatchState {
  return createDungeon({ dungeon: 'ruinas', seed: 9, boons: {}, save: { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: def.rooms.map((_, i) => (i < room(until) ? 2 : 0)), lit: [], gone: room(until) > room('cadeiras') ? obj('cage') : [], frag: 0, uc: 0, duo: true, ...extra } });
}
const still = (one: Partial<Input> = {}): [Input, Input] => [{ b: 0, a: 0, d: 0, ...one }, { b: StoryBtn.Here, a: 0, d: 0 }];
type Foe = MatchState['sums'][number];
function put(s: MatchState, id: string, x: number, y: number): Foe {
  const f: Foe = { id: 900, o: 2, s: id, x, y, hp: FOES[id]!.hp, t: 9999, f: Math.PI, cd: 0, e: { rise: 0, inv: 0, act: -1, wind: 0, after: 0, rest: 9999, phase: 1, kx: 0, ky: 0, st: [{ k: 'root', t: 9999, v: 1 }], hurt: -99, go: false } };
  s.sums = [f]; return f;
}
const toward = (m: { x: number; y: number }, o: { x: number; y: number }): Partial<Input> => ({ a: radToAim(Math.atan2(o.y - m.y, o.x - m.x)), d: Math.hypot(o.x - m.x, o.y - m.y) });
const beats = (ev: ReturnType<typeof run>): string[] => ev.flatMap((e) => (e.k === 'story' ? [e.e] : []));

describe('as Ruínas de Gelo', () => {
  it('se completam do começo ao fim, e o estado continua sendo JSON', () => {
    const r = playThrough(7, { dungeon: 'ruinas', lag: 6, miss: 0.1, boons: { vida: 3, poder: 3 }, maxDeaths: 20 });
    expect(r.stuck, r.s.story!.rooms.join('')).toBe(false); expect(r.s.story!.over).toBe('vitoria'); expect(JSON.parse(JSON.stringify(r.s))).toEqual(r.s);
  }, 90_000);
  it('entra-se com a Ignara, e depois do resgate quem acompanha é a Nívea', () => {
    expect(createDungeon({ dungeon: 'ruinas', seed: 1 }).mages.map((m) => m.kind)).toEqual(['necromante', 'ignara']);
    expect(at(33, 47, 'canal').mages[1].kind).toBe('nivea');
  });
});

describe('gelo', () => {
  it('fino racha sob quem para, e quem cai sai ferido na beira', () => {
    const s = at(60, 6, 'espelhos'), m = s.mages[0], i = cell(60, 6), hp = m.hp;
    expect(map.objects[i]!.k).toBe('sheet'); const seen = beats(run(s, CRACK_FULL + 4, () => still()));
    expect(seen).toContain('creak'); expect(seen).toContain('plunge'); expect(s.obj[i]!.hp).toBe(0); expect(m.hp).toBeLessThan(hp); expect(cell(Math.floor(m.x / TILE), Math.floor(m.y / TILE))).toBe(-1);
    run(s, secs(8), () => still()); expect(s.obj[i]!.hp).toBe(1);
  });
  it('com o parceiro na mão da máquina, o gelo não racha', () => {
    const s = at(56, 16, 'espelhos'); Object.assign(s.mages[1], { x: 60.5 * TILE, y: 6.5 * TILE }); run(s, CRACK_FULL * 2, () => [still()[0], { b: 0, a: 0, d: 0 }]); expect(s.obj[cell(60, 6)]!.hp).toBe(1);
  });
  it('a Nívea põe chão sobre a água, e ele não dura para sempre', () => {
    const s = at(33, 50, 'estaleiro'), i = cell(33, 53); expect(s.obj[i]!.hp).toBe(0);
    run(s, 2, (t) => still({ b: t === 0 ? StoryBtn.Swap : 0 })); const m = s.mages[1]; Object.assign(m, { x: 33.5 * TILE, y: 50.5 * TILE });
    run(s, 20, (t) => still({ b: t === 0 ? Btn.Basic : 0, ...toward(m, map.objects[i]!) })); expect(s.obj[i]!.hp).toBe(1);
    run(s, secs(9), () => still()); expect(s.obj[i]!.hp).toBe(0);
  });
  it('a Ignara derrete a parede suja', () => {
    const s = at(37, 8, 'fino'), wall = cell(39, 8); expect(map.objects[wall]!.k).toBe('rime'); run(s, 2, (t) => still({ b: t === 0 ? StoryBtn.Swap : 0 })); Object.assign(s.mages[1], { x: 37 * TILE, y: 8.5 * TILE });
    run(s, 40, (t) => still({ b: t % 20 === 0 ? Btn.Basic : 0, ...toward(s.mages[1], map.objects[wall]!) })); expect(s.obj[wall]!.hp).toBe(0);
  });
  it('molhado e com frio, o inimigo vira estátua, e o golpe seguinte vale por três', () => {
    const s = at(25, 48, 'estaleiro'); run(s, 2, (t) => still({ b: t === 0 ? StoryBtn.Swap : 0 })); const m = s.mages[1]; Object.assign(m, { x: 24 * TILE, y: 46.5 * TILE });
    const f = put(s, 'serrador', m.x + 110, m.y); f.e!.wet = 200; const hit = (): string[] => beats(run(s, 40, (t) => still({ b: t === 0 ? Btn.Basic : 0, ...toward(m, f) })));
    const a = f.hp; expect(hit()).toContain('statue'); const one = a - f.hp, b = f.hp; expect(hit()).toContain('shatter'); expect(b - f.hp).toBeGreaterThan(one * 2.5);
  });
  it('a fenda tem vento com aviso', () => {
    const s = at(9, 29, 'fenda'); s.story!.at = room('fenda'); s.ft = 0; expect(galeLevel(s)).toBe(0); s.ft = GALE.warn; expect(galeLevel(s)).toBe(1); s.ft = GALE.blow; expect(galeLevel(s)).toBe(2);
  });
});

describe('o Quebra-Gelo', () => {
  const fight = (): [MatchState, Foe] => { const s = at(62, 78, 'lago'); run(s, 60, () => still()); for (const m of s.mages) m.hp = 100; const f = s.sums.find((x) => x.s === 'quebra_gelo')!; f.e!.inv = 0; f.e!.rise = 0; return [s, f]; };
  it('encalha na coluna que a Nívea ergueu, e só então o casco cede', () => {
    const [s, f] = fight(), i = obj('column')[0]!, o = map.objects[i]!; s.obj[i]!.hp = 1; s.obj[i]!.t = s.tick + 900;
    Object.assign(f, { x: o.x + 190, y: o.y, f: Math.PI }); Object.assign(s.mages[0], { x: o.x - 60, y: o.y }); s.mages[1].y = 79 * TILE;
    const act = FOES.quebra_gelo!.attacks.findIndex((a) => a.anim === 'proa'); Object.assign(f.e!, { act, wind: 1, after: 0, rest: 0 });
    const seen = beats(run(s, 90, () => { s.mages[0].hp = 100; return still(); })); expect(seen).toContain('aground'); expect(s.obj[i]!.hp).toBe(0); expect(f.e!.stuck).toBeGreaterThan(0);
  });
  it('leva o Necromante na metade, e o inverno da Nívea o devolve', () => {
    const [s, f] = fight(); f.hp = FOES.quebra_gelo!.hp / 2 + 0.5; f.e!.stuck = 200; const seen: string[] = [];
    Object.assign(s.mages[0], { x: f.x, y: f.y + 110 }); seen.push(...beats(run(s, 40, (t) => still({ b: t % 20 === 0 ? Btn.Basic : 0, ...toward(s.mages[0], f) }))));
    expect(seen).toContain('sink'); expect(s.story!.lead).toBe(1); expect(s.mages[0].ghost).toBe(true);
    f.e!.inv = 0; f.hp = FOES.quebra_gelo!.hp * 0.25; seen.push(...beats(run(s, 3, () => still())));
    expect(seen).toContain('winter'); expect(s.mages[0].ghost).toBe(false); expect(s.story!.winter).toBe(true); expect(f.e!.phase).toBe(3);
    const i = cell(62, 63); Object.assign(s.mages[0], { x: 62.5 * TILE, y: 63.5 * TILE }); f.e!.st = [{ k: 'stun', t: 999, v: 1 }]; run(s, CRACK_FULL * 2, () => still()); expect(s.obj[i]!.hp).toBe(1);
  });
});
