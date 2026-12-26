/**
 * Traduz qualquer controle para o desenho padrão da Gamepad API (17 botões e 4 eixos), que é o único que o resto do jogo conhece.
 * Quem já chega como "standard" passa direto; os outros usam o que o assistente descobriu.
 */
export const South = 0, East = 1, West = 2, North = 3, L1 = 4, R1 = 5, L2 = 6, R2 = 7, Select = 8, Start = 9, L3 = 10, R3 = 11, Up = 12, Down = 13, Left = 14, Right = 15;
export const STD_BUTTONS = 17;

/** Onde mora um comando: botão, um lado de um eixo (com o valor de repouso, que em gatilho pode ser -1) ou uma direção do direcional. */
export type Bind = { b: number } | { a: number; s: 1 | -1; r: number } | { h: number; d: 0 | 1 | 2 | 3 };
export interface Layout { buttons: (Bind | null)[]; axes: [Bind | null, Bind | null, Bind | null, Bind | null] }
export interface RawPad { id: string; index: number; mapping: string; connected: boolean; buttons: readonly { pressed: boolean; value: number }[]; axes: readonly number[] }
export interface StdPad { buttons: number[]; axes: [number, number, number, number] }

/** Direcional num eixo só: -1 é cima e cresce no sentido do relógio até 1; solto, fica fora de [-1, 1]. Alguns mandam 0 antes do primeiro toque. */
export function hatDirs(v: number): [boolean, boolean, boolean, boolean] {
  const k = (v + 1) * 3.5, i = Math.round(k);
  if (v < -1.05 || v > 1.05 || Math.abs(k - i) > 0.25) return [false, false, false, false];
  return [i === 7 || i === 0 || i === 1, i >= 1 && i <= 3, i >= 3 && i <= 5, i >= 5 && i <= 7];
}

/** De -1 a 1: quanto o comando está acionado, contando a partir do repouso. */
export function readBind(p: RawPad, bind: Bind | null): number {
  if (!bind) return 0;
  if ('b' in bind) { const b = p.buttons[bind.b]; return b ? Math.max(b.value, b.pressed ? 1 : 0) : 0; }
  if ('h' in bind) return hatDirs(p.axes[bind.h] ?? 9)[bind.d] ? 1 : 0;
  const v = (p.axes[bind.a] ?? bind.r) - bind.r, room = v * bind.s > 0 ? 1 - bind.r * bind.s : 1 + bind.r * bind.s;
  return room < 0.05 ? 0 : Math.max(-1, Math.min(1, (v * bind.s) / room));
}

export function normalize(p: RawPad, layout: Layout | null, center: readonly number[] = [0, 0, 0, 0]): StdPad {
  const buttons = Array.from({ length: STD_BUTTONS }, (_, i) => layout ? Math.max(0, readBind(p, layout.buttons[i] ?? null)) : readBind(p, { b: i }));
  const axis = (i: number): number => { const v = (layout ? readBind(p, layout.axes[i]!) : p.axes[i] ?? 0) - (center[i] ?? 0); return Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0; };
  return { buttons, axes: [axis(0), axis(1), axis(2), axis(3)] };
}

/** Só entra o que tem jeito de controle. Sensor, pedal e volante simples ficam de fora. */
export const looksPlayable = (p: RawPad): boolean => p.buttons.length >= 4 && (p.axes.length >= 2 || p.buttons.length >= 8);

