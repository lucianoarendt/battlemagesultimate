import { type Family, L1, L2, L3, North, R1, R2, R3, Select, South, Start, East, West } from '../input/pad-layout.ts';
import type { Action, Pad, Pads } from '../input/pads.ts';
import { h } from './dom.ts';

const WORDS: Record<Exclude<Family, 'num'>, Record<number, string>> = {
  xbox: { [South]: 'A', [East]: 'B', [West]: 'X', [North]: 'Y', [L1]: 'LB', [R1]: 'RB', [L2]: 'LT', [R2]: 'RT', [Select]: 'Select', [Start]: 'Start', [L3]: 'L3', [R3]: 'R3' },
  ps: { [South]: 'xis', [East]: 'bola', [West]: 'quadrado', [North]: 'triângulo', [L1]: 'L1', [R1]: 'R1', [L2]: 'L2', [R2]: 'R2', [Select]: 'Select', [Start]: 'Start', [L3]: 'L3', [R3]: 'R3' },
  nintendo: { [South]: 'B', [East]: 'A', [West]: 'Y', [North]: 'X', [L1]: 'L', [R1]: 'R', [L2]: 'ZL', [R2]: 'ZR', [Select]: '-', [Start]: '+', [L3]: 'L3', [R3]: 'R3' },
};
const PAD_DIRS: Record<number, string> = { 12: 'cima', 13: 'baixo', 14: 'esquerda', 15: 'direita' };
/** Formas desenhadas aqui, num quadro de 20 por 20. */
const SHAPE: Record<number, string> = { [South]: 'M6 6 14 14M14 6 6 14', [East]: 'M10 5a5 5 0 1 0 .01 0z', [West]: 'M6 6h8v8H6z', [North]: 'M10 5 15 14H5z' };

export function buttonName(pad: Pad, i: number): string {
  if (PAD_DIRS[i]) return `direcional ${PAD_DIRS[i]}`;
  if (pad.family !== 'num') return WORDS[pad.family][i] ?? `botão ${i + 1}`;
  const at = pad.profile.layout?.buttons[i]; // genérico: o número impresso costuma ser o do botão cru
  return at && 'b' in at ? String(at.b + 1) : String(i + 1);
}
/** Desenho de um botão, na família do controle. */
export function glyph(pad: Pad, i: number): HTMLElement {
  const name = buttonName(pad, i), face = i <= North, el = h('span', { class: `gl ${face ? `face f${i}` : 'wide'} ${pad.family}`, role: 'img', 'aria-label': name });
  if (face && pad.family === 'ps') el.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${SHAPE[i]}"/></svg>`; else el.textContent = name;
  return el;
}
export const actionGlyph = (pads: Pads, pad: Pad, act: Action): HTMLElement => { const i = pads.binds(pad)[act][0]; return i === undefined ? h('span', {}, '?') : glyph(pad, i); };
/** Os cinco golpes, na ordem da barra de habilidades. */
export const slotGlyphs = (pads: Pads, pad: Pad): HTMLElement[] => (['basic', 'skill1', 'skill2', 'move', 'ult'] as const).map((a) => actionGlyph(pads, pad, a));

const NS = 'http://www.w3.org/2000/svg';
/** Esquema de um controle qualquer, com os botões que acendem: usado no assistente e no teste. */
export class PadArt {
  readonly el: SVGSVGElement;
  private readonly parts: Element[] = [];
  private readonly sticks: [Element, Element];
  constructor() {
    const el = document.createElementNS(NS, 'svg'), add = (tag: string, at: Record<string, string | number>, cls = ''): Element => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v)); if (cls) e.setAttribute('class', cls); el.append(e); return e; };
    el.setAttribute('viewBox', '0 0 320 190'); el.setAttribute('class', 'padart'); el.setAttribute('aria-hidden', 'true');
    const set = (i: number, e: Element): void => { this.parts[i] = e; };
    set(L2, add('rect', { x: 52, y: 4, width: 50, height: 14, rx: 6 })); set(R2, add('rect', { x: 218, y: 4, width: 50, height: 14, rx: 6 }));
    set(L1, add('rect', { x: 46, y: 22, width: 62, height: 12, rx: 5 })); set(R1, add('rect', { x: 212, y: 22, width: 62, height: 12, rx: 5 }));
    add('path', { d: 'M70 38h180c36 0 52 30 60 80 6 40 0 62-18 62-20 0-32-34-54-44H82c-22 10-34 44-54 44-18 0-24-22-18-62 8-50 24-80 60-80z' }, 'body');
    for (const [i, x, y] of [[12, 70, 58], [13, 70, 94], [14, 52, 76], [15, 88, 76]] as const) set(i, add('rect', { x, y, width: 16, height: 16, rx: 3 }));
    for (const [i, x, y] of [[North, 242, 60], [South, 242, 104], [West, 220, 82], [East, 264, 82]] as const) set(i, add('circle', { cx: x, cy: y, r: 10 }));
    set(Select, add('rect', { x: 130, y: 66, width: 20, height: 9, rx: 4 })); set(Start, add('rect', { x: 170, y: 66, width: 20, height: 9, rx: 4 }));
    set(L3, add('circle', { cx: 120, cy: 122, r: 19 }, 'ring')); set(R3, add('circle', { cx: 200, cy: 122, r: 19 }, 'ring'));
    this.sticks = [add('circle', { cx: 120, cy: 122, r: 11 }, 'nub'), add('circle', { cx: 200, cy: 122, r: 11 }, 'nub')];
    this.el = el;
  }
  show(buttons: readonly number[], axes: readonly number[]): void {
    this.parts.forEach((e, i) => e.classList.toggle('on', (buttons[i] ?? 0) > 0.5));
    this.sticks.forEach((e, k) => e.setAttribute('transform', `translate(${(axes[k * 2] ?? 0) * 12} ${(axes[k * 2 + 1] ?? 0) * 12})`));
  }
  /** Pisca o comando que o assistente está pedindo. */
  ask(target: { button?: number; stick?: 0 | 1; dx?: number; dy?: number } | null, clock: number): void {
    const k = Math.sin(clock * 5) * 0.5 + 0.5, b: number[] = []; if (target?.button !== undefined) b[target.button] = k > 0.35 ? 1 : 0;
    const ax = [0, 0, 0, 0]; if (target?.stick !== undefined) { ax[target.stick * 2] = (target.dx ?? 0) * k; ax[target.stick * 2 + 1] = (target.dy ?? 0) * k; }
    this.show(b, ax); this.sticks.forEach((e, i) => e.classList.toggle('on', target?.stick === i));
  }
}
