import { describe, expect, it } from 'vitest';
import { BLINK, BRISK, Btn, DUNGEONS, FOES, type Input, MAPS, type MatchState, type StorySave, StoryBtn, TILE, createDungeon, dialAt, dialOf, gapsOf, glassOpen, hourAt, radToAim, secs, sprung, stopped } from '../src/index.ts';
import { playThrough } from './autopilot.ts';
import { run } from './helpers.ts';

const def = DUNGEONS.relogio, map = MAPS.masmorra_relogio, room = (id: string): number => def.rooms.findIndex((r) => r.id === id);
const obj = (k: string, id?: string): number[] => map.objects.flatMap((o, i) => { const r = id ? def.rooms[room(id)]!.rect : [0, 0, map.cols, map.rows]; return o.k === k && o.x > r[0]! * TILE && o.x < (r[0]! + r[2]!) * TILE && o.y > r[1]! * TILE && o.y < (r[1]! + r[3]!) * TILE ? [i] : []; });
/** Entra numa sala com as anteriores vencidas; `wave` já passada das ondas, sem inimigos, salvo quando o teste quer a luta. */
function at(id: string, c: number, r: number, wave = 99, extra: Partial<StorySave> = {}): MatchState {
  const s = createDungeon({ dungeon: 'relogio', seed: 9, boons: {}, save: { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: def.rooms.map((_, i) => (i < room(id) ? 2 : 0)), lit: [], gone: room(id) > room('pendulo') ? obj('cage') : [], spent: 0, frag: 0, best: 0, duo: true, ...extra } as StorySave });
  run(s, 2, () => still()); s.story!.wave = wave; s.sums = []; return s;
}
const still = (one: Partial<Input> = {}): [Input, Input] => [{ b: 0, a: 0, d: 0, ...one }, { b: StoryBtn.Here, a: 0, d: 0 }];
type Foe = MatchState['sums'][number];
function foe(s: MatchState, kind: string, x: number, y: number): Foe {
  const f: Foe = { id: 900 + s.sums.length, o: 2, s: kind, x, y, hp: FOES[kind]!.hp, t: 9999, f: 0, cd: 0, e: { rise: 0, inv: 0, act: -1, wind: 0, after: 0, rest: 9999, phase: 1, kx: 0, ky: 0, st: [], hurt: -99, go: false, ...(FOES[kind]!.clockwork ? { post: { x, y }, coil: 999 } : {}) } };
  s.sums.push(f); return f;
}
const toward = (m: { x: number; y: number }, o: { x: number; y: number }): Partial<Input> => ({ a: radToAim(Math.atan2(o.y - m.y, o.x - m.x)), d: Math.hypot(o.x - m.x, o.y - m.y) });
const beats = (ev: ReturnType<typeof run>): string[] => ev.flatMap((e) => (e.k === 'story' ? [e.e] : []));
const swap = (s: MatchState): void => { run(s, 2, (t) => still({ b: t === 0 ? StoryBtn.Swap : 0 })); };
const toRing = (s: MatchState): string[] => { const t = s.story!.turn!; return beats(run(s, t.len - t.t, () => still())); };

describe('O Relógio Partido', () => {
  it('se completa do começo ao fim, e o estado continua sendo JSON', () => {
    const r = playThrough(2, { dungeon: 'relogio', lag: 6, miss: 0.1, boons: { vida: 3, poder: 3 }, maxDeaths: 20, minutes: 30 });
    expect(r.stuck, r.s.story!.rooms.join('')).toBe(false); expect(r.s.story!.over).toBe('vitoria'); expect(JSON.parse(JSON.stringify(r.s))).toEqual(r.s);
  }, 90_000);
  it('entra-se com o Voltaire, e depois do pêndulo quem acompanha é a Crona', () => {
    expect(createDungeon({ dungeon: 'relogio', seed: 1 }).mages.map((m) => m.kind)).toEqual(['necromante', 'voltaire']); expect(at('escada', 72, 68).mages[1].kind).toBe('cronos');
  });
  it('os outros capítulos não gravam turno nenhum', () => { const s = createDungeon({ dungeon: 'cripta', seed: 1 }); run(s, 30); expect(s.story!.turn).toBeUndefined(); });
});

