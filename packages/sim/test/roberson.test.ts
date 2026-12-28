import { describe, expect, it } from 'vitest';
import { Btn, MAPS, type MageId, type MapId, type MatchState, NO_INPUT, TILE, ULT, botInput, createBot, hasStatus, hazardLevel, liquidAt, secs, step, terrainAt } from '../src/index.ts';
import { fight, press, run, tap } from './helpers.ts';

/** O trecho reto mais comprido de um terreno: começo e quantas casas tem. */
const stretch = (map: MapId, kind: string): { x: number; y: number; n: number } => {
  const m = MAPS[map]; let best = { x: 0, y: 0, n: 0 };
  for (let r = 1; r < m.rows - 1; r++) for (let c = 1; c < m.cols - 1; c++) { let n = 0; while (terrainAt(m, (c + n) * TILE + 16, r * TILE + 16) === kind) n++; if (n > best.n) best = { x: c * TILE + 16, y: r * TILE + 16, n }; }
  return best;
};
const FAR: [number, number] = [80, 720];
/** Anda para a direita por 12 ticks e devolve o quanto andou. */
const stride = (id: MageId, map: MapId, x: number, y: number, btn: number = Btn.Right, ft = 1): number => { const s = fight(id, 'nivea', { map, at: [x, y, ...FAR] }); s.ft = ft; const was = s.mages[0].x; run(s, 12, (t) => [press(t ? Btn.Right : btn), { ...NO_INPUT }]); return s.mages[0].x - was; };
const HIGH = Array.from({ length: 900 }, (_, i) => i).find((ft) => hazardLevel(MAPS.vulcao, 'tide', ft) === 2)!;

describe('Roberson nos líquidos', () => {
  const water = stretch('floresta', 'water'), lava = stretch('vulcao', 'lava'), tide = stretch('vulcao', 'tide'), dry = stride('roberson', 'floresta', 200, 278);
  it('anda 25% mais rápido na água, na lava e na maré cheia', () => {
    expect(stride('roberson', 'floresta', water.x, water.y) / dry).toBeCloseTo(1.25, 1);
    expect(stride('roberson', 'vulcao', lava.x, lava.y) / dry).toBeCloseTo(1.25, 1);
    expect(stride('roberson', 'vulcao', tide.x, tide.y, Btn.Right, HIGH) / dry).toBeCloseTo(1.25, 1);
    expect(stride('roberson', 'vulcao', tide.x, tide.y) / dry).toBeCloseTo(1, 1); // maré baixa é chão
  });
  it('os outros continuam lentos na água', () => { expect(stride('voltaire', 'floresta', water.x, water.y)).toBeLessThan(stride('voltaire', 'floresta', 200, 278) * 0.75); });
  it('a investida vai um pouco mais longe', () => { expect(stride('roberson', 'floresta', water.x, water.y, Btn.Move)).toBeGreaterThan(stride('roberson', 'floresta', 200, 278, Btn.Move) * 1.03); });
  it('nem a lava nem a maré o ferem, mas os outros queimam', () => {
    for (const [at, ft] of [[lava, 1], [tide, HIGH]] as const) for (const id of ['roberson', 'voltaire'] as const) {
      const s = fight(id, 'nivea', { map: 'vulcao', at: [at.x, at.y, ...FAR] }); s.ft = ft; run(s, 45);
      if (id === 'roberson') { expect(s.mages[0].hp).toBe(100); expect(hasStatus(s.mages[0], 'slow')).toBe(false); } else expect(s.mages[0].hp).toBeLessThan(90);
    }
  });
  it('na lava não está a salvo: tiro, magia de fogo e barril o acertam como sempre', () => {
    const hurt = (id: MageId, btn: number): number => { const s = fight(id, 'roberson', { map: 'vulcao', at: [lava.x - 130, lava.y, lava.x + 40, lava.y] }); let low = 100; for (let t = 0; t < 60; t++) { step(s, [press(t % 2 ? 0 : btn, 0, 170), { ...NO_INPUT }]); low = Math.min(low, s.mages[1].hp); } return low; };
    expect(hurt('necromante', Btn.Basic)).toBeLessThan(100); expect(hurt('ignara', Btn.Basic)).toBeLessThan(100); expect(hurt('ignara', Btn.Skill2)).toBeLessThan(100);
    const s = fight('nivea', 'roberson', { map: 'vulcao', at: [...FAR, lava.x, lava.y] }); s.zones.push({ id: ++s.nid, s: 'barrel_boom', o: -1, x: lava.x, y: lava.y, a: 0, t: 0 }); run(s, 40); expect(s.mages[1].hp).toBeLessThan(90);
  });
  it('gelo, abismo e chão seco não são líquidos', () => {
    const s = fight('roberson', 'nivea', { map: 'gelo' }), m = MAPS.gelo; for (let i = 0; i < m.terrain.length; i++) expect(liquidAt(s, m, (i % m.cols) * TILE + 16, Math.floor(i / m.cols) * TILE + 16)).toBe(false);
  });
  it('o bot dele usa a lava, e o do rival não vai atrás', () => {
    const at = (id: MageId, foe: MageId): number => { let n = 0; for (let seed = 1; seed <= 6; seed++) { const s = fight(id, foe, { map: 'vulcao', seed }), a = createBot(seed, 'dificil'), b = createBot(seed + 50, 'dificil'); for (let t = 0; t < 1200; t++) { step(s, [botInput(a, s, 0), botInput(b, s, 1)]); s.mages.forEach((m) => { m.hp = 100; }); s.ft = 1; if (terrainAt(MAPS.vulcao, s.mages[0].x, s.mages[0].y) === 'lava') n++; } } return n / 7200; };
    expect(at('roberson', 'nivea')).toBeGreaterThan(0.08); expect(at('nivea', 'roberson')).toBeLessThan(0.02);
  });
});

