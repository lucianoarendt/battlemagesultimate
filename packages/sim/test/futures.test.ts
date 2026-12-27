import { describe, expect, it } from 'vitest';
import { Btn, DUNGEONS, type Input, MAPS, type MatchState, NO_INPUT, PROJECTILES, TILE, ZONES, canSwap, createDungeon, doublesOf, hasStatus, nextDouble, secs, spec, step, terrainAt } from '../src/index.ts';
import { fight, press, run } from './helpers.ts';

const AT: [number, number, number, number] = [430, 400, 700, 400], NONE = { ...NO_INPUT };
const me = (b: number, a = 0, d = 270) => (): [Input, Input] => [{ b, a, d }, { ...NONE }];
/** Crona com os dois futuros abertos e o botão já solto. */
function split(foe: 'roberson' | 'cronos' = 'roberson', map: 'floresta' | 'vulcao' = 'floresta', at = AT): MatchState {
  const s = fight('cronos', foe, { at, map }); run(s, 5, me(Btn.Skill1)); run(s, 10, me(0)); expect(doublesOf(s, 0)).toHaveLength(2); expect(canSwap(s, 0)).toBe(true); return s;
}
const places = (s: MatchState, i: 0 | 1 = 0): string[] => [s.mages[i], ...doublesOf(s, i)].map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).sort();
const own = PROJECTILES.get('clock_hand')!, theirs = PROJECTILES.get('mirage_hand')!;

describe('Ponteiro', () => {
  it('a ida alcança tanto quanto os outros básicos', () => {
    const reach = (id: string): number => { const p = spec(PROJECTILES, id); return p.speed * (p.boomerang?.out ?? p.life); };
    for (const id of ['soul_orb', 'ice_shard', 'love_heart']) expect(reach('clock_hand')).toBeGreaterThanOrEqual(reach(id) * 0.96);
  });
  it('volta até onde ela está agora, e a volta fere menos', () => {
    const s = fight('cronos', 'roberson', { at: [430, 400, 560, 400] }); run(s, 6, me(Btn.Basic)); s.mages[1].x = 520;
    run(s, 34, me(Btn.Up)); expect(100 - s.mages[1].hp).toBe(own.damage); expect(s.proj[0]!.back).toBe(true);
    const p = s.proj[0]!, to = Math.atan2(s.mages[0].y - p.y, s.mages[0].x - p.x); run(s, 1, me(0)); expect(Math.atan2(p.vy, p.vx)).toBeCloseTo(to, 1); expect(own.boomerang!.damage).toBeLessThan(own.damage);
  });
});

describe('as cópias lutam junto', () => {
  it('atiram quando ela atira, para o mesmo ponto, com pouco dano', () => {
    const s = split(); run(s, 6, me(Btn.Basic)); const shots = s.proj.filter((p) => p.o === 0); expect(shots.map((p) => p.s).sort()).toEqual(['clock_hand', 'mirage_hand', 'mirage_hand']);
    for (const p of shots) { const d = 700 - p.x, y = p.y + (p.vy / p.vx) * d; expect(Math.abs(y - 400)).toBeLessThan(25); } expect(theirs.damage).toBeLessThan(own.damage / 3);
    expect([theirs.speed, theirs.radius, theirs.life, theirs.boomerang!.out]).toEqual([own.speed, own.radius, own.life, own.boomerang!.out]); // voam igual, para não entregar
  });
  it('sem o básico dela, não atiram', () => { const s = split(); run(s, 40, me(Btn.Left)); expect(s.proj).toHaveLength(0); });
  it('o tiro volta para a cópia que atirou, e some se ela já se desfez', () => {
    const s = split(); run(s, 6, me(Btn.Basic)); run(s, 34, me(0)); const p = s.proj.find((x) => x.m !== undefined)!, sm = s.sums.find((x) => x.id === p.m)!; expect(p.back).toBe(true);
    expect(Math.cos(Math.atan2(p.vy, p.vx) - Math.atan2(sm.y - p.y, sm.x - p.x))).toBeGreaterThan(0.99); s.sums = s.sums.filter((x) => x !== sm); run(s, 2, me(0)); expect(s.proj.some((x) => x.id === p.id)).toBe(false);
  });
  it('andam como quem luta: não param, não entram na lava e ficam a uma distância de combate', () => {
    for (const map of ['floresta', 'vulcao'] as const) for (let seed = 0; seed < 6; seed++) {
      const s = split('roberson', map, map === 'floresta' ? AT : [300, 250, 520, 250]); s.mages[1].x += seed * 9; const last = new Map(doublesOf(s, 0).map((d) => [d.id, d.x + d.y * 1e4])); let idle = 0;
      run(s, 100, () => { for (const d of doublesOf(s, 0)) { const v = d.x + d.y * 1e4; if (last.get(d.id) === v) idle++; last.set(d.id, v); expect(terrainAt(MAPS[map], d.x, d.y)).not.toBe('lava'); } return me(0)(); });
      expect(idle).toBeLessThan(8); for (const d of doublesOf(s, 0)) expect(Math.hypot(d.x - s.mages[1].x, d.y - s.mages[1].y)).toBeLessThan(420);
    }
  });
});

