import { FORGE_FOES } from './bigorna.ts';
import { COMPANY } from './companhia.ts';
import { ICE_FOES } from './quebra-gelo.ts';
import { CLOCK_FOES } from './cronometro.ts';
import { PARK_FOES } from './brinquedos.ts';
import { LAWN_FOES } from './guardas.ts';
import { BEAR_FOES } from './ursao.ts';
import { TOWER_FOES } from './dinamo.ts';
import type { FoeDef } from './types.ts';

/** Os mortos da Cripta e os saqueadores da Companhia Caldeira. */
export const FOES: Record<string, FoeDef> = Object.fromEntries(([
  {
    id: 'ossudo', name: 'Esqueleto sem dono', hp: 26, speed: 88, radius: 11, keep: 26, push: 1, undead: true,
    attacks: [{ anim: 'golpe', min: 0, max: 46, windup: 0.18, after: 0.35, rest: 0.75, effects: [{ type: 'zone', id: 'bone_slash', at: 'self', radius: 28, delay: 0.38, duration: 0, damage: 8, count: 1, step: 28, knockback: 90 }] }],
  },
  {
    id: 'arqueiro', name: 'Arqueiro de ossos', hp: 18, speed: 70, radius: 11, keep: 210, push: 1, undead: true,
    attacks: [{ anim: 'tiro', min: 60, max: 330, windup: 0.65, after: 0.3, rest: 1.4, effects: [{ type: 'projectile', id: 'bone_arrow', speed: 245, radius: 6, damage: 7, life: 1.9, knockback: 40 }] }],
  },
  {
    id: 'guardiao', name: 'Guardião de túmulo', hp: 80, speed: 54, radius: 15, keep: 36, push: 0.25, undead: true,
    attacks: [
      { anim: 'golpe', min: 0, max: 72, windup: 0.3, after: 0.55, rest: 1.05, effects: [{ type: 'zone', id: 'mace_slam', at: 'self', radius: 48, delay: 0.62, duration: 0, damage: 15, count: 1, step: 38, knockback: 260 }] },
      { anim: 'golpe', min: 90, max: 240, windup: 0.4, after: 0.5, rest: 1.8, effects: [{ type: 'zone', id: 'grave_crack', at: 'self', radius: 26, delay: 0.5, duration: 0, damage: 10, count: 5, step: 44, stepDelay: 0.12 }] },
    ],
  },
  {
    id: 'saqueador', name: 'Saqueador da Companhia', hp: 36, speed: 122, radius: 11, keep: 24, push: 0.9,
    attacks: [
      { anim: 'golpe', min: 0, max: 44, windup: 0.12, after: 0.25, rest: 0.75, effects: [{ type: 'zone', id: 'pick_slash', at: 'self', radius: 27, delay: 0.32, duration: 0, damage: 9, count: 1, step: 28 }] },
      { anim: 'tiro', min: 110, max: 260, windup: 0.4, after: 0.3, rest: 2.5, effects: [{ type: 'zone', id: 'dynamite', at: 'enemy', radius: 52, delay: 1.05, duration: 0, damage: 16, knockback: 260, range: 260 }] },
    ],
  },
  {
    id: 'bacamarte', name: 'Bacamarteiro', hp: 46, speed: 70, radius: 13, keep: 150, push: 0.6,
    attacks: [{ anim: 'tiro', min: 0, max: 240, windup: 0.75, after: 0.5, rest: 1.45, effects: [{ type: 'projectile', id: 'steam_shot', speed: 300, radius: 5, damage: 6, life: 0.85, count: 4, spread: 0.62, knockback: 70 }] }],
  },
  {
    id: 'carcereiro', name: 'O Carcereiro', title: 'Guarda o que nunca deveria sair', hp: 1000, speed: 58, radius: 34, keep: 70, push: 0, boss: true,
    attacks: [
      { anim: 'varre', min: 0, max: 210, windup: 0.5, after: 0.7, rest: 0.9, weight: 3, effects: [{ type: 'zone', id: 'chain_sweep', at: 'self', radius: 17, length: 205, delay: 0.55, duration: 0, damage: 13, count: 7, turn: 0.3, stepDelay: 0.1, knockback: 130 }] },
      // O moinho: gira a corrente da mão direita por cima da cabeça e termina cravando-a em cruz.
      { anim: 'gira', min: 0, max: 330, windup: 0.6, after: 0.6, rest: 1.1, weight: 3, hold: 2.75, effects: [
        { type: 'zone', id: 'chain_mill', at: 'self', radius: 15, length: 215, delay: 0.7, duration: 0, damage: 9, count: 16, turn: 0.42, stepDelay: 0.09, knockback: 240 },
        { type: 'zone', id: 'chain_cross', at: 'self', radius: 17, length: 420, delay: 0.7, duration: 0, damage: 13, count: 4, turn: Math.PI / 2, wait: 2.05, knockback: 160 }] },
      { anim: 'gira', min: 0, max: 330, windup: 0.5, after: 0.6, rest: 1, weight: 3, phase: 2, hold: 3.3, effects: [
        { type: 'zone', id: 'chain_mill_back', at: 'self', radius: 15, length: 240, delay: 0.65, duration: 0, damage: 9, count: 18, turn: -0.42, stepDelay: 0.08, knockback: 240 },
        { type: 'zone', id: 'chain_cross_a', at: 'self', radius: 17, length: 420, delay: 0.65, duration: 0, damage: 13, count: 4, turn: Math.PI / 2, wait: 2, knockback: 160 },
        { type: 'zone', id: 'chain_cross_b', at: 'self', radius: 17, length: 420, delay: 0.65, duration: 0, damage: 13, count: 3, turn: Math.PI / 2, wait: 2.6, knockback: 160 }] },
      { anim: 'pisa', min: 0, max: 120, windup: 0.35, after: 0.7, rest: 1, weight: 2, effects: [{ type: 'zone', id: 'jail_stomp', at: 'self', radius: 104, delay: 0.8, duration: 0, damage: 17, knockback: 420 }] },
      { anim: 'lanca', min: 110, max: 420, windup: 0.6, after: 0.4, rest: 1, weight: 3, effects: [{ type: 'projectile', id: 'cell_key', speed: 215, radius: 11, damage: 11, life: 2.4, count: 3, spread: 0.7, knockback: 120 }] },
      { anim: 'lanca', min: 130, max: 340, windup: 0.35, after: 0.5, rest: 0.6, weight: 3, phase: 2, effects: [{ type: 'zone', id: 'chain_hook', at: 'self', radius: 14, length: 330, delay: 0.7, duration: 0, damage: 8, knockback: -640 }] },
      { anim: 'urra', min: 0, max: 600, windup: 0.7, after: 0.6, rest: 1.2, weight: 2, phase: 2, effects: [{ type: 'zone', id: 'crypt_rock', at: 'enemy', radius: 42, delay: 1.05, duration: 0, damage: 12, count: 6, scatter: 120, stepDelay: 0.22, knockback: 120, range: 600 }] },
      { anim: 'urra', min: 0, max: 600, windup: 0.8, after: 0.5, rest: 1.4, weight: 1, effects: [], calls: { foe: 'ossudo', count: 2 } },
    ],
  },
  ...COMPANY, ...FORGE_FOES, ...ICE_FOES, ...TOWER_FOES, ...CLOCK_FOES, ...PARK_FOES, ...BEAR_FOES, ...LAWN_FOES,
] satisfies FoeDef[]).map((f) => [f.id, f]));
