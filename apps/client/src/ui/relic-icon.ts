import { RELICS } from '@bm/sim';
import { ATLAS } from '../render/assets.ts';
import { h } from './dom.ts';

/** O desenho de uma relíquia, da folha `relics`. O tamanho vem do CSS. */
export function relicIcon(id: string): HTMLElement {
  const at = ATLAS.relics.indexOf(id), r = RELICS[id]!, el = h('i', { class: `relic${r.rare ? ' rara' : ''}`, role: 'img', 'aria-label': r.name, title: `${r.name}: ${r.desc}` });
  el.style.backgroundPosition = `${(at / (ATLAS.relics.length - 1)) * 100}% 0`; el.style.backgroundSize = `${ATLAS.relics.length * 100}% 100%`;
  return el;
}
