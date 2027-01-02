import type { Assets } from '../render/assets.ts';
import { calm } from '../settings.ts';
import { ease, rnd, span } from './cine.ts';
import { h } from './dom.ts';

type Mote = 'alma' | 'folha' | 'brasa' | 'neve' | 'faisca' | 'poeira';
/** Do fundo para a frente: folha de arte e quanto ela desliza. A 0 é a biblioteca; as outras seguem o número do capítulo. */
const SCENES: readonly { layers: readonly (readonly [string, number])[]; motes: Mote }[] = [
  { layers: [['santuario', 1]], motes: 'poeira' },
  { layers: [['cena_noite_ceu', 0.2], ['cena_noite_longe', 0.5], ['cena_noite_perto', 0.9], ['cena_noite_frente', 1.4]], motes: 'alma' },
  { layers: [['cena_mata_ceu', 0.2], ['cena_mata_longe', 0.6], ['cena_mata_perto', 1.2]], motes: 'folha' },
  { layers: [['cena_vila_ceu', 0.2], ['cena_vila', 0.9], ['cena_vila_lava', 0.9]], motes: 'brasa' },
  { layers: [['cena_gelo_ceu', 0.2], ['cena_gelo', 0.9]], motes: 'neve' },
  { layers: [['cena_torre_ceu', 0.2], ['cena_torre', 0.9]], motes: 'faisca' },
  { layers: [['cena_torre_ceu', 0.2], ['cena_torre_rua_noite', 1]], motes: 'poeira' },
  { layers: [['cena_aurora_ceu', 0.2], ['cena_aurora_longe', 0.8]], motes: 'folha' },
  { layers: [['cena_tocos_ceu', 0.2], ['cena_jardim', 0.9]], motes: 'folha' },
];
/** As folhas de todos os cenários do mapa. São pequenas: ficam, para a volta ao mapa não piscar. */
export const BACKDROPS: readonly string[] = [...new Set(SCENES.flatMap((s) => s.layers.map(([name]) => name)))];
const W = 760, H = 400, DRIFT = 16, WIPE = 0.42;
interface View { n: number; open: boolean; color: string }

/** O cenário do lugar escolhido no mapa. Um corte inclinado o traz do lado para onde se andou na trilha. */
export class Backdrop {
  readonly el = h('canvas', { class: 'fundo', 'aria-hidden': 'true' });
  private readonly g = this.el.getContext('2d')!;
  private readonly assets: Assets;
  private now: View | null = null; private was: View | null = null;
  private t = 0; private wipe = 1; private dir = 1;
  constructor(assets: Assets) { this.assets = assets; for (const name of BACKDROPS) assets.extra(name); }

  show(n: number, open: boolean, color: string, dir: number): void { this.was = this.now; this.now = { n, open, color }; this.dir = dir; this.wipe = dir && !calm() ? 0 : 1; }

  tick(dt: number): void {
    this.t += dt; this.wipe = Math.min(1, this.wipe + dt / WIPE);
    const { g, el, now } = this, dpr = Math.min(3, devicePixelRatio || 1), pw = innerWidth * dpr, ph = innerHeight * dpr, k = Math.max(1, Math.ceil(Math.max(pw / (W - DRIFT * 3), ph / H) * 2) / 2), w = Math.ceil(pw / k), hh = Math.ceil(ph / k);
    if (el.width !== w || el.height !== hh) { el.width = w; el.height = hh; } if (!now) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    if (this.wipe >= 1 || !this.was) { this.scene(now, w, hh); return; }
    this.scene(this.was, w, hh);
    const e = ease(this.wipe), lean = hh * 0.35, edge = this.dir > 0 ? w - e * (w + lean) : e * (w + lean), top = this.dir > 0 ? edge + lean : edge, low = this.dir > 0 ? edge : edge - lean, side = this.dir > 0 ? w + lean : -lean;
    g.save(); g.beginPath(); g.moveTo(top, 0); g.lineTo(side, 0); g.lineTo(side, hh); g.lineTo(low, hh); g.closePath(); g.clip(); this.scene(now, w, hh); g.restore();
    for (const [size, c] of [[7, now.color], [2, '#ffffff']] as const) { g.strokeStyle = c; g.lineWidth = size; g.beginPath(); g.moveTo(top, 0); g.lineTo(low, hh); g.stroke(); }
  }
  private scene(v: View, w: number, hh: number): void {
    const { g } = this, s = SCENES[v.n]!, sway = calm() ? 0 : Math.sin(this.t * 0.16) * DRIFT; g.fillStyle = '#07060d'; g.fillRect(0, 0, w, hh);
    for (const [name, depth] of s.layers) { const img = this.assets.extra(name); if (img) g.drawImage(img, Math.round((w - W) / 2 + sway * depth) - (v.n ? 0 : 40), Math.round((hh - H) * 0.5)); }
    if (!v.open) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#777777'; g.globalAlpha = 0.85; g.fillRect(0, 0, w, hh); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.62; g.fillStyle = '#07060d'; g.fillRect(0, 0, w, hh); g.globalAlpha = 1; }
    else if (!calm()) this.motes(s.motes, w, hh);
  }
  private motes(kind: Mote, w: number, hh: number): void {
    const { g, t } = this, up = kind === 'alma' || kind === 'brasa', n = kind === 'neve' ? 80 : kind === 'faisca' ? 0 : 34;
    for (let i = 0; i < n; i++) {
      const life = (t * (kind === 'neve' ? 0.09 : kind === 'brasa' ? 0.13 : 0.06) * (0.6 + rnd(i * 3)) + rnd(i)) % 1, x = (rnd(i * 7) * w + Math.sin(t * 0.9 + i) * 14 + (kind === 'folha' ? life * 90 : 0)) % w, y = kind === 'poeira' ? rnd(i * 5) * hh + Math.sin(t * 0.4 + i) * 12 : up ? hh * (1 - life) : hh * life;
      g.globalAlpha = Math.sin(life * Math.PI) * 0.85; g.fillStyle = { alma: '#8fc8ff', folha: i % 2 ? '#c9e88a' : '#f2d08a', brasa: i % 3 ? '#ff8a2a' : '#ffe08c', neve: '#ffffff', faisca: '#ffffff', poeira: '#cfc4ff' }[kind]; const size = 1 + (i % 3 === 0 ? 1 : 0); g.fillRect(Math.round(x), Math.round(y), kind === 'folha' ? size + 1 : size, size);
    }
    g.globalAlpha = 1;
    if (kind === 'faisca') { // um raio a cada poucos segundos, sempre no alto da torre
      const beat = t % 3.4, tip = Math.round(w / 2 + Math.sin(t * 0.16) * DRIFT * 0.9), k = 1 - span(beat, 0, 0.3); if (k <= 0) return;
      const f = Math.floor(t / 3.4), top = Math.round((hh - H) / 2) + 14; let x = tip + (rnd(f) - 0.5) * 120, y = 0; g.globalAlpha = k * 0.16; g.fillStyle = '#b9c4ff'; g.fillRect(0, 0, w, hh); g.globalAlpha = k; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y);
      for (let j = 1; j <= 5; j++) { y = (top * j) / 5; x += (tip - x) / (6 - j) + (j < 5 ? (rnd(f * 9 + j) - 0.5) * 22 : 0); g.lineTo(x, y); } g.stroke(); g.globalAlpha = 1;
    }
  }
}
