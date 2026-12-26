import type { ZoneSpec } from '../types.ts';
import type { FoeAttack, FoeDef } from './types.ts';

/** Gente e máquinas da Companhia Caldeira na Floresta. */
const lane = (id: string, length: number, radius: number, delay: number, time: number): ZoneSpec => ({ type: 'zone', id, at: 'self', radius, length, delay, duration: time, damage: 0 });

const SAW_RUSH: FoeAttack = { anim: 'investe', min: 60, max: 460, windup: 0.45, after: 0.5, rest: 1, weight: 4, effects: [lane('saw_lane', 430, 26, 0.6, 0.9)], rush: { speed: 560, time: 0.9, radius: 34, damage: 14, knock: 420 } };
const SAW_SPIN: FoeAttack = { anim: 'gira', min: 0, max: 130, windup: 0.4, after: 0.5, rest: 0.9, weight: 3, effects: [{ type: 'zone', id: 'saw_spin', at: 'self', radius: 92, delay: 0.6, duration: 0, damage: 14, knockback: 320 }] };
const SAW_DISCS: FoeAttack = { anim: 'lanca', min: 120, max: 480, windup: 0.5, after: 0.4, rest: 1.1, weight: 2, effects: [{ type: 'projectile', id: 'saw_disc', speed: 230, radius: 12, damage: 9, life: 2.6, count: 3, spread: 0.9, bounce: 1 }] };
const CRANE_LOGS: FoeAttack = { anim: 'ergue', min: 0, max: 560, windup: 0.6, after: 0.4, rest: 1, weight: 4, effects: [{ type: 'zone', id: 'crane_log', at: 'enemy', radius: 46, delay: 1, duration: 0, damage: 13, count: 4, scatter: 85, stepDelay: 0.3, knockback: 200, range: 560 }] };
const CRANE_HOOK: FoeAttack = { anim: 'fisga', min: 90, max: 360, windup: 0.4, after: 0.6, rest: 0.8, weight: 3, effects: [{ type: 'zone', id: 'crane_hook', at: 'self', radius: 15, length: 350, delay: 0.65, duration: 0, damage: 9, knockback: -600 }] };
const CRANE_SLAM: FoeAttack = { anim: 'ergue', min: 0, max: 130, windup: 0.35, after: 0.6, rest: 0.9, weight: 3, effects: [{ type: 'zone', id: 'crane_slam', at: 'self', radius: 100, delay: 0.75, duration: 0, damage: 15, knockback: 380 }] };
const FURNACE_FAN: FoeAttack = { anim: 'sopra', min: 0, max: 300, windup: 0.5, after: 0.5, rest: 1, weight: 4, hold: 1.6, effects: [{ type: 'zone', id: 'furnace_fan', at: 'self', radius: 22, length: 260, delay: 0.6, duration: 0, damage: 9, count: 7, turn: 0.24, stepDelay: 0.13, status: [{ k: 'burn', t: 1.5, v: 3 }] }] };
const FURNACE_COALS: FoeAttack = { anim: 'cospe', min: 120, max: 560, windup: 0.5, after: 0.4, rest: 1.1, weight: 3, effects: [{ type: 'projectile', id: 'hot_coal', speed: 190, radius: 10, damage: 8, life: 2.6, count: 6, spread: 1.7, status: [{ k: 'burn', t: 1.5, v: 3 }] }] };
const FURNACE_RING: FoeAttack = { anim: 'cospe', min: 0, max: 560, windup: 0.6, after: 0.5, rest: 1.2, weight: 2, effects: [{ type: 'zone', id: 'steam_vent', at: 'self', radius: 34, delay: 0.95, duration: 0, damage: 11, count: 9, ring: 135, knockback: 120 }] };

const SAW: FoeDef = { id: 'serra', name: 'A Serra', title: 'Máquina da Companhia', hp: 340, speed: 74, radius: 26, keep: 60, push: 0.06, big: true, flees: 0.3, attacks: [SAW_RUSH, SAW_SPIN, SAW_DISCS] };
const CRANE: FoeDef = { id: 'guindaste', name: 'O Guindaste', title: 'Máquina da Companhia', hp: 560, speed: 48, radius: 28, keep: 150, push: 0.05, big: true, flees: 0.3, attacks: [CRANE_LOGS, CRANE_HOOK, CRANE_SLAM] };
const FURNACE: FoeDef = { id: 'fornalha', name: 'A Fornalha', title: 'Máquina da Companhia', hp: 520, speed: 44, radius: 28, keep: 130, push: 0.05, big: true, flees: 0.3, attacks: [FURNACE_FAN, FURNACE_COALS, FURNACE_RING] };
/** No pátio, as três voltam remendadas: menos vida, menos pressa, e nenhuma foge. */
const patched = (f: FoeDef, hp: number): FoeDef => { const rest = { ...f }; delete rest.flees; return { ...rest, id: `${f.id}_final`, look: f.id, hp, attacks: f.attacks.map((a) => ({ ...a, rest: a.rest * 2.6 })) }; };

