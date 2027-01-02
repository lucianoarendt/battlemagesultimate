import { describe, expect, it } from 'vitest';
import { Btn, DUNGEONS, FOES, type Input, LAWN, MAGE_IDS, MAPS, type MatchState, RELICS, type SimEvent, type StorySave, StoryBtn, TILE, createDungeon, radToAim, saneSave, secs, step, weight } from '../src/index.ts';
import { playThrough } from './autopilot.ts';
import { run } from './helpers.ts';

const def = DUNGEONS.gramado, map = MAPS.masmorra_gramado, room = (id: string): number => def.rooms.findIndex((r) => r.id === id);
type P = { x: number; y: number };
const inside = (id: string, o: P): boolean => { const [a, b, w, h] = def.rooms[room(id)]!.rect; return o.x > a * TILE && o.x < (a + w) * TILE && o.y > b * TILE && o.y < (b + h) * TILE; };
const objs = (k: string, id: string): number[] => map.objects.flatMap((o, i) => (o.k === k && inside(id, o) ? [i] : []));
const cell = (id: string, c: number, r: number): P => { const [a, b] = def.rooms[room(id)]!.rect; return { x: (a + c + 0.5) * TILE, y: (b + r + 0.5) * TILE }; };
/** Ninguém na segunda vaga: a IA cuida do outro mago, a não ser que `two` diga algo. */
const press = (one: Partial<Input> = {}, two?: Partial<Input>): [Input, Input] => [{ b: 0, a: 0, d: 0, ...one }, { a: 0, d: 0, ...two, b: two ? StoryBtn.Here | (two.b ?? 0) : 0 }];
const toward = (m: P, o: P): Pick<Input, 'a' | 'd'> => ({ a: radToAim(Math.atan2(o.y - m.y, o.x - m.x)), d: Math.hypot(o.x - m.x, o.y - m.y) });
const saved = (id: string, at: P, more: Partial<StorySave> = {}): StorySave => ({ ...at, known: [0, 1, 2, 3, 4], relics: [], rooms: def.rooms.map((_, i) => (i < room(id) ? 2 : 0)), lit: [], gone: [], frag: 0, uc: 0, ...more });
/** Entra numa sala com as anteriores vencidas; os inimigos da onda somem, e cada teste põe os seus. */
function at(id: string, p: P, more: Partial<StorySave> = {}): MatchState { const s = createDungeon({ dungeon: 'gramado', seed: 4, save: saved(id, p, more) }); run(s, 2, () => press()); s.sums = []; return s; }
type Foe = MatchState['sums'][number];
function foe(s: MatchState, kind: string, p: P, rest = 0): Foe { const f: Foe = { id: 900 + s.sums.length, o: 2, s: kind, ...p, hp: FOES[kind]!.hp, t: 9999, f: 0, cd: 0, e: { rise: 0, inv: 0, act: -1, wind: 0, after: 0, rest, phase: 1, kx: 0, ky: 0, st: [], hurt: -99, go: false } }; s.sums.push(f); return f; }
const beats = (ev: SimEvent[]): string[] => ev.flatMap((e) => (e.k === 'story' ? [e.e] : []));
const far = (a: P, b: P): number => Math.hypot(a.x - b.x, a.y - b.y);

describe('O Gramado do começo ao fim', () => {
  for (const skip of ['ensaio', 'galeria']) it(`sem passar por ${skip}, com quedas no caminho, e o estado continua sendo JSON`, () => {
    const seen: string[] = [], r = playThrough(3, { dungeon: 'gramado', lag: 7, miss: 0.12, boons: { vida: 3, poder: 3 }, maxDeaths: 15, minutes: 30, lawn: { skip }, onTick: (_, ev) => seen.push(...beats(ev)) });
    expect(r.stuck, r.s.story!.rooms.join('')).toBe(false); expect(r.s.story!.over).toBe('vitoria'); expect(r.s.story!.rooms[room(skip)]).toBe(0); expect(r.s.story!.lawn!.stage).toBe('cais'); expect(JSON.parse(JSON.stringify(r.s))).toEqual(r.s);
    expect(seen.filter((e) => e === 'post').length).toBeGreaterThanOrEqual(6); for (const e of ['mate', 'way', 'latch', 'meet', 'lend', 'take', 'refuse', 'duel', 'score', 'mask', 'fifth', 'stay', 'walk', 'quay']) expect(seen).toContain(e);
  }, 120_000);
});