describe('trocar de lugar', () => {
  it('segurar o botão não troca; soltar e apertar de novo troca, uma vez só', () => {
    const s = fight('cronos', 'roberson', { at: AT }); const ev = run(s, 40, me(Btn.Skill1)); expect(ev.some((e) => e.k === 'swap')).toBe(false); run(s, 1, me(0));
    const a = run(s, 1, me(Btn.Skill1)); expect(a.filter((e) => e.k === 'swap')).toHaveLength(1); run(s, 3, me(0)); expect(canSwap(s, 0)).toBe(false); expect(run(s, 5, me(Btn.Skill1)).some((e) => e.k === 'swap')).toBe(false);
  });
  it('vai para a cópia mais perto da mira, e a cópia fica no lugar dela com a vida que tinha', () => {
    for (const pick of [0, 1]) {
      const s = split(), to = doublesOf(s, 0)[pick]!, m = s.mages[0]; to.hp = 7; const was = { x: m.x, y: m.y }, at = { x: to.x, y: to.y }, a = Math.round((Math.atan2(to.y - m.y, to.x - m.x) / (Math.PI * 2)) * 1024);
      step(s, me(Btn.Skill1, a, Math.round(Math.hypot(to.x - m.x, to.y - m.y)))()); expect(Math.hypot(m.x - at.x, m.y - at.y)).toBeLessThan(8); expect(Math.hypot(to.x - was.x, to.y - was.y)).toBeLessThan(8); expect(to.hp).toBe(7);
    }
  });
  it('para o rival, as três posições são as mesmas antes e depois', () => { const s = split(), c = structuredClone(s); step(s, me(Btn.Skill1)()); step(c, me(0)()); const [a, b] = [places(s), places(c)].map((l) => l.map((p) => p.split(',').map(Number) as [number, number])); for (const [x, y] of a!) expect(Math.min(...b!.map(([u, v]) => Math.hypot(u - x, v - y)))).toBeLessThan(13); });
  it('ela volta a ser vista na hora, como as outras duas', () => { const s = split(); expect(hasStatus(s.mages[0], 'invis')).toBe(true); step(s, me(Btn.Skill1)()); expect(hasStatus(s.mages[0], 'invis')).toBe(false); });
  it('presa, vale e a raiz fica para trás; atordoada, encantada ou soltando a suprema, não vale', () => {
    const s = split(); s.mages[0].st.push({ k: 'root', t: 60, v: 0 }); expect(run(s, 1, me(Btn.Skill1)).some((e) => e.k === 'swap')).toBe(true); expect(hasStatus(s.mages[0], 'root')).toBe(false);
    for (const k of ['stun', 'charm'] as const) { const q = split(); q.mages[0].st.push({ k, t: 60, v: 0.5 }); expect(run(q, 1, me(Btn.Skill1)).some((e) => e.k === 'swap'), k).toBe(false); expect(q.mages[0].sw).toBe(2); }
    const u = split(); run(u, 3, me(Btn.Ult)); expect(u.mages[0].cast?.slot).toBe(4); expect(run(u, 2, me(Btn.Skill1)).some((e) => e.k === 'swap')).toBe(false);
  });
  it('não gasta mana nem mexe na recarga, e vale no meio do básico', () => { const s = split(); run(s, 1, me(Btn.Basic)); const { mana } = s.mages[0], cd = s.mages[0].cd[1]!; expect(run(s, 1, me(Btn.Basic | Btn.Skill1)).some((e) => e.k === 'swap')).toBe(true); expect(s.mages[0].mana).toBeGreaterThan(mana); expect(s.mages[0].cd[1]).toBe(cd - 1); });
  it('sem cópias vivas, o botão volta ao normal', () => { const s = split(); s.sums = []; run(s, 2, me(0)); expect(s.mages[0].sw).toBeUndefined(); expect(nextDouble(s, 0)).toBeUndefined(); });
  it('Retrocesso continua funcionando depois da troca', () => { const s = split(); run(s, 60, me(Btn.Left)); run(s, 1, me(Btn.Skill1)); const x = s.mages[0].x; run(s, 2, me(Btn.Move)); expect(Math.abs(s.mages[0].x - x)).toBeGreaterThan(20); });
});

