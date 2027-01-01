import { describe, expect, it } from 'vitest';
import { Btn, DUEL, DUNGEONS, FOES, IDLE_WHEEL, type Input, LAWN, LENT, type MatchState, type SimEvent, type StorySave, StoryBtn, createDungeon, grilleOpen, secs } from '../src/index.ts';
import { playThrough } from './autopilot.ts';
import { run } from './helpers.ts';

const def = DUNGEONS.gramado, last = def.rooms.length - 1;
type P = { x: number; y: number };
const press = (one: Partial<Input> = {}, two?: Partial<Input>): [Input, Input] => [{ b: 0, a: 0, d: 0, ...one }, { a: 0, d: 0, ...two, b: two ? StoryBtn.Here | (two.b ?? 0) : 0 }];
const saved = (at: P, more: Partial<StorySave> = {}): StorySave => ({ ...at, known: [0, 1, 2, 3, 4], relics: ['manto_antigo'], rooms: def.rooms.map((_, i) => (i < last ? 2 : 0)), lit: [], gone: [], frag: 0, uc: 0, ...more });
const beats = (ev: SimEvent[]): string[] => ev.flatMap((e) => (e.k === 'story' ? [`${e.e}${e.v}`] : []));
const hp0 = FOES['barao']!.hp;

/** O herói no gramado, o Barão ainda de costas. */
function lawn(): MatchState { const s = createDungeon({ dungeon: 'gramado', seed: 6, save: saved({ x: LAWN.service.x, y: LAWN.service.y }) }); run(s, 3, () => press()); return s; }
const baron = (s: MatchState) => s.sums.find((f) => f.s === 'barao')!;
/** Segura o herói num lugar, sem deixar que ele caia. */
const hold = (s: MatchState, p: P, b = 0) => (): [Input, Input] => { Object.assign(s.mages[0], { x: p.x, y: p.y, kx: 0, ky: 0, hp: 100 }); return press({ b }); };
/** Até a roda da recusa. */
function ring(): MatchState { const s = lawn(); run(s, 60, hold(s, { x: LAWN.trims.x, y: LAWN.trims.y + 60 })); baron(s).hp = hp0 / 2; run(s, 40, () => press()); return s; }
const duel = (more: Partial<StorySave> = {}): MatchState => createDungeon({ dungeon: 'gramado', seed: 6, save: saved(LAWN.corners[0]!, { duel: true, ...more }) });
/** Um acerto de `by` no outro, sem passar pelo orbe. */
function hit(s: MatchState, by: 0 | 1, two?: Partial<Input>): string[] { s.story!.safe = [0, 0]; s.mages[by ? 0 : 1].hp -= 20; s.proj = []; return beats(run(s, 1, () => press({}, two))); }

