import { describe, expect, it } from 'vitest';
import { ALTAR_CHARGE, Btn, MAPS, MAP_IDS, type MapId, type MatchState, NO_INPUT, type ObjectKind, freshLastSeen, hasStatus, hazardLevel, isHidden, viewFor } from '../src/index.ts';
import { fight, press, run, tap } from './helpers.ts';

const find = (map: MapId, k: ObjectKind, nth = 0) => {
  const list = MAPS[map].objects.map((o, i) => ({ ...o, i })).filter((o) => o.k === k);
  return list[nth]!;
};
const place = (s: MatchState, i: 0 | 1, x: number, y: number) => Object.assign(s.mages[i], { x, y });
const cell = (map: MapId, ch: string) => {
  const g = MAPS[map].grid; const r = g.findIndex((row) => row.includes(ch));
  return { x: g[r]!.indexOf(ch) * 32 + 16, y: r * 32 + 16 };
};

describe('mapas', () => {
  it('são maiores que 512x480 e todo canto livre é alcançável', () => {
    for (const id of MAP_IDS) {
      const m = MAPS[id];
      expect(m.w).toBeGreaterThan(512); expect(m.h).toBeGreaterThan(480);
      const open = (r: number, c: number) => !'#To'.includes(m.grid[r]?.[c] ?? '#');
      const seen = new Set<number>(); const start = Math.floor(m.spawns[0].y / 32) * m.cols + Math.floor(m.spawns[0].x / 32);
      const queue = [start]; seen.add(start);
      while (queue.length) { const i = queue.pop()!; for (const n of [i + 1, i - 1, i + m.cols, i - m.cols]) if (!seen.has(n) && open(Math.floor(n / m.cols), n % m.cols)) { seen.add(n); queue.push(n); } }
      const total = m.grid.join('').split('').filter((ch) => !'#To'.includes(ch)).length;
      expect(seen.size, id).toBe(total);
    }
  });
});

