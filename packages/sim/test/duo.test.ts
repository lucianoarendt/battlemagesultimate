import { describe, expect, it } from 'vitest';
import { Btn, DUNGEONS, type DungeonId, FOES, type Input, MAPS, type MatchState, RELICS, type StorySave, StoryBtn, TILE, createDungeon, dungeonMap, plating, secs } from '../src/index.ts';
import { playThrough } from './autopilot.ts';
import { idle, press, run } from './helpers.ts';

const def = DUNGEONS.floresta, map = MAPS.masmorra_floresta, room = (id: string): number => def.rooms.findIndex((r) => r.id === id);
const obj = (k: string): number[] => map.objects.flatMap((o, i) => (o.k === k ? [i] : []));
/** Os dois juntos no meio de um lugar, com tudo antes de `until` já vencido. */
function duo(c: number, r: number, until: string, extra: Partial<StorySave> = {}): MatchState {
  return createDungeon({ dungeon: 'floresta', seed: 9, save: { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: def.rooms.map((_, i) => (i < room(until) ? 2 : 0)), lit: [], gone: obj('cage'), frag: 0, uc: 0, duo: true, ...extra } });
}
const swap = (t: number): [Input, Input] => [{ b: t === 0 ? StoryBtn.Swap : 0, a: 0, d: 0 }, { b: 0, a: 0, d: 0 }];
const both = (one: Partial<Input>, two: Partial<Input>): [Input, Input] => [{ b: 0, a: 0, d: 0, ...one }, { a: 0, d: 0, ...two, b: (two.b ?? 0) | StoryBtn.Here }];

describe('dois magos em campo', () => {
  it('as almas só oferecem o que serve a quem está em campo e vai continuar', () => {
    const offered = (dungeon: DungeonId, id: string, free: boolean): Set<string> => {
      const d = DUNGEONS[dungeon], m = MAPS[dungeonMap(dungeon)], k = d.rooms.findIndex((r) => r.id === id), [c, r] = d.rooms[k]!.relic!.at, out = new Set<string>();
      for (let seed = 1; seed <= 25; seed++) {
        const s = createDungeon({ dungeon, seed: seed * 7919, save: { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: d.rooms.map((_, i) => (i < k ? 2 : 0)), lit: [], gone: free ? m.objects.flatMap((o, i) => (o.k === 'cage' ? [i] : [])) : [], frag: 0, uc: 0, ...(free ? { duo: true } : {}) } });
        Object.assign(s.story!, { at: k, wave: 99 }); s.story!.rooms[k] = 1;
        for (let t = 0; t < 60 && !s.story!.offer; t++) run(s, 1);
        for (const o of s.story!.offer!) out.add(RELICS[o.id]!.mage ?? '');
      }
      return out;
    };
    expect(offered('floresta', 'trilha', false)).toEqual(new Set(['', 'necromante']));
    expect(offered('floresta', 'beira', true)).toEqual(new Set(['', 'necromante', 'roberson']));
    expect(offered('vulcao', 'patamar', false)).toEqual(new Set(['', 'necromante']));
    expect(offered('vulcao', 'tempera', true)).toEqual(new Set(['', 'necromante', 'ignara']));
    expect(offered('ruinas', 'espelhos', false)).toEqual(new Set(['', 'necromante']));
    expect(offered('ruinas', 'canal', true)).toEqual(new Set(['', 'necromante', 'nivea']));
    // As lembranças do barqueiro são dele, mesmo servindo a qualquer dupla.
    for (const id of ['lanterna', 'amizade_antiga']) expect(RELICS[id]!.mage).toBe('roberson');
  });
  it('a Floresta se completa do começo ao fim', () => {
    const r = playThrough(7, { dungeon: 'floresta', lag: 6, miss: 0.1, boons: { vida: 3, poder: 3 }, maxDeaths: 20 });
    expect(r.stuck, r.s.story!.rooms.join('')).toBe(false); expect(r.s.story!.over).toBe('vitoria');
    expect(JSON.parse(JSON.stringify(r.s))).toEqual(r.s);
  }, 60_000);
  it('começa sozinho, e a troca só existe depois do resgate', () => {
    const s = createDungeon({ dungeon: 'floresta', seed: 1 }); expect(s.mages[1].ghost).toBe(true);
    run(s, 3, swap); expect(s.story!.lead).toBe(0);
  });
  it('um toque troca uma vez só, e quem conduz é quem recebe os comandos', () => {
    const s = duo(26, 35, 'margem'); run(s, 10, () => [{ b: StoryBtn.Swap, a: 0, d: 0 }, idle[1]]); expect(s.story!.lead).toBe(1);
    const x = s.mages[1].x; run(s, 12, () => [press(Btn.Right), idle[1]]); expect(s.mages[1].x).toBeGreaterThan(x + 20);
  });
  it('com a segunda pessoa presente, a IA larga o mago; quando ela sai, a IA volta', () => {
    const s = duo(26, 35, 'margem'); s.mages[1].x = s.mages[0].x + 90; const x = s.mages[1].x;
    run(s, 40, () => both({}, {})); expect(s.story!.coop).toBe(true); expect(s.mages[1].x).toBeCloseTo(x, 0);
    run(s, 12, () => both({}, { b: Btn.Left })); expect(s.mages[1].x).toBeLessThan(x - 20); expect(s.mages[0].x).toBeCloseTo(26.5 * TILE, 0);
    run(s, 2); expect(s.story!.coop).toBe(false);
  });
  it('as duas pessoas podem pedir a troca', () => {
    const s = duo(26, 35, 'margem'); run(s, 3, (t) => both({}, { b: t === 0 ? StoryBtn.Swap : 0 })); expect(s.story!.lead).toBe(1);
  });
  it('quem cai levanta ao lado do outro; com os dois no chão, acaba', () => {
    const s = duo(26, 35, 'margem'); const kill = (i: 0 | 1): void => { s.mages[i].hp = 0.1; s.mages[i].st = [{ k: 'burn', t: 60, v: 9 }]; };
    kill(0); run(s, 10); expect(s.mages[0].dead).toBe(true); expect(s.story!.lead).toBe(1); expect(s.story!.over).toBe('');
    run(s, s.story!.down[0] + 4); expect(s.mages[0].dead).toBe(false); expect(Math.hypot(s.mages[0].x - s.mages[1].x, s.mages[0].y - s.mages[1].y)).toBeLessThan(80);
    kill(0); kill(1); run(s, 10); expect(s.story!.over).toBe('morte');
  });
});

