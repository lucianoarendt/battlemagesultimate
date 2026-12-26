import { describe, expect, it } from 'vitest';
import { Btn, MAGES, MAGE_IDS, MAPS, MAP_IDS, NO_INPUT, SUMMONS, TICK_RATE, ULT, ZONES, type MageId, type MatchState, createMatch, freshLastSeen, hurtMage, secs, spec, step, ultReady, viewFor } from '../src/index.ts';
import { fight, idle, press, run, tap } from './helpers.ts';

const CAST = secs(1) + 2, LONG = CAST + secs(9);
const start = (a: MageId, b: MageId = 'roberson'): MatchState => { const s = createMatch({ map: 'floresta', mages: [a, b], seed: 3 }); while (s.phase === 'countdown') step(s, idle); return s; };
/** Solta a suprema com o rival parado e roda até o fim dela. */
const unleash = (id: MageId, at: [number, number, number, number] = [430, 400, 560, 400]): MatchState => { const s = fight(id, 'roberson', { at }); run(s, LONG, tap(Btn.Ult, 0, at[2] - at[0])); return s; };

describe('carga da suprema', () => {
  it('começa vazia e o botão não faz nada antes de encher', () => {
    const s = start('ignara'); expect(s.mages.map((m) => m.uc)).toEqual([0, 0]);
    s.mages[0].uc = 99; const ev = run(s, 40, () => [press(Btn.Ult), { ...NO_INPUT }]);
    expect(ev.some((e) => e.k === 'cast' && e.slot === 4)).toBe(false); expect(s.mages[0].cast).toBeNull();
  });
  it('só o tempo não basta: parado, a rodada inteira rende menos de 10%', () => {
    const s = start('ignara'); run(s, secs(60)); expect(s.mages[0].uc).toBeGreaterThan(5); expect(s.mages[0].uc).toBeLessThan(10);
  });
  it('fugir não carrega: correr rende o mesmo que ficar parado', () => {
    const s = start('ignara'); run(s, secs(20), (t) => [press(t % 60 < 30 ? Btn.Right : Btn.Left), { ...NO_INPUT }]); expect(s.mages[0].uc).toBeCloseTo(s.mages[1].uc);
  });
  it('dano causado enche mais que dano sofrido', () => {
    const s = start('ignara'), was = s.mages.map((m) => m.uc); hurtMage({ s, ev: [] } as never, 1, 40, { x: 0, y: 0, src: 0 });
    expect(s.mages[0].uc - was[0]!).toBeCloseTo(40 * ULT.dealt); expect(s.mages[1].uc - was[1]!).toBeCloseTo(40 * ULT.taken);
  });
  it('dano do cenário não carrega ninguém', () => {
    const s = start('ignara'), was = s.mages.map((m) => m.uc); hurtMage({ s, ev: [] } as never, 1, 40, { x: 0, y: 0, src: -1 }); expect(s.mages.map((m) => m.uc)).toEqual(was);
  });
  it('é uma por rodada, e a barra só volta a encher na seguinte', () => {
    const s = fight('ignara', 'roberson', { at: [430, 400, 560, 400] }); run(s, CAST, tap(Btn.Ult));
    hurtMage({ s, ev: [] } as never, 1, 20, { x: 0, y: 0, src: 0 }); expect(s.mages[0].uc).toBe(0);
    s.mages[0].uc = 100; expect(ultReady(s.mages[0])).toBe(false);
  });
  it('a carga passa de uma rodada para a outra', () => {
    const s = start('ignara'); s.mages[0].uc = 70; s.mages[1].uc = 30; s.mages[1].hp = 0.1; hurtMage({ s, ev: [] } as never, 1, 5, { x: 0, y: 0, src: 0 });
    const round = s.round; for (let i = 0; i < 600 && !(s.round > round && s.phase === 'fight'); i++) step(s, idle);
    expect(s.round).toBe(round + 1); expect(s.mages[0].uc).toBeGreaterThanOrEqual(70); expect(s.mages[0].us).toBe(false); expect(s.mages[1].uc).toBeGreaterThanOrEqual(30);
  });
  it('ser atordoado durante a conjuração cancela a suprema e custa metade da barra', () => {
    const s = fight('ignara', 'nivea', { at: [300, 278, 340, 278] });
    const ev = run(s, CAST + 10, (t) => [t === 0 ? press(Btn.Ult) : { ...NO_INPUT }, t === 3 ? press(Btn.Skill1, 512, 40) : { ...NO_INPUT }]);
    expect(ev.some((e) => e.k === 'cast' && e.m === 0 && e.slot === 4)).toBe(false); expect(s.mages[0].uc).toBeGreaterThanOrEqual(ULT.broken - 1); expect(s.mages[0].uc).toBeLessThan(ULT.broken + 6); expect(s.mages[0].us).toBe(false);
  });
});

