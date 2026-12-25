import type { MageId } from '@bm/sim';
import { ATLAS, type AnimName, type Assets } from '../render/assets.ts';
import { drawMage } from '../render/mage-view.ts';
import { h } from './dom.ts';

/** Retrato fixo: recorte do busto. */
export function bust(assets: Assets, mage: MageId, size = 44): HTMLCanvasElement {
  const c = h('canvas', { width: String(size), height: String(size), class: 'bust', 'aria-hidden': 'true' }), g = c.getContext('2d')!;
  drawMage(g, assets, mage, { anim: 'idle', frame: 0, dir: 'down', flip: false }, size / 2 - 1, size + 13);
  return c;
}

const SHOW: AnimName[] = ['victory', 'idle', 'cast', 'idle', 'skill', 'walk', 'ult', 'idle'];
/** Mago animado que alterna os próprios movimentos. */
export class Preview {
  readonly el = h('canvas', { width: '110', height: '110', class: 'preview' });
  private readonly g = this.el.getContext('2d')!;
  private readonly assets: Assets;
  private readonly flip: boolean;
  private mage: MageId | null = null;
  private i = 0; private t = 0;
  /** Prende numa animação só. */
  hold: AnimName | null = null;
  constructor(assets: Assets, flip = false) { this.assets = assets; this.flip = flip; }
  set(mage: MageId | null): void { if (mage === this.mage) return; this.mage = mage; this.i = 0; this.t = 0; }
  update(dt: number): void {
    this.g.clearRect(0, 0, 110, 110);
    if (!this.mage) return;
    const name = this.hold ?? SHOW[this.i % SHOW.length]!, a = ATLAS.anims[name], loops = name === 'idle' || name === 'walk' ? 2 : 1;
    this.t += dt;
    let f = Math.floor(this.t * a.fps);
    if (this.hold === 'death') f = Math.min(f, a.n - 1);
    else if (f >= a.n * loops && !this.hold) { this.i++; this.t = 0; f = 0; }
    this.g.globalAlpha = 0.35; this.g.fillStyle = '#05030a'; this.g.beginPath(); this.g.ellipse(55, 95, 18, 7, 0, 0, Math.PI * 2); this.g.fill(); this.g.globalAlpha = 1;
    drawMage(this.g, this.assets, this.mage, { anim: name, frame: f % a.n, dir: name === 'walk' || name === 'cast' ? 'side' : 'down', flip: this.flip }, 55, 95);
  }
}

export function abilityIcon(assets: Assets, row: number, slot: number): HTMLCanvasElement {
  const S = ATLAS.icon, c = h('canvas', { width: String(S), height: String(S), class: 'icon', 'aria-hidden': 'true' });
  c.getContext('2d')!.drawImage(assets.icons, slot * S, row * S, S, S, 0, 0, S, S);
  return c;
}
