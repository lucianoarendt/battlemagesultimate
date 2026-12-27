import { describe, expect, it } from 'vitest';
import { Btn, DUNGEONS, FOES, type Input, MAPS, MIST, type MatchState, PIPES, type StorySave, StoryBtn, TILE, bearOf, bending, chestOpen, createDungeon, embrace, guarding, lidded, radToAim, smiling, sour } from '../src/index.ts';
import { playThrough } from './autopilot.ts';
import { run } from './helpers.ts';

const def = DUNGEONS.parque, map = MAPS.masmorra_parque, room = (id: string): number => def.rooms.findIndex((r) => r.id === id);
const obj = (k: string, id: string): number => { const [a, b, w, h] = def.rooms[room(id)]!.rect; return map.objects.findIndex((o) => o.k === k && o.x > a * TILE && o.x < (a + w) * TILE && o.y > b * TILE && o.y < (b + h) * TILE); };
const still = (one: Partial<Input> = {}, two: Partial<Input> = {}): [Input, Input] => [{ b: 0, a: 0, d: 0, ...one }, { a: 0, d: 0, ...two, b: StoryBtn.Here | (two.b ?? 0) }];
type Foe = MatchState['sums'][number];
/** Entra numa sala com as anteriores vencidas. Os inimigos da onda somem: cada teste põe os seus. */
function at(id: string, c: number, r: number): MatchState {
  const s = createDungeon({ dungeon: 'parque', seed: 9, boons: {}, save: { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, known: [0, 1, 2, 3, 4], relics: [], rooms: def.rooms.map((_, i) => (i < room(id) ? 2 : 0)), lit: [], gone: room(id) > room('casinha') ? [map.objects.findIndex((o) => o.k === 'cage')] : [], frag: 0, uc: 0, duo: room(id) > room('casinha') } as StorySave });
  run(s, 2, () => still()); s.sums = []; return s;
}
function foe(s: MatchState, kind: string, x: number, y: number): Foe {
  const f: Foe = { id: 900 + s.sums.length, o: 2, s: kind, x, y, hp: FOES[kind]!.hp, t: 9999, f: 0, cd: 0, e: { rise: 0, inv: 0, act: -1, wind: 0, after: 0, rest: 9999, phase: 1, kx: 0, ky: 0, st: [], hurt: -99, go: false } };
  s.sums.push(f); return f;
}
const beats = (ev: ReturnType<typeof run>): string[] => ev.flatMap((e) => (e.k === 'story' ? [e.e] : []));
const toward = (m: { x: number; y: number }, o: { x: number; y: number }): Partial<Input> => ({ a: radToAim(Math.atan2(o.y - m.y, o.x - m.x)), d: Math.hypot(o.x - m.x, o.y - m.y) });
/** A Amora manda um Beijo em `o`, de perto. */
const kiss = (s: MatchState, o: { x: number; y: number }, off = 70): string[] => { const m = s.mages[1]; Object.assign(m, { x: o.x, y: o.y + off, mana: 200 }); m.cd = [0, 0, 0, 0, 0]; return beats(run(s, 24, (t) => still({}, { ...toward(m, o), b: t === 0 ? Btn.Skill1 : 0 }))); };
const mist = (s: MatchState, x: number, y: number, time: number = MIST.time): void => { s.story!.mist = [{ x, y, r: MIST.r, t: s.tick + time }]; };

describe('O Parque Encantado', () => {
  it('se completa do começo ao fim, e o estado continua sendo JSON', () => {
    const r = playThrough(2, { dungeon: 'parque', lag: 6, miss: 0.1, boons: { vida: 3, poder: 3 }, maxDeaths: 20, minutes: 30 });
    expect(r.stuck, r.s.story!.rooms.join('')).toBe(false); expect(r.s.story!.over).toBe('vitoria'); expect(JSON.parse(JSON.stringify(r.s))).toEqual(r.s);
  }, 90_000);
  it('entra-se com o Necromante sozinho, e a Amora só acompanha depois da casinha', () => {
    expect(createDungeon({ dungeon: 'parque', seed: 1 }).story!.duo).toBeFalsy(); const s = at('feira', 64, 28); expect(s.story!.duo).toBe(true); expect(s.mages[1].kind).toBe('amora');
  });
  it('basta vencer a feira ou o túnel para chegar às cartas', () => { for (const id of ['feira', 'tunel']) expect(def.doors.some((d) => d.after === id)).toBe(true); });
});

