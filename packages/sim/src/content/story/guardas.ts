import type { ZoneSpec } from '../types.ts';
import { BARON } from './barao.ts';
import type { FoeDef } from './types.ts';

/** Quem trabalha na sede. O vigia e o cobrador são gente, e vencidos largam o quepe e se sentam; os outros dois são máquinas. */
const area = (id: string, z: Partial<ZoneSpec>): ZoneSpec => ({ type: 'zone', id, at: 'self', radius: 30, delay: 0.4, duration: 0, damage: 8, ...z });

export const LAWN_FOES: FoeDef[] = [
  {
    id: 'vigia', name: 'Vigia do turno', hp: 34, speed: 132, radius: 11, keep: 26, push: 0.9, mans: true,
    attacks: [{ anim: 'golpe', min: 0, max: 50, windup: 0.2, after: 0.3, rest: 1.9, effects: [area('cassetete_vigia', { radius: 30, count: 1, step: 28, damage: 6, knockback: 330 })] }],
  },
  { id: 'cobrador', name: 'Cobrador', hp: 48, speed: 80, radius: 15, keep: 200, push: 0.8, bills: true, attacks: [{ anim: 'sineta', min: 0, max: 0, windup: 0.8, after: 0, rest: 3, weight: 0, effects: [] }] },
  {
    id: 'manequim', name: 'Manequim de ensaio', hp: 46, speed: 160, radius: 12, keep: 0, push: 0.3, mirrors: true,
    attacks: [{ anim: 'orbe', min: 0, max: 0, windup: 0.35, after: 0, rest: 0, weight: 0, effects: [{ type: 'projectile', id: 'orbe_manequim', speed: 330, radius: 9, damage: 9, life: 1.8, knockback: 60 }] }],
  },
  {
    id: 'jardineiro', name: 'Jardineiro', hp: 84, speed: 62, radius: 15, keep: 34, push: 0.25, prunes: true,
    attacks: [{ anim: 'tesoura', min: 0, max: 84, windup: 0.6, after: 0.55, rest: 0.9, effects: [area('tesoura_poda', { radius: 30, length: 78, delay: 0.7, damage: 15, count: 2, turn: 0.5, knockback: 160, prunes: true })] }],
  },
  BARON,
];
