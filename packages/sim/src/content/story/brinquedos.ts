import type { ZoneSpec } from '../types.ts';
import type { FoeDef } from './types.ts';

/** Quem trabalha no Parque: brinquedos largados no balcão e gente da cidade que usa o perfume. */
const area = (id: string, z: Partial<ZoneSpec>): ZoneSpec => ({ type: 'zone', id, at: 'self', radius: 30, delay: 0.4, duration: 0, damage: 10, ...z });

export const PARK_FOES: FoeDef[] = [
  {
    id: 'soldadinho', name: 'Soldadinho de corda', hp: 40, speed: 90, radius: 11, keep: 190, push: 0.8, heart: true, ranks: true, turns: 1.5,
    attacks: [{ anim: 'tiro', min: 0, max: 330, windup: 0.85, after: 0.35, rest: 1.7, effects: [{ type: 'projectile', id: 'rolha', speed: 250, radius: 6, damage: 5, life: 1.7, knockback: 50 }] }],
  },
  {
    id: 'guarda', name: 'Guarda perfumado', hp: 70, speed: 85, radius: 13, keep: 28, push: 0.5, heart: true, vial: 0.5, coin: 1,
    attacks: [
      { anim: 'golpe', mood: 'sweet', min: 0, max: 56, windup: 0.55, after: 0.5, rest: 1.1, effects: [area('cassetete', { radius: 32, delay: 0.42, damage: 11, count: 1, step: 32, knockback: 140 })] },
      { anim: 'golpe', mood: 'sour', min: 0, max: 60, windup: 0.22, after: 0.4, rest: 0.8, effects: [area('cassetete_duplo', { radius: 32, delay: 0.34, damage: 11, count: 2, step: 22, stepDelay: 0.3, knockback: 110 })] },
    ],
  },
  {
    id: 'caixa', name: 'Caixa-surpresa', hp: 44, speed: 0, radius: 14, keep: 0, push: 0, heart: true, box: true,
    attacks: [{ anim: 'soco', min: 0, max: 60, windup: 0.5, after: 3, rest: 0.8, effects: [area('luva', { radius: 60, delay: 0.06, damage: 14, knockback: 620 })] }],
  },
  {
    id: 'cavalinho', name: 'Cavalinho de carrossel', hp: 56, speed: 200, radius: 15, keep: 0, push: 0, heart: true, rail: true,
    attacks: [{ anim: 'coice', min: 0, max: 74, windup: 0.3, after: 0.3, rest: 0.7, effects: [area('coice', { radius: 66, delay: 0.3, damage: 12, knockback: 240 })] }],
  },
  {
    id: 'camera', name: 'Câmera de tripé', hp: 36, speed: 70, radius: 12, keep: 175, push: 0.7, heart: true,
    attacks: [{ anim: 'foto', min: 0, max: 260, windup: 2.1, after: 0.5, rest: 2.2, snap: { range: 270, half: 0.46, time: 1 }, effects: [] }],
  },
];
/** O casco de quem passa correndo: sem aviso no chão, porque o aviso é o próprio cavalinho. */
export const HOOF: ZoneSpec = area('casco', { radius: 24, delay: 0, damage: 12, knockback: 300 });
export const PARK_SPECS = [HOOF];
