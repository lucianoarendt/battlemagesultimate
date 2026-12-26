// Os magos virando: as oito direções e a mira de cada uma. Uso: npx tsx tools/art/turns.ts <saida.png> [magos] [resolução] [ampliação] [anim:quadro]
import { MAGE_IDS, type MageId } from '@bm/sim';
import { YAW } from './aim.ts';
import { MAGE_ART } from './mages/index.ts';
import { FRAME, layer } from './parts.ts';
import { type Anim, DIRS, pose } from './pose.ts';
import { Img, hex } from './raster.ts';

const [, , out = 'direcoes.png', who = MAGE_IDS.join(','), res = '1', zoom = '2', what = 'idle:0'] = process.argv;
const ids = (who === 'todos' ? MAGE_IDS.join(',') : who).split(',') as MageId[], s = Number(res), k = Number(zoom), [anim = 'idle', f = '0'] = what.split(':');
// Volta completa: da frente para a direita, as costas e a esquerda espelhada
const views = [...DIRS.map((d) => ({ d, flip: false })), ...DIRS.slice(1, 4).reverse().map((d) => ({ d, flip: true }))];
const C = FRAME * s * k, img = new Img(views.length * C, ids.length * C);
img.rect(0, 0, img.w, img.h, hex('#5d8a55'));
ids.forEach((id, j) => views.forEach(({ d, flip }, i) => {
  const l = layer(s); MAGE_ART[id](l, d, pose(anim as Anim, Number(f), YAW[d]));
  for (let y = 0; y < l.h; y++) for (let x = 0; x < l.w; x++) { const o = (y * l.w + x) * 4; if (l.d[o + 3]) img.rect(i * C + (flip ? l.w - 1 - x : x) * k, j * C + y * k, k, k, [l.d[o]!, l.d[o + 1]!, l.d[o + 2]!, l.d[o + 3]!]); }
}));
img.save(out);