describe('passagens da Floresta', () => {
  it('só as Raízes acordam o broto, e a ponte cobre o barranco inteiro', () => {
    const i = obj('sprout')[0]!, o = map.objects[i]!, s = duo(Math.floor(o.x / TILE) + 1, Math.floor(o.y / TILE) + 1, 'beira'), gaps = obj('gap').filter((g) => Math.abs(map.objects[g]!.y - o.y) < 60 && Math.abs(map.objects[g]!.x - o.x) < 300);
    expect(gaps.length).toBeGreaterThan(10); expect(gaps.every((g) => s.obj[g]!.hp > 0)).toBe(true);
    run(s, 2, swap); const m = s.mages[1], a = Math.round((Math.atan2(o.y - m.y, o.x - m.x) / (Math.PI * 2)) * 1024) & 1023, d = Math.hypot(o.x - m.x, o.y - m.y);
    const ev = run(s, 50, (t) => [press(t === 0 ? Btn.Skill1 : 0, a, d), idle[1]]);
    expect(ev.some((e) => e.k === 'story' && e.e === 'bridge')).toBe(true); expect(gaps.every((g) => s.obj[g]!.hp === 0)).toBe(true);
  });
  it('só o Roberson entra na água, e leva o outro a bordo até a margem', () => {
    const s = duo(26, 39, 'ilha'), south = (): [Input, Input] => [press(Btn.Down), idle[1]];
    run(s, 60, south); expect(s.mages[0].y).toBeLessThan(41 * TILE);
    run(s, 2, swap); const ev = run(s, 45, south); expect(ev.some((e) => e.k === 'story' && e.e === 'board')).toBe(true); expect(s.mages[0].ghost).toBe(true);
    run(s, 2, swap); expect(s.story!.lead).toBe(1); // a bordo não se troca
    const back = run(s, 120, () => [press(Btn.Up), idle[1]]); expect(back.some((e) => e.k === 'story' && e.e === 'land')).toBe(true); expect(s.mages[0].ghost).toBe(false);
  });
});

describe('a Companhia', () => {
  const foe = (id: string, s: MatchState): MatchState['sums'][number] => { const m = s.mages[0]; s.sums = [{ id: 900, o: 2, s: id, x: m.x + 90, y: m.y, hp: FOES[id]!.hp, t: 9999, f: Math.PI, cd: 0, e: { rise: 0, inv: 0, act: -1, wind: 0, after: 0, rest: 9999, hurt: -99, phase: 1, go: false, st: [], kx: 0, ky: 0 } } as unknown as MatchState['sums'][number]]; return s.sums[0]!; };
  const shoot = (s: MatchState): number => { const f = s.sums[0]!, was = f.hp; run(s, 26, (t) => both({ b: t === 0 ? Btn.Basic : 0, a: Math.round((Math.atan2(f.y - s.mages[0].y, f.x - s.mages[0].x) / (Math.PI * 2)) * 1024) & 1023, d: 120 }, {})); return was - f.hp; };
  it('o escudo do cavaleiro segura de frente e não segura pelas costas', () => {
    const s = duo(24, 36, 'ilha'), f = foe('cavaleiro', s); f.e!.st = [{ k: 'root', t: 999, v: 1 }]; const front = shoot(s);
    const b = duo(24, 36, 'ilha'), g = foe('cavaleiro', b); g.e!.st = [{ k: 'root', t: 999, v: 1 }]; g.f = 0; Object.assign(g.e!, { act: 0, wind: 0, after: 999 }); const open = shoot(b);
    expect(open).toBeGreaterThan(front * 2);
  });
  it('a couraça do Lenhador-Mor só abre com as Raízes de quem joga', () => {
    const s = duo(56, 82, 'patio', { gone: [...obj('cage'), ...obj('sprout')] }); const f = foe('lenhador_mor', s); f.e!.phase = 2; expect(plating(f)).toBe('shut');
    const shut = shoot(s); f.e!.st = [{ k: 'root', t: secs(4), v: 1 }]; expect(plating(f)).toBe('bare'); s.mages[0].cd = [0, 0, 0, 0, 0]; expect(shoot(s)).toBeGreaterThan(shut * 3);
  });
});