describe('o Barão, nos encaixes', () => {
  it('espera de costas até alguém chegar perto', () => {
    const s = lawn(), l = s.story!.lawn!; expect(l.stage).toBe('encaixes'); run(s, 90, () => press()); expect(l.baron!.mode).toBe('espera'); expect(baron(s).hp).toBe(hp0); expect(beats(run(s, 2, hold(s, { x: LAWN.trims.x, y: LAWN.trims.y + 60 })))).toContain('meet0');
  });
  it('quem chega antes tranca o encaixe, abre o peito dele e recebe uma magia, uma vez por mago', () => {
    const s = lawn(), l = s.story!.lawn!; run(s, 2, hold(s, { x: LAWN.trims.x, y: LAWN.trims.y + 60 })); const o = LAWN.sockets[0]!, ev: string[] = []; for (let t = 0; t < 400 && l.baron!.mode !== 'preso'; t++) ev.push(...beats(run(s, 1, hold(s, o))));
    expect(l.baron!.to).toBe(0); expect(grilleOpen(l.baron)).toBe(true); expect(ev).toContain('lend0'); expect(ev.some((e) => e.startsWith('socket'))).toBe(false); expect(l.baron!.lend).toBe(0);
    const was = baron(s).hp; run(s, 1, hold(s, o, Btn.Basic)); expect(l.baron!.lend).toBe(-1); expect(l.baron!.lent).toEqual([0]); expect(s.zones.some((z) => z.s === LENT[0]!.id)).toBe(true); run(s, 40, hold(s, o)); expect(was - baron(s).hp).toBeGreaterThan(80);
    const vent: string[] = []; for (let t = 0; t < 300 && grilleOpen(l.baron); t++) vent.push(...beats(run(s, 1, hold(s, o)))); expect(vent).toContain('vent0'); expect(l.baron!.to).toBe(2);
  });
  it('se você sai, ele toma a roda; se ele chega antes, usa a magia dela, e quase nada passa', () => {
    const s = lawn(), l = s.story!.lawn!; run(s, 2, hold(s, { x: LAWN.trims.x, y: LAWN.trims.y + 60 })); const o = LAWN.sockets[0]!; for (let t = 0; t < 400 && l.baron!.mode !== 'preso'; t++) run(s, 1, hold(s, o));
    expect(beats(run(s, 2, hold(s, LAWN.center)))).toContain('socket0'); expect(l.baron!.mode).toBe('engata'); const far = run(s, 90, hold(s, LAWN.center)); expect(far.some((e) => e.k === 'foeact' && e.a === 'fogo')).toBe(true);
    const was = baron(s).hp; run(s, 30, (t) => { const i = hold(s, { x: baron(s).x, y: baron(s).y - 90 })(); return [{ ...i[0], a: 64, d: 90, b: t < 3 ? Btn.Basic : 0 }, i[1]]; }); expect(was - baron(s).hp).toBeLessThan(6);
  });
  it('passa pelos cinco sem repetir, sempre pelo cascalho', () => {
    const s = lawn(), l = s.story!.lawn!, seen: number[] = []; run(s, 2, hold(s, { x: LAWN.trims.x, y: LAWN.trims.y + 60 })); const [gx, gy, gw, gh] = LAWN.green; let grass = 0;
    for (let t = 0; t < 2600 && seen.length < 5; t++) { for (const b of beats(run(s, 1, hold(s, LAWN.center)))) if (b.startsWith('socket')) seen.push(Number(b.slice(6))); const f = baron(s); if (f.x > gx && f.x < gx + gw && f.y > gy && f.y < gy + gh) grass++; }
    expect(seen).toEqual([0, 2, 4, 1, 3]); expect(grass).toBe(0); expect(l.stage).toBe('encaixes');
  });
  it('com metade da parte vencida, entram dois vigias; a barra para na metade, e ele desiste', () => {
    const s = lawn(); run(s, 2, hold(s, { x: LAWN.trims.x, y: LAWN.trims.y + 60 })); baron(s).hp = hp0 * 0.74; run(s, 3, hold(s, LAWN.center)); expect(s.sums.filter((f) => f.s === 'vigia')).toHaveLength(2); run(s, secs(16), hold(s, LAWN.center)); expect(s.sums.filter((f) => f.s === 'vigia').length).toBeLessThan(3);
    baron(s).hp = hp0 / 2; expect(beats(run(s, 2, hold(s, LAWN.center)))).toContain('take0'); expect(s.sums.filter((f) => f.e)).toHaveLength(1); expect(s.story!.over).toBe('');
  });
  it('com vinte segundos sem ninguém numa roda lisa, a vazia pode piscar', () => { const s = lawn(); run(s, 2, hold(s, { x: LAWN.trims.x, y: LAWN.trims.y + 60 })); run(s, IDLE_WHEEL + 2, hold(s, LAWN.center)); expect(s.story!.lawn!.idle).toBeGreaterThan(IDLE_WHEEL); });
});

