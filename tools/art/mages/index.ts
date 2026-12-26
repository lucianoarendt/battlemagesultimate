import type { MageId } from '@bm/sim';
import type { Img } from '../raster.ts';
import type { Dir, Pose } from '../pose.ts';
import { drawCronos } from './cronos.ts';
import { drawIgnara } from './ignara.ts';
import { drawNecromante } from './necromante.ts';
import { drawNivea } from './nivea.ts';
import { drawRoberson } from './roberson.ts';
import { drawVoltaire } from './voltaire.ts';

import { drawAmora } from './amora.ts';

export const MAGE_ART: Record<MageId | 'amora', (dst: Img, dir: Dir, p: Pose) => void> = {
  necromante: drawNecromante, roberson: drawRoberson, ignara: drawIgnara, nivea: drawNivea, voltaire: drawVoltaire, cronos: drawCronos, amora: drawAmora,
};
