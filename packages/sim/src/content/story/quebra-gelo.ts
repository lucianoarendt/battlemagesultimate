import type { ZoneSpec } from '../types.ts';
import type { FoeDef } from './types.ts';

/** A Companhia no gelo: quem serra o lago, quem mergulha nele, e o navio que o abre ao meio. */
const lane = (id: string, length: number, radius: number, delay: number, time: number): ZoneSpec => ({ type: 'zone', id, at: 'self', radius, length, delay, duration: time, damage: 0 });

export const ICE_FOES: FoeDef[] = [
  { // corta o chão em linha: ficar na frente é perder o golpe e o piso
    id: 'serrador', name: 'Serrador de blocos', hp: 70, speed: 80, radius: 14, keep: 120, push: 0.4, coin: 1,
    attacks: [
      { anim: 'golpe', min: 0, max: 250, windup: 0.45, after: 0.4, rest: 0.85, weight: 3, effects: [lane('icesaw_lane', 230, 17, 0.5, 0.55)], rush: { speed: 420, time: 0.55, radius: 21, damage: 13, knock: 220, cuts: true } },
      { anim: 'golpe', min: 0, max: 70, windup: 0.25, after: 0.4, rest: 0.6, weight: 4, effects: [{ type: 'zone', id: 'icesaw_spin', at: 'self', radius: 52, delay: 0.45, duration: 0, damage: 13, cuts: true, knockback: 180 }] },
    ],
  },
  {
    id: 'mergulhador', name: 'Mergulhador de caldeira', hp: 60, speed: 70, radius: 14, keep: 70, push: 0.4, afloat: true, dives: true, coin: 1,
    attacks: [
      { anim: 'tiro', min: 70, max: 230, windup: 0.4, after: 0.5, rest: 0.9, weight: 3, follow: 'golpe', effects: [{ type: 'zone', id: 'diver_hook', at: 'self', radius: 14, length: 220, delay: 0.55, duration: 0, damage: 9, knockback: -520 }] },
      { anim: 'golpe', min: 0, max: 80, windup: 0.25, after: 0.4, rest: 0.7, weight: 4, effects: [{ type: 'zone', id: 'diver_steam', at: 'self', radius: 46, delay: 0.45, duration: 0, damage: 12, count: 1, step: 26, knockback: 160 }] },
    ],
  },
  {
    id: 'cao', name: 'Cão a vapor', hp: 32, speed: 156, radius: 11, keep: 60, push: 0.9,
    attacks: [{ anim: 'golpe', min: 0, max: 210, windup: 0.22, after: 0.4, rest: 0.65, effects: [lane('hound_lane', 200, 12, 0.35, 0.42)], rush: { speed: 480, time: 0.42, radius: 18, damage: 10, knock: 130 } }],
  },
  { // aquece os homens e derrete o chão deles
    id: 'estufa', name: 'Estufa ambulante', hp: 84, speed: 54, radius: 15, keep: 130, push: 0.25, melts: 74,
    attacks: [
      { anim: 'tiro', min: 0, max: 210, windup: 0.5, after: 0.4, rest: 1, hold: 1, effects: [{ type: 'zone', id: 'stove_fan', at: 'self', radius: 18, length: 170, delay: 0.5, duration: 0, damage: 9, count: 5, turn: 0.24, stepDelay: 0.12, status: [{ k: 'burn', t: 1.2, v: 3 }] }] },
      { anim: 'tiro', min: 120, max: 420, windup: 0.5, after: 0.4, rest: 1.4, effects: [{ type: 'zone', id: 'stove_soot', at: 'enemy', radius: 40, delay: 0.9, duration: 3, every: 0.7, damage: 10, tick: 3, range: 420, status: [{ k: 'slow', t: 0.8, v: 0.2 }] }] },
    ],
  },
  { // não luta: anota, apita e vai embora
    id: 'fiscal', name: 'Fiscal da Companhia', hp: 34, speed: 118, radius: 11, keep: 290, push: 0.9, flees: 0.5, coin: 3,
    attacks: [{ anim: 'tiro', min: 0, max: 900, windup: 1, after: 0.5, rest: 3, effects: [], calls: { foe: 'cao', count: 1 } }],
  },
  {
    id: 'quebra_gelo', name: 'O Quebra-Gelo', title: 'Abre caminho no que os outros lembram', hp: 1300, speed: 48, radius: 42, keep: 170, push: 0, boss: true, ship: true, afloat: true,
    // Cada golpe sai de uma parte: proa, âncora, arpão, chaminés, hélice e, com o casco preso, a fornalha.
    attacks: [
      { anim: 'proa', min: 90, max: 900, windup: 0.7, after: 0.7, rest: 0.77, weight: 6, last: 2, effects: [lane('ship_lane', 560, 40, 0.8, 1.15)], rush: { speed: 500, time: 1.15, radius: 50, damage: 18, knock: 460, cuts: true } },
      { anim: 'ancora', min: 0, max: 280, windup: 0.6, after: 0.6, rest: 0.84, weight: 4, hold: 2.3, effects: [
        { type: 'zone', id: 'ship_swing', at: 'self', radius: 16, length: 215, delay: 0.6, duration: 0, damage: 9, count: 12, turn: 0.52, stepDelay: 0.09, knockback: 220 },
        { type: 'zone', id: 'ship_anchor', at: 'enemy', radius: 62, delay: 0.9, duration: 0, damage: 16, wait: 1.2, cuts: true, knockback: 260, range: 400 }] },
      { anim: 'arpao', min: 110, max: 460, windup: 0.5, after: 0.6, rest: 0.49, weight: 3, follow: 'descarga', effects: [{ type: 'zone', id: 'ship_harpoon', at: 'self', radius: 15, length: 440, delay: 0.7, duration: 0, damage: 8, knockback: -760 }] },
      { anim: 'descarga', min: 0, max: 210, windup: 0.35, after: 0.7, rest: 0.91, weight: 2, effects: [{ type: 'zone', id: 'ship_steam', at: 'self', radius: 128, delay: 0.7, duration: 0, damage: 15, knockback: 420, status: [{ k: 'burn', t: 1.2, v: 3 }] }] },
      { anim: 'fumaca', min: 0, max: 900, windup: 0.6, after: 0.5, rest: 0.7, weight: 3, hold: 1.6, effects: [{ type: 'zone', id: 'ship_soot', at: 'enemy', radius: 58, delay: 0.95, duration: 4, every: 0.7, damage: 9, tick: 2, count: 4, scatter: 110, stepDelay: 0.22, range: 900, status: [{ k: 'slow', t: 0.8, v: 0.22 }] }] },
      { anim: 'helice', min: 0, max: 480, windup: 0.6, after: 0.6, rest: 0.84, weight: 3, hold: 2.6, last: 2, effects: [
        { type: 'zone', id: 'ship_draw', at: 'self', radius: 430, delay: 0.5, duration: 1.6, damage: 0, pull: 128 },
        { type: 'zone', id: 'ship_screw', at: 'self', radius: 118, delay: 0.8, duration: 0, damage: 17, wait: 1.7, knockback: 440 }] },
      { anim: 'fornalha', min: 0, max: 600, windup: 0.6, after: 0.6, rest: 0.7, weight: 5, phase: 3, effects: [{ type: 'projectile', id: 'ship_coal', speed: 200, radius: 10, damage: 9, life: 3, count: 13, spread: 5.8, status: [{ k: 'burn', t: 1.2, v: 3 }] }] },
      { anim: 'apito', min: 0, max: 900, windup: 0.8, after: 0.5, rest: 1.26, weight: 1, effects: [], calls: { foe: 'cao', count: 2 } },
    ],
  },
];