describe('objetos interativos', () => {
  it('barril explode com tiro, fere os dois e renasce', () => {
    const b = find('floresta', 'barrel');
    const s = fight('necromante', 'roberson', { at: [b.x - 70, b.y, b.x + 40, b.y] });
    const ev = run(s, 30, tap(Btn.Basic));
    expect(ev.some((e) => e.k === 'break' && e.i === b.i)).toBe(true);
    expect(s.mages[1].hp).toBeLessThan(80); expect(s.mages[0].hp).toBeLessThan(80);
    place(s, 0, 100, 400); place(s, 1, 100, 700); run(s, 560);
    expect(s.obj[b.i]!.hp).toBe(1);
  });
  it('cristal quebra e devolve mana', () => {
    const c = find('floresta', 'crystal'); const s = fight('necromante', 'roberson', { at: [c.x + 80, c.y, 900, 700] });
    s.mages[0].mana = 60;
    const ev = run(s, 60, () => [press(Btn.Basic, 512), { ...NO_INPUT }]);
    expect(ev.some((e) => e.k === 'break' && e.i === c.i)).toBe(true); expect(s.mages[0].mana).toBeGreaterThan(80);
  });
  it('arbusto esconde de longe, revela de perto e ao atacar; a visão do rival não vaza a posição', () => {
    const b = find('floresta', 'bush'); const s = fight('necromante', 'roberson', { at: [b.x, b.y, b.x + 300, b.y + 60] });
    const seen = freshLastSeen(s); seen[0] = { x: 1, y: 2, aim: 3 };
    expect(isHidden(s, 0)).toBe(true);
    const v = viewFor(s, 1, seen); expect(v.mages[0]).toMatchObject({ x: 1, y: 2, ghost: true }); expect(viewFor(s, 0, seen)).toBe(s);
    place(s, 1, b.x + 40, b.y); expect(isHidden(s, 0)).toBe(false);
    place(s, 1, b.x + 300, b.y); run(s, 8, tap(Btn.Basic)); expect(isHidden(s, 0)).toBe(false);
  });
  it('explosão corta arbusto', () => {
    const b = find('floresta', 'bush'); const s = fight('ignara', 'roberson', { at: [b.x, b.y + 130, 900, 700] });
    run(s, 40, tap(Btn.Skill1, 768, 130)); expect(s.obj[b.i]!.hp).toBe(0);
  });
  it('portal leva ao par, com espera', () => {
    const p = find('cripta', 'portal'); const to = MAPS.cripta.objects[p.link!]!;
    const s = fight('necromante', 'roberson', { map: 'cripta', at: [p.x, p.y, 200, 336] });
    const ev = run(s, 5); expect(s.mages[0]).toMatchObject({ x: to.x, y: to.y }); expect(ev.filter((e) => e.k === 'portal')).toHaveLength(1);
  });
  it('runas curam, dão mana e poder', () => {
    const r = find('floresta', 'rune');
    for (const v of [0, 1, 2]) {
      const s = fight('necromante', 'roberson', { at: [r.x, r.y, 900, 700] });
      Object.assign(s.obj[r.i]!, { hp: 1, v }); s.mages[0].hp = 50; s.mages[0].mana = 10; run(s, 1);
      if (v === 0) expect(s.mages[0].hp).toBe(75);
      if (v === 1) expect(s.mages[0].mana).toBeGreaterThan(110);
      if (v === 2) { expect(hasStatus(s.mages[0], 'power')).toBe(true); s.mages[0].mana = 100; place(s, 0, 200, 278); place(s, 1, 300, 278); run(s, 25, tap(Btn.Basic)); expect(s.mages[1].hp).toBeCloseTo(85.15); }
      expect(s.obj[r.i]!.hp).toBe(0);
    }
  });
  it('cogumelo arremessa', () => {
    const m = find('floresta', 'mushroom'); const s = fight('necromante', 'roberson', { at: [m.x - 40, m.y, 900, 700] });
    run(s, 26, () => [press(Btn.Right), { ...NO_INPUT }]); expect(s.mages[0].x).toBeGreaterThan(m.x + 90);
  });
  it('altar carregado solta almas no rival', () => {
    const a = find('cripta', 'altar'); const s = fight('necromante', 'roberson', { map: 'cripta', at: [a.x, a.y, a.x + 150, a.y] });
    const ev = run(s, ALTAR_CHARGE + 90); expect(ev.some((e) => e.k === 'altar' && e.m === 0)).toBe(true); expect(s.mages[1].hp).toBeLessThan(90);
  });
  it('espelho devolve a magia', () => {
    const x = find('gelo', 'mirror'); const s = fight('necromante', 'roberson', { map: 'gelo', at: [x.x - 90, x.y, 900, 700] });
    run(s, 40, tap(Btn.Basic)); expect(s.mages[0].hp).toBe(89);
  });
});

describe('perigos do terreno', () => {
  const hurtOn = (map: MapId, ch: string, ticks: number, ft = 0) => {
    const c = cell(map, ch); const s = fight('necromante', 'roberson', { map, at: [c.x, c.y, 600, 700] });
    s.ft = ft; run(s, ticks); return s.mages[0].hp;
  };
  it('lava fere sempre; crosta só na maré alta', () => {
    expect(hurtOn('vulcao', 'L', 30)).toBeLessThan(92);
    expect(hurtOn('vulcao', '-', 30)).toBe(100);
    expect(hurtOn('vulcao', '-', 30, 11 * 30 + 5)).toBeLessThan(92);
    expect(hazardLevel(MAPS.vulcao, 'tide', 10 * 30)).toBe(1);
  });
  it('pedras caem no vulcão', () => { const s = fight('necromante', 'roberson', { map: 'vulcao' }); run(s, 9 * 30 + 20); expect(s.zones.some((z) => z.s === 'volcano_rock')).toBe(true); });
  it('espinhos seguem o ritmo', () => { expect(hurtOn('cripta', '^', 60)).toBe(100); expect(hurtOn('cripta', '^', 30, 112)).toBeLessThan(92); });
  it('água atrasa e gelo escorrega', () => {
    const w = cell('floresta', '~'); const s = fight('necromante', 'roberson', { at: [w.x, w.y, 900, 700] });
    run(s, 5, () => [press(Btn.Down), { ...NO_INPUT }]); expect(s.mages[0].vy).toBeLessThan(110);
    const g = fight('necromante', 'roberson', { map: 'gelo', at: [500, 336, 900, 700] });
    run(g, 40, () => [press(Btn.Right), { ...NO_INPUT }]); const x = g.mages[0].x; run(g, 15); expect(g.mages[0].x).toBeGreaterThan(x + 20);
  });
});