describe('a roda lisa', () => {
  const [w1, w2] = [cell('cais', 18, 5), cell('cais', 7, 5)], jets = objs('jet', 'cais');
  it('com você em cima, o vapor fere os inimigos; com um vigia, fere você', () => {
    const s = at('cais', w1), line = { x: cell('cais', 12, 3).x, y: map.objects[jets[0]!]!.y }, f = foe(s, 'cobrador', line, 9999); s.mages[1].x = cell('cais', 3, 11).x; s.mages[1].y = cell('cais', 3, 11).y; const hp = s.mages[0].hp;
    run(s, 60, () => { Object.assign(f, line); Object.assign(s.mages[0], w1); return press(); }); expect(f.hp).toBeLessThan(FOES['cobrador']!.hp); expect(s.mages[0].hp).toBe(hp);
    const t = at('cais', { ...line }), g = foe(t, 'vigia', w1); run(t, 60, () => { Object.assign(g, w1); g.e!.rest = 99; Object.assign(t.mages[0], line); return press(); }); expect(t.mages[0].hp).toBeLessThan(hp);
  });
  it('com os dois lados em cima, ela não escolhe; e esqueleto pesa, mas não segura roda com desenho', () => {
    const s = at('cais', w1); foe(s, 'vigia', { x: w1.x + 8, y: w1.y }, 99); expect(weight(s, w1)).toBe(3); expect(weight(s, w2)).toBe(0);
    s.sums = [{ id: 7, o: 0, s: 'skeleton', ...w2, hp: 20, t: 200, f: 0, cd: 0 }]; expect(weight(s, w2)).toBe(1);
  });
  it('o vigia corre para a roda livre, e o parceiro deixado numa roda fica nela', () => {
    const s = at('cais', { x: w2.x, y: w2.y + 180 }), f = foe(s, 'vigia', { x: w1.x + 30, y: w1.y + 120 }); run(s, 75, () => { s.mages[0].x = s.mages[1].x = w2.x; return press(); }); expect(far(f, w1)).toBeLessThan(26);
    const t = at('cais', w1); foe(t, 'vigia', cell('cais', 3, 2), 9999).e!.st = [{ k: 'root', t: 9999, v: 1 }]; Object.assign(t.mages[1], { x: w1.x - 60, y: w1.y }); run(t, 1, () => press({ b: StoryBtn.Swap })); expect(t.story!.lead).toBe(1); expect(t.story!.lawn!.stay[0]).toBeGreaterThanOrEqual(0);
    run(t, 80, () => press({ b: Btn.Down })); expect(far(t.mages[0], w1)).toBeLessThan(30); run(t, 2, (k) => press({ b: k ? 0 : StoryBtn.Swap })); expect(t.story!.lawn!.stay[0]).toBe(-1);
  });
});

