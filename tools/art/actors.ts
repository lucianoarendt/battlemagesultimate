import type { MageId } from '@bm/sim';
import { YAW } from './aim.ts';
import { type Anim, type Dir, type Pose, pose } from './pose.ts';

/** Quadros do dobro da resolução por linha da folha. */
export const ACT_COLS = 10;
/** As poses que as cinemáticas pedem a `Cine.mage`, por mago. O que faltar aqui sai da folha da arena. */
export const ACTORS: Readonly<Record<string, { id: MageId; mad?: number; list: readonly (readonly [Anim, Dir])[] }>> = {
  necromante: { id: 'necromante', list: [['idle', 'down'], ['idle', 'front'], ['idle', 'side'], ['idle', 'rear'], ['idle', 'up'], ['walk', 'side'], ['walk', 'up'], ['cast', 'side'], ['dash', 'side'], ['hurt', 'side']] },
  roberson: { id: 'roberson', list: [['idle', 'down'], ['idle', 'front'], ['idle', 'side'], ['walk', 'side']] },
  ignara: { id: 'ignara', list: [['idle', 'down'], ['idle', 'side'], ['walk', 'side'], ['victory', 'down'], ['cast', 'side'], ['dash', 'side'], ['hurt', 'down']] },
  nivea: { id: 'nivea', list: [['idle', 'down'], ['idle', 'side'], ['idle', 'up'], ['walk', 'side'], ['cast', 'side'], ['dash', 'side']] },
  nivea_brava: { id: 'nivea', mad: 1, list: [['idle', 'side'], ['ult', 'side']] },
};
/** De lado, a mão vai um pouco à frente, para a cabeça do cajado não tapar o rosto. */
const REACH: Partial<Record<MageId, number>> = { necromante: 6, ignara: 2, nivea: 2 };
/** A pose da cena. Só quem lança um golpe aponta o cajado. */
export function acting(id: MageId, a: Anim, d: Dir, f: number): Pose {
  if (a === 'cast') return pose(a, f, YAW[d]);
  const p = pose(a, f); return { ...p, acting: true, fingers: ['punho', 'solta'], ...((a === 'idle' || a === 'walk' || a === 'hurt') && { staff: 0, reach: d === 'side' ? REACH[id] ?? 0 : 0 }) };
}
