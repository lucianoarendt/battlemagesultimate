import { Btn, aimToRad, createMatch } from '@bm/sim';
import { beforeEach, describe, expect, it } from 'vitest';
import { HOLD, OCTANT_BITS, type PadRead, octant, padAim, shape } from '../src/input/pad-aim.ts';
import { Capture, type RawPad, guessFamily, guessLayout, hatDirs, looksPlayable, normalize, readBind, usbId } from '../src/input/pad-layout.ts';
import { Pads, type Profile, type UiAct } from '../src/input/pads.ts';
import { Seats } from '../src/input/seats.ts';

const PS4 = 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', PS2 = 'Generic   USB  Joystick   (Vendor: 0079 Product: 0006)';
const raw = (o: Partial<RawPad> & { down?: number[] } = {}): RawPad => ({ id: PS4, index: 0, mapping: 'standard', connected: true, axes: [0, 0, 0, 0], ...o, buttons: Array.from({ length: o.buttons?.length ?? 17 }, (_, i) => ({ pressed: !!o.down?.includes(i), value: o.down?.includes(i) ? 1 : 0 })) });
const twelve = { length: 12 } as unknown as RawPad['buttons'];

describe('analógico', () => {
  it('zona morta redonda: o centro é nada, a borda é tudo, e a diagonal vale igual', () => {
    expect(shape(0.1, 0.1, 0.18)).toBeNull(); expect(shape(0, 0.96, 0.18)!.mag).toBe(1);
    expect(shape(0.5, 0, 0.18)!.mag).toBeCloseTo(shape(0.3536, 0.3536, 0.18)!.mag, 3); expect(shape(0.2, 0, 0.18)!.mag).toBeLessThan(0.02);
  });
  it('oito direções sem tremer na fronteira', () => {
    expect(OCTANT_BITS[octant(0, null)]).toBe(Btn.Right); expect(OCTANT_BITS[octant(-Math.PI / 2, null)]).toBe(Btn.Up); expect(OCTANT_BITS[octant(Math.PI * 0.75, null)]).toBe(Btn.Left | Btn.Down);
    const edge = Math.PI / 8; expect(octant(edge + 0.05, 0)).toBe(0); expect(octant(edge - 0.05, 1)).toBe(1); expect(octant(edge + 0.2, 0)).toBe(1);
  });
});

describe('tradução de controles fora do padrão', () => {
  it('direcional num eixo só, solto fora da faixa ou em zero antes do primeiro toque', () => {
    for (const v of [3.2857, 1.2857, 0]) expect(hatDirs(v)).toEqual([false, false, false, false]);
    expect([-1, -0.7143, -0.4286, 0.1429, 0.7143, 1].map((v) => hatDirs(v).map(Number).join(''))).toEqual(['1000', '1100', '0100', '0010', '0001', '1001']);
  });
  it('gatilho que descansa em -1 vai de 0 a 1', () => {
    const at = (v: number): number => readBind(raw({ axes: [v] }), { a: 0, s: 1, r: -1 });
    expect([at(-1), at(0), at(1)]).toEqual([0, 0.5, 1]);
  });
  it('fabricante sai do nome no Chrome e no Firefox', () => { expect(usbId(PS2)).toBe('0079:0006'); expect(usbId('79-6-Generic USB Joystick')).toBe('0079:0006'); expect(usbId('Xbox 360 Controller (XInput STANDARD GAMEPAD)')).toBeNull(); });
  it('família dos desenhos, e palpite só para o chip que tem fonte', () => {
    expect(guessFamily(raw())).toBe('ps'); expect(guessFamily(raw({ id: 'Pro Controller (Vendor: 057e Product: 2009)' }))).toBe('nintendo'); expect(guessFamily(raw({ id: 'xinput' }))).toBe('xbox'); expect(guessFamily(raw({ id: PS2, mapping: '' }))).toBe('ps');
    const ps2 = raw({ id: PS2, mapping: '', axes: [0, 0, 0.5, 0, 0, -1, 0, 0, 0, -0.4286], buttons: twelve, down: [2, 7] }), lay = guessLayout(ps2)!, std = normalize(ps2, lay);
    expect(std.axes).toEqual([0, 0, 0.5, -1]); expect(std.buttons.flatMap((v, i) => (v ? [i] : []))).toEqual([0, 7, 15]);
    expect(guessLayout(raw({ id: 'Twin USB (Vendor: 0810 Product: 0001)', mapping: '', buttons: twelve }))).toBeNull();
  });
  it('assistente distingue botão, eixo, gatilho e direcional, e só aceita depois de soltar', () => {
    const rest = { id: PS2, mapping: '', buttons: twelve }, still = [0, 0, 0, 0, -1, 3.2857];
    const find = (axes: number[], down: number[], want: 'button' | 'stick') => { const c = new Capture(raw({ ...rest, axes: still })); expect(c.feed(raw({ ...rest, axes, down }), want, 0)).toBeNull(); c.feed(raw({ ...rest, axes, down }), want, 80); return c.feed(raw({ ...rest, axes: still }), want, 90); };
    expect(find(still, [5], 'button')).toEqual({ b: 5 }); expect(find([0, 0, 0, -1, -1, 3.2857], [], 'stick')).toEqual({ a: 3, s: -1, r: 0 });
    expect(find([0, 0, 0, 0, 1, 3.2857], [7], 'button')).toEqual({ b: 7 }); expect(find([0, 0, 0, 0, 1, 3.2857], [], 'button')).toEqual({ a: 4, s: 1, r: -1 });
    expect(find([0, 0, 0, 0, -1, -0.4286], [], 'button')).toEqual({ h: 5, d: 1 });
  });
});

