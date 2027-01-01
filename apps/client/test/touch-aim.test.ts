import { Btn, type Input, createMatch } from '@bm/sim';
import { describe, expect, it } from 'vitest';
import type { Aimer } from '../src/game/session.ts';
import { type TouchRead, touchAim } from '../src/input/touch-aim.ts';

const [me, foe] = createMatch({ map: 'floresta', mages: ['necromante', 'roberson'], seed: 1 }).mages;
const at = (dx: number, dy: number, extra: Partial<Aimer['foe']> = {}, mine: Partial<Aimer['me']> = {}): Aimer => ({ me: { ...me, x: 500, y: 400, ...mine }, foe: { ...foe, x: 500 + dx, y: 400 + dy, ...extra } });
const read = (r: Partial<TouchRead> = {}): TouchRead => ({ b: 0, move: null, aim: null, ...r });
/** Graus de 0 a 360; 90 é para baixo. */
const deg = (i: Input): number => Math.round((i.a / 1024) * 360) % 360;

describe('mira do toque', () => {
  it('toque seco mira em quem está à vista, mesmo andando para o outro lado', () => {
    const i = touchAim(0)(read({ b: Btn.Skill1 | Btn.Left, move: Math.PI }), at(0, 200), { assist: true, lead: 0 });
    expect(deg(i)).toBe(90); expect(i.d).toBe(200);
  });
  it('arrastar manda, e a inclinação escolhe a distância', () => {
    const aim = touchAim(0), near = aim(read({ b: Btn.Skill2, aim: { angle: Math.PI, mag: 0.3 } }), at(0, 200), { assist: true, lead: 0 }), far = aim(read({ b: Btn.Skill2, aim: { angle: Math.PI, mag: 1 } }), at(0, 200), { assist: true, lead: 0 });
    expect(deg(near)).toBe(180); expect(near.d).toBeLessThan(far.d);
  });
  it('a magia que ainda vai sair não perde a mira quando o dedo solta', () => {
    const aim = touchAim(0); aim(read({ b: Btn.Ult, aim: { angle: Math.PI, mag: 1 } }), at(0, 200), { assist: true, lead: 0 });
    let i: Input | null = null; for (let t = 0; t < 30; t++) i = aim(read({ b: Btn.Right, move: 0 }), at(0, 200, {}, { cast: { slot: 4, t: 30 - t } }), { assist: true, lead: 0 });
    expect(deg(i!)).toBe(180);
  });
  it('a mobilidade vai para onde se anda, não para o rival', () => { expect(deg(touchAim(0)(read({ b: Btn.Move | Btn.Left, move: Math.PI }), at(200, 0), { assist: true, lead: 0 }))).toBe(180); });
  it('não entrega quem está escondido', () => {
    expect(deg(touchAim(0)(read({ b: Btn.Basic }), { ...at(0, 200), hidden: true }, { assist: true, lead: 0 }))).toBe(0);
    expect(deg(touchAim(0)(read({ b: Btn.Basic }), at(0, 200, { ghost: true }), { assist: true, lead: 0 }))).toBe(0);
  });
  it('sem atacar, volta a olhar para onde se anda', () => {
    const aim = touchAim(0); aim(read({ b: Btn.Basic }), at(0, 200), { assist: true, lead: 0 });
    let i: Input | null = null; for (let t = 0; t < 14; t++) i = aim(read({ b: Btn.Left, move: Math.PI }), at(0, 200), { assist: true, lead: 0 });
    expect(deg(i!)).toBe(180);
  });
  it('arrastar para perto do rival gruda nele; para longe, obedece', () => {
    const go = (angle: number): number => deg(touchAim(0)(read({ b: Btn.Basic, aim: { angle, mag: 1 } }), at(200, 0), { assist: true, lead: 0 }));
    expect(go(0.6)).toBe(0); expect(go(1.2)).toBe(69);
    expect(deg(touchAim(0)(read({ b: Btn.Basic, aim: { angle: 0.6, mag: 1 } }), at(200, 0), { assist: false, lead: 0 }))).toBe(34);
  });
  it('numa sala cheia, quem aponta escolhe o inimigo', () => {
    const a = { ...at(60, 0), crowd: [{ x: 560, y: 400 }, { x: 300, y: 420 }] }; // o mais perto à direita, o outro à esquerda
    expect(Math.abs(deg(touchAim(0)(read({ b: Btn.Basic, aim: { angle: Math.PI, mag: 1 } }), a, { assist: true, lead: 0 })) - 174)).toBeLessThan(3);
  });
  it('só se adianta a quem anda quando pedem, e não se confunde com um salto', () => {
    const run = (lead: number, step: number): number => { const aim = touchAim(0); let i: Input | null = null; for (let t = 0; t < 20; t++) i = aim(read({ b: Btn.Basic }), at(200, t * step), { assist: true, lead }); return deg(i!) - Math.round((Math.atan2(19 * step, 200) * 180) / Math.PI); };
    expect(Math.abs(run(0, 5))).toBeLessThan(2); expect(run(0.5, 5)).toBeGreaterThan(5); expect(Math.abs(run(0.5, 20))).toBeLessThan(2);
  });
});
