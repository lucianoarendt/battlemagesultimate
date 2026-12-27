import { describe, expect, it } from 'vitest';
import { Btn, DUNGEONS, type Input, MAPS, type MageId, type MapId, type MatchState, NO_INPUT, SUDDEN_DEATH, type SimEvent, TILE, ULT, ZONES, createDungeon, freshLastSeen, hasStatus, hurtMage, isHidden, secs, spec, viewFor } from '../src/index.ts';
import { fight, press, run } from './helpers.ts';

const BELL = spec(ZONES, 'midnight'), STOP = secs(BELL.halts!);
type At = [number, number, number, number];
/** Põe a badalada a um tick de cair sobre o rival, sem o resto da suprema. */
function bell(s: MatchState, o: 0 | 1 = 0, at: { x: number; y: number } = s.mages[o === 0 ? 1 : 0]): void {
  s.zones.push({ id: ++s.nid, s: 'midnight', o, x: at.x, y: at.y, a: 0, t: secs(BELL.delay) - 1 });
}
const setup = (foe: MageId = 'roberson', opts: { map?: MapId; at?: At } = {}): MatchState => { const s = fight('cronos', foe, { at: [430, 400, 560, 400], ...opts }); return s; };
const stopped = (foe: MageId = 'roberson', opts: { map?: MapId; at?: At } = {}): MatchState => { const s = setup(foe, opts); bell(s); run(s, 1); expect(s.halt).toBeDefined(); return s; };
const both = (a: Partial<Input>, b: Partial<Input>) => (): [Input, Input] => [{ ...NO_INPUT, ...a }, { ...NO_INPUT, ...b }];
const strip = (s: MatchState, i: 0 | 1): string => JSON.stringify(s.mages[i]);
const events = (ev: SimEvent[], e: string): number => ev.filter((x) => x.k === 'halt' && x.e === e).length;

describe('a última badalada', () => {
  it('para o rival por 2 segundos e o solta exatamente depois disso', () => {
    const s = stopped(), was = strip(s, 1); run(s, STOP - 1, both({}, { b: Btn.Left | Btn.Basic, a: 512, d: 90 }));
    expect(strip(s, 1)).toBe(was); expect(s.halt).toBeDefined();
    run(s, 1); expect(s.halt).toBeUndefined(); const x = s.mages[1].x; run(s, 5, both({}, { b: Btn.Right })); expect(s.mages[1].x).toBeGreaterThan(x + 15);
  });
  it('Crona continua andando, atacando e recuperando mana', () => {
    const s = stopped(); s.mages[0].mana = 100; const x = s.mages[0].x, ev = run(s, 30, both({ b: Btn.Left | Btn.Basic }, {}));
    expect(s.mages[0].x).toBeLessThan(x - 60); expect(ev.some((e) => e.k === 'shoot' && e.o === 0)).toBe(true);
  });
  it('avisa por mais de 1 segundo, e quem anda reto desde o aviso escapa, mesmo o mago mais lento', () => {
    expect(BELL.delay).toBeGreaterThanOrEqual(1);
    for (const foe of ['roberson', 'necromante', 'ignara', 'nivea', 'voltaire', 'amora'] as const) {
      const s = fight('cronos', foe, { map: 'cripta', at: [430, 420, 560, 420] }); s.zones.push({ id: ++s.nid, s: 'midnight', o: 0, x: 0, y: 0, a: 0, t: 0 });
      s.mages[1].x = MAPS.cripta.w / 2; s.mages[1].y = MAPS.cripta.h / 2; let hit = true;
      for (const dir of [Btn.Left, Btn.Right, Btn.Up, Btn.Down]) { const c = structuredClone(s), ev = run(c, secs(BELL.delay) + 1, (t) => [{ ...NO_INPUT }, press(t > 3 ? dir : 0)]); if (events(ev, 'miss')) hit = false; }
      expect(hit, foe).toBe(false);
    }
  });
  it('fora da área, no ar, invulnerável ou com a dona caída, o tempo não para', () => {
    const cases: ((s: MatchState) => void)[] = [(s) => { s.mages[1].x += 200; }, (s) => { s.mages[1].st.push({ k: 'air', t: 9, v: 1 }); }, (s) => { s.mages[1].st.push({ k: 'invuln', t: 9, v: 1 }); }];
    for (const change of cases) { const s = setup(); bell(s); change(s); const ev = run(s, 1); expect(s.halt).toBeUndefined(); expect(events(ev, 'miss')).toBe(1); expect(s.mages[1].hp).toBe(100); }
  });
  it('revela quem estava num arbusto ou invisível enquanto está parado', () => {
    const s = setup('cronos'); s.mages[1].kind = 'roberson'; s.mages[1].st.push({ k: 'invis', t: 90, v: 0 }); bell(s); run(s, 1);
    for (let t = 0; t < STOP; t++) { expect(isHidden(s, 1)).toBe(false); run(s, 1); }
    expect(hasStatus(s.mages[1], 'invis')).toBe(false); // o golpe do fim revela, como qualquer outro
  });
});