describe('a sirene', () => {
  it('avisa, toca, devolve o autômato ao posto e não devolve a vida de quem joga', () => {
    const s = at('dormitorio', 40, 73, 1), f = foe(s, 'automato', 1500, 2350), m = s.mages[0]; Object.assign(f, { x: 1560, y: 2300 }); m.hp = 50;
    const t = s.story!.turn!; t.t = t.len - BLINK - 1; expect(beats(run(s, 1, () => still()))).toContain('blinkers'); expect(dialAt(s)).toBeGreaterThan(0.8);
    expect(toRing(s)).toContain('siren'); expect([f.x, f.y]).toEqual([1500, 2350]); expect(m.hp).toBe(50); expect(t.t).toBe(0);
  });
  it('encurta o turno quando não há mais inimigos', () => { const s = at('linha', 8, 71); run(s, 3, () => still()); expect(s.story!.turn!.len).toBeLessThanOrEqual(BRISK); });
  it('o eco refaz os passos e os tiros do turno anterior', () => {
    const s = at('dormitorio', 40, 73, 1); foe(s, 'cuco', 1700, 2150); const m = s.mages[0], x0 = m.x; run(s, 20, (t) => still({ b: Btn.Right | (t === 6 ? Btn.Basic : 0) })); const x1 = m.x; toRing(s);
    const echo = s.sums.find((x) => x.s === 'eco' && x.o === 0)!; expect(Math.abs(echo.x - x0)).toBeLessThan(12); let shot = false; for (let i = 0; i < 30; i++) { run(s, 1, () => still()); shot ||= s.proj.some((p) => p.s === 'eco_tiro'); } expect(shot).toBe(true); expect(Math.abs(echo.x - x1)).toBeLessThan(14);
  });
  it('carimbado, o eco trabalha para a Companhia; vencido o Apontador, não', () => {
    const go = (clean: boolean): string[] => { const s = at('dormitorio', 40, 73, 1); foe(s, 'cuco', 1700, 2150); run(s, 9, () => still()); s.story!.turn!.mark = [true, false]; if (clean) { const f = foe(s, 'apontador', 1650, 2300); f.hp = 0; run(s, 2, () => still()); } toRing(s); return s.sums.filter((x) => x.tp !== undefined).map((x) => x.s); };
    expect(go(false)).toContain('eco_roubado'); expect(go(true)).toEqual(['eco', 'eco']);
  });
  it('no turno da noite todo eco é roubado', () => { const s = at('noite', 97, 74, 1); foe(s, 'cuco', 3000, 2150); run(s, 9, () => still()); toRing(s); expect(s.sums.filter((x) => x.tp !== undefined).every((x) => x.s === 'eco_roubado')).toBe(true); });
  it('o Relâmpago na corneta adianta o toque; a Faísca, não', () => {
    const go = (b: number): string[] => { const s = at('linha', 12, 65, 1); foe(s, 'cuco', 300, 2450); swap(s); const m = s.mages[1], h = map.objects[obj('horn', 'linha')[0]!]!; Object.assign(m, { x: h.x, y: h.y + 120, mana: 200 }); s.story!.turn!.t = secs(6); return beats(run(s, 25, (t) => still({ b: t === 0 ? b : 0, ...toward(m, h) }))); };
    expect(go(Btn.Skill1)).toContain('siren'); expect(go(Btn.Basic)).not.toContain('siren');
  });
});

describe('as passagens', () => {
  it('a alavanca segurada num turno fica com o eco no turno seguinte, e a grade abre', () => {
    const s = at('linha', 8, 71), lever = obj('lever', 'linha')[0]!, grate = obj('grate', 'linha'), o = map.objects[lever]!, m = s.mages[0]; expect(s.obj[grate[0]!]!.hp).toBe(1);
    Object.assign(m, { x: o.x, y: o.y }); expect(beats(run(s, 5, () => still()))).toContain('lever'); expect(grate.every((i) => s.obj[i]!.hp === 0)).toBe(true);
    Object.assign(m, { x: o.x + 120, y: o.y }); run(s, 3, () => still()); expect(s.obj[grate[0]!]!.hp).toBe(1); toRing(s); run(s, 5, () => still()); expect(s.obj[grate[0]!]!.hp).toBe(0);
  });
  it('o Retrocesso reergue a ponte até a próxima sirene, e quem estava em cima volta à beira', () => {
    const s = at('escada', 70, 68, 0), i = obj('stump')[0]!, gaps = gapsOf(map, i), o = map.objects[i]!; swap(s); const m = s.mages[1]; Object.assign(m, { x: o.x + 20, y: o.y + 30, mana: 200 }); run(s, 8, () => still());
    expect(gaps.length).toBeGreaterThan(5); expect(s.obj[gaps[0]!]!.hp).toBe(1); expect(beats(run(s, 3, (t) => still({ b: t === 0 ? Btn.Move : 0 })))).toContain('rebuild'); expect(gaps.every((g) => s.obj[g]!.hp === 0)).toBe(true);
    const g = map.objects[gaps[Math.floor(gaps.length / 2)]!]!; const hp = m.hp; Object.assign(m, { x: g.x, y: g.y }); expect(toRing(s)).toContain('fallen'); expect(m.y).toBeGreaterThan(g.y + 60); expect(m.hp).toBeLessThan(hp); expect(s.obj[gaps[0]!]!.hp).toBe(1);
  });
  it('a Bolha na roldana, na hora da sirene, segura a ponte da saída', () => {
    const go = (b: number): number => { const s = at('escada', 70, 57), i = obj('pulley')[0]!, o = map.objects[i]!; swap(s); const m = s.mages[1]; Object.assign(m, { x: o.x, y: o.y + 100, mana: 200 }); run(s, 3, () => still()); const t = s.story!.turn!; t.t = t.len - 40; run(s, 45, (n) => still({ b: n === 0 ? b : 0, ...toward(m, o) })); return s.obj[i]!.v; };
    expect(go(Btn.Skill2)).toBe(1); expect(go(0)).toBe(0);
  });
  it('a engrenagem parada deixa passar esqueletos, e só eles', () => {
    const s = at('engrenagens', 83, 34), g = map.objects[obj('gear')[2]!]!; swap(s); const m = s.mages[1]; Object.assign(m, { x: g.x, y: g.y + 110, mana: 200 }); run(s, 14, (t) => still({ b: t === 0 ? Btn.Skill2 : 0, ...toward(m, g) })); expect(obj('gear').every((i) => s.obj[i]!.v)).toBe(true);
    const y = g.y; Object.assign(m, { x: g.x, y: y + 40 }); run(s, 30, () => still({ b: Btn.Up })); expect(m.y).toBeGreaterThan(y);
  });
  it('a corda do autômato acaba, ele para e apanha mais; o Dá-corda o levanta', () => {
    const s = at('dormitorio', 40, 73, 1), f = foe(s, 'automato', 1500, 2350); f.e!.coil = 2; run(s, 4, () => still()); expect(stopped(f)).toBe(true); const d = foe(s, 'dacorda', 1540, 2350); d.e!.rest = 0;
    expect(beats(run(s, 60, () => still()))).toContain('wound'); expect(stopped(f)).toBe(false);
  });
});

