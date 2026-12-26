import type { ZoneSpec } from '../types.ts';
import type { FoeDef } from './types.ts';

/** A Companhia na Torre: quem puxa a corrente, quem a carrega, quem a engole, e a máquina que tem resposta para tudo. */
const zap = { k: 'stun', t: 0.3 } as const;
const arc = (id: string, z: Partial<ZoneSpec>): ZoneSpec => ({ type: 'zone', id, at: 'self', radius: 14, delay: 0.6, duration: 0, damage: 12, ...z });

export const TOWER_FOES: FoeDef[] = [
  { // finca duas estacas, e a cerca sobe entre elas, atravessada no caminho do alvo
    id: 'engenheiro', name: 'Engenheiro de corrente', hp: 56, speed: 78, radius: 13, keep: 180, push: 0.6, coin: 1,
    attacks: [
      { anim: 'crava', min: 60, max: 420, windup: 0.4, after: 0.4, rest: 2.4, weight: 2, effects: [arc('fence', { at: 'enemy', range: 420, length: 170, across: true, radius: 10, delay: 0.9, duration: 2.6, every: 0.8, damage: 10, tick: 6 })] },
      { anim: 'tiro', min: 0, max: 330, windup: 0.45, after: 0.35, rest: 0.95, weight: 4, effects: [{ type: 'projectile', id: 'rivet', speed: 250, radius: 7, damage: 8, life: 1.5, count: 3, spread: 0.5 }] },
    ],
  },
  { // duas ligam um arco; sozinha, só foge
    id: 'bobina', name: 'Bobina viva', hp: 46, speed: 74, radius: 13, keep: 210, push: 0.4, links: 330, attacks: [],
  },
  { // marca com a luz, e o raio cai onde a luz estava
    id: 'zangao', name: 'Zangão', hp: 24, speed: 128, radius: 10, keep: 170, push: 1, afloat: true, flies: true,
    attacks: [{ anim: 'marca', min: 0, max: 380, windup: 0.3, after: 0.5, rest: 1.35, effects: [arc('drone_mark', { at: 'enemy', range: 420, radius: 36, delay: 0.9, damage: 12, status: [zap] })] }],
  },
  {
    id: 'condensador', name: 'Condensador', hp: 74, speed: 62, radius: 15, keep: 110, push: 0.3, drinks: 34, coin: 1,
    attacks: [
      { anim: 'golpe', min: 0, max: 84, windup: 0.35, after: 0.4, rest: 0.9, weight: 3, effects: [arc('jar_burst', { radius: 62, delay: 0.55, damage: 12, knockback: 200 })] },
      { anim: 'devolve', min: 60, max: 360, windup: 0.5, after: 0.4, rest: 1.3, weight: 3, effects: [{ type: 'projectile', id: 'jar_spark', speed: 235, radius: 8, damage: 8, life: 1.9, count: 5, spread: 1 }] },
    ],
  },
  { // não luta: fala sem parar, e quem escuta ataca mais depressa
    id: 'repetidor', name: 'Repetidor da Companhia', hp: 34, speed: 112, radius: 11, keep: 280, push: 0.9, flees: 0.5, hastens: 230, coin: 3,
    attacks: [{ anim: 'fala', min: 0, max: 900, windup: 1, after: 0.5, rest: 3.4, effects: [], calls: { foe: 'zangao', count: 1 } }],
  },
  {
    id: 'dinamo', name: 'O Dínamo', title: 'Tem resposta para tudo', hp: 2100, speed: 100, radius: 42, keep: 0, push: 0, boss: true, dynamo: true, afloat: true,
    // Cada golpe sai de uma parte: rotor, bobinas, coroa, escovas e vidro. No escuro, o vidro usa o que aprendeu com o Voltaire.
    attacks: [
      { anim: 'rotor', min: 0, max: 900, windup: 0.6, after: 0.6, rest: 0.56, weight: 3, hold: 2.5, effects: [
        arc('dyn_draw', { radius: 460, delay: 0.5, duration: 1.5, damage: 0, pull: 132 }),
        arc('dyn_push', { radius: 126, delay: 0.75, damage: 16, wait: 1.6, knockback: 620 })] },
      { anim: 'bobinas', min: 0, max: 900, windup: 0.6, after: 0.6, rest: 0.59, weight: 4, hold: 2.2, effects: [arc('dyn_arc', { radius: 15, length: 520, delay: 0.75, damage: 13, count: 11, turn: 0.16, stepDelay: 0.14, status: [zap] })] },
      { anim: 'coroa', min: 0, max: 900, windup: 0.6, after: 0.7, rest: 0.63, weight: 4, hold: 3, effects: [arc('dyn_rod', { at: 'enemy', range: 900, radius: 30, delay: 0.75, damage: 13, count: 5, scatter: 150, stepDelay: 0.24, plants: true })] },
      { anim: 'escovas', min: 0, max: 900, windup: 0.7, after: 0.6, rest: 0.56, weight: 3, hold: 2.3, brushes: { time: 1.7, turn: 2.5, damage: 16 }, effects: [] },
      { anim: 'vidro', min: 0, max: 900, windup: 0.6, after: 0.5, rest: 0.56, weight: 4, last: 1, returns: true, effects: [{ type: 'projectile', id: 'dyn_shard', speed: 215, radius: 9, damage: 10, life: 3.2, count: 9, spread: 2.3 }] },
      { anim: 'copia', min: 0, max: 900, windup: 0.45, after: 0.5, rest: 0.42, weight: 5, phase: 2, last: 2, effects: [arc('dyn_bolt', { radius: 17, length: 620, delay: 0.65, damage: 20, count: 5, turn: 0.32, stepDelay: 0.2, status: [zap] })] },
      { anim: 'copia', min: 0, max: 900, windup: 0.45, after: 0.5, rest: 0.49, weight: 3, phase: 2, last: 2, effects: [{ type: 'projectile', id: 'dyn_orb', speed: 92, radius: 13, damage: 10, life: 4, count: 2, spread: 0.9, pierce: true, aura: { radius: 78, damage: 5, every: 0.5 } }] },
      { anim: 'descarga', min: 0, max: 900, windup: 0.5, after: 0.5, rest: 0.42, weight: 5, phase: 3, effects: [{ type: 'projectile', id: 'dyn_burst', speed: 205, radius: 9, damage: 11, life: 3, count: 17, spread: 5.9 }] },
      { anim: 'fala', min: 0, max: 900, windup: 0.8, after: 0.5, rest: 0.84, weight: 1, last: 1, effects: [], calls: { foe: 'zangao', count: 2 } },
    ],
  },
];
