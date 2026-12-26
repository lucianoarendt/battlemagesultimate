import type { MageId } from '@bm/sim';
import { ATLAS, type Assets } from '../render/assets.ts';
import { calm } from '../settings.ts';
import { h } from './dom.ts';

const { big } = ATLAS, CELL = ATLAS.frame * big.scale;
export type BigAnim = keyof typeof big.anims;
const cellOf = (frame: number): [number, number] => [(frame % big.cols) * CELL, Math.floor(frame / big.cols) * CELL];

/** Recorte do rosto, para a grade e o placar. */
export function bust(assets: Assets, mage: MageId, w = 126, height = 150): HTMLCanvasElement {
  const c = h('canvas', { width: String(w), height: String(height), class: 'bust', 'aria-hidden': 'true' }), [sx, sy] = cellOf(big.anims.idle.at);
  c.getContext('2d')!.drawImage(assets.big[mage], sx + CELL / 2 - w / 2, sy + 88, w, height, 0, 0, w, height);
  return c;
}

/** Mago em tamanho de cartaz. Respira parado; `play` faz a animação dele e volta. */
export class Portrait {
  readonly el: HTMLElement;
  private readonly canvas = h('canvas', { width: String(CELL), height: String(CELL), 'aria-hidden': 'true' });
  private readonly g = this.canvas.getContext('2d')!;
  private readonly assets: Assets;
  private anim: BigAnim = 'idle'; private rest: BigAnim = 'idle'; private t = 0; private drawn = '';
  mage: MageId | null = null;

  constructor(assets: Assets, flip = false) {
    this.assets = assets;
    this.el = h('div', { class: `portrait ${flip ? 'flip' : ''}` }, this.canvas);
    // O mago cresce de meio em meio ponto até encher a altura do quadro.
    new ResizeObserver(([e]) => { this.el.style.setProperty('--k', String(Math.max(1, Math.round(Math.min(e!.contentRect.height / 84, e!.contentRect.width / 62)) / 2))); }).observe(this.el);
  }
  set(mage: MageId | null): void { if (mage !== this.mage) { this.mage = mage; this.anim = this.rest; this.t = 0; } }
  play(anim: BigAnim, rest: BigAnim = 'idle'): void { this.anim = anim; this.rest = rest; this.t = 0; }

  tick(dt: number): void {
    this.t += dt;
    let a = big.anims[this.anim];
    if (this.anim !== this.rest && this.t * a.fps >= a.n) { this.anim = this.rest; this.t = 0; a = big.anims[this.anim]; }
    // Movimento reduzido: um quadro só de cada pose.
    const f = calm() ? (this.anim === 'idle' ? 0 : Math.floor(a.n * 0.7)) : Math.floor(this.t * a.fps) % a.n, id = `${this.mage}${this.anim}${f}`;
    if (id === this.drawn) return;
    this.drawn = id; this.g.clearRect(0, 0, CELL, CELL);
    if (this.mage) this.g.drawImage(this.assets.big[this.mage], ...cellOf(a.at + f), CELL, CELL, 0, 0, CELL, CELL);
  }
}

export function abilityIcon(assets: Assets, row: number, slot: number): HTMLCanvasElement {
  const S = ATLAS.icon, c = h('canvas', { width: String(S), height: String(S), class: 'icon', 'aria-hidden': 'true' });
  c.getContext('2d')!.drawImage(assets.icons, slot * S, row * S, S, S, 0, 0, S, S);
  return c;
}