describe('o perfume', () => {
  it('um tiro quebra o frasco, e quem está na névoa sorri; fora dela, fica amargo', () => {
    const s = at('avenida', 23, 94), i = obj('flask', 'avenida'), o = map.objects[i]!, f = foe(s, 'guarda', o.x + 30, o.y); foe(s, 'guarda', 13 * TILE, 86 * TILE); f.e!.broke = true; const m = s.mages[0]; Object.assign(m, { x: o.x, y: o.y + 90 });
    expect(beats(run(s, 25, (t) => still({ ...toward(m, o), b: t === 0 ? Btn.Basic : 0 })))).toContain('flask'); expect(s.obj[i]!.hp).toBe(0); expect(f.e!.smile).toBe(true); expect(smiling(f)).toBe(true);
    delete s.story!.mist; expect(beats(run(s, 1, () => still()))).toContain('sour'); expect(sour(f)).toBe(true);
  });
  it('na névoa, o inimigo bate no inimigo ao lado', () => {
    const s = at('avenida', 32, 96), a = foe(s, 'guarda', 700, 2950), b = foe(s, 'guarda', 730, 2950); a.e!.rest = b.e!.rest = 5; mist(s, 715, 2950); run(s, 90, () => still());
    expect(a.hp + b.hp).toBeLessThan(2 * FOES['guarda']!.hp);
  });
  it('o Beijo volta de quem sorri e vence o guarda que lembrou', () => {
    const s = at('feira', 74, 34), f = foe(s, 'guarda', 74 * TILE, 28 * TILE); foe(s, 'guarda', 64 * TILE, 22 * TILE); expect(kiss(s, f)).toContain('rebuff'); expect(f.hp).toBeGreaterThan(0);
    f.hp = 5; f.e!.broke = true; expect(kiss(s, f)).toContain('kiss'); expect(s.sums).not.toContain(f);
  });
  it('a caixa fechada é um presente: não sofre dano até abrir', () => {
    const s = at('feira', 74, 34), f = foe(s, 'caixa', 74 * TILE, 27 * TILE); foe(s, 'guarda', 64 * TILE, 22 * TILE); expect(lidded(f)).toBe(true); const m = s.mages[0]; Object.assign(m, { x: f.x, y: f.y + 150 });
    run(s, 30, (t) => still({ ...toward(m, f), b: t === 0 ? Btn.Basic : 0 })); expect(f.hp).toBe(FOES['caixa']!.hp); f.e!.rest = 9999; f.e!.act = -1; delete s.story!.mist; f.e!.smile = false; f.e!.sour = 9999; kiss(s, f); expect(lidded(f)).toBe(false);
  });
  it('no túnel, o apito vem antes, e a sala inteira se enche', () => {
    const s = at('tunel', 74, 48), f = foe(s, 'guarda', 66 * TILE, 43 * TILE); f.e!.broke = true; const n = PIPES.every - (s.ft % PIPES.every), ev = beats(run(s, n - 2, () => still())); expect(ev.indexOf('whistle')).toBeGreaterThanOrEqual(0); expect(ev.indexOf('pipes')).toBeGreaterThan(ev.indexOf('whistle')); expect(f.e!.smile).toBe(true);
  });
});

describe('a câmera', () => {
  const shoot = (away: boolean): MatchState => {
    const s = at('casinha', 24, 47), f = foe(s, 'camera', 24 * TILE, 44 * TILE), m = s.mages[0]; Object.assign(m, { x: f.x, y: f.y + 110 }); f.f = Math.PI / 2; f.e!.rest = 0; let hit = false;
    for (let i = 0; i < 150 && !hit; i++) hit = beats(run(s, 1, () => still({ a: radToAim(away ? Math.PI / 2 : -Math.PI / 2), d: 100 }))).includes('flash'); expect(hit).toBe(true); return s;
  };
  it('no flash, quem olha para ela faz pose; quem virou de costas, não', () => { expect(shoot(false).mages[0].st.some((x) => x.k === 'stun')).toBe(true); expect(shoot(true).mages[0].st.some((x) => x.k === 'stun')).toBe(false); });
});

