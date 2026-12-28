import type { ZoneSpec } from '../types.ts';
import type { FoeDef } from './types.ts';

/** O Ursão: tudo o que foi largado no balcão, costurado numa barriga. A luta dele está em engine/story/hug.ts. */
const area = (id: string, z: Partial<ZoneSpec>): ZoneSpec => ({ type: 'zone', id, at: 'self', radius: 30, delay: 0.8, duration: 0, damage: 12, ...z });

export const BEAR_FOES: FoeDef[] = [
  { id: 'laco', name: 'Laço de fita', hp: 50, speed: 0, radius: 24, keep: 0, push: 0, attacks: [] },
  {
    id: 'ursao', name: 'O Ursão', title: 'Ele só quer um abraço', hp: 1400, speed: 92, radius: 54, keep: 0, push: 0, boss: true, hugs: true,
    // Cada golpe sai de uma parte: a pata, as garras, as costuras da barriga, o focinho e o peito.
    attacks: [
      { anim: 'palmada', limb: 'paw', min: 0, max: 900, windup: 0.55, after: 0.45, rest: 0.6, hold: 1, weight: 4, effects: [area('palmada', { at: 'enemy', range: 900, radius: 66, delay: 0.95, damage: 17, knockback: 280 })] },
      { anim: 'cafune', limb: 'claws', min: 0, max: 900, windup: 0.7, after: 0.6, rest: 0.8, hold: 1.9, weight: 3, effects: [area('cafune', { radius: 30, length: 560, delay: 0.75, damage: 14, count: 6, stepDelay: 0.2, knockback: 90 })] },
      { anim: 'sacode', limb: 'seams', min: 0, max: 900, windup: 0.8, after: 0.5, rest: 0.8, hold: 0.4, weight: 3, last: 1, effects: [] },
      { anim: 'suspira', limb: 'snout', min: 0, max: 900, windup: 0.5, after: 0.5, rest: 0.9, hold: 1, weight: 3, last: 1, effects: [area('suspiro', { radius: 58, length: 400, delay: 0.9, damage: 0 })] },
      { anim: 'brasas', limb: 'chest', min: 0, max: 900, windup: 0.6, after: 0.5, rest: 0.8, hold: 1.2, weight: 3, phase: 2, effects: [area('carta_em_brasa', { at: 'enemy', range: 900, radius: 38, delay: 1, damage: 10, tick: 4, duration: 3, every: 0.5, count: 5, scatter: 130, stepDelay: 0.14, status: [{ k: 'burn', t: 1, v: 2 }] })] },
    ],
  },
];
