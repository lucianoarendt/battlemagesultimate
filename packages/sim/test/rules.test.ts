import { describe, expect, it } from 'vitest';
import { Btn, MAGE_IDS, MAP_IDS, MAPS, type MatchState, NO_INPUT, SUDDEN_DEATH, createBot, botInput, createMatch, forfeit, step } from '../src/index.ts';
import { fight, idle, press, run, tap } from './helpers.ts';

function botMatch(seed: number, i: number): { s: MatchState; minMana: number; minHp: number; ticks: number } {
  const s = createMatch({ map: MAP_IDS[i % 4]!, mages: [MAGE_IDS[i % MAGE_IDS.length]!, MAGE_IDS[(i * 5 + 1 + Math.floor(i / 7)) % MAGE_IDS.length]!], seed });
  const bots = [createBot(seed + 1, 'dificil'), createBot(seed + 2, 'normal')] as const;
  let minMana = Infinity, minHp = Infinity, ticks = 0;
  while (s.phase !== 'matchEnd' && ticks < 30 * 60 * 12) {
    step(s, [botInput(bots[0], s, 0), botInput(bots[1], s, 1)]);
    for (const m of s.mages) { minMana = Math.min(minMana, m.mana); minHp = Math.min(minHp, m.hp); }
    ticks++;
  }
  return { s, minMana, minHp, ticks };
}

describe('regras', () => {
  it('mana e vida nunca ficam negativas e toda partida termina', () => {
    for (let i = 0; i < 24; i++) {
      const r = botMatch(1000 + i, i);
      expect(r.minMana).toBeGreaterThanOrEqual(0);
      expect(r.minHp).toBeGreaterThanOrEqual(0);
      expect(r.s.phase).toBe('matchEnd');
      expect(Math.max(...r.s.score)).toBe(2);
    }
  }, 20_000);
  it('é determinística: mesma semente e entradas dão o mesmo estado', () => {
    expect(JSON.stringify(botMatch(42, 3).s)).toBe(JSON.stringify(botMatch(42, 3).s));
    expect(JSON.stringify(botMatch(43, 3).s)).not.toBe(JSON.stringify(botMatch(42, 3).s));
  });
  it('sobrevive a ida e volta por JSON no meio da partida', () => {
    const a = fight('ignara', 'nivea');
    const inp = (t: number) => [press(Btn.Basic | (t % 40 === 0 ? Btn.Skill1 : 0) | Btn.Up, t % 1024), press(Btn.Basic | Btn.Ult, 512)] as [ReturnType<typeof press>, ReturnType<typeof press>];
    run(a, 60, inp);
    const b = JSON.parse(JSON.stringify(a)) as MatchState;
    run(a, 90, inp); run(b, 90, inp);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });
  it('morre exatamente em 0 de vida', () => {
    const s = fight('necromante', 'roberson');
    s.mages[1].hp = 11; // dano do orbe
    const ev = run(s, 40, tap(Btn.Basic));
    expect(s.mages[1].hp).toBe(0);
    expect(s.mages[1].dead).toBe(true);
    expect(ev.some((e) => e.k === 'death' && e.m === 1)).toBe(true);
    expect(s.score).toEqual([1, 0]);
    expect(s.phase).toBe('roundEnd');
  });
  it('sem mana não conjura e não gasta', () => {
    const s = fight('necromante', 'roberson');
    s.mages[0].mana = 5;
    const ev = run(s, 3, tap(Btn.Basic));
    expect(ev.some((e) => e.k === 'cast')).toBe(false);
    expect(s.mages[0].mana).toBeGreaterThanOrEqual(5);
  });
  it('segurar o ataque respeita a recarga', () => {
    const s = fight('necromante', 'roberson', { at: [200, 336, 200, 700] });
    const ev = run(s, 60, () => [press(Btn.Basic), { ...NO_INPUT }]);
    expect(ev.filter((e) => e.k === 'cast').length).toBe(4);
  });
  it('anda em 8 direções na mesma velocidade', () => {
    for (const b of [Btn.Right, Btn.Right | Btn.Down]) {
      const s = fight('necromante', 'roberson', { at: [200, 300, 900, 700] });
      const { x, y } = s.mages[0];
      run(s, 15, () => [press(b), { ...NO_INPUT }]);
      expect(Math.hypot(s.mages[0].x - x, s.mages[0].y - y)).toBeCloseTo(80, 0);
    }
  });
  it('ninguém sai da arena nem entra em parede', () => {
    for (const map of MAP_IDS) for (const b of [Btn.Up | Btn.Left, Btn.Down | Btn.Right, Btn.Up | Btn.Right, Btn.Left | Btn.Down]) {
      const s = fight('voltaire', 'roberson', { map, at: [MAPS[map].spawns[0].x, MAPS[map].spawns[0].y, 600, 400] });
      run(s, 200, () => [press(b), { ...NO_INPUT }]);
      const m = s.mages[0];
      expect(m.x).toBeGreaterThan(40); expect(m.y).toBeGreaterThan(40);
      expect(m.x).toBeLessThan(MAPS[map].w - 40); expect(m.y).toBeLessThan(MAPS[map].h - 40);
    }
  });
  it('empate repete a rodada sem pontuar', () => {
    const s = fight('necromante', 'roberson');
    s.mages[0].hp = 1; s.mages[1].hp = 1; s.ft = SUDDEN_DEATH - 1;
    step(s, idle);
    expect(s.score).toEqual([0, 0]);
    expect(s.winner).toBe(-1);
    run(s, 200);
    expect(s.phase).toBe('fight');
    expect(s.mages[0].hp).toBe(100);
  });
  it('duas rodadas encerram a partida; desistência também', () => {
    const s = fight('necromante', 'roberson');
    s.mages[1].hp = 1; run(s, 40, tap(Btn.Basic));
    while (s.phase !== 'fight') step(s, idle);
    s.mages[1].dead = true; s.mages[1].hp = 0;
    run(s, 110);
    expect(s.phase).toBe('matchEnd'); expect(s.winner).toBe(0);
    const f = fight('necromante', 'roberson');
    forfeit(f, 0);
    expect(f.phase).toBe('matchEnd'); expect(f.winner).toBe(1);
  });
});