describe('quem trabalha na casa', () => {
  const hall = (c: number, r: number): P => cell('calor', c, r);
  it('o cobrador tranca a última magia, nunca o orbe, e a devolve quando sai do banquinho', () => {
    const s = at('calor', hall(8, 12)), f = foe(s, 'cobrador', hall(8, 8)); run(s, 3, () => press({ b: Btn.Basic }, {})); const ev = run(s, 40, () => press({}, {})); expect(beats(ev)).not.toContain('locked');
    expect(beats(run(s, 20, (t) => press({ b: t > 8 ? 0 : Btn.Skill1 }, {})))).toContain('locked'); expect(s.story!.lawn!.locks).toEqual([{ m: 0, slot: 1, by: f.id }]);
    s.mages[0].cd = [0, 0, 0, 0, 0]; s.mages[0].mana = 200; expect(run(s, 12, () => press({ b: Btn.Skill1 }, {})).some((e) => e.k === 'cast' && e.m === 0 && e.slot === 1)).toBe(false);
    f.x += 60; expect(beats(run(s, 1, () => press({}, {})))).toContain('unlocked'); expect(f.e!.stool).toBeUndefined(); expect(run(s, 12, () => press({ b: Btn.Skill1 }, {})).some((e) => e.k === 'cast' && e.slot === 1)).toBe(true); expect(s.story!.lawn!.locks).toEqual([]);
  });
  it('o manequim só acorda com magia ofensiva, atira em onde você estava, e acerta quem estiver no meio', () => {
    const s = at('lembrancas', cell('lembrancas', 4, 8)), f = foe(s, 'manequim', cell('lembrancas', 12, 8)); run(s, 20, () => press({ b: Btn.Move }, {})); expect(f.e!.shot).toBeUndefined();
    Object.assign(s.mages[0], cell('lembrancas', 4, 8)); const from = { x: s.mages[0].x, y: s.mages[0].y }; run(s, 5, (t) => press({ b: t ? 0 : Btn.Basic }, {})); expect(f.e!.shot).toMatchObject(from);
    const g = foe(s, 'vigia', { x: f.x - 90, y: f.y }, 9999); g.e!.st = [{ k: 'root', t: 9999, v: 1 }]; run(s, 40, () => { Object.assign(g, { x: f.x - 90, y: f.y }); return press({}, {}); }); expect(g.hp).toBeLessThan(FOES['vigia']!.hp);
  });
  it('a tesoura corta a sebe e fere guarda também; a sebe segura tiro', () => {
    const hedge = objs('hedge', 'respostas'), i = hedge[0]!, o = map.objects[i]!, s = at('respostas', { x: o.x, y: o.y + 48 }), f = foe(s, 'jardineiro', { x: o.x, y: o.y - 60 }); s.mages[1].x = cell('respostas', 25, 13).x; s.mages[1].y = cell('respostas', 25, 13).y;
    run(s, 4, () => press({ b: Btn.Basic, ...toward(s.mages[0], f) }, {})); run(s, 20, () => press({}, {})); expect(f.hp).toBe(FOES['jardineiro']!.hp);
    const g = foe(s, 'vigia', { x: o.x + 10, y: o.y - 30 }, 9999); let cut = false; run(s, 150, () => { Object.assign(g, { x: o.x + 24, y: o.y - 18 }); if (s.obj[i]!.hp <= 0) cut = true; return press({}, {}); }); expect(cut).toBe(true); expect(g.hp).toBeLessThan(FOES['vigia']!.hp);
  });
  it('nas Horas, o cano só anda com as duas rodas, e fere o lado que não tem nenhuma', () => {
    const [a, b] = def.rooms[room('horas')]!.steam!.map((p) => ({ x: (p.wheel[0] + 0.5) * TILE, y: (p.wheel[1] + 0.5) * TILE })) as [P, P], s = at('horas', a), f = foe(s, 'cobrador', cell('horas', 14, 5), 9999), hold = (two: boolean) => () => { Object.assign(s.mages[0], a); Object.assign(s.mages[1], two ? b : { x: a.x, y: a.y + 10 }); Object.assign(f, cell('horas', 14, 5)); return press({}, {}); };
    run(s, 30, hold(false)); expect(s.story!.lawn!.hand?.v ?? 0).toBe(0); expect(f.hp).toBe(FOES['cobrador']!.hp); run(s, 125, hold(true)); expect(s.story!.lawn!.hand!.v).toBe(1); expect(f.hp).toBeLessThan(FOES['cobrador']!.hp); expect(s.mages[0].hp).toBe(100);
  });
  it('as vitrines só oferecem o que dura até o Barão', () => {
    const r = playThrough(5, { dungeon: 'gramado', lag: 6, miss: 0.1, boons: { vida: 3, poder: 3 }, maxDeaths: 0, minutes: 6, onTick: (s) => { for (const o of s.story!.offer ?? []) { expect(RELICS[o.id]!.duo).toBeFalsy(); expect(RELICS[o.id]!.mage ?? 'necromante').toBe('necromante'); } } }); expect(r.s.story!.given.length).toBeGreaterThan(0);
  }, 60_000);
});

