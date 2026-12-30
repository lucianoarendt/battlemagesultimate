import { WISP_SPARK } from './story/vela.ts';
import type { ProjectileSpec, ZoneSpec } from './types.ts';

/** Efeitos do cenário (dono -1 = neutro). */
export const ALTAR_SOUL: ProjectileSpec = {
  type: 'projectile', id: 'altar_soul', speed: 190, radius: 8, damage: 7, life: 3.2, homing: 3.2, count: 4, spread: 1.6,
};
export const BARREL_BOOM: ZoneSpec = {
  type: 'zone', id: 'barrel_boom', at: 'self', radius: 78, delay: 0.12, duration: 0, damage: 22, knockback: 340,
  status: [{ k: 'burn', t: 1.5, v: 3 }],
};
export const VOLCANO_ROCK: ZoneSpec = {
  type: 'zone', id: 'volcano_rock', at: 'self', radius: 44, delay: 1.3, duration: 0, damage: 16, knockback: 220,
};
export const WORLD_SPECS = [ALTAR_SOUL, BARREL_BOOM, VOLCANO_ROCK, WISP_SPARK];
