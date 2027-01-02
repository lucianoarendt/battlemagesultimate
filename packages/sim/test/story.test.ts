import { describe, expect, it } from 'vitest';
import { BOONS, Btn, CHAPTERS, DUNGEONS, FOES, MAGE_IDS, MAPS, MAP_IDS, type MatchState, RELICS, type StorySave, type Summon, TILE, SOUL_FULL, SOUL_RISE, STORY, createDungeon, createMatch, freeMages, isMapId, maxHp, saneSave, step } from '../src/index.ts';
import { hurtMage } from '../src/engine/damage.ts';
import { spawnFoe, strikeFoe } from '../src/engine/story/foes.ts';
import { armorScale } from '../src/engine/story/gifts.ts';
import { idle, run, tap } from './helpers.ts';
import { playThrough } from './autopilot.ts';

const fresh = (extra: Partial<Parameters<typeof createDungeon>[0]> = {}): MatchState => createDungeon({ dungeon: 'cripta', seed: 5, ...extra });
const put = (s: MatchState, c: number, r: number): void => { Object.assign(s.mages[0], { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE }); };
const def = DUNGEONS.cripta, room = (id: string): number => def.rooms.findIndex((r) => r.id === id);
/** Sala já aberta e com o primeiro inimigo de pé. */
function inFight(id: string, known = [0, 1, 2, 3]): MatchState {
  const s = fresh(), st = s.story!, [c, r, w, h] = def.rooms[room(id)]!.rect;
  st.known = [...known]; st.rooms = st.rooms.map((_, i) => (i < room(id) ? 2 : 0));
  put(s, Math.floor(c + w / 2), Math.floor(r + h / 2)); run(s, 48);
  return s;
}

