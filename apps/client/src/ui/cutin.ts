import { MAGES, type MageId, type MatchState } from '@bm/sim';
import { ATLAS, type Assets } from '../render/assets.ts';
import { h } from './dom.ts';

const CELL = ATLAS.frame * ATLAS.big.scale, W = 230, H = 96, MS = 1250;
/** Altura dos olhos no cartaz, por mago. */
const EYES: Record<MageId, number> = { necromante: 72, roberson: 72, voltaire: 78, ignara: 112, nivea: 112, cronos: 112, amora: 112 };

/** Faixa com os olhos de quem conjura a suprema. Fica do lado dele, no alto, e não para nem cobre a luta. */
export class CutIns {
  readonly el = h('div', { class: 'cutins', 'aria-hidden': 'true' });
  private readonly was: [boolean, boolean] = [false, false];
  private readonly assets: Assets;
  constructor(assets: Assets) { this.assets = assets; }

  /** Devolve quem acabou de começar a conjurar, para o som. */
  update(s: MatchState): MageId[] {
    const began: MageId[] = [];
    s.mages.forEach((m, i) => { const on = m.cast?.slot === 4; if (on && !this.was[i]) { this.show(m.kind, i as 0 | 1); began.push(m.kind); } this.was[i as 0 | 1] = on; });
    return began;
  }
  private show(kind: MageId, seat: 0 | 1): void {
    const c = h('canvas', { width: String(W), height: String(H) }), at = ATLAS.big.anims.idle.at, cols = ATLAS.big.cols;
    c.getContext('2d')!.drawImage(this.assets.big[kind], (at % cols) * CELL + CELL / 2 - W / 2, Math.floor(at / cols) * CELL + EYES[kind], W, H, 0, 0, W, H);
    const el = h('div', { class: `cutin s${seat}`, 'data-mage': kind }, h('div', { class: 'eyes' }, c), h('b', {}, MAGES[kind].abilities[4].name));
    el.style.setProperty('--c', MAGES[kind].magic);
    this.el.querySelector(`.s${seat}`)?.remove(); this.el.append(el); setTimeout(() => el.remove(), MS);
  }
}
