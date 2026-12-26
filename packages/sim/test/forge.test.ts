import { describe, expect, it } from 'vitest';
import { Btn, DUNGEONS, FOES, type Input, MAPS, type MatchState, type StorySave, StoryBtn, TILE, createDungeon, iron, radToAim, secs } from '../src/index.ts';
import { playThrough } from './autopilot.ts';
import { run } from './helpers.ts';

const def = DUNGEONS.vulcao, map = MAPS.masmorra_vulcao, room = (id: string): number => def.rooms.findIndex((r) => r.id === id);
const obj = (k: string): number[] => map.objects.flatMap((o, i) => (o.k === k ? [i] : []));
function at(c: number, r: number, until: string, extra: Partial<StorySave> = {}): MatchState {
  return createDungeon({ dungeon: 'vulcao', seed: 9, boons: {}, save: { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: def.rooms.map((_, i) => (i < room(until) ? 2 : 0)), lit: [], gone: room(until) > room('mae') ? obj('cage') : [], frag: 0, uc: 0, duo: true, ...extra } });
}
const still = (one: Partial<Input> = {}): [Input, Input] => [{ b: 0, a: 0, d: 0, ...one }, { b: StoryBtn.Here, a: 0, d: 0 }];
type Foe = MatchState['sums'][number];
function put(s: MatchState, id: string, x: number, y: number): Foe {
  const f: Foe = { id: 900, o: 2, s: id, x, y, hp: FOES[id]!.hp, t: 9999, f: Math.PI, cd: 0, e: { rise: 0, inv: 0, act: -1, wind: 0, after: 0, rest: 9999, phase: 1, kx: 0, ky: 0, st: [{ k: 'root', t: 9999, v: 1 }], hurt: -99, go: false } };
  s.sums = [f]; return f;
}
const aimAt = (s: MatchState, o: { x: number; y: number }): Partial<Input> => ({ a: radToAim(Math.atan2(o.y - s.mages[0].y, o.x - s.mages[0].x)), d: Math.hypot(o.x - s.mages[0].x, o.y - s.mages[0].y) });
const beats = (ev: ReturnType<typeof run>): string[] => ev.flatMap((e) => (e.k === 'story' ? [e.e] : []));

describe('o Vulcão', () => {
  it('se completa do começo ao fim, e o estado continua sendo JSON', () => {
    const r = playThrough(7, { dungeon: 'vulcao', lag: 6, miss: 0.1, boons: { vida: 3, poder: 3 }, maxDeaths: 20 });
    expect(r.stuck, r.s.story!.rooms.join('')).toBe(false); expect(r.s.story!.over).toBe('vitoria'); expect(JSON.parse(JSON.stringify(r.s))).toEqual(r.s);
  }, 60_000);
  it('entra-se com o Roberson, e depois do resgate quem acompanha é a Ignara', () => {
    expect(createDungeon({ dungeon: 'vulcao', seed: 1 }).mages.map((m) => m.kind)).toEqual(['necromante', 'roberson']);
    expect(at(33, 57, 'tempera').mages[1].kind).toBe('ignara'); expect(at(66, 14, 'moldes').mages[1].kind).toBe('roberson');
  });
  it('a ponte de raízes queima, e quem ficou em cima volta ferido', () => {
    const i = obj('sprout')[0]!, o = map.objects[i]!, s = at(66, 16, 'moldes'), gaps = obj('gap').filter((g) => map.objects[g]!.y < o.y + 9 * TILE);
    run(s, 2, (t) => still({ b: t === 0 ? StoryBtn.Swap : 0 })); const m = s.mages[1];
    run(s, 40, (t) => still({ b: t === 0 ? Btn.Skill1 : 0, a: radToAim(Math.atan2(o.y - m.y, o.x - m.x)), d: Math.hypot(o.x - m.x, o.y - m.y) })); expect(gaps.every((g) => s.obj[g]!.hp === 0)).toBe(true);
    Object.assign(m, { x: 66.5 * TILE, y: 21.5 * TILE }); const hp = m.hp, ev = beats(run(s, secs(4), () => still()));
    expect(ev).toContain('burnt'); expect(gaps.every((g) => s.obj[g]!.hp > 0)).toBe(true); expect(m.hp).toBeLessThan(hp); expect(Math.abs(m.y - o.y)).toBeLessThan(80);
  });
});

describe('ferro', () => {
  const tank = map.objects[obj('tank').find((i) => map.objects[i]!.y > 54 * TILE && map.objects[i]!.x > 22 * TILE && map.objects[i]!.x < 30 * TILE)!]!;
  const scene = (): [MatchState, Foe] => { const s = at(33, 63, 'linha'); const f = put(s, 'ferreiro', tank.x + 50, tank.y); s.mages[0].x = tank.x - 76; s.mages[0].y = tank.y; s.mages[1].x += 60; return [s, f]; };
  const shot = (hot: boolean): number => { const [s, f] = scene(); Object.assign(s.mages[0], { x: f.x + 100, y: f.y }); if (hot) f.e!.hot = 200; const was = f.hp; run(s, 30, (t) => still({ b: t === 0 ? Btn.Basic : 0, ...aimAt(s, f) })); return was - f.hp; };
  it('frio segura, em brasa cede', () => { expect(shot(true)).toBeGreaterThan(shot(false) * 2); });
  it('a água só racha o que está em brasa', () => {
    for (const hot of [false, true]) {
      const [s, f] = scene(); if (hot) f.e!.hot = 200;
      const ev = beats(run(s, 80, (t) => still({ b: t % 30 === 0 ? Btn.Basic : 0, ...aimAt(s, tank) })));
      expect(ev).toContain('splash'); expect(ev.includes('crack')).toBe(hot); expect(iron(f)).toBe(hot ? 'cracked' : 'cold');
    }
  });
});