describe('dungeon', () => {
  it('se completa do começo ao fim, passando pelas salas obrigatórias', () => {
    for (const seed of [13, 26, 65]) {
      const r = playThrough(seed);
      expect(r.stuck, `semente ${seed} travou em ${r.s.story!.rooms.join('')}`).toBe(false);
      expect(r.s.story!.over).toBe('vitoria');
      expect(r.s.story!.known).toEqual([0, 1, 2, 3, 4]);
    }
  }, 30_000); // são três partidas inteiras: a máquina do CI passa dos 5 s de praxe
  it('dá sempre o mesmo resultado com as mesmas entradas', () => {
    const a = playThrough(26), b = playThrough(26);
    expect(a.s).toEqual(b.s);
  });
  it('o estado continua sendo JSON puro', () => {
    const s = inFight('corredor');
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });
  it('só solta as magias já lembradas', () => {
    const s = fresh(), ev = run(s, 10, tap(Btn.Move | Btn.Skill2 | Btn.Skill1));
    expect(ev.some((e) => e.k === 'cast')).toBe(false);
    s.story!.known.push(1);
    expect(run(s, 20, tap(Btn.Skill1)).some((e) => e.k === 'summon' && e.s === 'skeleton')).toBe(true);
  });
  it('fecha a sala durante a luta e abre depois', () => {
    const s = inFight('corredor'), door = MAPS[s.map].objects.findIndex((o) => o.k === 'door' && Math.floor(o.x / TILE) === 17);
    expect(s.obj[door]!.hp).toBe(1);
    s.story!.wave = 9; s.sums = []; s.story!.given = [room('corredor')]; run(s, 40);
    expect(s.story!.rooms[room('corredor')]).toBe(2);
    expect(s.obj[door]!.hp).toBe(0);
  });
  it('três almas oferecem relíquias, e a sala só abre depois da escolha', () => {
    const s = inFight('corredor'); s.story!.wave = 9; s.sums = []; Object.assign(s.mages[0], { x: 21 * TILE, y: 9 * TILE }); run(s, 45); expect(s.story!.offer!.every((o) => o.v < 0)).toBe(true); run(s, SOUL_RISE);
    const souls = structuredClone(s.story!.offer)!;
    expect(new Set(souls.map((x) => x.id)).size).toBe(3); expect(s.story!.rooms[room('corredor')]).toBe(1);
    Object.assign(s.mages[0], { x: souls[1]!.x, y: souls[1]!.y + 12 });
    run(s, SOUL_FULL - 4); expect(s.story!.relics).toEqual([]);
    const ev = run(s, 8);
    expect(ev.filter((e) => e.k === 'story').map((e) => e.e)).toEqual(['relic', 'clear']);
    expect(s.story!.relics).toEqual([souls[1]!.id]); expect(s.story!.offer).toBeNull(); expect(s.story!.rooms[room('corredor')]).toBe(2);
  });
  it('as almas surgem onde dá para andar, longe dos espinhos', () => {
    for (const r of DUNGEONS.cripta.rooms) if (r.relic) for (const k of [-3, 0, 3]) expect(MAPS.masmorra_cripta.grid[r.relic.at[1]]![r.relic.at[0] + k], r.id).toBe('.');
  });
  it('só se passa o abismo com o Passo Sombrio, mesmo com a mira um pouco torta', () => {
    for (const [known, crosses] of [[[0], false], [[0, 3], true]] as const) {
      const s = fresh(); s.story!.rooms = s.story!.rooms.map((_, i) => (i === room('portao') ? 0 : 2)); s.story!.known = [...known];
      put(s, 23, 38); run(s, 2);
      run(s, 90, (t) => [{ b: Btn.Left | (t === 30 ? Btn.Move : 0), a: 512 + 22, d: 200 }, idle[1]]);
      expect(s.mages[0].x < 20 * TILE).toBe(crosses);
    }
  });
  it('ninguém atravessa porta fechada nem parede com o Passo Sombrio', () => {
    const s = fresh(); s.story!.known = [0, 3]; put(s, 14, 6); run(s, 40, tap(Btn.Move, 0));
    expect(s.mages[0].x).toBeLessThan(17 * TILE);
  });
  it('volta da fogueira com o que se tinha nela', () => {
    const s = fresh(); s.story!.rooms = s.story!.rooms.map((_, i) => (i <= room('galeria') ? 2 : 0)); s.story!.relics = ['pressa']; s.story!.frag = 7;
    const fire = MAPS[s.map].objects.findIndex((o) => o.k === 'fire' && Math.floor(o.y / TILE) === 38), o = MAPS[s.map].objects[fire]!;
    Object.assign(s.mages[0], { x: o.x, y: o.y + 20, hp: 10 });
    const ev = run(s, 3);
    expect(ev.some((e) => e.k === 'story' && e.e === 'fire')).toBe(true);
    expect(s.mages[0].hp).toBe(100); expect(s.story!.known).toContain(3);
    s.mages[0].hp = 10; run(s, 5); expect(s.mages[0].hp).toBe(10); // a mesma fogueira não cura duas vezes
    const back = fresh({ save: JSON.parse(JSON.stringify(s.story!.save)) as StorySave });
    expect(back.story).toMatchObject({ relics: ['pressa'], frag: 7, known: [0, 3] });
    expect(Math.hypot(back.mages[0].x - o.x, back.mages[0].y - o.y)).toBeLessThan(60);
    expect(back.obj[fire]!.v).toBe(1);
  });
  it('morrer encerra a tentativa', () => {
    const s = inFight('corredor'); s.mages[0].hp = 0.5; s.mages[0].st = [{ k: 'burn', t: 60, v: 9 }];
    const ev = run(s, 30);
    expect(s.story!.over).toBe('morte'); expect(ev.filter((e) => e.k === 'story' && e.e === 'over')).toHaveLength(1);
  });
});

describe('inimigos', () => {
  it('não se ferem entre si e ferem o herói', () => {
    const s = inFight('corredor'), hp = s.sums.reduce((n, f) => n + f.hp, 0);
    s.mages[0].hp = 100; const ev = run(s, 120);
    expect(s.sums.filter((f) => f.e).reduce((n, f) => n + f.hp, 0)).toBe(hp);
    expect(ev.some((e) => e.k === 'hit' && e.m === 0)).toBe(true);
  });
  it('o Dreno Vital fere cada um uma vez e devolve vida', () => {
    const s = inFight('caixao'), foe = s.sums[0]!, m = s.mages[0]; m.hp = 50;
    Object.assign(foe, { x: m.x + 80, y: m.y }); foe.hp = 26; foe.e!.rest = 90; foe.e!.act = -1;
    const ev = run(s, 25, tap(Btn.Skill2));
    expect(ev.filter((e) => e.k === 'foehit')).toHaveLength(1);
    expect(foe.hp).toBeCloseTo(26 - 17); expect(m.hp).toBeCloseTo(50 + 17 * 0.5 * STORY.steal);
  });
  it('o Portão dos Mortos toma os esqueletos, mas não o guardião', () => {
    const s = inFight('altares', [0, 1, 2, 3, 4]); s.mages[0].uc = 100; s.mages[0].hp = 100;
    const before = s.sums.filter((f) => f.e).length;
    const ev = run(s, 40, tap(Btn.Ult));
    expect(before).toBe(3); expect(s.sums.filter((f) => f.e)).toHaveLength(0);
    expect(ev.find((e) => e.k === 'story' && e.e === 'turn')).toMatchObject({ v: 3 });
  });
  it('o Carcereiro se solta na metade da vida e a suprema volta', () => {
    const s = inFight('portao'), boss = s.sums.find((f) => f.s === 'carcereiro')!;
    boss.hp = FOES['carcereiro']!.hp / 2 - 1; run(s, 2);
    expect(boss.e!.phase).toBe(2); expect(boss.e!.inv).toBeGreaterThan(0);
    expect(s.story!.known).toContain(4); expect(s.mages[0].uc).toBe(100);
  });
  it('todo golpe avisa pelo menos 0,3 s antes', () => { // menos o manequim, que só responde a uma magia
    for (const f of Object.values(FOES)) for (const a of f.mirrors ? [] : f.attacks) for (const e of a.effects) expect(a.windup + (e.type === 'zone' ? e.delay : 0), `${f.id}: ${a.anim}`).toBeGreaterThanOrEqual(0.44);
  });
});

