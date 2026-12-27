import type { Effect, ProjectileSpec, SummonSpec, ZoneSpec } from '../types.ts';
import type { FoeDef } from './types.ts';

/** A Companhia no Relógio: o que anda com minuto tirado de alguém, quem carimba, e a máquina feita de tempo guardado. */
const area = (id: string, z: Partial<ZoneSpec>): ZoneSpec => ({ type: 'zone', id, at: 'self', radius: 30, delay: 0.6, duration: 0, damage: 10, ...z });

/** O eco de quem joga: fere pouco e aguenta uns três golpes. */
export const ECHO: SummonSpec = { type: 'summon', id: 'eco', count: 1, hp: 30, speed: 0, damage: 0, radius: 12, life: 9999, every: 1, ai: 'tape' };
export const ECHO_BOLT: ProjectileSpec = { type: 'projectile', id: 'eco_tiro', speed: 350, radius: 8, damage: 4, life: 1.2 };
export const ECHO_BURST: ZoneSpec = area('eco_golpe', { radius: 50, delay: 0.3, damage: 8 });
/** O mesmo turno, carimbado pela Companhia. */
export const STOLEN_BOLT: ProjectileSpec = { type: 'projectile', id: 'eco_tiro_roubado', speed: 300, radius: 8, damage: 5, life: 1.3 };
export const STOLEN_BURST: ZoneSpec = area('eco_golpe_roubado', { radius: 62, delay: 0.95, damage: 10, knockback: 140 });
/** O pássaro fere os dois lados, por isso não tem dono. */
export const CUCKOO: ProjectileSpec = { type: 'projectile', id: 'cuco_passaro', speed: 300, radius: 9, damage: 5, life: 1.25, explode: { radius: 54, damage: 11 } };
export const PENDULUM: ZoneSpec = area('pendulo_sala', { radius: 34, length: 860, delay: 1.25, damage: 14, knockback: 260 });
/** O golpe do Retrocesso com a relíquia Caminho de Volta. */
export const REWIND_CUT = { radius: 26, damage: 20 } as const;
export const CLOCK_SPECS: Effect[] = [ECHO, ECHO_BOLT, ECHO_BURST, STOLEN_BOLT, STOLEN_BURST, CUCKOO, PENDULUM];

export const CLOCK_FOES: FoeDef[] = [
  {
    id: 'automato', name: 'Autômato de corda', hp: 76, speed: 134, radius: 13, keep: 26, push: 0.7, clockwork: true, coin: 1,
    attacks: [
      { anim: 'golpe', min: 0, max: 50, windup: 0.18, after: 0.3, rest: 0.7, weight: 3, effects: [area('gear_slash', { radius: 30, delay: 0.32, damage: 13, count: 1, step: 30, knockback: 90 })] },
      { anim: 'bote', min: 90, max: 190, windup: 0.45, after: 0.45, rest: 1.9, effects: [], rush: { speed: 430, time: 0.34, radius: 18, damage: 15, knock: 200 } },
    ],
  },
  {
    id: 'cuco', name: 'Cuco', hp: 30, speed: 0, radius: 15, keep: 0, push: 0, nest: { speed: 300, length: 375 },
    attacks: [{ anim: 'solta', min: 0, max: 900, windup: 1.1, after: 0.4, rest: 3.4, effects: [] }],
  },
  {
    id: 'apontador', name: 'Apontador da Companhia', hp: 54, speed: 104, radius: 12, keep: 150, push: 0.8, flees: 0.5, stamper: true, coin: 3,
    attacks: [{ anim: 'carimba', min: 0, max: 300, windup: 0.4, after: 0.45, rest: 2, effects: [area('stamp_mark', { at: 'enemy', range: 320, radius: 36, delay: 0.85, damage: 6, stamps: true })] }],
  },
  {
    id: 'dacorda', name: 'Dá-corda', hp: 38, speed: 130, radius: 12, keep: 230, push: 0.9, winds: true, coin: 1, attacks: [],
  },
  { id: 'eco_roubado', name: 'Eco roubado', hp: 40, speed: 0, radius: 12, keep: 0, push: 0, tape: true, attacks: [] },
  {
    id: 'cronometro', name: 'O Cronômetro', title: 'Um minuto por vez', hp: 1400, speed: 118, radius: 44, keep: 0, push: 0, boss: true, clock: true,
    // Cada golpe sai de uma parte: os dois ponteiros, o pêndulo no peito, as escamas de relógio e a boca.
    attacks: [
      { anim: 'horas', dial: 'hour', min: 0, max: 900, windup: 0.6, after: 0.35, rest: 0.35, hold: 0.7, weight: 5, effects: [area('hour_crack', { radius: 42, length: 250, delay: 0.8, damage: 19 })] },
      { anim: 'minutos', dial: 'sweep', min: 0, max: 900, windup: 0.6, after: 0.4, rest: 0.4, hold: 1.7, weight: 3, effects: [
        area('minute_rim', { radius: 15, length: 230, delay: 0.75, damage: 14, count: 13, turn: Math.PI / 6, stepDelay: 0.11 }),
        area('minute_axis', { radius: 15, length: 158, delay: 0.75, damage: 14, count: 13, turn: Math.PI / 6, stepDelay: 0.11 })] },
      { anim: 'pendulo', dial: 'swing', min: 0, max: 900, windup: 0.7, after: 0.5, rest: 0.4, hold: 0.9, weight: 3, effects: [area('clock_swing', { radius: 34, length: 760, delay: 1, damage: 18, knockback: 240 })] },
      { anim: 'relogios', dial: 'watches', min: 0, max: 900, windup: 0.5, after: 0.4, rest: 0.3, hold: 0.2, weight: 3, effects: [area('pocket_watch', { radius: 54, delay: 3, damage: 17, knockback: 160 })] },
      { anim: 'cartoes', dial: 'cards', min: 0, max: 900, windup: 0.5, after: 0.35, rest: 0.35, hold: 0.3, weight: 3, effects: [{ type: 'projectile', id: 'punch_card', speed: 225, radius: 8, damage: 9, life: 1.9, count: 7, spread: 1.15, stamps: true }] },
    ],
  },
];