describe('o dano espera', () => {
  it('nada fere na hora; tudo cai de uma vez no fim, num golpe só', () => {
    const s = stopped('roberson', { at: [430, 400, 480, 400] }), ev = run(s, STOP - 1, both({ b: Btn.Basic, d: 50 }, {}));
    expect(s.mages[1].hp).toBe(100); expect(ev.some((e) => e.k === 'hit' && e.m === 1)).toBe(false);
    const { dmg, n } = s.halt!.pile[1]; expect(n).toBeGreaterThan(2); expect(ev.filter((e) => e.k === 'pend')).toHaveLength(n - 1);
    const end = run(s, 1), late = end.reduce((v, e) => v + (e.k === 'pend' ? e.dmg : 0), 0); // um golpe ainda pode entrar no último instante
    expect(end.filter((e) => e.k === 'hit' && e.m === 1)).toHaveLength(1); expect(100 - s.mages[1].hp).toBeCloseTo(Math.min(dmg + late, ULT.cap));
  });
  it('conta no teto da suprema: não derruba quem está inteiro', () => {
    const s = stopped(); s.mages[0].us = true; s.mages[0].ud = 20; for (let i = 0; i < 20; i++) hurtMage({ s, ev: [] } as never, 1, 30, { x: 0, y: 0, src: 0 });
    run(s, STOP); expect(s.mages[1].hp).toBe(100 - (ULT.cap - 20)); expect(s.mages[0].ud).toBe(ULT.cap);
  });
  it('o poder da runa conta uma vez só', () => {
    const s = stopped(), base = s.halt!.pile[1].dmg; s.mages[0].st.push({ k: 'power', t: 400, v: 0.5 }); hurtMage({ s, ev: [] } as never, 1, 10, { x: 0, y: 0, src: 0 });
    expect(s.halt!.pile[1].dmg).toBeCloseTo(base + 15); run(s, STOP); expect(s.mages[1].hp).toBeCloseTo(100 - base - 15);
  });
  it('o escudo segura o acumulado antes da vida, e não gasta tempo parado', () => {
    const s = setup('nivea'); s.mages[1].st.push({ k: 'shield', t: 40, v: 25 }); bell(s); run(s, 1); const left = s.mages[1].st[0]!.t;
    hurtMage({ s, ev: [] } as never, 1, 30, { x: 0, y: 0, src: 0 }); run(s, STOP - 1); expect(s.mages[1].st[0]).toMatchObject({ k: 'shield', t: left, v: 25 });
    run(s, 1); expect(s.mages[1].hp).toBeCloseTo(100 - (BELL.damage + 30 - 25));
  });
  it('a morte só vem quando o relógio volta', () => {
    const s = setup(); s.mages[1].hp = 3; bell(s); const ev = run(s, STOP); expect(s.mages[1].dead).toBe(false); expect(ev.some((e) => e.k === 'death')).toBe(false);
    const end = run(s, 1); expect(end.some((e) => e.k === 'death')).toBe(true); expect(s.phase).toBe('roundEnd'); expect(s.winner).toBe(0); expect(s.halt).toBeUndefined();
  });
  it('se Crona cai no meio, o relógio volta na hora e o acumulado ainda cai', () => {
    const s = stopped(); s.mages[0].hp = 1; s.mages[0].st.push({ k: 'burn', t: 200, v: 9 }); let t = 0; while (s.halt && t < STOP) { run(s, 1); t++; }
    expect(t).toBeLessThan(STOP); expect(s.mages[0].dead).toBe(true); expect(s.mages[1].hp).toBeLessThan(100); expect(s.winner).toBe(1);
  });
});