/** Fabricante e modelo. O Chrome escreve "Vendor: 054c Product: 09cc"; o Firefox começa com "054c-09cc-". */
export function usbId(id: string): string | null {
  const m = /vendor:\s*([0-9a-f]{4}).*product:\s*([0-9a-f]{4})/i.exec(id) ?? /^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/i.exec(id);
  return m ? `${m[1]!.padStart(4, '0')}:${m[2]!.padStart(4, '0')}`.toLowerCase() : null;
}
export const shortName = (id: string): string => id.replace(/^[0-9a-f]{1,4}-[0-9a-f]{1,4}-/i, '').replace(/\s*\((standard gamepad|vendor:|xinput).*$/i, '').trim().slice(0, 28) || 'Controle';

export type Family = 'xbox' | 'ps' | 'nintendo' | 'num';
export function guessFamily(p: Pick<RawPad, 'id' | 'mapping'>): Family {
  const usb = usbId(p.id) ?? '';
  if (/^054c:|dualshock|dualsense|playstation|\bps[2345]\b/i.test(`${usb} ${p.id}`)) return 'ps';
  if (/^057e:|nintendo|joy-con|switch|pro controller/i.test(`${usb} ${p.id}`)) return 'nintendo';
  if (/^045e:|xbox|xinput/i.test(`${usb} ${p.id}`)) return 'xbox';
  return p.mapping === 'standard' ? 'xbox' : 'ps';
}

const b = (n: number): Bind => ({ b: n }), a = (n: number, s: 1 | -1 = 1): Bind => ({ a: n, s, r: 0 }), hat = (axis: number): Bind[] => [0, 2, 3, 1].map((d) => ({ h: axis, d: d as 0 | 1 | 2 | 3 }));
/**
 * Palpites, nunca certezas: o assistente confere três comandos e só aproveita o palpite se todos baterem.
 * 0079:0006 é o chip DragonRise das cópias de PS2. Botões: SDL_GameControllerDB (entrada do Linux). Eixos: o Chromium numera pelo uso HID,
 * então o analógico direito cai nos eixos 2 e 5 e o direcional no 9.
 */
const GUESSES: Record<string, { axes: number; layout: Layout }> = {
  '0079:0006': { axes: 10, layout: { buttons: [b(2), b(1), b(3), b(0), b(4), b(5), b(6), b(7), b(8), b(9), b(10), b(11), ...hat(9)], axes: [a(0), a(1), a(2), a(5)] } },
};
export function guessLayout(p: RawPad): Layout | null { const g = GUESSES[usbId(p.id) ?? '']; return g && p.axes.length === g.axes && p.buttons.length >= 12 ? structuredClone(g.layout) : null; }

export const sameBind = (x: Bind | null, y: Bind | null): boolean => {
  if (!x || !y) return x === y;
  if ('b' in x) return 'b' in y && x.b === y.b;
  if ('h' in x) return 'h' in y && x.h === y.h && x.d === y.d;
  return 'a' in y && x.a === y.a && x.s === y.s;
};

/** Descobre qual comando a pessoa acionou, comparando com o controle em repouso. */
export class Capture {
  private readonly rest: number[];
  private readonly held: boolean[];
  private found: Bind | null = null; private since = 0;
  constructor(p: RawPad) { this.rest = [...p.axes]; this.held = p.buttons.map((x) => x.pressed || x.value > 0.5); }

  private now(p: RawPad, want: 'button' | 'stick'): Bind | null {
    const button = p.buttons.findIndex((x, i) => (x.pressed || x.value > 0.5) && !this.held[i]);
    let axis: Bind | null = null, best = 0.5;
    p.axes.forEach((v, i) => {
      const r = this.rest[i] ?? 0;
      if (Math.abs(r) > 1.05 || Math.abs(v) > 1.05) { const d = hatDirs(v).indexOf(true); if (d >= 0 && best < 2) { axis = { h: i, d: d as 0 | 1 | 2 | 3 }; best = 2; } return; }
      const room = v > r ? 1 - r : 1 + r, far = room < 0.05 ? 0 : Math.abs(v - r) / room;
      if (far > best) { best = far; axis = { a: i, s: v > r ? 1 : -1, r: Math.abs(r) > 0.8 ? Math.sign(r) : Math.abs(r) < 0.3 ? r : 0 }; }
    });
    // Muito gatilho manda botão e eixo juntos: em pedido de botão vale o botão, em pedido de analógico vale o eixo.
    const asButton = button >= 0 ? { b: button } : null;
    return want === 'stick' ? axis ?? asButton : asButton ?? axis;
  }
  /** Devolve o comando depois de segurado um instante e solto. */
  feed(p: RawPad, want: 'button' | 'stick', at: number): Bind | null {
    p.buttons.forEach((x, i) => { if (!x.pressed && x.value < 0.3) this.held[i] = false; });
    const cur = this.now(p, want);
    if (cur) { if (!this.found || (!sameBind(this.found, cur) && at - this.since < 60)) { this.found = cur; this.since = at; } return null; }
    const done = this.found; this.found = null;
    return done && at - this.since >= 40 ? done : null;
  }
  get pending(): boolean { return this.found !== null; }
}
