import type { MageId } from '@bm/sim';
import { ATLAS, type Assets, FX, PROPS } from '../render/assets.ts';
import { calm } from '../settings.ts';
import { h } from './dom.ts';
import { drawEntrance, entranceLength } from './entrance.ts';

const { big } = ATLAS, CELL = ATLAS.frame * big.scale;
export type BigAnim = keyof typeof big.anims;
const cellOf = (frame: number): [number, number] => [(frame % big.cols) * CELL, Math.floor(frame / big.cols) * CELL];

/** Os sombrios são altos: o recorte começa mais acima. */
const BUST_TOP: Partial<Record<MageId, number>> = { necromante: 48, roberson: 48, voltaire: 34 };
/** Recorte do rosto, para a grade e o placar. */
export function bust(assets: Assets, mage: MageId, w = 126, height = 150): HTMLCanvasElement {
  const c = h('canvas', { width: String(w), height: String(height), class: 'bust', 'aria-hidden': 'true' }), [sx, sy] = cellOf(big.anims.idle.at);
  c.getContext('2d')!.drawImage(assets.big[mage], sx + CELL / 2 - w / 2, sy + (BUST_TOP[mage] ?? 88), w, height, 0, 0, w, height);
  return c;
}

/** Mago em tamanho de cartaz. Respira parado; `play` faz uma animação dele e volta; `enter` o traz da borda da tela. */
export class Portrait {
  readonly el: HTMLElement;
  private readonly canvas = h('canvas', { 'aria-hidden': 'true' });
  private readonly g = this.canvas.getContext('2d')!;
  private readonly assets: Assets;
  private readonly flip: boolean;
  private anim: BigAnim | 'arrive' = 'idle'; private rest: BigAnim = 'idle'; private t = 0; private drawn = '';
  /** Distância, em pontos do cartaz, do centro do mago até a borda da tela de onde ele vem. */
  private reach = CELL / 2;
  mage: MageId | null = null;

  constructor(assets: Assets, flip = false) {
    this.assets = assets; this.flip = flip;
    this.el = h('div', { class: `portrait ${flip ? 'flip' : ''}` }, this.canvas);
    new ResizeObserver(() => this.fit()).observe(this.el);
  }
  /** O palco vai da borda da tela até um pouco além do quadro; o mago cresce de meio em meio ponto até encher a altura. */
  private fit(): void {
    const w = this.el.clientWidth, hh = this.el.clientHeight, box = this.el.getBoundingClientRect(); if (!w || !hh) return;
    const k = Math.max(1, Math.round(Math.min(hh / 92, w / 62)) / 2), edge = Math.max(0, Math.min(w, this.flip ? innerWidth - box.right : box.left)), beyond = Math.max(0, CELL / 2 - w / 2 / k) + 24;
    this.reach = Math.round((edge + w / 2) / k);
    const left = Math.max(this.reach, CELL / 2), W = left + Math.round(w / 2 / k + beyond), H = Math.max(CELL, Math.round(hh / k) + 60);
    this.canvas.width = W; this.canvas.height = H; this.canvas.style.width = `${W * k}px`; this.canvas.style.height = `${H * k}px`;
    this.canvas.style.bottom = `${-36 * k}px`; this.canvas.style[this.flip ? 'right' : 'left'] = `${w / 2 - left * k}px`;
    this.origin = [left, H - (CELL - ATLAS.footY * big.scale)]; this.drawn = '';
  }
  private origin: [number, number] = [CELL / 2, ATLAS.footY * big.scale];
  set(mage: MageId | null): void { if (mage !== this.mage) { this.mage = mage; this.anim = this.rest; this.t = 0; } }
  play(anim: BigAnim, rest: BigAnim = 'idle'): void { this.anim = anim; this.rest = rest; this.t = 0; }
  get arriving(): boolean { return this.anim !== this.rest; }
  /** Chega pela lateral. Quem pediu menos movimento vê só a pose final. */
  enter(rest: BigAnim = 'idle'): void { this.rest = rest; this.t = 0; this.anim = calm() ? 'select' : 'arrive'; }

  tick(dt: number): void {
    this.t += dt;
    const { g, canvas, mage } = this, [ox, oy] = this.origin;
    if (this.anim === 'arrive' && (!mage || this.t >= entranceLength(mage))) { this.anim = this.rest; this.t = 0; }
    if (this.anim === 'arrive') {
      const step = Math.floor(this.t * 30); if (this.drawn === `arrive${step}`) return;
      this.drawn = `arrive${step}`; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.imageSmoothingEnabled = false; g.translate(ox, oy);
      drawEntrance(g, this.assets.big[mage!], mage!, this.t, -this.reach); return;
    }
    let a = big.anims[this.anim];
    if (this.anim !== this.rest && this.t * a.fps >= a.n) { this.anim = this.rest; this.t = 0; a = big.anims[this.anim]; }
    // Movimento reduzido: um quadro só de cada pose.
    const f = calm() ? (this.anim === 'idle' ? 0 : Math.floor(a.n * 0.7)) : Math.floor(this.t * a.fps) % a.n, id = `${mage}${this.anim}${f}`;
    if (id === this.drawn) return;
    this.drawn = id; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    if (mage) g.drawImage(this.assets.big[mage], ...cellOf(a.at + f), CELL, CELL, ox - CELL / 2, oy - ATLAS.footY * big.scale, CELL, CELL);
  }
}

/** O rosto da Vela, no tamanho do recorte de um mago. */
export function wispBust(assets: Assets): HTMLCanvasElement {
  const c = h('canvas', { width: '126', height: '150', class: 'bust', 'aria-hidden': 'true' }), g = c.getContext('2d')!, m = PROPS['vela']!; g.imageSmoothingEnabled = false;
  g.drawImage(assets.props, m.x, m.y, m.w, m.h, 9, -4, m.w * 3, m.h * 3); return c;
}
/** 0: a fagulha; 1: o amparo. */
export function wispIcon(assets: Assets, k: number): HTMLCanvasElement {
  const S = 44, c = h('canvas', { width: String(S), height: String(S), class: 'icon', 'aria-hidden': 'true' }), g = c.getContext('2d')!; g.imageSmoothingEnabled = false;
  g.fillStyle = '#101c3c'; g.fillRect(0, 0, S, S);
  if (k === 0) { const m = FX['wisp_spark']!; g.translate(S / 2, S / 2); g.rotate(-Math.PI / 4); g.drawImage(assets.fx, m.x, m.y, m.w, m.h, -m.w * 0.85, -m.h * 0.85, m.w * 1.7, m.h * 1.7); return c; }
  g.strokeStyle = '#6fb7ff'; g.lineWidth = 3; g.beginPath(); g.arc(S / 2, S / 2, 18, 0, Math.PI * 2); g.stroke(); g.strokeStyle = '#c4e4ff'; g.lineWidth = 1; g.beginPath(); g.arc(S / 2, S / 2, 15, 0, Math.PI * 2); g.stroke();
  const m = PROPS['vela']!; g.drawImage(assets.props, m.x, m.y, m.w, m.h, S / 2 - m.w * 0.38, S / 2 - m.h * 0.42, m.w * 0.76, m.h * 0.76); return c;
}
export function abilityIcon(assets: Assets, row: number, slot: number): HTMLCanvasElement {
  const S = ATLAS.icon, c = h('canvas', { width: String(S), height: String(S), class: 'icon', 'aria-hidden': 'true' });
  c.getContext('2d')!.drawImage(assets.icons, slot * S, row * S, S, S, 0, 0, S, S);
  return c;
}