export const COMPANY: FoeDef[] = [
  {
    id: 'lenhador', name: 'Lenhador da Companhia', hp: 42, speed: 112, radius: 12, keep: 28, push: 0.8,
    attacks: [
      { anim: 'golpe', min: 0, max: 52, windup: 0.2, after: 0.35, rest: 0.7, effects: [{ type: 'zone', id: 'axe_chop', at: 'self', radius: 31, delay: 0.38, duration: 0, damage: 10, count: 1, step: 32, knockback: 120 }] },
      { anim: 'golpe', min: 110, max: 300, windup: 0.45, after: 0.3, rest: 2.4, effects: [{ type: 'projectile', id: 'thrown_axe', speed: 265, radius: 8, damage: 9, life: 1.5 }] },
    ],
  },
  {
    id: 'cavaleiro', name: 'Cavaleiro a vapor', hp: 60, speed: 76, radius: 14, keep: 44, push: 0.3, shield: true, coin: 1,
    attacks: [
      { anim: 'golpe', min: 0, max: 76, windup: 0.25, after: 0.7, rest: 0.8, effects: [{ type: 'zone', id: 'lance_thrust', at: 'self', radius: 17, length: 96, delay: 0.45, duration: 0, damage: 12, knockback: 200 }] },
      { anim: 'golpe', min: 100, max: 330, windup: 0.5, after: 0.95, rest: 2, effects: [lane('lance_lane', 250, 16, 0.55, 0.6)], rush: { speed: 430, time: 0.6, radius: 22, damage: 10, knock: 320 } },
    ],
  },
  {
    id: 'mercante', name: 'Mercante de carvão', hp: 34, speed: 104, radius: 12, keep: 240, push: 0.9, coin: 1,
    attacks: [{ anim: 'tiro', min: 70, max: 400, windup: 0.5, after: 0.3, rest: 1.5, effects: [{ type: 'zone', id: 'coal_bomb', at: 'enemy', radius: 54, delay: 1, duration: 0, damage: 11, count: 2, scatter: 46, stepDelay: 0.35, knockback: 200, range: 400 }] }],
  },
  {
    id: 'serrote', name: 'Serrote a vapor', hp: 30, speed: 98, radius: 11, keep: 90, push: 0.7,
    attacks: [{ anim: 'golpe', min: 0, max: 300, windup: 0.3, after: 0.35, rest: 1.1, effects: [lane('cutter_lane', 240, 14, 0.45, 0.5)], rush: { speed: 480, time: 0.5, radius: 18, damage: 10, knock: 160 } }],
  },
  SAW, CRANE, FURNACE,
  patched(SAW, 130), patched(CRANE, 130), patched(FURNACE, 130),
  {
    id: 'lenhador_mor', name: 'O Lenhador-Mor', title: 'Três máquinas, uma só fome', hp: 740, speed: 56, radius: 36, keep: 80, push: 0, boss: true, plated: { phase: 2, open: 4.2 },
    // Cada golpe sai de uma parte do corpo: a serra do braço direito, o guincho do esquerdo e a caldeira da barriga.
    attacks: [
      { anim: 'corta', min: 0, max: 220, windup: 0.5, after: 0.8, rest: 1.2, weight: 3, effects: [{ type: 'zone', id: 'mor_cut', at: 'self', radius: 19, length: 215, delay: 0.55, duration: 0, damage: 13, count: 6, turn: 0.36, stepDelay: 0.1, knockback: 150 }] },
      { anim: 'crava', min: 0, max: 130, windup: 0.4, after: 0.8, rest: 1.25, weight: 2, effects: [{ type: 'zone', id: 'mor_stomp', at: 'self', radius: 108, delay: 0.8, duration: 0, damage: 16, knockback: 420 }] },
      { anim: 'investe', min: 160, max: 600, windup: 0.5, after: 0.7, rest: 1.25, weight: 2, effects: [lane('mor_lane', 480, 34, 0.7, 0.9)], rush: { speed: 520, time: 0.9, radius: 46, damage: 17, knock: 460 } },
      { anim: 'fisga', min: 130, max: 400, windup: 0.45, after: 0.85, rest: 0.9, weight: 2, follow: 'corta', effects: [{ type: 'zone', id: 'mor_hook', at: 'self', radius: 16, length: 390, delay: 0.75, duration: 0, damage: 9, knockback: -640 }] },
      { anim: 'martela', min: 90, max: 600, windup: 0.55, after: 0.6, rest: 1.3, weight: 2, hold: 2.1, effects: [{ type: 'zone', id: 'mor_drop', at: 'enemy', radius: 52, delay: 0.95, duration: 0, damage: 12, count: 3, scatter: 62, stepDelay: 0.5, knockback: 220, range: 600 }] },
      { anim: 'sopra', min: 0, max: 340, windup: 0.6, after: 0.6, rest: 1.4, weight: 3, hold: 2.1, effects: [{ type: 'zone', id: 'mor_fire', at: 'self', radius: 24, length: 310, delay: 0.65, duration: 0, damage: 8, count: 11, turn: 0.2, stepDelay: 0.13, status: [{ k: 'burn', t: 1.5, v: 3 }] }] },
      { anim: 'lanca', min: 110, max: 600, windup: 0.6, after: 1.1, rest: 1.3, weight: 3, phase: 2, effects: [{ type: 'projectile', id: 'mor_disc', speed: 290, radius: 22, damage: 12, life: 2.8, bounce: 2, knockback: 200 }] },
      { anim: 'cospe', min: 0, max: 600, windup: 0.6, after: 0.7, rest: 1.3, weight: 2, phase: 2, effects: [{ type: 'projectile', id: 'mor_coal', speed: 195, radius: 11, damage: 9, life: 3, count: 11, spread: 2.9, status: [{ k: 'burn', t: 1.5, v: 3 }] }] },
    ],
  },
];