describe('controles ligados', () => {
  let now: number, plugged: (RawPad | null)[], saved: Record<string, Profile>, acts: string[], strangers: number[], lost: number[], focus: boolean, p: Pads;
  const make = (): Pads => { const x = new Pads(() => plugged, { load: () => structuredClone(saved), save: (all) => { saved = structuredClone(all); } }, () => focus); x.onUi = (i, a: UiAct) => acts.push(`${i}${a}`); x.onStranger = (i) => strangers.push(i); x.onLost = (i) => lost.push(i); return x; };
  const tick = (...pads: (RawPad | null)[]): void => { plugged = pads; now += 16; p.poll(now); };
  beforeEach(() => { now = 0; plugged = []; saved = {}; acts = []; strangers = []; lost = []; focus = true; p = make(); });

  it('um aperto vale uma vez; toque mais curto que um tick não se perde', () => {
    tick(raw()); p.enabled = true; tick(raw({ down: [7] })); tick(raw()); expect(p.read(0).b).toBe(Btn.Basic); expect(p.read(0).b).toBe(0);
    tick(raw({ down: [7] })); expect(p.read(0).b).toBe(Btn.Basic); expect(p.read(0).b).toBe(Btn.Basic); // segurar repete
    tick(raw({ down: [0] })); tick(raw({ down: [0] })); expect(acts.filter((a) => a === '0ok')).toHaveLength(1);
  });
  it('dois controles iguais não se misturam, na leitura nem no perfil', () => {
    tick(raw(), raw({ index: 1 })); p.enabled = true; tick(raw({ axes: [1, 0, 0, 0] }), raw({ index: 1, axes: [0, -1, 0, 0], down: [3] }));
    expect(p.read(0).b).toBe(Btn.Right); expect(p.read(1).b).toBe(Btn.Up | Btn.Ult);
    p.save(1, { icons: 'num' }); expect(p.pad(0)!.family).toBe('ps'); expect(p.pad(1)!.family).toBe('num'); p = make(); tick(raw(), raw({ index: 1 })); expect(p.pad(0)!.family).toBe('ps'); expect(p.pad(1)!.family).toBe('num');
  });
  it('botão que veio apertado do menu, ou preso ao perder o foco, só vale depois de solto', () => {
    tick(raw()); tick(raw({ down: [0] })); p.hush(); p.enabled = true; tick(raw({ down: [0] })); expect(p.read(0).b).toBe(0); tick(raw()); tick(raw({ down: [0] })); expect(p.read(0).b).toBe(Btn.Move);
    focus = false; tick(raw({ down: [0], axes: [1, 0, 0, 0] })); expect(p.read(0)).toMatchObject({ b: 0, move: null }); focus = true; tick(raw({ down: [0] })); expect(p.read(0).b).toBe(0);
  });
  it('desligar avisa e zera; o primeiro botão de um controle novo vale ao soltar, e botão emperrado nunca', () => {
    tick(raw({ down: [0] })); expect(acts).toEqual([]); tick(raw()); expect(acts).toEqual(['0ok']);
    p.enabled = true; tick(raw({ axes: [1, 0, 0, 0] })); tick(null); expect(lost).toEqual([0]); expect(p.read(0).b).toBe(0);
    acts = []; tick(raw({ down: [0] })); for (let i = 0; i < 200; i++) tick(raw({ down: [0] })); tick(raw()); expect(acts).toEqual([]);
  });
  it('segurar o direcional nos menus repete depois de uma pausa', () => { tick(raw()); for (let i = 0; i < 60; i++) tick(raw({ down: [13] })); expect(acts.length).toBeGreaterThan(4); expect(acts.length).toBeLessThan(8); });
  it('sem configuração não joga nem navega: só pede o assistente; volante e sensor nem aparecem', () => {
    const odd = { id: PS2, mapping: '', buttons: twelve, axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 3.28] }; tick(raw(odd)); tick(raw({ ...odd, axes: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] })); expect([acts, strangers]).toEqual([[], []]);
    tick(raw({ ...odd, down: [2] })); expect(strangers).toEqual([0]); expect(acts).toEqual([]);
    expect(looksPlayable(raw({ buttons: { length: 2 } as unknown as RawPad['buttons'], axes: [0, 0, 0] }))).toBe(false);
  });
  it('trocar botões vale na hora e fica guardado; inverter troca confirmar e voltar', () => {
    tick(raw()); p.enabled = true; p.save(0, { binds: { ...p.binds(p.pad(0)!), ult: [11] }, swap: true }); tick(raw({ down: [11] })); expect(p.read(0).b).toBe(Btn.Ult); tick(raw({ down: [1] })); expect(acts).toEqual(['0ok']);
    p = make(); tick(raw()); expect(p.binds(p.pad(0)!).ult).toEqual([11]);
  });
  it('analógico gasto: calibrado, não anda sozinho e ainda chega às duas pontas', () => {
    const worn = [0.4, 0, 0, 0]; tick(raw({ axes: worn })); p.enabled = true; tick(raw({ axes: worn })); expect(p.read(0).b).toBe(Btn.Right);
    p.save(0, { center: worn, dead: 0.22 }); tick(raw({ axes: worn })); expect(p.read(0).b).toBe(0); tick(raw({ axes: [-0.7, 0, 0, 0] })); expect(p.read(0).b).toBe(Btn.Left); tick(raw({ axes: [1, 0, 0, 0] })); expect(p.read(0).b).toBe(Btn.Right);
  });
  it('sem API de controle, nada quebra', () => { p = new Pads(() => { throw new Error('bloqueado'); }, { load: () => ({}), save: () => undefined }, () => true); expect(() => { p.poll(1); }).not.toThrow(); });
});