describe('o guarda da porta', () => {
  const won = (id: string, c: number, r: number): MatchState => { const s = at(id, c, r); s.story!.wave = 99; run(s, 40, () => still()); return s; };
  it('na feira, sorri até a torneira fechar; depois, o Beijo abre a porta', () => {
    const s = won('feira', 74, 30), g = map.objects[obj('keeper', 'feira')]!, v = map.objects[obj('valve', 'feira')]!, st = (): number => s.obj[obj('keeper', 'feira')]!.v; expect(guarding(s)).toBe(true); expect(st()).toBe(1); kiss(s, g); expect(st()).toBe(1);
    const m = s.mages[0]; Object.assign(m, { x: v.x, y: v.y + 90 }); expect(beats(run(s, 25, (t) => still({ ...toward(m, v), b: t === 0 ? Btn.Basic : 0 })))).toContain('serious'); expect(st()).toBe(2);
    expect(kiss(s, g)).toContain('opened'); expect(st()).toBe(3); run(s, 3, () => still()); expect(guarding(s)).toBe(false);
  });
  it('na casa das cartas, a placa da ilha engasga o caldeirão', () => {
    const s = won('cartas', 90, 80), p = map.objects.find((o) => o.k === 'plate')!; expect(s.obj[obj('keeper', 'cartas')]!.v).toBe(1); Object.assign(s.mages[0], { x: p.x, y: p.y }); expect(beats(run(s, 12, () => still()))).toContain('choke'); expect(s.obj[obj('keeper', 'cartas')]!.v).toBe(2);
  });
});

describe('o Ursão', () => {
  /** A luta já começada, com os dois magos invulneráveis no fundo dos braços. */
  const bear = (): { s: MatchState; b: () => NonNullable<ReturnType<typeof bearOf>>; go: (n: number) => string[] } => {
    const s = at('ursao', 57, 84); run(s, 120, () => still()); expect(bearOf(s)).toBeDefined();
    const go = (n: number): string[] => { const out: string[] = []; for (let i = 0; i < n; i++) { for (const m of s.mages) m.hp = 100; out.push(...beats(run(s, 1, () => still()))); } return out; }; return { s, b: () => bearOf(s)!, go };
  };
  it('cada carta aperta os braços, e o laço os abre de novo, com o peito à mostra', () => {
    const { s, go } = bear(), wide = embrace(s)!.half; let n = 0; while (!s.sums.some((x) => x.s === 'laco') && n++ < 900) go(1); go(40); expect(embrace(s)!.half).toBeLessThan(wide); expect(chestOpen(s)).toBe(false);
    const knot = s.sums.find((x) => x.s === 'laco')!; knot.hp = 0; expect(go(3)).toContain('untied'); expect(chestOpen(s)).toBe(true); go(60); expect(embrace(s)!.half).toBe(wide);
  });
  it('quem deixa os braços fecharem é esmagado', () => { const { s, go } = bear(); let n = 0, ev: string[] = []; while (!ev.includes('crush') && n++ < 1500) ev = go(1); expect(ev).toContain('crush'); expect(s.story!.hug!.to).toBe(0); });
  it('na metade para de sorrir; curvado, o Beijo o tira do lugar; e quem termina a luta é o abraço', () => {
    const { s, b, go } = bear(); b().hp = 1; const ev = go(5); expect(ev).toContain('half'); expect(s.story!.hug!.part).toBe(2); expect(b().hp).toBeGreaterThanOrEqual(FOES['ursao']!.hp / 2 - 1);
    let n = 0; while (!bending(s) && n++ < 900) go(1); expect(bending(s)).toBe(true); s.sums = s.sums.filter((x) => x === b()); s.zones = []; expect(kiss(s, b(), 130)).toContain('chase'); expect(chestOpen(s)).toBe(true);
    b().hp = 1; expect(go(3)).toContain('lull'); expect(s.story!.over).toBeFalsy(); Object.assign(s.mages[0], { x: b().x, y: b().y + 30 }); expect(go(4)).toContain('embrace'); go(60); expect(s.story!.over).toBe('vitoria');
  });
});
