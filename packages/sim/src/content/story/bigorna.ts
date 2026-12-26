import type { WallSpec, ZoneSpec } from '../types.ts';
import type { FoeDef } from './types.ts';

/** O ferro da Companhia no Vulcão. `iron`: frio é duro, em brasa amolece, e em brasa na água racha para sempre. */
const lane = (id: string, length: number, radius: number, delay: number, time: number): ZoneSpec => ({ type: 'zone', id, at: 'self', radius, length, delay, duration: time, damage: 0 });
/** O metal derramado, já frio: uma parede baixa que serve de abrigo contra o sino. */
export const MOLTEN_WALL: WallSpec = { type: 'wall', id: 'molten_wall', count: 7, spacing: 27, dist: 0, radius: 13, hp: 60, life: 13, contactDamage: 0 };

export const FORGE_FOES: FoeDef[] = [
  {
    id: 'ferreiro', name: 'Ferreiro oco', hp: 58, speed: 76, radius: 14, keep: 34, push: 0.4, iron: true, coin: 1,
    attacks: [
      { anim: 'golpe', min: 0, max: 66, windup: 0.3, after: 0.5, rest: 0.85, effects: [{ type: 'zone', id: 'smith_slam', at: 'self', radius: 40, delay: 0.5, duration: 0, damage: 11, count: 1, step: 36, knockback: 190 }] },
      { anim: 'golpe', min: 90, max: 230, windup: 0.4, after: 0.5, rest: 2.2, effects: [{ type: 'zone', id: 'smith_crack', at: 'self', radius: 23, delay: 0.45, duration: 0, damage: 8, count: 4, step: 46, stepDelay: 0.12 }] },
    ],
  },
  { // o sopro dele também acende os próprios ferreiros
    id: 'fole', name: 'Fole ambulante', hp: 44, speed: 66, radius: 13, keep: 170, push: 0.6,
    attacks: [{ anim: 'tiro', min: 0, max: 250, windup: 0.55, after: 0.4, rest: 1.7, hold: 1.1, effects: [{ type: 'zone', id: 'bellows_fan', at: 'self', radius: 19, length: 200, delay: 0.55, duration: 0, damage: 7, count: 5, turn: 0.2, stepDelay: 0.11, stokes: true, status: [{ k: 'burn', t: 1.2, v: 3 }] }] }],
  },
  {
    id: 'escoria', name: 'Escória', hp: 34, speed: 92, radius: 13, keep: 20, push: 0.8, iron: true, splits: 'lasca',
    attacks: [{ anim: 'golpe', min: 0, max: 130, windup: 0.35, after: 0.45, rest: 1, effects: [lane('slag_lane', 130, 15, 0.4, 0.3)], rush: { speed: 430, time: 0.3, radius: 19, damage: 9, knock: 160 } }],
  },
  {
    id: 'lasca', name: 'Lasca de escória', hp: 12, speed: 122, radius: 9, keep: 14, push: 1,
    attacks: [{ anim: 'golpe', min: 0, max: 40, windup: 0.2, after: 0.3, rest: 0.9, effects: [{ type: 'zone', id: 'shard_bite', at: 'self', radius: 22, delay: 0.32, duration: 0, damage: 6, count: 1, step: 18 }] }],
  },
  {
    id: 'vagonete', name: 'Vagonete', hp: 46, speed: 60, radius: 15, keep: 180, push: 0.3, iron: true,
    attacks: [{ anim: 'golpe', min: 0, max: 480, windup: 0.4, after: 0.6, rest: 1.3, effects: [lane('cart_lane', 420, 18, 0.55, 0.85)], rush: { speed: 500, time: 0.85, radius: 23, damage: 13, knock: 300 } }],
  },
  {
    id: 'capataz', name: 'Capataz', hp: 64, speed: 98, radius: 13, keep: 200, push: 0.7, coin: 2,
    attacks: [
      { anim: 'tiro', min: 60, max: 420, windup: 0.5, after: 0.35, rest: 1.7, weight: 3, effects: [{ type: 'zone', id: 'ladle_splash', at: 'enemy', radius: 42, delay: 0.95, duration: 2.4, every: 0.6, damage: 10, tick: 3, count: 2, scatter: 56, stepDelay: 0.3, range: 420, status: [{ k: 'burn', t: 1, v: 2 }] }] },
      { anim: 'golpe', min: 0, max: 130, windup: 0.3, after: 0.4, rest: 1, weight: 4, effects: [{ type: 'zone', id: 'whip_crack', at: 'self', radius: 14, length: 140, delay: 0.42, duration: 0, damage: 9, status: [{ k: 'slow', t: 1, v: 0.35 }] }] },
      { anim: 'tiro', min: 0, max: 600, windup: 0.8, after: 0.4, rest: 5, weight: 1, effects: [], calls: { foe: 'escoria', count: 1 } },
    ],
  },
  {
    id: 'bigorna', name: 'A Bigorna', title: 'Tudo o que a vila forjou', hp: 1000, speed: 50, radius: 40, keep: 90, push: 0, boss: true, iron: true,
    // Cada golpe sai de uma parte: o martelo do braço direito, a tenaz do esquerdo, o cadinho das costas, o fole do peito e o sino da cabeça.
    attacks: [
      { anim: 'martela', min: 0, max: 210, windup: 0.55, after: 0.8, rest: 1.2, weight: 4, effects: [
        { type: 'zone', id: 'anvil_hammer', at: 'self', radius: 74, delay: 0.75, duration: 0, damage: 17, count: 1, step: 92, knockback: 380 },
        { type: 'zone', id: 'anvil_spall', at: 'self', radius: 25, delay: 0.75, duration: 0, damage: 9, count: 9, ring: 178, wait: 0.35 }] },
      { anim: 'tenaz', min: 60, max: 380, windup: 0.5, after: 0.7, rest: 1.3, weight: 3, duo: true, effects: [{ type: 'zone', id: 'anvil_tongs', at: 'self', radius: 22, length: 350, delay: 0.75, duration: 0, damage: 5, grabs: true }] },
      { anim: 'entorna', min: 0, max: 600, windup: 0.6, after: 0.7, rest: 0.9, weight: 3, follow: 'badala', effects: [{ type: 'zone', id: 'anvil_pour', at: 'self', radius: 25, length: 330, delay: 0.85, duration: 3.2, every: 0.5, damage: 12, tick: 4, hardens: 'molten_wall', status: [{ k: 'burn', t: 1, v: 3 }] }] },
      // O sino enche a sala. Só escapa quem tem parede, ou pilar, entre si e ele.
      { anim: 'badala', min: 0, max: 9999, windup: 2.6, after: 1.2, rest: 1.5, weight: 0, effects: [{ type: 'zone', id: 'anvil_bell', at: 'self', radius: 560, delay: 1.4, duration: 0, damage: 26, echo: true, knockback: 260 }] },
      { anim: 'fole', min: 110, max: 600, windup: 0.5, after: 0.5, rest: 0.7, weight: 2, hold: 2.5, effects: [
        { type: 'zone', id: 'anvil_draw', at: 'self', radius: 420, delay: 0.5, duration: 1.5, damage: 0, pull: 135 },
        { type: 'zone', id: 'anvil_blast', at: 'self', radius: 122, delay: 0.9, duration: 0, damage: 17, wait: 1.5, knockback: 460, status: [{ k: 'burn', t: 1.5, v: 3 }] }] },
      { anim: 'martela', min: 120, max: 600, windup: 0.5, after: 0.7, rest: 1.2, weight: 2, effects: [{ type: 'zone', id: 'anvil_rift', at: 'self', radius: 31, delay: 0.65, duration: 0, damage: 12, count: 8, step: 54, stepDelay: 0.09, knockback: 160 }] },
      { anim: 'fagulha', min: 0, max: 600, windup: 0.5, after: 0.6, rest: 1.2, weight: 3, phase: 2, effects: [{ type: 'projectile', id: 'anvil_spark', speed: 185, radius: 10, damage: 9, life: 3, count: 14, spread: 5.8, status: [{ k: 'burn', t: 1.2, v: 3 }] }] },
      { anim: 'fagulha', min: 0, max: 900, windup: 0.8, after: 0.5, rest: 2, weight: 1, effects: [], calls: { foe: 'lasca', count: 3 } },
    ],
  },
];