describe('a Bigorna', () => {
  const fight = (): [MatchState, Foe] => { const s = at(62, 80, 'boca'); run(s, 60, () => still()); s.mages[1].hp = s.mages[0].hp = 100; return [s, s.sums.find((f) => f.s === 'bigorna')!]; };
  it('na metade a Ignara se apaga, e três chamas a trazem de volta', () => {
    const [s, f] = fight(); f.hp = FOES.bigorna!.hp / 2 + 1; f.e!.hot = 300; f.e!.inv = 0;
    const seen: string[] = []; const go = (n: number): void => { seen.push(...beats(run(s, n, () => still()))); };
    Object.assign(s.mages[0], { x: f.x, y: f.y + 120 }); seen.push(...beats(run(s, 40, (t) => still({ b: t === 0 ? Btn.Basic : 0, ...aimAt(s, f) }))));
    expect(seen).toContain('smother'); expect(s.mages[1].ghost).toBe(true);
    const away = (): void => { const b = s.sums.find((x) => x.s === 'bigorna')!; b.e!.st = [{ k: 'stun', t: 999, v: 1 }]; s.sums = [b]; s.zones = []; s.proj = []; s.mages[0].hp = 100; };
    const lit = obj('hearth').filter((i) => map.objects[i]!.x > 48 * TILE && map.objects[i]!.y > 62 * TILE);
    for (const i of lit) { away(); Object.assign(s.mages[0], { x: map.objects[i]!.x + 30, y: map.objects[i]!.y + 10 }); go(2); away(); Object.assign(s.mages[0], { x: s.story!.ember!.x + 20, y: s.story!.ember!.y }); go(2); }
    expect(seen.filter((e) => e === 'fed')).toHaveLength(3); expect(seen).toContain('blaze'); expect(s.mages[1].ghost).toBe(false); expect(s.mages[1].uc).toBe(100); expect(iron(s.sums.find((x) => x.s === 'bigorna')!)).toBe('hot');
  });
  it('a chama se apaga nas mãos de quem demora, e o forno acende de novo', () => {
    const [s] = fight(), i = obj('hearth').at(-1)!; s.story!.ember = { x: 0, y: 0, got: 0, carry: null }; s.mages[1].ghost = s.mages[1].dead = true; s.story!.away = true; s.sums.forEach((f) => { f.e!.st = [{ k: 'stun', t: 9999, v: 1 }]; });
    Object.assign(s.mages[0], { x: map.objects[i]!.x + 30, y: map.objects[i]!.y }); run(s, 2, () => still()); expect(s.story!.ember.carry).not.toBeNull(); expect(s.obj[i]!.v).toBe(1);
    s.mages[0].y += 150; const ev = beats(run(s, secs(10), () => { s.mages[0].hp = 100; return still(); })); expect(ev).toContain('gutter'); expect(s.obj[i]!.v).toBe(0);
  });
  it('quem tem uma parede entre si e o sino não se fere', () => {
    const hurt = (wall: boolean): number => {
      const [s, f] = fight(); f.e!.rest = 9999; f.e!.act = -1; f.e!.wind = 0; f.e!.after = 0; f.e!.st = [{ k: 'root', t: 999, v: 1 }]; s.zones = []; s.proj = []; Object.assign(f, { x: 62 * TILE, y: 69 * TILE }); Object.assign(s.mages[0], { x: 62 * TILE, y: 75 * TILE, hp: 100 }); s.mages[1].y = 79 * TILE;
      if (wall) s.walls = [{ id: 5000, s: 'molten_wall', o: 2, x: 62 * TILE, y: 72 * TILE, hp: 60, t: 300 }];
      s.zones.push({ id: 5001, s: 'anvil_bell', o: 2, x: f.x, y: f.y, t: 0, a: 0 } as MatchState['zones'][number]); run(s, 60, () => still()); return 100 - s.mages[0].hp;
    };
    expect(hurt(false)).toBeGreaterThan(20); expect(hurt(true)).toBe(0);
  });
  it('a tenaz prende um mago até o outro bater nela', () => {
    const [s, f] = fight(); f.e!.st = []; Object.assign(f, { x: 62 * TILE, y: 69 * TILE }); f.e!.hold = { m: 1, t: secs(3.2), left: 34 }; Object.assign(s.mages[0], { x: 62 * TILE, y: 74 * TILE });
    run(s, 10, () => still()); expect(s.mages[1].st.some((x) => x.k === 'stun')).toBe(true);
    const ev = beats(run(s, 80, (t) => still({ b: t % 2 ? Btn.Basic : 0, ...aimAt(s, f) }))); expect(ev).toContain('free'); expect(f.e!.hold).toBeUndefined();
  });
});