describe('jogo limpo', () => {
  for (const id of MAGE_IDS) {
    const ab = MAGES[id].abilities[4];
    it(`${id}: todo golpe da suprema avisa antes`, () => {
      expect(ab.windup).toBeGreaterThanOrEqual(1);
      for (const e of ab.effects) {
        if (e.type === 'zone' && !e.scene && e.damage > 0) expect(spec(ZONES, e.id).delay, e.id).toBeGreaterThanOrEqual(0.5);
        if (e.type === 'summon') { const strike = SUMMONS.get(e.id)?.strike; if (strike) expect(strike.delay).toBeGreaterThanOrEqual(0.5); }
      }
    });
    it(`${id}: não derruba sozinha quem está inteiro, nem parado, em nenhuma arena`, () => {
      for (const map of MAP_IDS) for (const d of [40, 130, 260]) {
        const s = createMatch({ map, mages: [id, 'roberson'], seed: 9 }); while (s.phase === 'countdown') step(s, idle);
        const x = MAPS[map].w / 2, y = MAPS[map].h / 2; Object.assign(s.mages[0], { x: x - d / 2, y, uc: 100 }); Object.assign(s.mages[1], { x: x + d / 2, y });
        run(s, LONG, tap(Btn.Ult, 0, d)); expect(s.mages[1].dead, `${map} ${d}`).toBe(false); expect(s.mages[0].ud).toBeLessThanOrEqual(ULT.cap);
      }
    });
    it(`${id}: dói em quem fica parado`, () => { const s = unleash(id); expect(s.mages[0].ud).toBeGreaterThanOrEqual(20); });
  }
  it('conjurar a suprema revela quem estava invisível', () => {
    const s = fight('cronos', 'roberson'); s.mages[0].st.push({ k: 'invis', t: 60, v: 0 }); const seen = freshLastSeen(s);
    expect(viewFor(s, 1, seen).mages[0].ghost).toBe(true); run(s, 3, tap(Btn.Ult)); expect(viewFor(s, 1, seen).mages[0].ghost).toBeFalsy();
  });
});

describe('cada suprema', () => {
  /** Tipos de área, invocação e tiro que aparecem durante a suprema. */
  const seen = (id: MageId): { ids: Set<string>; s: MatchState } => {
    const s = fight(id, 'roberson', { at: [430, 400, 600, 400] }), ids = new Set<string>();
    for (let t = 0; t < CAST + 6 * TICK_RATE; t++) { step(s, tap(Btn.Ult, 0, 170)(t)); for (const x of [...s.zones, ...s.sums, ...s.proj]) ids.add(x.s); }
    return { ids, s };
  };
  const WHAT: Record<MageId, string[]> = {
    ignara: ['ult_dragon', 'dragon_fire'], nivea: ['ult_storm', 'colossus_slam', 'ice_lance'], necromante: ['ult_gate', 'giant_hand', 'reaper', 'scythe'], roberson: ['ult_tree', 'skull_tree', 'grave_roots'],
    voltaire: ['ult_avatar', 'sky_strike', 'judgment'], cronos: ['ult_clock', 'hour', 'midnight', 'echo', 'echo_hand'], amora: ['ult_cupid', 'heart_rain', 'giant_heart'],
  };
  for (const id of MAGE_IDS) it(`${id}: traz ${WHAT[id].slice(1).join(', ')}`, () => { const { ids } = seen(id); for (const w of WHAT[id]) expect(ids, w).toContain(w); });
  it('o vento da nevasca empurra só o rival', () => {
    const s = fight('nivea', 'ignara', { at: [430, 400, 640, 400] }), x = s.mages[1].x; run(s, CAST + 40, tap(Btn.Ult, 0, 60)); expect(s.mages[1].x).toBeGreaterThan(x + 8); expect(s.mages[0].x).toBe(430);
  });
  it('quem sai do caminho do dragão não se fere', () => {
    const s = fight('ignara', 'roberson', { at: [430, 420, 640, 420] }); run(s, LONG, (t) => [t === 0 ? press(Btn.Ult) : { ...NO_INPUT }, press(t < 70 ? Btn.Up : 0)]); expect(s.mages[1].hp).toBe(100);
  });
});
