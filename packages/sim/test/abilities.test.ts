import { describe, expect, it } from 'vitest';
import { Btn, MAGES, MAGE_IDS, NO_INPUT, SLOT_BTN, hasStatus, step } from '../src/index.ts';
import { fight, press, run, tap } from './helpers.ts';

describe('toda habilidade', () => {
  for (const id of MAGE_IDS) MAGES[id].abilities.forEach((ab, slot) => {
    it(`${id}: ${ab.name} é liberada e cobra o seu preço`, () => {
      const s = fight(id, 'roberson');
      s.mages[0].hist = [200, 278, 100];
      const ev = run(s, slot === 4 ? 32 : 20, tap(SLOT_BTN[slot]!));
      expect(ev.filter((e) => e.k === 'cast' && e.m === 0 && e.slot === slot)).toHaveLength(1);
      if (slot === 4) { expect(s.mages[0].uc).toBe(0); expect(s.mages[0].us).toBe(true); return; }
      expect(s.mages[0].cd[slot]! > 0 || ab.cooldown < 0.67).toBe(true);
      expect(s.mages[0].mana).toBeLessThan(200);
    });
  });
});

/** Usa a habilidade contra um alvo parado e devolve o estado final. */
function use(id: Parameters<typeof fight>[0], b: number, ticks: number, at?: [number, number, number, number]) {
  const s = fight(id, 'roberson', at ? { at } : {});
  s.mages[0].hp = 50;
  const ev = run(s, ticks, tap(b, 0, s.mages[1].x - s.mages[0].x));
  return { s, me: s.mages[0], foe: s.mages[1], ev };
}
const near: [number, number, number, number] = [200, 278, 260, 278];