describe('as seis trocas', () => {
  const ALAS = ['cais', 'calor', 'lembrancas', 'respostas', 'horas', 'afetos'] as const, START: Record<string, [number, number]> = { cais: [12, 9], calor: [15, 13], lembrancas: [9, 9], respostas: [10, 8], horas: [12, 8], afetos: [9, 12] };
  /** Joga a ala sem inimigos, e `each` mexe no estado quando a roda já subiu. */
  function wing(id: (typeof ALAS)[number], each?: (s: MatchState, n: number) => void) {
    const ev: SimEvent[] = []; let n = 0; const from = cell(id, ...START[id]!); let done = -1, tick = 0, up = 0;
    const r = playThrough(8, { dungeon: 'gramado', maxDeaths: 0, minutes: 1.4, save: saved(id, from), onTick: (s, e) => { tick++; s.sums = s.sums.filter((f) => !f.e); if (s.story!.lawn!.up) { up ||= tick; each?.(s, n++); } if (done < 0 && s.story!.rooms[room(id)] === 2) done = tick - up; if (done < 0 || s.story!.at < 0) ev.push(...e); } });
    return { s: r.s, done: done / 30, beats: beats(ev), ev };
  }
  for (const id of ALAS) it(`${id}: uma pessoa só deixa o mago na roda, mesmo sem mana`, () => {
    const r = wing(id, (s, n) => { if (n === 0) s.mages[0].mana = s.mages[1].mana = 0; }); expect(r.done).toBeGreaterThan(0); expect(r.done).toBeLessThan(25); expect(r.beats).toContain('post'); if (['lembrancas', 'respostas', 'horas', 'afetos'].includes(id)) expect(r.beats.indexOf('way')).toBeLessThan(r.beats.indexOf('post'));
  }, 30_000);
  it('depois de cada uma, o mago seguinte chega com a vida cheia; depois da última, ninguém', () => {
    const next = ['ignara', 'nivea', 'voltaire', 'cronos', 'amora'];
    ALAS.forEach((id, k) => { const r = wing(id); const who = r.ev.flatMap((e) => (e.k === 'story' && e.e === 'mate' ? [MAGE_IDS[e.v]] : [])); expect(who[0]).toBe(next[k]); });
  }, 60_000);
  it('mago caído volta e termina; com o herói caído, a roda espera', () => {
    const r = wing('calor', (s, n) => { if (n === 0) Object.assign(s.mages[1], { dead: true, hp: 0 }); }); expect(r.done).toBeGreaterThan(11); expect(r.done).toBeLessThan(40);
    const t = at('calor', cell('calor', 15, 13)), st = t.story!; st.wave = 2; st.given = [room('calor')]; run(t, 30, () => press()); expect(st.lawn!.up).toBe(true); for (const i of objs('rime', 'calor')) t.obj[i]!.hp = 0;
    const o = map.objects[objs('post', 'calor')[0]!]!; Object.assign(t.mages[0], { dead: true, hp: 0 }); st.lead = 1; const hold = (): [Input, Input] => { Object.assign(t.mages[1], { x: o.x, y: o.y }); return press(); }; run(t, 30, hold); expect(st.rooms[room('calor')]).toBe(1); expect(st.over).toBe(''); run(t, secs(12.5), hold); expect(st.rooms[room('calor')]).toBe(2);
  }, 30_000);
  it('a IA e o herói não acionam a roda de outro mago', () => {
    const t = at('calor', cell('calor', 15, 13)), st = t.story!; st.wave = 2; st.given = [room('calor')]; run(t, 30, () => press()); for (const i of objs('rime', 'calor')) t.obj[i]!.hp = 0; const o = map.objects[objs('post', 'calor')[0]!]!;
    run(t, 40, () => { for (const m of t.mages) Object.assign(m, { x: o.x, y: o.y }); return press(); }); expect(st.rooms[room('calor')]).toBe(1); run(t, 2, () => { for (const m of t.mages) Object.assign(m, { x: o.x, y: o.y }); return press({}, {}); }); expect(st.rooms[room('calor')]).toBe(2); // com uma segunda pessoa no mago dela, vale
  });
  it('quem volta no tempo para antes da porta cai de novo dentro da sala', () => {
    const s = at('horas', cell('horas', 3, 9)); foe(s, 'cobrador', cell('horas', 20, 9), 9999); for (const m of s.mages) Object.assign(m, cell('respostas', 20, 8)); run(s, 2, () => press()); for (const m of s.mages) expect(inside('horas', m)).toBe(true);
  });
  it('o Necromante não chega sozinho a roda nenhuma, nem com o Passo Sombrio', () => {
    for (const id of ['cais', 'calor', 'lembrancas', 'respostas', 'horas'] as const) {
      const s = at(id, cell(id, ...START[id]!)), st = s.story!, r = def.rooms[room(id)]!; st.wave = 9; st.given = [room(id)]; run(s, 30, () => press()); expect(st.lawn!.up).toBe(true);
      const o = map.objects[objs('post', id)[0]!]!, [a, b, w, h] = r.rect, m = s.mages[0], solid = (c: number, q: number): boolean => '#=~I'.includes(map.grid[q]![c]!) || map.objects.some((x, i) => Math.floor(x.x / TILE) === c && Math.floor(x.y / TILE) === q && ((['gap', 'rime', 'door', 'booth', 'stump', 'pillar'].includes(x.k) && s.obj[i]!.hp > 0) || (x.k === 'water' && s.obj[i]!.hp <= 0)));
      const open = new Set<number>(), list = [cell(id, ...START[id]!)].map((p) => Math.floor(p.y / TILE) * map.cols + Math.floor(p.x / TILE)); list.forEach((x) => open.add(x));
      for (let k = 0; k < list.length; k++) for (const d of [1, -1, map.cols, -map.cols]) { const n = list[k]! + d, c = n % map.cols, q = Math.floor(n / map.cols); if (c < a || q < b || c >= a + w || q >= b + h || open.has(n) || solid(c, q)) continue; open.add(n); list.push(n); }
      expect(open.has(Math.floor(o.y / TILE) * map.cols + Math.floor(o.x / TILE))).toBe(false); let near = Infinity, tries = 0;
      for (const n of list) { const p = { x: ((n % map.cols) + 0.5) * TILE, y: (Math.floor(n / map.cols) + 0.5) * TILE }; if (far(p, o) > 235) continue; const to = Math.atan2(o.y - p.y, o.x - p.x);
        for (const off of [0, 0.25, -0.25, 0.6, -0.6]) { tries++; Object.assign(m, { ...p, mana: 200, cd: [0, 0, 0, 0, 0], dash: null, cast: null, kx: 0, ky: 0 }); const b = (Math.cos(to) > 0.38 ? Btn.Right : Math.cos(to) < -0.38 ? Btn.Left : 0) | (Math.sin(to) > 0.38 ? Btn.Down : Math.sin(to) < -0.38 ? Btn.Up : 0); for (let t = 0; t < 9; t++) { step(s, press({ b: b | (t < 2 ? Btn.Move : 0), a: radToAim(to + off), d: 400 })); near = Math.min(near, far(m, o)); } } }
      expect(tries, id).toBeGreaterThan(20); expect(near, id).toBeGreaterThan(26);
    }
  }, 60_000);
});