describe('o que mais para', () => {
  it('tiros, áreas, invocações, muralhas e chamas do rival', () => {
    const s = setup('necromante', { at: [430, 400, 600, 400] }); s.mages[1].st.push({ k: 'burn', t: 60, v: 9 });
    s.proj.push({ id: 900, s: 'wooden_arrow', o: 1, x: 500, y: 330, vx: -100, vy: 0, t: 0, b: 0, h: [] });
    s.zones.push({ id: 901, s: 'shadow_pool', o: 1, x: 300, y: 300, a: 0, t: 3 }); s.sums.push({ id: 902, s: 'skeleton', o: 1, x: 640, y: 420, hp: 24, t: 200, cd: 0, f: 0 }); s.walls.push({ id: 903, s: 'thorn_wall', o: 1, x: 700, y: 300, hp: 10, t: 90 });
    bell(s); run(s, 1); const snap = (): string => JSON.stringify([s.proj, s.zones.filter((z) => z.o === 1), s.sums, s.walls, s.mages[1]]), was = snap(); run(s, STOP - 1); expect(snap()).toBe(was);
    run(s, 4); expect(snap()).not.toBe(was);
  });
  it('a arena e o relógio da rodada: lava, espinhos, runas, barris e morte súbita', () => {
    const s = setup('roberson', { map: 'vulcao' }); s.ft = SUDDEN_DEATH - 1; bell(s); run(s, 1); expect(s.ft).toBe(SUDDEN_DEATH); // cai no tick da morte súbita: não pode repetir
    const hp = s.mages[0].hp, obj = s.obj.map((o) => o.t - s.tick); run(s, STOP - 1); expect(s.ft).toBe(SUDDEN_DEATH); expect(s.mages[0].hp).toBe(hp);
    s.obj.forEach((o, i) => { if (obj[i]! > 0 && o.t < 1e9) expect(o.t - s.tick, String(i)).toBe(obj[i]); });
    run(s, 40); expect(s.mages[0].hp).toBeLessThan(hp);
  });
  it('quem parou sobre a lava só volta a queimar depois', () => {
    const map = MAPS.vulcao, i = map.terrain.indexOf('lava'), x = (i % map.cols) * TILE + 16, y = Math.floor(i / map.cols) * TILE + 16;
    const s = stopped('roberson', { map: 'vulcao', at: [430, 400, x, y] }), hp = s.mages[1].hp; run(s, STOP - 1); expect(s.mages[1].hp).toBe(hp); run(s, 10); expect(s.mages[1].hp).toBeLessThan(hp);
  });
  it('um barril quebrado durante a parada só explode no fim', () => {
    const s = stopped(); s.zones.push({ id: 990, s: 'barrel_boom', o: -1, x: s.mages[0].x, y: s.mages[0].y, a: 0, t: 0 }); run(s, STOP - 1); expect(s.mages[0].hp).toBe(100); run(s, 8); expect(s.mages[0].hp).toBeLessThan(100);
  });
  it('a suprema do rival pausa e continua de onde parou', () => {
    const s = setup('ignara'); run(s, 10, (t) => [{ ...NO_INPUT }, press(t === 0 ? Btn.Ult : 0, 512)]); const left = s.mages[1].cast!.t; bell(s); run(s, 1); run(s, STOP); expect(s.mages[1].cast).toMatchObject({ slot: 4, t: left - 1 });
    const ev = run(s, left); expect(ev.some((e) => e.k === 'cast' && e.m === 1 && e.slot === 4)).toBe(true);
  });
  it('uma investida sem invulnerabilidade pausa no meio e termina depois', () => {
    const s = setup(); run(s, 3, (t) => [{ ...NO_INPUT }, press(t === 0 ? Btn.Move : 0, 256)]); expect(s.mages[1].dash).not.toBeNull(); bell(s); run(s, 1); const { x, y } = s.mages[1]; run(s, STOP); expect([s.mages[1].x, s.mages[1].y]).toEqual([x, y]); run(s, 4); expect(Math.hypot(s.mages[1].x - x, s.mages[1].y - y)).toBeGreaterThan(8);
  });
  it('a animação dele continua do quadro em que parou', () => {
    const s = setup(); s.mages[1].an = 'skill'; s.mages[1].at = s.tick; bell(s); run(s, 1); const age = s.tick - s.mages[1].at; run(s, STOP); expect(s.tick - s.mages[1].at).toBe(age); expect(s.mages[1].an).toBe('skill');
  });
});

