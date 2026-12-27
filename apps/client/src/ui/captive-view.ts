import { sfx } from '../audio/sfx.ts';
import type { Assets } from '../render/assets.ts';
import { calm, settings } from '../settings.ts';
import { CAPTIVES } from '../story/cativos.ts';
import { Cine, ease, span } from './cine.ts';
import { h } from './dom.ts';

const TALL = 236, WIDE = 316, LAND = 0.78, ROAR = 1.05, LONG = 1.9, AGAIN = 9;
/** O palco do capítulo ainda não vencido: o chefe entra pela direita, a prisão do mago cai na frente, e o chefe berra. */
export class CaptiveView {
  readonly el = h('canvas', { class: 'cativo', 'aria-hidden': 'true' });
  /** Só pelas ferramentas de desenho das cenas; ele não toca nenhuma. */
  private readonly brush: Cine;
  private readonly assets: Assets;
  private n = 0; private t = 0; private clean = true;
  constructor(assets: Assets) { this.assets = assets; this.brush = new Cine(assets, [], () => undefined); this.brush.drop(); this.brush.g = this.el.getContext('2d')!; }

  /** Há o que mostrar deste capítulo? */
  static has(n: number): boolean { return n in CAPTIVES; }
  /** 0 esvazia o palco. */
  show(n: number): void { this.n = n; this.t = 0; this.el.dataset['capitulo'] = String(n); }

  tick(dt: number): void {
    const { el, brush: s, assets } = this, { g } = s, who = CAPTIVES[this.n];
    if (!who) { if (!this.clean) { this.clean = true; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.width, el.height); } return; }
    if (who.sheets.map((x) => assets.extra(x)).includes(null) || !assets.mage(who.mage)) return; // as folhas ainda estão chegando
    const was = this.t; this.t += dt; const { t } = this, still = calm();
    const dpr = Math.min(3, devicePixelRatio || 1), pw = innerWidth * dpr, ph = innerHeight * dpr, k = Math.max(1, Math.floor(ph / 340)), W = Math.ceil(pw / k), H = Math.ceil(ph / k), tall = innerWidth < innerHeight;
    if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
    s.W = W; s.H = H; this.clean = false; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H);
    const [x, top, floor, wide] = tall ? [W / 2, H * 0.025, H * 0.21, W] : [W * 0.735, H * 0.05, H * 0.745, W * 0.52], size = Math.min((floor - top) / TALL, wide / WIDE);
    const cry = still ? -1 : t < ROAR ? -1 : (t - ROAR) % AGAIN / LONG, roar = cry >= 0 && cry <= 1 ? cry : -1, come = still ? 1 : 1 - (1 - span(t, 0, 0.5)) ** 3, fall = still ? 1 : span(t, 0.4, LAND) ** 2, hit = still ? 0 : Math.max(0, 1 - Math.abs(t - LAND - 0.1) / 0.18), clock = still ? 2 : t;
    if (was < LAND && t >= LAND) sfx('thud'); if (was < ROAR + 0.45 && t >= ROAR + 0.45) sfx('growl'); // só na chegada: depois ele berra calado
    const jolt = settings.shake && !still ? hit * 3 + (roar > 0.3 && roar < 0.8 ? 1.5 : 0) : 0;
    g.save(); g.translate(Math.round(x + Math.sin(t * 83) * jolt), Math.round(floor + Math.cos(t * 71) * jolt)); g.scale(size, size);
    const dim = g.createRadialGradient(10, -100, 20, 10, -100, 210); dim.addColorStop(0, '#07060dc0'); dim.addColorStop(1, '#07060d00'); g.globalAlpha = come; g.fillStyle = dim; g.fillRect(-200, -310, 420, 420); g.fillStyle = '#07060d';
    g.globalAlpha = 0.6; for (const [sx, r] of [[50 + (1 - come) * 300, 92], [-90, 52 * fall]] as const) { g.beginPath(); g.ellipse(sx, 3, r, r * 0.13, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.save(); g.translate((1 - come) * 320, 0); who.boss(s, clock, roar); g.restore();
    g.save(); g.translate(0, -(1 - fall) * 330 - ease(hit) * 3); if (fall > 0) who.held(s, clock, roar); g.restore();
    if (!still && t > LAND && t < LAND + 0.7) { const q = (t - LAND) / 0.7; for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1; s.dot(-90 + side * (30 + q * (20 + i * 4)), -q * (6 + (i % 5) * 5), 5 * (1 - q) + 2, i % 3 ? '#8d86a8' : who.color, 0.8 * (1 - q)); } }
    g.restore();
  }
}
