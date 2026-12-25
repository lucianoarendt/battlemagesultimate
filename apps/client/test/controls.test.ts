import { Btn, createMatch } from '@bm/sim';
import { describe, expect, it } from 'vitest';
import { DUO_KEYS, SOLO_KEYS, keyboardAim } from '../src/input/controls.ts';

const [me, foe] = createMatch({ map: 'floresta', mages: ['necromante', 'roberson'], seed: 1 }).mages;
const at = (dx: number, dy: number, extra = {}): Parameters<typeof keyboardAim>[2] => ({ me: { ...me, x: 500, y: 400 }, foe: { ...foe, x: 500 + dx, y: 400 + dy, ...extra } });

describe('mira pelo teclado', () => {
  it('gruda no rival que está mais ou menos para onde se anda', () => {
    const a = keyboardAim(Btn.Right, 0, at(300, 90));
    expect(a.angle).toBeCloseTo(Math.atan2(90, 300)); expect(a.dist).toBeCloseTo(Math.hypot(300, 90));
  });
  it('obedece a direção quando o rival está para o outro lado', () => { expect(keyboardAim(Btn.Left, 0, at(300, 0)).angle).toBeCloseTo(Math.PI); });
  it('não entrega quem está escondido', () => { expect(keyboardAim(Btn.Up, 0, at(20, -60, { ghost: true }))).toEqual({ angle: -Math.PI / 2, dist: 180 }); });
});

it('dois no teclado não dividem tecla, e cada um tem as nove ações', () => {
  const [a, b] = DUO_KEYS.map((k) => Object.keys(k)) as [string[], string[]];
  expect(a.filter((k) => b.includes(k))).toEqual([]);
  for (const map of [...DUO_KEYS, SOLO_KEYS]) expect(Object.values(map).reduce((s, x) => s | x, 0)).toBe(511);
});