describe('com o resto da luta', () => {
  it('Meia-Noite: as cópias andam no tempo parado, o dano delas espera, e dá para trocar', () => {
    const s = split(), z = spec(ZONES, 'midnight'); s.zones.push({ id: ++s.nid, s: 'midnight', o: 0, x: 700, y: 400, a: 0, t: secs(z.delay) - 1 }); run(s, 1, me(0)); expect(s.halt).toBeDefined();
    const was = places(s); s.proj.push({ id: ++s.nid, s: 'mirage_hand', o: 0, x: 670, y: 400, vx: 400, vy: 0, t: 1, b: 0, h: [], m: doublesOf(s, 0)[0]!.id }); const n = s.halt!.pile[1].n;
    run(s, 4, me(0)); expect(places(s)).not.toEqual(was); expect(s.halt!.pile[1].n).toBe(n + 1); expect(s.mages[1].hp).toBe(100); expect(run(s, 1, me(Btn.Skill1)).some((e) => e.k === 'swap')).toBe(true); run(s, 60, me(0)); expect(s.mages[1].hp).toBeLessThanOrEqual(100 - z.damage - theirs.damage);
  });
  it('Crona contra Crona no tempo parado: as cópias das duas continuam andando', () => {
    const s = split('cronos'); run(s, 5, () => [{ ...NONE }, press(Btn.Skill1, 512)]); run(s, 3); expect(doublesOf(s, 1)).toHaveLength(2); s.zones.push({ id: ++s.nid, s: 'midnight', o: 0, x: s.mages[1].x, y: s.mages[1].y, a: 0, t: secs(spec(ZONES, 'midnight').delay) - 1 }); run(s, 1);
    const was = [places(s, 0), places(s, 1)]; run(s, 5); expect(places(s, 0)).not.toEqual(was[0]); expect(places(s, 1)).not.toEqual(was[1]);
  });
  it('Crona contra Crona: cada uma troca só com as próprias cópias', () => {
    const s = split('cronos'); run(s, 5, () => [{ ...NONE }, press(Btn.Skill1, 512)]); run(s, 3); const mine = places(s, 0), ev = run(s, 1, () => [{ ...NONE }, press(Btn.Skill1, 512)]);
    expect(ev.filter((e) => e.k === 'swap').map((e) => (e.k === 'swap' ? e.m : -1))).toEqual([1]); expect(canSwap(s, 0)).toBe(true); expect(mine).toHaveLength(3);
  });
  it('retomar do JSON no meio dá o mesmo resultado', () => { const s = split(), c = JSON.parse(JSON.stringify(s)) as MatchState, play = (m: MatchState): string => { run(m, 130, (t) => me(t === 30 ? Btn.Skill1 : t % 30 < 6 ? Btn.Basic : Btn.Up, t * 3)()); return JSON.stringify(m); }; expect(play(c)).toBe(play(s)); });
  it('na história, as cópias ferem inimigos e nunca o aliado', () => {
    const def = DUNGEONS.floresta, map = MAPS.masmorra_floresta, r = def.rooms.findIndex((x) => x.id === 'trilha'), [a, b, w, h] = def.rooms[r]!.rect, x = (a + w / 2) * TILE, y = (b + h / 2) * TILE;
    const s = createDungeon({ dungeon: 'floresta', seed: 9, save: { x, y, known: [0, 1, 2, 3, 4], relics: [], rooms: def.rooms.map((_, i) => (i < r ? 2 : 0)), lit: [], gone: map.objects.flatMap((o, i) => (o.k === 'cage' ? [i] : [])), frag: 0, uc: 0, duo: true } });
    for (let t = 0; t < 200 && !s.sums.some((sm) => sm.e && sm.e.rise <= 0); t++) run(s, 1);
    const foe = s.sums.find((sm) => sm.e)!, ally = s.mages[1]; foe.e!.rise = 0; foe.e!.inv = 0; const hp = foe.hp, mate = ally.hp; ally.x = foe.x - 30; ally.y = foe.y;
    s.proj.push({ id: ++s.nid, s: 'mirage_hand', o: 0, x: foe.x - 60, y: foe.y - 8, vx: 400, vy: 0, t: 1, b: 0, h: [], m: -5 }); const ev = run(s, 5); expect(foe.hp).toBeLessThan(hp); expect(ev.some((e) => e.k === 'hit' && e.m === 1 && e.dmg === theirs.damage)).toBe(false); expect(mate).toBeGreaterThan(0);
  });
});
