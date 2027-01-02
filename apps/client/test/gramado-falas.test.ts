import { type DungeonDef, DUNGEONS, FOES } from '@bm/sim';
import { expect, it, vi } from 'vitest';
import { ASK, LENDS, LOW, PARTS, SOCKETS, STAFF, TAKES, TIPS, WALK, onFall, onHit, onScore, onTaken, stayed } from '../src/story/gramado-falas.ts';
import { TALES } from '../src/story/tales.ts';
import { named } from '../src/ui/cine.ts';
import { whatNext } from '../src/ui/story-screens.ts';

vi.hoisted(() => { vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined })); vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({}) }) }); });
const says = (s: readonly [string, string] | null): string | undefined => s?.[1];

it('sem nome escrito, as três falas mudam e não sobra marca nenhuma', () => {
  const shots = Object.values(TALES.gramado.scenes).flat(), lines = (name: string): string[] => shots.flatMap((s) => named(s, name).lines ?? []).map((l) => l[1]);
  const calls = shots.flatMap((s) => s.lines ?? []).filter((l) => l[1].includes('{nome}')); expect(calls).toHaveLength(3); for (const l of calls) expect(l[4], l[1]).toBeTruthy();
  for (const name of ['', '   ', 'Ana', '$&']) expect(lines(name).filter((t) => /[{}]/.test(t))).toEqual([]); expect(lines('Ana')).toContain('— Oi, Ana.'); expect(lines(' ')).toContain('— Oi.');
});
it('o Barão diz o placar certo, e cala quando a cena fala por ele', () => {
  expect(says(onHit(1, 0))).toBe('Um a zero.'); expect(says(onHit(1, 2))).toBe('Um a dois.'); expect(onHit(3, 0)).toBeNull(); expect(onHit(5, 4)).toBeNull();
  expect(says(onScore(12, 22))).toBe('Dois, e você ainda começa pela esquerda.'); expect(says(onScore(40, 41))).toBe('Eu avisei. Brisou, morre.'); expect(onScore(22, 22)).toBeNull(); expect(onScore(0, 0)).toBeNull();
  expect([1, 2, 3, 4, 5].map((n) => !!onTaken(n))).toEqual([true, true, true, false, false]);
  expect([1, 2, 3, 9].map((n) => says(onFall(true, n)))).toEqual(['Você me deixou ganhar de novo.', 'Você me deixou ganhar de novo.', 'Eu também já perdi duzentas e oito vezes, então levanta e joga mais uma.', 'Eu também já perdi duzentas e oito vezes, então levanta e joga mais uma.']); expect(says(onFall(false, 7))).toContain('Levanta,');
});
it('cada encaixe tem as suas falas, na voz de quem é dono dele', () => {
  expect([TAKES.length, LENDS.length, PARTS.length]).toEqual([5, 5, 5]); expect(WALK).toHaveLength(7); expect(says(WALK[6]!)).toBe('Todo mundo brisou, todo mundo morreu.');
  SOCKETS.forEach((m, i) => { const who = m === 'cronos' ? 'crona' : m; expect(LENDS[i]![0]).toBe(who); expect(PARTS[i]!.fades[0]).toBe(who); }); expect(stayed('cronos')).toBe('Crona ficou no posto, e por isso a porta continua aberta.');
});
it('a última luta antes do gramado ouve a última frase da vitrine, por qualquer caminho', () => {
  for (const p of TALES.gramado.pleas!) { expect(p).toHaveLength(7); expect(p[6]).toBe(p[5]); expect(new Set(p).size).toBe(6); }
});
it('os textos por sala falam de salas que existem, e cada despedida tem a sua dica', () => {
  const t = TALES.gramado, { rooms }: DungeonDef = DUNGEONS.gramado, ids = rooms.map((r) => r.id);
  for (const k of [t.enter, t.clear, t.posts!, t.signs!, t.falls!, t.notes!, t.talks!.enter].flatMap((o) => Object.keys(o))) expect(ids).toContain(k);
  expect(rooms.filter((r) => r.post).map((r) => r.id)).toEqual(Object.keys(t.posts!)); expect(t.pleas![0]).toHaveLength(rooms.filter((r) => r.relic).length); expect(FOES['barao']!.name).toBe(t.boss.name);
});
it('todo texto curto cabe numa leitura', () => {
  const { enter, posts, clear, talks } = TALES.gramado, tips = [...Object.values(enter), ...Object.values(posts!), ...Object.values(clear), ...Object.values(TIPS)];
  for (const t of tips) expect(t.length, t).toBeLessThanOrEqual(110);
  for (const [, t] of [...TAKES, ...LENDS, ...WALK, ...Object.values(LOW), ...STAFF.watch.flat(), ...STAFF.collector, ...Object.values(talks!.enter).flat()]) { expect(t.length, t).toBeLessThanOrEqual(110); expect(t).not.toMatch(/^—/); } // na luta não há travessão: quem fala é o símbolo
  expect(ASK.left(3)).toContain('3 s');
});
it('depois do último capítulo não se promete outro', () => {
  const two = [{ n: 1, name: 'Um', tease: '', frees: null }, { n: 2, name: 'Dois', tease: '', frees: null }]; expect(whatNext(1, two)).toContain('ainda sendo escrito'); expect(whatNext(2, two)).not.toContain('escrito');
});