describe('a roda da recusa', () => {
  it('antes da hora, a borda traz de volta; atacar não faz nada; depois, sair é recusar', () => {
    const s = ring(), l = s.story!.lawn!, r = l.ring!; expect(l.stage).toBe('roda'); const ev = run(s, 65, () => press({ b: Btn.Down | Btn.Left | Btn.Basic | Btn.Skill1 | Btn.Ult })); expect(l.stage).toBe('roda'); expect(Math.hypot(s.mages[0].x - r.x, s.mages[0].y - r.y)).toBeLessThan(r.r + 1); expect(ev.some((e) => e.k === 'cast')).toBe(false);
    const out = beats(run(s, 90, () => press({ b: Btn.Down }))); expect(out).toContain('refuse0'); expect(l.stage).toBe('duelo');
  });
  it('um instante ao lado de uma parte já conta como vista, e afastar-se desfaz', () => {
    const s = ring(), r = s.story!.lawn!.ring!, p = r.parts[2]!; expect(beats(run(s, secs(0.7), () => { Object.assign(s.mages[0], { x: p.x, y: p.y + 24 }); return press(); }))).toContain('part2'); expect(p.k).toBeGreaterThan(0.1); run(s, 60, () => { Object.assign(s.mages[0], { x: r.x, y: r.y + 60 }); return press({ b: s.tick % 2 ? Btn.Left : Btn.Right }); }); expect(p.k).toBe(0);
  });
  it('quem não faz nada também sai: aos vinte segundos ele recusa sozinho', () => { const s = ring(); const ev = beats(run(s, secs(20.5), () => press())); expect(ev).toContain('refuse0'); expect(s.story!.over).toBe(''); });
});

describe('o último duelo', () => {
  it('tem as regras de 2017: só o orbe, 300 de mana, e nada de relíquia ou livro', () => {
    const s = duel(), l = s.story!.lawn!; run(s, 1, () => press()); expect(l.duel!.ask).toBe(0); expect(s.story!.relics).toEqual([]); expect(s.mages.map((m) => m.mana)).toEqual([300, 300]); expect(s.sums).toHaveLength(0);
    const ev = run(s, 20, () => press({ b: Btn.Skill1 | Btn.Skill2 | Btn.Move | Btn.Ult })); expect(ev.some((e) => e.k === 'cast' && e.m === 0)).toBe(false); expect(run(s, 6, () => press({ b: Btn.Basic })).some((e) => e.k === 'cast' && e.m === 0)).toBe(true);
    const t = duel(); run(t, 2, () => press()); t.mages[0].mana = 0; const a = t.mages[0].mana; run(t, 30, () => press()); expect(t.mages[0].mana - a).toBeCloseTo(DUEL.regen, 0);
  });
  it('quem é acertado fica um segundo a salvo, e no terceiro acerto a máscara racha', () => {
    const s = duel(); run(s, 2, () => press()); expect(hit(s, 0)).toContain('score10'); expect(s.story!.safe![1]).toBe(s.tick + secs(DUEL.touch)); hit(s, 0); expect(hit(s, 0)).toEqual(['score30', 'mask0']);
  });
  it('no mesmo instante, o quinto acerto do herói vale primeiro', () => {
    const s = duel(); run(s, 2, () => press()); for (let k = 0; k < 4; k++) { hit(s, 0); hit(s, 1); } expect(s.story!.lawn!.duel!.score).toEqual([4, 4]); s.story!.safe = [0, 0]; s.mages[0].hp = 0; s.mages[1].hp = 0; const ev = beats(run(s, 1, () => press())); expect(ev).toContain('fifth0'); expect(s.story!.lawn!.stage).toBe('mais'); expect(s.story!.over).toBe(''); expect(s.mages[0].dead).toBe(false);
  });
  it('cair para a IA recomeça só o duelo, com o que foi ganho guardado', () => {
    const s = duel(); run(s, 2, () => press()); for (let k = 0; k < 5; k++) hit(s, 1); expect(s.story!.over).toBe('morte'); const back = createDungeon({ dungeon: 'gramado', seed: 9, save: JSON.parse(JSON.stringify(s.story!.save)) as StorySave }); expect(back.story!.lawn!.stage).toBe('duelo'); expect(back.story!.lawn!.duel!.kept.relics).toEqual(['manto_antigo']); expect(back.mages[0].hp).toBe(100);
  });
  it('a pergunta espera dez segundos pela segunda pessoa, e só ela responde', () => {
    const s = duel(), d = s.story!.lawn!.duel!; run(s, 2, () => press({}, {})); expect(d.ask).toBeGreaterThan(secs(9)); run(s, 5, () => press({ b: StoryBtn.Play }, {})); expect(d.human).toBe(false); expect(d.ask).toBeGreaterThan(0); run(s, 3, () => press({}, { b: StoryBtn.Play })); expect([d.human, d.ask]).toEqual([true, 0]);
    const x = s.mages[1].x; run(s, 10, () => press({}, { b: Btn.Left })); expect(s.mages[1].x).toBeLessThan(x - 30);
    const t = duel(), e = t.story!.lawn!.duel!; run(t, 2, () => press({}, {})); run(t, 3, () => press({}, { b: StoryBtn.Pass })); expect([e.human, e.ask]).toEqual([false, 0]); const u = duel(); run(u, secs(10.2), () => press({}, {})); expect([u.story!.lawn!.duel!.human, u.story!.lawn!.duel!.ask]).toEqual([false, 0]);
  });
  const human = (): MatchState => { const s = duel(); run(s, 6, () => press({}, { b: StoryBtn.Play })); run(s, 2, () => press({}, {})); expect(s.story!.lawn!.duel!.human).toBe(true); return s; };
  it('com uma pessoa, o Barão ganha e a história segue; a máscara racha na hora', () => {
    const s = human(); let ev: string[] = []; for (let k = 0; k < 5; k++) ev = hit(s, 1, {}); expect(ev).toEqual(['score5', 'mask1', 'fifth1']); expect(s.story!.over).toBe(''); expect(s.mages[0].dead).toBe(false);
    ev = beats(run(s, secs(2.2), () => { Object.assign(s.mages[0], { x: s.mages[1].x - 30, y: s.mages[1].y }); return press({}, {}); })); expect(ev).toContain('stay1'); expect(ev).toContain('walk0');
    const y = s.mages[1].y; run(s, 10, () => press({}, { b: Btn.Down })); expect(s.mages[1].y).toBeGreaterThan(y + 10); // e conduz o Tales
  });
  it('se ela sai no meio, a IA continua do mesmo ponto', () => {
    const s = human(); hit(s, 1, {}); hit(s, 0, {}); run(s, 3, () => press()); expect(s.story!.lawn!.duel).toMatchObject({ human: false, score: [1, 1] }); expect(run(s, 90, () => press()).some((e) => e.k === 'cast' && e.m === 1)).toBe(true); for (let k = 0; k < 4; k++) hit(s, 1); expect(s.story!.over).toBe('morte');
  });
});

