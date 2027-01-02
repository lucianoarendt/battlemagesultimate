import { FOES, type Summon, secs } from '@bm/sim';
import { describe, expect, it } from 'vitest';
import { ATLAS, FOES as SPRITES, type SpriteMeta } from '../src/render/assets.ts';
import { foeShot } from '../src/render/foe-shot.ts';

/** Chefes de marionete não usam folha de quadros, e o eco roubado é o próprio mago. */
const PUPPETS = new Set(['lenhador_mor', 'bigorna', 'quebra_gelo', 'dinamo', 'cronometro', 'eco_roubado', 'ursao', 'laco', 'barao']);
/** O Gramado tem a sua própria folha. */
const LAWN = ATLAS.gramado_jogo as Record<string, SpriteMeta>;

describe('desenho dos inimigos', () => {
  for (const def of Object.values(FOES)) {
    if (PUPPETS.has(def.id)) continue;
    it(`${def.id} tem um quadro de verdade em todo instante de todo golpe`, () => {
      const look = (e: object, time: number): void => {
        const sm = { id: 7, s: def.id, x: 0, y: 0, f: 0, hp: def.hp, e: { act: -1, wind: 0, after: 0, rest: 0, rise: 0, inv: 0, phase: 1, kx: 0, ky: 0, st: [], hurt: -99, go: false, ...e } } as unknown as Summon;
        const { sprite, frame } = foeShot(sm, time), m = LAWN[sprite] ?? SPRITES[sprite];
        expect(m, sprite).toBeDefined(); expect(Number.isInteger(frame) && frame >= 0 && frame < m!.n, `${sprite} ${frame}`).toBe(true);
      };
      for (let t = 0; t < 90; t++) for (const go of [false, true]) look({ go }, t + 0.4);
      def.attacks.forEach((a, act) => {
        const delay = Math.max(0, ...a.effects.map((x) => ('delay' in x ? (x.delay ?? 0) : 0))), total = secs(delay + (a.rush?.time ?? 0) + a.after) + 30;
        for (const phase of def.boss ? [1, 2] : [1]) {
          for (let w = 1; w <= secs(a.windup); w++) look({ act, wind: w, phase }, w + 0.4);
          for (let q = 1; q <= total; q++) look({ act, after: q, phase }, q + 0.4);
        }
      });
    });
  }
});