describe('o Cronômetro', () => {
  const fight = (): [MatchState, Foe] => { const s = at('mostrador', 50, 22, 0); run(s, 40, () => still()); const f = s.sums.find((x) => x.s === 'cronometro')!; Object.assign(f.e!, { rise: 0, inv: 0 }); run(s, 1, () => still()); return [s, f]; };
  const safe = (s: MatchState): void => { for (const m of s.mages) m.hp = 100; };
  it('repete no turno seguinte os golpes do turno que passou, no mesmo instante', () => {
    const [s] = fight(), t = s.story!.turn!; while (t.t < t.len - 1) { run(s, 1, () => still()); safe(s); } const log = s.story!.clock!.log.map((k) => ({ ...k })); expect(log.length).toBeGreaterThan(3); run(s, 1, () => still()); expect(s.story!.clock!.old).toEqual(log);
  });
  it('a Bolha sobre uma hora apaga o golpe que ela guardava', () => {
    const [s] = fight(), c = s.story!.clock!, d = dialOf(s)!, p = hourAt(d, 4), t = s.story!.turn!; c.log = [{ t: 20, a: 0, h: 4, r: 0 }, { t: 60, a: 0, h: 9, r: 0 }]; s.zones.push({ id: 7000, s: 'time_bubble', o: 1, x: p.x, y: p.y, a: 0, t: 30 } as unknown as MatchState['zones'][number]); t.t = t.len - 1; run(s, 1, () => still()); expect(c.old.map((k) => k.h)).toEqual([9]);
  });
  it('fica sem corda no fim do turno, com o peito aberto', () => { const [s, f] = fight(), t = s.story!.turn!; expect(glassOpen(f) && sprung(f)).toBe(false); t.t = t.len - secs(3); run(s, 3, () => still()); expect(sprung(f)).toBe(true); expect(glassOpen(f)).toBe(true); });
  it('enche a barra na metade, uma vez só, e depois cala a sirene', () => {
    const [s, f] = fight(); f.hp = FOES.cronometro!.hp / 2; expect(beats(run(s, 2, () => still()))).toContain('rewound'); expect(f.hp).toBe(FOES.cronometro!.hp);
    f.e!.inv = 0; run(s, 4, () => still()); expect(s.story!.clock!.next.length).toBeGreaterThanOrEqual(2); f.e!.inv = 0; f.hp = FOES.cronometro!.hp / 2; expect(beats(run(s, 2, () => still()))).toContain('present'); expect(s.story!.turn!.off).toBe(true); expect(s.mages.map((m) => m.uc)).toEqual([100, 100]); expect(f.hp).toBeLessThan(FOES.cronometro!.hp);
  });
  it('só cai quando magos diferentes puxam as duas alavancas', () => {
    const [s, f] = fight(); Object.assign(f.e!, { phase: 3, inv: 0 }); s.story!.clock!.part = 3; s.story!.turn!.off = true; f.hp = 1; expect(beats(run(s, 2, () => still()))).toContain('exit');
    const [a, b] = obj('lever', 'mostrador').map((i) => map.objects[i]!), go = (w: 0 | 1, o: { x: number; y: number }): string[] => { Object.assign(s.mages[w], { x: o.x, y: o.y }); return beats(run(s, 4, () => still())); };
    expect(go(0, a!)).toContain('lever'); expect(go(0, b!)).not.toContain('lever'); swap(s); expect(go(1, b!)).toContain('lever'); run(s, 60, () => still()); expect(s.story!.over).toBe('vitoria');
  });
});