describe('relíquias, melhorias e desbloqueio', () => {
  it('cada relíquia muda alguma coisa', () => {
    const orb = (relics: string[]): MatchState => { const s = fresh(); s.story!.relics = relics; run(s, 5, tap(Btn.Basic)); return s; };
    expect(orb([]).proj).toHaveLength(1); expect(orb(['alma_gemea']).proj).toHaveLength(2);
    expect(orb(['orbe_faminto']).proj[0]!.s).toBe('soul_orb_deep');
    expect(orb(['pressa']).mages[0].cd[0]!).toBeLessThan(orb([]).mages[0].cd[0]!);
    const s = fresh(); s.story!.relics = ['segunda_morte']; s.mages[0].hp = 1; s.mages[0].st = [{ k: 'burn', t: 60, v: 9 }]; run(s, 20);
    expect(s.mages[0].hp).toBe(45); expect(s.story!.over).toBe('');
    expect(Object.keys(RELICS).length).toBe(43);
  });
  it('as melhorias valem só na história', () => {
    const s = fresh({ boons: { vida: 3 } });
    expect(maxHp(s)).toBe(130); expect(s.mages[0].hp).toBe(130);
    expect(maxHp(createMatch({ map: 'floresta', mages: ['necromante', 'roberson'], seed: 1 }))).toBe(100);
    for (const b of Object.values(BOONS)) expect(b.costs).toHaveLength(3);
  });
  it('os livros das estantes fazem o que dizem', () => {
    const uc = (n: number): number => fresh({ boons: { sono: n } }).mages[0].uc; expect(uc(3) / uc(1)).toBeCloseTo(3);
    const walk = (boons: Record<string, number>): number => { const s = fresh({ boons }), x = s.mages[0].x; run(s, 20, () => [{ ...idle[0], b: Btn.Right }, idle[1]]); return s.mages[0].x - x; };
    expect(walk({ remada: 3 }) / walk({})).toBeCloseTo(1.12, 1);
    const books = Object.values(BOONS).filter((b) => b.shelf > 0); expect(books).toHaveLength(24); for (const b of books) for (const n of [1, 2, 3]) expect(b.at(n)).toMatch(/\d/);
  });
  it('Passo Seguro protege só depois do golpe, e por pouco tempo', () => {
    const s = fresh({ boons: { passo: 3 } }), m = s.mages[0], c = { s, ev: [] } as unknown as Parameters<typeof hurtMage>[0], hit = { x: 0, y: 0, src: -1 };
    expect(hurtMage(c, 0, 5, hit)).toBeGreaterThan(0); expect(hurtMage(c, 0, 5, hit)).toBe(0); const hp = m.hp;
    s.tick += 0.6 * 30 + 1; expect(hurtMage(c, 0, 5, hit)).toBeGreaterThan(0); expect(m.hp).toBeLessThan(hp);
  });
  it('Manual de Poda: o escudo vem só na primeira luta depois de uma queda', () => {
    const guard = (s: MatchState): number => s.mages[0].st.find((x) => x.k === 'shield')?.v ?? 0, boons = { poda: 2 };
    const start = (save?: StorySave): MatchState => { const s = fresh({ boons, ...(save ? { save } : {}) }); s.story!.known = [0, 1, 2, 3]; const [c, r, w, h] = def.rooms[room('corredor')]!.rect; s.story!.rooms = s.story!.rooms.map((_, i) => (i < room('corredor') ? 2 : 0)); s.story!.save.rooms = [...s.story!.rooms]; put(s, Math.floor(c + w / 2), Math.floor(r + h / 2)); run(s, 3); return s; };
    const s = start(); expect(guard(s)).toBe(0); s.mages[0].hp = 1; s.mages[0].st = [{ k: 'burn', t: 60, v: 9 }]; run(s, 20); expect(s.story!.over).toBe('morte'); expect(s.story!.save.fell).toBe(true);
    const again = start(saneSave('cripta', JSON.parse(JSON.stringify(s.story!.save)))!); expect(guard(again)).toBe(20);
    // Vencida a primeira, a seguinte começa sem ele.
    const at = again.story!.at, next = def.rooms.findIndex((r, i) => i > at && r.waves.length > 0), [c, r, w, h] = def.rooms[next]!.rect;
    again.sums = []; again.mages[0].st = []; again.story!.at = -1; again.story!.rooms = again.story!.rooms.map((_, i) => (i < next ? 2 : 0)); put(again, Math.floor(c + w / 2), Math.floor(r + h / 2)); run(again, 3); expect(again.story!.at).toBe(next); expect(guard(again)).toBe(0);
  });
  it('As Três Regras: fere mais o terceiro básico seguido no mesmo inimigo, e a conta recomeça', () => {
    const s = fresh({ boons: { regras: 2 } }), c = { s, ev: [] } as unknown as Parameters<typeof strikeFoe>[0], foe = (): Summon => { const f = spawnFoe(c, 'guardiao', 0, 0); f.e!.rise = 0; f.hp = 9000; return f; }, a = foe(), b = foe();
    const hit = (f: Summon, basic = true): number => { const was = f.hp; strikeFoe(c, f, { dmg: 10, src: 0, x: 0, y: 0, ...(basic ? { basic } : {}) }); return Math.round((was - f.hp) * 10) / 10; };
    const one = hit(a); expect(one).toBeGreaterThan(0); expect([hit(a), hit(a), hit(a), hit(a), hit(a)].map((v) => v / one)).toEqual([1, 1.3, 1, 1, 1.3]);
    expect([hit(a), hit(a), hit(b), hit(a), hit(a), hit(a, false), hit(a)].map((v) => v / one)).toEqual([1, 1, 1, 1, 1, 1, 1.3]);
    const shot = fresh({ boons: { regras: 1 } }), d = spawnFoe({ s: shot, ev: [] } as unknown as typeof c, 'guardiao', shot.mages[0].x + 60, shot.mages[0].y); d.e!.rise = 0; run(shot, 12, tap(Btn.Basic)); expect(shot.story!.streak![0]).toEqual([d.id, 1]); // o orbe de verdade entra na conta
  });
  it('Remar em Dupla protege só enquanto o outro está caído', () => {
    const s = createDungeon({ dungeon: 'parque', seed: 5, boons: { remo: 3 } }), full = armorScale(s, 0); s.story!.duo = true; expect(armorScale(s, 0)).toBe(full);
    s.story!.down[1] = 90; expect(armorScale(s, 0) / full).toBeCloseTo(0.76); s.story!.duo = false; expect(armorScale(s, 0)).toBe(full);
  });
  it('a dungeon não aparece entre as arenas do x1', () => {
    expect(MAP_IDS).not.toContain('masmorra_cripta'); for (const id of ['masmorra_cripta', 'masmorra_floresta', 'masmorra_vulcao', 'masmorra_gelo', 'masmorra_torre', 'masmorra_relogio', 'masmorra_parque']) expect(isMapId(id)).toBe(false);
  });
  it('um mago só fica preso quando o capítulo dele existe', () => {
    expect(freeMages(MAGE_IDS, [1])).toEqual(MAGE_IDS.filter((m) => !['roberson', 'ignara', 'nivea', 'voltaire', 'cronos', 'amora'].includes(m)));
    expect(freeMages(MAGE_IDS, [1, 2, 3, 4, 5, 6])).toEqual(MAGE_IDS.filter((m) => m !== 'amora')); expect(freeMages(MAGE_IDS, [1, 2, 3, 4, 5, 6, 7])).toEqual(MAGE_IDS);
    const later = CHAPTERS.map((c) => (c.frees === 'amora' ? { n: c.n, name: c.name, tease: c.tease, frees: c.frees } : c));
    expect(freeMages(MAGE_IDS, [1, 2, 3, 4, 5, 6], later)).toContain('amora');
  });
  it('o duelo não ganhou campo nenhum no estado', () => {
    const s = createMatch({ map: 'cripta', mages: ['necromante', 'roberson'], seed: 1 }); step(s, idle);
    expect('story' in s).toBe(false);
  });
});