describe('casos de borda', () => {
  it('Retrocesso funciona com o tempo parado', () => {
    const s = setup(); s.mages[0].hist = []; run(s, 80, both({ b: Btn.Left }, {})); bell(s); run(s, 1); const x = s.mages[0].x; s.mages[0].hp = 40; run(s, 2, both({ b: Btn.Move }, {}));
    expect(s.mages[0].x).toBeGreaterThan(x + 10); expect(s.mages[0].hp).toBeGreaterThan(40); expect(s.halt).toBeDefined();
  });
  it('Crona contra Crona: as duas se movem, só o cenário para, e o dano é na hora', () => {
    const s = setup('cronos'); bell(s); run(s, 1); expect(s.halt).toBeDefined(); expect(s.mages[1].hp).toBe(100 - BELL.damage);
    const x = s.mages[1].x, ft = s.ft, uc = (s.mages[1].uc = 10); run(s, 30, both({}, { b: Btn.Right })); expect(s.mages[1].x).toBeGreaterThan(x + 60); expect(s.ft).toBe(ft); expect(s.mages[1].uc).toBe(uc);
    bell(s, 1); const t = s.halt!.t; run(s, 1); expect(s.halt!.t).toBe(t - 1); // a segunda badalada não estica a primeira
  });
  it('o estado é JSON puro, e retomar no meio dá o mesmo resultado', () => {
    const s = stopped(); run(s, 20, both({ b: Btn.Basic }, {})); const c = JSON.parse(JSON.stringify(s)) as MatchState; expect(c).toEqual(s);
    const play = (m: MatchState): string => { run(m, 120, (t) => [press(t % 40 < 5 ? Btn.Basic : Btn.Left), press(Btn.Up)]); return JSON.stringify(m); }; expect(play(c)).toBe(play(s));
  });
  it('quem está parado continua vendo o que já via: Crona invisível segue escondida', () => {
    const s = stopped(); s.mages[0].st.push({ k: 'invis', t: 30, v: 0 }); s.mages[0].rv = 0; expect(viewFor(s, 1, freshLastSeen(s)).mages[0].ghost).toBe(true);
  });
});

describe('na história', () => {
  it('param os inimigos; o aliado e a segunda pessoa, não, e os golpes dos dois caem no fim', () => {
    const def = DUNGEONS.floresta, map = MAPS.masmorra_floresta, r = def.rooms.findIndex((x) => x.id === 'trilha'), [a, b, w, h] = def.rooms[r]!.rect, x = (a + w / 2) * TILE, y = (b + h / 2) * TILE;
    const s = createDungeon({ dungeon: 'floresta', seed: 9, save: { x, y, known: [0, 1, 2, 3, 4], relics: [], rooms: def.rooms.map((_, i) => (i < r ? 2 : 0)), lit: [], gone: map.objects.flatMap((o, i) => (o.k === 'cage' ? [i] : [])), frag: 0, uc: 0, duo: true } });
    s.mages[1].kind = 'cronos'; s.mages[1].x = x; s.mages[1].y = y + 40;
    for (let t = 0; t < 200 && !s.sums.some((sm) => sm.e && sm.e.rise <= 0); t++) run(s, 1);
    const foe = s.sums.find((sm) => sm.e)!; for (const sm of s.sums) if (sm.e) { sm.e.rise = 0; } bell(s, 1, foe); run(s, 1); expect(s.halt?.o).toBe(1);
    const was = JSON.stringify(s.sums.filter((sm) => sm.e)), at = s.mages[0].x; s.mages[0].x = at;
    for (const o of [0, 1]) s.zones.push({ id: ++s.nid, s: 'midnight', o, x: foe.x, y: foe.y, a: 0, t: secs(BELL.delay) - 1 }); // um golpe de cada
    const go = (): [Input, Input] => [press(Btn.Right), { ...press(Btn.Left), b: Btn.Left | 1024 }], x1 = s.mages[1].x, hp = foe.hp;
    run(s, STOP - 1, go); expect(JSON.stringify(s.sums.filter((sm) => sm.e))).toBe(was); expect(Math.abs(s.mages[0].x - at)).toBeGreaterThan(20); expect(Math.abs(s.mages[1].x - x1)).toBeGreaterThan(20); expect(new Set(s.halt!.foes.map((f) => f.b.src))).toEqual(new Set([0, 1]));
    run(s, 1, go); expect(s.halt).toBeUndefined(); expect(s.sums.find((sm) => sm.id === foe.id)?.hp ?? 0).toBeLessThan(hp);
  });
});