describe('espíritos da Floresta Amaldiçoada', () => {
  const cast = (foe: MageId = 'nivea', at: [number, number, number, number] = [430, 400, 600, 400]): MatchState => { const s = fight('roberson', foe, { at }); run(s, 32, tap(Btn.Ult, 0, 170)); return s; };
  const count = (s: MatchState, ticks: number): Record<string, number> => { const ids = new Map<number, string>(); for (let t = 0; t < ticks; t++) { step(s, [{ ...NO_INPUT }, { ...NO_INPUT }]); s.mages[1].hp = 100; for (const p of s.proj) ids.set(p.id, p.s); } const n: Record<string, number> = {}; for (const v of ids.values()) n[v] = (n[v] ?? 0) + 1; return n; };
  it('saem dois corvos, três lobos e um cervo, e um só anel de raízes', () => {
    const s = cast(); expect(s.zones.filter((z) => z.s === 'grave_roots')).toHaveLength(7); expect(count(s, secs(6))).toEqual({ spirit_crow: 2, spirit_wolf: 3, spirit_stag: 1 });
  });
  it('o rumo do cervo trava antes da partida, mesmo que a presa mude de lugar', () => {
    const s = cast('nivea', [430, 400, 640, 400]), seen: number[] = [];
    for (let t = 0; t < secs(5); t++) { step(s, [{ ...NO_INPUT }, { ...NO_INPUT }]); const z = s.zones.find((q) => q.s === 'stag_call' && q.t > 0); if (z && z.t > secs(0.62)) { s.mages[1].y = 300; seen.push(z.a); } }
    expect(new Set(seen).size).toBe(1);
  });
  it('escudo segura o espírito', () => {
    const s = fight('roberson', 'nivea', { at: [430, 400, 600, 400] }), [, foe] = s.mages; s.proj.push({ id: ++s.nid, s: 'spirit_wolf', o: 0, x: 560, y: 400, vx: 330, vy: 0, t: 10, b: 0, h: [] }); foe.st.push({ k: 'shield', t: 90, v: 40 }); run(s, 10); expect(foe.hp).toBe(100); expect(s.proj).toHaveLength(0);
  });
  it('muro segura o espírito, menos no salto de saída', () => {
    const wall = (t: number): boolean => { const s = fight('roberson', 'nivea', { at: [430, 400, 600, 400] }), id = ++s.nid; s.proj.push({ id, s: 'spirit_wolf', o: 0, x: 40, y: 400, vx: -330, vy: 0, t, b: 0, h: [] }); run(s, 3); return s.proj.some((p) => p.id === id); };
    expect(wall(20)).toBe(false); expect(wall(0)).toBe(true);
  });
  it('o dano deles entra no teto e não enche a barra dele', () => {
    const s = cast(); for (let t = 0; t < secs(6); t++) { step(s, [{ ...NO_INPUT }, { ...NO_INPUT }]); s.mages[1].hp = 100; } expect(s.mages[0].ud).toBeGreaterThan(25); expect(s.mages[0].ud).toBeLessThanOrEqual(ULT.cap); expect(s.mages[0].uc).toBeLessThan(3); expect(s.mages[0].us).toBe(false);
  });
  it('o tempo parado da Crona os segura no ar, e eles seguem depois', () => {
    const s = cast('cronos'); for (let t = 0; t < 400 && !s.proj.some((p) => p.s === 'spirit_wolf'); t++) step(s, [{ ...NO_INPUT }, { ...NO_INPUT }]);
    s.halt = { o: 1, s: 'time_bubble', at: s.tick, t: 30, pile: [{ dmg: 0, n: 0 }, { dmg: 0, n: 0 }], foes: [] }; const p = s.proj.find((q) => q.s === 'spirit_wolf')!, { x, y } = p; run(s, 5); const now = s.proj.find((q) => q.id === p.id)!; expect([now.x, now.y]).toEqual([x, y]);
  });
  it('retomar do JSON com espíritos no ar dá o mesmo resultado', () => {
    const s = cast(); run(s, 60); const c = JSON.parse(JSON.stringify(s)) as MatchState; run(s, 150); run(c, 150); expect(c).toEqual(s);
  });
});
