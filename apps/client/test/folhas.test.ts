/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { DUNGEONS, DUNGEON_IDS, type DungeonId, type RoomState } from '@bm/sim';
import { describe, expect, it, vi } from 'vitest';

// As cenas rodam de verdade, com um pincel que não pinta: só interessa quais folhas elas pedem.
const brush = vi.hoisted(() => {
  const any: unknown = new Proxy(function () { /* nada */ }, { get: (_, k) => (k === Symbol.toPrimitive ? () => 1 : any), set: () => true, apply: () => any });
  const el = (): unknown => ({ style: {}, dataset: {}, classList: {}, getContext: () => any, append: () => undefined, addEventListener: () => undefined, setAttribute: () => undefined });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined })); vi.stubGlobal('document', { createElement: el, createTextNode: el }); vi.stubGlobal('addEventListener', () => undefined);
  vi.stubGlobal('innerWidth', 1280); vi.stubGlobal('innerHeight', 720); vi.stubGlobal('devicePixelRatio', 1);
  return any as CanvasRenderingContext2D;
});
import { ATLAS, type Assets } from '../src/render/assets.ts';
import { CAPTIVES } from '../src/story/cativos.ts';
import { lawnSheets, sceneSheets } from '../src/story/gramado-folhas.ts';
import { TALES, idleSheets, openingSheets, sheetsFor } from '../src/story/tales.ts';
import { Cine, type Shot } from '../src/ui/cine.ts';

/** As folhas que este desenho pede. */
function asked(draw: (c: Cine) => void): string[] {
  const seen = new Set<string>(), img = {} as HTMLImageElement;
  const assets = { extra: (n: string) => { seen.add(n); return img; }, mage: (n: string) => { seen.add(`mage_${n}`); return img; }, giant: (n: string) => { seen.add(`ult_${n}`); return img; }, props: img, fx: img, big: new Proxy({}, { get: () => img }) } as unknown as Assets;
  const c = new Cine(assets, [], () => undefined); c.g = brush; draw(c); return [...seen].sort();
}
const play = (shots: readonly Shot[]) => (c: Cine): void => { for (const s of shots) for (let t = 0; t <= s.secs; t += 0.1) s.draw(c, t); };
const missing = (need: string[], have: readonly string[]): string[] => need.filter((n) => !have.includes(n));

describe('folhas de imagem', () => {
  for (const id of DUNGEON_IDS as readonly DungeonId[]) {
    const { scenes } = TALES[id];
    it(`${id}: o capítulo carrega todas as folhas das suas cenas`, () => { expect(missing(Object.values(scenes).flatMap((s) => asked(play(s))), sheetsFor(id))).toEqual([]); });
    it(`${id}: a abertura só começa com as dela prontas`, () => { expect(missing([...asked(play(scenes.abertura ?? [])), ...asked(play(scenes.portao ?? []))], openingSheets(id))).toEqual([]); });
  }
  for (const [n, who] of Object.entries(CAPTIVES)) it(`mapa, capítulo ${n}: o chefe e o mago preso esperam as suas folhas`, () => {
    expect(missing(asked((c) => { for (let t = 0; t < 12; t += 0.1) { who.boss(c, t, t % 1); who.held(c, t, t % 1); } }), [...who.sheets, `mage_${who.mage}`])).toEqual([]);
  });
  it('gramado: cada parte tem as folhas das suas cenas, e nenhuma passa do que um celular guarda', () => {
    const { scenes } = TALES.gramado, all = sheetsFor('gramado'), size = (n: string): number => { const b = readFileSync(`apps/client/public/art/${n}.png`); return (b.readUInt32BE(16) * b.readUInt32BE(20) * 4) / 2 ** 20; };
    for (const [id, s] of Object.entries(scenes)) expect(missing(asked(play(s)), sceneSheets(id)), id).toEqual([]);
    const R = DUNGEONS.gramado.rooms.length, done = (n: number): RoomState[] => Array.from({ length: R }, (_, i) => (i < n ? 2 : 0));
    for (const [rooms, stage] of [...Array.from({ length: R }, (_, n) => [done(n), 'salas'] as const), [done(R - 1), 'encaixes'], [done(R - 1), 'duelo'], [done(R - 1), 'volta']] as const) {
      const need = lawnSheets(rooms, stage), idle = idleSheets('gramado', need), held = all.filter((n) => !idle.includes(n)), ground = held.filter((n) => n.startsWith('ground_'));
      expect(missing([...need], all), stage).toEqual([]);
      // Do chão só ficam abertos os pedaços à vista: quatro, no pior caso.
      const mb = held.filter((n) => !ground.includes(n)).reduce((n, x) => n + size(x), 0) + Math.max(...ground.map(size)) * 4; expect(mb, `${rooms.join('')} ${stage}`).toBeLessThan(stage === 'volta' ? 300 : 250);
    }
  });
  it('as peças do corpo de cada chefe em close ficam na mesma folha', () => {
    for (const body of ['mor', 'big', 'nau', 'din', 'cro']) expect(new Set(Object.entries(ATLAS.posters).filter(([n]) => n.startsWith(`${body}_`)).map(([, m]) => m.s)).size, body).toBe(1);
  });
});
