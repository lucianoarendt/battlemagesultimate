import { describe, expect, it } from 'vitest';
import { Btn, DUNGEONS, type DungeonId, type Input, MAPS, type MatchState, NO_INPUT, StoryBtn, WISP, createDungeon, dungeonMap, secs, step } from '../src/index.ts';

const idle: Input = { ...NO_INPUT }, vela = (b = 0, a = 0): Input => ({ b: b | StoryBtn.Here, a, d: 100 });
const start = (dungeon: DungeonId = 'cripta'): MatchState => createDungeon({ dungeon, seed: 7 });
const run = (s: MatchState, n: number, one: Input, two: Input) => Array.from({ length: n }, () => step(s, [one, two])).flat();

describe('a Vela', () => {
  it('só existe enquanto a segunda pessoa está lá', () => {
    const s = start(); run(s, 5, idle, idle); expect(s.story!.wisp).toBeUndefined();
    run(s, 1, idle, vela()); expect(s.story!.wisp).toBeDefined(); expect(s.story!.coop).toBe(true);
    run(s, 1, idle, idle); expect(s.story!.wisp).toBeUndefined();
  });
  it('voa por cima das paredes, mas nunca longe do herói', () => {
    const s = start(); run(s, 200, idle, vela(Btn.Left | Btn.Up)); const w = s.story!.wisp!, [m] = s.mages;
    expect(w.x).toBeGreaterThanOrEqual(Math.max(0, m.x - WISP.reach.x)); expect(w.y).toBeGreaterThanOrEqual(Math.max(0, m.y - WISP.reach.y)); expect(m.x - w.x).toBeGreaterThan(120);
    run(s, 90, idle, vela(Btn.Right)); expect(s.story!.wisp!.x).toBeCloseTo(m.x + WISP.reach.x, 0);
  });
  it('ampara o herói de perto, e demora a poder de novo', () => {
    const s = start(); run(s, 1, idle, vela()); const ev = run(s, 1, idle, vela(Btn.Skill1)); expect(ev.some((e) => e.k === 'story' && e.e === 'wisp' && e.v === 1)).toBe(true);
    expect(s.mages[0].st.find((x) => x.k === 'shield')?.v).toBe(WISP.shield.v); expect(s.story!.wisp!.guard).toBe(secs(WISP.guard));
    const again = run(s, secs(WISP.guard) - 1, idle, vela(Btn.Skill1)); expect(again.some((e) => e.k === 'story' && e.e === 'wisp')).toBe(false);
    run(s, 60, idle, vela(Btn.Left)); const far = run(s, 30, idle, vela(Btn.Skill1)); expect(far.some((e) => e.k === 'story' && e.e === 'wisp')).toBe(false); expect(s.story!.wisp!.guard).toBe(0);
  });
  it('fere pouco: sozinha, não limpa a primeira sala no tempo em que o herói limparia', () => {
    const s = start(); run(s, 1, { ...idle, b: Btn.Right }, vela()); let hits = 0, dealt = 0;
    for (let i = 0; i < 300; i++) { const f = s.sums.find((x) => x.e && x.hp > 0), w = s.story!.wisp!; s.mages[0].hp = 100; const a = f ? Math.round(((Math.atan2(f.y - w.y, f.x - w.x) + Math.PI * 2) / (Math.PI * 2)) * 1024) % 1024 : 0; for (const e of step(s, [idle, vela(Btn.Basic, a)])) if (e.k === 'foehit') { hits++; dealt += e.dmg; } }
    expect(hits).toBeGreaterThan(2); expect(dealt / hits).toBeLessThanOrEqual(WISP.spark * 5); expect(dealt / 10).toBeLessThan(5);
  });
  it('não abre sala, altar nem escolhe relíquia: só o herói faz isso', () => {
    const s = start(), [m] = s.mages; s.story!.rooms[0] = 2; const room = DUNGEONS.cripta.rooms[1]!, [c, r] = room.rect; m.x = (c - 1.5) * 32; m.y = (r + 4.5) * 32;
    run(s, 60, idle, vela(Btn.Right)); expect(s.story!.wisp!.x).toBeGreaterThan((c + 1) * 32); expect(s.story!.at).toBe(-1);
  });
  it('ninguém mira nela, e o herói caído acaba a tentativa mesmo com ela ali', () => {
    const s = start(); run(s, 2, idle, vela()); s.mages[0].hp = 0; s.mages[0].dead = true; run(s, 2, idle, vela(Btn.Basic)); expect(s.story!.over).toBe('morte');
  });
  it('sai de cena quando o mago do capítulo entra, e não existe onde já há dois', () => {
    for (const d of ['floresta', 'parque'] as const) { const s = start(d); run(s, 3, idle, vela()); expect(s.story!.wisp).toBeDefined(); s.story!.duo = true; Object.assign(s.mages[1], { dead: false, ghost: false }); run(s, 1, idle, vela()); expect(s.story!.wisp).toBeUndefined(); }
    const s = start('vulcao'); run(s, 3, idle, vela()); expect(s.story!.wisp).toBeUndefined();
  });
  it('sem segunda pessoa, a dungeon corre igual à de antes', () => {
    const a = start(), b = start(); run(a, 300, { ...idle, b: Btn.Right }, idle); run(b, 1, { ...idle, b: Btn.Right }, idle); run(b, 299, { ...idle, b: Btn.Right }, idle); expect(a).toEqual(b); expect(MAPS[dungeonMap('cripta')].objects.length).toBe(a.obj.length);
  });
});