describe('gravar e voltar', () => {
  it('antes da fogueira volta-se ao cais com o Roberson; depois dela, com a Amora', () => {
    const fresh = createDungeon({ dungeon: 'gramado', seed: 1 }); expect([fresh.mages[1].kind, fresh.story!.duo]).toEqual(['roberson', true]);
    const s = at('fogueira', cell('fogueira', 6, 5)), fire = map.objects[objs('fire', 'fogueira')[0]!]!; s.mages[0].hp = 9; run(s, 3, () => { Object.assign(s.mages[0], { x: fire.x, y: fire.y + 20 }); return press(); }); expect(s.mages[0].hp).toBe(100);
    const save = saneSave('gramado', JSON.parse(JSON.stringify(s.story!.save)))!; expect(save.rooms.slice(0, 6)).toEqual([2, 2, 2, 2, 2, 2]); const back = createDungeon({ dungeon: 'gramado', seed: 2, save }); expect([back.mages[1].kind, back.story!.duo]).toEqual(['amora', true]);
  });
  it('em cada sala, quem volta encontra o mago certo, as rodas ocupadas e o caminho aberto', () => {
    const who: Record<string, string | null> = { cais: 'roberson', calor: 'ignara', lembrancas: 'nivea', respostas: 'voltaire', horas: 'cronos', afetos: 'amora', galeria: null, ensaio: null, gramado: null };
    for (const [id, kind] of Object.entries(who)) { const s = createDungeon({ dungeon: 'gramado', seed: 3, save: saneSave('gramado', JSON.parse(JSON.stringify(saved(id, cell(id, 5, 8)))))! }); expect(s.story!.duo, id).toBe(!!kind); if (kind) expect(s.mages[1].kind).toBe(kind); else expect(s.mages[1].ghost).toBe(true); def.rooms.forEach((r, i) => { if (r.post) expect(s.obj[objs('post', r.id)[0]!]!.v, `${id} ${r.id}`).toBe(i < room(id) ? 2 : 0); }); }
  });
  it('a gravação do duelo volta ao duelo, e a de outro capítulo ignora essa marca', () => {
    const save = saneSave('gramado', { ...saved('gramado', LAWN.corners[0]!), relics: ['manto_antigo'], duel: true })!; expect(save.duel).toBe(true); const s = createDungeon({ dungeon: 'gramado', seed: 1, save }); expect(s.story!.lawn!.stage).toBe('duelo'); expect(s.story!.relics).toEqual([]); expect(s.story!.lawn!.duel!.kept.relics).toEqual(['manto_antigo']);
    expect(saneSave('parque', { x: 99, y: 99, rooms: DUNGEONS.parque.rooms.map(() => 0), duel: true })?.duel).toBeUndefined();
  });
});