describe('o sexto orbe e a volta', () => {
  const won = (): MatchState => { const s = duel(); run(s, 2, () => press()); for (let k = 0; k < 5; k++) hit(s, 0); return s; };
  it('atacar não lança; ficar ao lado por dois segundos basta; e quem fica parado também chega lá', () => {
    const s = won(), l = s.story!.lawn!; expect(l.stage).toBe('mais'); expect(s.story!.relics).toEqual(['manto_antigo']); expect(run(s, 30, () => press({ b: Btn.Basic })).some((e) => e.k === 'cast')).toBe(false); const ev = beats(run(s, secs(30), () => press())); expect(ev).toContain('stay0'); expect(l.stage).toBe('volta');
  });
  it('longe, ele para e o fogo baixa sem apagar; perto, anda; no cais, o capítulo termina', () => {
    const s = won(), l = s.story!.lawn!; run(s, secs(2.5), () => { if (l.stage === 'mais') Object.assign(s.mages[0], { x: s.mages[1].x - 30, y: s.mages[1].y }); return press(); }); expect(l.stage).toBe('volta'); const t = s.mages[1], from = { x: t.x, y: t.y };
    run(s, 90, () => { Object.assign(s.mages[0], { x: from.x, y: from.y + 110 }); return press(); }); expect(l.walk!.lit).toBe(0.25); expect({ x: t.x, y: t.y }).toEqual(from); run(s, 30, () => { Object.assign(s.mages[0], { x: t.x, y: t.y + 50 }); return press(); }); expect(l.walk!.lit).toBe(1); expect(t.y).toBeGreaterThan(from.y + 20);
    Object.assign(s.mages[0], LAWN.quay); Object.assign(t, { x: LAWN.quay.x + 40, y: LAWN.quay.y }); expect(beats(run(s, 2, () => press()))).toContain('quay0'); expect(s.story!.over).toBe('vitoria');
  });
  it('do duelo ao cais, o piloto chega a pé', () => {
    const r = playThrough(2, { dungeon: 'gramado', lag: 8, miss: 0.1, maxDeaths: 12, minutes: 8, save: saved(LAWN.corners[0]!, { duel: true }) }); expect(r.stuck).toBe(false); expect(r.s.story!.over).toBe('vitoria');
  }, 60_000);
});
