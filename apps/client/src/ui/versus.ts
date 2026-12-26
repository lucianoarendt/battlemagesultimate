import { MAGES, type MageId } from '@bm/sim';
import type { Assets } from '../render/assets.ts';
import { h } from './dom.ts';
import { Portrait } from './portrait.ts';
import { sigil } from './sigil.ts';

/** Entrada da partida. Passa por cima da contagem e some sozinha: não segura a luta nem os comandos. */
export class Versus {
  readonly el: HTMLElement;
  private readonly portraits: Portrait[];
  /** Relógio de verdade: num aparelho lento a entrada não pode invadir a luta. */
  private until = performance.now() + 1900;
  constructor(assets: Assets, mages: [MageId, MageId], names: [string, string]) {
    this.portraits = mages.map((m, i) => { const p = new Portrait(assets, i === 1); p.set(m); p.play('select'); return p; });
    const half = (i: 0 | 1): HTMLElement => { const el = h('div', { class: `half h${i}` }, this.portraits[i]!.el, h('div', { class: 'tag' }, h('strong', {}, MAGES[mages[i]].name), h('span', {}, names[i]))); el.style.setProperty('--c', MAGES[mages[i]].color); return el; };
    this.el = h('div', { class: 'vs', 'aria-hidden': 'true' }, half(0), half(1), h('div', { class: 'clash' }, h('b', {}, 'VS')));
    this.el.querySelector('.clash')!.prepend(sigil());
  }
  /** Devolve falso quando acaba. */
  tick(dt: number): boolean {
    const left = this.until - performance.now();
    this.portraits.forEach((p) => p.tick(dt));
    if (left < 350) this.el.classList.add('out');
    if (left <= 0) this.el.remove();
    return left > 0;
  }
  skip(): void { this.until = Math.min(this.until, performance.now() + 350); }
}
