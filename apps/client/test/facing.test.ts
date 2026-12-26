import { AIM_STEPS } from '@bm/sim';
import { describe, expect, it } from 'vitest';
import { lerpAim } from '../src/game/session.ts';
import { type Facing, SLACK, facing, gait } from '../src/render/facing.ts';

const aim = (deg: number): number => ((Math.round((deg / 360) * AIM_STEPS) % AIM_STEPS) + AIM_STEPS) % AIM_STEPS;
/** Direção na tela, em graus como a mira (0 = direita, 90 = baixo), que o desenho mostra. */
const shown = (f: Facing): number => { const turn = (f.dir * 45 + f.off * 15) * (f.flip ? -1 : 1); return (90 - turn + 720) % 360; };
const gap = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);

describe('para onde o mago olha', () => {
  it('as oito direções usam o corpo certo', () => {
    const want: [number, number, boolean | null][] = [[90, 0, null], [45, 1, false], [0, 2, false], [-45, 3, false], [-90, 4, null], [-135, 3, true], [180, 2, true], [135, 1, true]];
    for (const [deg, dir, flip] of want) { const f = facing(aim(deg)); expect(f.dir, `${deg}`).toBe(dir); expect(f.off).toBe(0); if (flip !== null) expect(f.flip, `${deg}`).toBe(flip); }
  });
  it('sem histórico, o desenho erra a mira em no máximo meio passo', () => {
    for (let a = 0; a < AIM_STEPS; a++) expect(gap(shown(facing(a)), (a / AIM_STEPS) * 360), `${a}`).toBeLessThanOrEqual(7.7);
  });
  it('mostra 24 ângulos diferentes', () => {
    expect(new Set(Array.from({ length: AIM_STEPS }, (_, a) => Math.round(shown(facing(a))))).size).toBe(24);
  });
  it('tremer na fronteira não troca o corpo; passar da folga troca', () => {
    let f = facing(aim(0));
    for (let i = 0; i < 40; i++) { f = facing(aim(i % 2 ? 24 : 21), f); expect(f.dir).toBe(2); }
    const past = 22.5 + (SLACK.body / Math.PI) * 180 + 1;
    expect(facing(aim(past), f).dir).toBe(1);
    expect(facing(aim(21), facing(aim(past), f)).dir).toBe(1);
  });
  it('o cajado também não treme entre dois ângulos', () => {
    const f = facing(aim(0));
    expect(facing(aim(8.5), f).off).toBe(0);
    expect(facing(aim(12), f).off).toBe(-1);
  });
  it.each([1, -1])('uma volta inteira passa por tudo sem pular (sentido %i)', (way) => {
    let f = facing(aim(10)), turns = 0;
    for (let i = 1; i <= AIM_STEPS * 2; i++) {
      const a = (((aim(10) + i * way) % AIM_STEPS) + AIM_STEPS) % AIM_STEPS, n = facing(a, f);
      expect(gap(shown(n), (a / AIM_STEPS) * 360)).toBeLessThan(15);
      if (n.dir !== f.dir || n.flip !== f.flip) { turns++; expect(Math.abs(n.dir - f.dir)).toBe(1); }
      f = n;
    }
    expect(turns).toBe(16);
  });
  it('de frente, a mão do cajado fica onde estava', () => {
    expect(facing(aim(95), facing(aim(135))).flip).toBe(true);
    expect(facing(aim(85), facing(aim(45))).flip).toBe(false);
  });
});

describe('como as pernas andam', () => {
  it('para a frente, para trás e de lado', () => {
    expect(gait(100, 0, aim(0))).toEqual({ gait: 'walk', reverse: false });
    expect(gait(-100, 0, aim(0))).toEqual({ gait: 'back', reverse: true });
    expect(gait(0, 100, aim(0)).gait).toBe('strafe');
    expect(gait(0, 100, aim(0)).reverse).not.toBe(gait(0, -100, aim(0)).reverse);
  });
});

describe('mira do rival entre dois pacotes', () => {
  it('vai pelo lado mais curto da volta', () => {
    expect(lerpAim(1000, 24, 0.5)).toBeCloseTo(0);
    expect(lerpAim(24, 1000, 0.25)).toBeCloseTo(12);
    expect(lerpAim(100, 200, 0.5)).toBeCloseTo(150);
    for (let a = 0; a < AIM_STEPS; a += 37) for (let b = 0; b < AIM_STEPS; b += 41) { const m = lerpAim(a, b, 0.5); expect(m).toBeGreaterThanOrEqual(0); expect(m).toBeLessThan(AIM_STEPS); }
  });
});