describe('mira do controle', () => {
  const [me, foe] = createMatch({ map: 'floresta', mages: ['ignara', 'roberson'], seed: 1 }).mages, at = (dx: number, dy: number, extra = {}) => ({ me: { ...me, x: 500, y: 400 }, foe: { ...foe, x: 500 + dx, y: 400 + dy }, ...extra });
  const read = (o: Partial<PadRead> = {}): PadRead => ({ b: 0, move: null, aim: null, lock: false, hasAim: true, ...o }), deg = (a: number): number => Math.round((aimToRad(a) * 180) / Math.PI);
  it('o direito manda; solto, segura um instante e depois segue o passo', () => {
    const aim = padAim(0), far = at(-300, 0), left = { angle: Math.PI / 2, mag: 1 };
    expect(deg(aim(read({ aim: { angle: Math.PI, mag: 1 } }), at(0, 300), true).a)).toBe(180);
    expect(deg(aim(read({ move: left }), far, false).a)).toBe(180); for (let i = 0; i < HOLD; i++) aim(read({ move: left }), far, false); expect(deg(aim(read({ move: left }), far, false).a)).toBe(90);
  });
  it('meia inclinação escolhe a distância no chão; no fim do curso cai em quem está na mira', () => {
    const aim = padAim(0), d = (mag: number, a = at(200, 0)): number => aim(read({ aim: { angle: 0, mag } }), a, true).d;
    expect(d(0.3)).toBeLessThan(d(0.6)); expect(d(1)).toBe(200); expect(d(1, at(0, 200))).toBe(340);
  });
  it('a ajuda puxa pouco, só perto, e nunca entrega quem está escondido', () => {
    const go = (off: number, extra = {}, on = true): number => aimToRad(padAim(0)(read({ aim: { angle: 0, mag: 1 } }), at(300 * Math.cos(off), 300 * Math.sin(off), extra), on).a);
    expect(go(0.1)).toBeGreaterThan(0.01); expect(go(0.1)).toBeLessThan(0.04); expect(go(0.25)).toBe(0); expect(go(0.1, { hidden: true })).toBe(0); expect(go(0.1, {}, false)).toBe(0);
  });
  it('sem analógico direito mira pelo passo, e a trava segura enquanto se anda', () => {
    const aim = padAim(0), up = { angle: -Math.PI / 2, mag: 1 }, was = aim(read({ hasAim: false, move: up, b: Btn.Up }), at(300, 0), false).a; expect(deg(was)).toBe(270);
    expect(aim(read({ hasAim: false, move: { angle: 0, mag: 1 }, b: Btn.Right, lock: true }), at(300, 0), true).a).toBe(was);
  });
});

it('lugares: ninguém ocupa os dois lados, e um teclado sozinho usa as duas metades', () => {
  const s = new Seats(); expect(s.join('pad0')).toBe(0); expect(s.join('pad0')).toBeNull(); expect(s.join('right')).toBe(1); expect(s.join('pad1')).toBeNull();
  expect(s.soloKeys(1)).toBe(true); expect(s.keysSeat('left')).toBe(1); s.move('right', 0); expect(s.who).toEqual(['right', 'pad0']); expect(s.take(1, 'right')).toBe(false);
  s.leave('pad0'); s.join('left'); expect(s.soloKeys(0)).toBe(false); expect(s.keysSeat('left')).toBe(1);
});