describe('necromante', () => {
  it('orbe fere', () => expect(use('necromante', Btn.Basic, 30).foe.hp).toBe(89));
  it('esqueletos perseguem e ferem', () => { const r = use('necromante', Btn.Skill1, 120); expect(r.s.sums).toHaveLength(2); expect(r.foe.hp).toBeLessThan(90); });
  it('dreno fere e cura', () => { const r = use('necromante', Btn.Skill2, 25); expect(r.foe.hp).toBe(83); expect(r.me.hp).toBeCloseTo(58.5); });
  it('passo sombrio desloca e deixa poça', () => { const r = use('necromante', Btn.Move, 2); expect(r.me.x).toBeGreaterThan(330); expect(r.s.zones.map((z) => z.s)).toContain('shadow_pool'); });
});
describe('roberson', () => {
  it('flecha fere', () => expect(use('roberson', Btn.Basic, 30).foe.hp).toBe(88));
  it('raízes prendem', () => {
    const r = use('roberson', Btn.Skill1, 26); expect(r.foe.hp).toBe(91); expect(hasStatus(r.foe, 'root')).toBe(true);
    const x = r.foe.x; run(r.s, 10, () => [{ ...NO_INPUT }, press(Btn.Right)]); expect(r.foe.x).toBe(x);
  });
  it('muralha bloqueia magia inimiga e deixa passar a própria', () => {
    const s = fight('roberson', 'necromante', { at: [200, 278, 400, 278] });
    run(s, 10, tap(Btn.Skill2)); expect(s.walls.length).toBeGreaterThanOrEqual(5);
    run(s, 40, (t) => [press(t === 0 ? Btn.Basic : 0), press(t === 0 ? Btn.Basic : 0, 512)]);
    expect(s.mages[0].hp).toBe(100); expect(s.mages[1].hp).toBe(88);
  });
  it('canoa atropela uma vez só', () => { const r = use('roberson', Btn.Move, 25); expect(r.foe.hp).toBe(86); expect(r.me.x).toBeGreaterThan(300); expect(r.foe.x).toBeGreaterThan(335); });
});
describe('ignara', () => {
  it('bola de fogo fere, explode e queima', () => { const r = use('ignara', Btn.Basic, 60); expect(r.foe.hp).toBeLessThan(89); });
  it('meteoro cai na mira', () => { const r = use('ignara', Btn.Skill1, 35); expect(r.foe.hp).toBeLessThanOrEqual(75); });
  it('sopro acerta de perto com vários', () => expect(use('ignara', Btn.Skill2, 25, near).foe.hp).toBeLessThanOrEqual(88));
  it('rastro deixa brasas', () => { const r = use('ignara', Btn.Move, 12); expect(r.s.zones.filter((z) => z.s === 'ember').length).toBeGreaterThan(2); });
});
describe('nivea', () => {
  it('quatro lascas congelam', () => {
    const s = fight('nivea', 'roberson');
    let frozen = false;
    for (let t = 0; t < 90; t++) { step(s, [press(Btn.Basic, 0, 130), { ...NO_INPUT }]); frozen ||= hasStatus(s.mages[1], 'stun'); }
    expect(frozen).toBe(true);
  });
  it('nova congela em volta', () => { const r = use('nivea', Btn.Skill1, 15, near); expect(r.foe.hp).toBe(87); expect(hasStatus(r.foe, 'stun')).toBe(true); });
  it('nova alcança 130 em qualquer direção, e não mais que isso', () => {
    for (const [x, y] of [[1, 0], [0, 1], [0, -1]] as const) { const hit = (d: number): number => use('nivea', Btn.Skill1, 15, [430, 400, 430 + x * d, 400 + y * d]).foe.hp; expect(hit(130)).toBe(87); expect(hit(140)).toBe(100); }
  });
  it('couraça absorve dano', () => {
    const s = fight('nivea', 'roberson'); run(s, 6, tap(Btn.Skill2));
    run(s, 40, (t) => [{ ...NO_INPUT }, press(t === 0 ? Btn.Basic : 0, 512)]);
    expect(s.mages[0].hp).toBe(100); expect(s.mages[0].st.find((x) => x.k === 'shield')?.v).toBe(18);
  });
  it('deslize deixa trilha', () => { const r = use('nivea', Btn.Move, 14); expect(r.me.x).toBeGreaterThan(300); expect(r.s.zones.some((z) => z.s === 'frost_trail')).toBe(true); });
});
describe('voltaire', () => {
  it('faísca fere e ricocheteia', () => {
    expect(use('voltaire', Btn.Basic, 30).foe.hp).toBe(93);
    const s = fight('voltaire', 'roberson', { at: [200, 278, 900, 700] });
    run(s, 25, tap(Btn.Basic, 512)); expect(s.proj[0]?.vx).toBeGreaterThan(0);
  });
  it('relâmpago avisa antes de cair', () => { expect(use('voltaire', Btn.Skill1, 10).foe.hp).toBe(100); expect(use('voltaire', Btn.Skill1, 18).foe.hp).toBe(79); });
  it('orbe descarrega em área', () => { const s = fight('voltaire', 'roberson', { at: [200, 278, 280, 330] }); run(s, 60, tap(Btn.Skill2)); expect(s.mages[1].hp).toBeLessThan(97); });
  it('telerraio fere quem está perto da saída', () => { const r = use('voltaire', Btn.Move, 6, [200, 278, 230, 278]); expect(r.foe.hp).toBeLessThan(100); expect(r.me.x).toBeGreaterThan(330); });
});
describe('cronos', () => {
  it('ponteiro vai e volta', () => expect(use('cronos', Btn.Basic, 80).foe.hp).toBe(88));
  it('miragem some e deixa cópias', () => { const r = use('cronos', Btn.Skill1, 6); expect(hasStatus(r.me, 'invis')).toBe(true); expect(r.s.sums).toHaveLength(2); });
  it('bolha freia projétil inimigo', () => {
    const s = fight('cronos', 'roberson', { at: [200, 278, 420, 278] }); run(s, 16, tap(Btn.Skill2, 0, 110));
    run(s, 14, (t) => [{ ...NO_INPUT }, press(t === 0 ? Btn.Basic : 0, 512)]);
    expect(s.proj).toHaveLength(1); expect(s.proj[0]!.x).toBeGreaterThan(300);
  });
  it('retrocesso volta no tempo e cura parte', () => {
    const s = fight('cronos', 'roberson'); s.mages[0].hist = [];
    run(s, 80, () => [press(Btn.Left), { ...NO_INPUT }]); const x = s.mages[0].x;
    s.mages[0].hp = 40; run(s, 3, tap(Btn.Move));
    expect(s.mages[0].x).toBeGreaterThan(x + 50); expect(s.mages[0].hp).toBe(70);
  });
});
describe('amora', () => {
  it('coraçãozinho faz curva atrás do rival', () => { const s = fight('amora', 'roberson', { at: [200, 278, 480, 278] }); run(s, 45, tap(Btn.Basic, 40)); expect(s.mages[1].hp).toBe(93); });
  it('beijo encanta: o rival anda até ela e não ataca', () => {
    const s = fight('amora', 'roberson', { at: [200, 278, 380, 278] }); run(s, 26, tap(Btn.Skill1));
    expect(hasStatus(s.mages[1], 'charm')).toBe(true); const x = s.mages[1].x;
    const ev = run(s, 15, () => [{ ...NO_INPUT }, press(Btn.Right | Btn.Basic, 512)]);
    expect(s.mages[1].x).toBeLessThan(x - 25); expect(ev.some((e) => e.k === 'cast' && e.m === 1)).toBe(false);
    run(s, 30); expect(hasStatus(s.mages[1], 'charm')).toBe(false);
  });
  it('a mobilidade quebra o encanto', () => {
    const s = fight('amora', 'roberson', { at: [200, 278, 380, 278] }); run(s, 28, tap(Btn.Skill1));
    run(s, 2, () => [{ ...NO_INPUT }, press(Btn.Move, 512)]);
    expect(hasStatus(s.mages[1], 'charm')).toBe(false); expect(s.mages[1].cd[3]).toBeGreaterThan(0);
  });
  it('escudo protege e cura', () => { const r = use('amora', Btn.Skill2, 60); expect(hasStatus(r.me, 'shield')).toBe(true); expect(r.me.hp).toBeGreaterThan(54); });
  it('laço afasta a Amora e puxa o rival', () => { const r = use('amora', Btn.Move, 20, near); expect(r.me.x).not.toBe(200); expect(r.foe.hp).toBe(93); expect(r.foe.x).toBeLessThan(250); });
});
