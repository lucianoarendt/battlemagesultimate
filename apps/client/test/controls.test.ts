import { Btn, createMatch } from '@bm/sim';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Controls, DUO_KEYS, SOLO_KEYS } from '../src/input/controls.ts';
import { keyboardAim } from '../src/input/keyboard-aim.ts';

const [me, foe] = createMatch({ map: 'floresta', mages: ['necromante', 'roberson'], seed: 1 }).mages;
const at = (dx: number, dy: number, extra = {}): Parameters<typeof keyboardAim>[2] => ({ me: { ...me, x: 500, y: 400 }, foe: { ...foe, x: 500 + dx, y: 400 + dy, ...extra } });

describe('mira pelo teclado', () => {
  it('gruda no rival que está mais ou menos para onde se anda', () => {
    const a = keyboardAim(Btn.Right, 0, at(300, 90));
    expect(a.angle).toBeCloseTo(Math.atan2(90, 300)); expect(a.dist).toBeCloseTo(Math.hypot(300, 90));
  });
  it('obedece a direção quando o rival está para o outro lado', () => { expect(keyboardAim(Btn.Left, 0, at(300, 0)).angle).toBeCloseTo(Math.PI); });
  it('não entrega quem está escondido', () => { expect(keyboardAim(Btn.Up, 0, at(20, -60, { ghost: true }))).toEqual({ angle: -Math.PI / 2, dist: 180 }); });
  it('entre o rival e as cópias dele, gruda em quem está mais perto da direção, seja quem for', () => {
    const a = { ...at(300, 200), alike: [{ x: 800, y: 380 }, { x: 300, y: 400 }] }; expect(keyboardAim(Btn.Right, 0, a).angle).toBeCloseTo(Math.atan2(-20, 300));
    expect(keyboardAim(Btn.Right, 0, { ...at(300, 0, { ghost: true }), alike: [{ x: 700, y: 480 }] }).angle).toBeCloseTo(Math.atan2(80, 200)); // a verdadeira está escondida
  });
});

it('dois no teclado não dividem tecla, e cada um tem as nove ações', () => {
  const [a, b] = DUO_KEYS.map((k) => Object.keys(k)) as [string[], string[]];
  expect(a.filter((k) => b.includes(k))).toEqual([]);
  for (const map of [...DUO_KEYS, SOLO_KEYS]) expect(Object.values(map).reduce((s, x) => s | x, 0)).toBe(511);
});

describe('teclas seguradas', () => {
  let win: EventTarget, c: Controls;
  beforeEach(() => { win = new EventTarget(); vi.stubGlobal('addEventListener', win.addEventListener.bind(win)); vi.stubGlobal('HTMLInputElement', function Input() { /* nenhum campo de texto em foco */ }); c = new Controls(new EventTarget() as HTMLElement); c.enabled = true; });
  afterEach(() => { vi.unstubAllGlobals(); });
  const key = (type: 'keydown' | 'keyup', code: string, repeat = false): void => { win.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code, repeat })); };
  const walking = (): number => c.solo(at(300, 0)).b;

  it('perder o foco solta tudo, e a repetição da tecla ainda apertada volta a andar', () => {
    key('keydown', 'KeyD'); expect(walking()).toBe(Btn.Right);
    win.dispatchEvent(new Event('blur')); expect(walking()).toBe(0);
    key('keydown', 'KeyD', true); expect(walking()).toBe(Btn.Right);
    key('keyup', 'KeyD'); expect(walking()).toBe(0);
  });
  it('tecla apertada antes de a luta abrir, ou no menu de pausa, vale assim que ele fecha', () => {
    c.enabled = false; key('keydown', 'KeyD'); expect(walking()).toBe(0);
    c.enabled = true; expect(walking()).toBe(Btn.Right);
  });
  it('toque dado e solto com o menu aberto não vira golpe depois', () => {
    c.enabled = false; key('keydown', 'KeyQ'); key('keyup', 'KeyQ'); c.enabled = true; expect(walking()).toBe(0);
  });
});
